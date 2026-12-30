/* pages/checkin.js —— 签到：连续卡、7 列月历、补签昨天、规则说明 */
(function (global) {
  'use strict';
  var SY = global.SY;
  var C = SY.COPY;
  var U = SY.ui;
  var CK = SY.domain.checkin;

  var host = null;
  var view = null;
  var LOOKBACK = 3;
  var WEEK = ['一', '二', '三', '四', '五', '六', '日'];

  function nowYear() { return new Date().getFullYear(); }
  function nowMonth() { return new Date().getMonth() + 1; }
  function idxOf(y, m) { return y * 12 + (m - 1); }
  function curIdx() { return idxOf(nowYear(), nowMonth()); }

  function clampIdx(idx) {
    var cur = curIdx();
    if (idx > cur) return cur;
    if (idx < cur - LOOKBACK) return cur - LOOKBACK;
    return idx;
  }

  function setView(idx) {
    idx = clampIdx(idx);
    view = { year: Math.floor(idx / 12), month: idx % 12 + 1 };
  }

  function viewIdx() { return idxOf(view.year, view.month); }

  function statItem(val, key) {
    return '<div class="stat-item"><div class="stat-val">' + U.esc(String(val)) + '</div>' +
      '<div class="stat-key">' + U.esc(key) + '</div></div>';
  }

  function streakHtml() {
    var sm = CK.summary();
    return '<div class="card"><div class="stat-grid">' +
      statItem(sm.streak + ' 天', '连续') +
      statItem(sm.total + ' 天', '累计') +
      statItem(sm.bestStreak + ' 天', '最长') +
      '</div></div>';
  }

  function signBtnHtml() {
    var sm = CK.summary();
    if (sm.signedToday) {
      return '<button type="button" class="btn btn-block mt-3" data-act="sign" disabled>' +
        U.esc(C.checkinDone) + '</button>';
    }
    return '<button type="button" class="btn btn-block mt-3" data-act="sign">' +
      U.esc(C.checkinToday) + '</button>';
  }

  function cellHtml(c) {
    if (c.blank) return '<div class="cal-cell blank"></div>';
    var cls = 'cal-cell';
    if (c.signed) cls += c.makeup ? ' madeup' : ' signed';
    if (c.today) cls += ' today';
    if (c.future) cls += ' future';
    return '<div class="' + cls + '">' + c.day + '</div>';
  }

  function calHtml() {
    var g = CK.monthGrid(view.year, view.month);
    var idx = viewIdx();
    var hasPrev = idx - 1 >= curIdx() - LOOKBACK;
    var hasNext = idx + 1 <= curIdx();
    var signedCount = 0;
    g.cells.forEach(function (c) { if (!c.blank && c.signed) signedCount += 1; });

    var head = '<div class="row row-between">' +
      '<button type="button" class="btn btn-3 btn-sm" data-month="-1"' +
      (hasPrev ? '' : ' disabled') + ' aria-label="上一个月">' + U.icon('back') + '</button>' +
      '<span class="h3">' + view.year + ' 年 ' + view.month + ' 月</span>' +
      '<button type="button" class="btn btn-3 btn-sm" data-month="1"' +
      (hasNext ? '' : ' disabled') + ' aria-label="下一个月">' + U.icon('chevron') + '</button>' +
      '</div>';

    var wd = '<div class="cal-week">' + WEEK.map(function (w) {
      return '<div class="cal-wd">' + U.esc(w) + '</div>';
    }).join('') + '</div>';

    var cells = '<div class="cal-grid">' + g.cells.map(cellHtml).join('') + '</div>';

    var empty = signedCount ? '' : '<p class="t-xs muted center mt-3">' + U.esc(C.k_calEmpty) + '</p>';

    return '<div class="card mt-3">' + head + wd + cells + empty + '</div>';
  }

  function makeupHtml() {
    var info = CK.makeupInfo();
    if (info.reason === 'already') return '';
    var dis = info.ok ? '' : ' disabled';
    var desc = info.ok ? C.makeupBody : (info.text || C.makeupBody);
    return '<div class="card mt-3"><div class="opt-row">' +
      '<div><div class="opt-label">补签昨天</div>' +
      '<div class="opt-desc">' + U.esc(desc) + '</div></div>' +
      '<button type="button" class="btn btn-2 btn-sm" data-act="makeup"' + dis + '>' +
      U.esc(C.makeupOk) + '</button>' +
      '</div></div>';
  }

  function ruleHtml() {
    return '<details class="card mt-3"><summary class="opt-label">' +
      U.esc(C.r_checkinTitle) + '</summary>' +
      '<p class="t-sm muted mt-3">' + U.esc(C.r_checkin) + '</p></details>';
  }

  function paint() {
    if (!host) return;
    if (!view) setView(curIdx());
    view = { year: view.year, month: view.month };
    host.innerHTML = '<div class="section">' +
      streakHtml() + signBtnHtml() + calHtml() + makeupHtml() + ruleHtml() +
      '</div>';
  }

  function doSign() {
    var r = CK.sign();
    if (r && r.ok) {
      var msg = (C.checkinOk || '').replace('{N}', String(r.streak || 0));
      U.toast(msg, r.broken ? { sub: C.checkinBreak } : undefined);
      SY.app.afterAction();
      paint();
      return;
    }
    U.toast(C.checkinDone);
  }

  function doMakeup() {
    var info = CK.makeupInfo();
    if (!info.ok) {
      U.toast(info.text || C.makeupLow);
      return;
    }
    U.sheet({
      title: C.makeupTitle,
      body: C.makeupBody,
      ok: C.makeupOk,
      cancel: C.makeupCancel,
      onOk: function () {
        var r = CK.makeup();
        if (r && r.ok) {
          U.toast(C.makeupOkMsg);
          SY.app.afterAction();
          paint();
          return;
        }
        if (r && r.reason === 'low') { U.toast(C.makeupLow); return; }
        if (r && r.reason === 'used') { U.toast(C.makeupUsed); return; }
        U.toast(C.e_time);
      }
    });
  }

  function onClick(e) {
    var mo = e.target.closest('[data-month]');
    if (mo) {
      if (mo.hasAttribute('disabled')) return;
      setView(viewIdx() + Number(mo.getAttribute('data-month')));
      paint();
      return;
    }
    var el = e.target.closest('[data-act]');
    if (!el || el.hasAttribute('disabled')) return;
    var act = el.getAttribute('data-act');
    if (act === 'sign') doSign();
    else if (act === 'makeup') doMakeup();
  }

  SY.pages.checkin = {
    mount: function (el, ctx) {
      host = el;
      view = null;
      setView(curIdx());
      void ctx;
      paint();
      host.addEventListener('click', onClick);
    },
    unmount: function () {
      if (!host) return;
      host.removeEventListener('click', onClick);
      host = null;
      view = null;
    }
  };
})(window);
