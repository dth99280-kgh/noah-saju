/* NOAH SAJU — v3.1 관계 유형 8종 확장 · 「꺼내기 어려운 말, 이렇게 말해 보세요」 말하기 카드
 * ------------------------------------------------------------------
 *   NOAH.SajuV31
 *     VERSION = '3.1.0'
 *     types()                         관계 유형 8종 (썸·연인·배우자·친구·직장 + 부모·자녀·형제자매·사업 파트너)
 *     normalizeType(key)              유효한 유형 키로 정리 (기본 연인)
 *     headline(res, typeKey)          「우리 관계 한 줄」 — 8유형
 *     compatCalendar(res, typeKey)    v2.9 12달 관계 달력 + 8유형별 「관계 한 줄 조언」
 *     moneyPair(res, typeKey)         「우리 돈그릇」 — 두 사람의 기존 돈그릇 나란히 + 8유형 장면
 *     years(res, typeKey, opts)       「앞으로 3년 흐름」(2027~2029) — 8유형
 *     talkCards(res, typeKey)         「꺼내기 어려운 말, 이렇게 말해 보세요」 8장면 × 8유형
 *     compat(res, typeKey, opts)      위 다섯 가지를 한 번에
 *
 * 원칙
 *   · 새 명리 규칙·새 점수·새 서열을 만들지 않는다.
 *   · 기존 5유형(썸·연인·배우자·친구·직장)의 문장은 v3.0 SajuV30과 글자 그대로 같다
 *     (v3.0의 표를 그대로 읽어 쓰고, 나머지 3유형만 새로 쓴다).
 *   · 새 3유형(부모·자녀 / 형제자매 / 사업 파트너)은 생활 장면을 확실히 가른다 —
 *     용돈·진로·생활 습관 / 집안 일·부모님·추억 / 업무 분담·수익 배분·의사결정.
 *   · 말하기 카드는 두 사람의 기존 값(일간·일지 관계·강한 십성)과 관계 유형으로 고른
 *     대화 예시일 뿐이다. 새 점수·판정 없음, 관계의 우열을 매기지 않는다.
 *   · 단정적 예언·겁주기·임의 수치 금지.
 */
