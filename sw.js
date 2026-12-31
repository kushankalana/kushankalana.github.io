/* The site no longer keeps a copy of itself in the browser. This file only cleans up what an earlier version left. */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('kk-tools-')).map(x => caches.delete(x)))).then(() => self.registration.unregister())); });
