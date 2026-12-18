/* ui-motion-v1.js — انتقالات بين الشاشات: شريحة قصيرة + تلاشي خفيف
   الهيدر وشريط التابات ثابتين، المحتوى بس هو اللي يتحرك. */
(function(){
  'use strict';
  var NAV = '[data-go],[data-tab],[data-login],[data-report],[data-ops-back]';
  var PRE = null;

  function reduced(){
    try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch(e){ return false; }
  }
  function snap(){
    var on = document.querySelector('.tabs .tab.on');
    var nav = document.querySelector('.nav-btn.active');
    var h = document.querySelector('.topbar h2');
    return {
      tab: on ? (on.dataset.tab || '') : '',
      nav: nav ? (nav.dataset.go || '') : '',
      title: h ? h.textContent.trim() : ''
    };
  }
  function toTop(){
    window.scrollTo({top: 0, left: 0, behavior: 'auto'});
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
  }

  document.addEventListener('click', function(e){
    var el = e.target.closest(NAV);
    if (!el) return;
    var dir = 1;
    if (el.hasAttribute('data-ops-back')) {
      dir = -1;
    } else if (el.hasAttribute('data-tab')) {
      var row = el.closest('.tabs');
      if (row) {
        var tabs = Array.prototype.slice.call(row.querySelectorAll('.tab'));
        var from = tabs.findIndex(function(t){ return t.classList.contains('on'); });
        var to = tabs.indexOf(el);
        if (from > -1 && to > -1 && to !== from) dir = to > from ? 1 : -1;
      }
    }
    PRE = {before: snap(), dir: dir};
    toTop();
    setTimeout(toTop, 0);
    requestAnimationFrame(toTop);
  }, true);

  function apply(){
    if (!PRE) return;
    var page = document.querySelector('.page');
    var pre = PRE; PRE = null;
    if (!page) return;
    var after = snap();
    if (pre.before.tab === after.tab && pre.before.nav === after.nav && pre.before.title === after.title) return;
    toTop();
    requestAnimationFrame(toTop);
    if (reduced()) return;
    var cls = pre.dir < 0 ? 'pg-in-back' : 'pg-in-fwd';
    Array.prototype.forEach.call(page.children, function(el){
      if (el.classList.contains('tabs') || el.classList.contains('page-head')) return;
      el.classList.add(cls);
    });
  }

  var orig = window.render;
  if (typeof orig === 'function') {
    window.render = function(){
      var out = orig.apply(this, arguments);
      try { apply(); } catch(err){}
      return out;
    };
  }
})();
