/* صفحات البرنامج */
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const initials = name => (name || '').replace(/^(أ\.|الشيخ|د\.)\s*/, '').trim().charAt(0);
const userOf = id => USERS[id] || {name:'—', roleLabel:''};
const headOf = sec => USERS[SECTIONS[sec].head];
const secOf = key => SECTIONS[key];

function statCard(label, value, foot, ico, tone = '') {
  return `<article class="stat ${tone}">
    <div class="lbl"><span>${esc(label)}</span><span class="pill-ico">${ico}</span></div>
    <div class="val">${value}</div><div class="foot">${esc(foot)}</div></article>`;
}

function pill(status) {
  const s = STATUS[status] || STATUS.new;
  return `<span class="pill ${s.cls}">${s.label}</span>`;
}

function taskRow(t, opts = {}) {
  const head = headOf(t.section);
  const who = opts.showTo === false ? '' :
    `<span class="who"><span class="av">${esc(initials(head.name))}</span>${esc(head.name)}</span>`;
  return `<tr>
    <td><div class="task-title">${esc(t.title)}</div>
        <div class="task-meta">${secOf(t.section).icon} ${esc(secOf(t.section).name)}${t.executor ? ' · ' + esc(t.executor) : ''}</div></td>
    ${opts.hideTo ? '' : `<td class="nowrap">${who}</td>`}
    <td class="nowrap small">${esc(t.created)}</td>
    <td class="nowrap small">${esc(t.due)}</td>
    <td>${pill(t.status)}</td>
  </tr>`;
}

function tasksTable(list, opts = {}) {
  return `<div class="card" style="overflow:hidden">
    <table>
      <thead><tr><th>المهمة</th>${opts.hideTo ? '' : '<th>المسؤول</th>'}<th>اتبعتت</th><th>التسليم</th><th>الحالة</th></tr></thead>
      <tbody>${list.map(t => taskRow(t, opts)).join('')}</tbody>
    </table></div>`;
}

function pageHead(title, desc, actions = '') {
  return `<div class="page-head"><div><h1>${esc(title)}</h1><p class="desc">${desc}</p></div>
    ${actions ? `<div class="head-actions">${actions}</div>` : ''}</div>`;
}

/* ============ الرئيس ============ */
function pagePresidentDash(u) {
  const all = TASKS.filter(t => t.from === 'u1');
  const open = all.filter(t => t.status === 'new' || t.status === 'doing').length;
  const late = all.filter(t => t.status === 'late').length;
  const done = all.filter(t => t.status === 'done').length;
  const rows = all.slice(0, 5);

  const secRows = SECTION_ORDER.map(k => {
    const s = SECTIONS[k], h = USERS[s.head];
    const openHere = TASKS.filter(t => t.section === k && t.status !== 'done').length;
    return `<div class="section-row">
      <span class="sec-ico ${s.cls}">${s.icon}</span>
      <div style="flex:1;min-width:0">
        <div style="font-weight:600;font-size:13px">${esc(s.name)}</div>
        <div class="tiny muted">${esc(h.name)} · ${openHere} مهمة مفتوحة</div>
      </div>
      <button class="btn btn-ghost btn-sm" data-go="send" data-sec="${k}">إرسال مهمة</button>
    </div>`;
  }).join('');

  return pageHead('لوحة الرئيس', 'تبعت المهام لمسؤولي الأقسام وتتابع اللي وصل واللي اتأخر. كل مهمة بتوصل للمسؤول عنها لوحده.',
      `<button class="btn btn-primary" data-go="send">+ مهمة جديدة</button>`)
  + `<div class="grid-4">
      ${statCard('مهام مرسلة', all.length, 'من بداية ديسمبر', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" width="1em" height="1em" style="width:1em;height:1em;vertical-align:-0.14em" aria-hidden="true"><path d="M12 15V5"/><path d="M8 8l4-4 4 4"/><path d="M4 19h16"/></svg>')}
      ${statCard('قيد التنفيذ', open, '٣ أقسام شغالة عليها', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" width="1em" height="1em" style="width:1em;height:1em;vertical-align:-0.14em" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M12 8v4.6l3 1.6"/></svg>', 'gold')}
      ${statCard('متأخرة', late, 'محتاجة متابعة النهاردة', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" width="1em" height="1em" style="width:1em;height:1em;vertical-align:-0.14em" aria-hidden="true"><path d="M12 4l9 16H3L12 4Z"/><path d="M12 10v4"/><path d="M12 17h.01"/></svg>', 'red')}
      ${statCard('خلصت', done, 'هذا الشهر', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" width="1em" height="1em" style="width:1em;height:1em;vertical-align:-0.14em" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M8.3 12.4l2.6 2.6 4.8-5.2"/></svg>')}
    </div>
    <div class="grid-2" style="margin-top:16px;align-items:start">
      <div>
        <div class="card-head" style="padding:0 0 10px"><h3>آخر المهام المرسلة</h3><button class="btn btn-ghost btn-sm" data-go="sent">كل المهام</button></div>
        ${tasksTable(rows)}
        <div class="note-box" style="margin-top:14px"><span class="i"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" width="1em" height="1em" style="width:1em;height:1em;vertical-align:-0.14em" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8.5 11V8a3.5 3.5 0 0 1 7 0v3"/></svg></span>
          <span>المهمة بتوصل لمسؤول القسم بس. مسؤول النظافة مش شايف مهام المطبخ، ومسؤول المطبخ مش شايف مهام النظافة.</span></div>
      </div>
      <div class="card">
        <div class="card-head"><h3>الأقسام والمسؤولون</h3><span class="hint">٤ أقسام</span></div>
        <div class="card-pad" style="padding-top:6px">${secRows}</div>
      </div>
      <div class="card" style="margin-top:14px">
        <div class="card-head"><h3>تقارير واردة من المدير</h3><span class="hint">${REPORTS.length} تقارير</span></div>
        <div class="card-pad" style="padding-top:6px">
          ${REPORTS.map(r => `<div class="section-row" style="align-items:flex-start">
            <span class="sec-ico" style="background:#eef1f7;color:#3d5680;width:32px;height:32px;font-size:14px"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" width="1em" height="1em" style="width:1em;height:1em;vertical-align:-0.14em" aria-hidden="true"><path d="M6 3h8l4 4v14H6z"/><path d="M14 3v5h4"/><path d="M9 13h6M9 17h4"/></svg></span>
            <div style="flex:1;min-width:0"><div style="font-weight:600;font-size:12.5px">${esc(r.title)}</div>
              <div class="tiny muted">${esc(USERS[r.from].name)} · ${esc(r.created)}</div></div>
            <button class="btn btn-ghost btn-sm" data-report="${r.id}">فتح</button>
          </div>`).join('')}
        </div>
      </div>
    </div>`;
}

