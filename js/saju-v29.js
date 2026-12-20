/* NOAH SAJU — v2.9 궁합 12달 관계 달력 · 돈그릇 요약 카드
 * ------------------------------------------------------------------
 *   NOAH.SajuV29
 *     VERSION = '2.9.0'
 *     compatCalendar(res, opts)   궁합 결과 → 2027 정미년 12달 「관계 달력」
 *       { ok, year, ganji, title, a, b, pair, seun, months[12], rule, note, samePerson }
 *     monthTone(...)              한 달 색(좋음/보통/조심) — 기존 값의 조합
 *     moneyPot(interp, result, analysis)  「내 돈그릇 한눈에」 요약 카드
 *
 * 원칙
 *   · 새 명리 규칙·새 점수 엔진·새 등급을 만들지 않는다.
 *   · 관계 달력은 두 사람의 2027 월운·세운 값(SajuNewYear·SajuTimeline 기존 계산)과
 *     두 사람 일간·일지 관계(SajuCompatibility 기존 계산)만 조합·표시한다.
 *     색은 각자의 기존 12달 캘린더 색(좋음·보통·조심)을 합친 것에,
 *     기존 월운 관계(충·형·합)와 두 사람 일간·일지 관계, 세운 판정을
 *     한 단계씩 올리거나 내려 정한다(새 점수·확률 없음).
 *   · 돈그릇 카드는 기존 40항목 중 재물·경제 해석과 2027 신년운세 「돈」 문장을
 *     새로 계산하지 않고 그대로 옮겨 묶는다.
 *   · 확정 예언·겁주기·임의 확률 금지. 관계의 우열·지속 여부를 매기지 않는다.
 */
