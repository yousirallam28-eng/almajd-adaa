/* صفحات الأقسام التشغيلية + مهامي + المكتبة (نقل من البرامج القديمة) */

const OPS_TABS = {
  dash: 'لوحة التحكم',
  staff: 'ملفات العاملين',
  evals: 'التقييمات اليومية',
  warnings: 'سجل الإنذارات',
  directives: 'التوجيهات الإدارية',
  report: 'التقارير'
};

function tabBar(tabs, active, goKey) {
  return `<div class="tabs">${Object.keys(tabs).map(k =>
    `<button class="tab ${k === active ? 'on' : ''}" data-go="${goKey}" data-tab="${k}">${esc(tabs[k])}</button>`).join('')}</div>`;
}

function scorePill(avg) {
  if (avg >= 8.5) return `<span class="pill done">${avg}</span>`;
  if (avg >= 7) return `<span class="pill doing">${avg}</span>`;
  return `<span class="pill late">${avg}</span>`;
}

function opsDash(cfg) {
  const today = cfg.evals.filter(e => e.date === '2026-12-17');
  const avgToday = today.length ? (today.reduce((s, e) => s + e.avg, 0) / today.length).toFixed(1) : '—';
  const avgAll = cfg.staff.length ? (cfg.staff.reduce((s, x) => s + x.avg, 0) / cfg.staff.length).toFixed(1) : '—';
  const openWarn = cfg.warnings.filter(w => w.state !== 'مكتمل').length;
  return `<div class="grid-4">
      ${statCard(`عدد ${cfg.unitPlural}`, cfg.staff.length, 'على النظام', '👥')}
      ${statCard('متوسط تقييم اليوم', avgToday, `${today.length} تقييم مسجل`, '⭐', 'gold')}
      ${statCard('متوسط الشهر', avgAll === '—' ? '—' : avgAll + '/10', avgAll === '—' ? 'مفيش تقييمات لسه' : 'من ١٠ لكل معيار', '📈')}
      ${statCard('إنذارات مفتوحة', openWarn, 'تحتاج قرار', '⚠️', 'red')}
    </div>
    <div class="grid-2" style="margin-top:16px;align-items:start">
      <div class="card"><div class="card-head"><h3>آخر التقييمات</h3><button class="btn btn-ghost btn-sm" data-go="section" data-tab="evals">كل التقييمات</button></div>
        <table><thead><tr><th>${esc(cfg.unit)}</th><th>التاريخ</th><th>المتوسط</th><th>ملاحظات</th></tr></thead>
        <tbody>${cfg.evals.slice(0, 6).map(e => `<tr><td><b>${esc(e.staff)}</b></td><td class="small">${esc(e.date)}</td>
          <td>${scorePill(e.avg)}</td><td class="small muted">${esc(e.note || '—')}</td></tr>`).join('')}</tbody></table></div>
      <div class="card"><div class="card-head"><h3>ترتيب ${esc(cfg.unitPlural)}</h3><span class="hint">متوسط الشهر</span></div>
        <div class="card-pad">${cfg.staff.length ? cfg.staff.slice().sort((a, b) => b.avg - a.avg).map(s => `<div class="bar-row">
          <span>${esc(s.name)}</span><span class="progress ${s.avg < 7 ? 'gold' : ''}"><i style="width:${s.avg * 10}%"></i></span>
          <span class="pct">${s.avg}</span></div>`).join('') : '<div class="small muted" style="padding:14px 0;text-align:center">مفيش عاملين مسجلين لسه</div>'}</div></div>
    </div>`;
}

function opsStaff(cfg) {
  return `<div class="grid-2" style="align-items:start">
    <div class="card"><div class="card-head"><h3>ملفات ${esc(cfg.unitPlural)}</h3><span class="hint">${cfg.staff.length} ملف</span></div>
      <table><thead><tr><th>الاسم</th><th>التخصص</th><th>المتوسط</th><th>تقييمات</th><th>إنذارات</th></tr></thead>
      <tbody>${cfg.staff.map(s => `<tr><td><b>${esc(s.name)}</b></td><td class="small">${esc(s.spec)}</td>
        <td>${scorePill(s.avg)}</td><td class="small">${s.evals}</td>
        <td>${s.warn ? `<span class="pill late">${s.warn}</span>` : '<span class="pill done">0</span>'}</td></tr>`).join('')}</tbody></table></div>
    <div class="card"><div class="card-head"><h3>إضافة ${esc(cfg.unit)}</h3><span class="hint">تجريبي</span></div>
      <div class="card-pad"><div class="form-grid">
        <div class="field full"><label>اسم ${esc(cfg.unit)} / ${esc(cfg.unit)}ة *</label><input id="st-name" placeholder="الاسم كامل"></div>
        <div class="field"><label>التخصص *</label><input id="st-spec" placeholder="${cfg.key === 'teachers' ? 'الفصل أو المادة' : 'المنطقة أو المهمة'}"></div>
        <div class="field"><label>الصفة</label><input id="st-post" placeholder="مثال: أساسي"></div>
        <div class="field full"><label>ملاحظات الملف</label><textarea id="st-notes" placeholder="نقاط القوة والملاحظات"></textarea></div>
      </div>
      <button class="btn btn-primary btn-block" data-save="staff">حفظ الملف</button></div></div>
  </div>`;
}

