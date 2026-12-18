/* أداء — معهد المجد · service worker (offline shell + cache busting) */
const V = 'almajd-v19';
const CORE = ['./', './index.html', './manifest.webmanifest', './styles-v4.css', './styles-v5.css',
  './icon-192.png', './icon-512.png', './icon-maskable-512.png', './apple-touch-icon.png',
  './plex-ar-400-arabic.woff2', './plex-ar-600-arabic.woff2', './plex-ar-700-arabic.woff2'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(CORE)).then(() => self.skipWaiting()).catch(() => self.skipWaiting()));
});

self.addEventListener('message', e => {
  if (e.data === 'skip-waiting') self.skipWaiting();
  if (e.data === 'version' && e.source) { try { e.source.postMessage({swVersion: V}); } catch (err) {} }
});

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


/* ---------- إشعارات خارج التطبيق ---------- */
function chatMuted() {
  return new Promise(function (res) {
    try {
      var req = indexedDB.open('almajd-flags', 1);
      req.onupgradeneeded = function () { try { req.result.createObjectStore('f'); } catch (e) {} };
      req.onsuccess = function () {
        try {
          var g = req.result.transaction('f', 'readonly').objectStore('f').get('chat-mute');
          g.onsuccess = function () { res(!!g.result); };
          g.onerror = function () { res(false); };
        } catch (e) { res(false); }
      };
      req.onerror = function () { res(false); };
    } catch (e) { res(false); }
  });
}

self.addEventListener('push', function (e) {
  var d = {};
  try { d = e.data ? e.data.json() : {}; } catch (err) { try { d = {title: 'إشعار', body: e.data.text()}; } catch (e2) { d = {}; } }
  var isChat = d.tag === 'chat' || String(d.url || '').indexOf('chat:') === 0;
  e.waitUntil(chatMuted().then(function (muted) {
    if (isChat && muted) return;
    return self.registration.showNotification(d.title || 'إشعار جديد', {
      body: d.body || '',
      icon: 'https://yousirallam28-eng.github.io/almajd-adaa/notif-icon-192.png',
      badge: 'https://yousirallam28-eng.github.io/almajd-adaa/badge.png',
      tag: d.tag || undefined,
      renotify: !!d.tag,
      vibrate: [90, 40, 90],
      data: {url: d.url || './'},
      dir: 'rtl',
      lang: 'ar'
    });
  }));
});

self.addEventListener('notificationclick', function (e) {
  e.notification.close();
  var url = (e.notification.data && e.notification.data.url) || './';
  var hash = url.indexOf('chat:') === 0 ? '#' + url : (url.charAt(0) === '#' ? url : '#' + url);
  e.waitUntil((async function () {
    var all = await clients.matchAll({type: 'window', includeUncontrolled: true});
    for (var i = 0; i < all.length; i++) {
      var c = all[i];
      if (c.url.indexOf(self.registration.scope) === 0) {
        try { await c.focus(); } catch (err) {}
        try { c.postMessage({go: url}); } catch (err) {}
        return;
      }
    }
    if (clients.openWindow) return clients.openWindow('./' + hash);
  })());
});
