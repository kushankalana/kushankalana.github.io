// Trees, palms, grass and paddy: a few modelled plants drawn many times.
import { Geo, rand } from './geo.js';
const { Matrix, Quaternion, Vector3 } = BABYLON;
const unit = v => { const l = Math.hypot(...v) || 1; return v.map(x => x / l); };
function leafCard(g, p, c, s, R, col) {                                         // a card facing outward, lit as if part of a round crown
  const n = unit([p[0] - c[0], (p[1] - c[1]) * 1.1 + .4, p[2] - c[2]]), f = unit([n[0] + (R() - .5) * 1.1, n[1] + (R() - .5) * .9, n[2] + (R() - .5) * 1.1]), a = R() * 6.28;
  let r = unit([f[2], 0, -f[0]]), u = [f[1] * r[2] - f[2] * r[1], f[2] * r[0] - f[0] * r[2], f[0] * r[1] - f[1] * r[0]]; const cs = Math.cos(a) * s, sn = Math.sin(a) * s, r2 = r.map((x, i) => x * cs + u[i] * sn), u2 = u.map((x, i) => x * cs - r[i] * sn); g.card(p, r2, u2, n, [0, 0, 1, 1], col);
}
export function broadleaf(scene, M, { seed, h = 9, spread = 3.6, cards = 110, trunk = .28, leaf = 'leaves', size = .95, roots = 0, limbs = 6, flat = .62, hue = 1 }) {
  const R = rand(seed), B = new Geo(), F = new Geo(), top = h - spread * flat, lean = (R() - .5) * .8; const tp = [[0, -.4, 0], [lean * .2, top * .25, .05], [lean * .6, top * .6, lean * .3], [lean, top, lean * .4]];
  B.tube(tp, [trunk * 1.5, trunk * 1.05, trunk * .85, trunk * .5], 9, .45, .7); const ends = [], c0 = [lean, top + spread * .25, lean * .4];
  for (let i = 0; i < limbs; i++) { const a = i / limbs * 6.28 + R(), y = top * (.55 + .4 * R()), k = y / top, s = [lean * k * k, y, lean * .4 * k], q = spread * (.6 + .3 * R()), e = [c0[0] + Math.cos(a) * q, top + spread * flat * (.05 + .75 * R()), c0[2] + Math.sin(a) * q], m = s.map((x, j) => (x + e[j]) / 2 + (j === 1 ? .35 : 0)); B.tube([s, m, e], [trunk * .55, trunk * .32, .04], 6, .5); ends.push(e, m); }
  for (let i = 0; i < roots; i++) { const a = i / roots * 6.28 + R() * .5, r = 2.2 + R() * 2.6, x = Math.cos(a) * r, z = Math.sin(a) * r, y = top + .7 * R() + .6; B.tube([[x, -.3, z], [x + .1 * R(), y * .45, z], [x * .92, y, z * .92]], [.13 + .1 * R(), .07, .06], 5, .5); }
  for (let i = 0; i < cards; i++) { let p; if (i % 3 === 0) { const e = ends[i % ends.length]; p = [e[0] + (R() - .5) * 1.8, e[1] + (R() - .2) * 1.2, e[2] + (R() - .5) * 1.8]; } else { const u = R() * 2 - 1, a = R() * 6.28, q = Math.sqrt(1 - u * u), rr = spread * (.72 + .32 * R()) * (1 + .16 * Math.sin(a * 3 + seed)); p = [c0[0] + q * Math.cos(a) * rr, c0[1] + u * rr * flat, c0[2] + q * Math.sin(a) * rr]; }
    const dep = Math.min(1, Math.hypot(p[0] - c0[0], (p[1] - c0[1]) / flat, p[2] - c0[2]) / spread), v = (.50 + .42 * dep + .22 * (p[1] - c0[1]) / spread) * (.88 + .24 * R()); leafCard(F, p, c0, size * (.75 + .5 * R()), R, [v * hue, v, v * .92]); }
  return [B.mesh('tree_b', scene, M.bark), F.mesh('tree_l', scene, M[leaf])];
}
export function palm(scene, M, { seed, h = 11, fronds = 17, len = 3.7, r = .17, nuts = 8 }) {
  const R = rand(seed), B = new Geo(), F = new Geo(), bend = .9 + R() * 1.3, pts = [], rad = []; for (let i = 0; i <= 9; i++) { const t = i / 9; pts.push([bend * t * t, -.3 + (h + .3) * t, .3 * Math.sin(t * 3)]); rad.push(r * (1.55 - .8 * Math.min(1, t * 3) - .15 * t) * (1 + .05 * (i % 2))); } B.tint = [.95, .9, .82]; B.tube(pts, rad, 8, .8); const T = pts[9]; B.tint = [.55, .62, .3];
  for (let i = 0; i < nuts; i++) { const a = i * 2.4; B.lathe(T[0] + Math.cos(a) * .27, T[1] - .32 - .12 * (i % 3), T[2] + Math.sin(a) * .27, [[.01, -.15], [.11, -.08], [.13, .02], [.01, .15]], 5); }
  for (let i = 0; i < fronds; i++) { const a = i * 2.39996, e = 1.15 - 1.75 * (i / fronds), L = len * (.85 + .25 * R()), S = 6, w = .52 * len / 3.7; let p = T.slice(), an = e, prev = null; const v = (.72 + .35 * R()) * (i > fronds * .82 ? .85 : 1), dry = i > fronds * .88, col = dry ? [1.25 * v, .85 * v, .6 * v] : [v, v, v];
    for (let s = 0; s <= S; s++) { const d = [Math.cos(a) * Math.cos(an), Math.sin(an), Math.sin(a) * Math.cos(an)], side = [-Math.sin(a), 0, Math.cos(a)], n = unit([-Math.cos(a) * Math.sin(an) * .7 + d[0] * .25, Math.cos(an) + .25, -Math.sin(a) * Math.sin(an) * .7 + d[2] * .25]), sag = .16 * w * 2; const l = p.map((x, k) => x - side[k] * w - (k === 1 ? sag : 0)), q = p.map((x, k) => x + side[k] * w - (k === 1 ? sag : 0)), cur = [F.v(l, n, 0, s / S, col), F.v(p, n, .5, s / S, col), F.v(q, n, 1, s / S, col)];
      if (prev) { F.tri(prev[0], prev[1], cur[1]); F.tri(prev[0], cur[1], cur[0]); F.tri(prev[1], prev[2], cur[2]); F.tri(prev[1], cur[2], cur[1]); } prev = cur; p = p.map((x, k) => x + d[k] * L / S); an -= .20 + .08 * s / S + .1 * R(); } }
  return [B.mesh('palm_b', scene, M.bark), F.mesh('palm_l', scene, M.frond)];
}
export function banana(scene, M, seed) {
  const R = rand(seed), B = new Geo(), F = new Geo(); B.tint = [.8, .95, .55];
  for (let k = 0; k < 3; k++) { const ox = (R() - .5) * 1.3, oz = (R() - .5) * 1.3, h = 1.5 + R() * 1.2; B.tube([[ox, -.2, oz], [ox * 1.05, h * .5, oz], [ox * 1.1, h, oz]], [.15, .12, .08], 7, .5);
    for (let i = 0; i < 7; i++) { const a = i * 2.4 + k, L = 1.9 + R() * .5; let p = [ox * 1.1, h - .1, oz], an = 1.25 - i * .13, prev; const v = .75 + .35 * R(); for (let s = 0; s <= 5; s++) { const d = [Math.cos(a) * Math.cos(an), Math.sin(an), Math.sin(a) * Math.cos(an)], sd = [-Math.sin(a), 0, Math.cos(a)], n = unit([-d[0] * d[1] + .1, Math.cos(an) + .3, -d[2] * d[1]]), cur = [F.v(p.map((x, k) => x - sd[k] * .33), n, 0, s / 5, [v, v, v]), F.v(p.map((x, k) => x + sd[k] * .33), n, 1, s / 5, [v, v, v])]; if (prev) { F.tri(prev[0], prev[1], cur[1]); F.tri(prev[0], cur[1], cur[0]); } prev = cur; p = p.map((x, k) => x + d[k] * L / 5); an -= .30; } } }
  return [B.mesh('ban_b', scene, M.bark), F.mesh('ban_l', scene, M.banana)];
}
export function tuft(scene, M, name, w, h, planes, seed) { const g = new Geo(), R = rand(seed); for (let i = 0; i < planes; i++) { const a = i / planes * Math.PI + R() * .3, c = Math.cos(a) * w, s = Math.sin(a) * w, dk = [.5, .52, .5], lt = [1, 1, 1]; g.quad([-c, -.04, -s], [c, -.04, s], [c, h, s], [-c, h, -s], [0, 0, 1, 1], [0, 1, 0], [dk, dk, lt, lt]); } return [g.mesh(name, scene, M[name])]; }
export function bush(scene, M, seed) { const F = new Geo(), R = rand(seed); for (let i = 0; i < 16; i++) { const a = R() * 6.28, r = R() * .75, p = [Math.cos(a) * r, .15 + R() * .85, Math.sin(a) * r], v = .5 + .5 * p[1]; leafCard(F, p, [0, .1, 0], .55, R, [v, v, v]); } return [F.mesh('bush', scene, M.leaves)]; }

