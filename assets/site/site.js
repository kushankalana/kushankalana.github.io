/* Page behaviour: language, menu, the gate into Ancient Lanka, words that light up. */
(() => {
const root = document.documentElement, $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));

// language
const lang = $('#lang');
function speak(l) { root.lang = l; lang.textContent = l === 'si' ? 'English' : 'සිංහල'; lang.lang = l === 'si' ? 'en' : 'si'; try { localStorage.setItem('kk-lang', l); } catch (e) {} dispatchEvent(new Event('site:layout')); paint(); }
lang.addEventListener('click', () => { const k = scrollY / Math.max(1, root.scrollHeight - innerHeight); speak(root.lang === 'si' ? 'en' : 'si'); scrollTo({ top: k * (root.scrollHeight - innerHeight), behavior: 'instant' }); });

// menu on phones
const menu = $('#menu'), open = v => { root.classList.toggle('open', v); menu.setAttribute('aria-expanded', v); };
menu.addEventListener('click', () => open(!root.classList.contains('open')));
$$('.links a').forEach(a => a.addEventListener('click', () => open(false)));
addEventListener('keydown', e => { if (e.key === 'Escape' && root.classList.contains('open')) { open(false); menu.focus(); } });

// the name, letter by letter
let n = 0; $$('.hero h1 .line').forEach(l => { const s = l.textContent; l.textContent = ''; [...s].forEach(c => { const i = document.createElement('i'); i.textContent = c; i.style.setProperty('--i', n++); l.append(i); }); });

// titles hang down on strings and swing until they settle
const signs = $$('.lead h2,.work h3,.gate h2,.chess h2,.studio h2,.about h2,.contact h2'); if (!calm) signs.forEach(h => { let i = 0; const walk = n => [...n.childNodes].forEach(c => { if (c.nodeType === 3) { const f = document.createDocumentFragment(); c.textContent.split(/(\s+)/).forEach(w => { if (!w.trim()) { f.append(w); return; } const s = document.createElement('span'); s.className = 'sign'; s.textContent = w; s.style.setProperty('--i', i++); f.append(s); }); c.replaceWith(f); } else if (c.nodeType === 1) { i = 0; walk(c); } }); walk(h); });

// words that light up while you read
const lit = $$('.about p'); lit.forEach(p => { const w = p.textContent.trim().split(/\s+/); p.textContent = ''; w.forEach(t => { const s = document.createElement('span'); s.textContent = t; p.append(s, ' '); }); });

const works = $$('.work'), gate = $('.gate'), stage = $('#ancient'), links = $$('.links a');
const marks = [['#home', '.hero'], ['#work', '#works'], ['#game', '#ancient'], ['#chess', '#chess'], ['#studio', '#studio'], ['#about', '#about'], ['#contact', '#contact']].map(([h, s]) => [h, $(s)]);
let queued = false;
function paint() {
  queued = false; const h = innerHeight, w = innerWidth;
  works.forEach(e => { const r = e.getBoundingClientRect(); e.classList.toggle('on', r.top < h * .42 && r.top > -h * .3); });
  const r = stage.getBoundingClientRect();
  if (!calm) {
    // the arch grows from a doorway to the whole screen
    const k = clamp(-r.top / (h * 1.0)), rise = clamp((h - r.top) / h), e = 1 - Math.pow(1 - k, 2.2), aw = Math.min(w * .56, h * .46), side = (w - aw) / 2 * (1 - e);
    const g = gate.style; g.setProperty('--s', side + 'px'); g.setProperty('--t', h * .16 * (1 - e) + 'px'); g.setProperty('--b', '0px'); g.setProperty('--r', (w / 2 - side) * (1 - Math.pow(e, 6)) + 'px');
    g.setProperty('--z', 1.38 - .34 * e - .0 * rise); g.setProperty('--o', clamp((k - .62) / .36)); root.classList.toggle('gate-open', k >= 1); gate.style.pointerEvents = k > .8 ? '' : 'none';
  }
  signs.forEach(s => { const b = s.getBoundingClientRect(), g = s.closest('.gate'), v = b.top < h * .8 && b.bottom > 0 && (!g || -r.top > h * .72); if (v !== s.classList.contains('seen')) s.classList.toggle('seen', v); });
  lit.forEach(p => { const b = p.getBoundingClientRect(); if (!b.height || calm) return; const q = clamp((h * .82 - b.top) / (b.height + h * .28)), s = p.children; for (let i = 0; i < s.length; i++) s[i].style.setProperty('--a', (.28 + .72 * clamp(q * (s.length + 6) - i, 0, 6) / 6).toFixed(2)); });
  let here = marks[0][0]; for (const [id, el] of marks) if (el.getBoundingClientRect().top < h * .5) here = id;
  links.forEach(a => a.getAttribute('href') === here ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
}
const ask = () => { if (!queued) { queued = true; requestAnimationFrame(paint); } };
addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask); addEventListener('load', ask);

if (!calm && matchMedia('(hover:hover) and (pointer:fine)').matches) addEventListener('pointermove', e => { root.style.setProperty('--mx', (e.clientX / innerWidth * 2 - 1).toFixed(3)); root.style.setProperty('--my', (e.clientY / innerHeight * 2 - 1).toFixed(3)); }, { passive: true });

$('#year').textContent = new Date().getFullYear();
let saved = 'si'; try { saved = localStorage.getItem('kk-lang') || 'si'; } catch (e) {}
speak(saved === 'en' ? 'en' : 'si');
})();
