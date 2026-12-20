/* NOAH SAJU — v3.0 궁합 관계 유형 맞춤 · 우리 돈그릇 조합 · 앞으로 3년 흐름
 * ------------------------------------------------------------------
 *   NOAH.SajuV30
 *     VERSION = '3.0.0'
 *     types()                         관계 유형 5종 (썸·연인·배우자·친구·직장)
 *     normalizeType(key)              유효한 유형 키로 정리 (기본 연인)
 *     headline(res, typeKey)          「우리 관계 한 줄」 — 선택한 유형의 말투·초점
 *     compatCalendar(res, typeKey)    v2.9 12달 관계 달력 + 유형별 「관계 한 줄 조언」
 *     moneyPair(res, typeKey)         「우리 돈그릇」 — 두 사람의 기존 돈그릇 나란히 + 함께 쓸 때 장면
 *     years(res, typeKey, opts)       「앞으로 3년 흐름」(2027~2029) — 기존 세운 판정 조합
 *     compat(res, typeKey)            위 네 가지를 한 번에
 *
 * 원칙
 *   · 새 명리 규칙·새 점수·새 서열을 만들지 않는다.
 *   · 관계 유형은 기존 궁합 값(일간·일지 관계, 월운·세운 판정, 원국 관계) 위에
 *     문장의 초점과 장면만 바꾼다. 달력의 색·판정은 v2.9 그대로다.
 *   · 우리 돈그릇은 v2.9 「내 돈그릇 한눈에」의 값(재성 비율·정재/편재·관리 성향·
 *     위험 행동 가설)을 그대로 놓고 두 사람 값을 나란히 읽는 장면만 새로 쓴다.
 *   · 3년 흐름은 기존 SajuTimeline 세운(입춘 기준)과 SajuNewYear 연도 간지를
 *     재사용하고, 두 사람의 기존 세운 판정을 합친 표시만 붙인다.
 *   · 확정 예언·겁주기·임의 수치 금지. 관계의 우열·지속 여부를 매기지 않는다.
 */
