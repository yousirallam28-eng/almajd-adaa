/* ===== طبقة البيانات الحقيقية (Supabase) + الدخول + الإشعارات ===== */
const SB_URL = 'https://fuzfsmhulgjsmziacybk.supabase.co';
const SB_KEY = 'sb_publishable_PgWZzIckp_Q-usGJ7PI6XA_Aztzuouh';
const sb = supabase.createClient(SB_URL, SB_KEY, {auth:{persistSession:true, autoRefreshToken:true}});

let ME = null;
let NOTIFS = [];
const STATS = {};
let LOADED = false;
const ROLE_LABEL = {president:'الرئيس', manager:'المدير'};

function setArr(target, items){ target.length = 0; items.forEach(x => target.push(x)); }
function clearObj(o){ Object.keys(o).forEach(k => delete o[k]); }
function firstChar(n){ const t = (n||'؟').replace(/^(أ\.|الشيخ|الشيخة)\s*/,'').trim(); return t.charAt(0) || '؟'; }
function todayISO(){ return new Date().toISOString().slice(0,10); }
function toastErr(e){ showToast('حصل خطأ: ' + (e && (e.message || e.error_description) ? (e.message || e.error_description) : 'حاول تاني')); }

/* ---------- شاشة الدخول الحقيقية ---------- */
window.pageLogin = function(){
  return `<div class="auth">
    <section class="auth-brand">
      <div class="auth-watermark" aria-hidden="true"></div>
      <div class="logo-row"><div class="logo-mark">أ</div>
        <div class="logo-text"><b>أداء | معهد المجد</b><span>برنامج واحد · خمس أقسام · دخول واحد</span></div></div>
      <div>
        <h1>كل الأقسام<br>في برنامج واحد</h1>
        <p class="lead">مهامي، أداء المعلمين، المطبخ، النظافة، ومكتبة الشيوخ والكتب — دخول واحد، وكل واحد بيشوف اللي يخصه بس.</p>
        <div class="auth-values">
          <div class="auth-value"><i>١</i> الرئيس يبعت المهام لمسؤولين الأقسام</div>
          <div class="auth-value"><i>٢</i> المدير يتابع تقارير الأقسام كلها</div>
          <div class="auth-value"><i>٣</i> كل مسؤول يدخل على قسمه هو بس</div>
        </div>
      </div>
      <div class="auth-foot">برنامج معهد المجد الموحد — البيانات محفوظة في قاعدة بيانات المعهد</div>
    </section>
    <section class="auth-panel">
      <div class="auth-box">
        <h2>تسجيل الدخول</h2>
        <p class="sub">اكتب اسم المستخدم وكلمة المرور اللي وصلك.</p>
        <div class="field"><label>اسم المستخدم</label><input id="lg-user" autocomplete="username" placeholder="yousri"></div>
        <div class="field"><label>كلمة المرور</label><input id="lg-pass" type="password" autocomplete="current-password" placeholder="••••••••"></div>
        <div id="lg-err" class="tiny" style="color:var(--red);min-height:16px;margin-bottom:6px"></div>
        <button class="btn btn-primary btn-block" id="lg-btn">دخول</button>
      </div>
    </section>
  </div>`;
};

document.addEventListener('click', async e => {
  if (e.target.closest('#lg-btn')) { e.preventDefault(); doLogin(); }
});
document.addEventListener('keydown', e => {
  if (e.key === 'Enter' && document.getElementById('lg-user')) doLogin();
});

