/* config.js —— 常量、种子数据与文案集中定义 */
(function (global) {
  'use strict';
  var SY = global.SY || (global.SY = {});
  SY.version = 'v2.0.0';
  SY.schemaVersion = 1;

  SY.KEYS = {
    meta: 'siyuan.v1.meta',
    profile: 'siyuan.v1.profile',
    settings: 'siyuan.v1.settings',
    checkin: 'siyuan.v1.checkin',
    points: 'siyuan.v1.points',
    badges: 'siyuan.v1.badges',
    wishes: 'siyuan.v1.wishes',
    wall: 'siyuan.v1.wall',
    bless: 'siyuan.v1.bless',
    reports: 'siyuan.v1.reports',
    rooms: 'siyuan.v1.rooms',
    stats: 'siyuan.v1.stats',
    burn: 'siyuan.v1.burn',
    buddha: 'siyuan.v1.buddha',
    offering: 'siyuan.v1.offering'
  };

  /* 每日各行为自然可得积分上限（合计 96） */
  SY.CAP = { checkin: 20, incense: 3, meditate: 16, wish: 5, fulfill: 30, bless: 10, co: 12 };
  SY.DAILY_CAP_TOTAL = 96;
  SY.BALANCE_MAX = 999999;
  SY.LEDGER_MAX = 500;
  SY.LEDGER_RENDER_MAX = 100;
  SY.SINGLE_GAIN_MAX = 100;
  SY.MEDITATE_MIN_MINUTES = 5;
  SY.CO_MIN_MINUTES = 10;
  SY.CO_MIN_MS = 10 * 60 * 1000;
  SY.WALL_PAGE_SIZE = 8;
  SY.WALL_CONTENT_MAX = 200;
  SY.WISH_CONTENT_MAX = 300;
  SY.WALL_COOLDOWN_MS = 30 * 1000;

  /* 签到奖励阶梯：第 n 天（1..7+） */
  SY.BASE_CHECKIN = [5, 6, 7, 8, 9, 10, 11];
  SY.CHECKIN_DAY7_BONUS = 5;
  SY.CHECKIN_DAY14_BONUS = 10;
  SY.CHECKIN_DAY30_BONUS = 20;
  SY.MAKEUP_COST = 60;

  SY.POINTS = {
    checkin: 5, incense: 3, meditate: 8, wish: 5, fulfill: 30, bless: 1, co: 12, badge: 0, makeup: 0, skin: 0
  };
  SY.SKINS = [
    { id: 'plain', name: '素笺', cost: 0 },
    { id: 'lotus', name: '莲纹', cost: 30 },
    { id: 'cloud', name: '云笺', cost: 50 }
  ];

  SY.ALIAS_POOL = [
    '山客', '听雨人', '拾阶者', '晚归人', '慢慢走', '半盏茶',
    '木鱼声', '石阶青', '一束光', '行路人', '树下坐', '云边'
  ];

  SY.ANON_NAME = '匿名旅人';

  /* ---------- 进入页：昵称 / 性别 / 头像 ---------- */
  SY.NICK_MIN = 1;
  SY.NICK_MAX = 12;
  SY.NICK_RULE = '1–12 个字，可用中文、字母、数字、下划线与间隔号';
  SY.GENDERS = [
    { id: 'f', name: '女' },
    { id: 'm', name: '男' }
  ];
  /* 两枚打坐者线稿：女用 4967，男用 3124，已去白底转透明并压缩 */
  SY.FIGURES = {
    f: 'assets/images/sitter-female.webp',
    m: 'assets/images/sitter-male.webp'
  };

  SY.WISH_PHRASES = [
    '今天不必做成什么。', '香点着的时候，可以什么都不想。', '坐一会儿，比想明白更重要。',
    '有些事没有答案，但可以放一放。', '慢下来不算落后。', '你不是一定要坚强。',
    '允许自己今天只走一小步。', '愿望说出来，就已经轻了一点。', '不想说话的时候，这里不需要你说话。',
    '做不完的事，明天还在。', '情绪来了会走，像天气。', '不必对谁都有用。',
    '此刻还能呼吸，就还来得及。', '你已经很努力地撑着了。', '心里有结，可以先放着。',
    '不必喜欢自己，先别为难自己。', '一炷香的时间，够把气顺回来。', '走神也算休息。',
    '今天只做一件小事，也可以。', '有人也在同一时刻坐着。', '说不出口的话，写下来就好。',
    '不是所有难过都需要理由。', '你可以先照顾好自己。', '晚一点也不算晚。',
    '这一刻没有人在评价你。', '累了就坐，不必解释。', '愿望可以很小，比如睡个好觉。',
    '把今天过完，就已经完成了一件事。', '有些路，走一步看一步也算数。', '香灰会落，事情会过去。'
  ];

  /* 全站统一纯色底，无页面背景图；未引用的旧背景素材已在愿静优化版中移除 */

  /* 背景音乐：4 首，均可本地播放，无网络依赖 */
  SY.TRACKS = [
    { id: 'incense', name: '香起', file: 'assets/audio/incense.mp3', volume: 0.40 },
    { id: 'meditation', name: '坐忘', file: 'assets/audio/meditation.mp3', volume: 0.40 },
    { id: 'meditation-2', name: '更深', file: 'assets/audio/meditation-2.mp3', volume: 0.36 },
    { id: 'serene', name: '微光', file: 'assets/audio/serene.mp3', volume: 0.34 }
  ];

  SY.TEMPLES = [
    { id: 'tpl_lingyin', name: '灵隐寺', province: '浙江', city: '杭州', buddha: '释迦牟尼佛', brief: '始建于东晋，隐于西湖西侧山林。', baseHeat: 96 },
    { id: 'tpl_baima', name: '白马寺', province: '河南', city: '洛阳', buddha: '释迦牟尼佛', brief: '东汉始建，被称作中国早期佛寺之一。', baseHeat: 92 },
    { id: 'tpl_shaolin', name: '少林寺', province: '河南', city: '登封', buddha: '释迦牟尼佛', brief: '嵩山少室山下，以禅与武并称。', baseHeat: 90 },
    { id: 'tpl_hanshan', name: '寒山寺', province: '江苏', city: '苏州', buddha: '释迦牟尼佛', brief: '枫桥之侧，因钟声而闻名。', baseHeat: 86 },
    { id: 'tpl_qixia', name: '栖霞寺', province: '江苏', city: '南京', buddha: '毗卢遮那佛', brief: '栖霞山中，千佛岩静立。', baseHeat: 74 },
    { id: 'tpl_daming', name: '大明寺', province: '江苏', city: '扬州', buddha: '释迦牟尼佛', brief: '蜀冈之上，鉴真曾在此驻锡。', baseHeat: 72 },
    { id: 'tpl_jinshan', name: '金山寺', province: '江苏', city: '镇江', buddha: '释迦牟尼佛', brief: '长江之畔，依山而建。', baseHeat: 70 },
    { id: 'tpl_nanputuo', name: '南普陀寺', province: '福建', city: '厦门', buddha: '观音菩萨', brief: '五老峰下，面朝大海。', baseHeat: 88 },
    { id: 'tpl_guiyuan', name: '归元寺', province: '湖北', city: '武汉', buddha: '释迦牟尼佛', brief: '汉阳城内，以五百罗汉堂著称。', baseHeat: 78 },
    { id: 'tpl_baoguang', name: '宝光寺', province: '四川', city: '成都', buddha: '释迦牟尼佛', brief: '新都城内，塔影与银杏相伴。', baseHeat: 66 },
    { id: 'tpl_wenshu', name: '文殊院', province: '四川', city: '成都', buddha: '文殊菩萨', brief: '闹市之中，仍有庭院清静。', baseHeat: 80 },
    { id: 'tpl_daciensi', name: '大慈恩寺', province: '陕西', city: '西安', buddha: '释迦牟尼佛', brief: '大雁塔所在，玄奘曾译经于此。', baseHeat: 84 },
    { id: 'tpl_famen', name: '法门寺', province: '陕西', city: '宝鸡', buddha: '释迦牟尼佛', brief: '关中平原西端，以地宫闻名。', baseHeat: 76 },
    { id: 'tpl_taer', name: '塔尔寺', province: '青海', city: '西宁', buddha: '宗喀巴大师', brief: '湟水之畔，酥油花与堆绣并称。', baseHeat: 68 },
    { id: 'tpl_labrang', name: '拉卜楞寺', province: '甘肃', city: '甘南', buddha: '宗喀巴大师', brief: '大夏河畔，长长的转经廊。', baseHeat: 62 },
    { id: 'tpl_xuankong', name: '悬空寺', province: '山西', city: '大同', buddha: '释迦牟尼佛', brief: '恒山峭壁之上，半悬半嵌。', baseHeat: 64 },
    { id: 'tpl_xiantong', name: '显通寺', province: '山西', city: '忻州', buddha: '文殊菩萨', brief: '五台山台怀，铜殿静立。', baseHeat: 60 },
    { id: 'tpl_puji', name: '普济寺', province: '浙江', city: '舟山', buddha: '观音菩萨', brief: '普陀山南端，海潮声入殿。', baseHeat: 82 },
    { id: 'tpl_baoguo', name: '报国寺', province: '四川', city: '乐山', buddha: '普贤菩萨', brief: '峨眉山脚，登山的第一站。', baseHeat: 58 },
    { id: 'tpl_huacheng', name: '化城寺', province: '安徽', city: '池州', buddha: '地藏菩萨', brief: '九华山九华街，古松掩映。', baseHeat: 56 },
    { id: 'tpl_nanhua', name: '南华寺', province: '广东', city: '韶关', buddha: '释迦牟尼佛', brief: '曹溪之畔，六祖曾在此说法。', baseHeat: 66 },
    { id: 'tpl_guangxiao', name: '光孝寺', province: '广东', city: '广州', buddha: '释迦牟尼佛', brief: '城中古寺，菩提树影。', baseHeat: 54 },
    { id: 'tpl_qingyun', name: '庆云寺', province: '广东', city: '肇庆', buddha: '释迦牟尼佛', brief: '鼎湖山中，林深雾重。', baseHeat: 46 },
    { id: 'tpl_tanzhe', name: '潭柘寺', province: '北京', city: '门头沟', buddha: '释迦牟尼佛', brief: '西山深处，古银杏参天。', baseHeat: 74 },
    { id: 'tpl_jietai', name: '戒台寺', province: '北京', city: '门头沟', buddha: '释迦牟尼佛', brief: '马鞍山上，松风与戒坛。', baseHeat: 48 },
    { id: 'tpl_yonghe', name: '雍和宫', province: '北京', city: '东城', buddha: '宗喀巴大师', brief: '城中院落，香火常年不断。', baseHeat: 94 },
    { id: 'tpl_yufo', name: '玉佛寺', province: '上海', city: '普陀', buddha: '释迦牟尼佛', brief: '闹市中的一方安静院落。', baseHeat: 78 },
    { id: 'tpl_jingan', name: '静安寺', province: '上海', city: '静安', buddha: '释迦牟尼佛', brief: '高楼之间，殿宇仍守原位。', baseHeat: 86 },
    { id: 'tpl_dafo', name: '大佛寺', province: '浙江', city: '新昌', buddha: '弥勒佛', brief: '石城山中，江南大佛静坐。', baseHeat: 50 }
  ];

  /* 共修房间：房间不再挂任何背景图/渐变场景，场地由纯色底板绘制；
     position / bg 字段已全部去掉，避免任何页面再引用背景资源 */
  SY.ROOMS = [
    { id: 'room-zen', name: '禅房静坐', mask: 'mid', desc: '一室之内，各自坐着。' },
    { id: 'room-hall', name: '殿前共修', mask: 'mid', desc: '殿外天光，落在蒲团上。' },
    { id: 'room-yard', name: '庭院同坐', mask: 'light', desc: '树下有风，坐着就好。' },
    { id: 'room-dusk', name: '暮时共修', mask: 'heavy', desc: '天色向晚，一起坐一会儿。' }
  ];

  SY.WALL_SEED = [
    { id: 'seed_01', alias: '山客', content: '希望妈妈这周复查顺利，能安心睡几天好觉。', bless: 23 },
    { id: 'seed_02', alias: '听雨人', content: '想把这半年拖着的事做完一半，也算数。', bless: 12 },
    { id: 'seed_03', alias: '拾阶者', content: '希望我们能好好说话，不再互相为难。', bless: 31 },
    { id: 'seed_04', alias: '晚归人', content: '愿今天的加班有个头，回去还有热的饭。', bless: 8 },
    { id: 'seed_05', alias: '慢慢走', content: '希望下个月的考试能过，我已经尽力了。', bless: 17 },
    { id: 'seed_06', alias: '半盏茶', content: '愿自己少一点自责，多一点耐心。', bless: 26 },
    { id: 'seed_07', alias: '木鱼声', content: '希望爸爸的腿快点好起来，能自己下楼散步。', bless: 34 },
    { id: 'seed_08', alias: '石阶青', content: '想换一个不那么累的地方工作。', bless: 9 },
    { id: 'seed_09', alias: '一束光', content: '愿弟弟今年能顺利毕业，找到喜欢的事。', bless: 14 },
    { id: 'seed_10', alias: '行路人', content: '希望这段难的日子有个尽头，哪怕慢一点。', bless: 42 },
    { id: 'seed_11', alias: '树下坐', content: '愿我和他都能想清楚，各自安好。', bless: 19 },
    { id: 'seed_12', alias: '云边', content: '希望家里的账能慢慢还上，大家平安。', bless: 21 },
    { id: 'seed_13', alias: '山客', content: '愿明天的面试不那么紧张，能说清楚自己。', bless: 11 },
    { id: 'seed_14', alias: '听雨人', content: '希望外婆记得住我的名字，再久一点。', bless: 48 },
    { id: 'seed_15', alias: '拾阶者', content: '想在今年结束前，把自己照顾好一点。', bless: 15 },
    { id: 'seed_16', alias: '晚归人', content: '愿孩子新学校能适应，交到朋友。', bless: 13 },
    { id: 'seed_17', alias: '慢慢走', content: '希望我能在坚持和放下之间找到位置。', bless: 22 },
    { id: 'seed_18', alias: '半盏茶', content: '愿这次检查是虚惊一场。', bless: 37 },
    { id: 'seed_19', alias: '木鱼声', content: '希望明年还能一起过年，人都在。', bless: 29 },
    { id: 'seed_20', alias: '石阶青', content: '愿我不再害怕别人的评价，慢慢做事。', bless: 16 },
    { id: 'seed_21', alias: '一束光', content: '希望这个项目平稳收尾，大家都能歇一歇。', bless: 7 },
    { id: 'seed_22', alias: '行路人', content: '愿我有一天能坦白说累，而不觉得羞愧。', bless: 33 },
    { id: 'seed_23', alias: '树下坐', content: '希望搬家的手续顺利，别再出岔子。', bless: 6 },
    { id: 'seed_24', alias: '云边', content: '愿今年冬天不太冷，流浪的小动物有地方躲。', bless: 25 },
    { id: 'seed_25', alias: '山客', content: '希望我能睡够七个小时，连着三天。', bless: 18 },
    { id: 'seed_26', alias: '听雨人', content: '愿妹妹的情绪慢慢稳下来，我们都在。', bless: 27 },
    { id: 'seed_27', alias: '拾阶者', content: '想学会一门手艺，慢慢养得起自己。', bless: 10 },
    { id: 'seed_28', alias: '晚归人', content: '希望这次不是又一次白忙，哪怕一点进展。', bless: 20 },
    { id: 'seed_29', alias: '慢慢走', content: '愿我们都能被温柔对待，包括自己。', bless: 39 },
    { id: 'seed_30', alias: '半盏茶', content: '希望下次抬头的时候，天是晴的。', bless: 24 }
  ];

  /* 徽章：18 枚（common 9 / rare 6 / epic 3），奖励合计 725 */
  SY.BADGES = [
    { id: 'bd_first_wish', name: '初愿', rarity: 'common', reward: 10, icon: 'note', copy: '初愿 · 第一句话已经落在纸上了', test: function (c) { return c.stats.wishCount >= 1; } },
    { id: 'bd_first_incense', name: '一炷清香', rarity: 'common', reward: 10, icon: 'incense', copy: '一炷清香 · 你点起了第一炷香', test: function (c) { return c.stats.incenseCount >= 1; } },
    { id: 'bd_meditate_first', name: '初次坐忘', rarity: 'common', reward: 10, icon: 'lotus', copy: '初次坐忘 · 你第一次安静坐了下来', test: function (c) { return c.stats.meditateSessions >= 1; } },
    { id: 'bd_fulfill_first', name: '愿成', rarity: 'common', reward: 15, icon: 'check', copy: '愿成 · 第一条愿望被你亲手画上句点', test: function (c) { return c.stats.fulfilledCount >= 1; } },
    { id: 'bd_wall_first', name: '落笔成墙', rarity: 'common', reward: 15, icon: 'wall', copy: '落笔成墙 · 你把一条心愿放到了墙上', test: function (c) { return c.stats.wallCount >= 1; } },
    { id: 'bd_co_first', name: '同席', rarity: 'common', reward: 20, icon: 'mat', copy: '同席 · 你和陌生人一起坐了一场', test: function (c) { return c.stats.coSessions >= 1; } },
    { id: 'bd_wish_10', name: '十愿', rarity: 'common', reward: 20, icon: 'note', copy: '十愿 · 十条心愿，你把自己的话说清楚了', test: function (c) { return c.stats.wishCount >= 10; } },
    { id: 'bd_meditate_7days', name: '七日连坐', rarity: 'common', reward: 20, icon: 'moon', copy: '七日连坐 · 连续七天，坐到了第七次', test: function (c) { return c.stats.meditateDays.length >= 7; } },
    { id: 'bd_checkin_7', name: '七日之约', rarity: 'common', reward: 25, icon: 'calendar', copy: '七日之约 · 七天，你每天都来了一趟', test: function (c) { return c.checkin.bestStreak >= 7; } },
    { id: 'bd_incense_30', name: '香火不辍', rarity: 'rare', reward: 40, icon: 'incense', copy: '香火不辍 · 三十次，成了习惯', test: function (c) { return c.stats.incenseCount >= 30; } },
    { id: 'bd_fulfill_10', name: '十愿成', rarity: 'rare', reward: 40, icon: 'check', copy: '十愿成 · 十次达成，都是你自己走到的', test: function (c) { return c.stats.fulfilledCount >= 10; } },
    { id: 'bd_bless_50', name: '赠人吉语', rarity: 'rare', reward: 50, icon: 'heart', copy: '赠人吉语 · 五十次祝福，你扶了别人一把', test: function (c) { return c.stats.blessDistinctCount >= 50; } },
    { id: 'bd_temple_10', name: '行脚十寺', rarity: 'rare', reward: 50, icon: 'gate', copy: '行脚十寺 · 十座寺院，你走过了一段路', test: function (c) { return c.stats.templeIds.length >= 10; } },
    { id: 'bd_co_10h', name: '共修十时', rarity: 'rare', reward: 60, icon: 'mat', copy: '共修十时 · 十个小时，同一间屋子里', test: function (c) { return c.stats.coMinutes >= 600; } },
    { id: 'bd_checkin_30', name: '月满', rarity: 'rare', reward: 60, icon: 'calendar', copy: '月满 · 一个月，日历上连成了一片', test: function (c) { return c.checkin.bestStreak >= 30; } },
    { id: 'bd_meditate_300', name: '三百分钟', rarity: 'epic', reward: 80, icon: 'lotus', copy: '三百分钟 · 三百分钟，是你给过自己的时间', test: function (c) { return c.stats.meditateMinutes >= 300; } },
    { id: 'bd_incense_100', name: '香积成山', rarity: 'epic', reward: 90, icon: 'incense', copy: '香积成山 · 一百次，香灰落满了炉', test: function (c) { return c.stats.incenseCount >= 100; } },
    { id: 'bd_checkin_100', name: '百日', rarity: 'epic', reward: 110, icon: 'moon', copy: '百日 · 一百天，足够长出一点什么', test: function (c) { return c.checkin.bestStreak >= 100; } }
  ];

  SY.COPY = {
    title: '愿静 · 一炷香的时间',
    sub: '此地不催你',
    footer: '本产品为个人心愿记录与专注工具，不提供任何宗教服务或效果承诺。',
    aboutFirst: '一个可以安静待一会儿的地方。',
    phSearch: '搜索寺院名称或城市',
    phWish: '写下此刻心里最想放下的那件事',
    phAlias: '2–12 个字，别人看到的是这个代号',
    incense: '上一炷香', meditate: '静坐片刻', wish: '写下愿望',
    checkinToday: '今日签到', checkinDone: '今日已签',
    checkinOk: '今日已记下。连续第 {N} 天。',
    checkinBreak: '从今天重新开始，也很好。',
    viewCalendar: '查看日历',
    coOnline: '共修房间 · 模拟同席', coJoin: '一起静坐',
    incenseStep1: '请香', incenseStep2: '按住香身，等它燃起', incenseStep3: '向上轻推，送至香炉',
    incenseDone: '香已入炉。', incenseDoneBtn: '也写一条愿望',
    makeupTitle: '补签昨天？', makeupBody: '将消耗 60 积分，每月可补签 1 次。', makeupOk: '补签', makeupCancel: '再想想',
    makeupLow: '再攒 60 分可补签', makeupOkMsg: '昨天的记录已补上。', makeupUsed: '本月已补签',
    seatHint: '点击一个空蒲团坐下', coStart: '开始共修', coJoinRoom: '加入共修',
    coLeaveTitle: '要结束这次共修吗？', coLeaveBody: '已经坐下的时间会记录下来。',
    coLeaveOk: '结束并离开', coLeaveCancel: '继续坐一会儿',
    coDone: '共修结束。这次 {N} 分钟。',
    satDone: '这次坐了 {N} 分钟。', sitNote: '想留一句话给自己吗', sitSkip: '跳过',
    badgeToastOne: '点亮了一枚徽章：{N}', badgeToastMany: '点亮了 {N} 枚徽章：{N2}',
    badgeLocked: '尚未点亮',
    bless: '祝福', blessed: '已祝福', ownPost: '这是你的心愿',
    delTitle: '删除这条愿望？', delBody: '删除后不会再出现在你的列表里。', delOk: '删除', delCancel: '保留',
    pubTitle: '公开到许愿墙？', pubBody: '将公开展示愿望内容与寺院名称，不显示你的代号与联系方式。随时可以收回。', pubOk: '公开', pubCancel: '再想想',
    revokeTitle: '收回这条公开？', revokeBody: '它会从许愿墙上撤下。', revokeOk: '收回', revokeCancel: '取消',
    reportDone: '举报已记录。',
    reportReasons: ['广告营销', '色情低俗', '人身攻击', '虚假信息', '其他'],
    rankHeat: '香火热度榜', rankFulfill: '我的达成回顾', rankPeriod: '近 7 日站内统计',
    rankMine: '你在这里，已经走了很远。当前位置：{N}',
    rankMineEmpty: '写下第一条愿望后，这里会记录你的位置',
    clearTitle: '清除全部记录？', clearBody: '所有愿望、签到、积分与徽章记录都会消失，且无法恢复。',
    clearOk: '确认清除', clearCancel: '取消',
    exportBtn: '导出记录（JSON）', importBtn: '导入记录（JSON）',
    themeSys: '跟随系统', themeLight: '浅色', themeDark: '深色',
    musicMute: '静音',
    skinOwned: '已拥有',
    anonToggle: '显示我的代号',
    k_homeEmpty: '还没留下痕迹。从一炷香开始，或者先坐一会儿。',
    k_searchEmpty: '没有找到这家寺院。试试城市名。',
    k_wishEmpty: '还没有写下愿望。想说的话，写在这里不会有人评判。',
    k_filterEmpty: '这个分类下暂时是空的。',
    k_wallEmpty: '墙上还很安静。',
    k_rankEmpty: '记录还太少，榜单暂缓。',
    k_ledgerEmpty: '还没有积分变化。',
    k_wallEnd: '看到这里了。',
    k_badgeEmpty: '慢慢来，它们会在你做事的时候自己亮起。',
    k_roomAlone: '此刻只有你在坐。',
    k_calEmpty: '从今天开始，日历会一天天满起来。',
    k_roomFull: '蒲团已满，稍后再来。',
    e_audio: '音乐暂时放不出来，轻点可重试',
    e_store: '本次记录无法保存，关闭页面后会丢失',
    e_broken: '一部分旧记录读不出来，已按空白开始',
    e_pubFail: '这次没能公开，可稍后再试',
    e_banned: '这条内容暂不支持公开，可以换个说法',
    e_pointsLow: '积分不足，还差 {N} 分',
    e_roomMissing: '这个房间不存在，已返回静坐页',
    e_time: '设备时间似乎有变化，记录可能不准确',
    e_wishEmpty: '先写点什么吧',
    e_newerSchema: '数据版本较新，请刷新页面',
    e_quota: '本地空间已满，本次记录未保存。',
    e_quotaTrim: '本地空间已满，已清理旧缓存腾出位置并保存。',
    e_memMode: '本地空间不足，已切到临时模式，刷新后本次记录会丢失。',
    e_unknownRoute: '这个页面不存在，已回到首页。',
    g_loginNeeded: '这里要先进门，进门后就回到刚才的位置。',
    e_nearQuota: '可以在设置里清理一些旧记录',
    r_checkinTitle: '签到是怎么算的',
    r_checkin: '每天签到记一次，连续天数会累加。断一天不会扣什么，只是从头数起。断签后每月可以用 60 积分补签昨天一次。积分只在这里用，不影响任何排名。',
    r_points: '积分用来补签和换愿签纸皮肤，没有别的用途。它不参与任何排行，也不能兑换实物。',
    r_wall: '墙上的内容来自本机记录和你选择公开的心愿，标有「演示」的是预置示例，不是真实用户。这里没有评论、没有关注，只有一句祝福。',
    r_rankHeat: '按最近 7 天站内的上香、静坐、愿望、共修和公开心愿次数统计，加上寺院本身的基线。它代表这里有多热闹，不代表任何效果。',
    r_rankFulfill: '这里只回顾你自己标记达成的愿望，不按寺院排名，也不说明任何寺院更灵。',
    r_room: '房间里的同席者由本地模拟生成，不是真实用户。你们不需要说话，坐完各自离开。',
    m_room: '当前版本的共修房间由本地模拟生成同席者，不连接真实用户。',
    m_rank: '当前版本的榜单基于本机记录与固定基线计算，不代表真实全站数据。',
    m_asset: '页面插画为程序生成的示意图，非真实场所照片。',
    m_license: '背景音乐来自 Kevin MacLeod（incompetech.com），许可协议为 Creative Commons Attribution 4.0 International License。本站将音频转码压缩以减小体积，并按页面需要调整播放音量与播放时机，未改变曲目内容。',
    m_temple: '寺院信息来自公开资料，仅供参考，不代表任何合作或授权关系。',
    m_age: '建议 14 岁以上使用；未满 18 岁请在监护人指导下使用。',

    /* 愿望与许愿墙操作补充文案 */
    fulfill: '标记达成',
    fulfillTip: '把这一条标记为已达成，它会留在记录里。',
    fulfillOk: '标记达成',
    fulfillCancel: '再等等',
    fulfilledTip: '记下了，愿望达成 +{N} 积分。',
    publish: '公开到许愿墙',
    publishedTip: '已公开，其他人为你祝福时会看到它。',
    retract: '收回这条公开',
    retractedTip: '已从许愿墙收回。',
    del: '删除这条愿望',
    delWishTip: '删除后不会再出现在你的列表里。',
    e_wishMissing: '这条愿望已经不在了。',
    e_wishTooLong: '愿望最多 300 个字，先精简一点。',
    e_wallEmpty: '还没有可以公开的愿望。'
  };

  SY.POINT_LABEL = {
    checkin: '签到', incense: '上香', meditate: '静坐', wish: '写下愿望',
    fulfill: '愿望达成', bless: '送出祝福', co: '共修', badge: '点亮徽章',
    makeup: '补签', skin: '愿签纸皮肤'
  };

  /* 命名空间：所有模块挂载于此，必须在使用前初始化 */
  SY.domain = SY.domain || {};
  SY.pages = SY.pages || {};
})(window);
