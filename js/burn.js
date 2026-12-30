/* burn.js —— 一炷香的燃烧状态引擎：时间戳推算、跨页与刷新延续、订阅广播 */
(function (global) {
  'use strict';
  var SY = global.SY;

  /* 三种香各自的燃尽时长：15 / 30 / 60 分钟，按真实时间推算，不可暂停或快进 */
  var DUR = { qing: 15 * 60000, san: 30 * 60000, chen: 60 * 60000 };

  var listeners = [];
  var timer = null;
  var lastFinished = false;

  function clampInt(v, def) {
    var n = Number(v);
    if (!isFinite(n) || n < 0) return def || 0;
    return Math.floor(n);
  }

  function read() {
    var o = SY.store.get('burn') || {};
    var d = clampInt(o.duration, 0);
    return {
      active: !!o.active,
      kindId: o.kindId || 'qing',
      duration: d,
      startAt: clampInt(o.startAt, 0),
      accum: clampInt(o.accum, 0),
      paused: !!o.paused,
      templeId: o.templeId || '',
      finished: !!o.finished
    };
  }

  function write(o) {
    SY.store.set('burn', o);
    lastFinished = !!o.finished;
    emit();
  }

  function elapsedOf(o) {
    if (!o.duration) return 0;
    if (o.finished) return o.duration;
    if (!o.active) return Math.min(o.accum, o.duration);
    var run = o.paused ? 0 : Math.max(0, Date.now() - o.startAt);
    return Math.min(o.duration, o.accum + run);
  }

  function snapshot() {
    var o = read();
    var el = elapsedOf(o);
    var d = o.duration;
    var ratio = d > 0 ? Math.min(1, el / d) : 1;
    var out = !!o.finished || (!!o.active && d > 0 && ratio >= 1);
    var burning = !!o.active && !out;
    return {
      active: !!o.active,
      burning: burning,
      paused: !!o.paused,
      done: out,
      idle: !o.active && !o.finished,
      kindId: o.kindId,
      templeId: o.templeId,
      duration: d,
      elapsed: el,
      remain: Math.max(0, d - el),
      ratio: ratio
    };
  }

  function emit() {
    var s = snapshot();
    for (var i = 0; i < listeners.length; i++) {
      try { listeners[i](s); } catch (e) { }
    }
    return s;
  }

  function reduceOn() {
    var root = global.document && global.document.documentElement;
    return !!(root && root.getAttribute('data-reduce') === '1');
  }

  function loop() {
    var s = emit();
    /* 燃尽只落一次盘 */
    if (s.active && s.done && !lastFinished) {
      var o = read();
      o.active = false;
      o.finished = true;
      o.accum = o.duration;
      o.paused = false;
      write(o);
    }
  }

  function ensureTimer() {
    if (timer) return;
    /* 长时段燃烧：广播间隔不必过密，降低动效时更省 */
    var period = reduceOn() ? 1000 : 250;
    timer = global.setInterval(loop, period);
    if (timer && timer.unref) timer.unref();
  }

  function start(kindId, templeId, durationMs) {
    var id = kindId || 'qing';
    var d = clampInt(durationMs, DUR[id] || DUR.qing) || DUR[id] || DUR.qing;
    lastFinished = false;
    write({ active: true, kindId: id, duration: d, startAt: Date.now(), accum: 0, paused: false, templeId: templeId || '', finished: false });
    ensureTimer();
    return snapshot();
  }

  /* 点着之后只按真实时间往前走：不提供暂停 / 继续 / 快进入口 */
  function finish() {
    var o = read();
    o.active = false;
    o.finished = true;
    o.accum = o.duration;
    o.paused = false;
    write(o);
    return snapshot();
  }

  function stop() {
    lastFinished = false;
    write({ active: false, kindId: 'qing', duration: 0, startAt: 0, accum: 0, paused: false, templeId: '', finished: false });
    return snapshot();
  }

  /* 兼容旧数据：秒级演示时长按香种换算成真实时长，旧暂停态恢复为一炉到底 */
  function migrate() {
    var o = SY.store.get('burn');
    if (!o) return;
    var base = DUR[o.kindId] || DUR.qing;
    var dur = clampInt(o.duration, 0);
    var changed = false;
    if (o.paused) {
      o.paused = false;
      o.startAt = Date.now();
      changed = true;
    }
    /* 旧版的秒级演示时长（90/120/150 秒）远小于真实时长的半数，按香种换算 */
    if (dur > 0 && dur * 2 < base) {
      var ratio = Math.min(1, elapsedOf({ active: !!o.active, finished: !!o.finished, paused: false, startAt: o.startAt, accum: clampInt(o.accum, 0), duration: dur }) / dur);
      o.duration = base;
      o.accum = Math.round(base * ratio);
      o.startAt = Date.now();
      if (o.active && o.accum >= base) {
        o.active = false;
        o.finished = true;
        o.accum = base;
      }
      changed = true;
    }
    if (changed) SY.store.set('burn', o);
  }

  function on(fn) {
    if (typeof fn !== 'function') return function () { };
    listeners.push(fn);
    ensureTimer();
    try { fn(snapshot()); } catch (e) { }
    return function () {
      var i = listeners.indexOf(fn);
      if (i >= 0) listeners.splice(i, 1);
    };
  }

  function fmt(ms) {
    var total = Math.max(0, Math.round(clampInt(ms, 0) / 1000));
    var m = Math.floor(total / 60);
    var s = total % 60;
    return (m < 10 ? '0' + m : String(m)) + ':' + (s < 10 ? '0' + s : String(s));
  }

  SY.burn = {
    DUR: DUR,
    read: read,
    snapshot: snapshot,
    start: start,
    finish: finish,
    stop: stop,
    on: on,
    fmt: fmt,
    reduceOn: reduceOn
  };

  migrate();
})(window);
