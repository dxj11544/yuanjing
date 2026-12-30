/* pages/about.js —— 关于与声明：定位、免责、模拟披露、音乐许可、版本 */
(function (global) {
  'use strict';
  var SY = global.SY;
  var C = SY.COPY;
  var U = SY.ui;

  var host = null;

  var AUTHOR = 'Kevin MacLeod (incompetech.com)';
  var LICENSE_URL = 'https://creativecommons.org/licenses/by/4.0/';
  var LICENSE_NAME = 'Creative Commons Attribution 4.0 International License';
  var CHANGE_NOTE = '本站将音频转码压缩以减小体积，并调整播放音量与循环方式，未改变曲目内容。';

  function block(title, paras) {
    var body = paras.map(function (p) {
      return '<p class="t-sm muted mt-3">' + U.esc(p) + '</p>';
    }).join('');
    return '<div class="about-block card mt-3"><div class="h3">' + U.esc(title) + '</div>' +
      body + '</div>';
  }

  function musicHtml() {
    var list = SY.TRACKS.map(function (t) {
      return '<li class="about-item t-sm muted mt-3">· ' + U.esc(t.name) +
        '（' + U.esc(t.file) + '）— ' + U.esc(AUTHOR) + '</li>';
    }).join('');
    return '<div class="about-block card mt-3"><div class="h3">音乐版权</div>' +
      '<p class="t-sm muted mt-3">' + U.esc(C.m_license) + '</p>' +
      '<ul class="about-list">' + list + '</ul>' +
      '<p class="t-sm muted mt-3">' + U.esc(LICENSE_NAME) +
      ' <a class="t-sm" href="' + LICENSE_URL + '" target="_blank" rel="noopener">' +
      U.esc(LICENSE_URL) + '</a></p>' +
      '<p class="t-sm muted mt-3">' + U.esc(CHANGE_NOTE) + '</p></div>';
  }

  function verHtml() {
    return '<p class="ver t-xs muted center mt-3">' + U.esc(SY.version) +
      ' · schema ' + U.esc(String(SY.schemaVersion)) + '</p>';
  }

  function paint() {
    if (!host) return;
    host.innerHTML = '<div class="section">' +
      block('愿静', [C.aboutFirst]) +
      block('免责与声明', [C.footer]) +
      block('关于本地模拟', [C.m_room, C.m_rank, C.m_asset, C.m_temple]) +
      block('使用建议', [C.m_age]) +
      musicHtml() + verHtml() +
      '</div>';
  }

  SY.pages.about = {
    mount: function (el) {
      host = el;
      paint();
    },
    unmount: function () {
      host = null;
    }
  };
})(window);
