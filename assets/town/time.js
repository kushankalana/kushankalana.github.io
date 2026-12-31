/* Which light the town is in now, by Sri Lanka time: dawn, day, dusk or night. */
(() => { const q = new URLSearchParams(location.search), h = q.has('h') ? +q.get('h') || 0 : ((Date.now() / 36e5 + 5.5) % 24 + 24) % 24; document.documentElement.dataset.time = h < 5.2 || h >= 18.9 ? 'night' : h < 7 ? 'dawn' : h < 16.7 ? 'day' : 'dusk'; })();