(function (global) {
  'use strict';

  var NH = global.NOAH || (global.NOAH = {});
  var VERSION = '3.0.0';

  /* ---------- 유틸 ---------- */
  function hash(s) {
    var h = 2166136261;
    s = String(s == null ? '' : s);
    for (var i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = (h * 16777619) >>> 0;
    }
    return h >>> 0;
  }
  function mix32(h) {
    h = (h ^ (h >>> 16)) >>> 0;
    h = Math.imul(h, 0x7feb352d) >>> 0;
    h = (h ^ (h >>> 15)) >>> 0;
    h = Math.imul(h, 0x846ca68b) >>> 0;
    return (h ^ (h >>> 16)) >>> 0;
  }
  function pickRot(bank, salt, order) {
    if (!bank || !bank.length) return '';
    var i = (mix32(hash(String(salt || '') + '|' + String(order || 0))) % bank.length);
    return bank[i];
  }
  function n1(v) { return Math.round((v || 0) * 10) / 10; }
  function V29() { return NH.SajuV29 || null; }
  function NY() { return NH.SajuNewYear || null; }
  function TL() { return NH.SajuTimeline || null; }
  function MR() { return NH.Manseryeok || null; }
  function SA() { return NH.SajuAnalysis || null; }
  function SI() { return NH.SajuInterpretation || null; }

  var GRADE_WORD = { good: '좋음', mid: '보통', care: '조심' };
  var FIT_WORD = {
    '부합': '잘 맞는 기운', '부분 부합': '조금 맞는 기운', '혼재': '섞인 기운',
    '중립': '평범한 기운', '어긋남': '버거운 기운', '견제': '힘이 새는 기운'
  };
  var HAP_TYPES = ['육합', '반합', '삼합', '방합', '가합'];

  /* ================================================================
   * 0) 관계 유형 5종
   * ================================================================ */
  var TYPES = [
    { key: 'some', label: '썸', desc: '서로 알아 가는 단계' },
    { key: 'couple', label: '연인', desc: '연애 중인 두 사람' },
    { key: 'spouse', label: '배우자', desc: '함께 살아가는 두 사람' },
    { key: 'friend', label: '친구', desc: '편하게 오래 가는 사이' },
    { key: 'work', label: '직장', desc: '같이 일하는 사이' }
  ];
  var TYPE_LABEL = { some: '썸', couple: '연인', spouse: '배우자', friend: '친구', work: '직장' };
  var DEFAULT_TYPE = 'couple';

  function normalizeType(key) {
    return TYPE_LABEL[key] ? key : DEFAULT_TYPE;
  }
  function types() {
    return TYPES.map(function (t) { return { key: t.key, label: t.label, desc: t.desc }; });
  }
  function typeOf(key) {
    var k = normalizeType(key);
    for (var i = 0; i < TYPES.length; i++) if (TYPES[i].key === k) return { key: TYPES[i].key, label: TYPES[i].label, desc: TYPES[i].desc };
    return { key: DEFAULT_TYPE, label: TYPE_LABEL[DEFAULT_TYPE], desc: '' };
  }

  /* 두 사람의 기존 관계 플래그 (v2.9 pairOf 와 같은 규칙) */
  function pairFlags(res) {
    var v = V29();
    if (v && v._internal && v._internal.pairOf) {
      try { return v._internal.pairOf(res); } catch (e) { /* 아래 자체 계산 */ }
    }
    var c = (res && res.cards) || {};
    var stem = (c.dayStem && c.dayStem.relation) || { type: '무관', name: '뚜렷한 관계 없음' };
    var brRels = (c.dayBranch && c.dayBranch.relations) || [];
    var typesArr = [], namesArr = [];
    brRels.forEach(function (r) {
      if (r.type && typesArr.indexOf(r.type) < 0) typesArr.push(r.type);
      if (r.name) namesArr.push(r.name);
    });
    return {
      stemType: stem.type || '무관', stemName: stem.name || '뚜렷한 관계 없음',
      branchTypes: typesArr, branchNames: namesArr,
      hasChung: typesArr.indexOf('충') >= 0,
      hasHyeong: typesArr.indexOf('형') >= 0,
      hasPae: typesArr.indexOf('파') >= 0 || typesArr.indexOf('해') >= 0,
      hasHap: typesArr.some(function (t) { return HAP_TYPES.indexOf(t) >= 0; }),
      hasBi: typesArr.indexOf('비화') >= 0,
      isGeuk: stem.type === '극',
      isFav: stem.type === '합' || stem.type === '생'
    };
  }

  function displayNames(res) {
    var same = !!(res && res.samePerson);
    var a = same ? 'A' : ((res && res.a && res.a.name) || 'A');
    var b = same ? 'B' : ((res && res.b && res.b.name) || 'B');
    return { a: a, b: b };
  }

  function relKeyOf(flags) {
    if (flags.hasChung) return 'chung';
    if (flags.hasHyeong) return 'hyeong';
    if (flags.hasPae) return 'pae';
    if (flags.hasHap) return 'hap';
    if (flags.isGeuk) return 'geuk';
    if (flags.isFav) return 'fav';
    if (flags.hasBi) return 'bi';
    return 'none';
  }

  /* ================================================================
   * 1) 「우리 관계 한 줄」 — 선택한 유형의 말투·초점
   * ================================================================ */
  var TYPE_HEADLINE = {
    some: {
      chung: '일지가 충이라 만남의 속도가 오르내리기 쉬워요. 썸 단계에서는 연락 텀을 재지 말고 다음 약속 날짜만 가볍게 확인해 보세요.',
      hyeong: '일지에 형이 있어 대화가 어색하게 꼬이기 쉬워요. 썸에서는 답장 속도를 추측하지 말고 좋아하는 것부터 하나씩 물어보세요.',
      pae: '일지에 파·해가 있어 약속이 어긋나기 쉬워요. 썸에서는 취소될 일을 대비해 가벼운 대안 약속을 하나 남겨 두세요.',
      hap: '일지가 합으로 묶여 대화가 빨리 가까워지기 쉬워요. 썸에서는 호감 표현의 속도를 서로 확인하며 천천히 맞춰 보세요.',
      geuk: '일간이 서로 극해 먼저 연락할지 눈치를 보기 쉬워요. 썸에서는 연락을 한 번씩 번갈아 시작해 보세요.',
      fav: '일간이 서로 도와 편하게 가까워지기 쉬워요. 썸에서는 호감을 짧은 문자나 작은 칭찬으로 한 번씩 표현해 보세요.',
      bi: '일간이 같은 오행이라 서로 비슷하게 굴며 눈치를 보기 쉬워요. 썸에서는 한 사람이 먼저 가벼운 약속을 제안해 보세요.',
      none: '일간·일지에 뚜렷한 관계가 없어 썸의 속도는 두 사람이 정하기 나름이에요. 가벼운 연락을 한 줄씩 나누며 호감을 확인해 보세요.'
    },
    couple: {
      chung: '일지가 충이라 데이트 일정이 바뀌기 쉬워요. 연인끼리는 약속을 문자로 남기고 시간이 바뀌면 바로 알려 주세요.',
      hyeong: '일지에 형이 있어 서운한 말이 쌓이기 쉬워요. 연인끼리는 데이트 자리에서 바로 따지기보다 하루 두고 부드럽게 꺼내 보세요.',
      pae: '일지에 파·해가 있어 데이트가 어긋나기 쉬워요. 연인끼리는 약속 시간과 비용을 미리 나눠 정해 두면 편해요.',
      hap: '일지가 합으로 묶여 함께 보내는 시간이 잘 맞기 쉬워요. 연인끼리는 각자 시간도 남겨 두고 미뤄 둔 데이트를 하나 꺼내 보세요.',
      geuk: '일간이 서로 극해 데이트를 누가 정할지 다투기 쉬워요. 연인끼리는 한 번씩 번갈아 데이트를 계획해 보세요.',
      fav: '일간이 서로 도와 애정 표현이 자연스럽게 오가기 쉬워요. 연인끼리는 다음 데이트 코스를 함께 정해 보세요.',
      bi: '일간이 같은 오행이라 데이트 취향이 닮기 쉬워요. 연인끼리는 서로 다른 취미를 하나씩 꺼내 같이 해 보세요.',
      none: '일간·일지에 뚜렷한 관계가 없어 데이트의 리듬을 둘이 함께 만들면 좋아요. 작은 고마움을 말로 자주 전해 보세요.'
    },
    spouse: {
      chung: '일지가 충이라 생활 리듬과 가사 분담이 부딪히기 쉬워요. 배우자 사이는 집안일과 생활비 항목을 표로 적어 미리 맞춰 보세요.',
      hyeong: '일지에 형이 있어 가사 이야기가 답답하게 꼬이기 쉬워요. 배우자 사이는 서운한 말을 부탁 형식으로 바꿔 말해 보세요.',
      pae: '일지에 파·해가 있어 집안 약속이 어긋나기 쉬워요. 배우자 사이는 공동 지출과 공과금 납부일을 함께 달력에 적어 두세요.',
      hap: '일지가 합으로 묶여 살림이 자연스럽게 맞아가기 쉬워요. 배우자 사이는 각자 쉴 시간도 남겨 두고 가사 분담을 함께 확인해 보세요.',
      geuk: '일간이 서로 극해 집안 결정에서 주도권이 부딪히기 쉬워요. 배우자 사이는 집안 결정을 번갈아 맡아 보세요.',
      fav: '일간이 서로 도와 살림을 같이 꾸리기 수월한 구조예요. 배우자 사이는 생활비 목표를 함께 적어 확인해 보세요.',
      bi: '일간이 같은 오행이라 살림 방식이 비슷해 고집이 겹치기 쉬워요. 배우자 사이는 서로 다른 집안일을 하나씩 맡아 보세요.',
      none: '일간·일지에 뚜렷한 관계가 없어 살림 규칙을 둘이 정하기 나름이에요. 생활비와 가사 분담을 가볍게 함께 점검해 보세요.'
    },
    friend: {
      chung: '일지가 충이라 모임 일정이 자주 바뀌기 쉬워요. 친구 사이는 모임 날짜를 단체방에 다시 공지하고 회비를 미리 정해 두세요.',
      hyeong: '일지에 형이 있어 모임에서 말이 길어지기 쉬워요. 친구 사이는 농담의 선을 한 번 물어보고 다음 모임을 가볍게 잡아 보세요.',
      pae: '일지에 파·해가 있어 모임 약속이 어긋나기 쉬워요. 친구 사이는 회비와 밥값을 그 자리에서 나눠 정해 보세요.',
      hap: '일지가 합으로 묶여 함께 어울리기 좋은 구조예요. 친구 사이는 무리한 모임 일정은 줄이고 가벼운 약속 하나를 잡아 보세요.',
      geuk: '일간이 서로 극해 모임에서 의견이 부딪히기 쉬워요. 친구 사이는 모임을 누가 주도할지 번갈아 맡아 보세요.',
      fav: '일간이 서로 도와 편하게 어울리는 구조예요. 친구 사이는 오랜만에 못 만난 친구에게 먼저 연락해 보세요.',
      bi: '일간이 같은 오행이라 취향이 닮아 모임이 즐겁기 쉬워요. 친구 사이는 서로 좋아하는 것을 하나씩 나눠 보세요.',
      none: '일간·일지에 뚜렷한 관계가 없어 친구 관계의 온도는 만남으로 만들어요. 가벼운 약속 하나를 먼저 제안해 보세요.'
    },
    work: {
      chung: '일지가 충이라 회의 일정과 업무 분담이 자주 바뀌기 쉬워요. 직장에서는 결정 사항을 회의록에 한 줄 남기고 마감을 공유하세요.',
      hyeong: '일지에 형이 있어 회의에서 의견이 답답하게 부딪히기 쉬워요. 직장에서는 결론부터 짧게 보고하고 역할을 한 번 더 확인하세요.',
      pae: '일지에 파·해가 있어 마감과 담당 업무가 어긋나기 쉬워요. 직장에서는 업무 분담표를 글로 남기고 변경 사항을 바로 공유하세요.',
      hap: '일지가 합으로 묶여 협업 업무가 잘 굴러가기 쉬워요. 직장에서는 맡은 역할을 나누고 회의는 짧게 끝내 보세요.',
      geuk: '일간이 서로 극해 업무 주도권을 다투기 쉬워요. 직장에서는 역할 분담을 분명히 적고 회의에서 번갈아 발표해 보세요.',
      fav: '일간이 서로 도와 함께 일하기 수월한 구조예요. 직장에서는 작은 업무 개선안 하나를 동료와 나눠 보세요.',
      bi: '일간이 같은 오행이라 일하는 방식이 비슷해 장점도 약점도 겹치기 쉬워요. 직장에서는 역할을 서로 나눠 맡아 보세요.',
      none: '일간·일지에 뚜렷한 관계가 없어 업무 방식은 협의로 정하기 나름이에요. 주간 우선순위와 회의 안건을 미리 공유해 보세요.'
    }
  };

  function stemPhrase(flags) {
    if (flags.stemType === '비화') return '일간이 ' + flags.stemName + '(비화)';
    return '일간 ' + flags.stemName + '(' + flags.stemType + ')';
  }
  function introOf(flags) {
    var hasStem = flags.stemType && flags.stemType !== '무관';
    var hasBranch = flags.branchTypes && flags.branchTypes.length > 0;
    if (hasStem && hasBranch) return stemPhrase(flags) + '·일지 ' + flags.branchTypes.join('·') + '인 사이예요.';
    if (hasStem) return stemPhrase(flags) + '이고 일지에는 뚜렷한 관계가 없는 사이예요.';
    if (hasBranch) return '일간에는 뚜렷한 관계가 없고 일지가 ' + flags.branchTypes.join('·') + '인 사이예요.';
    return '일간·일지에 뚜렷한 관계가 없는 사이예요.';
  }

  function headline(res, typeKey) {
    if (!res || !res.ok) return { ok: false, reason: '궁합 결과가 없습니다.' };
    var t = typeOf(typeKey);
    var flags = pairFlags(res);
    var rk = relKeyOf(flags);
    var nm = displayNames(res);
    var names = nm.a === nm.b ? (nm.a + ' 님') : (nm.a + ' 님과 ' + nm.b + ' 님');
    var intro = introOf(flags);
    var sentence = (TYPE_HEADLINE[t.key] && TYPE_HEADLINE[t.key][rk]) || TYPE_HEADLINE[t.key].none;
    var text = names + '은 ' + intro + ' ' + sentence;
    var topA = (res.a && res.a.topGroup) || '';
    var topB = (res.b && res.b.topGroup) || '';
    var rA = (res.a && res.a.topGroupRatio) || 0;
    var rB = (res.b && res.b.topGroupRatio) || 0;
    var el = (res.cards && res.cards.elements && res.cards.elements.detail) || {};
    var compN = (el.complement || []).length, excessN = (el.excess || []).length;
    var basis = '일간 ' + flags.stemName + '(' + flags.stemType + ') · 일지 ' +
      (flags.branchTypes.length ? flags.branchTypes.join('·') + '(' + (flags.branchNames.join('·') || '') + ')' : '특이 관계 없음') +
      ' · 최강 십성 A ' + topA + ' ' + n1(rA).toFixed(1) + '% / B ' + topB + ' ' + n1(rB).toFixed(1) + '%' +
      ' · 오행 보완 ' + compN + '개·편중 ' + excessN + '개' +
      ' · 관계 유형 ' + t.label + ' 관점. 기존 궁합 값만 표현했고 새 점수·판정은 없습니다.';
    return {
      ok: true, version: VERSION,
      type: { key: t.key, label: t.label, desc: t.desc },
      relKey: rk, text: text, basis: basis,
      note: '관계 유형을 바꾸면 같은 두 사람의 기존 관계 값 위에서 말투와 초점만 달라집니다.',
      rule: '이 한 줄은 두 사람의 기존 일간·일지 관계, 최강 십성, 오행 보완 값을 고른 유형의 관점으로 표현한 것입니다. 새 점수·판정을 만들지 않았고 관계의 지속 여부를 뜻하지 않습니다.'
    };
  }

  /* ================================================================
   * 2) 12달 관계 달력 — 유형별 「관계 한 줄 조언」
   * ================================================================ */
  var TYPE_ACTIONS = {
    some: {
      chung: {
        care: [
          '약속 시간을 정할 때 연락 텀을 재촉하지 말고, 다음 만남 날짜만 문자로 한 번 더 확인하세요',
          '만남 시간이 바뀌기 쉬우니 다음 약속은 하루 전에 문자로 확인하고 가볍게 잡으세요',
          '서두르지 말고 다음 만남 장소만 먼저 정해 두고 연락 텀은 천천히 맞춰 보세요'
        ],
        mid: [
          '만남 시간이 바뀌면 바로 연락으로 알리고, 다음 약속은 대화 끝에 가볍게 정해 보세요',
          '약속 장소는 찾기 쉬운 곳으로 고르고, 전날 짧은 문자로 한 번 더 확인해 보세요'
        ],
        good: [
          '호감이 커지기 쉬운 달이니 연락을 재촉하기보다 다음 만남 장소를 먼저 제안해 보세요',
          '가고 싶었던 카페나 산책길 하나를 골라 가벼운 약속을 제안해 보세요'
        ]
      },
      hyeong: {
        care: [
          '답장이 짧아질 때는 의미를 추측하지 말고, 다음 날 가벼운 질문으로 대화를 다시 열어 보세요',
          '어색한 주제는 길게 끌지 말고 좋아하는 것 하나를 물어보는 쪽으로 바꿔 보세요',
          '서운한 마음이 생기면 단정하지 말고 부드러운 문자로 한 번 확인해 보세요'
        ],
        mid: [
          '대화가 잠깐 끊겨도 다그치지 말고, 좋아하는 것을 하나 물어보며 다시 이어 보세요',
          '답장 속도를 재지 말고 가벼운 질문 하나로 대화를 천천히 이어 가 보세요'
        ],
        good: [
          '서로의 관심사를 하나씩 말해 보고 다음에 같이 해볼 가벼운 일을 하나 골라 두세요',
          '좋아하는 음식이나 취미를 하나씩 물어보며 대화의 폭을 넓혀 보세요'
        ]
      },
      pae: {
        care: [
          '약속을 잡을 때는 상대 일정을 먼저 묻고, 취소될 일에 대비해 가벼운 대안을 하나 남겨 두세요',
          '다음 만남 날짜는 잡은 뒤 문자로 확인하고, 처음 계획은 가볍게 세워 보세요',
          '약속이 어긋날 수 있으니 장소는 두 곳만 추리고 연락처를 미리 확인해 두세요'
        ],
        mid: [
          '다음 만남 날짜는 잡은 뒤 문자로 한 번 더 확인하고, 처음 계획은 가볍게 세워 보세요',
          '만남 장소는 한 곳으로 정하고 시간이 바뀌면 바로 연락해 보세요'
        ],
        good: [
          '가벼운 커피 약속이나 산책 코스 하나를 제안하고, 상대 반응을 천천히 살펴보세요',
          '가고 싶었던 가게 하나를 골라 짧은 약속을 제안해 보세요'
        ]
      },
      hap: {
        care: [
          '대화가 빨리 가까워지기 쉬운 달이라, 연락 빈도와 만남 속도를 서로 한 번 맞춰 보세요',
          '호감 표현이 앞서지 않게 연락 빈도와 다음 약속을 가볍게 확인해 보세요',
          '가까워질수록 서두르지 말고 서로 편한 연락 시간을 한 번 물어보세요'
        ],
        mid: [
          '편해진 김에 묻고 싶었던 것을 하나 물어보되, 답은 서두르지 말고 들어 보세요',
          '연락 빈도를 한 번 맞춰 보고, 가벼운 만남 하나를 다음 주에 잡아 보세요'
        ],
        good: [
          '공통 취미나 가고 싶었던 곳 하나를 꺼내 다음 만남을 가볍게 잡아 보세요',
          '서로 좋아하는 것을 하나씩 꺼내 함께해 볼 일을 정해 보세요'
        ]
      },
      none: {
        care: [
          '연락이 뜸해지기 쉬운 달이니 짧은 안부 문자 하나만 보내고 반응을 천천히 보세요',
          '추측하지 말고 가벼운 안부 연락을 한 번 보낸 뒤 상대 속도를 기다려 보세요',
          '약속이 없더라도 사진이나 짧은 문자 하나로 대화를 이어 보세요'
        ],
        mid: [
          '서로의 하루를 한 줄씩 나누는 가벼운 연락을 이어 가 보세요',
          '가벼운 문자로 안부를 묻고, 다음 만남 날짜는 서두르지 말고 정해 보세요'
        ],
        good: [
          '호감을 표현하는 짧은 문자나 작은 칭찬 하나를 먼저 건네 보세요',
          '가볍게 안부를 묻고 다음에 같이 해볼 일을 하나 제안해 보세요'
        ]
      }
    },
    couple: {
      chung: {
        care: [
          '데이트 날짜와 장소를 문자로 정해 두고, 시간이 바뀌면 카톡으로 바로 알려 주세요',
          '데이트 약속이 어긋나기 쉬우니 일정은 미리 문자로 남기고 무리하게 잡지 마세요',
          '시간이 바뀌기 쉬운 달이라 다음 데이트는 전날 카톡으로 한 번 더 확인하세요'
        ],
        mid: [
          '이번 달 데이트는 한 가지씩만 계획하고, 약속 시간은 전날 다시 확인해 보세요',
          '데이트 장소는 미리 정해 두고, 시간이 바뀌면 바로 연락해 보세요'
        ],
        good: [
          '오랜만에 가고 싶었던 데이트 코스 하나를 골라 예약해 두고, 시간은 서로 확인해 보세요',
          '가고 싶었던 곳 하나를 골라 데이트 날짜를 정해 보세요'
        ]
      },
      hyeong: {
        care: [
          '서운한 말은 데이트 자리에서 바로 꺼내기보다, 하루 두고 차분히 말해 보세요',
          '기념일이나 연락 방식이 엇갈리면 짧게 끊어 두 번에 나눠 말해 보세요',
          '데이트 중 말이 길어질 때는 한 번 멈추고 사실과 기분을 나눠 말해 보세요'
        ],
        mid: [
          '기념일 이야기나 연락 방식이 엇갈리면 짧게 끊어 두 번에 나눠 말해 보세요',
          '답답한 이야기는 데이트 끝에 짧게 꺼내고 다음 날 다시 확인해 보세요'
        ],
        good: [
          '서로 아끼는 점을 한 가지씩 말해 주고, 다음 데이트 계획은 함께 적어 보세요',
          '데이트에서 고마웠던 점을 한 가지씩 말해 보세요'
        ]
      },
      pae: {
        care: [
          '데이트 비용과 만남 시간을 한 번 맞춰 보고, 약속은 문자로 남겨 두세요',
          '데이트 일정이 틀어지기 쉬우니 비용은 미리 정하고 약속은 카톡으로 확인하세요',
          '서운함이 쌓이지 않게 작은 일도 그날 데이트에서 가볍게 말해 보세요'
        ],
        mid: [
          '데이트 코스는 두 개만 추리고, 비용은 미리 비슷하게 나눠 정해 보세요',
          '약속 시간과 비용을 문자로 맞춰 두고, 데이트는 가볍게 즐겨 보세요'
        ],
        good: [
          '작은 선물이나 손편지 한 줄로 고마움을 전하고, 다음 데이트 날짜를 정해 보세요',
          '미뤄 둔 데이트 하나를 다시 잡고 비용은 미리 나눠 정해 보세요'
        ]
      },
      hap: {
        care: [
          '데이트로 함께 보내는 시간이 몰리기 쉬운 달이라, 각자 혼자만의 시간도 하루쯤 남겨 두세요',
          '약속이 겹치기 쉬우니 다음 데이트 하나만 고르고 각자 시간도 남겨 두세요',
          '함께하는 일이 몰릴 수 있으니 데이트와 각자 일정을 미리 달력에 적어 두세요'
        ],
        mid: [
          '데이트와 각자 일정을 달력에 나란히 적고, 무리한 동선은 줄여 보세요',
          '함께하는 약속과 각자 시간을 하나씩 달력에 적어 두세요'
        ],
        good: [
          '하루나 반나절 짧은 여행을 계획하거나, 미뤄 둔 데이트 하나를 꺼내 보세요',
          '가고 싶었던 곳 하나를 골라 가벼운 데이트를 계획해 보세요'
        ]
      },
      none: {
        care: [
          '연락이 뜸해지면 서운해지기 쉬운 달이니, 잠들기 전 짧은 카톡 한 줄을 남겨 보세요',
          '바쁜 날을 미리 말해 두고 데이트 기대는 조금 낮춰 잡으세요',
          '각자 일정이 달라도 잠깐 통화나 짧은 카톡으로 안부를 전해 보세요'
        ],
        mid: [
          '평소처럼 지내되, 이번 주 데이트 하나만 미리 날짜를 정해 두세요',
          '서로의 하루를 저녁에 한 줄씩 나누며 데이트 약속을 가볍게 잡아 보세요'
        ],
        good: [
          '작은 고마움을 말로 한 번 더 전하고, 가벼운 데이트 하나를 계획해 보세요',
          '서로 아끼는 방법을 하나씩 말해 보기 좋은 달이에요'
        ]
      }
    },
    spouse: {
      chung: {
        care: [
          '생활비와 집안일 분담을 이번 주에 한 번 표로 적어, 부딪히기 전에 맞춰 보세요',
          '집안일과 생활비 항목을 하나씩만 정해 두고, 바뀌는 날은 미리 말해 두세요',
          '가사 분담이 어긋나기 쉬우니 이번 주 할 일만 적어 함께 확인하세요'
        ],
        mid: [
          '집안일과 생활비 항목을 하나씩만 정해 두고, 바뀌는 날은 미리 말해 두세요',
          '생활비 통장과 집안일 순서를 미리 적어 두고 서로 확인해 보세요'
        ],
        good: [
          '생활 리듬이 잘 맞기 쉬운 달이니, 함께 해보고 싶었던 살림 계획 하나를 꺼내 보세요',
          '집안 분위기를 바꿀 작은 살림 계획 하나를 함께 정해 보세요'
        ]
      },
      hyeong: {
        care: [
          '가사 이야기가 길어지기 쉬우니, 서운한 말은 하루 두고 부탁 형식으로 말해 보세요',
          '집안일 분담은 눈에 보이는 목록으로 적어, 두 사람이 같은 기준을 보게 해 보세요',
          '지적보다 부탁으로 말하고, 가족 일은 짧게 나눠 말해 보세요'
        ],
        mid: [
          '집안일 분담은 눈에 보이는 목록으로 적어, 두 사람이 같은 기준을 보게 해 보세요',
          '가사 이야기는 짧게 끊어 두 번에 나눠 말하고 서로 확인해 보세요'
        ],
        good: [
          '가족 행사나 집안 계획을 짧게 나눠, 서로 맡은 일을 확인해 보세요',
          '집안일 중 하나를 서로 바꿔 해 보고 어떤지 이야기해 보세요'
        ]
      },
      pae: {
        care: [
          '생활비 지출과 공과금 납부일을 함께 달력에 적어, 빠진 항목이 없는지 확인하세요',
          '공동 지출은 통장 하나로 모으고, 큰 지출은 하루 두고 함께 결정해 보세요',
          '집안 약속과 생활비 조건을 글로 적어 두고 추측 대신 바로 물어보세요'
        ],
        mid: [
          '공동 지출은 통장 하나로 모으고, 큰 지출은 하루 두고 함께 결정해 보세요',
          '생활비 항목과 공과금 날짜를 함께 적어 두고 한 번 더 확인하세요'
        ],
        good: [
          '생활비 절약 목표나 작은 집안 개선 하나를 함께 정해 실행해 보세요',
          '미뤄 둔 집안 살림 하나를 함께 정리해 보세요'
        ]
      },
      hap: {
        care: [
          '함께하는 집안 행사가 몰리기 쉬운 달이라, 가사 분담을 미리 나눠 두세요',
          '가족 모임과 집안일이 겹치기 쉬우니 이번 달 할 일을 하나 줄여 보세요',
          '집안 행사 일정을 달력에 적고, 무리한 가사 분담은 피해 보세요'
        ],
        mid: [
          '가족 모임과 집안일을 달력에 적고, 무리한 일정은 하나 줄여 보세요',
          '집안일과 가족 행사를 나눠 적고 각자 맡은 일을 확인해 보세요'
        ],
        good: [
          '집안 분위기를 바꿀 작은 계획 하나를 함께 골라 실행해 보세요',
          '오랜만에 가족과 함께할 집안 계획 하나를 잡아 보세요'
        ]
      },
      none: {
        care: [
          '생활비나 가사에서 작은 불만이 쌓이기 쉬우니, 저녁에 한 가지씩 바로 말해 보세요',
          '큰 지출이나 집안 결정은 하루 두고 다시 이야기하고, 각자 바쁜 날은 미리 말해 두세요',
          '집안일 기대는 조금 낮춰 잡고, 서운한 점은 그날 짧게 말해 보세요'
        ],
        mid: [
          '평소 살림 방식대로 하되, 이번 주 집안일 하나만 서로 바꿔 보세요',
          '생활비와 집안일을 저녁에 한 줄씩 나눠 확인해 보세요'
        ],
        good: [
          '함께 쓰는 돈의 목표나 주말 집안 계획 하나를 가볍게 정해 보세요',
          '서로 아끼는 점을 하나씩 말해 보기 좋은 달이에요'
        ]
      }
    },
    friend: {
      chung: {
        care: [
          '모임 날짜와 장소를 단체방에 한 번 더 공지하고, 회비는 미리 정해 두세요',
          '모임 약속은 전날 단체방에 확인하고, 시간이 바뀌면 바로 알려 주세요',
          '모임 일정이 바뀌기 쉬우니 장소는 한 곳으로 정하고 단체방에 공지하세요'
        ],
        mid: [
          '모임 약속은 전날 단체방에 확인하고, 시간이 바뀌면 바로 알려 주세요',
          '모임 날짜와 회비를 단체방에 한 번 더 적어 두세요'
        ],
        good: [
          '오랜만에 못 만난 친구를 불러 가벼운 모임 하나를 잡아 보세요',
          '가고 싶었던 곳 하나를 골라 친구들과 가벼운 모임을 잡아 보세요'
        ]
      },
      hyeong: {
        care: [
          '모임에서 말이 길어지면 한 번 멈추고, 농담이 과해지지 않게 살펴보세요',
          '친구들 사이 서운한 일은 추측하지 말고, 다음 모임에서 짧게 물어보세요',
          '모임에서 의견이 갈리면 한 번 멈추고 다음에 다시 이야기해 보세요'
        ],
        mid: [
          '친구들 사이 서운한 일은 추측하지 말고, 다음 모임에서 짧게 물어보세요',
          '모임에서 말이 길어질 때는 짧게 끊어 두 번에 나눠 말해 보세요'
        ],
        good: [
          '친구의 근황을 하나 물어보고, 다음 모임에서 함께 할 가벼운 일을 정해 보세요',
          '모임에서 고마웠던 점을 한 가지씩 말해 보세요'
        ]
      },
      pae: {
        care: [
          '모임 회비와 밥값은 매번 애매하게 두지 말고, 그 자리에서 나눠 정하세요',
          '모임비는 미리 정하고, 약속 장소는 모두가 찾기 쉬운 곳으로 골라 보세요',
          '모임 약속이 어긋날 수 있으니 장소와 시간을 단체방에 글로 남겨 두세요'
        ],
        mid: [
          '모임비는 미리 정하고, 약속 장소는 모두가 찾기 쉬운 곳으로 골라 보세요',
          '모임 회비와 시간을 단체방에 적어 두고 가볍게 만나 보세요'
        ],
        good: [
          '오랜만에 친구 한 명에게 먼저 연락해 가벼운 약속을 잡아 보세요',
          '미뤄 둔 친구 약속 하나를 다시 잡고 회비는 가볍게 나눠 정해 보세요'
        ]
      },
      hap: {
        care: [
          '모임이 겹치기 쉬운 달이라, 꼭 가고 싶은 모임 하나를 먼저 달력에 적어 두세요',
          '약속이 겹치면 하나를 고르고, 모임 회비는 미리 정해 두세요',
          '친구 모임이 몰리기 쉬우니 무리한 약속은 하나 줄여 보세요'
        ],
        mid: [
          '친구 모임과 각자 일정을 확인하고, 무리한 약속은 하나 줄여 보세요',
          '모임 날짜와 각자 일정을 나란히 적고 가벼운 약속을 잡아 보세요'
        ],
        good: [
          '작은 모임이나 가벼운 여행 계획을 하나 세워 보세요',
          '오랜만에 같이 할 가벼운 약속 하나를 잡아 보세요'
        ]
      },
      none: {
        care: [
          '연락이 뜸해진 친구가 있다면, 짧은 안부 메시지 하나를 먼저 보내 보세요',
          '모임 기대는 조금 낮춰 잡고, 바쁜 날은 미리 단체방에 말해 두세요',
          '서운한 일이 생기면 추측하지 말고 가벼운 메시지로 한 번 물어보세요'
        ],
        mid: [
          '평소 만나는 친구와 약속 하나를 잡고, 회비는 가볍게 나눠 정해 보세요',
          '친구들과 하루 이야기를 한 줄씩 나누며 가벼운 약속을 잡아 보세요'
        ],
        good: [
          '친구의 좋은 소식이나 고마운 점 하나를 말로 전해 보세요',
          '서로 아끼는 방법을 하나씩 말해 보기 좋은 달이에요'
        ]
      }
    },
    work: {
      chung: {
        care: [
          '회의 일정과 담당 업무를 글로 남기고, 마감이 바뀌면 바로 공유하세요',
          '업무 분담을 한 번 확인하고, 회의록에 결정 사항만 한 줄 남겨 두세요',
          '회의 시간과 담당 업무가 바뀌기 쉬우니 변경 사항은 바로 공유하세요'
        ],
        mid: [
          '업무 분담을 한 번 확인하고, 회의록에 결정 사항만 한 줄 남겨 두세요',
          '회의 일정과 마감을 캘린더에 적고 변경 사항은 바로 공유해 보세요'
        ],
        good: [
          '같이 진행할 업무 하나를 골라 역할 분담을 먼저 정해 보세요',
          '새 업무의 담당과 마감을 회의에서 짧게 정해 보세요'
        ]
      },
      hyeong: {
        care: [
          '회의에서 의견이 부딪히면 사실과 제안을 나눠 말하고, 결론은 글로 확인하세요',
          '보고는 결론부터 짧게 하고, 서로 맡은 일은 회의 끝에 한 번 확인해 보세요',
          '지적보다 제안으로 말하고, 회의록은 한 번 더 읽어 보세요'
        ],
        mid: [
          '보고는 결론부터 짧게 하고, 서로 맡은 일은 회의 끝에 한 번 확인해 보세요',
          '회의 의견은 짧게 끊어 두 번에 나눠 말하고 역할을 확인해 보세요'
        ],
        good: [
          '동료와 업무 방식 중 맞는 점을 하나 골라 다음 프로젝트에 적용해 보세요',
          '회의에서 고마웠던 동료의 도움을 한 번 짚어 주세요'
        ]
      },
      pae: {
        care: [
          '마감과 담당자, 회의 시간을 문서로 남기고, 변경 사항은 바로 공유하세요',
          '업무 분담표를 한 장 적고, 회의 시간은 미리 캘린더에 넣어 두세요',
          '업무 조건과 마감을 글로 적어 두고 추측 대신 바로 물어보세요'
        ],
        mid: [
          '업무 분담표를 한 장 적고, 회의 시간은 미리 캘린더에 넣어 두세요',
          '마감과 담당자를 문서로 남기고 한 번 더 확인해 보세요'
        ],
        good: [
          '작게 시도해 볼 업무 개선안 하나를 동료와 나눠 보세요',
          '미뤄 둔 업무 하나를 골라 마감을 다시 잡아 보세요'
        ]
      },
      hap: {
        care: [
          '같이 맡은 업무가 몰리기 쉬운 달이라, 역할과 마감을 먼저 나눠 두세요',
          '협업 일정이 겹치기 쉬우니 회의는 짧게 끝내고 역할을 나눠 두세요',
          '업무가 몰려 무리하게 되기 쉬우니 담당과 마감을 하나 줄여 보세요'
        ],
        mid: [
          '협업 일정과 각자 업무를 나란히 적고, 회의는 짧게 끝내 보세요',
          '역할 분담과 마감을 적어 두고 회의는 한 번에 끝내 보세요'
        ],
        good: [
          '팀 안에서 맡아 주면 좋을 역할 하나를 제안해 보세요',
          '오랜만에 동료와 협업 계획 하나를 잡아 보세요'
        ]
      },
      none: {
        care: [
          '업무 경계가 흐려지기 쉬우니, 퇴근 후 연락 기준을 서로 한 번 맞춰 보세요',
          '큰 결정이나 일정 변경은 하루 두고 다시 확인하고, 바쁜 날은 미리 공유하세요',
          '업무 기대는 조금 낮춰 잡고, 마감은 문서로 남겨 두세요'
        ],
        mid: [
          '평소 방식대로 하되, 주간 업무 우선순위 하나만 같이 정해 보세요',
          '업무와 회의 일정을 저녁에 한 줄씩 나눠 확인해 보세요'
        ],
        good: [
          '동료의 수고를 한 번 짚어 주고, 다음 회의 안건 하나를 미리 공유해 보세요',
          '작은 업무 개선 아이디어 하나를 함께 나눠 보기 좋은 달이에요'
        ]
      }
    }
  };

  var TYPE_TOPIC = {
    some: {
      재성: ['썸 단계에서 커피값이나 가벼운 선물을 어떻게 나눌지 이야기가 오가기 쉬워요', '첫 데이트 비용과 다음 약속 장소를 맞춰 볼 일이 생기기 쉬워요'],
      관성: ['약속 시간과 연락 텀을 정하는 이야기가 오가기 쉬워요', '서로의 생활 리듬을 확인할 일이 생기기 쉬워요'],
      식상: ['호감을 말이나 문자로 표현하는 일이 늘기 쉬워요', '좋아하는 것을 서로 알아 가는 대화가 많아지기 쉬워요'],
      인성: ['답장을 기다리며 생각이 길어지기 쉬워요', '연락이 뜸하면 서로를 짐작하게 되기 쉬워요'],
      비겁: ['서로 먼저 연락할지 눈치를 보는 장면이 생기기 쉬워요', '호감의 속도를 맞추려는 마음이 갈리기 쉬워요'],
      _default: ['특별한 일 없이 가벼운 연락이 오가는 달이에요', '썸의 속도를 천천히 확인하기 좋은 달이에요']
    },
    couple: {
      재성: ['데이트 비용과 다음 약속 장소를 맞춰 볼 일이 생기기 쉬워요', '기념일 준비와 선물 이야기가 오가기 쉬워요'],
      관성: ['데이트 시간과 연락 규칙을 확인할 일이 생기기 쉬워요', '서로의 약속을 지키는 이야기가 오가기 쉬워요'],
      식상: ['애정 표현과 데이트 계획이 많아지기 쉬워요', '서로의 생각을 말로 꺼내는 일이 늘기 쉬워요'],
      인성: ['각자 정리할 시간이 필요해져 연락이 뜸해지기 쉬워요', '데이트보다 혼자만의 시간이 그리워지기 쉬워요'],
      비겁: ['데이트 일정을 누가 정할지 정할 일이 생기기 쉬워요', '서로 자기 방식대로 하려는 마음이 세지기 쉬워요'],
      _default: ['특별히 몰리는 일 없이 평소 데이트 흐름대로 가기 쉬운 달이에요', '가벼운 데이트 하나를 잡기 좋은 달이에요']
    },
    spouse: {
      재성: ['생활비와 공동 지출을 맞춰 볼 일이 생기기 쉬워요', '집안 고정비나 큰 지출을 의논할 일이 생기기 쉬워요'],
      관성: ['가사 분담과 집안일 역할을 확인할 일이 생기기 쉬워요', '가족 행사 일정과 집안 규칙 이야기가 오가기 쉬워요'],
      식상: ['집안일을 어떻게 나눌지 말로 꺼내는 일이 늘기 쉬워요', '가족과 함께할 계획을 이야기할 일이 많아지기 쉬워요'],
      인성: ['각자 집에서 쉴 시간이 필요해지기 쉬워요', '집안일을 혼자 정리하려는 마음이 커지기 쉬워요'],
      비겁: ['가사 분담을 누가 더 하는지 따지는 장면이 생기기 쉬워요', '살림 방식을 서로 고집하기 쉬워요'],
      _default: ['특별히 몰리는 집안일 없이 평소 살림 흐름대로 가기 쉬운 달이에요', '집안일과 생활비를 가볍게 점검하기 좋은 달이에요']
    },
    friend: {
      재성: ['모임 회비와 밥값을 어떻게 나눌지 이야기가 오가기 쉬워요', '모임 장소나 여행 경비를 맞춰 볼 일이 생기기 쉬워요'],
      관성: ['모임 약속과 시간을 정하는 이야기가 오가기 쉬워요', '단체방 공지나 모임 규칙을 확인할 일이 생기기 쉬워요'],
      식상: ['친구들과 근황을 나누고 놀러 갈 계획이 늘기 쉬워요', '서로의 이야기를 편하게 꺼내는 일이 많아지기 쉬워요'],
      인성: ['연락이 뜸해진 친구가 떠오르기 쉬운 달이에요', '모임보다 혼자 쉬는 시간이 그리워지기 쉬워요'],
      비겁: ['모임에서 누가 주도할지 정하는 장면이 생기기 쉬워요', '친구끼리 서운한 일이 생기기 쉬워요'],
      _default: ['특별한 모임 없이 평소 친구 관계 흐름대로 가기 쉬운 달이에요', '가벼운 약속 하나 잡기 좋은 달이에요']
    },
    work: {
      재성: ['업무 비용·정산이나 프로젝트 예산 이야기가 오가기 쉬워요', '공동 업무 비용과 성과 배분을 의논할 일이 생기기 쉬워요'],
      관성: ['회의 일정과 업무 분담을 확인할 일이 생기기 쉬워요', '보고 체계와 마감 규칙 이야기가 오가기 쉬워요'],
      식상: ['업무 아이디어와 보고 자료를 만들어 낼 일이 늘기 쉬워요', '회의에서 의견을 꺼내는 일이 많아지기 쉬워요'],
      인성: ['각자 업무를 정리할 시간이 필요해지기 쉬워요', '회의 전에 준비하고 확인할 일이 늘기 쉬워요'],
      비겁: ['업무 분담을 누가 맡을지 정할 일이 생기기 쉬워요', '회의에서 의견이 갈리기 쉬워요'],
      _default: ['특별히 몰리는 업무 없이 평소 일정대로 가기 쉬운 달이에요', '업무 우선순위를 점검하기 좋은 달이에요']
    }
  };

  /* 계절·월별 한 줄 — 달마다 문장이 겹치지 않게 하는 장면 꼬리 */
  var TYPE_MONTH_HINT = {
    some: [
      '새해 첫 연락은 가볍게 안부를 건네 보세요.',
      '2월엔 작은 초콜릿이나 커피 한 잔으로 호감을 표현해 보세요.',
      '3월엔 봄 공원 산책이나 가벼운 전시 데이트를 제안해 보세요.',
      '4월엔 꽃놀이나 야외 산책 약속을 가볍게 잡아 보세요.',
      '5월 연휴에는 사람 많은 곳보다 조용한 카페가 편해요.',
      '6월엔 초여름 저녁 산책을 겸한 가벼운 만남을 제안해 보세요.',
      '7월엔 더위를 피해 짧게 만나는 약속이 부담이 적어요.',
      '8월엔 휴가 일정을 서로 먼저 묻고 가벼운 약속을 잡아 보세요.',
      '9월엔 가을 시작과 함께 새로운 취미를 하나 물어보세요.',
      '10월엔 단풍 나들이나 가벼운 공연 약속을 제안해 보세요.',
      '11월엔 연말 약속이 몰리기 전에 우선순위를 한 번 물어보세요.',
      '12월엔 연말 모임 사이에 짧은 커피 약속 하나를 남겨 두세요.'
    ],
    couple: [
      '1월엔 새해 첫 데이트 약속을 가볍게 정해 보세요.',
      '2월엔 기념일이나 작은 선물로 고마움을 표현하기 좋아요.',
      '3월엔 봄 데이트 코스 하나를 골라 걷기 편한 곳으로 잡아 보세요.',
      '4월엔 꽃놀이나 나들이 데이트를 계획해 보세요.',
      '5월 연휴에는 가족 행사와 데이트 일정을 미리 나눠 적어 두세요.',
      '6월엔 초여름 저녁 데이트나 짧은 드라이브가 잘 어울려요.',
      '7월엔 더위를 피해 실내 데이트나 짧은 여행을 계획해 보세요.',
      '8월엔 여름휴가 일정을 서로 맞추고 무리한 데이트 코스는 줄여 보세요.',
      '9월엔 가을 데이트 코스 하나를 미리 정해 두세요.',
      '10월엔 단풍 데이트나 가벼운 캠핑 계획을 꺼내 보세요.',
      '11월엔 연말 모임 사이에 둘만의 데이트 날짜를 먼저 정해 두세요.',
      '12월엔 연말 데이트나 크리스마스 약속을 미리 예약해 두세요.'
    ],
    spouse: [
      '1월엔 새해 가계 계획과 생활비 예산을 짧게 맞춰 보세요.',
      '2월엔 설 연휴 가족 행사와 집안일 분담을 미리 나눠 두세요.',
      '3월엔 새 학기나 봄맞이 집안 정리를 함께 계획해 보세요.',
      '4월엔 봄맞이 대청소나 집안 정리 항목을 하나씩 나눠 보세요.',
      '5월 가정의 달에는 가족 행사와 집안일 일정을 미리 달력에 적어 두세요.',
      '6월엔 장마 대비 집안 점검과 생활비 항목을 한 번 살펴보세요.',
      '7월엔 냉방비·휴가비 같은 여름 지출을 미리 예산에 넣어 두세요.',
      '8월엔 여름휴가 일정과 집안일 분담을 함께 맞춰 보세요.',
      '9월 추석에는 양가 가족 행사와 이동 일정을 미리 나눠 정하세요.',
      '10월엔 김장·겨울 준비 같은 살림 계획을 하나씩 적어 보세요.',
      '11월엔 연말 가족 모임과 생활비 결산을 미리 표로 적어 두세요.',
      '12월엔 연말 지출과 새해 가계 계획을 함께 정리해 보세요.'
    ],
    friend: [
      '1월엔 새해 모임 약속과 회비 기준을 단체방에 한 번 정해 두세요.',
      '2월엔 오랜만에 못 만난 친구에게 가벼운 약속을 제안해 보세요.',
      '3월엔 봄맞이 가벼운 모임이나 산책 약속을 잡아 보세요.',
      '4월엔 꽃놀이나 나들이 모임 하나를 계획해 보세요.',
      '5월 연휴에는 가족 일정과 친구 모임이 겹치지 않게 미리 조율해 보세요.',
      '6월엔 초여름 저녁 모임이나 가벼운 야외 약속을 잡아 보세요.',
      '7월엔 여름휴가 모임이 몰리기 쉬우니 일정과 경비를 미리 정하세요.',
      '8월엔 휴가 시즌 모임 날짜와 여행 경비를 미리 맞춰 보세요.',
      '9월엔 추석 전후 모임 일정을 미리 단체방에 공유해 보세요.',
      '10월엔 가을 나들이나 등산 모임 하나를 계획해 보세요.',
      '11월엔 연말 모임이 몰리기 쉬우니 참석할 모임을 미리 골라 두세요.',
      '12월엔 연말 모임과 회비를 미리 정하고 무리한 약속은 줄여 보세요.'
    ],
    work: [
      '1월엔 새해 업무 목표와 역할 분담을 회의에서 한 번 맞춰 보세요.',
      '2월엔 분기 초 업무 우선순위를 동료와 함께 적어 보세요.',
      '3월엔 새 분기 프로젝트 일정과 업무 분담을 문서로 남겨 보세요.',
      '4월엔 분기 중간 점검 회의를 짧게 잡고 진행 상황을 공유해 보세요.',
      '5월 연휴 전후 업무 마감과 대체 담당을 미리 정해 두세요.',
      '6월엔 상반기 업무 정리와 보고 자료를 미리 준비해 보세요.',
      '7월엔 하반기 프로젝트 일정과 역할 분담을 한 번 확인해 보세요.',
      '8월엔 휴가 기간 업무 분담과 연락 기준을 동료와 정해 두세요.',
      '9월엔 추석 연휴 전 마감 일정을 미리 공유하고 업무를 나눠 두세요.',
      '10월엔 4분기 목표와 프로젝트 우선순위를 회의에서 정리해 보세요.',
      '11월엔 연말 보고 마감을 달력에 적고 업무 부담을 미리 나눠 보세요.',
      '12월엔 연말 정산과 새해 업무 계획을 회의에서 짧게 정리해 보세요.'
    ]
  };

  var PAIR_MATCH_LINE = {
    chung: '두 사람 일지의 충과 겹치는 달이에요.',
    hyeong: '두 사람 일지의 형과 겹치는 달이에요.',
    pae: '두 사람 일지의 파·해와 겹치는 달이에요.',
    hap: '두 사람 일지의 합과 겹치는 달이에요.'
  };

  function adviceV30(m, typeKey, flags, nameA, nameB) {
    var type = normalizeType(typeKey);
    var rel = m.effectiveRel || 'none';
    var tone = (m.tone === 'good' || m.tone === 'care') ? m.tone : 'mid';
    var bank = (TYPE_ACTIONS[type][rel] && TYPE_ACTIONS[type][rel][tone]) ||
      TYPE_ACTIONS[type].none[tone] || TYPE_ACTIONS[type].none.mid;
    var aVerdict = (m.a && m.a.verdict) || '중립';
    var bVerdict = (m.b && m.b.verdict) || '중립';
    var aRel = (m.a && m.a.relWord) || '';
    var bRel = (m.b && m.b.relWord) || '';
    var salt = [nameA, nameB, m.month, aVerdict, bVerdict, aRel, bRel, tone, m.topic || '',
      flags.stemType, (flags.branchTypes || []).join('')].join('|');
    var action = pickRot(bank, salt + '|' + type + '|act', m.month);
    var topicBank = TYPE_TOPIC[type][m.topic] || TYPE_TOPIC[type]._default;
    var topic = pickRot(topicBank, salt + '|' + type + '|topic', m.month);
    var aInner = (FIT_WORD[aVerdict] || '평범한 기운') + (aRel ? '·원국 ' + aRel : '');
    var bInner = (FIT_WORD[bVerdict] || '평범한 기운') + (bRel ? '·원국 ' + bRel : '');
    var line = m.month + '월엔 ' + action + ' — ' + nameA + ' 님(' + aInner + '), ' + nameB + ' 님(' + bInner + ')인 달이라 ' + topic + '.';
    var matched = (m.monthRel === 'chung' && flags.hasChung) || (m.monthRel === 'hyeong' && flags.hasHyeong) ||
      (m.monthRel === 'pae' && flags.hasPae) || (m.monthRel === 'hap' && flags.hasHap);
    if (matched && PAIR_MATCH_LINE[m.monthRel]) line += ' ' + PAIR_MATCH_LINE[m.monthRel];
    var hints = TYPE_MONTH_HINT[type];
    if (hints && hints[m.month - 1]) line += ' ' + hints[m.month - 1].replace(/^\d+월(엔)?\s*/, '');
    return line;
  }

  function compatCalendar(res, typeKey, opts) {
    var v = V29();
    if (!v || !v.compatCalendar) return { ok: false, reason: 'v2.9 관계 달력 모듈이 없어 관계 달력을 만들 수 없습니다.' };
    var t = typeOf(typeKey);
    var base;
    try { base = v.compatCalendar(res, opts); } catch (e) { return { ok: false, reason: '관계 달력을 계산하지 못했습니다.' }; }
    if (!base || !base.ok) return (base && base.ok === false) ? base : { ok: false, reason: '관계 달력을 만들 수 없습니다.' };
    var flags = pairFlags(res);
    var nm = displayNames(res);
    var months = base.months.map(function (m) {
      var copy = {};
      for (var k in m) if (Object.prototype.hasOwnProperty.call(m, k)) copy[k] = m[k];
      copy.advice = adviceV30(m, t.key, flags, nm.a, nm.b);
      return copy;
    });
    return {
      ok: true, version: VERSION,
      year: base.year, ganji: base.ganji, title: base.title,
      samePerson: base.samePerson, a: base.a, b: base.b, pair: base.pair, seun: base.seun,
      type: { key: t.key, label: t.label, desc: t.desc },
      typeLabel: t.label,
      months: months,
      legend: base.legend,
      rule: base.rule,
      typeRule: '관계 유형(' + t.label + ')을 고르면 달력의 색·판정은 그대로 두고, 그 달의 「관계 한 줄 조언」만 선택한 유형의 장면으로 바뀝니다.',
      note: base.note,
      disclaimer: base.disclaimer
    };
  }

  /* ================================================================
   * 3) 「우리 돈그릇」 — 두 사람의 기존 돈그릇 나란히 + 함께 쓸 때 장면
   * ================================================================ */
  var STYLE_SHORT = { jung: '정재 우세', pyeon: '편재 우세', mid: '재성 중립' };
  var STYLE_FULL = {
    jung: '정해진 수입·지출을 계획대로 관리하는 쪽',
    pyeon: '들어오고 나가는 흐름이 큰 쪽',
    mid: '관리를 시스템에 맡기는 쪽'
  };
  var GUARD_LABEL = { guard: '관리형', loose: '상황형' };

  var TYPE_MONEY = {
    some: { word: '가벼운 만남 비용', spend: '첫 데이트·가벼운 선물 비용', save: '다음 약속 적금', big: '큰 선물·첫 여행 경비' },
    couple: { word: '데이트 비용', spend: '데이트·여행 비용', save: '둘만의 여행·기념일 적금', big: '여행·비싼 선물' },
    spouse: { word: '생활비', spend: '생활비·공과금', save: '공동 통장·비상금', big: '집·차·가전 같은 큰 지출' },
    friend: { word: '모임비', spend: '모임 회비·밥값', save: '모임·여행 경험비 적립', big: '여행 경비·공동 구매' },
    work: { word: '업무 경비', spend: '업무 경비·회식비', save: '비상 운영비·교육비 적립', big: '장비·교육·프로젝트 투자' }
  };

  function styleKeyOf(counts) {
    var jung = (counts && counts.jung) || 0, pyeon = (counts && counts.pyeon) || 0;
    if (jung >= pyeon && jung > 0) return 'jung';
    if (pyeon > jung) return 'pyeon';
    return 'mid';
  }
  function guardKeyOf(f) {
    var g = (f && f.g) || {};
    return ((g['관성'] || 0) + (g['인성'] || 0) >= 35) ? 'guard' : 'loose';
  }
  function riskOf(f, counts) {
    var g = (f && f.g) || {};
    var pyeon = (counts && counts.pyeon) || 0;
    var weak = f && (f.strength === '신약' || f.strength === '태약');
    var jae = g['재성'] || 0, bi = (g['비겁'] || 0), inSeong = (g['인성'] || 0);
    if (bi >= 28 && jae <= 18) return { key: 'gun', label: '군겁쟁재', plain: '사람과 얽힌 공동지출·보증에서 손실 위험이 커질 수 있는 구조' };
    if (weak && jae >= 28) return { key: 'jaeda', label: '재다신약', plain: '투자 규모를 키울수록 감당하기 어려울 수 있는 구조' };
    if (pyeon >= 3) return { key: 'pyeon', label: '편재 다수', plain: '단기 수익·큰 지출에 끌리기 쉬운 구조' };
    if (inSeong >= 28) return { key: 'in', label: '인성 강함', plain: '안전하다고 믿는 자산에 묶이기 쉬운 구조' };
    return { key: 'none', label: '뚜렷한 위험 없음', plain: '규칙 기준 뚜렷한 재물 위험 구조는 없고 습관에서 위험이 생기는 편' };
  }

  var SPEND_RULE = {
    jung_jung: '둘 다 정재 우세라 항목을 미리 표로 만들고 고정비부터 나눠 넣으세요.',
    pyeon_pyeon: '둘 다 편재 우세라 공동 지출 한도를 먼저 정하고 큰 금액은 하루 두고 함께 결정하세요.',
    mid_mid: '둘 다 재성 중립이라 공동 지출은 자동이체와 카드 하나로 모아 매달 한 번만 확인하세요.',
    jung_pyeon: '정재 쪽이 항목을 정리하고 편재 쪽은 변동 지출 한도를 맡아 보세요.',
    jung_mid: '정재 쪽이 예산표를 만들고 중립 쪽이 자동이체를 설정하세요.',
    pyeon_mid: '편재 쪽은 쓰고 싶은 항목을 적고, 중립 쪽이 한도와 자동이체로 받쳐 주세요.'
  };
  var LEAD_RULE = {
    jung_jung: '둘 다 계획표를 세우면 공동 지출이 새지 않아요.',
    pyeon_pyeon: '둘 다 씀씀이가 커질 수 있어 공동 통장과 한도를 먼저 정하는 편이 좋아요.',
    mid_mid: '둘 다 관리 자체보다 자동이체 같은 시스템에 맡기는 편이 편해요.',
    jung_pyeon: '정재 쪽이 기준을 잡고 편재 쪽이 쓸 곳을 고르는 식으로 나누면 균형이 잡혀요.',
    jung_mid: '정재 쪽이 기준표를 만들고 중립 쪽은 자동이체를 맡으면 편해요.',
    pyeon_mid: '편재 쪽의 큰 지출을 중립 쪽이 자동이체·한도로 받쳐 주면 편해요.'
  };
  var STYLE_ORDER = ['jung', 'pyeon', 'mid'];
  function pairStyleKey(sa, sb) {
    var arr = [sa, sb].sort(function (a, b) { return STYLE_ORDER.indexOf(a) - STYLE_ORDER.indexOf(b); });
    return arr[0] + '_' + arr[1];
  }

  function moneyStats(mp, f) {
    var counts = (mp.size && mp.size.counts) || { jung: 0, pyeon: 0 };
    var sk = styleKeyOf(counts);
    var gk = guardKeyOf(f);
    var rk = riskOf(f, counts);
    return {
      style: { key: sk, short: STYLE_SHORT[sk], full: STYLE_FULL[sk] },
      guard: { key: gk, label: GUARD_LABEL[gk], rule: gk === 'guard' ? '관성·인성 35% 이상 — 규칙과 기록으로 관리하는 쪽' : '관성·인성 35% 미만 — 기분과 상황에 따라 흔들리는 쪽' },
      risk: rk,
      sizeWord: mp.size.word,
      ratio: mp.size.ratio,
      ratioText: mp.size.ratioText,
      counts: counts
    };
  }

  function moneyPair(res, typeKey) {
    var v = V29();
    if (!v || !v.moneyPot) return { ok: false, reason: 'v2.9 돈그릇 모듈이 없어 조합을 만들 수 없습니다.' };
    if (!res || !res.ok) return { ok: false, reason: '궁합 결과가 없습니다.' };
    var inputs = res.inputs;
    if (!inputs || !inputs.a || !inputs.b) return { ok: false, reason: '두 사람의 출생 정보가 없어 돈그릇 조합을 만들 수 없습니다.' };
    var t = typeOf(typeKey);
    var pa = personData(inputs.a, 'money');
    var pb = personData(inputs.b, 'money');
    if (!pa || !pb || !pa.interp || !pb.interp) return { ok: false, reason: '두 사람의 재물 해석을 계산하지 못했습니다.' };
    var mpA, mpB;
    try { mpA = v.moneyPot(pa.interp, pa.result, pa.analysis); } catch (e) { mpA = null; }
    try { mpB = v.moneyPot(pb.interp, pb.result, pb.analysis); } catch (e) { mpB = null; }
    if (!mpA || !mpA.ok || !mpB || !mpB.ok) return { ok: false, reason: '두 사람의 돈그릇 요약을 만들지 못했습니다.' };
    var fA = pa.facts, fB = pb.facts;
    var stA = moneyStats(mpA, fA), stB = moneyStats(mpB, fB);
    var nm = displayNames(res);
    var key = pairStyleKey(stA.style.key, stB.style.key);
    var tm = TYPE_MONEY[t.key] || TYPE_MONEY.couple;

    var lead = nm.a + ' 님은 ' + stA.sizeWord + '·' + stA.style.short + ', ' + nm.b + ' 님은 ' + stB.sizeWord + '·' + stB.style.short +
      ' — ' + tm.word + '에서는 ' + LEAD_RULE[key];

    /* 공동 지출: 두 사람의 관리 성향(정재/편재/중립) 조합 + 유형별 장면 */
    var spendText = tm.spend + ': ' + nm.a + ' 님(재성 ' + stA.ratioText + '·' + stA.style.short + '), ' +
      nm.b + ' 님(재성 ' + stB.ratioText + '·' + stB.style.short + ') 조합이라 ' + SPEND_RULE[key];

    /* 저축: 두 사람의 관리형/상황형(관성+인성 35% 기준) + 그릇 크기 조합 */
    var guardKey = stA.guard.key === 'guard' && stB.guard.key === 'guard' ? 'gg'
      : (stA.guard.key === 'guard' || stB.guard.key === 'guard') ? 'one' : 'none';
    var saveRule;
    if (guardKey === 'gg') saveRule = '두 사람 모두 관리형이라 저축은 월급일 자동이체로 나눠 두면 잘 유지돼요.';
    else if (guardKey === 'one') {
      var who = stA.guard.key === 'guard' ? nm.a : nm.b;
      var other = stA.guard.key === 'guard' ? nm.b : nm.a;
      saveRule = who + ' 님처럼 규칙·기록으로 관리하는 쪽이 자동이체 금액을 정하고, ' + other + ' 님은 월말에 한 번 함께 확인해 보세요.';
    } else saveRule = '두 사람 모두 상황형이라 저축은 의지보다 월급일 자동이체로 먼저 빼 두는 편이 안전해요.';
    var sizeKey = (stA.sizeWord === '두터운 편' && stB.sizeWord === '두터운 편') ? 'tt'
      : (stA.sizeWord === '얇은 편' && stB.sizeWord === '얇은 편') ? 'nn' : 'mix';
    var saveSize;
    if (sizeKey === 'tt') saveSize = '둘 다 재물 그릇이 두터운 편이라 들어오고 나가는 금액이 커지기 쉬워요 — 비상금은 3개월치부터 공동 계좌에 따로 모으세요.';
    else if (sizeKey === 'nn') saveSize = '둘 다 재성이 얇은 편이라 큰 금액보다 비상금 3개월치를 먼저 모으고, ' + tm.save + ' 자동이체도 함께 넣어 보세요.';
    else saveSize = '그릇 크기가 달라도 ' + tm.save + '처럼 공동 목표 하나로 모으면 관리가 쉬워요 — 지출용과 저축용 계좌를 나눠 두세요.';
    var saveText = saveRule + ' ' + nm.a + ' 님 재성 ' + stA.ratioText + '·' + nm.b + ' 님 재성 ' + stB.ratioText + ' 기준으로 보면 ' + saveSize;

    /* 큰 지출 결정: 두 사람의 기존 위험 행동 가설(군겁쟁재·재다신약·편재 다수·인성 강함·없음) 조합 */
    var riskText = tm.big + ': ' + nm.a + ' 님(' + stA.risk.label + ' — ' + stA.risk.plain + '), ' +
      nm.b + ' 님(' + stB.risk.label + ' — ' + stB.risk.plain + '). 큰 결정은 금액 한도를 먼저 정하고 하루 두고 함께 결정하세요.';
    if (stA.risk.key === 'none' && stB.risk.key === 'none') {
      riskText = tm.big + ': ' + nm.a + ' 님(' + stA.risk.plain + '), ' + nm.b + ' 님(' + stB.risk.plain + ') — 뚜렷한 위험 구조는 없지만 금액 한도를 정하고 하루 두고 함께 결정하세요.';
    }

    var scenes = [
      { key: 'spend', label: '공동 지출', text: spendText },
      { key: 'save', label: '저축', text: saveText },
      { key: 'big', label: '큰 지출 결정', text: riskText }
    ];

    return {
      ok: true, version: VERSION,
      title: '우리 돈그릇',
      type: { key: t.key, label: t.label, desc: t.desc },
      names: { a: nm.a, b: nm.b },
      a: { name: nm.a, pot: mpA, stats: stA },
      b: { name: nm.b, pot: mpB, stats: stB },
      stylePair: key, guardPair: guardKey, sizePair: sizeKey,
      lead: lead,
      together: { label: '함께 쓸 때 한 줄', text: lead, scenes: scenes },
      sources: [
        nm.a + ' 그릇 크기·강점·주의·2027 신년운세 「돈」 → 기존 「내 돈그릇 한눈에」(v2.9) 그대로',
        nm.b + ' 그릇 크기·강점·주의·2027 신년운세 「돈」 → 기존 「내 돈그릇 한눈에」(v2.9) 그대로',
        '공동 지출 → 재성 구조의 정재·편재 개수(기존 관리 성향 기준) + 관계 유형 장면',
        '저축 → 관성·인성 비율 35% 기준(기존 관리 성향 기준) + 그릇 크기 조합',
        '큰 지출 결정 → 기존 소비·투자 위험 행동 가설(군겁쟁재·재다신약·편재 다수·인성 강함) 조합'
      ],
      rule: '새로 계산하거나 점수를 매기지 않고, 두 사람의 기존 「내 돈그릇 한눈에」 값(재성 비율·정재/편재·관리 성향·위험 행동 가설)과 관계 유형만 조합한 안내입니다.',
      note: '같은 값(그릇 크기·정재/편재·관리 성향·위험 구조)을 가진 두 사람은 같은 문장이 나옵니다. 투자 조언이 아닙니다.',
      disclaimer: '사주명리학은 과학적으로 검증된 재정 진단 수단이 아닙니다. 이 조합은 두 사람의 기존 재물 해석 값을 나란히 읽은 참고 자료이며, 실제 지출·투자 결정을 대신하지 않습니다.'
    };
  }

  /* ================================================================
   * 4) 「앞으로 3년 흐름」(2027~2029) — 기존 세운 판정 조합
   * ================================================================ */
  var YEAR_START = 2027, YEAR_END = 2029;
  var VERDICT_FAM = function (v) {
    if (v === '부합' || v === '부분 부합') return 'favor';
    if (v === '어긋남' || v === '견제') return 'caution';
    return 'mixed';
  };
  function yearTone(va, vb) {
    var fa = VERDICT_FAM(va), fb = VERDICT_FAM(vb);
    if (fa === 'favor' && fb === 'favor') return { tone: 'good', toneWord: '좋음', rule: '두 사람 모두 잘 맞는 기운 → 좋음' };
    if (fa === 'caution' && fb === 'caution') return { tone: 'care', toneWord: '조심', rule: '두 사람 모두 버거운 기운 → 조심' };
    if ((fa === 'mixed' && fb === 'caution') || (fa === 'caution' && fb === 'mixed')) return { tone: 'care', toneWord: '조심', rule: '한 사람이 버거운 기운 + 다른 사람이 섞인 기운 → 조심' };
    return { tone: 'mid', toneWord: '보통', rule: '잘 맞는·섞인·버거운 기운이 섞임 → 보통' };
  }

  var TYPE_YEAR_SCENE = {
    some: {
      good: [
        '썸의 대화를 한 단계 넓혀 볼 수 있는 해예요 — 가벼운 연락을 꾸준히 이어 가며 공통 관심사를 하나씩 늘려 보세요',
        '호감을 가볍게 표현하기 좋은 흐름이에요 — 다음 만남 날짜를 먼저 제안하고 상대 속도를 살펴보세요',
        '썸에서 다음 단계로 가볍게 한 걸음 내디디기 좋은 흐름이에요 — 좋아하는 것을 하나 더 알아 가고 다음 만남을 제안해 보세요'
      ],
      mid: [
        '썸의 속도를 천천히 맞춰 가는 해예요 — 연락 텀과 만남 빈도를 서로 확인하며 서두르지 마세요',
        '가까워지기도 멀어지기도 하는 흐름이니 — 한 달에 한 번은 가벼운 약속을 잡아 대화를 이어 가 보세요',
        '썸의 온도를 일정하게 유지하기 좋은 해예요 — 연락 빈도를 한 번 맞추고 가벼운 약속을 꾸준히 이어 가세요'
      ],
      care: [
        '썸의 흐름이 잠시 멈추기 쉬운 해예요 — 연락을 재촉하지 말고 짧은 안부만 남기며 상대 반응을 기다려 보세요',
        '약속이 미뤄지기 쉬운 해예요 — 다음 만남을 서두르지 말고 가벼운 문자로 안부를 이어 가 보세요',
        '호감을 확인하기 어려운 해일 수 있어요 — 상대의 속도를 재지 말고 짧은 안부와 가벼운 약속 하나만 남겨 두세요'
      ]
    },
    couple: {
      good: [
        '데이트와 여행 계획을 함께 꺼내기 좋은 해예요 — 둘만의 기념일이나 짧은 여행 하나를 정해 보세요',
        '애정 표현이 자연스럽게 오가는 흐름이에요 — 고마운 점을 말로 더 자주 전해 보세요',
        '둘만의 시간을 늘리기 좋은 해예요 — 미뤄 둔 데이트나 짧은 여행을 하나 계획해 보세요'
      ],
      mid: [
        '데이트의 리듬을 다시 맞춰 보는 해예요 — 한 달에 한 번은 둘만의 데이트 날짜를 먼저 정해 두세요',
        '일상에 밀려 데이트가 줄기 쉬운 흐름이니 — 짧게라도 정기적인 데이트 약속을 달력에 넣어 두세요',
        '평소 데이트 흐름을 지키는 해예요 — 바쁜 주에도 짧은 데이트 하나는 남겨 두세요'
      ],
      care: [
        '데이트 일정이 엇갈리기 쉬운 해예요 — 무리한 계획은 줄이고 약속을 문자로 남기며 서운한 말은 하루 두고 꺼내 보세요',
        '서로 바쁜 일이 늘기 쉬운 해예요 — 데이트 기대는 조금 낮추고 짧은 연락으로 안부를 이어 가 보세요',
        '서로의 일정이 엇갈리기 쉬운 해예요 — 약속을 문자로 남기고 데이트는 짧게 자주 잡아 보세요'
      ]
    },
    spouse: {
      good: [
        '살림과 가족 계획을 함께 꾸리기 좋은 해예요 — 생활비 목표나 집안 계획 하나를 함께 정해 보세요',
        '가사 분담이 자연스럽게 맞아가는 흐름이에요 — 고마운 점을 말로 확인해 보세요',
        '집안일과 생활비를 함께 정리하며 살림이 편해지기 좋은 해예요 — 공동 목표 하나를 정해 보세요'
      ],
      mid: [
        '살림의 규칙을 다시 맞춰 보는 해예요 — 생활비 항목과 가사 분담을 한 번 표로 적어 보세요',
        '가족 일정이 오가기 쉬운 흐름이니 — 집안일과 생활비를 달력에 적어 미리 나눠 두세요',
        '살림을 무리 없이 이어 가는 해예요 — 고정비와 집안일 목록을 한 번씩 점검해 보세요'
      ],
      care: [
        '생활비와 가사 분담에서 부딪히기 쉬운 해예요 — 표로 적어 미리 맞추고 큰 지출은 하루 두고 결정하세요',
        '집안일이 몰리기 쉬운 해예요 — 무리한 가족 일정은 줄이고 집안일을 나눠 두세요',
        '집안일과 지출에서 작은 불만이 쌓이기 쉬운 해예요 — 저녁에 한 가지씩 말하고 큰 지출은 하루 두고 결정하세요'
      ]
    },
    friend: {
      good: [
        '친구 모임과 가벼운 여행을 즐기기 좋은 해예요 — 오랜만에 못 만난 친구에게 먼저 연락해 보세요',
        '모임이 즐겁게 이어지기 쉬운 흐름이에요 — 새로운 친구 모임 하나를 가볍게 잡아 보세요',
        '친구 관계가 넓어지기 좋은 해예요 — 새로운 모임이나 가벼운 여행 하나를 계획해 보세요'
      ],
      mid: [
        '모임의 리듬을 맞춰 가는 해예요 — 회비와 약속을 단체방에 미리 적어 두세요',
        '친구 관계에 큰 변화 없이 흘러가기 쉬운 해예요 — 가벼운 안부 연락을 한 달에 한 번은 보내 보세요',
        '평소 친구 관계를 이어 가는 해예요 — 단체방 공지와 회비 기준을 한 번 정리해 보세요'
      ],
      care: [
        '모임 일정이 어긋나기 쉬운 해예요 — 약속을 단체방에 다시 공지하고 회비는 미리 정해 두세요',
        '친구 사이 서운한 일이 생기기 쉬운 해예요 — 추측하지 말고 가벼운 메시지로 한 번 확인해 보세요',
        '모임이 어긋나거나 서운한 일이 생기기 쉬운 해예요 — 약속을 미리 공지하고 밥값은 그 자리에서 나눠 정하세요'
      ]
    },
    work: {
      good: [
        '업무 분담과 협업이 잘 굴러가기 좋은 해예요 — 맡고 싶었던 역할이나 작은 개선안을 제안해 보세요',
        '동료와 함께 새로운 프로젝트를 꺼내기 좋은 흐름이에요 — 회의에서 의견을 하나씩 나눠 보세요',
        '업무 협업이 순조롭게 굴러가기 좋은 해예요 — 회의에서 개선안을 하나 꺼내 보세요'
      ],
      mid: [
        '업무 우선순위를 다시 정리하는 해예요 — 회의록과 업무 분담표를 한 번 정비해 보세요',
        '큰 변화 없이 일정대로 흘러가기 쉬운 해예요 — 분기마다 업무 목표와 마감을 한 번씩 확인하세요',
        '평소 업무 페이스를 유지하기 좋은 해예요 — 분기마다 마감과 역할 분담을 한 번 확인하세요'
      ],
      care: [
        '회의와 업무 분담에서 부딪히기 쉬운 해예요 — 결정 사항을 글로 남기고 마감을 자주 공유하세요',
        '업무 부담이 커지기 쉬운 해예요 — 새 일을 늘리기보다 맡은 업무를 정리하고 경계를 분명히 하세요',
        '업무 부담과 회의 일정이 엇갈리기 쉬운 해예요 — 결정 사항을 글로 남기고 무리한 업무는 줄여 보세요'
      ]
    }
  };

  function relWordOf(rel) {
    if (!rel) return '';
    var words = [];
    if ((rel.chung || []).length) words.push('충');
    if ((rel.hyeong || []).length) words.push('형');
    if ((rel.pa || []).length) words.push('파');
    if ((rel.hae || []).length) words.push('해');
    if ((rel.hap || []).length) words.push('합');
    return words.join('·');
  }

  function years(res, typeKey, opts) {
    if (!res || !res.ok) return { ok: false, reason: '궁합 결과가 없습니다.' };
    var tl = TL(), ny = NY();
    if (!tl || !ny) return { ok: false, reason: '타임라인·신년운세 모듈이 없어 3년 흐름을 만들 수 없습니다.' };
    var inputs = res.inputs;
    if (!inputs || !inputs.a || !inputs.b) return { ok: false, reason: '두 사람의 출생 정보가 없어 3년 흐름을 만들 수 없습니다.' };
    var t = typeOf(typeKey);
    var nm = displayNames(res);
    var pa = personData(inputs.a, 'years');
    var pb = personData(inputs.b, 'years');
    if (!pa || !pb) return { ok: false, reason: '두 사람의 세운을 계산하지 못했습니다.' };
    var flags = pairFlags(res);
    var list = [];
    var usedScenes = {};
    var start = (opts && opts.start) || YEAR_START;
    var end = (opts && opts.end) || YEAR_END;
    for (var y = start; y <= end; y++) {
      var gz;
      try { gz = ny.yearGanji(y); } catch (e) { gz = null; }
      var sa = null, sb = null;
      try { sa = tl.seunTimeline(pa.result, pa.analysis, y, 0).items[0]; } catch (e) { sa = null; }
      try { sb = tl.seunTimeline(pb.result, pb.analysis, y, 0).items[0]; } catch (e) { sb = null; }
      if (!gz || !sa || !sb) return { ok: false, reason: y + '년 세운을 계산하지 못했습니다.' };
      var va = (sa.fit && sa.fit.verdict) || '중립';
      var vb = (sb.fit && sb.fit.verdict) || '중립';
      var tt = yearTone(va, vb);
      var themeA = (sa.theme && sa.theme.title) || '';
      var themeB = (sb.theme && sb.theme.title) || '';
      var relA = relWordOf(sa.relations), relB = relWordOf(sb.relations);
      var bank = TYPE_YEAR_SCENE[t.key][tt.tone];
      var salt = [nm.a, nm.b, y, va, vb, themeA, themeB, relA, relB, flags.stemType, (flags.branchTypes || []).join('')].join('|');
      var startIdx = mix32(hash(salt + '|' + t.key + '|year')) % bank.length;
      var scene = '';
      for (var bi = 0; bi < bank.length; bi++) {
        var cand = bank[(startIdx + bi) % bank.length];
        if (!usedScenes[cand]) { scene = cand; usedScenes[cand] = 1; break; }
      }
      if (!scene) scene = bank[startIdx];
      var line = y + ' ' + gz.ko + '년엔 ' + scene + '. ' + nm.a + ' 님은 \'' + themeA + '\' 흐름에 ' +
        (FIT_WORD[va] || '평범한 기운') + '(' + va + '), ' + nm.b + ' 님은 \'' + themeB + '\' 흐름에 ' +
        (FIT_WORD[vb] || '평범한 기운') + '(' + vb + ')이에요.';
      var basis = y + ' ' + gz.ko + '(' + gz.hanja + ') · ' + nm.a + ' 님 세운 ' + sa.ko + '(' + sa.hanja + ') ' + va +
        '·\'' + themeA + '\'·원국 ' + (relA || '특이 관계 없음') + ' / ' + nm.b + ' 님 세운 ' + sb.ko + '(' + sb.hanja + ') ' + vb +
        '·\'' + themeB + '\'·원국 ' + (relB || '특이 관계 없음') + ' → ' + tt.rule + ' (' + tt.toneWord + ')';
      list.push({
        year: y, label: y + ' ' + gz.ko + '년', ko: gz.ko, hanja: gz.hanja,
        tone: tt.tone, toneWord: tt.toneWord,
        line: line, basis: basis,
        a: { name: nm.a, verdict: va, fitWord: FIT_WORD[va] || '평범한 기운', ko: sa.ko, hanja: sa.hanja, theme: themeA, relWord: relA, stemGod: sa.stemGod, branchGod: sa.branchGod, age: sa.age },
        b: { name: nm.b, verdict: vb, fitWord: FIT_WORD[vb] || '평범한 기운', ko: sb.ko, hanja: sb.hanja, theme: themeB, relWord: relB, stemGod: sb.stemGod, branchGod: sb.branchGod, age: sb.age }
      });
    }
    return {
      ok: true, version: VERSION,
      title: '앞으로 3년 흐름',
      span: start + '~' + end,
      type: { key: t.key, label: t.label, desc: t.desc },
      years: list,
      rule: '매년 표시(좋음·보통·조심)는 두 사람의 기존 세운 판정(부합·부분 부합·혼재·중립·어긋남·견제)을 합친 표시입니다. 새 점수를 따로 매기지 않았고, 관계의 우열이나 특정 사건의 발생을 뜻하지 않습니다.',
      note: '세운은 입춘 기준이며, 두 사람의 기존 타임라인 세운 계산값을 그대로 씁니다. 같은 입력이면 항상 같은 표시와 문장이 나옵니다.',
      disclaimer: '사주명리학은 과학적으로 검증된 미래 예측 수단이 아닙니다. 이 흐름은 두 원국과 세운 간지의 관계를 기존 규칙으로 비교한 참고 자료이며, 특정 사건을 단정하지 않습니다.'
    };
  }

  /* ================================================================
   * 사람 데이터 캐시 (기존 엔진 계산값 재사용 — 새 계산 규칙 없음)
   * ================================================================ */
  var personCache = {}, personCacheOrder = [];
  function personData(input, need) {
    var mr = MR(), sa = SA();
    if (!mr || !sa || !input) return null;
    var key = JSON.stringify(input);
    if (personCache[key]) return personCache[key];
    var r, a;
    try { r = mr.compute(input); } catch (e) { return null; }
    if (!r || !r.ok) return null;
    try { a = sa.analyze(r); } catch (e) { return null; }
    if (!a) return null;
    var data = { result: r, analysis: a, facts: null, interp: null };
    var v25 = NH.SajuV25;
    if (v25 && v25.facts) { try { data.facts = v25.facts(a); } catch (e) { data.facts = null; } }
    var si = SI();
    if (si && si.build) {
      try { data.interp = si.build(r, a, { intensity: 5 }); } catch (e) { data.interp = null; }
    }
    personCache[key] = data;
    personCacheOrder.push(key);
    if (personCacheOrder.length > 60) { delete personCache[personCacheOrder.shift()]; }
    return data;
  }

  function compat(res, typeKey, opts) {
    if (!res || !res.ok) return { ok: false, reason: '궁합 결과가 없습니다.' };
    var t = typeOf(typeKey);
    return {
      ok: true, version: VERSION,
      type: { key: t.key, label: t.label, desc: t.desc },
      headline: headline(res, t.key),
      calendar: compatCalendar(res, t.key, opts),
      money: moneyPair(res, t.key),
      years: years(res, t.key, opts)
    };
  }

  NH.SajuV30 = {
    VERSION: VERSION,
    DEFAULT_TYPE: DEFAULT_TYPE,
    TYPES: TYPES,
    types: types,
    normalizeType: normalizeType,
    headline: headline,
    compatCalendar: compatCalendar,
    moneyPair: moneyPair,
    years: years,
    compat: compat,
    _internal: {
      TYPE_ACTIONS: TYPE_ACTIONS, TYPE_TOPIC: TYPE_TOPIC, TYPE_MONTH_HINT: TYPE_MONTH_HINT,
      TYPE_HEADLINE: TYPE_HEADLINE, TYPE_YEAR_SCENE: TYPE_YEAR_SCENE, TYPE_MONEY: TYPE_MONEY,
      pairFlags: pairFlags, adviceV30: adviceV30, yearTone: yearTone, styleKeyOf: styleKeyOf,
      guardKeyOf: guardKeyOf, riskOf: riskOf, relKeyOf: relKeyOf
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
