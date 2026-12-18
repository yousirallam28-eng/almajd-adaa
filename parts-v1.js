/* ---------- أجزاء المهمة واعتماد الرئيس ---------- */
(function () {
  'use strict';

  var CACHE = {};        /* task_id -> [parts] */
  var LOADED = {};
  var DRAFT = [];        /* أجزاء في شاشة الإرسال */

  function me() { try { return (typeof ME !== 'undefined' && ME) ? ME : null; } catch (e) { return null; } }
  function isBoss() { var u = me(); return !!u && (u.role === 'president' || u.role === 'manager'); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c];
    });
  }
  function toast(t) { try { if (typeof showToast === 'function') showToast(t); } catch (e) {} }

  /* ---------- شاشة الإرسال: محرر الأجزاء ---------- */
  function mountSendEditor() {
    var btn = document.querySelector('[data-save="task"]');
    if (!btn) return;
    if (document.getElementById('partsBox')) return;
    var box = document.createElement('div');
    box.id = 'partsBox';
    box.style.cssText = 'margin:10px 0 14px;border:1px solid var(--line);border-radius:12px;padding:10px 12px;background:#fbfaf3';
    box.innerHTML =
      '<div style="font-weight:700;font-size:12.5px;margin-bottom:6px">أجزاء المهمة (اختياري)</div>' +
      '<div class="tiny muted" style="margin-bottom:8px">قسّم الشغل على أجزاء، والمسؤول هيعلم كل جزء خلص، وبعدها بتيجي لك للاعتماد.</div>' +
      '<div style="display:flex;gap:8px"><input id="partInput" placeholder="مثال: مراجعة خطة الحصة الأولى" style="flex:1;padding:8px 10px;border:1px solid var(--line);border-radius:9px;font:inherit">' +
      '<button class="btn btn-ghost btn-sm" id="partAdd" type="button">إضافة</button></div>' +
      '<div id="partList" style="margin-top:8px"></div>';
    btn.parentNode.insertBefore(box, btn);
    document.getElementById('partAdd').addEventListener('click', addDraft);
    document.getElementById('partInput').addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); addDraft(); } });
    renderDraft();
  }

  function addDraft() {
    var inp = document.getElementById('partInput');
    var v = (inp.value || '').trim();
    if (!v) return;
    DRAFT.push(v);
    inp.value = '';
    renderDraft();
  }

  function renderDraft() {
    var el = document.getElementById('partList');
    if (!el) return;
    el.innerHTML = DRAFT.length ? DRAFT.map(function (p, i) {
      return '<div class="kv" style="align-items:center;gap:8px;padding:4px 0">' +
        '<span class="tiny">' + (i + 1) + '. ' + esc(p) + '</span>' +
        '<button class="btn btn-ghost btn-sm" data-part-del="' + i + '" type="button">حذف</button></div>';
    }).join('') : '<div class="tiny muted">مفيش أجزاء — المهمة هتتبعت كجزء واحد.</div>';
  }

  document.addEventListener('click', function (e) {
    var d = e.target.closest && e.target.closest('[data-part-del]');
    if (d) { DRAFT.splice(Number(d.getAttribute('data-part-del')), 1); renderDraft(); }
  });

  /* اعتراض الإرسال لما يكون فيه أجزاء */
  document.addEventListener('click', function (e) {
    var btn = e.target.closest && e.target.closest('[data-save="task"]');
    if (!btn || !DRAFT.length) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    var u = me();
    if (!u) return;
    var val = function (id) { var el = document.getElementById(id); return el ? el.value.trim() : ''; };
    var route = (document.getElementById('send-section') || {}).value || 'kitchen';
    var title = val('send-title');
    if (!title) { toast('اكتب عنوان المهمة الأول'); return; }
    var sec = (typeof SECTIONS !== 'undefined') ? SECTIONS[route] : null;
    var assignee = sec ? sec.head : null;
    if (!assignee) { toast('مفيش مستلم متسجل للقسم ده'); return; }
    var durEl = document.querySelector('#send-duration .chip.on');
    var repEl = document.querySelector('#send-repeat .chip.on');
    btn.disabled = true;
    sb.from('tasks').insert({
      title: title, details: val('send-details'), section: route === 'manager' ? null : route,
      assignee_id: assignee, created_by: u.id, due_date: val('send-due') || null,
      priority: val('send-priority') || 'عادية', state: 'new',
      duration_days: durEl ? Number(durEl.dataset.dur) : null,
      repeat_freq: repEl ? repEl.dataset.rep : 'none'
    }).select().then(function (res) {
      btn.disabled = false;
      if (res.error) { toast('مش قادر أبعت المهمة: ' + res.error.message); return; }
      var task = res.data && res.data[0];
      var rows = DRAFT.map(function (p, i) { return { task_id: task.id, title: p, ord: i }; });
      Promise.resolve(sb.from('task_parts').insert(rows)).then(function (r2) {
        if (r2 && r2.error) toast('المهمة اتبعتت بس الأجزاء ما اتحفظتش: ' + r2.error.message);
        else toast('المهمة اتبعتت لـ ' + (typeof USERS !== 'undefined' && USERS[assignee] ? USERS[assignee].name : 'المسؤول'));
        DRAFT = [];
        try { currentPage = 'sent'; refresh(); } catch (err) {}
      });
    }, function (err) { btn.disabled = false; toast('مش قادر أبعت المهمة'); });
  }, true);

  /* ---------- إظهار الأجزاء في قوائم المهام ---------- */
  function taskTitleIndex() {
    var map = {};
    if (typeof TASKS === 'undefined') return map;
    TASKS.forEach(function (t) { map[t.title] = t; });
    return map;
  }

  function loadParts(ids) {
    var need = ids.filter(function (id) { return !LOADED[id]; });
    if (!need.length) return Promise.resolve();
    return Promise.resolve(sb.from('task_parts').select('id,task_id,title,ord,state').in('task_id', need))
      .then(function (res) {
        if (res && res.error) return;
        need.forEach(function (id) { LOADED[id] = true; CACHE[id] = []; });
        (res.data || []).forEach(function (p) {
          (CACHE[p.task_id] = CACHE[p.task_id] || []).push(p);
        });
        Object.keys(CACHE).forEach(function (k) { CACHE[k].sort(function (a, b) { return a.ord - b.ord; }); });
      }, function () {});
  }

  function decorate() {
    var titles = Array.prototype.slice.call(document.querySelectorAll('.task-title'));
    if (!titles.length) return;
    var idx = taskTitleIndex();
    var ids = [];
    titles.forEach(function (el) { var t = idx[(el.innerText || '').trim()]; if (t) ids.push(t.id); });
    if (!ids.length) return;
    loadParts(ids).then(function () { paint(titles, idx); });
  }

  function paint(titles, idx) {
    titles.forEach(function (el) {
      var t = idx[(el.innerText || '').trim()];
      if (!t) return;
      var row = el.closest('.task-item') || el.closest('tr');
      if (!row || row.hasAttribute('data-parts') || row.querySelector('.parts-list')) return;
      var parts = CACHE[t.id] || [];
      var reviewing = t.status === 'review';
      if (!parts.length && !reviewing) return;
      var mine = me() && t.to === me().id;
      var html = '';
      if (parts.length) {
        html += '<div class="parts-list" style="margin-top:8px;border-top:1px dashed var(--line);padding-top:6px">' +
          parts.map(function (p) {
            var done = p.state === 'done';
            var canToggle = mine && !reviewing;
            return '<div class="kv" style="align-items:center;gap:8px;padding:3px 0">' +
              (canToggle
                ? '<button class="btn btn-ghost btn-sm" data-part-toggle="' + esc(p.id) + '" data-part-state="' + (done ? 'todo' : 'done') + '" style="min-width:34px">' + (done ? '✓' : '○') + '</button>'
                : '<span style="min-width:20px">' + (done ? '✓' : '○') + '</span>') +
              '<span class="tiny" style="' + (done ? 'text-decoration:line-through;color:var(--muted)' : '') + '">' + esc(p.title) + '</span></div>';
          }).join('') + '</div>';
      }
      if (reviewing) {
        html += '<div class="tiny" style="margin-top:6px;color:#8a6a25;font-weight:600">مستنية اعتماد الرئيس</div>';
        if (isBoss()) {
          html += '<div style="display:flex;gap:8px;margin-top:6px">' +
            '<button class="btn btn-primary btn-sm" data-review="' + esc(t.id) + '" data-ok="1">تمام</button>' +
            '<button class="btn btn-ghost btn-sm" data-review="' + esc(t.id) + '" data-ok="0">مش تمام</button></div>';
        }
      }
      row.setAttribute('data-parts', '1');
      if (row.tagName === 'TR') {
        var tr = document.createElement('tr');
        tr.className = 'parts-row';
        var td = document.createElement('td');
        td.colSpan = 5;
        td.innerHTML = html;
        tr.appendChild(td);
        row.parentNode.insertBefore(tr, row.nextSibling);
      } else {
        (row.querySelector('.body') || row).insertAdjacentHTML('beforeend', html);
        if (reviewing) {
          var side = row.querySelector('.side [data-task]');
          if (side) side.style.display = 'none';
        }
      }
    });
  }

  document.addEventListener('click', function (e) {
    var tg = e.target.closest && e.target.closest('[data-part-toggle]');
    if (tg) {
      var id = tg.getAttribute('data-part-toggle');
      var st = tg.getAttribute('data-part-state');
      tg.disabled = true;
      Promise.resolve(sb.from('task_parts').update({ state: st, done_at: st === 'done' ? new Date().toISOString() : null, done_by: st === 'done' ? (me() || {}).id : null }).eq('id', id))
        .then(function (res) {
          if (res && res.error) { toast('مش قادر أحدّث الجزء: ' + res.error.message); tg.disabled = false; return; }
          LOADED = {}; CACHE = {};
          try { refresh(); } catch (err) {}
        });
      return;
    }
    var rv = e.target.closest && e.target.closest('[data-review]');
    if (rv) {
      var tid = rv.getAttribute('data-review');
      var ok = rv.getAttribute('data-ok') === '1';
      var note = ok ? null : (window.prompt('اكتب سبب الإرجاع (اختياري)') || 'محتاج تعديل');
      rv.disabled = true;
      Promise.resolve(sb.from('tasks').update({
        state: ok ? 'done' : 'doing',
        review_note: ok ? null : note,
        reviewed_at: new Date().toISOString(),
        reviewed_by: (me() || {}).id
      }).eq('id', tid)).then(function (res) {
        if (res && res.error) { toast('مش قادر أسجّل القرار: ' + res.error.message); rv.disabled = false; return; }
        toast(ok ? 'المهمة اتقفلت' : 'المهمة رجعت للمسؤول');
        LOADED = {}; CACHE = {};
        try { refresh(); } catch (err) {}
      });
    }
  });

  /* ---------- تشغيل ---------- */
  var pending = null;
  function tick() {
    if (pending) return;
    pending = setTimeout(function () {
      pending = null;
      try {
        if (document.querySelector('[data-save="task"]')) mountSendEditor();
        decorate();
      } catch (e) {}
    }, 400);
  }
  var obs = new MutationObserver(tick);
  document.addEventListener('DOMContentLoaded', function () {
    obs.observe(document.body, { childList: true, subtree: true });
    tick();
  });
  if (document.readyState !== 'loading') {
    obs.observe(document.body, { childList: true, subtree: true });
    tick();
  }
})();
