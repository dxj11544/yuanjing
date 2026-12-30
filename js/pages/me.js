/* pages/me.js —— 我的：资料卡、修行记录、设置与退出 */
(function (global) {
  'use strict';
  var SY = global.SY;
  var C = SY.COPY;
  var U = SY.ui;

  var host = null;

  function num(v) { return String(v == null || v === '' ? 0 : v); }

  function statItem(value, label) {
    return '<div class="me-stat">' +
      '<b class="me-stat-num">' + U.esc(num(value)) + '</b>' +
      '<span class="me-stat-label">' + U.esc(label) + '</span>' +
    '</div>';
  }

  function cellRow(items) {
    return items.map(function (it) {
      var val = it.val === undefined || it.val === null || it.val === '' ? '' : String(it.val);
      return '<button type="button" class="me-cell" data-go="' + U.esc(it.go) + '">' +
        '<span class="me-cell-main">' +
          '<span class="me-cell-title">' + U.esc(it.title) + '</span>' +
          (it.sub ? '<span class="me-cell-sub">' + U.esc(it.sub) + '</span>' : '') +
        '</span>' +
        (val ? '<span class="me-cell-val">' + U.esc(val) + '</span>' : '') +
        '<span class="me-cell-tail">' + U.icon('chevron') + '</span>' +
      '</button>';
    }).join('');
  }

  function group(title, inner) {
    return '<section class="me-group">' +
      '<h2 class="me-group-title">' + U.esc(title) + '</h2>' +
      '<div class="me-group-body">' + inner + '</div>' +
    '</section>';
  }

  function paint() {
    if (!host) return;
    var stats = SY.store.get('stats') || {};
    var profile = SY.store.get('profile') || {};
    var acc = SY.domain.points.account() || {};
    var ck = SY.domain.checkin.summary() || {};
    var badgeN = SY.domain.badges.count() || 0;
    var badgeT = SY.domain.badges.total() || 0;
    var wishesRaw = SY.store.get('wishes');
    var wishes = wishesRaw && wishesRaw.items ? wishesRaw.items : [];
    var wishOpen = wishes.filter(function (w) { return w && !w.fulfilled; }).length;
    var loggedIn = !!profile.loggedIn;
    var me = SY.avatar.mine();

    var tags = '';
    if (profile.gender) tags += '<span class="me-tag">' + U.esc(SY.avatar.genderName(profile.gender)) + '</span>';
    tags += '<span class="me-tag' + (loggedIn ? ' is-on' : '') + '">' +
      (loggedIn ? '已进门' : '还没进门') + '</span>';

    var head =
      '<section class="card me-hero">' +
        '<div class="me-id">' +
          '<span class="me-face">' + SY.avatar.html(profile.avatarId, 'avatar-lg') + '</span>' +
          '<span class="me-id-meta">' +
            '<span class="me-alias">' + U.esc(profile.nick || profile.alias || SY.ANON_NAME) + '</span>' +
            '<span class="me-tags">' + tags + '</span>' +
          '</span>' +
          '<button type="button" class="btn btn-sm me-edit" data-go="#/login">' +
            (loggedIn ? '编辑资料' : '进门') +
          '</button>' +
        '</div>' +
        '<div class="me-stat-grid">' +
          statItem(acc.balance, '积分') +
          statItem(stats.incenseCount, '累计上香') +
          statItem(stats.meditateSessions, '静坐次数') +
          statItem(ck.streak, '连续签到') +
        '</div>' +
        '<p class="me-priv">所有记录只留在这台设备上，不上传、不公开。' +
          (me.loggedIn ? '' : '现在可以先随便逛，写东西时再进门。') + '</p>' +
      '</section>';

    var checkin =
      '<section class="card me-checkin">' +
        '<span class="me-checkin-main">' +
          '<span class="me-checkin-title">' + U.esc(ck.signedToday ? '今天已经签到' : '今天还没签到') + '</span>' +
          '<span class="me-checkin-sub">连续 ' + U.esc(num(ck.streak)) + ' 天 · 累计 ' + U.esc(num(ck.total)) + ' 天</span>' +
        '</span>' +
        '<button type="button" class="btn btn-sm" data-act="checkin"' + (ck.signedToday ? ' disabled' : '') + '>' +
          U.esc(ck.signedToday ? C.checkinDone : C.checkinToday) +
        '</button>' +
      '</section>';

    var records = group('我的记录', cellRow([
      { title: '我的愿望', sub: '进行中 ' + wishOpen + ' 条', val: wishes.length, go: '#/wishes' },
      { title: '签到记录', sub: '连续与累计', val: num(ck.streak) + ' 天', go: '#/me/checkin' },
      { title: '积分流水', sub: '余额与明细', val: num(acc.balance), go: '#/me/points' },
      { title: '徽章', sub: '点亮的成就', val: badgeN + '/' + badgeT, go: '#/me/badges' }
    ]));

    var account = group('账号与偏好', cellRow([
      { title: '个人资料', sub: loggedIn ? '昵称、性别与头像' : '进门后可改昵称与头像', go: '#/login' },
      { title: '设置', sub: '主题、动效与音效', go: '#/settings' },
      { title: '关于本站', sub: '资料与说明', go: '#/about' }
    ]));


    host.innerHTML = head + checkin + records + account +
      (loggedIn ?
        '<section class="me-group">' +
          '<div class="me-group-body">' +
            '<button type="button" class="me-cell is-danger" data-act="logout">' +
              '<span class="me-cell-main">' +
                '<span class="me-cell-title">退出登录</span>' +
                '<span class="me-cell-sub">退出后回到进门页，记录仍留在这台设备上</span>' +
              '</span>' +
            '</button>' +
          '</div>' +
        '</section>' : '') +
      '<p class="me-foot">' + U.esc(C.footer) + '</p>';
  }

  function doCheckin() {
    var r = SY.domain.checkin.sign();
    if (r && r.ok) {
      U.toast((C.checkinOk || '签到成功').replace('{N}', String(r.reward || 0)));
      SY.app.afterAction();
      paint();
    } else if (r && r.reason === 'already') {
      U.toast(C.checkinDone);
    } else {
      U.toast(C.e_time);
    }
  }

  function doLogout() {
    U.sheet({
      title: '退出登录',
      body: '退出后回到进门页，愿望与积分仍留在本机，下次用同一个昵称进门即可。',
      ok: '退出',
      cancel: '留下',
      onOk: function () {
        var p = SY.store.get('profile');
        p.loggedIn = false;
        p.updatedAt = Date.now();
        SY.store.set('profile', p);
        if (SY.domain && SY.domain.rooms) SY.domain.rooms.leave();
        U.toast('已退出。');
        SY.app.go('#/login');
      }
    });
  }

  function onClick(e) {
    var act = e.target.closest('[data-act]');
    if (act) {
      var a = act.getAttribute('data-act');
      if (a === 'checkin') { doCheckin(); return; }
      if (a === 'logout') { doLogout(); return; }
    }
    var go = e.target.closest('[data-go]');
    if (go) { SY.app.go(go.getAttribute('data-go')); }
  }

  SY.pages.me = {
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
