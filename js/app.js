/* app.js —— 启动、20 条 hash 路由、登录拦截、顶栏、TabBar、音频手势解锁、错误兜底 */
(function (global) {
  'use strict';
  var SY = global.SY;
  var C = SY.COPY;

  /* ---------- 路由表（20 条） ---------- */
  var ROUTES = [
    { p: /^#\/login$/, page: 'login', title: '进门', sub: '', tab: '', back: false, bg: 'home', bare: true },
    { p: /^#\/home$/, page: 'home', title: C.title, sub: C.sub, tab: 'home', back: false, bg: 'home' },
    { p: /^#\/temples$/, page: 'temple', title: '选择寺院', sub: '', tab: '', back: true, bg: 'courtyard' },
    { p: /^#\/incense$/, page: 'incense', title: '上香', sub: '', tab: '', back: true, bg: 'incense' },
    { p: /^#\/meditate$/, page: 'meditate', title: '静坐', sub: '', tab: 'meditate', back: true, bg: 'meditate' },
    { p: /^#\/meditate\/room\/([^\/]+)$/, page: 'room', title: '共修房间', sub: '', tab: '', back: true, bg: 'room', keys: ['roomId'] },
    { p: /^#\/wishes$/, page: 'wishes', title: '我的愿望', sub: '', tab: 'wishes', back: true, bg: '' },
    { p: /^#\/wishes\/new$/, page: 'wishEdit', title: '写下愿望', sub: '', tab: '', back: true, bg: '' },
    { p: /^#\/wishes\/([^\/]+)\/edit$/, page: 'wishEdit', title: '编辑愿望', sub: '', tab: '', back: true, bg: '', keys: ['id'] },
    { p: /^#\/wishes\/([^\/]+)$/, page: 'wishDetail', title: '愿望详情', sub: '', tab: '', back: true, bg: '', keys: ['id'] },
    { p: /^#\/wall$/, page: 'wall', title: '许愿墙', sub: '', tab: '', back: true, bg: '' },
    { p: /^#\/rank$/, page: 'rank', title: '排行', sub: '', tab: '', back: true, bg: '' },
    { p: /^#\/rank\/heat$/, page: 'rank', title: '香火热度榜', sub: '', tab: '', back: true, bg: '', keys: ['kind'] },
    { p: /^#\/rank\/fulfill$/, page: 'rank', title: '我的达成回顾', sub: '', tab: '', back: true, bg: '', keys: ['kind'] },
    { p: /^#\/me$/, page: 'me', title: '我的', sub: '', tab: 'me', back: false, bg: '' },
    { p: /^#\/me\/checkin$/, page: 'checkin', title: '签到', sub: '', tab: '', back: true, bg: '' },
    { p: /^#\/me\/points$/, page: 'points', title: '积分', sub: '', tab: '', back: true, bg: '' },
    { p: /^#\/me\/badges$/, page: 'badges', title: '徽章', sub: '', tab: '', back: true, bg: '' },
    { p: /^#\/settings$/, page: 'settings', title: '设置', sub: '', tab: '', back: true, bg: '' },
    { p: /^#\/about$/, page: 'about', title: '关于与声明', sub: '', tab: '', back: true, bg: '' }
  ];

  var CATS = [
    { id: 'life', label: '生活' },
    { id: 'health', label: '健康' },
    { id: 'study', label: '学业' },
    { id: 'work', label: '事业' },
    { id: 'relation', label: '关系' },
    { id: 'other', label: '其他' }
  ];

  var dom = {};
  var current = { page: null, name: '' };
  var unlocked = false;

  function $(id) { return document.getElementById(id); }

  function catLabel(id) {
    var out = '其他';
    CATS.forEach(function (c) { if (c.id === id) out = c.label; });
    return out;
  }

  function templeById(id) {
    var out = null;
    SY.TEMPLES.forEach(function (t) { if (t.id === id) out = t; });
    return out;
  }

  /* ---------- 统计字段累加 ---------- */
  function bumpStats(patch) {
    var stats = SY.store.get('stats');
    Object.keys(patch).forEach(function (k) {
      if (typeof patch[k] === 'number') {
        stats[k] = (typeof stats[k] === 'number' ? stats[k] : 0) + patch[k];
      }
    });
    stats.lastActiveAt = Date.now();
    SY.store.set('stats', stats);
    return stats;
  }

  function setStatMax(key, value) {
    var stats = SY.store.get('stats');
    var cur = typeof stats[key] === 'number' ? stats[key] : 0;
    if (value > cur) stats[key] = value;
    stats.lastActiveAt = Date.now();
    SY.store.set('stats', stats);
    return stats;
  }

  function addTemple(id) {
    if (!id) return;
    var stats = SY.store.get('stats');
    var list = Array.isArray(stats.templeIds) ? stats.templeIds.slice(0) : [];
    if (list.indexOf(id) < 0) list.push(id);
    stats.templeIds = list;
    stats.lastActiveAt = Date.now();
    SY.store.set('stats', stats);
  }

  function afterAction() {
    if (SY.domain && SY.domain.badges && SY.domain.badges.evaluate) {
      SY.domain.badges.evaluate();
    }
  }

  /* 全站已去掉背景（v4）：原 bgOf() 按路由返回页面底图、并交给 SY.ui.setBg 注入，
     该逻辑整体移除，全站改为纯色底（css 的 .page-bg / .med-bg 层也已删除） */

  /* ---------- 顶栏 ---------- */
  /* 全站音乐开关：除登录页（bare）外的每个页面顶栏都挂同一枚按钮，
     状态取自 siyuan.v1.settings.musicOn，点击后写回并立即启停背景音乐，
     因此任意页面切换、刷新、跨页面返回都保持同一状态；
     静坐页内部的「更换音乐 / 关闭音乐」也会把状态同步回这枚按钮 */
  var musicToggle = null;

  function paintMusicBtn(btn, on) {
    if (!btn) return;
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    btn.setAttribute('aria-label', on ? '背景音乐已开启' : '背景音乐已关闭');
    btn.innerHTML = SY.ui.icon(on ? 'music' : 'mute');
  }

  function musicBtn() {
    var s = SY.store.get('settings');
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'icon-btn';
    btn.setAttribute('data-act', 'music-toggle');
    paintMusicBtn(btn, s.musicOn);
    btn.addEventListener('click', function () {
      var cur = SY.store.get('settings');
      var on = SY.audio.setMusicOn(!cur.musicOn);
      paintMusicBtn(btn, on);
      SY.ui.toast(on ? '音乐已开启' : C.musicMute);
    });
    musicToggle = btn;
    return btn;
  }

  function syncMusicBtn() {
    if (!musicToggle || !document.body.contains(musicToggle)) return;
    paintMusicBtn(musicToggle, !!SY.store.get('settings').musicOn);
  }

  function setTop(route) {
    var bar = dom.topbar;
    if (!bar) return;
    if (route.bare) {
      bar.setAttribute('hidden', '');
      dom.topRight.innerHTML = '';
      return;
    }
    bar.removeAttribute('hidden');
    dom.topTitle.textContent = route.title || '';
    dom.topSub.textContent = route.sub || '';
    dom.topSub.hidden = !route.sub;
    dom.topBack.hidden = !route.back;
    dom.topBack.innerHTML = SY.ui.icon('back');
    dom.topRight.innerHTML = '';
    /* 除登录页外所有路由都显示音乐开关（登录页 bare，已在上面提前 return） */
    dom.topRight.appendChild(musicBtn());
  }

  /* ---------- TabBar ---------- */
  function fillTabs() {
    if (!dom.tabbar) return;
    var map = { home: ['home', '首页'], meditate: ['meditate', '静坐'], wishes: ['note', '愿望'], me: ['me', '我的'] };
    var tabs = dom.tabbar.querySelectorAll('.tab');
    for (var i = 0; i < tabs.length; i++) {
      var key = tabs[i].getAttribute('data-tab');
      var cfg = map[key] || ['home', key];
      tabs[i].innerHTML = SY.ui.icon(cfg[0]) + '<span>' + cfg[1] + '</span>';
    }
  }

  function setTab(active) {
    if (!dom.tabbar) return;
    dom.tabbar.hidden = !active;
    var tabs = dom.tabbar.querySelectorAll('.tab');
    for (var i = 0; i < tabs.length; i++) {
      var on = tabs[i].getAttribute('data-tab') === active;
      if (on) tabs[i].classList.add('is-active');
      else tabs[i].classList.remove('is-active');
      if (on) tabs[i].setAttribute('aria-current', 'page');
      else tabs[i].removeAttribute('aria-current');
    }
  }

  /* ---------- 渲染 ---------- */
  function parse() {
    var raw = location.hash || '';
    if (!raw || raw === '#' || raw === '#/') raw = '#/home';
    for (var i = 0; i < ROUTES.length; i++) {
      var r = ROUTES[i];
      var m = raw.match(r.p);
      if (m) {
        var params = {};
        if (r.keys) {
          r.keys.forEach(function (k, idx) {
            var v = m[idx + 1] || '';
            try { v = decodeURIComponent(v); } catch (e) { }
            params[k] = v;
          });
        }
        if (r.page === 'rank' && !params.kind) params.kind = raw.indexOf('fulfill') >= 0 ? 'fulfill' : 'heat';
        return { route: r, params: params, hash: raw };
      }
    }
    return { route: ROUTES[0], params: {}, hash: '#/home', unknown: true };
  }

  /* ---------- 登录态 ---------- */
  function isIn() {
    var p = SY.store.get('profile');
    return !!(p && p.loggedIn && p.nick);
  }

  /* ---------- 只读浏览与回跳 ---------- */
  /* 未登录也能看的页面；写入类页面则引导进门，成功后回到原目标 */
  var PUBLIC_PAGES = { login: 1, home: 1, temple: 1, wall: 1 };
  var BACK_KEY = 'siyuan.v1.__backTo';
  var GUEST_TIP_KEY = 'siyuan.v1.__guestTip';
  var ROUTE_TIP_KEY = 'siyuan.v1.__routeTip';

  function rememberBack(hash) {
    if (!hash || hash === '#/login') return;
    try { sessionStorage.setItem(BACK_KEY, hash); } catch (e) { }
  }

  function takeBack(fallback) {
    var out = '';
    try {
      out = sessionStorage.getItem(BACK_KEY) || '';
      sessionStorage.removeItem(BACK_KEY);
    } catch (e) { }
    if (!out || out === '#/login') return fallback || '#/home';
    return out;
  }

  function onceBar(msg, key) {
    if (!msg) return;
    var k = key || GUEST_TIP_KEY;
    try {
      if (sessionStorage.getItem(k)) return;
      sessionStorage.setItem(k, '1');
    } catch (e) { }
    if (SY.ui && SY.ui.bar) SY.ui.bar(msg, 2600);
  }

  function render() {
    var hit = parse();

    /* 未知路由：一次提示后回首页，之后不再打扰 */
    if (hit.unknown) {
      try { history.replaceState(null, '', '#/home'); } catch (e) { location.hash = '#/home'; }
      hit = parse();
      onceBar(C.e_unknownRoute, ROUTE_TIP_KEY);
    }

    /* 只读页可直接看；写入类页面先引导进门，并记住要回来的位置 */
    if (!PUBLIC_PAGES[hit.route.page] && !isIn()) {
      rememberBack(hit.hash);
      try { history.replaceState(null, '', '#/login'); } catch (e) { location.hash = '#/login'; }
      hit = parse();
      onceBar(C.g_loginNeeded, GUEST_TIP_KEY);
    }

    document.documentElement.setAttribute('data-guest', isIn() ? 'off' : 'on');

    var route = hit.route;
    var page = SY.pages[route.page];

    if (current.page && typeof current.page.unmount === 'function') {
      try { current.page.unmount(); } catch (e) { }
    }
    current = { page: null, name: route.page };

    document.title = (route.page === 'home') ? C.title : (route.title + ' · ' + C.title);
    document.body.classList.toggle('is-bare', !!route.bare);
    setTop(route);
    setTab(route.tab || '');
  
    dom.view.innerHTML = '';
    dom.view.className = 'view' + (route.tab ? ' with-tab' : '');
    var host = document.createElement('div');
    host.className = 'page';
    dom.view.appendChild(host);

    if (!page || typeof page.mount !== 'function') {
      host.innerHTML = SY.ui.emptyBlock('这一页暂时打不开。');
      SY.ui.bar('请返回首页重试。', 2400);
      return;
    }

    current.page = page;
    try {
      page.mount(host, { params: hit.params, route: route, hash: hit.hash });
    } catch (e) {
      host.innerHTML = SY.ui.emptyBlock('这一页暂时打不开。');
      SY.ui.bar('请返回首页重试。', 2400);
    }
    window.scrollTo(0, 0);
    if (SY.miniCenser && SY.miniCenser.syncOffset) SY.miniCenser.syncOffset();
  }

  /* ---------- 手势解锁音频 ---------- */
  function unlock() {
    if (unlocked) return;
    unlocked = true;
    detachUnlock();
    var s = SY.store.get('settings');
    if (s.musicOn) SY.audio.play(s.trackId);
  }
  function detachUnlock() {
    document.removeEventListener('pointerdown', unlock, true);
    document.removeEventListener('touchstart', unlock, true);
    document.removeEventListener('keydown', unlock, true);
  }

  /* 全局错误兜底：同一时段只提示一次，自身出错也不再抛出 */
  var globalTipLock = 0;
  function globalTip() {
    var now = Date.now();
    if (now - globalTipLock < 8000) return;
    globalTipLock = now;
    try { if (SY.ui && SY.ui.bar) SY.ui.bar(C.e_broken, 2600); } catch (e) { }
  }

  function bind() {
    document.addEventListener('pointerdown', unlock, true);
    document.addEventListener('touchstart', unlock, true);
    document.addEventListener('keydown', unlock, true);

    dom.topBack.addEventListener('click', function () {
      if (history.length > 1) history.back();
      else location.hash = '#/home';
    });

    window.addEventListener('hashchange', render);

    /* 音乐状态由任意入口改变时（顶栏开关 / 静坐页曲目面板 / 设置页），顶栏按钮同步 */
    document.addEventListener('sy:music', syncMusicBtn);

    document.addEventListener('visibilitychange', function () {
      if (document.hidden) return;
      if (!unlocked) return;
      var s = SY.store.get('settings');
      if (s.musicOn && !SY.audio.isPlaying()) SY.audio.play(s.trackId);
    });

    window.addEventListener('error', globalTip);
    window.addEventListener('unhandledrejection', globalTip);
  }

  /* ---------- 对外工具 ---------- */
  SY.app = {
    go: function (hash) {
      if (!hash) return;
      if (location.hash === hash) render();
      else location.hash = hash;
    },
    back: function (fallback) {
      if (history.length > 1) history.back();
      else location.hash = fallback || '#/home';
    },
    render: render,
    isIn: isIn,
    takeBack: takeBack,
    /* 写入动作前调用：记住当前位置并引导进门，返回 false 便于提前退出 */
    needLogin: function (hash) {
      rememberBack(hash || location.hash);
      onceBar(C.g_loginNeeded, GUEST_TIP_KEY);
      SY.app.go('#/login');
      return false;
    },
    temple: templeById,
    temples: function () { return SY.TEMPLES.slice(0); },
    cats: function () { return CATS.slice(0); },
    catLabel: catLabel,
    bumpStats: bumpStats,
    setStatMax: setStatMax,
    addTemple: addTemple,
    afterAction: afterAction,
    nowTemple: function () {
      var stats = SY.store.get('stats');
      return stats.lastTempleId ? templeById(stats.lastTempleId) : null;
    }
  };

  /* ---------- 启动 ---------- */
  function boot() {
    dom.topbar = $('topbar');
    dom.topTitle = $('topTitle');
    dom.topSub = $('topSub');
    dom.topBack = $('topBack');
    dom.topRight = $('topRight');
    dom.tabbar = $('tabbar');
    dom.view = $('view');
    dom.footer = $('footer');

    var s = SY.store.get('settings');
    SY.ui.applyTheme(s.theme);
    SY.ui.applyReduceMotion(s.reduceMotion);

    if (SY.store.schemaCheck && SY.store.schemaCheck() === false) {
      SY.ui.bar(C.e_broken, 3200);
    }
    if (SY.store.hintStore) SY.store.hintStore();
    if (SY.domain.wall && SY.domain.wall.ensureSeed) {
      try { SY.domain.wall.ensureSeed(); } catch (e) { }
    }
    SY.audio.init();
    fillTabs();
    bind();
    if (SY.miniCenser && SY.miniCenser.init) {
      try { SY.miniCenser.init(); } catch (e) { }
    }

    var stats = SY.store.get('stats');
    if (stats.bestStreak) {
      var ck = SY.domain.checkin.state();
      if (ck && ck.bestStreak > stats.bestStreak) setStatMax('bestStreak', ck.bestStreak);
    }
    afterAction();
    render();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})(window);
