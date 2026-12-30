/* domain/badges.js —— 成就徽章：全量遍历、解锁奖励、展示 */
(function (global) {
  'use strict';
  var SY = global.SY;
  var store = SY.store;
  var C = SY.COPY;

  var RARITY_LABEL = { common: '常见', rare: '稀有', epic: '珍稀' };

  function context() {
    return {
      stats: store.get('stats'),
      checkin: store.get('checkin'),
      wishes: store.get('wishes'),
      wall: store.get('wall')
    };
  }

  function isUnlocked(id) {
    var b = store.get('badges');
    return !!b.unlocked[id];
  }

  /* 全量遍历 18 枚，已解锁跳过；返回本次新解锁列表 */
  function evaluate(opts) {
    opts = opts || {};
    var ctx = context();
    var b = store.get('badges');
    var fresh = [];
    var changed = false;
    for (var i = 0; i < SY.BADGES.length; i++) {
      var def = SY.BADGES[i];
      if (b.unlocked[def.id]) continue;
      var pass = false;
      try { pass = !!def.test(ctx); } catch (e) { pass = false; }
      if (!pass) continue;
      b.unlocked[def.id] = { at: Date.now() };
      changed = true;
      fresh.push(def);
    }
    if (changed) store.set('badges', b);
    if (fresh.length && !opts.silent) {
      for (var j = 0; j < fresh.length; j++) {
        if (fresh[j].reward > 0) {
          SY.domain.points.add('badge', fresh[j].reward, 'badge:' + fresh[j].id);
        }
      }
      if (fresh.length === 1) {
        SY.ui.toast(C.badgeToastOne.replace('{N}', fresh[0].name), { sub: '奖励 ' + fresh[0].reward + ' 积分' });
      } else {
        var names = fresh.map(function (d) { return d.name; }).slice(0, 3).join('、');
        if (fresh.length > 3) names += ' 等';
        SY.ui.toast(C.badgeToastMany.replace('{N}', fresh.length).replace('{N2}', names));
      }
    } else if (fresh.length && opts.silent) {
      for (var k = 0; k < fresh.length; k++) {
        if (fresh[k].reward > 0) {
          SY.domain.points.add('badge', fresh[k].reward, 'badge:' + fresh[k].id);
        }
      }
    }
    return fresh;
  }

  function list() {
    var b = store.get('badges');
    return SY.BADGES.map(function (def) {
      return {
        def: def,
        unlocked: !!b.unlocked[def.id],
        at: b.unlocked[def.id] ? b.unlocked[def.id].at : 0,
        rarityLabel: RARITY_LABEL[def.rarity] || ''
      };
    });
  }

  function count() {
    var b = store.get('badges');
    var n = 0;
    for (var i = 0; i < SY.BADGES.length; i++) {
      if (b.unlocked[SY.BADGES[i].id]) n++;
    }
    return n;
  }
  function total() { return SY.BADGES.length; }
  function totalReward() {
    var n = 0;
    for (var i = 0; i < SY.BADGES.length; i++) { n += SY.BADGES[i].reward; }
    return n;
  }

  SY.domain.badges = {
    evaluate: evaluate, list: list, count: count, total: total,
    totalReward: totalReward, isUnlocked: isUnlocked, rarityLabel: RARITY_LABEL
  };
})(window);
