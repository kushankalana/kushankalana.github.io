// Walking routes for villagers: a graph laid along the roads and paths, checked against the walls.
export class Nav {
  constructor(L, col) {
    this.col = col; this.n = []; const add = (x, z) => { const o = this.n.find(p => Math.hypot(p.x - x, p.z - z) < 2.2); if (o || this.inside(x, z)) return; this.n.push({ x, z, e: [] }); };
    if (L.kind === 'village') for (let z = -92; z <= 106; z += 4) add(L.roadX(z), z); for (const [a, b, c, d] of L.paths) { const k = Math.max(1, Math.round(Math.hypot(c - a, d - b) / 4)); for (let i = 0; i <= k; i++) add(a + (c - a) * i / k, b + (d - b) * i / k); }
    for (let i = 0; i < this.n.length; i++) for (let j = i + 1; j < this.n.length; j++) { const a = this.n[i], b = this.n[j], d = Math.hypot(a.x - b.x, a.z - b.z); if (d < 7.5 && this.clear(a, b)) { a.e.push([j, d]); b.e.push([i, d]); } }
    // keep the largest connected part
    const seen = new Set(); let best = []; this.n.forEach((_, i) => { if (seen.has(i)) return; const q = [i], c = []; seen.add(i); while (q.length) { const k = q.pop(); c.push(k); for (const [m] of this.n[k].e) if (!seen.has(m)) { seen.add(m); q.push(m); } } if (c.length > best.length) best = c; }); this.main = new Set(best);
  }
  inside(x, z, r = .34) { const g = this.col.h(x, z); return this.col.near(x, z).some(o => { if (o.only === 'cam' || o.only === 'walk' || o.y1 < g + .5 || o.y0 > g + 1.5) return false; const dx = x - o.x, dz = z - o.z; return o.r !== undefined ? Math.hypot(dx, dz) < o.r + r : Math.abs(dx * o.c - dz * o.s) < o.hx + r && Math.abs(dx * o.s + dz * o.c) < o.hz + r; }); }
  clear(a, b) { const d = Math.hypot(a.x - b.x, a.z - b.z), k = Math.ceil(d / .35); for (let i = 0; i <= k; i++) if (this.inside(a.x + (b.x - a.x) * i / k, a.z + (b.z - a.z) * i / k)) return false; return true; }
  closest(p) { const c = [...this.main].map(i => [Math.hypot(this.n[i].x - p.x, this.n[i].z - p.z), i]).sort((a, b) => a[0] - b[0]).slice(0, 14); for (const [, i] of c) if (this.clear(p, this.n[i])) return i; return c[0]?.[1]; }
  /** list of points from a to b along the roads */
  path(a, b) { if (Math.hypot(a.x - b.x, a.z - b.z) < 12 && this.clear(a, b)) return [b]; const s = this.closest(a), t = this.closest(b); if (s === undefined || t === undefined) return [b]; const g = new Map([[s, 0]]), from = new Map(), open = new Set([s]), h = i => Math.hypot(this.n[i].x - this.n[t].x, this.n[i].z - this.n[t].z);
    while (open.size) { let k = -1, f = 1e9; for (const i of open) { const v = g.get(i) + h(i); if (v < f) { f = v; k = i; } } if (k === t) break; open.delete(k); for (const [m, d] of this.n[k].e) { const v = g.get(k) + d; if (v < (g.get(m) ?? 1e9)) { g.set(m, v); from.set(m, k); open.add(m); } } }
    if (!g.has(t)) return [b]; const out = [b]; for (let k = t; k !== undefined; k = from.get(k)) out.unshift(this.n[k]); return out.map(p => ({ x: p.x, z: p.z })); }
}