function opsEvals(cfg) {
  return `<div class="grid-2" style="align-items:start">
    <div class="card"><div class="card-head"><h3>تقييم جديد</h3><span class="hint">كل معيار من ١٠</span></div>
      <div class="card-pad">
        <div class="form-grid">
          <div class="field"><label>${esc(cfg.unit)} *</label><select id="ev-staff">${cfg.staff.map(s => `<option value="${s.id}">${esc(s.name)}</option>`).join('')}</select></div>
          <div class="field"><label>تاريخ التقييم *</label><input id="ev-date" type="date" value="2026-12-17"></div>
        </div>
        <div style="display:grid;gap:8px;margin:6px 0 12px">
          ${CRIT[cfg.key].map(c => `<div style="display:flex;align-items:center;gap:10px">
            <span style="flex:1;font-size:12px">${esc(c.label)}</span>
            <input class="ev-score" data-k="${c.k}" style="width:64px;border:1px solid var(--line);border-radius:9px;padding:6px 8px;text-align:center" value="8" maxlength="2">
          </div>`).join('')}
        </div>
        <div class="field full" style="margin-bottom:10px"><label>ملاحظات التقييم</label><textarea id="ev-notes" placeholder="ملاحظات على التقييم"></textarea></div>
        <div class="note-box" style="margin-bottom:10px"><span class="i">Σ</span><span>المتوسط بيتحسب تلقائي، وأقل من ٧ بيعمل إنذار تلقائي.</span></div>
        <button class="btn btn-primary btn-block" data-save="eval">حفظ التقييم</button>
      </div></div>
    <div class="card"><div class="card-head"><h3>آخر التقييمات</h3><span class="hint">${cfg.evals.length}</span></div>
      <table><thead><tr><th>${esc(cfg.unit)}</th><th>التاريخ</th><th>المتوسط</th><th>ملاحظات</th></tr></thead>
      <tbody>${cfg.evals.map(e => `<tr><td><b>${esc(e.staff)}</b></td><td class="small">${esc(e.date)}</td><td>${scorePill(e.avg)}</td>
        <td class="small muted">${esc(e.note || '—')}</td></tr>`).join('')}</tbody></table></div>
  </div>`;
}

function opsWarnings(cfg) {
  return `<div class="grid-2" style="align-items:start">
    <div class="card"><div class="card-head"><h3>سجل الإنذارات</h3><span class="hint">${cfg.warnings.length}</span></div>
      <table><thead><tr><th>${esc(cfg.unit)}</th><th>السبب</th><th>التاريخ</th><th>الحالة</th></tr></thead>
      <tbody>${cfg.warnings.map(w => `<tr><td><b>${esc(w.staff)}</b></td><td class="small">${esc(w.reason)}</td>
        <td class="small">${esc(w.date)}</td><td>${w.state === 'مفتوح' ? '<span class="pill late">مفتوح</span>' : '<span class="pill doing">قيد المراجعة</span>'}</td></tr>`).join('')}</tbody></table></div>
    <div class="card"><div class="card-head"><h3>إنذار جديد</h3><span class="hint">تجريبي</span></div>
      <div class="card-pad"><div class="form-grid">
        <div class="field full"><label>${esc(cfg.unit)} *</label><select id="wn-staff">${cfg.staff.map(s => `<option value="${s.id}">${esc(s.name)}</option>`).join('')}</select></div>
        <div class="field full"><label>سبب الإنذار *</label><textarea id="wn-reason" placeholder="اكتب السبب بالتفصيل"></textarea></div>
      </div><button class="btn btn-primary btn-block" data-save="warning">حفظ الإنذار</button></div></div>
  </div>`;
}