async function doLogin(){
  const u = (document.getElementById('lg-user').value || '').trim().toLowerCase();
  const p = document.getElementById('lg-pass').value || '';
  const err = document.getElementById('lg-err');
  if (!u || !p) { err.textContent = 'اكتب اسم المستخدم وكلمة المرور'; return; }
  err.textContent = '';
  const btn = document.getElementById('lg-btn'); if (btn) { btn.disabled = true; btn.textContent = 'بيدخل...'; }
  let email = u + '@almajd.local';
  try {
    const { data: em, error: emErr } = await sb.rpc('login_email', { p_username: u });
    if (!emErr && em) email = em;
  } catch (err) { /* لو الدالة مش موجودة نرجع للإيميل الافتراضي */ }
  const { error } = await sb.auth.signInWithPassword({ email, password: p });
  if (error) {
    err.textContent = 'اسم المستخدم أو كلمة المرور مش صح';
    if (btn) { btn.disabled = false; btn.textContent = 'دخول'; }
    return;
  }
  await boot(true);
}

async function logout(){
  await sb.auth.signOut();
  ME = null; LOADED = false; NOTIFS = [];
  currentUser = null; currentPage = null; currentSec = null; currentReport = null; currentTab = null;
  render();
}

/* ---------- تحميل البيانات ---------- */
async function loadAll(){
  const q = [
    sb.from('profiles').select('*'),
    sb.from('tasks').select('*').order('created_at'),
    sb.from('reports').select('*').order('created_at'),
    sb.from('staff').select('*').order('created_at'),
    sb.from('evaluations').select('*').order('eval_date', {ascending:false}),
    sb.from('warnings').select('*').order('opened_at', {ascending:false}),
    sb.from('directives').select('*').order('created_at', {ascending:false}),
    sb.from('sheikhs').select('*'),
    sb.from('books').select('*'),
    sb.from('lessons').select('*').order('ord'),
    sb.from('notifications').select('*').order('created_at', {ascending:false}).limit(60)
  ];
  const res = await Promise.all(q);
  const bad = res.find(r => r.error);
  if (bad) { toastErr(bad.error); return; }
  const [prof, tasks, reports, staff, evals, warns, dirs, sheikhs, books, lessons, notifs] = res.map(r => r.data || []);

  /* المستخدمون */
  clearObj(USERS);
  prof.forEach(p => {
    USERS[p.id] = {
      id: p.id, name: p.full_name, role: p.role, section: p.section,
      roleLabel: p.role === 'head' ? ('مسؤول ' + (SECTIONS[p.section] ? SECTIONS[p.section].name : '')) : ROLE_LABEL[p.role],
      initial: firstChar(p.full_name), username: p.username, telegram: p.telegram_chat_id
    };
  });
  prof.filter(p => p.role === 'head' && p.section && SECTIONS[p.section]).forEach(p => { SECTIONS[p.section].head = p.id; });
  const mgr = prof.find(p => p.role === 'manager');
  if (mgr && SECTIONS.general) SECTIONS.general.head = mgr.id;

  /* المهام */
  TASKS = tasks.map(t => ({
    id: t.id, title: t.title, section: t.section || 'general', from: t.created_by, to: t.assignee_id,
    created: (t.created_at || '').slice(0,10), due: t.due_date || '', status: t.state,
    desc: t.details || '', executor: t.executor || '', priority: t.priority,
    durationDays: t.duration_days || null, repeat: t.repeat_freq || 'none',
    log: ['اتبعتت ' + (t.created_at || '').slice(0,10)]
  }));

  /* التقارير */
  setArr(REPORTS, reports.map(r => ({
    id: r.id, title: r.title, sections: r.sections || [], from: r.created_by, to: '',
    created: (r.created_at || '').slice(0,10), period: r.period || '', status: r.read_at ? 'مقروء' : 'مرسل',
    note: r.note || '', file: r.attachment_name || '', csv: r.attachment_csv || ''
  })));

  /* الأقسام التشغيلية */
  ['teachers','kitchen','cleaning'].forEach(k => {
    const cfg = OPS[k]; if (!cfg) return;
    const mine = staff.filter(s => s.section === k);
    cfg.staff = mine.map(s => {
      const evs = evals.filter(e => e.staff_id === s.id);
      const avg = evs.length ? (evs.reduce((a, e) => a + Number(e.avg), 0) / evs.length) : 0;
      return { id: s.id, name: s.name, spec: s.spec || '', post: s.post || '', notes: s.notes || '',
               avg: Math.round(avg * 10) / 10, evals: evs.length, warn: warns.filter(w => w.staff_id === s.id && w.status === 'مفتوح').length };
    });
    const nameOf = id => (mine.find(s => s.id === id) || {}).name || '—';
    cfg.evals = evals.filter(e => e.section === k).map(e => ({date: e.eval_date, staff: nameOf(e.staff_id), avg: Number(e.avg), note: e.notes || ''}));
    cfg.warnings = warns.filter(w => w.section === k).map(w => ({date: w.opened_at, staff: nameOf(w.staff_id), reason: w.reason, state: w.status}));
    cfg.directives = dirs.filter(d => d.section === k).map(d => ({date: (d.created_at||'').slice(0,10), text: d.body, to: d.target || 'كل ' + cfg.unitPlural, state: d.status}));
  });

  /* المكتبة */
  setArr(SHEIKHS, sheikhs.map(sh => {
    const bs = books.filter(b => b.sheikh_id === sh.id);
    return {
      id: sh.id, name: sh.name, subject: sh.subject || '',
      books: bs.map(b => {
        const ls = lessons.filter(l => l.book_id === b.id);
        return { id: b.id, title: b.title, lessons: ls.length, done: ls.filter(l => l.done).length };
      })
    };
  }));

  /* ملخصات حقيقية للتقارير */
  const tAvg = (k) => { const x = OPS[k]; if (!x || !x.staff.length) return 0; return Math.round(x.staff.reduce((a, s) => a + s.avg, 0) / x.staff.length * 10) / 10; };
  STATS.teachers = {
    total: OPS.teachers.staff.length, avg: tAvg('teachers'),
    evals: evals.filter(e => e.section === 'teachers').length,
    warnings: warns.filter(w => w.section === 'teachers' && w.status === 'مفتوح').length,
    top: OPS.teachers.staff.slice().sort((a, b) => b.avg - a.avg).slice(0, 3),
    watch: OPS.teachers.staff.filter(s => s.avg < 7.5)
  };
  STATS.kitchen = { total: OPS.kitchen.staff.length, avg: tAvg('kitchen'),
    warnings: warns.filter(w => w.section === 'kitchen' && w.status === 'مفتوح').length,
    evals: evals.filter(e => e.section === 'kitchen').length };
  STATS.cleaning = { total: OPS.cleaning.staff.length, avg: tAvg('cleaning'),
    warnings: warns.filter(w => w.section === 'cleaning' && w.status === 'مفتوح').length,
    evals: evals.filter(e => e.section === 'cleaning').length };
  STATS.library = {
    sheikhs: SHEIKHS.length, books: books.length, lessons: lessons.length,
    done: lessons.filter(l => l.done).length,
    list: SHEIKHS.map(s => ({name: s.name, subject: s.subject, books: s.books.length,
      lessons: s.books.reduce((a, b) => a + b.lessons, 0), done: s.books.reduce((a, b) => a + b.done, 0)}))
  };
  STATS.activity = TASKS.slice().sort((a, b) => (b.created || '').localeCompare(a.created || '')).slice(0, 5)
    .map(t => ({title: t.title, section: t.section, status: t.status, at: t.created}));

  NOTIFS = notifs;
  LOADED = true;
}

