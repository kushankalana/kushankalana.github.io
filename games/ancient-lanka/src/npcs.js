// The five villagers: where they stand, what they do, and how they react to the player.
import { Person, Q } from './people.js';
import { Geo } from './geo.js';
import { PEOPLE } from './dialogue.js';
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const tool = (scene, M, kind) => {                                                     // built along +y, held at the origin
  const g = { wood: new Geo(), pot: new Geo(), cloth: new Geo() }; g.wood.tint = [.9, .72, .56]; g.pot.tint = [.30, .29, .30];
  if (kind === 'spear') { g.wood.tube([[0, -1.1, 0], [0, 0, 0], [0, 1.05, 0]], .0125, 7); g.pot.lathe(0, 1.05, 0, [[.02, 0], [.017, .08], [.040, .16], [.026, .28], [.001, .40]], 8); g.cloth.tint = [.72, .16, .1]; g.cloth.lathe(0, .96, 0, [[.018, 0], [.05, .02], [.03, .1], [.018, .11]], 9); }
  if (kind === 'hoe') { g.wood.tube([[0, -.85, 0], [0, 0, 0], [0, .42, 0]], .0155, 7); g.pot.push(0, -.82, 0, 0, -.35); g.pot.box(0, -.05, .12, .21, .035, .28, .5); g.pot.pop(); }
  if (kind === 'hammer') { g.wood.tube([[0, -.09, 0], [0, .26, 0]], .016, 7); g.pot.box(0, .24, 0, .065, .07, .15, .5); }
  const n = new BABYLON.TransformNode(kind, scene); n.parts = Object.entries(g).map(([k, v]) => v.mesh(kind + k, scene, M[k], { moving: true })).filter(Boolean); n.parts.forEach(m => m.parent = n); return n;
};
export async function loadNpcs(scene, M, L, col, onLoad) {
  const S = L.shop, B = L.smithy, N = L.nuga, at = (o, lx, lz) => [o.x + lx * Math.cos(o.r) + lz * Math.sin(o.r), o.z - lx * Math.sin(o.r) + lz * Math.cos(o.r)];
  const spec = { elder: { at: [N.x - 3.72, N.z + .3], yaw: -Math.PI / 2, work: 'sit', lift: 0, reach: 3.2, seated: true }, shopkeeper: { at: at(S, .35, .45), yaw: S.r, work: 'idle2', lift: .2, reach: 3.3 }, farmer: { at: [-15.4, -1.6], yaw: 1.2, work: 'rake', lift: 0, reach: 3.2 }, blacksmith: { at: at(B, .5, -.72), yaw: B.r, work: 'hammer', lift: 0, reach: 3.3 }, guard: { at: [2.4, -95.9], yaw: .12, work: 'idle', lift: 0, reach: 3.6 } };
  return Promise.all(Object.entries(spec).map(async ([id, s]) => { const p = await Person.load(scene, id); onLoad?.(); return new Npc(id, p, s, scene, M, L, col); }));
}
class Npc {
  constructor(id, p, s, scene, M, L, col) {
    this.id = id; this.p = p; this.s = s; this.info = PEOPLE[id]; const [x, z] = s.at, y = L.height(x, z) + s.lift; p.root.position.set(x, y, z); this.home = s.yaw; this.yaw = s.yaw; p.clip = s.work; this.state = 'work'; this.bark = 4 + Math.random() * 10; this.barkN = Math.floor(Math.random() * 4); this.arm = 0; this.beat = 0; if (!s.seated) col.cyl(x, z, .3, y - .5, y + 1.7, 'walk'); this.headY = s.seated ? 1.08 : p.height - .13;
    if (id === 'guard') { p.holdBy(this.tool = tool(scene, M, 'spear'), q => { const a = q.palm('Right'); return [a, Q.qaxis(1, 0, 0, .03)]; }); }
    if (id === 'farmer') p.holdBy(this.tool = tool(scene, M, 'hoe'), q => { const a = q.palm('Right'), b = q.palm('Left'), low = a[1] < b[1] ? a : b, hi = low === a ? b : a, d = [hi[0] - low[0], hi[1] - low[1] + .12, hi[2] - low[2]], u = Q.qfrom([0, 1, 0], this.arm > .5 ? [0, 1, 0] : d); return this.arm > .5 ? [[a[0], a[1], a[2]], u] : [low, u]; });
    if (id === 'blacksmith') p.hold(this.tool = tool(scene, M, 'hammer'), 'RightHand', [-.075, -.035, .035], Q.qmul(Q.qaxis(0, 0, 1, .9), Q.qaxis(1, 0, 0, 1.35)));
    p.grip = !!this.tool; this.meshes = [...p.meshes, ...(this.tool ? this.tool.parts : [])];
  }
  update(dt, player, talking, ctx) {
    const p = this.p, r = p.root.position, dx = player.pos.x - r.x, dz = player.pos.z - r.z, d = this.dist = Math.hypot(dx, dz), face = Math.atan2(dx, dz); const seen = d < (this.id === 'guard' ? 9 : 5) || talking;
    if (d > 75) return; if (d > 32 && (this.skip = !this.skip)) { this.owed = (this.owed || 0) + dt; return; } dt += this.owed || 0; this.owed = 0;
    this.state = talking ? 'talk' : d < 3.4 && !this.s.seated ? 'greet' : 'work';
    const speak = talking && ctx.speaking; if (this.s.seated) p.play('sit'); else if (this.state === 'talk') p.play(speak ? (this.id === 'shopkeeper' || this.id === 'farmer' ? 'talk' : 'talk2') : 'idle', .45); else if (this.state === 'greet') p.play('idle', .5); else p.play(this.s.work, .6);
    const goal = this.s.seated || this.state === 'work' ? this.home : face; this.yaw += wrap(goal - this.yaw) * (1 - Math.exp(-dt * 4)); p.root.rotation.y = this.yaw;
    const cam = ctx.cam, lookAt = talking ? Math.atan2(dx * .45 + (cam.x - r.x) * .55, dz * .45 + (cam.z - r.z) * .55) : face, ly = wrap(lookAt - this.yaw), busy = this.state === 'work' && /hammer|rake/.test(this.s.work); p.lookGoal = seen && !busy && Math.abs(ly) < 1.75 ? { yaw: Math.max(-.95, Math.min(.95, ly)), pitch: Math.max(-.3, Math.min(.3, -(player.y + 1.52 - r.y - this.headY) / Math.max(d, 1) * .8)) + (this.s.seated ? -.12 : 0) } : null;
    const hold = this.id === 'guard' ? 1 : this.id === 'farmer' && this.state !== 'work' ? 1 : 0; this.arm += (hold - this.arm) * (1 - Math.exp(-dt * 6)); if (this.arm > .02) p.aim('Right', [-.34, -.93, .12], [-.10, -.10, .99], this.arm);
    p.update(dt); if (this.id === 'blacksmith' && this.state === 'work') { const y = p.joint('RightHand')[1]; if (this.lastY < this.low && y > this.lastY && this.beat <= 0) { ctx.sound.clang(d); this.beat = .35; } this.beat -= dt; this.low = Math.min((this.low ?? 9) + dt * .05, y + .015); this.lastY = y; }
    if ((this.bark -= dt) < 0) { this.bark = 13 + Math.random() * 16; if (d < 11 && d > 2.2 && !ctx.inTalk && this.state !== 'talk') { ctx.bark(this, this.info.barks[this.barkN++ % this.info.barks.length]); } }
  }
}
