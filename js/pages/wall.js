/* pages/wall.js —— 许愿墙：排序、分页、祝福、举报、收回 */
(function (global) {
  'use strict';
  var SY = global.SY;
  var C = SY.COPY;
  var U = SY.ui;

  var host = null;
  var sort = 'warm';
  var rows = [];
  var cursor = '';
  var hasMore = false;
  var loading = false;

  function blessed() {
    return SY.domain.wall.blessedIds() || {};
  }

  function postHtml(p, blessedMap) {
    var isMine = !!p.isMine;
    var didBless = !!blessedMap[p.id];
    var btn;
    if (isMine) btn = '<span class="tag tag-run">' + U.esc(C.ownPost) + '</span>';
    else if (didBless) btn = '<button type="button" class="pill is-active" data-act="unbless" data-id="' + U.esc(p.id) + '">' + U.esc(C.blessed) + '</button>';
    else btn = '<button type="button" class="pill" data-act="bless" data-id="' + U.esc(p.id) + '">' + U.esc(C.bless) + '</button>';
    var who = p.alias || SY.ANON_NAME;
    return '<div class="wall-card" data-id="' + U.esc(p.id) + '">' +
      '<div class="wall-text">' + U.esc(p.content) + '</div>' +
      '<div class="wall-meta"><span class="wall-who">' + U.esc(who) + '</span>' +
      (p.seed ? '<span class="tag tag-warn">演示</span>' : '') +
      (p.anonymous ? '<span class="wall-anon">匿名</span>' : '') +
      (p.templeName ? '<span class="wall-dot">·</span>' + U.esc(p.templeName) : '') +
      '<span class="wall-dot">·</span>' + U.esc(U.fmtRelative(p.createdAt)) + '</div>' +
      '<div class="row mt-2 wall-tail">' +
      '<span class="row gap-2 wall-tail-r">' + btn +
      '<span class="t-xs muted wall-count">' + U.esc(String(p.blessCount || 0)) + ' 次祝福</span>' +
      (isMine ? '' : '<button type="button" class="icon-btn" data-act="report" data-id="' + U.esc(p.id) + '" aria-label="举报">' + U.icon('report') + '</button>') +
      '</span></div></div>';
  }

  function paint() {
    var tabs = [
      { id: 'warm', label: '暖心' },
      { id: 'new', label: '最新' }
    ];
    var pills = '';
    tabs.forEach(function (t) {
      pills += '<button type="button" class="pill' + (sort === t.id ? ' is-active' : '') + '" data-sort="' + t.id + '">' + t.label + '</button>';
    });
    host.innerHTML =
      '<div class="pills">' + pills + '</div>' +
      '<p class="t-xs muted mt-2">' + U.esc(C.r_wall) + '</p>' +
      '<div id="wallList" class="mt-3"></div>' +
      '<div class="center mt-4" id="wallMore"></div>';
    load(true);
  }

  function render() {
    var box = host && host.querySelector('#wallList');
    if (!box) return;
    var bMap = blessed();
    if (!rows.length) {
      box.innerHTML = U.emptyBlock(C.k_wallEmpty);
    } else {
      box.innerHTML = rows.map(function (p) { return postHtml(p, bMap); }).join('');
    }
    var more = host.querySelector('#wallMore');
    if (!more) return;
    if (hasMore) more.innerHTML = '<button type="button" class="btn-2 btn-sm" data-act="more">加载更多</button>';
    else more.innerHTML = rows.length ? '<span class="t-xs muted">' + U.esc(C.k_wallEnd) + '</span>' : '';
  }

  function load(reset) {
    if (loading) return;
    loading = true;
    var r = SY.domain.wall.list({ sort: sort, cursor: reset ? '' : cursor, pageSize: SY.WALL_PAGE_SIZE });
    rows = reset ? r.rows.slice(0) : rows.concat(r.rows);
    cursor = r.nextCursor || '';
    hasMore = !!r.hasMore;
    loading = false;
    render();
  }

  function doBless(postId, unbless) {
    var r = unbless ? SY.domain.wall.unbless(postId) : SY.domain.wall.bless(postId);
    if (!r || !r.ok) {
      if (r && r.reason === 'repeat') U.toast('已经祝福过了。');
      else if (r && r.reason === 'self') U.toast(C.ownPost);
      else if (r && r.reason === 'cap') U.toast('今天祝福得够多了，明天再来。');
      else U.toast('没能送出祝福，稍后再试。');
      return;
    }
    for (var i = 0; i < rows.length; i++) {
      if (rows[i].id === postId) {
        rows[i].blessCount = Math.max(0, (rows[i].blessCount || 0) + (unbless ? -1 : 1));
      }
    }
    render();
    if (!unbless) {
      U.toast(C.bless + '已送出');
      SY.app.afterAction();
    }
  }

  function doReport(postId) {
    var reasons = C.reportReasons;
    U.sheet({
      title: '举报这条内容',
      body: '<p class="t-sm muted">选择原因。同一条内容被举报三次后不再显示。</p>' +
        reasons.map(function (r) {
          return '<button type="button" class="pill mt-2" data-reason="' + U.esc(r) + '">' + U.esc(r) + '</button>';
        }).join(''),
      ok: '关闭',
      cancel: '取消'
    });
    function onPick(e) {
      var b = e.target.closest('[data-reason]');
      if (!b) return;
      var reason = b.getAttribute('data-reason');
      var res = SY.domain.wall.report(postId, reason);
      document.removeEventListener('click', onPick, true);
      U.closeSheet();
      if (res && res.ok) {
        U.toast(C.reportDone);
        if (res.hidden) load(true);
      } else {
        U.toast('这条已经举报过了。');
      }
    }
    setTimeout(function () { document.addEventListener('click', onPick, true); }, 0);
  }

  function onClick(e) {
    var s = e.target.closest('[data-sort]');
    if (s) { sort = s.getAttribute('data-sort'); paint(); return; }
    var act = e.target.closest('[data-act]');
    if (!act) return;
    var a = act.getAttribute('data-act');
    var id = act.getAttribute('data-id');
    /* 浏览与加载更多不需要身份；祝福与举报属于写入，先引导进门并记住回到这里 */
    if (a === 'bless' || a === 'unbless' || a === 'report') {
      if (!SY.app.isIn()) { SY.app.needLogin('#/wall'); return; }
    }
    if (a === 'more') load(false);
    else if (a === 'bless') doBless(id, false);
    else if (a === 'unbless') doBless(id, true);
    else if (a === 'report') doReport(id);
  }

  SY.pages.wall = {
    mount: function (el) {
      host = el;
      sort = 'warm';
      rows = [];
      cursor = '';
      hasMore = false;
      SY.domain.wall.ensureSeed();
      paint();
      host.addEventListener('click', onClick);
    },
    unmount: function () {
      if (!host) return;
      host.removeEventListener('click', onClick);
      host = null;
      rows = [];
    }
  };
})(window);
