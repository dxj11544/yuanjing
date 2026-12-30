/* pages/wish-detail.js —— 愿望详情：编辑、达成、上墙开关、删除 */
(function (global) {
  'use strict';
  var SY = global.SY;
  var U = SY.ui;
  var C = SY.COPY;

  var LABEL = {
    incense: '上一炷香',
    meditate: '静坐一会儿',
    walk: '去走一走',
    write: '写下来',
    other: '其他'
  };

  var host = null;
  var wishId = '';
  var fulfillType = 'incense';

  function find() {
    var list = SY.store.get('wishes').items;
    for (var i = 0; i < list.length; i++) if (list[i].id === wishId) return list[i];
    return null;
  }

  function kv(k, v, extra) {
    return '<div class="v2-kv' + (extra ? ' ' + extra : '') + '">' +
      '<span class="v2-kv-k">' + U.esc(k) + '</span>' +
      '<span class="v2-kv-v">' + U.esc(v) + '</span></div>';
  }

  function paint() {
    var w = find();
    if (!w) {
      host.innerHTML = U.emptyBlock(C.e_wishMissing) +
        '<button type="button" class="btn btn-block mt-4" data-go="#/wishes">回到愿望</button>';
      return;
    }
    var onWall = !!w.publicId;
    var html = '<div class="card card-glass v2-wish-paper">' +
      '<div class="wish-text">' + U.esc(w.content) + '</div>' +
      '<div class="row gap-2 mt-3">' +
      (w.fulfilled ? '<span class="tag tag-done">已达成</span>' : '<span class="tag">进行中</span>') +
      (onWall ? '<span class="tag tag-run">已在愿望墙</span>' : '<span class="tag">只给自己看</span>') +
      '</div>' +
      '<div class="row gap-2 mt-3">' +
      '<button type="button" class="btn btn-2 btn-block" data-go="#/wishes/' + w.id + '/edit">编辑</button>' +
      '<button type="button" class="btn btn-block" data-go="#/wishes">回到列表</button>' +
      '</div></div>';

    html += '<div class="card mt-3 v2-kv-list">' +
      kv('许愿时间', U.fmtDateTime(w.createdAt)) +
      kv('地点', w.place || '未填写') +
      kv('寺庙', w.templeName || '未填写') +
      kv('佛像', w.buddha || '未填写') +
      kv('计划还愿时间', w.planDate || '未定') +
      kv('还愿形式', LABEL[w.fulfillType] || '未定') +
      (w.fulfilled ? kv('达成时间', U.fmtDateTime(w.fulfilledAt)) : '') +
      (w.updatedAt && w.updatedAt !== w.createdAt ? kv('最近修改', U.fmtDateTime(w.updatedAt)) : '') +
      '</div>';

    html += '<div class="card mt-3">' +
      '<div class="v2-switch-row">' +
      '<span class="v2-switch-text">' +
      '<span class="v2-switch-title">放到愿望墙</span>' +
      '<span class="v2-switch-desc">开启后以代号公开，其他人可以为你祝福。</span>' +
      '</span>' +
      '<button type="button" class="v2-switch' + (onWall ? ' is-on' : '') + '" data-act="toggle-wall" ' +
      'role="switch" aria-checked="' + (onWall ? 'true' : 'false') + '">' +
      '<span class="v2-switch-knob"></span></button>' +
      '</div></div>';

    if (!w.fulfilled) {
      var types = '';
      Object.keys(LABEL).forEach(function (k) {
        types += '<button type="button" class="pill' + (fulfillType === k ? ' is-active' : '') +
          '" data-type="' + k + '">' + U.esc(LABEL[k]) + '</button>';
      });
      html += '<div class="section mt-4"><div class="section-head"><span class="h3">怎样算达成</span></div>' +
        '<div class="pills">' + types + '</div>' +
        '<button type="button" class="btn btn-block mt-3" data-act="fulfill">' + U.esc(C.fulfill) + '</button></div>';
    }

    html += '<button type="button" class="btn-3 btn-block mt-4" data-act="del">' + U.esc(C.del) + '</button>';
    host.innerHTML = html;
  }

  function doEdit() {
    SY.app.go('#/wishes/' + encodeURIComponent(wishId) + '/edit');
  }

  function doToggleWall() {
    var w = find();
    if (!w) return;
    if (!w.publicId) {
      var r = SY.domain.wall.publish(wishId, { anonymous: true });
      if (!r || !r.ok) {
        if (r && r.reason === 'repeat') { paint(); U.toast('这条愿望已经在墙上了。'); return; }
        U.toast('暂时不能公开，稍后再试。');
        return;
      }
      var st = SY.store.get('wishes');
      st.items.forEach(function (x) { if (x.id === wishId) { x.toWall = true; x.updatedAt = Date.now(); } });
      SY.store.set('wishes', st);
      paint(); U.toast(C.publishedTip);
    } else {
      var rr = SY.domain.wall.retract(w.publicId);
      if (!rr || !rr.ok) { U.toast('收回失败，稍后再试。'); return; }
      var st2 = SY.store.get('wishes');
      st2.items.forEach(function (x) { if (x.id === wishId) { x.toWall = false; x.updatedAt = Date.now(); } });
      SY.store.set('wishes', st2);
      paint(); U.toast(C.retractedTip);
    }
  }

  function doFulfill() {
    var w = find();
    if (!w || w.fulfilled) return;
    U.sheet({
      title: C.fulfill,
      body: '<p class="t-sm muted">把这条愿望标记为已达成。达成后仍会留在记录里。</p>',
      ok: '标记达成',
      cancel: '再等等',
      onOk: function () {
        var store = SY.store.get('wishes');
        store.items.forEach(function (x) {
          if (x.id === wishId) {
            x.fulfilled = true; x.fulfilledAt = Date.now(); x.fulfillType = fulfillType; x.updatedAt = Date.now();
          }
        });
        SY.store.set('wishes', store);
        var gained = SY.domain.points.add('fulfill', SY.POINTS.fulfill, 'fulfill:' + wishId);
        var st = SY.store.get('stats');
        st.fulfilledCount = (st.fulfilledCount || 0) + 1;
        SY.store.set('stats', st);
        SY.app.afterAction();
        paint();
        U.toast(gained > 0 ? (C.fulfilledTip.replace('{N}', String(gained))) : '已经是达成状态了');
      }
    });
  }

  function doDelete() {
    U.sheet({
      title: C.del,
      body: '<p class="t-sm muted">' + C.delWishTip + '</p>',
      ok: '删除',
      cancel: '保留',
      onOk: function () {
        var w = find();
        if (w && w.publicId) SY.domain.wall.retract(w.publicId);
        var store = SY.store.get('wishes');
        store.items = store.items.filter(function (x) { return x.id !== wishId; });
        SY.store.set('wishes', store);
        U.toast('已删除。');
        SY.app.go('#/wishes');
      }
    });
  }

  function onClick(e) {
    var go = e.target.closest('[data-go]');
    if (go) { SY.app.go(go.getAttribute('data-go')); return; }
    var ty = e.target.closest('[data-type]');
    if (ty) {
      fulfillType = ty.getAttribute('data-type');
      var all = host.querySelectorAll('[data-type]');
      for (var i = 0; i < all.length; i++) all[i].classList.remove('is-active');
      ty.classList.add('is-active');
      return;
    }
    var act = e.target.closest('[data-act]');
    if (!act) return;
    var a = act.getAttribute('data-act');
    if (a === 'edit') doEdit();
    else if (a === 'toggle-wall') doToggleWall();
    else if (a === 'fulfill') doFulfill();
    else if (a === 'del') doDelete();
  }

  SY.pages.wishDetail = {
    mount: function (el, ctx) {
      host = el;
      wishId = (ctx && ctx.params && ctx.params.id) || '';
      try { wishId = decodeURIComponent(wishId); } catch (err) { /* keep */ }
      var w = find();
      fulfillType = (w && w.fulfillType) || 'incense';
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
