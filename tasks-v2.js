/* ===== نظام المهام الإدارية — نسخة المواصفات =====
   خمس حالات على الشاشة:
     جديدة  →  قيد التنفيذ  →  تنتظر تأكيد الإنجاز  →  مكتملة ومعتمدة
     ومتأخرة: عدّى موعد التسليم والمسؤول لسه ما أعلنش التنفيذ.
   الرئيس والمدير: بيبعتوا المهام، وبيعتمدوا الإنجاز.
   المسؤول: بيستلم، بيبدأ، وبيعلن «تم التنفيذ» — ومش بيقدر يعتمد حاجة.
*/
(function () {
  'use strict';

  var LBL = {
    new:    { label: 'جديدة',                cls: 'new'   },
    doing:  { label: 'قيد التنفيذ',          cls: 'doing' },
    review: { label: 'تنتظر تأكيد الإنجاز',   cls: 'doing' },
    done:   { label: 'مكتملة ومعتمدة',       cls: 'done'  },
    late:   { label: 'متأخرة',               cls: 'late'  }
  };

  /* الحالات الخمسة تتحكم في pill() اللي في باقي الصفحات كمان */
  try {
    if (typeof STATUS === 'object' && STATUS) {
      STATUS.new    = { label: LBL.new.label,    cls: LBL.new.cls };
      STATUS.doing  = { label: LBL.doing.label,  cls: LBL.doing.cls };
      STATUS.review = { label: LBL.review.label, cls: LBL.review.cls };
      STATUS.done   = { label: LBL.done.label,   cls: LBL.done.cls };
      STATUS.late   = { label: LBL.late.label,   cls: LBL.late.cls };
    }
  } catch (e) {}

  var PRI = {
    'عادية': { color: 'var(--forest-2)', bg: 'var(--forest-3)', label: 'عادية' },
    'مهمة':  { color: 'var(--gold)',     bg: 'var(--gold-soft)', label: 'مهمة' },
    'عاجلة': { color: 'var(--red)',      bg: 'var(--red-bg)',    label: 'عاجلة' }
  };
  function pri(p) { return PRI[p] || PRI['عادية']; }
  function priBadge(p) {
    var x = pri(p);
    return '<span class="pill" style="background:' + x.bg + ';color:' + x.color + ';font-size:11px">'
      + 'الأولوية: ' + x.label + '</span>';
  }

  var DURLBL = { 1: 'يوم', 2: 'يومين', 3: '٣ أيام', 7: 'أسبوع', 14: 'أسبوعين', 28: '٤ أسابيع' };
  var REPLBL = { none: 'بدون تكرار', daily: 'يومي', weekly: 'أسبوعي', monthly: 'شهري' };

  function localToday() {
    var d = new Date(), p = function (n) { return (n < 10 ? '0' : '') + n; };
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
  }
  function day(s) { return String(s || '').slice(0, 10); }

  /* الحالة اللي بتظهر للمستخدم (متأخرة محسوبة من الموعد) */
  function shown(t) {
    if (t.status === 'done') return 'done';
    if (t.status === 'review') return 'review';
    if (t.due && day(t.due) && day(t.due) < localToday()) return 'late';
    return t.status === 'doing' ? 'doing' : 'new';
  }

  function chip(st) {
    var x = LBL[st] || LBL.new;
    return '<span class="pill ' + x.cls + '">' + x.label + '</span>';
  }
  function nameOf(id) { return (typeof USERS === 'object' && USERS[id] && USERS[id].name) || '—'; }
  function secName(k) { return (typeof SECTIONS === 'object' && SECTIONS[k] && SECTIONS[k].name) || ''; }
  function btn(attr, id, label, cls) {
    return '<button class="btn btn-sm ' + (cls || 'btn-ghost') + '" ' + attr + '="' + id + '">' + label + '</button>';
  }

  function meta(t) {
    var bits = [];
    bits.push('📅 التسليم ' + (day(t.due) || '—'));
    if (t.durationDays) bits.push('⏱ ' + (DURLBL[t.durationDays] || (t.durationDays + ' يوم')));
    if (t.repeat && t.repeat !== 'none') bits.push('🔁 ' + (REPLBL[t.repeat] || t.repeat));
    if (secName(t.section)) bits.push(secName(t.section));
    return '<div class="task-meta">' + bits.map(function (s) { return '<span>' + esc(s) + '</span>'; }).join('') + '</div>';
  }

  function actions(t, u) {
    var st = shown(t);
    var mine = t.to === u.id;
    var creator = t.from === u.id;
    var out = [];
    if (mine && st === 'new') out.push(btn('data-tx-start', t.id, 'ابدأ التنفيذ', 'btn-ghost'));
    if (mine && (st === 'new' || st === 'doing' || st === 'late')) out.push(btn('data-tx-declare', t.id, 'تم التنفيذ', 'btn-primary'));
    if (mine && st === 'review') out.push('<span class="tiny muted">مستنية تأكيد ' + esc(nameOf(t.from)) + '</span>');
    if (creator && st === 'review') {
      out.push(btn('data-tx-confirm', t.id, 'تأكيد الإنجاز', 'btn-primary'));
      out.push(btn('data-tx-reject', t.id, 'مش تمام', 'btn-ghost'));
    }
    if (creator) out.push('<button class="btn btn-sm btn-ghost" style="color:var(--red)" data-tx-del="' + t.id + '">حذف المهمة</button>');
    return out.join('');
  }

  function card(t, u, opts) {
    var st = shown(t);
    var o = opts || {};
    var acts = actions(t, u);
    var pc = pri(t.priority);
    return '<div class="task-item" data-tcard="' + t.id + '" style="align-items:flex-start;flex-wrap:wrap;border-inline-start:5px solid ' + pc.color + '">'
      + '<span class="box ' + (st === 'done' ? 'done' : '') + '">' + (st === 'done' ? '✓' : '') + '</span>'
      + '<div class="body" style="min-width:0;flex:1">'
      +   '<div style="display:flex;gap:8px;align-items:center;justify-content:space-between;flex-wrap:wrap">'
      +     '<div class="task-title" style="flex:1;min-width:0">' + esc(t.title) + '</div>'
      +     '<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">' + chip(st) + priBadge(t.priority) + '</div>'
      +   '</div>'
      +   (t.desc ? '<div class="task-meta"><span>' + esc(t.desc) + '</span></div>' : '')
      +   meta(t)
      +   '<div class="task-meta">'
      +     '<span>من ' + esc(nameOf(t.from)) + '</span>'
      +     (o.hideTo ? '' : '<span>إلى ' + esc(nameOf(t.to)) + '</span>')
      +     '<span>اتبعتت ' + esc(day(t.created) || '—') + '</span>'
      +   '</div>'
      +   (acts ? '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">' + acts + '</div>' : '')
      + '</div>'
    + '</div>';
  }

  function emptyBox(title, sub) {
    return '<div class="card"><div class="card-pad" style="text-align:center;padding:22px 14px">'
      + '<div style="font-size:13.5px;font-weight:600;margin-bottom:6px">' + esc(title) + '</div>'
      + '<div class="tiny muted">' + esc(sub) + '</div></div></div>';
  }

  function counts(list) {
    var c = { new: 0, doing: 0, review: 0, done: 0, late: 0 };
    list.forEach(function (t) { c[shown(t)] = (c[shown(t)] || 0) + 1; });
    return c;
  }

  /* ---------- مهامي ---------- */
  var myFilter = 'all';

  window.mahamiPage = function (u) {
    var isBoss = u.role === 'president' || u.role === 'manager';
    var incoming = TASKS.filter(function (t) { return t.to === u.id; });
    var toConfirm = isBoss ? TASKS.filter(function (t) { return t.from === u.id && shown(t) === 'review'; }) : [];
    var c = counts(incoming);

    var list = incoming.filter(function (t) { return myFilter === 'all' ? true : shown(t) === myFilter; })
      .sort(function (a, b) { return String(b.created).localeCompare(String(a.created)); });

    var chips = [['all', 'الكل'], ['new', 'جديدة'], ['doing', 'قيد التنفيذ'], ['review', 'تنتظر التأكيد'], ['late', 'متأخرة'], ['done', 'مكتملة']]
      .map(function (x) {
        return '<button class="chip ' + (myFilter === x[0] ? 'is-on' : '') + '" data-tmy="' + x[0] + '">' + x[1] + '</button>';
      }).join('');

    var banner = toConfirm.length
      ? '<div class="note-box" style="margin-bottom:14px"><span class="i">👁</span><span>' + toConfirm.length
        + ' مهمة أعلن المسؤول تنفيذها ومستنية تأكيدك — <b>تأكيد الإنجاز</b> بيقفلها، و<b>مش تمام</b> بيرجّعها له.</span></div>'
      : '';

    var confirmBlock = toConfirm.length
      ? '<div class="card" style="margin-top:16px"><div class="card-head"><h3>مستنية تأكيدك</h3><span class="hint">' + toConfirm.length + '</span></div>'
        + '<div class="card-pad" style="padding-top:8px">' + toConfirm.map(function (t) { return card(t, u); }).join('') + '</div></div>'
      : '';

    return pageHead('مهامي', 'المهام اللي وصلتلك. المسؤول بيعلن «تم التنفيذ»، والاعتماد من اللي بعت المهمة بس.')
      + banner
      + '<div class="grid-4">'
      +   statCard('جديدة', c.new, 'لسه ما ابدأتش', '📥')
      +   statCard('قيد التنفيذ', c.doing, 'شغّالة دلوقتي', '🛠')
      +   statCard('متأخرة', c.late, 'فات ميعادها', '⚠️', 'red')
      +   statCard('تنتظر التأكيد', c.review, 'معلنة ومستنية اعتماد', '👁', 'amber')
      + '</div>'
      + '<div class="card" style="margin-top:16px"><div class="card-head"><h3>المهام الواردة</h3><span class="hint">' + list.length + ' من ' + incoming.length + '</span></div>'
      +   '<div class="card-pad" style="padding-top:10px"><div class="chips" style="margin-bottom:10px">' + chips + '</div>'
      +   (list.length ? list.map(function (t) { return card(t, u); }).join('')
                        : emptyBox(incoming.length ? 'مفيش نتائج في الفلتر ده' : 'مفيش مهام وصلتك لسه',
                                   incoming.length ? 'غيّر الفلتر أو ارجع للكل.' : 'أول ما تبعتلك الإدارة مهمة هتلاقيها هنا.'))
      + '</div></div>'
      + confirmBlock;
  };

  /* ---------- المهام المرسلة ---------- */
  var sentFilter = 'all';

  window.pageSent = function (u) {
    var all = TASKS.filter(function (t) { return t.from === u.id; });
    var c = counts(all);
    var list = all.filter(function (t) { return sentFilter === 'all' ? true : shown(t) === sentFilter; })
      .sort(function (a, b) { return String(b.created).localeCompare(String(a.created)); });

    var chips = [['all', 'الكل ' + all.length], ['new', 'جديدة ' + c.new], ['doing', 'قيد التنفيذ ' + c.doing],
                 ['review', 'تنتظر التأكيد ' + c.review], ['late', 'متأخرة ' + c.late], ['done', 'مكتملة ' + c.done]]
      .map(function (x) {
        return '<button class="chip ' + (sentFilter === x[0] ? 'is-on' : '') + '" data-tsent="' + x[0] + '">' + x[1] + '</button>';
      }).join('');

    var pending = all.filter(function (t) { return shown(t) === 'review'; }).length;
    var banner = pending
      ? '<div class="note-box" style="margin-bottom:14px"><span class="i">👁</span><span>' + pending + ' مهمة مستنية تأكيدك دلوقتي.</span></div>'
      : '';

    return pageHead('المهام المرسلة', 'كل المهام اللي بعتها، وحالتها. الاعتماد بيقفل المهمة نهائي.')
      + banner
      + '<div class="card"><div class="card-head"><h3>المهام</h3><span class="hint">' + list.length + ' من ' + all.length + '</span></div>'
      + '<div class="card-pad" style="padding-top:10px"><div class="chips" style="margin-bottom:10px">' + chips + '</div>'
      + (list.length ? list.map(function (t) { return card(t, u); }).join('')
                     : emptyBox(all.length ? 'مفيش نتائج في الفلتر ده' : 'مفيش مهام بعتها لسه',
                                all.length ? 'غيّر الفلتر.' : 'من «+ مهمة جديدة» تقدر تبعت أول مهمة.'))
      + '</div></div>';
  };

  /* ---------- التحديثات ---------- */
  function upd(id, patch, okMsg) {
    return sb.from('tasks').update(Object.assign({ updated_at: new Date().toISOString() }, patch)).eq('id', id).select();
  }

  /* المدة: مفيش اختيار افتراضي — ولو الصفحة رجعت من كاش قديم بنشيل أي تحديد */
  function clearDur() {
    var box = document.getElementById('send-duration');
    if (!box || box.dataset.picked === '1') return;
    Array.prototype.forEach.call(box.querySelectorAll('[data-dur]'), function (c) { c.classList.remove('on'); });
  }
  setTimeout(clearDur, 1200);
  document.addEventListener('click', function (e) {
    var d = e.target.closest('[data-dur]');
    if (d) { var b0 = document.getElementById('send-duration'); if (b0) b0.dataset.picked = '1'; }
    var g = e.target.closest('[data-go="send"]');
    if (g) { var b1 = document.getElementById('send-duration'); if (b1) b1.dataset.picked = ''; setTimeout(clearDur, 150); setTimeout(clearDur, 700); }
  }, true);

  document.addEventListener('click', async function (e) {
    var f1 = e.target.closest('[data-tmy]');
    if (f1) { e.preventDefault(); myFilter = f1.getAttribute('data-tmy'); render(); return; }
    var f2 = e.target.closest('[data-tsent]');
    if (f2) { e.preventDefault(); sentFilter = f2.getAttribute('data-tsent'); render(); return; }

    var el, id;
    if ((el = e.target.closest('[data-tx-start]'))) {
      e.preventDefault(); id = el.getAttribute('data-tx-start');
      el.disabled = true;
      var r1 = await upd(id, { state: 'doing' });
      if (r1 && r1.error) { el.disabled = false; toastErr(r1.error); return; }
      showToast('المهمة بقت قيد التنفيذ');
      await refresh(); return;
    }
    if ((el = e.target.closest('[data-tx-declare]'))) {
      e.preventDefault(); id = el.getAttribute('data-tx-declare');
      el.disabled = true;
      var r2 = await upd(id, { state: 'review' });
      if (r2 && r2.error) { el.disabled = false; toastErr(r2.error); return; }
      showToast('تم التنفيذ — المهمة راحت لصاحبها للتأكيد');
      await refresh(); return;
    }
    if ((el = e.target.closest('[data-tx-confirm]'))) {
      e.preventDefault(); id = el.getAttribute('data-tx-confirm');
      el.disabled = true;
      var r3 = await upd(id, { state: 'done' });
      if (r3 && r3.error) { el.disabled = false; toastErr(r3.error); return; }
      showToast('اتعمدت المهمة وخلصت');
      await refresh(); return;
    }
    if ((el = e.target.closest('[data-tx-del]'))) {
      e.preventDefault(); id = el.getAttribute('data-tx-del');
      var t = (typeof TASKS !== 'undefined' ? TASKS : []).filter(function (x) { return x.id === id; })[0] || {};
      var name = t.title || 'المهمة دي';
      if (!confirm('حذف المهمة «' + name + '»؟\n\nهتختفي من كل القوائم عند كل المستخدمين، ومش هتوقف أي مهمة تانية، وهتتحفظ نسخة منها في الأرشيف.')) return;
      el.disabled = true;
      var r5 = await sb.rpc('delete_task', { p_task_id: id });
      if (r5 && r5.error) { el.disabled = false; toastErr(r5.error); return; }
      var res = (r5 && r5.data) || {};
      if (!res.ok) { el.disabled = false; showToast(res.error === 'not_creator' ? 'الحذف لصاحب المهمة بس' : 'مش قادر أحذف المهمة'); return; }
      showToast('المهمة اتحذفت واتحفظت في الأرشيف');
      await refresh(); return;
    }
    if ((el = e.target.closest('[data-tx-reject]'))) {
      e.preventDefault(); id = el.getAttribute('data-tx-reject');
      openModal('إرجاع المهمة للمسؤول', [
        { id: 'rv-note', label: 'سبب الإرجاع (اختياري)', value: '' }
      ], async function () {
        var note = (document.getElementById('rv-note') || {}).value || '';
        closeModal();
        var r4 = await upd(id, { state: 'doing', review_note: note.trim() || null });
        if (r4 && r4.error) { toastErr(r4.error); return; }
        showToast('المهمة رجعت للمسؤول يصلّحها');
        await refresh();
      });
      return;
    }
  });
})();
