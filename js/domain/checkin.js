/* domain/checkin.js —— 连续签到：阶梯奖励、补签、月历 */
(function (global) {
  'use strict';
  var SY = global.SY;
  var store = SY.store;
  var U = SY.util;
  var C = SY.COPY;

  function todayKey() { return U.dateKeyOf(Date.now()); }
  function yesterdayKey() {
    return U.dateKeyOf(Date.now() - 86400000);
  }

  function state() { return store.get('checkin'); }

  function hasSigned(key) {
    var s = state();
    return !!(s.days && s.days[key]);
  }

  function isSignedToday() { return hasSigned(todayKey()); }

  function rewardFor(streak) {
    var base = SY.BASE_CHECKIN[Math.min(Math.max(streak, 1) - 1, SY.BASE_CHECKIN.length - 1)];
    var extra = 0;
    if (streak % 7 === 0) extra += SY.CHECKIN_DAY7_BONUS;
    if (streak % 14 === 0) extra += SY.CHECKIN_DAY14_BONUS;
    if (streak % 30 === 0) extra += SY.CHECKIN_DAY30_BONUS;
    var total = base + extra;
    return Math.min(total, SY.CAP.checkin);
  }

  /* 时钟回拨检测：超过 60 秒视为异常，本次不结算 */
  function clockOk() {
    var meta = store.get('meta');
    var now = Date.now();
    var last = meta.updatedAt || now;
    if (now < last - 60000) {
      return false;
    }
    return true;
  }
  function touchMeta() {
    var meta = store.get('meta');
    meta.updatedAt = Date.now();
    store.set('meta', meta);
  }

  function syncStats(streak, total) {
    var st = store.get('stats');
    st.checkinTotal = total;
    if (streak > (st.bestStreak || 0)) st.bestStreak = streak;
    st.lastActiveAt = Date.now();
    store.set('stats', st);
  }

  function sign() {
    if (isSignedToday()) {
      var cur = state();
      return { ok: false, reason: 'already', streak: cur.streak, reward: 0 };
    }
    if (!clockOk()) {
      if (SY.ui && SY.ui.bar) SY.ui.bar(C.e_time, 4000);
      return { ok: false, reason: 'clock', streak: state().streak, reward: 0 };
    }
    var s = state();
    var dk = todayKey();
    var yk = yesterdayKey();
    var newStreak;
    if (s.lastDateKey === yk) newStreak = (s.streak || 0) + 1;
    else if (s.lastDateKey === dk) newStreak = s.streak || 1;
    else newStreak = 1;

    var reward = rewardFor(newStreak);
    var snapshot = JSON.parse(JSON.stringify(s));
    s.days[dk] = { at: Date.now(), makeup: false };
    s.lastDateKey = dk;
    s.streak = newStreak;
    s.total = (s.total || 0) + 1;
    if (newStreak > (s.bestStreak || 0)) s.bestStreak = newStreak;
    if (!store.set('checkin', s)) {
      store.set('checkin', snapshot);
      return { ok: false, reason: 'store', streak: snapshot.streak, reward: 0 };
    }
    var gained = 0;
    if (SY.domain && SY.domain.points) {
      gained = SY.domain.points.add('checkin', reward, 'checkin:' + dk);
    }
    syncStats(s.streak, s.total);
    touchMeta();
    return { ok: true, streak: s.streak, reward: gained, broken: newStreak === 1 && s.total > 1 };
  }

  function makeupInfo() {
    var s = state();
    var mk = U.monthKeyOf(Date.now());
    var yk = yesterdayKey();
    if (s.makeupMonth === mk && s.makeupUsed >= 1) {
      return { ok: false, reason: 'used', text: C.makeupUsed };
    }
    if (hasSigned(yk)) {
      return { ok: false, reason: 'already', text: '昨天已经签过了' };
    }
    var bal = SY.domain.points.balance();
    if (bal < SY.MAKEUP_COST) {
      return { ok: false, reason: 'low', text: C.makeupLow };
    }
    return { ok: true, reason: '', text: '补签' };
  }

  function makeup() {
    var info = makeupInfo();
    if (!info.ok) return { ok: false, reason: info.reason };
    if (!clockOk()) {
      if (SY.ui && SY.ui.bar) SY.ui.bar(C.e_time, 4000);
      return { ok: false, reason: 'clock' };
    }
    var yk = yesterdayKey();
    var s = state();
    var snapshot = JSON.parse(JSON.stringify(s));
    if (!SY.domain.points.spend('makeup', SY.MAKEUP_COST, 'makeup:' + yk)) {
      store.set('checkin', snapshot);
      return { ok: false, reason: 'low' };
    }
    s.days[yk] = { at: Date.now(), makeup: true };
    s.total = (s.total || 0) + 1;
    var mk = U.monthKeyOf(Date.now());
    if (s.makeupMonth === mk) s.makeupUsed = (s.makeupUsed || 0) + 1;
    else { s.makeupMonth = mk; s.makeupUsed = 1; }
    var tKey = todayKey();
    s.streak = (s.streak || 0) + 1;
    if (s.lastDateKey === tKey) {
      /* 今天已签：补昨天让连续接上，并同步今日签到记录的连续数 */
      if (s.days[tKey]) s.days[tKey].streakAfter = s.streak;
    } else {
      /* 今天未签：昨天成为最新连续日 */
      s.lastDateKey = yk;
    }
    s.days[yk].streakAfter = s.streak;
    if (s.streak > (s.bestStreak || 0)) s.bestStreak = s.streak;
    if (!store.set('checkin', s)) {
      store.set('checkin', snapshot);
      return { ok: false, reason: 'store' };
    }
    syncStats(s.streak, s.total);
    return { ok: true };
  }

  /* 月历数据：周一为一周起始 */
  function monthGrid(year, month) {
    var first = new Date(year, month - 1, 1);
    var firstDow = first.getDay(); // 0=周日
    var lead = (firstDow + 6) % 7; // 周一=0
    var daysInMonth = new Date(year, month, 0).getDate();
    var s = state();
    var tk = todayKey();
    var cells = [];
    for (var i = 0; i < lead; i++) cells.push({ blank: true });
    for (var d = 1; d <= daysInMonth; d++) {
      var key = year + '-' + U.pad2(month) + '-' + U.pad2(d);
      var rec = s.days[key];
      cells.push({
        day: d,
        key: key,
        signed: !!rec,
        makeup: !!(rec && rec.makeup),
        today: key === tk,
        future: key > tk
      });
    }
    return { lead: lead, daysInMonth: daysInMonth, cells: cells, year: year, month: month };
  }

  function summary() {
    var s = state();
    return {
      signedToday: isSignedToday(),
      streak: s.streak || 0,
      bestStreak: s.bestStreak || 0,
      total: s.total || 0,
      todayReward: rewardFor((s.streak || 0) + (isSignedToday() ? 0 : 1))
    };
  }

  SY.domain.checkin = {
    sign: sign, summary: summary, monthGrid: monthGrid, hasSigned: hasSigned,
    isSignedToday: isSignedToday, makeupInfo: makeupInfo, makeup: makeup,
    rewardFor: rewardFor, state: state, clockOk: clockOk
  };
})(window);
