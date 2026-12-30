/* pages/wish-edit.js —— 写下 / 编辑愿望 */
(function (global) {
  'use strict';
  var SY = global.SY;
  var U = SY.ui;

  var FULFILL = [
    { id: 'incense', name: '上一炷香' },
    { id: 'meditate', name: '静坐一会儿' },
    { id: 'walk', name: '去走一走' },
    { id: 'write', name: '写下来' },
    { id: 'other', name: '其他' }
  ];

  var host = null;
  var editId = '';
  var toWall = false;
  var fulfill = 'incense';
  var templeId = '';
  var pickOpen = false;
  var draft = null;

  function pad(n) { return (n < 10 ? '0' : '') + n; }

  function toLocalValue(ts) {
    var d = new Date(ts || Date.now());
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) +
      'T' + pad(d.getHours()) + ':' + pad(d.getMinutes());
  }

  function parseLocal(v) {
    var m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(v || '');
    if (!m) return 0;
    return new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], 0).getTime();
  }

  function findWish(id) {
    var items = SY.store.get('wishes').items || [];
    var out = null;
    items.forEach(function (w) { if (w.id === id) out = w; });
    return out;
  }

  function fillHtml(sel) {
    var out = '<div class="v2-pills">';
    FULFILL.forEach(function (f) {
      out += '<button type="button" class="v2-pill' + (f.id === sel ? ' is-on' : '') +
        '" data-fulfill="' + f.id + '">' + U.esc(f.name) + '</button>';
    });
    return out + '</div>';
  }

  function templePanelHtml() {
    var rows = '';
    SY.TEMPLES.forEach(function (t) {
      rows += '<button type="button" class="v2-temple-row' + (t.id === templeId ? ' is-on' : '') +
        '" data-temple="' + U.esc(t.id) + '">' +
        '<span class="v2-temple-name">' + U.esc(t.name) + '</span>' +
        '<span class="v2-temple-meta">' + U.esc(t.province + ' ' + t.city) + ' · ' + U.esc(t.buddha) + '</span>' +
        (t.id === templeId ? U.icon('check', 'v2-ico') : '') + '</button>';
    });
    return '<div class="v2-panel-mask" data-act="close-temple"></div>' +
      '<div class="v2-panel" role="dialog" aria-label="选择寺院">' +
      '<div class="v2-panel-head"><span class="h3">从寺院列表选</span>' +
      '<button type="button" class="v2-icon-btn" data-act="close-temple" aria-label="关闭">' +
      U.icon('close') + '</button></div>' +
      '<div class="v2-panel-body">' + rows + '</div>' +
      '<p class="t-xs muted center mt-2">也可以直接在上一个输入框里手写寺名。</p>' +
      '</div>';
  }

  function formHtml(w) {
    var tt = draft ? (draft.content || '') : (w ? w.content : '');
    return '<div class="v2-form">' +
      '<div class="v2-field">' +
      '<label class="v2-label" for="fContent">愿望内容</label>' +
      '<textarea id="fContent" class="v2-textarea" maxlength="300" rows="4" ' +
      'placeholder="写一句就好，不必写得完整。">' + U.esc(tt) + '</textarea>' +
      '<div class="v2-count"><span id="cCount">' + (tt ? tt.length : 0) + '</span>/300</div>' +
      '</div>' +

      '<div class="v2-field">' +
      '<label class="v2-label" for="fWhen">许愿时间</label>' +
      '<div class="v2-inline">' +
      '<input id="fWhen" type="datetime-local" class="v2-input" value="' +
      (draft && draft.when ? draft.when : toLocalValue(w ? w.createdAt : Date.now())) + '">' +
      '<button type="button" class="v2-mini" data-act="now">此刻</button>' +
      '</div></div>' +

      '<div class="v2-field">' +
      '<label class="v2-label" for="fPlace">地点</label>' +
      '<div class="v2-inline">' +
      '<input id="fPlace" type="text" maxlength="60" class="v2-input" placeholder="比如：杭州 西湖边" value="' +
      U.esc(draft ? (draft.place || '') : (w ? (w.place || '') : '')) + '">' +
      '<button type="button" class="v2-mini" data-act="use-temple-place">用寺院地点</button>' +
      '</div>' +
      '<p class="t-xs muted">可以自由填写，也可以从寺院带入。</p></div>' +

      '<div class="v2-field">' +
      '<label class="v2-label" for="fTemple">寺庙</label>' +
      '<div class="v2-inline">' +
      '<input id="fTemple" type="text" maxlength="40" class="v2-input" placeholder="写名字即可，也可以留空" value="' +
      U.esc(draft ? (draft.temple || '') : (w ? (w.templeName || '') : '')) + '">' +
      '<button type="button" class="v2-mini" data-act="pick-temple">寺院列表</button>' +
      '</div></div>' +

      '<div class="v2-field">' +
      '<label class="v2-label" for="fBuddha">佛像</label>' +
      '<input id="fBuddha" type="text" maxlength="20" class="v2-input" placeholder="比如：观音菩萨" value="' +
      U.esc(draft ? (draft.buddha || '') : (w ? (w.buddha || '') : '')) + '">' +
      '</div>' +

      '<div class="v2-field">' +
      '<label class="v2-label" for="fPlan">计划还愿时间</label>' +
      '<div class="v2-inline">' +
      '<input id="fPlan" type="date" class="v2-input" value="' + (draft ? (draft.plan || '') : (w && w.planDate ? w.planDate : '')) + '">' +
      '<button type="button" class="v2-mini" data-act="plan-week">一周后</button>' +
      '</div></div>' +

      '<div class="v2-field">' +
      '<span class="v2-label">还愿形式</span>' +
      fillHtml(fulfill) +
      '</div>' +

      '<div class="v2-switch-row">' +
      '<span class="v2-switch-text">' +
      '<span class="v2-switch-title">放到愿望墙</span>' +
      '<span class="v2-switch-desc">开启后以代号公开，不显示任何身份信息。</span>' +
      '</span>' +
      '<button type="button" class="v2-switch' + (toWall ? ' is-on' : '') + '" data-act="toggle-wall" ' +
      'role="switch" aria-checked="' + (toWall ? 'true' : 'false') + '">' +
      '<span class="v2-switch-knob"></span></button>' +
      '</div>' +
      '</div>' +

      '<button type="button" class="btn btn-block mt-5" data-act="save">' + (w ? '保存修改' : '记下这个愿望') + '</button>' +
      '<button type="button" class="btn-3 btn-block mt-2" data-go="' +
      (w ? '#/wishes/' + U.esc(w.id) : '#/wishes') + '">先不写了</button>' +
      (pickOpen ? templePanelHtml() : '');
  }

  function initDraft(w) {
    return {
      content: w ? (w.content || '') : '',
      when: toLocalValue(w ? (w.createdAt || Date.now()) : Date.now()),
      place: w ? (w.place || '') : '',
      temple: w ? (w.templeName || '') : '',
      buddha: w ? (w.buddha || '') : '',
      plan: w && w.planDate ? w.planDate : ''
    };
  }

  var FIELDS = { fContent: 'content', fWhen: 'when', fPlace: 'place', fTemple: 'temple', fBuddha: 'buddha', fPlan: 'plan' };

  function readDraft() {
    if (!draft || !host) return;
    Object.keys(FIELDS).forEach(function (id) {
      var el = host.querySelector('#' + id);
      if (el) draft[FIELDS[id]] = el.value || '';
    });
  }

  function onInput(e) {
    var el = e.target;
    if (!el || !el.id || !FIELDS[el.id]) return;
    if (!draft) draft = initDraft(editId ? findWish(editId) : null);
    draft[FIELDS[el.id]] = el.value || '';
    if (el.id === 'fContent') {
      var c = host.querySelector('#cCount');
      if (c) c.textContent = String((el.value || '').length);
    }
  }

  function paint() {
    var w = editId ? findWish(editId) : null;
    if (draft) readDraft();
    else draft = initDraft(w);
    host.innerHTML = formHtml(w);
    /* 输入事件统一由 mount() 的委托监听处理，这里不再单独注册，避免重复触发 */
  }

  function applyTemple(t) {
    templeId = t.id;
    var tn = host.querySelector('#fTemple');
    var pl = host.querySelector('#fPlace');
    var bd = host.querySelector('#fBuddha');
    if (tn) tn.value = t.name;
    if (pl) pl.value = t.province + ' ' + t.city;
    if (bd && !bd.value) bd.value = t.buddha;
    pickOpen = false;
    readDraft();
    paint();
    U.toast('已带入 ' + t.name);
  }

  function syncWall(w, on) {
    if (on) {
      if (!w.publicId) SY.domain.wall.publish(w.id, { anonymous: true });
    } else if (w.publicId) {
      SY.domain.wall.retract(w.publicId);
    }
  }

  function save() {
    readDraft();
    var contentEl = host.querySelector('#fContent');
    var content = (contentEl.value || '').trim();
    if (!content) {
      U.toast('先写下一句愿望吧。');
      contentEl.focus();
      return;
    }
    var when = parseLocal(host.querySelector('#fWhen').value) || Date.now();
    var place = (host.querySelector('#fPlace').value || '').trim().slice(0, 60);
    var templeName = (host.querySelector('#fTemple').value || '').trim().slice(0, 40);
    var buddha = (host.querySelector('#fBuddha').value || '').trim().slice(0, 20);
    var plan = host.querySelector('#fPlan').value || '';
    if (plan && !/^\d{4}-\d{2}-\d{2}$/.test(plan)) plan = '';
    var nowTs = Date.now();
    var items = SY.store.get('wishes').items || [];
    var id = editId;
    var isNew = !id;

    if (isNew) {
      id = 'w_' + nowTs.toString(36) + Math.random().toString(36).slice(2, 6);
      items.unshift({
        id: id,
        content: content.slice(0, 500),
        templeId: templeId,
        templeName: templeName,
        category: 'other',
        buddha: buddha,
        place: place,
        toWall: toWall,
        planDate: plan,
        fulfillType: fulfill,
        createdAt: when,
        updatedAt: nowTs,
        fulfilled: false,
        fulfilledAt: 0,
        publicId: ''
      });
    } else {
      var w = null;
      items.forEach(function (it) { if (it.id === id) w = it; });
      if (!w) { U.toast('这个愿望找不到了。'); SY.app.go('#/wishes'); return; }
      w.content = content.slice(0, 500);
      w.templeName = templeName;
      w.templeId = templeId || w.templeId || '';
      w.buddha = buddha;
      w.place = place;
      w.toWall = toWall;
      w.planDate = plan;
      w.fulfillType = fulfill;
      w.createdAt = when;
      w.updatedAt = nowTs;
    }

    SY.store.set('wishes', { items: items });

    var fresh = findWish(id);
    if (fresh) syncWall(fresh, toWall);

    if (isNew) {
      SY.domain.points.add('wish', SY.POINTS.wish, 'wish:' + id);
      SY.app.bumpStats({ wishCount: 1 });
      if (templeId) SY.app.addTemple(templeId);
      SY.app.afterAction();
      U.toast(toWall ? '记下了，也会放到愿望墙。' : '记下了。');
    } else {
      U.toast('已经改好了。');
    }
    SY.app.go('#/wishes/' + id);
  }

  function onClick(e) {
    var go = e.target.closest('[data-go]');
    if (go) { SY.app.go(go.getAttribute('data-go')); return; }
    var f = e.target.closest('[data-fulfill]');
    if (f) {
      fulfill = f.getAttribute('data-fulfill');
      var all = host.querySelectorAll('[data-fulfill]');
      for (var i = 0; i < all.length; i++) all[i].classList.remove('is-on');
      f.classList.add('is-on');
      return;
    }
    var tp = e.target.closest('[data-temple]');
    if (tp) {
      var tid = tp.getAttribute('data-temple');
      var t = null;
      SY.TEMPLES.forEach(function (x) { if (x.id === tid) t = x; });
      if (t) applyTemple(t);
      return;
    }
    var act = e.target.closest('[data-act]');
    if (!act) return;
    var a = act.getAttribute('data-act');
    if (a === 'save') save();
    else if (a === 'now') {
      host.querySelector('#fWhen').value = toLocalValue(Date.now());
      readDraft();
      U.toast('时间已经对准此刻。');
    } else if (a === 'use-temple-place') {
      var name = (host.querySelector('#fTemple').value || '').trim();
      var hit = null;
      SY.TEMPLES.forEach(function (x) { if (x.name === name) hit = x; });
      if (hit) {
        templeId = hit.id;
        host.querySelector('#fPlace').value = hit.province + ' ' + hit.city;
        if (!host.querySelector('#fBuddha').value) host.querySelector('#fBuddha').value = hit.buddha;
        readDraft();
        U.toast('地点取自 ' + hit.name + '。');
      } else {
        pickOpen = true;
        paint();
      }
    } else if (a === 'plan-week') {
      var d = new Date(Date.now() + 7 * 24 * 3600 * 1000);
      host.querySelector('#fPlan').value = d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
      readDraft();
      U.toast('定在一周后。');
    } else if (a === 'pick-temple') {
      pickOpen = true;
      paint();
    } else if (a === 'close-temple') {
      pickOpen = false;
      paint();
    } else if (a === 'toggle-wall') {
      toWall = !toWall;
      paint();
      U.toast(toWall ? '会放到愿望墙。' : '只留给自己看。');
    }
  }

  SY.pages.wishEdit = {
    mount: function (el, ctx) {
      host = el;
      editId = (ctx && ctx.params && ctx.params.id) || '';
      pickOpen = false;
      var w = editId ? findWish(editId) : null;
      if (editId && !w) {
        U.toast(SY.COPY.e_wishMissing);
        SY.app.go('#/wishes');
        return;
      }
      draft = null;
      toWall = w ? !!w.toWall : false;
      fulfill = w ? (w.fulfillType || 'incense') : 'incense';
      templeId = w ? (w.templeId || '') : '';
      paint();
      host.addEventListener('click', onClick);
      host.addEventListener('input', onInput);
    },
    unmount: function () {
      if (!host) return;
      host.removeEventListener('click', onClick);
      host.removeEventListener('input', onInput);
      host = null;
      draft = null;
    }
  };
})(window);
