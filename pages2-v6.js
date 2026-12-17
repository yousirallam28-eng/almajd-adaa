/* نسخة ٢ — تعديلات نموذج الأدوار: المدير يبعت، الرئيس يبعت للمدير، تقارير المدير للرئيس */

function secSafe(k){ return SECTIONS[k] || {key:k, name:'—', icon:'', cls:''}; }
const ROUTES = [];
function mgrUser(){ return Object.values(USERS).find(x => x && x.role === 'manager') || {name:'—', id:null, roleLabel:'المدير'}; }
function presUser(){ return Object.values(USERS).find(x => x && x.role === 'president') || {name:'—', id:null}; }
function refreshRoutes(){
  if (typeof USERS !== 'object' || !USERS || typeof SECTION_ORDER === 'undefined') return;
  ROUTES.length = 0;
  SECTION_ORDER.forEach(k => {
    const s = SECTIONS[k]; if (!s) return;
    const h = USERS[s.head];
    if (!h || !h.id) return;
    ROUTES.push({value:k, label: (s.name || '') + ' — ' + (h.name || '—'), to: h.id, sec: k});
  });
  const mg = mgrUser();
  if (mg.id) ROUTES.push({value:'manager', label:'المدير — ' + mg.name, to: mg.id, sec:null});
}
refreshRoutes();

pageSend = function (u, preselect) {
  const sel = preselect || (u.role === 'manager' ? 'cleaning' : 'kitchen');
  if (!ROUTES.length) refreshRoutes();
  const route = ROUTES.find(r => r.value === sel) || ROUTES[0];
  if (!route) return pageHead('إرسال مهمة', 'مفيش مستلم متاح لسه.') + '<div class="card"><div class="card-pad"><div class="tiny muted">لسه مفيش مسؤولين متسجلين في الأقسام — أول ما يتضافوا هيظهروا هنا كوجهة للإرسال.</div></div></div>';
  const opts = ROUTES.map(r => `<option value="${r.value}" ${r.value === sel ? 'selected' : ''}>${esc(r.label)}</option>`).join('');
  const rcv = USERS[route.to] || {name:'—', roleLabel:''};
  return pageHead('إرسال مهمة', 'اختار المستلم — مسؤول قسم أو المدير. المهمة بتوصل للمستلم لوحده.')
  + `<div class="grid-2" style="align-items:start">
    <div class="card">
      <div class="card-head"><h3>بيانات المهمة</h3><span class="hint">نسخة تجريبية</span></div>
      <div class="card-pad">
        <div class="form-grid">
          <div class="field full"><label>المستلم</label><select id="send-section">${opts}</select></div>
          <div class="field full"><label>عنوان المهمة</label><input id="send-title" placeholder="مثال: تجهيز وجبة الفطور لأسبوع الامتحانات"></div>
          <div class="field full"><label>التفاصيل</label><textarea id="send-details" placeholder="اكتب المطلوب بالتفصيل، وأي موعد أو شرط مهم"></textarea></div>
          <div class="field"><label>آخر ميعاد للتسليم</label><input id="send-due" type="date" value="2026-12-20"></div>
          <div class="field"><label>الأولوية</label><select id="send-priority"><option>عادية</option><option>مهمة</option><option>عاجلة</option></select></div>
          <div class="field full"><label>مدة التنفيذ <span class="hint">— مقترحة، وتقدر تغيّرها</span></label>
            <div class="chips" id="send-duration">${[[1,'يوم'],[2,'يومين'],[3,'٣ أيام'],[7,'أسبوع'],[14,'أسبوعين'],[28,'٤ أسابيع']].map(([d,l]) => `<button type="button" class="chip" data-dur="${d}">${l}</button>`).join('')}</div></div>
          <div class="field full"><label>التكرار</label>
            <div class="chips" id="send-repeat">${[['none','بدون'],['daily','يومي'],['weekly','أسبوعي']].map(([k,l]) => `<button type="button" class="chip ${k === 'none' ? 'on' : ''}" data-rep="${k}">${l}</button>`).join('')}</div></div>
          <div class="field full"><div class="tiny muted" id="send-suggest">اكتب عنوان المهمة وأنا أقترح المدة وعدد الأهداف.</div></div>
        </div>
        <div class="route-box" style="margin:6px 0 14px">
          <span class="av">${esc(initials(rcv.name))}</span>
          <div><div style="font-weight:600">هتوصل لـ ${esc(rcv.name)}</div>
            <div class="tiny muted">${route.sec ? esc(rcv.roleLabel) + ' — المسؤول الوحيد عن ' + esc(SECTIONS[route.sec].name) : 'المدير — يستلم مهام من الرئيس ومن مسؤولي الأقسام'}</div></div>
        </div>
        <button class="btn btn-primary btn-block" data-save="task">إرسال المهمة</button>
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
          <div class="section-row">
            <span class="sec-ico" style="background:#eee9f7;color:#5b4699"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" width="1em" height="1em" style="width:1em;height:1em;vertical-align:-0.14em" aria-hidden="true"><path d="M3 20h18"/><path d="M5 20V10l7-5 7 5v10"/><path d="M9 20v-6h6v6"/></svg></span>
            <div style="flex:1"><div style="font-weight:600;font-size:13px">${esc(mgrUser().name)}</div>
              <div class="tiny muted">المدير — بيستلم من الرئيس وبيبعت تقارير له</div></div>
            <span class="pill soft">${TASKS.filter(t => t.to === (Object.values(USERS).find(x => x.role === 'manager') || {}).id && t.status !== 'done').length} مفتوحة</span>
          </div>
        </div>
      </div>
      <div class="note-box" style="margin-top:14px"><span class="i"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" width="1em" height="1em" style="width:1em;height:1em;vertical-align:-0.14em" aria-hidden="true"><path d="M4 7h3.5l9 10H20"/><path d="M4 17h3.5l9-10H20"/><path d="M17.5 4.5L20 7l-2.5 2.5"/><path d="M17.5 14.5L20 17l-2.5 2.5"/></svg></span>
        <span>الرئيس والمدير بيبعتوا مهام. مسؤول القسم بيستلم ومش بيوزّع — التوزيع الداخلي على أفراد القسم لسه مش مفعّل، والشكل جاهز يضيفه من غير ما يتغير باقي البرنامج.</span></div>
    </div>
  </div>`;
};

