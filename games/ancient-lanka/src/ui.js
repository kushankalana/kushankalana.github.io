// HTML interface: ola-leaf dialogue, notes, map, menu, prompts. All text is set with textContent.
import { PEOPLE } from './dialogue.js';
const $ = id => document.getElementById(id), el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };
export class UI {
  constructor() { this.en = true; for (const k of ['stick', 'nub', 'hud', 'prompt', 'talk', 'note', 'mapbox', 'menu', 'title', 'load', 'toast', 'marks', 'touch', 'veil']) this[k] = $(k); this.barks = new Map(); this.typing = null; }
  two(box, [si, en]) { box.replaceChildren(el('span', 'si', si)); if (this.en && en) box.append(el('span', 'en', en)); }
  toastMsg(line, ms = 3800) { if (this.toast.dataset.k === line[0] && this.toast.classList.contains('on')) return; this.toast.dataset.k = line[0]; this.two(this.toast, line); this.toast.classList.add('on'); clearTimeout(this.tt); this.tt = setTimeout(() => this.toast.classList.remove('on'), ms); }
  setPrompt(line) { const k = line ? line[0] : ''; if (this.pk === k + this.en) return; this.pk = k + this.en; this.prompt.hidden = !line; if (line) this.two($('ptext'), line); }
  setHud(period, goal, n) { const k = period[0] + goal[0] + n + this.en; if (this.hk === k) return; this.hk = k; $('period').textContent = period[0]; this.two($('goal'), goal); $('met').replaceChildren(...[0, 1, 2, 3, 4].map(i => el('i', i < n ? 'on' : ''))); $('met').setAttribute('aria-label', `${n} of 5 villagers met`); }
  // ---- talk
  openTalk(id) { const p = PEOPLE[id]; $('who').textContent = p.name[0]; $('role').textContent = this.en ? `${p.role[0]} · ${p.name[1]}, ${p.role[1]}` : p.role[0]; this.talk.hidden = false; document.body.classList.add('talking'); }
  closeTalk() { this.talk.hidden = true; this.typing = null; document.body.classList.remove('talking'); }
  say(line, opts, pick) {
    const box = $('line'); box.replaceChildren(); const si = el('p', 'si'), en = el('p', 'en', this.en ? line[1] : ''), units = [...new Intl.Segmenter('si', { granularity: 'grapheme' }).segment(line[0])].map(s => s.segment); si.setAttribute('aria-label', line[0]); const a = el('span', '', ''), b = el('span', 'ghost', line[0]); si.append(a, b); box.append(si, en); en.style.opacity = 0; $('opts').replaceChildren(); $('more').hidden = true;     // ghost text reserves the final size, so nothing jumps
    this.typing = { a, b, en, units, t: 0, n: 0, opts, pick, full: line[0] };
  }
  get isTyping() { return !!this.typing; }
  finish() { const t = this.typing; if (!t) return; t.a.textContent = t.full; t.b.textContent = ''; t.en.style.opacity = 1; this.typing = null; const box = $('opts'); if (t.opts) box.replaceChildren(...t.opts.map((o, i) => { const b = el('button', 'opt'); b.append(el('b', '', i + 1)); const s = el('span'); this.two(s, o[0]); b.append(s); b.onclick = () => t.pick(i); return b; })); else $('more').hidden = false; }
  tick(dt) { const t = this.typing; if (!t) return; t.t += dt * 34; const n = Math.min(t.units.length, Math.floor(t.t)); if (n !== t.n) { t.n = n; t.a.textContent = t.units.slice(0, n).join(''); t.b.textContent = t.units.slice(n).join(''); if (n > 3) t.en.style.opacity = 1; } if (n >= t.units.length) this.finish(); }
  // ---- history note
  showNote(n) { this.two($('ntitle'), n.title); this.two($('nknown'), n.known); this.two($('nmade'), n.made); this.note.hidden = false; $('nclose').focus({ preventScroll: true }); }
  // ---- floating labels
  bark(npc, line) { let b = this.barks.get(npc.id); if (!b) { b = el('div', 'bark'); this.marks.append(b); this.barks.set(npc.id, b); } this.two(b, line); b.npc = npc; b.life = 4.6; }
  float(dt, project, goal) {
    for (const b of this.barks.values()) { b.life -= dt; const r = b.npc.p.root.position, q = b.life > 0 && project(r.x, r.y + b.npc.headY + .42, r.z); b.style.display = q ? '' : 'none'; if (q) { b.style.transform = `translate(${q[0].toFixed(1)}px,${q[1].toFixed(1)}px) translate(-50%,-100%)`; b.style.opacity = Math.min(1, b.life * 2); } }
    const m = $('goalmark'); if (!goal) { m.style.display = 'none'; return; } const q = project(goal[0], goal[1], goal[2], true); m.style.display = ''; const W = innerWidth, H = innerHeight; let [x, y, front] = q; const in_ = front && x > 30 && x < W - 30 && y > 80 && y < H - 60; if (!in_) { if (!front) { x = W - x; y = H; } x = Math.max(34, Math.min(W - 34, x)); y = Math.max(120, Math.min(H * .62, y)); } m.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%)`; $('goaldist').textContent = goal[3] + ' m'; }
  // ---- map
  drawMap(L, player, npcs, met, notes, read) {
    const c = $('map'), W = c.clientWidth || 320, dpr = Math.min(2, devicePixelRatio || 1); c.width = c.height = W * dpr; const g = c.getContext('2d'); g.scale(dpr, dpr); const vx = -112, vz = -112, vs = 224, k = W / vs, X = x => (x - vx) * k, Z = z => (z - vz) * k; const im = this.img ||= Object.assign(new Image(), { src: 'assets/world/ground.jpg' }); const go = () => { const s = im.width / L.size; g.drawImage(im, (vx + L.size / 2) * s, (vz + L.size / 2) * s, vs * s, vs * s, 0, 0, W, W); g.fillStyle = 'rgba(216,184,120,.30)'; g.fillRect(0, 0, W, W);
      g.save(); g.beginPath(); g.ellipse(X(L.tank.x), Z(L.tank.z), L.tank.rx * k * .97, L.tank.rz * k * .97, 0, 0, 7); g.fillStyle = '#5d7f7a'; g.fill(); g.restore(); g.fillStyle = '#7a4a24'; for (const h of [...L.houses, L.shop, L.smithy]) { g.save(); g.translate(X(h.x), Z(h.z)); g.rotate(-h.r); g.fillRect(-(h.w || 5) * k / 2, -(h.d || 4) * k / 2, (h.w || 5) * k, (h.d || 4) * k); g.restore(); } g.fillStyle = '#f7efdc'; g.beginPath(); g.arc(X(L.stupa.x), Z(L.stupa.z), 6 * k, 0, 7); g.fill(); g.fillStyle = '#5b5a52'; g.beginPath(); g.arc(X(L.rock.x), Z(L.rock.z), 4 * k, 0, 7); g.fill(); g.fillStyle = '#4c3018'; g.fillRect(X(-41), Z(-98) - 1.5, 82 * k, 3);
      g.font = '600 13px "Noto Sans Sinhala",sans-serif'; g.textAlign = 'center'; g.lineJoin = 'round'; const tx = (s, x, z, dy = 0) => { g.strokeStyle = 'rgba(244,228,190,.92)'; g.lineWidth = 3.5; g.strokeText(s, X(x), Z(z) + dy); g.fillStyle = '#2a1608'; g.fillText(s, X(x), Z(z) + dy); }; tx('වැව', -90, 4); tx('කුඹුරු', -32, 34); tx('දාගැබ', L.stupa.x, L.stupa.z, 26); tx('ගල', L.rock.x, L.rock.z, 20); tx('↑ අනුරාධපුරය', 62, -101);
      for (const n of npcs) { const r = n.p.root.position, x = X(r.x), z = Z(r.z); g.beginPath(); g.arc(x, z, 5.5, 0, 7); g.fillStyle = met[n.id] ? '#3f6b3a' : '#b3301c'; g.fill(); g.lineWidth = 2; g.strokeStyle = '#fff4d8'; g.stroke(); tx(met[n.id] ? n.info.name[0] : '?', r.x, r.z, n.id === 'farmer' ? 19 : -10); }
      g.save(); g.translate(X(player.pos.x), Z(player.pos.z)); g.rotate(Math.PI - player.yaw); g.beginPath(); g.moveTo(0, -10); g.lineTo(7, 8); g.lineTo(0, 4); g.lineTo(-7, 8); g.closePath(); g.fillStyle = '#fff'; g.strokeStyle = '#2a1608'; g.lineWidth = 2; g.stroke(); g.fill(); g.restore(); }; im.complete && im.width ? go() : im.onload = go;
  }
}
export { $, el };
