/* pages/rank.js —— 香火热度榜 / 我的达成回顾（不按寺院排名） */
(function (global) {
  'use strict';
  var SY = global.SY;
  var C = SY.COPY;
  var U = SY.ui;

  var host = null;
  var kind = 'heat';

  function dataset() {
    var stats = SY.store.get('stats');
    var wishByTemple = {};
    SY.store.get('wishes').items.forEach(function (w) {
      if (!w.templeId) return;
      var rec = wishByTemple[w.templeId] || { total: 0, fulfilled: 0 };
      rec.total += 1;
      if (w.fulfilled) rec.fulfilled += 1;
      wishByTemple[w.templeId] = rec;
    });
    return {
      temples: SY.TEMPLES,
      behavior: stats,
      wishByTemple: wishByTemple,
      currentTempleId: stats.lastTempleId || ''
    };
  }

  function rowHtml(r) {
    var cls = 'rank-row';
    if (r.rank === 1) cls += ' is-top1';
    else if (r.rank === 2) cls += ' is-top2';
    else if (r.rank === 3) cls += ' is-top3';
    if (r.self) cls += ' is-self';
    var val = (r.score || 0) + '';
    var subText = r.province || '';
    return '<div class="' + cls + '">' +
      '<span class="rank-no">' + U.esc(String(r.rank)) + '</span>' +
      '<span class="rank-main"><span class="rank-name">' + U.esc(r.name) + '</span>' +
      '<span class="rank-sub t-xs muted">' + U.esc(subText) + '</span></span>' +
      '<span class="rank-val">' + U.esc(val) + '</span>' +
      '<button type="button" class="rank-go" data-go-temple="' + U.esc(r.id) + '"' +
      ' aria-label="进入' + U.esc(r.name) + '" title="进入' + U.esc(r.name) + '">' +
      U.icon('gate') + '<span>进寺</span></button></div>';
  }

  /* 一键进寺：把该寺设为当前寺院后直接到上香页 */
  function enterTemple(tid) {
    var t = SY.app.temple(tid);
    if (!t) { U.toast('这座寺院暂未收录。'); return; }
    var stats = SY.store.get('stats');
    stats.lastTempleId = t.id;
    SY.store.set('stats', stats);
    SY.app.addTemple(t.id);
    U.toast('已到 ' + t.name);
    SY.app.go('#/incense');
  }

  function reviewHtml() {
    var items = SY.store.get('wishes').items || [];
    var total = items.length;
    var done = items.filter(function (w) { return w.fulfilled; }).length;
    var rate = total ? Math.round(done / total * 100) + '%' : '—';
    return '<div class="card card-glass mt-3 rank-card">' +
      '<div class="rank-row"><span class="rank-main"><span class="rank-name">已达成愿望</span>' +
      '<span class="rank-sub t-xs muted">共写下 ' + total + ' 个愿望</span></span>' +
      '<span class="rank-val">' + done + ' 个</span></div>' +
      '<div class="rank-row"><span class="rank-main"><span class="rank-name">达成比例</span>' +
      '<span class="rank-sub t-xs muted">只看你自己的记录</span></span>' +
      '<span class="rank-val">' + rate + '</span></div></div>' +
      '<div class="card mt-3"><p class="t-sm">' +
      (done ? '已经走到了 ' + done + ' 次，慢慢来。' : '还没有标记达成的愿望，不必着急。') + '</p>' +
      '<p class="t-xs muted mt-2">' + U.esc(C.r_rankFulfill) + '</p></div>';
  }

  function paint() {
    var pills = '<div class="pills">' +
      '<button type="button" class="pill' + (kind === 'heat' ? ' is-active' : '') + '" data-kind="heat">' + U.esc(C.rankHeat) + '</button>' +
      '<button type="button" class="pill' + (kind === 'fulfill' ? ' is-active' : '') + '" data-kind="fulfill">' + U.esc(C.rankFulfill) + '</button>' +
      '</div>';
    if (kind === 'fulfill') {
      host.innerHTML = pills + reviewHtml();
      return;
    }
    var stats = SY.store.get('stats');
    var rows = SY.domain.rank.computeRank('heat', dataset());
    var top = rows.slice(0, 20);
    var mine = SY.domain.rank.selfPosition(rows, stats.lastTempleId || '');
    var mineText = mine && mine.rank ? C.rankMine.replace('{N}', '第 ' + mine.rank + ' 位') : C.rankMineEmpty;
    host.innerHTML = pills +
      '<p class="t-xs muted mt-2">' + U.esc(C.rankPeriod) + ' · ' + U.esc(SY.domain.rank.windowText()) + '</p>' +
      '<div class="card card-glass mt-3 rank-card">' +
      (top.length ? top.map(rowHtml).join('') : U.emptyBlock(C.k_rankEmpty)) +
      '</div>' +
      '<div class="card mt-3"><p class="t-sm">' + U.esc(mineText) + '</p>' +
      '<p class="t-xs muted mt-2">' + U.esc(C.r_rankHeat) + '</p>' +
      '<p class="t-xs muted mt-1">' + U.esc(C.m_rank) + '</p></div>';
  }

  function onClick(e) {
    var go = e.target.closest('[data-go-temple]');
    if (go) { enterTemple(go.getAttribute('data-go-temple')); return; }
    var b = e.target.closest('[data-kind]');
    if (!b) return;
    kind = b.getAttribute('data-kind');
    paint();
  }

  SY.pages.rank = {
    mount: function (el, ctx) {
      host = el;
      var k = ctx && ctx.params && ctx.params.kind;
      kind = k === 'fulfill' ? 'fulfill' : 'heat';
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
