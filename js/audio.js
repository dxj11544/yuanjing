/* audio.js —— 全站单例背景音乐与合成音效（用户手势触发，失败静默降级） */
(function (global) {
  'use strict';
  var SY = global.SY;
  var el = null;
  var currentId = '';
  var fadeTimer = 0;
  var ctx = null;

  function audioEl() {
    if (el) return el;
    el = document.getElementById('bgAudio');
    return el;
  }

  function trackById(id) {
    var found = null;
    SY.TRACKS.forEach(function (t) { if (t.id === id) found = t; });
    return found;
  }

  function settings() { return SY.store.get('settings'); }

  function fadeTo(target, ms, done) {
    var a = audioEl();
    if (!a) { if (done) done(); return; }
    if (fadeTimer) { cancelAnimationFrame(fadeTimer); fadeTimer = 0; }
    var reduce = document.documentElement.getAttribute('data-reduce') === '1';
    if (reduce || !ms) {
      try { a.volume = Math.max(0, Math.min(1, target)); } catch (e) { }
      if (done) done();
      return;
    }
    var from = a.volume;
    var start = performance.now();
    function step(now) {
      var p = Math.min(1, (now - start) / ms);
      try { a.volume = Math.max(0, Math.min(1, from + (target - from) * p)); } catch (e) { }
      if (p < 1) fadeTimer = requestAnimationFrame(step);
      else { fadeTimer = 0; if (done) done(); }
    }
    fadeTimer = requestAnimationFrame(step);
  }

  function play(trackId) {
    var a = audioEl();
    if (!a) return false;
    var s = settings();
    var id = trackId || s.trackId || 'incense';
    var t = trackById(id);
    if (!t) return false;
    try {
      if (currentId !== id || !a.src) {
        a.src = t.file;
        a.loop = true;
        currentId = id;
        a.volume = 0;
      }
      a.volume = 0;
      var p = a.play();
      if (p && p.catch) {
        p.catch(function () {
          /* 自动播放被拒或文件缺失：静默降级 */
          if (SY.ui && SY.ui.bar) SY.ui.bar(SY.COPY.e_audio, 3000);
        });
      }
      fadeTo(s.volume, 400);
      return true;
    } catch (e) {
      if (SY.ui && SY.ui.bar) SY.ui.bar(SY.COPY.e_audio, 3000);
      return false;
    }
  }

  function stop(instant) {
    var a = audioEl();
    if (!a) return;
    if (instant) {
      try { a.pause(); a.volume = 0; } catch (e) { }
      return;
    }
    fadeTo(0, 400, function () {
      try { a.pause(); } catch (e) { }
    });
  }

  function setTrack(trackId) {
    var s = settings();
    s.trackId = trackId;
    SY.store.set('settings', s);
    if (s.musicOn) play(trackId);
  }

  function setVolume(v) {
    var s = settings();
    s.volume = Math.max(0, Math.min(1, v));
    SY.store.set('settings', s);
    var a = audioEl();
    if (a && s.musicOn) fadeTo(s.volume, 120);
  }

  function setMusicOn(on) {
    var s = settings();
    s.musicOn = !!on;
    SY.store.set('settings', s);
    if (on) play(s.trackId);
    else stop();
    /* 广播一次，顶栏音乐开关与静坐页曲目面板据此同步同一状态 */
    try {
      document.dispatchEvent(new CustomEvent('sy:music', { detail: { on: s.musicOn } }));
    } catch (e) { }
    return s.musicOn;
  }

  function isPlaying() {
    var a = audioEl();
    return !!(a && !a.paused && !a.ended);
  }

  /* 合成音效：不依赖外部素材 */
  function ensureCtx() {
    if (ctx) return ctx;
    var AC = global.AudioContext || global.webkitAudioContext;
    if (!AC) return null;
    try { ctx = new AC(); } catch (e) { ctx = null; }
    return ctx;
  }

  /* 木鱼：木质闷响，纯合成，不依赖任何音频文件 */
  function woodFish() {
    var s = settings();
    if (!s.sfxOn) return;
    var ac = ensureCtx();
    if (!ac) return;
    if (ac.state === 'suspended' && ac.resume) { try { ac.resume(); } catch (e) { } }
    var t0 = ac.currentTime;
    var osc = ac.createOscillator();
    var gain = ac.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(440, t0);
    osc.frequency.exponentialRampToValueAtTime(172, t0 + 0.13);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(0.30, t0 + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.20);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + 0.22);
    var len = Math.max(1, Math.floor(ac.sampleRate * 0.05));
    var buf = ac.createBuffer(1, len, ac.sampleRate);
    var data = buf.getChannelData(0);
    for (var i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
    var src = ac.createBufferSource();
    var bp = ac.createBiquadFilter();
    var bg = ac.createGain();
    src.buffer = buf;
    bp.type = 'bandpass';
    bp.frequency.value = 920;
    bp.Q.value = 0.9;
    bg.gain.value = 0.12;
    src.connect(bp); bp.connect(bg); bg.connect(ac.destination);
    src.start(t0);
  }

  function sfx(type) {
    if (type === 'woodfish') { woodFish(); return; }
    var s = settings();
    if (!s.sfxOn) return;
    if (document.documentElement.getAttribute('data-reduce') === '1') return;
    var ac = ensureCtx();
    if (!ac) return;
    if (ac.state === 'suspended' && ac.resume) { try { ac.resume(); } catch (e) { } }
    var t0 = ac.currentTime;
    var osc = ac.createOscillator();
    var gain = ac.createGain();
    var freq = 660, dur = 0.18, peak = 0.06;
    if (type === 'wood') { freq = 320; dur = 0.12; peak = 0.08; }
    else if (type === 'bell') { freq = 880; dur = 0.9; peak = 0.05; }
    else if (type === 'tap') { freq = 520; dur = 0.09; peak = 0.05; }
    osc.type = type === 'bell' ? 'sine' : 'triangle';
    osc.frequency.setValueAtTime(freq, t0);
    if (type === 'bell') osc.frequency.exponentialRampToValueAtTime(freq * 0.98, t0 + dur);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(peak, t0 + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain); gain.connect(ac.destination);
    osc.start(t0); osc.stop(t0 + dur + 0.02);
  }

  /* 静坐开始：用户点击本身即手势，直接把音乐放起来 */
  function playForSit(trackId) {
    var s = settings();
    if (!s.musicOn) {
      s.musicOn = true;
      SY.store.set('settings', s);
      /* 静坐自动起音乐同样要同步顶栏开关 */
      try {
        document.dispatchEvent(new CustomEvent('sy:music', { detail: { on: true } }));
      } catch (e) { }
    }
    return play(trackId || s.trackId);
  }

  function tracks() { return SY.TRACKS.slice(0); }

  function currentTrack() { return trackById(currentId || settings().trackId); }

  function init() {
    var a = audioEl();
    if (!a) return;
    a.addEventListener('error', function () {
      if (SY.ui && SY.ui.bar) SY.ui.bar(SY.COPY.e_audio, 3000);
    });
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) { if (isPlaying()) stop(true); }
    });
  }

  SY.audio = {
    init: init, play: play, stop: stop, isPlaying: isPlaying,
    setTrack: setTrack, setVolume: setVolume, setMusicOn: setMusicOn,
    sfx: sfx, currentTrack: currentTrack, playForSit: playForSit, tracks: tracks
  };
})(window);
