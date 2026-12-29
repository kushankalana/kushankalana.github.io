// Skinned villagers: loading, animation blending, head tracking, hand-held props.
const b64 = (s, T) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new T(u.buffer); };
let motion = null;
export async function loadMotion(url = 'assets/motion.json') {
  const m = await (await fetch(url)).json();
  for (const c of Object.values(m.clips)) c.q = b64(c.q, Int16Array);
  return (motion = m);
}

// quaternion helpers on flat arrays (x,y,z,w)
const qmul = (a, b, o = []) => {
  const [ax, ay, az, aw] = a, [bx, by, bz, bw] = b;
  o[0] = aw * bx + ax * bw + ay * bz - az * by; o[1] = aw * by - ax * bz + ay * bw + az * bx;
  o[2] = aw * bz + ax * by - ay * bx + az * bw; o[3] = aw * bw - ax * bx - ay * by - az * bz; return o;
};
const qinv = q => [-q[0], -q[1], -q[2], q[3]];
const qrot = (q, v) => {
  const [x, y, z, w] = q, tx = 2 * (y * v[2] - z * v[1]), ty = 2 * (z * v[0] - x * v[2]), tz = 2 * (x * v[1] - y * v[0]);
  return [v[0] + w * tx + y * tz - z * ty, v[1] + w * ty + z * tx - x * tz, v[2] + w * tz + x * ty - y * tx];
};
const norm = v => { const l = Math.hypot(...v) || 1; return v.map(x => x / l); };
const qfrom = (a, b) => { a = norm(a); b = norm(b); const d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  if (d < -.9999) return [1, 0, 0, 0];
  return norm([a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0], 1 + d]); };
const qaxis = (x, y, z, a) => { const s = Math.sin(a / 2); return [x * s, y * s, z * s, Math.cos(a / 2)]; };
const qnlerp = (a, b, t) => { const s = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3] < 0 ? -1 : 1; return norm(a.map((x, i) => x * (1 - t) + s * b[i] * t)); };
export const Q = { qmul, qinv, qrot, qfrom, qaxis, qnlerp, norm };

const cache = new Map(), files = new Map();
export const forgetTextures = () => cache.clear();
function tex(scene, url, opt = {}) {
  if (!cache.has(url)) { const t = new BABYLON.Texture(url, scene, false, true, BABYLON.Texture.TRILINEAR_SAMPLINGMODE); t.anisotropicFilteringLevel = 4; Object.assign(t, opt); cache.set(url, t); }
  return cache.get(url);
}

