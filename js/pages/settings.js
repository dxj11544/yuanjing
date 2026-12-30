/* pages/settings.js —— 设置：声音、外观、数据 */
(function (global) {
  'use strict';
  var SY = global.SY;
  var C = SY.COPY;
  var U = SY.ui;
  var store = SY.store;

  var host = null;

  /* 音频实测时长，来源：规格书 5.8.3 音频清单 */
  var DURATION = { incense: '3:28', meditation: '3:32', 'meditation-2': '4:09', serene: '0:37' };

  function settings() { return store.get('settings'); }

  function save(patch) {
    var s = settings();
    Object.keys(patch).forEach(function (k) { s[k] = patch[k]; });
    store.set('settings', s);
    return s;
  }

  function trackRow(t) {
    var cur = settings();
    var on = cur.musicOn && cur.trackId === t.id;
    return '<button type="button" class="opt-row" data-track="' + U.esc(t.id) + '">' +
      '<span class="opt-label">' + U.esc(t.name) + '</span>' +
      '<span class="row">' +
      '<span class="t-xs muted">' + U.esc(DURATION[t.id] || '') + '</span>' +
      (on ? U.icon('check') : '') +
      '</span></button>';
  }

  function muteRow() {
    var cur = settings();
    var on = !cur.musicOn;
    return '<button type="button" class="opt-row" data-mute="1">' +
      '<span class="opt-label">' + U.esc(C.musicMute) + '</span>' +
      '<span class="row">' + (on ? U.icon('check') : '') + '</span></button>';
  }

  function musicHtml() {
    return '<div class="card mt-3">' + muteRow() + SY.TRACKS.map(trackRow).join('') + '</div>';
  }

  function switchRow(label, desc, key, val) {
    return '<div class="opt-row">' +
      '<div><div class="opt-label">' + U.esc(label) + '</div>' +
      (desc ? '<div class="opt-desc">' + U.esc(desc) + '</div>' : '') + '</div>' +
      '<button type="button" class="switch" role="switch" data-toggle="' + key + '"' +
      ' aria-checked="' + (val ? 'true' : 'false') + '" aria-label="' + U.esc(label) + '"></button>' +
      '</div>';
  }

  function sfxHtml() {
    return '<div class="card mt-3">' + switchRow('音效', '', 'sfxOn', !!settings().sfxOn) + '</div>';
  }

  function themeHtml() {
    var cur = settings().theme;
    var opts = [
      { id: 'system', label: C.themeSys },
      { id: 'light', label: C.themeLight },
      { id: 'dark', label: C.themeDark }
    ];
    var pills = opts.map(function (o) {
      return '<button type="button" class="pill' + (cur === o.id ? ' is-active' : '') + '"' +
        ' data-theme="' + o.id + '">' + U.esc(o.label) + '</button>';
    }).join('');
    return '<div class="card mt-3"><div class="opt-label">主题</div>' +
      '<div class="pills mt-3">' + pills + '</div></div>';
  }

  function skinHtml() {
    var cur = settings();
    var items = SY.SKINS.map(function (s) {
      var owned = cur.ownedSkins.indexOf(s.id) >= 0;
      var active = cur.skin === s.id;
      var cost = owned ? C.skinOwned : (s.cost + ' 积分');
      return '<button type="button" class="skin-item' + (active ? ' is-active' : '') + '"' +
        ' data-skin="' + U.esc(s.id) + '">' +
        '<span class="skin-preview ' + U.esc(s.id) + '"></span>' +
        '<span class="skin-name">' + U.esc(s.name) + '</span>' +
        '<span class="skin-cost">' + U.esc(cost) + '</span></button>';
    }).join('');
    return '<div class="card mt-3"><div class="opt-label">愿签纸皮肤</div>' +
      '<div class="skin-grid mt-3">' + items + '</div></div>';
  }

  function motionHtml() {
    return '<div class="card mt-3">' +
      switchRow('降低动效', '', 'reduceMotion', !!settings().reduceMotion) + '</div>';
  }

  function dataHtml() {
    var mem = store.isMemMode && store.isMemMode();
    var tip = mem ? '<p class="t-xs muted mt-3">' + U.esc(C.e_store) + '</p>' : '';
    return '<div class="card mt-3">' +
      '<button type="button" class="btn btn-2 btn-block" data-act="export">' +
      U.esc(C.exportBtn) + '</button>' +
      '<p class="t-xs muted mt-2">导出文件包含你的全部心愿与记录，请妥善保管，不要随意分享。</p>' +
      '<button type="button" class="btn btn-2 btn-block mt-3" data-act="import">' +
      U.esc(C.importBtn) + '</button>' +
      '<input type="file" id="importFile" accept="application/json,.json" hidden>' +
      '<p class="t-xs muted mt-2">导入会覆盖本机现有记录。支持愿静与原完整版的导出文件。</p>' +
      '<button type="button" class="btn btn-3 btn-block mt-3" data-act="clear">' +
      U.esc(C.clearTitle) + '</button>' + tip + '</div>';
  }

  function verHtml() {
    return '<p class="t-xs muted center mt-3">' + SY.version + ' · schema ' + SY.schemaVersion + '</p>';
  }

  function paint() {
    if (!host) return;
    host.innerHTML = '<div class="section">' +
      '<div class="section-head"><span class="opt-label">背景音乐</span></div>' + musicHtml() +
      '<div class="section-head mt-3"><span class="opt-label">声音</span></div>' + sfxHtml() +
      '<div class="section-head mt-3"><span class="opt-label">外观</span></div>' +
      themeHtml() + skinHtml() + motionHtml() +
      '<div class="section-head mt-3"><span class="opt-label">数据</span></div>' + dataHtml() +
      verHtml() + '</div>';
  }

  function pickTrack(id) {
    var s = settings();
    if (!s.musicOn) SY.audio.setMusicOn(true);
    SY.audio.setTrack(id);
    paint();
  }

  function pickMute() {
    SY.audio.setMusicOn(false);
    paint();
  }

  function pickTheme(id) {
    save({ theme: id });
    U.applyTheme(id);
    paint();
  }

  function pickSkin(id) {
    var s = settings();
    if (s.ownedSkins.indexOf(id) >= 0) {
      save({ skin: id });
      paint();
      return;
    }
    var def = null;
    SY.SKINS.forEach(function (x) { if (x.id === id) def = x; });
    if (!def) return;
    var cost = def.cost || 0;
    U.sheet({
      title: def.name,
      body: '消耗 ' + cost + ' 积分后即可使用。',
      ok: '兑换',
      cancel: '再想想',
      onOk: function () {
        var ok = SY.domain.points.spend('skin', cost, 'skin:' + id);
        if (ok) {
          var cur = settings();
          if (cur.ownedSkins.indexOf(id) < 0) cur.ownedSkins.push(id);
          cur.skin = id;
          store.set('settings', cur);
          paint();
          return;
        }
        var bal = SY.domain.points.balance();
        U.toast(C.e_pointsLow.replace('{N}', String(Math.max(0, cost - bal))));
      }
    });
  }

  function toggle(key) {
    var next = !settings()[key];
    var patch = {};
    patch[key] = next;
    save(patch);
    if (key === 'reduceMotion') U.applyReduceMotion(next);
    paint();
  }

  function doExport() {
    var data = store.exportAll();
    var text = JSON.stringify(data, null, 2);
    var d = new Date();
    var p2 = function (n) { return n < 10 ? '0' + n : String(n); };
    var name = '愿静-记录-' + d.getFullYear() + p2(d.getMonth() + 1) + p2(d.getDate()) + '.json';
    var blob = new global.Blob([text], { type: 'application/json' });
    var url = global.URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    global.setTimeout(function () { global.URL.revokeObjectURL(url); }, 1000);
  }

  function doImport() {
    var input = host && host.querySelector('#importFile');
    if (!input) return;
    input.value = '';
    input.onchange = function () {
      var file = input.files && input.files[0];
      if (!file) return;
      var reader = new global.FileReader();
      reader.onload = function () {
        var r = store.importAll(String(reader.result || ''));
        if (r && r.ok) {
          U.toast('导入成功，已恢复 ' + r.count + ' 类记录。');
          if (SY.app && SY.app.afterAction) SY.app.afterAction();
          paint();
        } else {
          var msg = {
            json: '这个文件不是合法的 JSON，无法导入。',
            structure: '文件结构不对，请选择愿静导出的记录文件。',
            app: '这不是愿静（或原完整版）的导出文件。',
            schema: '数据版本较新，请先更新页面再导入。',
            empty: '文件里没有可恢复的记录。'
          }[(r && r.reason) || 'structure'];
          U.toast(msg);
        }
      };
      reader.onerror = function () { U.toast('读取文件失败，请重试。'); };
      reader.readAsText(file);
    };
    input.click();
  }

  function doClear() {
    U.sheet({
      title: C.clearTitle,
      body: C.clearBody,
      ok: C.clearOk,
      cancel: C.clearCancel,
      onOk: function () {
        store.clearAll();
        SY.app.go('#/home');
      }
    });
  }

  function onClick(e) {
    var t = e.target.closest('[data-track],[data-mute],[data-theme],[data-skin],[data-toggle],[data-act]');
    if (!t) return;
    if (t.hasAttribute('data-mute')) { pickMute(); return; }
    if (t.hasAttribute('data-track')) { pickTrack(t.getAttribute('data-track')); return; }
    if (t.hasAttribute('data-theme')) { pickTheme(t.getAttribute('data-theme')); return; }
    if (t.hasAttribute('data-skin')) { pickSkin(t.getAttribute('data-skin')); return; }
    if (t.hasAttribute('data-toggle')) { toggle(t.getAttribute('data-toggle')); return; }
    var act = t.getAttribute('data-act');
    if (act === 'export') doExport();
    else if (act === 'import') doImport();
    else if (act === 'clear') doClear();
  }

  SY.pages.settings = {
    mount: function (el) {
      host = el;
      paint();
      host.addEventListener('click', onClick);
    },
    unmount: function () {
      if (!host) return;
      host.removeEventListener('click', onClick);
      host = null;
    }
  };
})(window);
