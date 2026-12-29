// One save slot in IndexedDB. If storage is blocked the game simply runs without it.
const open = () => new Promise((ok, no) => { const r = indexedDB.open('ancient-lanka', 1); r.onupgradeneeded = () => r.result.createObjectStore('save'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const run = async (mode, f) => { const db = await open(); try { return await new Promise((ok, no) => { const r = f(db.transaction('save', mode).objectStore('save')); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }); } finally { db.close(); } };
export const load = async () => { try { const s = await run('readonly', o => o.get('slot1')); return s && (s.v === 1 || s.v === 2) ? s : null; } catch { return null; } };
export const save = async s => { try { await run('readwrite', o => o.put({ v: 2, ...s }, 'slot1')); return true; } catch { return false; } };
export const clear = async () => { try { await run('readwrite', o => o.delete('slot1')); } catch { /* nothing saved */ } };
