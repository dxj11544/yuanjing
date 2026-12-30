/* ui.js —— 通用 UI：图标、弹层、Toast、格式化、主题与背景 */
(function (global) {
  'use strict';
  var SY = global.SY;
  var C = SY.COPY;

  var ICONS = {
    back: '<path d="M15 5L8 12l7 7"/>',
    chevron: '<path d="M9 5l7 7-7 7"/>',
    home: '<path d="M4 11l8-7 8 7v9H4z"/><path d="M10 20v-6h4v6"/>',
    meditate: '<circle cx="12" cy="6" r="2.4"/><path d="M4 18c2.6-3.2 5.2-3.2 8-3.2s5.4 0 8 3.2"/><path d="M8 14l4-2 4 2"/>',
    note: '<path d="M6 3h9l4 4v14H6z"/><path d="M15 3v4h4"/><path d="M9 12h7M9 16h5"/>',
    me: '<circle cx="12" cy="8" r="3.4"/><path d="M5 20c1.6-3.6 4-5 7-5s5.4 1.4 7 5"/>',
    incense: '<path d="M12 3v9"/><path d="M8.6 12h6.8l1.2 9H7.4z"/><path d="M12 6c1.6-1 1.6-2.4 0-3.4"/>',
    lotus: '<path d="M12 5c2 2.2 2.6 4.6 0 7.4C9.4 9.6 10 7.2 12 5z"/><path d="M5 10c2.6.2 4.4 1.8 5 4.6C7.2 14.4 5.4 12.8 5 10z"/><path d="M19 10c-.4 2.8-2.2 4.4-5 4.6.6-2.8 2.4-4.4 5-4.6z"/><path d="M4 16c2.6 3.4 5.4 4.6 8 4.6s5.4-1.2 8-4.6"/>',
    calendar: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>',
    heart: '<path d="M12 20s-7-4.4-7-9a4 4 0 017-2.6A4 4 0 0119 11c0 4.6-7 9-7 9z"/>',
    wall: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18M3 15h18M9 5v5M15 10v5M9 15v4"/>',
    gate: '<path d="M4 21V9l8-5 8 5v12"/><path d="M9 21v-7h6v7"/><path d="M4 12h16"/>',
    check: '<path d="M5 13l4 4L19 7"/>',
    moon: '<path d="M20 14.5A8.5 8.5 0 019.5 4A8.5 8.5 0 1020 14.5z"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M19 5l-1.5 1.5M6.5 17.5L5 19"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M12 3v2.4M12 18.6V21M3 12h2.4M18.6 12H21M5.6 5.6l1.7 1.7M16.7 16.7l1.7 1.7M18.4 5.6l-1.7 1.7M7.3 16.7l-1.7 1.7"/>',
    music: '<path d="M9 18V6l10-2v12"/><circle cx="7" cy="18" r="2.2"/><circle cx="17" cy="16" r="2.2"/>',
    mute: '<path d="M9 18V6l10-2v12"/><path d="M4 4l16 16"/>',
    download: '<path d="M12 4v10"/><path d="M8 11l4 4 4-4"/><path d="M5 19h14"/>',
    trash: '<path d="M4 7h16"/><path d="M9 7V5h6v2"/><path d="M6 7l1 13h10l1-13"/>',
    report: '<path d="M12 4l8 15H4z"/><path d="M12 10v4M12 16.4v.2"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
    seat: '<ellipse cx="12" cy="14" rx="7" ry="3.2"/><path d="M9 8.6c0-1.8 1.3-3 3-3s3 1.2 3 3"/>',
    clock: '<circle cx="12" cy="12" r="8"/><path d="M12 8v4.4l3 1.8"/>',
    users: '<circle cx="9" cy="9" r="3"/><path d="M3 19c1.2-2.8 3.2-4 6-4s4.8 1.2 6 4"/><path d="M16 6.4A3 3 0 0118 12"/>',
    lock: '<rect x="5" y="10" width="14" height="10" rx="2"/><path d="M8 10V8a4 4 0 018 0v2"/>',
    back2: '<path d="M19 12H5"/><path d="M11 6l-6 6 6 6"/>'
  };

  function icon(name, cls) {
    var p = ICONS[name] || ICONS.note;
    return '<svg class="' + (cls || '') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>';
  }

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function pad2(n) { return (n < 10 ? '0' : '') + n; }

  function dateKeyOf(ts) {
    var d = new Date(typeof ts === 'number' ? ts : Date.now());
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }
  function monthKeyOf(ts) {
    var d = new Date(typeof ts === 'number' ? ts : Date.now());
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1);
  }
  function startOfDay(ts) {
    var d = new Date(ts);
    d.setHours(0, 0, 0, 0);
    return d.getTime();
  }
  function fmtDate(ts) {
    if (!ts) return '—';
    var d = new Date(ts);
    return d.getFullYear() + '年' + (d.getMonth() + 1) + '月' + d.getDate() + '日';
  }
  function fmtDateTime(ts) {
    if (!ts) return '—';
    var d = new Date(ts);
    return fmtDate(ts) + ' ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes());
  }
  function fmtRelative(ts) {
    if (!ts) return '刚刚';
    var diff = Date.now() - ts;
    if (diff < 0) diff = 0;
    var min = Math.floor(diff / 60000);
    if (min < 1) return '刚刚';
    if (min < 60) return min + ' 分钟前';
    var h = Math.floor(min / 60);
    if (h < 24) return h + ' 小时前';
    var d = Math.floor(h / 24);
    if (d < 30) return d + ' 天前';
    var mo = Math.floor(d / 30);
    if (mo < 12) return mo + ' 个月前';
    return Math.floor(mo / 12) + ' 年前';
  }
  function fmtDuration(sec) {
    sec = Math.max(0, Math.round(sec));
    var m = Math.floor(sec / 60), s = sec % 60;
    return pad2(m) + ':' + pad2(s);
  }
  function fmtMinutes(min) {
    min = Math.max(0, Math.round(min));
    if (min < 60) return min + ' 分钟';
    var h = Math.floor(min / 60), m = min % 60;
    return m ? (h + ' 小时 ' + m + ' 分钟') : (h + ' 小时');
  }

  SY.util = {
    dateKeyOf: dateKeyOf, monthKeyOf: monthKeyOf, startOfDay: startOfDay,
    fmtDate: fmtDate, fmtDateTime: fmtDateTime, fmtRelative: fmtRelative,
    fmtDuration: fmtDuration, fmtMinutes: fmtMinutes, pad2: pad2
  };

  /* ---------- Toast（同时只显示一条，不堆叠） ---------- */
  var toastEl = null;
  var toastTimer = 0;
  function toast(msg, opt) {
    opt = opt || {};
    var host = document.getElementById('toastHost');
    if (!host) return;
    if (toastTimer) { clearTimeout(toastTimer); toastTimer = 0; }
    if (toastEl && toastEl.parentNode) toastEl.parentNode.removeChild(toastEl);
    var el = document.createElement('div');
    el.className = 'toast';
    el.setAttribute('role', 'status');
    el.setAttribute('aria-live', 'polite');
    var body = '<div class="toast-title">' + esc(msg) + '</div>';
    if (opt.sub) body += '<div class="toast-body">' + esc(opt.sub) + '</div>';
    el.innerHTML = body;
    host.appendChild(el);
    toastEl = el;
    var reduce = document.documentElement.getAttribute('data-reduce') === '1';
    if (reduce) { el.classList.add('is-on'); }
    else {
      requestAnimationFrame(function () { el.classList.add('is-on'); });
    }
    var stay = typeof opt.duration === 'number' ? opt.duration : 2400;
    toastTimer = setTimeout(function () {
      el.classList.remove('is-on');
      el.classList.add('is-out');
      setTimeout(function () {
        if (el.parentNode) el.parentNode.removeChild(el);
        if (toastEl === el) toastEl = null;
      }, reduce ? 1 : 220);
    }, stay);
  }

  /* ---------- 顶部提示条 ---------- */
  var barEl = null;
  function bar(msg, ms) {
    var host = document.getElementById('barHost');
    if (!host) return;
    if (barEl && barEl.parentNode) barEl.parentNode.removeChild(barEl);
    var el = document.createElement('div');
    el.className = 'bar';
    el.setAttribute('role', 'status');
    el.textContent = msg;
    host.appendChild(el);
    barEl = el;
    if (ms) {
      setTimeout(function () {
        if (el.parentNode) el.parentNode.removeChild(el);
        if (barEl === el) barEl = null;
      }, ms);
    }
  }

  /* ---------- 底部弹层 ---------- */
  var sheetState = { host: null, keyHandler: null, lastFocus: null, onClose: null };
  function closeSheet() {
    var host = sheetState.host || document.getElementById('sheetHost');
    if (!host || host.hasAttribute('hidden')) return;
    var done = sheetState.onClose;
    sheetState.onClose = null;
    host.classList.remove('is-on');
    host.classList.add('is-out');
    document.removeEventListener('keydown', sheetState.keyHandler, true);
    var reduce = document.documentElement.getAttribute('data-reduce') === '1';
    setTimeout(function () {
      host.setAttribute('hidden', '');
      host.classList.remove('is-out');
      host.innerHTML = '';
      if (sheetState.lastFocus && sheetState.lastFocus.focus) {
        try { sheetState.lastFocus.focus(); } catch (e) { }
      }
      sheetState.host = null;
      if (done) done();
    }, reduce ? 1 : 200);
  }

  function sheet(opt) {
    opt = opt || {};
    var host = document.getElementById('sheetHost');
    if (!host) return;
    if (sheetState.host) closeSheet();
    sheetState.host = host;
    sheetState.lastFocus = document.activeElement;
    host.removeAttribute('hidden');
    host.classList.remove('is-out');
    var cancelText = opt.cancel === null ? null : (opt.cancel || '取消');
    var okText = opt.ok || '好';
    var html = '<div class="sheet-mask" data-sheet-mask="1"></div>' +
      '<div class="sheet" role="dialog" aria-modal="true" aria-labelledby="sheetTitle">' +
      '<h2 class="sheet-title" id="sheetTitle">' + esc(opt.title || '') + '</h2>' +
      (opt.body ? '<div class="sheet-body">' + esc(opt.body) + '</div>' : '') +
      '<div class="sheet-actions">' +
      (cancelText ? '<button class="btn btn-2" data-sheet-cancel="1">' + esc(cancelText) + '</button>' : '') +
      '<button class="btn" data-sheet-ok="1">' + esc(okText) + '</button>' +
      '</div></div>';
    host.innerHTML = html;
    var panel = host.querySelector('.sheet');
    var btnOk = host.querySelector('[data-sheet-ok]');
    var btnCancel = host.querySelector('[data-sheet-cancel]');
    var mask = host.querySelector('[data-sheet-mask]');

    function onKey(e) {
      if (e.key === 'Escape') {
        e.preventDefault();
        if (sheetState.onClose) return;
        sheetState.onClose = function () { if (opt.onCancel) opt.onCancel(); };
        closeSheet();
      } else if (e.key === 'Tab') {
        var focusables = panel.querySelectorAll('button');
        if (!focusables.length) return;
        var first = focusables[0], last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    }
    sheetState.keyHandler = onKey;
    document.addEventListener('keydown', onKey, true);
    mask.addEventListener('click', function () {
      if (sheetState.onClose) return;
      sheetState.onClose = function () { if (opt.onCancel) opt.onCancel(); };
      closeSheet();
    });
    if (btnCancel) {
      btnCancel.addEventListener('click', function () {
        if (sheetState.onClose) return;
        sheetState.onClose = function () { if (opt.onCancel) opt.onCancel(); };
        closeSheet();
      });
    }
    btnOk.addEventListener('click', function () {
      if (sheetState.onClose) return;
      closeSheet();
      if (opt.onOk) opt.onOk();
    });
    var reduce = document.documentElement.getAttribute('data-reduce') === '1';
    if (reduce) host.classList.add('is-on');
    else requestAnimationFrame(function () { host.classList.add('is-on'); });
    setTimeout(function () { try { btnOk.focus(); } catch (e) { } }, 30);
    return { close: closeSheet };
  }

  /* ---------- 主题 ---------- */
  var mql = null;
  function resolveTheme(mode) {
    if (mode === 'light' || mode === 'dark') return mode;
    if (mql && mql.matches) return 'dark';
    return 'light';
  }
  function applyTheme(mode) {
    var real = resolveTheme(mode);
    document.documentElement.setAttribute('data-theme', real);
    var mt = document.querySelector('meta[name="theme-color"]');
    if (mt) mt.setAttribute('content', real === 'dark' ? '#171513' : '#FDFBF7');
    return real;
  }
  function watchTheme(cb) {
    if (!global.matchMedia) return;
    mql = global.matchMedia('(prefers-color-scheme: dark)');
    var handler = function () { if (cb) cb(); };
    if (mql.addEventListener) mql.addEventListener('change', handler);
    else if (mql.addListener) mql.addListener(handler);
  }

  function applyReduceMotion(on) {
    var sys = global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches;
    document.documentElement.setAttribute('data-reduce', (on || sys) ? '1' : '0');
    if (SY.miniCenser && SY.miniCenser.refreshDensity) {
      try { SY.miniCenser.refreshDensity(); } catch (e) { }
    }
  }

  /* 全站已去掉背景（v4）：原 setBg() 页面底图注入与失败降级 SVG 逻辑整体移除，
     页面不再有任何背景图层，改由 css 的纯色底承担 */


  function picHtml(src, cls) {
    return '<img class="hero-img ' + (cls || '') + '" src="' + esc(src) + '" alt="" aria-hidden="true" ' +
      'onerror="this.style.display=\'none\';var s=this.parentNode.querySelector(\'.hero-fallback\');if(s){s.style.display=\'block\';}">';
  }
  function fallbackHtml() {
    return '<svg class="hero-fallback" viewBox="0 0 600 320" preserveAspectRatio="none" style="display:none" aria-hidden="true">' +
      '<rect width="600" height="320" fill="#F2ECE0"/>' +
      '<path d="M0 250 L120 170 L200 220 L300 140 L400 210 L500 160 L600 220 L600 320 L0 320 Z" fill="#E4D8C4"/>' +
      '</svg>';
  }

  /* ---------- 空态 / 骨架 ---------- */
  function emptyBlock(text) {
    return '<div class="empty"><svg viewBox="0 0 120 120" fill="none" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="M60 24v52"/><path d="M46 78h28l6 22H40z"/><path d="M60 40c8-5 8-12 0-17"/>' +
      '<path d="M20 108h80"/></svg><p class="empty-text">' + esc(text) + '</p></div>';
  }
  function skeleton(n) {
    var out = '<div class="sk-wrap">';
    for (var i = 0; i < (n || 3); i++) {
      out += '<div class="sk sk-card" style="height:76px;margin-bottom:12px"></div>';
    }
    return out + '</div>';
  }
  function stagger(container, sel) {
    if (!container) return;
    var items = container.querySelectorAll(sel || '.stagger');
    var reduce = document.documentElement.getAttribute('data-reduce') === '1';
    for (var i = 0; i < items.length && i < 12; i++) {
      if (reduce) continue;
      items[i].style.animationDelay = (i * 40) + 'ms';
      items[i].classList.add('list-in');
    }
  }

  SY.ui = {
    icon: icon, esc: esc, toast: toast, bar: bar, sheet: sheet, closeSheet: closeSheet,
    applyTheme: applyTheme, watchTheme: watchTheme, applyReduceMotion: applyReduceMotion,
    picHtml: picHtml, fallbackHtml: fallbackHtml,
    emptyBlock: emptyBlock, skeleton: skeleton, stagger: stagger,
    dateKeyOf: dateKeyOf, monthKeyOf: monthKeyOf, startOfDay: startOfDay,
    fmtDate: fmtDate, fmtDateTime: fmtDateTime, fmtRelative: fmtRelative,
    fmtDuration: fmtDuration, fmtMinutes: fmtMinutes
  };
})(window);