/** Draws copies of a plant, grouped in square cells so whole groups can be skipped when far or off screen. */
export class Scatter {
  constructor(scene) { this.scene = scene; this.groups = []; }
  add(parts, items, cell, range, casts = false) {
    const map = new Map(); for (const it of items) { const k = Math.floor(it.x / cell) + ',' + Math.floor(it.z / cell); (map.get(k) || map.set(k, []).get(k)).push(it); }
    for (const list of map.values()) {
      const m = new Float32Array(list.length * 16), c = new Float32Array(list.length * 4); let cx = 0, cz = 0;
      list.forEach((it, i) => { Matrix.Compose(new Vector3(it.s, it.s * (it.sy || 1), it.s), Quaternion.RotationYawPitchRoll(it.r, it.tilt || 0, 0), new Vector3(it.x, it.y, it.z)).copyToArray(m, i * 16); const t = it.t || [1, 1, 1]; c.set([t[0], t[1], t[2], 1], i * 4); cx += it.x / list.length; cz += it.z / list.length; });
      const ms = parts.filter(Boolean).map(p => { const q = p.clone(p.name + '_c', null, true); q.makeGeometryUnique(); q.setEnabled(true); q.thinInstanceSetBuffer('matrix', m, 16, true); q.thinInstanceSetBuffer('color', c, 4, true); q.hasVertexAlpha = false; q.doNotSyncBoundingInfo = false; q.thinInstanceRefreshBoundingInfo(true); q.isPickable = false; q.receiveShadows = true; q.freezeWorldMatrix(); return q; });
      this.groups.push({ ms, cx, cz, range: range + cell * .7, casts, r: cell * .7 });
    }
    parts.forEach(p => p && p.setEnabled(false));
  }
  /** returns true when the set of visible groups changed */
  cull(x, z, k = 1) { let ch = false; for (const g of this.groups) { const d = Math.hypot(g.cx - x, g.cz - z), on = d < g.range * k, near = d < 38 + g.r; if (on !== g.on) { g.on = on; g.ms.forEach(m => m.setEnabled(on)); } if (near !== g.near) { g.near = near; ch = true; } } return ch; }
  casters() { return this.groups.filter(g => g.casts && g.near).flatMap(g => g.ms); }
}