function pageSend(u, preselect) {
  const sec = preselect || 'kitchen';
  const h = headOf(sec);
  const secOpts = SECTION_ORDER.map(k => `<option value="${k}" ${k === sec ? 'selected' : ''}>${SECTIONS[k].name}</option>`).join('');
  return pageHead('إرسال مهمة', 'اختار القسم، والمهمة هتوصل لمسؤول القسم لوحده — مش لأي حد تاني في القسم.')
  + `<div class="grid-2" style="align-items:start">
    <div class="card">
      <div class="card-head"><h3>بيانات المهمة</h3><span class="hint">نسخة تجريبية</span></div>
      <div class="card-pad">
        <div class="form-grid">
          <div class="field full"><label>القسم</label><select id="send-section">${secOpts}</select></div>
          <div class="field full"><label>عنوان المهمة</label><input placeholder="مثال: تجهيز وجبة الفطور لأسبوع الامتحانات"></div>
          <div class="field full"><label>التفاصيل</label><textarea placeholder="اكتب المطلوب بالتفصيل، وأي موعد أو شرط مهم"></textarea></div>
          <div class="field"><label>آخر ميعاد للتسليم</label><input value="الأحد ٢٠ ديسمبر ٢٠٢٦" readonly></div>
          <div class="field"><label>الأولوية</label><select><option>عادية</option><option>مهمة</option><option>عاجلة</option></select></div>
        </div>
        <div class="route-box" style="margin:6px 0 14px">
          <span class="av">${esc(initials(h.name))}</span>
          <div><div style="font-weight:600">هتوصل لـ ${esc(h.name)}</div>
            <div class="tiny muted">${esc(h.roleLabel)} — المسؤول الوحيد عن ${esc(SECTIONS[sec].name)}</div></div>
        </div>
        <button class="btn btn-primary btn-block" data-toast="اتسجلت المهمة (تجريبي) — هتوصل لمسؤول القسم">إرسال المهمة</button>
      </div>
    </div>
    <div>
      <div class="card">
        <div class="card-head"><h3>مين بيستلم إيه</h3><span class="hint">قاعدة التوزيع</span></div>
        <div class="card-pad" style="padding-top:4px">
          ${SECTION_ORDER.map(k => {
            const s = SECTIONS[k], hh = USERS[s.head];
            return `<div class="section-row">
              <span class="sec-ico ${s.cls}">${s.icon}</span>
              <div style="flex:1"><div style="font-weight:600;font-size:13px">${esc(hh.name)}</div>
                <div class="tiny muted">${esc(hh.roleLabel)}</div></div>
              <span class="pill soft">${TASKS.filter(t => t.section === k && t.status !== 'done').length} مفتوحة</span>
            </div>`;
          }).join('')}
        </div>
      </div>
      <div class="note-box warn" style="margin-top:14px"><span class="i"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" width="1em" height="1em" style="width:1em;height:1em;vertical-align:-0.14em" aria-hidden="true"><circle cx="12" cy="8" r="3.4"/><path d="M5 20c0-3.4 3-6 7-6s7 2.6 7 6"/></svg></span>
        <span>التوزيع الداخلي (مسؤول القسم يوزّع على فرد في قسمه) مش مفعّل في النسخة الأولية — الشكل جاهز يضيفه في أي وقت من غير ما يتغير باقي البرنامج.</span></div>
    </div>
  </div>`;
}

function pageSent(u) {
  const all = TASKS.filter(t => t.from === 'u1').slice().reverse();
  return pageHead('المهام المرسلة', 'كل المهام اللي بعتها الرئيس، بحالة كل واحدة.',
      `<span class="chip on">الكل ${all.length}</span><span class="chip">مفتوحة ${all.filter(t => t.status !== 'done').length}</span><span class="chip">متأخرة ${all.filter(t => t.status === 'late').length}</span>`)
  + tasksTable(all);
}

