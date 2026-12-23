/* NOAH SAJU — v3.2 「말랑 라이트 · 쉬운 설명 레이어」
 * ------------------------------------------------------------------
 *   NOAH.SajuV32
 *     VERSION        3.2.0
 *     TERMS          쉬운 용어 사전(십성 10 · 십성 묶음 5 · 오행 5 · 운 4 · 관계 5 · 구조 8 = 37개)
 *     CATS           용어 사전 분류
 *     term(key)      용어 하나 찾기
 *     factsOf(...)   사주 계산값을 이야기용 사실 묶음으로 정리
 *     story(...)     「내 사주 이야기」 6~8문단(계산값으로 매번 새로 엮는다)
 *     termContext    이 사주에서 그 용어가 뜻하는 바
 *     enhance        결과 화면 맨 위에 한눈에 보기 + 내 사주 이야기 주입
 *     init / onViewChange / openTerm / openDict / setEasyOnly / isEasyOnly
 *
 *  · 새 계산·새 점수는 만들지 않는다. 이미 계산된 값(일간·월지·신강신약·오행·십성·격국·용신·대운·2027 세운)을
 *    일상어 문장으로 엮기만 한다.
 *  · 본문의 용어는 <button class="v32-term">로 감싸고 「풀이」 알약은 ::after로 그려서 기존 글자는 그대로 둔다.
 */
