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

  function toast(t) {
    var d = document.createElement('div');
    d.textContent = t;
    d.style.cssText = 'position:fixed;z-index:121;bottom:calc(18px + env(safe-area-inset-bottom));left:50%;' +
      'transform:translateX(-50%);background:#14261d;color:#fff;border-radius:12px;padding:8px 14px;' +
      'font:500 12px/1.4 "IBM Plex Sans Arabic",system-ui,sans-serif;max-width:88vw;text-align:center';
    document.body.appendChild(d);
    setTimeout(function () { d.remove(); }, 4200);
  }

  function stateLabel(state) {
    if (state === 'inapp') return {label: 'افتح البرنامج من متصفح Chrome', cls: 'warn'};
    if (state === 'unsupported') return {label: 'الإشعارات مش متاحة على الجهاز ده', cls: 'warn'};
    if (state === 'ios') return {label: 'محتاج تضيف التطبيق للشاشة الرئيسية على iPhone', cls: 'warn'};
    if (state === 'denied') return {label: 'مقفولة من المتصفح', cls: 'off'};
    if (state === 'on') return {label: 'شغالة', cls: 'on'};
    return {label: 'مقفولة', cls: 'off'};
  }

  function currentState() {
    if (inAppBrowser()) return Promise.resolve('inapp');
    if (!supported()) return Promise.resolve('unsupported');
    if (isIOS() && !standalone()) return Promise.resolve('ios');
    if (Notification.permission === 'denied') return Promise.resolve('denied');
    return currentSub().then(function (sub) { return sub ? 'on' : 'off'; });
  }

  function fmtDate(iso) {
    try {
      var d = new Date(iso);
      return d.toLocaleDateString('ar-EG', {day: 'numeric', month: 'short'}) + ' ' +
        d.toLocaleTimeString('ar-EG', {hour: '2-digit', minute: '2-digit'});
    } catch (e) { return ''; }
  }

  function renderSettings(el) {
    if (!el) return;
    var u = currentUser();
    if (!u) { el.innerHTML = '<div class="tiny muted">سجّل الدخول الأول.</div>'; return; }
    currentState().then(function (state) {
      var info = stateLabel(state);
      var isOn = state === 'on';
      var disabled = (state === 'unsupported' || state === 'inapp' || state === 'ios');
      var devicesP = sb.from('push_subscriptions').select('id,endpoint,device,created_at,disabled_at')
        .eq('user_id', u.id).is('disabled_at', null).order('created_at', {ascending: false});
      Promise.resolve(devicesP).then(function (res) {
        var rows = (res && res.data) || [];
        currentSub().then(function (sub) {
          var myEp = sub ? sub.endpoint : null;
          var list = rows.length
            ? rows.map(function (r) {
                var mine = myEp && r.endpoint === myEp;
                return '<div class="kv" style="align-items:center;gap:8px">' +
                  '<span>' + (r.device || 'جهاز') + (mine ? ' <b class="tiny" style="color:#0a4a2c">(الجهاز ده)</b>' : '') +
                  '<br><span class="tiny muted">' + fmtDate(r.created_at) + '</span></span>' +
                  (mine ? '' : '<button class="btn btn-ghost btn-sm" data-push-del="' + r.id + '">إيقاف</button>') +
                  '</div>';
              }).join('')
            : '<div class="tiny muted">مفيش أجهزة مسجلة لسه.</div>';

        el.innerHTML =
          '<div class="kv"><span class="muted">الإشعارات</span><b id="pushStateTxt" class="push-state ' + info.cls + '">' + info.label + '</b></div>' +
          '<div class="tiny muted" id="pushHint" style="margin:6px 0 10px">' + hintFor(state) + '</div>' +
          '<div style="display:flex;align-items:center;gap:10px;margin-bottom:12px">' +
            '<button class="btn ' + (isOn ? 'btn-ghost' : 'btn-primary') + ' btn-sm" id="pushToggle"' + (disabled ? ' disabled' : '') + '>' +
              (isOn ? 'إيقاف الإشعارات على الجهاز ده' : 'تشغيل الإشعارات') + '</button>' +
          '</div>' +
          '<div class="tiny muted" style="margin-bottom:6px">الأجهزة المسجلة (' + rows.length + ')</div>' +
          '<div id="pushDevices">' + list + '</div>';
        });
      });
    });
  }

  function hintFor(state) {
    if (state === 'inapp') return 'أنت فاتح البرنامج جوه تطبيق تاني (فيسبوك/انستجرام…). افتحه من Chrome أو Safari عشان الإشعارات تشتغل.';
    if (state === 'unsupported') return 'المتصفح ده مابيدعمش الإشعارات. جرّب Chrome على أندرويد أو Safari على iPhone (iOS 16.4+).';
    if (state === 'ios') return 'على iPhone لازم تضيف البرنامج للشاشة الرئيسية الأول: زر المشاركة ← «إضافة إلى الشاشة الرئيسية»، وبعدها افتحه من الأيقونة.';
    if (state === 'denied') return 'الإشعارات مرفوضة من إعدادات المتصفح. اضغط أيقونة القفل جنب عنوان الموقع ← الإشعارات ← السماح، وبعدها افتح البرنامج تاني.';
    if (state === 'on') return 'هتوصلك إشعارات الرسايل والتقارير والمهام على الجهاز ده حتى لو البرنامج قافل.';
    return 'شغّلها عشان توصلك الرسايل والتقارير والمهام على الموبايل حتى لو البرنامج قافل.';
  }

  function bindSettings(el) {
    if (!el || el.__pushBound) return;
    el.__pushBound = true;
    el.addEventListener('click', function (e) {
      var t = e.target.closest('#pushToggle');
      if (t) {
        t.disabled = true;
        currentState().then(function (state) {
          var p = state === 'on' ? unsubscribe() : subscribe();
          p.then(function (r) {
            if (!r.ok && r.reason === 'denied') toast('الإشعارات مرفوضة من إعدادات المتصفح');
            else if (!r.ok && r.reason === 'ios-install') toast('لازم تضيف التطبيق للشاشة الرئيسية الأول');
            else if (!r.ok) toast('مش قادر أعدّل الإشعارات دلوقتي — جرّب تاني');
            else toast(state === 'on' ? 'اتوقفت الإشعارات على الجهاز ده' : 'تمام، الإشعارات شغالة');
            renderSettings(el);
          });
        });
        return;
      }
      var del = e.target.closest('[data-push-del]');
      if (del) {
        del.disabled = true;
        sb.from('push_subscriptions').update({disabled_at: new Date().toISOString()}).eq('id', del.getAttribute('data-push-del'))
          .then(function () { toast('اتوقف الجهاز ده'); renderSettings(el); }, function () { toast('مش قادر أوقف الجهاز ده'); });
      }
    });
  }

  function mountSettings() {
    var el = document.getElementById('pushSettings');
    if (!el || !currentUser()) return;
    bindSettings(el);
    renderSettings(el);
  }

  function refreshPill() { mountSettings(); }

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
      if (document.visibilityState === 'visible' && currentUser()) { flushPending(); mountSettings(); }
    });
    window.addEventListener('hashchange', function () { if (currentUser()) mountSettings(); });
    setInterval(function () {
      if (!currentUser()) return;
      flushPending();
      if (document.getElementById('pushSettings')) mountSettings();
    }, 4000);
  }

  window.PUSH = {subscribe: subscribe, unsubscribe: unsubscribe, mount: mountSettings, refresh: mountSettings, status: function () {
    return currentSub().then(function (s) { return {supported: supported(), permission: (window.Notification || {}).permission, subscribed: !!s}; });
  }};

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
