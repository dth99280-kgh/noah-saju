/* NOAH SAJU — PHASE 5 궁합 분석 엔진 v1.0
 * ------------------------------------------------------------------
 * 두 사람의 출생 정보를 각각 만세력·구조 분석 엔진으로 계산한 뒤,
 * 두 원국 '사이'의 관계만 비교한다. AI·네트워크를 쓰지 않는다.
 *
 * 다루는 것 (인계서 12항)
 *   · 각각의 사주 원국 요약
 *   · 오행 상호 보완 / 편중
 *   · 십성 관계(상대를 어떤 십성으로 보는지, 세력 비교)
 *   · 일간 합·생·극, 일지 합·충·형·파·해 (시지 포함, 출생시간 미상이면 제외)
 *   · 성향 차이에 대한 전통 해석 / 의사소통 방식 / 갈등 가능성 / 관계 개선 전략
 *
 * 원칙
 *   · 궁합 결과만으로 관계의 좋고 나쁨, 지속 여부를 단정하지 않는다.
 *   · 임의의 궁합 점수·백분율·등급을 만들지 않는다.
 *   · 모든 항목에 계산 근거와 근거 강도를 붙이고, 반대 해석을 함께 남긴다.
 */
(function (global) {
  'use strict';

  var MR = global.NOAH && global.NOAH.Manseryeok;
  var SA = global.NOAH && global.NOAH.SajuAnalysis;
  var Lunar = global.NOAH && global.NOAH.Lunar;
  if (!MR || !SA) throw new Error('SajuCompatibility: Manseryeok·SajuAnalysis 모듈이 먼저 로드되어야 합니다.');

  var VERSION = '1.1.0';
  var ELS = ['목', '화', '토', '금', '수'];
  var HANJA = { 목: '木', 화: '火', 토: '土', 금: '金', 수: '水' };
  var GEN = { 목: '화', 화: '토', 토: '금', 금: '수', 수: '목' };
  var CTL = { 목: '토', 토: '수', 수: '화', 화: '금', 금: '목' };
  var GEN_BY = {}, CTL_BY = {};
  ELS.forEach(function (e) { GEN_BY[GEN[e]] = e; CTL_BY[CTL[e]] = e; });
  var GROUP_KEY = ['비겁', '인성', '식상', '재성', '관성'];

  /* 받침에 맞춰 '로/으로'를 고른다 (v2.4: '(으)로' 표기 수정). */
  function jRo(w) {
    var t = String(w || '');
    var c = t.charCodeAt(t.length - 1);
    var jong = (c >= 0xac00 && c <= 0xd7a3) ? ((c - 0xac00) % 28) : 0;
    return (jong === 0 || jong === 8) ? '로' : '으로';
  }
  function n1(v) { return Math.round((v || 0) * 10) / 10; }
  function p1(v) { return n1(v).toFixed(1) + '%'; }
  /* 오행 이름 뒤 조사: 화·토·수는 받침이 없다 */
  function jI(el) { return (el === '화' || el === '토' || el === '수') ? '가' : '이'; }
  function jEul(el) { return (el === '화' || el === '토' || el === '수') ? '를' : '을'; }
  /* 받침 기준 '이/가' — 임의의 명사구(조언 문장 등) 뒤에 붙일 때 (v2.8) */
  function bI(w) { var t = String(w || ''); var c = t.charCodeAt(t.length - 1); var jong = (c >= 0xac00 && c <= 0xd7a3) ? ((c - 0xac00) % 28) : 0; return jong ? '이' : '가'; }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }

  /* ---------- 입력 검증 ---------- */
  function prepare(input) {
    var p = input || {};
    var out = {
      name: (p.name || '').trim().slice(0, 24),
      gender: p.gender === 'female' ? 'female' : 'male',
      calendar: p.calendar === 'lunar' ? 'lunar' : 'solar',
      leap: !!p.leap,
      year: parseInt(p.year, 10), month: parseInt(p.month, 10), day: parseInt(p.day, 10),
      hour: parseInt(p.hour, 10), minute: parseInt(p.minute, 10),
      unknownTime: !!p.unknownTime,
      regionId: p.regionId || 'KR',
      cityId: p.cityId || 'seoul',
      manualOffset: p.manualOffset,
      manualLon: p.manualLon,
      useDst: !!p.useDst,
      applyTST: !!p.applyTST,
      jaSiMode: p.jaSiMode === 'ya' ? 'ya' : 'jo',
      refDate: p.refDate || null
    };
    if (out.unknownTime) { out.hour = null; out.minute = null; }
    return out;
  }

  function validatePerson(input, who) {
    var p = prepare(input);
    var errors = [];
    var label = who + ' 님';
    if (!p.year) errors.push(label + ': 출생 연도를 입력해 주세요.');
    else if (p.year < 1900 || p.year > 2050) errors.push(label + ': 출생 연도는 1900~2050년만 지원합니다.');
    if (!p.month || p.month < 1 || p.month > 12) errors.push(label + ': 출생 월을 선택해 주세요.');
    if (!p.day) errors.push(label + ': 출생 일을 선택해 주세요.');
    if (!errors.length) {
      var code = p.calendar === 'lunar'
        ? Lunar.checkLunar(p.year, p.month, p.day, p.leap)
        : Lunar.checkSolar(p.year, p.month, p.day);
      if (code === 'INVALID_LEAP_MONTH') errors.push(label + ': ' + p.year + '년에는 윤' + p.month + '월이 없습니다.');
      else if (code === 'INVALID_DAY') errors.push(label + ': ' + (p.calendar === 'lunar' ? '음력 ' : '양력 ') + p.year + '년 ' + (p.leap ? '윤' : '') + p.month + '월에는 ' + p.day + '일이 없습니다.');
      else if (code) errors.push(label + ': ' + (Lunar.ERRORS[code] || '날짜를 확인해 주세요.'));
    }
    if (!p.unknownTime) {
      if (isNaN(p.hour) || p.hour < 0 || p.hour > 23) errors.push(label + ': 출생 시(0~23)를 선택해 주세요.');
      if (isNaN(p.minute) || p.minute < 0 || p.minute > 59) errors.push(label + ': 출생 분(0~59)을 선택해 주세요.');
    }
    if (p.regionId === 'CUSTOM') {
      if (isNaN(parseInt(p.manualOffset, 10)) || p.manualOffset < -720 || p.manualOffset > 840) errors.push(label + ': 표준시(분)를 -720~840 사이로 입력해 주세요.');
      if (isNaN(parseFloat(p.manualLon)) || p.manualLon < -180 || p.manualLon > 180) errors.push(label + ': 경도를 -180~180 사이로 입력해 주세요.');
    }
    return { ok: errors.length === 0, errors: errors, person: p };
  }

  /* ---------- 관계 표 ---------- */
  function branchRelation(a, b) {
    var T = SA._internal;
    var out = [];
    function inTable(table, nameKey) {
      table.forEach(function (x) {
        if ((x.pair[0] === a && x.pair[1] === b) || (x.pair[1] === a && x.pair[0] === b)) {
          out.push({ type: nameKey, name: x.name, to: x.to || null });
        }
      });
    }
    inTable(T.YUKHAP, '육합');
    inTable(T.CHUNG, '충');
    inTable(T.HYEONG_PAIRS, '형');
    inTable(T.PA, '파');
    inTable(T.HAE, '해');
    if (a === b && T.JAHYEONG.indexOf(a) >= 0) out.push({ type: '형', name: '자형(自刑)', to: null });
    if (a === b) out.push({ type: '비화', name: MR.BRANCHES[a].ko + ' ' + MR.BRANCHES[a].ko + ' 같은 지지', to: null });
    /* 반합: 왕지를 포함한 두 지지 */
    T.SAMHAP.forEach(function (g) {
      if (g.members.indexOf(a) < 0 || g.members.indexOf(b) < 0) return;
      var wangBranch = g.members[g.wang];
      if (a === wangBranch || b === wangBranch) out.push({ type: '반합', name: '반합 ' + g.name, to: g.to });
    });
    return out;
  }

  function stemRelation(sa, sb) {
    var T = SA._internal;
    var key = Math.min(sa, sb) + '-' + Math.max(sa, sb);
    var hap = T.STEM_HAP[key];
    if (hap) return { type: '합', name: MR.STEMS[sa].ko + MR.STEMS[sb].ko + '합', to: hap.to };
    var ea = MR.STEMS[sa].el, eb = MR.STEMS[sb].el;
    if (ea === eb) return { type: '비화', name: '같은 ' + ea + ' 오행', to: null };
    if (GEN[ea] === eb) return { type: '생', name: MR.STEMS[sa].ko + '생' + MR.STEMS[sb].ko, to: eb, dir: 'A→B' };
    if (GEN[eb] === ea) return { type: '생', name: MR.STEMS[sb].ko + '생' + MR.STEMS[sa].ko, to: ea, dir: 'B→A' };
    if (CTL[ea] === eb) return { type: '극', name: MR.STEMS[sa].ko + '극' + MR.STEMS[sb].ko, to: eb, dir: 'A→B' };
    if (CTL[eb] === ea) return { type: '극', name: MR.STEMS[sb].ko + '극' + MR.STEMS[sa].ko, to: ea, dir: 'B→A' };
    return { type: '무관', name: '뚜렷한 관계 없음', to: null };
  }

  /* ---------- 요약 ---------- */
  function chartSummary(result, analysis, label) {
    var dayGod = analysis.strength.groups;
    var top = GROUP_KEY.slice().sort(function (a, b) {
      return (dayGod[{ 비겁: 'biGyeop', 인성: 'inSeong', 식상: 'sikSang', 재성: 'jaeSeong', 관성: 'gwanSeong' }[b]].ratio) -
        (dayGod[{ 비겁: 'biGyeop', 인성: 'inSeong', 식상: 'sikSang', 재성: 'jaeSeong', 관성: 'gwanSeong' }[a]].ratio);
    })[0];
    return {
      label: label,
      name: result.input.name || '',
      gender: result.input.gender,
      solar: result.solar.year + '-' + pad2(result.solar.month) + '-' + pad2(result.solar.day),
      unknownTime: !!result.input.unknownTime,
      pillars: {
        year: result.pillars.year.ko, month: result.pillars.month.ko,
        day: result.pillars.day.ko, hour: result.pillars.hour ? result.pillars.hour.ko : null
      },
      dayKo: analysis.dayKo, dayHanja: analysis.dayHanja, dayElement: analysis.dayElement,
      strength: analysis.strength.verdict,
      gyeok: analysis.gyeokguk.name,
      topGroup: top,
      topGroupRatio: n1(dayGod[{ 비겁: 'biGyeop', 인성: 'inSeong', 식상: 'sikSang', 재성: 'jaeSeong', 관성: 'gwanSeong' }[top]].ratio),
      elementRatio: analysis.elementPower.reduce(function (o, e) { o[e.element] = e.ratio; return o; }, {})
    };
  }

  /* ---------- 항목 생성 ---------- */
  function dayStemItem(a, b) {
    var sa = a.analysis.dayStem, sb = b.analysis.dayStem;
    var rel = stemRelation(sa, sb);
    var koA = MR.STEMS[sa].ko, koB = MR.STEMS[sb].ko;
    var elA = MR.STEMS[sa].el, elB = MR.STEMS[sb].el;
    var dirOwner = rel.dir === 'B→A' ? 'B' : 'A';
    var dirText = rel.dir === 'B→A'
      ? 'B의 일간 ' + koB + '(' + elB + ')' + jI(elB) + ' A의 일간 ' + koA + '(' + elA + ')'
      : 'A의 일간 ' + koA + '(' + elA + ')' + jI(elA) + ' B의 일간 ' + koB + '(' + elB + ')';
    var text, counter, strength = '보통';
    if (rel.type === '합') {
      text = '일간이 ' + rel.name + '을 이룹니다. 두 사람의 기운이 묶여 관계가 빠르게 가까워지기 쉽다고 봅니다.';
      counter = '합이 化(화)하지 않으면 서로의 방식을 고집하는 지점이 남습니다. 합이 곧 좋은 관계를 뜻하지는 않습니다.';
      strength = '높음';
    } else if (rel.type === '생') {
      text = dirText + '를 生합니다. ' + dirOwner + '가 먼저 베풀고 다른 쪽이 받는 구조로 읽습니다.';
      counter = '베푸는 쪽의 소모가 쌓이면 관계가 기울 수 있습니다. 받는 쪽이 먼저 물어보는 대화가 필요합니다.';
    } else if (rel.type === '극') {
      text = dirText + '를 克합니다. ' + dirOwner + '가 주도권을 쥐고 다른 쪽은 눌린 느낌을 받기 쉬운 구조로 읽습니다.';
      counter = '극은 제어와 긴장을 뜻할 뿐, 관계의 좋고 나쁨을 뜻하지 않습니다. 역할을 번갈아 보는 연습이 도움이 됩니다.';
    } else if (rel.type === '비화') {
      text = '두 사람의 일간이 같은 ' + elA + ' 오행입니다. 이해가 빠르고 말이 통하지만, 같은 약점도 함께 겹칩니다.';
      counter = '같은 오행끼리는 서로의 부족을 채워 주지 못합니다. 다른 사람의 도움이 필요할 수 있습니다.';
    } else {
      text = '일간 사이에 뚜렷한 합·생·극이 없습니다. 관계의 방향이 상황과 선택에 따라 달라지는 구조입니다.';
      counter = '관계가 없다는 것은 무관심이 아니라, 스스로 정해야 할 여지가 크다는 뜻으로도 읽습니다.';
      strength = '낮음';
    }
    return {
      title: '일간 관계',
      basis: 'A 일간 ' + MR.STEMS[sa].hanja + ' ' + MR.STEMS[sa].ko + '(' + MR.STEMS[sa].el + ') · B 일간 ' + MR.STEMS[sb].hanja + ' ' + MR.STEMS[sb].ko + '(' + MR.STEMS[sb].el + ')',
      text: text, counter: counter, strength: strength, relation: rel,
      tenGodOfA: MR.tenGod(sa, sb), tenGodOfB: MR.tenGod(sb, sa)
    };
  }

  function dayBranchItem(a, b) {
    var ba = a.analysis.pillars[2].branch, bb = b.analysis.pillars[2].branch;
    var rels = branchRelation(ba, bb);
    var strength = rels.some(function (r) { return r.type === '충' || r.type === '합'; }) ? '높음'
      : rels.length ? '보통' : '낮음';
    var text = rels.length
      ? '일지(배우자궁·생활 자리)에서 ' + rels.map(function (r) { return r.name; }).join(', ') + '의 관계가 있습니다. 가까운 거리에서의 생활 리듬과 갈등 방식에 영향을 주는 자리로 읽습니다.'
      : '일지 사이에 합·충·형·파·해가 없습니다. 생활 리듬이 서로 부딪히는 지점이 적은 대신, 관계를 만들어 가는 몫이 사람에게 남습니다.';
    var counter = '일지 관계는 두 사람이 실제로 함께 사는 방식까지 정해 주지 않습니다. 생활 규칙을 어떻게 합의하느냐가 더 큰 변수입니다.';
    return {
      title: '일지 관계',
      basis: 'A 일지 ' + MR.BRANCHES[ba].hanja + ' ' + MR.BRANCHES[ba].ko + ' · B 일지 ' + MR.BRANCHES[bb].hanja + ' ' + MR.BRANCHES[bb].ko,
      text: text, counter: counter, strength: strength, relations: rels
    };
  }

  function hourBranchItem(a, b) {
    var ha = a.result.pillars.hour, hb = b.result.pillars.hour;
    if (!ha || !hb) {
      return {
        title: '시지 관계',
        basis: 'A ' + (ha ? '시주 있음' : '출생시간 모름') + ' · B ' + (hb ? '시주 있음' : '출생시간 모름'),
        text: '한쪽 또는 양쪽의 출생시간을 몰라 시지 비교를 하지 않았습니다. 시지는 관계의 안쪽 자리로 보는 학파도 있어, 이 항목은 비워 두는 것이 정확합니다.',
        counter: '', strength: '낮음', skipped: true, relations: []
      };
    }
    var rels = branchRelation(ha.branch, hb.branch);
    return {
      title: '시지 관계',
      basis: 'A 시지 ' + MR.BRANCHES[ha.branch].hanja + ' ' + MR.BRANCHES[ha.branch].ko + ' · B 시지 ' + MR.BRANCHES[hb.branch].hanja + ' ' + MR.BRANCHES[hb.branch].ko,
      text: rels.length ? '시지에서 ' + rels.map(function (r) { return r.name; }).join(', ') + '의 관계가 있습니다.' : '시지 사이에 뚜렷한 합·충 관계가 없습니다.',
      counter: '시지는 출생시간 정확도에 따라 달라지므로 다른 항목보다 근거 강도를 낮게 봅니다.',
      strength: '낮음', relations: rels
    };
  }

  function elementsItem(a, b) {
    var ra = a.analysis.elementPower.reduce(function (o, e) { o[e.element] = e.ratio; return o; }, {});
    var rb = b.analysis.elementPower.reduce(function (o, e) { o[e.element] = e.ratio; return o; }, {});
    var combined = {};
    ELS.forEach(function (el) { combined[el] = n1((ra[el] + rb[el]) / 2); });
    var complement = ELS.filter(function (el) {
      return (ra[el] < 8 && rb[el] >= 15) || (rb[el] < 8 && ra[el] >= 15);
    });
    var excess = ELS.filter(function (el) { return combined[el] >= 35; });
    var missing = ELS.filter(function (el) { return combined[el] < 5; });
    var lines = [];
    complement.forEach(function (el) {
      var from = ra[el] >= 15 ? 'A' : 'B';
      var to = ra[el] >= 15 ? 'B' : 'A';
      lines.push(from + '의 ' + HANJA[el] + '(' + el + ') ' + p1(ra[el] >= 15 ? ra[el] : rb[el]) + '이 ' + to + '의 부족(' + p1(ra[el] >= 15 ? rb[el] : ra[el]) + ')을 채우는 구조');
    });
    excess.forEach(function (el) {
      lines.push('두 사람을 합치면 ' + HANJA[el] + '(' + el + ')이 ' + p1(combined[el]) + '로 편중 — 같은 기운이 겹쳐 그 성향이 과해질 수 있음');
    });
    missing.forEach(function (el) {
      lines.push('두 사람 모두 ' + HANJA[el] + '(' + el + ')이 ' + p1(combined[el]) + '로 거의 없음 — 이 기운은 관계 밖에서 채워야 함');
    });
    if (!lines.length) lines.push('두 사람의 오행 분포가 크게 치우치지 않아, 서로의 부족을 뚜렷하게 채우거나 겹치는 관계는 아닙니다.');
    var strength = (complement.length || excess.length) ? (excess.length ? '높음' : '보통') : '낮음';
    return {
      title: '오행 상호 보완 · 편중',
      basis: 'A ' + ELS.map(function (e) { return e + ' ' + p1(ra[e]); }).join(' · ') + ' / B ' + ELS.map(function (e) { return e + ' ' + p1(rb[e]); }).join(' · '),
      text: lines.join(' '),
      counter: '오행의 보완은 두 사람의 실제 역할 분담과 다를 수 있습니다. 부족한 오행을 상대가 채워 준다고 단정하지 않습니다.',
      strength: strength,
      detail: { a: ra, b: rb, combined: combined, complement: complement, excess: excess, missing: missing }
    };
  }

  function tenGodItem(a, b) {
    var sa = a.analysis.dayStem, sb = b.analysis.dayStem;
    var toA = MR.tenGod(sa, sb);  /* A가 B를 보는 십성 */
    var toB = MR.tenGod(sb, sa);
    var ga = a.analysis.strength.groups, gb = b.analysis.strength.groups;
    var keyMap = { 비겁: 'biGyeop', 인성: 'inSeong', 식상: 'sikSang', 재성: 'jaeSeong', 관성: 'gwanSeong' };
    var diffs = GROUP_KEY.map(function (g) {
      return { group: g, a: n1(ga[keyMap[g]].ratio), b: n1(gb[keyMap[g]].ratio), diff: n1(Math.abs(ga[keyMap[g]].ratio - gb[keyMap[g]].ratio)) };
    }).sort(function (x, y) { return y.diff - x.diff; });
    var big = diffs.filter(function (d) { return d.diff >= 12; }).slice(0, 3);
    var lines = [
      'A는 B를 ' + toA + jRo(toA) + ', B는 A를 ' + toB + jRo(toB) + ' 봅니다.'
    ];
    big.forEach(function (d) {
      lines.push(d.group + ' 세력 A ' + p1(d.a) + ' · B ' + p1(d.b) + ' — 차이 ' + p1(d.diff) + '로 ' + d.group + '을 쓰는 방식이 다름');
    });
    if (!big.length) lines.push('십성 세력 차이가 크지 않아, 같은 방식으로 일을 처리하는 편입니다.');
    var strength = big.length >= 2 ? '높음' : big.length ? '보통' : '낮음';
    return {
      title: '십성 관계',
      basis: '십성 세력 차이 상위: ' + diffs.slice(0, 3).map(function (d) { return d.group + ' ' + p1(d.diff); }).join(' · '),
      text: lines.join(' '),
      counter: '상대를 어떤 십성으로 보는지는 관계의 초기 인상에 가깝습니다. 오래된 관계에서는 실제 역할이 더 크게 작용합니다.',
      strength: strength, toA: toA, toB: toB, diffs: diffs
    };
  }

  var GROUP_TRAIT = {
    비겁: '자기 힘을 먼저 세우고 밀어붙이는 성향',
    식상: '생각과 재능을 밖으로 표현하고 산출하는 성향',
    재성: '현실의 숫자와 성과를 보고 움직이는 성향',
    관성: '역할과 절차를 지키며 책임을 지는 성향',
    인성: '배우고 정리하며 기반을 채우는 성향'
  };

  function personalityItem(a, b) {
    var ga = a.comparison.topGroup, gb = b.comparison.topGroup;
    var text = '전통 해석으로 A는 ' + ga + '이 ' + p1(a.comparison.topGroupRatio) + '로 강해 ' + GROUP_TRAIT[ga] +
      '이고, B는 ' + gb + '이 ' + p1(b.comparison.topGroupRatio) + '로 강해 ' + GROUP_TRAIT[gb] + '입니다. ';
    text += ga === gb
      ? '같은 성향이 겹쳐 서로를 이해하기는 쉽지만, 같은 약점도 같은 방식으로 드러납니다.'
      : '두 사람이 세상을 다루는 기본 방식이 달라, 상대의 반응이 예측되지 않는 순간이 생깁니다.';
    return {
      title: '성향 차이 (전통 해석)',
      basis: 'A 최강 십성 ' + ga + ' ' + p1(a.comparison.topGroupRatio) + ' · B 최강 십성 ' + gb + ' ' + p1(b.comparison.topGroupRatio),
      text: text,
      counter: '십성 하나로 사람의 성향 전체를 설명할 수 없습니다. 같은 십성이어도 격국·신강신약·생활 환경에 따라 다르게 나타납니다.',
      strength: ga === gb ? '보통' : '높음'
    };
  }

  var GROUP_STYLE = {
    비겁: { talk: '결론부터 직설적으로 말하는 편', need: '맞서는 말보다 역할을 나누는 합의' },
    식상: { talk: '감정과 생각을 말로 바로 표현하는 편', need: '말이 앞설 때 한 번 멈추는 신호' },
    재성: { talk: '실무와 결과 중심으로 말하는 편', need: '감정 이야기에도 시간을 배정하기' },
    관성: { talk: '절차와 약속을 확인하며 말하는 편', need: '규칙 밖의 여유를 허용하기' },
    인성: { talk: '정리한 뒤에 말하는 편', need: '침묵을 거절로 오해하지 않기' }
  };

  function communicationItem(a, b) {
    var ga = a.comparison.topGroup, gb = b.comparison.topGroup;
    var sa = GROUP_STYLE[ga], sb = GROUP_STYLE[gb];
    var text = 'A는 ' + ga + '이 강해 ' + sa.talk + '이고, B는 ' + gb + '이 강해 ' + sb.talk + '입니다. ' +
      (ga === gb ? '말의 방식이 비슷해 통하는 대신, 같은 방식으로 부딪히면 물러설 사람이 없습니다.' : '말의 속도와 순서가 달라, 서로의 방식이 무례하게 느껴질 수 있습니다.');
    return {
      title: '의사소통 방식',
      basis: 'A 최강 십성 ' + ga + ' ' + p1(a.comparison.topGroupRatio) + ' · B 최강 십성 ' + gb + ' ' + p1(b.comparison.topGroupRatio),
      text: text,
      advice: '중요한 이야기는 (1) 사실 (2) 내 감정 (3) 부탁할 것 순서로 나누어 말해 보세요. A에게는 ' + sa.need + ', B에게는 ' + sb.need + bI(sb.need) + ' 필요합니다.',
      counter: '십성 하나로 말투를 단정할 수는 없습니다. 실제 대화 기록을 몇 번 나눠 보면 더 정확합니다.',
      strength: ga === gb ? '보통' : '높음'
    };
  }

  function conflictItem(stem, branch, elements, a, b) {
    var points = [];
    if (stem.relation.type === '극') points.push({ text: '일간의 극 — 주도권과 결정 방식에서 부딪히기 쉬움', strength: '높음' });
    var dayRel = branch.relations || [];
    if (dayRel.some(function (r) { return r.type === '충'; })) points.push({ text: '일지의 충 — 생활 리듬·가까운 거리에서 마찰이 생기기 쉬움', strength: '높음' });
    if (dayRel.some(function (r) { return r.type === '형'; })) points.push({ text: '일지의 형 — 말과 절차에서 서로를 답답하게 만드는 지점', strength: '보통' });
    if (dayRel.some(function (r) { return r.type === '파' || r.type === '해'; })) points.push({ text: '일지의 파·해 — 약속이 어긋나거나 서운함이 쌓이기 쉬운 지점', strength: '보통' });
    var elem = elements.detail;
    if (elem.excess.length) points.push({ text: '오행 편중(' + elem.excess.map(function (e) { return HANJA[e]; }).join('·') + ') — 같은 기운이 겹쳐 고집이 세질 수 있음', strength: '보통' });
    if (a.comparison.topGroup === b.comparison.topGroup && a.comparison.topGroupRatio >= 30 && b.comparison.topGroupRatio >= 30) {
      points.push({ text: '최강 십성이 같음(' + a.comparison.topGroup + ') — 장점이 같고 약점도 같아, 위기 때 같은 방식으로 무너질 수 있음', strength: '보통' });
    }
    if (!points.length) points.push({ text: '구조적으로 뚜렷한 충돌점이 적습니다. 갈등은 구조보다 생활 조건에서 생길 가능성이 큽니다.', strength: '낮음' });
    return {
      title: '갈등 가능성',
      basis: stem.basis + ' / ' + branch.basis,
      points: points,
      text: points.map(function (p) { return p.text; }).join(' '),
      counter: '구조의 충돌은 갈등이 생길 수 있는 지점을 뜻할 뿐, 관계의 결말을 뜻하지 않습니다. 갈등을 다루는 방식이 더 큰 변수입니다.',
      strength: points.some(function (p) { return p.strength === '높음'; }) ? '높음' : points[0].strength
    };
  }

  function strategyItem(a, b, stem, branch, elements) {
    var items = [];
    if ((branch.relations || []).some(function (r) { return r.type === '충'; })) {
      items.push('생활 시간과 공간의 경계를 먼저 합의하기 — 언제 혼자 있고 언제 함께할지 정해 두기');
    }
    if (stem.relation.type === '생') {
      items.push('베푸는 쪽의 소모를 주기적으로 확인하기 — 받는 쪽이 먼저 물어보는 대화');
    }
    if (stem.relation.type === '극') {
      items.push('주도권을 번갈아 갖는 규칙 만들기 — 한 사람이 계속 정하지 않도록');
    }
    if (stem.relation.type === '합' || stem.relation.type === '비화') {
      items.push('가까운 사이일수록 서로의 영역을 따로 남겨 두기');
    }
    if (elements.detail.complement.length) {
      items.push('상대가 채워 주는 부분을 당연하게 여기지 않기 — 고마움을 말로 확인하기');
    }
    if (elements.detail.excess.length) {
      items.push('같은 기운이 겹치는 부분은 외부의 다른 관점(친구·전문가)을 빌려 균형 맞추기');
    }
    items.push('갈등이 생기면 사실·감정·부탁을 나누어 말하고, 결론은 다음 날 다시 확인하기');
    var seen = {}, out = [];
    items.forEach(function (x) { if (!seen[x]) { seen[x] = 1; out.push(x); } });
    var top = out.slice(0, 5);
    return {
      title: '관계 개선 전략',
      basis: '일간 ' + stem.relation.name + ' · 일지 ' + ((branch.relations || []).map(function (r) { return r.name; }).join(', ') || '특이 관계 없음') + ' · 오행 보완 ' + (elements.detail.complement.length || 0) + '개',
      text: '두 사람의 구조에서 나온 제안 ' + top.length + '가지입니다. 관계의 결말을 정하는 처방이 아니라, 시도해 볼 수 있는 행동입니다.',
      items: top,
      counter: '전략은 구조에서 나온 제안일 뿐, 두 사람이 실제로 시도했을 때 효과가 다른 경우가 많습니다.',
      strength: '보통'
    };
  }

  /* ---------- 쉬운 말 요약 (EASY LAYER) ---------- */
  var EASY_TITLE = {
    dayStem: '첫인상에서 끌리는 힘',
    dayBranch: '가까이서 생활할 때',
    hourBranch: '속마음 자리',
    elements: '서로 채워 주는 기운',
    tenGods: '서로를 보는 눈',
    personality: '성격 차이',
    communication: '말하는 방식',
    conflict: '부딪히는 지점',
    strategy: '관계를 좋게 하는 방법'
  };

  function attachEasy(res) {
    var E = global.NOAH && global.NOAH.SajuEasy;
    var c = res.cards || {};
    function elNoun(el) {
      var x = E && E.elementEasy ? E.elementEasy(el) : null;
      return x ? x.noun : el;
    }
    function set(k, text) {
      if (c[k] && text) { c[k].easyTitle = EASY_TITLE[k]; c[k].easy = text; }
    }

    var st = c.dayStem && c.dayStem.relation ? c.dayStem.relation.type : '';
    set('dayStem', {
      '합': '첫인상부터 서로 끌리는 힘이 있어요. 빨리 가까워지는 대신, 서로 방식을 고집하는 지점이 남아요.',
      '생': '한쪽이 먼저 챙겨 주고 다른 쪽이 받는 구조예요. 베푸는 쪽이 지치지 않게 중간에 확인해 주세요.',
      '극': '주도권을 잡으려는 힘이 부딪혀요. 역할을 번갈아 맡으면 훨씬 편해져요.',
      '비화': '비슷한 사람끼리 만난 조합이에요. 이해가 빠른 대신 같은 약점이 같이 나와요.',
      '무관': '첫인상에 큰 끌림이나 거부감은 없어요. 관계의 방향은 두 사람이 정하기 나름이에요.'
    }[st] || '두 사람의 관계는 두 사람이 만드는 거예요.');

    var br = (c.dayBranch && c.dayBranch.relations) || [];
    var btypes = br.map(function (x) { return x.type; });
    set('dayBranch', btypes.indexOf('충') >= 0
      ? '생활 리듬이 정면으로 부딪히는 자리예요. 시간·공간 규칙을 먼저 정하면 훨씬 편해요.'
      : btypes.indexOf('형') >= 0
        ? '말과 절차에서 서로 답답하게 만드는 자리예요. 말투를 한 번 더 다듬으면 좋아요.'
        : (btypes.indexOf('파') >= 0 || btypes.indexOf('해') >= 0)
          ? '약속이 어긋나거나 서운함이 쌓이기 쉬운 자리예요. 구두 약속은 글로 남기세요.'
          : (btypes.indexOf('육합') >= 0 || btypes.indexOf('반합') >= 0 || btypes.indexOf('합') >= 0)
            ? '가까이서 묶이는 힘이 있어요. 함께 있는 시간이 편한 조합이에요.'
            : btypes.indexOf('비화') >= 0
              ? '생활 리듬이 비슷해요. 따로 정할 것만 정하면 편해요.'
              : '생활 리듬에서 크게 부딪히는 지점은 적어요.');

    var hb = c.hourBranch || {};
    set('hourBranch', hb.skipped
      ? '한쪽이나 양쪽의 출생시간을 몰라 비교하지 않았어요.'
      : ((hb.relations && hb.relations.length)
        ? '속마음 자리에서 ' + hb.relations.map(function (r) { return r.type; }).join(', ') + ' 관계가 있어요. 말하지 않은 기대가 쌓일 수 있어요.'
        : '속마음 자리에서는 크게 부딪히는 지점이 없어요.'));

    var el = c.elements && c.elements.detail ? c.elements.detail : null;
    var elTexts = [];
    if (el) {
      (el.complement || []).forEach(function (x) {
        var ra = el.a[x], rb = el.b[x];
        elTexts.push((ra >= 15 ? 'A의 ' : 'B의 ') + elNoun(x) + ' 기운이 상대의 부족을 채워 줘요.');
      });
      (el.excess || []).forEach(function (x) {
        elTexts.push('두 사람을 합치면 ' + elNoun(x) + ' 기운이 ' + p1(el.combined[x]) + '로 겹쳐요. 같이 있으면 그 성향이 더 세져요.');
      });
      (el.missing || []).forEach(function (x) {
        elTexts.push('두 사람 모두 ' + elNoun(x) + ' 기운이 거의 없어요. 이건 관계 밖에서 채워야 해요.');
      });
    }
    set('elements', elTexts.length ? elTexts.join(' ') : '서로 크게 채우거나 겹치는 기운은 없어요. 오히려 담백한 조합이에요.');

    var tg = c.tenGods || {};
    var gA = E ? E.godEasy(tg.toA) : tg.toA;
    var gB = E ? E.godEasy(tg.toB) : tg.toB;
    var diffLine = '';
    if (tg.diffs && tg.diffs.length && tg.diffs[0].diff >= 12) {
      diffLine = ' 특히 ' + tg.diffs[0].group + '을 쓰는 방식이 많이 달라요.';
    }
    set('tenGods', 'A는 B를 「' + gA + '」으로, B는 A를 「' + gB + '」으로 느껴요.' + diffLine);

    var pA = (E && E.groupEasy(res.a.topGroup)) || res.a.topGroup;
    var pB = (E && E.groupEasy(res.b.topGroup)) || res.b.topGroup;
    set('personality', res.a.topGroup === res.b.topGroup
      ? '두 사람 모두 ' + pA + ' 쪽이 강해요. 취향이 비슷해 편한 대신, 약점도 같이 나와요.'
      : 'A는 ' + pA + ' 쪽, B는 ' + pB + ' 쪽이 강해요. 서로 없는 걸 채워 주는 조합이에요.');

    var broad = {
      비겁: '결론부터 직설적으로 말하는 편', 식상: '감정과 생각을 말로 바로 꺼내는 편',
      재성: '실무와 결과 중심으로 말하는 편', 관성: '절차와 약속을 확인하며 말하는 편',
      인성: '정리한 뒤에 말하는 편'
    };
    set('communication', 'A는 ' + (broad[res.a.topGroup] || '자기 방식대로 말하는 편') + ', B는 ' +
      (broad[res.b.topGroup] || '자기 방식대로 말하는 편') + '이에요. ' +
      (res.a.topGroup === res.b.topGroup ? '말의 방식이 비슷해 통하는 대신, 같이 부딪히면 물러설 사람이 없어요.' : '말의 속도와 순서가 달라서, 서로의 방식이 무례하게 느껴질 수 있어요.'));

    var pts = (c.conflict && c.conflict.points) || [];
    var plainPts = pts.map(function (p) {
      var t = p.text;
      if (t.indexOf('일간의 극') >= 0) return '결정 방식과 주도권에서 부딪혀요.';
      if (t.indexOf('일지의 충') >= 0) return '생활 리듬과 가까운 거리에서 마찰이 생겨요.';
      if (t.indexOf('일지의 형') >= 0) return '말과 절차에서 서로 답답하게 만들어요.';
      if (t.indexOf('파·해') >= 0) return '약속이 어긋나고 서운함이 쌓여요.';
      if (t.indexOf('오행 편중') >= 0) return '같은 기운이 겹쳐서 고집이 세져요.';
      if (t.indexOf('최강 십성이 같음') >= 0) return '약점도 닮아서, 위기에 같은 방식으로 흔들려요.';
      return '구조적인 충돌은 적어요. 갈등은 생활 조건에서 생기기 쉬워요.';
    });
    set('conflict', plainPts.join(' '));

    var stg = (c.strategy && c.strategy.items) || [];
    set('strategy', stg.length ? '이 중에 하나만 해 보세요. ' + stg.slice(0, 2).join(' ') : '');
    return res;
  }

  /* ================================================================
   * v1.1 — 100점 환산 (궁합 점수 아님, 구조를 100점 척도로 옮긴 표시)
   * ----------------------------------------------------------------
   * 새 명리 규칙은 없다. 이미 계산한 9항목의 관계 성질을 미리 정한 표로
   * 0~100 사이 숫자로 옮긴 뒤, 숫자가 매겨진 항목의 평균을 총점으로 쓴다.
   *   · 맞물리는 관계(합·생·보완) = 높게
   *   · 뚜렷한 관계 없음(담백함)     = 가운데
   *   · 부딪히는 관계(충·형·파·해·극) = 낮게
   * 성향·의사소통·개선 전략은 사람이 읽는 해석 항목이라 점수를 매기지 않는다
   * (점수 대신 '해석 항목'으로 표시). 관계의 성공 확률이나 지속 가능성이 아니다.
   * ================================================================ */
  var SCORE_RULES = {
    dayStem: { '합': 88, '생': 80, '비화': 66, '무관': 60, '극': 46 },
    branchBase: 68, hourBase: 68, elemBase: 60,
    branch: { hap: 12, bi: 3, chung: -22, hyeong: -12, paehae: -8 },
    hour: { hap: 8, bi: 2, chung: -16, hyeong: -8, paehae: -5 },
    elem: { complement: 14, excess: -10, missing: -6, maxComplement: 2 },
    tenGod: { base: 62, same: 10, diff: -4 },
    conflict: { base: 92, high: -30, mid: -14 }
  };
  var HAP_TYPES = ['육합', '반합', '삼합', '방합', '가합'];
  var SCORE_LABELS = {
    dayStem: '일간 관계', dayBranch: '일지 관계', hourBranch: '시지 관계',
    elements: '오행 보완 · 편중', tenGods: '십성 관계', conflict: '갈등 가능성',
    personality: '성향 차이', communication: '의사소통 방식', strategy: '관계 개선 전략'
  };
  var SCORE_ORDER = ['dayStem', 'dayBranch', 'hourBranch', 'elements', 'tenGods', 'personality', 'communication', 'conflict', 'strategy'];

  function clampScore(v) { return Math.max(5, Math.min(100, Math.round(v))); }

  function branchDelta(rels, d) {
    var s = 0;
    (rels || []).forEach(function (r) {
      if (HAP_TYPES.indexOf(r.type) >= 0) s += d.hap;
      else if (r.type === '비화') s += d.bi;
      else if (r.type === '충') s += d.chung;
      else if (r.type === '형') s += d.hyeong;
      else if (r.type === '파' || r.type === '해') s += d.paehae;
    });
    return s;
  }

  function compatScore(cards) {
    var R = SCORE_RULES;
    var raw = {};
    var reason = {};

    /* 1. 일간 관계 */
    var st = cards.dayStem && cards.dayStem.relation ? cards.dayStem.relation.type : '무관';
    raw.dayStem = (R.dayStem[st] != null ? R.dayStem[st] : 60);
    reason.dayStem = '일간 ' + st + ' 관계';

    /* 2. 일지 관계 */
    var br = cards.dayBranch && cards.dayBranch.relations || [];
    raw.dayBranch = R.branchBase + branchDelta(br, R.branch);
    reason.dayBranch = '일지 ' + (br.map(function (r) { return r.type; }).join('·') || '특이 관계 없음');

    /* 3. 시지 관계 — 출생시간을 모르면 점수를 매기지 않고 총점에서도 뺀다 */
    var hb = cards.hourBranch || {};
    if (hb.skipped) {
      raw.hourBranch = null;
      reason.hourBranch = '출생시간 모름 — 비교 안 함';
    } else {
      raw.hourBranch = R.hourBase + branchDelta(hb.relations || [], R.hour);
      reason.hourBranch = '시지 ' + ((hb.relations || []).length ? hb.relations.map(function (r) { return r.type; }).join('·') : '특이 관계 없음');
    }

    /* 4. 오행 상호 보완·편중 */
    var el = cards.elements && cards.elements.detail ? cards.elements.detail : null;
    if (el) {
      var comp = Math.min((el.complement || []).length, R.elem.maxComplement);
      raw.elements = R.elemBase + comp * R.elem.complement +
        (el.excess || []).length * R.elem.excess + (el.missing || []).length * R.elem.missing;
      reason.elements = '보완 ' + (el.complement || []).length + ' · 편중 ' + (el.excess || []).length + ' · 공백 ' + (el.missing || []).length;
    } else { raw.elements = null; reason.elements = '계산 없음'; }

    /* 5. 십성 관계 — 세력 차이가 크면 쓰는 방식이 달라 설명이 필요하다 */
    var tg = cards.tenGods || {};
    var diffs = tg.diffs || [];
    var bigN = diffs.filter(function (d) { return d.diff >= 12; }).length;
    raw.tenGods = R.tenGod.base + (bigN ? bigN * R.tenGod.diff : R.tenGod.same);
    reason.tenGods = bigN ? '큰 차이 ' + bigN + '개' : '세력 분포 비슷함';

    /* 6~8. 사람이 읽는 해석 항목 — 점수를 만들지 않는다 */
    raw.personality = null;
    raw.communication = null;
    raw.strategy = null;
    reason.personality = '';
    reason.communication = '';
    reason.strategy = '';

    /* 9. 갈등 가능성 — 충돌점이 많을수록 낮게 */
    var pts = (cards.conflict && cards.conflict.points) || [];
    var hi = pts.filter(function (p) { return p.strength === '높음'; }).length;
    var mid = pts.filter(function (p) { return p.strength === '보통'; }).length;
    var lo = pts.filter(function (p) { return p.strength === '낮음'; }).length;
    raw.conflict = R.conflict.base + hi * R.conflict.high + mid * R.conflict.mid;
    var parts = [];
    if (hi) parts.push('높음 ' + hi);
    if (mid) parts.push('보통 ' + mid);
    if (lo) parts.push('낮음 ' + lo);
    reason.conflict = parts.length ? '충돌점 ' + parts.join(' · ') : '충돌점 없음';

    var items = SCORE_ORDER.map(function (k) {
      var card = cards[k] || {};
      var v = raw[k];
      return {
        key: k,
        title: SCORE_LABELS[k],
        easyTitle: card.easyTitle || SCORE_LABELS[k],
        score: v == null ? null : clampScore(v),
        reason: reason[k] || ''
      };
    });

    var scored = items.filter(function (x) { return x.score != null; });
    var sum = scored.reduce(function (s, x) { return s + x.score; }, 0);
    var total = scored.length ? Math.round(sum / scored.length) : null;

    var high = null, low = null;
    scored.forEach(function (x) {
      if (!high || x.score > high.score) high = x;
      if (!low || x.score < low.score) low = x;
    });

    return {
      total: total,
      items: items,
      scoredCount: scored.length,
      high: high ? { key: high.key, title: high.title, easyTitle: high.easyTitle, score: high.score } : null,
      low: low ? { key: low.key, title: low.title, easyTitle: low.easyTitle, score: low.score } : null,
      rule: '총점 = 숫자를 매긴 ' + scored.length + '개 항목의 평균(시지 비교 불가는 제외). 항목 점수는 이미 계산한 관계의 성질만 옮긴 값입니다 — 맞물림(합·생·보완)은 높게, 뚜렷한 관계 없음은 가운데, 부딪힘(충·형·파·해·극)은 낮게. 성향·의사소통·개선 전략은 해석 항목이라 점수를 매기지 않습니다.',
      note: '이 100점은 관계가 잘될 확률도, 오래 갈 가능성도, 우열도 아닙니다. 두 원국이 얼마나 맞물리고 부딪히는지를 100점 척도로 옮겨 본 표시이며, 같은 규칙을 다시 계산하면 항상 같은 값이 나옵니다.'
    };
  }

  /* ---------- 전체 ---------- */
  function analyze(inputA, inputB) {
    var va = validatePerson(inputA, 'A');
    var vb = validatePerson(inputB, 'B');
    var errors = [];
    if (!va.ok) va.errors.forEach(function (e) { errors.push(e); });
    if (!vb.ok) vb.errors.forEach(function (e) { errors.push(e); });
    if (errors.length) return { ok: false, errors: errors };

    var ra = MR.compute(va.person);
    if (!ra.ok) return { ok: false, errors: ra.errors.map(function (e) { return 'A 님: ' + e; }) };
    var rb = MR.compute(vb.person);
    if (!rb.ok) return { ok: false, errors: rb.errors.map(function (e) { return 'B 님: ' + e; }) };
    var aa = SA.analyze(ra);
    var ab = SA.analyze(rb);
    if (!aa || !ab) return { ok: false, errors: ['구조 분석을 계산하지 못했습니다.'] };

    var a = { input: va.person, result: ra, analysis: aa, person: va.person };
    var b = { input: vb.person, result: rb, analysis: ab, person: vb.person };
    a.comparison = { topGroup: null, topGroupRatio: 0 };
    b.comparison = { topGroup: null, topGroupRatio: 0 };
    var sumA = chartSummary(ra, aa, 'A');
    var sumB = chartSummary(rb, ab, 'B');
    a.comparison = { topGroup: sumA.topGroup, topGroupRatio: sumA.topGroupRatio };
    b.comparison = { topGroup: sumB.topGroup, topGroupRatio: sumB.topGroupRatio };

    var samePerson = va.person.year === vb.person.year && va.person.month === vb.person.month &&
      va.person.day === vb.person.day && va.person.calendar === vb.person.calendar &&
      va.person.leap === vb.person.leap &&
      ((va.person.unknownTime && vb.person.unknownTime) ||
        (!va.person.unknownTime && !vb.person.unknownTime && va.person.hour === vb.person.hour && va.person.minute === vb.person.minute));

    var stem = dayStemItem(a, b);
    var branch = dayBranchItem(a, b);
    var hour = hourBranchItem(a, b);
    var elements = elementsItem(a, b);
    var tenGods = tenGodItem(a, b);
    var personality = personalityItem(a, b);
    var comm = communicationItem(a, b);
    a.comparison.elements = elements;
    b.comparison.elements = elements;
    var conflict = conflictItem(stem, branch, elements, a, b);
    var strategy = strategyItem(a, b, stem, branch, elements);

    var resp = {
      ok: true,
      version: VERSION,
      a: sumA,
      b: sumB,
      /* v2.9 — 두 사람의 2027 월운·세운으로 「12달 관계 달력」을 그릴 때 다시 계산할 수 있도록 정규화한 입력을 남긴다. */
      inputs: { a: va.person, b: vb.person },
      samePerson: samePerson,
      cards: {
        dayStem: stem, dayBranch: branch, hourBranch: hour,
        elements: elements, tenGods: tenGods, personality: personality,
        communication: comm, conflict: conflict, strategy: strategy
      },
      relations: {
        dayStem: stem.relation,
        dayBranch: branch.relations,
        hourBranch: hour.relations
      },
      notes: [
        samePerson ? '같은 사람의 출생 정보를 양쪽에 입력했습니다. 자기 자신과의 관계는 이 기능의 원래 용도가 아니므로 참고용으로만 보세요.' : null,
        (ra.input.unknownTime || rb.input.unknownTime) ? '출생시간을 모르는 사람이 있어 시지 비교를 하지 않았습니다. 시지는 다른 항목보다 근거가 약합니다.' : null,
        va.person.gender === vb.person.gender ? '같은 성별의 조합입니다. 전통 해석의 성별 역할론(남편·아내 역할)은 적용하지 않고 구조만 비교했습니다.' : null,
        '궁합은 두 원국의 구조 비교이며, 관계의 좋고 나쁨이나 지속 여부를 단정하지 않습니다.'
      ].filter(Boolean),
      basis: {
        engine: 'NOAH COMPATIBILITY v' + VERSION + ' (PHASE 5)',
        rule: '두 사람을 각각 만세력·구조 분석으로 계산한 뒤 일간 합·생·극, 일지·시지 합충형파해, 오행·십성 세력을 비교',
        note: '궁합 점수는 v1.1의 100점 환산 한 곳뿐이고, 항목마다 근거 강도와 반대 해석을 함께 표시합니다. 관계의 우열이나 지속 여부를 매기지 않습니다.'
      },
      disclaimer: '사주명리학은 과학적으로 검증된 관계 진단 수단이 아닙니다. 이 결과는 두 원국의 구조 비교이며, 관계의 방향을 결정하지 않습니다.'
    };
    resp.score = compatScore(resp.cards);
    /* v2.5(없으면 v2.4) — 9개 항목의 「반대 가능성」을 두 사람의 값으로 갈라 쓴다. */
    var V24 = global.NOAH && (global.NOAH.SajuV25 || global.NOAH.SajuV24);
    if (V24 && V24.compatCounters) {
      try { V24.compatCounters(resp); } catch (e) { /* 기존 문장 유지 */ }
    }
    /* v2.7 — 9개 항목에 「이럴 땐 이렇게 말해 보세요」 실전 대화·상황 장면 한 줄. */
    var V27 = global.NOAH && global.NOAH.SajuV27;
    if (V27 && V27.compatScenes) {
      try { V27.compatScenes(resp); } catch (e) { /* 장면 문장을 못 붙이면 기존 결과 유지 */ }
    }
    return attachEasy(resp);
  }
  global.NOAH = global.NOAH || {};
  global.NOAH.SajuCompatibility = {
    VERSION: VERSION,
    analyze: analyze,
    scoreOf: function (cards) { return compatScore(cards || {}); },
    SCORE_RULES: SCORE_RULES,
    SCORE_ORDER: SCORE_ORDER,
    validatePerson: validatePerson,
    prepare: prepare,
    _internal: { branchRelation: branchRelation, stemRelation: stemRelation, chartSummary: chartSummary, personalityItem: personalityItem }
  };
})(typeof window !== 'undefined' ? window : globalThis);