function pagePeople(u) {
  const cards = SECTION_ORDER.map(k => {
    const s = SECTIONS[k], h = USERS[s.head];
    const mine = TASKS.filter(t => t.to === h.id);
    const open = mine.filter(t => t.status !== 'done').length;
    const done = mine.filter(t => t.status === 'done').length;
    return `<div class="card card-pad">
      <div class="sheikh-top"><span class="av" style="background:var(--forest-3);color:var(--forest)">${esc(initials(h.name))}</span>
        <div><b style="font-size:13.5px">${esc(h.name)}</b><div class="tiny muted">${esc(h.roleLabel)}</div></div></div>
      <div style="margin-top:12px">
        <div class="kv"><span class="muted">القسم</span><b>${esc(s.name)}</b></div>
        <div class="kv"><span class="muted">مهام مفتوحة</span><b>${open}</b></div>
        <div class="kv"><span class="muted">خلصت</span><b>${done}</b></div>
      </div>
      <button class="btn btn-ghost btn-sm" style="margin-top:12px" data-go="send" data-sec="${k}">إرسال مهمة</button>
    </div>`;
  }).join('');
  return pageHead('المسؤولون', 'أربع مسؤولين، كل واحد مسؤول عن قسمه. الرئيس يبعت لأي واحد فيهم.')
    + `<div class="grid-4">${cards}</div>`;
}

/* ============ المدير ============ */
function sectionMetrics(k) {
  if (k === 'kitchen') return [{label:'وجبات اليوم', value:KITCHEN.mealsToday}, {label:'أصناف قاربت تخلص', value:KITCHEN.lowStock}, {label:'طلبات شراء معلقة', value:KITCHEN.openRequests}];
  if (k === 'cleaning') return [{label:'إنجاز اليوم', value:CLEANING.completion + '٪'}, {label:'مناطق متأخرة', value:CLEANING.lateAreas}, {label:'بلاغات مفتوحة', value:CLEANING.openReports}];
  if (k === 'teachers') return [{label:'معلمون', value:TEACHERS.total}, {label:'متوسط التقييم', value:TEACHERS.avg + '/10'}, {label:'إنذارات مفتوحة', value:TEACHERS.warnings}];
  return [{label:'شيوخ', value:LIBRARY.sheikhs}, {label:'كتب', value:LIBRARY.books}, {label:'دروس خلصت', value:LIBRARY.done + '/' + LIBRARY.lessons}];
}

function sectionCard(k, link = true) {
  const s = SECTIONS[k], h = USERS[s.head], m = sectionMetrics(k);
  const open = TASKS.filter(t => t.section === k && t.status !== 'done').length;
  return `<div class="card">
    <div class="card-head"><div style="display:flex;align-items:center;gap:9px">
        <span class="sec-ico ${s.cls}" style="width:30px;height:30px;font-size:14px">${s.icon}</span>
        <h3>${esc(s.name)}</h3></div>
      <span class="pill ${open ? 'doing' : 'done'}">${open} مهمة مفتوحة</span></div>
    <div class="card-pad">
      <div style="display:grid;gap:4px;margin-bottom:10px">${m.map(x => `<div class="kv"><span class="muted">${esc(x.label)}</span><b>${esc(x.value)}</b></div>`).join('')}</div>
      <div class="tiny muted">المسؤول: ${esc(h.name)}</div>
      ${link ? `<button class="btn btn-ghost btn-sm" style="margin-top:10px" data-go="report" data-sec="${k}">تقرير القسم</button>` : ''}
    </div></div>`;
}

function pageManagerDash(u) {
  const all = TASKS;
  const open = all.filter(t => t.status !== 'done').length;
  const late = all.filter(t => t.status === 'late').length;
  return pageHead('لوحة المدير', 'نظرة واحدة على الأقسام الأربعة والمهام. المدير بيشوف كل حاجة — من غير ما يبعت أو يعدّل.',
      `<span class="badge-demo"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" width="1em" height="1em" style="width:1em;height:1em;vertical-align:-0.14em" aria-hidden="true"><path d="M2.5 12S6 6.2 12 6.2 21.5 12 21.5 12 18 17.8 12 17.8 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="2.6"/></svg> عرض فقط</span>`)
  + `<div class="grid-4">
      ${statCard('أقسام متابعة', 4, 'كلها بتغذّي نفس اللوحة', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" width="1em" height="1em" style="width:1em;height:1em;vertical-align:-0.14em" aria-hidden="true"><path d="M3 20h18"/><path d="M5 20V10l7-5 7 5v10"/><path d="M9 20v-6h6v6"/></svg>')}
      ${statCard('مهام مفتوحة', open, 'على مستوى المعهد', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" width="1em" height="1em" style="width:1em;height:1em;vertical-align:-0.14em" aria-hidden="true"><rect x="6" y="4" width="12" height="17" rx="2"/><path d="M9.5 4V2.8h5V4"/><path d="M9 9h6M9 13h6M9 17h4"/></svg>', 'gold')}
      ${statCard('متأخرة', late, 'محتاجة تدخل', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" width="1em" height="1em" style="width:1em;height:1em;vertical-align:-0.14em" aria-hidden="true"><path d="M12 4l9 16H3L12 4Z"/><path d="M12 10v4"/><path d="M12 17h.01"/></svg>', 'red')}
      ${statCard('متوسط أداء المعلمين', TEACHERS.avg + '/10', 'ديسمبر', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" width="1em" height="1em" style="width:1em;height:1em;vertical-align:-0.14em" aria-hidden="true"><path d="M12 4l2.4 5 5.4.7-4 3.8 1 5.4-4.8-2.7-4.8 2.7 1-5.4-4-3.8 5.4-.7L12 4Z"/></svg>')}
    </div>
    <div style="margin-top:18px" class="grid-4">${SECTION_ORDER.map(k => sectionCard(k)).join('')}</div>
    <div class="grid-2" style="margin-top:16px;align-items:start">
      <div class="card"><div class="card-head"><h3>آخر حركة في الأقسام</h3><span class="hint">اليوم وأمس</span></div>
        <div class="card-pad" style="padding-top:8px">
          ${ACTIVITY.map(a => `<div class="section-row">
            <span class="sec-ico ${SECTIONS[a.sec].cls}" style="width:32px;height:32px;font-size:14px">${SECTIONS[a.sec].icon}</span>
            <div style="flex:1"><div style="font-size:12.5px">${esc(a.text)}</div><div class="tiny muted">${esc(a.at)}</div></div>
          </div>`).join('')}
        </div></div>
      <div class="card"><div class="card-head"><h3>حالة المهام على مستوى المعهد</h3><span class="hint">${all.length} مهمة</span></div>
        <div class="card-pad">
          ${Object.keys(STATUS).map(k => {
            const n = all.filter(t => t.status === k).length;
            const pct = Math.round(n / all.length * 100);
            return `<div class="bar-row"><span>${STATUS[k].label}</span>
              <span class="progress ${k === 'late' ? 'gold' : ''}"><i style="width:${pct}%"></i></span>
              <span class="pct">${n}</span></div>`;
          }).join('')}
        </div></div>
    </div>`;
}

