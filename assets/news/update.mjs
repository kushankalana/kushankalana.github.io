/* Collects Sri Lankan news headlines. GitHub runs this by itself every half hour (see .github/workflows/news.yml).
   It keeps only the headline, the time and the link. It never copies articles or photos. Created by Kushan Kalana. */
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
/* To add a site, add a line with its own public RSS feed. To take a site off, delete its line. */
export const SOURCES = [
  { id: 'gov', l: 'si', url: 'https://sinhala.news.lk/news?format=feed&type=rss', host: 'news.lk' },
  { id: 'divaina', l: 'si', url: 'https://divaina.lk/feed/', host: 'divaina.lk' },
  { id: 'newswire', l: 'en', url: 'https://www.newswire.lk/feed/', host: 'newswire.lk' },
  { id: 'economynext', l: 'en', url: 'https://economynext.com/feed/', host: 'economynext.com' },
  { id: 'goven', l: 'en', url: 'https://www.news.lk/news?format=feed&type=rss', host: 'news.lk' },
];
/* Headlines about killings, abuse and named suspects are left out: this is a family site, and they can name people who are not yet proved guilty. */
const SKIP = /මරා|මරණ|ඝාතන|වෙඩි|මිනීමැරු|දූෂණ|අපචාර|ලිංගික|හෙරොයින්|අයිස්|මත්ද්‍රව්‍ය|පාතාල|සිය දිවි|සැකකරු|අත්අඩංගු|කුඩු|\b(kill(ed|s|ing)?|murder\w*|rape\w*|sex\w*|suicide|dead|death\w*|shot|shooting|stabb\w*|drug\w*|heroin|arrest\w*|suspect\w*|abuse\w*|blackmail|underworld|remand\w*)\b/i;
const text = s => String(s || '').replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').replace(/<[^>]+>/g, '').replace(/&#(x?)([0-9a-f]+);/gi, (m, x, n) => { try { return String.fromCodePoint(parseInt(n, x ? 16 : 10)); } catch { return ''; } }).replace(/&quot;/g, '"').replace(/&apos;|&rsquo;|&lsquo;/g, '’').replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const tag = (x, t) => { const m = x.match(new RegExp(`<${t}(?:\\s[^>]*)?>([\\s\\S]*?)</${t}>`, 'i')); return m ? text(m[1]) : ''; };
export function read(xml, s, now = Date.now()) {
  return (xml.match(/<item[\s>][\s\S]*?<\/item>/gi) || []).map(x => { const u = tag(x, 'link'), t = tag(x, 'title'); let d = Date.parse(tag(x, 'pubDate')); if (d > now) d = d - now < 7 * 36e5 ? now : NaN; let host = ''; try { const q = new URL(u); host = /^https?:$/.test(q.protocol) ? q.hostname : ''; } catch {} return { s: s.id, l: s.l, t, u, d, host }; })
    .filter(x => x.t.length > 7 && x.t.length < 240 && (x.host === s.host || x.host.endsWith('.' + s.host)) && isFinite(x.d) && now - x.d < 7 * 864e5 && !SKIP.test(x.t))
    .slice(0, 20).map(({ host, ...x }) => x);
}
async function main(out, old) {
  let last = { items: [] }; try { const r = await fetch(old + '?' + Date.now()); if (r.ok) last = await r.json(); } catch {}
  const items = [], ok = [];
  for (const s of SOURCES) { try { const r = await fetch(s.url, { headers: { 'user-agent': 'KushanKalanaNews/1.0 (+https://kushankalana.github.io/news/)', accept: 'application/rss+xml, application/xml, text/xml' }, signal: AbortSignal.timeout(25000) }); if (!r.ok) throw new Error(r.status); const l = read(await r.text(), s); if (!l.length) throw new Error('empty'); items.push(...l); ok.push(s.id); console.log(s.id, l.length); } catch (e) { console.log(s.id, 'not reached:', e.message); items.push(...last.items.filter(x => x.s === s.id && Date.now() - x.d < 3 * 864e5)); } }
  const seen = new Set(), list = items.filter(x => !seen.has(x.u) && seen.add(x.u)).sort((a, b) => b.d - a.d).slice(0, 80);
  mkdirSync(dirname(out), { recursive: true }); writeFileSync(out, JSON.stringify({ at: Date.now(), ok, items: list })); console.log('headlines', list.length); if (!list.length) process.exit(1);
}
if (process.argv[2]) await main(process.argv[2], process.argv[3] || '');
