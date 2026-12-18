/* install-v1.js — زرار «ثبّت التطبيق» + تسجيل الـ service worker */
(function(){
  'use strict';
  let deferred = null;

  function standalone(){
    return (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
  }

  function removeBtn(){
    document.querySelectorAll('[data-install]').forEach(b => b.remove());
  }
  function overlay(){
    const old = document.getElementById('iosInstall');
    if (old) { old.remove(); return; }
    const d = document.createElement('div');
    d.id = 'iosInstall';
    d.className = 'ios-install';
    d.innerHTML = '<div class="ios-install-box">'
      + '<button class="ios-install-x" aria-label="إغلاق">✕</button>'
      + '<div class="ios-install-t">تثبيت التطبيق على الآيفون</div>'
      + '<ol class="ios-install-steps">'
      + '<li>افتح الصفحة في <b>سفاري</b>.</li>'
      + '<li>اضغط زرار المشاركة <span class="ios-share">⤴</span> تحت (أو فوق في الآيباد).</li>'
      + '<li>اختار <b>«إضافة إلى الشاشة الرئيسية»</b> ثم <b>إضافة</b>.</li>'
      + '</ol>'
      + '<div class="ios-install-s">هتلاقي البرنامج بعدها زي أي تطبيق على شاشتك.</div>'
      + '</div>';
    d.addEventListener('click', ev => {
      if (ev.target === d || ev.target.closest('.ios-install-x')) d.remove();
    });
    document.body.appendChild(d);
  }

  function ensure(){
    if (standalone()) { removeBtn(); return; }
    if (document.querySelector('[data-install]')) return;
    const host = document.querySelector('.top-right');
    if (!host) return;
    const b = document.createElement('button');
    b.className = 'install-btn';
    b.setAttribute('data-install', '1');
    b.title = 'تثبيت التطبيق على الشاشة الرئيسية';
    b.setAttribute('aria-label', 'تثبيت التطبيق على الشاشة الرئيسية');
    b.innerHTML = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v11"/><path d="m7.5 9.5 4.5 4.5 4.5-4.5"/><path d="M4.5 19.5h15"/></svg><span>ثبّت التطبيق</span>';
    b.addEventListener('click', async () => {
      if (deferred) {
        try {
          deferred.prompt();
          const r = await deferred.userChoice;
          deferred = null;
          if (r && r.outcome === 'accepted') removeBtn();
        } catch(e){ overlay(); }
        return;
      }
      overlay();
    });
    host.insertBefore(b, host.firstChild);
  }

  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferred = e; ensure(); });
  window.addEventListener('appinstalled', () => { deferred = null; removeBtn(); });

  const obs = new MutationObserver(() => { try { ensure(); } catch(e){} });
  document.addEventListener('DOMContentLoaded', () => {
    obs.observe(document.body, {childList: true, subtree: true});
    ensure();
  });

  if ('serviceWorker' in navigator) {
    const hadController = !!navigator.serviceWorker.controller;
    let reloaded = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!hadController || reloaded) return;   /* أول تثبيت ما يعملش ريفريش */
      reloaded = true;
      location.reload();
    });
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('sw.js', {updateViaCache: 'none'}).then(reg => {
        const ping = () => { try { reg.update(); } catch (e) {} };
        ping();
        setInterval(ping, 30 * 60 * 1000);
        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState === 'visible') ping();
        });
        window.addEventListener('online', ping);
      }).catch(() => {});
    });
  }
})();
