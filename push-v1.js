/* ---------- إشعارات خارج التطبيق (Web Push) ---------- */
(function () {
  'use strict';

  var VAPID = 'BL697zGuAXY3USoK1w2ShiVgAimTiCxM9_w5rG4MQkKqZENvQfYSsrjoTFBBlmf1L2H2-AbHOJbwlqnqFWXsrrw';
  var ASK_AFTER = 4000;                 /* مش أول ما الصفحة تفتح */

  function supported() {
    return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  }
  function inAppBrowser() {
    var ua = navigator.userAgent || '';
    return /FBAN|FBAV|FB_IAB|Instagram|Line\/|Twitter|TikTok|Snapchat|MicroMessenger|; wv\)|WebView|GSA\//i.test(ua);
  }
  function isIOS() {
    return /iPad|iPhone|iPod/.test(navigator.userAgent) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  }
  function standalone() {
    return (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) ||
      navigator.standalone === true;
  }
  function b64ToU8(b64) {
    var pad = new Array(5 - (b64.length % 4)).join('=');
    var s = (b64 + pad).replace(/-/g, '+').replace(/_/g, '/');
    var raw = atob(s), out = new Uint8Array(raw.length);
    for (var i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
    return out;
  }
  function deviceName() {
    var ua = navigator.userAgent;
    if (/iPhone|iPad|iPod/.test(ua)) return 'iPhone / iPad';
    if (/Android/.test(ua)) return 'Android';
    if (/Windows/.test(ua)) return 'Windows';
    if (/Macintosh/.test(ua)) return 'Mac';
    return 'جهاز';
  }
  function swReg() {
    if (!('serviceWorker' in navigator)) return Promise.resolve(null);
    return navigator.serviceWorker.ready.then(function (r) { return r; }).catch(function () { return null; });
  }
  function currentSub() {
    return swReg().then(function (r) {
      if (!r) return null;
      return r.pushManager.getSubscription().catch(function () { return null; });
    });
  }
  function currentUser() {
    try { if (typeof ME !== 'undefined' && ME && ME.id) return ME; } catch (e) {}
    return null;
  }
  function save(sub) {
    var u = currentUser();
    var j = sub.toJSON();
    var row = {
      user_id: u ? u.id : null, endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth,
      device: deviceName(), disabled_at: null
    };
    if (!u) {
      try { localStorage.setItem('push-pending-sub', JSON.stringify(row)); } catch (e) {}
      return Promise.resolve();
    }
    try { localStorage.removeItem('push-pending-sub'); } catch (e) {}
    return sb.from('push_subscriptions').upsert(row, {onConflict: 'endpoint'})
      .then(function () {}, function () {});
  }

  /* لو الاشتراك اتعمل قبل ما المستخدم يدخل، بنحفظه أول ما ME يبقى موجود */
  function flushPending() {
    var raw = null;
    try { raw = localStorage.getItem('push-pending-sub'); } catch (e) {}
    if (!raw) return;
    var u = currentUser();
    if (!u) return;
    try {
      var row = JSON.parse(raw);
      row.user_id = u.id;
      sb.from('push_subscriptions').upsert(row, {onConflict: 'endpoint'})
        .then(function () { try { localStorage.removeItem('push-pending-sub'); } catch (e) {} }, function () {});
    } catch (e) {}
  }

  function subscribe() {
    if (!supported()) return Promise.resolve({ok: false, reason: 'unsupported'});
    if (isIOS() && !standalone()) return Promise.resolve({ok: false, reason: 'ios-install'});
    var perm = Notification.permission;
    var ask = perm === 'default'
      ? Notification.requestPermission().catch(function () { return 'denied'; })
      : Promise.resolve(perm);
    return ask.then(function (p) {
      if (p !== 'granted') return {ok: false, reason: 'denied'};
      return swReg().then(function (r) {
        if (!r) return {ok: false, reason: 'no-sw'};
        return currentSub().then(function (sub) {
          if (sub) return save(sub).then(function () { return {ok: true, endpoint: sub.endpoint, reused: true}; });
          return r.pushManager.subscribe({userVisibleOnly: true, applicationServerKey: b64ToU8(VAPID)})
            .then(function (s) { return save(s).then(function () { return {ok: true, endpoint: s.endpoint}; }); })
            .catch(function (e) { return {ok: false, reason: 'subscribe-failed', error: String(e && e.message || e)}; });
        });
      });
    });
  }

  function unsubscribe() {
    return currentSub().then(function (sub) {
      if (!sub) return {ok: true, reason: 'not-subscribed'};
      var p = sb.from('push_subscriptions').delete().eq('endpoint', sub.endpoint);
      return Promise.resolve(p).then(function () {}, function () {})
        .then(function () { return sub.unsubscribe().catch(function () {}); })
        .then(function () { return {ok: true, reason: 'unsubscribed'}; });
    });
  }

  /* ---------- الزر الصغير ---------- */
  var pill = null;
  function makePill(text, onClick) {
    if (pill) pill.remove();
    pill = document.createElement('button');
    pill.id = 'pushPill';
    pill.textContent = text;
    pill.style.cssText = 'position:fixed;z-index:120;bottom:calc(14px + env(safe-area-inset-bottom));' +
      'left:50%;transform:translateX(-50%);background:#0a4a2c;color:#fff;border:1px solid rgba(201,162,74,.55);' +
      'border-radius:22px;padding:9px 16px;font:600 12.5px/1.2 "IBM Plex Sans Arabic",system-ui,sans-serif;' +
      'box-shadow:0 10px 26px -12px rgba(3,33,22,.7);cursor:pointer;max-width:88vw';
    pill.addEventListener('click', function () { onClick(); });
    document.body.appendChild(pill);
    return pill;
  }
  function toast(t) {
    var d = document.createElement('div');
    d.textContent = t;
    d.style.cssText = 'position:fixed;z-index:121;bottom:calc(64px + env(safe-area-inset-bottom));left:50%;' +
      'transform:translateX(-50%);background:#14261d;color:#fff;border-radius:12px;padding:8px 14px;' +
      'font:500 12px/1.4 "IBM Plex Sans Arabic",system-ui,sans-serif;max-width:88vw;text-align:center';
    document.body.appendChild(d);
    setTimeout(function () { d.remove(); }, 4200);
  }

  function showState(state) {
    if (state === 'inapp') {
      makePill('🔔 الإشعارات: افتح البرنامج من Chrome', function () {
        toast('أنت فاتح البرنامج جوه تطبيق تاني. افتحه من متصفح Chrome (أو Safari) عشان الإشعارات تشتغل.');
      });
    } else if (state === 'unsupported') {
      makePill('🔕 الإشعارات مش متاحة في المتصفح ده', function () {
        toast('المتصفح ده مابيدعمش الإشعارات. افتح البرنامج من Chrome أو Safari.');
      });
    } else if (state === 'denied') {
      makePill('🔕 الإشعارات مقفولة من المتصفح', function () {
        toast('فعّل الإشعارات للموقع من إعدادات المتصفح (أيقونة القفل جنب العنوان) وبعدين افتح البرنامج تاني.');
      });
    } else if (state === 'on') {
      makePill('✅ الإشعارات شغالة — اضغط للإيقاف', function () {
        unsubscribe().then(function () { toast('اتوقفت الإشعارات على الجهاز ده'); refreshPill(); });
      });
    } else if (state === 'ios') {
      makePill('🔔 عايز إشعارات على الموبايل؟ اضغط هنا', function () {
        if (window.INSTALL && typeof INSTALL.iosSheet === 'function') { try { INSTALL.iosSheet(); return; } catch (e) {} }
        toast('من سفاري: زر المشاركة ← «إضافة إلى الشاشة الرئيسية»، وبعدها افتح التطبيق من الأيقونة وشغّل الإشعارات');
      });
    } else {
      makePill('🔔 شغّل إشعارات الموبايل', function () {
        subscribe().then(function (r) {
          if (r.ok) { toast('تمام، هتوصلك الإشعارات حتى لو التطبيق قافل'); refreshPill(); }
          else if (r.reason === 'ios-install') toast('لازم تضيف التطبيق للشاشة الرئيسية الأول');
          else if (r.reason === 'denied') toast('الإشعارات مرفوضة من إعدادات المتصفح — فعّلها من إعدادات الموقع');
          else toast('مش قادر أشغّل الإشعارات دلوقتي — جرّب تاني بعد شوية');
          refreshPill();
        });
      });
    }
  }

  var lastState = null;
  function refreshPill() {
    if (!currentUser()) return;
    if (inAppBrowser()) { if (lastState !== 'inapp') { lastState = 'inapp'; showState('inapp'); } return; }
    if (!supported()) { if (lastState !== 'unsupported') { lastState = 'unsupported'; showState('unsupported'); } return; }
    if (isIOS() && !standalone()) { if (lastState !== 'ios') { lastState = 'ios'; showState('ios'); } return; }
    var perm = Notification.permission;
    if (perm === 'denied') { if (lastState !== 'denied') { lastState = 'denied'; showState('denied'); } return; }
    currentSub().then(function (sub) {
      var st = sub ? 'on' : 'off';
      if (lastState === st) return;
      lastState = st;
      showState(st);
    });
  }

  /* لو المتصفح سامح بالإشعارات من قبل، بنحاول نشترك من غير ما نزعج المستخدم */
  function silentSubscribe() {
    if (!supported() || (isIOS() && !standalone())) return;
    if (Notification.permission !== 'granted') return;
    subscribe().then(function () { refreshPill(); });
  }

  /* ---------- مزامنة كتم الشات مع الـservice worker ---------- */
  function syncMute() {
    var muted = false;
    try { muted = localStorage.getItem('chat-mute') === '1'; } catch (e) {}
    try {
      var req = indexedDB.open('almajd-flags', 1);
      req.onupgradeneeded = function () { try { req.result.createObjectStore('f'); } catch (e) {} };
      req.onsuccess = function () {
        try {
          var db = req.result;
          var tx = db.transaction('f', 'readwrite');
          tx.objectStore('f').put(muted ? 1 : 0, 'chat-mute');
        } catch (e) {}
      };
    } catch (e) {}
  }

  /* ---------- فتح الشاشة الصح من الإشعار ---------- */
  function handleHash() {
    var h = (location.hash || '').replace(/^#/, '');
    if (!h) return;
    var tries = 0;
    var t = setInterval(function () {
      tries++;
      var ok = false;
      if (h.indexOf('chat:') === 0) {
        var th = h.slice(5);
        var btn = document.querySelector('[data-thread="' + th + '"]');
        if (btn) { btn.click(); ok = true; }
        else {
          var nav = document.querySelector('[data-page="chat"], [data-nav="chat"], a[href="#chat"]');
          if (nav) nav.click();
        }
      } else {
        var el = document.querySelector('[data-page="' + h + '"], a[href="#' + h + '"]');
        if (el) { el.click(); ok = true; }
      }
      if (ok || tries > 12) { clearInterval(t); try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {} }
    }, 400);
  }

  function boot() {
    syncMute();
    setInterval(syncMute, 3000);
    handleHash();
    window.addEventListener('hashchange', handleHash);

    var waited = 0;
    var iv = setInterval(function () {
      waited += 1000;
      flushPending();
      if (!currentUser()) { if (waited > 90000) clearInterval(iv); return; }
      clearInterval(iv);
      setTimeout(function () {
        silentSubscribe();
        refreshPill();
      }, ASK_AFTER);
    }, 1000);

    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'visible' && currentUser()) { flushPending(); refreshPill(); }
    });
    window.addEventListener('hashchange', function () { if (currentUser()) refreshPill(); });
    setInterval(function () { if (currentUser()) { flushPending(); refreshPill(); } }, 20000);
  }

  window.PUSH = {subscribe: subscribe, unsubscribe: unsubscribe, refresh: refreshPill, status: function () {
    return currentSub().then(function (s) { return {supported: supported(), permission: (window.Notification || {}).permission, subscribed: !!s}; });
  }};

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
