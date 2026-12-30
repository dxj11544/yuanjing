/* store.js —— 本地存储封装：15 个实体、校验、内存降级、导入导出 */
(function (global) {
  'use strict';
  var SY = global.SY;
  var K = SY.KEYS;
  var cache = {};
  var memMode = false;
  var memTipShown = false;
  var brokenReported = {};
  var BROKEN_PREFIX = 'siyuan.v1.__broken_';

  function now() { return Date.now(); }
  function isObj(v) { return v && typeof v === 'object' && !Array.isArray(v); }
  function isArr(v) { return Array.isArray(v); }
  function num(v, def, min, max) {
    var n = typeof v === 'number' ? v : parseFloat(v);
    if (!isFinite(n)) return def;
    if (typeof min === 'number' && n < min) return min;
    if (typeof max === 'number' && n > max) return max;
    return n;
  }
  function str(v, def, maxLen) {
    if (typeof v !== 'string') return def;
    return maxLen ? v.slice(0, maxLen) : v;
  }
  function bool(v, def) { return typeof v === 'boolean' ? v : def; }

  var DEFS = {
    meta: {
      def: function () { return { version: SY.version, schema: SY.schemaVersion, createdAt: now(), updatedAt: now() }; },
      fix: function (o) {
        return {
          version: str(o.version, SY.version, 16),
          schema: num(o.schema, 1, 1, 9999),
          createdAt: num(o.createdAt, now(), 0, 9999999999999),
          updatedAt: num(o.updatedAt, now(), 0, 9999999999999)
        };
      }
    },
    profile: {
      def: function () {
        return {
          alias: '', anonymous: true, createdAt: now(),
          nick: '', gender: '', avatarId: '', loggedIn: false, joinedAt: 0, updatedAt: now()
        };
      },
      fix: function (o) {
        var nick = str(o.nick || o.alias, '', 12);
        var gender = (o.gender === 'm' || o.gender === 'f') ? o.gender : '';
        var avatarId = str(o.avatarId, '', 24).replace(/[^a-z0-9-]/g, '');
        return {
          alias: str(o.alias || nick, '', 12),
          anonymous: bool(o.anonymous, true),
          createdAt: num(o.createdAt, now(), 0, 9999999999999),
          nick: nick,
          gender: gender,
          avatarId: avatarId,
          loggedIn: bool(o.loggedIn, false) && !!nick,
          joinedAt: num(o.joinedAt, 0, 0, 9999999999999),
          updatedAt: num(o.updatedAt, now(), 0, 9999999999999)
        };
      }
    },
    settings: {
      def: function () {
        return {
          musicOn: true, trackId: 'incense', volume: 0.4, sfxOn: true,
          theme: 'system', skin: 'plain', reduceMotion: false, ownedSkins: ['plain']
        };
      },
      fix: function (o) {
        var owned = isArr(o.ownedSkins) ? o.ownedSkins.filter(function (x) {
          return typeof x === 'string' && /^[a-z]{2,12}$/.test(x);
        }) : ['plain'];
        if (owned.indexOf('plain') < 0) owned.push('plain');
        var trackId = str(o.trackId, 'incense', 24);
        var okTrack = SY.TRACKS.some(function (t) { return t.id === trackId; });
        var theme = ['system', 'light', 'dark'].indexOf(o.theme) >= 0 ? o.theme : 'system';
        var skin = ['plain', 'lotus', 'cloud'].indexOf(o.skin) >= 0 ? o.skin : 'plain';
        return {
          musicOn: bool(o.musicOn, true),
          trackId: okTrack ? trackId : 'incense',
          volume: num(o.volume, 0.4, 0, 1),
          sfxOn: bool(o.sfxOn, true),
          theme: theme,
          skin: skin,
          reduceMotion: bool(o.reduceMotion, false),
          ownedSkins: owned
        };
      }
    },
    checkin: {
      def: function () {
        return { lastDateKey: '', streak: 0, bestStreak: 0, total: 0, days: {}, makeupMonth: '', makeupUsed: 0 };
      },
      fix: function (o) {
        var days = {};
        if (isObj(o.days)) {
          Object.keys(o.days).slice(0, 4000).forEach(function (k) {
            if (/^\d{4}-\d{2}-\d{2}$/.test(k)) {
              var rec = o.days[k] || {};
              days[k] = { at: num(rec.at, 0, 0, 9999999999999), makeup: !!rec.makeup };
            }
          });
        }
        var last = /^\d{4}-\d{2}-\d{2}$/.test(o.lastDateKey) ? o.lastDateKey : '';
        var streak = num(o.streak, 0, 0, 99999);
        var best = num(o.bestStreak, 0, 0, 99999);
        if (best < streak) best = streak;
        return {
          lastDateKey: last,
          streak: streak,
          bestStreak: best,
          total: num(o.total, 0, 0, 9999999),
          days: days,
          makeupMonth: /^\d{4}-\d{2}$/.test(o.makeupMonth) ? o.makeupMonth : '',
          makeupUsed: num(o.makeupUsed, 0, 0, 1)
        };
      }
    },
    points: {
      def: function () { return { balance: 0, ledger: [], daily: { dateKey: '', used: {}, total: 0 } }; },
      fix: function (o) {
        var balance = num(o.balance, 0, 0, SY.BALANCE_MAX);
        var ledger = [];
        if (isArr(o.ledger)) {
          o.ledger.slice(0, SY.LEDGER_MAX).forEach(function (row) {
            if (!isObj(row)) return;
            ledger.push({
              id: str(row.id, 'lg_' + Math.random().toString(36).slice(2, 10), 40),
              action: str(row.action, 'other', 20),
              delta: num(row.delta, 0, -99999, 99999),
              at: num(row.at, now(), 0, 9999999999999),
              dateKey: str(row.dateKey, '', 10),
              key: str(row.key, '', 64)
            });
          });
        }
        var daily = { dateKey: '', used: {}, total: 0 };
        if (isObj(o.daily)) {
          daily.dateKey = /^\d{4}-\d{2}-\d{2}$/.test(o.daily.dateKey) ? o.daily.dateKey : '';
          daily.total = num(o.daily.total, 0, 0, 9999);
          if (isObj(o.daily.used)) {
            Object.keys(o.daily.used).forEach(function (k) {
              daily.used[k] = num(o.daily.used[k], 0, 0, 9999);
            });
          }
        }
        return { balance: balance, ledger: ledger, daily: daily };
      }
    },
    badges: {
      def: function () { return { unlocked: {} }; },
      fix: function (o) {
        var out = {};
        var ids = SY.BADGES.map(function (b) { return b.id; });
        if (isObj(o.unlocked)) {
          Object.keys(o.unlocked).forEach(function (k) {
            if (ids.indexOf(k) < 0) return;
            var rec = o.unlocked[k];
            out[k] = { at: num(isObj(rec) ? rec.at : rec, now(), 0, 9999999999999) };
          });
        }
        return { unlocked: out };
      }
    },
    wishes: {
      def: function () { return { items: [] }; },
      fix: function (o) {
        var items = [];
        if (isArr(o.items)) {
          o.items.slice(0, 2000).forEach(function (w) {
            if (!isObj(w) || typeof w.content !== 'string') return;
            var content = w.content.slice(0, 500);
            if (!content.trim()) return;
            items.push({
              id: str(w.id, 'w_' + Math.random().toString(36).slice(2, 10), 40),
              content: content,
              templeId: str(w.templeId, '', 40),
              templeName: str(w.templeName, '', 40),
              category: ['life', 'health', 'study', 'work', 'relation', 'other'].indexOf(w.category) >= 0 ? w.category : 'other',
              buddha: str(w.buddha, '', 20),
              place: str(w.place, '', 60),
              toWall: bool(w.toWall, !!w.publicId),
              planDate: /^\d{4}-\d{2}-\d{2}$/.test(w.planDate) ? w.planDate : '',
              fulfillType: ['incense', 'meditate', 'walk', 'write', 'other'].indexOf(w.fulfillType) >= 0 ? w.fulfillType : 'incense',
              createdAt: num(w.createdAt, now(), 0, 9999999999999),
              updatedAt: num(w.updatedAt, now(), 0, 9999999999999),
              fulfilled: !!w.fulfilled,
              fulfilledAt: num(w.fulfilledAt, 0, 0, 9999999999999),
              publicId: str(w.publicId, '', 40)
            });
          });
        }
        items.sort(function (a, b) { return b.createdAt - a.createdAt; });
        return { items: items };
      }
    },
    wall: {
      def: function () { return { posts: [] }; },
      fix: function (o) {
        var posts = [];
        if (isArr(o.posts)) {
          o.posts.slice(0, 500).forEach(function (p) {
            if (!isObj(p) || typeof p.content !== 'string') return;
            posts.push({
              id: str(p.id, 'p_' + Math.random().toString(36).slice(2, 10), 40),
              wishId: str(p.wishId, '', 40),
              alias: str(p.alias, SY.ANON_NAME, 20),
              anonymous: bool(p.anonymous, true),
              content: p.content.slice(0, 500),
              templeId: str(p.templeId, '', 40),
              templeName: str(p.templeName, '', 40),
              createdAt: num(p.createdAt, now(), 0, 9999999999999),
              blessCount: num(p.blessCount, 0, 0, 999999),
              seed: !!p.seed
            });
          });
        }
        posts.sort(function (a, b) { return b.createdAt - a.createdAt; });
        return { posts: posts };
      }
    },
    bless: {
      def: function () { return { items: {} }; },
      fix: function (o) {
        var items = {};
        if (isObj(o.items)) {
          Object.keys(o.items).slice(0, 3000).forEach(function (k) {
            items[k] = num(o.items[k], now(), 0, 9999999999999);
          });
        }
        return { items: items };
      }
    },
    reports: {
      def: function () { return { items: [] }; },
      fix: function (o) {
        var items = [];
        if (isArr(o.items)) {
          o.items.slice(0, 3000).forEach(function (r) {
            if (!isObj(r)) return;
            items.push({
              postId: str(r.postId, '', 40),
              reason: str(r.reason, '其他', 20),
              at: num(r.at, now(), 0, 9999999999999)
            });
          });
        }
        return { items: items };
      }
    },
    rooms: {
      def: function () { return { mySeat: null, session: null }; },
      fix: function (o) {
        var mySeat = null;
        if (isObj(o.mySeat) && typeof o.mySeat.roomId === 'string' && isFinite(o.mySeat.seatIndex)) {
          mySeat = { roomId: o.mySeat.roomId.slice(0, 40), seatIndex: num(o.mySeat.seatIndex, 0, 0, 8) };
        }
        var session = null;
        if (isObj(o.session) && typeof o.session.roomId === 'string') {
          session = {
            roomId: o.session.roomId.slice(0, 40),
            startedAt: num(o.session.startedAt, now(), 0, 9999999999999),
            durationMs: num(o.session.durationMs, 900000, 0, 7200000),
            elapsedMs: num(o.session.elapsedMs, 0, 0, 7200000)
          };
        }
        return { mySeat: mySeat, session: session };
      }
    },
    stats: {
      def: function () {
        return {
          incenseCount: 0, meditateSessions: 0, meditateMinutes: 0, meditateDays: [], woodfishCount: 0,
          checkinTotal: 0, bestStreak: 0, wishCount: 0, fulfilledCount: 0, wallCount: 0,
          blessDistinctCount: 0, coSessions: 0, coMinutes: 0, templeIds: [], lastTempleId: '', lastActiveAt: now()
        };
      },
      fix: function (o) {
        function arr(v, maxN) {
          if (!isArr(v)) return [];
          var out = [];
          v.slice(0, maxN).forEach(function (x) { if (typeof x === 'string') out.push(x.slice(0, 40)); });
          return out;
        }
        return {
          incenseCount: num(o.incenseCount, 0, 0, 9999999),
          meditateSessions: num(o.meditateSessions, 0, 0, 9999999),
          meditateMinutes: num(o.meditateMinutes, 0, 0, 99999999),
          meditateDays: arr(o.meditateDays, 3000),
          woodfishCount: num(o.woodfishCount, 0, 0, 99999999),
          checkinTotal: num(o.checkinTotal, 0, 0, 9999999),
          bestStreak: num(o.bestStreak, 0, 0, 999999),
          wishCount: num(o.wishCount, 0, 0, 9999999),
          fulfilledCount: num(o.fulfilledCount, 0, 0, 9999999),
          wallCount: num(o.wallCount, 0, 0, 9999999),
          blessDistinctCount: num(o.blessDistinctCount, 0, 0, 9999999),
          coSessions: num(o.coSessions, 0, 0, 9999999),
          coMinutes: num(o.coMinutes, 0, 0, 99999999),
          templeIds: arr(o.templeIds, 200),
          lastTempleId: str(o.lastTempleId, '', 40),
          lastActiveAt: num(o.lastActiveAt, now(), 0, 9999999999999)
        };
      }
    },
    /* 一炷香的燃烧会话：以时间戳记录，切页与刷新后仍按真实时间推算进度 */
    burn: {
      def: function () {
        return { active: false, kindId: 'qing', duration: 0, startAt: 0, accum: 0, paused: false, templeId: '', finished: false };
      },
      fix: function (o) {
        return {
          active: bool(o.active, false),
          kindId: str(o.kindId, 'qing', 12),
          duration: num(o.duration, 0, 0, 86400000),
          startAt: num(o.startAt, 0, 0, 9999999999999),
          accum: num(o.accum, 0, 0, 86400000),
          paused: bool(o.paused, false),
          templeId: str(o.templeId, '', 40),
          finished: bool(o.finished, false)
        };
      }
    },
    /* 当前背景的佛像：只存 id，刷新与切页后保持一致 */
    buddha: {
      def: function () {
        return { id: 'shakyamuni', changedAt: 0 };
      },
      fix: function (o) {
        return {
          id: str(o.id, 'shakyamuni', 24),
          changedAt: num(o.changedAt, 0, 0, 9999999999999)
        };
      }
    },
    /* 自定义背景：名称与本地压缩后的图片（dataURL），只在本机保存 */
    offering: {
      def: function () { return { items: [], updatedAt: 0 }; },
      fix: function (o) {
        var arr = isArr(o.items) ? o.items : [];
        var out = [];
        var seen = {};
        for (var i = 0; i < arr.length; i++) {
          if (out.length >= 8) break;
          var it = arr[i];
          if (!isObj(it)) continue;
          var oid = str(it.id, '', 24);
          if (!/^c[a-z0-9]{4,20}$/.test(oid) || seen[oid]) continue;
          var img = str(it.img, '', 240000);
          if (img.length < 32 || img.indexOf('data:image/') !== 0 || img.indexOf(';base64,') < 0) continue;
          seen[oid] = true;
          out.push({
            id: oid,
            name: str(it.name, '', 16) || '我的背景',
            img: img,
            createdAt: num(it.createdAt, now(), 0, 9999999999999),
            updatedAt: num(it.updatedAt, now(), 0, 9999999999999)
          });
        }
        return { items: out, updatedAt: num(o.updatedAt, 0, 0, 9999999999999) };
      }
    }
    /* 全站已去掉背景（v4）：原 meditateBg / roomBg 两个背景记忆 schema 一并移除，
       背景不再可切换，也不再持久化任何背景状态 */

  };
  SY.storeDefs = DEFS;

  function backupBroken(name, raw) {
    try { localStorage.setItem(BROKEN_PREFIX + name, String(raw).slice(0, 200000)); } catch (e) { }
  }
  function warn(msg) {
    try { console.warn('[siyuan] ' + msg); } catch (e) { }
  }

  function readRaw(name) {
    var key = K[name];
    try {
      return localStorage.getItem(key);
    } catch (e) {
      memMode = true;
      return null;
    }
  }

  function safeParse(raw) {
    if (typeof raw !== 'string' || !raw) return null;
    try {
      var v = JSON.parse(raw);
      return isObj(v) ? v : null;
    } catch (e) { return null; }
  }

  function get(name) {
    if (!DEFS[name]) { warn('未知的存储实体：' + name); return {}; }
    if (cache[name]) return cache[name];
    var raw = readRaw(name);
    var parsed = safeParse(raw);
    var broken = false;
    if (raw && !parsed) broken = true;
    var value;
    if (!parsed) {
      value = DEFS[name].def();
      if (broken) {
        backupBroken(name, raw);
        if (!brokenReported[name]) {
          brokenReported[name] = true;
          warn('存储损坏已备份：' + name);
          if (SY.ui && SY.ui.bar) SY.ui.bar(SY.COPY.e_broken, 4000);
        }
      }
      cache[name] = value;
      write(name, value, true);
      return value;
    }
    try {
      value = DEFS[name].fix(parsed);
    } catch (e) {
      value = DEFS[name].def();
      backupBroken(name, raw);
    }
    cache[name] = value;
    return value;
  }

  /* ---------- 配额异常：先清旧备份重试，仍失败再自动降级为内存模式 ---------- */
  function dropBrokenBackups() {
    var n = 0;
    try {
      Object.keys(localStorage).forEach(function (k) {
        if (k.indexOf(BROKEN_PREFIX) !== 0) return;
        localStorage.removeItem(k);
        n += 1;
      });
    } catch (e) { }
    return n;
  }

  function markMemMode() {
    try { document.documentElement.setAttribute('data-store', 'mem'); } catch (e) { }
    if (memTipShown) return;
    memTipShown = true;
    if (SY.ui && SY.ui.bar) { try { SY.ui.bar(SY.COPY.e_memMode, 5000); } catch (e) { } }
  }

  function write(name, value, silent) {
    var prev = cache[name];
    var hadPrev = Object.prototype.hasOwnProperty.call(cache, name);
    cache[name] = value;
    var key = K[name];
    var json;
    try { json = JSON.stringify(value); } catch (e) {
      if (hadPrev) cache[name] = prev; else delete cache[name];
      warn('序列化失败：' + name);
      return false;
    }
    try {
      localStorage.setItem(key, json);
      memMode = false;
      return true;
    } catch (e) {
      var quota = !!(e && (e.name === 'QuotaExceededError' || e.code === 22 || e.code === 1014));
      /* 配额写满先清理坏数据备份再重试一次，尽量让主流程继续保存 */
      if (quota && dropBrokenBackups() > 0) {
        try {
          localStorage.setItem(key, json);
          memMode = false;
          if (!silent && SY.ui && SY.ui.bar) SY.ui.bar(SY.COPY.e_quotaTrim, 4000);
          return true;
        } catch (e2) { }
      }
      memMode = true;
      /* 配额写满时回滚内存缓存，保证界面与已存数据一致，不出现“看着存上了其实没存” */
      if (quota) { if (hadPrev) cache[name] = prev; else delete cache[name]; }
      markMemMode();
      if (!silent) {
        warn('写入失败：' + name + ' ' + (e && e.name));
        if (SY.ui && SY.ui.bar) SY.ui.bar(quota ? SY.COPY.e_quota : SY.COPY.e_store, 4000);
      }
      return false;
    }
  }

  function set(name, value) {
    if (!DEFS[name]) return false;
    var fixed;
    try { fixed = DEFS[name].fix(value || {}); } catch (e) { warn('校验失败：' + name); fixed = DEFS[name].def(); }
    return write(name, fixed);
  }

  function remove(name) {
    delete cache[name];
    try { localStorage.removeItem(K[name]); return true; } catch (e) { memMode = true; return false; }
  }

  /* ---------- schema 版本与迁移：集中登记，低版本逐级升级 ---------- */
  /* MIGRATIONS[n] 表示从 schema n 升到 n+1 的处理，新增版本时在此追加即可 */
  var MIGRATIONS = {
    /* 1: function () { 示例：v1 -> v2 字段补齐，当前无待升级项 } */
  };

  function migrate() {
    var meta = get('meta');
    var from = Number(meta.schema) || 0;
    var to = Number(SY.schemaVersion) || 1;
    var step = from;
    while (step < to) {
      var fn = MIGRATIONS[step];
      if (typeof fn === 'function') {
        try { fn(); } catch (e) { warn('迁移失败：v' + step); }
      }
      step += 1;
    }
    if (from !== to) {
      meta.schema = to;
      meta.version = SY.version;
      meta.updatedAt = now();
      write('meta', meta, true);
    }
    return true;
  }

  function schemaCheck() {
    var meta = get('meta');
    if (Number(meta.schema) > Number(SY.schemaVersion)) {
      if (SY.ui && SY.ui.bar) SY.ui.bar(SY.COPY.e_newerSchema, 6000);
      return false;
    }
    return migrate();
  }

  function exportAll() {
    var out = { app: 'yuanjing', legacyApp: 'siyuan', version: SY.version, schema: SY.schemaVersion, exportedAt: now(), data: {} };
    Object.keys(DEFS).forEach(function (name) { out.data[name] = get(name); });
    return out;
  }

  function importAll(text) {
    var parsed;
    try { parsed = JSON.parse(text); } catch (e) { warn('导入内容不是合法 JSON'); return { ok: false, reason: 'json' }; }
    if (!isObj(parsed) || !isObj(parsed.data)) { warn('导入内容结构不符'); return { ok: false, reason: 'structure' }; }
    if (parsed.app !== 'yuanjing' && parsed.app !== 'siyuan') {
      warn('导入文件不是愿静（或原完整版）的导出文件');
      return { ok: false, reason: 'app' };
    }
    if (typeof parsed.schema === 'number' && parsed.schema > SY.schemaVersion) {
      warn('导入数据版本较新');
      return { ok: false, reason: 'schema' };
    }
    var count = 0;
    Object.keys(DEFS).forEach(function (name) {
      if (isObj(parsed.data[name])) { set(name, parsed.data[name]); count++; }
    });
    if (!count) return { ok: false, reason: 'empty' };
    return { ok: true, count: count };
  }

  function clearAll() {
    Object.keys(DEFS).forEach(function (name) {
      delete cache[name];
      try { localStorage.removeItem(K[name]); } catch (e) { memMode = true; }
    });
    try {
      Object.keys(localStorage).forEach(function (k) {
        if (k.indexOf('siyuan.v1.__broken_') === 0) localStorage.removeItem(k);
      });
    } catch (e) { }
  }

  function isMemMode() { return memMode; }
  function hintStore() { write('meta', get('meta'), true); return !memMode; }

  /* v4 全站去背景：旧版遗留的背景记忆键已无 schema 定义，加载时直接清掉，避免脏数据 */
  var LEGACY_BG_KEYS = ['siyuan.v1.meditateBg', 'siyuan.v1.roomBg'];
  function dropLegacyBgKeys() {
    if (memMode) return;
    try {
      for (var i = 0; i < LEGACY_BG_KEYS.length; i++) {
        global.localStorage.removeItem(LEGACY_BG_KEYS[i]);
        delete cache[LEGACY_BG_KEYS[i]];
      }
    } catch (e) { /* 隐私模式 / 配额异常时忽略 */ }
  }
  dropLegacyBgKeys();

  SY.store = {
    get: get, set: set, remove: remove, safeParse: safeParse,
    schemaCheck: schemaCheck, exportAll: exportAll, importAll: importAll, clearAll: clearAll,
    isMemMode: isMemMode, hintStore: hintStore
  };
})(window);