/* ---------- الإقلاع ---------- */
async function boot(){
  const { data } = await sb.auth.getSession();
  if (!data || !data.session) { currentUser = null; render(); return; }
  /* الجلسة موجودة: نحمّيها. فشل تحميل البيانات مش معناه إن الدخول باطل */
  let tries = 0;
  while (tries < 3) {
    await loadAll();
    if (LOADED) break;
    tries++;
    if (tries < 3) await new Promise(r => setTimeout(r, 900 * tries));
  }
  ME = USERS[data.session.user.id] || null;
  if (!ME) {
    if (LOADED) { await sb.auth.signOut(); currentUser = null; render(); return; }
    retryScreen();
    return;
  }
  currentUser = ME;
  render();
  subscribeNotifs();
}

/* شاشة إعادة محاولة: بتحافظ على الجلسة بدل ما ترجّعه لشاشة الدخول */
function retryScreen(){
  app.innerHTML = `<div class="auth">
    <section class="auth-brand">
      <div class="auth-watermark" aria-hidden="true"></div>
      <div class="logo-row"><div class="logo-mark">أ</div>
        <div class="logo-text"><b>أداء | معهد المجد</b><span>برنامج واحد · خمس أقسام · دخول واحد</span></div></div>
      <div><h1>النت<br>واقع شوية</h1>
        <p class="lead">جلسة الدخول محفوظة، بس البيانات ما وصلتش. جرّب تاني بعد لحظة.</p></div>
      <div class="auth-foot">برنامج معهد المجد الموحد</div>
    </section>
    <section class="auth-panel">
      <div class="auth-box">
        <h2>ما وصلناش للبيانات</h2>
        <p class="sub">الدخول لسه محفوظ — مش محتاج تكتب كلمة المرور تاني.</p>
        <button class="btn btn-primary btn-block" id="retry-btn">جرّب تاني</button>
      </div>
    </section>
  </div>`;
  const b = document.getElementById('retry-btn');
  if (b) b.onclick = () => { b.disabled = true; b.textContent = 'بيحاول…'; boot(); };
}