export class Person {
  /** look: { cloth: n, hair, beard, top, skin, tint } picks the visible parts and colours */
  static async load(scene, name, dir = 'assets/people/', look = null) {
    files.has(name) || files.set(name, fetch(`${dir}${name}.json`).then(r => r.json())); const d = await files.get(name);
    return new Person(scene, name, d, dir, look);
  }
  constructor(scene, name, d, dir, style) {
    this.scene = scene; this.name = name; this.height = d.height;
    this.root = new BABYLON.TransformNode(name, scene);
    this.root.rotationQuaternion = null;
    const sk = this.skeleton = new BABYLON.Skeleton(name, name, scene);
    this.heads = d.bones.map(b => b.h); this.parents = d.bones.map(b => b.p); this.idx = {};
    this.bones = d.bones.map((b, i) => {
      this.idx[b.n] = i; const p = b.p < 0 ? null : sk.bones[b.p], o = b.p < 0 ? [0, 0, 0] : d.bones[b.p].h;
      return new BABYLON.Bone(b.n, sk, p, BABYLON.Matrix.Translation(b.h[0] - o[0], b.h[1] - o[1], b.h[2] - o[2]));
    });
    const skinT = tex(scene, `${dir}${name}_skin.jpg`), clothT = tex(scene, `${dir}${name}_cloth.jpg`), accT = tex(scene, `${dir}${name}_acc.jpg`), hairT = tex(scene, `${dir}hair.jpg`);
    const hc = BABYLON.Color3.FromHexString(d.hair);
    const own = style && style.cloth !== undefined ? tex(scene, `${dir}cloth_${style.cloth}.jpg`) : clothT; const look = { skin: [skinT, .20, 22, 1], cloth: [own, .02, 8, 1], hair: [hairT, .05, 14, 1], acc: [accT, .28, 48, 1] };
    this.meshes = [];
    for (const [part, m] of Object.entries(d.parts)) {
      const k = part.startsWith('hair') || part === 'beard' ? 'hair' : part.startsWith('top') ? 'cloth' : part;
      if (/_|beard/.test(part)) { const s = style || {}; if (part === 'beard' ? !s.beard : part.startsWith('hair_') ? part !== 'hair_' + (s.hair || 'nape') : part !== 'top_' + s.top) continue; }
      const q = b64(m.p, Uint16Array), n8 = b64(m.nrm, Int8Array), u16 = b64(m.uv, Uint16Array), P = new Float32Array(m.n * 3), N = new Float32Array(m.n * 3), U = new Float32Array(m.n * 2), W = new Float32Array(m.n * 4), J = new Float32Array(m.n * 4);
      for (let i = 0; i < m.n * 3; i++) { const a = i % 3; P[i] = m.lo[a] + q[i] / 65535 * (m.hi[a] - m.lo[a]); N[i] = n8[i] / 127; }
      for (let i = 0; i < m.n * 2; i++) { const a = i % 2; U[i] = m.uvlo[a] + u16[i] / 65535 * (m.uvhi[a] - m.uvlo[a]); }
      const w8 = b64(m.w, Uint8Array), j8 = b64(m.j, Uint8Array); for (let i = 0; i < m.n * 4; i++) { W[i] = w8[i] / 255; J[i] = j8[i]; }
      const mesh = new BABYLON.Mesh(`${name}_${part}`, scene), vd = new BABYLON.VertexData();
      vd.positions = P; vd.normals = N; vd.uvs = U; const I = b64(m.i, Uint16Array); for (let i = 0; i < I.length; i += 3) { const t = I[i]; I[i] = I[i + 1]; I[i + 1] = t; } vd.indices = I; vd.matricesWeights = W; vd.matricesIndices = J; vd.applyToMesh(mesh);
      const mat = new BABYLON.StandardMaterial(mesh.name, scene), [t, sp, pw] = look[k];
      mat.diffuseTexture = t; mat.specularColor = new BABYLON.Color3(sp, sp * .92, sp * .82); mat.specularPower = pw;
      if (k === 'hair') { const g = 1.9; mat.diffuseColor = new BABYLON.Color3(hc.r * g + .02, hc.g * g + .018, hc.b * g + .015); }
      if (style?.skin !== undefined && k === 'skin') { const f = [1.16, 1, .84, .68][style.skin]; mat.diffuseColor = new BABYLON.Color3(f, f * (f > 1 ? .98 : .985), f * (f > 1 ? .95 : .97)); } if (style?.tint && k === 'cloth') mat.diffuseColor = BABYLON.Color3.FromHexString(style.tint);
      mat.backFaceCulling = k === 'skin'; mat.twoSidedLighting = k !== 'skin';
      mesh.material = mat; mesh.skeleton = sk; mesh.parent = this.root; mesh.alwaysSelectAsActiveMesh = false; mesh.isPickable = false; mesh.receiveShadows = true;
      mesh.setBoundingInfo(new BABYLON.BoundingInfo(new BABYLON.Vector3(-1.1, -.2, -1.1), new BABYLON.Vector3(1.1, 2.2, 1.1)));
      this.meshes.push(mesh);
    }
    this.L = this.bones.map(() => [0, 0, 0, 1]); this.GQ = this.bones.map(() => [0, 0, 0, 1]); this.GP = this.bones.map(() => [0, 0, 0]);
    this.clip = 'idle'; this.t = Math.random() * 3; this.prev = null; this.fade = 1; this.fadeTime = .3; this.rate = 1;
    this.look = { yaw: 0, pitch: 0 }; this.lookGoal = null; this.lookW = 0; this.grip = false; this.aims = []; this.props = []; this.stoop = 0;
    this._q = new BABYLON.Quaternion(); this._v = new BABYLON.Vector3();
  }
  play(clip, fade = .28, rate = 1) {
    this.rate = rate; if (clip === this.clip) return;
    this.prev = { clip: this.clip, t: this.t, rate: this.rate }; this.fade = 0; this.fadeTime = fade;
    // keep the feet in step when swapping between walk and run
    const loco = ['walk', 'run'], keep = loco.includes(clip) && loco.includes(this.clip);
    this.t = keep ? (this.t / dur(this.clip)) * dur(clip) : 0; this.clip = clip;
  }
  /** Point an arm: directions in body space (+z forward, +x left). weight 0..1 */
  aim(side, upper, fore, weight = 1, roll = null) { this.aims.push({ side, upper, fore, weight, roll }); }
  sample(clip, t, i, out) {
    const c = motion.clips[clip], f = t * c.fps, a = Math.floor(f), k = f - a, n = c.n, once = clip === 'jump';
    const i0 = once ? Math.min(a, n - 1) : ((a % n) + n) % n, i1 = once ? Math.min(a + 1, n - 1) : (i0 + 1) % n, nb = this.bones.length, q = c.q;
    const A = (i0 * nb + i) * 4, B = (i1 * nb + i) * 4; let s = q[A] * q[B] + q[A + 1] * q[B + 1] + q[A + 2] * q[B + 2] + q[A + 3] * q[B + 3] < 0 ? -1 : 1, l = 0;
    for (let e = 0; e < 4; e++) { out[e] = q[A + e] * (1 - k) + s * q[B + e] * k; l += out[e] * out[e]; }
    l = Math.sqrt(l); for (let e = 0; e < 4; e++) out[e] /= l; return out;
  }
  hips(clip, t) {
    const c = motion.clips[clip], f = t * c.fps, a = Math.floor(f), k = f - a, once = clip === 'jump', i0 = once ? Math.min(a, c.n - 1) : a % c.n, i1 = once ? Math.min(a + 1, c.n - 1) : (i0 + 1) % c.n;
    return [0, 1, 2].map(e => (c.p[i0 * 3 + e] * (1 - k) + c.p[i1 * 3 + e] * k) * this.heads[0][1]);
  }
  update(dt) {
    this.t += dt * this.rate; let w = 1;
    if (this.prev) { this.fade += dt / this.fadeTime; this.prev.t += dt * this.prev.rate; if (this.fade >= 1) this.prev = null; else w = this.fade * this.fade * (3 - 2 * this.fade); }
    if (this.at !== undefined) this.t = this.at; let hp = this.hips(this.clip, this.t); if (this.clip === 'jump') hp[1] = Math.min(hp[1], this.heads[0][1]); const tmp = [0, 0, 0, 1];
    if (this.prev) { const h0 = this.hips(this.prev.clip, this.prev.t); hp = hp.map((x, i) => h0[i] * (1 - w) + x * w); }
    const g = this.lookGoal || this.look, e = 1 - Math.exp(-dt * 5); this.lookW += ((this.lookGoal ? 1 : 0) - this.lookW) * (1 - Math.exp(-dt * 3.5)); this.look.yaw += (g.yaw - this.look.yaw) * e; this.look.pitch += (g.pitch - this.look.pitch) * e;
    const { L, GQ, GP, idx, parents, heads } = this;
    for (let i = 0; i < L.length; i++) {
      this.sample(this.clip, this.t, i, L[i]);
      if (this.prev) L[i] = qnlerp(this.sample(this.prev.clip, this.prev.t, i, tmp), L[i], w);
      const p = parents[i];
      if (this.stoop && (i === idx.Spine || i === idx.LowerBack)) L[i] = qmul(L[i], qaxis(1, 0, 0, this.stoop * .5));
      if (this.stoop && i === idx.Neck) L[i] = qmul(L[i], qaxis(1, 0, 0, -this.stoop * .8));
      if (p < 0) { GQ[i] = L[i].slice(); GP[i] = hp; continue; }
      GQ[i] = qmul(GQ[p], L[i], GQ[i]);
      if ((i === idx.Neck1 || i === idx.Head) && this.lookW > .01) {             // turn the head towards a point, on top of whatever the clip does
        const k = i === idx.Head ? 1 : .5, r = qmul(qaxis(0, 1, 0, this.look.yaw * k), qaxis(1, 0, 0, this.look.pitch * k)); GQ[i] = qnlerp(GQ[i], r, this.lookW * (i === idx.Head ? .86 : .6)); L[i] = qmul(qinv(GQ[p]), GQ[i]);
      }
      if (this.grip && (i === idx.RightHandFinger1 || i === idx.RightFingerBase || i === idx.RThumb)) { L[i] = qmul(L[i], qaxis(0, 0, 1, i === idx.RightHandFinger1 ? 1.45 : i === idx.RThumb ? .35 : .55)); GQ[i] = qmul(GQ[p], L[i], GQ[i]); }
      for (const a of this.aims) {
        const up = i === idx[a.side + 'Arm'], fo = i === idx[a.side + 'ForeArm'], ha = i === idx[a.side + 'Hand']; if (!up && !fo && !ha) continue;
        const next = up ? idx[a.side + 'ForeArm'] : fo ? idx[a.side + 'Hand'] : idx[a.side + 'FingerBase'], rest = heads[next].map((x, k) => x - heads[i][k]);
        let q = ha ? GQ[p].slice() : qfrom(rest, up ? a.upper : a.fore);
        if (ha && a.roll) q = qmul(qaxis(...norm(a.fore), a.roll), q);
        GQ[i] = qnlerp(GQ[i], q, a.weight); L[i] = qmul(qinv(GQ[p]), GQ[i]);
      }
      const o = qrot(GQ[p], heads[i].map((x, k) => x - heads[p][k])); GP[i] = [GP[p][0] + o[0], GP[p][1] + o[1], GP[p][2] + o[2]];
    }
    for (let i = 0; i < L.length; i++) {
      const b = this.bones[i], p = parents[i], h = p < 0 ? hp : [heads[i][0] - heads[p][0], heads[i][1] - heads[p][1], heads[i][2] - heads[p][2]];
      const m = b.getLocalMatrix(); this._q.set(L[i][0], L[i][1], L[i][2], L[i][3]); BABYLON.Matrix.FromQuaternionToRef(this._q, m); m.setTranslationFromFloats(h[0], h[1], h[2]); b.markAsDirty();
    }
    for (const pr of this.props) {
      if (pr.fn) { const [a, q] = pr.fn(this); pr.node.position.set(a[0], a[1], a[2]); pr.node.rotationQuaternion ||= new BABYLON.Quaternion(); pr.node.rotationQuaternion.set(q[0], q[1], q[2], q[3]); continue; }
      const i = idx[pr.bone], o = qrot(GQ[i], pr.offset); pr.node.position.set(GP[i][0] + o[0], GP[i][1] + o[1], GP[i][2] + o[2]);
      const q = pr.fixed ? pr.fixed : qmul(GQ[i], pr.rot); pr.node.rotationQuaternion ||= new BABYLON.Quaternion(); pr.node.rotationQuaternion.set(q[0], q[1], q[2], q[3]);
    }
    this.aims.length = 0;
  }
  /** Hold a mesh. rot is relative to the bone; `fixed` keeps it upright in body space instead. */
  hold(node, bone, offset, rot = [0, 0, 0, 1], fixed = null) { node.parent = this.root; this.props.push({ node, bone, offset, rot, fixed }); }
  holdBy(node, fn) { node.parent = this.root; this.props.push({ node, fn }); }
  palm(side) { const i = this.idx[side + 'Hand'], j = this.idx[side + 'HandFinger1']; return this.GP[i].map((x, k) => x + (this.GP[j][k] - x) * .75); }
  dispose() { this.meshes.forEach(m => { m.material.dispose(false, false); m.dispose(); }); this.props.forEach(p => p.node.dispose()); this.skeleton.dispose(); this.root.dispose(); }
  joint(n) { return this.GP[this.idx[n]]; }
}
export const dur = c => motion.clips[c].n / motion.clips[c].fps;
export const clipSpeed = c => motion.clips[c].speed;

/** when the jumper is highest, in seconds */
export const jumpPeak = () => { const c = motion.clips.jump; let b = 0; for (let i = 0; i < c.n; i++) if (c.p[i * 3 + 1] > c.p[b * 3 + 1]) b = i; return b / c.fps; };
