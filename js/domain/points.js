/* domain/points.js —— 积分账户：幂等、每日上限、消耗与流水 */
(function (global) {
  'use strict';
  var SY = global.SY;
  var store = SY.store;
  var U = SY.util;

  function today() { return U.dateKeyOf(Date.now()); }

  function ensureDaily(p) {
    var dk = today();
    if (!p.daily || p.daily.dateKey !== dk) {
      p.daily = { dateKey: dk, used: {}, total: 0 };
    }
    if (!p.daily.used) p.daily.used = {};
    return p;
  }

  function account() {
    var p = store.get('points');
    return ensureDaily(p);
  }

  function balance() { return account().balance; }
  function todayUsed(action) {
    var p = account();
    return p.daily.used[action] || 0;
  }
  function todayTotal() { return account().daily.total || 0; }
  function capOf(action) {
    return typeof SY.CAP[action] === 'number' ? SY.CAP[action] : Infinity;
  }

  function hasKey(p, key) {
    if (!key) return false;
    for (var i = 0; i < p.ledger.length; i++) {
      if (p.ledger[i].key === key) return true;
    }
    return false;
  }

  function pushLedger(p, action, delta, key) {
    p.ledger.unshift({
      id: 'lg_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      action: action,
      delta: delta,
      at: Date.now(),
      dateKey: today(),
      key: key || ''
    });
    if (p.ledger.length > SY.LEDGER_MAX) p.ledger.length = SY.LEDGER_MAX;
  }

  /* 加分：返回实际入账分值（0 表示未入账） */
  function add(action, amount, key) {
    if (!action || typeof amount !== 'number') return 0;
    if (!(amount > 0)) return 0;
    var p = account();
    if (key && hasKey(p, key)) return 0;
    var cap = capOf(action);
    var used = p.daily.used[action] || 0;
    var remain = cap === Infinity ? SY.SINGLE_GAIN_MAX : Math.max(0, cap - used);
    var gain = Math.min(amount, remain, SY.SINGLE_GAIN_MAX);
    gain = Math.floor(gain);
    if (gain <= 0) return 0;
    var snapshot = JSON.parse(JSON.stringify(p));
    p.balance = Math.min(SY.BALANCE_MAX, (p.balance || 0) + gain);
    p.daily.used[action] = used + gain;
    p.daily.total = (p.daily.total || 0) + gain;
    pushLedger(p, action, gain, key);
    if (!store.set('points', p)) {
      var back = snapshot;
      store.set('points', back);
      return 0;
    }
    return gain;
  }

  /* 扣分：成功返回 true */
  function spend(action, amount, key, opts) {
    opts = opts || {};
    if (!(amount > 0)) return false;
    var p = account();
    if (key && hasKey(p, key)) return false;
    if ((p.balance || 0) < amount) return false;
    var snapshot = JSON.parse(JSON.stringify(p));
    p.balance = Math.max(0, p.balance - amount);
    pushLedger(p, action, -amount, key);
    if (!store.set('points', p)) {
      store.set('points', snapshot);
      return false;
    }
    return true;
  }

  function countAction(action) {
    var p = account();
    var n = 0;
    for (var i = 0; i < p.ledger.length; i++) {
      if (p.ledger[i].action === action) n++;
    }
    return n;
  }

  function ledgerList(limit) {
    var p = account();
    return p.ledger.slice(0, Math.min(limit || SY.LEDGER_RENDER_MAX, SY.LEDGER_RENDER_MAX));
  }

  function labelOf(action) { return SY.POINT_LABEL[action] || action; }

  SY.domain = SY.domain || {};
  SY.domain.points = {
    balance: balance, add: add, spend: spend, capOf: capOf,
    todayUsed: todayUsed, todayTotal: todayTotal, countAction: countAction,
    ledger: ledgerList, labelOf: labelOf, account: account,
    remainingToday: function (action) {
      var cap = capOf(action);
      if (cap === Infinity) return Infinity;
      return Math.max(0, cap - todayUsed(action));
    }
  };
})(window);
