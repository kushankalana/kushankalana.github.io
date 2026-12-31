/* Page behaviour: language, menu, titles that fold up. */
(() => {
const root = document.documentElement, $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

// language
const lang = $('#lang');
function speak(l) { root.lang = l; lang.textContent = l === 'si' ? 'English' : 'සිංහල'; lang.lang = l === 'si' ? 'en' : 'si'; try { localStorage.setItem('kk-lang', l); } catch (e) {} const w = document.getElementById('who'); w.placeholder = l === 'si' ? 'යාළුවගේ නම' : 'A friend’s name'; dispatchEvent(new Event('site:layout')); paint(); }
lang.addEventListener('click', () => { const k = scrollY / Math.max(1, root.scrollHeight - innerHeight); speak(root.lang === 'si' ? 'en' : 'si'); scrollTo({ top: k * (root.scrollHeight - innerHeight), behavior: 'instant' }); });

// menu on phones
const menu = $('#menu'), open = v => { root.classList.toggle('open', v); menu.setAttribute('aria-expanded', v); };
menu.addEventListener('click', () => open(!root.classList.contains('open')));
$$('.links a').forEach(a => a.addEventListener('click', () => open(false)));
addEventListener('keydown', e => { if (e.key === 'Escape' && root.classList.contains('open')) { open(false); menu.focus(); } });

// titles fold up from the page, word by word
const signs = $$('.hero h1,.page h2'); if (!calm) signs.forEach(h => { let i = 0; const walk = n => [...n.childNodes].forEach(c => { if (c.nodeType === 3) { const f = document.createDocumentFragment(); c.textContent.split(/(\s+)/).forEach(w => { if (!w.trim()) { f.append(w); return; } const s = document.createElement('span'); s.className = 'sign'; s.textContent = w; s.style.setProperty('--i', i++); f.append(s); }); c.replaceWith(f); } else if (c.nodeType === 1) { i = 0; walk(c); } }); walk(h); });

const works = $$('.work'), secs = $$('[data-scene]'), links = $$('.links a');
const marks = [['#home', '.hero'], ['#works', '#works'], ['#game', '#game'], ['#chess', '#chess'], ['#studio', '#studio'], ['#wish', '#wish'], ['#about', '#about'], ['#contact', '#contact']].map(([h, s]) => [h, $(s)]);
let queued = false;
function paint() {
  queued = false; const h = innerHeight;
  signs.forEach(s => { const b = s.getBoundingClientRect(), v = b.top < h * .86 && b.bottom > 0; if (v !== s.classList.contains('seen')) s.classList.toggle('seen', v); });
  let here = marks[0][0], n = 0; marks.forEach(([id, el], i) => { if (el.getBoundingClientRect().top < h * .57) { here = id; n = i; } });
  links.forEach(a => a.getAttribute('href') === here ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
}
const ask = () => { if (!queued) { queued = true; requestAnimationFrame(paint); } };
addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask); addEventListener('load', ask);

// my four pages: one is open, and its screen comes to the front of the planet
let face = 0, held = calm, seen = false; const btns = works.map(w => w.querySelector('button')), pick = i => { face = i; works.forEach((w, k) => { w.classList.toggle('on', k === i); btns[k].setAttribute('aria-expanded', k === i); w.querySelector('.more').inert = k !== i; }); dispatchEvent(new CustomEvent('face', { detail: i })); };
btns.forEach((b, i) => b.addEventListener('click', () => { held = true; pick(i); })); const box = $('.list'); box.addEventListener('focusin', () => { held = true; }); box.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') held = true; }); box.addEventListener('pointerleave', () => { if (!calm && !box.contains(document.activeElement)) held = false; });
new IntersectionObserver(e => { seen = e[0].isIntersecting; }, { threshold: .4 }).observe(box); setInterval(() => { if (seen && !held && !document.hidden) pick((face + 1) % works.length); }, 5200); pick(0);

$('#year').textContent = new Date().getFullYear();
// a name written in light, and a link that carries it
const who = $('#who'), wa = $('#wa'), OCC = { ny: ['සුබ අලුත් අවුරුද්දක්', 'Happy New Year'], bd: ['සුබ උපන්දිනයක්', 'Happy Birthday'], lv: ['ආදරෙයි', 'With love'], ty: ['බොහොම ස්තුතියි', 'Thank you'] }, si = s => /[\u0D80-\u0DFF]/.test(s), occ = () => $('input[name=occ]:checked').value;
const year = () => { const d = new Date(); return String(d.getFullYear() + (d.getMonth() > 5 ? 1 : 0)); };
function link() { const n = who.value.trim(); const base = /^https?:$/.test(location.protocol) && !/claude/.test(location.host) ? location.origin + location.pathname : 'https://kushankalana.github.io/'; return base + '#wish=' + encodeURIComponent(n) + '~' + occ(); }
function light() { const n = who.value.trim(), g = OCC[occ()][n ? (si(n) ? 0 : 1) : root.lang === 'si' ? 0 : 1]; dispatchEvent(new CustomEvent('wish', { detail: n ? [n, g] : occ() === 'ny' ? [year(), g] : [g] })); wa.href = 'https://wa.me/?text=' + encodeURIComponent((n ? n + ', ' : '') + g + '! ✨ ' + link()); }
$('#wishform').addEventListener('submit', e => { e.preventDefault(); who.blur(); light(); }); $$('input[name=occ]').forEach(r => r.addEventListener('change', light)); let wt = 0; who.addEventListener('input', () => { clearTimeout(wt); wt = setTimeout(light, 700); });
$('#cp').addEventListener('click', async () => { let ok = 0; try { await navigator.clipboard.writeText(link()); ok = 1; } catch (e) {} $('#wnote').textContent = ok ? (root.lang === 'si' ? 'Link එක copy වුණා. දැන් යවන්න.' : 'Link copied. Now send it.') : link(); });
function fromLink() { const m = location.hash.match(/^#wish=([^~]*)~?(\w*)/); if (!m) return; try { who.value = decodeURIComponent(m[1]).slice(0, 22); } catch (e) {} const r = $(`input[name=occ][value="${m[2]}"]`); if (r) r.checked = true; setTimeout(() => $('#wish').scrollIntoView({ behavior: 'instant' }), 60); }
addEventListener('hashchange', () => { fromLink(); light(); }); fromLink(); const go = () => light(); document.fonts ? Promise.all([document.fonts.load('800 90px "Gemunu Libre"', 'Aසු')]).then(go, go) : go();

let saved = 'si'; try { saved = localStorage.getItem('kk-lang') || 'si'; } catch (e) {}
speak(saved === 'en' ? 'en' : 'si');
})();
