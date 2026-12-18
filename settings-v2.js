/* ===== الإعدادات — مدموجة في هيدر البرنامج، مش بند جديد في القائمة =====
   الأقسام هنا للعرض بس: الأقسام مربوطة بالأدوار والحسابات، فمش بتتضاف ولا بتتحذف من الشاشة.
   تصدير نسخة JSON لكل اللي انت مسؤول عنه.
*/
(function(){
  function pageSettings(u){
    const secs = (typeof SECTION_ORDER !== 'undefined' ? SECTION_ORDER : []).map(k => {
      const s = SECTIONS[k] || {};
      const h = USERS[s.head] || {};
      const count = (typeof TASKS !== 'undefined' ? TASKS : []).filter(t => t.section === k).length;
      return `<div class="section-row">
        <span class="sec-ico ${s.cls || ''}">${s.icon || '•'}</span>
        <div style="flex:1;min-width:0">
          <div style="font-weight:600;font-size:13px">${esc(s.name || k)}</div>
          <div class="tiny muted">المسؤول: ${esc(h.name || '—')} · ${count} مهمة</div>
        </div>
      </div>`;
    }).join('');

    return pageHead('الإعدادات', 'الأقسام والحساب والنسخة الاحتياطية — كل حاجة من مكان واحد.')
    + `<div class="grid-2" style="align-items:start">
      <div>
        <div class="card"><div class="card-head"><h3>الأقسام</h3><span class="hint">${(SECTION_ORDER || []).length} أقسام</span></div>
          <div class="card-pad" style="padding-top:6px">
            ${secs}
            <div class="note-box" style="margin-top:12px"><span class="i">🔒</span>
              <span>الأقسام مربوطة بالأدوار: كل قسم له مسؤول واحد، ومسؤول القسم بيشوف قسمه بس. عشان كده الأقسام بتتدار من الحسابات نفسها، مش من هنا.</span></div>
          </div></div>
      </div>
      <div>
        <div class="card"><div class="card-head"><h3>الحساب</h3></div>
          <div class="card-pad">
            <div class="kv"><span class="muted">الاسم</span><b>${esc(u.name)}</b></div>
            <div class="kv"><span class="muted">الدور</span><b>${esc(u.roleLabel || '')}</b></div>
            ${u.section ? `<div class="kv"><span class="muted">القسم</span><b>${esc((SECTIONS[u.section] || {}).name || '')}</b></div>` : ''}
            <button class="btn btn-ghost btn-sm" style="margin-top:10px" id="st-logout">تسجيل الخروج</button>
          </div></div>
        <div class="card" style="margin-top:14px"><div class="card-head"><h3>الإشعارات على الموبايل</h3><span class="hint">Web Push</span></div>
          <div class="card-pad" id="pushSettings"><div class="tiny muted">جاري التحميل…</div></div></div>
        <div class="card" style="margin-top:14px"><div class="card-head"><h3>نسخة احتياطية</h3></div>
          <div class="card-pad">
            <div class="tiny muted" style="margin-bottom:10px">ملف JSON فيه المهام وأهدافها وبيانات الأقسام اللي انت مسؤول عنها.</div>
            <button class="btn btn-primary btn-sm" id="st-export">تصدير نسخة</button>
          </div></div>
        <div class="card" style="margin-top:14px"><div class="card-head"><h3>عن البرنامج</h3></div>
          <div class="card-pad">
            <div class="kv"><span class="muted">الإصدار</span><b>نسخة أولية</b></div>
            <div class="kv"><span class="muted">الأقسام</span><b>${(SECTION_ORDER || []).length}</b></div>
            <div class="kv"><span class="muted">الإشعارات</span><b>جرس داخل البرنامج + تنبيه على الموبايل</b></div>
          </div></div>
      </div>
    </div>`;
  }

  async function exportJSON(u){
    const out = { app: 'almajd-unified', exported_at: new Date().toISOString(), user: {name: u.name, role: u.role, section: u.section || null} };
    try { const g = await sb.from('goals').select('*'); out.goals = (g && g.data) || []; } catch(e) { out.goals = []; }
    out.tasks = (typeof TASKS !== 'undefined' ? TASKS : []);
    out.sections = (typeof SECTION_ORDER !== 'undefined' ? SECTION_ORDER : []).map(k => ({key: k, name: (SECTIONS[k] || {}).name, head: ((USERS[(SECTIONS[k] || {}).head] || {}).name) || null}));
    out.stats = (typeof STATS !== 'undefined' ? STATS : {});
    const blob = new Blob([JSON.stringify(out, null, 2)], {type: 'application/json'});
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'almajd-' + new Date().toISOString().slice(0, 10) + '.json';
    document.body.appendChild(a); a.click(); a.remove();
    showToast('النسخة اتحملت');
  }

  /* زر الإعدادات في الهيدر جنب تسجيل الخروج */
  function injectGear(){
    if (document.getElementById('btn-settings')) return;
    const btns = [...document.querySelectorAll('button')];
    const logout = btns.find(b => {
      const t = ((b.innerText || '') + ' ' + (b.getAttribute('aria-label') || '') + ' ' + (b.title || '')).trim();
      return t.includes('تسجيل الخروج') || t.includes('خروج');
    }) || btns.find(b => ((b.getAttribute('aria-label') || '') + (b.innerText || '')).includes('الإشعارات'));
    if (!logout) return;
    const b = document.createElement('button');
    b.id = 'btn-settings';
    b.className = logout.className || 'btn btn-ghost btn-sm';
    b.innerHTML = '⚙️';
    b.title = 'الإعدادات';
    b.setAttribute('aria-label', 'الإعدادات');
    b.style.marginInlineStart = '6px';
    b.onclick = () => { currentPage = 'settings'; render(); };
    logout.parentNode.insertBefore(b, logout);
  }

  document.addEventListener('click', e => {
    if (e.target.closest('#st-logout')) { e.preventDefault(); window.CLOUD.logout(); return; }
    if (e.target.closest('#st-export')) { e.preventDefault(); exportJSON(currentUser); return; }
  });

  const origContent = window.content;
  window.content = function(u, page, sec){
    if (page === 'settings') return pageSettings(u);
    return origContent(u, page, sec);
  };
  if (typeof TITLES !== 'undefined') TITLES.settings = () => 'الإعدادات';

  const r0 = window.render;
  window.render = function(){
    r0();
    try { if (typeof currentUser !== 'undefined' && currentUser) injectGear(); } catch(e) {}
    try { if (window.PUSH && window.PUSH.mount) setTimeout(window.PUSH.mount, 60); } catch(e) {}
  };
})();