pageMyTasks = function (u) {
  const mine = TASKS.filter(t => t.to === u.id).slice().reverse();
  const open = mine.filter(t => t.status !== 'done');
  const label = u.section ? SECTIONS[u.section].name : 'مهام إدارية';
  return pageHead('مهامي', 'المهام اللي وصلتلك. مفيش حد تاني بيشوفها غير المدير.',
      `<span class="chip on">${open.length} مفتوحة</span><span class="chip">${mine.length - open.length} خلصت</span>`)
  + `<div class="card"><div class="card-head"><h3>${esc(u.roleLabel)}</h3><span class="hint">${esc(label)}</span></div>
      <div class="task-list">${mine.map(t => `<div class="task-item">
        <span class="box ${t.status === 'done' ? 'done' : ''}">${t.status === 'done' ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" width="1em" height="1em" style="width:1em;height:1em;vertical-align:-0.14em" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 6.5"/></svg>' : ''}</span>
        <div class="body">
          <div class="task-title">${esc(t.title)}</div>
          <div class="task-meta"><span>${esc(t.desc)}</span></div>
          <div class="task-meta" style="margin-top:6px">
            <span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" width="1em" height="1em" style="width:1em;height:1em;vertical-align:-0.14em" aria-hidden="true"><rect x="4" y="5" width="16" height="16" rx="2"/><path d="M8 3v4M16 3v4M4 10h16"/></svg> التسليم: ${esc(t.due)}</span>
            <span>من: ${esc(USERS[t.from].name)}</span>
            ${t.executor ? `<span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" width="1em" height="1em" style="width:1em;height:1em;vertical-align:-0.14em" aria-hidden="true"><circle cx="12" cy="8" r="3.4"/><path d="M5 20c0-3.4 3-6 7-6s7 2.6 7 6"/></svg> ${esc(t.executor)}</span>` : ''}
          </div>
        </div>
        <div class="side">${pill(t.status)}
          ${t.status !== 'done' ? `<button class="btn btn-ghost btn-sm" data-task="${t.id}" data-state="${t.status === 'new' ? 'doing' : 'done'}">${t.status === 'new' ? 'ابدأ' : 'علّم كخلصت'}</button>` : ''}
        </div></div>`).join('')}</div></div>
    <div class="note-box" style="margin-top:14px"><span class="i"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" width="1em" height="1em" style="width:1em;height:1em;vertical-align:-0.14em" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8.5 11V8a3.5 3.5 0 0 1 7 0v3"/></svg></span>
      <span>مسؤول تاني مش شايف المهمة دي، والمدير بس هو اللي بيشوف كل المهام في المعهد.</span></div>`;
};

/* ===== تقارير المدير للرئيس ===== */
function reportSections(rep) {
  return (rep.sections || []).map(k => { const s = secSafe(k); return `<span class="pill soft">${s.icon} ${esc(s.name)}</span>`; }).join(' ');
}

function pageReportNew(u) {
  return pageHead('تقرير جديد للرئيس', 'اختار القسم أو الأقسام، اطلع الإكسل، اكتب ملاحظتك، وابعت التقرير للرئيس — كل حاجة جوه تقرير واحد.')
  + `<div class="grid-2" style="align-items:start">
    <div class="card">
      <div class="card-head"><h3>محتوى التقرير</h3><span class="hint">نسخة تجريبية</span></div>
      <div class="card-pad">
        <div class="field"><label>عنوان التقرير</label><input id="rep-title" value="تقرير الأقسام — ديسمبر ٢٠٢٦"></div>
        <div class="field"><label>الأقسام</label>
          <div class="chips">${SECTION_ORDER.map((k,i) => `<button type="button" class="chip ${i === 0 ? 'on' : ''}" data-secchip="${k}">${secSafe(k).icon} ${esc(secSafe(k).name)}</button>`).join('')}</div>
        </div>
        <div class="field"><label>ملاحظة المدير</label>
          <textarea id="rep-note" placeholder="اكتب اللي الرئيس لازم يعرفه: الأرقام المهمة، المخاطر، والقرار المطلوب."></textarea></div>
        <div class="field"><label>ملف الإكسل</label>
          <div class="route-box" style="background:#f7f9f5;border-color:#d5e0d7">
            <span class="av" style="background:#1c7a52"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" width="1em" height="1em" style="width:1em;height:1em;vertical-align:-0.14em" aria-hidden="true"><path d="M4 20h16"/><rect x="6" y="11" width="3" height="6" rx="1"/><rect x="11" y="7" width="3" height="10" rx="1"/><rect x="16" y="13" width="3" height="4" rx="1"/></svg></span>
            <div style="flex:1"><div style="font-weight:600">تقرير-المطبخ-ديسمبر-2026.xlsx</div>
              <div class="tiny muted">مرفق — بيتفتح من جوه التقرير عند الرئيس</div></div>
            <button class="btn btn-ghost btn-sm" data-export="kitchen">تصدير</button>
          </div>
        </div>
        <input type="file" id="rep-file" accept=".csv,.xlsx" style="margin:8px 0"><button class="btn btn-primary btn-block" style="margin-top:6px" data-save="report">إرسال التقرير للرئيس</button>
      </div>
    </div>
    <div class="card">
      <div class="card-head"><h3>معاينة التقرير</h3><span class="hint">زي ما الرئيس هيشوفه</span></div>
      <div class="card-pad">
        <div style="font-size:15px;font-weight:700">تقرير الأقسام — ديسمبر ٢٠٢٦</div>
        <div class="tiny muted" style="margin:3px 0 12px">من: ${esc(mgrUser().name)} · إلى: ${esc(presUser().name)} · ${TODAY}</div>
        <div class="chips" style="margin-bottom:12px" id="pv-secs">${reportSections({sections:['kitchen']})}</div>
        <div class="kv"><span class="muted">عدد عمال المطبخ</span><b>${(STATS.kitchen || {}).total || 0}</b></div>
        <div class="kv"><span class="muted">إنذارات مفتوحة</span><b>${(STATS.kitchen || {}).warnings || 0}</b></div>
        <div class="kv"><span class="muted">متوسط النظافة</span><b>${(STATS.cleaning || {}).avg || 0}/10</b></div>
        <div class="note-box" style="margin-top:12px"><span class="i"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" width="1em" height="1em" style="width:1em;height:1em;vertical-align:-0.14em" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16v4Z"/><path d="M14 6l4 4"/></svg></span>
          <span>ملاحظة المدير: المخزون ناقص في ٣ أصناف، وطلب الشراء PR-118 مستني موافقة.</span></div>
        <div class="tiny muted" style="margin-top:10px"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" width="1em" height="1em" style="width:1em;height:1em;vertical-align:-0.14em" aria-hidden="true"><path d="M9 12l6-6a3 3 0 0 1 4.2 4.2l-8 8a4.6 4.6 0 0 1-6.5-6.5l7-7"/></svg> تقرير-المطبخ-ديسمبر-2026.xlsx</div>
      </div>
    </div>
  </div>`;
}

function pageReportsOut(u) {
  const rows = REPORTS.map(r => `<div class="card" style="margin-bottom:12px">
    <div class="card-pad">
      <div style="display:flex;justify-content:space-between;gap:14px;align-items:flex-start">
        <div><div style="font-weight:700;font-size:14px">${esc(r.title)}</div>
          <div class="tiny muted" style="margin-top:2px">${esc(r.period)} · اتبعت ${esc(r.created)}</div></div>
        <span class="pill ${r.status === 'مقروء' ? 'done' : 'new'}">${esc(r.status)}</span>
      </div>
      <div class="chips" style="margin:10px 0">${reportSections(r)}</div>
      <div class="tiny muted"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" width="1em" height="1em" style="width:1em;height:1em;vertical-align:-0.14em" aria-hidden="true"><path d="M9 12l6-6a3 3 0 0 1 4.2 4.2l-8 8a4.6 4.6 0 0 1-6.5-6.5l7-7"/></svg> ${esc(r.file)}</div>
      <button class="btn btn-ghost btn-sm" style="margin-top:10px" data-report="${r.id}">فتح التقرير</button>
    </div></div>`).join('');
  return pageHead('التقارير المرسلة للرئيس', 'كل تقرير فيه: الأقسام، الأرقام، ملاحظتك، وملف الإكسل.', '')
    + rows;
}

function pageReportsInbox(u) {
  if (!REPORTS.length) {
    return pageHead('التقارير الواردة', 'تقارير المدير. كل تقرير جواه الأقسام والأرقام وملاحظة المدير وملف الإكسل.',
      '<span class="badge-demo">0 تقارير</span>')
      + '<div class="card"><div class="card-pad" style="text-align:center;padding:26px 14px">'
      + '<div style="font-size:14px;font-weight:600;margin-bottom:6px">مفيش تقارير واردة لسه</div>'
      + '<div class="tiny muted">أول ما المدير يبعت تقرير هيظهر هنا: أرقام الأقسام، ملاحظته، وملف الإكسل.</div>'
      + '</div></div>';
  }
  const cards = REPORTS.map(r => `<div class="card" style="margin-bottom:12px">
    <div class="card-pad">
      <div style="display:flex;justify-content:space-between;gap:14px;align-items:flex-start">
        <div><div style="font-weight:700;font-size:14px">${esc(r.title)}</div>
          <div class="tiny muted" style="margin-top:2px">من ${esc((USERS[r.from] || {name:'—'}).name)} · ${esc(r.created)}</div></div>
        <span class="pill ${r.status === 'مقروء' ? 'done' : 'gold'}">${esc(r.status)}</span>
      </div>
      <div class="chips" style="margin:10px 0">${reportSections(r)}</div>
      <div class="tiny muted"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" width="1em" height="1em" style="width:1em;height:1em;vertical-align:-0.14em" aria-hidden="true"><path d="M9 12l6-6a3 3 0 0 1 4.2 4.2l-8 8a4.6 4.6 0 0 1-6.5-6.5l7-7"/></svg> ${esc(r.file)}</div>
      <div style="display:flex;gap:8px;margin-top:10px">
        <button class="btn btn-ghost btn-sm" data-report="${r.id}">فتح التقرير</button>
      </div>
    </div></div>`).join('');
  return pageHead('التقارير الواردة', 'تقارير المدير. كل تقرير جواه الأقسام والأرقام وملاحظة المدير وملف الإكسل.',
      `<span class="badge-demo">${REPORTS.length} تقارير</span>`)
    + `<div class="grid-2" style="align-items:start"><div>${cards}</div>
      <div class="card"><div class="card-head"><h3>ملخص آخر تقرير</h3><span class="hint">${esc(REPORTS[0].created)}</span></div>
        <div class="card-pad">
          <div class="kv"><span class="muted">القسم</span><b>${esc(SECTIONS.kitchen.name)}</b></div>
          <div class="kv"><span class="muted">عدد عمال المطبخ</span><b>${(STATS.kitchen || {}).total || 0}</b></div>
          <div class="kv"><span class="muted">إنذارات مفتوحة</span><b>${(STATS.kitchen || {}).warnings || 0}</b></div>
          <div class="kv"><span class="muted">عدد عمال النظافة</span><b>${(STATS.cleaning || {}).total || 0}</b></div>
          <div class="note-box" style="margin-top:12px"><span class="i"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" width="1em" height="1em" style="width:1em;height:1em;vertical-align:-0.14em" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16v4Z"/><path d="M14 6l4 4"/></svg></span><span>${esc(REPORTS[0].note.slice(0, 120))}…</span></div>
          <button class="btn btn-primary btn-sm" style="margin-top:12px" data-report="${REPORTS[0].id}">فتح التقرير كامل</button>
        </div></div></div>`;
}

function pageReportView(u, id) {
  const r = REPORTS.find(x => x.id === id) || REPORTS[0];
  if (!r) {
    return pageHead('تقرير', 'مفيش تقرير مفتوح.')
      + '<div class="card"><div class="card-pad" style="text-align:center;padding:26px 14px">'
      + '<div style="font-size:14px;font-weight:600;margin-bottom:6px">مفيش تقرير لسه</div>'
      + '<div class="tiny muted">اختار تقرير من «التقارير الواردة».</div></div></div>';
  }
  const numbers = (r.sections || []).map(k => {
    const m = sectionMetrics(k);
    const SK = SECTIONS[k] || {cls:'', icon:'', name:'—'};
    return `<div class="card" style="margin-bottom:12px"><div class="card-head">
        <div style="display:flex;align-items:center;gap:9px"><span class="sec-ico ${SK.cls}" style="width:30px;height:30px;font-size:14px">${SK.icon}</span><h3>${esc(SK.name)}</h3></div>
        <span class="hint">أرقام ${esc(r.period)}</span></div>
      <div class="card-pad">
        ${m.map(x => `<div class="kv"><span class="muted">${esc(x.label)}</span><b>${esc(x.value)}</b></div>`).join('')}
      </div></div>`;
  }).join('');
  return pageHead(r.title, 'تقرير من المدير — الأقسام والأرقام والملاحظة وملف الإكسل في مكان واحد.',
      `<button class="btn btn-ghost btn-sm" data-go="${u.role === 'president' ? 'inbox' : 'outbox'}">رجوع للتقارير</button>`)
  + `<div class="grid-2" style="align-items:start">
    <div>
      ${numbers}
      <div class="card"><div class="card-head"><h3>ملاحظة المدير</h3><span class="hint">${esc((USERS[r.from] || {name:'—'}).name)}</span></div>
        <div class="card-pad"><div class="note-box"><span class="i"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" width="1em" height="1em" style="width:1em;height:1em;vertical-align:-0.14em" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16v4Z"/><path d="M14 6l4 4"/></svg></span><span>${esc(r.note)}</span></div></div></div>
    </div>
    <div class="card" style="position:sticky;top:86px">
      <div class="card-head"><h3>تفاصيل التقرير</h3></div>
      <div class="card-pad">
        <div class="kv"><span class="muted">من</span><b>${esc((USERS[r.from] || {name:'—'}).name)} — المدير</b></div>
        <div class="kv"><span class="muted">إلى</span><b>${esc((USERS[r.to] || {name:'—'}).name)} — الرئيس</b></div>
        <div class="kv"><span class="muted">الفترة</span><b>${esc(r.period)}</b></div>
        <div class="kv"><span class="muted">تاريخ الإرسال</span><b>${esc(r.created)}</b></div>
        <div class="kv"><span class="muted">الأقسام</span><b>${r.sections.length}</b></div>
        <div class="route-box" style="margin-top:12px;background:#f7f9f5;border-color:#d5e0d7">
          <span class="av" style="background:#1c7a52"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" width="1em" height="1em" style="width:1em;height:1em;vertical-align:-0.14em" aria-hidden="true"><path d="M4 20h16"/><rect x="6" y="11" width="3" height="6" rx="1"/><rect x="11" y="7" width="3" height="10" rx="1"/><rect x="16" y="13" width="3" height="4" rx="1"/></svg></span>
          <div style="flex:1"><div style="font-weight:600;font-size:12px">${esc(r.file)}</div>
            <div class="tiny muted">إكسل مرفق — بيانات القسم</div></div>
          <button class="btn btn-ghost btn-sm" data-export="${r.sections[0]}">تحميل</button>
        </div>
        <button class="btn btn-primary btn-block" style="margin-top:14px" data-toast="اتعلم التقرير كمقروء (تجريبي)">علّم كمقروء</button>
        <button class="btn btn-ghost btn-block" style="margin-top:8px" data-toast="الرد على المدير (تجريبي)">رد على المدير</button>
      </div></div>
  </div>`;
}

/* اقتراح المدة وعدد الأهداف + شرائح المدة والتكرار في نموذج الإرسال */
(function(){
  const DUR = [[1,'يوم'],[2,'يومين'],[3,'٣ أيام'],[7,'أسبوع'],[14,'أسبوعين'],[28,'٤ أسابيع']];
  const label = d => (DUR.find(x => x[0] === Number(d)) || [0,'—'])[1];
  function suggest(title){
    const t = (title || '').trim();
    if (!t) return 3;
    if (/عاجل|فور|النهاردة|حالا/.test(t)) return 1;
    if (/امتحان|أسبوع|اسبوع/.test(t)) return 7;
    if (/جرد|شهر|موسم/.test(t)) return 28;
    if (/تقرير|مراجعة/.test(t)) return 14;
    return 3;
  }
  function paint(){
    const box = document.getElementById('send-duration');
    if (!box) return;
    const titleEl = document.getElementById('send-title');
    const sug = suggest(titleEl && titleEl.value);
    if (!box.dataset.touched) {
      [...box.querySelectorAll('[data-dur]')].forEach(c => c.classList.toggle('on', Number(c.dataset.dur) === sug));
    }
    const sel = [...box.querySelectorAll('[data-dur]')].find(c => c.classList.contains('on'));
    const days = sel ? Number(sel.dataset.dur) : sug;
    const goals = Math.max(1, Math.round(days / 7));
    const s = document.getElementById('send-suggest');
    if (s) s.textContent = 'المدة المقترحة: ' + label(days) + ' · التقسيم المقترح: ' + goals + (goals === 1 ? ' هدف' : ' أهداف') + ' (هدف كل أسبوع تقريبًا)';
  }
  document.addEventListener('click', e => {
    const d = e.target.closest('[data-dur]');
    if (d) { const box = document.getElementById('send-duration'); box.dataset.touched = '1';
      [...box.querySelectorAll('[data-dur]')].forEach(c => c.classList.toggle('on', c === d)); paint(); e.preventDefault(); return; }
    const r = e.target.closest('[data-rep]');
    if (r) { const box = document.getElementById('send-repeat');
      [...box.querySelectorAll('[data-rep]')].forEach(c => c.classList.toggle('on', c === r)); e.preventDefault(); }
  });
  document.addEventListener('input', e => { if (e.target && e.target.id === 'send-title') paint(); });
  setInterval(paint, 700);
})();
