/* pages/temple.js —— 寺院列表：搜索、省份筛选、选择当前寺院 */
(function (global) {
  'use strict';
  var SY = global.SY;
  var U = SY.ui;
  var C = SY.COPY;

  var host = null;
  var keyword = '';
  var province = '';
  var dict = [];

  function buildDict() {
    dict = [];
    SY.TEMPLES.forEach(function (t) {
      if (dict.indexOf(t.province) < 0) dict.push(t.province);
    });
    dict.sort();
  }

  function filtered() {
    var kw = keyword.trim();
    return SY.TEMPLES.filter(function (t) {
      if (province && t.province !== province) return false;
      if (!kw) return true;
      return (t.name + ' ' + t.province + ' ' + t.city).indexOf(kw) >= 0;
    });
  }

  function itemHtml(t, curId) {
    var on = t.id === curId;
    return '<div class="temple-item row row-between" data-id="' + U.esc(t.id) + '" role="button" tabindex="0">' +
      '<span class="col"><span class="temple-name">' + U.esc(t.name) + '</span>' +
      '<span class="temple-meta">' + U.esc(t.province + ' · ' + t.city + ' · ' + t.buddha) + '</span>' +
      '<span class="t-xs muted">' + U.esc(t.brief) + '</span></span>' +
      (on ? '<span class="tag tag-done">当前</span>' : '<span class="chev">' + U.icon('chevron') + '</span>') +
      '</div>';
  }

  function listHtml() {
    var rows = filtered();
    if (!rows.length) return U.emptyBlock(C.k_searchEmpty);
    var cur = SY.app.nowTemple();
    var curId = cur ? cur.id : '';
    return rows.map(function (t) { return itemHtml(t, curId); }).join('');
  }

  function paintList() {
    var box = host.querySelector('#tplList');
    if (box) box.innerHTML = listHtml();
  }

  function paint() {
    var pills = '<button type="button" class="pill' + (province ? '' : ' is-active') + '" data-p="">全部</button>';
    dict.forEach(function (p) {
      pills += '<button type="button" class="pill' + (province === p ? ' is-active' : '') +
        '" data-p="' + U.esc(p) + '">' + U.esc(p) + '</button>';
    });
    host.innerHTML =
      '<div class="field"><input class="input" id="tplSearch" type="search" placeholder="' +
      U.esc(C.phSearch) + '" value="' + U.esc(keyword) + '" /></div>' +
      '<div class="pills mt-3">' + pills + '</div>' +
      '<div class="mt-3" id="tplList">' + listHtml() + '</div>';
  }

  function select(id) {
    var t = SY.app.temple(id);
    if (!t) return;
    var stats = SY.store.get('stats');
    stats.lastTempleId = t.id;
    SY.store.set('stats', stats);
    SY.app.addTemple(t.id);
    U.toast('已选择 ' + t.name);
    SY.app.go('#/home');
  }

  function onClick(e) {
    var pill = e.target.closest('.pill');
    if (pill) {
      province = pill.getAttribute('data-p') || '';
      paint();
      return;
    }
    var item = e.target.closest('.temple-item');
    if (item) select(item.getAttribute('data-id'));
  }

  function onInput(e) {
    if (e.target.id !== 'tplSearch') return;
    keyword = e.target.value || '';
    paintList();
  }

  function onKey(e) {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    var item = e.target.closest('.temple-item');
    if (item) { e.preventDefault(); select(item.getAttribute('data-id')); }
  }

  SY.pages.temple = {
    mount: function (el) {
      host = el;
      keyword = '';
      province = '';
      buildDict();
      paint();
      host.addEventListener('click', onClick);
      host.addEventListener('input', onInput);
      host.addEventListener('keydown', onKey);
    },
    unmount: function () {
      if (!host) return;
      host.removeEventListener('click', onClick);
      host.removeEventListener('input', onInput);
      host.removeEventListener('keydown', onKey);
      host = null;
    }
  };
})(window);
