/* On every page: remembers the last pages opened (only in this browser), the mistake form, and notices that end on a date. Created by Kushan Kalana. */
(() => {
const $ = s => document.querySelector(s), K = 'kk-recent', root = document.documentElement, en = () => root.lang === 'en';
const get = () => { try { const l = JSON.parse(localStorage.getItem(K)); return Array.isArray(l) ? l.filter(x => /^(tools|help)\/[a-z0-9-]+$|^studio#[a-z0-9-]+$/.test(x)) : []; } catch (e) { return []; } }, put = l => { try { localStorage.setItem(K, JSON.stringify(l.slice(0, 12))); } catch (e) {} };
const seen = k => put([k, ...get().filter(x => x !== k)]);
const m = location.pathname.match(/\/(tools|help)\/([a-z0-9-]+)\//); if (m) seen(m[1] + '/' + m[2]);
if (/\/studio\//.test(location.pathname)) { const s = () => { const h = location.hash.slice(1); if (/^[a-z0-9-]+$/.test(h)) seen('studio#' + h); }; s(); addEventListener('hashchange', s); }

/* notices that stop being true after a date */
const now = new Date(), day = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`; document.querySelectorAll('[data-until]').forEach(e => { if (day > e.dataset.until) e.hidden = true; });

/* the home page: what you used last. Names and icons come from the links already on the page. */
const box = $('#recent'); if (box) {
  const list = box.querySelector('ul'), draw = () => { const a = []; for (const k of get()) { const h = k.startsWith('studio') ? 'studio/index.html#' + k.slice(7) : k + '/index.html', o = [...document.querySelectorAll(`a[data-k][href="${h}"]`)][0]; if (!o) continue; const l = document.createElement('a'), i = o.querySelector('svg.em'), t = o.querySelectorAll('b'); l.href = h; if (i) l.append(i.cloneNode(true)); t.forEach(b => l.append(b.cloneNode(true))); const li = document.createElement('li'); li.append(l); a.push(li); if (a.length === 6) break; } list.replaceChildren(...a); box.hidden = !a.length; };
  draw(); addEventListener('pageshow', draw); box.querySelector('button').addEventListener('click', () => { put([]); draw(); });
}

/* privacy page: remove everything this site kept in the browser */
const wipe = $('#wipe'); if (wipe) wipe.addEventListener('click', () => { if (wipe.dataset.sure !== '1') { wipe.dataset.sure = '1'; wipe.querySelectorAll('span').forEach((s, i) => { s.textContent = i ? 'Press again to delete it all' : 'ඔක්කොම මකන්න ආයෙත් ඔබන්න'; }); return; } try { Object.keys(localStorage).forEach(k => { if (k.startsWith('kk')) localStorage.removeItem(k); }); } catch (e) {} wipe.disabled = true; wipe.querySelectorAll('span').forEach((s, i) => { s.textContent = i ? 'Deleted' : 'මැකුවා'; }); });

/* report form: nothing is sent from here; it opens the visitor's own mail */
const f = $('#rep'); if (f) {
  const TO = 'Kushankalanak@outlook.com', w = f.querySelector('#where'), t = f.querySelector('#what'), from = new URLSearchParams(location.search).get('p') || ''; if (/^[a-z0-9/-]{1,80}$/.test(from)) w.value = from;
  const kind = () => f.querySelector('input[name=kind]:checked').value, sub = () => `Yaluwa: ${kind()}${w.value ? ' (' + w.value.slice(0, 80) + ')' : ''}`, text = () => `${t.value.trim()}\n\n${w.value ? 'Page: ' + w.value + '\n' : ''}${kind()}`, ok = () => { const g = !!t.value.trim(); f.querySelector('.bad').hidden = g; if (!g) t.focus(); return g; }, q = encodeURIComponent;
  f.querySelector('#mailto').addEventListener('click', e => { if (!ok()) { e.preventDefault(); return; } e.currentTarget.href = `mailto:${TO}?subject=${q(sub())}&body=${q(text())}`; });
  f.querySelector('#gmail').addEventListener('click', e => { if (!ok()) { e.preventDefault(); return; } e.currentTarget.href = `https://mail.google.com/mail/?view=cm&to=${TO}&su=${q(sub())}&body=${q(text())}`; });
  f.querySelector('#copy').addEventListener('click', async e => { if (!ok()) return; const b = e.currentTarget, v = `${TO}\n${sub()}\n\n${text()}`; try { await navigator.clipboard.writeText(v); } catch (x) { return; } b.classList.add('done'); b.querySelectorAll('span').forEach((s, i) => { s.textContent = i ? 'Copied' : 'Copy වුණා'; }); });
  f.addEventListener('submit', e => e.preventDefault());
}
})();
