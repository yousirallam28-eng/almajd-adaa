/* ===== حماية الدخول (نسخة ٢): المحاولة الأول، والتأخير بعدها =====
   - رسالة «كلمة المرور غلط» بتظهر من البرنامج نفسه الأول.
   - القفل المؤقت (٥ محاولات فاشلة / ١٥ دقيقة) بيتفحص قبل المحاولة.
   - الفاصل الزمني بين المحاولات بيتم «انتظاره» بدل ما يرفض المحاولة.
*/
(function(){
  const orig = window.doLogin;
  if (typeof orig !== 'function') return;
  const MIN_GAP_MS = 1200;
  let lastTry = 0;
  const sleep = ms => new Promise(r => setTimeout(r, ms));

  window.doLogin = async function(){
    const uEl = document.getElementById('lg-user');
    const pEl = document.getElementById('lg-pass');
    const err = document.getElementById('lg-err');
    const btn = document.getElementById('lg-btn');
    if (!uEl || !pEl) return;
    const u = (uEl.value || '').trim().toLowerCase();
    const p = pEl.value || '';
    if (!u || !p) { if (err) err.textContent = 'اكتب اسم المستخدم وكلمة المرور'; return; }

    if (btn) btn.disabled = true;
    try {
      /* ١) القفل المؤقت فقط — قبل أي محاولة */
      let g = null;
      try { const res = await sb.rpc('login_guard', {p_username: u}); g = res && res.data; } catch(e){}
      if (g && g.locked === true) {
        if (err) err.textContent = g.message || 'الحساب مقفول مؤقتًا بعد محاولات دخول غلط كتير.';
        return;
      }

      /* ٢) انتظر الفاصل الزمني (محلي + من السيرفر) بدل رفض المحاولة */
      const waitMs = Math.max(MIN_GAP_MS - (Date.now() - lastTry), ((g && g.wait_seconds) || 0) * 1000, 0);
      if (waitMs > 0 && waitMs < 8000) {
        if (err) err.textContent = '…';
        await sleep(waitMs);
      }
      lastTry = Date.now();

      /* ٣) المحاولة الحقيقية — البرنامج بيعرض رسالته بنفسه لو كلمة المرور غلط */
      await orig();
      const ok = typeof currentUser !== 'undefined' && !!currentUser;
      let after = null;
      try { const r2 = await sb.rpc('login_result', {p_username: u, p_ok: ok}); after = r2 && r2.data; } catch(e){}

      if (!ok && err) {
        const base = (err.textContent || 'كلمة المرور أو اسم المستخدم غلط').trim();
        if (after && after.locked) err.textContent = base + ' — قفلنا الحساب ١٥ دقيقة بعد ٥ محاولات غلط.';
        else if (after && typeof after.remaining === 'number' && after.remaining > 0)
          err.textContent = base + ' — باقي ' + after.remaining + ' محاولة قبل القفل المؤقت.';
      }
    } finally {
      if (btn) btn.disabled = false;
    }
  };
})();