/* ---------- الإشعارات ---------- */
let notifChannel = null;
function subscribeNotifs(){
  if (notifChannel || !ME) return;
  notifChannel = sb.channel('notif-' + ME.id)
    .on('postgres_changes', {event:'INSERT', schema:'public', table:'notifications', filter:'user_id=eq.' + ME.id}, payload => {
      if (payload && payload.new) { NOTIFS.unshift(payload.new); paintBell(); if (currentPage === 'notifs') render(); showToast('🔔 ' + payload.new.title); }
    })
    .subscribe();
}

function unreadCount(){ return NOTIFS.filter(n => !n.read).length; }

function paintBell(){
  const el = document.getElementById('bellCount');
  if (!el) return;
  const c = unreadCount();
  el.textContent = c > 9 ? '9+' : String(c);
  el.hidden = c === 0;
}

function notifsPage(u){
  return pageHead('الإشعارات', 'كل اللي وصلك من مهام وتقارير.', unreadCount() ? `<button class="btn btn-ghost btn-sm" data-notif-all="1">علّم الكل كمقروء</button>` : '')
  + `<div class="card"><div class="card-head"><h3>آخر الإشعارات</h3><span class="hint">${unreadCount()} غير مقروء</span></div>
      <div class="card-pad">${NOTIFS.length ? NOTIFS.map(n => `<div class="section-row" style="align-items:flex-start;${n.read ? 'opacity:.6' : ''}">
        <span class="sec-ico" style="width:30px;height:30px;font-size:13px;background:${n.read ? 'var(--line)' : 'var(--gold-soft)'};color:#8a6a25">🔔</span>
        <div style="flex:1"><div style="font-size:12.5px;font-weight:600">${esc(n.title)}</div>
          <div class="tiny muted">${esc(n.body || '')}</div>
          <div class="tiny muted">${esc((n.created_at || '').slice(0,16).replace('T',' '))}</div></div>
        ${n.read ? '' : `<button class="btn btn-ghost btn-sm" data-notif="${n.id}">مقروء</button>`}
      </div>`).join('') : '<div class="tiny muted">مفيش إشعارات لسه.</div>'}</div></div>`;
}

