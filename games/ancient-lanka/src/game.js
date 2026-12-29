// The rules of the world, with no drawing in them: money, goods, skills, farming, friendships, time. Runs in Node for tests.
import { ITEMS, item, base, MARKET, LEVELS, RECIPES } from './items.js';
import { freshMemory, CORE } from './dialogue.js';
export const fresh = () => ({ coins: 0, total: 0, inv: {}, xp: {}, rel: {}, rep: 0, energy: 100, day: 1, hour: 8.2, price: {}, step: 0, side: {}, flags: {}, plots: Array.from({ length: 12 }, () => ({ s: 0, g: 0, w: 0 })), own: {}, chest: {}, job: null, jobDay: {}, talked: {}, gifts: {}, picked: {}, region: 'village', weather: 'clear', wleft: 9, me: null, stats: { jobs: 0, made: 0, fish: 0, harvest: 0, sold: 0, help: 0 } });
export class Game {
  constructor(saved) { this.s = Object.assign(fresh(), saved?.s); this.mem = Object.assign(freshMemory(), saved?.mem); this.on = () => {}; }
  get attr() { return this.s.me?.attr || { str: 1, craft: 1, talk: 1 }; }
  // ---- goods and money
  has(id, n = 1) { return (this.s.inv[id] || 0) >= n; }
  /** counts ordinary and fine versions together */
  count(id) { return (this.s.inv[id] || 0) + (this.s.inv[id + '+'] || 0); }
  give(id, n = 1, quiet) { this.s.inv[id] = (this.s.inv[id] || 0) + n; quiet || this.on('item', id, n); }
  take(id, n = 1) { if (this.count(id) < n && !this.has(id, n)) return false; const v = this.s.inv, a = Math.min(n, v[id] || 0); v[id] -= a; n -= a; if (n) v[id + '+'] -= n; for (const k of [id, id + '+']) if (!v[k]) delete v[k]; return true; }
  tool(id) { return this.count(id) > 0; }
  earn(n, quiet) { this.s.coins += n; this.s.total += n; quiet || this.on('coins', n); }
  pay(n) { if (this.s.coins < n) return false; this.s.coins -= n; this.on('coins', -n); return true; }
  factor(id) { return (MARKET[this.s.region][base(id)] || 1) * (this.s.price[this.s.region + base(id)] || 1); }
  buyPrice(id, who) { return Math.max(2, Math.round(item(id).p * this.factor(id) * 1.15 * (1 - .03 * (this.attr.talk - 1)) * (1 - (this.s.rel[who] || 0) / 800))); }
  sellPrice(id, who) { return Math.max(1, Math.min(this.buyPrice(id, who) - 1, Math.round(item(id).p * this.factor(id) * .72 * (1 + .03 * (this.attr.talk - 1) + .02 * (this.level('merchant') - 1))))); }
  shift(id, by) { const k = this.s.region + base(id); this.s.price[k] = Math.max(.55, Math.min(1.6, (this.s.price[k] || 1) * by)); }
  buy(id, who) { const p = this.buyPrice(id, who); if (!this.pay(p)) return false; this.give(id, 1, true); this.shift(id, 1.035); if (item(id).tool) this.s.flags.tool = 1; return p; }
  sell(id, who) { if (!this.has(id) || item(id).quest) return 0; const p = this.sellPrice(id, who); this.s.inv[id]--; if (!this.s.inv[id]) delete this.s.inv[id]; this.earn(p, true); this.shift(id, .965); this.s.stats.sold += p; this.s.trade = (this.s.trade || 0) + p; if (this.s.trade >= 25) { this.s.trade -= 25; this.xp('merchant', 5); } return p; }
  // ---- skills, friendship, name
  level(c) { const x = this.s.xp[c] || 0; let l = 1; while (l < 5 && x >= LEVELS[l]) l++; return l; }
  xp(c, n) { const a = this.level(c); this.s.xp[c] = (this.s.xp[c] || 0) + n; const b = this.level(c); if (b > a) this.on('level', c, b); }
  like(id, n) { this.s.rel[id] = Math.max(-50, Math.min(100, (this.s.rel[id] || 0) + Math.round(n * (n > 0 ? 1 + .12 * (this.attr.talk - 1) : 1)))); }
  esteem(n) { this.s.rep = Math.max(-100, Math.min(100, this.s.rep + n)); this.on('rep', n); }
  use(n) { n = n * (1 - .09 * (this.attr.str - 1)); if (this.s.energy < n) return false; this.s.energy -= n; return true; }
  eat(id) { const e = item(id).eat; if (!e || !this.has(id)) return false; this.s.inv[id]--; if (!this.s.inv[id]) delete this.s.inv[id]; this.s.energy = Math.min(100, this.s.energy + e); return true; }
  gift(who, id, liked) { if (this.s.gifts[who] === this.s.day || item(id).quest || !this.has(id)) return 0; this.s.inv[id]--; if (!this.s.inv[id]) delete this.s.inv[id]; this.s.gifts[who] = this.s.day; const n = Math.min(14, 2 + Math.round(item(id).p / 5)) * (liked.includes(base(id)) ? 2 : 1); this.like(who, n); return liked.includes(base(id)) ? 2 : 1; }
  // ---- making things: score 0..1 comes from the timing game
  canMake(st, i) { const [, need, lv] = RECIPES[st][i]; const c = { forge: 'blacksmith', wheel: 'potter', bench: 'carpenter' }[st]; return (!c || this.level(c) >= lv) && Object.entries(need).every(([k, n]) => this.count(k) >= n); }
  make(st, i, score) { if (!this.canMake(st, i)) return null; const [id, need] = RECIPES[st][i], c = { forge: 'blacksmith', wheel: 'potter', bench: 'carpenter' }[st]; Object.entries(need).forEach(([k, n]) => this.take(k, n)); if (c) this.xp(c, 6 + Math.round(8 * score)); if (c && score < .25) return { id: null }; const out = c && score >= .8 && id !== 'iron' ? id + '+' : id; this.give(out, 1); this.s.stats.made++; if (item(out).tool) this.s.flags.tool = 1; return { id: out }; }
  // ---- farming: s 0 wild, 1 tilled, 2 sown, 3 ripe; g growth hours; w hours of water left
  plotAction(i) { const p = this.s.plots[i]; return p.s === 0 ? 'till' : p.s === 1 ? 'sow' : p.s === 3 ? 'reap' : p.w < 3 ? 'water' : null; }
  plotWork(i) { const p = this.s.plots[i], a = this.plotAction(i), no = r => ({ no: r }); if (!this.s.flags.field) return no('field'); if (a === 'till') { if (!this.tool('hoe')) return no('hoe'); if (!this.use(6)) return no('energy'); p.s = 1; } else if (a === 'sow') { if (!this.has('seed')) return no('seed'); if (!this.use(2)) return no('energy'); this.take('seed'); Object.assign(p, { s: 2, g: 0, w: this.s.weather === 'rain' ? 14 : 0 }); this.s.flags.sown = (this.s.flags.sown || 0) + 1; } else if (a === 'water') { if (!this.use(2)) return no('energy'); p.w = 14; } else if (a === 'reap') { if (!this.tool('sickle')) return no('sickle'); if (!this.use(4)) return no('energy'); Object.assign(p, { s: 1, g: 0, w: 0 }); const n = 3 + Math.floor(this.level('farmer') / 2); this.give('paddy', n); this.give('seed', 1, true); this.s.stats.harvest += n; this.xp('farmer', 6); return { did: a, n }; } else return no('wait'); this.xp('farmer', 2); return { did: a }; }
  // ---- time
  tick(h) { const s = this.s; for (const p of s.plots) if (p.s === 2) { if (s.weather === 'rain') p.w = Math.max(p.w, 14); const d = Math.min(h, p.w); p.g += d; p.w -= d; if (p.g >= 26) p.s = 3; }
    s.hour += h; while (s.hour >= 24) { s.hour -= 24; this.newDay(); } s.wleft -= h; if (s.wleft <= 0) { const r = Math.random(); s.weather = s.weather === 'rain' ? 'cloud' : r < .52 ? 'clear' : r < .76 ? 'cloud' : 'rain'; s.wleft = s.weather === 'rain' ? 1.5 + Math.random() * 3 : 4 + Math.random() * 7; } }
  newDay() { const s = this.s; s.day++; for (const k in s.price) s.price[k] += (1 - s.price[k]) * .5; s.picked = {}; if (s.own.stall) { const n = 18 + 6 * this.level('merchant'); this.earn(n, true); s.flags.stallPay = (s.flags.stallPay || 0) + n; } }
  sleep() { const s = this.s, h = (s.hour < 6 ? 6 : 30) - s.hour; this.tick(h); s.hour = 6; s.energy = 100; s.flags.slept = 1; if (s.job?.until) s.job = null; }
  // ---- save
  data() { return { s: this.s, mem: this.mem }; }
  get met() { return CORE.filter(k => this.mem.met[k]).length; }
}
export { ITEMS };
