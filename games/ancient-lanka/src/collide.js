// Simple, exact collision world: turned boxes and upright cylinders in a grid.
export class Colliders {
  constructor(heightAt) { this.h = heightAt; this.cells = new Map(); this.cell = 8; this.dyn = []; }
  _add(o, r) { const c = this.cell; for (let i = Math.floor((o.x - r) / c); i <= Math.floor((o.x + r) / c); i++) for (let j = Math.floor((o.z - r) / c); j <= Math.floor((o.z + r) / c); j++) { const k = i + ',' + j; (this.cells.get(k) || this.cells.set(k, []).get(k)).push(o); } return o; }
  box(x, z, w, d, rot, y0, y1, only = '') { return this._add({ x, z, hx: w / 2, hz: d / 2, c: Math.cos(rot), s: Math.sin(rot), y0, y1, only }, Math.hypot(w, d) / 2 + .6); }
  cyl(x, z, r, y0, y1, only = '') { return this._add({ x, z, r, y0, y1, only }, r + .6); }
  near(x, z) { const c = this.cells.get(Math.floor(x / this.cell) + ',' + Math.floor(z / this.cell)) || [], m = this.dyn.filter(o => o.y1 > -5 && Math.abs(o.x - x) < 2 && Math.abs(o.z - z) < 2); return m.length ? [...c, ...m] : c; }
  /** a person: moves, so it is not in the grid */
  body(r) { const o = { x: 0, z: 0, r, y0: -9, y1: -9, only: 'walk' }; this.dyn.push(o); return o; }
  /** push a standing person (radius r, feet at p.y) out of walls; step = height that can be stepped onto */
  resolve(p, r, step = .45, tall = 1.55) {
    for (let k = 0; k < 3; k++) for (const o of this.near(p.x, p.z)) {
      if (o.only === 'cam' || p.y + step >= o.y1 || p.y + tall <= o.y0) continue; const dx = p.x - o.x, dz = p.z - o.z;
      if (o.r !== undefined) { const d = Math.hypot(dx, dz), R = o.r + r; if (d < R) { const q = d > 1e-4 ? R / d : 1; p.x = o.x + (d > 1e-4 ? dx * q : R); p.z = o.z + dz * q; } continue; }
      const lx = dx * o.c - dz * o.s, lz = dx * o.s + dz * o.c, cx = Math.max(-o.hx, Math.min(o.hx, lx)), cz = Math.max(-o.hz, Math.min(o.hz, lz)); let ex = lx - cx, ez = lz - cz; const d = Math.hypot(ex, ez); let nx, nz;
      if (d >= r) continue;
      if (d > 1e-4) { nx = cx + ex / d * r; nz = cz + ez / d * r; } else { const a = o.hx - Math.abs(lx), b = o.hz - Math.abs(lz); nx = a < b ? Math.sign(lx) * (o.hx + r) : lx; nz = a < b ? lz : Math.sign(lz) * (o.hz + r); }
      p.x = o.x + nx * o.c + nz * o.s; p.z = o.z - nx * o.s + nz * o.c;
    }
  }
  ground(p, step = .45) {
    let g = this.h(p.x, p.z);
    for (const o of this.near(p.x, p.z)) {
      if (o.only || o.y1 > p.y + step || o.y1 <= g) continue; const dx = p.x - o.x, dz = p.z - o.z;
      if (o.r !== undefined ? Math.hypot(dx, dz) < o.r + .1 : Math.abs(dx * o.c - dz * o.s) < o.hx + .1 && Math.abs(dx * o.s + dz * o.c) < o.hz + .1) g = o.y1;
    } return g;
  }
  /** distance the camera can travel from a along unit direction d before touching something */
  ray(a, d, max, pad = .16) {
    let best = max; const seen = new Set();
    for (let t = 0; t <= max + this.cell; t += this.cell / 2) for (const o of this.near(a.x + d.x * Math.min(t, max), a.z + d.z * Math.min(t, max))) {
      if (seen.has(o)) continue; seen.add(o); if (o.only === 'walk') continue; const px = a.x - o.x, pz = a.z - o.z; let t0 = 0, t1 = best;
      const slab = (p, v, lo, hi) => { if (Math.abs(v) < 1e-6) return p > lo && p < hi; let u = (lo - p) / v, w = (hi - p) / v; if (u > w) [u, w] = [w, u]; t0 = Math.max(t0, u); t1 = Math.min(t1, w); return t0 < t1; };
      if (!slab(a.y, d.y, o.y0 - pad, o.y1 + pad)) continue;
      if (o.r !== undefined) { if (o.r < .22) continue; const R = o.r + pad, A = d.x * d.x + d.z * d.z, B = px * d.x + pz * d.z, C = px * px + pz * pz - R * R, D = B * B - A * C; if (C < 0 || D < 0 || A < 1e-6) continue; const q = (-B - Math.sqrt(D)) / A; if (q > t0 - 1e-6 && q < t1) best = Math.max(0, q); continue; }
      if (slab(px * o.c - pz * o.s, d.x * o.c - d.z * o.s, -o.hx - pad, o.hx + pad) && slab(px * o.s + pz * o.c, d.x * o.s + d.z * o.c, -o.hz - pad, o.hz + pad) && t0 > 0) best = Math.min(best, t0);
    }
    for (let i = 1; i <= 10; i++) { const t = best * i / 10; if (a.y + d.y * t < this.h(a.x + d.x * t, a.z + d.z * t) + .22) { best = Math.max(.3, best * (i - 1) / 10); break; } }
    return best;
  }
}
