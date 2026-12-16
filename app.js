/* الهيكل والتنقل */
const q = new URLSearchParams(location.search);
let currentUser = null;
let currentPage = q.get('p') || null;
let currentSec = q.get('sec') || null;
let currentReport = q.get('r') || null;
let currentTab = q.get('t') || null;
let menuOpen = false;

const app = document.getElementById('app');
const today = new Intl.DateTimeFormat('ar-EG', {weekday:'long', day:'numeric', month:'long', year:'numeric'}).format(new Date());

function openCountFor(user) {
  return TASKS.filter(t => t.to === user.id && t.status !== 'done').length;
}

function navFor(u) {
  if (u.role === 'president') return [
    {key:'dash', label:'لوحة الرئيس', icon:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" width="1em" height="1em" style="width:1em;height:1em;vertical-align:-0.14em" aria-hidden="true"><rect x="4" y="4" width="7" height="7" rx="1.6"/><rect x="13" y="4" width="7" height="7" rx="1.6"/><rect x="4" y="13" width="7" height="7" rx="1.6"/><rect x="13" y="13" width="7" height="7" rx="1.6"/></svg>'},
    {key:'send', label:'إرسال مهمة', icon:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" width="1em" height="1em" style="width:1em;height:1em;vertical-align:-0.14em" aria-hidden="true"><path d="M3 11l18-7-7 18-2.6-7.4L3 11Z"/></svg>'},
    {key:'sent', label:'المهام المرسلة', icon:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" width="1em" height="1em" style="width:1em;height:1em;vertical-align:-0.14em" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h10"/></svg>'},
    {key:'inbox', label:'التقارير الواردة', icon:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" width="1em" height="1em" style="width:1em;height:1em;vertical-align:-0.14em" aria-hidden="true"><path d="M6 3h8l4 4v14H6z"/><path d="M14 3v5h4"/><path d="M9 13h6M9 17h4"/></svg>', count: REPORTS.length},
    {key:'reports', label:'تقارير الأقسام', icon:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" width="1em" height="1em" style="width:1em;height:1em;vertical-align:-0.14em" aria-hidden="true"><path d="M4 20h16"/><rect x="6" y="11" width="3" height="6" rx="1"/><rect x="11" y="7" width="3" height="10" rx="1"/><rect x="16" y="13" width="3" height="4" rx="1"/></svg>'},
    {key:'people', label:'المسؤولون', icon:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" width="1em" height="1em" style="width:1em;height:1em;vertical-align:-0.14em" aria-hidden="true"><circle cx="9" cy="8" r="3"/><path d="M3.5 20c0-3 2.5-5 5.5-5s5.5 2 5.5 5"/><circle cx="17" cy="9" r="2.5"/><path d="M15 15.2c2.9 0 5 1.8 5 4.8"/></svg>'}
  ];
  if (u.role === 'manager') return [
    {key:'dash', label:'لوحة المدير', icon:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" width="1em" height="1em" style="width:1em;height:1em;vertical-align:-0.14em" aria-hidden="true"><rect x="4" y="4" width="7" height="7" rx="1.6"/><rect x="13" y="4" width="7" height="7" rx="1.6"/><rect x="4" y="13" width="7" height="7" rx="1.6"/><rect x="13" y="13" width="7" height="7" rx="1.6"/></svg>'},
    {key:'send', label:'إرسال مهمة', icon:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" width="1em" height="1em" style="width:1em;height:1em;vertical-align:-0.14em" aria-hidden="true"><path d="M3 11l18-7-7 18-2.6-7.4L3 11Z"/></svg>'},
    {key:'mytasks', label:'المهام الواردة', icon:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" width="1em" height="1em" style="width:1em;height:1em;vertical-align:-0.14em" aria-hidden="true"><path d="M12 4v10"/><path d="M8 11l4 4 4-4"/><path d="M4 19h16"/></svg>', count: openCountFor(u), hot: TASKS.some(t => t.to === u.id && t.status === 'late')},
    {key:'reportnew', label:'تقرير جديد للرئيس', icon:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" width="1em" height="1em" style="width:1em;height:1em;vertical-align:-0.14em" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16v4Z"/><path d="M14 6l4 4"/></svg>'},
    {key:'outbox', label:'التقارير المرسلة', icon:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" width="1em" height="1em" style="width:1em;height:1em;vertical-align:-0.14em" aria-hidden="true"><path d="M12 15V5"/><path d="M8 8l4-4 4 4"/><path d="M4 19h16"/></svg>'},
    {key:'reports', label:'تقارير الأقسام', icon:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" width="1em" height="1em" style="width:1em;height:1em;vertical-align:-0.14em" aria-hidden="true"><path d="M4 20h16"/><rect x="6" y="11" width="3" height="6" rx="1"/><rect x="11" y="7" width="3" height="10" rx="1"/><rect x="16" y="13" width="3" height="4" rx="1"/></svg>'},
    {key:'alltasks', label:'كل المهام', icon:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" width="1em" height="1em" style="width:1em;height:1em;vertical-align:-0.14em" aria-hidden="true"><path d="M3 7h6l2 2h10v10H3z"/><path d="M3 7V5h6l2 2"/></svg>'}
  ];
  return [
    {key:'mytasks', label:'مهامي', icon:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" width="1em" height="1em" style="width:1em;height:1em;vertical-align:-0.14em" aria-hidden="true"><path d="M12 4v10"/><path d="M8 11l4 4 4-4"/><path d="M4 19h16"/></svg>', count: openCountFor(u), hot: TASKS.some(t => t.to === u.id && t.status === 'late')},
    {key:'section', label: SECTIONS[u.section].name, icon: SECTIONS[u.section].icon}
  ];
}

const TITLES = {
  dash: u => u.role === 'president' ? 'لوحة الرئيس' : 'لوحة المدير',
  send: () => 'إرسال مهمة',
  sent: () => 'المهام المرسلة',
  inbox: () => 'التقارير الواردة',
  outbox: () => 'التقارير المرسلة',
  reportnew: () => 'تقرير جديد للرئيس',
  reports: () => 'تقارير الأقسام',
  people: () => 'المسؤولون',
  alltasks: () => 'كل المهام',
  mytasks: () => 'مهامي',
  section: u => SECTIONS[u.section].name,
  report: () => 'تقرير'
};

function defaultPage(u) { return u.role === 'head' ? 'mytasks' : 'dash'; }

function content(u, page, sec) {
  switch (page) {
    case 'dash': return u.role === 'president' ? pagePresidentDash(u) : pageManagerDash(u);
    case 'send': return pageSend(u, sec);
    case 'sent': return pageSent(u);
    case 'inbox': return pageReportsInbox(u);
    case 'outbox': return pageReportsOut(u);
    case 'reportnew': return pageReportNew(u);
    case 'report': return pageReport(u, sec || 'kitchen');
    case 'reports': return pageReports(u);
    case 'people': return pagePeople(u);
    case 'alltasks': return pageAllTasks(u);
    case 'mytasks': return mahamiPage(u);
    case 'section': return u.section === 'library' ? libraryPage(u) : opsPage(u, currentTab);
    case 'reportview': return pageReportView(u, currentReport || 'r1');
    default: return u.role === 'president' ? pagePresidentDash(u) : u.role === 'manager' ? pageManagerDash(u) : pageMyTasks(u);
  }
}

function shell(u, page, sec) {
  const nav = navFor(u).map(n => `<button class="nav-btn ${n.key === page ? 'active' : ''}" data-go="${n.key}">
      <span class="ico">${n.icon}</span><span>${esc(n.label)}</span>
      ${n.count ? `<span class="count ${n.hot ? 'hot' : ''}">${n.count}</span>` : ''}
    </button>`).join('');
  const title = (TITLES[page] || (() => ''))(u) || '';
  return `<div class="shell">
    <aside class="sidebar ${menuOpen ? 'open' : ''}" id="sidebar">
      <div class="side-brand">
        <div class="logo-mark">أ</div>
        <div><b>أداء</b><span>معهد المجد · برنامج موحد</span></div>
      </div>
      <div class="nav-label">القائمة</div>
      <nav class="nav">${nav}</nav>
      <div class="side-foot">
        <div>${esc(u.name)}<br>${esc(u.roleLabel)}</div>
        <div class="q">﴿ وَقُل رَّبِّ زِدْنِي عِلْمًا ﴾</div>
      </div>
    </aside>
    <main class="main">
      <header class="topbar">
        <div style="display:flex;align-items:center;gap:12px">
          <button class="icon-btn menu-btn" data-menu="1"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" width="1em" height="1em" style="width:1em;height:1em;vertical-align:-0.14em" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg></button>
          <div><div class="crumb">معهد المجد</div><h2>${esc(title)}</h2></div>
        </div>
        <div class="top-right">
          <span class="date-chip hide-sm">${esc(today)}</span>
          <div class="user-chip"><span class="av">${esc(u.initial)}</span>
            <div><b>${esc(u.name)}</b><span>${esc(u.roleLabel)}</span></div></div>
          <button class="icon-btn" title="الإشعارات" data-bell="1"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" width="1em" height="1em" style="width:1em;height:1em;vertical-align:-0.14em" aria-hidden="true"><path d="M6 9a6 6 0 0 1 12 0c0 4 1.5 5.5 1.5 5.5H4.5S6 13 6 9Z"/><path d="M10 18a2 2 0 0 0 4 0"/></svg><span class="bell-dot" id="bellCount" hidden>0</span></button>
          <button class="icon-btn" title="تسجيل الخروج" data-logout="1"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" width="1em" height="1em" style="width:1em;height:1em;vertical-align:-0.14em" aria-hidden="true"><path d="M12 3v9"/><path d="M7.5 6.2a7 7 0 1 0 9 0"/></svg></button>
        </div>
      </header>
      <section class="page">${content(u, page, sec)}</section>
    </main>
    <div class="toast" id="toast"></div>
  </div>`;
}

function render() {
  if (!currentUser) { app.innerHTML = pageLogin(); return; }
  const page = currentPage || defaultPage(currentUser);
  currentPage = page;
  app.innerHTML = shell(currentUser, page, currentSec);
}

/* ===== أحداث ===== */
document.addEventListener('click', e => {
  const login = e.target.closest('[data-login]');
  if (login) { currentUser = USERS[login.dataset.login]; currentPage = null; currentSec = null; render(); window.scrollTo(0, 0); return; }
  const go = e.target.closest('[data-go]');
  if (go) {
    currentPage = go.dataset.go;
    if (go.dataset.sec) currentSec = go.dataset.sec;
    if (go.dataset.tab) currentTab = go.dataset.tab;
    menuOpen = false; render(); window.scrollTo(0, 0); return;
  }
  const chip = e.target.closest('[data-secchip]');
  if (chip) {
    chip.classList.toggle('on');
    const pv = document.getElementById('pv-secs');
    if (pv) {
      const secs = Array.from(document.querySelectorAll('[data-secchip].on')).map(c => c.dataset.secchip);
      pv.innerHTML = reportSections({sections: secs.length ? secs : ['kitchen']});
    }
    return;
  }
  const rep = e.target.closest('[data-report]');
  if (rep) { currentReport = rep.dataset.report; currentPage = 'reportview'; render(); window.scrollTo(0, 0); return; }
  const exp = e.target.closest('[data-export]');
  if (exp) { exportSection(exp.dataset.export); return; }
  const toast = e.target.closest('[data-toast]');
  if (toast) { showToast(toast.dataset.toast); return; }
  if (e.target.closest('[data-logout]')) { CLOUD.logout(); return; }
  if (e.target.closest('[data-menu]')) { menuOpen = !menuOpen; document.getElementById('sidebar').classList.toggle('open', menuOpen); }
});

document.addEventListener('change', e => {
  if (e.target.id === 'send-section') { currentSec = e.target.value; currentPage = 'send'; render(); }
});

function showToast(msg) {
  const t = document.getElementById('toast');
  if (!t) return;
  t.textContent = msg; t.classList.add('on');
  setTimeout(() => t.classList.remove('on'), 2600);
}

function exportSection(key) {
  const rows = [['القسم', SECTIONS[key].name], ['التاريخ', TODAY]];
  if (typeof OPS !== 'undefined' && OPS[key]) {
    const cfg = OPS[key];
    rows.push([], [cfg.unit, 'التخصص', 'المتوسط', 'تقييمات', 'إنذارات']);
    cfg.staff.forEach(s => rows.push([s.name, s.spec, s.avg, s.evals, s.warn]));
    rows.push([], ['الإنذارات'], ['التاريخ', 'الاسم', 'السبب', 'الحالة']);
    cfg.warnings.forEach(w => rows.push([w.date, w.staff, w.reason, w.state]));
  }
  if (key === 'kitchen') {
    rows.push([], ['الصنف', 'المتوفر', 'الحد الأدنى', 'الحالة']);
    KITCHEN.stock.forEach(r => rows.push([r.item, r.qty, r.limit, r.state]));
    rows.push([], ['وجبات اليوم', KITCHEN.mealsToday], ['تكلفة الأسبوع', KITCHEN.weekCost]);
  } else if (key === 'cleaning') {
    rows.push([], ['المنطقة', 'الفريق', 'الإنجاز', 'الحالة']);
    CLEANING.areas.forEach(r => rows.push([r.area, r.who, r.pct + '%', r.state]));
  } else if (key === 'teachers') {
    rows.push([], ['المعلم', 'الفصل', 'التقييم']);
    TEACHERS.top.concat(TEACHERS.watch).forEach(r => rows.push([r.name, r.cls, r.score]));
  } else {
    rows.push([], ['الشيخ', 'المادة', 'كتب', 'دروس', 'خلص']);
    LIBRARY.list.forEach(r => rows.push([r.name, r.subject, r.books, r.lessons, r.done]));
  }
  const csv = '\uFEFF' + rows.map(r => r.map(c => `"${String(c == null ? '' : c).replace(/"/g, '""')}"`).join(',')).join('\r\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([csv], {type:'text/csv;charset=utf-8'}));
  a.download = `تقرير-${SECTIONS[key].name}-${TODAY}.csv`;
  a.click();
  showToast('تم تصدير إكسل القسم (تجريبي)');
}

render();
