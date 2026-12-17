/* ===== طبقة حماية: جلسة قديمة أو بيانات ناقصة ما تعملش شاشة خطأ ===== */
(function(){
  const BLANK = {name:'—', roleLabel:'', role:'', section:null, initial:'؟'};

  function needUser(id){
    if (!id || USERS[id]) return;
    USERS[id] = Object.assign({id: id}, BLANK, {name:'مستخدم محذوف'});
  }

  function ensureData(){
    if (typeof USERS !== 'object' || !USERS) return;

    /* أي صف في البيانات بيشاور على مستخدم مش موجود */
    try { (window.TASKS || []).forEach(t => { needUser(t.from); needUser(t.to); }); } catch(e){}
    try { (window.REPORTS || []).forEach(r => { needUser(r.from); needUser(r.to); }); } catch(e){}
    try { (window.NOTIFS || []).forEach(n => { needUser(n.user_id); }); } catch(e){}

    /* كل قسم لازم يكون له مسؤول موجود */
    if (typeof SECTION_ORDER !== 'undefined' && typeof SECTIONS === 'object') {
      SECTION_ORDER.forEach(k => {
        const s = SECTIONS[k]; if (!s) return;
        if (s.head && USERS[s.head]) return;
        const real = Object.values(USERS).find(x => x && x.role === 'head' && x.section === k);
        if (real) { s.head = real.id; return; }
        const pid = '__none_' + k;
        USERS[pid] = Object.assign({id: pid}, BLANK, {name:'مش متحدد', roleLabel:'مسؤول ' + (s.name || ''), role:'head', section:k});
        s.head = pid;
      });
      const gen = SECTIONS.general;
      if (gen && (!gen.head || !USERS[gen.head])) {
        const mg = Object.values(USERS).find(x => x && x.role === 'manager');
        if (mg) gen.head = mg.id;
        else {
          const pid = '__none_general';
          USERS[pid] = Object.assign({id: pid}, BLANK, {name:'—', roleLabel:'المدير', role:'manager'});
          gen.head = pid;
        }
      }
      /* مفاتيح احتياطية لقراءات SECTIONS[u.section] لما المستخدم ملوش قسم */
      ['null','undefined'].forEach(k => { if (!SECTIONS[k]) SECTIONS[k] = {key:k, name:'—', icon:'', cls:''}; });
    }

    /* مسؤول/رئيس موجودين دايمًا */
    if (!Object.values(USERS).some(x => x && x.role === 'president')) {
      USERS['__none_president'] = Object.assign({id:'__none_president'}, BLANK, {name:'—', roleLabel:'الرئيس', role:'president'});
    }
  }

  function staleSession(){
    if (typeof currentUser === 'undefined' || !currentUser) return false;
    if (!USERS || typeof USERS !== 'object') return false;
    return !USERS[currentUser.id];
  }

  function friendly(msg){
    const el = document.getElementById('app');
    if (!el) return;
    el.innerHTML = '<div class="card" style="margin:20px;max-width:520px"><div class="card-pad">'
      + '<h3 style="margin-bottom:8px">الصفحة ما اتحملتش صح</h3>'
      + '<div class="tiny muted" style="margin-bottom:14px">جرّب تحدّث الصفحة. لو المشكلة فضلت، سجّل الخروج وادخل تاني — بياناتك محفوظة.</div>'
      + '<div style="display:flex;gap:8px;flex-wrap:wrap">'
      + '<button class="btn btn-primary" id="fix-reload">تحديث الصفحة</button>'
      + '<button class="btn btn-ghost" id="fix-out">تسجيل الخروج</button>'
      + '</div>'
      + '<div class="tiny muted" style="margin-top:12px;opacity:.65">تفاصيل: ' + esc(String(msg || '')) + '</div>'
      + '</div></div>';
    const r = document.getElementById('fix-reload');
    if (r) r.onclick = () => location.reload();
    const o = document.getElementById('fix-out');
    if (o) o.onclick = () => { try { window.CLOUD.logout(); } catch(e) { location.reload(); } };
  }

  function prepare(){
    ensureData();
    try { if (typeof refreshRoutes === 'function') refreshRoutes(); } catch(e){}
  }

  const r0 = window.render;
  window.render = function(){
    try {
      prepare();
      if (staleSession()) { try { window.CLOUD.logout(); return; } catch(e) { location.reload(); return; } }
      r0();
    } catch (err) {
      friendly(err && err.message ? err.message : err);
      return;
    }
    const el = document.getElementById('app');
    if (el && el.innerHTML.indexOf('خطأ في العرض') >= 0) friendly('مشكلة في عرض الصفحة');
    try { paintBell(); } catch(e){}
  };

  /* أول تحميل: لو الجلسة قديمة أو البيانات لسه بتحمّل */
  setTimeout(() => {
    prepare();
    if (staleSession()) { try { window.CLOUD.logout(); } catch(e){} }
  }, 1200);
})();