(function (global) {
  'use strict';

  var NH = global.NOAH || (global.NOAH = {});
  var VERSION = '3.2.0';
  var EASY_KEY = 'noah-saju-v32-easy-only';
  var RECENT_KEY = 'noah-saju-v32-recent-terms';
  var RECENT_MAX = 6;

  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function pct1(v) { return (Math.round(Number(v) * 10) / 10) + '%'; }
  function num(v) { return isFinite(Number(v)) ? Math.round(Number(v) * 10) / 10 : 0; }
  /* 받침 판정 — saju-v37.js hasJong()과 같은 규칙(끝의 따옴표·공백은 떼고 본다) */
  function hasJong(word) {
    var s = String(word == null ? '' : word).replace(/[\u2019\u201d'"\s]+$/, '');
    if (!s) return false;
    var c = s.charCodeAt(s.length - 1);
    if (c < 0xAC00 || c > 0xD7A3) return false;
    return ((c - 0xAC00) % 28) !== 0;
  }

  var EL_KO = { 목: '나무', 화: '불', 토: '흙', 금: '쇠', 수: '물' };
  var EL_HANJA = { 목: '木', 화: '火', 토: '土', 금: '金', 수: '水' };
  var EL_PLAIN = {
    목: '새로 시작하고 키우는 힘', 화: '드러내고 열기를 내는 힘', 토: '붙잡고 쌓아 두는 힘',
    금: '정확하게 잘라내는 힘', 수: '흐르고 받아들이는 힘'
  };
  var EL_COLOR = { 목: '#7FB069', 화: '#F08A6E', 토: '#F2B84B', 금: '#8B7CE8', 수: '#5B9BE6' };
  var EL_LIFE = {
    목: '나무처럼 곧게 자라려는 기운이에요. 계획을 세우고 키워 가는 쪽이 잘 맞아요.',
    화: '불처럼 밝히고 드러내는 기운이에요. 표현하거나 활발히 움직일 때 기운이 살아나요.',
    토: '흙처럼 받아들이고 쌓아 두는 기운이에요. 믿음직하고 맡은 일을 끝까지 붙잡아요.',
    금: '쇠처럼 정확하게 잘라내고 정리하는 기운이에요. 기준이 분명하고 꼼꼼한 편이에요.',
    수: '물처럼 흐르고 받아들이는 기운이에요. 생각이 깊고 상황에 따라 유연하게 적응해요.'
  };
  var GROUP_LIFE = {
    비겁: '나와 비슷한 또래와 어깨를 나란히 하며 내 주관을 펴는 힘이에요.',
    식상: '말로, 글로, 손재주로 밖에 내보이는 힘이에요.',
    재성: '돈과 결과를 다루고 살림을 꾸려 가는 힘이에요.',
    관성: '규칙·책임·맡은 자리를 지켜내는 힘이에요.',
    인성: '배우고 받아들이고 나를 채우는 힘이에요.'
  };
  var GOD_GROUP = {
    비견: '비겁', 겁재: '비겁', 식신: '식상', 상관: '식상', 편재: '재성', 정재: '재성',
    편관: '관성', 정관: '관성', 편인: '인성', 정인: '인성'
  };
  var GROUP_GODS = {
    비겁: ['비견', '겁재'], 식상: ['식신', '상관'], 재성: ['편재', '정재'],
    관성: ['편관', '정관'], 인성: ['편인', '정인']
  };

  /* ---------- 용어 사전(37개) ---------- */
  /* one: 한 줄 뜻 · life: 생활 비유 · cat: 분류 */
  var TERMS = [
    { key: '비견', ko: '비견', hanja: '比肩', cat: '십성',
      one: '나와 같은 기운이에요 — 내 주관과 고집을 뜻해요.',
      life: '친구와 어깨를 나란히 견주는 느낌이에요. 남이 뭘 하면 “나도” 하고 싶어지는 마음이에요.' },
    { key: '겁재', ko: '겁재', hanja: '劫財', cat: '십성',
      one: '나와 같은 기운인데, 더 밀어붙이고 쟁취하는 쪽이에요.',
      life: '놀이터에서 먼저 공을 잡으려는 기세예요. 추진력은 좋지만 과하면 주변과 부딪혀요.' },
    { key: '식신', ko: '식신', hanja: '食神', cat: '십성',
      one: '먹고 만들고 표현하는, 여유로운 재주 기운이에요.',
      life: '맛있는 요리를 천천히 해 먹으며 주변에도 권하는 느낌이에요.' },
    { key: '상관', ko: '상관', hanja: '傷官', cat: '십성',
      one: '틀을 깨고 재치 있게 표현하는 기운이에요.',
      life: '회의에서 “근데 이건 이렇게 하면 더 낫지 않아요?” 하고 말하는 사람이에요.' },
    { key: '편재', ko: '편재', hanja: '偏財', cat: '십성',
      one: '돈과 기회를 넓게 보는, 활동적인 재물 기운이에요.',
      life: '시장을 한 바퀴 돌며 어디에 기회가 있는지 빨리 알아채는 눈이에요.' },
    { key: '정재', ko: '정재', hanja: '正財', cat: '십성',
      one: '꾸준히 모으고 관리하는, 성실한 재물 기운이에요.',
      life: '용돈기입장을 적어 가며 한 달 살림을 계획하는 느낌이에요.' },
    { key: '편관', ko: '편관', hanja: '偏官', cat: '십성',
      one: '압박을 견디고 돌파하는, 강한 책임과 도전의 기운이에요.',
      life: '마감이 몰려도 일단 해내는, 소방관 같은 기세예요.' },
    { key: '정관', ko: '정관', hanja: '正官', cat: '십성',
      one: '규칙과 질서, 맡은 역할을 지키는 기운이에요.',
      life: '반장이 출석부를 챙기고 규칙을 지키는 느낌이에요.' },
    { key: '편인', ko: '편인', hanja: '偏印', cat: '십성',
      one: '남과 다른 방식으로 배우고 파고드는 기운이에요.',
      life: '남들이 안 보는 책을 꽂혀서 끝까지 읽는 사람이에요.' },
    { key: '정인', ko: '정인', hanja: '正印', cat: '십성',
      one: '받아들이고 배우고 챙기는, 든든한 보호의 기운이에요.',
      life: '밖에서 지쳐 왔을 때 나를 채워 주는 도시락 같은 힘이에요.' },
    { key: '비겁', ko: '비겁', hanja: '比劫', cat: '십성',
      one: '비견·겁재를 합친 묶음 — 주관과 추진력이에요.',
      life: '친구·동료와 어깨를 나란히 하는 힘이에요.' },
    { key: '식상', ko: '식상', hanja: '食傷', cat: '십성',
      one: '식신·상관을 합친 묶음 — 표현하고 만들어 내는 힘이에요.',
      life: '말로, 글로, 손재주로 밖에 내보이는 힘이에요.' },
    { key: '재성', ko: '재성', hanja: '財星', cat: '십성',
      one: '편재·정재를 합친 묶음 — 돈과 결과를 다루는 힘이에요.',
      life: '용돈을 벌고 쓰고 모으는 살림의 힘이에요.' },
    { key: '관성', ko: '관성', hanja: '官星', cat: '십성',
      one: '편관·정관을 합친 묶음 — 규칙·책임·자리를 지키는 힘이에요.',
      life: '학교·회사에서 맡은 역할을 해내는 힘이에요.' },
    { key: '인성', ko: '인성', hanja: '印星', cat: '십성',
      one: '편인·정인을 합친 묶음 — 배우고 받아들이고 채우는 힘이에요.',
      life: '책을 읽고, 조언을 듣고, 밥을 챙겨 먹으며 채우는 힘이에요.' },

    { key: '목', ko: '목', hanja: '木', cat: '오행',
      one: '나무처럼 새로 시작하고 쑥쑥 키우는 기운이에요.',
      life: '화분에 씨앗을 심어 매일 물 주며 키우는 느낌이에요.' },
    { key: '화', ko: '화', hanja: '火', cat: '오행',
      one: '불처럼 밝히고 드러내고 열기를 내는 기운이에요.',
      life: '촛불을 켜서 방을 환하게 만드는 느낌이에요.' },
    { key: '토', ko: '토', hanja: '土', cat: '오행',
      one: '흙처럼 받아들이고 쌓아 두고 중심을 잡는 기운이에요.',
      life: '뭐든 받아서 키워 내는 든든한 텃밭 같은 바닥이에요.' },
    { key: '금', ko: '금', hanja: '金', cat: '오행',
      one: '쇠처럼 정확하게 잘라내고 정리하는 기운이에요.',
      life: '가위로 깔끔하게 자르고 정리정돈하는 느낌이에요.' },
    { key: '수', ko: '수', hanja: '水', cat: '오행',
      one: '물처럼 흐르고 받아들이고 생각을 이어 가는 기운이에요.',
      life: '물길이 막힌 곳을 피해 알아서 흘러가는 느낌이에요.' },

    { key: '대운', ko: '대운', hanja: '大運', cat: '운',
      one: '10년마다 바뀌는 큰 계절이에요.',
      life: '인생의 계절이 봄에서 여름으로 넘어가듯, 10년 단위로 분위기가 바뀌어요.' },
    { key: '세운', ko: '세운', hanja: '歲運', cat: '운',
      one: '1년마다 바뀌는 그해 날씨예요.',
      life: '올해는 비가 많이 오는 해인지 맑은 해인지 — 한 해의 날씨예요.' },
    { key: '월운', ko: '월운', hanja: '月運', cat: '운',
      one: '한 달마다 바뀌는 달별 기운이에요.',
      life: '한 달 달력의 “이번 달 날씨 예보”라고 보면 돼요.' },
    { key: '일진', ko: '일진', hanja: '日辰', cat: '운',
      one: '오늘 하루의 간지와 기운이에요.',
      life: '오늘 날짜의 일기예보예요. 오늘의 운세는 이 글자에서 나와요.' },

    { key: '합', ko: '합', hanja: '合', cat: '관계',
      one: '두 글자가 서로 끌어당겨 묶이는 관계예요.',
      life: '서로 손잡고 붙어 있는 느낌이에요 — 좋게는 협력, 가끔은 엉켜서 답답해요.' },
    { key: '충', ko: '충', hanja: '沖', cat: '관계',
      one: '두 글자가 정반대로 부딪히는 관계예요.',
      life: '문이 서로 반대로 열려 부딪히는 느낌이에요 — 움직임·변화의 신호예요.' },
    { key: '형', ko: '형', hanja: '刑', cat: '관계',
      one: '서로 마찰과 절차 문제를 만드는 관계예요.',
      life: '옆자리 사람과 팔꿈치가 계속 부딪히는 느낌이에요.' },
    { key: '파', ko: '파', hanja: '破', cat: '관계',
      one: '이어져 있던 것이 어긋나거나 깨지기 쉬운 관계예요.',
      life: '접착해 둔 자리에 금이 가는 느낌이에요 — 미리 확인하면 막을 수 있어요.' },
    { key: '해', ko: '해', hanja: '害', cat: '관계',
      one: '겉으로는 괜찮은데 속으로 서운함이 쌓이기 쉬운 관계예요.',
      life: '말 한마디에 은근히 서운해지는 사이예요.' },

    { key: '일간', ko: '일간', hanja: '日干', cat: '구조',
      one: '태어난 날의 천간 — 나 자신을 대표하는 기운이에요.',
      life: '내 이름표 같은 글자예요. 사주에서 “나”를 말할 때 이 글자를 봐요.' },
    { key: '일지', ko: '일지', hanja: '日支', cat: '구조',
      one: '태어난 날의 지지 — 내 자리이자 배우자 자리예요.',
      life: '내가 앉는 의자 같은 자리예요.' },
    { key: '월지', ko: '월지', hanja: '月支', cat: '구조',
      one: '태어난 달의 지지 — 계절과 사회 속 나의 그릇이에요.',
      life: '내가 태어난 계절의 날씨가 담긴 자리예요.' },
    { key: '신강', ko: '신강', hanja: '身强', cat: '구조',
      one: '내 기운이 넘치는 편이라 주관이 센 상태예요.',
      life: '에너지가 넘쳐서 “내가 하겠다” 하고 밀고 나가는 편이에요.' },
    { key: '신약', ko: '신약', hanja: '身弱', cat: '구조',
      one: '내 기운이 조금 부족해 지지가 필요한 상태예요.',
      life: '혼자 무거운 짐을 들기보다 같이 드는 사람이 있을 때 잘 나가는 편이에요.' },
    { key: '격국', ko: '격국', hanja: '格局', cat: '구조',
      one: '사주의 “성격 유형” 같은 틀이에요 — 월지를 중심으로 정해요.',
      life: '반장형·탐구형·실속형처럼 기본 틀을 한 단어로 부르는 이름표예요.' },
    { key: '용신', ko: '용신', hanja: '用神', cat: '구조',
      one: '이 사주에 힘을 보태 주는 고마운 기운이에요.',
      life: '지친 날에 딱 맞는 위로 한 잔 — 나에게 그런 역할을 하는 기운이에요.' },
    { key: '기신', ko: '기신', hanja: '忌神', cat: '구조',
      one: '이 사주에서 조금 과해지기 쉬운, 주의할 기운이에요.',
      life: '피하라는 뜻이 아니에요 — 매운 음식을 조금만 먹듯, 과하게 쓰지 않으면 돼요.' }
  ];
  var TERM_MAP = {};
  TERMS.forEach(function (t) { TERM_MAP[t.key] = t; TERM_MAP[t.ko] = t; });
  var CATS = ['전체', '십성', '오행', '운', '관계', '구조'];
  var EXTRA_CTX = {};

  function term(key) { return TERM_MAP[key] || null; }

  /* v3.3: 사전 확장 — 새 용어를 사전에 더하고, 그 용어의 「이 사주에서는」 풀이를 붙인다. */
  function addTerms(list) {
    var added = 0;
    (list || []).forEach(function (t) {
      if (!t || !t.key || TERM_MAP[t.key]) return;
      TERMS.push(t);
      TERM_MAP[t.key] = t;
      if (t.ko) TERM_MAP[t.ko] = t;
      if (typeof t.ctx === 'function') EXTRA_CTX[t.key] = t.ctx;
      added++;
    });
    return added;
  }

  /* ---------- 글쓰기 도우미 ---------- */
  var M_OPEN = '\u0001', M_CLOSE = '\u0002';
  function T(k) { return M_OPEN + k + M_CLOSE; }
  function renderMarkers(s) {
    return String(s).replace(/\u0001([^\u0001\u0002]+)\u0002/g, function (_, k) {
      var t = term(k);
      if (!t) return k;
      return '<button type="button" class="v32-term" data-term="' + esc(t.key) + '" aria-label="' + esc(t.ko) + ' 풀이 보기">' + esc(t.ko) + '</button>';
    });
  }
  function stripMarkers(s) { return String(s).replace(/\u0001([^\u0001\u0002]+)\u0002/g, '$1'); }

  function topicOf(f) { return f.name ? f.name + ' 님은' : '이 사주는'; }
  function subjOf(f) { return f.name ? f.name + ' 님' : '이 사주'; }
  var LABEL = function (b, k) {
    if (!b || !b.points) return '';
    for (var i = 0; i < b.points.length; i++) if (b.points[i].k === k) return b.points[i].t || '';
    return '';
  };
  function sentSplit(s) {
    s = String(s || '');
    var m = s.match(/^(.+?[.!?])\s*(.*)$/);
    if (m) return [m[1], m[2] || ''];
    return [s, ''];
  }
  function shortLine(s, max) {
    s = String(s || '').trim();
    if (s.length <= max) return s;
    var cut = s.slice(0, max);
    var sp = Math.max(cut.lastIndexOf(' '), cut.lastIndexOf(','), cut.lastIndexOf('·'));
    if (sp > max * 0.5) cut = cut.slice(0, sp);
    return cut.replace(/[\s,·]+$/, '') + '…';
  }

  /* ---------- 사실 묶음 ---------- */
  function factsOf(r, a, interp, tl, ny) {
    var f = (interp && interp.facts) || {};
    var easy = (interp && interp.easy) || null;
    var briefing = (interp && interp.briefing) || null;
    var input = (r && r.input) || {};
    var s = (a && a.strength) || {};
    var groups = {};
    if (f.groups) {
      Object.keys(f.groups).forEach(function (k) { groups[k] = num(f.groups[k]); });
    } else if (s.groups) {
      var map = { biGyeop: '비겁', inSeong: '인성', sikSang: '식상', jaeSeong: '재성', gwanSeong: '관성' };
      Object.keys(map).forEach(function (k) { if (s.groups[k]) groups[map[k]] = num(s.groups[k].ratio); });
    }
    var elements = {};
    if (f.elements) {
      Object.keys(f.elements).forEach(function (k) { elements[k] = num(f.elements[k]); });
    } else if (a && a.elementPower) {
      a.elementPower.forEach(function (e) { elements[e.element] = num(e.ratio); });
    }
    var strongGroup = '', weakGroup = '', gv = -1, wv = 999;
    Object.keys(groups).forEach(function (k) { if (groups[k] > gv) { gv = groups[k]; strongGroup = k; } if (groups[k] < wv) { wv = groups[k]; weakGroup = k; } });
    var strongEl = '', weakEl = '', ev = -1, wv2 = 999;
    Object.keys(elements).forEach(function (k) { if (elements[k] > ev) { ev = elements[k]; strongEl = k; } if (elements[k] < wv2) { wv2 = elements[k]; weakEl = k; } });

    var eokbu = f.eokbu || (a && a.yongsin && a.yongsin.eokbu && a.yongsin.eokbu.element) || '';
    var johu = f.johu || (a && a.yongsin && a.yongsin.johu && a.yongsin.johu.element) || '';
    var giEl = (a && a.yongsin && a.yongsin.eokbu && a.yongsin.eokbu.helpers && a.yongsin.eokbu.helpers.gi && a.yongsin.eokbu.helpers.gi.element) || '';

    var cur = null;
    if (tl && tl.daeun && tl.daeun.current && typeof tl.daeun.current === 'object') {
      cur = tl.daeun.current;
    } else if (tl && tl.today && tl.today.daeun) {
      cur = tl.today.daeun;
    }

    return {
      name: String(input.name || '').trim(),
      who: String(input.name || '').trim(),
      gender: input.gender === 'female' ? '여성' : '남성',
      unknownTime: !!input.unknownTime,
      solar: r && r.solar ? (r.solar.year + '. ' + r.solar.month + '. ' + r.solar.day + '.') : '',
      dayKo: f.dayKo || (a && a.dayKo) || '',
      dayHanja: f.dayHanja || (a && a.dayHanja) || '',
      dayEl: f.dayEl || (a && a.dayElement) || '',
      yy: f.yy || (a && a.dayYinYang) || '',
      monthKo: f.monthKo || (a && a.season && a.season.branchKo) || '',
      monthHanja: (r && r.pillars && r.pillars.month && r.pillars.month.branchHanja) || '',
      season: f.season || (a && a.season && a.season.label) || '',
      strength: f.strength || s.verdict || '',
      strengthScore: num(f.strengthScore || (s.traditional && s.traditional.score) || 0),
      modern: f.modern || (s.modern && s.modern.label) || '',
      modernRatio: num(s.modern && s.modern.ratio),
      gyeok: f.gyeok || (a && a.gyeokguk && a.gyeokguk.name) || '',
      gyeokHanja: f.gyeokHanja || (a && a.gyeokguk && a.gyeokguk.hanja) || '',
      gyeokStrength: (a && a.gyeokguk && a.gyeokguk.strength) || '',
      eokbu: eokbu, johu: johu, gi: giEl,
      groups: groups, elements: elements,
      strongGroup: strongGroup, weakGroup: weakGroup,
      strongEl: strongEl, weakEl: weakEl,
      easy: easy, briefing: briefing,
      daeun: cur,
      today: (tl && tl.today) || null,
      seun: (ny && ny.seun) || null,
      ny: ny || null,
      relations: (a && a.relations && a.relations.all) || [],
      dayPillar: (r && r.pillars && r.pillars.day && r.pillars.day.ko) || '',
      monthPillar: (r && r.pillars && r.pillars.month && r.pillars.month.ko) || ''
    };
  }

  function strengthLine(f) {
    var lab = f.strength || '';
    var score = f.strengthScore ? ' (옛 방식 ' + num(f.strengthScore) + '점)' : '';
    var base;
    if (lab === '신강') base = '타고난 힘이 조금 센 편이에요' + score + '. 내 주관이 분명하고, 하기로 마음먹으면 밀고 나가는 힘이 있어요. 대신 남에게도 내 기준을 그대로 들이밀기 쉬워요.';
    else if (lab === '신약') base = '타고난 힘이 조금 여린 편이에요' + score + '. 혼자 무거운 걸 들기보다, 함께할 사람이나 든든한 환경이 있을 때 훨씬 잘 풀려요.';
    else if (lab === '중화') base = '타고난 힘은 딱 중간이에요' + score + '. 어느 한쪽으로 치우치지 않아서, 균형을 잡고 정리하는 감각이 좋아요.';
    else base = '타고난 힘은 ' + (lab || '고른 편') + '이에요' + score + '.';
    if (f.modern && f.strength && f.modern !== f.strength) {
      base += ' (요즘 방식으로 보면 ' + f.modern + ' 쪽으로도 갈려요 — 두 방법이 비슷한 결과를 내는 경우가 많아요.)';
    }
    return base;
  }

  /* ---------- 내 사주 이야기 (6~8문단) ---------- */
  function story(r, a, interp, tl, ny) {
    if (!a && NH.SajuAnalysis && r) { try { a = NH.SajuAnalysis.analyze(r); } catch (e) { a = null; } }
    if (!interp && a && NH.SajuInterpretation) { try { interp = NH.SajuInterpretation.build(r, a, { intensity: 5 }); } catch (e) { interp = null; } }
    if (!tl && a && NH.SajuTimeline) { try { tl = NH.SajuTimeline.build(r, a, { date: todayParts() }); } catch (e) { tl = null; } }
    if (!ny && a && NH.SajuNewYear) { try { ny = NH.SajuNewYear.build(r, a); } catch (e) { ny = null; } }

    var f = factsOf(r, a, interp, tl, ny);
    var easy = f.easy || {};
    var blocks = (easy && easy.blocks) || [];
    var b0 = blocks[0], b1 = blocks[1], b2 = blocks[2];
    var paras = [];
    var topic = topicOf(f);

    /* 1. 첫인상 */
    var p1 = '';
    if (easy.oneLiner) p1 += easy.oneLiner + ' ';
    p1 += topic + ' 태어난 날의 기운을 어려운 말 없이 차근차근 풀어 볼게요. ' +
      '이 이야기는 ' + T('일간') + '·' + T('월지') + '·' + T('격국') + '·' + T('용신') + ' 같은 계산값을 일상어로 풀어 쓴 거예요.';
    paras.push({ tone: 'p1', text: p1 });

    /* 2. 일간 · 월지 · 강약 */
    var p2 = '';
    if (f.dayKo) {
      p2 += '태어난 날의 천간을 ' + T('일간') + '이라고 해요. ' + topic + ' ' + (f.dayHanja || '') + ' ' + f.dayKo + (f.dayEl ? '(' + f.dayEl + ')' : '') + ' 일간이에요. ';
      if (EL_LIFE[f.dayEl]) p2 += EL_LIFE[f.dayEl] + ' ';
      if (f.yy) p2 += (f.yy === '음' ? '음(陰) 기운이라 차분하고 안쪽을 살피는 쪽이에요. ' : '양(陽) 기운이라 활발하고 바깥으로 뻗는 쪽이에요. ');
    }
    if (f.monthKo) {
      p2 += '태어난 달의 ' + T('월지') + ' 자리는 ' + f.monthKo + (f.monthHanja ? '(' + f.monthHanja + ')' : '') + (hasJong(f.monthKo) ? '이라서 ' : '라서 ') + (f.season || '계절') + ' 기운이 담겨 있어요. ';
    }
    var stKey = /신강/.test(f.strength) ? '신강' : /신약/.test(f.strength) ? '신약' : '';
    p2 += stKey ? '이 사주를 ' + T(stKey) + ' 쪽으로 보면 — ' + strengthLine(f) : strengthLine(f);
    paras.push({ tone: 'p2', text: p2 });

    /* 3. 가장 큰 기운 */
    var p3 = '';
    if (f.strongGroup) {
      p3 += '다섯 성질 중에서는 ' + T(f.strongGroup) + '이 가장 세요 — ' + pct1(f.groups[f.strongGroup]) + '를 차지해요. ' + GROUP_LIFE[f.strongGroup] + ' ';
      var sp = LABEL(b0, '제일 센 기운');
      if (sp) p3 += sp + ' ';
    }
    if (f.strongEl) {
      p3 += '오행으로 보면 ' + T(f.strongEl) + '(' + EL_KO[f.strongEl] + ') 기운이 ' + pct1(f.elements[f.strongEl]) + '로 가장 많아요. ' + EL_PLAIN[f.strongEl] + '이 가장 두터운 셈이에요.';
    }
    paras.push({ tone: 'p3', text: p3 });

    /* 4. 가장 약한 기운 + 용신 */
    var p4 = '';
    if (f.weakGroup) {
      p4 += T(f.weakGroup) + ' 쪽은 ' + pct1(f.groups[f.weakGroup]) + '로 가장 적어요. ' + GROUP_LIFE[f.weakGroup] + ' ';
      p4 += '이 부분은 혼자 억지로 만들기보다, 사람이나 환경, 작은 습관으로 채워 주는 편이 훨씬 편해요. ';
    }
    if (f.eokbu) {
      var yongTxt = T(f.eokbu) + '(' + EL_KO[f.eokbu] + ')';
      if (f.johu && f.johu !== f.eokbu) yongTxt += ', 조후 관점에서는 ' + T(f.johu) + '(' + EL_KO[f.johu] + ') 기운';
      p4 += '이 사주에 힘을 보태 주는 ' + T('용신') + '은 ' + yongTxt + ' 기운이에요. 일상에서는 ' + EL_PLAIN[f.eokbu] + '을 조금 더 챙겨 주면 좋아요.';
    }
    paras.push({ tone: 'p4', text: p4 });

    /* 5. 일·공부·돈 */
    var p5 = '일·공부·돈은 ' + T('식상') + '과 ' + T('재성') + '이 어떻게 쓰이는지로 봐요. ';
    if (b1 && b1.lead) {
      p5 += b1.lead + ' ';
      var work = LABEL(b1, '일하는 순서') || LABEL(b1, '타고난 성격 유형');
      if (work) p5 += work + ' ';
      var money = LABEL(b1, '돈 쓰는 스타일');
      if (money) p5 += money;
    } else {
      p5 += '일할 때는 먼저 정리한 뒤 움직이는 쪽이 잘 맞아요.';
    }
    paras.push({ tone: 'p5', text: p5.trim() });

    /* 6. 사람과 조심할 버릇 */
    var p6 = '사람 사이는 ' + T('일지') + '와 ' + T('관성') + ' 쪽을 함께 봐요. ';
    if (b2 && b2.lead) {
      p6 += b2.lead + ' ';
      var close = LABEL(b2, '가까운 사이');
      if (close) p6 += close + ' ';
      var watch = LABEL(b2, '조심할 버릇') || easy.caution || '';
      if (watch) p6 += '조심할 버릇은 ' + watch;
    } else {
      p6 += '사람 사이에서는 먼저 다가가기보다 상대를 살피는 편이에요.';
    }
    paras.push({ tone: 'p6', text: p6.trim() });

    /* 7. 격국 · 기신 */
    var p7 = '';
    if (f.gyeok) {
      var typeLine = LABEL(b1, '타고난 성격 유형');
      p7 += '이 사주의 ' + T('격국') + '은 ' + f.gyeok + (f.gyeokHanja ? '(' + f.gyeokHanja + ')' : '') + '이에요. ';
      if (typeLine) p7 += typeLine + ' ';
      else p7 += '월지 ' + f.monthKo + '을 중심으로 정해지는 기본 틀 같은 이름표예요. ';
    }
    if (f.gi) {
      p7 += '조금 조심할 ' + T('기신') + '은 ' + T(f.gi) + '(' + EL_KO[f.gi] + ')이에요 — 이 기운을 없애라는 뜻이 아니라, 한 번에 몰아 쓰거나 과하게 기대지 말라는 신호로 보면 돼요.';
    }
    paras.push({ tone: 'p7', text: p7.trim() || '사주의 기본 틀은 월지를 중심으로 정해요.' });

    /* 8. 지금 흐름과 2027 */
    var p8 = '';
    if (f.daeun) {
      var d = f.daeun;
      p8 += '지금은 ' + (d.ageRange || (d.order + '번째')) + ' ' + T('대운') + ' “' + (d.ko || '') + '” 시기예요';
      if (d.theme) p8 += ' — 분위기는 ‘' + (typeof d.theme === 'string' ? d.theme : d.theme.title || '') + '’';
      var fitV = d.fit && typeof d.fit === 'object' ? (d.fit.verdict || '') : d.fit;
      if (fitV) p8 += ', 내게 ' + fitV + ' 쪽';
      p8 += '. 대운은 10년마다 바뀌는 큰 계절이라고 보면 돼요. ';
    }
    if (f.seun) {
      var sn = f.seun;
      p8 += '2027 ' + (sn.ko || '정미') + '년은 ' + T('세운') + ' ' + (sn.ko || '') + '로, 천간 ' + (sn.stemGod || '') + '·지지 ' + (sn.branchGod || '') + '의 기운이 들어와요. ';
      var ny = f.ny;
      if (ny && ny.summary) p8 += ny.summary + ' ';
      if (ny && ny.goodMonths && ny.goodMonths.length && ny.badMonths && ny.badMonths.length) {
        var gm = ny.goodMonths.map(function (m) { return (m.label || m.month + '월'); }).join('·');
        var bm = ny.badMonths.map(function (m) { return (m.label || m.month + '월'); }).join('·');
        p8 += '기운이 잘 맞는 달은 ' + gm + ', 조금 조심할 달은 ' + bm + '이에요.';
      }
    } else if (f.today && f.today.year) {
      p8 += '올해 ' + (f.today.year.year || '') + '년은 ' + (f.today.year.ko || '') + '년, ' + (f.today.year.fit || '') + ' 쪽 흐름이에요.';
    }
    paras.push({ tone: 'p8', text: p8.trim() || '흐름은 해마다 조금씩 바뀌어요.' });

    var out = paras.map(function (p, i) {
      return { no: i + 1, tone: p.tone, text: stripMarkers(p.text), html: renderMarkers(p.text) };
    });
    return { version: VERSION, count: out.length, paragraphs: out, facts: f };
  }

  function todayParts() {
    var d = new Date();
    return { year: d.getFullYear(), month: d.getMonth() + 1, day: d.getDate() };
  }

  /* ---------- 이 사주에서 무슨 뜻인지 ---------- */
  function rankOf(vals, key) {
    var arr = Object.keys(vals).map(function (k) { return [k, vals[k]]; });
    arr.sort(function (a, b) { return b[1] - a[1]; });
    for (var i = 0; i < arr.length; i++) if (arr[i][0] === key) return i + 1;
    return 0;
  }
  function termContext(key, f) {
    if (!f) return '';
    var t = term(key);
    if (!t) return '';
    if (EXTRA_CTX[key]) {
      try { var xc = EXTRA_CTX[key](f); if (xc) return xc; } catch (e) { }
    }
    var topic = subjOf(f);
    if (t.cat === '십성') {
      if (GOD_GROUP[key]) {
        var g = GOD_GROUP[key];
        var v = f.groups[g];
        var r = rankOf(f.groups, g);
        var s = '이 사주에서 ' + key + '는 ' + g + ' 묶음이에요. ' + g + ' 세력은 ' + pct1(v) + '로 다섯 묶음 중 ' + r + '번째예요.';
        if (f.strongGroup === g) s += ' 이 사주에서 가장 큰 기운이라, ' + GROUP_LIFE[g] + ' 이쪽이 잘 맞아요.';
        else if (f.weakGroup === g) s += ' 이 사주에서 가장 작은 기운이라, 억지로 키우기보다 사람이나 환경으로 채워 주는 편이 좋아요.';
        return s;
      }
      var gv = f.groups[key];
      var rr = rankOf(f.groups, key);
      var out = '이 사주에서 ' + key + ' 묶음의 세력은 ' + pct1(gv) + '예요(' + rr + '번째). ' + GROUP_LIFE[key];
      out += ' 이 묶음에는 ' + GROUP_GODS[key].join('·') + '이 들어 있어요.';
      if (f.strongGroup === key) out += ' 가장 큰 기운이에요.';
      if (f.weakGroup === key) out += ' 가장 작은 기운이에요.';
      return out;
    }
    if (t.cat === '오행') {
      var ev = f.elements[key];
      var er = rankOf(f.elements, key);
      var eo = '이 사주에서 ' + EL_KO[key] + '(' + EL_HANJA[key] + ') 기운은 ' + pct1(ev) + '로 다섯 기운 중 ' + er + '번째예요. ' + EL_PLAIN[key] + '을 뜻해요.';
      if (f.strongEl === key) eo += ' 가장 두터운 기운이에요.';
      if (f.weakEl === key) eo += ' 가장 얇은 기운이에요.';
      if (f.eokbu === key) eo += ' 이 사주에 힘을 보태 주는 용신 쪽 기운이에요.';
      if (f.gi === key) eo += ' 과하게 쓰지 않는 게 좋은 기신 쪽 기운이에요.';
      return eo;
    }
    if (t.cat === '운') {
      var d = f.daeun, tl = f.today;
      if (key === '대운') {
        if (!d) return '대운은 10년마다 바뀌는 큰 흐름이에요.';
        var dvf = d.fit && typeof d.fit === 'object' ? (d.fit.verdict || '') : (d.fit || '');
        return '이 사주는 지금 ' + (d.ageRange || d.order + '번째') + ' 대운 “' + d.ko + '” 시기예요. 분위기는 ‘' + (typeof d.theme === 'string' ? d.theme : (d.theme && d.theme.title) || '') + '’, 내게 ' + dvf + ' 쪽으로 풀려요.';
      }
      if (key === '세운') {
        if (f.seun) return '2027 ' + f.seun.ko + '년 세운은 천간 ' + f.seun.stemGod + '·지지 ' + f.seun.branchGod + '이에요. “' + (f.ny && f.ny.nickname ? f.ny.nickname : f.seun.themeTitle || '') + '” 쪽으로 읽어요.';
        if (tl && tl.year) return '올해 ' + tl.year.year + '년 세운은 ' + tl.year.ko + '년으로, ' + tl.year.flow;
        return '세운은 그해의 기운이에요.';
      }
      if (key === '월운') {
        if (tl && tl.month) return '이번 달(' + tl.month.name + ' ' + tl.month.ko + '월)은 천간 ' + tl.month.stemGod + '·지지 ' + tl.month.branchGod + '이 들어와요. ' + (tl.theme ? tl.theme.title + ' 흐름이에요.' : '');
        return '월운은 한 달마다 바뀌는 기운이에요.';
      }
      if (key === '일진') {
        if (tl && tl.day) return '오늘 ' + tl.date + ' 일진은 ' + tl.day.ko + '(' + tl.day.hanja + ')으로, 천간 ' + tl.day.stemGod + '·지지 ' + tl.day.branchGod + '이에요. ' + (tl.day.headline || '');
        return '일진은 오늘 하루의 기운이에요.';
      }
      return '';
    }
    if (t.cat === '관계') {
      var names = { 합: ['합', '천간합', '육합', '삼합', '방합', '가합'], 충: ['충'], 형: ['형'], 파: ['파'], 해: ['해'] };
      var list = (f.relations || []).filter(function (x) { return (names[key] || [key]).some(function (w) { return String(x.type || '').indexOf(w) >= 0 || String(x.name || '').indexOf(w) >= 0; }); });
      if (!list.length) return '이 사주 원국에는 ‘' + key + '’ 관계가 잡혀 있지 않아요 — 없는 것도 그대로 읽어 주는 정보예요.';
      return '이 사주 원국에는 ‘' + key + '’ 관계가 ' + list.length + '개 있어요: ' + list.slice(0, 3).map(function (x) { return x.name; }).join(', ') + (list.length > 3 ? ' 등' : '') + '.';
    }
    /* 구조 */
    var dayP = f.dayHanja ? f.dayHanja + ' ' + f.dayKo : f.dayKo;
    if (key === '일간') return topic + '의 일간은 ' + (dayP || '-') + (f.dayEl ? '(' + f.dayEl + ')' : '') + '이에요. ' + (EL_LIFE[f.dayEl] || '');
    if (key === '일지') {
      var dj = (f.dayPillar || '').length > 1 ? f.dayPillar.slice(1) : '';
      return topic + '의 일지는 ' + (dj ? dj + '(' + (f.dayPillar || '') + ')' : '-') + '이에요 — 내가 앉는 의자이자 가까운 사람이 들어오는 자리예요.';
    }
    if (key === '월지') return '이 사주는 ' + (f.monthKo || '-') + (f.monthHanja ? '(' + f.monthHanja + ')' : '') + '월에 태어났어요 — ' + (f.season || '계절') + ' 기운이 깔려 있어요.';
    if (key === '신강' || key === '신약') {
      var lab = f.strength || '';
      return '이 사주는 ' + (lab || '-') + (f.strengthScore ? ' ' + num(f.strengthScore) + '점' : '') + '으로 나와요' + (f.modern && f.modern !== lab ? ' (요즘 방식은 ' + f.modern + ').' : '.') + (key === f.strength.replace(' ', '') ? ' 이 사주에 해당해요.' : '');
    }
    if (key === '격국') return '이 사주의 격국은 ' + (f.gyeok || '-') + (f.gyeokHanja ? '(' + f.gyeokHanja + ')' : '') + '이에요' + (f.gyeokStrength ? ' — ' + f.gyeokStrength + ' 정도로 봐요.' : '.');
    if (key === '용신') return f.eokbu ? '이 사주에 힘을 보태 주는 용신은 ' + EL_KO[f.eokbu] + '(' + EL_HANJA[f.eokbu] + ')이에요' + (f.johu && f.johu !== f.eokbu ? ', 조후 관점은 ' + EL_KO[f.johu] : ', 조후 관점도 같아요') + '.' : '이 사주는 힘이 고른 편이라 용신을 단정하기 어려워요.';
    if (key === '기신') return f.gi ? '이 사주에서 조금 과해지기 쉬운 기운은 ' + EL_KO[f.gi] + '(' + EL_HANJA[f.gi] + ')이에요 — 쓰지 말라는 게 아니라 한 번에 몰아 쓰지 말라는 신호예요.' : '기신은 사주에 따라 뚜렷하지 않을 수 있어요.';
    return '';
  }

  /* ---------- 결과 화면 HTML ---------- */
  function heroHTML(st) {
    var f = st.facts;
    var line = (f.easy && f.easy.nickname) || (f.briefing && f.briefing.core) || (f.dayEl ? EL_KO[f.dayEl] + ' 기운이 바탕인 사주' : '내 사주 이야기');
    var tags = (f.easy && f.easy.tags) || [];
    var cls = ['t-peach', 't-lav', 't-mint', 't-sky', 't-butter', 't-rose'];
    var tHTML = tags.slice(0, 4).map(function (t, i) { return '<span class="v32-hero-tag ' + cls[i % cls.length] + '">' + esc(t) + '</span>'; }).join('');
    return '<section class="v32-hero" id="v32Hero" aria-labelledby="v32HeroLine">' +
      '<div class="v32-hero-kicker">한 줄로 말하면</div>' +
      '<h2 class="v32-hero-line" id="v32HeroLine">' + esc(line) + '</h2>' +
      (tHTML ? '<div class="v32-hero-tags">' + tHTML + '</div>' : '') +
      '</section>';
  }

  function flowHTML(f) {
    var order = ['목', '화', '토', '금', '수'];
    var total = 0;
    order.forEach(function (k) { total += Number(f.elements[k] || 0); });
    if (!total) return '';
    var bar = order.map(function (k) {
      var w = Math.max(2, Math.round(Number(f.elements[k] || 0) / total * 100));
      return '<i style="width:' + w + '%;background:' + EL_COLOR[k] + '"></i>';
    }).join('');
    var legend = order.map(function (k) {
      return '<span><i style="background:' + EL_COLOR[k] + '"></i>' + EL_KO[k] + ' <b>' + pct1(f.elements[k]) + '</b></span>';
    }).join('');
    return '<section class="v32-flow" id="v32Flow" aria-label="타고난 기운 한눈에">' +
      '<div class="v32-flow-head">타고난 기운 한눈에 <span>5가지 기운</span></div>' +
      '<div class="v32-flow-bar" role="img" aria-label="오행 비율">' + bar + '</div>' +
      '<div class="v32-flow-legend">' + legend + '</div>' +
      '</section>';
  }

  function cardsHTML(st) {
    var f = st.facts;
    var easy = f.easy || {};
    var blocks = easy.blocks || [];
    var cards = [];
    if (f.strongGroup) {
      cards.push({ c: 'c-lav', k: '가장 큰 기운', b: f.strongGroup + ' ' + pct1(f.groups[f.strongGroup]), s: GROUP_LIFE[f.strongGroup] });
    }
    var yearTitle = '', yearSub = '';
    if (f.ny && f.ny.word && f.ny.word.line) {
      var parts = String(f.ny.word.line).split('—');
      yearTitle = parts[0].trim();
      yearSub = (parts[1] || '').trim();
      if (!yearSub && f.ny.word.actions && f.ny.word.actions[0]) yearSub = f.ny.word.actions[0];
    } else if (f.seun) {
      yearTitle = f.seun.themeTitle || (f.seun.fit && f.seun.fit.verdict) || '2027 흐름';
      yearSub = (f.seun.fit && f.seun.fit.easyLine) || '';
    } else if (f.today && f.today.theme) {
      yearTitle = f.today.theme.title;
      yearSub = '';
    }
    if (yearTitle) cards.push({ c: 'c-peach', k: '2027 한마디', b: shortLine(yearTitle, 18), s: shortLine(yearSub, 34) });

    var coreParts = String((f.briefing && f.briefing.core) || '').split('·').map(function (x) { return x.trim(); }).filter(Boolean);
    var strengthTitle = coreParts.slice(0, 2).join(' · ') || (easy.tags || []).slice(0, 2).join(' · ');
    var strengthSub = coreParts.slice(2).join(' · ') || LABEL(blocks[0], '나의 바탕');
    if (strengthTitle) cards.push({ c: 'c-mint', k: '강점', b: shortLine(strengthTitle, 18), s: shortLine(strengthSub, 34) });

    var caution = easy.caution || LABEL(blocks[2], '조심할 버릇') || '';
    if (caution) {
      var cs = sentSplit(caution);
      cards.push({ c: 'c-butter', k: '조심할 것', b: shortLine(cs[0], 22), s: shortLine(cs[1] || LABEL(blocks[2], '힘들 때 나오는 모습') || '', 34) });
    }
    if (!cards.length) return '';
    return '<div class="v32-cards" id="v32Cards">' + cards.slice(0, 4).map(function (c, i) {
      return '<div class="v32-card v32-card--' + (i + 1) + ' ' + c.c + '" data-kind="' + esc(c.k) + '">' +
        '<small>' + esc(c.k) + '</small><b>' + esc(c.b) + '</b><span>' + esc(c.s) + '</span></div>';
    }).join('') + '</div>';
  }

  function storyHTML(st) {
    var f = st.facts;
    var head = '<div class="v32-story-head"><h2 id="v32StoryTitle">내 사주 이야기</h2>' +
      '<span class="v32-story-meta">' + esc(f.solar) + ' · ' + esc(f.gender) + (f.unknownTime ? ' · 시간 모름' : '') + ' · ' + st.paragraphs.length + '문단</span></div>' +
      '<p class="v32-story-lead">어려운 말은 눌러서 풀어 보고, 아래 「더 읽기」에서 자세한 장으로 이어져요.</p>';
    var paras = st.paragraphs.map(function (p) {
      return '<p class="v32-p ' + p.tone + '" data-p="' + p.no + '">' + p.html + '</p>';
    }).join('');
    var whyItems = [];
    if (f.dayHanja) whyItems.push('태어난 날의 기운: ' + f.dayHanja + ' ' + f.dayKo + (f.dayEl ? ' (' + f.dayEl + ' · ' + f.yy + ')' : ''));
    if (f.monthKo) whyItems.push('태어난 달: ' + f.monthKo + (f.monthHanja ? '(' + f.monthHanja + ')' : '') + ' · ' + (f.season || ''));
    whyItems.push('힘의 세기: ' + (f.strength || '-') + (f.strengthScore ? ' ' + num(f.strengthScore) + '점' : '') + (f.modern ? ' · 요즘 방식 ' + f.modern : ''));
    whyItems.push('성격 유형(격국): ' + (f.gyeok || '-'));
    if (f.strongGroup) whyItems.push('가장 큰 성질: ' + f.strongGroup + ' ' + pct1(f.groups[f.strongGroup]) + ' · 가장 작은 성질: ' + f.weakGroup + ' ' + pct1(f.groups[f.weakGroup]));
    if (f.eokbu) whyItems.push('용신: ' + f.eokbu + ' · 기신: ' + (f.gi || '-'));
    var why = '<details class="v32-story-why" id="v32Why"><summary>이 풀이는 무엇으로 나왔나요?<span>계산 근거 ▾</span></summary><ul>' +
      whyItems.map(function (w) { return '<li>' + esc(w) + '</li>'; }).join('') + '</ul></details>';

    var orderList = '<section class="v32-order" id="v32Order" aria-label="처음 읽는 순서"><h3>처음 읽는 순서</h3><ol>' +
      '<li><span class="v32-order-no">1</span><span><b>내 사주 이야기</b> — 지금 이 글의 ' + st.paragraphs.length + '문단을 먼저 읽어 보세요. 모르는 말은 눌러서 풀어 볼 수 있어요.</span></li>' +
      '<li><span class="v32-order-no">2</span><span><b>타고난 성질</b> — 2장에서 성격·일·사람을 조금 더 자세히 봐요.</span></li>' +
      '<li><span class="v32-order-no">3</span><span><b>올해와 열두 달</b> — 2027 신년운세에서 달마다 할 일을 확인해요.</span></li>' +
      '</ol></section>';

    var tools = '<div class="v32-tools" id="v32Tools">' +
      '<button type="button" class="v32-tool-btn is-primary" data-v32-action="more">더 읽기 →</button>' +
      '<button type="button" class="v32-tool-btn" data-v32-action="dict">쉬운 용어 사전</button>' +
      (canSpeak() ? '<button type="button" class="v32-tool-btn" id="v32SpeakBtn" data-v32-action="speak" aria-pressed="false">읽어 주기</button>' : '') +
      '</div>';

    return '<section class="v32-story" id="v32Story" aria-labelledby="v32StoryTitle">' + head + paras + why + orderList + tools + '</section>';
  }

  function barHTML() {
    return '<div class="v32-bar" id="v32Bar" role="region" aria-label="쉬운 말만 보기">' +
      '<button type="button" class="v32-bar-toggle" id="v32EasyToggle" aria-pressed="false"><span>쉬운 말만 보기</span><span class="v32-sw" aria-hidden="true"></span></button>' +
      '<button type="button" class="v32-bar-more" id="v32BarMore">더 읽기 →</button>' +
      '</div>';
  }

  function guideHTML() {
    return '<section class="card v32-guide" id="v32Guide" aria-labelledby="v32GuideTitle">' +
      '<div class="v32-guide-kicker">처음이라면 · 3분 만에 읽는 노아사주</div>' +
      '<h2 id="v32GuideTitle">어려운 말 없이, 이 순서대로만 보세요</h2>' +
      '<p>태어난 날과 시간으로 여덟 글자를 세우고, 그걸 일상의 말로 풀어 드려요. 아래 세 단계면 3분이면 충분해요.</p>' +
      '<div class="v32-guide-steps">' +
      '<div class="v32-guide-step"><span class="n" style="background:#B54A28">1</span><div><b>생년월일시를 넣고 사주를 봐요</b><span>「사주 분석」에서 태어난 날과 시간만 넣으면 계산은 브라우저 안에서 끝나요.</span></div></div>' +
      '<div class="v32-guide-step"><span class="n" style="background:#5B49C4">2</span><div><b>「내 사주 이야기」를 먼저 읽어요</b><span>결과 맨 위에 6~8문단으로 내 기운·성격·일·돈·2027 흐름을 풀어 써요. 모르는 말은 눌러서 풀어 봐요.</span></div></div>' +
      '<div class="v32-guide-step"><span class="n" style="background:#1B6F5D">3</span><div><b>궁금한 장만 「더 읽기」로 펼쳐요</b><span>상세 해석·HARD ROAST·대운·궁합·2027 신년운세는 목차에서 골라 보면 돼요. 「쉬운 말만 보기」를 켜면 어려운 표기는 접혀요.</span></div></div>' +
      '</div>' +
      '<div class="v32-guide-actions">' +
      '<button type="button" class="btn primary small" data-view="form">사주 분석 시작</button>' +
      '<button type="button" class="btn ghost small" id="v32GuideDict" data-v32-action="dict">쉬운 용어 사전 보기</button>' +
      '<button type="button" class="btn ghost small" id="v32GuideBack" data-v32-action="last" hidden>내 사주 이야기로 돌아가기</button>' +
      '</div>' +
      '</section>';
  }

  /* ---------- 시트(용어 풀이 · 사전) ---------- */
  var termSheet = null, dictSheet = null, dictState = { cat: '전체', q: '' };
  var curFacts = null;

  function ensureTermSheet() {
    if (termSheet && termSheet.parentNode) return termSheet;
    var d = document.createElement('div');
    d.className = 'v32-sheet';
    d.id = 'v32TermSheet';
    d.hidden = true;
    d.innerHTML = '<div class="v32-sheet-bg" data-close="1"></div>' +
      '<div class="v32-sheet-panel" role="dialog" aria-modal="true" aria-labelledby="v32TermTitle">' +
      '<div class="v32-sheet-grip" aria-hidden="true"></div>' +
      '<div class="v32-sheet-head"><h2 id="v32TermTitle">용어 풀이</h2><button type="button" class="v32-sheet-close" id="v32TermClose" aria-label="닫기">✕</button></div>' +
      '<div id="v32TermBody"></div>' +
      '</div>';
    document.body.appendChild(d);
    termSheet = d;
    $('#v32TermClose', d).addEventListener('click', closeTerm);
    $('.v32-sheet-bg', d).addEventListener('click', closeTerm);
    return d;
  }

  function termBodyHTML(t, facts, label) {
    var ctx = termContext(t.key, facts || curFacts);
    return '<div><span class="v32-term-cat">' + esc(t.cat) + '</span>' +
      '<span class="v32-term-hanja">' + esc(t.hanja) + '</span></div>' +
      '<p class="v32-term-one">' + esc(t.one) + '</p>' +
      '<div class="v32-term-block life"><b>생활 비유로 말하면</b><p>' + esc(t.life) + '</p></div>' +
      (ctx ? '<div class="v32-term-block mine"><b>' + esc(label || '이 사주에서는') + '</b><p>' + esc(ctx) + '</p></div>' : '');
  }

  /* 요즘 본 용어 — 사전을 다시 열었을 때 바로 다시 찾을 수 있게 최대 6개를 이 기기에만 기억한다. */
  function readRecent() {
    try {
      var raw = global.localStorage.getItem(RECENT_KEY);
      var arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr.filter(function (k) { return typeof k === 'string' && !!term(k); }).slice(0, RECENT_MAX) : [];
    } catch (e) { return []; }
  }
  function pushRecent(key) {
    if (!key || !term(key)) return;
    var arr = readRecent().filter(function (k) { return k !== key; });
    arr.unshift(key);
    try { global.localStorage.setItem(RECENT_KEY, JSON.stringify(arr.slice(0, RECENT_MAX))); } catch (e) { }
    renderDictRecent();
  }
  function renderDictRecent() {
    if (!dictSheet) return;
    var box = $('#v32DictRecent', dictSheet);
    if (!box) return;
    var arr = readRecent();
    if (!arr.length) { box.hidden = true; box.innerHTML = ''; return; }
    box.hidden = false;
    box.innerHTML = '<span class="v32-dict-recent-label">최근 본 용어</span>' +
      arr.map(function (k) {
        var t = term(k);
        return '<button type="button" class="v32-dict-recent-chip" data-term="' + esc(k) + '">' + esc(t.ko) + '</button>';
      }).join('');
  }

  function openTerm(key, facts, label) {
    var t = term(key);
    if (!t) return false;
    ensureTermSheet();
    $('#v32TermTitle', termSheet).textContent = t.ko + ' (' + t.hanja + ')';
    $('#v32TermBody', termSheet).innerHTML = termBodyHTML(t, facts, label);
    termSheet.hidden = false;
    try { $('#v32TermClose', termSheet).focus({ preventScroll: true }); } catch (e) { }
    pushRecent(key);
    return true;
  }
  function closeTerm() { if (termSheet) termSheet.hidden = true; }

  function ensureDictSheet() {
    if (dictSheet && dictSheet.parentNode) return dictSheet;
    var d = document.createElement('div');
    d.className = 'v32-sheet';
    d.id = 'v32DictSheet';
    d.hidden = true;
    d.innerHTML = '<div class="v32-sheet-bg" data-close="1"></div>' +
      '<div class="v32-sheet-panel" role="dialog" aria-modal="true" aria-labelledby="v32DictTitle">' +
      '<div class="v32-sheet-grip" aria-hidden="true"></div>' +
      '<div class="v32-sheet-head"><h2 id="v32DictTitle">쉬운 용어 사전</h2><button type="button" class="v32-sheet-close" id="v32DictClose" aria-label="닫기">✕</button></div>' +
      '<p class="notice" style="margin-top:0">사주에 나오는 말 ' + TERMS.length + '개를 한 줄 뜻과 생활 비유로 풀었어요. 검색하거나 분류를 눌러 찾아보세요.</p>' +
      '<div class="v32-dict-recent" id="v32DictRecent" aria-label="최근 본 용어" hidden></div>' +
      '<input type="search" id="v32DictSearch" class="v32-dict-search" placeholder="용어 검색 (예: 대운, 인성, 용신)" aria-label="용어 검색" autocomplete="off">' +
      '<div class="v32-dict-cats" id="v32DictCats" role="group" aria-label="용어 분류"></div>' +
      '<p class="v32-dict-count" id="v32DictCount" aria-live="polite"></p>' +
      '<ul class="v32-dict-list" id="v32DictList"></ul>' +
      '</div>';
    document.body.appendChild(d);
    dictSheet = d;
    $('#v32DictClose', d).addEventListener('click', closeDict);
    $('.v32-sheet-bg', d).addEventListener('click', closeDict);
    $('#v32DictSearch', d).addEventListener('input', function (e) { dictState.q = e.target.value || ''; renderDictList(); });
    $('#v32DictRecent', d).addEventListener('click', function (ev) {
      var chip = ev.target && ev.target.closest ? ev.target.closest('.v32-dict-recent-chip') : null;
      if (chip) openTerm(chip.getAttribute('data-term'));
    });
    $('#v32DictList', d).addEventListener('click', function (ev) {
      var clear = ev.target && ev.target.closest ? ev.target.closest('[data-dict-clear]') : null;
      if (!clear) return;
      dictState.cat = '전체'; dictState.q = '';
      var sq = $('#v32DictSearch', dictSheet);
      if (sq) sq.value = '';
      renderDictCats(); renderDictList();
    });
    renderDictCats();
    renderDictRecent();
    return d;
  }
  function renderDictCats() {
    if (!dictSheet) return;
    var box = $('#v32DictCats', dictSheet);
    var counts = {};
    TERMS.forEach(function (t) { counts[t.cat] = (counts[t.cat] || 0) + 1; });
    box.innerHTML = CATS.map(function (c) {
      var n = c === '전체' ? TERMS.length : (counts[c] || 0);
      return '<button type="button" class="v32-dict-cat' + (dictState.cat === c ? ' active' : '') + '" data-cat="' + esc(c) + '" aria-pressed="' + (dictState.cat === c ? 'true' : 'false') + '" aria-label="' + esc(c) + ' ' + n + '개">' + esc(c) + ' <span class="v32-dict-cat-n">' + n + '</span></button>';
    }).join('');
    $$('.v32-dict-cat', box).forEach(function (b) {
      b.addEventListener('click', function () { dictState.cat = b.getAttribute('data-cat'); renderDictCats(); renderDictList(); });
    });
  }
  function renderDictList() {
    if (!dictSheet) return;
    var q = (dictState.q || '').trim().toLowerCase();
    var list = TERMS.filter(function (t) {
      if (dictState.cat !== '전체' && t.cat !== dictState.cat) return false;
      if (!q) return true;
      return (t.ko + ' ' + t.hanja + ' ' + t.one + ' ' + t.life).toLowerCase().indexOf(q) >= 0;
    });
    var box = $('#v32DictList', dictSheet);
    var cnt = $('#v32DictCount', dictSheet);
    if (cnt) {
      var catLabel = dictState.cat === '전체' ? '' : dictState.cat;
      if (!list.length) cnt.textContent = q ? '‘' + (dictState.q || '').trim() + '’ 검색 결과 없음' : '찾은 용어 0개';
      else {
        var head = q
          ? '‘' + (dictState.q || '').trim() + '’ 검색 결과 ' + list.length + '개' + (catLabel ? ' · ' + catLabel + ' 분류에서' : '')
          : (catLabel ? catLabel + ' ' + list.length + '개' : '전체 ' + list.length + '개');
        if (q || catLabel) head += ' · 전체 ' + TERMS.length + '개';
        cnt.textContent = head;
      }
    }
    if (!list.length) {
      box.innerHTML = '<li class="v32-dict-empty"><span>‘' + esc((dictState.q || '').trim()) + '’에 맞는 용어가 없어요. 다른 말로 검색하거나 분류를 바꿔 보세요.</span>' +
        '<button type="button" class="v32-dict-clear" data-dict-clear="1">검색어와 분류 지우기</button></li>';
      return;
    }
    box.innerHTML = list.map(function (t) {
      return '<li><button type="button" class="v32-dict-item" data-term="' + esc(t.key) + '"><b>' + esc(t.ko) + ' <span class="v32-term-hanja">' + esc(t.hanja) + '</span></b><small>' + esc(t.one) + '</small></button></li>';
    }).join('');
    $$('.v32-dict-item', box).forEach(function (b) {
      b.addEventListener('click', function () { openTerm(b.getAttribute('data-term')); });
    });
  }
  function openDict(cat) {
    ensureDictSheet();
    if (cat) dictState.cat = cat;
    renderDictCats();
    renderDictRecent();
    renderDictList();
    dictSheet.hidden = false;
    try { $('#v32DictClose', dictSheet).focus({ preventScroll: true }); } catch (e) { }
  }
  function closeDict() { if (dictSheet) dictSheet.hidden = true; }

  /* ---------- 읽어 주기 (브라우저 TTS, 지원 기기만) ---------- */
  function canSpeak() {
    return !!(global.speechSynthesis && global.SpeechSynthesisUtterance);
  }
  var speaking = false;
  function stopSpeak() {
    speaking = false;
    try { if (canSpeak()) global.speechSynthesis.cancel(); } catch (e) { }
    var b = document.getElementById('v32SpeakBtn');
    if (b) { b.setAttribute('aria-pressed', 'false'); b.textContent = '읽어 주기'; }
  }
  function speakStory() {
    if (!canSpeak()) return false;
    if (speaking) { stopSpeak(); return false; }
    var st = lastStory;
    if (!st) return false;
    var pre = '';
    try { if (NH.SajuV33 && NH.SajuV33.introTextForView) pre = NH.SajuV33.introTextForView(); } catch (e) { pre = ''; }
    var text = (pre ? pre + ' ' : '') + st.paragraphs.map(function (p) { return p.text; }).join(' ');
    try { if (NH.SajuV325 && NH.SajuV325.ttsText) text = NH.SajuV325.ttsText(text); } catch (e) { }
    try {
      global.speechSynthesis.cancel();
      var u = new global.SpeechSynthesisUtterance(text);
      u.lang = 'ko-KR';
      u.rate = 1;
      u.pitch = 1;
      u.onend = function () { stopSpeak(); };
      u.onerror = function () { stopSpeak(); };
      speaking = true;
      global.speechSynthesis.speak(u);
      var b = document.getElementById('v32SpeakBtn');
      if (b) { b.setAttribute('aria-pressed', 'true'); b.textContent = '멈춤'; }
      return true;
    } catch (e) { speaking = false; return false; }
  }

  /* ---------- 쉬운 말만 보기 ---------- */
  var easyOnly = false;
  function readEasy() {
    try { easyOnly = global.localStorage.getItem(EASY_KEY) === '1'; } catch (e) { easyOnly = false; }
    return easyOnly;
  }
  function applyEasy() {
    document.body.classList.toggle('v32-easy-only', !!easyOnly);
    var b = document.getElementById('v32EasyToggle');
    if (b) b.setAttribute('aria-pressed', easyOnly ? 'true' : 'false');
  }
  function setEasyOnly(on) {
    easyOnly = !!on;
    try { global.localStorage.setItem(EASY_KEY, easyOnly ? '1' : '0'); } catch (e) { }
    applyEasy();
    try { if (NH.SajuV35 && NH.SajuV35.syncEasyToggle) NH.SajuV35.syncEasyToggle(document); } catch (e) { }
    try { if (NH.SajuV37 && NH.SajuV37.syncEasyToggle) NH.SajuV37.syncEasyToggle(document); } catch (e) { }
    try { if (NH.SajuV38 && NH.SajuV38.syncEasyToggle) NH.SajuV38.syncEasyToggle(document); } catch (e) { }
    try { if (NH.SajuV320 && NH.SajuV320.syncEasy) NH.SajuV320.syncEasy(document); } catch (e) { }
    try { if (NH.SajuV322 && NH.SajuV322.enhanceFlow) NH.SajuV322.enhanceFlow(document); } catch (e) { }
    try { if (NH.SajuV324 && NH.SajuV324.syncEasy) NH.SajuV324.syncEasy(document); } catch (e) { }
    try { if (NH.SajuV325 && NH.SajuV325.syncEasy) NH.SajuV325.syncEasy(document); } catch (e) { }
    try { if (NH.SajuV327 && NH.SajuV327.syncEasy) NH.SajuV327.syncEasy(document); } catch (e) { }
    try { if (NH.SajuV328 && NH.SajuV328.syncEasy) NH.SajuV328.syncEasy(document); } catch (e) { }
    try { if (NH.SajuV329 && NH.SajuV329.syncEasy) NH.SajuV329.syncEasy(document); } catch (e) { }
    try { if (NH.SajuV330 && NH.SajuV330.syncEasy) NH.SajuV330.syncEasy(document); } catch (e) { }
    return easyOnly;
  }
  function isEasyOnly() { return easyOnly; }

  /* 결과 화면에서 한자·%·근거 토글 등 ‘전문 표기’를 찾아 표시해 둔다(쉬운 말만 보기 때 숨김) */
  function markExpert(view) {
    if (!view) return;
    $$('.v32-hide-easy', view).forEach(function (n) { n.classList.remove('v32-hide-easy'); });
    $$('.int-evidence, .int-chain, .icat-hanja, .ch-no', view).forEach(function (n) { n.classList.add('v32-hide-easy'); });
    $$('span, b, small, em, i, td, th, dd, dt', view).forEach(function (n) {
      if (n.closest('.v32-story') || n.closest('.v32-hero') || n.closest('.v32-flow') || n.closest('.v32-cards')) return;
      if (n.children.length) return;
      var t = (n.textContent || '').trim();
      if (!t || t.length > 24) return;
      if (/[\u4e00-\u9fff]/.test(t) || /%/.test(t)) n.classList.add('v32-hide-easy');
    });
    $$('.v32-card span', view).forEach(function (n) { /* keep cards going */ });
  }

  /* ---------- enhance ---------- */
  var lastStory = null, lastView = null;

  function enhance(view, r, a, interp, tl) {
    view = view || document.getElementById('view-result');
    if (!view || !r) return null;
    lastView = view;
    var ny = null;
    try { if (NH.SajuNewYear) ny = NH.SajuNewYear.build(r, a); } catch (e) { ny = null; }
    var st = story(r, a, interp, tl, ny);
    lastStory = st;
    curFacts = st.facts;

    var old = document.getElementById('v32Wrap');
    if (old && old.parentNode) old.parentNode.removeChild(old);

    var box = document.createElement('div');
    box.id = 'v32Wrap';
    box.className = 'v32-wrap';
    box.setAttribute('data-pg-keep', 'briefCard');
    box.innerHTML = heroHTML(st) + flowHTML(st.facts) + cardsHTML(st) +
      '<div id="v32StorySlot">' + storyHTML(st) + '</div>';

    var brief = document.getElementById('briefCard');
    if (brief && brief.parentNode) {
      var head = brief.previousElementSibling;
      if (head && head.classList && head.classList.contains('ch-head')) head.setAttribute('data-pg-keep', 'briefCard');
      brief.parentNode.insertBefore(box, brief);
    } else {
      view.appendChild(box);
    }
    bindStory(box);
    markExpert(view);
    applyEasy();
    if (NH.SajuV19 && NH.SajuV19.refresh) { try { NH.SajuV19.refresh(); } catch (e) { } }
    updateWho(r);
    return st;
  }

  function bindStory(box) {
    $$('.v32-term', box).forEach(function (b) {
      b.addEventListener('click', function (ev) { ev.preventDefault(); openTerm(b.getAttribute('data-term')); });
    });
    $$('[data-v32-action]', box).forEach(function (b) {
      b.addEventListener('click', function () {
        var act = b.getAttribute('data-v32-action');
        if (act === 'more') { if (NH.SajuV19) NH.SajuV19.goTo(1); }
        else if (act === 'dict') openDict();
        else if (act === 'speak') speakStory();
      });
    });
  }

  /* ---------- 하단 바 · 홈 안내 · 헤더 ---------- */
  function ensureBar() {
    var bar = document.getElementById('v32Bar');
    if (bar) return bar;
    var d = document.createElement('div');
    d.innerHTML = barHTML();
    bar = d.firstChild;
    document.body.appendChild(bar);
    var tg = document.getElementById('v32EasyToggle');
    if (tg) tg.addEventListener('click', function () { setEasyOnly(!easyOnly); });
    var more = document.getElementById('v32BarMore');
    if (more) more.addEventListener('click', function () {
      if (NH.SajuV19) NH.SajuV19.goTo(NH.SajuV19.index() + 1);
    });
    return bar;
  }

  function ensureGuide() {
    if (document.getElementById('v32Guide')) return;
    var host = document.querySelector('#view-home .lab-hero');
    if (!host || !host.parentNode) return;
    var d = document.createElement('div');
    d.innerHTML = guideHTML();
    var node = d.firstChild;
    host.parentNode.insertBefore(node, host.nextSibling);
    var dictBtn = document.getElementById('v32GuideDict');
    if (dictBtn) dictBtn.addEventListener('click', function () { openDict(); });
    var backBtn = document.getElementById('v32GuideBack');
    if (backBtn) backBtn.addEventListener('click', function () { if (NH.App) NH.App.setView('result'); });
  }

  function updateWho(r) {
    var el = document.getElementById('v32Who');
    if (!el) return;
    var nm = r && r.input && r.input.name ? String(r.input.name).trim() : '';
    if (!nm && NH.App && NH.App.getLastResult) {
      var lr = NH.App.getLastResult();
      nm = lr && lr.input && lr.input.name ? String(lr.input.name).trim() : '';
    }
    el.textContent = nm ? nm + ' 님' : '';
  }

  function onViewChange(view) {
    var isResult = view === 'result';
    document.body.classList.toggle('v32-bar-on', isResult);
    var backBtn = document.getElementById('v32GuideBack');
    if (backBtn && NH.App && NH.App.getLastResult) backBtn.hidden = !NH.App.getLastResult();
    if (isResult) updateWho(NH.App && NH.App.getLastResult ? NH.App.getLastResult() : null);
    else if (view !== 'home') { /* keep */ }
    if (!isResult) stopSpeak();
    try { if (NH.SajuV33 && NH.SajuV33.onViewChange) NH.SajuV33.onViewChange(view); } catch (e) { }
    try { if (NH.SajuV34 && NH.SajuV34.onViewChange) NH.SajuV34.onViewChange(view); } catch (e) { }
    try { if (NH.SajuV35 && NH.SajuV35.onViewChange) NH.SajuV35.onViewChange(view); } catch (e) { }
    try { if (NH.SajuV37 && NH.SajuV37.onViewChange) NH.SajuV37.onViewChange(view); } catch (e) { }
    try { if (NH.SajuV38 && NH.SajuV38.onViewChange) NH.SajuV38.onViewChange(view); } catch (e) { }
    try { if (NH.SajuV324 && NH.SajuV324.onViewChange) NH.SajuV324.onViewChange(view); } catch (e) { }
    try { if (NH.SajuV325 && NH.SajuV325.onViewChange) NH.SajuV325.onViewChange(view); } catch (e) { }
    try { if (NH.SajuV327 && NH.SajuV327.onViewChange) NH.SajuV327.onViewChange(view); } catch (e) { }
    try { if (NH.SajuV328 && NH.SajuV328.onViewChange) NH.SajuV328.onViewChange(view); } catch (e) { }
    try { if (NH.SajuV329 && NH.SajuV329.onViewChange) NH.SajuV329.onViewChange(view); } catch (e) { }
    try { if (NH.SajuV330 && NH.SajuV330.onViewChange) NH.SajuV330.onViewChange(view); } catch (e) { }
    if (view === 'home') { ensureGuide(); var b = document.getElementById('v32GuideBack'); if (b && NH.App && NH.App.getLastResult) b.hidden = false; }
  }

  function init() {
    readEasy();
    ensureBar();
    applyEasy();
    ensureGuide();
    var dictBtn = document.getElementById('v32DictBtn');
    if (dictBtn) dictBtn.addEventListener('click', function () { openDict(); });
    document.addEventListener('click', function (ev) {
      var it = ev.target && ev.target.closest ? ev.target.closest('.v32-dict-item') : null;
      if (it) openTerm(it.getAttribute('data-term'));
    });
    document.addEventListener('keydown', function (ev) {
      if (ev.key !== 'Escape') return;
      if (termSheet && !termSheet.hidden) closeTerm();
      if (dictSheet && !dictSheet.hidden) closeDict();
    });
    updateWho(NH.App && NH.App.getLastResult ? NH.App.getLastResult() : null);
  }

  NH.SajuV32 = {
    VERSION: VERSION,
    TERMS: TERMS,
    CATS: CATS,
    addTerms: addTerms,
    term: term,
    refreshEasy: applyEasy,
    markExpert: markExpert,
    factsOf: factsOf,
    story: story,
    termContext: termContext,
    enhance: enhance,
    init: init,
    onViewChange: onViewChange,
    openTerm: openTerm,
    closeTerm: closeTerm,
    openDict: openDict,
    closeDict: closeDict,
    canSpeak: canSpeak,
    speakStory: speakStory,
    stopSpeak: stopSpeak,
    setEasyOnly: setEasyOnly,
    isEasyOnly: isEasyOnly,
    renderMarkers: renderMarkers,
    _internal: {
      EL_KO: EL_KO, EL_PLAIN: EL_PLAIN, GROUP_LIFE: GROUP_LIFE, GOD_GROUP: GOD_GROUP, GROUP_GODS: GROUP_GODS,
      heroHTML: heroHTML, flowHTML: flowHTML, cardsHTML: cardsHTML, storyHTML: storyHTML, guideHTML: guideHTML
    }
  };

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
  }
})(typeof window !== 'undefined' ? window : globalThis);