(function (global) {
  'use strict';

  var NH = global.NOAH || (global.NOAH = {});
  var VERSION = '3.1.0';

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
  function V30() { return NH.SajuV30 || null; }
  function V29() { return NH.SajuV29 || null; }
  function NY() { return NH.SajuNewYear || null; }
  function TL() { return NH.SajuTimeline || null; }
  function MR() { return NH.Manseryeok || null; }
  function SA() { return NH.SajuAnalysis || null; }
  function SI() { return NH.SajuInterpretation || null; }
  function oldInternal() {
    var v = V30();
    return (v && v._internal) || {};
  }
  function mergeMaps(oldObj, newObj) {
    var out = {}, k;
    oldObj = oldObj || {}; newObj = newObj || {};
    for (k in oldObj) if (Object.prototype.hasOwnProperty.call(oldObj, k)) out[k] = oldObj[k];
    for (k in newObj) if (Object.prototype.hasOwnProperty.call(newObj, k)) out[k] = newObj[k];
    return out;
  }

  var GRADE_WORD = { good: '좋음', mid: '보통', care: '조심' };
  var FIT_WORD = {
    '부합': '잘 맞는 기운', '부분 부합': '조금 맞는 기운', '혼재': '섞인 기운',
    '중립': '평범한 기운', '어긋남': '버거운 기운', '견제': '힘이 새는 기운'
  };
  var HAP_TYPES = ['육합', '반합', '삼합', '방합', '가합'];

  /* ================================================================
   * 0) 관계 유형 8종 — 기존 5종 유지 + 부모·자녀 / 형제자매 / 사업 파트너
   * ================================================================ */
  var TYPES = [
    { key: 'some', label: '썸', desc: '서로 알아 가는 단계' },
    { key: 'couple', label: '연인', desc: '연애 중인 두 사람' },
    { key: 'spouse', label: '배우자', desc: '함께 살아가는 두 사람' },
    { key: 'friend', label: '친구', desc: '편하게 오래 가는 사이' },
    { key: 'work', label: '직장', desc: '같이 일하는 사이' },
    { key: 'family', label: '부모·자녀', desc: '부모와 자녀 사이' },
    { key: 'sibling', label: '형제자매', desc: '한집에서 자란 형제·자매' },
    { key: 'partner', label: '사업 파트너', desc: '같이 사업을 꾸리는 사이' }
  ];
  var TYPE_LABEL = {
    some: '썸', couple: '연인', spouse: '배우자', friend: '친구', work: '직장',
    family: '부모·자녀', sibling: '형제자매', partner: '사업 파트너'
  };
  var OLD5 = ['some', 'couple', 'spouse', 'friend', 'work'];
  var DEFAULT_TYPE = 'couple';

  function normalizeType(key) {
    return TYPE_LABEL[key] ? key : DEFAULT_TYPE;
  }
  function types() {
    return TYPES.map(function (t) { return { key: t.key, label: t.label, desc: t.desc }; });
  }
  function typeOf(key) {
    var k = normalizeType(key);
    for (var i = 0; i < TYPES.length; i++) {
      if (TYPES[i].key === k) return { key: TYPES[i].key, label: TYPES[i].label, desc: TYPES[i].desc };
    }
    return { key: DEFAULT_TYPE, label: TYPE_LABEL[DEFAULT_TYPE], desc: '' };
  }

  /* 두 사람의 기존 관계 플래그 (V30과 같은 규칙) */
  function pairFlags(res) {
    var oi = oldInternal();
    if (oi.pairFlags) {
      try { return oi.pairFlags(res); } catch (e) { /* 아래 자체 계산 */ }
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
    var oi = oldInternal();
    if (oi.relKeyOf) { try { return oi.relKeyOf(flags); } catch (e) { /* 아래 */ } }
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
   * 1) 「우리 관계 한 줄」 — 8유형
   * ================================================================ */
  var TYPE_HEADLINE_NEW = {
    family: {
      chung: '일지가 충이라 용돈·진로 이야기가 부딪히기 쉬워요. 부모·자녀 사이에서는 결정을 재촉하기보다 아이가 원하는 것부터 한 번에 하나씩 물어보세요.',
      hyeong: '일지에 형이 있어 생활 습관 이야기가 잔소리처럼 꼬이기 쉬워요. 부모·자녀 사이에서는 지적보다 오늘 지킨 습관 하나를 먼저 짚어 주세요.',
      pae: '일지에 파·해가 있어 약속이나 용돈 날이 어긋나기 쉬워요. 부모·자녀 사이에서는 규칙을 글로 적고 바뀌는 날은 미리 알려 주세요.',
      hap: '일지가 합으로 묶여 서로 마음이 잘 통하기 쉬워요. 부모·자녀 사이에서는 용돈·진로의 간섭과 응원의 선을 물어보며 함께 계획을 세워 보세요.',
      geuk: '일간이 서로 극해 하려는 말이 잔소리로 들리기 쉬워요. 부모·자녀 사이에서는 진로 충고를 한 번에 하나만, 부탁 형식으로 꺼내 보세요.',
      fav: '일간이 서로 도와 말이 잘 통하는 구조예요. 부모·자녀 사이에서는 아이가 스스로 정할 공부·생활 습관의 몫을 남겨 두고 함께 확인해 보세요.',
      bi: '일간이 같은 오행이라 고집이 서로 닮아 부딪히기 쉬워요. 부모·자녀 사이에서는 서로 다른 공부·생활 습관 방식을 하나 인정해 주세요.',
      none: '일간·일지에 뚜렷한 관계가 없어 부모·자녀의 규칙은 대화로 정하기 나름이에요. 용돈·공부·귀가 시간 중 하나만 골라 함께 정해 보세요.'
    },
    sibling: {
      chung: '일지가 충이라 집안 일과 부모님 이야기가 자주 부딪히기 쉬워요. 형제자매끼리는 이번 주 맡은 일만 말로 정하고 나머지는 나눠 두세요.',
      hyeong: '일지에 형이 있어 어린 시절 추억이 서운함으로 꼬이기 쉬워요. 형제자매끼리는 누가 더 했는지보다 지금 필요한 것을 먼저 말해 보세요.',
      pae: '일지에 파·해가 있어 부모님 일정이나 추억 이야기가 어긋나기 쉬워요. 형제자매끼리는 연락 담당과 날짜만 단체방에 적어 두세요.',
      hap: '일지가 합으로 묶여 한집처럼 가깝게 지내기 쉬워요. 형제자매끼리는 각자 생활도 남겨 두고 집안 일은 번갈아 맡아 보세요.',
      geuk: '일간이 서로 극해 옛날 추억으로 말다툼하기 쉬워요. 형제자매끼리는 농담으로 넘기지 말고 서운했던 점을 하나만 꺼내 보세요.',
      fav: '일간이 서로 도와 필요할 때 기대기 좋은 구조예요. 형제자매끼리는 부모님 관련 일을 나눠 맡고 고마운 점을 말로 전해 보세요.',
      bi: '일간이 같은 오행이라 서로 닮아 부모님 앞에서 의견이 겹치기 쉬워요. 형제자매끼리는 역할을 하나씩 나눠 말해 보세요.',
      none: '일간·일지에 뚜렷한 관계가 없어 형제자매의 거리는 연락으로 만들어요. 부모님 근황을 한 달에 한 번 함께 확인해 보세요.'
    },
    partner: {
      chung: '일지가 충이라 의사결정 시점과 업무 분담이 자주 엇갈리기 쉬워요. 사업 파트너끼리는 결정 사항을 글로 남기고 회의 일정을 미리 공유하세요.',
      hyeong: '일지에 형이 있어 수익 배분 이야기가 답답하게 꼬이기 쉬워요. 사업 파트너끼리는 기준을 숫자로 적고 한 번에 하나씩 합의하세요.',
      pae: '일지에 파·해가 있어 마감과 역할이 어긋나기 쉬워요. 사업 파트너끼리는 업무 분담표와 정산일을 문서로 남겨 두세요.',
      hap: '일지가 합으로 묶여 일을 맞춰 가기 수월한 구조예요. 사업 파트너끼리는 지분과 역할을 다시 확인하고 회의는 짧게 끝내세요.',
      geuk: '일간이 서로 극해 의사결정 주도권을 다투기 쉬워요. 사업 파트너끼리는 결정 권한을 항목별로 나눠 적어 두세요.',
      fav: '일간이 서로 도와 함께 사업을 키우기 수월한 구조예요. 사업 파트너끼리는 수익 배분 기준을 먼저 글로 정해 보세요.',
      bi: '일간이 같은 오행이라 일하는 방식이 비슷해 장단점이 겹치기 쉬워요. 사업 파트너끼리는 업무 분담을 분명히 나눠 적어 두세요.',
      none: '일간·일지에 뚜렷한 관계가 없어 사업의 규칙은 협의로 정하기 나름이에요. 업무 분담과 수익 배분 기준을 문서로 정해 보세요.'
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
    var table = mergeMaps(oldInternal().TYPE_HEADLINE, TYPE_HEADLINE_NEW);
    var flags = pairFlags(res);
    var rk = relKeyOf(flags);
    var nm = displayNames(res);
    var names = nm.a === nm.b ? (nm.a + ' 님') : (nm.a + ' 님과 ' + nm.b + ' 님');
    var intro = introOf(flags);
    var sentence = (table[t.key] && table[t.key][rk]) || (table[t.key] && table[t.key].none) || '';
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
   * 2) 12달 관계 달력 — 8유형별 「관계 한 줄 조언」
   * ================================================================ */
  var TYPE_ACTIONS_NEW = {
    family: {
      chung: {
        care: [
          '용돈 날짜와 귀가 시간을 글로 정해 두고, 바뀌는 날은 미리 말하도록 약속해 보세요',
          '진로나 공부 이야기가 커지기 쉬우니 이번 주 생활 습관 하나만 함께 정해 보세요',
          '생활 습관을 지적하기보다 용돈 사용 내역을 함께 펼쳐 보며 규칙을 다시 맞춰 보세요'
        ],
        mid: [
          '용돈과 귀가 시간을 한 번 맞춰 보고, 아이가 바꾸고 싶은 규칙 하나를 들어 보세요',
          '진로 이야기는 짧게 끊고 이번 달 생활 습관 목표 하나만 같이 정해 보세요'
        ],
        good: [
          '아이가 스스로 정한 생활 습관 목표 하나를 응원하고 용돈 계획도 함께 세워 보세요',
          '진로나 공부에서 해보고 싶은 일 하나를 물어보고 가족 계획에 넣어 보세요'
        ]
      },
      hyeong: {
        care: [
          '생활 습관 이야기가 잔소리처럼 길어지지 않게 한 가지씩만 말하고 아이 반응을 들어 보세요',
          '용돈과 공부 이야기는 지적보다 부탁 형식으로 바꿔 말해 보세요',
          '진로 이야기가 답답하게 흐르면 아이가 원하는 것을 먼저 질문으로 물어보세요'
        ],
        mid: [
          '공부와 생활 습관 이야기는 짧게 끊어 두 번에 나눠 말하고 함께 확인해 보세요',
          '용돈 규칙은 목록으로 적어 아이와 함께 읽어 보세요'
        ],
        good: [
          '아이의 생활 습관 중 잘 지킨 점을 하나 짚어 주고 진로 고민도 가볍게 물어보세요',
          '용돈 사용 계획을 함께 적어 보고 아이가 고른 목표를 응원해 주세요'
        ]
      },
      pae: {
        care: [
          '용돈 날짜와 귀가 시간, 진로 상담 일정을 달력에 함께 적어 두고 한 번 더 확인하세요',
          '학원·학교 일정과 생활 습관 규칙을 글로 남겨 추측 대신 바로 물어보세요',
          '용돈 지출 내역을 함께 확인하고 바뀐 일정은 미리 알리도록 정해 보세요'
        ],
        mid: [
          '용돈 날짜와 학교 일정을 달력에 함께 적어 두고 한 번 더 확인하세요',
          '귀가 시간과 생활 습관 규칙을 아이와 함께 적어 벽에 붙여 두세요'
        ],
        good: [
          '아이와 용돈 사용 계획을 하나 세우고, 해보고 싶은 공부나 체험 하나를 골라 보세요',
          '생활 습관 중 하나를 함께 정해 작은 상으로 격려해 보세요'
        ]
      },
      hap: {
        care: [
          '아이와 함께하는 시간이 몰리기 쉬운 달이라 진로 이야기는 짧게, 각자 쉴 시간도 남겨 두세요',
          '용돈과 생활 습관 규칙이 아이에게 과하게 느껴지지 않게 하나만 남기고 줄여 보세요',
          '진로 상담과 가족 일정이 겹치면 하나를 줄이고 아이 의견을 먼저 물어보세요'
        ],
        mid: [
          '진로와 생활 습관 이야기를 나란히 적고, 아이가 스스로 할 일은 하나만 남겨 보세요',
          '용돈과 공부 계획을 함께 펼쳐 보고 무리한 목표는 줄여 보세요'
        ],
        good: [
          '아이와 함께 진로나 공부 계획 하나를 세워 보고 작은 체험이라도 같이 다녀오세요',
          '용돈으로 아이가 해보고 싶었던 일 하나를 함께 계획해 보세요'
        ]
      },
      none: {
        care: [
          '용돈이나 생활 습관에서 작은 불만이 쌓이기 쉬우니 저녁에 한 가지씩 바로 말해 보세요',
          '공부와 귀가 시간 기대는 조금 낮춰 잡고, 아이가 지킨 것부터 먼저 말해 주세요',
          '진로 걱정은 미리 단정하지 말고 아이가 요즘 관심 있는 것 하나를 물어보세요'
        ],
        mid: [
          '평소 규칙대로 하되, 이번 주 생활 습관 하나만 아이와 함께 정해 보세요',
          '용돈과 공부 계획을 저녁에 한 줄씩 나눠 확인해 보세요'
        ],
        good: [
          '아이의 진로나 관심사 이야기를 가볍게 물어보고 함께 해볼 일 하나를 골라 보세요',
          '용돈으로 아이가 계획한 일을 격려해 주기 좋은 달이에요'
        ]
      }
    },
    sibling: {
      chung: {
        care: [
          '이번 주 집안 일과 부모님 연락 담당을 말로 정하고, 바뀌면 서로 알려 주세요',
          '부모님 일정과 집안 일이 겹치기 쉬우니 한 사람이 정리하고 다른 사람이 확인해 보세요',
          '집안 일 기대를 조금 낮추고, 서운한 점은 그날 짧게 말해 보세요'
        ],
        mid: [
          '집안 일을 한 가지씩 나눠 정하고, 부모님 근황은 짧게라도 함께 확인해 보세요',
          '이번 주 집안 일 담당만 정해 두고 서로 짐작하지 말고 물어보세요'
        ],
        good: [
          '부모님께 함께 안부를 묻거나 오랜만에 추억 이야기를 꺼내 보세요',
          '집안 일 하나를 같이 끝내고 서로 수고했다고 말해 보세요'
        ]
      },
      hyeong: {
        care: [
          '어릴 때 추억으로 얽힌 서운함이 올라오면 누가 더 했는지보다 지금 힘든 점부터 말해 보세요',
          '집안 일 이야기가 길어지면 한 번 멈추고 지금 서로 필요한 것 하나씩 말해 보세요',
          '부모님 이야기로 의견이 갈리면 단정하지 말고 각자 생각을 짧게 나눠 보세요'
        ],
        mid: [
          '집안 일은 목록으로 적어 같은 기준을 보며 나눠 보세요',
          '부모님 관련 이야기는 짧게 끊어 두 번에 나눠 말해 보세요'
        ],
        good: [
          '어릴 때 고마웠던 추억 하나를 꺼내 서로 이야기해 보세요',
          '집안 일을 하나 바꿔 해 보고 어떤지 이야기해 보세요'
        ]
      },
      pae: {
        care: [
          '부모님 병원·행사 일정과 집안 일 날짜를 달력에 함께 적어 두고 한 번 더 확인하세요',
          '집안 일 담당과 부모님 연락 날짜를 글로 남겨 추측 대신 바로 확인하세요',
          '집안 비용이나 부모님 일정은 한 사람에게 맡기지 말고 함께 적어 두세요'
        ],
        mid: [
          '집안 일과 부모님 일정을 달력에 함께 적어 두고 한 번 더 확인하세요',
          '부모님 연락 담당과 집안 일 날짜를 정해 두고 서로 확인해 보세요'
        ],
        good: [
          '미뤄 둔 부모님 안부 연락을 함께 하거나 집안 일 하나를 같이 정리해 보세요',
          '오랜만에 추억 이야기 하나를 꺼내 서로 기억을 맞춰 보세요'
        ]
      },
      hap: {
        care: [
          '가족 행사와 집안 일이 몰리기 쉬우니 이번 달 할 일을 하나 줄이고 각자 생활도 남겨 두세요',
          '부모님 일과 집안 일이 겹치면 우선순위를 함께 정하고 무리한 부탁은 줄여 보세요',
          '집안 일을 도맡기 쉬운 달이라 꼭 필요한 것만 골라 나눠 보세요'
        ],
        mid: [
          '가족 행사와 집안 일을 나란히 적고, 각자 맡을 일을 하나씩 정해 보세요',
          '부모님 일정과 집안 일을 함께 적어 보고 무리한 일은 줄여 보세요'
        ],
        good: [
          '가족 모임이나 부모님과의 약속 하나를 잡고 오랜 추억도 함께 이야기해 보세요',
          '집안 일을 같이 끝내고 오랜만에 어릴 때 사진이나 이야기를 꺼내 보세요'
        ]
      },
      none: {
        care: [
          '연락이 뜸해진 형제가 있다면 짧은 안부 메시지 하나를 먼저 보내 보세요',
          '집안 일 기대는 조금 낮춰 잡고, 바쁜 날은 서로 미리 말해 두세요',
          '부모님 근황이 궁금하면 추측하지 말고 짧게 물어보세요'
        ],
        mid: [
          '평소 연락하던 형제와 집안 일 하나를 나눠 정해 보세요',
          '부모님 근황과 집안 일을 한 달에 한 번 짧게 확인해 보세요'
        ],
        good: [
          '형제의 좋은 소식이나 고마운 점 하나를 말로 전해 보세요',
          '어릴 때 함께 본 추억거리 하나를 꺼내 이야기해 보기 좋은 달이에요'
        ]
      }
    },
    partner: {
      chung: {
        care: [
          '의사결정 일정과 업무 분담을 글로 남기고, 수익 배분 기준은 다음 회의 안건으로 올려 보세요',
          '결정이 자주 바뀌기 쉬우니 회의록에 결정 사항만 한 줄 남기고 마감을 공유하세요',
          '업무 분담과 의사결정 순서를 정해 두고 변경 사항은 바로 공유하세요'
        ],
        mid: [
          '업무 분담을 한 번 확인하고, 수익 배분 기준은 글로 적어 두 사람이 같은 문서를 보게 하세요',
          '회의 일정과 결정 사항을 캘린더에 적고 변경 사항은 바로 공유해 보세요'
        ],
        good: [
          '같이 진행할 사업 과제 하나를 골라 업무 분담과 수익 배분을 먼저 정해 보세요',
          '새 프로젝트의 담당과 의사결정 기준을 회의에서 짧게 정해 보세요'
        ]
      },
      hyeong: {
        care: [
          '수익 배분이나 의사결정 의견이 부딪히면 사실과 제안을 나눠 말하고 결론은 글로 확인하세요',
          '업무 분담이 불공평하게 느껴지면 감정 대신 맡은 일 목록을 함께 펼쳐 보세요',
          '지적보다 제안으로 말하고, 의사결정 권한을 한 번 더 확인해 보세요'
        ],
        mid: [
          '결론부터 짧게 보고하고, 서로 맡은 일은 회의 끝에 한 번 확인해 보세요',
          '의사결정 의견은 짧게 끊어 두 번에 나눠 말하고 역할을 확인해 보세요'
        ],
        good: [
          '업무 방식 중 잘 맞는 점을 하나 골라 다음 프로젝트에 적용해 보세요',
          '파트너가 도와준 부분을 한 번 짚어 주고 다음 의사결정 기준을 함께 정해 보세요'
        ]
      },
      pae: {
        care: [
          '업무 분담표와 수익 배분 일정, 의사결정 마감을 문서로 남기고 변경 사항은 바로 공유하세요',
          '정산일과 담당 업무를 글로 적어 두고 추측 대신 바로 물어보세요',
          '역할과 마감을 한 장으로 적고, 의사결정 변경은 서면으로 남겨 두세요'
        ],
        mid: [
          '업무 분담표를 한 장 적고, 수익 배분 일정은 캘린더에 넣어 두세요',
          '마감과 담당자를 문서로 남기고 한 번 더 확인해 보세요'
        ],
        good: [
          '작게 시도해 볼 사업 개선안 하나를 골라 업무 분담을 나눠 보세요',
          '미뤄 둔 결정 하나를 골라 다음 회의에서 결론 내 보세요'
        ]
      },
      hap: {
        care: [
          '같이 맡은 업무가 몰리기 쉬운 달이라 업무 분담과 의사결정 순서를 먼저 정해 두세요',
          '협업 일정이 겹치기 쉬우니 회의는 짧게 끝내고 수익 배분 기준을 다시 확인해 보세요',
          '일이 몰려 무리하게 되기 쉬우니 담당 업무 하나를 줄이고 우선순위를 함께 정해 보세요'
        ],
        mid: [
          '협업 일정과 각자 업무를 나란히 적고 회의는 짧게 끝내 보세요',
          '역할 분담과 의사결정 기준을 적어 두고 회의는 한 번에 끝내 보세요'
        ],
        good: [
          '파트너와 사업 목표 하나를 세우고 수익 배분 기준을 함께 점검해 보세요',
          '오랜만에 다음 분기 사업 계획을 함께 세워 보세요'
        ]
      },
      none: {
        care: [
          '업무 경계가 흐려지기 쉬우니 의사결정 기준과 퇴근 후 연락 범위를 서로 맞춰 보세요',
          '큰 결정이나 수익 배분 변경은 하루 두고 다시 확인하고, 바쁜 날은 미리 공유하세요',
          '업무 기대는 조금 낮춰 잡고, 결정 사항은 회의록에 남겨 두세요'
        ],
        mid: [
          '평소 방식대로 하되, 주간 업무 분담 하나만 같이 정해 보세요',
          '업무 분담과 회의 일정을 저녁에 한 줄씩 나눠 확인해 보세요'
        ],
        good: [
          '파트너의 수고를 한 번 짚어 주고 다음 의사결정 안건 하나를 미리 공유해 보세요',
          '작은 사업 개선 아이디어 하나를 함께 나눠 보기 좋은 달이에요'
        ]
      }
    }
  };

  var TYPE_TOPIC_NEW = {
    family: {
      재성: ['용돈 사용 내역과 학원비·교재비 이야기가 오가기 쉬워요', '아이 용돈 금액과 저축 습관을 맞춰 볼 일이 생기기 쉬워요'],
      관성: ['생활 습관과 귀가 시간 규칙을 확인할 일이 생기기 쉬워요', '학교 일정과 공부 계획을 점검할 일이 생기기 쉬워요'],
      식상: ['아이의 진로나 관심사를 말로 꺼내는 일이 늘기 쉬워요', '아이가 진로나 하고 싶은 것을 표현하고 부모가 함께 계획할 일이 많아지기 쉬워요'],
      인성: ['부모가 아이 진로 걱정으로 생각이 길어지기 쉬워요', '진로 고민을 혼자 정리하느라 대화가 뜸해지기 쉬워요'],
      비겁: ['용돈을 누가 관리할지, 생활 습관을 누가 챙길지 정할 일이 생기기 쉬워요', '아이가 공부도 스스로 정하겠다는 고집이 세지기 쉬워요'],
      _default: ['특별히 몰리는 일 없이 평소 생활 습관대로 가기 쉬운 달이에요', '용돈과 공부 이야기를 가볍게 점검하기 좋은 달이에요']
    },
    sibling: {
      재성: ['집안 비용이나 부모님 용돈을 어떻게 나눌지 이야기가 오가기 쉬워요', '집안 일을 돕는 비용이나 부모님 선물을 맞춰 볼 일이 생기기 쉬워요'],
      관성: ['집안 일 분담과 부모님 연락 순서를 확인할 일이 생기기 쉬워요', '집안 행사 일정과 역할 규칙 이야기가 오가기 쉬워요'],
      식상: ['어릴 때 추억 이야기나 가족 계획을 나누는 일이 늘기 쉬워요', '형제끼리 서운했던 말을 꺼내는 대화가 많아지기 쉬워요'],
      인성: ['부모님 걱정으로 생각이 길어지기 쉬워요', '연락이 뜸해진 형제가 떠오르기 쉬운 달이에요'],
      비겁: ['부모님 일을 누가 더 챙기는지 따지는 장면이 생기기 쉬워요', '집안 일을 서로 미루는 마음이 생기기 쉬워요'],
      _default: ['특별한 집안 행사 없이 평소 형제 관계 흐름대로 가기 쉬운 달이에요', '부모님 근황이나 집안 일을 가볍게 점검하기 좋은 달이에요']
    },
    partner: {
      재성: ['수익 배분 비율과 사업 비용 정산 이야기가 오가기 쉬워요', '프로젝트 수익과 지출 계획을 맞춰 볼 일이 생기기 쉬워요'],
      관성: ['의사결정 절차와 업무 분담 규칙을 확인할 일이 생기기 쉬워요', '계약 일정과 회의 규칙 이야기가 오가기 쉬워요'],
      식상: ['새 사업 아이디어와 제안서를 만들어 낼 일이 늘기 쉬워요', '회의에서 새 전략을 꺼내는 일이 많아지기 쉬워요'],
      인성: ['결정 전에 검토할 자료가 많아져 준비 시간이 필요해지기 쉬워요', '각자 밀린 업무를 정리하느라 회의가 뜸해지기 쉬워요'],
      비겁: ['의사결정 권한을 누가 가질지 정할 일이 생기기 쉬워요', '업무 분담에서 입장이 갈리기 쉬워요'],
      _default: ['특별히 몰리는 사업 일정 없이 평소 흐름대로 가기 쉬운 달이에요', '업무 분담과 의사결정 기준을 점검하기 좋은 달이에요']
    }
  };

  var TYPE_MONTH_HINT_NEW = {
    family: [
      '1월엔 새해 용돈 계획과 생활 습관 목표를 아이와 함께 정해 보세요.',
      '2월엔 설 연휴 가족 일정과 아이 귀가 시간을 미리 맞춰 두세요.',
      '3월엔 새 학기 공부 계획과 용돈 사용표를 함께 만들어 보세요.',
      '4월엔 아이가 해보고 싶은 체험이나 진로 활동 하나를 물어보세요.',
      '5월 가정의 달에는 용돈으로 작은 선물을 함께 골라 보세요.',
      '6월엔 학기 중 공부 습관을 점검하고 여름 방학 계획을 가볍게 세워 보세요.',
      '7월엔 여름 방학 생활 습관과 용돈 지출 계획을 함께 정해 보세요.',
      '8월엔 방학 숙제와 귀가 시간을 아이와 다시 확인해 보세요.',
      '9월 추석에는 가족 일정과 용돈 계획을 함께 적어 두세요.',
      '10월엔 중간고사 공부 계획을 아이가 스스로 세우게 도와보세요.',
      '11월엔 겨울 학원 일정과 생활 습관 목표를 다시 맞춰 보세요.',
      '12월엔 한 해 용돈 사용을 돌아보고 새해 생활 습관 목표를 함께 정해 보세요.'
    ],
    sibling: [
      '1월엔 새해 부모님 안부 연락 담당과 집안 일을 나눠 정해 보세요.',
      '2월엔 설 연휴 집안 일과 부모님 뵈는 일정을 미리 나눠 두세요.',
      '3월엔 봄맞이 집안 정리나 부모님 집 수리 할 일을 함께 나눠 보세요.',
      '4월엔 부모님 나들이나 가족 행사 하나를 함께 계획해 보세요.',
      '5월 가정의 달에는 부모님께 함께 안부를 묻고 어릴 때 추억을 나눠 보세요.',
      '6월엔 장마 대비 부모님 집 점검과 집안 일을 나눠 보세요.',
      '7월엔 여름휴가 가족 일정과 집안 일을 함께 맞춰 보세요.',
      '8월엔 말복이나 휴가철 부모님 댁 방문 일정을 함께 정해 보세요.',
      '9월 추석에는 집안 일과 부모님 뵈는 일정을 미리 나눠 두세요.',
      '10월엔 김장·겨울 준비 같은 집안 일을 함께 나눠 보세요.',
      '11월엔 연말 가족 모임과 부모님 연락 날짜를 정해 보세요.',
      '12월엔 연말 가족 모임과 집안 일을 함께 정리해 보세요.'
    ],
    partner: [
      '1월엔 새해 사업 목표와 업무 분담, 수익 배분 기준을 함께 점검해 보세요.',
      '2월엔 분기 초 업무 분담과 의사결정 일정을 문서로 남겨 보세요.',
      '3월엔 새 분기 프로젝트 역할과 수익 배분 계획을 함께 정해 보세요.',
      '4월엔 분기 중간 점검 회의를 짧게 잡고 업무 분담을 확인해 보세요.',
      '5월 연휴 전후 마감 일정과 대체 담당을 미리 정해 두세요.',
      '6월엔 상반기 실적과 수익 배분 정산을 함께 확인해 보세요.',
      '7월엔 하반기 사업 계획과 의사결정 기준을 다시 맞춰 보세요.',
      '8월엔 휴가 기간 업무 분담과 연락 기준을 파트너와 정해 두세요.',
      '9월 추석 전 마감 일정과 업무 분담을 미리 공유해 두세요.',
      '10월엔 4분기 사업 목표와 의사결정 우선순위를 함께 정리해 보세요.',
      '11월엔 연말 정산과 내년 수익 배분 계획을 미리 논의해 보세요.',
      '12월엔 연말 결산과 새해 업무 분담을 회의에서 짧게 정리해 보세요.'
    ]
  };

  var PAIR_MATCH_LINE = {
    chung: '두 사람 일지의 충과 겹치는 달이에요.',
    hyeong: '두 사람 일지의 형과 겹치는 달이에요.',
    pae: '두 사람 일지의 파·해와 겹치는 달이에요.',
    hap: '두 사람 일지의 합과 겹치는 달이에요.'
  };

  function mergedActions() { return mergeMaps(oldInternal().TYPE_ACTIONS, TYPE_ACTIONS_NEW); }
  function mergedTopics() { return mergeMaps(oldInternal().TYPE_TOPIC, TYPE_TOPIC_NEW); }
  function mergedHints() { return mergeMaps(oldInternal().TYPE_MONTH_HINT, TYPE_MONTH_HINT_NEW); }

  function adviceV31(m, typeKey, flags, nameA, nameB, acts, topics, hintsAll) {
    var type = normalizeType(typeKey);
    var rel = m.effectiveRel || 'none';
    var tone = (m.tone === 'good' || m.tone === 'care') ? m.tone : 'mid';
    var bank = (acts[type][rel] && acts[type][rel][tone]) ||
      acts[type].none[tone] || acts[type].none.mid;
    var aVerdict = (m.a && m.a.verdict) || '중립';
    var bVerdict = (m.b && m.b.verdict) || '중립';
    var aRel = (m.a && m.a.relWord) || '';
    var bRel = (m.b && m.b.relWord) || '';
    var salt = [nameA, nameB, m.month, aVerdict, bVerdict, aRel, bRel, tone, m.topic || '',
      flags.stemType, (flags.branchTypes || []).join('')].join('|');
    var action = pickRot(bank, salt + '|' + type + '|act', m.month);
    var topicBank = topics[type][m.topic] || topics[type]._default;
    var topic = pickRot(topicBank, salt + '|' + type + '|topic', m.month);
    var aInner = (FIT_WORD[aVerdict] || '평범한 기운') + (aRel ? '·원국 ' + aRel : '');
    var bInner = (FIT_WORD[bVerdict] || '평범한 기운') + (bRel ? '·원국 ' + bRel : '');
    var line = m.month + '월엔 ' + action + ' — ' + nameA + ' 님(' + aInner + '), ' + nameB + ' 님(' + bInner + ')인 달이라 ' + topic + '.';
    var matched = (m.monthRel === 'chung' && flags.hasChung) || (m.monthRel === 'hyeong' && flags.hasHyeong) ||
      (m.monthRel === 'pae' && flags.hasPae) || (m.monthRel === 'hap' && flags.hasHap);
    if (matched && PAIR_MATCH_LINE[m.monthRel]) line += ' ' + PAIR_MATCH_LINE[m.monthRel];
    var hints = hintsAll[type];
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
    var acts = mergedActions(), topics = mergedTopics(), hintsAll = mergedHints();
    var months = base.months.map(function (m) {
      var copy = {};
      for (var k in m) if (Object.prototype.hasOwnProperty.call(m, k)) copy[k] = m[k];
      copy.advice = adviceV31(m, t.key, flags, nm.a, nm.b, acts, topics, hintsAll);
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
   * 3) 「우리 돈그릇」 — 두 사람의 기존 돈그릇 나란히 + 8유형 장면
   * ================================================================ */
  var STYLE_SHORT = { jung: '정재 우세', pyeon: '편재 우세', mid: '재성 중립' };
  var STYLE_FULL = {
    jung: '정해진 수입·지출을 계획대로 관리하는 쪽',
    pyeon: '들어오고 나가는 흐름이 큰 쪽',
    mid: '관리를 시스템에 맡기는 쪽'
  };
  var GUARD_LABEL = { guard: '관리형', loose: '상황형' };

  var TYPE_MONEY_NEW = {
    family: { word: '용돈·학원비', spend: '용돈·학원비·교재비', save: '아이 용돈 저축·학자금 적금', big: '학원·유학·큰 선물 같은 교육 지출' },
    sibling: { word: '집안 비용', spend: '집안 일 비용·부모님 용돈·선물', save: '부모님 병원비·가족 행사 비상금', big: '부모님 주거·병원·큰 경조사 지출' },
    partner: { word: '사업 자금', spend: '사업 운영비·회식비·외주비', save: '사업 비상금·세금 적립', big: '장비·계약·사업 투자 지출' }
  };
  var TYPE_MONEY_TAIL = {
    family: {
      spend: '용돈은 아이와 금액을 함께 확인해 보세요.',
      save: '학자금·용돈 저축처럼 오래 가는 목표로 나눠 두세요.',
      big: '학원·유학 결정은 아이 의견을 먼저 들어 보세요.'
    },
    sibling: {
      spend: '부모님 용돈·경조사는 정액을 정해 두면 편해요.',
      save: '부모님 병원비 비상금은 형제가 같이 이름 붙여 두세요.',
      big: '부모님 주거·병원 문제는 한 사람이 정하지 말고 함께 상의하세요.'
    },
    partner: {
      spend: '사업 비용은 영수증을 한곳에 모아 두면 정산이 쉬워요.',
      save: '사업 세금 적립은 수익이 들어오는 날 따로 떼어 두세요.',
      big: '계약·장비 결정은 계약서와 수익 배분 기준을 함께 확인하세요.'
    }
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
    var moneyTable = mergeMaps(oldInternal().TYPE_MONEY, TYPE_MONEY_NEW);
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
    var tm = moneyTable[t.key] || moneyTable.couple;
    var tail = TYPE_MONEY_TAIL[t.key] || null;

    var lead = nm.a + ' 님은 ' + stA.sizeWord + '·' + stA.style.short + ', ' + nm.b + ' 님은 ' + stB.sizeWord + '·' + stB.style.short +
      ' — ' + tm.word + '에서는 ' + LEAD_RULE[key];

    var spendText = tm.spend + ': ' + nm.a + ' 님(재성 ' + stA.ratioText + '·' + stA.style.short + '), ' +
      nm.b + ' 님(재성 ' + stB.ratioText + '·' + stB.style.short + ') 조합이라 ' + SPEND_RULE[key];
    if (tail) spendText += ' ' + tail.spend;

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
    if (tail) saveText += ' ' + tail.save;

    var riskText = tm.big + ': ' + nm.a + ' 님(' + stA.risk.label + ' — ' + stA.risk.plain + '), ' +
      nm.b + ' 님(' + stB.risk.label + ' — ' + stB.risk.plain + '). 큰 결정은 금액 한도를 먼저 정하고 하루 두고 함께 결정하세요.';
    if (stA.risk.key === 'none' && stB.risk.key === 'none') {
      riskText = tm.big + ': ' + nm.a + ' 님(' + stA.risk.plain + '), ' + nm.b + ' 님(' + stB.risk.plain + ') — 뚜렷한 위험 구조는 없지만 금액 한도를 정하고 하루 두고 함께 결정하세요.';
    }
    if (tail) riskText += ' ' + tail.big;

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
   * 4) 「앞으로 3년 흐름」(2027~2029) — 8유형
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

  var TYPE_YEAR_SCENE_NEW = {
    family: {
      good: [
        '진로와 생활 습관을 함께 맞춰 가기 좋은 해예요 — 아이가 해보고 싶은 일 하나를 함께 계획해 보세요',
        '용돈 계획과 공부 습관이 자리 잡기 쉬운 흐름이에요 — 이번 해 목표 하나를 아이와 같이 정해 보세요',
        '아이와 대화가 잘 통하는 흐름이에요 — 진로 고민이나 학교 이야기를 정기적으로 들어 주세요'
      ],
      mid: [
        '용돈과 생활 습관을 다시 맞춰 보는 해예요 — 이번 해 규칙 하나만 골라 아이와 함께 정해 보세요',
        '공부와 진로의 리듬을 조정하는 흐름이니 — 학원·학교 일정을 달력에 함께 적어 두세요',
        '평소대로 가기 쉬운 해예요 — 한 달에 한 번 아이의 생활 습관을 함께 점검해 보세요'
      ],
      care: [
        '용돈이나 진로 이야기로 부딪히기 쉬운 해예요 — 결정을 재촉하지 말고 아이가 지킨 것부터 짚어 주세요',
        '생활 습관을 둘러싼 말이 늘기 쉬운 해예요 — 지적은 한 번에 하나만, 부탁 형식으로 꺼내 보세요',
        '공부와 귀가 시간이 엇갈리기 쉬운 해예요 — 규칙을 글로 적고 바뀌는 날은 미리 알리도록 정해 두세요'
      ]
    },
    sibling: {
      good: [
        '부모님 근황과 집안 일을 함께 나누기 좋은 해예요 — 오랜만에 안부를 묻고 추억 이야기도 꺼내 보세요',
        '형제 사이가 가까워지기 쉬운 흐름이에요 — 집안 일 하나를 함께 정해 마무리해 보세요',
        '가족 행사를 함께 꾸리기 좋은 해예요 — 부모님 뵈는 날짜를 미리 맞춰 보세요'
      ],
      mid: [
        '집안 일과 부모님 연락 담당을 다시 맞춰 보는 해예요 — 한 달에 한 번 근황을 함께 확인해 보세요',
        '큰 변화 없이 흘러가기 쉬운 흐름이니 — 어릴 때 추억거리 하나를 꺼내 대화를 이어 가 보세요',
        '평소 연락 흐름을 지키는 해예요 — 부모님 안부를 한 달에 한 번 함께 확인해 보세요'
      ],
      care: [
        '집안 일이나 부모님 일로 부딪히기 쉬운 해예요 — 누가 더 했는지보다 지금 필요한 것을 먼저 말해 보세요',
        '옛날 추억으로 서운함이 올라오기 쉬운 해예요 — 농담으로 넘기지 말고 짧게 풀어 보세요',
        '부모님 일정이 엇갈리기 쉬운 해예요 — 연락 담당과 날짜를 글로 적어 두세요'
      ]
    },
    partner: {
      good: [
        '사업 확장과 업무 분담을 함께 꾸리기 좋은 해예요 — 수익 배분 기준을 다시 점검하고 새 목표 하나를 정해 보세요',
        '파트너와 의사결정이 잘 맞는 흐름이에요 — 다음 분기 과제를 함께 골라 역할을 나눠 보세요',
        '함께 일이 굴러가기 좋은 해예요 — 수익 배분과 업무 분담을 문서로 정리해 두세요'
      ],
      mid: [
        '업무 분담과 의사결정 절차를 다시 맞춰 보는 해예요 — 회의록과 분담표를 한 번 정비해 보세요',
        '새 일을 벌이기보다 지금 사업을 다지는 흐름이에요 — 수익 배분 기준을 한 번 확인해 보세요',
        '평소 사업 페이스를 지키는 해예요 — 분기마다 업무 분담과 수익 배분을 점검해 보세요'
      ],
      care: [
        '수익 배분과 의사결정에서 부딪히기 쉬운 해예요 — 결정을 글로 남기고 한 번에 하나씩 합의하세요',
        '업무 부담이 커지기 쉬운 해예요 — 새 일을 늘리기보다 맡은 업무 분담의 경계를 분명히 하세요',
        '역할과 마감이 엇갈리기 쉬운 해예요 — 업무 분담표를 다시 적고 결정 권한을 확인해 두세요'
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
    var sceneTable = mergeMaps(oldInternal().TYPE_YEAR_SCENE, TYPE_YEAR_SCENE_NEW);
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
      var bank = sceneTable[t.key][tt.tone];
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
   * 5) 「꺼내기 어려운 말, 이렇게 말해 보세요」 — 8장면 × 8유형 말하기 카드
   * ================================================================ */
  var TALK_SCENES = [
    { key: 'money', label: '돈 얘기' },
    { key: 'contact', label: '연락 텀' },
    { key: 'time', label: '약속 시간' },
    { key: 'hurt', label: '서운했던 점' },
    { key: 'chores', label: '가사·역할 분담' },
    { key: 'family', label: '가족·친구 사이' },
    { key: 'worklife', label: '일·진로' },
    { key: 'thanks', label: '고마운 말' }
  ];

  /* ① 왜 어려운지 — 장면 공통 한 문장 + 유형별 한 문장 */
  var TALK_WHY_BASE = {
    money: '돈은 서로의 형편과 가치관이 그대로 드러나서, 꺼내는 순간 따지는 사람처럼 보일까 봐 미루게 돼요.',
    contact: '연락 텀은 애정이나 성의로 받아들여지기 쉬워서, 짧게 물어보는 말도 재촉처럼 들릴까 봐 조심스러워요.',
    time: '약속 시간은 늦는 사람과 기다리는 사람의 입장이 달라, 한 번 꺼내면 지난 일까지 나올까 봐 어렵게 느껴져요.',
    hurt: '서운했던 점은 이미 지나간 일이라 다시 꺼내면 분위기를 깨뜨릴까 봐, 괜찮은 척 넘기게 돼요.',
    chores: '가사·역할 분담은 눈에 잘 보이지 않는 일이 많아서, 누가 더 했는지 따지는 말로 들릴까 봐 어렵게 느껴져요.',
    family: '가족·친구 사이는 두 사람만의 문제가 아니라서, 한마디가 다른 관계까지 번질까 봐 조심스러워요.',
    worklife: '일·진로는 정답이 없는 고민이라, 조언처럼 들려 상대가 위축될까 봐 말을 아끼게 돼요.',
    thanks: '고마운 말은 부끄럽거나 어색해서, 마음을 알면 알수록 오히려 말로 꺼내기가 어려워요.'
  };
  var TALK_TYPE_WHY = {
    some: '썸에서는 아직 서운함을 말하기 이르다고 느껴 더 삼키게 돼요.',
    couple: '연인 사이에서는 괜히 분위기를 깨뜨릴까 봐 다음으로 미루게 돼요.',
    spouse: '배우자 사이에서는 이미 여러 번 이야기했다고 느껴 말을 아끼게 돼요.',
    friend: '친구 사이에서는 오래 가는 관계를 어렵게 할까 봐 농담으로 넘기게 돼요.',
    work: '직장에서는 관계가 틀어질까 봐 업무 이야기로만 돌리게 돼요.',
    family: '부모·자녀 사이에서는 한마디가 잔소리나 효도로 받아들여지기 쉬워서 더 조심스러워요.',
    sibling: '형제자매 사이에서는 어릴 때 굳은 역할 때문에 말을 꺼내도 "또 그 얘기"가 되기 쉬워요.',
    partner: '사업 파트너 사이에서는 감정보다 계약·권한 문제로 번질까 봐 말을 고르게 돼요.'
  };

  /* ② 이렇게 말해 보세요 — 인용 대화 첫 문장(유형×장면) + 이어지는 한 문장(장면×관계) */
  var TALK_LEAD = {
    some: {
      money: '다음에 만날 때 커피값이나 드라이브 비용은 어떻게 나누는 게 편할지 한번 이야기해 볼까요?',
      contact: '연락 텀을 재는 게 아니라 궁금해서 그러는데, 답장은 보통 언제쯤 편한지 알려 줄 수 있어요?',
      time: '다음 약속은 시간을 조금 여유 있게 잡아서, 늦어도 미리 알려 주시면 고마워요.',
      hurt: '지난번에 답이 조금 짧아서 혼자 오해했는데, 기분이 나빴다기보다 우리 사이를 조금 더 알고 싶었어요.',
      chores: '아직 같이 사는 건 아니지만, 만나서 누가 예약하고 누가 정리할지 가볍게 나누면 서로 편할 것 같아요.',
      family: '아직 서로 가족을 소개하는 단계는 아니지만, 친구들 사이에서 원하는 거리감이 어떤지 가볍게 이야기해 봐요.',
      worklife: '요즘 일이 바쁘다는 걸 알아요 — 이직이나 진로 고민은 나한테 가볍게라도 말해 주면 같이 생각해 볼 수 있어요.',
      thanks: '오늘 내가 좋아하는 거 기억해 주고 물어봐 줘서 진짜 고마웠어요 — 그런 작은 부분이 좋았어요.'
    },
    couple: {
      money: '우리 데이트 비용을 매달 어디까지로 정할지, 지난달 내역을 보면서 같이 맞춰 보고 싶어요.',
      contact: '연락 빈도 때문에 서운했던 적이 있어서, 하루에 몇 번보다는 서로 편한 시간대를 정해 볼까요?',
      time: '약속 시간이 어긋날 때마다 서운해서, 다음 데이트는 전날에 한 번 더 확인하고 움직이기로 할까요?',
      hurt: '그날 생일 이야기한 게 서운했는데, 혼내려는 게 아니라 다음엔 어떻게 하면 좋을지 같이 정하고 싶어요.',
      chores: '데이트 준비나 집안일 비슷한 일을 누가 더 하는지보다, 우리 둘 다 편한 방식으로 번갈아 해 보면 좋겠어요.',
      family: '우리 친구 모임이나 가족 행사에 서로 얼마나 깊이 들어오면 편한지, 한 번 이야기해 두면 덜 섭섭할 것 같아요.',
      worklife: '진로 고민 때문에 시간이 부족한 거 이해해요 — 다만 큰 결정일수록 혼자 정하지 말고 한 번은 같이 이야기해 줘요.',
      thanks: '이번 주에 내 일정 챙겨 주고 배려해 준 거 고마워요 — 말로 하면 어색하지만 그냥 지나가기 아까워서요.'
    },
    spouse: {
      money: '이번 달 생활비에서 고정비와 각자 용돈을 어떻게 나눌지, 통장 내역 같이 보면서 정해요.',
      contact: '바쁜 날엔 연락이 뜸할 수 있으니, 하루에 한 번은 짧게라도 안부를 남기자고 정해 둘까요?',
      time: '주말 약속 시간은 서로 생활 리듬이 달라서, 출발 전에 한 번씩 확인하는 걸로 맞출까요?',
      hurt: '그 일은 내 기분으로는 조금 버거웠어요 — 틀린 사람을 찾자는 게 아니라 다음엔 이렇게 말해 주면 좋겠어요.',
      chores: '집안일 목록을 종이에 적어서 함께 나누면 어떤 게 남는지 보일 것 같으니, 오늘 저녁에 같이 정리해 볼까요?',
      family: '양가 가족 행사나 친구 모임 참석은 서로 기대가 달라서, 먼저 일정 정할 때 의견을 한 번씩 묻기로 해요.',
      worklife: '이직이나 사업 고민은 한 사람만 감당하기에 크니, 결론을 내리기 전에 각자 바라는 바를 먼저 말해 보고 정할까요?',
      thanks: '매일 당연하게 해 주는 집안일과 생활비를 챙기는 일, 고맙다는 말을 자주 못 했는데 오늘은 꼭 전하고 싶어요.'
    },
    friend: {
      money: '모임 회비와 밥값을 매번 애매하게 두지 말고, 이번 기회에 나누는 방식을 정해 둘까요?',
      contact: '요즘 연락이 뜸해서 궁금했고, 단체방 공지는 봤는지 가볍게 확인하고 싶었어요.',
      time: '모임 시간이 자주 바뀌어서, 다음 모임은 전날 단체방에 한 번 더 정리해서 공지할게요.',
      hurt: '오랜만에 만난 자리에서 그 농담이 조금 불편했는데, 선을 넘었다기보다 내가 어디서 상처받는지 알려 주고 싶었어요.',
      chores: '모임 준비나 회비 관리처럼 눈에 안 보이는 일이 있어서, 다음부터는 맡는 사람을 번갈아 해 보면 좋겠어요.',
      family: '우리 사이를 다른 친구들 모임에 데려가는 문제나 서로의 친구 사이 거리감, 지금 편한 걸로 맞추면 좋겠어요.',
      worklife: '요즘 일 얘기 많이 힘들어 보여서, 해결책을 주려는 게 아니라 네가 어떤 생각인지 듣고 싶어요.',
      thanks: '오랜만에 만나서 편하게 이야기해 줘서 고마웠어요 — 덕분에 그 한 주가 수월했어요.'
    },
    work: {
      money: '이번 프로젝트 경비를 누가 얼마나 쓸지, 예산표에 항목별로 적어서 맞춰 볼까요?',
      contact: '업무 시간 외 연락은 어디까지가 괜찮을지, 퇴근 후 연락 기준을 서로 맞춰 둘까요?',
      time: '회의 시작 시간을 지키기 어려우면 10분 전에 미리 알려 주시면, 일정 잡기가 훨씬 편해요.',
      hurt: '회의에서 내 의견이 바로 넘어간 게 서운했는데, 탓하려는 게 아니라 다음 회의에서는 한 번 더 짚어 줬으면 해요.',
      chores: '업무 분담표를 지금 방식대로 두면 한쪽에 일이 몰려서, 회의 때마다 다시 나누는 걸 정식으로 정하면 좋겠어요.',
      family: '회식이나 업무 중 안부처럼 직장 동료와 어디까지 가까이 지낼지, 서로 편한 선을 이야기해 두면 좋겠어요.',
      worklife: '업무 방향을 바꾸는 일은 서로의 목표를 먼저 맞춰야 하니, 이번 프로젝트의 우선순위를 같이 적어 보지 않을래요?',
      thanks: '이번 업무에서 내가 놓친 부분을 조용히 챙겨 줘서 고마웠어요 — 팀 안에서 배울 점이 많았어요.'
    },
    family: {
      money: '이번 달 용돈은 어디에 얼마나 쓸지, 내역을 같이 보면서 금액을 정해 볼까요?',
      contact: '연락이 자주 없어도 괜찮지만, 일주일에 한 번은 생활 습관이나 안부를 물어보자고 정할까요?',
      time: '약속 시간이나 귀가 시간을 지키는 게 어려우면 미리 말해 주면 좋겠어요 — 우리끼리 늦을 때는 꼭 문자로 알려요.',
      hurt: '그때 하신 진로 이야기가 잔소리로만 들린 게 아니라 나를 인정해 주지 않는 것 같아서 서운했고, 지금 그 느낌을 말해 보고 싶어요.',
      chores: '집안일이나 용돈 관리처럼 매일 하는 일은 말을 안 하면 당연해지니, 이번 주에 하나씩 나눠 정해 볼까요?',
      family: '가족 행사나 친척 모임에 누가 얼마나 참석할지, 부모님 일을 어떻게 나눌지 미리 이야기해 두면 서로 덜 어려울 것 같아요.',
      worklife: '진로나 공부 고민은 어른이 정답을 정해 주기보다 네가 어떻게 생각하는지 듣고 싶으니, 편할 때 이야기해 볼까요?',
      thanks: '늘 걱정해 주고 내 생활 습관까지 챙겨 줘서 고마워요 — 내가 말을 많이 못 해도 항상 고맙게 생각하고 있어요.'
    },
    sibling: {
      money: '부모님 용돈이나 집안 경조사 비용을 앞으로 어떻게 나눌지, 우리끼리 기준을 정해 둘까요?',
      contact: '바쁜 건 아니까, 부모님 일 있을 때는 답이 늦어도 괜찮으니 받았는지 정도만 알려 줬으면 해요.',
      time: '가족 행사나 부모님 댁 가는 시간은 서로 미리 맞춰 두고, 늦어질 것 같으면 출발 전에 알려 줘요.',
      hurt: '어릴 때 추억이 아직 마음에 남아 있는데, 누가 잘못했다는 게 아니라 지금은 이렇게 이야기했으면 좋겠어요.',
      chores: '부모님 일이나 집안 행사 준비는 늘 한 사람 쪽으로 몰리기 쉬우니, 이번엔 미리 나눠서 맡아요.',
      family: '친척 모임이나 부모님 댁 일에서 서로 기대하는 역할이 달라서, 이번엔 미리 말로 정해 두고 움직여요.',
      worklife: '진로 고민을 혼자 끙끙 앓지 말고 형제한테 한 번 말해 봐요 — 내가 도와줄 수 있는 게 있는지 알고 싶어요.',
      thanks: '어릴 때부터 부모님 일 챙기고 나 몰래 챙겨 준 거 고마웠어요 — 지금도 그 마음 잘 알고 있어요.'
    },
    partner: {
      money: '이번 분기 사업 비용과 수익 배분 비율을 문서로 정리해서, 다음 회의 전에 같이 볼까요?',
      contact: '회의 외 시간에 연락하는 기준을 정해 두면 서로 편할 것 같으니, 급한 건은 전화, 나머지는 메시지로 할까요?',
      time: '의사결정 미팅 시간이 자주 밀리니, 30분 전에 정해졌는지 서로 확인하고 움직이면 좋겠어요.',
      hurt: '지난 의사결정 회의에서 내 의견이 충분히 다뤄지지 않아 아쉬웠으니, 다음부터는 결정 전에 각자 입장을 한 번씩 말해 볼까요?',
      chores: '업무 분담을 문서로 정해 두면 서로 부담이 덜하니, 이번 주 안에 맡은 일과 결정 권한을 표로 나눠 볼까요?',
      family: '서로의 사적인 모임이나 다른 거래처와의 관계를 회의에서 얼마나 나눌지, 기준을 정해 두면 편할 것 같아요.',
      worklife: '사업 확장이나 방향 전환은 한 사람이 먼저 결정하기 어려우니, 자료를 공유하고 다음 회의에서 같이 판단해 볼까요?',
      thanks: '바쁜 일정에서도 각자 맡은 일을 끝까지 해 줘서 고마웠어요 — 덕분에 이번 분기 사업 일정이 수월했어요.'
    }
  };

  var TALK_REL_TAIL = {
    money: {
      chung: '금액은 한 번에 다 정하지 말고 이번에 쓸 것만 먼저 맞춰 봐요.',
      hyeong: '서로 다르게 생각해도 틀린 게 아니니까, 기준표에 적어 두고 다음 달에 다시 이야기해요.',
      pae: '약속한 날짜가 바뀔 수 있으니, 글로 남겨 두고 바뀌면 바로 알려 줘요.',
      hap: '서로 편하게 느끼는 부분은 살리고, 부담되는 건 솔직히 말해요.',
      geuk: '내가 정하고 네가 따르기보다, 항목을 반씩 나눠 맡는 게 좋겠어요.',
      fav: '우리가 서로 챙겨 주는 것처럼, 이번에도 같이 계획을 세워 봐요.',
      bi: '둘 다 비슷하게 생각하는 부분이 있으니, 각자 쓰고 싶은 건 따로 적어 봐요.',
      none: '정해진 답이 없으니, 우리 둘이 편한 방식으로 하나씩 정해 가요.'
    },
    contact: {
      chung: '답장 속도를 재지 말고, 바쁜 날은 미리 말해 주면 좋겠어요.',
      hyeong: '짧게 답장 못 한 날이 있어도 서운해하지 말고, 다음에 다시 이야기해요.',
      pae: '연락이 어긋나면 다른 일정도 꼬이기 쉬우니, 중요한 건은 한 번 더 확인해요.',
      hap: '자주 연락하는 게 편하면 좋지만, 각자 혼자 있는 시간도 필요하니까 그건 말해 줘요.',
      geuk: '내가 먼저 연락할 때도 있고 네가 먼저 할 때도 있으면 좋겠어요.',
      fav: '서로 편한 시간에 짧게라도 안부를 나누면 충분할 것 같아요.',
      bi: '둘 다 답장을 늦게 하는 편이니, 기다리는 시간을 서로 짐작하지 말아요.',
      none: '정해진 규칙 없이 편할 때 연락하되, 애매한 날은 한 번 더 물어봐요.'
    },
    time: {
      chung: '시간이 바뀔 수 있으니, 출발 전에 한 번씩 꼭 확인해요.',
      hyeong: '늦어질 때 변명부터 하지 말고, 먼저 미안하다고 말한 다음 도착 시간을 알려 줘요.',
      pae: '약속 시간을 10분 일찍 잡거나, 대안 시간을 하나 정해 두면 편할 것 같아요.',
      hap: '같이 가기로 한 날은 여유 있게 움직이고, 각자 일정도 조금은 남겨 둬요.',
      geuk: '누가 정한 시간인지 따지기보다, 둘 다 편한 시간을 한 번씩 번갈아 정해요.',
      fav: '맞춰 주려는 마음이 크니, 무리하지 말고 늦으면 알려 주면 돼요.',
      bi: '둘 다 시간 약속에 여유가 없는 편이니, 전날에 한 번 더 확인해요.',
      none: '바쁜 날에는 시간을 여유 있게 잡고, 힘들면 솔직하게 조정해요.'
    },
    hurt: {
      chung: '바로 따지기보다, 오늘은 느낌만 말하고 내일 차분히 다시 이야기해도 좋아요.',
      hyeong: '말이 꼬이면 서운함이 커지니, 사실과 내 기분을 나눠서 짧게 말할게요.',
      pae: '그때그때 넘어가면 나중에 또 어긋나니, 작은 것도 그 자리에서 가볍게 물어봐요.',
      hap: '가까운 사이일수록 선을 넘기 쉬우니, 서운했을 때 바로 알려 주는 게 좋겠어요.',
      geuk: '내 입장만 말하지 않고, 네 입장도 먼저 들어 볼게요.',
      fav: '서로 괜찮다고 넘기다 쌓인 것 같으니, 오늘은 가볍게라도 다 풀어 놓아요.',
      bi: '둘 다 비슷하게 느꼈을 수 있으니, 서운한 점을 한 가지씩 나눠 말해 봐요.',
      none: '오래된 일이어도 괜찮아요. 지금 느낌만 짧게 정리해서 말해 보고 싶었어요.'
    },
    chores: {
      chung: '역할이 바뀌는 날이 있으면 미리 말하고, 이번 주만 먼저 나눠 봐요.',
      hyeong: '누가 더 했는지 따지기보다, 힘든 일은 서로 말해서 바꿔요.',
      pae: '눈에 보이지 않는 일은 글로 적어 두고, 날짜가 바뀌면 바로 알려 줘요.',
      hap: '가까워서 모든 걸 함께 하려 하니, 각자 맡는 일을 하나씩 나눠 둬요.',
      geuk: '내 방식만 고집하지 말고, 번갈아 맡아 보면서 맞춰 봐요.',
      fav: '서로 돕는 게 편한 사이라도, 도와주는 일은 말로 고맙다고 짚어 줘요.',
      bi: '둘 다 비슷한 기준을 가지고 있으니, 겹치는 일은 하나로 합쳐 봐요.',
      none: '정답이 없으니 우리 둘이 편한 방식으로 하나씩 정해 가요.'
    },
    family: {
      chung: '서로의 가족·친구를 대하는 속도가 다를 수 있으니, 먼저 물어보고 정해요.',
      hyeong: '다른 사람 이야기로 서운해지지 않게, 우리끼리 먼저 정한 뒤에 말해요.',
      pae: '약속이 바뀌기 쉬우니, 누구와 언제 만나는지 미리 공유해요.',
      hap: '서로 가까우니 다른 관계와의 선도 편하게 이야기해요.',
      geuk: '내 친구 편을 들기보다, 너의 편한 선을 먼저 물어볼게요.',
      fav: '서로 도와주고 싶은 마음이 크니, 무리한 부탁은 하지 말고 말로 해요.',
      bi: '둘 다 자기 사람을 챙기는 편이니, 서로의 관계를 존중해요.',
      none: '정해진 규칙 없이 각자 편한 선이 있으니, 불편하면 바로 말해 줘요.'
    },
    worklife: {
      chung: '결정이 바뀔 수 있으니, 큰 결정 전에는 꼭 한 번 서로 확인해요.',
      hyeong: '조언처럼 들리지 않게, 내 생각은 참고만 하고 네가 정하게 할게요.',
      pae: '일정이 어긋나면 서로 부담이 커지니, 바쁜 시기는 미리 알려 줘요.',
      hap: '함께 목표를 향하기 좋으니, 각자 바라는 방향을 먼저 적어 봐요.',
      geuk: '내가 이끌려 하기보다, 너의 결정을 먼저 들어 줄게요.',
      fav: '서로 응원하는 사이니, 결과보다 과정을 같이 챙겨 봐요.',
      bi: '둘 다 비슷한 고민을 해 봤으니, 각자 경험을 나눠 봐요.',
      none: '정답이 없는 고민이니, 결론을 서두르지 말고 같이 생각해 봐요.'
    },
    thanks: {
      chung: '사소한 순간도 지나가기 쉬워서, 오늘 느낀 걸 꼭 말로 남기고 싶었어요.',
      hyeong: '고맙다는 말을 어색해하면 나중엔 못 할 것 같아서, 짧게라도 지금 전할게요.',
      pae: '바쁜 와중에 챙겨 준 게 더 크게 느껴져서, 이렇게라도 꼭 말하고 싶었어요.',
      hap: '가까워서 당연해지기 쉬운데, 당연하지 않다는 걸 알려 주고 싶어요.',
      geuk: '내가 표현을 잘 못 해도, 고마운 마음은 늘 가지고 있어요.',
      fav: '서로 도와주는 게 편해도, 고맙다는 말은 자주 하면 더 좋을 것 같아요.',
      bi: '둘 다 표현이 비슷하게 담백해서, 오늘은 내가 먼저 말해 볼게요.',
      none: '특별한 날이 아니어도 고맙다는 말은 꺼내도 괜찮을 것 같아요.'
    }
  };

  /* 강한 십성(비겁·식상·재성·관성·인성) 기준 한 줄 — 두 사람 중 비율이 더 큰 쪽 */
  var TALK_GROUP_TIP = {
    money: {
      비겁: '둘 중 강한 비겁 쪽은 자기 몫을 챙기고 싶어 하니, 공동 지출 비율을 먼저 정해 두면 편해요.',
      식상: '강한 식상 쪽은 말로 잘 표현하니, 원하는 금액을 먼저 꺼내고 다른 쪽이 내역을 적어 두면 좋아요.',
      재성: '강한 재성 쪽은 계산에 밝으니, 기준표를 만들고 다른 쪽이 함께 확인하면 대화가 짧아져요.',
      관성: '강한 관성 쪽은 규칙을 세우는 데 익숙하니, 자동이체 날짜를 정해 두면 편해요.',
      인성: '강한 인성 쪽은 생각이 길어지기 쉬우니, 결론은 한 번에 하나씩 정하면 편해요.'
    },
    contact: {
      비겁: '강한 비겁 쪽은 내 시간을 지키고 싶어 하니, 연락 가능한 시간대를 정해 두면 편해요.',
      식상: '강한 식상 쪽은 표현이 빠르니, 짧은 안부를 먼저 보내고 상대 속도를 기다리면 좋아요.',
      재성: '강한 재성 쪽은 할 일이 생기면 연락을 미루기 쉬우니, 바쁜 날은 하루 전에 말해 두면 편해요.',
      관성: '강한 관성 쪽은 규칙을 원하니, 하루 한 번 안부처럼 지킬 수 있는 최소한만 정해 두면 좋아요.',
      인성: '강한 인성 쪽은 답장을 고민하다 늦어지기 쉬우니, 짧게라도 먼저 보내면 편해요.'
    },
    time: {
      비겁: '강한 비겁 쪽은 자기 일정이 생기면 먼저 움직이니, 출발 전에 한 번 확인하면 좋아요.',
      식상: '강한 식상 쪽은 말이 빠르니, 늦을 것 같으면 변명보다 도착 시간부터 알려 주면 좋아요.',
      재성: '강한 재성 쪽은 시간을 아끼려 하니, 여유 있는 시간으로 약속을 잡으면 편해요.',
      관성: '강한 관성 쪽은 시간 약속에 민감하니, 5분 전에 미리 알려 주는 습관을 들이면 좋아요.',
      인성: '강한 인성 쪽은 준비에 시간이 걸리니, 출발 시각을 10분 앞당겨 잡아 두면 편해요.'
    },
    hurt: {
      비겁: '강한 비겁 쪽은 자존심이 세니, 잘잘못보다 다음 행동을 먼저 말하면 편해요.',
      식상: '강한 식상 쪽은 감정을 말로 풀어내니, 짧게라도 그날 느낀 점을 말하게 해 주면 좋아요.',
      재성: '강한 재성 쪽은 결과로 판단하기 쉬우니, 감정과 사실을 나눠 말하면 편해요.',
      관성: '강한 관성 쪽은 참고 쌓아 두기 쉬우니, 작은 서운함도 그때그때 말해 두면 좋아요.',
      인성: '강한 인성 쪽은 혼자 오래 곱씹기 쉬우니, 언제 이야기할지 시간을 정해 두면 편해요.'
    },
    chores: {
      비겁: '강한 비겁 쪽은 자기 방식대로 하려 하니, 맡은 일의 기준을 서로 적어 두면 편해요.',
      식상: '강한 식상 쪽은 표현을 잘하니, 원하는 분담을 먼저 말로 꺼내게 하면 좋아요.',
      재성: '강한 재성 쪽은 계획 세우기에 강하니, 집안일 목록을 표로 만드는 쪽이 맡으면 편해요.',
      관성: '강한 관성 쪽은 규칙을 지키는 데 강하니, 번갈아 하는 순서를 정해 두면 좋아요.',
      인성: '강한 인성 쪽은 생각이 많아 시작이 늦으니, 오늘 할 일 하나만 정해 두면 편해요.'
    },
    family: {
      비겁: '강한 비겁 쪽은 자기 관계를 지키고 싶어 하니, 서로의 모임 시간을 존중해 주면 좋아요.',
      식상: '강한 식상 쪽은 분위기를 잘 맞추니, 가족·친구 이야기를 먼저 가볍게 꺼내게 하면 편해요.',
      재성: '강한 재성 쪽은 현실적인 기준을 세우기 쉬우니, 만나는 횟수와 비용을 정해 두면 편해요.',
      관성: '강한 관성 쪽은 예의를 중요하게 여기니, 서로의 가족·친구에게 지킬 선을 정해 두면 좋아요.',
      인성: '강한 인성 쪽은 다른 사람 말을 많이 신경 쓰니, 두 사람끼리 먼저 정한 기준을 믿게 해 주면 좋아요.'
    },
    worklife: {
      비겁: '강한 비겁 쪽은 자기 판단을 믿는 편이니, 결정 전에 서로의 이유를 한 번씩 듣면 좋아요.',
      식상: '강한 식상 쪽은 아이디어가 먼저 떠오르니, 생각을 적어 두고 같이 골라 보면 편해요.',
      재성: '강한 재성 쪽은 현실적인 계산에 강하니, 시간과 비용 계획을 함께 세우면 편해요.',
      관성: '강한 관성 쪽은 책임을 크게 느끼니, 혼자 짊어지지 않게 역할을 나눠 주면 좋아요.',
      인성: '강한 인성 쪽은 공부·준비를 오래 하려 하니, 결론 내릴 날짜를 정해 두면 편해요.'
    },
    thanks: {
      비겁: '강한 비겁 쪽은 표현이 담백하니, 짧게라도 고맙다고 말해 주면 마음이 잘 전해져요.',
      식상: '강한 식상 쪽은 말솜씨가 좋으니, 느낀 점을 구체적으로 말해 주면 상대에게 더 잘 닿아요.',
      재성: '강한 재성 쪽은 행동으로 챙기는 편이니, 도움받은 일을 콕 집어 고맙다고 말해 주면 좋아요.',
      관성: '강한 관성 쪽은 예의를 중요하게 여기니, 고마운 일은 그 자리에서 말로 전하면 좋아요.',
      인성: '강한 인성 쪽은 마음을 오래 담아 두니, 고맙다는 말을 편지처럼 적어 전해도 좋아요.'
    }
  };

  /* ③ 피하면 좋은 말 — 장면 × 유형 */
  var TALK_AVOID = {
    money: {
      some: '"우리 아직 돈 얘기할 사이는 아니지?"처럼 선을 긋는 말은 피하세요.',
      couple: '"데이트 비용을 왜 항상 내가 더 내?"처럼 세는 말은 피하세요.',
      spouse: '"돈 문제로 벌써 지쳤어"처럼 대화를 닫는 말은 피하세요.',
      friend: '"회비 몇 천 원 때문에 그러냐?"처럼 작게 여기는 말은 피하세요.',
      work: '"이건 내 일이 아니잖아요"처럼 선을 긋는 말은 피하세요.',
      family: '"남들은 부모한테 다 해 준대"처럼 비교하는 말은 피하세요.',
      sibling: '"부모님 돈은 원래 많이 챙기는 쪽이 내는 거야"처럼 당연하게 몰아가는 말은 피하세요.',
      partner: '"수익 배분은 나중에 생각하자"처럼 미루는 말은 피하세요.'
    },
    contact: {
      some: '"답장이 왜 이렇게 느려?"처럼 재촉하는 말은 피하세요.',
      couple: '"연락도 못 하면 나를 좋아하지 않는 거지?"처럼 단정하는 말은 피하세요.',
      spouse: '"부부인데 연락 하나 없어?"처럼 몰아붙이는 말은 피하세요.',
      friend: '"친구면 연락 좀 되지 않아?"처럼 서운함을 요구로 바꾸는 말은 피하세요.',
      work: '"퇴근 후에 왜 답이 없어요?"처럼 경계를 침범하는 말은 피하세요.',
      family: '"부모면 자식 마음쯤은 알아야지"처럼 기대를 단정하는 말은 피하세요.',
      sibling: '"형제면 이 정도 연락은 해야지"처럼 의무로 만드는 말은 피하세요.',
      partner: '"사업이면 24시간 붙어 있어야지"처럼 과한 기대를 거는 말은 피하세요.'
    },
    time: {
      some: '"또 늦을 거면 아예 말하지 마"처럼 단정하는 말은 피하세요.',
      couple: '"약속 시간도 못 지키면 나를 얼마나 생각하는지 알겠어"처럼 관계로 번지는 말은 피하세요.',
      spouse: '"당신은 원래 늘 그렇다"처럼 사람 자체를 평가하는 말은 피하세요.',
      friend: '"다음엔 모임 안 불러 줄 거야"처럼 협박하는 말은 피하세요.',
      work: '"지각하면 팀 전체가 피해 봐요"처럼 과하게 몰아가는 말은 피하세요.',
      family: '"약속 시간 하나 못 지키면 공부도 못 해"처럼 다른 일까지 끌어들이는 말은 피하세요.',
      sibling: '"어릴 때부터 늘 그랬잖아"처럼 옛날 일로 낙인찍는 말은 피하세요.',
      partner: '"회의 시간 하나 못 맞추면 신뢰를 잃는 거예요"처럼 과장하는 말은 피하세요.'
    },
    hurt: {
      some: '"안 그래도 별로인데 이제 완전 실망했어"처럼 한 번에 단정하는 말은 피하세요.',
      couple: '"너는 항상 그래, 이제 기대 안 해"처럼 단정하는 말은 피하세요.',
      spouse: '"결혼한 게 후회돼"처럼 큰 말로 몰아가는 말은 피하세요.',
      friend: '"그거 가지고 뭐라고 그래?"처럼 감정을 축소하는 말은 피하세요.',
      work: '"이 회사에서 네 말은 별로 들어주지 않아"처럼 위축시키는 말은 피하세요.',
      family: '"내가 키워 준 은혜도 모르니?"처럼 효도로 압박하는 말은 피하세요.',
      sibling: '"부모님도 너 편만 들어"처럼 편 가르는 말은 피하세요.',
      partner: '"그래서 사업이 안 되는 거야"처럼 능력을 깎는 말은 피하세요.'
    },
    chores: {
      some: '"아직 연인도 아닌데 네가 알아서 해"처럼 밀어내는 말은 피하세요.',
      couple: '"나는 하는 게 너무 많은데 너는 논다고"처럼 세는 말은 피하세요.',
      spouse: '"집안일은 원래 누가 더 해야 한다"처럼 당연하게 여기는 말은 피하세요.',
      friend: '"모임 준비는 그냥 아무나 하지 뭐"처럼 무성의하게 넘기는 말은 피하세요.',
      work: '"그거 다 제 일이에요?"처럼 대놓고 떠넘기는 말은 피하세요.',
      family: '"부모면 다 해 주는 게 당연하잖아"처럼 당연시하는 말은 피하세요.',
      sibling: '"집안 일은 맏이가 다 하는 거야"처럼 한 사람에게 몰아가는 말은 피하세요.',
      partner: '"업무 분담은 말로만 정하고 알아서 해"처럼 문서화를 피하는 말은 피하세요.'
    },
    family: {
      some: '"아직 우리는 서로의 친구를 알 필요 없어"처럼 차단하는 말은 피하세요.',
      couple: '"너는 내 친구들 마음에 안 들잖아"처럼 비교하는 말은 피하세요.',
      spouse: '"양가 집안은 각자 알아서 하자"처럼 책임을 끊는 말은 피하세요.',
      friend: '"친구면 내 친구 사이 일까지 챙겨야지"처럼 과하게 요구하는 말은 피하세요.',
      work: '"회식이면 무조건 나와야 하는 거야"처럼 강요하는 말은 피하세요.',
      family: '"부모 형제 일은 네가 다 알아서 해"처럼 자녀를 밀어내는 말은 피하세요.',
      sibling: '"친척 일은 네가 알아서 챙겨"처럼 책임을 떠넘기는 말은 피하세요.',
      partner: '"사적인 모임 얘기는 업무에 섞지 마"처럼 일방적으로 닫는 말은 피하세요.'
    },
    worklife: {
      some: '"앞으로 뭐 할 건지도 없으니까 잊어"처럼 가능성을 닫는 말은 피하세요.',
      couple: '"일 때문에 나랑 약속 깨는 거야?"처럼 일과 관계를 대립시키는 말은 피하세요.',
      spouse: '"당신 인생은 당신이 알아서 결정해"처럼 무관심으로 보이는 말은 피하세요.',
      friend: '"그건 네가 알아서 해, 내가 왜 관여해?"처럼 선을 긋는 말은 피하세요.',
      work: '"그런 아이디어는 현실성 없어"처럼 한 번에 깎아내리는 말은 피하세요.',
      family: '"부모 말 들어가며 진로를 정해라"처럼 대신 정하는 말은 피하세요.',
      sibling: '"어릴 때부터 쟤는 안 될 거라 했어"처럼 못 박는 말은 피하세요.',
      partner: '"최종 결정은 내가 한다는 게 회사에도 맞아요"처럼 일방적으로 밀어붙이는 말은 피하세요.'
    },
    thanks: {
      some: '"고맙다는 말은 또 뭐야, 어색해"처럼 흘려보내는 말은 피하세요.',
      couple: '"고맙다는 말은 서로 당연한 거지"처럼 흐리는 말은 피하세요.',
      spouse: '"평생 볼 사이인데 이런 말 왜 해?"처럼 어색하게 넘기는 말은 피하세요.',
      friend: '"친구 사이에 고맙긴 뭘 고마워"처럼 무안하게 만드는 말은 피하세요.',
      work: '"그냥 맡은 일 한 거예요"처럼 수고를 가볍게 넘기는 말은 피하세요.',
      family: '"부모가 해 준 건 당연히 고마워해야지"처럼 의무로 굳히는 말은 피하세요.',
      sibling: '"형제끼리 고맙다고 하면 어색하잖아"처럼 표현을 막는 말은 피하세요.',
      partner: '"성과를 내면 보너스로 고맙다고 하지요"처럼 감사를 돈으로만 바꾸는 말은 피하세요.'
    }
  };

  function dominantGroup(res) {
    var ga = (res && res.a && res.a.topGroup) || '비겁';
    var gb = (res && res.b && res.b.topGroup) || '비겁';
    var ra = (res && res.a && res.a.topGroupRatio) || 0;
    var rb = (res && res.b && res.b.topGroupRatio) || 0;
    return { ga: ga, gb: gb, ra: ra, rb: rb, dom: ra >= rb ? ga : gb };
  }

  function talkCards(res, typeKey) {
    if (!res || !res.ok) return { ok: false, reason: '궁합 결과가 없습니다.' };
    var t = typeOf(typeKey);
    var flags = pairFlags(res);
    var rk = relKeyOf(flags);
    var nm = displayNames(res);
    var dg = dominantGroup(res);
    var cards = TALK_SCENES.map(function (sc, i) {
      var lead = (TALK_LEAD[t.key] && TALK_LEAD[t.key][sc.key]) || '';
      var tail = (TALK_REL_TAIL[sc.key] && TALK_REL_TAIL[sc.key][rk]) || TALK_REL_TAIL[sc.key].none;
      var why = TALK_WHY_BASE[sc.key] + ' ' + TALK_TYPE_WHY[t.key];
      var say = '\u201C' + lead + ' ' + tail + '\u201D';
      var sip = (TALK_GROUP_TIP[sc.key] && TALK_GROUP_TIP[sc.key][dg.dom]) || '';
      var avoid = (TALK_AVOID[sc.key] && TALK_AVOID[sc.key][t.key]) || '';
      var basis = '일간 ' + flags.stemName + '(' + flags.stemType + ') · 일지 ' +
        (flags.branchTypes.length ? flags.branchTypes.join('·') + '(' + (flags.branchNames.join('·') || '') + ')' : '특이 관계 없음') +
        ' · 최강 십성 A ' + dg.ga + ' ' + n1(dg.ra).toFixed(1) + '% / B ' + dg.gb + ' ' + n1(dg.rb).toFixed(1) + '%' +
        ' · 관계 유형 ' + t.label + ' 관점 · 강한 십성 기준 ' + dg.dom + '. 기존 궁합 값만 표현했고 새 점수·판정은 없습니다.';
      return {
        no: i + 1, key: sc.key, label: sc.label,
        why: why, say: say, sip: sip, sipGroup: dg.dom, avoid: avoid, basis: basis,
        relKey: rk
      };
    });
    return {
      ok: true, version: VERSION,
      title: '꺼내기 어려운 말, 이렇게 말해 보세요',
      subtitle: '장면마다 왜 어려운지 · 이렇게 말해 보세요 · 피하면 좋은 말',
      type: { key: t.key, label: t.label, desc: t.desc },
      typeLabel: t.label,
      names: { a: nm.a, b: nm.b },
      relKey: rk,
      dominant: { group: dg.dom },
      cards: cards,
      count: cards.length,
      rule: '이 카드는 두 사람의 기존 값(일간·일지 관계, 강한 십성)과 관계 유형으로 고른 대화 예시일 뿐입니다. 새 점수·판정을 만들지 않았고, 관계의 좋고 나쁨을 뜻하지 않습니다.',
      note: '같은 값·같은 유형이면 같은 문장이 나옵니다. 실제 대화에서는 상황에 맞게 말을 고쳐 써도 좋아요. 한 번에 모든 장면을 꺼낼 필요 없이, 지금 미루고 있는 장면 하나부터 시작해 보세요.',
      disclaimer: '사주명리학은 과학적으로 검증된 의사소통 진단 수단이 아닙니다. 이 카드는 말을 꺼내는 연습을 돕는 대화 예시이며, 대화가 해결된다는 뜻이 아닙니다.'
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
      years: years(res, t.key, opts),
      talk: talkCards(res, t.key)
    };
  }

  NH.SajuV31 = {
    VERSION: VERSION,
    DEFAULT_TYPE: DEFAULT_TYPE,
    TYPES: TYPES,
    types: types,
    normalizeType: normalizeType,
    headline: headline,
    compatCalendar: compatCalendar,
    moneyPair: moneyPair,
    years: years,
    talkCards: talkCards,
    compat: compat,
    _internal: {
      TYPE_ACTIONS_NEW: TYPE_ACTIONS_NEW, TYPE_TOPIC_NEW: TYPE_TOPIC_NEW,
      TYPE_MONTH_HINT_NEW: TYPE_MONTH_HINT_NEW, TYPE_HEADLINE_NEW: TYPE_HEADLINE_NEW,
      TYPE_YEAR_SCENE_NEW: TYPE_YEAR_SCENE_NEW, TYPE_MONEY_NEW: TYPE_MONEY_NEW,
      TYPE_MONEY_TAIL: TYPE_MONEY_TAIL,
      TALK_SCENES: TALK_SCENES, TALK_WHY_BASE: TALK_WHY_BASE, TALK_TYPE_WHY: TALK_TYPE_WHY,
      TALK_LEAD: TALK_LEAD, TALK_REL_TAIL: TALK_REL_TAIL, TALK_GROUP_TIP: TALK_GROUP_TIP,
      TALK_AVOID: TALK_AVOID,
      pairFlags: pairFlags, relKeyOf: relKeyOf, yearTone: yearTone,
      styleKeyOf: styleKeyOf, guardKeyOf: guardKeyOf, riskOf: riskOf, dominantGroup: dominantGroup
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
