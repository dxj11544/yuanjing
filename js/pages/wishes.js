/* pages/wishes.js —— 我的愿望：筛选、列表、新建入口 */
(function (global) {
  'use strict';
  var SY = global.SY;
  var U = SY.ui;
  var C = SY.COPY;

  var host = null;
  var filter = 'all';

  function items() {
    return SY.store.get('wishes').items.slice(0);
  }

  function filtered() {
    return items().filter(function (w) {
      if (filter === 'open' && w.fulfilled) return false;
      if (filter === 'done' && !w.fulfilled) return false;
      if (filter === 'wall' && !w.publicId) return false;
      return true;
    });
  }

  function card(w) {
    var meta = [];
    if (w.place) meta.push(w.place);
    else if (w.templeName) meta.push(w.templeName);
    if (w.place && w.templeName) meta.push(w.templeName);
    meta.push(U.fmtDateTime(w.createdAt));
    return '<div class="wish-card" data-id="' + U.esc(w.id) + '" role="button" tabindex="0">' +
      '<div class="wish-text">' + U.esc(w.content) + '</div>' +
      '<div class="wish-meta">' + U.esc(meta.join(' · ')) + '</div>' +
      (w.planDate ? '<div class="wish-meta">' + U.esc('计划还愿：' + w.planDate) + '</div>' : '') +
      '<div class="row gap-2 mt-2">' +
      (w.fulfilled ? '<span class="tag tag-done">已达成</span>' : '<span class="tag">进行中</span>') +
      (w.publicId ? '<span class="tag tag-run">在愿望墙</span>' : '') +
      '</div></div>';
  }

  function listHtml() {
    var all = items();
    if (!all.length) return U.emptyBlock(C.k_wishEmpty);
    var rows = filtered();
    if (!rows.length) return U.emptyBlock(C.k_filterEmpty);
    return rows.map(card).join('');
  }

  function paint() {
    var tabs = [
      { id: 'all', label: '全部' },
      { id: 'open', label: '进行中' },
      { id: 'done', label: '已达成' },
      { id: 'wall', label: '在许愿墙' }
    ];
    var pills = '';
    tabs.forEach(function (t) {
      pills += '<button type="button" class="pill' + (filter === t.id ? ' is-active' : '') +
        '" data-filter="' + t.id + '">' + t.label + '</button>';
    });
    var all = items();
    var open = all.filter(function (w) { return !w.fulfilled; }).length;
    host.innerHTML =
      '<div class="card v2-sum">' +
      '<div class="v2-sum-item"><b>' + all.length + '</b><span>全部</span></div>' +
      '<div class="v2-sum-item"><b>' + open + '</b><span>进行中</span></div>' +
      '<div class="v2-sum-item"><b>' + (all.length - open) + '</b><span>已达成</span></div>' +
      '</div>' +
      '<div class="pills mt-3">' + pills + '</div>' +
      '<button type="button" class="btn btn-block mt-4" data-go="#/wishes/new">写下愿望</button>' +
      '<div class="wish-grid mt-4" id="wishList">' + listHtml() + '</div>';
  }

  function onClick(e) {
    var go = e.target.closest('[data-go]');
    if (go) { SY.app.go(go.getAttribute('data-go')); return; }
    var f = e.target.closest('[data-filter]');
    if (f) { filter = f.getAttribute('data-filter') || 'all'; paint(); return; }
    var w = e.target.closest('.wish-card');
    if (w) SY.app.go('#/wishes/' + encodeURIComponent(w.getAttribute('data-id')));
  }

  function onKey(e) {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    var w = e.target.closest('.wish-card');
    if (w) { e.preventDefault(); SY.app.go('#/wishes/' + encodeURIComponent(w.getAttribute('data-id'))); }
  }

  SY.pages.wishes = {
    mount: function (el) {
      host = el;
      filter = 'all';
      paint();
      host.addEventListener('click', onClick);
      host.addEventListener('keydown', onKey);
    },
    unmount: function () {
      if (!host) return;
      host.removeEventListener('click', onClick);
      host.removeEventListener('keydown', onKey);
      host = null;
    }
  };
})(window);
