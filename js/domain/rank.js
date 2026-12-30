/* domain/rank.js —— 榜单纯函数：香火热度榜（达成只做个人回顾，不按寺院排名），不读写本地存储 */
(function (global) {
  'use strict';
  var SY = global.SY;

  var WINDOW_DAYS = 7;
  var HEAT_BASE_WEIGHT = 40;
  var HEAT_BEHAVIOR_WEIGHT = 60;

  function clamp(v, min, max) { return Math.max(min, Math.min(max, v)); }

  function behaviorScore(input) {
    if (!input) return 0;
    var incense = clamp(input.incenseCount || 0, 0, 7) * 3;              /* 0-21 */
    var meditate = clamp(input.meditateMinutes || 0, 0, 120) / 120 * 15; /* 0-15 */
    var wish = clamp(input.wishCount || 0, 0, 5) * 2;                    /* 0-10 */
    var bless = clamp(input.blessCount || 0, 0, 14) * 0.5;               /* 0-7 */
    var streak = clamp(input.streak || 0, 0, 7) * 1;                     /* 0-7 */
    return clamp(incense + meditate + wish + bless + streak, 0, HEAT_BEHAVIOR_WEIGHT);
  }

  function behaviorDetail(input) {
    input = input || {};
    return [
      { key: '上香', value: clamp(input.incenseCount || 0, 0, 7) * 3, max: 21 },
      { key: '静坐', value: Math.round(clamp(input.meditateMinutes || 0, 0, 120) / 120 * 15), max: 15 },
      { key: '心愿', value: clamp(input.wishCount || 0, 0, 5) * 2, max: 10 },
      { key: '祝福', value: Math.round(clamp(input.blessCount || 0, 0, 14) * 0.5), max: 7 },
      { key: '连续', value: clamp(input.streak || 0, 0, 7) * 1, max: 7 }
    ];
  }

  function buildHeatRows(dataset) {
    var temples = dataset.temples || [];
    var selfHeat = HEAT_BASE_WEIGHT * 0 + behaviorScore(dataset.behavior || {});
    var focusId = dataset.currentTempleId || '';
    var rows = temples.map(function (t) {
      var base = (t.baseHeat || 0) / 100 * HEAT_BASE_WEIGHT;
      var extra = t.id === focusId ? selfHeat : 0;
      var score = Math.round((base + extra) * 10) / 10;
      return {
        id: t.id,
        name: t.name,
        province: t.province,
        city: t.city,
        score: score,
        baseScore: Math.round(base * 10) / 10,
        selfExtra: Math.round(extra * 10) / 10,
        self: t.id === focusId
      };
    });
    rows.sort(function (a, b) {
      if (b.score !== a.score) return b.score - a.score;
      return a.id < b.id ? -1 : (a.id > b.id ? 1 : 0);
    });
    return rows;
  }

  function buildFulfillRows(dataset) {
    var temples = dataset.temples || [];
    var wishStats = dataset.wishByTemple || {};
    var rows = temples.map(function (t) {
      var rec = wishStats[t.id] || { total: 0, fulfilled: 0 };
      var total = rec.total || 0;
      var fulfilled = rec.fulfilled || 0;
      var rate = total > 0 ? fulfilled / total : 0;
      return {
        id: t.id,
        name: t.name,
        province: t.province,
        city: t.city,
        fulfilledTotal: fulfilled,
        wishTotal: total,
        rate: rate,
        rateText: total > 0 ? Math.round(rate * 100) + '%' : '—',
        baseHeat: t.baseHeat || 0,
        score: fulfilled * 1000 + Math.round(rate * 100)
      };
    });
    rows.sort(function (a, b) {
      if (b.fulfilledTotal !== a.fulfilledTotal) return b.fulfilledTotal - a.fulfilledTotal;
      if (b.rate !== a.rate) return b.rate - a.rate;
      if (b.baseHeat !== a.baseHeat) return b.baseHeat - a.baseHeat;
      return a.id < b.id ? -1 : (a.id > b.id ? 1 : 0);
    });
    return rows;
  }

  /* 标准竞赛排名：同分同名次 */
  function decorate(rows, scoreKey) {
    var lastScore = null;
    var lastRank = 0;
    for (var i = 0; i < rows.length; i++) {
      var s = rows[i][scoreKey];
      if (lastScore === null || s !== lastScore) {
        lastRank = i + 1;
        lastScore = s;
      }
      rows[i].rank = lastRank;
      rows[i].tier = lastRank === 1 ? 'top1' : (lastRank <= 3 ? 'top3' : 'normal');
    }
    return rows;
  }

  function computeRank(type, dataset) {
    dataset = dataset || {};
    if (type === 'fulfill') {
      return decorate(buildFulfillRows(dataset), 'score');
    }
    return decorate(buildHeatRows(dataset), 'score');
  }

  function selfPosition(rows, templeId) {
    if (!rows.length) return { text: '参与中', rank: 0, percent: 1 };
    var idx = -1;
    for (var i = 0; i < rows.length; i++) {
      if (rows[i].id === templeId) { idx = i; break; }
    }
    if (idx < 0) return { text: '参与中', rank: 0, percent: 1 };
    var rank = rows[idx].rank;
    var percent = rank / rows.length;
    var text = percent <= 0.1 ? '前 10%' : (percent <= 0.3 ? '前 30%' : '参与中');
    return { text: text, rank: rank, percent: percent, name: rows[idx].name };
  }

  function windowText() {
    return '近 ' + WINDOW_DAYS + ' 日';
  }

  SY.domain = SY.domain || {};
  SY.domain.rank = {
    computeRank: computeRank,
    behaviorScore: behaviorScore,
    behaviorDetail: behaviorDetail,
    selfPosition: selfPosition,
    windowText: windowText,
    WEIGHTS: {
      base: HEAT_BASE_WEIGHT,
      behavior: HEAT_BEHAVIOR_WEIGHT,
      windowDays: WINDOW_DAYS
    }
  };
})(window);
