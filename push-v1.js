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
  var LAST_ERR = '';

  function storePending(row) {
    try { localStorage.setItem('push-pending-sub', JSON.stringify(row)); } catch (e) {}
  }
  function clearPending() {
    try { localStorage.removeItem('push-pending-sub'); } catch (e) {}
  }
  function errText(e) {
    if (!e) return '';
    return (e.message || String(e)) + (e.code ? ' [' + e.code + ']' : '');
  }
  function escHtml(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c];
    });
  }

  /* بيسجّل الاشتراك في السيرفر، وبيرجّع سبب الفشل بدل ما يبلعه */
  function save(sub) {
    var u = currentUser();
    var j = sub.toJSON();
    var row = {
      user_id: u ? u.id : null, endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth,
      device: deviceName(), disabled_at: null
    };
    if (!u) { storePending(row); return Promise.resolve({ok: false, reason: 'no-user'}); }
    return Promise.resolve(sb.from('push_subscriptions').upsert(row, {onConflict: 'endpoint'}).select())
      .then(function (res) {
        if (res && res.error) {
          LAST_ERR = errText(res.error);
          storePending(row);
          return {ok: false, reason: 'save-failed', error: LAST_ERR};
        }
        LAST_ERR = '';
        clearPending();
        return {ok: true};
      }, function (e) {
        LAST_ERR = errText(e);
        storePending(row);
        return {ok: false, reason: 'save-failed', error: LAST_ERR};
      });
  }

  /* لو الاشتراك اتعمل قبل ما المستخدم يدخل، بنحفظه أول ما ME يبقى موجود */
  function flushPending() {
    var raw = null;
    try { raw = localStorage.getItem('push-pending-sub'); } catch (e) {}
    if (!raw) return;
    var u = currentUser();
    if (!u) return;
    var row = null;
    try { row = JSON.parse(raw); } catch (e) { clearPending(); return; }
    row.user_id = u.id;
    Promise.resolve(sb.from('push_subscriptions').upsert(row, {onConflict: 'endpoint'}).select())
      .then(function (res) {
        if (res && res.error) { LAST_ERR = errText(res.error); return; }
        LAST_ERR = '';
        clearPending();
      }, function (e) { LAST_ERR = errText(e); });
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
          if (sub) return save(sub).then(function (sv) { return sv.ok ? {ok: true, endpoint: sub.endpoint, reused: true} : sv; });
          return r.pushManager.subscribe({userVisibleOnly: true, applicationServerKey: b64ToU8(VAPID)})
            .then(function (s) {
              return save(s).then(function (sv) { return sv.ok ? {ok: true, endpoint: s.endpoint} : sv; });
            })
            .catch(function (e) { return {ok: false, reason: 'subscribe-failed', error: String(e && e.message || e)}; });
        });
      });
    });
  }

  function unsubscribe() {
    return currentSub().then(function (sub) {
      if (!sub) return {ok: true, reason: 'not-subscribed'};
      return Promise.resolve(sb.from('push_subscriptions').delete().eq('endpoint', sub.endpoint))
        .then(function (res) {
          if (res && res.error) { LAST_ERR = errText(res.error); return {ok: false, reason: 'delete-failed', error: LAST_ERR}; }
          return sub.unsubscribe().catch(function () {}).then(function () { return {ok: true, reason: 'unsubscribed'}; });
        }, function (e) { LAST_ERR = errText(e); return {ok: false, reason: 'delete-failed', error: LAST_ERR}; });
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
    if (state === 'browser-only') return {label: 'الجهاز مسموح بس مش متسجل', cls: 'warn'};
    if (state === 'db-error') return {label: 'مش قادر أقرأ التسجيل من السيرفر', cls: 'warn'};
    if (state === 'granted-nosub') return {label: 'محتاجة تفعيل', cls: 'off'};
    if (state === 'no-user') return {label: 'سجّل الدخول الأول', cls: 'off'};
    return {label: 'مقفولة', cls: 'off'};
  }

  /* بيسأل السيرفر: الاشتراك ده متسجل فعلًا؟ */
  function dbRow(u, endpoint) {
    return Promise.resolve(sb.from('push_subscriptions')
      .select('id,device,endpoint,created_at')
      .eq('user_id', u.id).is('disabled_at', null))
      .then(function (res) {
        if (res && res.error) { LAST_ERR = errText(res.error); return {error: LAST_ERR, rows: []}; }
        var rows = res.data || [];
        var mine = null;
        if (endpoint) {
          for (var i = 0; i < rows.length; i++) if (rows[i].endpoint === endpoint) { mine = rows[i]; break; }
        }
        return {rows: rows, mine: mine};
      }, function (e) { LAST_ERR = errText(e); return {error: LAST_ERR, rows: []}; });
  }

  /* الحالة الحقيقية = اشتراك المتصفح + صف متسجل في السيرفر */
  function currentState() {
    if (inAppBrowser()) return Promise.resolve('inapp');
    if (!supported()) return Promise.resolve('unsupported');
    if (isIOS() && !standalone()) return Promise.resolve('ios');
    if (!currentUser()) return Promise.resolve('no-user');
    if (Notification.permission === 'denied') return Promise.resolve('denied');
    return currentSub().then(function (sub) {
      if (!sub) return Notification.permission === 'granted' ? 'granted-nosub' : 'off';
      return dbRow(currentUser(), sub.endpoint).then(function (r) {
        if (r.error) return 'db-error';
        return r.mine ? 'on' : 'browser-only';
      });
    });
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
      var disabled = (state === 'unsupported' || state === 'inapp' || state === 'ios' || state === 'no-user' || state === 'denied');
      var btnLabel = isOn ? 'إيقاف الإشعارات على الجهاز ده'
        : (state === 'browser-only' ? 'حاول التسجيل تاني'
        : (state === 'db-error' ? 'إعادة المحاولة' : 'تشغيل الإشعارات'));
      dbRow(u, null).then(function (dr) {
        currentSub().then(function (sub) {
          var myEp = sub ? sub.endpoint : null;
          var rows = dr.rows || [];
          var list = rows.length
            ? rows.map(function (r) {
                var mine = myEp && r.endpoint === myEp;
                return '<div class="kv" style="align-items:center;gap:8px">' +
                  '<span>' + escHtml(r.device || 'جهاز') + (mine ? ' <b class="tiny" style="color:#0a4a2c">(الجهاز ده)</b>' : '') +
                  '<br><span class="tiny muted">' + fmtDate(r.created_at) + '</span></span>' +
                  (mine ? '' : '<button class="btn btn-ghost btn-sm" data-push-del="' + escHtml(r.id) + '">إيقاف</button>') +
                  '</div>';
              }).join('')
            : '<div class="tiny muted">' + (dr.error ? 'مش قادر أقرأ الأجهزة من السيرفر.' : 'مفيش أجهزة مسجلة لسه.') + '</div>';
          var errBox = LAST_ERR && !dr.error && (state === 'browser-only' || state === 'db-error')
            ? '<div class="tiny" style="color:#a21b1b;margin:6px 0 0">سبب المشكلة: ' + escHtml(LAST_ERR) + '</div>'
            : (dr.error ? '<div class="tiny" style="color:#a21b1b;margin:6px 0 0">سبب المشكلة: ' + escHtml(dr.error) + '</div>' : '');

          el.innerHTML =
            '<div class="kv"><span class="muted">الإشعارات</span><b id="pushStateTxt" class="push-state ' + info.cls + '">' + escHtml(info.label) + '</b></div>' +
            '<div class="tiny muted" id="pushHint" style="margin:6px 0 10px">' + hintFor(state) + '</div>' +
            '<div style="display:flex;align-items:center;gap:10px;margin-bottom:12px">' +
              '<button class="btn ' + (isOn ? 'btn-ghost' : 'btn-primary') + ' btn-sm" id="pushToggle"' + (disabled ? ' disabled' : '') + '>' +
                btnLabel + '</button>' +
            '</div>' +
            errBox +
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
    if (state === 'browser-only') return 'المتصفح سامح بالإشعارات، بس الاشتراك لسه ماوصلش للسيرفر. اضغط «حاول التسجيل تاني» — ولو فشل هنكتبلك السبب هنا.';
    if (state === 'db-error') return 'مش قادر أقرأ أجهزتك من السيرفر دلوقتي. اتأكد من النت واضغط «إعادة المحاولة».';
    if (state === 'granted-nosub') return 'المتصفح سامح بالإشعارات بس الجهاز مش متسجل. اضغط «تشغيل الإشعارات».';
    if (state === 'no-user') return 'سجّل الدخول الأول عشان نقدر نسجّل الجهاز ده.';
    return 'شغّلها عشان توصلك الرسايل والتقارير والمهام على الموبايل حتى لو البرنامج قافل.';
  }

  /* بيعيد تسجيل الاشتراك الموجود على الجهاز في السيرفر */
  function resave() {
    return currentSub().then(function (sub) {
      if (!sub) return subscribe();
      return save(sub);
    });
  }

  /* إصلاح تلقائي: لو المتصفح مشترك والسيرفر مالوش صف، بنحاول نسجل من غير تدخل */
  var lastAutoSave = 0;
  function ensureSaved() {
    if (!currentUser()) return;
    if (!supported() || (isIOS() && !standalone())) return;
    if (Notification.permission !== 'granted') return;
    var now = Date.now();
    if (now - lastAutoSave < 30000) return;
    currentSub().then(function (sub) {
      if (!sub) return;
      dbRow(currentUser(), sub.endpoint).then(function (r) {
        if (r.error || r.mine) return;
        lastAutoSave = now;
        save(sub).then(function (sv) { if (sv.ok) mountSettings(); });
      });
    });
  }

  function bindSettings(el) {
    if (!el || el.__pushBound) return;
    el.__pushBound = true;
    el.addEventListener('click', function (e) {
      var t = e.target.closest('#pushToggle');
      if (t) {
        t.disabled = true;
        currentState().then(function (state) {
          var p;
          if (state === 'on') p = unsubscribe();
          else if (state === 'browser-only' || state === 'db-error' || state === 'granted-nosub') p = resave();
          else p = subscribe();
          p.then(function (r) {
            if (r && r.ok) toast(state === 'on' ? 'اتوقفت الإشعارات على الجهاز ده' : 'تمام، الإشعارات شغالة');
            else if (r && r.reason === 'denied') toast('الإشعارات مرفوضة من إعدادات المتصفح');
            else if (r && r.reason === 'ios-install') toast('لازم تضيف التطبيق للشاشة الرئيسية الأول');
            else if (r && r.error) toast('مش اتسجل: ' + r.error);
            else toast('مش قادر أعدّل الإشعارات دلوقتي — جرّب تاني');
            renderSettings(el);
          });
        });
        return;
      }
      var del = e.target.closest('[data-push-del]');
      if (del) {
        del.disabled = true;
        Promise.resolve(sb.from('push_subscriptions').update({disabled_at: new Date().toISOString()}).eq('id', del.getAttribute('data-push-del')))
          .then(function (res) {
            if (res && res.error) { LAST_ERR = errText(res.error); toast('مش قادر أوقف الجهاز ده: ' + LAST_ERR); }
            else toast('اتوقف الجهاز ده');
            renderSettings(el);
          }, function (e) { toast('مش قادر أوقف الجهاز ده'); renderSettings(el); });
      }
    });
  }

  function mountSettings() {
    var el = document.getElementById('pushSettings');
    if (!el || !currentUser()) return;
    bindSettings(el);
    renderSettings(el);
    ensureSaved();
  }

  function refreshPill() { mountSettings(); }

  /* بيسأل الـservice worker عن نسخته ويسجلها مع الاشتراك عشان نعرف الجهاز شغال بأي نسخة */
  var reportedSw = '';
  function reportSwVersion(sub) {
    try {
      var c = navigator.serviceWorker && navigator.serviceWorker.controller;
      if (!c || !sub) return;
      var onMsg = function (e) {
        var v = e.data && e.data.swVersion;
        if (!v) return;
        navigator.serviceWorker.removeEventListener('message', onMsg);
        if (v === reportedSw) return;
        reportedSw = v;
        var u = currentUser();
        if (!u) return;
        Promise.resolve(sb.from('push_subscriptions').update({sw_version: v}).eq('endpoint', sub.endpoint))
          .then(function () {}, function () {});
      };
      navigator.serviceWorker.addEventListener('message', onMsg);
      c.postMessage('version');
    } catch (e) {}
  }

  /* لو المتصفح سامح بالإشعارات من قبل، بنحاول نشترك من غير ما نزعج المستخدم */
  function silentSubscribe() {
    if (!supported() || (isIOS() && !standalone())) return;
    if (Notification.permission !== 'granted') return;
    subscribe().then(function (r) {
      if (!r || !r.ok) ensureSaved();
      currentSub().then(function (sub) { reportSwVersion(sub); });
      refreshPill();
    });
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
          var direct = document.querySelector('[data-go="directives"], [data-page="directives"], a[href="#directives"]');
          var tab = document.querySelector('[data-tab="directives"]');
          if (direct && tries < 3) direct.click();
          else if (tab) tab.click();
          else {
            var secNav = document.querySelector('[data-go="section"], [data-page="section"]');
            if (secNav && tries < 8) secNav.click();
          }
        }
      } else if (h.indexOf('report:') === 0) {
        var rid = h.slice(7);
        var repBtn = document.querySelector('[data-report="' + rid + '"]');
        if (repBtn) { repBtn.click(); ok = true; }
        else {
          var inboxNav = document.querySelector('[data-page="inbox"], [data-go="inbox"], a[href="#inbox"]');
          if (inboxNav && tries < 6) inboxNav.click();
        }
      } else {
        var el = document.querySelector('[data-page="' + h + '"], [data-go="' + h + '"], a[href="#' + h + '"]');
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

  window.PUSH = {subscribe: subscribe, unsubscribe: unsubscribe, resave: resave, mount: mountSettings, refresh: mountSettings,
    state: function () { return currentState(); }, lastError: function () { return LAST_ERR; }, status: function () {
    return currentSub().then(function (s) { return {supported: supported(), permission: (window.Notification || {}).permission, subscribed: !!s}; });
  }};

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
