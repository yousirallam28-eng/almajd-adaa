/* أداء — معهد المجد · service worker (offline shell + cache busting) */
const V = 'almajd-v10';
const CORE = ['./', './index.html', './manifest.webmanifest', './styles-v4.css', './styles-v5.css',
  './icon-192.png', './icon-512.png', './icon-maskable-512.png', './apple-touch-icon.png',
  './plex-ar-400-arabic.woff2', './plex-ar-600-arabic.woff2', './plex-ar-700-arabic.woff2'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(CORE)).then(() => self.skipWaiting()).catch(() => self.skipWaiting()));
});

self.addEventListener('message', e => { if (e.data === 'skip-waiting') self.skipWaiting(); });

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;            /* supabase / fonts / cdn: على الشبكة زي ما هي */

  if (req.mode === 'navigate') {   /* الصفحة: من الشبكة دايمًا ومن غير كاش. الكاش بس لو النت مقطوع فعلاً */
    e.respondWith(
      fetch(req, {cache: 'no-store'}).then(r => {
        const c = r.clone();
        caches.open(V).then(x => x.put('./index.html', c)).catch(() => {});
        return r;
      }).catch(() => {
        if (self.navigator && self.navigator.onLine === false) {
          return caches.match('./index.html').then(r => r || caches.match('./'));
        }
        return new Response('', {status: 503, statusText: 'offline'});
      })
    );
    return;
  }

  e.respondWith(
    caches.match(req).then(hit => hit || fetch(req).then(r => {
      if (r && r.ok) { const c = r.clone(); caches.open(V).then(x => x.put(req, c)).catch(() => {}); }
      return r;
    }).catch(() => hit))
  );
});