function pageAllTasks(u) {
  return pageHead('كل المهام', 'كل مهمة في المعهد، لمين رايحة وإيه حالتها.',
      `<span class="badge-demo"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" width="1em" height="1em" style="width:1em;height:1em;vertical-align:-0.14em" aria-hidden="true"><path d="M2.5 12S6 6.2 12 6.2 21.5 12 21.5 12 18 17.8 12 17.8 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="2.6"/></svg> عرض فقط</span>`)
  + tasksTable(TASKS);
}

function pageReports(u) {
  return pageHead('تقارير الأقسام', 'كل قسم بتقريره، في شاشة واحدة.')
    + `<div class="grid-4">${SECTION_ORDER.map(k => sectionCard(k)).join('')}</div>`;
}

function pageReport(u, key) {
  const s = SECTIONS[key];
  let body = '';
  if (key === 'kitchen') {
    body = `<div class="grid-4">
        ${statCard('وجبات اليوم', KITCHEN.mealsToday, 'فطور + غداء', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" width="1em" height="1em" style="width:1em;height:1em;vertical-align:-0.14em" aria-hidden="true"><path d="M3 11h18a9 9 0 0 1-18 0Z"/><path d="M9 7c0-1.4 1-2 1-3.4"/><path d="M14 7c0-1.4 1-2 1-3.4"/></svg>')}
        ${statCard('أصناف قاربت تخلص', KITCHEN.lowStock, 'محتاجة طلب شراء', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" width="1em" height="1em" style="width:1em;height:1em;vertical-align:-0.14em" aria-hidden="true"><path d="M4 8l8-4 8 4v8l-8 4-8-4V8Z"/><path d="M4 8l8 4 8-4"/><path d="M12 12v8"/></svg>', 'red')}
        ${statCard('طلبات شراء معلقة', KITCHEN.openRequests, 'بانتظار موافقة', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" width="1em" height="1em" style="width:1em;height:1em;vertical-align:-0.14em" aria-hidden="true"><path d="M6 3h12v18l-3-2-3 2-3-2-3 2V3Z"/><path d="M9 8h6M9 12h6"/></svg>', 'amber')}
        ${statCard('تكلفة الأسبوع', KITCHEN.weekCost + ' ج', 'حتى النهاردة', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" width="1em" height="1em" style="width:1em;height:1em;vertical-align:-0.14em" aria-hidden="true"><rect x="3" y="7" width="18" height="10" rx="2"/><circle cx="12" cy="12" r="2.4"/><path d="M6 10v4M18 10v4"/></svg>', 'gold')}
      </div>
      <div class="grid-2" style="margin-top:16px;align-items:start">
        <div class="card"><div class="card-head"><h3>المخزون</h3><span class="hint">آخر جرد: أمس</span></div>
          <table><thead><tr><th>الصنف</th><th>المتوفر</th><th>الحد الأدنى</th><th>الحالة</th></tr></thead>
          <tbody>${KITCHEN.stock.map(r => `<tr><td><b>${esc(r.item)}</b></td><td>${esc(r.qty)}</td><td>${esc(r.limit)}</td>
            <td>${r.state === 'ok' ? '<span class="pill done">تمام</span>' : r.state === 'near' ? '<span class="pill doing">قريب</span>' : '<span class="pill late">ناقص</span>'}</td></tr>`).join('')}</tbody></table>
        </div>
        <div class="card"><div class="card-head"><h3>خطة الأسبوع</h3><span class="hint">٤ أيام</span></div>
          <table><thead><tr><th>اليوم</th><th>الوجبة</th><th>العدد</th></tr></thead>
          <tbody>${KITCHEN.plan.map(r => `<tr><td>${esc(r.day)}</td><td>${esc(r.meal)}</td><td>${r.count}</td></tr>`).join('')}</tbody></table>
        </div>
      </div>`;
  } else if (key === 'cleaning') {
    body = `<div class="grid-4">
        ${statCard('إنجاز اليوم', CLEANING.completion + '٪', 'متوسط المناطق', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" width="1em" height="1em" style="width:1em;height:1em;vertical-align:-0.14em" aria-hidden="true"><path d="M15 3l6 6"/><path d="M18 6l-8 8"/><path d="M10 14l-1.6 6.2L14 18l-4-4Z"/><path d="M6.5 16.5l-2 4"/></svg>')}
        ${statCard('مناطق متأخرة', CLEANING.lateAreas, 'تحتاج متابعة', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" width="1em" height="1em" style="width:1em;height:1em;vertical-align:-0.14em" aria-hidden="true"><path d="M12 4l9 16H3L12 4Z"/><path d="M12 10v4"/><path d="M12 17h.01"/></svg>', 'red')}
        ${statCard('عمال حاضرين', CLEANING.workersPresent, 'النهاردة', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" width="1em" height="1em" style="width:1em;height:1em;vertical-align:-0.14em" aria-hidden="true"><circle cx="9" cy="8" r="3"/><path d="M3.5 20c0-3 2.5-5 5.5-5s5.5 2 5.5 5"/><circle cx="17" cy="9" r="2.5"/><path d="M15 15.2c2.9 0 5 1.8 5 4.8"/></svg>', 'gold')}
        ${statCard('بلاغات مفتوحة', CLEANING.openReports, 'صيانة ونظافة', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" width="1em" height="1em" style="width:1em;height:1em;vertical-align:-0.14em" aria-hidden="true"><path d="M14.5 4a4.2 4.2 0 0 0-3.7 6L4 16.8 7.2 20l6.8-6.8A4.2 4.2 0 1 0 14.5 4Z"/></svg>', 'amber')}
      </div>
      <div class="card" style="margin-top:16px"><div class="card-head"><h3>خطة النظافة اليوم</h3><span class="hint">آخر تحديث ٨:١٥ ص</span></div>
        <table><thead><tr><th>المنطقة</th><th>الفريق</th><th>الإنجاز</th><th>الحالة</th></tr></thead>
        <tbody>${CLEANING.areas.map(a => `<tr><td><b>${esc(a.area)}</b></td><td>${esc(a.who)}</td>
          <td style="min-width:150px"><div class="bar-row" style="grid-template-columns:1fr 40px;padding:0">
            <span class="progress"><i style="width:${a.pct}%"></i></span><span class="pct">${a.pct}٪</span></div></td>
          <td>${a.state === 'done' ? '<span class="pill done">خلصت</span>' : a.state === 'late' ? '<span class="pill late">متأخرة</span>' : '<span class="pill doing">شغال</span>'}</td></tr>`).join('')}</tbody></table>
      </div>`;
  } else if (key === 'teachers') {
    body = `<div class="grid-4">
        ${statCard('معلمون', TEACHERS.total, 'على النظام', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" width="1em" height="1em" style="width:1em;height:1em;vertical-align:-0.14em" aria-hidden="true"><circle cx="10" cy="8" r="3"/><path d="M4 20c0-3.3 2.7-5.5 6-5.5 1.2 0 2.3.3 3.2.8"/><path d="M15 9h5v7h-5z"/><path d="M15 12h5"/></svg>')}
        ${statCard('متوسط التقييم', TEACHERS.avg + '/10', 'ديسمبر', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" width="1em" height="1em" style="width:1em;height:1em;vertical-align:-0.14em" aria-hidden="true"><path d="M12 4l2.4 5 5.4.7-4 3.8 1 5.4-4.8-2.7-4.8 2.7 1-5.4-4-3.8 5.4-.7L12 4Z"/></svg>', 'gold')}
        ${statCard('تقييمات هذا الأسبوع', TEACHERS.evalsWeek, 'يومية', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" width="1em" height="1em" style="width:1em;height:1em;vertical-align:-0.14em" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16v4Z"/><path d="M14 6l4 4"/></svg>')}
        ${statCard('إنذارات مفتوحة', TEACHERS.warnings, 'تحتاج قرار', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" width="1em" height="1em" style="width:1em;height:1em;vertical-align:-0.14em" aria-hidden="true"><path d="M12 4l9 16H3L12 4Z"/><path d="M12 10v4"/><path d="M12 17h.01"/></svg>', 'red')}
      </div>
      <div class="grid-2" style="margin-top:16px;align-items:start">
        <div class="card"><div class="card-head"><h3>أعلى تقييم</h3></div>
          <table><thead><tr><th>المعلم</th><th>الفصل</th><th>التقييم</th></tr></thead>
          <tbody>${TEACHERS.top.map(t => `<tr><td><b>${esc(t.name)}</b></td><td>${esc(t.cls)}</td><td>${t.score} <span class="tiny" style="color:var(--green)">${esc(t.trend)}</span></td></tr>`).join('')}</tbody></table></div>
        <div class="card"><div class="card-head"><h3>محتاجين متابعة</h3></div>
          <table><thead><tr><th>المعلم</th><th>الفصل</th><th>التقييم</th></tr></thead>
          <tbody>${TEACHERS.watch.map(t => `<tr><td><b>${esc(t.name)}</b></td><td>${esc(t.cls)}</td><td>${t.score} <span class="tiny" style="color:var(--red)">${esc(t.trend)}</span></td></tr>`).join('')}</tbody></table></div>
      </div>`;
  } else {
    body = `<div class="grid-4">
        ${statCard('شيوخ', LIBRARY.sheikhs, 'مسجلين', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" width="1em" height="1em" style="width:1em;height:1em;vertical-align:-0.14em" aria-hidden="true"><circle cx="12" cy="8" r="3.4"/><path d="M5 20c0-3.4 3-6 7-6s7 2.6 7 6"/></svg>')}
        ${statCard('كتب', LIBRARY.books, 'موزعة على مواد', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" width="1em" height="1em" style="width:1em;height:1em;vertical-align:-0.14em" aria-hidden="true"><path d="M5 4h9a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3V4Z"/><path d="M8 20V4"/></svg>', 'gold')}
        ${statCard('دروس', LIBRARY.lessons, 'إجمالي', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" width="1em" height="1em" style="width:1em;height:1em;vertical-align:-0.14em" aria-hidden="true"><path d="M12 6c-2-1.5-4.3-2-8-2v13c3.7 0 6 .5 8 2 2-1.5 4.3-2 8-2V4c-3.7 0-6 .5-8 2Z"/><path d="M12 6v13"/></svg>')}
        ${statCard('دروس خلصت', LIBRARY.done, Math.round(LIBRARY.done / LIBRARY.lessons * 100) + '٪ من المنهج', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" width="1em" height="1em" style="width:1em;height:1em;vertical-align:-0.14em" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M8.3 12.4l2.6 2.6 4.8-5.2"/></svg>', 'amber')}
      </div>
      <div class="grid-2" style="margin-top:16px">${LIBRARY.list.map(s => `<div class="sheikh-card">
        <div class="sheikh-top"><span class="av">${esc(initials(s.name))}</span>
          <div><b style="font-size:13.5px">${esc(s.name)}</b><div class="tiny muted">${esc(s.subject)}</div></div></div>
        <div class="bar-row" style="grid-template-columns:1fr 46px"><span class="progress gold"><i style="width:${Math.round(s.done / s.lessons * 100)}%"></i></span><span class="pct">${s.done}/${s.lessons}</span></div>
        <div class="tiny muted">${s.books} كتب · ${s.lessons} درس</div>
      </div>`).join('')}</div>`;
  }
  return pageHead(s.name, 'تقرير القسم — للعرض بس', `<button class="btn btn-ghost btn-sm" data-go="${u.role === 'manager' ? 'dash' : 'reports'}">رجوع</button>`)
    + body;
}

