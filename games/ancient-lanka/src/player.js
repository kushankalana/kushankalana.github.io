// Input (keyboard, mouse, touch), walking physics and the third-person camera.
import { clipSpeed, jumpPeak } from './people.js';
const { Vector3 } = BABYLON;
export class Input {
  constructor(canvas, ui) {
    this.k = new Set(); this.move = [0, 0]; this.look = [0, 0]; this.zoom = 0; this.jump = false; this.use = false; this.runLock = false; this.touch = matchMedia('(pointer:coarse)').matches; this.enabled = false; let drag = null, stick = null; const S = ui.stick, N = ui.nub;
    addEventListener('keydown', e => { if (e.target.closest?.('input,select')) return; const c = e.code; if (/^(Arrow|Space)/.test(c) && this.enabled) e.preventDefault(); if (!this.enabled) return; if (!e.repeat) { if (c === 'Space') this.jump = true; if (c === 'KeyE' || c === 'Enter') this.use = true; } this.k.add(c); });
    addEventListener('keyup', e => this.k.delete(e.code)); addEventListener('blur', () => this.k.clear());
    canvas.addEventListener('contextmenu', e => e.preventDefault()); canvas.addEventListener('wheel', e => { this.zoom += Math.sign(e.deltaY) * .35; e.preventDefault(); }, { passive: false });
    canvas.addEventListener('pointerdown', e => { if (!this.enabled) return; try { canvas.setPointerCapture(e.pointerId); } catch { /* synthetic pointer */ }
      if (e.pointerType !== 'mouse' && !stick && e.clientX < innerWidth * .45) { stick = { id: e.pointerId, x: e.clientX, y: e.clientY }; S.style.cssText = `left:${e.clientX}px;top:${e.clientY}px;opacity:1`; } else if (!drag) drag = { id: e.pointerId, x: e.clientX, y: e.clientY }; });
    canvas.addEventListener('pointermove', e => { if (stick?.id === e.pointerId) { let x = (e.clientX - stick.x) / 52, y = (e.clientY - stick.y) / 52; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } this.move = [x, -y]; N.style.transform = `translate(${x * 40}px,${y * 40}px)`; } else if (drag?.id === e.pointerId) { const g = e.pointerType === 'mouse' ? .0042 : .0062; this.look[0] += (e.clientX - drag.x) * g; this.look[1] += (e.clientY - drag.y) * g; drag.x = e.clientX; drag.y = e.clientY; } });
    const up = e => { if (stick?.id === e.pointerId) { stick = null; this.move = [0, 0]; S.style.opacity = 0; N.style.transform = ''; } if (drag?.id === e.pointerId) drag = null; }; canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  }
  axis() { const k = this.k, h = c => c.some(x => k.has(x)) ? 1 : 0; let x = h(['KeyD', 'ArrowRight']) - h(['KeyA', 'ArrowLeft']), y = h(['KeyW', 'ArrowUp']) - h(['KeyS', 'ArrowDown']); const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } return l ? [x, y] : this.move; }
  get run() { return this.k.has('ShiftLeft') || this.k.has('ShiftRight') || this.runLock; }
  flush() { this.k.clear(); this.jump = this.use = false; this.look = [0, 0]; }
}
export class Player {
  constructor(person, col, L, sound) { this.act = null; this.p = person; this.col = col; this.L = L; this.sound = sound; const [x, z, r] = L.spawn; this.pos = new Vector3(x, L.height(x, z), z); this.yaw = r; this.vel = new Vector3(); this.speed = 0; this.vy = 0; this.air = 0; this.grounded = true; this.stepAt = 0; this.y = this.pos.y; this.blocked = null; this.peak = jumpPeak(); }
  world(col, L) { this.col = col; this.L = L; }
  /** play a working animation for a moment, then call back */
  perform(clip, sec, then) { this.act = { clip, t: sec, then }; this.speed = 0; }
  place(x, z, yaw) { const h = this.L.height(x, z); this.pos.set(x, h + 1.2, z); this.pos.y = this.col.ground(this.pos, .5); this.y = this.pos.y; this.yaw = yaw; this.vy = 0; this.speed = 0; }
  get depth() { const h = this.L.height(this.pos.x, this.pos.z), w = this.L.kind === 'city' ? (Math.abs(this.pos.x - this.L.pond.x) < 19 && Math.abs(this.pos.z - this.L.pond.z) < 12 ? this.L.water : -9) : this.pos.x < -61 ? this.L.water : .235; return Math.max(0, w - Math.max(h, this.pos.y)); }
  update(dt, input, camYaw, active) {
    if (this.act) { active = false; if ((this.act.t -= dt) <= 0) { const f = this.act.then; this.act = null; f && f(); } }
    let [ax, ay] = active ? input.axis() : [0, 0]; const m = Math.min(1, Math.hypot(ax, ay)), run = active && input.run && m > .5, wet = this.depth; let want = m < .08 ? 0 : run ? 4.9 : m < .55 ? 1.25 : 2.05; want *= (1 - Math.min(.55, wet * .7)) * (this.load || 1);
    this.speed += (want - this.speed) * (1 - Math.exp(-dt * (want > this.speed ? 7 : 11))); if (this.speed < .03) this.speed = 0;
    if (m >= .08) { const t = camYaw + Math.atan2(-ax, ay); let d = Math.atan2(Math.sin(t - this.yaw), Math.cos(t - this.yaw)); this.yaw += d * (1 - Math.exp(-dt * (this.grounded ? 11 : 4))); }
    const p = this.pos, ox = p.x, oz = p.z, dx = Math.sin(this.yaw) * this.speed * dt, dz = Math.cos(this.yaw) * this.speed * dt, n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / .12)); this.blocked = null;
    for (let i = 0; i < n; i++) { p.x += dx / n; p.z += dz / n; this.col.resolve(p, .27); }
    const city = this.L.kind === 'city', zs = city ? 117 : 114, zn = city ? -132 : -97; if (p.x > 106 || p.x < -104 || p.z > zs) { this.blocked = p.z > zs ? 'south' : 'forest'; p.x = Math.min(106, Math.max(-104, p.x)); p.z = Math.min(zs, p.z); } if (p.z < zn) { p.z = zn; if (city) this.blocked = 'forest'; }
    const hn = this.L.height(p.x, p.z); if (this.L.water - hn > .95 && (city || p.x < -61) && p.y < hn + .5) { p.x = ox; p.z = oz; this.blocked = 'water'; } if (hn - this.L.height(ox, oz) > .9 * Math.hypot(p.x - ox, p.z - oz) + .05 && Math.hypot(p.x - ox, p.z - oz) > 1e-4 && hn > p.y + .5) { p.x = ox; p.z = oz; }
    const g = this.col.ground(p, this.grounded ? .45 : .2);
    if (active && input.jump && this.grounded && wet < .5) { this.vy = 4.7; this.grounded = false; this.air = 0; this.sound.step(true, wet > .05); } input.jump = false;
    if (!this.grounded) { this.vy -= 12.6 * dt; p.y += this.vy * dt; this.air += dt; if (p.y <= g && this.vy <= 0) { p.y = g; this.grounded = true; this.sound.step(true, wet > .05); } } else if (p.y - g > .5) { this.grounded = false; this.vy = 0; this.air = .4; } else p.y = g;
    this.y += (p.y - this.y) * (this.grounded ? 1 - Math.exp(-dt * 16) : 1); if (!this.grounded) this.y = p.y;
    const moved = Math.hypot(p.x - ox, p.z - oz) / Math.max(dt, 1e-3), P = this.p, sp = Math.min(this.speed, moved + .4);
    if (!this.grounded) { P.play('jump', .12); P.at = this.peak - .32 + Math.min(1, this.air / .76) * .62; } else { P.at = undefined; if (sp > 3) P.play('run', .22, sp / clipSpeed('run')); else if (sp > .15) P.play('walk', .22, sp / clipSpeed('walk')); else P.play(this.act ? this.act.clip : 'idle', .3);
      this.stepAt += sp * dt; if (this.stepAt > (sp > 3 ? 1.35 : .74)) { this.stepAt = 0; this.sound.step(sp > 3, wet > .05); } }
    P.root.position.set(p.x, this.y, p.z); P.root.rotation.y = this.yaw;
  }
}
export class Camera {
  constructor(scene, col) { const c = this.cam = new BABYLON.FreeCamera('cam', new Vector3(0, 5, 10), scene); c.minZ = .12; c.maxZ = 1100; c.inputs.clear(); this.t = c.lockedTarget = new Vector3(); this.col = col; this.yaw = Math.PI; this.pitch = .16; this.dist = 3.5; this.cur = 3.5; this.focus = new Vector3(); this.mix = 0; }
  get portrait() { const e = this.cam.getEngine(); return e.getRenderWidth() < e.getRenderHeight(); }
  update(dt, player, input, talk) {
    this.yaw -= input.look[0]; this.pitch = Math.max(-.42, Math.min(1.15, this.pitch + input.look[1])); input.look = [0, 0]; this.dist = Math.max(1.6, Math.min(7, this.dist + input.zoom)); input.zoom = 0;
    const P = player.pos, e = 1 - Math.exp(-dt * 14); const f = new Vector3(P.x, player.y + 1.48, P.z); if (Vector3.DistanceSquared(f, this.focus) > 25) this.focus.copyFrom(f); else Vector3.LerpToRef(this.focus, f, e, this.focus);
    const sy = Math.sin(this.yaw), cy = Math.cos(this.yaw), cp = Math.cos(this.pitch), sp = Math.sin(this.pitch), sh = this.portrait ? .16 : .42, o = this.focus.add(new Vector3(-cy * sh, .05, sy * sh)), side = o.subtract(this.focus), sl = side.length(); side.scaleInPlace(1 / sl); const free = this.col.ray(this.focus, side, sl, .14); if (free < sl) o.copyFrom(this.focus.add(side.scale(Math.max(0, free - .05))));
    const d = new Vector3(-sy * cp, sp, -cy * cp), want = this.dist * (this.portrait ? 1.12 : 1), hit = this.col.ray(o, d, want + .15) - .15; const c = Math.max(.25, Math.min(want, hit)); this.cur = c < this.cur ? c : this.cur + (c - this.cur) * (1 - Math.exp(-dt * 5)); const pos = o.add(d.scale(this.cur)), tgt = o.subtract(d.scale(.6)); tgt.y += .02;
    this.mix += ((talk ? 1 : 0) - this.mix) * (1 - Math.exp(-dt * 6)); if (this.mix < .002) this.mix = 0; let hide = this.cur < .75;
    if (talk) { const n = talk.p.root.position, hy = n.y + talk.headY, v = new Vector3(P.x - n.x, 0, P.z - n.z); v.normalize(); const r = new Vector3(v.z, 0, -v.x), pt = this.portrait, want2 = new Vector3(n.x, hy + .06, n.z).addInPlace(v.scale(pt ? 1.75 : 1.55)).addInPlace(r.scale(.44)), h = new Vector3(n.x, hy, n.z), q = want2.subtract(h), l = q.length(); q.scaleInPlace(1 / l); const cl = Math.max(.9, this.col.ray(h, q, l, .1)); this.tp = h.add(q.scale(Math.min(l, cl))); this.tt = new Vector3(n.x, hy - (pt ? .30 : .17), n.z).addInPlace(r.scale(pt ? 0 : -.12)); }
    if (this.mix && this.tp) { const k = this.mix; Vector3.LerpToRef(pos, this.tp, k, pos); Vector3.LerpToRef(tgt, this.tt, k, tgt); if (k > .35) hide = true; }
    this.cam.position.copyFrom(pos); this.t.copyFrom(tgt); const base = this.portrait ? 1.02 : .80; this.cam.fov = base + (.62 - base) * this.mix * (this.portrait ? .55 : 1); player.p.meshes.forEach(m => m.visibility = hide ? 0 : 1);
  }
}