document.addEventListener('click', async e => {
  const one = e.target.closest('[data-notif]');
  if (one) {
    const id = one.dataset.notif;
    const n = NOTIFS.find(x => x.id === id);
    if (n) n.read = true;
    paintBell(); render();
    await sb.from('notifications').update({read:true}).eq('id', id);
    return;
  }
  const all = e.target.closest('[data-notif-all]');
  if (all) {
    NOTIFS.forEach(n => n.read = true);
    paintBell(); render();
    await sb.from('notifications').update({read:true}).eq('user_id', ME.id).eq('read', false);
    return;
  }
  if (e.target.closest('[data-bell]')) { currentPage = 'notifs'; render(); window.scrollTo(0,0); }
});

/* ---------- كتابة البيانات ---------- */
async function refresh(){ await loadAll(); render(); }

function assigneeFor(route){
  if (route === 'manager') { const m = Object.values(USERS).find(u => u.role === 'manager'); return {id: m && m.id, section: null}; }
  const sec = SECTIONS[route];
  return { id: sec ? sec.head : null, section: route };
}

async function pushPhone(userId, text){
  /* الإشعار بيتبعت أوتوماتيك من trigger على جدول notifications (مهمة جديدة / رسالة / تقرير)،
     فمفيش داعي لنداء فنكشن خارجي — والنداء القديم كان بيروح لـfunctions/v1/notify اللي مش موجودة
     وكان بيطلّع خطأ في الكونسول مع كل مهمة. */
  return;
}