/** trees, palms and grass around the city; the paved ground, buildings and terraces stay clear */
export function plantCity(scene, L, M, col, q) {
  const S = new Scatter(scene), R = rand(91), at = (x, z, o = {}) => ({ x, z, y: L.height(x, z) - .05, r: R() * 6.28, s: .85 + R() * .4, t: [.9 + R() * .2, .92 + R() * .16, .85 + R() * .2], ...o }), taken = L.houses.map(h => [h.x, h.z, 6.6]);
  const rect = (o, w, d, x, z, m) => Math.abs(x - o.x) < w / 2 + m && Math.abs(z - o.z) < d / 2 + m, seg = (p, x, z) => { const [a, b, c, d] = p, t = Math.max(0, Math.min(1, ((x - a) * (c - a) + (z - b) * (d - b)) / ((c - a) ** 2 + (d - b) ** 2))); return Math.hypot(x - a - t * (c - a), z - b - t * (d - b)); };
  const free = (x, z, r) => !taken.some(t => Math.hypot(t[0] - x, t[1] - z) < t[2] + r) && !rect(L.stupa, 100, 100, x, z, r) && !rect(L.court, 46, 50, x, z, r) && !rect(L.pond, 44, 30, x, z, r) && !rect(L.bodhi, 32, 32, x, z, r) && !rect({ x: 0, z: 67 }, 38, 60, x, z, r) && Math.hypot(x - L.kiln.x, z - L.kiln.z) > 14 + r && Math.hypot(x - L.bricks.x, z - L.bricks.z) > 9 + r && !L.paths.some((p, i) => seg(p, x, z) < (i ? 2.6 : 5.5) + r);
  const big = [[], [], []], far = [[], []], palms = [[], []], bans = [], bushes = [], put = (l, x, z, r, o) => { const it = at(x, z, o); l.push(it); col.cyl(x, z, r * it.s, it.y, it.y + 6); };
  for (let i = 0; i < 6000 && big.flat().length + far.flat().length < (q.high ? 520 : 380); i++) { const x = (R() - .5) * 294, z = (R() - .5) * 294, d = Math.max(Math.abs(x) - 106, Math.abs(z + 6) - 126); if (d < 0 || !free(x, z, 1.4)) continue; taken.push([x, z, d > 12 ? 1.5 : 2.2]); if (d > 13) far[i % 2].push(at(x, z, { s: .95 + R() * .55 })); else put(big[i % 3], x, z, .3, { s: .85 + R() * .5 }); }
  let n = 0; for (let i = 0; i < 1500 && n < 46; i++) { const x = (R() - .5) * 200, z = -118 + R() * 232; if (!free(x, z, 2)) continue; taken.push([x, z, 4]); put(big[i % 3], x, z, .3, { s: .7 + R() * .4 }); n++; } n = 0;
  for (let i = 0; i < 1500 && n < 60; i++) { const x = (R() - .5) * 200, z = -118 + R() * 232; if (!free(x, z, .6)) continue; taken.push([x, z, 1.8]); put(palms[i % 2], x, z, .24, { s: .8 + R() * .35 }); n++; } n = 0; for (let i = 0; i < 700 && n < 22; i++) { const h = L.houses[i % L.houses.length], a = R() * 6.28, x = h.x + Math.cos(a) * 7.8, z = h.z + Math.sin(a) * 7.8; if (!free(x, z, .3)) continue; taken.push([x, z, 1.3]); bans.push(at(x, z)); n++; }
  for (let i = 0; i < 1500 && bushes.length < 190; i++) { const x = (R() - .5) * 250, z = (R() - .5) * 270; if (Math.max(Math.abs(x) - 98, Math.abs(z + 6) - 118) < 0 && R() < .8 || !free(x, z, .4)) continue; bushes.push(at(x, z, { s: .6 + R() * .9 })); }
  const B = L.bodhi; S.add(broadleaf(scene, M, { seed: 3, h: 9, spread: 3.7 }), big[0], 50, 175, true); S.add(broadleaf(scene, M, { seed: 8, h: 11, spread: 3.3, flat: .85, trunk: .3, cards: 120 }), big[1], 50, 175, true); S.add(broadleaf(scene, M, { seed: 21, h: 7.5, spread: 4.3, flat: .5, cards: 110, leaf: 'leaves_nuga', size: 1.05 }), big[2], 50, 175, true);
  S.add(broadleaf(scene, M, { seed: 5, h: 10, spread: 3.9, cards: 58, size: 1.35, limbs: 3 }), far[0], 75, 220); S.add(broadleaf(scene, M, { seed: 9, h: 12, spread: 3.8, flat: .8, cards: 58, size: 1.35, limbs: 3, leaf: 'leaves_nuga' }), far[1], 75, 220); S.add(palm(scene, M, { seed: 2 }), palms[0], 50, 175, true); S.add(palm(scene, M, { seed: 6, h: 13.5, len: 3.3, r: .15 }), palms[1], 50, 175, true); S.add(banana(scene, M, 4), bans, 50, 90, true); S.add(bush(scene, M, 7), bushes, 40, 80);
  const tree = broadleaf(scene, M, { seed: 41, h: 12.5, spread: 6.2, cards: 330, trunk: .62, leaf: 'leaves_nuga', size: 1.05, limbs: 11, flat: .62, hue: 1.05 }); tree.forEach(m => { m.unfreezeWorldMatrix(); m.position.set(B.x, L.height(B.x, B.z) + 1.7, B.z); m.freezeWorldMatrix(); });
  const gr = []; const T = q.high ? 9000 : 4200; for (let i = 0; i < T * 3 && gr.length < T; i++) { const x = (R() - .5) * 210, z = -125 + R() * 245; if (rect(L.stupa, 97, 97, x, z, 0) || rect(L.court, 42, 46, x, z, 0) || rect(L.pond, 42, 28, x, z, 0) || rect(B, 30, 30, x, z, 0) || rect({ x: 0, z: 67 }, 30, 54, x, z, 0) || L.houses.some(h => Math.hypot(h.x - x, h.z - z) < 5.6) || Math.hypot(x - L.kiln.x, z - L.kiln.z) < 11 || L.paths.some((p, i) => seg(p, x, z) < (i ? 2 : 4.8))) continue; if (Math.sin(x * .21 + 2) * Math.cos(z * .17) + R() * .9 < .15) continue; gr.push(at(x, z, { s: .5 + R() * .6, sy: .6 + R() * .7, t: [.95 + R() * .25, 1 + R() * .1, .8 + R() * .2] })); }
  S.add(tuft(scene, M, 'grass', .42, .55, 2, 1), gr, 26, q.high ? 52 : 34);
  const ly = []; for (let i = 0; i < 60; i++) { const x = L.pond.x + (R() - .5) * (L.pond.w - 3), z = L.pond.z + (R() - .5) * (L.pond.d - 3); if (Math.sin(x * .5) * Math.cos(z * .4) > 0) ly.push({ x, z, y: L.water + .015, r: R() * 6.28, s: .6 + R() * .6, t: [1, 1, 1] }); } const pad = new Geo(); pad.quad([-.4, 0, .4], [.4, 0, .4], [.4, 0, -.4], [-.4, 0, -.4]); S.add([pad.mesh('lily', scene, M.lilypad)], ly, 60, 110);
  return { scatter: S, nuga: tree };
}
export function plantVillage(scene, L, M, col, q) {
  const S = new Scatter(scene), R = rand(42), at = (x, z, o = {}) => ({ x, z, y: L.height(x, z) - .05, r: R() * 6.28, s: .85 + R() * .4, t: [.9 + R() * .2, .92 + R() * .16, .85 + R() * .2], ...o });
  const taken = []; const blocked = (x, z, r) => taken.some(t => Math.hypot(t[0] - x, t[1] - z) < t[2] + r);
  for (const h of L.sheds) taken.push([h.x, h.z, 6.2]); for (const [k, r] of [['nuga', 11], ['well', 4], ['stupa', 16], ['rock', 9], ['threshing', 5.5]]) taken.push([L[k].x, L[k].z, r]);
  const e = (x, z) => Math.hypot((x - L.tank.x) / L.tank.rx, (z - L.tank.z) / L.tank.rz);
  const free = (x, z, r) => !blocked(x, z, r) && Math.abs(x - L.roadX(z)) > 3.2 + r && !(x > -58 && x < -9 && z > -44 && z < 55) && !(Math.abs(x + 61) < 11 && Math.abs(z - 2) < 80) && e(x, z) > 1.03 && L.height(x, z) > 2.3 * (x < -63 ? 1.12 : 0) && !(z < -90 && Math.abs(x) < 8 + (-90 - z) * .28) && !L.paths.some(([a, b, c, d]) => { const t = Math.max(0, Math.min(1, ((x - a) * (c - a) + (z - b) * (d - b)) / ((c - a) ** 2 + (d - b) ** 2))); return Math.hypot(x - a - t * (c - a), z - b - t * (d - b)) < 1.4 + r; });
  const big = [[], [], []], palms = [[], []], far = [[], []], bushes = [], bans = [];
  const put = (list, x, z, r, o) => { const it = at(x, z, o); list.push(it); col.cyl(x, z, r * it.s, it.y, it.y + 6); return it; };
  // forest: dense band around the clearing, leaving the vista north of the gate open
  for (let i = 0; i < 5200 && big[0].length + big[1].length + big[2].length + far[0].length + far[1].length < (q.high ? 620 : 470); i++) {
    const x = (R() - .5) * 294, z = (R() - .5) * 294, d = Math.max(Math.abs(x) - 91, Math.abs(z) - 100), sp = d > 0 ? 2.5 : 3.6; if (d < -5 && !(x < -66)) continue; if (!free(x, z, 1.2) || blocked(x, z, sp - 2)) continue; taken.push([x, z, sp - 1]);
    if (d > 13) { const it = at(x, z, { s: .95 + R() * .55 }); far[i % 2].push(it); } else put(big[i % 3], x, z, .3, { s: .85 + R() * .5 });
  }
  // trees and palms inside the village
  let n = 0; for (let i = 0; i < 900 && n < 34; i++) { const x = -9 + R() * 96, z = -92 + R() * 186; if (!free(x, z, 2.5)) continue; taken.push([x, z, 3.2]); put(big[i % 3], x, z, .3, { s: .7 + R() * .35 }); n++; }
  const nearHouse = () => { const h = L.houses[Math.floor(R() * L.houses.length)], a = R() * 6.28, d = 6.5 + R() * 6; return [h.x + Math.cos(a) * d, h.z + Math.sin(a) * d]; };
  n = 0; for (let i = 0; i < 1500 && n < 52; i++) { const [x, z] = i % 3 ? nearHouse() : [-8 + R() * 70, -88 + R() * 176]; if (!free(x, z, .9)) continue; taken.push([x, z, 1.5]); put(palms[i % 2], x, z, .24, { s: .8 + R() * .35 }); n++; }
  n = 0; for (let i = 0; i < 700 && n < 20; i++) { const [x, z] = nearHouse(); if (!free(x, z, .8)) continue; taken.push([x, z, 1.2]); bans.push(at(x, z)); n++; }
  for (let i = 0; i < 2600 && bushes.length < 330; i++) { const x = (R() - .5) * 230, z = (R() - .5) * 240, d = Math.max(Math.abs(x) - 86, Math.abs(z) - 95); if (d < -6 && R() < .88) continue; if (!free(x, z, .4)) continue; bushes.push(at(x, z, { s: .6 + R() * .9 })); }
  S.add(broadleaf(scene, M, { seed: 3, h: 9, spread: 3.7 }), big[0], 50, 175, true); S.add(broadleaf(scene, M, { seed: 8, h: 11, spread: 3.3, flat: .85, trunk: .3, cards: 120 }), big[1], 50, 175, true); S.add(broadleaf(scene, M, { seed: 21, h: 7.5, spread: 4.3, flat: .5, cards: 110, leaf: 'leaves_nuga', size: 1.05 }), big[2], 50, 175, true);
  S.add(broadleaf(scene, M, { seed: 5, h: 10, spread: 3.9, cards: 58, size: 1.35, limbs: 3 }), far[0], 75, 230); S.add(broadleaf(scene, M, { seed: 9, h: 12, spread: 3.8, flat: .8, cards: 58, size: 1.35, limbs: 3, leaf: 'leaves_nuga' }), far[1], 75, 230);
  S.add(palm(scene, M, { seed: 2 }), palms[0], 50, 175, true); S.add(palm(scene, M, { seed: 6, h: 13.5, len: 3.3, r: .15 }), palms[1], 50, 175, true); S.add(banana(scene, M, 4), bans, 50, 90, true); S.add(bush(scene, M, 7), bushes, 40, 80);
  const N = L.nuga; const big1 = broadleaf(scene, M, { seed: 77, h: 11.5, spread: 9, cards: 520, trunk: .95, leaf: 'leaves_nuga', size: 1.25, roots: 15, limbs: 13, flat: .42 }); big1.forEach(m => { m.unfreezeWorldMatrix(); m.position.set(N.x, L.height(N.x, N.z), N.z); m.freezeWorldMatrix(); });
  // grass and paddy
  const gr = []; const G = q.high ? 15000 : 6500; for (let i = 0; i < G * 3 && gr.length < G; i++) { const x = -60 + R() * 156, z = (R() - .5) * 210; if (Math.abs(x - L.roadX(z)) < 2.6 || L.sheds.some(h => Math.hypot(h.x - x, h.z - z) < 5) || Math.hypot(x - N.x, z - N.z) < 8 * R() + 2 || Math.hypot(x - L.stupa.x, z - L.stupa.z) < 14.5 || (x > -53 && x < -12 && L.height(x, z) < .3) || L.height(x, z) < .2 || Math.hypot(x - L.threshing.x, z - L.threshing.z) < 4.6) continue; const k = Math.sin(x * .21 + 2) * Math.cos(z * .17) + R() * .9; if (k < .1) continue; gr.push(at(x, z, { s: .5 + R() * .6, sy: .6 + R() * .7, t: [.95 + R() * .25, 1 + R() * .1, .8 + R() * .2] })); }
  S.add(tuft(scene, M, 'grass', .42, .55, 2, 1), gr, 26, q.high ? 52 : 34);
  const pd = [], sp = q.high ? .5 : .68; L.paddies.forEach(([a, b, c, d], f) => { const young = f === 3; if (f === 5) return; for (let x = a + .35; x < b - .2; x += sp * (young ? 1.5 : 1)) for (let z = c + .35; z < d - .2; z += sp * (young ? 1.3 : 1)) { if (young && x > -19 && z > -4.5) continue; pd.push({ x: x + (R() - .5) * .16, z: z + (R() - .5) * .16, y: .1, r: R() * 3, s: (young ? .42 : .92) * (.9 + R() * .2), sy: 1 + R() * .15, t: f % 3 === 0 ? [1.2, 1.02, .7] : [.95, 1.02, .85] }); } });
  S.add(tuft(scene, M, 'paddy', .40, .92, 2, 3), pd, 20, q.high ? 95 : 70);
  // lilies on the tank
  const ly = []; for (let i = 0; i < 1500 && ly.length < 260; i++) { const x = -100 + R() * 36, z = -48 + R() * 100, d = L.water - L.height(x, z); if (d < .25 || d > 1.7 || Math.sin(x * .3) * Math.cos(z * .16) < .05) continue; ly.push({ x, z, y: L.water + .015, r: R() * 6.28, s: .6 + R() * .7, t: [1, 1, 1] }); }
  const pad = new Geo(); pad.quad([-.4, 0, .4], [.4, 0, .4], [.4, 0, -.4], [-.4, 0, -.4]); S.add([pad.mesh('lily', scene, M.lilypad)], ly, 60, 110);
  const fl = new Geo(); for (let k = 0; k < 2; k++) for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28 + k * .35, o = k ? .13 : .2, y = k ? .24 : .17; fl.tint = k ? [1, .88, .92] : [.96, .66, .78]; fl.quad([Math.cos(a) * .03, .06, Math.sin(a) * .03], [Math.cos(a + .28) * o * .6, y * .7, Math.sin(a + .28) * o * .6], [Math.cos(a) * o, y, Math.sin(a) * o], [Math.cos(a - .28) * o * .6, y * .7, Math.sin(a - .28) * o * .6]); } M.petal = new BABYLON.StandardMaterial('petal', scene); M.petal.backFaceCulling = false; M.petal.specularColor = BABYLON.Color3.Black(); M.petal.emissiveColor = new BABYLON.Color3(.12, .08, .09); S.add([fl.mesh('lotus', scene, M.petal)], ly.filter((_, i) => i % 4 === 0).map(o => ({ ...o, x: o.x + .3, s: .9 })), 60, 90);
  return { scatter: S, nuga: big1 };
}
