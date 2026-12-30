/* domain/rooms.js —— 共修房间：席位、确定性机器人、静坐会话 */
(function (global) {
  'use strict';
  var SY = global.SY;
  var store = SY.store;
  var U = SY.util;
  var C = SY.COPY;

  var SEAT_TOTAL = 9;

  function hash32(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = (h * 16777619) >>> 0;
    }
    return h >>> 0;
  }
  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function periodOf(ts) {
    var h = new Date(ts).getHours();
    if (h >= 5 && h < 11) return 'morning';
    if (h >= 11 && h < 17) return 'noon';
    if (h >= 17 && h < 23) return 'evening';
    return 'night';
  }
  var PERIOD_RANGE = {
    morning: [2, 6],
    noon: [1, 4],
    evening: [3, 7],
    night: [0, 2]
  };

  function botAliases(roomId, ts) {
    var rnd = mulberry32(hash32(roomId + '#' + U.dateKeyOf(ts) + '#' + periodOf(ts)));
    var pool = SY.ALIAS_POOL.slice();
    for (var i = pool.length - 1; i > 0; i--) {
      var j = Math.floor(rnd() * (i + 1));
      var t = pool[i]; pool[i] = pool[j]; pool[j] = t;
    }
    return pool;
  }

  function botPlan(roomId, ts) {
    var range = PERIOD_RANGE[periodOf(ts)] || [0, 3];
    var rnd = mulberry32(hash32(roomId + '#' + U.dateKeyOf(ts)));
    var n = range[0] + Math.floor(rnd() * (range[1] - range[0] + 1));
    n = Math.max(0, Math.min(n, SEAT_TOTAL - 1));
    var aliases = botAliases(roomId, ts);
    var picked = [];
    for (var i = 0; i < n; i++) picked.push(aliases[i % aliases.length]);
    return picked;
  }

  function roomById(id) {
    var found = null;
    SY.ROOMS.forEach(function (r) { if (r.id === id) found = r; });
    return found;
  }

  function mySeat() {
    var r = store.get('rooms');
    return r.mySeat;
  }

  /* 同席者性别：按房间与昵称确定性生成，同一时段不会跳变 */
  function botGender(roomId, alias) {
    return (hash32(roomId + '|' + alias + '|g') % 2 === 0) ? 'f' : 'm';
  }

  function seatsOf(roomId, ts) {
    ts = ts || Date.now();
    var bots = botPlan(roomId, ts);
    var mine = mySeat();
    var prof = store.get('profile');
    var myGender = (prof.gender === 'm' || prof.gender === 'f') ? prof.gender : '';
    var myName = prof.nick || prof.alias || '我';
    var myIndex = mine && mine.roomId === roomId ? mine.seatIndex : -1;
    var seats = [];
    var botCursor = 0;
    for (var i = 0; i < SEAT_TOTAL; i++) {
      if (i === myIndex) {
        seats.push({ index: i, type: 'me', alias: '我', label: '我', gender: myGender, mine: true, nick: myName });
      } else {
        seats.push({ index: i, type: 'empty', alias: '', gender: '', mine: false, nick: '' });
      }
    }
    /* 机器人优先占据空席，避开我的席位 */
    var empties = [];
    for (var k = 0; k < SEAT_TOTAL; k++) {
      if (seats[k].type === 'empty') empties.push(k);
    }
    for (var b = 0; b < bots.length && botCursor < empties.length; b++) {
      var idx = empties[botCursor++];
      seats[idx] = {
        index: idx, type: 'bot', alias: bots[b], label: bots[b],
        gender: botGender(roomId, bots[b]), mine: false, nick: bots[b]
      };
    }
    /* 渲染优先级：me > bot > empty，已由构建顺序保证 */
    return seats;
  }

  function occupiedCount(roomId, ts) {
    return seatsOf(roomId, ts).filter(function (s) { return s.type !== 'empty'; }).length;
  }

  function isFull(roomId, ts) {
    return occupiedCount(roomId, ts) >= SEAT_TOTAL;
  }

  function enter(roomId, seatIndex) {
    var room = roomById(roomId);
    if (!room) return { ok: false, reason: 'noroom' };
    var r = store.get('rooms');
    if (r.mySeat && r.mySeat.roomId === roomId) {
      if (typeof seatIndex === 'number' && seatIndex !== r.mySeat.seatIndex) {
        var seats = seatsOf(roomId);
        if (seats[seatIndex] && seats[seatIndex].type === 'bot') {
          return { ok: false, reason: 'occupied' };
        }
        r.mySeat.seatIndex = seatIndex;
        store.set('rooms', r);
        return { ok: true, changed: true };
      }
      return { ok: true, changed: false };
    }
    var seats2 = seatsOf(roomId);
    var target = typeof seatIndex === 'number' ? seatIndex : -1;
    if (target < 0 || !seats2[target] || seats2[target].type === 'bot') {
      for (var i = 0; i < seats2.length; i++) {
        if (seats2[i].type === 'empty') { target = i; break; }
      }
    }
    if (target < 0) return { ok: false, reason: 'full' };
    r.mySeat = { roomId: roomId, seatIndex: target };
    if (!store.set('rooms', r)) return { ok: false, reason: 'store' };
    return { ok: true, changed: true };
  }

  function leave() {
    var r = store.get('rooms');
    r.mySeat = null;
    store.set('rooms', r);
    return { ok: true };
  }

  function sessionInfo() {
    return store.get('rooms').session;
  }

  function sessionStart(roomId, durationMs) {
    var r = store.get('rooms');
    r.session = {
      roomId: roomId,
      startedAt: Date.now(),
      durationMs: durationMs || 900000,
      elapsedMs: 0
    };
    store.set('rooms', r);
    return r.session;
  }

  function sessionUpdate(elapsedMs) {
    var r = store.get('rooms');
    if (!r.session) return null;
    r.session.elapsedMs = Math.max(0, Math.round(elapsedMs));
    store.set('rooms', r);
    return r.session;
  }

  function sessionEnd(elapsedMs) {
    var r = store.get('rooms');
    if (!r.session) return { ok: false, reason: 'nosession' };
    var roomId = r.session.roomId;
    r.session = null;
    store.set('rooms', r);
    var minutes = Math.round((elapsedMs || 0) / 60000);
    var qualified = (elapsedMs || 0) >= SY.CO_MIN_MS;
    var gained = 0;
    if (qualified) {
      // 后端版：以服务端 session.startsAt 为基准，WS 下发 tick，本机仅做插值
      gained = SY.domain.points.add('co', SY.POINTS.co, 'co:' + roomId + ':' + Date.now().toString(36));
      var st = store.get('stats');
      st.coSessions = (st.coSessions || 0) + 1;
      st.coMinutes = (st.coMinutes || 0) + minutes;
      st.meditateMinutes = (st.meditateMinutes || 0) + minutes;
      var dk = U.dateKeyOf(Date.now());
      if (st.meditateDays.indexOf(dk) < 0) st.meditateDays.push(dk);
      store.set('stats', st);
    }
    return { ok: true, minutes: minutes, qualified: qualified, gained: gained, roomId: roomId };
  }

  SY.domain = SY.domain || {};
  SY.domain.rooms = {
    seatsOf: seatsOf, mySeat: mySeat, enter: enter, leave: leave,
    isFull: isFull, occupiedCount: occupiedCount, roomById: roomById,
    sessionStart: sessionStart, sessionEnd: sessionEnd,
    sessionInfo: sessionInfo, sessionUpdate: sessionUpdate,
    hash32: hash32, mulberry32: mulberry32, periodOf: periodOf,
    SEAT_TOTAL: SEAT_TOTAL
  };
})(window);
