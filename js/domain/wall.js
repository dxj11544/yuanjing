/* domain/wall.js —— 公开许愿墙：内容清洗、发布、祝福、举报、收回 */
(function (global) {
  'use strict';
  var SY = global.SY;
  var store = SY.store;
  var U = SY.util;
  var C = SY.COPY;

  var SENSITIVE = ['代开发票', '博彩', '赌博', '加微信', '刷单', '贷款秒批', '办证', '兼职日结'];
  var REPORT_REASONS = ['广告营销', '色情低俗', '人身攻击', '虚假信息', '其他'];

  function cleanContent(text) {
    var s = String(text || '');
    s = s.replace(/https?:\/\/[^\s]+/gi, '（链接已隐藏）');
    s = s.replace(/www\.[^\s]+/gi, '（链接已隐藏）');
    s = s.replace(/1[3-9]\d{9}/g, '（号码已隐藏）');
    s = s.replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, '（邮箱已隐藏）');
    s = s.replace(/@[^\s，。！？、,]{1,20}/g, '（昵称已隐藏）');
    for (var i = 0; i < SENSITIVE.length; i++) {
      var w = SENSITIVE[i];
      while (s.indexOf(w) >= 0) s = s.replace(w, '＊＊');
    }
    s = s.replace(/\s{2,}/g, ' ');
    return s.trim().slice(0, 300);
  }

  function ensureSeed() {
    var w = store.get('wall');
    var hasSeed = w.posts.some(function (p) { return p.seed; });
    if (hasSeed) return w;
    var base = Date.now() - 3600000;
    var seeded = SY.WALL_SEED.map(function (item, idx) {
      return {
        id: 'p_seed_' + (idx + 1),
        wishId: '',
        alias: item.alias,
        anonymous: true,
        content: item.content,
        templeId: item.templeId,
        templeName: item.templeName,
        createdAt: base - idx * 1800000 - 60000,
        blessCount: item.blessCount || 0,
        seed: true
      };
    });
    w.posts = seeded.concat(w.posts);
    store.set('wall', w);
    return store.get('wall');
  }

  function posts() {
    var w = ensureSeed();
    return w.posts || [];
  }

  function hiddenSet() {
    var r = store.get('reports');
    var count = {};
    r.items.forEach(function (it) {
      count[it.postId] = (count[it.postId] || 0) + 1;
    });
    var set = {};
    Object.keys(count).forEach(function (k) { if (count[k] >= 3) set[k] = true; });
    return set;
  }

  function myWishIds() {
    var ids = {};
    store.get('wishes').items.forEach(function (w) { ids[w.id] = true; });
    return ids;
  }

  function list(opt) {
    opt = opt || {};
    var prof = store.get('profile');
    var sort = opt.sort === 'warm' ? 'warm' : 'new';
    var pageSize = opt.pageSize || SY.WALL_PAGE_SIZE;
    var hidden = hiddenSet();
    var mine = myWishIds();
    var rows = posts().filter(function (p) { return !hidden[p.id]; });
    rows = rows.map(function (p) {
      var local = !!mine[p.wishId];
      /* 署名：优先帖子记录的昵称；本地旧帖若只存了匿名占位，就回填当前昵称，保证墙上看得见人 */
      var mineName = prof && (prof.nick || prof.alias);
      var alias = (p.alias && p.alias !== SY.ANON_NAME) ? p.alias : ((local && mineName) || p.alias || SY.ANON_NAME);
      return {
        id: p.id, content: p.content, alias: alias, anonymous: p.anonymous,
        templeId: p.templeId, templeName: p.templeName, createdAt: p.createdAt,
        blessCount: p.blessCount || 0, seed: !!p.seed, isMine: local,
        pending: local && !p.seed
      };
    });
    if (sort === 'warm') {
      rows.sort(function (a, b) {
        if (b.blessCount !== a.blessCount) return b.blessCount - a.blessCount;
        return b.createdAt - a.createdAt;
      });
    } else {
      rows.sort(function (a, b) { return b.createdAt - a.createdAt; });
    }
    var start = 0;
    if (opt.cursor) {
      for (var i = 0; i < rows.length; i++) {
        if (rows[i].createdAt + '_' + rows[i].id === opt.cursor) { start = i + 1; break; }
      }
    }
    var page = rows.slice(start, start + pageSize);
    var last = page.length ? (page[page.length - 1].createdAt + '_' + page[page.length - 1].id) : '';
    return { rows: page, nextCursor: last, hasMore: start + pageSize < rows.length, total: rows.length };
  }

  function publish(wishId, opt) {
    opt = opt || {};
    var wishes = store.get('wishes');
    var wish = null;
    wishes.items.forEach(function (w) { if (w.id === wishId) wish = w; });
    if (!wish) return { ok: false, reason: 'nowish' };
    var prof = store.get('profile');
    var content = cleanContent(wish.content);
    if (!content) return { ok: false, reason: 'empty' };
    var w = ensureSeed();
    var exist = null;
    w.posts.forEach(function (p) { if (p.wishId === wishId) exist = p; });
    if (exist) return { ok: false, reason: 'exists' };
    var post = {
      id: 'p_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      wishId: wishId,
      alias: prof.nick || prof.alias || SY.ANON_NAME,
      anonymous: opt.anonymous !== false,
      content: content,
      templeId: wish.templeId,
      templeName: wish.templeName,
      createdAt: Date.now(),
      blessCount: 0,
      seed: false
    };
    w.posts.unshift(post);
    if (!store.set('wall', w)) return { ok: false, reason: 'store' };
    wish.publicId = post.id;
    wish.updatedAt = Date.now();
    store.set('wishes', wishes);
    var st = store.get('stats');
    st.wallCount = (st.wallCount || 0) + 1;
    store.set('stats', st);
    return { ok: true, post: post };
  }

  function retract(postId) {
    var w = store.get('wall');
    var idx = -1;
    for (var i = 0; i < w.posts.length; i++) {
      if (w.posts[i].id === postId) { idx = i; break; }
    }
    if (idx < 0) return { ok: false, reason: 'notfound' };
    var removed = w.posts[idx];
    w.posts.splice(idx, 1);
    store.set('wall', w);
    var wishes = store.get('wishes');
    wishes.items.forEach(function (x) {
      if (x.publicId === postId) x.publicId = '';
    });
    store.set('wishes', wishes);
    if (removed.wishId) return { ok: true };
    return { ok: true };
  }

  function bless(postId) {
    var b = store.get('bless');
    if (b.items[postId]) return { ok: false, reason: 'repeat' };
    var w = store.get('wall');
    var target = null;
    w.posts.forEach(function (p) { if (p.id === postId) target = p; });
    if (!target) return { ok: false, reason: 'notfound' };
    var mine = myWishIds();
    if (target.wishId && mine[target.wishId]) return { ok: false, reason: 'self' };
    var dk = U.dateKeyOf(Date.now());
    var todayCount = 0;
    Object.keys(b.items).forEach(function (k) {
      if (U.dateKeyOf(b.items[k]) === dk) todayCount++;
    });
    if (todayCount >= SY.CAP.bless) return { ok: false, reason: 'cap' };
    b.items[postId] = Date.now();
    store.set('bless', b);
    target.blessCount = (target.blessCount || 0) + 1;
    store.set('wall', w);
    var st = store.get('stats');
    st.blessDistinctCount = Object.keys(b.items).length;
    store.set('stats', st);
    var gained = SY.domain.points.add('bless', SY.POINTS.bless, 'bless:' + postId + ':' + dk);
    return { ok: true, gained: gained, count: target.blessCount };
  }

  function blessedIds() {
    var b = store.get('bless');
    return b.items;
  }

  /* 取消祝福：仅回退计数与去重记录，不回收已入账积分 */
  function unbless(postId) {
    var b = store.get('bless');
    if (!b.items[postId]) return { ok: false, reason: 'none' };
    delete b.items[postId];
    store.set('bless', b);
    var w = store.get('wall');
    var target = null;
    w.posts.forEach(function (p) { if (p.id === postId) target = p; });
    if (target) {
      target.blessCount = Math.max(0, (target.blessCount || 0) - 1);
      store.set('wall', w);
    }
    var st = store.get('stats');
    st.blessDistinctCount = Object.keys(b.items).length;
    store.set('stats', st);
    return { ok: true, count: target ? target.blessCount : 0 };
  }

  function report(postId, reason) {
    if (REPORT_REASONS.indexOf(reason) < 0) reason = '其他';
    var r = store.get('reports');
    var dup = r.items.some(function (it) { return it.postId === postId && it.reason === reason; });
    if (dup) return { ok: false, reason: 'repeat' };
    r.items.push({ postId: postId, reason: reason, at: Date.now() });
    store.set('reports', r);
    var cnt = r.items.filter(function (it) { return it.postId === postId; }).length;
    return { ok: true, count: cnt, hidden: cnt >= 3 };
  }

  function reportedOf(postId) {
    var r = store.get('reports');
    var out = {};
    r.items.forEach(function (it) { if (it.postId === postId) out[it.reason] = true; });
    return out;
  }

  function postByWish(wishId) {
    var w = ensureSeed();
    var found = null;
    w.posts.forEach(function (p) { if (p.wishId === wishId) found = p; });
    return found;
  }

  SY.domain = SY.domain || {};
  SY.domain.wall = {
    list: list, publish: publish, retract: retract, bless: bless, unbless: unbless, report: report,
    cleanContent: cleanContent, ensureSeed: ensureSeed, blessedIds: blessedIds,
    reportedOf: reportedOf, postByWish: postByWish,
    REASONS: REPORT_REASONS
  };
})(window);