/* ============ مسؤول القسم ============ */
function pageMyTasks(u) {
  const mine = TASKS.filter(t => t.to === u.id).slice().reverse();
  const open = mine.filter(t => t.status !== 'done');
  return pageHead('مهامي', 'المهام اللي وصلتلك من الرئيس. مفيش حد تاني في القسم بيشوفها.',
      `<span class="chip on">${open.length} مفتوحة</span><span class="chip">${mine.length - open.length} خلصت</span>`)
  + `<div class="card"><div class="card-head"><h3>${esc(u.roleLabel)}</h3><span class="hint">${esc(SECTIONS[u.section].name)}</span></div>
      <div class="task-list">${mine.map(t => `<div class="task-item">
        <span class="box ${t.status === 'done' ? 'done' : ''}">${t.status === 'done' ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" width="1em" height="1em" style="width:1em;height:1em;vertical-align:-0.14em" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 6.5"/></svg>' : ''}</span>
        <div class="body">
          <div class="task-title">${esc(t.title)}</div>
          <div class="task-meta"><span>${esc(t.desc)}</span></div>
          <div class="task-meta" style="margin-top:6px">
            <span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" width="1em" height="1em" style="width:1em;height:1em;vertical-align:-0.14em" aria-hidden="true"><rect x="4" y="5" width="16" height="16" rx="2"/><path d="M8 3v4M16 3v4M4 10h16"/></svg> التسليم: ${esc(t.due)}</span>
            ${t.executor ? `<span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" width="1em" height="1em" style="width:1em;height:1em;vertical-align:-0.14em" aria-hidden="true"><circle cx="12" cy="8" r="3.4"/><path d="M5 20c0-3.4 3-6 7-6s7 2.6 7 6"/></svg> ${esc(t.executor)}</span>` : ''}
          </div>
        </div>
        <div class="side">${pill(t.status)}
          ${t.status !== 'done' ? `<button class="btn btn-ghost btn-sm" data-task="${t.id}" data-state="${t.status === 'new' ? 'doing' : 'done'}">${t.status === 'new' ? 'ابدأ' : 'علّم كخلصت'}</button>` : ''}
        </div></div>`).join('')}</div></div>
    <div class="note-box" style="margin-top:14px"><span class="i"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" width="1em" height="1em" style="width:1em;height:1em;vertical-align:-0.14em" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8.5 11V8a3.5 3.5 0 0 1 7 0v3"/></svg></span>
      <span>مسؤول تاني مش شايف المهمة دي، والمدير بس هو اللي بيشوف كل المهام في المعهد.</span></div>`;
}

function pageSection(u) {
  const k = u.section, s = SECTIONS[k];
  let body = '';
  if (k === 'kitchen') {
    body = `<div class="grid-4">
      ${statCard('وجبات اليوم', KITCHEN.mealsToday, 'فطور + غداء', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" width="1em" height="1em" style="width:1em;height:1em;vertical-align:-0.14em" aria-hidden="true"><path d="M3 11h18a9 9 0 0 1-18 0Z"/><path d="M9 7c0-1.4 1-2 1-3.4"/><path d="M14 7c0-1.4 1-2 1-3.4"/></svg>')}
      ${statCard('أصناف ناقصة', KITCHEN.lowStock, 'محتاجة طلب شراء', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" width="1em" height="1em" style="width:1em;height:1em;vertical-align:-0.14em" aria-hidden="true"><path d="M4 8l8-4 8 4v8l-8 4-8-4V8Z"/><path d="M4 8l8 4 8-4"/><path d="M12 12v8"/></svg>', 'red')}
      ${statCard('طلبات شراء معلقة', KITCHEN.openRequests, 'بانتظار موافقة', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" width="1em" height="1em" style="width:1em;height:1em;vertical-align:-0.14em" aria-hidden="true"><path d="M6 3h12v18l-3-2-3 2-3-2-3 2V3Z"/><path d="M9 8h6M9 12h6"/></svg>', 'amber')}
      ${statCard('تكلفة الأسبوع', KITCHEN.weekCost + ' ج', 'حتى النهاردة', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" width="1em" height="1em" style="width:1em;height:1em;vertical-align:-0.14em" aria-hidden="true"><rect x="3" y="7" width="18" height="10" rx="2"/><circle cx="12" cy="12" r="2.4"/><path d="M6 10v4M18 10v4"/></svg>', 'gold')}</div>
      <div class="grid-2" style="margin-top:16px;align-items:start">
        <div class="card"><div class="card-head"><h3>المخزون</h3><span class="hint">آخر جرد: أمس</span></div>
          <table><thead><tr><th>الصنف</th><th>المتوفر</th><th>الحد الأدنى</th><th>الحالة</th></tr></thead>
          <tbody>${KITCHEN.stock.map(r => `<tr><td><b>${esc(r.item)}</b></td><td>${esc(r.qty)}</td><td>${esc(r.limit)}</td>
            <td>${r.state === 'ok' ? '<span class="pill done">تمام</span>' : r.state === 'near' ? '<span class="pill doing">قريب</span>' : '<span class="pill late">ناقص</span>'}</td></tr>`).join('')}</tbody></table></div>
        <div class="card"><div class="card-head"><h3>طلبات الشراء</h3><span class="hint">${KITCHEN.requests.length} طلبات</span></div>
          <table><thead><tr><th>الطلب</th><th>الأصناف</th><th>القيمة</th><th>الحالة</th></tr></thead>
          <tbody>${KITCHEN.requests.map(r => `<tr><td><b>${esc(r.no)}</b></td><td>${esc(r.item)}</td><td>${esc(r.value)}</td><td><span class="pill doing">${esc(r.state)}</span></td></tr>`).join('')}</tbody></table></div>
      </div>
      <div class="card" style="margin-top:14px"><div class="card-head"><h3>خطة الأسبوع</h3><span class="hint">${KITCHEN.plan.length} أيام</span></div>
        <table><thead><tr><th>اليوم</th><th>الوجبة</th><th>العدد</th></tr></thead>
        <tbody>${KITCHEN.plan.map(r => `<tr><td><b>${esc(r.day)}</b></td><td>${esc(r.meal)}</td><td>${r.count}</td></tr>`).join('')}</tbody></table>
      </div>`;
  } else if (k === 'cleaning') {
    body = `<div class="grid-4">
      ${statCard('إنجاز اليوم', CLEANING.completion + '٪', 'متوسط المناطق', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" width="1em" height="1em" style="width:1em;height:1em;vertical-align:-0.14em" aria-hidden="true"><path d="M15 3l6 6"/><path d="M18 6l-8 8"/><path d="M10 14l-1.6 6.2L14 18l-4-4Z"/><path d="M6.5 16.5l-2 4"/></svg>')}
      ${statCard('مناطق متأخرة', CLEANING.lateAreas, 'تحتاج متابعة', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" width="1em" height="1em" style="width:1em;height:1em;vertical-align:-0.14em" aria-hidden="true"><path d="M12 4l9 16H3L12 4Z"/><path d="M12 10v4"/><path d="M12 17h.01"/></svg>', 'red')}
      ${statCard('عمال حاضرين', CLEANING.workersPresent, 'النهاردة', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" width="1em" height="1em" style="width:1em;height:1em;vertical-align:-0.14em" aria-hidden="true"><circle cx="9" cy="8" r="3"/><path d="M3.5 20c0-3 2.5-5 5.5-5s5.5 2 5.5 5"/><circle cx="17" cy="9" r="2.5"/><path d="M15 15.2c2.9 0 5 1.8 5 4.8"/></svg>', 'gold')}
      ${statCard('بلاغات مفتوحة', CLEANING.openReports, 'صيانة ونظافة', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" width="1em" height="1em" style="width:1em;height:1em;vertical-align:-0.14em" aria-hidden="true"><path d="M14.5 4a4.2 4.2 0 0 0-3.7 6L4 16.8 7.2 20l6.8-6.8A4.2 4.2 0 1 0 14.5 4Z"/></svg>', 'amber')}</div>
      <div class="card" style="margin-top:16px"><div class="card-head"><h3>خطة النظافة اليوم</h3><span class="hint">آخر تحديث ٨:١٥ ص</span></div>
        <table><thead><tr><th>المنطقة</th><th>الفريق</th><th>الإنجاز</th><th>الحالة</th></tr></thead>
        <tbody>${CLEANING.areas.map(a => `<tr><td><b>${esc(a.area)}</b></td><td>${esc(a.who)}</td>
          <td style="min-width:160px"><div class="bar-row" style="grid-template-columns:1fr 42px;padding:0">
            <span class="progress"><i style="width:${a.pct}%"></i></span><span class="pct">${a.pct}٪</span></div></td>
          <td>${a.state === 'done' ? '<span class="pill done">خلصت</span>' : a.state === 'late' ? '<span class="pill late">متأخرة</span>' : '<span class="pill doing">شغال</span>'}</td></tr>`).join('')}</tbody></table></div>`;
  } else if (k === 'teachers') {
    body = `<div class="grid-4">
      ${statCard('معلمون', TEACHERS.total, 'على النظام', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" width="1em" height="1em" style="width:1em;height:1em;vertical-align:-0.14em" aria-hidden="true"><circle cx="10" cy="8" r="3"/><path d="M4 20c0-3.3 2.7-5.5 6-5.5 1.2 0 2.3.3 3.2.8"/><path d="M15 9h5v7h-5z"/><path d="M15 12h5"/></svg>')}
      ${statCard('متوسط التقييم', TEACHERS.avg + '/10', 'ديسمبر', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" width="1em" height="1em" style="width:1em;height:1em;vertical-align:-0.14em" aria-hidden="true"><path d="M12 4l2.4 5 5.4.7-4 3.8 1 5.4-4.8-2.7-4.8 2.7 1-5.4-4-3.8 5.4-.7L12 4Z"/></svg>', 'gold')}
      ${statCard('تقييمات الأسبوع', TEACHERS.evalsWeek, 'يومية', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" width="1em" height="1em" style="width:1em;height:1em;vertical-align:-0.14em" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16v4Z"/><path d="M14 6l4 4"/></svg>')}
      ${statCard('إنذارات مفتوحة', TEACHERS.warnings, 'تحتاج قرار', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" width="1em" height="1em" style="width:1em;height:1em;vertical-align:-0.14em" aria-hidden="true"><path d="M12 4l9 16H3L12 4Z"/><path d="M12 10v4"/><path d="M12 17h.01"/></svg>', 'red')}</div>
      <div class="grid-2" style="margin-top:16px;align-items:start">
        <div class="card"><div class="card-head"><h3>محتاجين متابعة</h3></div>
          <table><thead><tr><th>المعلم</th><th>الفصل</th><th>التقييم</th></tr></thead>
          <tbody>${TEACHERS.watch.map(t => `<tr><td><b>${esc(t.name)}</b></td><td>${esc(t.cls)}</td><td>${t.score}</td></tr>`).join('')}</tbody></table></div>
        <div class="card"><div class="card-head"><h3>معايير التقييم</h3><span class="hint">متوسط الشهر</span></div>
          <div class="card-pad">${TEACHERS.criteria.map(c => `<div class="bar-row"><span>${esc(c.name)}</span>
            <span class="progress"><i style="width:${c.pct}%"></i></span><span class="pct">${c.pct}٪</span></div>`).join('')}</div></div>
      </div>`;
  } else {
    body = `<div class="grid-4">
      ${statCard('شيوخ', LIBRARY.sheikhs, 'مسجلين', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" width="1em" height="1em" style="width:1em;height:1em;vertical-align:-0.14em" aria-hidden="true"><circle cx="12" cy="8" r="3.4"/><path d="M5 20c0-3.4 3-6 7-6s7 2.6 7 6"/></svg>')}
      ${statCard('كتب', LIBRARY.books, 'موزعة على مواد', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" width="1em" height="1em" style="width:1em;height:1em;vertical-align:-0.14em" aria-hidden="true"><path d="M5 4h9a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3V4Z"/><path d="M8 20V4"/></svg>', 'gold')}
      ${statCard('دروس', LIBRARY.lessons, 'إجمالي', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" width="1em" height="1em" style="width:1em;height:1em;vertical-align:-0.14em" aria-hidden="true"><path d="M12 6c-2-1.5-4.3-2-8-2v13c3.7 0 6 .5 8 2 2-1.5 4.3-2 8-2V4c-3.7 0-6 .5-8 2Z"/><path d="M12 6v13"/></svg>')}
      ${statCard('دروس خلصت', LIBRARY.done, Math.round(LIBRARY.done / LIBRARY.lessons * 100) + '٪ من المنهج', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" width="1em" height="1em" style="width:1em;height:1em;vertical-align:-0.14em" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M8.3 12.4l2.6 2.6 4.8-5.2"/></svg>', 'amber')}</div>
      <div class="grid-2" style="margin-top:16px">${LIBRARY.list.map(s2 => `<div class="sheikh-card">
        <div class="sheikh-top"><span class="av">${esc(initials(s2.name))}</span>
          <div><b style="font-size:13.5px">${esc(s2.name)}</b><div class="tiny muted">${esc(s2.subject)}</div></div></div>
        <div class="bar-row" style="grid-template-columns:1fr 46px"><span class="progress gold"><i style="width:${Math.round(s2.done / s2.lessons * 100)}%"></i></span><span class="pct">${s2.done}/${s2.lessons}</span></div>
        <div class="tiny muted">${s2.books} كتب · ${s2.lessons} درس</div>
      </div>`).join('')}</div>
      <div class="note-box" style="margin-top:14px"><span class="i"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" width="1em" height="1em" style="width:1em;height:1em;vertical-align:-0.14em" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16v4Z"/><path d="M14 6l4 4"/></svg></span>
        <span>الشيخ والكتاب والدروس بتتضاف وتتعدل من جوه القسم — كل حاجة زي برنامج المكتبة الحالي.</span></div>`;
  }
  return pageHead(s.name, 'القسم اللي إنت مسؤول عنه — البيانات والجداول بتاعته.', '') + body;
}

/* ============ تسجيل الدخول ============ */
function pageLogin() {
  const list = Object.values(USERS).map(u => `<button class="demo-btn" data-login="${u.id}">
      <span class="av">${esc(u.initial)}</span>
      <span><b>${esc(u.name)}</b><span>${esc(u.roleLabel)}</span></span>
      <span class="go"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" width="1em" height="1em" style="width:1em;height:1em;vertical-align:-0.14em" aria-hidden="true"><path d="M14 6l-5 6 5 6"/></svg></span>
    </button>`).join('');
  return `<div class="auth">
    <section class="auth-brand">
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
      <div class="auth-foot">نسخة أولية تجريبية — البيانات وهمية للعرض فقط</div>
    </section>
    <section class="auth-panel">
      <div class="auth-box">
        <h2>مرحبًا بعودتك</h2>
        <p class="sub">دخول واحد للبرنامج. اختار الحساب التجريبي اللي عايز تشوفه.</p>
        <div class="field"><label>اسم المستخدم</label><input value="yousri" readonly></div>
        <div class="field"><label>كلمة المرور</label><input type="password" value="demo1234" readonly></div>
        <button class="btn btn-primary btn-block" data-login="u1">تسجيل الدخول</button>
        <div class="demo-title">حسابات تجريبية — دوس على أي واحد</div>
        <div class="demo-list">${list}</div>
      </div>
    </section>
  </div>`;
}
