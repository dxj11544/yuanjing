/* js/buddha.js —— 背景选择：四尊内置 SVG 佛像 + 自定义背景（本地图片）、选择持久化、上香页底图与选择面板 */
(function (global) {
  'use strict';
  var SY = global.SY;
  var U = SY.ui;

  var KEY = 'buddha';
  var DEFAULT_ID = 'shakyamuni';

  var LIST = [
    { id: 'shakyamuni', name: '释迦牟尼佛', halo: '圆光背相', note: '结跏趺坐 · 触地印' },
    { id: 'amitabha', name: '阿弥陀佛', halo: '三重光轮', note: '禅定印 · 托莲台' },
    { id: 'guanyin', name: '观音菩萨', halo: '舟形背光', note: '宝冠 · 净瓶杨柳' },
    { id: 'ksitigarbha', name: '地藏菩萨', halo: '火焰背光', note: '比丘相 · 锡杖宝珠' }
  ];

  var PALETTE = {
    shakyamuni: ['#CE9464', '#AA7444', '#7C5130'],
    amitabha: ['#D3A96D', '#AE8250', '#7C5A34'],
    guanyin: ['#F0E6D8', '#DCC9B0', '#C0AA8D'],
    ksitigarbha: ['#BBA98E', '#94836B', '#6C5E4C']
  };

  var uid = 0;
  var listeners = [];

  function find(bid) {
    for (var i = 0; i < LIST.length; i++) if (LIST[i].id === bid) return LIST[i];
    var cus = readStore();
    for (var j = 0; j < cus.length; j++) if (cus[j].id === bid) return asItem(cus[j]);
    return null;
  }

  function id() {
    var rec = SY.store.get(KEY) || {};
    return find(rec.id) ? rec.id : DEFAULT_ID;
  }

  function current() {
    return find(id()) || LIST[0];
  }

  function set(next) {
    var b = find(next);
    if (!b) return false;
    if (b.id === id()) return true;
    SY.store.set(KEY, { id: b.id, changedAt: Date.now() });
    emit(b.id);
    return true;
  }

  /* 通知所有挂载中的页面：首页背景区与上香页底图据此同步 */
  function emit(bid) {
    listeners.forEach(function (fn) {
      try { fn(bid); } catch (e) { }
    });
  }

  function on(fn) {
    if (typeof fn === 'function' && listeners.indexOf(fn) < 0) listeners.push(fn);
  }

  function off(fn) {
    var i = listeners.indexOf(fn);
    if (i >= 0) listeners.splice(i, 1);
  }

  function g(name, s) { return 'url(#' + name + s + ')'; }

  function defs(b, s) {
    var robe = PALETTE[b.id] || PALETTE[DEFAULT_ID];
    return '<defs>' +
      '<radialGradient id="bdHalo' + s + '" cx="50%" cy="32%" r="60%">' +
      '<stop offset="0" stop-color="#FFF7E6" stop-opacity=".96"/>' +
      '<stop offset=".52" stop-color="#FFE5BC" stop-opacity=".48"/>' +
      '<stop offset="1" stop-color="#FFE5BC" stop-opacity="0"/>' +
      '</radialGradient>' +
      '<linearGradient id="bdSkin' + s + '" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0" stop-color="#F8E4C9"/><stop offset="1" stop-color="#D8B48D"/>' +
      '</linearGradient>' +
      '<linearGradient id="bdRobe' + s + '" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0" stop-color="' + robe[0] + '"/>' +
      '<stop offset=".56" stop-color="' + robe[1] + '"/>' +
      '<stop offset="1" stop-color="' + robe[2] + '"/>' +
      '</linearGradient>' +
      '<linearGradient id="bdLotus' + s + '" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0" stop-color="#EBD6B8"/><stop offset="1" stop-color="#C6A780"/>' +
      '</linearGradient>' +
      '<radialGradient id="bdGem' + s + '" cx="42%" cy="36%" r="60%">' +
      '<stop offset="0" stop-color="#FFFFFF"/><stop offset=".5" stop-color="#F5D9A4"/>' +
      '<stop offset="1" stop-color="#D9A85F"/>' +
      '</radialGradient>' +
      '</defs>';
  }

  function lotus(s, spread) {
    var k = spread || 1;
    return '<ellipse cx="120" cy="' + (289) + '" rx="' + (88 * k) + '" ry="11" fill="' + g('bdLotus', s) + '" opacity=".38"/>' +
      '<ellipse cx="120" cy="' + (279) + '" rx="' + (72 * k) + '" ry="11" fill="' + g('bdLotus', s) + '" opacity=".6"/>' +
      '<ellipse cx="120" cy="' + (269) + '" rx="' + (54 * k) + '" ry="9" fill="' + g('bdLotus', s) + '" opacity=".82"/>';
  }

  function face(s) {
    return '<ellipse cx="120" cy="112" rx="25" ry="27" fill="' + g('bdSkin', s) + '"/>' +
      '<ellipse cx="94" cy="116" rx="5" ry="11" fill="' + g('bdSkin', s) + '" opacity=".92"/>' +
      '<ellipse cx="146" cy="116" rx="5" ry="11" fill="' + g('bdSkin', s) + '" opacity=".92"/>' +
      '<path d="M110 113q4 3 8 0M122 113q4 3 8 0" fill="none" stroke="#8A6A4E" stroke-width="1.5" stroke-linecap="round" opacity=".8"/>' +
      '<circle cx="120" cy="104" r="1.6" fill="#C8452F" opacity=".62"/>' +
      '<path d="M114 126q6 4 12 0" fill="none" stroke="#A2795A" stroke-width="1.4" stroke-linecap="round" opacity=".75"/>';
  }

  function bodyShakyamuni(s) {
    return '<circle cx="120" cy="106" r="94" fill="' + g('bdHalo', s) + '"/>' +
      '<circle cx="120" cy="106" r="72" fill="none" stroke="#D9A96F" stroke-width="1.2" opacity=".45"/>' +
      '<circle cx="120" cy="106" r="60" fill="none" stroke="#D9A96F" stroke-width=".8" opacity=".28"/>' +
      lotus(s, 1) +
      '<path d="M56 245c16-14 38-21 64-21s48 7 64 21c7 8 0 16-13 19-30 7-72 7-102 0-13-3-20-11-13-19z" fill="' + g('bdRobe', s) + '"/>' +
      '<path d="M120 146c-24 0-42 12-49 31-5 13-6 28-3 43 12 5 24 7 35 7h34c11 0 23-2 35-7 3-15 2-30-3-43-7-19-25-31-49-31z" fill="' + g('bdRobe', s) + '"/>' +
      '<path d="M98 172c10 20 13 40 12 60" fill="none" stroke="rgba(255,246,232,.42)" stroke-width="1.6"/>' +
      '<path d="M144 176c-8 18-10 38-8 56" fill="none" stroke="rgba(255,246,232,.3)" stroke-width="1.4"/>' +
      '<path d="M120 148c-8 0-14 4-14 12 0 10 6 16 14 16s14-6 14-16c0-8-6-12-14-12z" fill="' + g('bdSkin', s) + '" opacity=".5"/>' +
      face(s) +
      '<path d="M120 79c-9 0-16 6-16 13 0 5 7 8 16 8s16-3 16-8c0-7-7-13-16-13z" fill="#9A7752" opacity=".9"/>' +
      '<ellipse cx="99" cy="236" rx="16" ry="7" fill="' + g('bdSkin', s) + '"/>' +
      '<path d="M158 196c7 12 9 27 7 41" fill="none" stroke="' + g('bdSkin', s) + '" stroke-width="11" stroke-linecap="round"/>' +
      '<ellipse cx="166" cy="243" rx="9" ry="6" fill="' + g('bdSkin', s) + '"/>';
  }

  function bodyAmitabha(s) {
    return '<circle cx="120" cy="104" r="97" fill="' + g('bdHalo', s) + '"/>' +
      '<circle cx="120" cy="104" r="86" fill="none" stroke="#D9A96F" stroke-width="1.3" opacity=".5"/>' +
      '<circle cx="120" cy="104" r="74" fill="none" stroke="#D9A96F" stroke-width="1" opacity=".34" stroke-dasharray="3 6"/>' +
      '<circle cx="120" cy="104" r="62" fill="none" stroke="#D9A96F" stroke-width=".8" opacity=".24"/>' +
      '<path d="M62 272h116v9a4 4 0 0 1-4 4H66a4 4 0 0 1-4-4z" fill="' + g('bdLotus', s) + '"/>' +
      '<rect x="72" y="261" width="96" height="11" rx="3" fill="' + g('bdLotus', s) + '" opacity=".85"/>' +
      '<path d="M60 246c16-15 38-22 60-22s44 7 60 22c6 7 0 15-12 18-28 7-68 7-96 0-12-3-18-11-12-18z" fill="' + g('bdRobe', s) + '"/>' +
      '<path d="M120 144c-25 0-44 13-51 33-5 13-6 28-3 42 13 5 25 7 36 7h36c11 0 23-2 36-7 3-14 2-29-3-42-7-20-26-33-51-33z" fill="' + g('bdRobe', s) + '"/>' +
      '<path d="M92 168c14 10 22 24 26 42" fill="none" stroke="rgba(255,246,232,.42)" stroke-width="1.6"/>' +
      '<path d="M148 168c-14 10-22 24-26 42" fill="none" stroke="rgba(255,246,232,.42)" stroke-width="1.6"/>' +
      '<path d="M120 150c-9 0-15 5-15 13 0 10 7 16 15 16s15-6 15-16c0-8-6-13-15-13z" fill="' + g('bdSkin', s) + '" opacity=".5"/>' +
      face(s) +
      '<path d="M120 78c-9 0-16 7-16 14 0 5 7 9 16 9s16-4 16-9c0-7-7-14-16-14z" fill="#9A7752" opacity=".9"/>' +
      '<path d="M94 226c8-6 17-9 26-9s18 3 26 9c3 3 3 7 0 10-8 5-17 8-26 8s-18-3-26-8c-3-3-3-7 0-10z" fill="' + g('bdSkin', s) + '"/>' +
      '<path d="M120 205c-8 4-13 10-13 16 0 5 6 8 13 8s13-3 13-8c0-6-5-12-13-16z" fill="#F6E2C6" opacity=".95"/>' +
      '<path d="M120 203v-9" fill="none" stroke="#C9A470" stroke-width="2" stroke-linecap="round"/>';
  }

  function bodyGuanyin(s) {
    return '<path d="M120 12c31 27 49 61 49 97 0 31-21 49-49 49s-49-18-49-49c0-36 18-70 49-97z" fill="' + g('bdHalo', s) + '"/>' +
      '<path d="M120 22c26 24 41 55 41 87 0 26-18 41-41 41s-41-15-41-41c0-32 15-63 41-87z" fill="none" stroke="#D9A96F" stroke-width="1.1" opacity=".42"/>' +
      lotus(s, 1) +
      '<path d="M58 246c16-15 38-22 62-22s46 7 62 22c6 7 0 15-12 18-29 7-71 7-100 0-12-3-18-11-12-18z" fill="' + g('bdRobe', s) + '"/>' +
      '<path d="M120 146c-24 0-42 13-49 32-5 13-6 27-3 41 12 5 24 7 35 7h34c11 0 23-2 35-7 3-14 2-28-3-41-7-19-25-32-49-32z" fill="' + g('bdRobe', s) + '"/>' +
      '<path d="M84 172c-13 19-17 39-11 57" fill="none" stroke="rgba(255,250,240,.7)" stroke-width="5" stroke-linecap="round"/>' +
      '<path d="M156 172c13 19 17 39 11 57" fill="none" stroke="rgba(255,250,240,.7)" stroke-width="5" stroke-linecap="round"/>' +
      '<path d="M120 150c-8 0-14 5-14 12 0 10 6 15 14 15s14-5 14-15c0-7-6-12-14-12z" fill="' + g('bdSkin', s) + '" opacity=".5"/>' +
      face(s) +
      '<path d="M103 92c3-11 9-16 17-16s14 5 17 16c-5 4-11 6-17 6s-12-2-17-6z" fill="#D6AC6B"/>' +
      '<circle cx="120" cy="85" r="3.2" fill="#FFF4DC"/>' +
      '<ellipse cx="99" cy="222" rx="15" ry="7" fill="' + g('bdSkin', s) + '"/>' +
      '<path d="M70 200h9v6l7 7v13a6 6 0 0 1-6 6H73a6 6 0 0 1-6-6v-13l7-7z" fill="#CFDFDA" stroke="#9FB8B2" stroke-width="1"/>' +
      '<path d="M172 214c-9-6-13-16-12-28" fill="none" stroke="#8FAF8B" stroke-width="2.2" stroke-linecap="round"/>' +
      '<ellipse cx="163" cy="184" rx="6" ry="2.6" fill="#8FAF8B" transform="rotate(-28 163 184)"/>' +
      '<ellipse cx="168" cy="194" rx="6" ry="2.6" fill="#8FAF8B" transform="rotate(-16 168 194)"/>' +
      '<ellipse cx="169" cy="206" rx="5.4" ry="2.4" fill="#8FAF8B" transform="rotate(-4 169 206)"/>';
  }

  function bodyKsitigarbha(s) {
    return '<path d="M120 16c11 17 27 25 31 49 3 17-2 31-12 41-6 6-12 8-19 8s-13-2-19-8c-10-10-15-24-12-41 4-24 20-32 31-49z" fill="' + g('bdHalo', s) + '"/>' +
      '<circle cx="120" cy="108" r="70" fill="none" stroke="#D9A96F" stroke-width="1.1" opacity=".34"/>' +
      '<path d="M120 20c8 14 20 22 23 40" fill="none" stroke="#E8B473" stroke-width="1.4" opacity=".45"/>' +
      '<path d="M120 20c-8 14-20 22-23 40" fill="none" stroke="#E8B473" stroke-width="1.4" opacity=".45"/>' +
      lotus(s, 1.04) +
      '<path d="M58 246c16-15 38-22 62-22s46 7 62 22c6 7 0 15-12 18-29 7-71 7-100 0-12-3-18-11-12-18z" fill="' + g('bdRobe', s) + '"/>' +
      '<path d="M120 148c-24 0-42 12-49 31-5 13-6 28-3 42 12 5 24 7 35 7h34c11 0 23-2 35-7 3-14 2-29-3-42-7-19-25-31-49-31z" fill="' + g('bdRobe', s) + '"/>' +
      '<path d="M84 164c18 12 27 34 27 62" fill="none" stroke="rgba(255,252,244,.5)" stroke-width="2"/>' +
      '<path d="M150 168c-8 20-9 40-6 56" fill="none" stroke="rgba(255,252,244,.32)" stroke-width="1.6"/>' +
      face(s) +
      '<path d="M95 108c4-13 14-19 25-19s21 6 25 19c-6-4-15-6-25-6s-19 2-25 6z" fill="#8B6A4C" opacity=".22"/>' +
      '<path d="M176 148v104" fill="none" stroke="#A2805A" stroke-width="3" stroke-linecap="round"/>' +
      '<circle cx="176" cy="142" r="7" fill="none" stroke="#C7A16B" stroke-width="2"/>' +
      '<ellipse cx="176" cy="152" rx="4" ry="2" fill="none" stroke="#C7A16B" stroke-width="1.4"/>' +
      '<ellipse cx="176" cy="158" rx="4" ry="2" fill="none" stroke="#C7A16B" stroke-width="1.4"/>' +
      '<ellipse cx="96" cy="228" rx="15" ry="7" fill="' + g('bdSkin', s) + '"/>' +
      '<circle cx="86" cy="206" r="10" fill="' + g('bdGem', s) + '"/>' +
      '<circle cx="86" cy="206" r="14" fill="none" stroke="#E9C489" stroke-width="1" opacity=".7"/>';
  }

  var BODIES = {
    shakyamuni: bodyShakyamuni,
    amitabha: bodyAmitabha,
    guanyin: bodyGuanyin,
    ksitigarbha: bodyKsitigarbha
  };

  function svg(bid, cls) {
    var b = find(bid) || LIST[0];
    var s = '-' + b.id + '-' + (++uid);
    var body = (BODIES[b.id] || bodyShakyamuni)(s);
    return '<svg class="' + (cls || '') + '" viewBox="0 0 240 300" preserveAspectRatio="xMidYMax meet" ' +
      'aria-hidden="true" focusable="false">' + defs(b, s) + body + '</svg>';
  }

  /* 上香页背景图：白描佛像原图（本地资源，已压缩）；自定义背景使用本机存储的图片 */
  /* 全站已去掉背景（v4）：佛像统一走 SVG 绘制，不引用底图素材 */

  /* ---------- 自定义背景：本地图片、本地压缩、本机存储 ---------- */
  var OKEY = 'offering';
  var MAX_ITEMS = 6;                 /* 最多 6 个自定义背景 */
  var MAX_ONE = 160 * 1024;          /* 单张压缩后 dataURL 上限（字符数，约 160KB） */
  var MAX_TOTAL = 700 * 1024;        /* 自定义图片合计上限（字符数，约 700KB） */
  var MAX_FILE = 20 * 1024 * 1024;   /* 原始文件上限 20MB，超过直接提示 */
  var LIMIT_W = 720;                 /* 压缩目标：不超过 720×1080 */
  var LIMIT_H = 1080;
  var QUALITY = [0.72, 0.62, 0.52, 0.44];

  function kb(n) { return Math.max(1, Math.round((n || 0) / 1024)); }

  /* 兼容写法：不用 Element.closest，逐层向上比对选择器 */
  function closest(el, sel) {
    while (el && el.nodeType === 1) {
      var m = el.matches || el.msMatchesSelector || el.webkitMatchesSelector;
      if (m && m.call(el, sel)) return el;
      el = el.parentElement;
    }
    return null;
  }

  function readStore() {
    var rec = SY.store.get(OKEY) || {};
    return isArr(rec.items) ? rec.items : [];
  }

  function isArr(v) { return Object.prototype.toString.call(v) === '[object Array]'; }

  function usedBytes(list) {
    var n = 0;
    for (var i = 0; i < list.length; i++) n += (list[i].img || '').length;
    return n;
  }

  function capacity() {
    var list = readStore();
    return {
      count: list.length,
      max: MAX_ITEMS,
      used: usedBytes(list),
      total: MAX_TOTAL,
      one: MAX_ONE,
      room: Math.max(0, MAX_TOTAL - usedBytes(list))
    };
  }

  function save(list) {
    return SY.store.set(OKEY, { items: list, updatedAt: Date.now() }) !== false;
  }

  function newId() {
    return 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  }

  function cleanName(v) {
    return String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, 12);
  }

  function okImg(v) {
    return typeof v === 'string' && v.length >= 32 && v.length <= MAX_ONE &&
      v.indexOf('data:image/') === 0 && v.indexOf(';base64,') > 0;
  }

  function asItem(it) {
    return {
      id: it.id, name: it.name, custom: true, img: it.img,
      halo: '自定义背景', note: '自己的图片 · ' + kb(it.img.length) + 'KB'
    };
  }

  function customs() {
    return readStore().map(asItem);
  }

  function all() {
    return LIST.slice().concat(customs());
  }

  function addCustom(opt) {
    opt = opt || {};
    var name = cleanName(opt.name);
    var img = typeof opt.img === 'string' ? opt.img : '';
    if (!name) return { ok: false, code: 'no-name', cap: capacity() };
    if (!okImg(img)) return { ok: false, code: 'bad-img', cap: capacity() };
    var list = readStore();
    if (list.length >= MAX_ITEMS) return { ok: false, code: 'full', cap: capacity() };
    if (usedBytes(list) + img.length > MAX_TOTAL) return { ok: false, code: 'over-total', cap: capacity() };
    var it = { id: newId(), name: name, img: img, createdAt: Date.now(), updatedAt: Date.now() };
    var next = list.concat([it]);
    if (!save(next)) return { ok: false, code: 'save', cap: capacity() };
    return { ok: true, item: asItem(it), cap: capacity() };
  }

  function editCustom(cid, name, img) {
    var list = readStore();
    var idx = -1;
    for (var i = 0; i < list.length; i++) if (list[i].id === cid) { idx = i; break; }
    if (idx < 0) return { ok: false, code: 'missing', cap: capacity() };
    var nm = cleanName(name);
    if (!nm) return { ok: false, code: 'no-name', cap: capacity() };
    var im = typeof img === 'string' && img ? img : list[idx].img;
    if (!okImg(im)) return { ok: false, code: 'bad-img', cap: capacity() };
    var used = usedBytes(list) - (list[idx].img || '').length + im.length;
    if (used > MAX_TOTAL) return { ok: false, code: 'over-total', cap: capacity() };
    var it = {
      id: list[idx].id, name: nm, img: im,
      createdAt: list[idx].createdAt, updatedAt: Date.now()
    };
    var next = list.slice();
    next[idx] = it;
    if (!save(next)) return { ok: false, code: 'save', cap: capacity() };
    if (id() === cid) emit(cid);
    return { ok: true, item: asItem(it), cap: capacity() };
  }

  function renameCustom(cid, name) {
    var list = readStore();
    var idx = -1;
    for (var i = 0; i < list.length; i++) if (list[i].id === cid) { idx = i; break; }
    if (idx < 0) return { ok: false, code: 'missing' };
    return editCustom(cid, name, list[idx].img);
  }

  function reimgCustom(cid, img) {
    var list = readStore();
    var idx = -1;
    for (var i = 0; i < list.length; i++) if (list[i].id === cid) { idx = i; break; }
    if (idx < 0) return { ok: false, code: 'missing' };
    return editCustom(cid, list[idx].name, img);
  }

  function removeCustom(cid) {
    var list = readStore();
    var idx = -1;
    for (var i = 0; i < list.length; i++) if (list[i].id === cid) { idx = i; break; }
    if (idx < 0) return { ok: false, code: 'missing', cap: capacity() };
    var was = id() === cid;
    var next = list.slice(0, idx).concat(list.slice(idx + 1));
    if (!save(next)) return { ok: false, code: 'save', cap: capacity() };
    if (was) set(DEFAULT_ID);
    return { ok: true, id: cid, fallback: was, cap: capacity() };
  }

  /* 图片只在本机读取与压缩：FileReader 读本地文件 → canvas 缩放重编码为 JPEG */
  function compress(file, cb) {
    if (!file || typeof file.type !== 'string' || file.type.indexOf('image/') !== 0) { cb('type'); return; }
    if (file.size > MAX_FILE) { cb('big'); return; }
    if (typeof FileReader === 'undefined') { cb('env'); return; }
    var reader = new FileReader();
    reader.onerror = function () { cb('read'); };
    reader.onload = function () {
      var img = new Image();
      img.onerror = function () { cb('decode'); };
      img.onload = function () {
        var data = encode(img);
        if (!data) { cb('large'); return; }
        cb(null, data);
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  }

  function encode(img) {
    var w = img.naturalWidth || img.width || 0;
    var h = img.naturalHeight || img.height || 0;
    if (!w || !h) return '';
    var scale = Math.min(1, Math.min(LIMIT_W / w, LIMIT_H / h));
    for (var round = 0; round < 5; round++) {
      var cw = Math.max(1, Math.round(w * scale));
      var ch = Math.max(1, Math.round(h * scale));
      var cv = document.createElement('canvas');
      cv.width = cw;
      cv.height = ch;
      var ctx = cv.getContext ? cv.getContext('2d') : null;
      if (!ctx) return '';
      /* 统一铺米白底，避免透明 PNG 压成黑底 */
      ctx.fillStyle = '#FDFBF7';
      ctx.fillRect(0, 0, cw, ch);
      try { ctx.drawImage(img, 0, 0, cw, ch); } catch (e) { return ''; }
      for (var q = 0; q < QUALITY.length; q++) {
        var data = '';
        try { data = cv.toDataURL('image/jpeg', QUALITY[q]); } catch (e) { return ''; }
        if (data && data.indexOf('data:image/jpeg') === 0 && data.length <= MAX_ONE) return data;
      }
      scale *= 0.82;
      if (Math.max(w, h) * scale < 96) break;
    }
    return '';
  }

  function bgHtml() {
    var b = current();
    var photo = b.custom ? (b.img || '') : '';
    /* 有图片时只渲染图片层，避免与 SVG 佛像重叠；其余背景继续用 SVG 绘制 */
    var inner = photo ?
      '<span class="v3-buddha-photo">' +
      '<img class="v3-buddha-img" src="' + U.esc(photo) + '" alt="" aria-hidden="true" decoding="async" draggable="false">' +
      '<span class="v3-buddha-veil"></span>' +
      '</span>' :
      svg(b.id, 'v3-buddha-svg');
    return '<div class="v3-buddha' + (photo ? ' has-photo' : '') + (b.custom ? ' is-custom' : '') +
      '" data-buddha="' + U.esc(b.id) + '" aria-hidden="true">' +
      '<span class="v3-buddha-glow"></span>' + inner + '</div>';
  }

  function thumbHtml(bid) {
    var b = find(bid || id());
    if (!b) return svg(DEFAULT_ID, 'bd-thumb-svg');
    if (b.custom) {
      return '<img class="bd-thumb-img" src="' + U.esc(b.img) + '" alt="" aria-hidden="true" draggable="false">';
    }
    return svg(b.id, 'bd-thumb-svg');
  }

  /* ---------- 选择面板 ---------- */
  var state = { host: null, onPick: null, key: null, lastFocus: null, view: 'list', editing: '', draftImg: '', pendingDel: '' };

  var HINT = {
    type: '只能选图片文件',
    big: '这张图超过 20MB，换一张小一点的',
    read: '这张图读不出来，换一张试试',
    decode: '这张图打不开，换一张试试',
    large: '这张图压缩后还是偏大，换一张或先裁小',
    env: '当前浏览器不支持本地压缩',
    'no-name': '给这个背景起个名字',
    'bad-img': '先把图片压缩好再保存',
    'missing': '这个背景已经不在了',
    'full': '自定义背景已经满了，删掉一个再添',
    'over-total': '自定义背景的图片总量已到上限，删掉一个再添',
    'save': '本地空间不足，这次没有保存'
  };

  function ensureHost() {
    var h = document.getElementById('buddhaHost');
    if (h) return h;
    h = document.createElement('div');
    h.id = 'buddhaHost';
    h.className = 'buddha-host';
    h.setAttribute('hidden', '');
    (document.getElementById('app') || document.body).appendChild(h);
    return h;
  }

  function listBodyHtml() {
    var cur = id();
    var cus = readStore();
    var cap = capacity();
    var builtin = LIST.map(function (b) {
      var on = b.id === cur;
      return '<button type="button" class="buddha-item' + (on ? ' is-on' : '') + '" data-bd-pick="' + b.id + '"' +
        ' aria-pressed="' + (on ? 'true' : 'false') + '" title="' + U.esc(b.name + ' · ' + b.note) + '">' +
        '<span class="buddha-thumb">' + svg(b.id, 'bd-thumb-svg') + '</span>' +
        '<span class="buddha-name">' + U.esc(b.name) + '</span>' +
        '<span class="buddha-meta">' + U.esc(b.halo) + '</span></button>';
    }).join('');

    var custom = cus.map(function (it) {
      var on = it.id === cur;
      var tools = state.pendingDel === it.id ?
        '<span class="bd-tools bd-tools-confirm">' +
        '<button type="button" class="bd-mini is-danger" data-bd-del-yes="' + U.esc(it.id) + '">删除</button>' +
        '<button type="button" class="bd-mini" data-bd-del-no="1">保留</button></span>' :
        '<span class="bd-tools">' +
        '<button type="button" class="bd-mini" data-bd-edit="' + U.esc(it.id) + '" aria-label="修改名称或更换图片">改</button>' +
        '<button type="button" class="bd-mini" data-bd-del="' + U.esc(it.id) + '" aria-label="删除这个自定义背景">删</button></span>';
      return '<div class="buddha-item bd-custom' + (on ? ' is-on' : '') + '" data-bd-pick="' + U.esc(it.id) + '"' +
        ' role="button" tabindex="0" aria-pressed="' + (on ? 'true' : 'false') + '" title="' + U.esc(it.name) + '">' +
        '<span class="buddha-thumb"><img class="bd-thumb-img" src="' + U.esc(it.img) + '" alt="" aria-hidden="true" draggable="false"></span>' +
        '<span class="buddha-name">' + U.esc(it.name) + '</span>' +
        '<span class="buddha-meta">自定义背景</span>' + tools + '</div>';
    }).join('');

    var add = cus.length >= MAX_ITEMS ?
      '<p class="bd-hint">自定义背景已满 ' + MAX_ITEMS + ' 个，删掉一个后可以再添。</p>' :
      '<button type="button" class="bd-add" data-bd="add" aria-label="添加自定义背景">' +
      U.icon('plus') + '<span>自定义背景</span></button>';

    return '<p class="buddha-tip">选一个背景放在香炉身后；自定义背景可以自己填名称、自己换图片。</p>' +
      '<div class="buddha-grid">' + builtin + custom + '</div>' +
      add +
      '<p class="bd-cap">本机已存 ' + cus.length + '/' + MAX_ITEMS + ' 个，图片合计 ' +
      kb(cap.used) + 'KB / ' + kb(MAX_TOTAL) + 'KB，单张不超过 ' + kb(MAX_ONE) + 'KB。</p>' +
      '<button type="button" class="btn btn-block buddha-done" data-bd="done">好了</button>';
  }

  function formBodyHtml() {
    var editing = state.editing;
    var rec = null;
    if (editing) {
      var list = readStore();
      for (var i = 0; i < list.length; i++) if (list[i].id === editing) { rec = list[i]; break; }
    }
    var img = state.draftImg || (rec ? rec.img : '');
    var name = rec ? rec.name : '';
    var cap = capacity();
    return '<p class="buddha-tip">名称与图片都只保存在这台电脑上；图片会先压缩再存，不会上传。</p>' +
      '<div class="bd-form">' +
      '<label class="bd-label" for="bdName">背景名称</label>' +
      '<input class="bd-input" id="bdName" type="text" maxlength="12" autocomplete="off" ' +
      'placeholder="比如：观音菩萨" value="' + U.esc(name) + '">' +
      '<div class="bd-pickrow">' +
      '<label class="btn btn-2 bd-pick" for="bdFile">选一张图片</label>' +
      '<input class="bd-file" id="bdFile" type="file" accept="image/*" tabindex="-1">' +
      '<span class="bd-size">' + (img ? '已压缩到 ' + kb(img.length) + 'KB' : '还没有选图片') + '</span>' +
      '</div>' +
      '<div class="bd-preview' + (img ? ' has-img' : '') + '">' +
      (img ? '<img class="bd-preview-img" src="' + U.esc(img) + '" alt="当前选择的背景图片">' :
        '<span class="bd-preview-tip">竖图效果最好，会按香炉后的位置裁切</span>') +
      '</div>' +
      '<p class="bd-hint">单张压到 ' + kb(MAX_ONE) + 'KB 以内，原始文件不超过 20MB；' +
      '本机图片已用 ' + kb(cap.used) + 'KB / ' + kb(MAX_TOTAL) + 'KB。</p>' +
      '<div class="bd-form-actions">' +
      '<button type="button" class="btn btn-2" data-bd="form-back">返回</button>' +
      '<button type="button" class="btn" data-bd="form-save">保存</button>' +
      '</div></div>';
  }

  function panelHtml() {
    var title = state.view === 'form' ? (state.editing ? '修改自定义背景' : '添加自定义背景') : '背景选择';
    return '<div class="buddha-mask" data-bd="mask"></div>' +
      '<div class="buddha-panel" role="dialog" aria-modal="true" aria-labelledby="bdTitle">' +
      '<div class="buddha-head"><span class="buddha-title" id="bdTitle">' + title + '</span>' +
      '<button type="button" class="icon-btn buddha-x" data-bd="close" aria-label="关闭">' + U.icon('close') + '</button></div>' +
      (state.view === 'form' ? formBodyHtml() : listBodyHtml()) +
      '</div>';
  }

  function render() {
    var host = state.host;
    if (!host) return;
    host.innerHTML = panelHtml();
  }

  function markOn(host) {
    var cur = id();
    Array.prototype.forEach.call(host.querySelectorAll('[data-bd-pick]'), function (el) {
      var on = el.getAttribute('data-bd-pick') === cur;
      el.classList.toggle('is-on', on);
      el.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }

  function pickIt(next) {
    if (!find(next)) return;
    set(next);
    if (state.host) markOn(state.host);
    var b = find(next);
    var picked = state.onPick;
    /* 面板不关也能看到身后的页面同步换背景 */
    if (typeof picked === 'function') { try { picked(b ? b.id : next); } catch (err) { } }
    if (b) U.toast('已换成 ' + b.name);
  }

  function openForm(cid) {
    state.view = 'form';
    state.editing = cid || '';
    state.draftImg = '';
    state.pendingDel = '';
    render();
    var el = state.host && state.host.querySelector('#bdName');
    if (el && el.focus) { try { el.focus(); } catch (e) { } }
  }

  function backToList() {
    state.view = 'list';
    state.editing = '';
    state.draftImg = '';
    state.pendingDel = '';
    render();
  }

  function onSave() {
    var host = state.host;
    if (!host) return;
    var nameEl = host.querySelector('#bdName');
    var name = cleanName(nameEl ? nameEl.value : '');
    if (!name) {
      U.toast(HINT['no-name']);
      if (nameEl && nameEl.focus) { try { nameEl.focus(); } catch (e) { } }
      return;
    }
    var cur = state.editing;
    var rec = null;
    if (cur) {
      var list = readStore();
      for (var i = 0; i < list.length; i++) if (list[i].id === cur) { rec = list[i]; break; }
    }
    var img = state.draftImg || (rec ? rec.img : '');
    if (!img) { U.toast('先选一张背景的图片。'); return; }
    var res = cur ? editCustom(cur, name, img) : addCustom({ name: name, img: img });
    if (!res.ok) { U.toast(HINT[res.code] || '没有保存成功'); return; }
    var saved = res.item;
    if (!cur) {
      /* 新建后直接选中，页面立刻用这张图 */
      set(saved.id);
      if (state.host) markOn(state.host);
      var picked = state.onPick;
      if (typeof picked === 'function') { try { picked(saved.id); } catch (err) { } }
    } else if (state.host) {
      markOn(state.host);
      var picked2 = state.onPick;
      if (id() === saved.id && typeof picked2 === 'function') { try { picked2(saved.id); } catch (err) { } }
    }
    backToList();
    U.toast(cur ? '已保存这个背景' : '已添上 ' + saved.name);
  }

  function onFile(input) {
    var host = state.host;
    var file = input.files && input.files[0];
    if (!file || !host) return;
    U.toast('正在本地压缩这张图片。');
    compress(file, function (code, data) {
      if (state.host !== host) return;
      if (code) { U.toast(HINT[code] || '这张图用不了'); return; }
      state.draftImg = data;
      var box = host.querySelector('.bd-preview');
      if (box) {
        box.classList.add('has-img');
        box.innerHTML = '<img class="bd-preview-img" src="' + U.esc(data) + '" alt="已选择的背景图片">';
      }
      var sizeEl = host.querySelector('.bd-size');
      if (sizeEl) sizeEl.textContent = '已压缩到 ' + kb(data.length) + 'KB';
      U.toast('图片已压好，记得点保存。');
    });
  }

  function close() {
    var host = state.host;
    if (!host || host.hasAttribute('hidden')) return;
    if (state.key) document.removeEventListener('keydown', state.key, true);
    state.key = null;
    host.classList.remove('is-on');
    var done = state.onPick;
    var last = state.lastFocus;
    state.host = null;
    state.onPick = null;
    state.lastFocus = null;
    state.view = 'list';
    state.editing = '';
    state.draftImg = '';
    state.pendingDel = '';
    var reduce = document.documentElement.getAttribute('data-reduce') === '1';
    setTimeout(function () {
      /* 期间又被打开时不再清空，避免把新面板块删掉 */
      if (state.host === host) return;
      host.setAttribute('hidden', '');
      host.innerHTML = '';
      if (last && last.focus) { try { last.focus(); } catch (e) { } }
      if (done) done();
    }, reduce ? 1 : 200);
  }

  function open(opt) {
    opt = opt || {};
    var host = ensureHost();
    if (state.host) close();
    state.host = host;
    state.onPick = opt.onPick || null;
    state.lastFocus = document.activeElement;
    state.view = 'list';
    state.editing = '';
    state.draftImg = '';
    state.pendingDel = '';
    host.innerHTML = panelHtml();
    host.removeAttribute('hidden');
    markOn(host);
    var raf = window.requestAnimationFrame || function (fn) { setTimeout(fn, 16); };
    raf(function () { host.classList.add('is-on'); });

    host.onclick = function (e) {
      if (closest(e.target, '[data-bd="close"]') || closest(e.target, '[data-bd="mask"]')) { close(); return; }
      if (closest(e.target, '[data-bd="done"]')) { close(); return; }
      if (closest(e.target, '[data-bd="add"]')) { openForm(''); return; }
      if (closest(e.target, '[data-bd="form-back"]')) { backToList(); return; }
      if (closest(e.target, '[data-bd="form-save"]')) { onSave(); return; }
      var editBtn = closest(e.target, '[data-bd-edit]');
      if (editBtn) { openForm(editBtn.getAttribute('data-bd-edit')); return; }
      var delBtn = closest(e.target, '[data-bd-del]');
      if (delBtn) { state.pendingDel = delBtn.getAttribute('data-bd-del'); render(); return; }
      if (closest(e.target, '[data-bd-del-no]')) { state.pendingDel = ''; render(); return; }
      var delYes = closest(e.target, '[data-bd-del-yes]');
      if (delYes) {
        var gone = removeCustom(delYes.getAttribute('data-bd-del-yes'));
        state.pendingDel = '';
        render();
        if (!gone.ok) { U.toast(HINT[gone.code] || '没有删掉'); return; }
        var after = id();
        var picked = state.onPick;
        if (typeof picked === 'function') { try { picked(after); } catch (err) { } }
        U.toast(gone.fallback ? '已删除，换成 ' + (find(after) || LIST[0]).name : '已删除这个背景');
        return;
      }
      var pick = closest(e.target, '[data-bd-pick]');
      if (!pick) return;
      if (state.view !== 'list') return;
      pickIt(pick.getAttribute('data-bd-pick'));
    };

    host.onchange = function (e) {
      var t = e.target;
      if (!t || t.id !== 'bdFile') return;
      onFile(t);
    };

    host.onkeydown = function (e) {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      var card = closest(e.target, '.bd-custom');
      if (!card || closest(e.target, 'button')) return;
      e.preventDefault();
      pickIt(card.getAttribute('data-bd-pick'));
    };

    state.key = function (e) {
      if (e.key === 'Escape') {
        e.preventDefault();
        if (state.view === 'form') { backToList(); return; }
        close();
      }
    };
    document.addEventListener('keydown', state.key, true);
    var first = host.querySelector('.buddha-item.is-on') || host.querySelector('.buddha-item') || host.querySelector('[data-bd="add"]');
    if (first && first.focus) { try { first.focus(); } catch (e) { } }
  }

  SY.buddha = {
    list: function () { return LIST.slice(); },
    all: all,
    customs: customs,
    capacity: capacity,
    limits: { items: MAX_ITEMS, one: MAX_ONE, total: MAX_TOTAL, file: MAX_FILE, w: LIMIT_W, h: LIMIT_H },
    find: find,
    id: id,
    current: current,
    set: set,
    on: on,
    off: off,
    svg: svg,
    bgHtml: bgHtml,
    thumbHtml: thumbHtml,
    open: open,
    close: close,
    addCustom: addCustom,
    editCustom: editCustom,
    renameCustom: renameCustom,
    reimgCustom: reimgCustom,
    removeCustom: removeCustom
  };
})(window);