function opsDirectives(cfg) {
  return `<div class="grid-2" style="align-items:start">
    <div class="card"><div class="card-head"><h3>التوجيهات الإدارية</h3><span class="hint">${cfg.directives.length}</span></div>
      <table><thead><tr><th>التوجيه</th><th>المستلم</th><th>التاريخ</th><th>الحالة</th></tr></thead>
      <tbody>${cfg.directives.map(d => `<tr><td class="small">${esc(d.text)}</td><td class="small">${esc(d.to)}</td>
        <td class="small">${esc(d.date)}</td><td>${d.state === 'مكتمل' ? '<span class="pill done">مكتمل</span>' : '<span class="pill doing">قيد التنفيذ</span>'}</td></tr>`).join('')}</tbody></table></div>
    <div class="card"><div class="card-head"><h3>توجيه جديد</h3><span class="hint">تجريبي</span></div>
      <div class="card-pad"><div class="form-grid">
        <div class="field full"><label>نص التوجيه *</label><textarea id="dr-body" placeholder="اكتب التوجيه"></textarea></div>
        <div class="field"><label>المستلم</label><select id="dr-target"><option value="كل ${esc(cfg.unitPlural)}">كل ${esc(cfg.unitPlural)}</option>${cfg.staff.map(s => `<option>${esc(s.name)}</option>`).join('')}</select></div>
        <div class="field"><label>حالة التنفيذ</label><select id="dr-state"><option>بانتظار التنفيذ</option><option>قيد التنفيذ</option><option>مكتمل</option></select></div>
      </div><button class="btn btn-primary btn-block" data-save="directive">حفظ التوجيه</button></div></div>
  </div>`;
}

function opsReport(cfg) {
  const avg = cfg.staff.length ? (cfg.staff.reduce((s, x) => s + x.avg, 0) / cfg.staff.length).toFixed(1) : '—';
  return `<div class="card"><div class="card-head"><h3>تقرير ${esc(cfg.title)} — ديسمبر ٢٠٢٦</h3>
      <div style="display:flex;gap:8px">
        <button class="btn btn-ghost btn-sm" data-export="${cfg.key}">تصدير إكسل</button>
        <button class="btn btn-primary btn-sm" data-toast="التقرير اتحفظ (تجريبي)">حفظ التقرير</button>
      </div></div>
    <div class="card-pad">
      <div class="form-grid" style="margin-bottom:12px">
        <div class="field"><label>من تاريخ</label><input value="2026-12-01" readonly></div>
        <div class="field"><label>إلى تاريخ</label><input value="2026-12-17" readonly></div>
      </div>
      <div class="grid-4" style="margin-bottom:14px">
        ${statCard('عدد التقييمات', cfg.evals.length, 'خلال الفترة', '📝')}
        ${statCard('متوسط الفترة', avg, 'من ١٠', '⭐', 'gold')}
        ${statCard('إنذارات', cfg.warnings.length, 'خلال الفترة', '⚠️', 'red')}
        ${statCard('توجيهات', cfg.directives.length, 'صادرة', '📢')}
      </div>
      <table><thead><tr><th>${esc(cfg.unit)}</th><th>التخصص</th><th>المتوسط</th><th>تقييمات</th><th>إنذارات</th></tr></thead>
      <tbody>${cfg.staff.map(s => `<tr><td><b>${esc(s.name)}</b></td><td class="small">${esc(s.spec)}</td><td>${scorePill(s.avg)}</td>
        <td class="small">${s.evals}</td><td class="small">${s.warn}</td></tr>`).join('')}</tbody></table>
    </div></div>`;
}

function opsPage(u, tab) {
  const cfg = OPS[u.section];
  const t = tab && OPS_TABS[tab] ? tab : 'dash';
  const body = t === 'staff' ? opsStaff(cfg) : t === 'evals' ? opsEvals(cfg) : t === 'warnings' ? opsWarnings(cfg)
    : t === 'directives' ? opsDirectives(cfg) : t === 'report' ? opsReport(cfg) : opsDash(cfg);
  return pageHead(cfg.title, `قسم ${cfg.title} — نفس شاشات البرنامج القديم (${cfg.unitPlural}، تقييمات، إنذارات، توجيهات، تقارير).`)
    + tabBar(OPS_TABS, t, 'section') + body;
}