(function (global) {
  'use strict';

  var NH = global.NOAH || (global.NOAH = {});
  var VERSION = '2.9.0';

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
  function pct(v) { return n1(v).toFixed(1) + '%'; }
  function uniq(arr) {
    var seen = {}, out = [];
    (arr || []).forEach(function (x) { if (x && !seen[x]) { seen[x] = 1; out.push(x); } });
    return out;
  }
  function NY() { return NH.SajuNewYear || null; }
  function MR() { return NH.Manseryeok || null; }
  function SA() { return NH.SajuAnalysis || null; }

  var GROUP_OF = {
    비견: '비겁', 겁재: '비겁', 식신: '식상', 상관: '식상',
    편재: '재성', 정재: '재성', 편관: '관성', 정관: '관성', 편인: '인성', 정인: '인성'
  };
  var GRADE_WORD = { good: '좋음', mid: '보통', care: '조심' };
  var GRADE_ORDER = ['care', 'mid', 'good'];
  /* 두 사람의 기존 월운 색(좋음·보통·조심)을 합치는 표 — 새 점수가 아니라 기존 색의 조합이다. */
  var BASE_TONE = {
    good: { good: 'good', mid: 'good', care: 'mid' },
    mid: { good: 'good', mid: 'mid', care: 'care' },
    care: { good: 'mid', mid: 'care', care: 'care' }
  };
  var FIT_WORD = {
    '부합': '잘 맞는 기운', '부분 부합': '조금 맞는 기운', '혼재': '섞인 기운',
    '중립': '평범한 기운', '어긋남': '버거운 기운', '견제': '힘이 새는 기운'
  };
  var HAP_TYPES = ['육합', '반합', '삼합', '방합', '가합'];

  function gradeOf(m) {
    if (m && (m.grade === 'good' || m.grade === 'mid' || m.grade === 'care')) return m.grade;
    var ny = NY();
    if (ny && ny._internal && ny._internal.monthGradeOf) {
      try { return ny._internal.monthGradeOf(m && m.fit) || 'mid'; } catch (e) { return 'mid'; }
    }
    return 'mid';
  }
  function stepTone(t, delta) {
    var i = GRADE_ORDER.indexOf(t);
    if (i < 0) i = 1;
    i = Math.max(0, Math.min(2, i + delta));
    return GRADE_ORDER[i];
  }
  function verdictFam(v) {
    if (v === '부합' || v === '부분 부합') return 'favor';
    if (v === '어긋남' || v === '견제') return 'caution';
    return 'mixed';
  }
  function isSeunCaution(seun) {
    var v = (seun && seun.fit && seun.fit.verdict) || '';
    return v === '어긋남' || v === '견제';
  }

  /* ---------- 한 사람의 2027 월운·세운 (기존 신년운세 build 값 그대로) ---------- */
  function personYearOf(input, year) {
    var mr = MR(), sa = SA(), ny = NY();
    if (!mr || !sa || !ny || !input) return null;
    var r;
    try { r = mr.compute(input); } catch (e) { return null; }
    if (!r || !r.ok) return null;
    var a;
    try { a = sa.analyze(r); } catch (e) { return null; }
    if (!a) return null;
    var data = null;
    try { data = ny.build(r, a, { year: year }); } catch (e) { data = null; }
    if (!data) return null;
    return { result: r, analysis: a, ny: data };
  }

  function monthSig(m, name) {
    var r = (m && m.relations) || {};
    var chung = (r.chung || []).length, hyeong = (r.hyeong || []).length;
    var pa = (r.pa || []).length, hae = (r.hae || []).length, hap = (r.hap || []).length;
    var words = [];
    if (chung) words.push('충');
    if (hyeong) words.push('형');
    if (pa) words.push('파');
    if (hae) words.push('해');
    if (hap) words.push('합');
    var grade = gradeOf(m);
    var verdict = (m && m.fit && m.fit.verdict) || '중립';
    return {
      name: name || '',
      grade: grade, gradeWord: GRADE_WORD[grade],
      verdict: verdict, fitWord: FIT_WORD[verdict] || '평범한 기운',
      stemGod: (m && m.stemGod) || '', branchGod: (m && m.branchGod) || '',
      chung: chung, hyeong: hyeong, pa: pa, hae: hae, hap: hap,
      relWord: words.join('·'),
      relCat: chung ? 'chung' : hyeong ? 'hyeong' : (pa || hae) ? 'pae' : hap ? 'hap' : 'none'
    };
  }

  function pairOf(res) {
    var c = (res && res.cards) || {};
    var stem = (c.dayStem && c.dayStem.relation) || { type: '무관', name: '뚜렷한 관계 없음' };
    var brRels = (c.dayBranch && c.dayBranch.relations) || [];
    var types = uniq(brRels.map(function (r) { return r.type; }));
    var names = brRels.map(function (r) { return r.name; }).filter(Boolean);
    return {
      stemType: stem.type || '무관', stemName: stem.name || '뚜렷한 관계 없음',
      branchTypes: types, branchNames: names,
      hasChung: types.indexOf('충') >= 0,
      hasHyeong: types.indexOf('형') >= 0,
      hasPae: types.indexOf('파') >= 0 || types.indexOf('해') >= 0,
      hasHap: types.some(function (t) { return HAP_TYPES.indexOf(t) >= 0; }),
      hasBi: types.indexOf('비화') >= 0,
      isGeuk: stem.type === '극',
      isFav: stem.type === '합' || stem.type === '생'
    };
  }

  /* ================================================================
   * 1) 궁합 「앞으로 12개월 관계 달력」
   * ================================================================ */
  function monthTone(sigA, sigB, pair, seunA, seunB) {
    var t = (BASE_TONE[sigA.grade] && BASE_TONE[sigA.grade][sigB.grade]) || 'mid';
    var steps = [];
    var friction = pair.hasChung || pair.hasHyeong || pair.isGeuk;
    if (sigA.chung > 0 && sigB.chung > 0) {
      t = stepTone(t, -1); steps.push('두 사람 모두 이 달 충 → 한 단계 내림');
    } else if ((sigA.chung > 0 || sigB.chung > 0) && friction) {
      t = stepTone(t, -1); steps.push('이 달 충 + 두 사람 일지·일간의 부딪힘 → 한 단계 내림');
    } else if (sigA.hyeong > 0 && sigB.hyeong > 0 && friction) {
      t = stepTone(t, -1); steps.push('두 사람 모두 이 달 형 + 두 사람 일지·일간의 부딪힘 → 한 단계 내림');
    }
    if ((sigA.hap > 0 || sigB.hap > 0) && (pair.hasHap || pair.isFav) && !(sigA.chung > 0 || sigB.chung > 0)) {
      t = stepTone(t, +1); steps.push('이 달 합 + 두 사람 일지·일간의 합·생 → 한 단계 올림');
    }
    if (isSeunCaution(seunA) && isSeunCaution(seunB) && t === 'good') {
      t = 'mid'; steps.push('두 사람 세운 모두 버거운 기운 → 좋음은 보통으로');
    }
    return { tone: t, toneWord: GRADE_WORD[t], steps: steps };
  }

  /* 달별 관계 한 줄 조언 — 앞의 행동은 이 달의 관계(충·형·파해·합)와 색으로,
   * 뒤의 이유는 두 사람의 판정·원국 관계·달 십성·두 사람 일지 관계로 고른다. */
  var ACTIONS = {
    chung: {
      care: [
        '약속 시간과 장소를 문자로 남기고, 큰 결정은 하루 두고 이야기하세요',
        '약속은 전날 저녁에 문자로 한 번 더 확인하세요',
        '일정이 바뀌기 쉬우니 주말 계획은 무리하게 잡지 마세요'
      ],
      mid: [
        '약속은 문자로 남기고, 시간이 바뀌면 바로 서로에게 알려 주세요',
        '새 약속보다 이미 잡은 일정을 한 번 더 확인해 보세요'
      ],
      good: [
        '함께 갈 곳이 있으면 쉬는 날과 시간을 미리 문자로 확인해 두세요',
        '밀린 약속 하나를 다시 잡고, 시간은 문자로 정해 두세요'
      ]
    },
    hyeong: {
      care: [
        '말이 길어질 때는 한 번 멈추고, 사실과 기분을 나눠 말해 보세요',
        '결정을 서두르지 말고, 서운한 말은 하루 두고 꺼내 보세요',
        '지적보다 부탁으로 말하고, 글로 남길 일은 한 번 더 읽어 보세요'
      ],
      mid: [
        '답답한 이야기는 짧게 끊어 두 번에 나눠 말해 보세요',
        '상대 말을 끝까지 듣고 내 생각을 붙여 보세요'
      ],
      good: [
        '중요한 이야기는 얼굴 보며 짧게 나눠 보세요',
        '함께 정할 일은 글로 한 줄 적어 서로 확인해 보세요'
      ]
    },
    pae: {
      care: [
        '구두 약속은 대신 문자로 남기고, 작은 서운함도 그날 안에 말해 보세요',
        '함께 쓰는 돈과 약속을 한 번 맞춰 보세요',
        '약속 시간과 조건을 글로 적어 두고, 추측 대신 바로 물어보세요'
      ],
      mid: [
        '작은 약속일수록 시간과 조건을 글로 적어 두세요',
        '추측하지 말고 그날 바로 물어보는 편이 편해요'
      ],
      good: [
        '미뤄 둔 약속 하나를 다시 잡고, 조건은 문자로 맞춰 보세요',
        '서로 바라는 것을 한 가지씩 말해 보고 적어 두세요'
      ]
    },
    hap: {
      care: [
        '함께하는 일이 몰리기 쉬우니 각자 시간을 먼저 달력에 적어 두세요',
        '약속이 겹치면 하나를 고르고, 큰 결정은 하루 두고 다시 이야기하세요'
      ],
      mid: [
        '함께하는 약속과 각자 시간을 하나씩 달력에 적어 두세요',
        '같이 하기로 한 일은 미루지 말고 그 주에 끝내 보세요'
      ],
      good: [
        '미뤄 둔 함께 할 일 하나를 꺼내 달력에 넣어 보세요',
        '오랜만에 같이 할 가벼운 약속 하나를 잡아 보세요'
      ]
    },
    none: {
      care: [
        '큰 지출이나 큰 결정은 하루 두고 다시 이야기하세요',
        '각자 바쁜 날을 미리 말해 두고, 기대는 조금 줄여 잡으세요'
      ],
      mid: [
        '평소 방식대로 하되, 주말 일정 하나만 미리 같이 정해 보세요',
        '서로의 하루 일정을 저녁에 한 줄씩 나눠 보세요'
      ],
      good: [
        '작은 약속 하나를 잡아 가볍게 어울려 보세요',
        '서로 아끼는 방법을 하나씩 말해 보기 좋은 달이에요'
      ]
    }
  };

  var TOPIC_BANK = {
    재성: [
      '돈 이야기와 정산이 오가기 쉬워요',
      '함께 쓰는 돈을 맞춰 볼 일이 생기기 쉬워요',
      '지출 이야기를 꺼내기 쉬운 달이에요'
    ],
    관성: [
      '약속과 역할을 확인할 일이 생기기 쉬워요',
      '마감이나 규칙 이야기가 오가기 쉬워요',
      '각자 맡은 일이 바빠지기 쉬워요'
    ],
    식상: [
      '서로의 생각을 말로 꺼내는 일이 많아지기 쉬워요',
      '표현이 앞서기 쉬워요',
      '함께 계획할 이야기가 늘기 쉬워요'
    ],
    인성: [
      '각자 정리할 시간이 필요해지기 쉬워요',
      '연락이 뜸해지면 오해가 생기기 쉬워요',
      '조용히 생각할 시간이 늘기 쉬워요'
    ],
    비겁: [
      '서로 자기 방식대로 하려는 마음이 세지기 쉬워요',
      '결정을 누가 할지 정할 일이 생기기 쉬워요',
      '서로 견주는 장면이 나오기 쉬워요'
    ],
    _default: [
      '특별히 몰리는 일 없이 평소 흐름대로 가기 쉬운 달이에요',
      '큰 변화 없이 각자 리듬대로 움직이기 쉬운 달이에요'
    ]
  };
  var TOPIC_PRIORITY = ['재성', '관성', '식상', '인성', '비겁'];

  function topicOf(sigA, sigB) {
    var ga = GROUP_OF[sigA.stemGod] || GROUP_OF[sigA.branchGod] || '';
    var gb = GROUP_OF[sigB.stemGod] || GROUP_OF[sigB.branchGod] || '';
    for (var i = 0; i < TOPIC_PRIORITY.length; i++) {
      var g = TOPIC_PRIORITY[i];
      if (ga === g || gb === g) return g;
    }
    return '_default';
  }

  var PAIR_MATCH_LINE = {
    chung: '두 사람 일지의 충과 겹치는 달이에요',
    hyeong: '두 사람 일지의 형과 겹치는 달이에요',
    pae: '두 사람 일지의 파·해와 겹치는 달이에요',
    hap: '두 사람 일지의 합과 겹치는 달이에요'
  };
  function pairLineOf(pair, monthRel) {
    var matched = (monthRel === 'chung' && pair.hasChung) || (monthRel === 'hyeong' && pair.hasHyeong) ||
      (monthRel === 'pae' && pair.hasPae) || (monthRel === 'hap' && pair.hasHap);
    if (matched) return PAIR_MATCH_LINE[monthRel];
    if (pair.hasChung) return '두 사람 일지에 충이 있어 일정이 바뀌기 쉬운 달이에요';
    if (pair.hasHyeong) return '두 사람 일지에 형이 있어 말과 절차에서 답답함이 쌓이기 쉬운 달이에요';
    if (pair.hasPae) return '두 사람 일지에 파·해가 있어 약속이 어긋나기 쉬운 달이에요';
    if (pair.hasHap) return '두 사람 일지가 합으로 묶여 함께하는 일이 몰리기 쉬운 달이에요';
    if (pair.isGeuk) return '두 사람 일간이 서로 극해 주도권을 다투기 쉬운 달이에요';
    if (pair.isFav) return '두 사람 일간이 서로 도와 함께 움직이기 쉬운 달이에요';
    if (pair.hasBi) return '두 사람 일간이 같은 오행이라 같은 방식으로 부딪히기 쉬운 달이에요';
    return '';
  }

  function adviceOf(month, sigA, sigB, pair, tone, nameA, nameB) {
    var monthRel = 'none';
    var order = ['chung', 'hyeong', 'pae', 'hap'];
    for (var i = 0; i < order.length; i++) {
      if (sigA.relCat === order[i] || sigB.relCat === order[i]) { monthRel = order[i]; break; }
    }
    var effective = monthRel;
    if (effective === 'none') {
      if (pair.hasChung) effective = 'chung';
      else if (pair.hasHyeong) effective = 'hyeong';
      else if (pair.hasPae) effective = 'pae';
      else if (pair.hasHap) effective = 'hap';
    }
    var actionBank = (ACTIONS[effective] && ACTIONS[effective][tone]) || ACTIONS.none[tone] || ACTIONS.none.mid;
    var salt = [nameA, nameB, month, sigA.verdict, sigB.verdict, sigA.relWord, sigB.relWord, tone, pair.stemType, pair.branchTypes.join('')].join('|');
    var action = pickRot(actionBank, salt + '|act', month);

    var topicKey = topicOf(sigA, sigB);
    var topic = pickRot(TOPIC_BANK[topicKey] || TOPIC_BANK._default, salt + '|topic', month);
    var aInner = sigA.fitWord + (sigA.relWord ? '·원국 ' + sigA.relWord : '');
    var bInner = sigB.fitWord + (sigB.relWord ? '·원국 ' + sigB.relWord : '');
    var line = month + '월엔 ' + action + ' — ' + nameA + ' 님(' + aInner + '), ' + nameB + ' 님(' + bInner + ')인 달이라 ' + topic + '.';
    /* 두 사람 일지의 기존 관계와 이 달의 관계가 같은 결로 겹칠 때만 한 줄을 덧붙인다. */
    var matched = (monthRel === 'chung' && pair.hasChung) || (monthRel === 'hyeong' && pair.hasHyeong) ||
      (monthRel === 'pae' && pair.hasPae) || (monthRel === 'hap' && pair.hasHap);
    if (matched) {
      var pl = pairLineOf(pair, monthRel);
      if (pl) line += ' ' + pl + '.';
    }
    return { line: line, effectiveRel: effective, monthRel: monthRel, topic: topicKey };
  }

  function compatCalendar(res, opts) {
    if (!res || !res.ok) return { ok: false, reason: '궁합 결과가 없습니다.' };
    var ny = NY();
    if (!ny) return { ok: false, reason: '신년운세 모듈이 없어 관계 달력을 만들 수 없습니다.' };
    var year = (opts && opts.year) || ny.NEW_YEAR || 2027;
    var inputs = res.inputs;
    if (!inputs || !inputs.a || !inputs.b) {
      return { ok: false, reason: '두 사람의 출생 정보가 없어 관계 달력을 만들 수 없습니다.' };
    }
    var pa = personYearOf(inputs.a, year);
    var pb = personYearOf(inputs.b, year);
    if (!pa || !pb || !pa.ny.months || !pb.ny.months || pa.ny.months.length !== 12 || pb.ny.months.length !== 12) {
      return { ok: false, reason: '두 사람의 2027 월운을 계산하지 못했습니다.' };
    }
    var gz = ny.yearGanji(year);
    var same = !!res.samePerson;
    var nameA = same ? 'A' : ((res.a && res.a.name) || 'A');
    var nameB = same ? 'B' : ((res.b && res.b.name) || 'B');
    var pair = pairOf(res);
    var seunA = pa.ny.seun || {}, seunB = pb.ny.seun || {};

    var months = [];
    for (var m = 1; m <= 12; m++) {
      var ma = pa.ny.months[m - 1], mb = pb.ny.months[m - 1];
      if (!ma || !mb) return { ok: false, reason: '월운 데이터가 비어 있습니다.' };
      var sigA = monthSig(ma, nameA), sigB = monthSig(mb, nameB);
      var tt = monthTone(sigA, sigB, pair, seunA, seunB);
      var adv = adviceOf(m, sigA, sigB, pair, tt.tone, nameA, nameB);
      var basis = m + '월 ' + ma.jeol + '월 ' + ma.ko + '(' + ma.hanja + ') · ' +
        nameA + ' 님 ' + sigA.gradeWord + '·' + sigA.verdict + '·원국 ' + (sigA.relWord || '특이 관계 없음') + ' / ' +
        nameB + ' 님 ' + sigB.gradeWord + '·' + sigB.verdict + '·원국 ' + (sigB.relWord || '특이 관계 없음') +
        ' · 두 사람 일간 ' + pair.stemType + '·일지 ' + (pair.branchTypes.join('·') || '특이 관계 없음') +
        (tt.steps.length ? ' → ' + tt.steps.join(' · ') : ' → 기존 월운 색 조합 그대로') +
        ' → ' + tt.toneWord;
      months.push({
        month: m, label: m + '월', jeol: ma.jeol, start: ma.start, ko: ma.ko, hanja: ma.hanja,
        tone: tt.tone, toneWord: tt.toneWord,
        advice: adv.line, basis: basis,
        effectiveRel: adv.effectiveRel, monthRel: adv.monthRel, topic: adv.topic,
        a: { name: nameA, grade: sigA.grade, gradeWord: sigA.gradeWord, verdict: sigA.verdict, relWord: sigA.relWord, stemGod: sigA.stemGod, branchGod: sigA.branchGod },
        b: { name: nameB, grade: sigB.grade, gradeWord: sigB.gradeWord, verdict: sigB.verdict, relWord: sigB.relWord, stemGod: sigB.stemGod, branchGod: sigB.branchGod }
      });
    }

    var fa = (NH.SajuV25 && NH.SajuV25.facts) ? NH.SajuV25.facts(pa.analysis || {}) : {};
    var fb = (NH.SajuV25 && NH.SajuV25.facts) ? NH.SajuV25.facts(pb.analysis || {}) : {};
    return {
      ok: true,
      version: VERSION,
      year: year,
      ganji: { year: gz.year, ko: gz.ko, hanja: gz.hanja, label: gz.year + ' ' + gz.ko + '년' },
      title: gz.year + ' ' + gz.ko + '년 12달 관계 달력',
      samePerson: same,
      a: { name: nameA, dayKo: (res.a && res.a.dayKo) || fa.dayKo || '', dayEl: (res.a && res.a.dayElement) || fa.dayEl || '', top: fa.top || '', topRatio: fa.topRatio || 0 },
      b: { name: nameB, dayKo: (res.b && res.b.dayKo) || fb.dayKo || '', dayEl: (res.b && res.b.dayElement) || fb.dayEl || '', top: fb.top || '', topRatio: fb.topRatio || 0 },
      pair: {
        stemType: pair.stemType, stemName: pair.stemName,
        branchTypes: pair.branchTypes, branchNames: pair.branchNames,
        summary: '일간 ' + pair.stemType + ' · 일지 ' + (pair.branchTypes.join('·') || '특이 관계 없음')
      },
      seun: {
        year: gz.year, ko: gz.ko, hanja: gz.hanja,
        a: { name: nameA, verdict: (seunA.fit && seunA.fit.verdict) || '', ko: seunA.ko || '', hanja: seunA.hanja || '', theme: (seunA.theme && seunA.theme.title) || '' },
        b: { name: nameB, verdict: (seunB.fit && seunB.fit.verdict) || '', ko: seunB.ko || '', hanja: seunB.hanja || '', theme: (seunB.theme && seunB.theme.title) || '' }
      },
      months: months,
      legend: [{ key: 'good', word: '좋음' }, { key: 'mid', word: '보통' }, { key: 'care', word: '조심' }],
      rule: '관계 달력의 색은 두 사람 각자의 2027 12달 캘린더 색(그 해 12달 안 상대 순서: 좋음·보통·조심)을 합친 것에, 두 사람의 월운이 원국에 걸리는 충·형·합과 두 사람 일간·일지의 관계, 두 사람 세운 판정을 더해 한 단계씩 올리거나 내린 표시입니다. 이 달력만의 점수를 따로 매기지 않았고, 관계의 우열이나 지속 여부를 뜻하지 않습니다.',
      note: '두 사람의 2027 월운·세운 값(기존 계산)과 일간·일지 관계만 조합한 참고용 달력입니다. 같은 입력이면 항상 같은 색과 문장이 나옵니다.',
      disclaimer: '사주명리학은 과학적으로 검증된 관계 진단 수단이 아닙니다. 이 달력은 두 원국과 월운의 구조를 비교한 참고 자료이며, 관계의 방향을 결정하지 않습니다.'
    };
  }

  /* ================================================================
   * 2) 「내 돈그릇 한눈에」 요약 카드
   *    기존 40항목의 재물·경제 해석(문장·값)과 2027 신년운세 「돈」 문장을
   *    새로 계산하지 않고 그대로 옮겨 묶는다.
   * ================================================================ */
  function firstSentences(text, n) {
    var rest = String(text || '').trim();
    if (!rest) return '';
    var out = [];
    while (rest && out.length < n) {
      var idx = rest.indexOf('. ');
      if (idx < 0) { out.push(rest); break; }
      out.push(rest.slice(0, idx + 1));
      rest = rest.slice(idx + 2);
    }
    return out.join(' ').trim();
  }

  function moneyPot(interp, result, analysis) {
    if (!interp || !interp.categories) return { ok: false, reason: '해석 결과가 없습니다.' };
    var cat = null;
    interp.categories.forEach(function (c) { if (c && c.key === 'wealth') cat = c; });
    if (!cat || !cat.items || !cat.items.length) return { ok: false, reason: '재물·경제 해석 항목이 없습니다.' };
    function item(label) {
      for (var i = 0; i < cat.items.length; i++) if (cat.items[i].label === label) return cat.items[i];
      return null;
    }
    var foundation = item('재성 구조');
    var acquiring = item('재물 획득 성향');
    var managing = item('재물 관리 성향');
    var risk = item('소비·투자 위험 행동 가설');
    var earning = item('수익 창출 방식');
    var plan = item('현실적인 재무 관리 전략');
    if (!foundation || !risk || !earning) return { ok: false, reason: '재물 관련 해석 항목이 부족합니다.' };

    var V25 = NH.SajuV25;
    var f = (V25 && V25.facts) ? V25.facts(analysis || {}) : {};
    var jae = (f.g && (f.g['재성'] != null ? f.g['재성'] : f.g.jae)) || 0;
    var word = jae >= 25 ? '두터운 편' : jae >= 12 ? '중간 정도' : '얇은 편';
    var counts = { jung: null, pyeon: null };
    var mm = String(foundation.evidence || '').match(/정재\s*(\d+)\s*·\s*편재\s*(\d+)/);
    if (mm) { counts.jung = parseInt(mm[1], 10); counts.pyeon = parseInt(mm[2], 10); }

    var flow = null;
    var ny = NY();
    if (ny && result) {
      try {
        var data = ny.build(result, analysis);
        if (data && data.points) {
          var pt = null;
          data.points.forEach(function (p) { if (p && p.key === '돈') pt = p; });
          if (pt && pt.text) {
            flow = {
              label: '올해 재물 흐름 한 줄',
              year: data.year, ganji: data.ganji && data.ganji.ko,
              text: firstSentences(pt.text, 2),
              short: pt.short || '',
              evidence: pt.evidence || '',
              source: data.year + ' ' + ((data.ganji && data.ganji.ko) || '') + '년 신년운세 「돈」'
            };
          }
        }
      } catch (e) { flow = null; }
    }

    return {
      ok: true,
      version: VERSION,
      title: '내 돈그릇 한눈에',
      size: {
        label: '재물 그릇 크기',
        word: word, ratio: n1(jae), ratioText: pct(jae),
        counts: counts,
        line: (foundation.easy && foundation.easy.line) || '',
        note: '재성의 양은 재물의 크기 자체가 아니라 감당하는 힘(일간)과 관리하는 힘(관성·인성)과 함께 봅니다.'
      },
      strength: {
        label: '강점 한 줄',
        text: (earning.easy && earning.easy.line) || '',
        source: '수익 창출 방식'
      },
      caution: {
        label: '주의 한 줄',
        text: (risk.easy && risk.easy.line) || '',
        source: '소비·투자 위험 행동 가설'
      },
      manage: {
        label: '관리 습관',
        text: (managing && managing.easy && managing.easy.line) || '',
        source: '재물 관리 성향'
      },
      acquire: {
        text: (acquiring && acquiring.easy && acquiring.easy.line) || '',
        source: '재물 획득 성향'
      },
      plan: {
        text: (plan && plan.easy && plan.easy.line) || '',
        source: '현실적인 재무 관리 전략'
      },
      flow: flow,
      sources: ['재물 그릇 크기 → 재성 구조', '강점 한 줄 → 수익 창출 방식', '주의 한 줄 → 소비·투자 위험 행동 가설', '참고 → 재물 관리 성향·재물 획득 성향'].concat(flow ? ['올해 재물 흐름 한 줄 → ' + flow.source] : []),
      note: '새로 계산하거나 점수를 매기지 않고, 기존 재물·경제 해석 문장과 2027 신년운세의 「돈」 문장을 그대로 옮겨 묶었습니다.'
    };
  }

  NH.SajuV29 = {
    VERSION: VERSION,
    compatCalendar: compatCalendar,
    moneyPot: moneyPot,
    _internal: {
      BASE_TONE: BASE_TONE, ACTIONS: ACTIONS, TOPIC_BANK: TOPIC_BANK, GRADE_WORD: GRADE_WORD,
      monthTone: monthTone, monthSig: monthSig, pairOf: pairOf, adviceOf: adviceOf,
      firstSentences: firstSentences, stepTone: stepTone
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
