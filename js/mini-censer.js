/* mini-censer.js —— 常驻右上角的迷你香炉：实时同步燃烧状态，点按进入上香页 */
(function (global) {
  'use strict';
  var SY = global.SY;
  var doc = global.document;

  var HOST_ID = 'miniCenser';
  var root = null;
  var elStick = null;
  var elTime = null;
  var elEmber = null;
  var off = null;
  var observer = null;
  var reduceNow = false;

  var SMOKE_NORMAL = 4;
  var SMOKE_REDUCE = 2;

  function smokeHtml(n) {
    var out = '';
    for (var i = 0; i < n; i++) {
      var dl = (-0.2 - i * 0.7).toFixed(2);
      var du = (2.6 + i * 0.45).toFixed(2);
      var x = (i % 2 === 0 ? -1 : 1) * (3 + i * 2);
      out += '<b style="--dl:' + dl + 's;--du:' + du + 's;--x:' + x + 'px"></b>';
    }
    return out;
  }

  function html() {
    reduceNow = SY.burn && SY.burn.reduceOn ? SY.burn.reduceOn() : false;
    var n = reduceNow ? SMOKE_REDUCE : SMOKE_NORMAL;
    return '<span class="mc-halo" aria-hidden="true"></span>' +
      '<span class="mc-stick" aria-hidden="true">' +
      '<i class="mc-head"><i class="mc-ember"></i><i class="mc-smoke">' + smokeHtml(n) + '</i></i>' +
      '<i class="mc-body"></i>' +
      '</span>' +
      '<span class="mc-censer" aria-hidden="true">' +
      '<i class="mc-ash"></i><i class="mc-rim"></i><i class="mc-belly"></i><i class="mc-foot"></i>' +
      '</span>' +
      '<span class="mc-time" id="mcTime">静</span>';
  }

  /* 贴右上角：顶栏在时压在顶栏下沿之下，避开右侧按钮；无顶栏时让出状态栏 */
  function syncOffset() {
    if (!root) return;
    var bar = doc.getElementById('topbar');
    var on = !!(bar && !bar.hasAttribute('hidden'));
    if (on) {
      var h = bar.getBoundingClientRect ? bar.getBoundingClientRect().height : 0;
      root.style.top = Math.round((h || 0) + 6) + 'px';
    } else {
      root.style.top = 'calc(env(safe-area-inset-top, 0px) + 8px)';
    }
    root.classList.toggle('is-below', on);
    if (doc.body) doc.body.classList.toggle('has-topbar', on);
  }

  function paint(s) {
    if (!root) return;
    var state = 'idle';
    if (s.burning) state = s.paused ? 'paused' : 'burning';
    else if (s.done) state = 'done';
    root.setAttribute('data-state', state);
    root.style.setProperty('--p', s.duration > 0 ? String(s.ratio.toFixed(4)) : '0');

    var label = '香炉';
    if (state === 'burning') { elTime.textContent = SY.burn.fmt(s.remain); label = '香炉：香在烧，剩余 ' + elTime.textContent + '，点按去上香页'; }
    else if (state === 'paused') { elTime.textContent = '暂停'; label = '香炉：香暂停中，剩余 ' + SY.burn.fmt(s.remain) + '，点按去上香页'; }
    else if (state === 'done') { elTime.textContent = '已尽'; label = '香炉：香已燃尽，点按再去上一炷'; }
    else { elTime.textContent = '静'; label = '香炉：暂时没有香，点按去上香页'; }
    root.setAttribute('aria-label', label);
    root.setAttribute('title', label);
    if (elEmber) elEmber.style.opacity = state === 'burning' ? '1' : (state === 'paused' ? '0.55' : '0');
  }

  function goIncense() {
    if (SY.app && SY.app.go) SY.app.go('#/incense');
  }

  function build() {
    if (!doc.body) return;
    var old = doc.getElementById(HOST_ID);
    if (old && old.parentNode) old.parentNode.removeChild(old);
    root = doc.createElement('div');
    root.id = HOST_ID;
    root.className = 'mini-censer';
    root.setAttribute('role', 'button');
    root.setAttribute('tabindex', '0');
    root.setAttribute('data-state', 'idle');
    root.innerHTML = html();
    doc.body.appendChild(root);
    elStick = root.querySelector('.mc-stick');
    elTime = root.querySelector('#mcTime');
    elEmber = root.querySelector('.mc-ember');
    if (doc.body) doc.body.classList.add('has-mini');

    root.addEventListener('click', goIncense);
    root.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar') {
        e.preventDefault();
        goIncense();
      }
    });
  }

  function watchTopbar() {
    var bar = doc.getElementById('topbar');
    if (!bar || typeof global.MutationObserver !== 'function') return;
    if (observer) observer.disconnect();
    observer = new global.MutationObserver(syncOffset);
    observer.observe(bar, { attributes: true, attributeFilter: ['hidden', 'class'] });
  }

  function init() {
    if (!SY || !SY.burn) return;
    build();
    watchTopbar();
    syncOffset();
    /* 转屏 / 缩放后顶栏高度会变，重新量一次 */
    if (global.addEventListener) global.addEventListener('resize', syncOffset);
    if (off) off();
    off = SY.burn.on(paint);
  }

  /* 降低动效切换后重建烟柱数量 */
  function refreshDensity() {
    if (!root) return;
    var reduce = SY.burn.reduceOn();
    if (reduce === reduceNow) return;
    reduceNow = reduce;
    var box = root.querySelector('.mc-smoke');
    if (box) box.innerHTML = smokeHtml(reduce ? SMOKE_REDUCE : SMOKE_NORMAL);
  }

  SY.miniCenser = {
    init: init,
    syncOffset: syncOffset,
    refreshDensity: refreshDensity,
    el: function () { return root; }
  };
})(window);
