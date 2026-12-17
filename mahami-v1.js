/* ===== مهامي: أهداف فرعية للمهمة + شريط تقدم + المراجعة والاعتماد ===== */
(function(){
  let TGOALS = [];
  let loaded = false;
  let tried = false;
  let loading = false;
  let navAdded = false;

  const STATE_LABEL = {red: 'لسه', review: 'للمراجعة', green: 'معتمد'};
  const STATE_CLASS = {red: 'late', review: 'doing', green: 'done'};
  const fmt = d => (d ? String(d).slice(0, 10) : '—');

  async function loadGoals(force){
    if (loading) return;
    if (!force && (loaded || tried)) return;
    loading = true; tried = true;
    try {
      const res = await sb.from('task_goals').select('*').order('due_date', {ascending: true});
      if (res && res.data) { TGOALS = res.data; loaded = true; }
    } catch(e) {}
    loading = false;
    try { window.render(); } catch(e) {}
  }

  function goalsOf(taskId){ return TGOALS.filter(g => g.task_id === taskId); }
  function progress(taskId){
    const gs = goalsOf(taskId);
    const done = gs.filter(g => g.state === 'green').length;
    return {total: gs.length, done, pct: gs.length ? Math.round(done / gs.length * 100) : 0};
  }
  function pendingCount(){ return TGOALS.filter(g => g.state === 'review').length; }

  function myTasks(u){
    if (u.role === 'president') return TASKS;
    if (u.role === 'manager') return TASKS;
    return TASKS.filter(t => t.section === u.section || t.to === u.id);
  }

  function goalRow(u, g){
    const canAct = u.role !== 'head' || true;
    const btns = [];
    if (g.state === 'red') btns.push(`<button class="btn btn-sm btn-primary" data-tg-done="${g.id}">خلصت</button>`);
    if (g.state === 'review' && canAct) {
      btns.push(`<button class="btn btn-sm btn-primary" data-tg-approve="${g.id}">اعتماد</button>`);
      btns.push(`<button class="btn btn-sm btn-ghost" data-tg-reject="${g.id}">مش تمام</button>`);
    }
    if (g.state === 'green') btns.push(`<button class="btn btn-sm btn-ghost" data-tg-back="${g.id}">إرجاع</button>`);
    return `<div class="section-row" style="align-items:flex-start">
      <span class="pill ${STATE_CLASS[g.state]}">${STATE_LABEL[g.state]}</span>
      <div style="flex:1;min-width:0">
        <div style="font-weight:600;font-size:12.5px">${esc(g.title)}</div>
        <div class="tiny muted">ميعاد ${esc(fmt(g.due_date))}</div>
      </div>
      <div style="display:flex;gap:6px;flex-wrap:wrap">${btns.join('')}</div>
    </div>`;
  }

  function taskBlock(u, t){
    const gs = goalsOf(t.id), p = progress(t.id);
    const secName = (SECTIONS[t.section] || {}).name || '—';
    return `<div class="card" style="margin-bottom:12px">
      <div class="card-head"><div><h3 style="margin:0">${esc(t.title)}</h3>
        <div class="tiny muted">${esc(secName)} · ميعاد ${esc(t.due || '—')}</div></div>
        <span class="pill ${t.status === 'done' ? 'done' : (t.status === 'late' ? 'late' : 'doing')}">${p.done} / ${p.total} هدف</span></div>
      <div class="card-pad">
        <div style="height:8px;background:var(--line);border-radius:6px;overflow:hidden;margin-bottom:10px">
          <div style="height:100%;width:${p.pct}%;background:var(--forest)"></div>
        </div>
        ${gs.length ? gs.map(g => goalRow(u, g)).join('') : '<div class="tiny muted">مفيش أهداف لسه — أضف هدف أو أكتر للمهمة.</div>'}
        <button class="btn btn-ghost btn-sm" style="margin-top:10px" data-tg-add="${t.id}">+ هدف</button>
      </div></div>`;
  }

  function pageTaskGoals(u){
    const mine = myTasks(u);
    const pend = pendingCount();
    const body = mine.length
      ? mine.map(t => taskBlock(u, t)).join('')
      : '<div class="card"><div class="card-pad" style="text-align:center;padding:26px 14px"><div style="font-size:14px;font-weight:600;margin-bottom:6px">مفيش مهام لسه</div><div class="tiny muted">أول ما توصل مهمة، هتقدر تقسّمها لأهداف وتتابع نسبة الإنجاز.</div></div></div>';
    return pageHead('أهداف المهام', 'كل مهمة مقسّمة أهداف صغيرة، وكل هدف بيمشي: لسه → للمراجعة → معتمد.',
      pend ? `<span class="badge-demo">${pend} مستنية اعتماد</span>` : '')
      + (pend ? `<div class="note-box" style="margin-bottom:12px"><span class="i">👁</span><span>${pend} هدف مستني اعتمادك — الاعتماد بيمشي المهمة للأمام.</span></div>` : '')
      + body;
  }

  async function refreshAndRender(){ await loadGoals(true); }

  function upsertLocal(row){
    const i = TGOALS.findIndex(g => g.id === row.id);
    if (i >= 0) TGOALS[i] = row; else TGOALS.push(row);
  }

  document.addEventListener('click', async e => {
    const add = e.target.closest('[data-tg-add]');
    if (add) {
      e.preventDefault();
      const taskId = add.dataset.tgAdd;
      openModal('هدف جديد', [
        {id:'tg-title', label:'اسم الهدف', value:''},
        {id:'tg-due', label:'الميعاد (سنة-شهر-يوم)', value: new Date().toISOString().slice(0,10)}
      ], async () => {
        const title = (document.getElementById('tg-title').value || '').trim();
        const due = (document.getElementById('tg-due').value || '').trim();
        if (!title) { showToast('اكتب اسم الهدف'); return; }
        closeModal();
        const res = await sb.from('task_goals').insert({task_id: taskId, title, due_date: due || null, state: 'red'}).select();
        if (res && res.error) { toastErr(res.error); return; }
        if (res && res.data && res.data[0]) upsertLocal(res.data[0]);
        showToast('الهدف اتضاف');
        render();
      });
      return;
    }
    const done = e.target.closest('[data-tg-done]');
    const approve = e.target.closest('[data-tg-approve]');
    const reject = e.target.closest('[data-tg-reject]');
    const back = e.target.closest('[data-tg-back]');
    let id = null, next = null;
    if (done) { id = done.dataset.tgDone; next = 'review'; }
    else if (approve) { id = approve.dataset.tgApprove; next = 'green'; }
    else if (reject) { id = reject.dataset.tgReject; next = 'red'; }
    else if (back) { id = back.dataset.tgBack; next = 'red'; }
    if (!id) return;
    e.preventDefault();
    const res = await sb.from('task_goals').update({state: next}).eq('id', id).select();
    if (res && res.error) { toastErr(res.error); return; }
    if (res && res.data && res.data[0]) upsertLocal(res.data[0]);
    showToast(next === 'review' ? 'الهدف اتحول للمراجعة' : (next === 'green' ? 'الهدف اتعتمد' : 'الهدف رجع لسه'));
    render();
  });

  /* إضافة الصفحة للقائمة والصفحات */
  const origNav = window.navFor;
  if (typeof origNav === 'function') {
    window.navFor = function(u){
      const items = origNav(u) || [];
      if (!items.some(i => i.key === 'taskgoals')) {
        items.splice(Math.max(0, items.length - 1), 0, {key:'taskgoals', label:'أهداف المهام', icon:'🎯'});
      }
      navAdded = true;
      return items;
    };
  }

  const origContent = window.content;
  window.content = function(u, page, sec){
    if (page === 'taskgoals') { if (!loaded) loadGoals(); return pageTaskGoals(u); }
    return origContent(u, page, sec);
  };

  if (typeof TITLES !== 'undefined') TITLES.taskgoals = () => 'أهداف المهام';

  /* تحميل أول مرة بعد الدخول */
  setTimeout(() => { if (typeof currentUser !== 'undefined' && currentUser) loadGoals(); }, 2000);
})();
