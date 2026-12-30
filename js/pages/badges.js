/* pages/badges.js —— 徽章：概览、3 列网格、详情弹层 */
(function (global) {
  'use strict';
  var SY = global.SY;
  var C = SY.COPY;
  var U = SY.ui;
  var B = SY.domain.badges;
  var UT = SY.util;

  var host = null;

  function fmtDate(at) {
    if (UT && UT.fmtDate) return UT.fmtDate(at);
    var d = new Date(at);
    return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
  }

  function sortList(list) {
    var opened = [];
    var locked = [];
    list.forEach(function (x) { (x.unlocked ? opened : locked).push(x); });
    opened.sort(function (a, b) { return b.at - a.at; });
    return opened.concat(locked);
  }

  function legendHtml(list) {
    var seen = {};
    var out = [];
    list.forEach(function (x) {
      var r = x.def.rarity;
      if (seen[r]) return;
      seen[r] = 1;
      out.push('<span class="t-xs muted">' + U.esc(x.rarityLabel) + '</span>');
    });
    return '<div class="row row-between mt-3">' + out.join('') + '</div>';
  }

  function headHtml(list) {
    var n = B.count();
    var empty = n ? '' : '<p class="t-xs muted mt-3">' + U.esc(C.k_badgeEmpty) + '</p>';
    return '<div class="card"><div class="h3">已点亮 ' + n + ' / ' + B.total() + '</div>' +
      legendHtml(list) + empty + '</div>';
  }

  function itemHtml(x) {
    var cls = 'badge-item';
    if (!x.unlocked) cls += ' locked';
    if (x.def.rarity === 'rare') cls += ' rare';
    if (x.def.rarity === 'epic') cls += ' epic';
    var sub = x.unlocked ? fmtDate(x.at) : C.badgeLocked;
    return '<button type="button" class="' + cls + '" data-badge="' + U.esc(x.def.id) + '">' +
      '<span class="badge-ico">' + U.icon(x.def.icon) + '</span>' +
      '<span class="badge-name">' + U.esc(x.def.name) + '</span>' +
      '<span class="badge-rarity">' + U.esc(sub) + '</span>' +
      '</button>';
  }

  function gridHtml(list) {
    if (!list.length) return U.emptyBlock(C.k_badgeEmpty);
    return '<div class="badge-grid mt-3">' + list.map(itemHtml).join('') + '</div>';
  }

  function condOf(def) {
    var parts = String(def.copy || '').split('·');
    return parts.length > 1 ? parts[1].trim() : String(def.copy || '');
  }

  function openDetail(id) {
    var target = null;
    B.list().forEach(function (x) { if (x.def.id === id) target = x; });
    if (!target) return;
    var body = '稀有度 ' + target.rarityLabel + ' · ' + condOf(target.def) +
      ' · ' + (target.unlocked ? '解锁时间 ' + fmtDate(target.at) : C.badgeLocked);
    U.sheet({ title: target.def.name, body: body, cancel: null, ok: '好' });
  }

  function paint() {
    if (!host) return;
    var list = sortList(B.list());
    host.innerHTML = '<div class="section">' + headHtml(list) + gridHtml(list) + '</div>';
  }

  function onClick(e) {
    var el = e.target.closest('[data-badge]');
    if (!el) return;
    openDetail(el.getAttribute('data-badge'));
  }

  SY.pages.badges = {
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
