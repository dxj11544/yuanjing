/* pages/room.js —— 共修房间：CSS 中式室内 + 9 席蒲团 + 解压动画、入座、会话计时、结束结算 */
(function (global) {
  'use strict';
  var SY = global.SY;
  var U = SY.ui;
  var C = SY.COPY;

  var host = null;
  var roomId = '';
  var room = null;
  var timer = null;
  var elapsed = 0;
  var sitting = false;
  var DUR_LIST = [10, 20, 30];
  var pickMin = 10;

  /* 九席“扁平计划模式”全房启用：座位、人像、标签统一按 SEAT_PLAN / ZEN_PLAN 的百分比坐标绘制 */
  function planOn() { return true; }

  /* 九席位置：x/y 为蒲团视觉圆心占画面百分比，w/h 为蒲团宽高占比，全部由页面绘制（室内是 CSS 渐变）。
     本轮蒲团回到“扁平蒲团”：只有扁椭圆顶面 + 深色纹样滚边 + 微内凹 + 底部薄接触影，不再有立起的筒壁，
     所以 h 由 7.9/8.4/8.9 收到 4.4/4.7/5.0，蒲团压得更扁，人像与标签都不被筒身挤占。
     纵向圆心距统一收到 10%：三行 y=40 / 50 / 60，等距且整体居中于 50%，行内左右列 x 保持原宽松值，
     三行都严格对称于 50%。因为行距只有 10%，蒲团宽度也同步收紧（20.0 / 21.2 / 22.4），相邻两排不会叠。
     行距的硬约束是解压动画：每席正上方要完整容下一整圈呼吸圈与波纹（.room-calm 高 0.88*--rc，
     本轮 --rc 收到 26~34px，动画高仅 23~30px）。现场高 640px 时圆心距 64px、蒲团高约 30px，
     上下净空约 34px，动画顶到上一排蒲团底仍有余量，也不会压住本排蒲团与标签。
     上下留白：最高一排顶 37.8%、最低一排底 62.5%，整块九席居中不溢出。
     席位、人像、标签、投影与解压动画都按这套坐标随画面一起缩放 */
  var SEAT_PLAN = [
    { x: 19.6, y: 40.00, w: 20.0, h: 4.4 },
    { x: 50.0, y: 40.00, w: 20.0, h: 4.4 },
    { x: 80.4, y: 40.00, w: 20.0, h: 4.4 },
    { x: 19.2, y: 50.00, w: 21.2, h: 4.7 },
    { x: 50.0, y: 50.00, w: 21.2, h: 4.7 },
    { x: 80.8, y: 50.00, w: 21.2, h: 4.7 },
    { x: 18.8, y: 60.00, w: 22.4, h: 5.0 },
    { x: 50.0, y: 60.00, w: 22.4, h: 5.0 },
    { x: 81.2, y: 60.00, w: 22.4, h: 5.0 }
  ];

  /* 禅房式布阵（禅房静坐 / 殿前共修 / 庭院同坐）共用这一套纵向摆位与人像规格，
     暮时共修（room-dusk）仍用上面的 SEAT_PLAN，各房互不影响。
     历程：九席整体下移 30%（为保住“最近一排标签不掉出画面”收到 13%）、行距先 30% 后收紧到 15%，
     之后要求“再整体下移 15%”。名义目标是把三行圆心从 63/78/93 推到 78/93/108，
     但底排标签在 shift=0 时已到画面 98.46%（390×844，余 9.4px）／98.7%（1280×900，余 8.3px），
     实测运行时偏移上限：+1.5% 时 390 余 0.3px、1280 已越出 1.3px，故实取 +1.0%，
     三行圆心 64/79/94，底排标签余量 3.3px（390）／1.9px（1280），再往下会掉出场地下沿。
     三行横向坐标、蒲团宽高、扁平样式与 15% 行距一律不动；远排蒲团顶 61.8%、人像顶约 58%，
     距画面上沿仍有五成以上余量，不会被顶栏遮住 */
  var ZEN_BOTTOM = 93.8;  /* 最底一排圆心（占画面高百分比），本轮 +0.8%（名义目标 +15% 已按不出画面收住） */
  var ZEN_ROW_GAP = 15.0; /* 三行纵向圆心距 */
  var ZEN_PLAN = SEAT_PLAN.map(function (p) {
    var row = Math.round((p.y - 40) / 10); /* 0 远排 / 1 中排 / 2 近排 */
    return {
      x: p.x,
      /* 以近排为锚：近排圆心钉在 ZEN_BOTTOM，再按 15% 行距逐排向上收 */
      y: +(ZEN_BOTTOM - (2 - row) * ZEN_ROW_GAP).toFixed(2),
      w: p.w,
      h: p.h
    };
  });
  /* 禅房式布阵：禅房静坐、殿前共修、庭院同坐三房统一用这套摆位与人像规格；
     暮时共修仍用上面的 SEAT_PLAN，各房互不影响 */
  var ZEN_ROOMS = { 'room-zen': 1, 'room-hall': 1, 'room-yard': 1 };
  function zenLike() { return !!ZEN_ROOMS[roomId]; }
  /* 当前房间实际使用的九席摆位：禅房式布阵走 ZEN_PLAN */
  function seatPlan() {
    return zenLike() ? ZEN_PLAN : SEAT_PLAN;
  }

  /* 全站已去掉背景（v4）：共修房间不再有背景层与背景切换，场地统一纯色底；
     九席蒲团的坐标、纵横间距、尺寸与人像规格保持不变 */

  /* ---------- 解压动画：呼吸态与光环层落在蒲团上方 ---------- */

  /* 解压动画的落点：当前这一席蒲团的正上方，底边正好落在蒲团顶面（圆心 y 减去半个蒲团高），
     动画高度由 CSS 的 --rc 决定，行距已按“整圈动画不得碰到上一排蒲团”校验过 */
  function calmAnchor() {
    var seats = SY.domain.rooms.seatsOf(roomId, Date.now());
    var idx = -1;
    seats.forEach(function (s) { if (s.type === 'me') idx = s.index; });
    if (idx < 0) idx = 1;
    var p = seatPlan()[idx] || seatPlan()[1];
    return { x: p.x, y: +(p.y - p.h * 0.5).toFixed(2) };
  }

  function calmHtml() {
    var cfg = [[-34, '0s', '15s', '-2%'], [-19, '3.4s', '17s', '1%'], [-6, '7s', '14s', '-1%'],
      [8, '1.6s', '18s', '3%'], [21, '5.2s', '16s', '-2%'], [33, '8.4s', '15s', '2%']];
    var dots = '';
    cfg.forEach(function (d) {
      dots += '<span class="v2-br-dot" style="--x:' + d[0] + 'px;--d:' + d[1] +
        ';--dur:' + d[2] + ';--top:' + d[3] + '"></span>';
    });
    var styleAttr = '';
    if (planOn()) {
      var a = calmAnchor();
      styleAttr = ' style="--calm-x:' + a.x + '%;--calm-y:' + a.y + '%"';
    }
    return '<div class="room-calm' + (sitting ? ' is-live' : '') + '" aria-hidden="true"' + styleAttr + '>' +
      '<div class="v2-breath">' +
      '<span class="v2-br-aura"></span>' +
      '<span class="v2-br-mist"></span>' +
      '<span class="v2-br-ring" style="--i:0"></span>' +
      '<span class="v2-br-ring" style="--i:1"></span>' +
      '<span class="v2-br-ring" style="--i:2"></span>' +
      '<span class="v2-br-core"></span>' +
      '</div>' +
      '<div class="v2-breath-front">' + dots + '</div>' +
      '</div>';
  }

  /* ---------- 九席蒲团：沿用静坐页的分层与质感 ---------- */

  function seatHtml(s) {
    var cls = 'rseat';
    if (s.type === 'me') cls += ' is-me';
    else if (s.type === 'bot') cls += ' is-bot';
    else cls += ' is-empty';
    var label = s.type === 'empty' ? '空' : (s.alias || '');
    var tip = s.type === 'empty'
      ? '空蒲团，点一下坐下'
      : (label + (s.type === 'me' ? '（我）' : '（同席）'));
    var pos = '';
    if (planOn()) {
      var p = seatPlan()[s.index] || seatPlan()[1];
      pos = ' style="--x:' + p.x + '%;--y:' + p.y + '%;--w:' + p.w + '%;--h:' + p.h + '%"';
    }
    /* 打坐者形象：按席位性别取线稿，空位不出图；放在蒲团之下，下缘被蒲团顶面收住 */
    var fig = s.type === 'empty' ? '' : SY.avatar.figureHtml(s.gender);
    return '<div class="' + cls + '" data-seat="' + s.index + '" role="button" tabindex="0"' +
      ' aria-label="' + U.esc(tip) + '"' + pos + '>' +
      '<span class="rseat-stage">' +
      '<span class="rseat-shadow" aria-hidden="true"></span>' +
      fig +
      '<span class="rseat-cushion' + (sitting ? ' is-breath' : '') + '" aria-hidden="true">' +
      '<span class="rseat-side"></span>' +
      '<span class="rseat-rim"></span>' +
      '<span class="rseat-top"></span>' +
      '<span class="rseat-pit"></span>' +
      '</span>' +
      '</span>' +
      '<span class="rseat-label">' + U.esc(label) + '</span>' +
      '</div>';
  }

  function seatsBlock() {
    var seats = SY.domain.rooms.seatsOf(roomId, Date.now());
    return '<div class="mat-grid room-seats' + (planOn() ? ' is-plan' : '') + (zenLike() ? ' is-zen' : '') + '">' +
      seats.map(seatHtml).join('') + '</div>';
  }

  /* 舞台：九席堂固定比例（9:16）地面，席位与解压动画都挂在这块地面里，随画面一起等比缩放。
     全站纯色底（v4）：地面只用 css 的纯色底板绘制，不再铺任何背景图或渐变场景 */
  function stageHtml() {
    /* 全站已去掉背景（v4）：场地不再写任何 background-image，只保留纯色底板与蒲团 */
    return '<div class="room-stage is-plan">' +
      '<div class="room-field">' +
      calmHtml() + seatsBlock() +
      '</div></div>';
  }

  function statusText() {
    if (sitting) return '正在共修 · ' + fmt(elapsed);
    var used = SY.domain.rooms.occupiedCount(roomId, Date.now());
    if (used <= 1) return C.k_roomAlone;
    return '模拟同席 ' + Math.max(0, used - 1) + ' 位';
  }

  function fmt(sec) {
    var m = Math.floor(sec / 60);
    var s = sec % 60;
    return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
  }

  function ctrlBlock() {
    if (sitting) {
      return '<button type="button" class="btn btn-2 btn-block mt-4" data-act="stop">' + U.esc(C.coLeaveOk) + '</button>';
    }
    var html = '<div class="dur-grid mt-4">';
    DUR_LIST.forEach(function (m) {
      html += '<button type="button" class="dur-item' + (m === pickMin ? ' is-active' : '') +
        '" data-min="' + m + '">' + m + ' 分钟</button>';
    });
    html += '</div>';
    html += '<button type="button" class="btn btn-block mt-3" data-act="sit">' + U.esc(C.coStart) + '</button>';
    return html;
  }

  function paint() {
    var used = SY.domain.rooms.occupiedCount(roomId, Date.now());
    var full = SY.domain.rooms.isFull(roomId, Date.now());
    host.innerHTML =
      '<div class="room-hero card">' +
      '<div class="h2">' + U.esc(room.name) + '</div>' +
      '<div class="t-sm muted">' + U.esc(room.desc) + '</div>' +
      '<div class="row gap-2 mt-2"><span class="tag">' + used + '/9</span>' +
      '<span class="t-sm muted" id="roomStatus">' + U.esc(statusText()) + '</span></div></div>' +
      stageHtml() +
      '<p class="t-xs muted center room-seat-hint">' + U.esc(full ? C.k_roomFull : C.seatHint) + '</p>' +
      ctrlBlock() +
      '<p class="t-xs muted mt-4">' + U.esc(C.r_room) + '</p>' +
      '<p class="t-xs muted mt-1">' + U.esc(C.m_room) + '</p>'
  }

  function refreshSeats() {
    var box = host && host.querySelector('.room-seats');
    if (box) box.outerHTML = seatsBlock();
    var st = host && host.querySelector('#roomStatus');
    if (st) st.textContent = statusText();
  }

  function startSit() {
    if (!SY.domain.rooms.mySeat() || SY.domain.rooms.mySeat().roomId !== roomId) {
      U.toast('先点一个空蒲团坐下。');
      return;
    }
    SY.domain.rooms.sessionStart(roomId, pickMin * 60000);
    sitting = true;
    elapsed = 0;
    paint();
    timer = setInterval(function () {
      elapsed += 1;
      var st = host && host.querySelector('#roomStatus');
      if (st) st.textContent = statusText();
      if (elapsed >= pickMin * 60) endSit(true);
    }, 1000);
    SY.audio.sfx('tap');
  }

  function endSit(auto) {
    if (!sitting) return;
    var mins = Math.round(elapsed / 60) || 0;
    if (!auto) {
      U.sheet({
        title: C.coLeaveTitle,
        body: C.coLeaveBody + '（已坐 ' + fmt(elapsed) + '）',
        ok: C.coLeaveOk,
        cancel: C.coLeaveCancel,
        onOk: function () { doEnd(mins); }
      });
      return;
    }
    doEnd(mins);
  }

  function doEnd(mins) {
    sitting = false;
    if (timer) { clearInterval(timer); timer = null; }
    var r = SY.domain.rooms.sessionEnd(elapsed);
    if (r && r.ok && r.qualified) {
      U.toast(C.coDone.replace('{N}', String(mins)));
      SY.app.afterAction();
    } else {
      U.toast(mins > 0 ? ('坐了一会儿，' + mins + ' 分钟也留着。') : '坐了一会儿，也很好。');
    }
    SY.domain.rooms.leave();
    elapsed = 0;
    paint();
    SY.app.go('#/meditate');
  }

  function seat(seatIndex) {
    if (sitting) { U.toast('已经在坐了。'); return; }
    var r = SY.domain.rooms.enter(roomId, seatIndex);
    if (!r || r.ok === false) {
      U.toast(r && r.reason === 'occupied' ? '这个位置有人了' : C.k_roomFull);
      return;
    }
    if (!r.changed) { U.toast('你已经坐在这里了。'); return; }
    paint();
    U.toast('坐下了。');
    SY.audio.sfx('tap');
  }

  function onClick(e) {
    var seatEl = e.target.closest('[data-seat]');
    if (seatEl) { seat(parseInt(seatEl.getAttribute('data-seat'), 10)); return; }
    var minEl = e.target.closest('[data-min]');
    if (minEl) {
      pickMin = parseInt(minEl.getAttribute('data-min'), 10) || 10;
      var all = host.querySelectorAll('[data-min]');
      for (var i = 0; i < all.length; i++) all[i].classList.remove('is-active');
      minEl.classList.add('is-active');
      return;
    }
    var act = e.target.closest('[data-act]');
    if (!act) return;
    var a = act.getAttribute('data-act');
    if (a === 'sit') startSit();
    else if (a === 'stop') endSit(false);
  }

  function onKey(e) {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    var seatEl = e.target.closest('[data-seat]');
    if (seatEl) { e.preventDefault(); seat(parseInt(seatEl.getAttribute('data-seat'), 10)); }
  }

  SY.pages.room = {
    mount: function (el, ctx) {
      host = el;
      roomId = (ctx && ctx.params && ctx.params.roomId) || '';
      room = SY.domain.rooms.roomById(roomId);
      if (!room) {
        U.toast(C.e_roomMissing);
        SY.app.go('#/meditate');
        return;
      }
      var info = SY.domain.rooms.sessionInfo();
      if (info && info.roomId === roomId) {
        sitting = true;
        elapsed = Math.max(0, Math.round((Date.now() - info.startedAt) / 1000));
        timer = setInterval(function () {
          elapsed += 1;
          var st = host && host.querySelector('#roomStatus');
          if (st) st.textContent = statusText();
          if (info.durationMs && elapsed * 1000 >= info.durationMs) endSit(true);
        }, 1000);
      } else {
        sitting = false;
        elapsed = 0;
      }
      paint();
      host.addEventListener('click', onClick);
      host.addEventListener('keydown', onKey);
    },
    unmount: function () {
      if (timer) { clearInterval(timer); timer = null; }
      sitting = false;
      if (!host) return;
      host.removeEventListener('click', onClick);
      host.removeEventListener('keydown', onKey);
      host = null;
    }
  };
})(window);