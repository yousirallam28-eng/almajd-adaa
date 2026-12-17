/* ===== مهامي المدمجة: مهمة واحدة = أهدافها جواها + أهداف الشهر بنفس الشكل =====
   موديل واحد للأهداف (جدول goals):
   - هدف مربوط بمهمة  → task_id موجود  → بيظهر جوه المهمة
   - هدف شهري مستقل   → task_id فاضي  → بيظهر في «أهداف الشهر»
   نفس المكوّن، نفس الحالات (لسه → للمراجعة → معتمد)، نفس الأزرار في الحالتين.
*/
(function(){
  let G = [];
  let tried = false, loading = false;
  let fStatus = 'all';
  let fSection = 'all';

  const LBL = {red: 'لسه', review: 'للمراجعة', green: 'معتمد'};
  const CLS = {red: 'late', review: 'doing', green: 'done'};
  const COLOR = {red: 'var(--red)', review: 'var(--amber)', green: 'var(--green)'};
  const BG = {red: 'var(--red-bg)', review: 'var(--amber-bg)', green: 'var(--green-bg)'};
  const fmt = d => (d ? String(d).slice(0, 10) : '—');
  const esc2 = s => (typeof esc === 'function' ? esc(s) : String(s == null ? '' : s));

  async function loadGoals(force){
    if (loading) return;
    if (!force && tried) return;
    loading = true; tried = true;
    try {
      const res = await sb.from('goals').select('*').order('due_date', {ascending: true, nullsFirst: false});
      if (res && res.data) G = res.data;
    } catch(e) {}
    loading = false;
    try { window.render(); } catch(e) {}
  }

  const goalsOf = taskId => G.filter(g => g.task_id === taskId);
  const monthGoals = () => G.filter(g => !g.task_id);
  const pending = () => G.filter(g => g.state === 'review');

  function prog(taskId){
    const gs = goalsOf(taskId);
    const done = gs.filter(g => g.state === 'green').length;
    return {total: gs.length, done, pct: gs.length ? Math.round(done / gs.length * 100) : 0};
  }

  function goalRow(g, withTask, u){
    const canApprove = u && u.role !== 'head';
    const btns = [];
    if (g.state === 'red') btns.push(`<button class="btn btn-sm btn-primary" data-goal-done="${g.id}">خلصت</button>`);
    if (g.state === 'review' && canApprove) {
      btns.push(`<button class="btn btn-sm btn-primary" data-goal-approve="${g.id}">اعتماد</button>`);
      btns.push(`<button class="btn btn-sm btn-ghost" data-goal-reject="${g.id}">مش تمام</button>`);
    }
    if (g.state === 'green' && canApprove) btns.push(`<button class="btn btn-sm btn-ghost" data-goal-back="${g.id}">إرجاع</button>`);
    return `<div class="section-row" style="align-items:flex-start">
      <span class="sec-ico" style="width:28px;height:28px;font-size:12px;background:${BG[g.state] || 'var(--line)'};color:${COLOR[g.state] || 'var(--muted)'}">●</span>
      <div style="flex:1;min-width:0">
        <div style="font-size:12.5px;font-weight:600">${esc2(g.title)}</div>
        <div class="tiny muted">${withTask ? esc2(g.section) + ' · ' : ''}التسليم ${esc2(fmt(g.due_date))}</div>
      </div>
      <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">
        <span class="pill ${CLS[g.state] || 'soft'}">${LBL[g.state] || g.state}</span>
        ${btns.join('')}
      </div>
    </div>`;
  }

  const DURLBL = {1:'يوم', 2:'يومين', 3:'٣ أيام', 7:'أسبوع', 14:'أسبوعين', 28:'٤ أسابيع'};
  const REPLBL = {none:'', daily:'يومي', weekly:'أسبوعي'};

  function taskCard(u, t){
    const gs = goalsOf(t.id), p = prog(t.id);
    const secName = (SECTIONS[t.section] || {}).name || '—';
    return `<div class="task-item" style="align-items:flex-start;flex-wrap:wrap">
      <span class="box ${t.status === 'done' ? 'done' : ''}">${t.status === 'done' ? '✓' : ''}</span>
      <div class="body" style="min-width:0">
        <div class="task-title">${esc2(t.title)}</div>
        <div class="task-meta"><span>${esc2(secName)}</span><span>📅 ${esc2(t.due || '—')}</span>
          ${t.durationDays ? `<span>⏱ ${esc2(DURLBL[t.durationDays] || t.durationDays + ' يوم')}</span>` : ''}
          ${REPLBL[t.repeat] ? `<span>🔁 ${esc2(REPLBL[t.repeat])}</span>` : ''}
          <span>${p.done} / ${p.total} هدف</span></div>
        <div class="progress ${p.pct === 0 ? 'zero' : ''}" style="margin:8px 0 6px"><i style="width:${p.pct}%"></i></div>
        ${gs.length ? gs.map(g => goalRow(g, false, u)).join('') : '<div class="tiny muted" style="padding:2px 0 4px">مفيش أهداف لسه — قسّم المهمة لأهداف صغيرة.</div>'}
        <button class="btn btn-ghost btn-sm" style="margin-top:6px" data-goal-add="${t.id}">+ هدف</button>
      </div>
      <div class="side">${pill(t.status)}</div>
    </div>`;
  }

  function emptyBox(title, sub){
    return `<div class="card"><div class="card-pad" style="text-align:center;padding:24px 14px">
      <div style="font-size:13.5px;font-weight:600;margin-bottom:6px">${esc2(title)}</div>
      <div class="tiny muted">${esc2(sub)}</div></div></div>`;
  }

  window.mahamiPage = function(u){
    if (!tried) loadGoals();
    const allMine = (u.role === 'president' || u.role === 'manager')
      ? TASKS
      : TASKS.filter(t => t.to === u.id || t.section === u.section);
    const mine = allMine.filter(t => {
      if (fSection !== 'all' && t.section !== fSection) return false;
      if (fStatus === 'open') return t.status !== 'done';
      if (fStatus === 'late') return t.status === 'late';
      if (fStatus === 'done') return t.status === 'done';
      return true;
    });
    const open = allMine.filter(t => t.status !== 'done');
    const late = allMine.filter(t => t.status === 'late').length;
    const done = allMine.filter(t => t.status === 'done').length;
    const pend = pending();

    const secs = [...new Set(allMine.map(t => t.section).filter(Boolean))];
    const statusChips = [['all', 'الكل'], ['open', 'مفتوحة'], ['late', 'متأخرة'], ['done', 'خلصت']]
      .map(([k, label]) => `<button class="chip ${fStatus === k ? 'is-on' : ''}" data-tg-filter="${k}">${label}</button>`).join('');
    const secChips = [`<button class="chip ${fSection === 'all' ? 'is-on' : ''}" data-tg-sec="all">كل الأقسام</button>`]
      .concat(secs.map(k => `<button class="chip ${fSection === k ? 'is-on' : ''}" data-tg-sec="${k}">${esc2((SECTIONS[k] || {}).name || k)}</button>`)).join('');

    const banner = pend.length
      ? `<div class="note-box" style="margin-bottom:14px"><span class="i">👁</span><span>${pend.length} هدف مستني اعتماد — الاعتماد بيقفل الهدف وبيحرّك نسبة المهمة.</span></div>`
      : '';

    return pageHead('مهامي', 'المهام اللي وصلتك، وأهدافها جواها، وأهداف الشهر — كل هدف بيمشي: لسه → للمراجعة → معتمد.')
    + banner
    + `<div class="grid-4">
        ${statCard('مفتوحة', open.length, 'محتاجة شغل', '📥')}
        ${statCard('متأخرة', late, 'فات ميعادها', '⚠️', 'red')}
        ${statCard('أهداف مستنية اعتماد', pend.length, 'مستنية موافقتك', '👁', 'amber')}
        ${statCard('خلصت', done, 'مهام معتمدة', '✅')}
      </div>
      <div class="grid-2" style="margin-top:16px;align-items:start">
      <div class="card" style="margin-top:16px"><div class="card-head"><h3>المهام وأهدافها</h3><span class="hint">${mine.length} من ${allMine.length}</span></div>
          <div class="card-pad" style="padding-top:10px">
            <div class="chips" style="margin-bottom:8px">${statusChips}</div>
            ${secs.length ? `<div class="chips" style="margin-bottom:10px">${secChips}</div>` : ''}
            ${mine.length ? mine.map(t => taskCard(u, t)).join('') : emptyBox(allMine.length ? 'مفيش نتائج في الفلتر ده' : 'مفيش مهام لسه', allMine.length ? 'غيّر الفلتر أو ارجع للكل.' : 'أول ما توصلك مهمة هتلاقيها هنا، وتقدر تقسّمها لأهداف.')}
          </div></div>
        <div>
          <div class="card"><div class="card-head"><h3>أهداف الشهر</h3>
              <button class="btn btn-ghost btn-sm" data-goal-add="">+ هدف</button></div>
            <div class="card-pad" style="padding-top:6px">
              ${monthGoals().length ? monthGoals().map(g => goalRow(g, true, u)).join('') : '<div class="tiny muted" style="padding:8px 0">مفيش أهداف شهرية لسه — أضف هدف أو اربطه بمهمة.</div>'}
            </div></div>
          <div class="card" style="margin-top:14px"><div class="card-head"><h3>أقسام المهام</h3><span class="hint">${MY_SECTIONS.length} أقسام</span></div>
            <div class="card-pad"><div class="chips">${MY_SECTIONS.map(s => `<span class="chip">${esc2(s)}</span>`).join('')}</div>
              <div class="tiny muted" style="margin-top:8px">الأقسام بتتدار من صفحة الإعدادات.</div></div></div>
        </div>
      </div>`;
  };

  function upsertLocal(row){
    const i = G.findIndex(g => g.id === row.id);
    if (i >= 0) G[i] = row; else G.push(row);
  }

  document.addEventListener('click', async e => {
    const f1 = e.target.closest('[data-tg-filter]');
    if (f1) { e.preventDefault(); fStatus = f1.getAttribute('data-tg-filter'); render(); return; }
    const f2 = e.target.closest('[data-tg-sec]');
    if (f2) { e.preventDefault(); fSection = f2.getAttribute('data-tg-sec'); render(); return; }
    const add = e.target.closest('[data-goal-add]');
    if (add) {
      e.preventDefault();
      const taskId = add.getAttribute('data-goal-add') || null;
      openModal('هدف جديد', [
        {id:'goal-title', label:'اسم الهدف', value:''},
        {id:'goal-due', label:'ميعاد التسليم (سنة-شهر-يوم)', value: new Date().toISOString().slice(0,10)}
      ], async () => {
        const title = (document.getElementById('goal-title').value || '').trim();
        const due = (document.getElementById('goal-due').value || '').trim();
        if (!title) { showToast('اكتب اسم الهدف'); return; }
        closeModal();
        const sec = taskId ? ((TASKS.find(t => t.id === taskId) || {}).section || null) : null;
        const res = await sb.from('goals').insert({
          title, due_date: due || null, state: 'red', section: sec, task_id: taskId || null
        }).select();
        if (res && res.error) { toastErr(res.error); return; }
        if (res && res.data && res.data[0]) upsertLocal(res.data[0]);
        showToast('الهدف اتضاف');
        render();
      });
      return;
    }

    const pick = sel => { const el = e.target.closest(sel); return el ? el.getAttribute(sel.slice(1, -1)) : null; };
    let id = null, next = null;
    if ((id = pick('[data-goal-done]'))) next = 'review';
    else if ((id = pick('[data-goal-approve]'))) next = 'green';
    else if ((id = pick('[data-goal-reject]'))) next = 'red';
    else if ((id = pick('[data-goal-back]'))) next = 'red';
    if (!id) return;
    e.preventDefault();
    const res = await sb.from('goals').update({state: next}).eq('id', id).select();
    if (res && res.error) { toastErr(res.error); return; }
    if (res && res.data && res.data[0]) upsertLocal(res.data[0]);
    showToast(next === 'review' ? 'الهدف اتحول للمراجعة' : (next === 'green' ? 'الهدف اتعتمد' : 'الهدف رجع لسه'));
    render();
  });

  setTimeout(() => { if (typeof currentUser !== 'undefined' && currentUser) loadGoals(); }, 2000);
})();
