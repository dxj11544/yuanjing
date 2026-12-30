/* js/pages/login.js —— 进入页：头像、昵称、性别
   资料写入 siyuan.v1.profile，刷新/重开浏览器后直接进入。 */
(function (global) {
  'use strict';
  var SY = global.SY;
  var U = SY.ui;
  var host = null;
  var draft = null;
  var mode = 'enter';
  var composing = false;

  function esc(v) { return U.esc ? U.esc(v) : String(v == null ? '' : v); }

  /* 只保留中文、字母、数字、下划线与间隔号，并截到上限 */
  function clean(v) {
    var s = String(v == null ? '' : v)
      .replace(/[\u0000-\u001f\u007f]/g, '')
      .replace(/[^0-9A-Za-z_\u3400-\u4dbf\u4e00-\u9fff\uF900-\uFAFF·]/g, '');
    return s.slice(0, SY.NICK_MAX);
  }

  function validate(nick) {
    var s = clean(nick);
    if (!s) return { ok: false, msg: '还没起名字，先留一个称呼' };
    if (s.length < SY.NICK_MIN) return { ok: false, msg: '昵称至少要 1 个字' };
    if (s.length > SY.NICK_MAX) return { ok: false, msg: '昵称最多 ' + SY.NICK_MAX + ' 个字' };
    return { ok: true, value: s };
  }

  function sexHtml() {
    return SY.GENDERS.map(function (g) {
      var on = draft.gender === g.id;
      return '<button type="button" class="sex-btn' + (on ? ' is-on' : '') + '" data-sex="' + g.id + '" ' +
        'role="radio" aria-checked="' + (on ? 'true' : 'false') + '">' + g.name + '</button>';
    }).join('');
  }

  function gridHtml() {
    return SY.avatar.list(draft.gender).map(function (a) {
      var on = draft.avatarId === a.id;
      return '<button type="button" class="avatar-pick' + (on ? ' is-on' : '') + '" data-avatar="' + a.id + '" ' +
        'role="radio" aria-checked="' + (on ? 'true' : 'false') + '" aria-label="' + esc(a.name) + '">' +
        SY.avatar.html(a.id) +
        '<span class="avatar-name">' + esc(a.name) + '</span>' +
        '</button>';
    }).join('');
  }

  function previewAvatarId() {
    if (draft.avatarId) return draft.avatarId;
    return draft.gender ? SY.avatar.defaultId(draft.gender) : 'lotus';
  }

  function paint() {
    var p = SY.avatar.mine();
    mode = p.loggedIn ? 'edit' : 'enter';
    if (!draft) {
      draft = { nick: p.nick || '', gender: p.gender || '', avatarId: p.avatarId || '', err: '' };
    }

    host.innerHTML =
      '<div class="login-wrap">' +
      '<header class="login-hero">' +
      '<img class="brand-logo login-logo" src="assets/images/logo.webp" alt="" width="56" height="56">' +
      '<p class="login-kicker">愿静 · 一炷香的时间</p>' +
      '<h1 class="login-title">' + (mode === 'edit' ? '资料' : '进门') + '</h1>' +
      '<p class="login-sub">' + (mode === 'edit'
        ? '改个称呼，或换一个样子。'
        : '留一个称呼，挑一个样子，就此坐下。') + '</p>' +
      '</header>' +

      '<section class="login-card">' +
      '<div class="login-preview">' +
      '<span class="login-preview-avatar" id="loginPreviewAvatar">' + SY.avatar.html(previewAvatarId(), 'avatar-xl') + '</span>' +
      '<span class="login-preview-meta">' +
      '<strong id="loginPreviewName">' + (draft.nick ? esc(draft.nick) : '还没起名') + '</strong>' +
      '<em id="loginPreviewSex">' + SY.avatar.genderName(draft.gender) + '</em>' +
      '</span>' +
      '</div>' +

      '<div class="login-field">' +
      '<label class="login-label" for="loginNick">昵称<span class="login-req">必填</span></label>' +
      '<div class="login-input-row">' +
      '<input id="loginNick" class="input login-input" type="text" autocomplete="nickname" spellcheck="false" ' +
      'maxlength="' + SY.NICK_MAX + '" placeholder="比如：山客" value="' + esc(draft.nick) + '">' +
      '<span class="login-count" id="loginCount">' + draft.nick.length + '/' + SY.NICK_MAX + '</span>' +
      '</div>' +
      '<p class="login-tip">' + esc(SY.NICK_RULE) + '</p>' +
      '</div>' +

      '<div class="login-field">' +
      '<span class="login-label">性别<span class="login-req">必填</span></span>' +
      '<div class="login-sex" id="loginSex" role="radiogroup" aria-label="性别">' + sexHtml() + '</div>' +
      '</div>' +

      '<div class="login-field">' +
      '<span class="login-label">头像<span class="login-opt">可选</span></span>' +
      '<div class="avatar-grid" id="loginAvatars" role="radiogroup" aria-label="头像">' + gridHtml() + '</div>' +
      '<p class="login-tip">不选也行，会按性别给你一个打坐的样子；再点一下可以取消。</p>' +
      '</div>' +

      '<p class="login-err inline-err" id="loginErr"' + (draft.err ? '' : ' hidden') + '>' + esc(draft.err) + '</p>' +
      '<button type="button" class="btn btn-block login-submit" data-act="enter">' +
      (mode === 'edit' ? '保存' : '进门') + '</button>' +
      (mode === 'edit'
        ? '<div class="login-extra">' +
        '<button type="button" class="btn btn-3" data-act="back">返回</button>' +
        '<button type="button" class="btn btn-3 is-danger" data-act="logout">退出登录</button>' +
        '</div>'
        : '') +
      '<p class="login-foot">资料只保存在这台设备的浏览器里，不上传，也不需要账号密码。</p>' +
      '</section>' +
      '</div>';
  }

  function syncPreview() {
    var av = host.querySelector('#loginPreviewAvatar');
    var nm = host.querySelector('#loginPreviewName');
    var sx = host.querySelector('#loginPreviewSex');
    if (av) av.innerHTML = SY.avatar.html(previewAvatarId(), 'avatar-xl');
    if (nm) nm.textContent = draft.nick ? draft.nick : '还没起名';
    if (sx) sx.textContent = SY.avatar.genderName(draft.gender);
  }

  function syncCount() {
    var el = host.querySelector('#loginCount');
    if (el) el.textContent = draft.nick.length + '/' + SY.NICK_MAX;
  }

  function syncSex() {
    var box = host.querySelector('#loginSex');
    if (box) box.innerHTML = sexHtml();
  }

  function syncGrid() {
    var box = host.querySelector('#loginAvatars');
    if (box) box.innerHTML = gridHtml();
  }

  function showErr(msg) {
    draft.err = msg || '';
    var el = host.querySelector('#loginErr');
    if (!el) return;
    if (draft.err) { el.textContent = draft.err; el.removeAttribute('hidden'); }
    else { el.textContent = ''; el.setAttribute('hidden', ''); }
  }

  function clearErr() { if (draft.err) showErr(''); }

  function onNick(e) {
    var el = e.target;
    var raw = el.value;
    if (composing) { draft.nick = raw.slice(0, SY.NICK_MAX); syncCount(); syncPreview(); return; }
    var cleaned = clean(raw);
    if (cleaned !== raw) {
      var pos = el.selectionStart == null ? cleaned.length : el.selectionStart;
      el.value = cleaned;
      try { el.setSelectionRange(Math.min(pos, cleaned.length), Math.min(pos, cleaned.length)); } catch (err) { }
    }
    draft.nick = cleaned;
    syncCount();
    syncPreview();
    clearErr();
  }

  function pickSex(g) {
    if (draft.gender !== g) {
      draft.gender = g;
      var fixed = SY.avatar.normalize(draft.avatarId, g);
      if (fixed !== draft.avatarId) draft.avatarId = fixed;
    }
    if (SY.audio && SY.audio.sfx) SY.audio.sfx('tap');
    syncSex();
    syncGrid();
    syncPreview();
    clearErr();
  }

  function pickAvatar(id) {
    var a = SY.avatar.byId(id);
    if (!a) return;
    draft.avatarId = (draft.avatarId === id) ? '' : id;
    if (SY.audio && SY.audio.sfx) SY.audio.sfx('tap');
    syncGrid();
    syncPreview();
    clearErr();
  }

  function commit() {
    var r = validate(draft.nick);
    if (!r.ok) { showErr(r.msg); return; }
    if (!draft.gender) { showErr('还没选性别，男或女都行'); return; }

    var now = Date.now();
    var p = SY.store.get('profile');
    p.nick = r.value;
    p.alias = r.value;
    p.anonymous = false;
    p.gender = draft.gender;
    p.avatarId = draft.avatarId || '';
    p.loggedIn = true;
    p.joinedAt = p.joinedAt || now;
    p.createdAt = p.createdAt || now;
    p.updatedAt = now;
    SY.store.set('profile', p);

    var back = SY.store.get('profile');
    if (!back.loggedIn || back.nick !== r.value) {
      showErr('这次没存上，检查一下浏览器是否允许本地存储');
      return;
    }
    if (SY.domain && SY.domain.rooms) SY.domain.rooms.leave();
    if (SY.audio && SY.audio.sfx) SY.audio.sfx('tap');
    U.toast(mode === 'edit' ? '资料已更新。' : '进门了，' + r.value);
    /* 从只读页点写入动作被引导过来的，进门后回到原目标页 */
    SY.app.go(mode === 'edit' ? '#/me' : SY.app.takeBack('#/home'));
  }

  function logout() {
    U.sheet({
      title: '退出登录',
      body: '退出后这台设备会回到进入页，愿望与积分仍留在本机，下次用同一个昵称进门即可。',
      ok: '退出',
      cancel: '留下',
      onOk: function () {
        var p = SY.store.get('profile');
        p.loggedIn = false;
        p.updatedAt = Date.now();
        SY.store.set('profile', p);
        if (SY.domain && SY.domain.rooms) SY.domain.rooms.leave();
        draft = null;
        U.toast('已退出。');
        SY.app.go('#/login');
      }
    });
  }

  function onClick(e) {
    var t = e.target;
    var sexBtn = t.closest ? t.closest('[data-sex]') : null;
    if (sexBtn && host.contains(sexBtn)) { pickSex(sexBtn.getAttribute('data-sex')); return; }
    var avBtn = t.closest ? t.closest('[data-avatar]') : null;
    if (avBtn && host.contains(avBtn)) { pickAvatar(avBtn.getAttribute('data-avatar')); return; }
    var act = t.closest ? t.closest('[data-act]') : null;
    if (!act || !host.contains(act)) return;
    var name = act.getAttribute('data-act');
    if (name === 'enter') commit();
    else if (name === 'back') SY.app.go('#/me');
    else if (name === 'logout') logout();
  }

  function onKeyDown(e) {
    if (e.key !== 'Enter') return;
    if (!e.target || !e.target.closest) return;
    if (!e.target.closest('#loginNick')) return;
    e.preventDefault();
    commit();
  }

  function onInput(e) {
    if (e.target && e.target.id === 'loginNick') onNick(e);
  }

  function onComposition(e) {
    if (e.type === 'compositionstart') composing = true;
    else {
      composing = false;
      var el = host.querySelector('#loginNick');
      if (el) onNick({ target: el });
    }
  }

  SY.pages.login = {
    mount: function (el) {
      host = el;
      draft = null;
      paint();
      host.addEventListener('click', onClick);
      host.addEventListener('keydown', onKeyDown);
      host.addEventListener('input', onInput);
      host.addEventListener('compositionstart', onComposition);
      host.addEventListener('compositionend', onComposition);
    },
    unmount: function () {
      if (!host) return;
      host.removeEventListener('click', onClick);
      host.removeEventListener('keydown', onKeyDown);
      host.removeEventListener('input', onInput);
      host.removeEventListener('compositionstart', onComposition);
      host.removeEventListener('compositionend', onComposition);
      host = null;
      draft = null;
    }
  };
})(window);