document.addEventListener('click', async e => {
  const btn = e.target.closest('[data-save]');
  if (!btn) return;
  const kind = btn.dataset.save;
  const val = id => { const el = document.getElementById(id); return el ? el.value.trim() : ''; };

  if (kind === 'task') {
    const route = (document.getElementById('send-section') || {}).value || 'kitchen';
    const title = val('send-title');
    const details = val('send-details');
    const dueVal = val('send-due');
    if (!title) { showToast('اكتب اسم المهمة الأول'); return; }
    if (!details) { showToast('اكتب تفاصيل المهمة'); return; }
    if (!dueVal) { showToast('حدّد موعد التسليم'); return; }
    const a = assigneeFor(route);
    if (!a.id) { showToast('مفيش مستلم متسجل للقسم ده'); return; }
    btn.disabled = true;
    const durEl = document.querySelector('#send-duration .chip.on');
    const repEl = document.querySelector('#send-repeat .chip.on');
    if (!durEl) { showToast('اختار مدة التنفيذ الأول'); return; }
    const { error } = await sb.from('tasks').insert({
      title, details: details, section: a.section, assignee_id: a.id, created_by: ME.id,
      due_date: dueVal, priority: val('send-priority') || 'عادية', state: 'new',
      duration_days: durEl ? Number(durEl.dataset.dur) : null,
      repeat_freq: repEl ? repEl.dataset.rep : 'none'
    });
    btn.disabled = false;
    if (error) { toastErr(error); return; }
    showToast('المهمة اتبعتت لـ ' + USERS[a.id].name);
    await pushPhone(a.id, 'مهمة جديدة من ' + ME.name + ': ' + title);
    currentPage = 'sent'; await refresh();
    return;
  }

  if (kind === 'report') {
    const title = val('rep-title');
    if (!title) { showToast('اكتب عنوان التقرير'); return; }
    const secs = Array.from(document.querySelectorAll('[data-secchip].on')).map(c => c.dataset.secchip);
    const fileEl = document.getElementById('rep-file');
    let fname = '', fcsv = '';
    if (fileEl && fileEl.files && fileEl.files[0]) {
      const f = fileEl.files[0]; fname = f.name;
      if (/\.csv$/i.test(f.name)) { try { fcsv = await f.text(); } catch (err) { fcsv = ''; } }
    }
    btn.disabled = true;
    const { error } = await sb.from('reports').insert({
      title, sections: secs.length ? secs : ['kitchen'], period: 'ديسمبر ٢٠٢٦', note: val('rep-note'),
      attachment_name: fname || null, attachment_csv: fcsv || null, created_by: ME.id
    });
    btn.disabled = false;
    if (error) { toastErr(error); return; }
    showToast('التقرير اتبعت للرئيس');
    const pres = Object.values(USERS).find(u => u.role === 'president');
    if (pres) await pushPhone(pres.id, 'تقرير جديد من ' + ME.name + ': ' + title);
    currentPage = 'outbox'; await refresh();
    return;
  }

  if (kind === 'staff') {
    const name = val('st-name');
    if (!name) { showToast('اكتب الاسم'); return; }
    btn.disabled = true;
    const { error } = await sb.from('staff').insert({ section: ME.section, name, spec: val('st-spec'), post: val('st-post'), notes: val('st-notes') });
    btn.disabled = false;
    if (error) { toastErr(error); return; }
    showToast('اتضاف الملف'); await refresh();
    return;
  }

  if (kind === 'eval') {
    const staffId = val('ev-staff');
    if (!staffId) { showToast('اختار الاسم'); return; }
    const scores = {};
    document.querySelectorAll('.ev-score').forEach(inp => { scores[inp.dataset.k] = Number(inp.value) || 0; });
    const vals = Object.values(scores);
    const avg = vals.length ? Math.round(vals.reduce((a,b) => a+b, 0) / vals.length * 10) / 10 : 0;
    btn.disabled = true;
    const { error } = await sb.from('evaluations').insert({ staff_id: staffId, section: ME.section, eval_date: val('ev-date') || todayISO(), scores, avg, notes: val('ev-notes'), created_by: ME.id });
    if (!error && avg > 0 && avg < 7) {
      await sb.from('warnings').insert({ staff_id: staffId, section: ME.section, reason: 'تقييم أقل من ٧ — متوسط ' + avg, status: 'مفتوح', created_by: ME.id });
    }
    btn.disabled = false;
    if (error) { toastErr(error); return; }
    showToast('اتسجل التقييم — المتوسط ' + avg + (avg < 7 ? ' (وإنذار تلقائي)' : ''));
    await refresh();
    return;
  }

  if (kind === 'warning') {
    const staffId = val('wn-staff');
    const reason = val('wn-reason');
    if (!staffId || !reason) { showToast('اختار الاسم واكتب السبب'); return; }
    btn.disabled = true;
    const { error } = await sb.from('warnings').insert({ staff_id: staffId, section: ME.section, reason, status: 'مفتوح', created_by: ME.id });
    btn.disabled = false;
    if (error) { toastErr(error); return; }
    showToast('اتسجل الإنذار'); await refresh();
    return;
  }

  if (kind === 'directive') {
    const body = val('dr-body');
    if (!body) { showToast('اكتب نص التوجيه'); return; }
    btn.disabled = true;
    const { error } = await sb.from('directives').insert({ section: ME.section, body, target: val('dr-target') || null, status: val('dr-state') || 'بانتظار التنفيذ', created_by: ME.id });
    btn.disabled = false;
    if (error) { toastErr(error); return; }
    showToast('اتبعت التوجيه'); await refresh();
    return;
  }

  if (kind === 'sheikh') {
    openModal('إضافة شيخ', [{id:'m-name', label:'اسم الشيخ'}, {id:'m-subject', label:'المادة'}], async () => {
      const name = document.getElementById('m-name').value.trim();
      if (!name) return;
      const { error } = await sb.from('sheikhs').insert({ name, subject: document.getElementById('m-subject').value.trim() });
      if (error) { toastErr(error); return; }
      closeModal(); showToast('اتضاف الشيخ'); await refresh();
    });
    return;
  }

  if (kind === 'book') {
    const sid = btn.dataset.sheikh;
    openModal('إضافة كتاب', [{id:'m-title', label:'عنوان الكتاب'}, {id:'m-total', label:'عدد الدروس', value:'10'}], async () => {
      const title = document.getElementById('m-title').value.trim();
      if (!title) return;
      const total = Number(document.getElementById('m-total').value) || 0;
      const { data, error } = await sb.from('books').insert({ sheikh_id: sid, title }).select();
      if (error) { toastErr(error); return; }
      if (total > 0 && data && data[0]) {
        const rows = Array.from({length: total}, (_, i) => ({ book_id: data[0].id, title: 'الدرس ' + (i+1), ord: i+1, done: false }));
        await sb.from('lessons').insert(rows);
      }
      closeModal(); showToast('اتضاف الكتاب'); await refresh();
    });
    return;
  }
});

