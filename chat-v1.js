/* ===== التوجيهات الإدارية: محادثة بين مسؤول القسم والرئيس (نص + صور + فويس) ===== */
(function(){
  'use strict';

  const THREADS = ['kitchen','cleaning','teachers','library'];
  const BUCKET = 'chat-media';
  const CH = {
    open: null, msgs: {}, urls: {}, reads: {}, loaded: false, loading: null,
    sub: null, rec: null, playing: null, busy: false, lastCfg: null, unread: 0,
    lastTs: null, pollTimer: null, joined: false, resubTimer: null, queue: [], sending: false,
    muted: (function(){ try { return localStorage.getItem('chat-mute') === '1'; } catch(e){ return false; } })(),
    readyAt: 0, pings: 0,
    peerRead: {}, pc: null, presenceLabel: '', presTimer: null, presClear: null, typingSent: 0, typingKind: null, typingStopTimer: null
  };

  /* ---------- أدوات ---------- */
  const esc2 = s => (typeof esc === 'function' ? esc(s) : String(s == null ? '' : s));
  const tName = k => (typeof SECTIONS !== 'undefined' && SECTIONS[k] && SECTIONS[k].name) || k;
  const tIcon = k => (typeof SECTIONS !== 'undefined' && SECTIONS[k] && SECTIONS[k].icon) || '💬';
  const me = () => (typeof ME !== 'undefined' ? ME : null) || (typeof currentUser !== 'undefined' ? currentUser : null);
  const isHead = u => !!u && u.role === 'head';
  const headOf = k => Object.values(USERS || {}).find(u => u.role === 'head' && u.section === k) || null;
  const presOf = () => Object.values(USERS || {}).find(u => u.role === 'president') || null;
  const ICON_PRES = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8.4" r="3.4"/><path d="M5.2 20c0-3.3 3-5.4 6.8-5.4s6.8 2.1 6.8 5.4"/></svg>';
  const TICK1 = '<svg viewBox="0 0 16 11" width="12" height="8" aria-hidden="true"><path d="M1 6.2 4.3 9.5 11 1.6" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const TICK2 = '<svg viewBox="0 0 20 11" width="15" height="8" aria-hidden="true"><path d="M1 6.2 4.3 9.5 11 1.6" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><path d="M6.4 6.4 9.6 9.5 16.4 1.6" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const isRead = m => {
    const pr = CH.peerRead[m.thread];
    if (!pr) return false;
    try { return Date.parse(pr) >= Date.parse(m.created_at); } catch(e){ return pr >= m.created_at; }
  };
  const ICON_SOUND = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6.5 9H3v6h3.5L11 19z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18 6a8.5 8.5 0 0 1 0 12"/></svg>';
  const ICON_MUTE = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6.5 9H3v6h3.5L11 19z"/><path d="M16 9.5l5 5"/><path d="M21 9.5l-5 5"/></svg>';
  const ICON_CHAT = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5a8.4 8.4 0 0 1-9 8.4 9 9 0 0 1-3.9-.9L3 21l1.9-4.9A8.4 8.4 0 0 1 12 3.1a8.4 8.4 0 0 1 9 8.4Z"/></svg>';

  function fmtTime(iso){
    try { return new Date(iso).toLocaleTimeString('ar-EG', {hour:'2-digit', minute:'2-digit'}); }
    catch(e){ return (iso || '').slice(11,16); }
  }
  function fmtListTime(iso){
    if (!iso) return '';
    const d = new Date(iso), n = new Date();
    const same = (a,b) => a.getFullYear()===b.getFullYear() && a.getMonth()===b.getMonth() && a.getDate()===b.getDate();
    if (same(d,n)) return fmtTime(iso);
    const y = new Date(n.getTime() - 86400000);
    if (same(d,y)) return 'أمس';
    return d.toLocaleDateString('ar-EG', {day:'numeric', month:'short'});
  }
  function fmtDay(iso){
    const d = new Date(iso), n = new Date();
    const same = (a,b) => a.getFullYear()===b.getFullYear() && a.getMonth()===b.getMonth() && a.getDate()===b.getDate();
    if (same(d,n)) return 'اليوم';
    const y = new Date(n.getTime() - 86400000);
    if (same(d,y)) return 'أمس';
    return d.toLocaleDateString('ar-EG', {day:'numeric', month:'long'});
  }
  function fmtDur(ms){
    const s = Math.max(0, Math.round((ms||0)/1000));
    return Math.floor(s/60) + ':' + String(s%60).padStart(2,'0');
  }
  function toast(msg){ try { if (typeof showToast === 'function') showToast(msg); } catch(e){} }

  /* ---------- التحميل ---------- */
  function loadAll(){
    if (CH.loading) return CH.loading;
    CH.loading = (async () => {
      const { data, error } = await sb.from('chat_messages')
        .select('id,thread,sender_id,kind,body,media_path,media_mime,duration_ms,created_at')
        .order('created_at', {ascending:false}).limit(400);
      if (error) { console.warn('chat load', error.message); CH.loading = null; return; }
      const rows = (data || []).slice().reverse();
      THREADS.forEach(k => { CH.msgs[k] = []; });
      rows.forEach(m => { if (CH.msgs[m.thread]) CH.msgs[m.thread].push(m); });
      CH.loaded = true;
      CH.readyAt = Date.now();
      const all = rows.slice();
      if (all.length) CH.lastTs = all[all.length - 1].created_at;
      await loadReads();
      await signAll();
      CH.loading = null;
      paintNavBadge();
    })();
    return CH.loading;
  }

  async function loadReads(){
    const { data } = await sb.from('chat_reads').select('thread,profile_id,last_read_at');
    const myId = me() ? me().id : null;
    (data || []).forEach(r => {
      if (r.profile_id === myId) CH.reads[r.thread] = r.last_read_at;
      else if (!CH.peerRead[r.thread] || r.last_read_at > CH.peerRead[r.thread]) CH.peerRead[r.thread] = r.last_read_at;
    });
  }

  /* تحديث التيك في مكانه من غير إعادة رسم المحادثة */
  function paintTicks(){
    document.querySelectorAll('.ch-ticks[data-tick]').forEach(el => {
      const id = el.getAttribute('data-tick');
      let m = null;
      THREADS.forEach(k => { if (!m) m = (CH.msgs[k] || []).find(x => x.id === id) || null; });
      if (!m) return;
      const read = isRead(m);
      el.classList.toggle('read', read);
      el.innerHTML = read ? TICK2 : TICK1;
    });
  }

  async function signAll(){
    const need = [];
    THREADS.forEach(k => (CH.msgs[k] || []).forEach(m => {
      if (m.media_path && !CH.urls[m.media_path]) need.push(m.media_path);
    }));
    if (!need.length) return;
    const uniq = Array.from(new Set(need));
    const { data, error } = await sb.storage.from(BUCKET).createSignedUrls(uniq, 21600);
    if (error) { console.warn('sign', error.message); return; }
    (data || []).forEach(x => { if (x.signedUrl) CH.urls[x.path] = x.signedUrl; });
  }

  async function signOne(path){
    if (CH.urls[path]) return CH.urls[path];
    CH.bad = CH.bad || {};
    const { data, error } = await sb.storage.from(BUCKET).createSignedUrl(path, 21600);
    if (error || !data) { CH.bad[path] = true; return null; }
    delete CH.bad[path];
    CH.urls[path] = data.signedUrl;
    return data.signedUrl;
  }

  /* رابط موقّع انتهت صلاحيته (٦ ساعات) → نجدده مرة واحدة */
  async function resign(path){
    if (!path) return null;
    delete CH.urls[path];
    return await signOne(path);
  }

  function imgFailHTML(path){
    return `<div class="ch-img fail" data-retry="${esc2(path)}">مش قادر أحمّل الصورة<span>اضغط للمحاولة تاني</span></div>`;
  }
  function voiceFail(bub){
    if (!bub) return;
    bub.classList.add('failed');
    const d = bub.querySelector('[data-dur]');
    if (d) d.textContent = '!';
    toast('التسجيل مش متاح دلوقتي — اضغط تاني');
  }

  async function markRead(thread){
    const u = me();
    if (!u) return;
    const now = new Date().toISOString();
    CH.reads[thread] = now;
    paintNavBadge();
    try { await sb.from('chat_reads').upsert({profile_id: u.id, thread, last_read_at: now}, {onConflict:'profile_id,thread'}); } catch(e){}
  }

  function unreadOf(thread){
    const u = me(); if (!u) return 0;
    const last = CH.reads[thread];
    return (CH.msgs[thread] || []).filter(m => m.sender_id !== u.id && (!last || m.created_at > last)).length;
  }

  function totalUnread(){
    const u = me(); if (!u) return 0;
    return THREADS.reduce((n, k) => n + unreadOf(k), 0);
  }

  /* ---------- وصول رسالة (من البث أو الاستطلاع) ---------- */
  async function addMsg(m){
    if (!m || !CH.msgs[m.thread]) return false;
    if ((CH.msgs[m.thread] || []).some(x => x.id === m.id)) return false;
    CH.msgs[m.thread].push(m);
    CH.msgs[m.thread].sort((a, b) => (a.created_at < b.created_at ? -1 : a.created_at > b.created_at ? 1 : 0));
    if (!m.pending && (!CH.lastTs || m.created_at > CH.lastTs)) CH.lastTs = m.created_at;
    if (m.media_path) await signOne(m.media_path);
    if (me() && m.sender_id !== me().id) {
      CH.presenceLabel = ''; paintPresence();
      if (CH.readyAt && m.created_at && Date.parse(m.created_at) > CH.readyAt) ping();
    }
    if (CH.open === m.thread) { paint(); scrollDown(true); markRead(m.thread); }
    else { paintList(); paintNavBadge(); }
    return true;
  }

  /* ---------- بث حي + إعادة اشتراك ---------- */
  function subscribe(){
    if (CH.sub) return;
    try {
      CH.sub = sb.channel('chat-live')
        .on('postgres_changes', {event:'INSERT', schema:'public', table:'chat_messages'}, payload => {
          addMsg(payload && payload.new);
        })
        .on('postgres_changes', {event: '*', schema: 'public', table: 'chat_reads'}, () => {
          loadReads().then(paintTicks);
        })
        .subscribe(status => {
          CH.joined = status === 'SUBSCRIBED';
          if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
            CH.joined = false;
            if (CH.resubTimer) return;
            CH.resubTimer = setTimeout(() => {
              CH.resubTimer = null;
              try { if (CH.sub) sb.removeChannel(CH.sub); } catch(e){}
              CH.sub = null; subscribe(); poll();
            }, 2500);
          }
        });
    } catch(e){}
  }

  /* ---------- نغمة وصول رسالة (WebAudio، بدون ملف صوت) ---------- */
  let AC = null;
  function unlockAudio(){
    try {
      if (!AC) AC = new (window.AudioContext || window.webkitAudioContext)();
      if (AC.state === 'suspended') AC.resume();
    } catch(e){}
  }
  function ping(){
    if (CH.muted || !AC || AC.state !== 'running') return;
    CH.pings++;
    try {
      const t0 = AC.currentTime + 0.01;
      [[880, 0], [1245, 0.075]].forEach(([f, d]) => {
        const o = AC.createOscillator(), g = AC.createGain();
        o.type = 'sine'; o.frequency.value = f;
        const st = t0 + d;
        g.gain.setValueAtTime(0.0001, st);
        g.gain.exponentialRampToValueAtTime(0.05, st + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0001, st + 0.13);
        o.connect(g); g.connect(AC.destination);
        o.start(st); o.stop(st + 0.16);
      });
    } catch(e){}
  }
  /* أي تبديل تاب داخل القسم: المحتوى الجديد يبدأ من أوله */
  document.addEventListener('click', e => {
    const tab = e.target.closest('[data-tab]');
    if (!tab) return;
    const toTop = () => {
      window.scrollTo({top: 0, left: 0, behavior: 'auto'});
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;
    };
    toTop();
    setTimeout(toTop, 0);
    requestAnimationFrame(toTop);
  }, true);

  document.addEventListener('pointerdown', unlockAudio, true);
  document.addEventListener('keydown', unlockAudio, true);
  document.addEventListener('touchstart', unlockAudio, true);

  function paintMute(){
    const b = document.getElementById('chMute');
    if (!b) return;
    b.innerHTML = CH.muted ? ICON_MUTE : ICON_SOUND;
    b.classList.toggle('off', CH.muted);
    b.setAttribute('aria-label', CH.muted ? 'تشغيل صوت الرسائل' : 'كتم صوت الرسائل');
    b.title = CH.muted ? 'الصوت مقفول' : 'الصوت مفتوح';
  }

  /* ---------- الحضور: بيكتب… / بيسجل صوت… ---------- */
  function joinPresence(thread){
    leavePresence();
    if (!thread) return;
    try {
      CH.pc = sb.channel('presence-' + thread, {config: {presence: {key: me().id}}});
      CH.pc.on('presence', {event: 'sync'}, readPresence);
      CH.pc.on('presence', {event: 'join'}, readPresence);
      CH.pc.on('presence', {event: 'leave'}, readPresence);
      CH.pc.subscribe();
    } catch(e){}
    if (!CH.presTimer) CH.presTimer = setInterval(readPresence, 2000);
  }
  function leavePresence(){
    if (CH.pc) { try { CH.pc.untrack(); sb.removeChannel(CH.pc); } catch(e){} CH.pc = null; }
    CH.presenceLabel = '';
    paintPresence();
  }
  function readPresence(){
    let state = {};
    try { state = CH.pc ? (CH.pc.presenceState() || {}) : {}; } catch(e){}
    const myId = me() ? me().id : null;
    let typing = null;
    Object.keys(state).forEach(k => {
      if (k === myId) return;
      (state[k] || []).forEach(m => { if (m && m.typing) typing = m.typing; });
    });
    if (typing) {
      CH.presenceLabel = typing === 'voice' ? 'بيسجل صوت…' : 'بيكتب…';
      if (CH.presClear) clearTimeout(CH.presClear);
      CH.presClear = setTimeout(() => { CH.presenceLabel = ''; paintPresence(); }, 6500);
    } else {
      CH.presenceLabel = '';
    }
    paintPresence();
  }
  function paintPresence(){
    const el = document.getElementById('chSub');
    if (!el) return;
    const base = el.getAttribute('data-base') || '';
    const lab = CH.presenceLabel || '';
    el.textContent = lab || base;
    el.classList.toggle('typing', !!lab);
  }
  function trackTyping(kind){
    if (!CH.pc) return;
    const now = Date.now();
    if (kind && now - CH.typingSent < 900 && CH.typingKind === kind) return;
    CH.typingSent = now; CH.typingKind = kind;
    try { CH.pc.track({typing: kind || null, at: now}); } catch(e){}
    if (CH.typingStopTimer) clearTimeout(CH.typingStopTimer);
    if (kind) CH.typingStopTimer = setTimeout(() => trackTyping(null), 2600);
  }

  /* ---------- شبكة أمان: استطلاع خفيف كل ٣ ثواني ---------- */
  let pollBusy = false;
  async function poll(){
    if (pollBusy || !CH.loaded) return;
    pollBusy = true;
    try {
      let q = sb.from('chat_messages')
        .select('id,thread,sender_id,kind,body,media_path,media_mime,duration_ms,created_at')
        .order('created_at', {ascending:true}).limit(40);
      if (CH.lastTs) q = q.gt('created_at', CH.lastTs);
      const { data, error } = await q;
      if (!error && data && data.length) {
        for (const m of data) await addMsg(m);
      }
    } catch(e){} finally { pollBusy = false; }
  }

  function startPoll(){
    if (CH.pollTimer) return;
    CH.pollTimer = setInterval(() => {
      if (!document.getElementById('chatRoot')) { clearInterval(CH.pollTimer); CH.pollTimer = null; return; }
      if (document.visibilityState === 'hidden') return;
      if (!CH.joined) { try { if (CH.sub) { sb.removeChannel(CH.sub); CH.sub = null; } } catch(e){} subscribe(); }
      poll();
      loadReads().then(paintTicks);
    }, 3000);
  }

  /* ---------- رسم الرسائل ---------- */
  function bubble(m){
    const u = me();
    const mine = m.sender_id === u.id;
    const who = USERS[m.sender_id] || {};
    const showName = !mine && who.role === 'manager';
    const time = `<span class="ch-t">${esc2(fmtTime(m.created_at))}</span>`;
    const flag = m.pending ? '<span class="ch-pend">…</span>' : m.failed ? '<span class="ch-fail">!</span>' : '';
    const tick = (mine && !m.pending && !m.failed)
      ? `<span class="ch-ticks${isRead(m) ? ' read' : ''}" data-tick="${esc2(m.id)}">${isRead(m) ? TICK2 : TICK1}</span>` : '';
    const meta = `<div class="ch-meta">${tick}${flag}${time}</div>`;
    if (m.kind === 'photo') {
      const url = CH.urls[m.media_path];
      return `<div class="ch-row ${mine ? 'me' : 'them'}">
        <div class="ch-bub ch-photo ${mine ? 'out' : 'in'}">
          ${showName ? `<div class="ch-who">${esc2(who.name || '')}</div>` : ''}
          ${url ? `<img src="${esc2(url)}" alt="صورة" class="ch-img" data-img="${esc2(m.media_path)}" loading="lazy">`
                : (CH.bad && CH.bad[m.media_path] ? imgFailHTML(m.media_path)
                : `<div class="ch-img ph">جاري تحميل الصورة…</div>`)}
          ${meta}
        </div></div>`;
    }
    if (m.kind === 'video') {
      const url = CH.urls[m.media_path];
      return `<div class="ch-row ${mine ? 'me' : 'them'}">
        <div class="ch-bub ch-photo ${mine ? 'out' : 'in'}">
          ${showName ? `<div class="ch-who">${esc2(who.name || '')}</div>` : ''}
          ${url ? `<video src="${esc2(url)}" class="ch-img ch-vid" controls playsinline preload="metadata" data-vid="${esc2(m.media_path)}"></video>`
                : `<div class="ch-img ph">جاري تحميل الفيديو…</div>`}
          ${meta}
        </div></div>`;
    }
    if (m.kind === 'voice') {
      const bars = Array.from({length: 20}, (_, i) => {
        const h = 5 + ((i * 7 + i * i + 3) % 12);
        return `<i style="height:${h}px"></i>`;
      }).join('');
      return `<div class="ch-row ${mine ? 'me' : 'them'}">
        <div class="ch-bub ch-voice ${mine ? 'out' : 'in'}" data-voice="${esc2(m.id)}" data-path="${esc2(m.media_path || '')}" data-src="${esc2(CH.urls[m.media_path] || '')}" data-len="${m.duration_ms || 0}">
          ${showName ? `<div class="ch-who">${esc2(who.name || '')}</div>` : ''}
          <div class="ch-vrow">
            <button class="ch-play" data-play="${esc2(m.id)}" aria-label="تشغيل">
              <svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>
            </button>
            <div class="ch-vmain">
              <div class="ch-wave">${bars}</div>
              <div class="ch-track"><span class="ch-prog" data-prog="${esc2(m.id)}"></span></div>
            </div>
            <span class="ch-dur" data-dur="${esc2(m.id)}">${esc2(fmtDur(m.duration_ms))}</span>
          </div>
          ${meta}
        </div></div>`;
    }
    return `<div class="ch-row ${mine ? 'me' : 'them'}">
      <div class="ch-bub ${mine ? 'out' : 'in'}${m.pending ? ' pending' : ''}${m.failed ? ' failed' : ''}">
        ${showName ? `<div class="ch-who">${esc2(who.name || '')}</div>` : ''}
        <div class="ch-txt">${esc2(m.body || '')}</div>
        ${meta}
      </div></div>`;
  }

  function messagesHTML(thread){
    const rows = CH.msgs[thread] || [];
    if (!rows.length) {
      if (!CH.loaded) return `<div class="ch-empty"></div>`;
      return `<div class="ch-empty"><div class="ch-empty-ico">${ICON_CHAT}</div>
        <div class="ch-empty-t">مفيش رسائل لسه</div>
        <div class="ch-empty-s">ابدأ المحادثة — نص أو صورة أو رسالة صوتية.</div></div>`;
    }
    let out = '', lastDay = '';
    rows.forEach(m => {
      const d = fmtDay(m.created_at);
      if (d !== lastDay) { out += `<div class="ch-day"><span>${esc2(d)}</span></div>`; lastDay = d; }
      out += bubble(m);
    });
    return out;
  }

  function paint(){
    const list = document.getElementById('chatList');
    if (!list || !CH.open) return;
    list.innerHTML = messagesHTML(CH.open);
    if (CH.playing) paintPlayState();
  }

  function scrollDown(smooth){
    const list = document.getElementById('chatList');
    if (!list) return;
    requestAnimationFrame(() => list.scrollTo({top: list.scrollHeight, behavior: smooth ? 'smooth' : 'auto'}));
  }

  /* ---------- قائمة المحادثات ---------- */
  function listHTML(){
    const u = me();
    return `<div class="ch-threads">${THREADS.map(k => {
      const rows = CH.msgs[k] || [];
      const last = rows[rows.length - 1];
      const head = headOf(k);
      const un = unreadOf(k);
      const prefix = last && last.sender_id === u.id ? 'أنت: ' : '';
      const bodyTxt = !last ? 'مفيش رسائل لسه'
        : last.kind === 'photo' ? 'صورة'
        : last.kind === 'video' ? 'فيديو'
        : last.kind === 'voice' ? 'رسالة صوتية'
        : (last.body || '');
      const prev = prefix + bodyTxt;
      return `<button class="ch-thread" data-thread="${k}">
        <span class="ch-av">${tIcon(k)}</span>
        <span class="ch-th-main">
          <span class="ch-th-top"><b>${esc2(head ? head.name : tName(k))}</b>
            <span class="ch-th-time">${last ? esc2(fmtListTime(last.created_at)) : ''}</span></span>
          <span class="ch-th-bot"><span class="ch-th-prev">${esc2(prev).slice(0, 64)}</span>
            ${un ? `<span class="ch-badge">${un > 9 ? '٩+' : un}</span>` : ''}</span>
          <span class="ch-th-sub">مسؤول ${esc2(tName(k))}</span>
        </span>
      </button>`;
    }).join('')}</div>`;
  }

  function paintList(){
    const el = document.getElementById('chatThreads');
    if (el) el.innerHTML = listHTML();
  }

  function paintNavBadge(){
    const n = totalUnread();
    CH.unread = n;
    document.querySelectorAll('[data-go="directives"] .count').forEach(el => {
      el.textContent = n > 9 ? '٩+' : String(n);
      el.hidden = n === 0;
    });
  }

  /* ---------- الشاشة ---------- */
  function chatHeader(thread){
    const u = me();
    let title, sub;
    if (isHead(u)) {
      const p = presOf();
      title = p ? p.name : 'الرئيس';
      sub = 'الرئيس';
    } else {
      const h = headOf(thread);
      title = h ? h.name : tName(thread);
      sub = 'مسؤول ' + tName(thread);
    }
    return `<div class="ch-head">
      ${isHead(u) ? '' : `<button class="ch-back" data-chat-back="1" aria-label="رجوع">
        <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg></button>`}
      <span class="ch-av sm">${isHead(u) ? ICON_PRES : tIcon(thread)}</span>
      <div class="ch-head-txt"><b>${esc2(title)}</b><span id="chSub" data-base="${esc2(sub)}">${esc2(sub)}</span></div>
      <button class="ch-mute${CH.muted ? ' off' : ''}" id="chMute" data-mute="1" title="${CH.muted ? 'الصوت مقفول' : 'الصوت مفتوح'}">${CH.muted ? ICON_MUTE : ICON_SOUND}</button>
    </div>`;
  }

  function composerHTML(){
    return `<div class="ch-composer" id="chComposer">
      <button class="ch-ico-btn" id="chAttach" aria-label="إرفاق صورة أو فيديو">
        <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.5 12.6 21a5 5 0 0 1-7-7l8.6-8.6a3.4 3.4 0 0 1 4.8 4.8l-8.4 8.4a1.8 1.8 0 0 1-2.5-2.5l7.7-7.7"/></svg>
      </button>
      <input type="file" id="chFile" accept="image/*,video/*" hidden>
      <input class="ch-input" id="chText" placeholder="اكتب رسالة…" autocomplete="off">
      <button class="ch-send" id="chSend" aria-label="إرسال" hidden disabled>
        <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M3.4 20.4 21 12 3.4 3.6 3.4 10l12.6 2-12.6 2z"/></svg>
      </button>
      <button class="ch-mic" id="chMic" aria-label="تسجيل رسالة صوتية">
        <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0"/><path d="M12 18v3"/></svg>
      </button>
    </div>`;
  }

  function rootHTML(){
    const u = me();
    const thread = CH.open;
    if (!thread) {
      return `<div class="ch-card ch-card-list">
        <div class="ch-body"><div id="chatThreads">${listHTML()}</div></div>
      </div>`;
    }
    return `<div class="ch-card">
      ${chatHeader(thread)}
      <div class="ch-body" id="chatList">${messagesHTML(thread)}</div>
      <div id="chRecWrap"></div>
      ${composerHTML()}
    </div>`;
  }

  function fitCard(){
    const card = document.querySelector('.ch-card');
    if (!card || card.classList.contains('ch-card-list')) return;
    const top = card.getBoundingClientRect().top + (window.scrollY || 0);
    const h = Math.max(360, window.innerHeight - top - 12);
    card.style.height = h + 'px';
  }

  function mount(){
    const root = document.getElementById('chatRoot');
    if (!root || !me()) return;
    const prevMode = CH._mode, prevOpen = CH._open;
    root.innerHTML = rootHTML();
    const mode = CH.open ? 'conv' : 'list';
    if (prevMode && (prevMode !== mode || prevOpen !== CH.open)) {
      const first = root.firstElementChild;
      if (first) first.classList.add(mode === 'conv' ? 'ch-in-fwd' : 'ch-in-back');
    }
    CH._mode = mode; CH._open = CH.open;
    fitCard();
    if (CH.open) { scrollDown(); if (CH.rec) showRecBar(); }
    const txt = document.getElementById('chText');
    if (txt) {
      txt.addEventListener('input', () => {
        const has = txt.value.trim().length > 0;
        const s = document.getElementById('chSend'), m = document.getElementById('chMic');
        if (s) { s.hidden = !has; s.disabled = !has; }
        if (m) m.hidden = has;
        trackTyping(has ? 'text' : null);
      });
      txt.addEventListener('keydown', e => {
        if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendText(); }
      });
    }
    const send = document.getElementById('chSend');
    if (send) send.addEventListener('click', sendText);
    const mic = document.getElementById('chMic');
    if (mic) mic.addEventListener('click', startRec);
    const file = document.getElementById('chFile');
    const att = document.getElementById('chAttach');
    if (att && file) {
      att.addEventListener('click', () => file.click());
      file.addEventListener('change', () => { const f = file.files && file.files[0]; if (f) sendMedia(f); file.value = ''; });
    }
    paintNavBadge();
    paintMute();
    if (CH.open) {
      joinPresence(CH.open);
      if (unreadOf(CH.open) > 0) markRead(CH.open);
    }
    startPoll();
    poll();
    loadReads().then(paintTicks);
    try {
      const on = document.querySelector('.tabs .tab.on');
      if (on && on.parentElement && on.parentElement.scrollWidth > on.parentElement.clientWidth) {
        on.scrollIntoView({inline:'center', block:'nearest'});
      }
    } catch(e){}
  }

  window.addEventListener('resize', () => { if (document.getElementById('chatRoot')) fitCard(); });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible') return;
    if (!document.getElementById('chatRoot')) return;
    if (!CH.joined) { try { if (CH.sub) { sb.removeChannel(CH.sub); CH.sub = null; } } catch(e){} subscribe(); }
    poll();
    loadReads().then(paintTicks);
    if (CH.open && !CH.pc) joinPresence(CH.open);
  });

  /* ---------- إرسال ---------- */
  async function pushMessage(row){
    const { data, error } = await sb.from('chat_messages').insert(row).select().single();
    if (error) { toast('الرسالة مبعتتش: ' + error.message); return null; }
    if (CH.msgs[row.thread] && !CH.msgs[row.thread].some(x => x.id === data.id)) CH.msgs[row.thread].push(data);
    if (CH.open === row.thread) { paint(); scrollDown(true); }
    return data;
  }

  /* طابور إرسال: مفيش رسالة تتوه ولا تخرج من ترتيبها لو كتبت بسرعة */
  function enqueue(job){
    CH.queue.push(job);
    pump();
  }
  async function pump(){
    if (CH.sending) return;
    CH.sending = true;
    while (CH.queue.length) {
      const job = CH.queue.shift();
      try { await job(); } catch(e){}
    }
    CH.sending = false;
  }

  function settle(tmp, data){
    const arr = CH.msgs[tmp.thread] || [];
    const i = arr.findIndex(x => x.id === tmp.id);
    if (i >= 0) arr.splice(i, 1);
    if (!arr.some(x => x.id === data.id)) arr.push(data);
    arr.sort((a, b) => (a.created_at < b.created_at ? -1 : a.created_at > b.created_at ? 1 : 0));
    if (!CH.lastTs || data.created_at > CH.lastTs) CH.lastTs = data.created_at;
    if (CH.open === tmp.thread) { paint(); scrollDown(); } else { paintList(); paintNavBadge(); }
  }

  function sendText(){
    const el = document.getElementById('chText');
    if (!el || !CH.open) return;
    const body = el.value.trim();
    if (!body) return;
    const thread = CH.open;
    el.value = '';
    const sb1 = document.getElementById('chSend'), m1 = document.getElementById('chMic');
    if (sb1) { sb1.hidden = true; sb1.disabled = true; }
    if (m1) m1.hidden = false;
    el.focus();
    trackTyping(null);
    // فقاعة فورية بحالة إرسال
    const tmp = {id: 'tmp-' + crypto.randomUUID(), thread, sender_id: me().id, kind: 'text', body,
                 created_at: new Date().toISOString(), pending: true};
    (CH.msgs[thread] = CH.msgs[thread] || []).push(tmp);
    if (CH.open === thread) { paint(); scrollDown(true); }
    enqueue(async () => {
      const { data, error } = await sb.from('chat_messages').insert({thread, sender_id: me().id, kind: 'text', body}).select().single();
      if (error || !data) {
        tmp.pending = false; tmp.failed = true;
        if (CH.open === thread) paint();
        toast('الرسالة مبعتتش — حاول تاني');
        return;
      }
      settle(tmp, data);
    });
  }

  /* ---------- إرسال صورة: بتتضغط قبل الرفع ---------- */
  async function sendPhoto(file){
    if (!CH.open || CH.busy) return;
    CH.busy = true;
    const list = document.getElementById('chatList');
    const note = document.createElement('div');
    note.className = 'ch-sending';
    note.textContent = 'بيجهز الصورة…';
    if (list) { list.appendChild(note); scrollDown(true); }
    try {
      const r = await MC.compressImage(file);
      const blob = r.blob || file;
      const mime = blob.type || 'image/jpeg';
      const path = CH.open + '/' + crypto.randomUUID() + '.' + MC.extFor(mime);
      const up = await sb.storage.from(BUCKET).upload(path, blob, {contentType: mime, upsert:false});
      if (up.error) throw up.error;
      await signOne(path);
      const row = await pushMessage({thread: CH.open, sender_id: me().id, kind:'photo', media_path: path,
        media_mime: mime, media_bytes: blob.size, width: r.width || null, height: r.height || null});
      if (!row) throw new Error('insert');
    } catch (err) {
      toast('الصورة مبعتتش: ' + (err && err.message ? err.message : 'حاول تاني'));
    } finally {
      if (note.parentNode) note.remove();
      CH.busy = false;
    }
  }

  /* ---------- إرسال فيديو: بنحاول نصغّره، ولو مش ممكن بنرفض بحجم/مدة واضحة ---------- */
  async function sendVideo(file){
    if (!CH.open || CH.busy) return;
    CH.busy = true;
    const list = document.getElementById('chatList');
    const note = document.createElement('div');
    note.className = 'ch-sending';
    note.textContent = 'بيجهز الفيديو… استنى شوية';
    if (list) { list.appendChild(note); scrollDown(true); }
    try {
      const r = await MC.prepareVideo(file);
      if (r.error === 'too_long') { toast('الفيديو أطول من ' + MC.limits.videoMaxSec + ' ثانية — قصّره وجرب تاني'); return; }
      if (r.error === 'too_big') { toast('حجم الفيديو أكبر من ' + Math.round(MC.limits.videoMaxBytes / 1048576) + ' ميجا — جرب فيديو أقصر'); return; }
      const blob = r.blob || file;
      const mime = (blob.type && blob.type.indexOf('video/') === 0) ? blob.type : (r.type || 'video/mp4');
      const path = CH.open + '/' + crypto.randomUUID() + '.' + MC.extFor(mime);
      const up = await sb.storage.from(BUCKET).upload(path, blob, {contentType: mime, upsert:false});
      if (up.error) throw up.error;
      await signOne(path);
      const row = await pushMessage({thread: CH.open, sender_id: me().id, kind:'video', media_path: path,
        media_mime: mime, media_bytes: blob.size, width: r.width || null, height: r.height || null,
        duration_ms: Math.round((r.duration || 0) * 1000)});
      if (!row) throw new Error('insert');
    } catch (err) {
      toast('الفيديو مبعتش: ' + (err && err.message ? err.message : 'حاول تاني'));
    } finally {
      if (note.parentNode) note.remove();
      CH.busy = false;
    }
  }

  function sendMedia(file){
    const t = (file && file.type) || '';
    if (t.indexOf('video/') === 0) return sendVideo(file);
    return sendPhoto(file);
  }

  /* ---------- الرسائل الصوتية ---------- */
  function pickMime(){
    const list = ['audio/webm;codecs=opus','audio/webm','audio/mp4','audio/aac','audio/ogg;codecs=opus'];
    for (const t of list) {
      try { if (window.MediaRecorder && MediaRecorder.isTypeSupported(t)) return t; } catch(e){}
    }
    return '';
  }

  async function startRec(){
    if (CH.rec || !CH.open) return;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !window.MediaRecorder) {
      toast('المتصفح ده مش بيسجل صوت'); return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({audio:true});
      const mime = pickMime();
      const mr = mime ? new MediaRecorder(stream, {mimeType: mime}) : new MediaRecorder(stream);
      const chunks = [];
      mr.ondataavailable = e => { if (e.data && e.data.size) chunks.push(e.data); };
      CH.rec = {mr, stream, started: Date.now(), chunks, timer: null};
      mr.start();
      trackTyping('voice');
      showRecBar();
      CH.rec.timer = setInterval(() => {
        const t = document.getElementById('chRecT');
        if (t && CH.rec) t.textContent = fmtDur(Date.now() - CH.rec.started);
      }, 250);
    } catch (err) {
      toast('مش قادر أوصل للميكروفون — اسمح للمتصفح بالوصول');
    }
  }

  function showRecBar(){
    const wrap = document.getElementById('chRecWrap');
    const comp = document.getElementById('chComposer');
    if (!wrap || !comp) return;
    wrap.innerHTML = `<div class="ch-rec" id="chRec">
      <span class="ch-rec-dot"></span>
      <span class="ch-rec-t" id="chRecT">${fmtDur(CH.rec ? Date.now() - CH.rec.started : 0)}</span>
      <span class="ch-rec-hint">بيسجل…</span>
      <button class="ch-rec-cancel" id="chRecCancel">إلغاء</button>
      <button class="ch-rec-send" id="chRecSend">إرسال</button>
    </div>`;
    comp.style.display = 'none';
    const c = document.getElementById('chRecCancel'), s = document.getElementById('chRecSend');
    if (c) c.addEventListener('click', () => stopRec(false));
    if (s) s.addEventListener('click', () => stopRec(true));
  }

  function stopRec(send){
    const rec = CH.rec;
    if (!rec) return;
    const durMs = Date.now() - rec.started;
    clearInterval(rec.timer);
    const finish = async blob => {
      try { rec.stream.getTracks().forEach(t => t.stop()); } catch(e){}
      CH.rec = null;
      trackTyping(null);
      const wrap = document.getElementById('chRecWrap');
      const comp = document.getElementById('chComposer');
      if (wrap) wrap.innerHTML = '';
      if (comp) comp.style.display = '';
      if (!send || !blob) return;
      if (durMs < 500) { toast('التسجيل قصير جدًا'); return; }
      const type = blob.type || 'audio/webm';
      const ext = type.indexOf('mp4') >= 0 ? 'm4a' : type.indexOf('ogg') >= 0 ? 'ogg' : 'webm';
      const path = CH.open + '/' + crypto.randomUUID() + '.' + ext;
      const up = await sb.storage.from(BUCKET).upload(path, blob, {contentType: type, upsert:false});
      if (up.error) { toast('الرسالة الصوتية مبعتتش: ' + up.error.message); return; }
      await signOne(path);
      await pushMessage({thread: CH.open, sender_id: me().id, kind:'voice', media_path: path,
        media_mime: type, media_bytes: blob.size, duration_ms: durMs});
    };
    try {
      rec.mr.onstop = () => finish(new Blob(rec.chunks, {type: rec.mr.mimeType || 'audio/webm'}));
      rec.mr.stop();
    } catch (e) { finish(null); }
  }

  /* ---------- تشغيل الصوت ---------- */
  function paintPlayState(){
    document.querySelectorAll('.ch-play').forEach(b => {
      const id = b.getAttribute('data-play');
      const on = CH.playing && CH.playing.id === id;
      b.innerHTML = on
        ? '<svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>'
        : '<svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>';
      b.classList.toggle('on', !!on);
    });
    document.querySelectorAll('.ch-dur').forEach(d => {
      const id = d.getAttribute('data-dur');
      const bub = d.closest('[data-voice]');
      const total = bub ? Number(bub.getAttribute('data-len') || 0) : 0;
      if (CH.playing && CH.playing.id === id) d.textContent = fmtDur(CH.playing.audio.currentTime * 1000);
      else d.textContent = fmtDur(total);
    });
  }

  function togglePlay(id, retried){
    const bub = document.querySelector('[data-voice="' + id + '"]');
    if (!bub) return;
    const src = bub.getAttribute('data-src');
    if (!src) {
      if (retried) { voiceFail(bub); return; }
      resign(bub.getAttribute('data-path')).then(url => {
        if (!url) { voiceFail(bub); return; }
        bub.setAttribute('data-src', url);
        bub.classList.remove('failed');
        togglePlay(id, true);
      });
      return;
    }
    if (CH.playing && CH.playing.id === id) {
      CH.playing.audio.pause();
      CH.playing = null;
      const p = document.querySelector('[data-prog="' + id + '"]');
      if (p) p.style.width = '0%';
      paintPlayState();
      return;
    }
    if (CH.playing) { try { CH.playing.audio.pause(); } catch(e){} }
    const audio = new Audio(src);
    audio.preload = 'auto';
    CH.playing = {id, audio};
    const total = Number(bub.getAttribute('data-len') || 0) || 1;
    audio.addEventListener('timeupdate', () => {
      const p = document.querySelector('[data-prog="' + id + '"]');
      if (p) p.style.width = Math.min(100, (audio.currentTime * 1000 / total) * 100) + '%';
      paintPlayState();
    });
    audio.addEventListener('ended', () => {
      const p = document.querySelector('[data-prog="' + id + '"]');
      if (p) p.style.width = '0%';
      CH.playing = null;
      paintPlayState();
    });
    const onErr = () => {
      try { audio.pause(); } catch(e){}
      CH.playing = null; paintPlayState();
      if (retried) { voiceFail(bub); return; }
      if (bub.dataset.recovering === '1') return;
      bub.dataset.recovering = '1';
      resign(bub.getAttribute('data-path')).then(url => {
        delete bub.dataset.recovering;
        if (!url) { voiceFail(bub); return; }
        bub.setAttribute('data-src', url);
        bub.classList.remove('failed');
        togglePlay(id, true);
      });
    };
    audio.addEventListener('error', onErr);
    audio.play().catch(err => {
      if (err && err.name === 'NotAllowedError') { CH.playing = null; paintPlayState(); toast('اضغط على زرار التشغيل تاني'); return; }
      onErr();
    });
    paintPlayState();
  }

  /* ---------- عارض الصور ---------- */
  function openViewer(path){
    const url = CH.urls[path];
    if (!url) return;
    const v = document.createElement('div');
    v.className = 'ch-viewer';
    v.innerHTML = `<img src="${esc2(url)}" alt="صورة"><button class="ch-viewer-x" aria-label="إغلاق">✕</button>`;
    v.addEventListener('click', () => v.remove());
    document.body.appendChild(v);
  }

  /* ---------- الأحداث ---------- */
  /* صورة الرابط بتاعها انتهى أو فشلت → نجدد مرة، وبعدها بلوك واضح */
  document.addEventListener('error', e => {
    const img = e.target;
    if (!img || img.tagName !== 'IMG' || !img.classList || !img.classList.contains('ch-img')) return;
    const path = img.getAttribute('data-img');
    if (!path) return;
    if (img.dataset.retry === '1') { if (img.isConnected) img.outerHTML = imgFailHTML(path); return; }
    img.dataset.retry = '1';
    resign(path).then(url => {
      if (url && img.isConnected) { img.src = url; return; }
      if (img.isConnected) img.outerHTML = imgFailHTML(path);
    });
  }, true);

  document.addEventListener('click', e => {
    const rt = e.target.closest('[data-retry]');
    if (rt) {
      e.preventDefault();
      const path = rt.getAttribute('data-retry');
      rt.outerHTML = `<div class="ch-img ph">بجدد الرابط…</div>`;
      resign(path).then(url => { if (!url) toast('مش قادر أجيب الصورة'); paint(); });
      return;
    }
    const th = e.target.closest('[data-thread]');
    if (th) { e.preventDefault(); openThread(th.getAttribute('data-thread')); return; }
    const back = e.target.closest('[data-chat-back]');
    if (back) { e.preventDefault(); CH.open = null; leavePresence(); mount(); return; }
    const play = e.target.closest('[data-play]');
    if (play) { e.preventDefault(); togglePlay(play.getAttribute('data-play')); return; }
    const mute = e.target.closest('[data-mute]');
    if (mute) {
      e.preventDefault();
      CH.muted = !CH.muted;
      try { localStorage.setItem('chat-mute', CH.muted ? '1' : '0'); } catch(err){}
      if (!CH.muted) { unlockAudio(); ping(); }
      paintMute();
      return;
    }
    const img = e.target.closest('[data-img]');
    if (img) { e.preventDefault(); openViewer(img.getAttribute('data-img')); return; }
  });

  async function openThread(thread){
    CH.open = thread;
    if (!CH.loaded) await loadAll();
    mount();
    scrollDown();
    markRead(thread);
    paintList();
  }

  /* ---------- داخل تاب القسم ---------- */
  window.opsDirectives = function(cfg){
    const u = me();
    if (!u) return '';
    const key = cfg && cfg.key;
    if (key !== CH.lastCfg) { CH.lastCfg = key; if (!isHead(u)) CH.open = null; }
    if (isHead(u)) CH.open = u.section || key;

    if (!CH.loaded) loadAll().then(() => { mount(); if (CH.open) scrollDown(); });
    subscribe();
    setTimeout(mount, 0);
    return `<div id="chatRoot"></div>`;
  };

  /* ---------- صفحة للرئيس والمدير: كل المحادثات في مكان واحد ---------- */
  (function navEntry(){
    const origNav = window.navFor;
    if (typeof origNav === 'function' && !window.__chatNav) {
      window.navFor = function(u){
        const list = origNav(u);
        if (u && (u.role === 'president' || u.role === 'manager')) {
          const item = {key:'directives', label:'التوجيهات الإدارية',
            icon:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" width="1em" height="1em" style="width:1em;height:1em;vertical-align:-0.14em" aria-hidden="true"><path d="M21 11.5a8.4 8.4 0 0 1-9 8.4 9 9 0 0 1-3.9-.9L3 21l1.9-4.9A8.4 8.4 0 0 1 12 3.1a8.4 8.4 0 0 1 9 8.4Z"/></svg>',
            count: totalUnread() || null};
          const i = list.findIndex(x => x.key === 'people');
          if (i >= 0) list.splice(i + 1, 0, item); else list.push(item);
        }
        return list;
      };
      window.__chatNav = true;
    }
    /* رأس الصفحة داخل تاب القسم يبقى خاص بالمحادثة */
    const origOps = window.opsPage;
    if (typeof origOps === 'function' && !window.__chatOpsPage) {
      window.opsPage = function(u, tab){
        const cfg = (typeof OPS !== 'undefined') ? OPS[u && u.section] : null;
        if (tab === 'directives' && cfg && u && (u.role === 'president' || u.role === 'manager' || u.role === 'head')) {
          return tabBar(OPS_TABS, 'directives', 'section') + window.opsDirectives(cfg);
        }
        return origOps.apply(this, arguments);
      };
      window.__chatOpsPage = true;
    }
    if (typeof TITLES === 'object') TITLES.directives = () => 'التوجيهات';
    const origContent = window.content;
    if (typeof origContent === 'function' && !window.__chatPage) {
      window.content = function(u, page, sec){
        if (page === 'directives' && u && (u.role === 'president' || u.role === 'manager')) {
          CH.open = null;
          if (!CH.loaded) loadAll().then(mount);
          subscribe();
          setTimeout(mount, 0);
          return pageHead('التوجيهات الإدارية', 'محادثاتك مع مسؤولي الأقسام — نص وصور ورسائل صوتية.')
            + `<div id="chatRoot"></div>`;
        }
        return origContent(u, page, sec);
      };
      window.__chatPage = true;
    }
  })();

  /* أنماط المحادثة */
  (function styles(){
    if (document.getElementById('chat-css')) return;
    const css = `
    .ch-card-list{height:auto!important;max-height:calc(100vh - 190px)}
    .ch-card-list .ch-body{overflow:visible}
    .ch-card{background:var(--white);border:1px solid var(--line);border-radius:var(--radius);box-shadow:var(--shadow);
      display:flex;flex-direction:column;overflow:hidden;height:calc(100vh - 190px);min-height:360px}
    @media (max-width:520px){ .ch-card{border-radius:12px} }
    .ch-head{display:flex;align-items:center;gap:9px;padding:10px 12px;border-bottom:1px solid var(--line-2);background:#f4f1e2;flex:none}
    .ch-head-txt{min-width:0}
    .ch-head-txt b{display:block;font-size:13px;line-height:1.4;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .ch-head-txt span{font-size:10.5px;color:var(--muted)}
    .ch-av{width:36px;height:36px;border-radius:12px;background:var(--forest-3);color:var(--forest);display:grid;place-items:center;flex:none;font-size:16px}
    .ch-av svg{width:17px;height:17px}
    .ch-av.sm{width:32px;height:32px;border-radius:10px;font-size:15px}
    .ch-back{border:1px solid var(--line);background:var(--white);color:var(--forest);width:28px;height:28px;border-radius:9px;
      display:grid;place-items:center;flex:none;padding:0}
    .ch-body{flex:1;overflow-y:auto;overflow-x:hidden;padding:12px 12px 8px;background:
      radial-gradient(circle at 18% 12%, rgba(10,77,57,.035), transparent 42%),
      radial-gradient(circle at 82% 78%, rgba(176,140,58,.06), transparent 45%), #eaf0e3;
      display:flex;flex-direction:column;gap:7px;-webkit-overflow-scrolling:touch}
    .ch-body > *:first-child{margin-top:auto}
    .ch-day{text-align:center;margin:6px 0 2px}
    .ch-day span{background:rgba(22,36,29,.06);color:var(--muted);font-size:10px;padding:3px 10px;border-radius:20px}
    .ch-row{display:flex;max-width:100%}
    .ch-row.me{justify-content:flex-end}
    .ch-row.them{justify-content:flex-start}
    .ch-bub{max-width:78%;border-radius:14px;padding:7px 10px 5px;box-shadow:0 1px 2px rgba(22,36,29,.07);position:relative}
    .ch-bub.in{background:var(--white);border:1px solid var(--line-2);border-top-right-radius:5px}
    .ch-bub.out{background:var(--forest);color:#f2f7f3;border-top-left-radius:5px}
    .ch-who{font-size:10px;font-weight:700;color:var(--gold);margin-bottom:2px}
    .ch-txt{font-size:12.5px;line-height:1.65;white-space:pre-wrap;overflow-wrap:anywhere}
    .ch-meta{display:flex;justify-content:flex-end;margin-top:1px}
    .ch-t{font-size:9px;opacity:.62;letter-spacing:.2px}
    .ch-bub.out .ch-t{color:#dff0e6}
    .ch-photo{padding:4px 4px 3px;background:var(--white);border:1px solid var(--line-2);max-width:70%}
    .ch-photo.out{background:var(--forest);border-color:var(--forest)}
    .ch-img{display:block;width:100%;max-width:210px;border-radius:11px;cursor:pointer}
    .ch-vid{max-width:240px;background:#000;min-height:120px}
    .ch-img.ph{height:110px;background:var(--forest-3);display:grid;place-items:center;font-size:10px;color:var(--muted)}
    .ch-voice{min-width:180px}
    .ch-vrow{display:flex;align-items:center;gap:8px;padding:1px 0 2px}
    .ch-play{width:27px;height:27px;border-radius:50%;border:0;flex:none;display:grid;place-items:center;
      background:rgba(15,81,50,.11);color:var(--forest);padding:0}
    .ch-bub.out .ch-play{background:rgba(255,255,255,.18);color:#fff}
    .ch-vmain{flex:1;min-width:0}
    .ch-wave{display:flex;align-items:flex-end;gap:2px;height:15px;overflow:hidden}
    .ch-track{height:2px;border-radius:2px;background:rgba(10,77,57,.12);margin-top:3px;overflow:hidden}
    .ch-bub.out .ch-track{background:rgba(255,255,255,.24)}
    .ch-prog{display:block;height:100%;width:0;background:var(--forest);border-radius:2px;transition:width .2s linear}
    .ch-bub.out .ch-prog{background:#eaf3ed}
    .ch-wave i{flex:1;background:rgba(15,81,50,.30);border-radius:2px;min-width:2px}
    .ch-bub.out .ch-wave i{background:rgba(255,255,255,.42)}
    .ch-dur{font-size:9.5px;opacity:.72;flex:none;font-variant-numeric:tabular-nums}
    .ch-composer{display:flex;align-items:center;gap:6px;padding:8px 9px;border-top:1px solid var(--line-2);background:var(--white);flex:none}
    .ch-input{flex:1;min-width:0;border:1px solid var(--line);background:#f6f3e6;border-radius:20px;padding:9px 13px;font-size:12.5px;outline:none}
    .ch-input:focus{border-color:var(--forest-2);background:var(--white);box-shadow:0 0 0 3px rgba(15,107,79,.08)}
    .ch-ico-btn,.ch-mic,.ch-send{width:34px;height:34px;border-radius:50%;border:0;display:grid;place-items:center;flex:none;padding:0}
    .ch-ico-btn{background:transparent;color:var(--muted)}
    .ch-ico-btn:hover{color:var(--forest)}
    .ch-mic,.ch-send{background:var(--forest);color:#fff}
    .ch-mic[hidden],.ch-send[hidden]{display:none!important}
    .ch-send[disabled]{opacity:.45}
    .ch-bub.pending{opacity:.7}
    .ch-bub.failed{border:1px solid var(--red)!important;background:#fdf1ef!important;color:var(--ink)!important}
    .ch-pend{font-size:10px;opacity:.7;margin-left:4px;line-height:1}
    .ch-ticks{display:inline-flex;align-items:center;margin-left:5px;color:#cfe3d8;opacity:.85}
    .ch-ticks.read{color:#9fe0bf;opacity:1}
    .ch-head-txt span.typing{color:var(--forest-2);font-weight:600}
    .ch-mute{margin-right:auto;width:30px;height:30px;border-radius:9px;border:1px solid var(--line);
      background:var(--white);color:var(--forest);display:grid;place-items:center;flex:none;padding:0}
    .ch-mute.off{color:var(--muted);background:#eeeade}
    .ch-fail{color:var(--red);font-weight:800;font-size:10px;margin-left:4px}
    .ch-empty-ico svg{width:26px;height:26px}
    .ch-rec{display:flex;align-items:center;gap:8px;padding:9px 12px;border-top:1px solid var(--line-2);background:#fdf6f4;flex:none}
    .ch-rec-dot{width:8px;height:8px;border-radius:50%;background:#c0392b;animation:chpulse 1.1s infinite;flex:none}
    @keyframes chpulse{0%,100%{opacity:1}50%{opacity:.25}}
    .ch-rec-t{font-size:12px;font-weight:700;font-variant-numeric:tabular-nums;color:#a5433a}
    .ch-rec-hint{font-size:10.5px;color:var(--muted)}
    .ch-rec-cancel{margin-right:auto;background:transparent;border:0;color:var(--muted);font-size:11.5px}
    .ch-rec-send{background:var(--forest);color:#fff;border:0;border-radius:20px;padding:6px 14px;font-size:11.5px;font-weight:600}
    .ch-sending{align-self:center;font-size:10.5px;color:var(--muted);background:rgba(22,36,29,.06);padding:3px 10px;border-radius:20px}
    .ch-empty{margin:auto;text-align:center;padding:22px 16px}
    .ch-empty-ico{font-size:26px;opacity:.5;margin-bottom:6px}
    .ch-empty-t{font-size:13px;font-weight:700;margin-bottom:3px}
    .ch-empty-s{font-size:11px;color:var(--muted)}
    .ch-threads{display:flex;flex-direction:column;gap:2px}
    .ch-thread{display:flex;align-items:center;gap:10px;padding:11px 4px;border:0;border-bottom:1px solid var(--line-2);
      background:transparent;text-align:right;width:100%}
    .ch-thread:last-child{border-bottom:0}
    .ch-thread:hover{background:#f6f3e6}
    .ch-th-main{flex:1;min-width:0;display:block}
    .ch-th-top{display:flex;align-items:baseline;justify-content:space-between;gap:8px}
    .ch-th-top b{font-size:12.5px;font-weight:700}
    .ch-th-time{font-size:9.5px;color:var(--muted);flex:none}
    .ch-th-bot{display:flex;align-items:center;gap:8px;margin-top:1px}
    .ch-th-prev{font-size:11px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;flex:1;min-width:0}
    .ch-th-sub{display:block;font-size:9.5px;color:#9aa8a0;margin-top:1px}
    .ch-badge{background:var(--forest);color:#fff;font-size:9.5px;min-width:17px;height:17px;border-radius:9px;
      display:grid;place-items:center;padding:0 5px;flex:none}
    .ch-viewer{position:fixed;inset:0;background:rgba(10,20,16,.94);z-index:90;display:grid;place-items:center;padding:16px}
    .ch-viewer img{max-width:100%;max-height:100%;border-radius:10px;object-fit:contain}
    .ch-viewer-x{position:absolute;top:14px;left:14px;width:34px;height:34px;border-radius:50%;border:0;
      background:rgba(255,255,255,.16);color:#fff;font-size:15px}
    `;
    const st = document.createElement('style');
    st.id = 'chat-css'; st.textContent = css;
    document.head.appendChild(st);
  })();

  /* ---------- تنضيف ملفات الميديا اللي القاعدة طلبت مسحها (أقدم من ٣٠ يوم) ---------- */
  async function purgeQueuedMedia(){
    try {
      const { data, error } = await sb.from('media_purge_queue').select('id,path').is('deleted_at', null).limit(50);
      if (error || !data || !data.length) return;
      const rows = data.filter(r => r && r.path);
      if (!rows.length) return;
      const del = await sb.storage.from(BUCKET).remove(rows.map(r => r.path));
      if (del.error) return;
      await sb.from('media_purge_queue').update({deleted_at: new Date().toISOString()}).in('id', rows.map(r => r.id));
    } catch (e) {}
  }
  setTimeout(purgeQueuedMedia, 4000);

  window.CHAT = {
    reload: async () => { CH.loaded = false; await loadAll(); mount(); },
    purge: purgeQueuedMedia,
    state: () => ({muted: CH.muted, pings: CH.pings, ac: AC ? AC.state : 'none', open: CH.open})
  };
})();
