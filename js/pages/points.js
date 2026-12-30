/* pages/points.js —— 积分：余额、今日、流水、消耗入口 */
(function (global) {
  'use strict';
  var SY = global.SY;
  var C = SY.COPY;
  var U = SY.ui;
  var P = SY.domain.points;
  var UT = SY.util;

  var host = null;
  var RENDER_MAX = SY.LEDGER_RENDER_MAX || 100;

  function fmtTime(at) {
    if (UT && UT.fmtDateTime) return UT.fmtDateTime(at);
    var d = new Date(at);
    return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
  }

  function rowHtml(it) {
    var plus = it.delta > 0;
    return '<div class="ledger-item">' +
      '<div class="ledger-delta ' + (plus ? 'plus' : 'minus') + '">' +
      (plus ? '+' : '') + it.delta + '</div>' +
      '<div class="grow"><div class="t-sm">' + U.esc(P.labelOf(it.action)) + '</div>' +
      '<div class="t-xs muted">' + U.esc(fmtTime(it.at)) + '</div></div>' +
      '</div>';
  }

  function headHtml(items) {
    var earned = 0;
    items.forEach(function (it) { if (it.delta > 0) earned += it.delta; });
    return '<div class="balance-card">' +
      '<div class="t-xs muted">当前积分</div>' +
      '<div class="balance-num">' + P.balance() + '</div>' +
      '<div class="row-between mt-3">' +
      '<div><div class="t-xs muted">今日已得</div><div class="t-sm">' + P.todayTotal() + '</div></div>' +
      '<div><div class="t-xs muted">累计获得</div><div class="t-sm">' + earned + '</div></div>' +
      '</div>' +
      '<p class="t-xs muted mt-3">今日可得上限 ' + SY.DAILY_CAP_TOTAL + '</p>' +
      '</div>';
  }

  function ledgerHtml(items) {
    if (!items.length) return U.emptyBlock(C.k_ledgerEmpty);
    var more = items.length >= RENDER_MAX
      ? '<p class="t-xs muted center mt-3">仅显示最近 ' + RENDER_MAX + ' 条</p>'
      : '';
    return '<div class="card mt-3">' + items.map(rowHtml).join('') + '</div>' + more;
  }

  function useHtml() {
    return '<div class="card mt-3">' +
      '<button type="button" class="list-link" data-go="#/me/checkin">' +
      U.icon('calendar') + '<span class="grow">补签昨天</span>' + U.icon('chevron') +
      '</button>' +
      '<button type="button" class="list-link" data-go="#/settings">' +
      U.icon('note') + '<span class="grow">愿签纸皮肤</span>' + U.icon('chevron') +
      '</button></div>';
  }

  function ruleHtml() {
    return '<div class="card mt-3"><p class="t-sm muted">' + U.esc(C.r_points) + '</p></div>';
  }

  function paint() {
    if (!host) return;
    var items = P.ledger(RENDER_MAX);
    host.innerHTML = '<div class="section">' + headHtml(items) +
      '<div class="section-head mt-3"><span class="opt-label">积分流水</span></div>' +
      ledgerHtml(items) + useHtml() + ruleHtml() + '</div>';
  }

  function onClick(e) {
    var go = e.target.closest('[data-go]');
    if (!go) return;
    SY.app.go(go.getAttribute('data-go'));
  }

  SY.pages.points = {
    mount: function (el) {
      host = el;
      paint();
      host.addEventListener('click', onClick);
    },
    unmount: function () {
      if (!host) return;
      host.removeEventListener('click', onClick);
      host = null;
    }
  };
})(window);