/* ---------- تحديث حالة المهمة ---------- */
document.addEventListener('click', async e => {
  const t = e.target.closest('[data-task]');
  if (!t) return;
  const id = t.dataset.task, state = t.dataset.state;
  const { error } = await sb.from('tasks').update({ state, updated_at: new Date().toISOString() }).eq('id', id);
  if (error) { toastErr(error); return; }
  showToast(state === 'done' ? 'المهمة اتعلّمت خلصت' : 'المهمة بقت قيد التنفيذ');
  await refresh();
});

/* ---------- نافذة صغيرة ---------- */
function openModal(title, fields, onOk){
  closeModal();
  const wrap = document.createElement('div');
  wrap.id = 'modal-wrap';
  wrap.style.cssText = 'position:fixed;inset:0;background:rgba(10,40,30,.45);display:flex;align-items:center;justify-content:center;z-index:99;padding:16px';
  wrap.innerHTML = `<div class="card" style="max-width:420px;width:100%">
    <div class="card-head"><h3>${esc(title)}</h3></div>
    <div class="card-pad">
      ${fields.map(f => `<div class="field full"><label>${esc(f.label)}</label><input id="${f.id}" value="${esc(f.value || '')}"></div>`).join('')}
      <div style="display:flex;gap:8px;margin-top:10px">
        <button class="btn btn-primary" id="modal-ok">حفظ</button>
        <button class="btn btn-ghost" id="modal-cancel">إلغاء</button>
      </div>
    </div></div>`;
  document.body.appendChild(wrap);
  document.getElementById('modal-ok').onclick = onOk;
  document.getElementById('modal-cancel').onclick = closeModal;
}
function closeModal(){ const w = document.getElementById('modal-wrap'); if (w) w.remove(); }

/* ---------- ربط الصفحات ---------- */
const origContent = window.content;
window.content = function(u, page, sec){
  if (page === 'notifs') return notifsPage(u);
  return origContent(u, page, sec);
};
if (typeof TITLES !== 'undefined') TITLES.notifs = () => 'الإشعارات';

/* بعد كل رسم، حدّث عدّاد الإشعارات */
const origRender = window.render;
window.render = function(){
  try { origRender(); } catch (err) { app.innerHTML = '<div class="card" style="margin:24px"><div class="card-pad"><h3>خطأ في العرض</h3><div class="tiny muted">' + esc(String(err && err.message || err)) + '</div></div></div>'; }
  paintBell();
  fillEmptyStates();
};

function fillEmptyStates(){
  document.querySelectorAll('.page table').forEach(t => {
    const tb = t.querySelector('tbody');
    if (!tb || tb.children.length) return;
    const cols = t.querySelectorAll('thead th').length || 1;
    const tr = document.createElement('tr');
    const td = document.createElement('td');
    td.colSpan = cols;
    td.className = 'small muted';
    td.style.textAlign = 'center';
    td.style.padding = '18px 10px';
    td.textContent = 'مفيش بيانات لسه — أول ما تضاف هتظهر هنا';
    tr.appendChild(td);
    tb.appendChild(tr);
  });
  document.querySelectorAll('.pill-ico').forEach(el => { if (!el.textContent.trim() && !el.querySelector('svg')) el.style.display = 'none'; });
}

/* ---------- بدء ---------- */
window.CLOUD = {boot, logout, refresh, sb};
boot();
