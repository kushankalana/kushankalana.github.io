/* The "today" panel on the home page and the tools page: date, next holiday, search and the most used tools.
   Also: the language button on tool pages. Created by Kushan Kalana. */
(() => {
const BASE = new URL('../../', document.currentScript.src).href, root = document.documentElement, $ = s => document.querySelector(s);
const el = (n, c, ...k) => { const e = document.createElement(n); if (c) e.className = c; k.flat().forEach(x => x != null && e.append(x)); return e; };
const T = p => Array.isArray(p) ? p[root.lang === 'en' ? 1 : 0] : p;
const MO = [['ජනවාරි', 'January'], ['පෙබරවාරි', 'February'], ['මාර්තු', 'March'], ['අප්‍රේල්', 'April'], ['මැයි', 'May'], ['ජූනි', 'June'], ['ජූලි', 'July'], ['අගෝස්තු', 'August'], ['සැප්තැම්බර්', 'September'], ['ඔක්තෝබර්', 'October'], ['නොවැම්බර්', 'November'], ['දෙසැම්බර්', 'December']], WD = [['ඉරිදා', 'Sunday'], ['සඳුදා', 'Monday'], ['අඟහරුවාදා', 'Tuesday'], ['බදාදා', 'Wednesday'], ['බ්‍රහස්පතින්දා', 'Thursday'], ['සිකුරාදා', 'Friday'], ['සෙනසුරාදා', 'Saturday']];
const own = $('body[data-tool],body[data-hub]'); /* the home page has its own language button */
if (own) { const b = $('#lang'), speak = l => { root.lang = l; b.textContent = l === 'si' ? 'English' : 'සිංහල'; b.lang = l === 'si' ? 'en' : 'si'; }; let l = 'si'; try { l = localStorage.getItem('kk-lang') === 'en' ? 'en' : 'si'; } catch (e) {} speak(l); b.addEventListener('click', () => { l = root.lang === 'si' ? 'en' : 'si'; try { localStorage.setItem('kk-lang', l); } catch (e) {} speak(l); }); }

const LIST = [...KK_TOOLS.map(t => ({ ...t, u: `${BASE}tools/${t.slug}/index.html` })), ...KK_AI.map(t => ({ ...t, ai: 1, u: `${BASE}studio/index.html#${t.id}` }))], of = (i, ai) => LIST.find(t => t.id === i && !!t.ai === !!ai);
const TOP = [of('light'), of('water'), of('nic'), of('scan'), of('pdfsmall'), of('cv'), of('passport'), of('epf'), of('mail', 1), of('learn', 1)];
const flat = s => s.toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim();
LIST.forEach(t => { t.s = flat([...t.n, ...(t.d || []), t.k].join(' ')); t.h = flat(t.n.join(' ') + ' ' + t.k); });
function find(q) { const w = flat(q).split(' ').filter(Boolean); if (!w.length) return []; return LIST.map(t => { let s = 0; for (const x of w) { if ((' ' + t.h).includes(' ' + x)) s += 3; else if (t.h.includes(x)) s += 2; else if (t.s.includes(x)) s += 1; } return [s, t]; }).filter(x => x[0]).sort((a, b) => b[0] - a[0]).slice(0, 7).map(x => x[1]); }
const orb = (t, i) => { const a = el('a', 'orb o' + i % 5, el('i', ''), el('span', '', T(t.n))); a.href = t.u; return a; };

const mounts = []; function mount(box) {
  const now = new Date(), day0 = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()), left = d => { const [y, m, x] = d.split('-').map(Number); return Math.round((Date.UTC(y, m - 1, x) - day0) / 864e5); }, wd = d => { const [y, m, x] = d.split('-').map(Number); return WD[new Date(y, m - 1, x).getDay()]; };
  const H = KK_RATES.holidays.list, nx = H.find(h => left(h[0]) >= 0), py = H.find(h => h[3] === 'p' && left(h[0]) >= 0), say = (h, si, en) => { const n = left(h[0]); return n === 0 ? T([`අද ${h[1]}`, `Today is ${h[2]}`]) : T([`${si}: ${h[1]}, ${n === 1 ? 'හෙට' : `තව දවස් ${n}යි`} (${wd(h[0])[0]})`, `${en}: ${h[2]}, ${n === 1 ? 'tomorrow' : `in ${n} days`} (${wd(h[0])[1]})`]); };
  const info = el('div', 'info', el('b', '', `${T(WD[now.getDay()])}, ${now.getFullYear()} ${T(MO[now.getMonth()])}`)); if (nx) info.append(el('span', '', say(nx, 'ඊළඟ නිවාඩුව', 'Next holiday'))); if (py && py !== nx) info.append(el('span', '', say(py, 'ඊළඟ පෝය', 'Next poya'))); const when = el('a', 'when', el('strong', '', String(now.getDate())), info); when.href = of('holidays').u;
  const i = el('input'), r = el('div', 'hits'), id = 'find' + mounts.length; i.type = 'search'; i.id = id; i.autocomplete = 'off'; i.placeholder = T(['මොකක්ද කරන්න ඕන? උදා: light bill, photo, CV', 'What do you need? e.g. light bill, photo, CV']); i.setAttribute('aria-label', T(['Tool එකක් හොයන්න', 'Find a tool']));
  const tiles = el('div', 'orbs', TOP.map(orb)); i.addEventListener('input', () => { const f = find(i.value); r.replaceChildren(...f.map((t, k) => orb(t, k))); if (i.value.trim() && !f.length) r.append(el('p', '', T(['ඒ වගේ එකක් හම්බවුණේ නෑ. වෙන වචනයක් දාලා බලන්න.', 'Nothing found. Try another word.']))); tiles.hidden = !!i.value.trim(); }); const f = el('form', 'find', i, r); f.setAttribute('role', 'search'); f.addEventListener('submit', e => { e.preventDefault(); const a = r.querySelector('a'); if (a) location.href = a.href; });
  const acts = el('div', 'acts'); if (!document.body.dataset.hub) { const a = el('a', 'go', T([`Tools ඔක්කොම බලන්න (${KK_TOOLS.length})`, `See all ${KK_TOOLS.length} tools`])); a.href = BASE + 'tools/index.html'; acts.append(a); } const old = box.querySelector('input'), val = old && old.value; box.replaceChildren(when, f, tiles, acts); if (val) { i.value = val; i.dispatchEvent(new Event('input')); } }
function hub(box) { const G = [['Photo සහ PDF', 'Photos and PDF'], ['සිංහල සහ අකුරු', 'Sinhala and text'], ['Business සහ රස්සාව', 'Business and jobs'], ['සල්ලි සහ bills', 'Money and bills'], ['හැමදාම ඕන වෙන', 'Everyday']], card = (t, c) => { const a = el('a', 'tcard', el('b', '', T(t.n)), t.d ? el('span', '', T(t.d)) : null); a.href = t.u; return a; }; box.replaceChildren(...[4, 0, 3, 2, 1].map(g => el('section', 'band g' + g, el('h2', '', T(G[g])), el('div', 'cards', LIST.filter(t => !t.ai && t.g === g).map(card)))), el('section', 'band g1', el('h2', '', T(['AI එකෙන් කරගන්න', 'Done by AI'])), el('div', 'orbs', LIST.filter(t => t.ai).map(orb)))); }
document.querySelectorAll('[data-today]').forEach(b => { mounts.push(() => mount(b)); }); document.querySelectorAll('[data-all]').forEach(b => { mounts.push(() => hub(b)); });
const all = () => { mounts.forEach(f => f()); dispatchEvent(new Event('site:layout')); }; all(); new MutationObserver(all).observe(root, { attributes: true, attributeFilter: ['lang'] });
/* old links such as tools/index.html#loan */
if (document.body.dataset.hub && location.hash) { const t = of(location.hash.slice(1)); if (t) location.replace(t.u); }
/* An earlier version kept a copy of the site in the browser. Remove that. */
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.getRegistrations().then(l => l.forEach(r => { if (r.scope === BASE) r.unregister(); })).catch(() => {});
if (window.caches) caches.keys().then(k => k.forEach(x => { if (x.startsWith('kk-tools-')) caches.delete(x); })).catch(() => {});
})();
