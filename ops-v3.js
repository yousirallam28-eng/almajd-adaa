/* ===== أقسام العمليات (المطبخ / النظافة / أداء المعلمين): فلترة + تفاصيل المعايير + حذف + مراجعة الإنذار =====
   نفس المحرّك للتلات أقسام، وكل قسم بمعاييره.
*/
(function(){
  let EV = {}, WN = {};   // section -> rows
  let loading = {}, tried = {};
  let f = {q: '', from: '', to: ''};
  let editing = null;      // {id, section} لما بنعدّل تقييم محفوظ
  let selected = new Set();

  const esc2 = s => (typeof esc === 'function' ? esc(s) : String(s == null ? '' : s));
  const canEdit = u => !!u && (u.role === 'president' || u.role === 'manager' || u.role === 'head');
  const pct = a => Math.round(Number(a || 0) * 10);

  async function loadSection(key, force){
    if (loading[key]) return;
    if (!force && tried[key]) return;
    loading[key] = true; tried[key] = true;
    try {
      const e = await sb.from('evaluations').select('*').eq('section', key).order('eval_date', {ascending: false});
      if (e && e.data) EV[key] = e.data;
      const w = await sb.from('warnings').select('*').eq('section', key).order('opened_at', {ascending: false});
      if (w && w.data) WN[key] = w.data;
    } catch(err) {}
    loading[key] = false;
    try { window.render(); } catch(e) {}
  }

  function staffName(cfg, id){ const s = (cfg.staff || []).find(x => x.id === id); return s ? s.name : '—'; }
  function filtered(cfg){
    const rows = EV[cfg.key] || [];
    const q = f.q.trim();
    return rows.filter(r => {
      if (q && !staffName(cfg, r.staff_id).includes(q)) return false;
      if (f.from && r.eval_date < f.from) return false;
      if (f.to && r.eval_date > f.to) return false;
      return true;
    });
  }

  function gradePill(avg){
    const a = Number(avg || 0);
    if (a >= 8.5) return `<span class="pill done">ممتاز</span>`;
    if (a >= 7) return `<span class="pill doing">جيد</span>`;
    return `<span class="pill late">ضعيف</span>`;
  }

  window.opsEvals = function(cfg){
    loadSection(cfg.key);
    const rows = filtered(cfg);
    const crit = (typeof CRIT !== 'undefined' && CRIT[cfg.key]) ? CRIT[cfg.key] : [];
    return `<div class="grid-2" style="align-items:start">
      <div class="card"><div class="card-head"><h3>تقييم جديد</h3><span class="hint">كل معيار من ١٠</span></div>
        <div class="card-pad">
          <div class="form-grid">
            <div class="field"><label>${esc2(cfg.unit)} *</label><select id="ev-staff">${(cfg.staff || []).map(s => `<option value="${s.id}">${esc2(s.name)}</option>`).join('')}</select></div>
            <div class="field"><label>تاريخ التقييم *</label><input id="ev-date" type="date" value="${new Date().toISOString().slice(0,10)}"></div>
          </div>
          <div style="display:grid;gap:8px;margin:6px 0 12px">
            ${crit.map(c => `<div style="display:flex;align-items:center;gap:10px">
              <span style="flex:1;font-size:12px">${esc2(c.label)}</span>
              <input class="ev-score" data-k="${c.k}" style="width:64px;border:1px solid var(--line);border-radius:9px;padding:6px 8px;text-align:center" value="8" maxlength="2">
            </div>`).join('')}
          </div>
          <div class="field full" style="margin-bottom:10px"><label>ملاحظات التقييم</label><textarea id="ev-notes" placeholder="ملاحظات على التقييم"></textarea></div>
          <div class="note-box" style="margin-bottom:10px"><span class="i">Σ</span><span>المتوسط بيتحسب تلقائي، وأقل من ٧ بيعمل إنذار تلقائي بسبب مسجّل.</span></div>
          <button class="btn btn-primary btn-block" data-save="eval">حفظ التقييم</button>
        </div></div>
      <div class="card"><div class="card-head"><h3>التقييمات اليومية</h3>
          <div style="display:flex;gap:6px;align-items:center">
            ${canEdit(currentUser) ? `<button class="btn btn-ghost btn-sm" id="ops-bulk-del" disabled>حذف المحدد (0)</button>` : ''}
            <span class="hint">${rows.length} من ${(EV[cfg.key] || []).length}</span></div></div>
        <div class="card-pad" style="padding-top:8px">
          <div class="form-grid" style="margin-bottom:10px">
            <div class="field"><label>بحث بالعامل</label><input id="ops-q" value="${esc2(f.q)}" placeholder="اسم العامل"></div>
            <div class="field"><label>من تاريخ</label><input id="ops-from" type="date" value="${esc2(f.from)}"></div>
            <div class="field"><label>إلى تاريخ</label><input id="ops-to" type="date" value="${esc2(f.to)}"></div>
            <div class="field" style="display:flex;align-items:flex-end;gap:6px">
              <button class="btn btn-primary btn-sm" data-ops-filter="1">تطبيق</button>
              <button class="btn btn-ghost btn-sm" data-ops-reset="1">مسح</button>
            </div>
          </div>
        </div>
        <table><thead><tr>${canEdit(currentUser) ? '<th><input type="checkbox" id="ops-sel-all" aria-label="تحديد الكل"></th>' : ''}<th>التاريخ</th><th>${esc2(cfg.unit)}</th><th>المتوسط</th><th>النسبة</th><th>التقدير</th><th>المقيّم</th><th>إجراء</th></tr></thead>
        <tbody>${rows.length ? rows.map(r => `<tr>
          ${canEdit(currentUser) ? `<td><input type="checkbox" class="ops-sel" value="${r.id}" aria-label="تحديد"></td>` : ''}
          <td class="small">${esc2(String(r.eval_date).slice(0, 10))}</td>
          <td><b>${esc2(staffName(cfg, r.staff_id))}</b></td>
          <td><b>${Number(r.avg || 0)}</b>/10</td>
          <td class="small">${pct(r.avg)}٪</td>
          <td>${gradePill(r.avg)}</td>
          <td class="small muted">${esc2((USERS[r.created_by] || {}).name || '—')}</td>
          <td style="white-space:nowrap">
            <button class="btn btn-ghost btn-sm" data-ops-why="${r.id}">ليه الدرجة دي؟</button>
            ${canEdit(currentUser) ? `<button class="btn btn-ghost btn-sm" data-ops-edit="${r.id}">تعديل</button><button class="btn btn-ghost btn-sm" data-ops-del-eval="${r.id}">حذف</button>` : ''}
          </td></tr>`).join('') : `<tr><td colspan="${canEdit(currentUser) ? 8 : 7}" class="small muted" style="text-align:center;padding:18px">مفيش تقييمات في الفترة دي.</td></tr>`}</tbody></table>
      </div></div>`;
  };

  window.opsWarnings = function(cfg){
    loadSection(cfg.key);
    const rows = WN[cfg.key] || [];
    const fresh = rows.filter(w => w.status !== 'تمت المراجعة').length;
    return pageHead('سجل الإنذارات', 'كل تقييم أقل من ٧ بيعمل إنذار بسبب مسجّل، ومحتاج مراجعة.',
      `<span class="pill ${fresh ? 'late' : 'done'}">${fresh} جديد</span>`)
    + `<div class="note-box" style="margin-bottom:12px"><span class="i">⚠️</span><span>آلية الإنذار التلقائي: أي تقييم أقل من ٧ بينزل إنذار مرتبط بالسبب، ويفضل «جديد» لحد ما يتراجع.</span></div>
      <div class="card"><div class="card-head"><h3>الإنذارات</h3><span class="hint">${rows.length}</span></div>
        <table><thead><tr><th>الحالة</th><th>${esc2(cfg.unit)}</th><th>التاريخ</th><th>السبب</th><th>سجّلها</th><th>إجراء</th></tr></thead>
        <tbody>${rows.length ? rows.map(w => `<tr>
          <td><span class="pill ${w.status === 'تمت المراجعة' ? 'done' : 'late'}">${esc2(w.status || 'جديد')}</span></td>
          <td><b>${esc2(staffName(cfg, w.staff_id))}</b></td>
          <td class="small">${esc2(String(w.opened_at).slice(0, 10))}</td>
          <td class="small">${esc2(w.reason || '—')}</td>
          <td class="small muted">${esc2((USERS[w.created_by] || {}).name || '—')}</td>
          <td>${w.status === 'تمت المراجعة' ? '' : `<button class="btn btn-ghost btn-sm" data-ops-review="${w.id}">مراجعة السبب</button>`}</td>
        </tr>`).join('') : '<tr><td colspan="6" class="small muted" style="text-align:center;padding:18px">مفيش إنذارات مسجلة.</td></tr>'}</tbody></table></div>`;
  };

  /* بعد أي حفظ من الهاندلر المشترك (تقييم/إنذار) نعيد تحميل بيانات القسم */
  if (typeof window.refresh === 'function' && !window.__opsRefreshWrapped) {
    const origRefresh = window.refresh;
    window.refresh = async function(){
      const r = await origRefresh.apply(this, arguments);
      try { for (const k of ['kitchen','cleaning','teachers']) { if (tried[k]) await loadSection(k, true); } } catch(e) {}
      return r;
    };
    window.__opsRefreshWrapped = true;
  }

  document.addEventListener('click', async e => {
    const apply = e.target.closest('[data-ops-filter]');
    if (apply) { e.preventDefault();
      f.q = (document.getElementById('ops-q') || {}).value || '';
      f.from = (document.getElementById('ops-from') || {}).value || '';
      f.to = (document.getElementById('ops-to') || {}).value || '';
      render(); return; }
    const reset = e.target.closest('[data-ops-reset]');
    if (reset) { e.preventDefault(); f = {q: '', from: '', to: ''}; render(); return; }
    const why = e.target.closest('[data-ops-why]');
    if (why) { e.preventDefault();
      const id = why.getAttribute('data-ops-why');
      const all = Object.values(EV).flat();
      const r = all.find(x => x.id === id);
      if (!r) return;
      const crit = (typeof CRIT !== 'undefined' && CRIT[r.section]) ? CRIT[r.section] : [];
      const scores = r.scores || {};
      const lines = crit.length
        ? crit.map(c => `<div class="kv"><span class="muted">${esc2(c.label)}</span><b>${scores[c.k] != null ? scores[c.k] + '/10' : '—'}</b></div>`).join('')
        : Object.keys(scores).map(k => `<div class="kv"><span class="muted">${esc2(k)}</span><b>${scores[k]}/10</b></div>`).join('');
      const body = lines || '<div class="tiny muted">المعايير التفصيلية مش مسجلة للتقييم ده.</div>';
      const el = document.getElementById('app');
      openModal('تفاصيل الدرجة', [], () => {});
      const box = document.querySelector('#modal-wrap .card-pad');
      if (box) box.innerHTML = body + `<div class="kv" style="margin-top:8px"><span class="muted">المتوسط</span><b>${Number(r.avg || 0)}/10 (${pct(r.avg)}٪)</b></div>
        ${r.notes ? `<div class="tiny muted" style="margin-top:8px">${esc2(r.notes)}</div>` : ''}
        <button class="btn btn-ghost btn-sm" style="margin-top:12px" id="modal-cancel">إغلاق</button>`;
      return; }
    const del = e.target.closest('[data-ops-del-eval]');
    if (del) { e.preventDefault();
      const id = del.getAttribute('data-ops-del-eval');
      const res = await sb.from('evaluations').delete().eq('id', id);
      if (res && res.error) { toastErr(res.error); return; }
      showToast('التقييم اتحذف');
      for (const k of Object.keys(EV)) await loadSection(k, true);
      return; }
    const rev = e.target.closest('[data-ops-review]');
    if (rev) { e.preventDefault();
      const id = rev.getAttribute('data-ops-review');
      const res = await sb.from('warnings').update({status: 'تمت المراجعة', closed_at: new Date().toISOString().slice(0, 10)}).eq('id', id);
      if (res && res.error) { toastErr(res.error); return; }
      showToast('الإنذار اتراجع');
      for (const k of Object.keys(WN)) await loadSection(k, true);
      return; }
  });

  /* ===== منع تكرار تقييم نفس العامل في نفس اليوم + تعديل تقييم محفوظ ===== */
  document.addEventListener('click', async e => {
    const save = e.target.closest('[data-save="eval"]');
    if (!save) return;
    const staffId = (document.getElementById('ev-staff') || {}).value;
    const date = (document.getElementById('ev-date') || {}).value || new Date().toISOString().slice(0, 10);
    if (!staffId) return;
    const scores = {};
    document.querySelectorAll('.ev-score').forEach(i => { scores[i.dataset.k] = Number(i.value) || 0; });
    const vals = Object.values(scores);
    const avg = vals.length ? Math.round(vals.reduce((a, b) => a + b, 0) / vals.length * 10) / 10 : 0;
    const notes = (document.getElementById('ev-notes') || {}).value || '';

    if (editing && editing.id) {
      e.preventDefault(); e.stopPropagation();
      const res = await sb.from('evaluations').update({scores, avg, notes}).eq('id', editing.id);
      if (res && res.error) { toastErr(res.error); return; }
      editing = null;
      showToast('التقييم اتعدّل — المتوسط ' + avg);
      await loadSection(ME.section, true);
      return;
    }

    const dup = (EV[ME.section] || []).find(r => r.staff_id === staffId && String(r.eval_date).slice(0, 10) === date);
    if (dup) {
      e.preventDefault(); e.stopPropagation();
      showToast('العامل ده اتقيّم في اليوم ده خلاص — استخدم «تعديل» في الصف');
      return;
    }
  }, true);

  document.addEventListener('click', async e => {
    const ed = e.target.closest('[data-ops-edit]');
    if (ed) { e.preventDefault();
      const id = ed.getAttribute('data-ops-edit');
      const row = Object.values(EV).flat().find(x => x.id === id);
      if (!row) return;
      editing = {id: row.id, section: row.section};
      const sel = document.getElementById('ev-staff');
      if (sel) sel.value = row.staff_id;
      const d = document.getElementById('ev-date'); if (d) d.value = String(row.eval_date).slice(0, 10);
      const sc = row.scores || {};
      document.querySelectorAll('.ev-score').forEach(i => { if (sc[i.dataset.k] != null) i.value = sc[i.dataset.k]; });
      const nt = document.getElementById('ev-notes'); if (nt) nt.value = row.notes || '';
      const btn = document.querySelector('[data-save="eval"]'); if (btn) btn.textContent = 'حفظ التعديل';
      showToast('التقييم اتحمّل في النموذج — عدّل واحفظ');
      window.scrollTo({top: 0, behavior: 'smooth'});
      return; }

    const all = e.target.closest('#ops-sel-all');
    if (all) {
      document.querySelectorAll('.ops-sel').forEach(b => { b.checked = all.checked; });
      syncBulk(); return; }

    const bulk = e.target.closest('#ops-bulk-del');
    if (bulk) { e.preventDefault();
      const ids = [...document.querySelectorAll('.ops-sel:checked')].map(b => b.value);
      if (!ids.length) return;
      const res = await sb.from('evaluations').delete().in('id', ids);
      if (res && res.error) { toastErr(res.error); return; }
      showToast('اتحذف ' + ids.length + ' تقييم');
      selected = new Set();
      for (const k of Object.keys(EV)) await loadSection(k, true);
      return; }
  });

  document.addEventListener('change', e => {
    if (e.target.closest('.ops-sel')) syncBulk();
  });

  function syncBulk(){
    const n = document.querySelectorAll('.ops-sel:checked').length;
    const b = document.getElementById('ops-bulk-del');
    if (b) { b.disabled = n === 0; b.textContent = 'حذف المحدد (' + n + ')'; }
    const all = document.getElementById('ops-sel-all');
    const boxes = document.querySelectorAll('.ops-sel');
    if (all) { all.checked = boxes.length > 0 && n === boxes.length; all.indeterminate = n > 0 && n < boxes.length; }
  }
})();
