/* pages/home.js —— 首页：寄语、当前寺院、上香场景、签到卡、共修入口、三卡栅格、累计统计 */
(function (global) {
  'use strict';
  var SY = global.SY;
  var U = SY.ui;
  var C = SY.COPY;

  /* 未登录时用的中性打坐者：纯 SVG 线面剪影，不引用任何图片，跟随明暗主题取色 */
  var NEUTRAL_SITTER = '<svg class="hs-neutral" viewBox="0 0 176 152" aria-hidden="true" focusable="false">' +
    '<circle cx="88" cy="27" r="19"></circle>' +
    '<path d="M78 47h20c2 6 3 11 3 15h-26c0-4 1-9 3-15z"></path>' +
    '<path d="M88 58c-16 0-27 7-33 17-4 7-6 15-7 23-1 5 3 9 8 9h64c5 0 9-4 8-9-1-8-3-16-7-23-6-10-17-17-33-17z"></path>' +
    '<path d="M55 80c-8 9-13 21-14 32-1 6 3 10 9 10 5 0 9-4 10-9 1-8 4-16 9-23z"></path>' +
    '<path d="M121 80c8 9 13 21 14 32 1 6-3 10-9 10-5 0-9-4-10-9-1-8-4-16-9-23z"></path>' +
    '<path d="M88 100c-19 0-35 5-45 12-6 4-9 9-9 14 0 6 5 10 11 10h86c6 0 11-4 11-10 0-5-3-10-9-14-10-7-26-12-45-12z"></path>' +
    '</svg>';

  function hashStr(s) {
    var n = 0;
    for (var i = 0; i < s.length; i++) n = (n * 31 + s.charCodeAt(i)) % 100003;
    return n;
  }

  function quoteOf() {
    var pool = SY.WISH_PHRASES || [];
    if (!pool.length) return '';
    return pool[hashStr(U.dateKeyOf(Date.now())) % pool.length];
  }

  function dataset() {
    var st = SY.store.get('stats');
    var wishStats = {};
    SY.store.get('wishes').items.forEach(function (w) {
      var s = wishStats[w.templeId] || (wishStats[w.templeId] = { total: 0, fulfilled: 0 });
      s.total++;
      if (w.fulfilled) s.fulfilled++;
    });
    return {
      temples: SY.TEMPLES,
      wishStats: wishStats,
      behavior: {
        incenseCount: st.incenseCount || 0,
        meditateMinutes: st.meditateMinutes || 0,
        wishCount: st.wishCount || 0,
        blessCount: st.blessDistinctCount || 0,
        streak: st.bestStreak || 0,
        coSessions: st.coSessions || 0,
        wallCount: st.wallCount || 0
      }
    };
  }

  function topOf(type) {
    var rows = SY.domain.rank.computeRank(type, dataset());
    return rows.length ? rows[0] : null;
  }


  function checkinCard() {
    var sum = SY.domain.checkin.summary();
    if (sum.signedToday) {
      return '<div class="card row row-between" data-go="#/me/checkin">' +
        '<div class="col"><span class="h3">' + U.esc(C.checkinToday) + '</span>' +
        '<span class="t-sm muted">连续 ' + sum.streak + ' 天</span></div>' +
        '<span class="tag tag-done">已记下</span></div>';
    }
    return '<div class="card row row-between" data-act="sign">' +
      '<div class="col"><span class="h3">' + U.esc(C.checkinToday) + '</span>' +
      '<span class="t-sm muted">连续 ' + sum.streak + ' 天 · 今日 +' + sum.todayReward + '</span></div>' +
      '<span class="tag tag-run">签到</span></div>';
  }

  function statsBlock() {
    var st = SY.store.get('stats');
    var n = (st.incenseCount || 0) + (st.meditateSessions || 0) + (st.wishCount || 0);
    if (!n) return '<p class="t-sm muted center mt-4">' + U.esc(C.k_homeEmpty) + '</p>';
    return '<div class="stat-grid mt-4">' +
      '<div class="stat-item"><span class="stat-val">' + (st.incenseCount || 0) + '</span><span class="stat-key">炷香</span></div>' +
      '<div class="stat-item"><span class="stat-val">' + (st.meditateMinutes || 0) + '</span><span class="stat-key">分钟静坐</span></div>' +
      '<div class="stat-item"><span class="stat-val">' + (st.wishCount || 0) + '</span><span class="stat-key">个愿望</span></div>' +
      '</div>';
  }

  /* ================= 上香场景：与上香页同一套零件，状态与真实燃香同源 ================= */

  function captionOf(s) {
    if (s.done) return '这炷香燃尽了';
    if (s.active) return SY.altar.kindName(s.kindId) + '在烧 · 还剩 ' + SY.burn.fmt(s.remain);
    return '香还没点';
  }

  /* 中央打坐者：登录用户按性别取线稿形象，未登录用中性剪影 */
  function sitterHtml() {
    var me = SY.avatar.mine();
    var src = (me.loggedIn && me.gender) ? SY.avatar.figureSrc(me.gender) : '';
    if (src) {
      return '<div class="hs-figure" aria-hidden="true"><img src="' + src + '" alt=""></div>';
    }
    return '<div class="hs-figure hs-figure-neutral" aria-hidden="true">' + NEUTRAL_SITTER + '</div>';
  }

  function sceneHtml() {
    var s = SY.burn.snapshot();
    var lit = !!(s.active || s.done);
    var cap = captionOf(s);
    /* 首页场景只留打坐者与人像光晕：不放贡桌、香炉、香体与烟，也不留接触影 */
    return '<div class="home-scene v2-stage' + (lit ? ' is-lit' : ' is-idle') + (s.done ? ' is-out' : '') +
      '" id="homeScene" role="button" tabindex="0" data-go="#/incense"' +
      ' aria-label="' + U.esc(cap) + '，点这里去上一炷香">' +
      '<span class="v2-stage-glow home-scene-glow" aria-hidden="true"></span>' +
      '<span class="v3-buddha-glow home-scene-halo" aria-hidden="true"></span>' +
      sitterHtml() +
      '<span class="home-scene-cap"><span class="home-scene-dot" aria-hidden="true"></span>' +
      '<span class="home-scene-cap-txt">' + U.esc(cap) + '</span></span>' +
      '</div>';
  }

  /* 燃香状态变化时只更新状态提示，不整页重绘；首页场景已无香体，故不再改 --p 与香支 */
  function setScene(s) {
    if (!host) return;
    var el = host.querySelector('#homeScene');
    if (!el) return;
    var lit = !!(s.active || s.done);
    el.classList.toggle('is-lit', lit);
    el.classList.toggle('is-idle', !lit);
    el.classList.toggle('is-out', !!s.done);

    var cap = captionOf(s);
    var txt = el.querySelector('.home-scene-cap-txt');
    if (txt && txt.textContent !== cap) txt.textContent = cap;
    el.setAttribute('aria-label', cap + '，点这里去上一炷香');
  }

  /* ================= 三卡栅格：愿望墙 / 静坐统计 / 榜单，等宽等高 ================= */

  function miniCard(go, val, key, sub) {
    return '<div class="mini-card" role="button" tabindex="0" data-go="' + go + '">' +
      '<span class="mini-val">' + val + '</span>' +
      '<span class="mini-key">' + key + '</span>' +
      '<span class="mini-sub">' + sub + '</span></div>';
  }

  function cardsHtml() {
    var st = SY.store.get('stats');
    var heat = topOf('heat');
    var fulfilled = SY.store.get('wishes').items.filter(function (w) { return w.fulfilled; }).length;
    var wallTotal = SY.domain.wall.list({ pageSize: 1 }).total;
    return '<div class="home-grid-3 mt-4">' +
      miniCard('#/wall', String(wallTotal), '条心愿在墙上', '祝福 ' + (st.blessDistinctCount || 0) + ' 次') +
      miniCard('#/meditate', String(st.meditateMinutes || 0), '分钟静坐', '共 ' + (st.meditateSessions || 0) + ' 次') +
      miniCard('#/rank/heat', U.esc(heat ? heat.name : '—'), U.esc(C.rankHeat), '已达成 ' + fulfilled + ' 个愿望') +
      '</div>';
  }

  var host = null;
  var burnOff = null;

  function repaint() {
    if (host) paint();
  }

  function paint() {
    var t = SY.app.nowTemple();
    var b = SY.buddha.current();
    var html = '';

    /* 顶部一排两个入口：左边换寺院，右边换背景，各占一半，窄屏也不换行 */
    html += '<div class="home-top">' +
      '<button type="button" class="temple-chip is-chip" data-go="#/temples" aria-label="当前寺院，点这里换一座">' +
      '<span class="chip-ico">' + U.icon('gate') + '</span>' +
      '<span class="chip-txt"><span class="chip-name">' + U.esc(t ? t.name : '还没有选寺院') + '</span>' +
      '<span class="chip-sub">' + U.esc(t ? (t.province + ' · ' + t.city) : '点这里挑一座') + '</span></span>' +
      '<span class="chev">' + U.icon('chevron') + '</span></button>' +
      '<button type="button" class="temple-chip is-chip is-shrine-chip" data-act="buddha" aria-label="当前背景，点这里换一个">' +
      '<span class="chip-ico chip-ico-art">' + SY.buddha.thumbHtml(b.id) + '</span>' +
      '<span class="chip-txt"><span class="chip-name">背景 · ' + U.esc(b.name) + '</span>' +
      '<span class="chip-sub">' + U.esc(b.custom ? '自定义 · 只存在本机' : b.halo) + '</span></span>' +
      '<span class="chev">' + U.icon('chevron') + '</span></button>' +
      '</div>';

    html += '<p class="home-quote mt-4">' + U.esc(quoteOf()) + '</p>';

    /* 上香场景：构图与上香页一致，人物居上半部、香炉居下部中央 */
    html += sceneHtml();

    html += '<div class="mt-4">' + checkinCard() + '</div>';

    html += '<div class="card home-sit-tag mt-3" data-go="#/meditate">' +
      '<span class="t-sm">' + U.esc(C.coOnline) + '</span></div>';

    /* 愿望墙 / 静坐统计 / 榜单：同一尺寸卡片栅格，窄屏单列、宽屏同一行 */
    html += cardsHtml();

    /* 三个主要动作上下竖排：上一炷香 / 许一个愿 / 静坐片刻，宽度一致、三色区分（朱砂 / 深木 / 黛青） */
    html += '<div class="home-actions home-actions-end home-actions-3 mt-5">' +
      '<button type="button" class="btn" data-go="#/incense">' + U.esc(C.incense) + '</button>' +
      '<button type="button" class="btn btn-2" data-go="#/wishes/new">许一个愿</button>' +
      '<button type="button" class="btn btn-2" data-go="#/meditate">' + U.esc(C.meditate) + '</button>' +
      '</div>';

    html += statsBlock();
    host.innerHTML = html;
    setScene(SY.burn.snapshot());
  }

  function onClick(e) {
    if (e.target.closest('[data-act="buddha"]')) { SY.buddha.open({ onPick: repaint }); return; }
    var go = e.target.closest('[data-go]');
    if (go) { SY.app.go(go.getAttribute('data-go')); return; }
    var act = e.target.closest('[data-act]');
    if (!act) return;
    if (act.getAttribute('data-act') === 'sign') {
      var r = SY.domain.checkin.sign();
      if (r.ok) {
        U.toast(C.checkinOk.replace('{N}', String(r.streak)) + ' +' + r.reward);
        SY.app.afterAction();
      } else if (r.reason === 'signed') {
        U.toast('今天已经记下了。');
      } else {
        U.toast(C.e_time);
      }
      paint();
    }
  }

  function onKey(e) {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    if (e.target.tagName === 'BUTTON') return;
    var sr = e.target.closest('[data-act="buddha"]');
    if (sr) { e.preventDefault(); SY.buddha.open({ onPick: repaint }); return; }
    var go = e.target.closest('[data-go]');
    if (go) { e.preventDefault(); SY.app.go(go.getAttribute('data-go')); }
  }

  SY.pages.home = {
    mount: function (el) {
      host = el;
      paint();
      host.addEventListener('click', onClick);
      host.addEventListener('keydown', onKey);
      if (burnOff) { burnOff(); burnOff = null; }
      burnOff = SY.burn.on(setScene);
    },
    unmount: function () {
      if (burnOff) { burnOff(); burnOff = null; }
      if (!host) return;
      host.removeEventListener('click', onClick);
      host.removeEventListener('keydown', onKey);
      host = null;
    }
  };
})(window);
