/* js/avatar.js —— 头像库与蒲团上的打坐者形象
   两张打坐者线稿按性别归属：女 = sitter-female（jimeng 4967），男 = sitter-male（jimeng 3124）。
   其余为内置线描图标，男女都可选。 */
(function (global) {
  'use strict';
  var SY = global.SY;

  function svg(inner) {
    return '<svg class="avatar-art" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.7" ' +
      'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + inner + '</svg>';
  }

  var ART = {
    lotus: svg(
      '<path d="M24 12.6c2.9 3.3 4.3 6.5 4.3 9.6 0 3-1.4 5.6-4.3 7.8-2.9-2.2-4.3-4.8-4.3-7.8 0-3.1 1.4-6.3 4.3-9.6z"/>' +
      '<path d="M13.4 20.2c3.3 1.8 5.4 4.1 6.5 7 .9 2.4.7 4.7-.6 6.7" />' +
      '<path d="M34.6 20.2c-3.3 1.8-5.4 4.1-6.5 7-.9 2.4-.7 4.7.6 6.7"/>' +
      '<path d="M10.4 31.4c3.9 2.1 8.6 3.1 13.6 3.1s9.7-1 13.6-3.1c-1.4 4.4-6.5 7-13.6 7s-12.2-2.6-13.6-7z"/>'
    ),
    fish: svg(
      '<path d="M15.4 20.2c1.9-3.8 6.3-6.1 11.1-6.1 6 0 10.6 3 10.6 7.3 0 4-3.4 6.9-8.4 7.6"/>' +
      '<path d="M15.4 20.2c-2.4 2.3-3 6.2-1.3 9.3 1.9 3.5 6.6 5.5 11.5 5.5" />' +
      '<path d="M24 8.6v5.5"/><path d="M19.6 10.4l1.6 3.6"/>' +
      '<circle cx="27.4" cy="20.8" r="1.3"/><path d="M20.6 20.8h3.4"/>'
    ),
    censer: svg(
      '<path d="M13.6 24.6h20.8c0 5-3.3 8.4-10.4 8.4s-10.4-3.4-10.4-8.4z"/>' +
      '<path d="M10.8 24.6h26.4"/><path d="M17.4 33l-1.4 3.6"/><path d="M24 33v3.8"/><path d="M30.6 33l1.4 3.6"/>' +
      '<path d="M24 13v8.4"/><path d="M20.2 9.4c1.8 1.5 2.2 3 1.1 4.8"/><path d="M27.8 9.4c-1.8 1.5-2.2 3-1.1 4.8"/>'
    ),
    moon: svg(
      '<path d="M28.6 13.2c-5.4 1.8-9 6.9-9 12.7 0 4.4 2.2 8.4 5.6 10.8-7.6.6-13.8-5.4-13.8-13 0-7.2 5.6-13 12.7-13 1.6 0 3.1.3 4.5.9z"/>' +
      '<path d="M31.6 31.4h8"/><path d="M34.4 36.2h5.2"/>'
    ),
    bamboo: svg(
      '<path d="M20.4 39.4V12"/><path d="M28.4 39.4V17.6"/>' +
      '<path d="M17.8 20.6h5.4"/><path d="M17.8 29.4h5.4"/><path d="M25.8 26.4h5.4"/>' +
      '<path d="M20.4 15.4l-5.4-4"/><path d="M20.4 15.4l5.2-4.2"/>' +
      '<path d="M28.4 20.8l5-3.4"/><path d="M28.4 20.8l-4.4-3"/>'
    ),
    bell: svg(
      '<path d="M24 12.4c4.9 0 8.2 3.5 8.2 8.4 0 3.9.8 6.4 2.5 9H13.3c1.7-2.6 2.5-5.1 2.5-9 0-4.9 3.3-8.4 8.2-8.4z"/>' +
      '<path d="M10.6 29.8h26.8"/><circle cx="24" cy="34.2" r="3"/><path d="M24 9.2v3.2"/>'
    )
  };

  /* sex：'f' 仅女可选，'m' 仅男可选，'a' 男女都可选 */
  var LIST = [
    { id: 'sit-f', name: '女子打坐', sex: 'f', kind: 'img', src: 'assets/images/sitter-female.webp' },
    { id: 'sit-m', name: '男子打坐', sex: 'm', kind: 'img', src: 'assets/images/sitter-male.webp' },
    { id: 'lotus', name: '莲', sex: 'a', kind: 'svg', art: 'lotus' },
    { id: 'fish', name: '木鱼', sex: 'a', kind: 'svg', art: 'fish' },
    { id: 'censer', name: '香炉', sex: 'a', kind: 'svg', art: 'censer' },
    { id: 'moon', name: '月', sex: 'a', kind: 'svg', art: 'moon' },
    { id: 'bamboo', name: '竹', sex: 'a', kind: 'svg', art: 'bamboo' },
    { id: 'bell', name: '铃', sex: 'a', kind: 'svg', art: 'bell' }
  ];

  function normGender(g) { return g === 'm' ? 'm' : (g === 'f' ? 'f' : ''); }

  function byId(id) {
    for (var i = 0; i < LIST.length; i++) { if (LIST[i].id === id) return LIST[i]; }
    return null;
  }

  function list(gender) {
    var g = normGender(gender);
    return LIST.filter(function (a) { return a.sex === 'a' || !g || a.sex === g; });
  }

  function defaultId(gender) { return normGender(gender) === 'm' ? 'sit-m' : 'sit-f'; }

  /* 头像可选：允许为空；为空时展示该性别的打坐者线稿 */
  function normalize(id, gender) {
    var a = byId(id);
    var g = normGender(gender);
    if (!a) return '';
    if (a.sex !== 'a' && g && a.sex !== g) return defaultId(g);
    return a.id;
  }

  function html(id, extra) {
    var a = byId(id);
    var cls = 'avatar' + (extra ? ' ' + extra : '');
    if (!a) {
      return '<span class="' + cls + ' is-blank">' + (ART.lotus || '') + '</span>';
    }
    if (a.kind === 'img') return '<span class="' + cls + '"><img src="' + a.src + '" alt=""></span>';
    return '<span class="' + cls + '">' + (ART[a.art] || '') + '</span>';
  }

  /* 蒲团上的打坐者形象：只按性别取，未选性别则不出图 */
  function figureSrc(gender) {
    var g = normGender(gender);
    return g && SY.FIGURES[g] ? SY.FIGURES[g] : '';
  }

  function figureHtml(gender) {
    var src = figureSrc(gender);
    if (!src) return '';
    return '<span class="rseat-figure" aria-hidden="true"><img src="' + src + '" alt=""></span>';
  }

  function genderName(g) { return g === 'm' ? '男' : (g === 'f' ? '女' : '未选'); }

  function mine() {
    var p = SY.store.get('profile');
    return {
      nick: (p && p.nick) || '',
      gender: normGender(p && p.gender),
      avatarId: (p && p.avatarId) || '',
      loggedIn: !!(p && p.loggedIn && p.nick)
    };
  }

  SY.avatar = {
    list: list,
    byId: byId,
    defaultId: defaultId,
    normalize: normalize,
    html: html,
    figureSrc: figureSrc,
    figureHtml: figureHtml,
    genderName: genderName,
    mine: mine
  };
})(window);
