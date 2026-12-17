/* ===== أقسام العمليات: ملف العامل + التوجيهات الإدارية + التقارير + الإدارة (المعايير) ===== */
(function(){
  const esc2 = s => (typeof esc === 'function' ? esc(s) : String(s == null ? '' : s));
  /* الصيغة المجرورة: «ملفات العاملين» مش «ملفات العاملون» */
  const GEN = {teachers: 'المعلمين', kitchen: 'العاملين', cleaning: 'العاملين'};
  const pl = cfg => (cfg && GEN[cfg.key]) || (cfg ? cfg.unitPlural : '');

  /* تاب «الإدارة» في نفس شريط تابات القسم */
  if (typeof OPS_TABS === 'object' && OPS_TABS && !OPS_TABS.admin) OPS_TABS.admin = 'الإدارة';
  const D = {};            // section -> {ev, wn, dr, cr}
  const tried = {};
  let profileId = null;    // ملف العامل المفتوح
  let pt = 'evals';        // تاب الملف
  let rep = {staff: 'all', from: '', to: '', period: 'daily'};
  let repRows = null;

  const canEdit = u => !!u && (u.role === 'president' || u.role === 'manager' || u.role === 'head');
  const isPres = u => !!u && u.role === 'president';
  const pct = a => Math.round(Number(a || 0) * 10);
  const d10 = s => String(s || '').slice(0, 10);

  function bucket(key){
    if (!D[key]) D[key] = {ev: [], wn: [], dr: [], cr: []};
    return D[key];
  }

  async function load(key, force){
    if (tried[key] && !force) return;
    tried[key] = true;
    const b = bucket(key);
    try {
      const e = await sb.from('evaluations').select('*').eq('section', key).order('eval_date', {ascending: false});
      if (e && e.data) b.ev = e.data;
      const w = await sb.from('warnings').select('*').eq('section', key).order('opened_at', {ascending: false});
      if (w && w.data) b.wn = w.data;
      const d = await sb.from('directives').select('*').eq('section', key).order('created_at', {ascending: false});
      if (d && d.data) b.dr = d.data;
      const c = await sb.from('criteria').select('*').eq('section', key).order('ord');
      if (c && c.data) b.cr = c.data;
      /* خلي نموذج «تقييم اليوم» يمشي على نفس معايير تاب الإدارة */
      try {
        if (b.cr && b.cr.length && typeof CRIT !== 'undefined' && CRIT[key]) {
          const norm = b.cr.map(x => ({k: (x.key != null ? x.key : x.k), label: x.label})).filter(x => x.k != null);
          if (norm.length) CRIT[key] = norm;
        }
      } catch(e) {}
    } catch(err) {}
    try { window.render(); } catch(e) {}
  }

  const staffOf = (cfg, id) => (cfg.staff || []).find(s => s.id === id) || {};
  const evOf = (key, id) => bucket(key).ev.filter(e => e.staff_id === id);
  const wnOf = (key, id) => bucket(key).wn.filter(w => w.staff_id === id);

  function weekStart(iso){
    const d = new Date(iso + 'T12:00:00Z');
    const day = (d.getUTCDay() + 6) % 7;
    d.setUTCDate(d.getUTCDate() - day);
    return d.toISOString().slice(0, 10);
  }

  /* ---------- رسم تطور الأداء ---------- */
  function trendChart(evs){
    const last = evs.slice(0, 12).slice().reverse();
    if (!last.length) return '';
    const bars = last.map(e => {
      const a = Number(e.avg || 0);
      const h = Math.max(6, Math.round(a / 10 * 56));
      const col = a >= 8.5 ? 'var(--forest)' : a >= 7 ? 'var(--gold)' : 'var(--red)';
      return `<div title="${esc2(d10(e.eval_date))} — ${a}/10" style="display:flex;flex-direction:column;justify-content:flex-end;align-items:center;gap:4px;flex:1;min-width:0">
        <span class="tiny muted" style="font-size:9.5px">${a}</span>
        <div style="width:100%;max-width:22px;height:${h}px;background:${col};border-radius:4px 4px 0 0"></div>
        <span class="tiny muted" style="font-size:8.5px;writing-mode:horizontal-tb">${esc2(d10(e.eval_date).slice(5))}</span>
      </div>`;
    }).join('');
    return `<div style="margin-bottom:12px">
      <div class="tiny muted" style="margin-bottom:6px">تطور الأداء — آخر ${last.length} تقييم (من ١٠)</div>
      <div style="display:flex;align-items:flex-end;gap:4px;height:92px;border-bottom:1px solid var(--line);padding-bottom:4px">${bars}</div>
    </div>`;
  }



  /* ---------- جداول الموبايل: كل صف يبقى بلوك بلاصق له، من غير قص ولا سحب أفقي ---------- */
  (function mobileTables(){
    if (window.__opsTblStack) return;
    window.__opsTblStack = true;
    const css = `
      @media (max-width:520px){
        table.tbl-stack{display:block;width:100%}
        table.tbl-stack thead{display:none}
        table.tbl-stack tbody{display:block}
        table.tbl-stack tr{display:block;padding:9px 10px;border-bottom:1px solid var(--line-2)}
        table.tbl-stack tr:last-child{border-bottom:0}
        table.tbl-stack td{display:block;white-space:normal;border:0;padding:3px 0;font-size:11.5px;line-height:1.6}
        table.tbl-stack td::before{content:attr(data-l);display:inline-block;min-width:78px;color:var(--muted);
          font-size:10.5px;font-weight:500;vertical-align:top}
        table.tbl-stack td[data-l=""]::before,table.tbl-stack td:not([data-l])::before{content:none}
        table.tbl-stack td[data-l=""]{padding-top:7px}
      }`;
    const st = document.createElement('style');
    st.id = 'ops-stack-css'; st.textContent = css;
    document.head.appendChild(st);

    function label(){
      document.querySelectorAll('#app table').forEach(tb => {
        if (tb.dataset.stacked === '1') return;
        const heads = [...tb.querySelectorAll('thead th')].map(th => (th.innerText || '').trim());
        if (!heads.length) return;
        tb.classList.add('tbl-stack');
        tb.querySelectorAll('tbody tr').forEach(tr => {
          [...tr.children].forEach((td, i) => {
            if (td.hasAttribute('colspan')) return;
            if (heads[i] !== undefined) td.setAttribute('data-l', heads[i]);
          });
        });
        tb.dataset.stacked = '1';
      });
    }
    let t = null;
    const kick = () => { clearTimeout(t); t = setTimeout(label, 60); };
    const app = document.getElementById('app');
    if (app) new MutationObserver(kick).observe(app, {childList: true, subtree: true});
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', kick);
    else kick();
  })();

  /* ---------- «ليه الدرجة دي؟» من ملف العامل حتى لو تاب التقييمات ما اتفتحش ---------- */
  function findEval(id){
    for (const k of Object.keys(D)) { const r = (D[k].ev || []).find(x => x.id === id); if (r) return r; }
    try { if (typeof EV !== 'undefined') for (const k of Object.keys(EV)) { const r = (EV[k] || []).find(x => x.id === id); if (r) return r; } } catch(e) {}
    return null;
  }
  /* المعايير بتيجي من قاعدة البيانات (تاب الإدارة) وبترجع للثابت لو مفيش */
  const normCrit = list => (list || []).map(c => ({k: (c.key != null ? c.key : c.k), label: c.label}))
    .filter(c => c.k != null);
  function critOf(section){
    const b = D[section];
    if (b && b.cr && b.cr.length) return normCrit(b.cr);
    try { if (typeof CRIT !== 'undefined' && CRIT[section]) return normCrit(CRIT[section]); } catch(e) {}
    return [];
  }
  document.addEventListener('click', e => {
    const why = e.target && e.target.closest ? e.target.closest('[data-ops-why]') : null;
    if (!why) return;
    const r = findEval(why.getAttribute('data-ops-why'));
    if (!r) return;
    e.preventDefault(); e.stopPropagation();
    const crit = critOf(r.section);
    const scores = r.scores || {};
    const lines = crit.length
      ? crit.map(c => `<div class="kv"><span class="muted">${esc2(c.label)}</span><b>${scores[c.k] != null ? scores[c.k] + '/10' : '—'}</b></div>`).join('')
      : Object.keys(scores).map(k => `<div class="kv"><span class="muted">${esc2(k)}</span><b>${scores[k]}/10</b></div>`).join('');
    const body = lines || '<div class="tiny muted">المعايير التفصيلية مش مسجلة للتقييم ده.</div>';
    openModal('تفاصيل الدرجة', [], () => {});
    const box = document.querySelector('#modal-wrap .card-pad');
    if (box) box.innerHTML = body + `<div class="kv" style="margin-top:8px"><span class="muted">المتوسط</span><b>${Number(r.avg || 0)}/10 (${pct(r.avg)}٪)</b></div>
      ${r.notes ? `<div class="tiny muted" style="margin-top:8px">${esc2(r.notes)}</div>` : ''}
      <button class="btn btn-ghost btn-sm" style="margin-top:12px" id="modal-cancel">إغلاق</button>`;
  }, true);

  /* ---------- إغلاق أي مودال: زر الإغلاق أو الضغط على الخلفية ---------- */
  document.addEventListener('click', e => {
    const t = e.target;
    if (!t) return;
    if (t.id === 'modal-cancel' || t.id === 'modal-wrap') {
      if (typeof closeModal === 'function') closeModal();
    }
  }, true);

  /* ---------- الطباعة: نفس الشكل للتقرير من أي شاشة ---------- */
  const PRINT_CSS = `body{font-family:Cairo,sans-serif;padding:28px;color:#1d2b24}
    h1{font-size:20px;margin:0 0 4px}h2{font-size:13px;color:#5c6b62;margin:0 0 18px;font-weight:500}
    h3{font-size:13px;margin:16px 0 6px;color:#0a4d39}
    table{width:100%;border-collapse:collapse;font-size:11.5px;margin-bottom:6px}
    th,td{border:1px solid #dfe4e0;padding:6px 8px;text-align:right}
    th{background:#f3f6f3;font-weight:600}
    .sum{display:flex;gap:10px;flex-wrap:wrap;margin-bottom:16px}
    .sum span{border:1px solid #dfe4e0;border-radius:8px;padding:6px 10px;font-size:11.5px}
    .brand{font-size:11px;color:#a8843c;margin-bottom:14px}
    @media print{body{padding:0}}`;

  function printDoc(title, sub, sumPairs, bodyHtml){
    const sum = (sumPairs || []).map(p => `<span>${esc2(p[0])}: <b>${esc2(p[1])}</b></span>`).join('');
    const html = `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8">
      <title>${esc2(title)}</title>
      <link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700&display=swap" rel="stylesheet">
      <style>${PRINT_CSS}</style></head><body>
      <div class="brand">معهد المجد — البرنامج الموحد</div>
      <h1>${esc2(title)}</h1><h2>${esc2(sub)}</h2>
      <div class="sum">${sum}</div>${bodyHtml}</body></html>`;
    const w = window.open('', '_blank');
    if (!w) { showToast('المتصفح منع النافذة — اسمح بالنوافذ المنبثقة'); return; }
    w.document.write(html);
    w.document.close();
    setTimeout(() => { try { w.focus(); w.print(); } catch(err) {} }, 600);
  }

  /* تقرير القسم الجاهز (شاشة المدير والرئيس) — نفس محتوى الشاشة في ورقة */
  function printSectionReport(key){
    const s = (typeof SECTIONS !== 'undefined' && SECTIONS[key]) ? SECTIONS[key] : {name: key};
    if (key === 'library') {
      const L = (typeof STATS !== 'undefined' && STATS.library) ? STATS.library : {sheikhs:0,books:0,lessons:0,done:0,list:[]};
      const body = `<h3>الشيوخ والكتب والدروس</h3>
        <table><thead><tr><th>الشيخ</th><th>المادة</th><th>كتب</th><th>دروس</th><th>خلص</th></tr></thead><tbody>
        ${(L.list || []).map(r => `<tr><td>${esc2(r.name)}</td><td>${esc2(r.subject)}</td><td>${r.books}</td><td>${r.lessons}</td><td>${r.done}</td></tr>`).join('') || '<tr><td colspan="5">مفيش بيانات مسجلة.</td></tr>'}
        </tbody></table>`;
      printDoc('تقرير ' + s.name, 'مكتبة الشيوخ والكتب',
        [['شيوخ', L.sheikhs], ['كتب', L.books], ['دروس', L.lessons], ['دروس خلصت', L.done + '/' + L.lessons]], body);
      return;
    }
    const cfg = (typeof OPS !== 'undefined') ? OPS[key] : null;
    if (!cfg) { showToast('مفيش بيانات للقسم ده'); return; }
    const avg = (cfg.staff || []).length ? ((cfg.staff || []).reduce((a, x) => a + Number(x.avg || 0), 0) / cfg.staff.length).toFixed(1) : '—';
    const openW = (cfg.warnings || []).filter(w => w.state === 'مفتوح').length;
    const body = `<h3>ملفات ${esc2(pl(cfg))}</h3>
      <table><thead><tr><th>الاسم</th><th>التخصص</th><th>المتوسط</th><th>تقييمات</th><th>إنذارات</th></tr></thead><tbody>
      ${(cfg.staff || []).map(x => `<tr><td>${esc2(x.name)}</td><td>${esc2(x.spec || '—')}</td><td>${x.avg ? x.avg + '/10' : '—'}</td><td>${x.evals}</td><td>${x.warn}</td></tr>`).join('') || '<tr><td colspan="5">مفيش ملفات مسجلة.</td></tr>'}
      </tbody></table>
      <h3>آخر التقييمات</h3>
      <table><thead><tr><th>${esc2(cfg.unit)}</th><th>التاريخ</th><th>المتوسط</th><th>ملاحظات</th></tr></thead><tbody>
      ${(cfg.evals || []).slice(0, 12).map(e => `<tr><td>${esc2(e.staff)}</td><td>${esc2(e.date)}</td><td>${e.avg}/10</td><td>${esc2(e.note || '—')}</td></tr>`).join('') || '<tr><td colspan="4">مفيش تقييمات مسجلة.</td></tr>'}
      </tbody></table>`;
    printDoc('تقرير ' + cfg.title, 'أرقام القسم الحالية',
      [['عدد ' + pl(cfg), (cfg.staff || []).length], ['متوسط التقييم', avg === '—' ? '—' : avg + '/10'],
       ['إنذارات مفتوحة', openW], ['توجيهات', (cfg.directives || []).length]], body);
  }

  /* زر الطباعة في شاشة تقرير القسم للمدير والرئيس */
  if (typeof window.pageReport === 'function' && !window.__repPrintWrapped) {
    const origPageReport = window.pageReport;
    window.pageReport = function(u, key){
      let h = origPageReport.apply(this, arguments);
      try {
        const btn = `<button class="btn btn-ghost btn-sm" data-export="${key}">تصدير إكسل</button>`;
        if (h.indexOf(btn) >= 0) h = h.replace(btn, btn + `<button class="btn btn-ghost btn-sm" data-rep-print2="${key}">طباعة / PDF</button>`);
        h = h.replace(/عدد العاملون/g, 'عدد العاملين').replace(/عدد المعلمون/g, 'عدد المعلمين')
             .replace(/ملفات العاملون/g, 'ملفات العاملين').replace(/ملفات المعلمون/g, 'ملفات المعلمين');
      } catch(e) {}
      return h;
    };
    window.__repPrintWrapped = true;
  }

  /* ---------- ملف العامل ---------- */
  function staffProfile(u, cfg){
    const s = staffOf(cfg, profileId);
    const evs = evOf(cfg.key, profileId);
    const wns = wnOf(cfg.key, profileId);
    const today = new Date().toISOString().slice(0, 10);
    const wk = weekStart(today), mo = today.slice(0, 7);
    const avg = evs.length ? (evs.reduce((a, e) => a + Number(e.avg || 0), 0) / evs.length) : null;
    const wEv = evs.filter(e => weekStart(d10(e.eval_date)) === wk);
    const mEv = evs.filter(e => d10(e.eval_date).slice(0, 7) === mo);
    const wAvg = wEv.length ? wEv.reduce((a, e) => a + Number(e.avg || 0), 0) / wEv.length : null;
    const mAvg = mEv.length ? mEv.reduce((a, e) => a + Number(e.avg || 0), 0) / mEv.length : null;
    const last12 = evs.slice(0, 12);

    const tab = pt === 'warnings'
      ? (wns.length ? `<table><thead><tr><th>التاريخ</th><th>السبب</th><th>الحالة</th><th>سجّلها</th></tr></thead><tbody>${wns.map(w => `<tr>
          <td class="small">${esc2(d10(w.opened_at))}</td><td class="small">${esc2(w.reason || '—')}</td>
          <td><span class="pill ${w.status === 'تمت المراجعة' ? 'done' : 'late'}">${esc2(w.status || 'جديد')}</span></td>
          <td class="small muted">${esc2((USERS[w.created_by] || {}).name || '—')}</td></tr>`).join('')}</tbody></table>`
        : '<div class="tiny muted" style="padding:14px">مفيش إنذارات على العامل ده.</div>')
      : (last12.length ? `<table><thead><tr><th>التاريخ</th><th>المتوسط</th><th>النسبة</th><th>ملاحظات</th><th>الإجراء</th></tr></thead><tbody>${last12.map(e => `<tr>
          <td class="small">${esc2(d10(e.eval_date))}</td><td><b>${Number(e.avg || 0)}</b>/10</td>
          <td class="small">${pct(e.avg)}٪</td><td class="small muted">${esc2(e.notes || '—')}</td>
          <td><button class="btn btn-ghost btn-sm" data-ops-why="${e.id}">ليه الدرجة دي؟</button></td></tr>`).join('')}</tbody></table>`
        : '<div class="tiny muted" style="padding:14px">مفيش تقييمات مسجلة للعامل ده.</div>');

    return pageHead(s.name || 'ملف العامل', 'بيانات العامل، متوسطاته، وتقييماته وإنذاراته في مكان واحد.',
      `<div style="display:flex;gap:6px;flex-wrap:wrap">
        ${canEdit(u) ? `<button class="btn btn-primary btn-sm" data-staff-eval="1">تقييم اليوم</button>
        <button class="btn btn-ghost btn-sm" data-staff-edit="1">تعديل البيانات</button>
        <button class="btn btn-ghost btn-sm" data-staff-del="1">حذف الملف</button>` : ''}
        <button class="btn btn-ghost btn-sm" data-ops-back="1">رجوع للملفات</button>
      </div>`)
    + `<div class="grid-4" style="margin-bottom:14px">
        ${statCard('المتوسط العام', avg == null ? '—' : Number(avg).toFixed(1) + '/10', avg == null ? 'مفيش تقييمات' : pct(avg) + '٪', '⭐', 'gold')}
        ${statCard('متوسط الأسبوع', wAvg == null ? '—' : Number(wAvg).toFixed(1) + '/10', wEv.length + ' تقييم', '📅')}
        ${statCard('متوسط الشهر', mAvg == null ? '—' : Number(mAvg).toFixed(1) + '/10', mEv.length + ' تقييم', '📈')}
        ${statCard('إنذارات', wns.length, 'إجمالي', '⚠️', wns.length ? 'red' : '')}
      </div>
      <div class="grid-2" style="align-items:start">
        <div class="card"><div class="card-head"><h3>ملخص الملف</h3></div>
          <div class="card-pad">
            <div class="kv"><span class="muted">التخصص</span><b>${esc2(s.spec || '—')}</b></div>
            <div class="kv"><span class="muted">الصفة</span><b>${esc2(s.post || '—')}</b></div>
            <div class="kv"><span class="muted">ملاحظات الملف</span><b>${esc2(s.notes || '—')}</b></div>
            <div class="kv"><span class="muted">تاريخ الانضمام</span><b>${esc2(d10(s.created) || '—')}</b></div>
          </div></div>
        <div class="card"><div class="card-head"><h3>السجل</h3>
            <div style="display:flex;gap:6px">
              <button class="chip ${pt === 'evals' ? 'is-on' : ''}" data-ops-ptab="evals">التقييمات</button>
              <button class="chip ${pt === 'warnings' ? 'is-on' : ''}" data-ops-ptab="warnings">الإنذارات</button>
            </div></div>
          <div class="card-pad" style="padding-top:6px">${trendChart(evs)}${tab}</div></div>
      </div>`;
  }

  window.opsStaff = function(cfg){
    if (!cfg) return pageHead('القسم', 'اختار قسم الأول.') + '<div class="card"><div class="card-pad" style="text-align:center;padding:22px 14px"><div class="tiny muted">الصفحة دي بتفتح من جوه قسم. اختار قسم من القائمة.</div></div></div>';
    load(cfg.key);
    if (profileId) {
      const s = staffOf(cfg, profileId);
      if (s && s.id) return staffProfile(currentUser, cfg);
      profileId = null;
    }
    return `<div class="grid-2" style="align-items:start">
      <div class="card"><div class="card-head"><h3>ملفات ${esc2(pl(cfg))}</h3><span class="hint">${(cfg.staff || []).length} ملف</span></div>
        <div class="card-pad" style="padding-top:6px">
          ${(cfg.staff || []).length ? (cfg.staff).map(s => `<div class="section-row" style="cursor:pointer" data-ops-profile="${s.id}">
            <span class="sec-ico" style="width:30px;height:30px;font-size:13px">${esc2((typeof initials === 'function' ? initials(s.name) : '•'))}</span>
            <div style="flex:1;min-width:0"><div style="font-weight:600;font-size:12.5px">${esc2(s.name)}</div>
              <div class="tiny muted">${esc2(s.spec || '—')} · ${s.evals} تقييم · ${s.warn} إنذار</div></div>
            <span class="pill ${s.avg >= 8.5 ? 'done' : (s.avg >= 7 ? 'doing' : (s.avg ? 'late' : 'soft'))}">${s.avg ? s.avg : '—'}</span>
          </div>`).join('') : '<div class="tiny muted" style="padding:10px 0">مفيش ملفات لسه — أضف أول ' + esc2(cfg.unit) + '.</div>'}
        </div></div>
      <div class="card"><div class="card-head"><h3>إضافة ${esc2(cfg.unit)}</h3></div>
        <div class="card-pad"><div class="form-grid">
          <div class="field full"><label>اسم ${esc2(cfg.unit)} *</label><input id="st-name" placeholder="الاسم كامل"></div>
          <div class="field"><label>التخصص *</label><input id="st-spec" placeholder="${cfg.key === 'teachers' ? 'الفصل أو المادة' : 'المنطقة أو المهمة'}"></div>
          <div class="field"><label>الصفة</label><input id="st-post" placeholder="مثال: أساسي"></div>
          <div class="field full"><label>ملاحظات الملف</label><textarea id="st-notes" placeholder="نقاط القوة والملاحظات"></textarea></div>
        </div><button class="btn btn-primary btn-block" data-save="staff">حفظ الملف</button></div></div>
    </div>`;
  };

  /* ---------- التوجيهات ---------- */
  const ST = {'بانتظار التنفيذ': 'soft', 'قيد التنفيذ': 'doing', 'مكتمل': 'done'};
  window.opsDirectives = function(cfg){
    if (!cfg) return pageHead('القسم', 'اختار قسم الأول.') + '<div class="card"><div class="card-pad" style="text-align:center;padding:22px 14px"><div class="tiny muted">الصفحة دي بتفتح من جوه قسم. اختار قسم من القائمة.</div></div></div>';
    load(cfg.key);
    const rows = bucket(cfg.key).dr;
    return `<div class="grid-2" style="align-items:start">
      <div class="card"><div class="card-head"><h3>التوجيهات الإدارية</h3><span class="hint">${rows.length}</span></div>
        <div class="card-pad" style="padding-top:6px">
          ${rows.length ? rows.map(d => `<div style="border-bottom:1px solid var(--line);padding:10px 0">
            <div style="display:flex;justify-content:space-between;gap:8px;align-items:flex-start">
              <div style="min-width:0">
                <div class="tiny muted">${d.target ? 'توجيه خاص · ' + esc2(d.target) : 'توجيه عام'} · ${esc2(d10(d.created_at))}</div>
                <div style="font-size:12.5px;font-weight:600;margin-top:2px">${esc2(d.body)}</div>
              </div>
              <span class="pill ${ST[d.status] || 'soft'}">${esc2(d.status || 'بانتظار التنفيذ')}</span>
            </div>
            <div class="note-box" style="margin-top:8px"><span class="i">↩</span><span>${d.reply ? esc2(d.reply) : 'لم يُسجّل رد بعد.'}</span></div>
            ${canEdit(currentUser) ? `<div style="display:flex;gap:6px;margin-top:8px;flex-wrap:wrap">
              <button class="btn btn-ghost btn-sm" data-dr-reply="${d.id}">تسجيل الرد</button>
              <button class="btn btn-ghost btn-sm" data-dr-state="${d.id}">تغيير الحالة</button>
              <button class="btn btn-ghost btn-sm" data-dr-del="${d.id}">حذف</button>
            </div>` : ''}
          </div>`).join('') : '<div class="tiny muted" style="padding:12px 0">مفيش توجيهات إدارية مسجلة بعد.</div>'}
        </div></div>
      <div class="card"><div class="card-head"><h3>توجيه جديد</h3></div>
        <div class="card-pad"><div class="form-grid">
          <div class="field full"><label>نص التوجيه *</label><textarea id="dr-body" placeholder="اكتب التوجيه"></textarea></div>
          <div class="field"><label>المستلم</label><select id="dr-target"><option value="">توجيه عام لكل ${esc2(pl(cfg))}</option>${(cfg.staff || []).map(s => `<option>${esc2(s.name)}</option>`).join('')}</select></div>
          <div class="field"><label>حالة التنفيذ</label><select id="dr-state"><option>بانتظار التنفيذ</option><option>قيد التنفيذ</option><option>مكتمل</option></select></div>
        </div><button class="btn btn-primary btn-block" data-save="directive">حفظ التوجيه</button></div></div>
    </div>`;
  };

  /* ---------- التقارير ---------- */
  function reportRows(cfg){
    const b = bucket(cfg.key);
    let rows = b.ev.slice();
    if (rep.staff !== 'all') rows = rows.filter(e => e.staff_id === rep.staff);
    if (rep.from) rows = rows.filter(e => d10(e.eval_date) >= rep.from);
    if (rep.to) rows = rows.filter(e => d10(e.eval_date) <= rep.to);
    const gk = e => rep.period === 'daily' ? d10(e.eval_date) : rep.period === 'weekly' ? weekStart(d10(e.eval_date)) : d10(e.eval_date).slice(0, 7);
    const groups = {};
    rows.forEach(e => { (groups[gk(e)] = groups[gk(e)] || []).push(e); });
    return Object.keys(groups).sort().reverse().map(k => {
      const g = groups[k];
      const avg = g.reduce((a, e) => a + Number(e.avg || 0), 0) / g.length;
      return {key: k, count: g.length, avg, rows: g};
    });
  }

  window.opsReport = function(cfg){
    if (!cfg) return pageHead('القسم', 'اختار قسم الأول.') + '<div class="card"><div class="card-pad" style="text-align:center;padding:22px 14px"><div class="tiny muted">الصفحة دي بتفتح من جوه قسم. اختار قسم من القائمة.</div></div></div>';
    load(cfg.key);
    const rows = reportRows(cfg);
    const all = rows.reduce((a, g) => a + g.count, 0);
    const avgAll = all ? rows.reduce((a, g) => a + g.avg * g.count, 0) / all : null;
    const warns = bucket(cfg.key).wn.filter(w => (!rep.from || d10(w.opened_at) >= rep.from) && (!rep.to || d10(w.opened_at) <= rep.to)).length;
    return pageHead('التقارير', 'اختار العامل والفترة ونوع التجميع، وصدّر النتيجة.')
    + `<div class="card"><div class="card-head"><h3>فلتر التقرير</h3>
        <div style="display:flex;gap:6px">
          <button class="btn btn-ghost btn-sm" data-rep-csv="1">تصدير CSV</button>
          <button class="btn btn-ghost btn-sm" data-rep-print="1">طباعة / PDF</button>
        </div></div>
      <div class="card-pad">
        <div class="form-grid">
          <div class="field"><label>العامل</label><select id="rep-staff"><option value="all">جميع ${esc2(pl(cfg))}</option>${(cfg.staff || []).map(s => `<option value="${s.id}" ${rep.staff === s.id ? 'selected' : ''}>${esc2(s.name)}</option>`).join('')}</select></div>
          <div class="field"><label>من تاريخ</label><input id="rep-from" type="date" value="${esc2(rep.from)}"></div>
          <div class="field"><label>إلى تاريخ</label><input id="rep-to" type="date" value="${esc2(rep.to)}"></div>
          <div class="field"><label>نوع التقرير</label><select id="rep-period">
            <option value="daily" ${rep.period === 'daily' ? 'selected' : ''}>يومي</option>
            <option value="weekly" ${rep.period === 'weekly' ? 'selected' : ''}>أسبوعي</option>
            <option value="monthly" ${rep.period === 'monthly' ? 'selected' : ''}>شهري</option></select></div>
        </div>
        <button class="btn btn-primary btn-sm" data-rep-run="1">عرض التقرير</button>
      </div></div>
      <div class="grid-4" style="margin:14px 0">
        ${statCard('عدد التقييمات', all, 'في الفترة', '🧾')}
        ${statCard('المتوسط', avgAll == null ? '—' : Number(avgAll).toFixed(1) + '/10', avgAll == null ? 'مفيش بيانات' : pct(avgAll) + '٪', '📊', 'gold')}
        ${statCard('إنذارات', warns, 'في الفترة', '⚠️', warns ? 'red' : '')}
        ${statCard('التجميع', rep.period === 'daily' ? 'يومي' : rep.period === 'weekly' ? 'أسبوعي' : 'شهري', 'نوع التقرير', '🗓')}
      </div>
      ${rows.length ? rows.map(g => `<div class="card" style="margin-bottom:10px"><div class="card-head">
          <h3 style="font-size:13px">${esc2(g.key)}</h3><span class="hint">${g.count} تقييم · متوسط ${Number(g.avg).toFixed(1)}/10</span></div>
          <table><thead><tr><th>${esc2(cfg.unit)}</th><th>التاريخ</th><th>المتوسط</th><th>النسبة</th><th>ملاحظات</th><th>المقيّم</th></tr></thead>
          <tbody>${g.rows.map(e => `<tr><td><b>${esc2(staffOf(cfg, e.staff_id).name || '—')}</b></td>
            <td class="small">${esc2(d10(e.eval_date))}</td><td><b>${Number(e.avg || 0)}</b>/10</td>
            <td class="small">${pct(e.avg)}٪</td><td class="small muted">${esc2(e.notes || '—')}</td>
            <td class="small muted">${esc2((USERS[e.created_by] || {}).name || '—')}</td></tr>`).join('')}</tbody></table></div>`).join('')
        : '<div class="card"><div class="card-pad" style="text-align:center;padding:24px 14px"><div style="font-size:13.5px;font-weight:600;margin-bottom:6px">مفيش تقييمات في الفترة دي</div><div class="tiny muted">غيّر الفترة أو اختار عامل تاني.</div></div></div>'}`;
  };

  /* ---------- الإدارة: معايير التقييم (مش حسابات) ---------- */
  window.opsAdmin = function(cfg){
    if (!cfg) return pageHead('القسم', 'اختار قسم الأول.') + '<div class="card"><div class="card-pad" style="text-align:center;padding:22px 14px"><div class="tiny muted">الصفحة دي بتفتح من جوه قسم. اختار قسم من القائمة.</div></div></div>';
    load(cfg.key);
    const rows = bucket(cfg.key).cr;
    if (!canEdit(currentUser)) {
      return pageHead('الإدارة', 'إدارة خيارات التقييم.')
      + `<div class="card"><div class="card-pad" style="text-align:center;padding:24px 14px">
          <div style="font-size:13.5px;font-weight:600;margin-bottom:6px">مش مسموح</div>
          <div class="tiny muted">تعديل معايير التقييم لمسؤول القسم أو الرئيس أو المدير.</div></div></div>`;
    }
    return pageHead('الإدارة', 'خيارات التقييم: الاسم والدرجة القصوى والترتيب. التعديل بيأثر على التقييمات الجديدة، والقديمة بتفضل زي ما هي.',
      `<button class="btn btn-primary" data-cr-add="1">+ معيار</button>`)
    + `<div class="card"><div class="card-head"><h3>معايير ${esc2(cfg.title)}</h3><span class="hint">${rows.length}</span></div>
        <table><thead><tr><th>#</th><th>المعيار</th><th>المفتاح</th><th>الحد الأعلى</th><th>إجراء</th></tr></thead>
        <tbody>${rows.length ? rows.map(c => `<tr><td class="small">${c.ord}</td><td><b>${esc2(c.label)}</b></td>
          <td class="small muted">${esc2(c.key)}</td><td class="small">10</td>
          <td><button class="btn btn-ghost btn-sm" data-cr-edit="${esc2(c.key)}">تعديل</button>
              <button class="btn btn-ghost btn-sm" data-cr-del="${esc2(c.key)}">حذف</button></td></tr>`).join('')
          : '<tr><td colspan="5" class="small muted" style="text-align:center;padding:18px">مفيش معايير مسجلة للقسم ده.</td></tr>'}</tbody></table></div>
      <div class="note-box" style="margin-top:12px"><span class="i">🔒</span><span>الإدارة هنا بتدير <b>معايير التقييم</b> بس — مفيش إنشاء حسابات ولا أدوار من الشاشة دي. الحسابات ثابتة: ستة حسابات بأدوارها (رئيس، مدير، وأربع مسؤولين أقسام).</span></div>`;
  };

  /* ---------- ربط تاب الإدارة في محرّك القسم ---------- */
  if (typeof window.opsPage === 'function' && !window.__opsPageWrapped) {
    const origOpsPage = window.opsPage;
    window.opsPage = function(u, tab){
      if (tab === 'admin') {
        const cfg = (typeof OPS !== 'undefined') ? OPS[u.section] : null;
        if (!cfg) return origOpsPage.apply(this, arguments);
        return pageHead(cfg.title, `قسم ${cfg.title} — إدارة معايير التقييم.`)
          + tabBar(OPS_TABS, 'admin', 'section') + opsAdmin(cfg);
      }
      return origOpsPage.apply(this, arguments);
    };
    window.__opsPageWrapped = true;
  }

  /* ---------- أحداث ---------- */
  document.addEventListener('click', async e => {
    const prof = e.target.closest('[data-ops-profile]');
    if (prof) { e.preventDefault(); profileId = prof.getAttribute('data-ops-profile'); pt = 'evals'; render(); return; }
    const back = e.target.closest('[data-ops-back]');
    if (back) { e.preventDefault(); profileId = null; render(); return; }
    const ptab = e.target.closest('[data-ops-ptab]');
    if (ptab) { e.preventDefault(); pt = ptab.getAttribute('data-ops-ptab'); render(); return; }

    const dr = e.target.closest('[data-dr-reply]');
    if (dr) { e.preventDefault();
      const id = dr.getAttribute('data-dr-reply');
      const row = Object.values(D).flatMap(x => x.dr || []).find(d => d.id === id) || {};
      openModal('رد على التوجيه', [{id:'dr-reply', label:'الرد', value: row.reply || ''}], async () => {
        const reply = (document.getElementById('dr-reply') || {}).value || '';
        const res = await sb.from('directives').update({reply, status: 'قيد التنفيذ'}).eq('id', id);
        if (res && res.error) { toastErr(res.error); return; }
        closeModal(); showToast('الرد اتسجل');
        await load(ME.section, true);
      });
      return; }
    const st = e.target.closest('[data-dr-state]');
    if (st) { e.preventDefault();
      const id = st.getAttribute('data-dr-state');
      const order = ['بانتظار التنفيذ', 'قيد التنفيذ', 'مكتمل'];
      const row = Object.values(D).flatMap(x => x.dr || []).find(d => d.id === id) || {};
      const next = order[(order.indexOf(row.status) + 1) % order.length];
      const res = await sb.from('directives').update({status: next}).eq('id', id);
      if (res && res.error) { toastErr(res.error); return; }
      showToast('الحالة بقت ' + next);
      await load(ME.section, true);
      return; }
    const dl = e.target.closest('[data-dr-del]');
    if (dl) { e.preventDefault();
      const res = await sb.from('directives').delete().eq('id', dl.getAttribute('data-dr-del'));
      if (res && res.error) { toastErr(res.error); return; }
      showToast('التوجيه اتحذف'); await load(ME.section, true); return; }

    const run = e.target.closest('[data-rep-run]');
    if (run) { e.preventDefault();
      rep.staff = (document.getElementById('rep-staff') || {}).value || 'all';
      rep.from = (document.getElementById('rep-from') || {}).value || '';
      rep.to = (document.getElementById('rep-to') || {}).value || '';
      rep.period = (document.getElementById('rep-period') || {}).value || 'daily';
      render(); return; }

    const csv = e.target.closest('[data-rep-csv]');
    if (csv) { e.preventDefault();
      const cfgKey = ME.section; const cfg = (typeof OPS !== 'undefined' && OPS[cfgKey]) ? OPS[cfgKey] : null;
      if (!cfg) return;
      const rows = reportRows(cfg);
      const head = ['المجموعة', 'العامل', 'التاريخ', 'المتوسط', 'النسبة', 'ملاحظات', 'المقيّم'];
      const lines = [head.join(',')];
      rows.forEach(g => g.rows.forEach(x => lines.push([
        g.key, (staffOf(cfg, x.staff_id).name || ''), d10(x.eval_date), x.avg, pct(x.avg),
        (x.notes || '').replace(/,/g, '،'), ((USERS[x.created_by] || {}).name || '')
      ].join(','))));
      const blob = new Blob(['\ufeff' + lines.join('\n')], {type: 'text/csv;charset=utf-8'});
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'تقرير-' + cfg.title + '-' + new Date().toISOString().slice(0, 10) + '.csv';
      document.body.appendChild(a); a.click(); a.remove();
      showToast('التقرير اتصدّر'); return; }

    const crAdd = e.target.closest('[data-cr-add]');    if (crAdd) { e.preventDefault();
      openModal('معيار جديد', [{id:'cr-label', label:'اسم المعيار'}, {id:'cr-key', label:'المفتاح (إنجليزي)'}], async () => {
        const label = (document.getElementById('cr-label') || {}).value || '';
        const key = (document.getElementById('cr-key') || {}).value || '';
        if (!label.trim() || !key.trim()) { showToast('اكتب الاسم والمفتاح'); return; }
        const ord = bucket(ME.section).cr.length + 1;
        const res = await sb.from('criteria').insert({section: ME.section, key: key.trim(), label: label.trim(), ord});
        if (res && res.error) { toastErr(res.error); return; }
        closeModal(); showToast('المعيار اتضاف'); await load(ME.section, true);
      });
      return; }
    const crEdit = e.target.closest('[data-cr-edit]');
    if (crEdit) { e.preventDefault();
      const key = crEdit.getAttribute('data-cr-edit');
      const row = bucket(ME.section).cr.find(c => c.key === key) || {};
      openModal('تعديل المعيار', [{id:'cr-label', label:'اسم المعيار', value: row.label || ''}], async () => {
        const label = (document.getElementById('cr-label') || {}).value || '';
        const res = await sb.from('criteria').update({label: label.trim()}).eq('section', ME.section).eq('key', key);
        if (res && res.error) { toastErr(res.error); return; }
        closeModal(); showToast('اتعدّل'); await load(ME.section, true);
      });
      return; }
    const crDel = e.target.closest('[data-cr-del]');
    if (crDel) { e.preventDefault();
      const res = await sb.from('criteria').delete().eq('section', ME.section).eq('key', crDel.getAttribute('data-cr-del'));
      if (res && res.error) { toastErr(res.error); return; }
      showToast('المعيار اتحذف'); await load(ME.section, true); return; }
  });

  /* ---------- ملف العامل: تعديل/حذف/تقييم اليوم + طباعة التقرير ---------- */
  document.addEventListener('click', async e => {
    const ed = e.target.closest('[data-staff-edit]');
    if (ed) { e.preventDefault();
      const cfg = OPS[ME.section]; const s = staffOf(cfg, profileId);
      openModal('تعديل بيانات العامل', [
        {id:'se-name', label:'الاسم', value: s.name || ''},
        {id:'se-spec', label:'التخصص', value: s.spec || ''},
        {id:'se-post', label:'الصفة', value: s.post || ''},
        {id:'se-notes', label:'ملاحظات الملف', value: s.notes || ''}
      ], async () => {
        const name = (document.getElementById('se-name') || {}).value || '';
        if (!name.trim()) { showToast('الاسم مطلوب'); return; }
        const res = await sb.from('staff').update({
          name: name.trim(),
          spec: (document.getElementById('se-spec') || {}).value || '',
          post: (document.getElementById('se-post') || {}).value || '',
          notes: (document.getElementById('se-notes') || {}).value || ''
        }).eq('id', profileId);
        if (res && res.error) { toastErr(res.error); return; }
        closeModal(); showToast('بيانات العامل اتعدلت'); await window.CLOUD.refresh(); render();
      });
      return; }

    const del = e.target.closest('[data-staff-del]');
    if (del) { e.preventDefault();
      const cfg = OPS[ME.section]; const s = staffOf(cfg, profileId);
      openModal('حذف ملف ' + (s.name || ''), [], async () => {});
      const box = document.querySelector('#modal-wrap .card-pad');
      if (box) box.innerHTML = `<div class="tiny" style="margin-bottom:12px">هتحذف ملف <b>${esc2(s.name || '')}</b> نهائيًا. التقييمات والإنذارات المرتبطة بيه هتتشال معاه.</div>
        <div style="display:flex;gap:8px"><button class="btn btn-primary" id="staff-del-ok" style="background:var(--red)">أيوه، احذف</button>
        <button class="btn btn-ghost" id="staff-del-no">إلغاء</button></div>`;
      const ok = document.getElementById('staff-del-ok');
      const no = document.getElementById('staff-del-no');
      if (no) no.onclick = () => closeModal();
      if (ok) ok.onclick = async () => {
        const res = await sb.from('staff').delete().eq('id', profileId);
        if (res && res.error) { toastErr(res.error); return; }
        closeModal(); profileId = null; showToast('الملف اتحذف');
        await window.CLOUD.refresh(); render();
      };
      return; }

    const ev = e.target.closest('[data-staff-eval]');
    if (ev) { e.preventDefault();
      const id = profileId;
      currentTab = 'evals'; profileId = null; render();
      setTimeout(() => {
        const sel = document.getElementById('ev-staff');
        if (sel && id) { sel.value = id; }
        window.scrollTo({top: 0, behavior: 'smooth'});
      }, 250);
      return; }

    const pr2 = e.target.closest('[data-rep-print2]');
    if (pr2) { e.preventDefault(); printSectionReport(pr2.getAttribute('data-rep-print2')); return; }

    const pr = e.target.closest('[data-rep-print]');
    if (pr) { e.preventDefault();
      const cfg = OPS[ME.section]; if (!cfg) return;
      const rows = reportRows(cfg);
      const all = rows.reduce((a, g) => a + g.count, 0);
      const avgAll = all ? rows.reduce((a, g) => a + g.avg * g.count, 0) / all : null;
      const periodLbl = rep.period === 'daily' ? 'يومي' : rep.period === 'weekly' ? 'أسبوعي' : 'شهري';
      const body = rows.length ? rows.map(g => `<h3>${esc2(g.key)} — ${g.count} تقييم · متوسط ${Number(g.avg).toFixed(1)}/10</h3>
        <table><thead><tr><th>${esc2(cfg.unit)}</th><th>التاريخ</th><th>المتوسط</th><th>النسبة</th><th>ملاحظات</th><th>المقيّم</th></tr></thead><tbody>
        ${g.rows.map(x => `<tr><td>${esc2(staffOf(cfg, x.staff_id).name || '—')}</td><td>${esc2(d10(x.eval_date))}</td>
          <td>${Number(x.avg || 0)}/10</td><td>${pct(x.avg)}٪</td><td>${esc2(x.notes || '—')}</td>
          <td>${esc2((USERS[x.created_by] || {}).name || '—')}</td></tr>`).join('')}</tbody></table>`).join('')
        : '<p>مفيش تقييمات في الفترة دي.</p>';
      printDoc('تقرير ' + cfg.title,
        (rep.staff === 'all' ? 'جميع ' + pl(cfg) : (staffOf(cfg, rep.staff).name || '')) + ' · ' + (rep.from || '—') + ' – ' + (rep.to || '—') + ' · تجميع ' + periodLbl,
        [['عدد التقييمات', all], ['المتوسط', avgAll == null ? '—' : Number(avgAll).toFixed(1) + '/10'],
         ['النسبة', avgAll == null ? '—' : pct(avgAll) + '٪'], ['التجميع', periodLbl]],
        body);
      return; }
  });

  if (typeof window.refresh === 'function' && !window.__opsV4Wrapped) {
    const origRefresh = window.refresh;
    window.refresh = async function(){
      const r = await origRefresh.apply(this, arguments);
      try { for (const k of ['kitchen','cleaning','teachers']) { if (tried[k]) await load(k, true); } } catch(e) {}
      return r;
    };
    window.__opsV4Wrapped = true;
  }
})();
