/* ===== المكتبة: الشيخ → الكتاب → الشروح والدروس =====
   نفس بيانات البرنامج (sheikhs / books / lessons)، بشاشة تفاصيل للكتاب:
   «تم + مين أنجزه» و«ملاحظات الكتاب» و«شروح على الكتاب» و«الدروس» (تم + ملاحظات + مراجع).
*/
(function(){
  let view = {level: 'home', sheikhId: null, bookId: null};
  let LESSONS = {};      // bookId -> [lessons]
  let BOOKS = [];        // كل الكتب (بما فيها الشروح) من قاعدة البيانات
  let loaded = false, loading = false, tried = false;

  const esc2 = s => (typeof esc === 'function' ? esc(s) : String(s == null ? '' : s));
  const canEdit = u => !!u && (u.role === 'president' || u.role === 'manager' || u.section === 'library');

  async function loadAllLib(force){
    if (loading) return;
    if (!force && (loaded || tried)) return;
    loading = true; tried = true;
    try {
      const b = await sb.from('books').select('*').order('created_at');
      if (b && b.data) BOOKS = b.data;
      const l = await sb.from('lessons').select('*').order('ord');
      if (l && l.data) {
        LESSONS = {};
        l.data.forEach(x => { (LESSONS[x.book_id] = LESSONS[x.book_id] || []).push(x); });
      }
      loaded = true;
    } catch(e) {}
    loading = false;
    try { window.render(); } catch(e) {}
  }

  const booksOfSheikh = id => BOOKS.filter(b => b.sheikh_id === id && !b.parent_id);
  const subsOf = id => BOOKS.filter(b => b.parent_id === id);
  const lessonsOf = id => LESSONS[id] || [];
  function prog(bookId){
    const ls = lessonsOf(bookId);
    const done = ls.filter(l => l.done).length;
    return {total: ls.length, done, pct: ls.length ? Math.round(done / ls.length * 100) : (BOOKS.find(b => b.id === bookId) || {}).done ? 100 : 0};
  }

  function crumb(parts){
    return `<div class="tiny muted" style="margin-bottom:10px">${parts.map((p, i) =>
      i === parts.length - 1 ? `<b>${esc2(p.label)}</b>` : `<a href="#" data-lib-go="${p.go}">${esc2(p.label)}</a><span> / </span>`).join('')}</div>`;
  }

  function sheikhCard(s){
    const bs = booksOfSheikh(s.id);
    const total = bs.reduce((a, b) => a + prog(b.id).total, 0);
    const done = bs.reduce((a, b) => a + prog(b.id).done, 0);
    const pct = total ? Math.round(done / total * 100) : 0;
    return `<div class="card" style="margin-bottom:12px;cursor:pointer" data-lib-sheikh="${s.id}">
      <div class="card-head">
        <div style="display:flex;align-items:center;gap:9px">
          <span class="sec-ico" style="width:30px;height:30px;font-size:13px;background:var(--gold-soft);color:#8a6a25">${esc2((typeof initials === 'function' ? initials(s.name) : '•'))}</span>
          <div><h3 style="font-size:13px;margin:0">${esc2(s.name)}</h3><div class="tiny muted">${esc2(s.subject || '—')}</div></div>
        </div>
        <span class="pill ${pct === 100 && total ? 'done' : 'soft'}">${done} / ${total} درس</span>
      </div>
      <div class="card-pad" style="padding-top:6px">
        <div class="progress ${pct === 0 ? 'zero' : ''}"><i style="width:${pct}%"></i></div>
        <div class="tiny muted" style="margin-top:6px">${bs.length} كتاب · ${pct}٪ من المنهج</div>
      </div></div>`;
  }

  function bookRow(b){
    const p = prog(b.id);
    const subs = subsOf(b.id).length;
    return `<div class="section-row" style="cursor:pointer" data-lib-book="${b.id}">
      <span class="sec-ico" style="width:30px;height:30px;font-size:13px;background:var(--gold-soft);color:#8a6a25">📗</span>
      <div style="flex:1;min-width:0">
        <div style="font-weight:600;font-size:12.5px">${esc2(b.title)}</div>
        <div class="tiny muted">${p.done} / ${p.total} درس${subs ? ' · ' + subs + ' شرح' : ''}${b.done_by ? ' · تم بواسطة ' + esc2(b.done_by) : ''}</div>
      </div>
      <span class="pill ${b.done ? 'done' : (p.pct ? 'doing' : 'soft')}">${b.done ? 'تم' : (p.pct ? p.pct + '٪' : 'لسه')}</span>
    </div>`;
  }

  function lessonRow(u, l){
    const edit = canEdit(u);
    return `<div class="section-row" style="align-items:flex-start">
      <span class="box ${l.done ? 'done' : ''}" ${edit ? `data-lib-lesson-toggle="${l.id}" style="cursor:pointer"` : ''}>${l.done ? '✓' : ''}</span>
      <div style="flex:1;min-width:0">
        <div style="font-weight:600;font-size:12.5px">${esc2(l.title)}</div>
        ${edit
          ? `<input class="input" style="margin-top:6px;font-size:12px" placeholder="ملاحظات الدرس…" value="${esc2(l.notes || '')}" data-lib-lesson-notes="${l.id}">
             <input class="input" style="margin-top:6px;font-size:12px" placeholder="المراجع…" value="${esc2(l.reviewer || '')}" data-lib-lesson-rev="${l.id}">`
          : `${l.notes ? `<div class="tiny muted" style="margin-top:2px">${esc2(l.notes)}</div>` : ''}
             ${l.reviewer ? `<div class="tiny muted">المراجع: ${esc2(l.reviewer)}</div>` : ''}`}
      </div>
    </div>`;
  }

  function homeView(u){
    const total = BOOKS.filter(b => !b.parent_id).length;
    const allLessons = Object.values(LESSONS).flat();
    const doneL = allLessons.filter(l => l.done).length;
    return pageHead('مكتبة الشيوخ والكتب', 'الشيخ → الكتاب → الشروح والدروس، بعلامة «تم» وملاحظات لكل كتاب ودرس.',
      canEdit(u) ? `<button class="btn btn-primary" data-save="sheikh">+ شيخ</button>` : '')
    + `<div class="grid-4">
        ${statCard('شيوخ', SHEIKHS.length, 'مسجلين', '👤')}
        ${statCard('كتب', total, 'تحت الشيوخ', '📗', 'gold')}
        ${statCard('دروس', allLessons.length, 'إجمالي', '📖')}
        ${statCard('دروس خلصت', doneL, (allLessons.length ? Math.round(doneL / allLessons.length * 100) : 0) + '٪ من المنهج', '✅', 'amber')}
      </div>
      <div style="margin-top:16px">
        ${SHEIKHS.length ? SHEIKHS.map(s => sheikhCard(s)).join('') : '<div class="card"><div class="card-pad" style="text-align:center;padding:26px 14px"><div style="font-size:14px;font-weight:600;margin-bottom:6px">مفيش شيوخ لسه</div><div class="tiny muted">أول ما تضيف شيخ، هتقدر تضيف كتبه ودروسه.</div></div></div>'}
      </div>`;
  }

  function sheikhView(u, s){
    const bs = booksOfSheikh(s.id);
    return pageHead(s.name, s.subject || 'كتب الشيخ وشروحها.')
    + crumb([{label: 'الشيوخ', go: 'home'}, {label: s.name}])
    + `<div class="card"><div class="card-head"><h3>كتب ${esc2(s.name)}</h3>
        ${canEdit(u) ? `<button class="btn btn-ghost btn-sm" data-save="book" data-sheikh="${s.id}">+ كتاب</button>` : ''}</div>
        <div class="card-pad" style="padding-top:6px">
          ${bs.length ? bs.map(bookRow).join('') : '<div class="tiny muted" style="padding:8px 0">مفيش كتب لسه — أضف أول كتاب.</div>'}
        </div></div>
      ${s.notes ? `<div class="note-box" style="margin-top:12px"><span class="i">📝</span><span>${esc2(s.notes)}</span></div>` : ''}`;
  }

  function bookView(u, b, s){
    const edit = canEdit(u);
    const p = prog(b.id);
    const subs = subsOf(b.id);
    const ls = lessonsOf(b.id);
    return pageHead(b.title, 'تم وملاحظات الكتاب، والشروح اللي عليه، ودروسه.')
    + crumb([{label: 'الشيوخ', go: 'home'}, {label: s.name, go: 'sheikh:' + s.id}, {label: b.title}])
    + `<div class="grid-2" style="align-items:start">
      <div>
        <div class="card"><div class="card-head"><h3>ملاحظات الكتاب</h3>
            <span class="pill ${b.done ? 'done' : 'soft'}">${b.done ? 'تم' : 'لسه'}</span></div>
          <div class="card-pad">
            ${edit ? `
              <div class="chips" style="margin-bottom:8px">
                <button class="chip ${b.done ? 'on' : ''}" data-lib-book-done="${b.id}" data-val="1">تم</button>
                <button class="chip ${!b.done ? 'on' : ''}" data-lib-book-done="${b.id}" data-val="0">لسه</button>
              </div>
              <div class="field"><label>مين أنجزه</label><input class="input" id="lib-doneby" value="${esc2(b.done_by || '')}" placeholder="اسم اللي خلّص الكتاب"></div>
              <div class="field"><label>الملاحظات</label><textarea class="input" id="lib-note" rows="3" placeholder="اكتب ملاحظات الكتاب هنا…">${esc2(b.note || '')}</textarea></div>
              <button class="btn btn-primary btn-sm" data-lib-book-save="${b.id}">حفظ</button>`
            : `${b.done_by ? `<div class="kv"><span class="muted">مين أنجزه</span><b>${esc2(b.done_by)}</b></div>` : ''}
               ${b.note ? `<p class="tiny" style="margin:8px 0 0">${esc2(b.note)}</p>` : '<div class="tiny muted">مفيش ملاحظات على الكتاب.</div>'}`}
          </div></div>
        <div class="card" style="margin-top:14px"><div class="card-head"><h3>شروح على الكتاب</h3>
            ${edit ? `<button class="btn btn-ghost btn-sm" data-lib-addsub="${b.id}">＋ شرح جديد</button>` : ''}</div>
          <div class="card-pad" style="padding-top:6px">
            ${subs.length ? subs.map(bookRow).join('') : '<div class="tiny muted" style="padding:8px 0">مفيش شروح على الكتاب ده.</div>'}
          </div></div>
      </div>
      <div class="card"><div class="card-head"><h3>دروس الكتاب</h3>
          <span class="hint">${p.done} من ${p.total}</span></div>
        <div class="card-pad" style="padding-top:6px">
          <div class="progress ${p.pct === 0 ? 'zero' : ''}" style="margin-bottom:10px"><i style="width:${p.pct}%"></i></div>
          ${ls.length ? ls.map(l => lessonRow(u, l)).join('') : '<div class="tiny muted" style="padding:8px 0">مفيش دروس لسه.</div>'}
          ${edit ? `<button class="btn btn-ghost btn-sm" style="margin-top:10px" data-lib-addlesson="${b.id}">+ درس</button>` : ''}
        </div></div>
    </div>`;
  }

  window.libraryPage = function(u){
    if (!tried) loadAllLib();
    if (view.level === 'book') {
      const b = BOOKS.find(x => x.id === view.bookId);
      const s = SHEIKHS.find(x => x.id === (b && b.sheikh_id)) || SHEIKHS.find(x => x.id === view.sheikhId) || {name: '—'};
      if (b) return bookView(u, b, s);
      view = {level: 'home'};
    }
    if (view.level === 'sheikh') {
      const s = SHEIKHS.find(x => x.id === view.sheikhId);
      if (s) return sheikhView(u, s);
      view = {level: 'home'};
    }
    return homeView(u);
  };

  async function saveBook(id, patch){
    const res = await sb.from('books').update(patch).eq('id', id).select();
    if (res && res.error) { toastErr(res.error); return false; }
    if (res && res.data && res.data[0]) {
      const i = BOOKS.findIndex(b => b.id === id);
      if (i >= 0) BOOKS[i] = res.data[0];
    }
    return true;
  }

  /* أي إضافة كتاب/شيخ بتحصل من الهاندلر المشترك في البرنامج → نعيد تحميل كتب المكتبة بعدها */
  if (typeof window.refresh === 'function' && !window.__libRefreshWrapped) {
    const origRefresh = window.refresh;
    window.refresh = async function(){
      const r = await origRefresh.apply(this, arguments);
      try { await loadAllLib(true); } catch(e) {}
      return r;
    };
    window.__libRefreshWrapped = true;
  }

  document.addEventListener('click', async e => {
    const go = e.target.closest('[data-lib-go]');
    if (go) { e.preventDefault(); const g = go.getAttribute('data-lib-go');
      view = g === 'home' ? {level: 'home'} : {level: 'sheikh', sheikhId: g.split(':')[1]};
      render(); return; }
    const sh = e.target.closest('[data-lib-sheikh]');
    if (sh) { e.preventDefault(); view = {level: 'sheikh', sheikhId: sh.getAttribute('data-lib-sheikh')}; render(); return; }
    const bk = e.target.closest('[data-lib-book]');
    if (bk) { e.preventDefault(); view = {level: 'book', bookId: bk.getAttribute('data-lib-book')}; loadAllLib(); render(); return; }
    const dn = e.target.closest('[data-lib-book-done]');
    if (dn) { e.preventDefault();
      const id = dn.getAttribute('data-lib-book-done'), val = dn.getAttribute('data-val') === '1';
      /* نحفظ الملاحظات والاسم المكتوبين مع تغيير «تم»، عشان الرسم ما يضيّعهمش */
      const noteEl = document.getElementById('lib-note');
      const byEl = document.getElementById('lib-doneby');
      const patch = {done: val};
      if (noteEl) patch.note = noteEl.value;
      if (byEl) patch.done_by = byEl.value || null;
      if (await saveBook(id, patch)) { showToast(val ? 'اتعلّم تم' : 'رجع لسه'); render(); }
      return; }
    const sv = e.target.closest('[data-lib-book-save]');
    if (sv) { e.preventDefault();
      const id = sv.getAttribute('data-lib-book-save');
      const note = (document.getElementById('lib-note') || {}).value || '';
      const by = (document.getElementById('lib-doneby') || {}).value || '';
      if (await saveBook(id, {note, done_by: by || null})) { showToast('اتحفظ'); render(); } return; }
    const sub = e.target.closest('[data-lib-addsub]');
    if (sub) { e.preventDefault();
      const parentId = sub.getAttribute('data-lib-addsub');
      const parent = BOOKS.find(b => b.id === parentId) || {};
      openModal('شرح جديد', [{id:'m-title', label:'عنوان الشرح'}, {id:'m-total', label:'عدد الدروس', value:'5'}], async () => {
        const title = (document.getElementById('m-title') || {}).value || '';
        if (!title.trim()) return;
        const total = Number((document.getElementById('m-total') || {}).value || 0);
        const ins = await sb.from('books').insert({sheikh_id: parent.sheikh_id, title: title.trim(), parent_id: parentId}).select();
        if (ins && ins.error) { toastErr(ins.error); return; }
        const nb = ins && ins.data && ins.data[0];
        if (nb && total > 0) {
          const rows = Array.from({length: total}, (_, i) => ({book_id: nb.id, title: 'درس ' + (i + 1), ord: i + 1, done: false}));
          await sb.from('lessons').insert(rows);
        }
        closeModal(); showToast('الشرح اتضاف'); await loadAllLib(true); render();
      });
      return; }
    const al = e.target.closest('[data-lib-addlesson]');
    if (al) { e.preventDefault();
      const bookId = al.getAttribute('data-lib-addlesson');
      openModal('درس جديد', [{id:'m-title', label:'عنوان الدرس'}], async () => {
        const title = (document.getElementById('m-title') || {}).value || '';
        if (!title.trim()) return;
        const ord = lessonsOf(bookId).length + 1;
        const ins = await sb.from('lessons').insert({book_id: bookId, title: title.trim(), ord, done: false}).select();
        if (ins && ins.error) { toastErr(ins.error); return; }
        closeModal(); showToast('الدرس اتضاف'); await loadAllLib(true); render();
      });
      return; }
    const tg = e.target.closest('[data-lib-lesson-toggle]');
    if (tg) { e.preventDefault();
      const id = tg.getAttribute('data-lib-lesson-toggle');
      const cur = Object.values(LESSONS).flat().find(l => l.id === id) || {};
      const res = await sb.from('lessons').update({done: !cur.done}).eq('id', id).select();
      if (res && res.error) { toastErr(res.error); return; }
      await loadAllLib(true); render(); return; }
  });

  document.addEventListener('change', async e => {
    const n = e.target.closest('[data-lib-lesson-notes]');
    const r = e.target.closest('[data-lib-lesson-rev]');
    const el = n || r;
    if (!el) return;
    const id = n ? n.getAttribute('data-lib-lesson-notes') : r.getAttribute('data-lib-lesson-rev');
    const patch = n ? {notes: n.value} : {reviewer: r.value};
    const res = await sb.from('lessons').update(patch).eq('id', id);
    if (res && res.error) { toastErr(res.error); return; }
    showToast('اتحفظ');
  });
})();
