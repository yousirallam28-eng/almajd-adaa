/* ===== حماية الدخول: تأخير بين المحاولات + قفل مؤقت بعد محاولات غلط ===== */
(function(){
  const MIN_GAP_MS = 1500;
  let lastTry = 0;
  const orig = window.doLogin;
  if (typeof orig !== 'function') return;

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
      const wait = MIN_GAP_MS - (Date.now() - lastTry);
      if (wait > 0) {
        if (err) err.textContent = 'استنى لحظة…';
        await new Promise(r => setTimeout(r, wait));
      }
      lastTry = Date.now();

      let g = null;
      try { const res = await sb.rpc('login_guard', {p_username: u}); g = res && res.data; } catch(e){}
      if (g && g.allowed === false) {
        if (err) err.textContent = g.message || ('استنى ' + (g.wait_seconds || 2) + ' ثانية قبل المحاولة');
        if (btn) { const ms = Math.min(10000, Math.max(1500, (g.wait_seconds || 2) * 1000)); setTimeout(() => { btn.disabled = false; }, ms); }
        return;
      }

      await orig();
      const ok = typeof currentUser !== 'undefined' && !!currentUser;
      try { await sb.rpc('login_result', {p_username: u, p_ok: ok}); } catch(e){}
      if (!ok && err) {
        try {
          const again = await sb.rpc('login_guard', {p_username: u});
          const d = again && again.data;
          if (d && d.allowed === false && d.message) err.textContent = d.message;
          else if (d && typeof d.remaining === 'number' && d.remaining <= 2) err.textContent += ' — باقي ' + d.remaining + ' محاولة قبل القفل المؤقت';
        } catch(e){}
      }
    } finally {
      if (btn) btn.disabled = false;
    }
  };
})();
