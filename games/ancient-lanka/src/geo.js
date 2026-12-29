// Geometry builder: collects shapes per material and turns each set into one mesh (few draw calls).
const { Matrix, Vector3 } = BABYLON;
export const rand = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = v => { const l = Math.hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };

export class Geo {
  constructor() { this.P = []; this.N = []; this.U = []; this.C = []; this.I = []; this.m = Matrix.Identity(); this.stack = []; this.tint = [1, 1, 1]; }
  push(x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0, s = 1) {
    this.stack.push(this.m);
    this.m = Matrix.Compose(new Vector3(s, s, s), BABYLON.Quaternion.RotationYawPitchRoll(ry, rx, rz), new Vector3(x, y, z)).multiply(this.m); return this;
  }
  pop() { this.m = this.stack.pop(); return this; }
  v(p, n, u, v, c = this.tint) {
    const q = Vector3.TransformCoordinates(new Vector3(...p), this.m), k = Vector3.TransformNormal(new Vector3(...n), this.m).normalize();
    this.P.push(q.x, q.y, q.z); this.N.push(k.x, k.y, k.z); this.U.push(u, v); this.C.push(c[0], c[1], c[2], 1); return this.P.length / 3 - 1;
  }
  tri(a, b, c) { this.I.push(a, c, b); }                                        // input is counter-clockwise from outside
  quad(a, b, c, d, uv = [0, 0, 1, 1], n = null, t = this.tint) {
    n = n || unit(cross(sub(b, a), sub(d, a))); const [u0, v0, u1, v1] = uv, c2 = Array.isArray(t[0]) ? t : [t, t, t, t];
    const i = this.v(a, n, u0, v0, c2[0]); this.v(b, n, u1, v0, c2[1]); this.v(c, n, u1, v1, c2[2]); this.v(d, n, u0, v1, c2[3]); this.tri(i, i + 1, i + 2); this.tri(i, i + 2, i + 3);
  }
  /** box centred on x,z with its base at y. k = texture repeats per metre; grain runs along the longest side */
  box(x, y, z, w, h, d, k = .5, top = 1) {
    const X = w / 2, Z = d / 2, a = X * top, c = Z * top, g = w > h && w > d, r = x * .37 + z * .21;
    const p = [[x - X, y, z + Z], [x + X, y, z + Z], [x + X, y, z - Z], [x - X, y, z - Z], [x - a, y + h, z + c], [x + a, y + h, z + c], [x + a, y + h, z - c], [x - a, y + h, z - c]];
    const f = (i, j, l, m, lu, lv) => { const uv = lu >= lv ? [r, r, r + lu * k, r + lv * k] : null; if (uv) this.quad(p[i], p[j], p[l], p[m], uv); else this.quad(p[j], p[l], p[m], p[i], [r, r, r + lv * k, r + lu * k]); };
    f(0, 1, 5, 4, w, h); f(1, 2, 6, 5, d, h); f(2, 3, 7, 6, w, h); f(3, 0, 4, 7, d, h); f(4, 5, 6, 7, w, d); f(3, 2, 1, 0, w, d); return this;
  }
  /** surface of revolution: prof = [[radius, y], ...] from bottom to top */
  lathe(x, y, z, prof, seg = 14, ku = 1, kv = 1, wob = 0) {
    const s = this.P.length / 3; let len = 0;
    for (let j = 0; j < prof.length; j++) {
      const [r, h] = prof[j], a = prof[Math.max(0, j - 1)], b = prof[Math.min(prof.length - 1, j + 1)], tn = unit([b[1] - a[1], a[0] - b[0], 0]); if (j) len += Math.hypot(r - prof[j - 1][0], h - prof[j - 1][1]);
      for (let i = 0; i <= seg; i++) { const t = i / seg * Math.PI * 2, q = r * (1 + wob * Math.sin(t * 3 + h * 5) + wob * .6 * Math.sin(t * 7 + 1)); this.v([x + q * Math.sin(t), y + h, z + q * Math.cos(t)], [tn[0] * Math.sin(t), tn[1], tn[0] * Math.cos(t)], i / seg * ku, len * kv); }
    }
    for (let j = 0; j < prof.length - 1; j++) for (let i = 0; i < seg; i++) { const a = s + j * (seg + 1) + i; this.tri(a, a + 1, a + seg + 2); this.tri(a, a + seg + 2, a + seg + 1); } return this;
  }
  /** tube along points with radii; u runs along the length */
  tube(pts, rad, seg = 6, k = .6, flare = 0) {
    const s = this.P.length / 3; let len = 0, up = [0, 0, 1];
    for (let j = 0; j < pts.length; j++) {
      const t = unit(sub(pts[Math.min(j + 1, pts.length - 1)], pts[Math.max(j - 1, 0)])); if (Math.abs(t[2]) > .9 && !j) up = [1, 0, 0]; const a = unit(cross(up, t)), b = cross(t, a); up = b; const r = Array.isArray(rad) ? rad[j] : rad; if (j) len += Math.hypot(...sub(pts[j], pts[j - 1]));
      for (let i = 0; i <= seg; i++) { const w = i / seg * Math.PI * 2, c = Math.cos(w), d = Math.sin(w), n = [a[0] * c + b[0] * d, a[1] * c + b[1] * d, a[2] * c + b[2] * d], q = r * (1 + (flare && j < 3 ? flare * (1 - j / 3) * Math.max(0, Math.sin(w * 5 + 1)) : 0)); this.v([pts[j][0] + n[0] * q, pts[j][1] + n[1] * q, pts[j][2] + n[2] * q], n, len * k, i / seg * Math.max(1, Math.round(r * 6 * k * 2))); }
    }
    for (let j = 0; j < pts.length - 1; j++) for (let i = 0; i < seg; i++) { const a = s + j * (seg + 1) + i; this.tri(a, a + 1, a + seg + 2); this.tri(a, a + seg + 2, a + seg + 1); } return this;
  }
  /** lumpy boulder */
  rock(x, y, z, r, sy = .7, seed = 1, k = .35) {
    const s = this.P.length / 3, n = 12, m = 18, pos = [], R = rand(seed), o = [R() * 9, R() * 9, R() * 9], f = d => 1 + .22 * Math.sin(d[0] * 2.1 + o[0]) * Math.cos(d[2] * 1.9 + o[1]) + .12 * Math.sin(d[1] * 4 + o[2] + d[0] * 3) + .05 * Math.sin(d[2] * 9 + d[0] * 7 + o[0]);
    for (let j = 0; j <= n; j++) for (let i = 0; i <= m; i++) { const a = i / m * 2 * Math.PI, b = j / n * Math.PI, d = [Math.sin(b) * Math.sin(a), -Math.cos(b), Math.sin(b) * Math.cos(a)], q = f(d) * r; pos.push([x + d[0] * q, y + d[1] * q * sy, z + d[2] * q]); }
    for (let j = 0; j <= n; j++) for (let i = 0; i <= m; i++) { const at = (a, b) => pos[Math.min(n, Math.max(0, b)) * (m + 1) + (a + m) % m], p = pos[j * (m + 1) + i], nn = j % n ? unit(cross(sub(at(i + 1, j), at(i - 1, j)), sub(at(i, j + 1), at(i, j - 1)))) : [0, j ? 1 : -1, 0]; const dk = .62 + .38 * Math.min(1, j / n * 1.6); this.v(p, nn, i / m * r * 6 * k, j / n * r * 3 * k, this.tint.map(c => c * dk)); }
    for (let j = 0; j < n; j++) for (let i = 0; i < m; i++) { const a = s + j * (m + 1) + i; this.tri(a, a + 1, a + m + 2); this.tri(a, a + m + 2, a + m + 1); } return this;
  }
  /** flat card with a given normal, for leaves */
  card(c, right, up, n, uv = [0, 0, 1, 1], col = this.tint) { const p = (s, t) => [0, 1, 2].map(i => c[i] + right[i] * s + up[i] * t); this.quad(p(-1, -1), p(1, -1), p(1, 1), p(-1, 1), uv, n, col); return this; }
  data() { const d = new BABYLON.VertexData(); d.positions = this.P; d.normals = this.N; d.uvs = this.U; d.colors = this.C; d.indices = this.I; return d; }
  mesh(name, scene, mat, opt = {}) {
    if (!this.P.length) return null; const m = new BABYLON.Mesh(name, scene), d = this.data(); if (opt.tangents) d.tangents = BABYLON.VertexData.prototype.tangents; d.applyToMesh(m); m.material = mat; m.hasVertexAlpha = false; m.receiveShadows = opt.shadow !== false; m.isPickable = false; if (!opt.moving) { m.freezeWorldMatrix(); m.doNotSyncBoundingInfo = true; } return m;
  }
}