/* ===== مهامي ===== */
function mahamiPage(u) {
  const mine = TASKS.filter(t => t.to === u.id);
  const open = mine.filter(t => t.status !== 'done');
  const late = mine.filter(t => t.status === 'late').length;
  const review = mine.filter(t => t.status === 'doing').length;
  const done = mine.filter(t => t.status === 'done').length;
  const canSend = u.role === 'president' || u.role === 'manager';
  return pageHead('مهامي', 'المهام اللي وصلتك، أهداف الشهر، وحالة كل مهمة — زي برنامج مهامي.',
      canSend ? `<button class="btn btn-primary" data-go="send">+ مهمة جديدة</button>` : '')
  + `<div class="grid-4">
      ${statCard('مفتوحة', open.length, 'محتاجة شغل', '📥')}
      ${statCard('متأخرة', late, 'فات ميعادها', '⚠️', 'red')}
      ${statCard('للمراجعة', review, 'مستنية اعتماد', '👁', 'amber')}
      ${statCard('معتمدة', done, 'خلصت', '✅')}
    </div>
    <div class="grid-2" style="margin-top:16px;align-items:start">
      <div class="card"><div class="card-head"><h3>المهام</h3><span class="hint">${mine.length} مهمة</span></div>
        <div class="task-list">${mine.map(t => `<div class="task-item">
          <span class="box ${t.status === 'done' ? 'done' : ''}">${t.status === 'done' ? '✓' : ''}</span>
          <div class="body"><div class="task-title">${esc(t.title)}</div>
            <div class="task-meta"><span>${esc(SECTIONS[t.section].name)}</span><span>من ${esc(USERS[t.from].name)}</span>
            <span>📅 ${esc(t.due)}</span></div></div>
          <div class="side">${pill(t.status)}</div></div>`).join('')}</div></div>
      <div>
        <div class="card"><div class="card-head"><h3>أهداف الشهر</h3><span class="hint">${GOALS.length}</span></div>
          <div class="card-pad">${GOALS.map(g => `<div class="section-row" style="align-items:flex-start">
            <span class="sec-ico" style="width:30px;height:30px;font-size:13px;background:${g.state === 'green' ? 'var(--green-bg)' : g.state === 'review' ? 'var(--amber-bg)' : 'var(--red-bg)'};color:${g.state === 'green' ? 'var(--green)' : g.state === 'review' ? 'var(--amber)' : 'var(--red)'}">●</span>
            <div style="flex:1"><div style="font-size:12.5px;font-weight:600">${esc(g.title)}</div>
              <div class="tiny muted">${esc(g.section)} · التسليم ${esc(g.due)}</div></div>
            <span class="pill ${TASK_STATE[g.state].cls}">${TASK_STATE[g.state].label}</span>
          </div>`).join('')}</div></div>
        <div class="card" style="margin-top:14px"><div class="card-head"><h3>أقسام المهام</h3><span class="hint">زي برنامج مهامي</span></div>
          <div class="card-pad"><div class="chips">${MY_SECTIONS.map(s => `<span class="chip">${esc(s)}</span>`).join('')}</div>
            <div class="tiny muted" style="margin-top:8px">الأقسام والأهداف بتتضاف وتتعدل من جوه البرنامج.</div></div></div>
      </div>
    </div>`;
}

/* ===== المكتبة ===== */
function libraryPage(u) {
  const totalLessons = SHEIKHS.reduce((s, x) => s + x.books.reduce((a, b) => a + b.lessons, 0), 0);
  const totalDone = SHEIKHS.reduce((s, x) => s + x.books.reduce((a, b) => a + b.done, 0), 0);
  return pageHead('مكتبة الشيوخ والكتب', 'الشيخ → الكتاب → الدروس، بعلامة «تم» وملاحظات لكل درس — زي برنامج المكتبة.',
      `<button class="btn btn-primary" data-save="sheikh">+ شيخ</button>`)
  + `<div class="grid-4">
      ${statCard('شيوخ', SHEIKHS.length, 'مسجلين')}
      ${statCard('كتب', SHEIKHS.reduce((s, x) => s + x.books.length, 0), 'موزعة على مواد', '📗', 'gold')}
      ${statCard('دروس', totalLessons, 'إجمالي', '📖')}
      ${statCard('دروس خلصت', totalDone, (totalLessons ? Math.round(totalDone / totalLessons * 100) : 0) + '٪ من المنهج', '✅', 'amber')}
    </div>
    <div class="grid-2" style="margin-top:16px;align-items:start">
      ${SHEIKHS.map(s => `<div class="card"><div class="card-head">
        <div style="display:flex;align-items:center;gap:9px"><span class="sec-ico" style="width:30px;height:30px;font-size:13px;background:var(--gold-soft);color:#8a6a25">${esc(initials(s.name))}</span>
          <div><h3 style="font-size:13px">${esc(s.name)}</h3><div class="tiny muted">${esc(s.subject)}</div></div></div>
        <button class="btn btn-ghost btn-sm" data-save="book" data-sheikh="${s.id}">+ كتاب</button></div>
        <div class="card-pad" style="padding-top:8px">
          ${s.books.map(b => `<div style="margin-bottom:12px">
            <div style="display:flex;justify-content:space-between;font-size:12.5px"><b>${esc(b.title)}</b><span class="tiny muted">${b.done}/${b.lessons}</span></div>
            <div class="bar-row" style="grid-template-columns:1fr;padding:4px 0">
              <span class="progress gold"><i style="width:${Math.round(b.done / b.lessons * 100)}%"></i></span></div>
          </div>`).join('')}
        </div></div>`).join('')}
    </div>
    <div class="note-box" style="margin-top:14px"><span class="i">✏️</span>
      <span>كل شيخ وكتاب ودروس بيضافوا ويتعدلوا من جوه القسم، مع ملاحظات ومراجع لكل درس — نفس برنامج المكتبة الحالي.</span></div>`;
}
