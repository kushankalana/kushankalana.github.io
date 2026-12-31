/* The cloth behind every other page: quieter, and in the colours of the part it belongs to. */
(() => { const c = document.getElementById('cloth'), t = document.querySelector('.top'); if (c && window.KK_CLOTH) KK_CLOTH.start(c, { look: document.body.dataset.look || 'home', calm: t, quiet: true }); })();
