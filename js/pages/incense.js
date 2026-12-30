/* pages/incense.js —— 上香：选香 → 点燃 → 敬香 → 安放（含香支燃烧、烟与燃尽） */
(function (global) {
  'use strict';
  var SY = global.SY;
  var U = SY.ui;
  var C = SY.COPY;

  var STEPS = [
    { key: 'pick', name: '选香' },
    { key: 'light', name: '点燃' },
    { key: 'offer', name: '敬香' },
    { key: 'place', name: '安放' }
  ];

  /* 三种香：燃尽时长各不相同，取 15 分钟到 1 小时之间 */
  var KINDS = [
    { id: 'qing', name: '清香一炷', desc: '最简的一炷，什么都不必说。', sticks: 1, minutes: 15 },
    { id: 'san', name: '三炷清香', desc: '替家里人各点一炷。', sticks: 3, minutes: 30 },
    { id: 'chen', name: '沉香一炷', desc: '烟细而长，慢一点也可以。', sticks: 1, minutes: 60 }
  ];

  var SMOKE_NORMAL = 5;
  var SMOKE_REDUCE = 2;

  var host = null;
  var step = 0;
  var kindId = 'qing';
  var settled = false;
  var gained = 0;
  var skipped = false;
  var holdTimer = null;
  var holdStart = 0;
  var HOLD_MS = 1200;
  var swipeFromY = 0;
  var busy = false;
  var burnOff = null;
  var buddhaOff = null;
  var burnToasted = false;

  function kindOf() {
    var found = KINDS[0];
    KINDS.forEach(function (k) { if (k.id === kindId) found = k; });
    return found;
  }

  function dotInner(i) {
    if (i < step) return U.icon('check', 'v2-ico');
    return String(i + 1);
  }

  function flowHtml() {
    var out = '<div class="v2-flow">';
    STEPS.forEach(function (s, i) {
      out += '<div class="v2-flow-item' + (i === step ? ' is-now' : (i < step ? ' is-done' : '')) + '">' +
        '<span class="v2-flow-dot">' + dotInner(i) + '</span>' +
        '<span class="v2-flow-name">' + U.esc(s.name) + '</span></div>';
    });
    out += '</div>';
    out += '<div class="v2-progress"><span style="width:' + ((step + 1) / 4 * 100) + '%"></span></div>';
    return out;
  }

  /* 香头内持续上升的白烟粒子：数量受控，降低动效时减半 */
  function smokeBits(i) {
    var reduce = SY.burn.reduceOn();
    var n = reduce ? SMOKE_REDUCE : SMOKE_NORMAL;
    var out = '';
    for (var k = 0; k < n; k++) {
      var dl = (-0.2 - k * (reduce ? 1.3 : 0.62)).toFixed(2);
      var du = (2.3 + k * 0.4 + i * 0.25).toFixed(2);
      var x = (k % 2 === 0 ? -1 : 1) * (2 + k * 2 + (i % 2 ? 1 : 0));
      var sz = 7 + (k % 3) * 3;
      out += '<b style="--dl:' + dl + 's;--du:' + du + 's;--x:' + x + 'px;--sz:' + sz + 'px"></b>';
    }
    return out;
  }

  function sticksHtml(stickCount) {
    var n = (typeof stickCount === 'number' && stickCount > 0) ? stickCount : kindOf().sticks;
    var out = '<div class="v3-sticks">';
    for (var i = 0; i < n; i++) {
      out += '<div class="v3-stick" style="--i:' + i + '">' +
        '<span class="v3-head">' +
        '<span class="v3-ember"></span>' +
        '<span class="v3-flame"></span>' +
        '<span class="v3-smoke-box">' + smokeBits(i) + '</span>' +
        '</span>' +
        '<span class="v3-body"></span>' +
        '</div>';
    }
    return out + '</div>';
  }

  /* 贡桌：纯 SVG 简笔木桌。桌面铺温润木色渐变与沿长向的细木纹，桌沿做两层线脚加一道顶部高光，
     前沿下接一道微弧牙板，桌腿向上收分并有横向明暗，前腿实、后腿虚，桌脚落地投影分三层。
     viewBox 纵向坐标固定、只横向拉长，保证桌面进深与桌沿厚度不随宽度变化；
     香炉接触影圆心仍落在 y=104（与 --base 同高），炉底压在影上 */
  function tableSvg() {
    return '<div class="v3-table">' +
      '<svg class="v3-table-svg" viewBox="0 0 644 200" preserveAspectRatio="none" fill="none" aria-hidden="true" focusable="false">' +
      '<defs>' +
      '<linearGradient id="v3t-top" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0" stop-color="#C79A6B" stop-opacity=".30"/>' +
      '<stop offset=".55" stop-color="#B08356" stop-opacity=".22"/>' +
      '<stop offset="1" stop-color="#8A6A4E" stop-opacity=".26"/>' +
      '</linearGradient>' +
      '<linearGradient id="v3t-edge" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0" stop-color="#F0DCC0" stop-opacity=".40"/>' +
      '<stop offset=".46" stop-color="#B98B5E" stop-opacity=".28"/>' +
      '<stop offset="1" stop-color="#6B4726" stop-opacity=".30"/>' +
      '</linearGradient>' +
      '<linearGradient id="v3t-leg" x1="0" y1="0" x2="1" y2="0">' +
      '<stop offset="0" stop-color="#5C3B1F" stop-opacity=".30"/>' +
      '<stop offset=".40" stop-color="#BC8F60" stop-opacity=".24"/>' +
      '<stop offset="1" stop-color="#5C3B1F" stop-opacity=".30"/>' +
      '</linearGradient>' +
      '<pattern id="v3t-grain" width="24" height="9" patternUnits="userSpaceOnUse">' +
      '<path d="M0 3.6h24" stroke="currentColor" stroke-width=".6" opacity=".11"/>' +
      '<path d="M0 7.4h24" stroke="currentColor" stroke-width=".5" opacity=".06"/>' +
      '</pattern>' +
      '</defs>' +
      /* 桌面：木色渐变叠细木纹，再加两道极淡长纹 */
      '<path d="M132 69.4H512L621 118H23z" fill="url(#v3t-top)"/>' +
      '<path d="M132 69.4H512L621 118H23z" fill="url(#v3t-grain)"/>' +
      '<g stroke="currentColor" stroke-width=".8" opacity=".10">' +
      '<path d="M170 82c88 9 262 9 348-5M130 100c120 10 280 10 390-3"/>' +
      '</g>' +
      /* 桌面透视收线 */
      '<g stroke="currentColor" stroke-width="1" opacity=".16">' +
      '<path d="M132 69.4 104 118M200 69.4 189 118M444 69.4 455 118M512 69.4 541 118"/>' +
      '</g>' +
      /* 桌沿：两层线脚，上亮下暗，前沿一条高光 */
      '<path d="M53 122h35v27l-6 43H59l-6-43z" fill="url(#v3t-leg)"/>' +
      '<path d="M591 122h-35v27l6 43H585l6-43z" fill="url(#v3t-leg)"/>' +
      '<g stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="M59 192 53 134M82 192 88 134M585 192 591 134M562 192 556 134"/>' +
      '</g>' +
      '<g stroke="currentColor" stroke-width="1.6" stroke-linecap="round" opacity=".9">' +
      '<path d="M59 192H82M562 192H585"/>' +
      '</g>' +
      '<path d="M23 118h598l-7 9H30z" fill="url(#v3t-edge)"/>' +
      '<path d="M30 127h584l-5 7H35z" fill="rgba(107,71,38,.16)"/>' +
      '<path d="M132 69.4H512M23 118H621" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>' +
      '<path d="M23 118H621" stroke="rgba(255,246,232,.42)" stroke-width="1" stroke-linecap="round"/>' +
      '<path d="M23 118 30 127M621 118 614 127" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>' +
      '<path d="M30 127 35 134M614 127 609 134" stroke="currentColor" stroke-width="1.3" opacity=".72" stroke-linejoin="round"/>' +
      '<path d="M23 118 132 69.4M621 118 512 69.4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" opacity=".78"/>' +
      /* 牙板：前沿下一道微弧裙板，两端收进桌腿 */
      '<path d="M53 134c7 10 18 15 34 15h470c16 0 27-5 34-15z" fill="rgba(138,106,78,.14)"/>' +
      '<path d="M53 134c7 10 18 15 34 15h470c16 0 27-5 34-15" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>' +
      '<path d="M53 134h538" stroke="rgba(255,246,232,.26)" stroke-width="1"/>' +
      /* 桌腿：向上收分，横向明暗出圆柱感，末端小足外撇 */
      /* 后腿：略虚，收在桌面内侧 */
      '<g stroke="currentColor" stroke-width="1.3" stroke-linecap="round" opacity=".30">' +
      '<path d="M178 134 184 174M202 134 196 174M466 134 460 174M442 134 448 174"/>' +
      '</g>' +
      /* 落地投影：外圈柔和、内圈成影，两脚下更实 */
      '<ellipse cx="322" cy="191" rx="285" ry="11" fill="rgba(90,60,30,.06)"/>' +
      '<ellipse cx="322" cy="192" rx="225" ry="8" fill="rgba(90,60,30,.09)"/>' +
      '<ellipse cx="70" cy="192" rx="28" ry="4.6" fill="rgba(70,44,22,.12)"/>' +
      '<ellipse cx="574" cy="192" rx="28" ry="4.6" fill="rgba(70,44,22,.12)"/>' +
      /* 香炉接触影：与 --base 同高，随缩小的炉身收窄 */
      '<ellipse cx="322" cy="104" rx="71" ry="9.6" fill="rgba(90,60,30,.11)"/>' +
      '<ellipse cx="322" cy="104" rx="43" ry="5.2" fill="rgba(70,44,22,.15)"/>' +
      '</svg></div>';
  }

  /* 香炉：纯 CSS 绘制的铜炉，炉沿、灰面、炉腹、弦纹、双耳、三足、柱面渐变与内阴影都在样式里，
     不引用任何图片；香支落点由 --rim 严格对齐灰面中心 */
  function censerHtml() {
    return '<div class="v3-censer">' +
      '<span class="v3-censer-halo"></span>' +
      '<span class="v3-censer-drawn">' +
      '<span class="v3-censer-belly"></span>' +
      '<span class="v3-censer-band"></span>' +
      '<span class="v3-censer-ear v3-ear-l"></span>' +
      '<span class="v3-censer-ear v3-ear-r"></span>' +
      '<span class="v3-censer-mouth"><span class="v3-ash"></span><span class="v3-mouth-in"></span></span>' +
      '<span class="v3-censer-foot v3-foot-l"></span>' +
      '<span class="v3-censer-foot v3-foot-r"></span>' +
      '<span class="v3-censer-foot v3-foot-c"></span>' +
      '<span class="v3-censer-cast"></span>' +
      '</span>' +
      '</div>';
  }

  /* 背景层：内置佛像仍用纯 SVG 绘制，自定义背景用本机压缩后的图片；居中于舞台、底边落在香炉之后 */
  function buddhaHtml() {
    return SY.buddha.bgHtml();
  }

  /* 只替换背景层，避免整页重绘打断点燃与敬香流程 */
  function syncBuddha() {
    if (!host) return;
    var old = host.querySelector('.v3-buddha');
    if (!old) return;
    var wrap = document.createElement('div');
    wrap.innerHTML = SY.buddha.bgHtml();
    var node = wrap.firstChild;
    if (node) old.parentNode.replaceChild(node, old);
  }

  function openBuddha() {
    SY.buddha.open({ onPick: syncBuddha });
  }

  function stageHtml() {
    var t = SY.app.nowTemple() || SY.TEMPLES[0];
    var cls = 'incense-stage v2-stage';
    if (step >= 2) cls += ' is-lit is-warm';
    if (step >= 3) cls += ' is-placed';
    return '<div class="' + cls + '" id="stage" style="--p:0">' +
      '<div class="v2-stage-glow"></div>' +
      '<div class="v2-stage-inner">' +
      '<div class="v2-temple">' + U.esc(t ? t.name : '寺院') + '</div>' +
      buddhaHtml() +
      '<button type="button" class="v3-buddha-switch" data-act="buddha" aria-label="换一个背景">' +
      U.icon('lotus') + '<span>换背景</span></button>' +
      '<div class="v3-altar">' + tableSvg() + sticksHtml() + censerHtml() + '</div>' +
      '</div></div>';
  }

  function burnPanelHtml() {
    var s = SY.burn.snapshot();
    if (!s.active && !s.done) return '';
    var k = kindOf();
    return '<div class="v3-burn" id="burnPanel" data-state="' + (s.done ? 'done' : 'burning') + '">' +
      '<div class="v3-burn-top">' +
      '<span class="v3-burn-label" id="burnLabel">香在烧</span>' +
      '<span class="v3-burn-time" id="burnTime">' + (s.done ? '已尽' : SY.burn.fmt(s.remain)) + '</span>' +
      '</div>' +
      '<div class="v3-burn-track"><span id="burnFill" style="width:' + Math.round(s.ratio * 100) + '%"></span></div>' +
      '<div class="v3-burn-meta">' +
      '<span id="burnUsed">已燃 ' + Math.round(s.ratio * 100) + '%</span>' +
      '<span id="burnHint">' + (s.done ? '烟散了，不必再管它。' : U.esc(k.name) + ' · 一炷 ' + k.minutes + ' 分钟') + '</span>' +
      '</div>' +
      '</div>';
  }

  function tipHtml() {
    if (step === 0) return '<p class="v2-tip">先选一炷香。选哪一炷都可以。</p>';
    if (step === 1) return '<p class="v2-tip">按住香头别松手，等它亮起来。</p>';
    if (step === 2) return '<p class="v2-tip">手指从香上向上轻推，把香敬到炉前。</p>';
    return '<p class="v2-tip">烟往上走，事情往下落。</p>';
  }

  function kindsHtml() {
    var out = '<div class="v2-kinds">';
    KINDS.forEach(function (k) {
      out += '<button type="button" class="v2-kind' + (k.id === kindId ? ' is-on' : '') +
        '" data-kind="' + k.id + '">' +
        '<span class="v2-kind-name">' + U.esc(k.name) + '</span>' +
        '<span class="v2-kind-desc">' + U.esc(k.desc) + '</span>' +
        '<span class="v2-kind-time">一炷 ' + k.minutes + ' 分钟</span></button>';
    });
    return out + '</div>';
  }

  function resultHtml() {
    var t = SY.app.nowTemple() || SY.TEMPLES[0];
    var stats = SY.store.get('stats');
    var total = stats && stats.incenseCount ? stats.incenseCount : 0;
    return '<div class="v2-result">' +
      '<div class="v2-result-title">香已供上</div>' +
      '<div class="v2-result-sub">' + U.esc(t ? t.name : '寺院') + ' · ' + U.esc(kindOf().name) + '</div>' +
      '<div class="v2-result-stats">' +
      '<div><b>' + (gained > 0 ? ('+' + gained) : '0') + '</b><span>本次香火</span></div>' +
      '<div><b>' + total + '</b><span>累计上香</span></div>' +
      '</div>' +
      '<p class="t-xs muted center">' + U.esc(skipped ? '这一步跳过了，香也一样供上了。' : C.incenseDone) + '</p>' +
      '</div>' +
      '<button type="button" class="btn btn-block mt-4" data-go="#/home">回首页</button>' +
      '<div class="row gap-2 mt-2">' +
      '<button type="button" class="btn btn-2 btn-block" data-go="#/meditate">去静坐</button>' +
      '<button type="button" class="btn btn-2 btn-block" data-act="again">再上一炷</button>' +
      '</div>';
  }

  function ctrlHtml() {
    var html = '';
    if (step === 0) {
      html += kindsHtml() +
        '<button type="button" class="btn btn-block mt-4" data-act="next">选好了，去点燃</button>';
    } else if (step === 1) {
      html += '<div class="v2-ignite" id="ignite" role="button" tabindex="0" aria-label="按住点燃">' +
        '<span class="v2-ignite-track"><span class="v2-ignite-fill" id="fill" style="width:0%"></span></span>' +
        '<span class="v2-ignite-text" id="igniteText">按住点燃</span></div>' +
        '<button type="button" class="btn-3 btn-block mt-2" data-act="skip">跳过这一步</button>';
    } else if (step === 2) {
      html += '<div class="v2-swipe" id="swipe"><span class="v2-swipe-arrow"></span>手指从香上向上轻推</div>' +
        '<button type="button" class="btn btn-block mt-3" data-act="next">敬上香炉</button>' +
        '<button type="button" class="btn-3 btn-block mt-2" data-act="skip">跳过这一步</button>';
    } else {
      html += resultHtml();
    }
    if (step > 0 && step < 3) {
      html += '<button type="button" class="v2-back" data-act="prev">' + U.icon('back') + '返回上一步</button>';
    }
    return html;
  }

  function paint() {
    host.innerHTML = flowHtml() + stageHtml() + (step >= 2 ? burnPanelHtml() : '') +
      tipHtml() + ctrlHtml();
    host.setAttribute('data-step', String(step));
    updateBurn(SY.burn.snapshot());
  }

  /* 只更新与燃烧相关的局部，避免整页重绘打断操作 */
  function updateBurn(s) {
    if (!host) return;
    var stage = host.querySelector('#stage');
    if (stage) {
      stage.style.setProperty('--p', s.duration > 0 ? s.ratio.toFixed(4) : '0');
      stage.classList.toggle('is-lit', step >= 2 && (s.active || s.done));
      stage.classList.toggle('is-out', !!s.done);
    }
    var panel = host.querySelector('#burnPanel');
    if (!panel) return;
    var timeEl = panel.querySelector('#burnTime');
    var fill = panel.querySelector('#burnFill');
    var used = panel.querySelector('#burnUsed');
    var label = panel.querySelector('#burnLabel');
    var hint = panel.querySelector('#burnHint');
    var pct = s.duration > 0 ? Math.round(s.ratio * 100) : 0;
    if (fill) fill.style.width = pct + '%';
    if (used) used.textContent = '已燃 ' + pct + '%';

    if (s.done) {
      panel.setAttribute('data-state', 'done');
      if (label) label.textContent = '香已燃尽';
      if (timeEl) timeEl.textContent = '已尽';
      if (hint) hint.textContent = '烟散了，不必再管它。';
      if (!burnToasted) {
        burnToasted = true;
        U.toast('这一炷香燃尽了。');
      }
    } else {
      panel.setAttribute('data-state', 'burning');
      if (label) label.textContent = '香在烧';
      if (timeEl) timeEl.textContent = SY.burn.fmt(s.remain);
      if (hint) hint.textContent = U.esc(kindOf().name) + ' · 一炷 ' + kindOf().minutes + ' 分钟';
    }
  }

  function startBurn() {
    var t = SY.app.nowTemple() || SY.TEMPLES[0];
    burnToasted = false;
    SY.burn.start(kindId, t ? t.id : '');
    if (SY.miniCenser && SY.miniCenser.refreshDensity) SY.miniCenser.refreshDensity();
  }

  /* ---------- 流程 ---------- */
  function clearHold() {
    if (holdTimer) { clearInterval(holdTimer); holdTimer = null; }
    var fill = host && host.querySelector('#fill');
    if (fill) fill.style.width = '0%';
  }

  function settle() {
    var dk = U.dateKeyOf(Date.now());
    var got = SY.domain.points.add('incense', SY.POINTS.incense, 'incense:' + dk);
    SY.app.bumpStats({ incenseCount: 1 });
    var t = SY.app.nowTemple() || SY.TEMPLES[0];
    if (t) SY.app.addTemple(t.id);
    SY.audio.sfx('chime');
    SY.app.afterAction();
    return got;
  }

  function enshrine(isSkip) {
    if (step >= 3) return;
    if (!settled) { settled = true; gained = settle(); }
    skipped = !!isSkip;
    step = 3;
    busy = false;
    paint();
    U.toast(C.incenseDone);
  }

  function offer() {
    if (step !== 2 || busy) return;
    busy = true;
    var stage = host.querySelector('#stage');
    if (stage) stage.classList.add('is-placed');
    SY.audio.sfx('tap');
    setTimeout(function () {
      if (!host) return;
      enshrine(false);
    }, 620);
  }

  function startHold() {
    if (step !== 1 || holdTimer) return;
    var fill = host.querySelector('#fill');
    if (!fill) return;
    holdStart = Date.now();
    holdTimer = setInterval(function () {
      var pct = Math.min(100, (Date.now() - holdStart) / HOLD_MS * 100);
      fill.style.width = pct + '%';
      if (pct >= 100) {
        clearHold();
        if (step === 1 && host) {
          step = 2;
          startBurn();
          paint();
          SY.audio.sfx('tap');
          U.toast('香头亮了。');
        }
      }
    }, 40);
  }

  /* ---------- 事件 ---------- */
  function onPointerDown(e) {
    var ignite = e.target.closest('#ignite');
    if (ignite) {
      e.preventDefault();
      startHold();
      return;
    }
    var stage = e.target.closest('#stage');
    if (stage && step === 2) swipeFromY = e.clientY;
  }

  function onPointerUp(e) {
    if (holdTimer) { clearHold(); return; }
    if (step !== 2 || !swipeFromY) return;
    var dy = swipeFromY - e.clientY;
    swipeFromY = 0;
    if (dy >= 50) offer();
  }

  function onKeyDown(e) {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    if (e.target.closest('[data-act="buddha"]')) return;
    var ignite = e.target.closest('#ignite');
    if (ignite) { e.preventDefault(); startHold(); return; }
    if (step === 2) { e.preventDefault(); offer(); }
  }

  function onKeyUp(e) {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    if (holdTimer) clearHold();
  }

  function onClick(e) {
    if (e.target.closest('[data-act="buddha"]')) { openBuddha(); return; }
    var go = e.target.closest('[data-go]');
    if (go) { SY.app.go(go.getAttribute('data-go')); return; }
    var k = e.target.closest('[data-kind]');
    if (k) {
      kindId = k.getAttribute('data-kind');
      paint();
      SY.audio.sfx('tap');
      return;
    }
    var act = e.target.closest('[data-act]');
    if (!act) return;
    var a = act.getAttribute('data-act');
    if (a === 'next') {
      if (step === 0) { step = 1; paint(); SY.audio.sfx('tap'); }
      else if (step === 2) offer();
    } else if (a === 'skip') {
      if (step >= 2) enshrine(true);
      else { step = step + 1; paint(); SY.audio.sfx('tap'); }
    } else if (a === 'prev') {
      if (step > 0) { step = step - 1; paint(); }
    } else if (a === 'again') {
      SY.burn.stop();
      step = 0; settled = false; gained = 0; skipped = false; busy = false; burnToasted = false;
      paint();
    }
  }

  /* 场景零件对外暴露：首页复用同一套简笔贡桌、铜香炉、香支与烟，保证两处画面完全同源 */
  SY.altar = {
    table: tableSvg,
    censer: censerHtml,
    sticks: sticksHtml,
    kindSticks: function (id) {
      var found = KINDS[0];
      KINDS.forEach(function (k) { if (k.id === id) found = k; });
      return found.sticks;
    },
    kindName: function (id) {
      var found = KINDS[0];
      KINDS.forEach(function (k) { if (k.id === id) found = k; });
      return found.name;
    }
  };

  SY.pages.incense = {
    mount: function (el) {
      host = el;
      step = 0;
      settled = false;
      gained = 0;
      skipped = false;
      busy = false;
      kindId = 'qing';
      burnToasted = false;

      /* 有正在烧或刚烧完的一炷香：直接回到上完香后的状态 */
      var s = SY.burn.snapshot();
      if (s.active || s.done) {
        step = 3;
        settled = true;
        kindId = s.kindId || 'qing';
        burnToasted = !!s.done;
      }

      paint();
      if (burnOff) burnOff();
      burnOff = SY.burn.on(updateBurn);
      if (buddhaOff) buddhaOff();
      SY.buddha.on(syncBuddha);
      buddhaOff = function () { SY.buddha.off(syncBuddha); };

      host.addEventListener('click', onClick);
      host.addEventListener('pointerdown', onPointerDown);
      host.addEventListener('pointerup', onPointerUp);
      host.addEventListener('pointercancel', onPointerUp);
      host.addEventListener('keydown', onKeyDown);
      host.addEventListener('keyup', onKeyUp);
    },
    unmount: function () {
      clearHold();
      if (burnOff) { burnOff(); burnOff = null; }
      if (buddhaOff) { buddhaOff(); buddhaOff = null; }
      if (!host) return;
      host.removeEventListener('click', onClick);
      host.removeEventListener('pointerdown', onPointerDown);
      host.removeEventListener('pointerup', onPointerUp);
      host.removeEventListener('pointercancel', onPointerUp);
      host.removeEventListener('keydown', onKeyDown);
      host.removeEventListener('keyup', onKeyUp);
      host = null;
    }
  };
})(window);
