/* pages/meditate.js —— 静坐：开始即起音乐、中央旋转佛珠、可敲木鱼、可换曲 */
(function (global) {
  'use strict';
  var SY = global.SY;
  var U = SY.ui;
  var C = SY.COPY;

  var DUR = [5, 10, 15, 30, 0];

  var host = null;
  var timer = null;
  var running = false;
  var leftSec = 0;
  var minutesPlan = 0;
  var pickMin = 5;
  var startedAt = 0;
  var woodCount = 0;
  var pressAt = 0;
  var panelOpen = false;
  var panelKind = '';
  var lastEnd = null;
  var calmTimer = 0;

  function durLabel(m) { return m > 0 ? m + ' 分钟' : '不限时'; }

  function fmt(sec) {
    var m = Math.floor(sec / 60);
    var s = sec % 60;
    return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
  }

  /* ---------- 静坐背景：本地素材 + 纯 CSS 渐变，可切换并持久化 ---------- */

  /* 全站已去掉背景（v4）：静坐页不再有背景层与背景切换，页面统一纯色底，
     呼吸动画、佛珠、木鱼、音乐、计时等功能保持不变 */


  function breathHtml() {
    return '<div class="v2-breath" aria-hidden="true">' +
      '<span class="v2-br-aura"></span>' +
      '<span class="v2-br-mist"></span>' +
      '<span class="v2-br-ring" style="--i:0"></span>' +
      '<span class="v2-br-ring" style="--i:1"></span>' +
      '<span class="v2-br-ring" style="--i:2"></span>' +
      '<span class="v2-br-core"></span>' +
      '</div>';
  }

  /* 上浮光点：独立一层叠在佛珠与计时之上，缓慢、柔和 */
  function breathDotsHtml() {
    var dots = '';
    var cfg = [[-38, '0s', '15s', '-4%'], [-22, '3.4s', '17s', '2%'], [-8, '7s', '14s', '-2%'],
      [6, '1.6s', '18s', '5%'], [20, '5.2s', '16s', '-3%'], [34, '8.4s', '15s', '3%'],
      [-30, '10.6s', '19s', '6%'], [14, '12s', '17s', '-5%']];
    cfg.forEach(function (c) {
      dots += '<span class="v2-br-dot" style="--x:' + c[0] + '%;--d:' + c[1] +
        ';--dur:' + c[2] + ';--top:' + c[3] + '"></span>';
    });
    return '<div class="v2-breath-front" aria-hidden="true">' + dots + '</div>';
  }

  /* 静坐进行页不再渲染蒲团座位（本轮需求：去掉该屏蒲团图形），木鱼与计时器保持不变 */

  function trackName() {
    var t = SY.audio.currentTrack() || SY.TRACKS[0];
    return t ? t.name : '香起';
  }

  function roomLine(r) {
    return '<button type="button" class="v2-room" data-go="#/meditate/room/' + U.esc(r.id) + '">' +
      '<span class="v2-room-name">' + U.esc(r.name) + '</span>' +
      '<span class="v2-room-desc">' + U.esc(r.desc || '') + '</span>' +
      '</button>';
  }

  function selectHtml() {
    var durs = '';
    DUR.forEach(function (m) {
      var on = m === pickMin;
      durs += '<button type="button" class="v2-dur' + (on ? ' is-on' : '') + '" data-dur="' + m + '">' +
        (m > 0 ? m + '<i>分钟</i>' : '不限<i>时</i>') + '</button>';
    });
    var rooms = '';
    (SY.ROOMS || []).slice(0, 3).forEach(function (r) { rooms += roomLine(r); });
    return '<div class="card v2-card">' +
      '<div class="v2-card-head"><span class="h3">坐多久</span>' +
      '<span class="t-xs muted">坐不满也没关系</span></div>' +
      '<div class="v2-durs">' + durs + '</div>' +
      '<button type="button" class="btn btn-block mt-4" data-act="start">开始静坐</button>' +
      '<div class="v2-now-row mt-3">' +
      '<span class="v2-now-label">' + U.icon('music') + '背景音乐</span>' +
      '<button type="button" class="v2-now-btn" data-act="music">' + U.esc(trackName()) + ' · 更换</button>' +
      '</div>' +
      '<p class="t-xs muted mt-2">开始后会直接放起音乐，可以随时更换。</p>' +
      '</div>' +
      (lastEnd ? endHtml(lastEnd) : '') +
      '<div class="card v2-card mt-3">' +
      '<div class="v2-card-head"><span class="h3">一起坐一会儿</span>' +
      '<span class="t-xs muted">共修房间</span></div>' +
      rooms +
      '</div>' +
      (panelOpen ? panelByKind() : '');
  }

  function malaHtml() {
    var out = '<div class="v2-mala" id="mala">';
    for (var i = 0; i < 18; i++) {
      out += '<span class="v2-bead" style="--a:' + (i * 20) + 'deg"></span>';
    }
    return out + '</div>';
  }

  function sitHtml() {
    return '<div class="v2-sit">' +
      '<div class="v2-sit-tools">' +
      '<div class="v2-now-playing"><span class="v2-np-label">正在播放</span>' +
      '<b id="nowTrack">' + U.esc(trackName()) + '</b></div>' +
      '<div class="v2-sit-tools-r">' +
      '<button type="button" class="v2-music-btn" data-act="music">' + U.icon('music') + '更换音乐</button>' +
      '</div>' +
      '</div>' +
      '<div class="v2-sit-stage">' +
      breathHtml() +
      '<div class="v2-sit-core">' +
      '<div class="v2-halo"></div>' +
      malaHtml() +
      '<div class="v2-sit-center">' +
      '<span class="v2-timer" id="sitTime">' + fmt(leftSec) + '</span>' +
      '<span class="v2-plan" id="sitSub">' + U.esc(minutesPlan ? durLabel(minutesPlan) : '不限时') + '</span>' +
      '</div></div>' +
      breathDotsHtml() +
      '</div>' +
      '<div class="v2-wood-wrap">' +
      '<button type="button" class="v2-woodfish" data-act="wood" aria-label="敲一下木鱼">' +
      '<span class="v2-wood-body"></span><span class="v2-wood-slot"></span><span class="v2-wood-ripple"></span>' +
      '</button>' +
      '<div class="v2-wood-meta">' +
      '<span class="v2-wood-count" id="woodCount">' + woodText() + '</span>' +
      '<span class="t-xs muted">点一下，听一声</span>' +
      '</div></div>' +
      '<button type="button" class="btn btn-2 btn-block mt-5" data-act="stop">结束静坐</button>' +
      (panelOpen ? panelByKind() : '') +
      '</div>';
  }

  function panelByKind() { return panelHtml(); }
  function panelHtml() {
    var cur = SY.audio.currentTrack();
    var s = SY.store.get('settings');
    var rows = '';
    SY.audio.tracks().forEach(function (t, idx) {
      var on = cur && cur.id === t.id;
      rows += '<button type="button" class="v2-track' + (on ? ' is-on' : '') + '" data-track="' + U.esc(t.id) + '">' +
        '<span class="v2-track-name">' + U.esc(t.name) + '</span>' +
        '<span class="v2-track-idx">曲目 ' + (idx + 1) + '</span>' +
        (on ? U.icon('check', 'v2-ico') : '') + '</button>';
    });
    return '<div class="v2-panel-mask" data-act="close-panel"></div>' +
      '<div class="v2-panel" role="dialog" aria-label="更换音乐">' +
      '<div class="v2-panel-head"><span class="h3">更换音乐</span>' +
      '<button type="button" class="v2-icon-btn" data-act="close-panel" aria-label="关闭">' +
      U.icon('close') + '</button></div>' +
      '<div class="v2-panel-body">' + rows +
      '<button type="button" class="v2-track' + (s.musicOn ? '' : ' is-on') + '" data-act="music-off">' +
      '<span class="v2-track-name">关闭音乐</span>' +
      '<span class="v2-track-idx">只听木鱼</span>' +
      (s.musicOn ? '' : U.icon('check', 'v2-ico')) + '</button>' +
      '</div>' +
      '<p class="t-xs muted center mt-2">曲目都在站内，随时可换。</p>' +
      '</div>';
  }

  function endHtml(d) {
    return '<div class="v2-result mt-3">' +
      '<div class="v2-result-title">这次坐完了</div>' +
      '<div class="v2-result-stats">' +
      '<div><b>' + d.min + '</b><span>分钟</span></div>' +
      '<div><b>' + d.wood + '</b><span>木鱼</span></div>' +
      '<div><b>' + (d.gained > 0 ? ('+' + d.gained) : '0') + '</b><span>积分</span></div>' +
      '</div>' +
      '<p class="t-sm muted center">' + U.esc(d.tip) + '</p>' +
      '<div class="row gap-2 mt-3">' +
      '<button type="button" class="btn btn-block" data-act="start">再坐一次</button>' +
      '<button type="button" class="btn btn-2 btn-block" data-go="#/home">回首页</button>' +
      '</div>' +
      '<button type="button" class="btn-3 btn-block mt-2" data-act="reset">换个时长</button>' +
      '</div></div>';
  }

  function paint() {
    host.innerHTML = running ? sitHtml() : (lastEnd ? endHtml(lastEnd) : selectHtml());
  }

  function paintInto(wrap) {
    if (wrap) wrap(paint);
    else paint();
  }

  function tick() {
    leftSec += 1;
    var el = host && host.querySelector('#sitTime');
    if (el) el.textContent = fmt(leftSec);
    if (minutesPlan && leftSec >= minutesPlan * 60) finish(true);
  }

  function woodText() {
    var total = (SY.store.get('stats').woodfishCount || 0) + woodCount;
    return '已敲 ' + woodCount + ' 下 · 累计 ' + total + ' 下';
  }

  function hitWood() {
    if (!running) return;
    woodCount += 1;
    SY.audio.sfx('woodfish');
    var w = host && host.querySelector('.v2-woodfish');
    if (w) {
      w.classList.remove('is-hit');
      void w.offsetWidth;
      w.classList.add('is-hit');
    }
    var c = host && host.querySelector('#woodCount');
    if (c) c.textContent = woodText();
  }

  function settle() {
    var min = Math.floor(leftSec / 60);
    var gained = 0;
    if (woodCount > 0) SY.app.bumpStats({ woodfishCount: woodCount });
    if (min > 0) {
      var dk = U.dateKeyOf(Date.now());
      gained = SY.domain.points.add('meditate', Math.min(min, SY.CAP.meditate),
        'meditate:' + dk + ':' + startedAt.toString(36));
      SY.app.bumpStats({ meditateSessions: 1, meditateMinutes: min });
      SY.app.afterAction();
    }
    return { min: min, gained: gained };
  }

  /* 结束或离开时让解压动画自然收束淡出，再切到总结界面 */
  function calmFade(cb) {
    var st = host && host.querySelector('.v2-sit');
    var reduce = false;
    try { reduce = !!SY.store.get('settings').reduceMotion; } catch (err) { reduce = false; }
    if (!st || reduce) { cb(); return; }
    st.classList.add('is-calm');
    calmTimer = setTimeout(function () {
      calmTimer = null;
      cb();
    }, 460);
  }

  function finish(auto) {
    if (!running) return;
    running = false;
    if (timer) { clearInterval(timer); timer = null; }
    var r = settle();
    var tip = r.min > 0 ? C.satDone.replace('{N}', String(r.min)) : '坐了一会儿，也很好。';
    lastEnd = { min: r.min, wood: woodCount, gained: r.gained, tip: tip };
    leftSec = 0;
    woodCount = 0;
    panelOpen = false;
    panelKind = '';
    paintInto(calmFade);
    U.toast(r.min > 0 ? '记下了：' + r.min + ' 分钟。' : '坐了一会儿，也很好。');
    if (auto) SY.audio.sfx('chime');
  }

  function start() {
    if (running) return;
    minutesPlan = pickMin;
    leftSec = 0;
    woodCount = 0;
    lastEnd = null;
    panelOpen = false;
    panelKind = '';
    running = true;
    startedAt = Date.now();
    paint();
    SY.audio.playForSit();
    U.toast('音乐已起：' + trackName());
    timer = setInterval(tick, 1000);
  }

  function chooseTrack(id) {
    SY.audio.setTrack(id);
    if (!SY.audio.isPlaying()) SY.audio.playForSit(id);
    panelOpen = false;
    panelKind = '';
    paint();
    U.toast('已换成「' + trackName() + '」');
  }

  function openPanel(kind) {
    if (panelOpen && panelKind === kind) {
      panelOpen = false;
      panelKind = '';
    } else {
      panelOpen = true;
      panelKind = kind;
    }
    paint();
  }

  function onClick(e) {
    var go = e.target.closest('[data-go]');
    if (go) { SY.app.go(go.getAttribute('data-go')); return; }
    var dur = e.target.closest('.v2-dur[data-dur]');
    if (dur) {
      var m = parseInt(dur.getAttribute('data-dur'), 10) || 0;
      var all = host.querySelectorAll('.v2-dur[data-dur]');
      for (var i = 0; i < all.length; i++) all[i].classList.remove('is-on');
      dur.classList.add('is-on');
      pickMin = m;
      return;
    }
    var tr = e.target.closest('.v2-track[data-track]');
    if (tr) { chooseTrack(tr.getAttribute('data-track')); return; }
    var act = e.target.closest('[data-act]');
    if (!act) return;
    var a = act.getAttribute('data-act');
    if (a === 'start') start();
    else if (a === 'stop') finish(false);
    else if (a === 'wood') { if (Date.now() - pressAt > 500) hitWood(); }
    else if (a === 'music') openPanel('music');
    else if (a === 'reset') { lastEnd = null; panelOpen = false; panelKind = ''; paint(); }
    else if (a === 'close-panel') { panelOpen = false; panelKind = ''; paint(); }
    else if (a === 'music-off') {
      SY.audio.setMusicOn(false);
      panelOpen = false;
      panelKind = '';
      paint();
      U.toast('音乐关了，木鱼还在。');
    }
  }

  function onPress(e) {
    var wood = e.target.closest('[data-act="wood"]');
    if (!wood) return;
    pressAt = Date.now();
    hitWood();
  }

  function onKey(e) {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    var w = e.target.closest('[data-act="wood"]');
    if (w) { e.preventDefault(); hitWood(); }
  }

  /* 顶栏音乐开关改变状态时，若曲目面板正开着就重绘一次，勾选状态与全局一致 */
  function onMusicChange() {
    if (!host) return;
    if (panelOpen && panelKind === 'music') paint();
  }

  SY.pages.meditate = {
    mount: function (el) {
      host = el;
      running = false;
      leftSec = 0;
      woodCount = 0;
      panelOpen = false;
      panelKind = '';
      minutesPlan = 5;
      pickMin = 5;
      paint();
      host.addEventListener('click', onClick);
      host.addEventListener('pointerdown', onPress, { passive: true });
      host.addEventListener('keydown', onKey);
      document.addEventListener('sy:music', onMusicChange);
    },
    unmount: function () {
      if (timer) { clearInterval(timer); timer = null; }
      if (calmTimer) { clearTimeout(calmTimer); calmTimer = null; }
      if (running) {
        running = false;
        settle();
      }
      if (!host) return;
      host.removeEventListener('click', onClick);
      host.removeEventListener('pointerdown', onPress);
      host.removeEventListener('keydown', onKey);
      document.removeEventListener('sy:music', onMusicChange);
      host = null;
    }
  };
})(window);
