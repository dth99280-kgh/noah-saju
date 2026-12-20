/* NOAH SAJU — PHASE 4 인생 흐름 타임라인 · 오늘의 운세 엔진 v1.0
 * ------------------------------------------------------------------
 * PHASE 1 만세력(NOAH.Manseryeok)이 확정한 원국과 PHASE 2 구조 분석
 * (NOAH.SajuAnalysis)의 용신·기신 후보를 입력받아, 대운·세운·월운·일진을
 * '원국에 얹어' 읽는다. AI·네트워크를 쓰지 않는다(100% 오프라인·무료).
 *
 * 출력 원칙 (인계서 9·13항)
 *   · 특정 사건(성공·결혼·이혼·질병·사망·재산 증식 등)을 확정 예언하지 않는다.
 *   · 운세 점수·백분율·순위를 만들지 않는다. 화면의 %는 PHASE 2가 계산한
 *     오행·십성 '세력 비중'뿐이다.
 *   · 모든 판단은 '근거 → 해석 → 이 시기에 할 수 있는 점검' 순서로 제시하고,
 *     용신·기신 부합도는 학파에 따라 달라질 수 있음을 함께 밝힌다.
 *
 * 계산 기준
 *   · 대운: 만세력의 대운 목록(월주에서 순행/역행, 3일=1년)을 그대로 쓰고,
 *     시작 연도는 출생 연도 + 대운수 + 10 × 순번으로 근사한다(월 단위 기산은
 *     만세력 계산 근거에 표시된 값을 따른다).
 *   · 세운: 입춘 기준 연도 간지. 기준 연도부터 10년 뒤까지.
 *   · 월운: 기준 연도의 12절 월운(만세력 계산값).
 *   · 일진: 율리우스일 기반 60갑자(만세력과 동일 규칙).
 */
(function (global) {
  'use strict';

  var MR = global.NOAH && global.NOAH.Manseryeok;
  var SA = global.NOAH && global.NOAH.SajuAnalysis;
  var Lunar = global.NOAH && global.NOAH.Lunar;
  var SolarTerms = global.NOAH && global.NOAH.SolarTerms;
  if (!MR || !SA) throw new Error('SajuTimeline: Manseryeok·SajuAnalysis 모듈이 먼저 로드되어야 합니다.');

  var VERSION = '1.0.0';
  /* v2.5 — 부합도 고지문은 카드마다 반복하지 않고 화면에 한 번만 보여 준다(fit.note 제거). */
  var FIT_NOTE = '용신·기신은 학파와 관점(억부·조후·통관)에 따라 달라질 수 있습니다. 이 판정은 후보 비교이며 사건의 발생 여부를 뜻하지 않습니다.';
  var ELS = ['목', '화', '토', '금', '수'];
  var HANJA = { 목: '木', 화: '火', 토: '土', 금: '金', 수: '水' };
  var GOD_GROUP = {
    비견: '비겁', 겁재: '비겁', 식신: '식상', 상관: '식상',
    편재: '재성', 정재: '재성', 편관: '관성', 정관: '관성',
    편인: '인성', 정인: '인성'
  };
  var GROUP_ORDER = ['비겁', '식상', '재성', '관성', '인성'];
  var GROUP_TEXT = { 비겁: '자기 힘', 식상: '표현·산출', 재성: '재물·현실', 관성: '책임·역할', 인성: '배움·보호' };
  var GROUP_PLAIN = { 비겁: '내 힘으로 밀어붙이는 쪽', 식상: '만들어 내고 표현하는 쪽', 재성: '현실의 숫자를 다루는 쪽', 관성: '역할과 책임을 지는 쪽', 인성: '배우고 정리하는 쪽' };

  /* ---------- 유틸 ---------- */
  function n1(v) { return Math.round((v || 0) * 10) / 10; }
  function p1(v) { return n1(v).toFixed(1) + '%'; }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function uniq(arr) {
    var seen = {}, out = [];
    arr.forEach(function (x) { if (x && !seen[x]) { seen[x] = 1; out.push(x); } });
    return out;
  }
  function groupOf(god) { return GOD_GROUP[god] || null; }
  function todayParts() {
    var d = new Date();
    return { year: d.getFullYear(), month: d.getMonth() + 1, day: d.getDate() };
  }
  function checkDate(p) {
    if (!p || !p.year) return null;
    var y = parseInt(p.year, 10), m = parseInt(p.month, 10), d = parseInt(p.day, 10);
    if (!y || y < 1900 || y > 2050 || !m || m < 1 || m > 12 || !d || d < 1 || d > 31) return null;
    var code = Lunar.checkSolar(y, m, d);
    if (code) return null;
    return { year: y, month: m, day: d };
  }
  function dayGanzhiOf(p) {
    var jdn = Lunar.toJDN(p.year, p.month, p.day);
    var idx = ((jdn + 49) % 60 + 60) % 60;
    return { jdn: jdn, stem: idx % 10, branch: idx % 12, index: idx,
      ko: MR.STEMS[idx % 10].ko + MR.BRANCHES[idx % 12].ko,
      hanja: MR.STEMS[idx % 10].hanja + MR.BRANCHES[idx % 12].hanja };
  }

  /* ---------- 용신·기신 선호 지도 ---------- */
  /* 세 관점(억부·조후·통관)의 용신·희신·기신·구신·한신을 한 오행별로 모은다.
   * 관점이 엇갈리면(같은 오행이 용신이자 기신) conflict로 표시하고 숨기지 않는다. */
  function preferenceMap(analysis) {
    var map = {};
    var y = analysis && analysis.yongsin;
    if (!y) return map;
    var order = { '높음': 3, '보통': 2, '낮음': 1 };
    function add(el, key, label, strength) {
      if (!el) return;
      var o = map[el] || (map[el] = {
        element: el, hanja: HANJA[el], strength: null,
        yong: [], hee: [], gi: [], gu: [], han: []
      });
      if (o[key].indexOf(label) < 0) o[key].push(label);
      if (key === 'yong') {
        if (!o.strength || order[strength] > order[o.strength]) o.strength = strength;
      }
    }
    [['억부', y.eokbu], ['조후', y.johu], ['통관', y.tonggwan]].forEach(function (row) {
      var name = row[0], p = row[1];
      if (!p || !p.element) return;
      add(p.element, 'yong', name + ' 용신', p.strength);
      if (p.helpers) {
        add(p.helpers.hee.element, 'hee', name + ' 희신');
        add(p.helpers.gi.element, 'gi', name + ' 기신');
        add(p.helpers.gu.element, 'gu', name + ' 구신');
        (p.helpers.han || []).forEach(function (h) { add(h.element, 'han', name + ' 한신'); });
      }
    });
    Object.keys(map).forEach(function (el) {
      var o = map[el];
      o.conflict = o.yong.length > 0 && o.gi.length > 0;
      o.kind = o.conflict ? 'conflict'
        : o.yong.length ? 'favor'
          : (o.hee.length && !o.gi.length) ? 'subfavor'
            : o.gi.length ? 'against'
              : o.gu.length ? 'guard' : 'neutral';
    });
    return map;
  }

  function elementRole(map, el, label) {
    var o = map[el];
    var name = HANJA[el] + '(' + el + ')';
    if (!o) {
      return {
        part: label, element: el, hanja: HANJA[el], kind: 'neutral', tags: [],
        text: name + '은 세 관점의 용신·희신·기신에 뚜렷하게 걸리지 않는 기운입니다.'
      };
    }
    var tags = [];
    if (o.yong.length) tags.push(o.yong.join('·'));
    if (o.hee.length) tags.push(o.hee.join('·'));
    if (o.gi.length) tags.push(o.gi.join('·'));
    if (o.gu.length) tags.push(o.gu.join('·'));
    if (!tags.length && o.han.length) tags.push(o.han.join('·'));
    var kindText = {
      favor: '용신과 같은 오행', subfavor: '희신(보조)과 같은 오행', against: '기신과 같은 오행',
      guard: '구신과 같은 오행', conflict: '관점에 따라 용신과 기신이 엇갈리는 오행', neutral: '중립'
    }[o.kind];
    return {
      part: label, element: el, hanja: HANJA[el], kind: o.kind,
      tags: tags, strength: o.strength, conflict: !!o.conflict,
      text: name + ' — ' + kindText + (tags.length ? ' (' + tags.join(', ') + ')' : '')
    };
  }

  function fitOf(analysis, stemEl, branchEl, ctx) {
    var map = preferenceMap(analysis);
    var parts = [
      elementRole(map, stemEl, '천간'),
      elementRole(map, branchEl, '지지')
    ];
    var favor = 0, sub = 0, against = 0, guard = 0, conflict = 0;
    parts.forEach(function (p) {
      if (p.kind === 'favor') favor++;
      else if (p.kind === 'subfavor') sub++;
      else if (p.kind === 'against') against++;
      else if (p.kind === 'guard') guard++;
      else if (p.kind === 'conflict') { favor++; against++; conflict++; }
    });
    var verdict, line;
    if (conflict) {
      verdict = '혼재';
      line = '용신과 기신이 함께 걸린 기운입니다. 좋고 나쁨보다 무엇을 먼저 할지의 문제로 봅니다.';
    } else if (favor && against) {
      verdict = '혼재';
      line = '한쪽은 용신, 한쪽은 기신과 겹칩니다. 되는 일과 버거운 일이 같이 오는 시기로 봅니다.';
    } else if (favor) {
      verdict = '부합';
      line = '용신과 겹치는 기운입니다. 미뤄 둔 일을 일정에 넣어 볼 여지가 있습니다.';
    } else if (sub && !against) {
      verdict = '부분 부합';
      line = '직접 용신은 아니지만 보조가 되는 기운입니다. 작은 시도부터 쌓기 좋습니다.';
    } else if (against) {
      verdict = '어긋남';
      line = '기신과 겹치는 기운입니다. 새로 벌이기보다 정비·회복에 무게를 두는 편이 낫습니다.';
    } else if (guard) {
      verdict = '견제';
      line = '구신이 걸린 기운입니다. 힘이 새는 지점을 먼저 막는 것이 좋습니다.';
    } else {
      verdict = '중립';
      line = '세 관점의 용신·기신에 뚜렷이 걸리지 않는 기운입니다. 원국의 기본 성향이 그대로 드러납니다.';
    }
    var easyLine = {
      '부합': '내게 잘 맞는 기운이 오는 때예요. 미뤄 둔 일을 일정에 넣어 보기 좋아요.',
      '부분 부합': '직접 잘 맞는 기운은 아니지만 도움은 되는 때예요. 작은 시도부터 쌓기 좋아요.',
      '혼재': '좋은 기운과 버거운 기운이 섞인 때예요. 벌이는 일과 지키는 일을 나눠서 하세요.',
      '어긋남': '내게 버거운 기운이 오는 때예요. 새로 벌이기보다 정리와 회복에 힘을 쓰세요.',
      '견제': '힘이 새는 지점이 있는 때예요. 먼저 새는 곳을 막으세요.',
      '중립': '특별히 밀거나 당기는 기운이 없는 때예요. 평소 방식이 그대로 나와요.'
    }[verdict];
    /* v2.6(있으면 V26, 없으면 v2.5, 없으면 v2.4) — 같은 판정이라도 시기·사람에 따라 문장을 갈라 쓴다(판정 자체는 그대로). */
    var V24 = global.NOAH && (global.NOAH.SajuV26 || global.NOAH.SajuV25 || global.NOAH.SajuV24);
    if (V24 && V24.fitLine) {
      try {
        var by24 = V24.fitLine(analysis, { verdict: verdict }, ctx || {});
        if (by24 && by24.line) line = by24.line;
        if (by24 && by24.easyLine) easyLine = by24.easyLine;
      } catch (e) { /* 문장을 못 만들면 기존 문장 유지 */ }
    }
    return {
      verdict: verdict, line: line, easyLine: easyLine, parts: parts,
      favor: favor, sub: sub, against: against, guard: guard, conflict: conflict
    };
  }

  /* ---------- 주제·흐름 문장 ---------- */
  var THEME = {
    비견: { title: '자립과 경쟁', text: '내 힘으로 세우는 시기로 봅니다. 힘은 세지만 같은 기운끼리 부딪히기 쉬워, 협업보다 역할 분담이 관건입니다.' },
    겁재: { title: '경쟁과 분배', text: '판이 커지고 사람이 몰리는 시기로 봅니다. 몫과 비용을 처음에 정하지 않으면 뒤에서 문제가 됩니다.' },
    식신: { title: '표현과 생산', text: '꾸준히 만들어 내는 힘이 붙는 시기로 봅니다. 크게 벌이기보다 하나를 오래 이어 갈 때 성과가 남습니다.' },
    상관: { title: '재능의 확장과 마찰', text: '재능이 밖으로 드러나는 시기로 봅니다. 기존 규칙과 부딪히기 쉬워 말과 절차를 한 번 더 다듬어야 합니다.' },
    편재: { title: '기회와 확장', text: '판을 넓히고 새로운 돈의 흐름을 만지는 시기로 봅니다. 벌이는 힘에 비해 관리가 약해지기 쉽습니다.' },
    정재: { title: '관리와 축적', text: '현실 기반을 다지는 시기로 봅니다. 빠른 확장보다 지출 구조와 습관을 정리할 때 남는 것이 큽니다.' },
    편관: { title: '압박과 돌파', text: '책임과 압박이 커지는 시기로 봅니다. 버티는 힘은 붙지만 몸과 일정의 여유를 함께 챙겨야 합니다.' },
    정관: { title: '질서와 책임', text: '자리와 역할이 정해지는 시기로 봅니다. 규칙을 지키는 쪽이 유리하지만, 맞지 않는 자리를 억지로 지키면 소모가 큽니다.' },
    편인: { title: '탐구와 재편', text: '관점이 바뀌고 관심사가 옮겨 가는 시기로 봅니다. 배움은 늘지만 결정을 미루기 쉽습니다.' },
    정인: { title: '학습과 보호', text: '기반을 채우고 정리하는 시기로 봅니다. 안정은 좋지만 익숙한 것에 머물면 변화의 때를 놓칠 수 있습니다.' }
  };

  function themeOf(stemGod, branchGod, analysis, ctx) {
    /* v2.6 — 시기 분위기의 둘째 문장과 십성 조합 설명도 원국 값으로 갈라 쓴다. */
    var V26t = global.NOAH && global.NOAH.SajuV26;
    if (analysis && V26t && V26t.theme) {
      try {
        var t26 = V26t.theme(stemGod, branchGod, analysis, ctx || {});
        if (t26 && t26.text) return t26;
      } catch (e) { /* 아래 v2.5 문장으로 */ }
    }
    var a = THEME[stemGod] || THEME[branchGod] || { title: '기본 흐름', text: '운의 간지가 원국의 성향을 그대로 드러내는 시기로 봅니다.' };
    var g1 = groupOf(stemGod), g2 = groupOf(branchGod);
    var extra = '';
    if (g1 && g2 && g1 !== g2) {
      extra = ' 천간은 ' + GROUP_PLAIN[g1] + ', 지지는 ' + GROUP_PLAIN[g2] + '이라 두 방향을 함께 봅니다.';
    } else if (g1 && g2) {
      extra = ' 천간과 지지가 모두 ' + g1 + '이라 그 성향이 진하게 드러납니다.';
    }
    /* v2.5 — 시기 분위기에 원국 값(강점·약점·힘·필요 오행) 한 줄을 붙이고, 문장 앞에도 원국 기준 어구를 둔다. */
    var V25 = global.NOAH && global.NOAH.SajuV25;
    var tie = '', pfx = '';
    if (analysis && V25) {
      try {
        if (V25.themeExtra) tie = V25.themeExtra(analysis, { title: a.title }, ctx || {});
        if (V25.themePrefix) pfx = V25.themePrefix(analysis, ctx || {});
      } catch (e) { tie = ''; pfx = ''; }
    }
    return { title: a.title, text: (pfx ? pfx + a.text : a.text) + extra + (tie ? ' ' + tie : ''), stemGod: stemGod, branchGod: branchGod };
  }

  /* v2.5 — 카드 맨 앞의 한 줄 결론과 눈에 보이는 근거 한 줄(유료 샘플의 「결론 먼저 + 근거 병기」 구조). */
  function headlineOf(analysis, theme, fit, ctx) {
    var V25 = global.NOAH && global.NOAH.SajuV25;
    if (V25 && V25.headline) { try { return V25.headline(analysis, theme, fit, ctx) || ''; } catch (e) { return ''; } }
    return '';
  }
  function evidenceOf(analysis, info) {
    var V25 = global.NOAH && global.NOAH.SajuV25;
    if (V25 && V25.evidence) { try { return V25.evidence(analysis, info) || ''; } catch (e) { return ''; } }
    return '';
  }
  /* v2.6 — 대운→세운→월운→오늘을 잇는 3층 연결 문단(이미 계산된 값만 넘긴다).
   * v2.7 — 있으면 v2.7이 같은 첫 문장에 둘째 문장만 원국 값으로 더 분산해서 돌려준다. */
  function layerOf(analysis, layer) {
    var V27 = global.NOAH && global.NOAH.SajuV27;
    var V26 = global.NOAH && global.NOAH.SajuV26;
    if (analysis && V27 && V27.layerLink) {
      try {
        var by27 = V27.layerLink(analysis, layer) || '';
        if (by27) return by27;
      } catch (e) { /* 아래 v2.6 문장으로 */ }
    }
    if (analysis && V26 && V26.layerLink) {
      try { return V26.layerLink(analysis, layer) || ''; } catch (e) { return ''; }
    }
    return '';
  }

  function pairFlowOf(g1, g2) {
    if (!g1 || !g2) return '';
    if (g1 === g2) return '같은 기운이 겹쳐 ' + GROUP_TEXT[g1] + ' 쪽이 진하게 드러나는 흐름';
    function jI(w) { var c = String(w).charCodeAt(String(w).length - 1); var j = (c >= 0xac00 && c <= 0xd7a3) ? ((c - 0xac00) % 28) : 0; return j ? '이' : '가'; }
    function jGwa(w) { var c = String(w).charCodeAt(String(w).length - 1); var j = (c >= 0xac00 && c <= 0xd7a3) ? ((c - 0xac00) % 28) : 0; return j ? '과' : '와'; }
    function jRo(w) { var c = String(w).charCodeAt(String(w).length - 1); var j = (c >= 0xac00 && c <= 0xd7a3) ? ((c - 0xac00) % 28) : 0; return (j === 0 || j === 8) ? '로' : '으로'; }
    var i1 = GROUP_ORDER.indexOf(g1), i2 = GROUP_ORDER.indexOf(g2);
    if ((i1 + 1) % 5 === i2) return GROUP_TEXT[g1] + jI(GROUP_TEXT[g1]) + ' ' + GROUP_TEXT[g2] + jRo(GROUP_TEXT[g2]) + ' 이어지는 순한 흐름';
    if ((i2 + 1) % 5 === i1) return GROUP_TEXT[g2] + '에서 ' + GROUP_TEXT[g1] + jRo(GROUP_TEXT[g1]) + ' 거슬러 오르는 흐름 — 에너지가 분산되기 쉬움';
    return GROUP_TEXT[g1] + jGwa(GROUP_TEXT[g1]) + ' ' + GROUP_TEXT[g2] + jI(GROUP_TEXT[g2]) + ' 맞서는 흐름 — 우선순위를 정해야 함';
  }

  function flowText(stemGod, branchGod, analysis, ctx) {
    var g1 = groupOf(stemGod), g2 = groupOf(branchGod);
    /* v2.6 — 십성 흐름 문장도 갈래 + 원국 값 꼬리로 사람마다 달라진다. */
    var V26f = global.NOAH && global.NOAH.SajuV26;
    if (analysis && V26f && V26f.flow) {
      try {
        var t26f = V26f.flow(stemGod, branchGod, analysis, ctx || {});
        if (t26f) return { stem: stemGod, branch: branchGod, groups: [g1, g2], text: t26f };
      } catch (e) { /* 아래 v2.5 문장으로 */ }
    }
    return {
      stem: stemGod, branch: branchGod,
      groups: [g1, g2],
      text: pairFlowOf(g1, g2)
    };
  }

  /* ---------- 점검 주제 ---------- */
  function natalPillar(analysis, pos) {
    var found = null;
    (analysis.pillars || []).forEach(function (p) { if (p.pos === pos) found = p; });
    return found;
  }

  function relationChecks(analysis, rel, fit, theme, span, ctx) {
    var V24 = global.NOAH && (global.NOAH.SajuV27 || global.NOAH.SajuV26 || global.NOAH.SajuV25 || global.NOAH.SajuV24);
    if (V24 && V24.relationChecks) {
      try {
        var by24 = V24.relationChecks(analysis, rel, fit, theme, span, ctx || {});
        if (by24 && by24.length) return by24;
      } catch (e) { /* 기존 문장으로 */ }
    }
    var out = [];
    var day = natalPillar(analysis, '일');
    var month = natalPillar(analysis, '월');
    if (!rel) return out;

    if (day && rel.chung.some(function (x) { return x.with.indexOf('일주') === 0; })) {
      out.push('생활 리듬과 가까운 관계가 흔들리기 쉬운 구간 — 수면·식사·약속의 기본을 먼저 지키기');
    }
    if (month && rel.chung.some(function (x) { return x.with.indexOf('월주') === 0; })) {
      out.push('일과 역할의 기준이 바뀌기 쉬운 구간 — 직함보다 실제로 하는 일을 확인하기');
    }
    if (rel.hyeong.length) {
      out.push('서류·계약·말실수를 줄이는 점검 — 구두 약속은 기록으로 남기기');
    }
    if (rel.pa.length || rel.hae.length) {
      out.push('약속이 어긋나기 쉬운 구간 — 조건과 일정을 한 번 더 확인하기');
    }
    if (rel.chung.length + rel.hyeong.length >= 2) {
      out.push('변동이 겹치는 구간 — 이사·계약·큰 지출은 결정 전에 하루 이상 두고 보기');
    }
    if (fit && fit.verdict === '부합') {
      out.push('용신과 겹치는 구간 — 미뤄 둔 학습·정리·지원을 실제 일정에 넣어 보기');
    } else if (fit && fit.verdict === '어긋남') {
      out.push('기신과 겹치는 구간 — 새로 벌이기보다 회복·정비에 시간을 배정하기');
    } else if (fit && fit.verdict === '혼재') {
      out.push('용신과 기신이 섞인 구간 — 벌이는 일과 지키는 일을 분리해 관리하기');
    }
    var g = groupOf((theme && theme.stemGod) || '');
    var gCheck = {
      비겁: '공동 비용과 경쟁 관계를 숫자로 정리하기',
      식상: '만들고 있는 것을 하나 끝내 남기기',
      재성: '현금 흐름표를 월 1회 확인하기',
      관성: '책임 범위를 넘겨받지 않도록 경계를 정하기',
      인성: '배움에 쓸 고정 시간을 확보하기'
    }[g];
    if (gCheck) out.push(gCheck);
    if (rel.hap.length >= 2) out.push('여러 기운이 한 방향으로 묶이는 구간 — 한 가지에 집중할수록 효과가 큼');
    if (!rel.hasAny) out.push('운의 간지가 원국과 크게 얽히지 않는 구간 — 기본 루틴이 성과를 만듦');
    if (span === 'year' && rel.chung.length === 0 && rel.hyeong.length === 0 && rel.pa.length === 0) {
      out.push('크게 부딪히는 관계가 적은 해 — 미뤄 둔 일을 조용히 진행하기 좋음');
    }
    return uniq(out).slice(0, 4);
  }

  function guideOf(rel, stemGod, branchGod, span, analysis, ctx) {
    var V24 = global.NOAH && (global.NOAH.SajuV27 || global.NOAH.SajuV26 || global.NOAH.SajuV25 || global.NOAH.SajuV24);
    if (V24 && V24.guide) {
      try {
        var by24 = V24.guide(analysis, rel, stemGod, branchGod, span, ctx || {});
        if (by24 && by24.do && by24.avoid) return by24;
      } catch (e) { /* 기존 문장으로 */ }
    }
    var out = { do: [], avoid: [], checks: [] };
    var g1 = groupOf(stemGod), g2 = groupOf(branchGod);
    var groups = uniq([g1, g2]);
    var groupDo = {
      비겁: '내 몫과 비용을 먼저 합의하기',
      식상: '생각을 글로 남기고 하나를 끝내기',
      재성: '현금 흐름과 지출 항목을 숫자로 확인하기',
      관성: '역할·책임의 범위를 문서로 정리하기',
      인성: '배운 것을 한 번 써먹을 곳 찾기'
    };
    var groupAvoid = {
      비겁: '경쟁에 감정적으로 맞불 놓기',
      식상: '말이 앞서는 논쟁',
      재성: '즉흥 결제·충동 투자',
      관성: '말로만 약속하고 넘기기',
      인성: '정보만 모으고 결정 미루기'
    };
    groups.forEach(function (g) {
      if (groupDo[g]) out.do.push(groupDo[g]);
      if (groupAvoid[g]) out.avoid.push(groupAvoid[g]);
    });
    if (rel) {
      if (rel.chung.length) {
        out.do.push('변경·이동은 한 번 더 확인하기');
        out.avoid.push('계약·이사·큰 결정을 그날 즉흥적으로 정하기');
      }
      if (rel.hyeong.length) {
        out.do.push('서류·절차·말투를 점검하기');
        out.avoid.push('규정을 가볍게 넘기기');
      }
      if (rel.pa.length || rel.hae.length) {
        out.do.push('구두 약속을 기록으로 남기기');
        out.avoid.push('애매한 부탁을 떠안기');
      }
      if (rel.hap.length >= 2) {
        out.do.push('사람과 일이 묶이는 흐름을 살려 협업을 제안하기');
        out.avoid.push('조건 없이 묶이는 약속');
      }
      if (!rel.hasAny) {
        out.do.push('미뤄 둔 정리·연락을 처리하기');
      }
    }
    out.do = uniq(out.do).slice(0, span === 'day' ? 2 : 3);
    out.avoid = uniq(out.avoid).slice(0, span === 'day' ? 2 : 3);
    out.checks = relationChecksForGuide(rel, span);
    return out;
  }

  function relationChecksForGuide(rel, span) {
    var out = [];
    if (!rel) return out;
    if (rel.chung.length) out.push('흐름이 끊기는 지점 — 확정보다 확인이 먼저');
    if (rel.hap.length) out.push('사람·일이 묶이는 지점 — 조건을 분명히');
    if (rel.hyeong.length) out.push('말과 서류의 마찰 — 한 번 더 읽기');
    if (!rel.hasAny) out.push('원국과 크게 부딪히지 않는 담백한 흐름');
    return uniq(out).slice(0, span === 'day' ? 1 : 2);
  }

  /* ---------- 대운 ---------- */
  function daeunTimeline(result, analysis, refYear) {
    var birthYear = result.solar.year;
    var items = result.daeun.list.map(function (d, i) {
      var startYear = birthYear + result.daeun.years + i * 10;
      var endYear = startYear + 10;
      var rel = SA.relateExternal(result, { stem: d.stem, branch: d.branch });
      var ctx = { order: i, key: 'daeun:' + d.ko, span: 'daeun' };
      var fit = fitOf(analysis, MR.STEMS[d.stem].el, MR.BRANCHES[d.branch].el, ctx);
      var theme = themeOf(d.stemGod, d.branchGod, analysis, ctx);
      var checks = relationChecks(analysis, rel, fit, theme, 'daeun', ctx);
      var years = [];
      for (var y = startYear; y < endYear; y++) {
        if (y < 1900 || y > 2050) continue;
        var sStem = ((y - 4) % 10 + 10) % 10;
        var sBranch = ((y - 4) % 12 + 12) % 12;
        years.push({
          year: y, ko: MR.STEMS[sStem].ko + MR.BRANCHES[sBranch].ko,
          hanja: MR.STEMS[sStem].hanja + MR.BRANCHES[sBranch].hanja,
          age: y - birthYear, current: y === refYear
        });
      }
      return {
        order: d.order, age: d.age, startYear: startYear, endYear: endYear,
        ageRange: d.age + '~' + (d.age + 9) + '세',
        stem: d.stem, branch: d.branch, ko: d.ko, hanja: d.hanja,
        stemGod: d.stemGod, branchGod: d.branchGod,
        stemElement: MR.STEMS[d.stem].el, branchElement: MR.BRANCHES[d.branch].el,
        relations: rel, fit: fit, theme: theme,
        headline: headlineOf(analysis, theme, fit, ctx),
        evidence: evidenceOf(analysis, { label: d.ko + ' 대운 ' + d.age + '~' + (d.age + 9) + '세', stemGod: d.stemGod, branchGod: d.branchGod, verdict: fit.verdict }),
        checks: checks, years: years,
        current: refYear >= startYear && refYear < endYear
      };
    });
    var current = null;
    items.forEach(function (it) { if (it.current) current = it; });
    var note;
    if (current) note = '현재 구간: ' + current.order + '번째 대운 ' + current.ko + ' (' + current.ageRange + ', ' + current.startYear + '~' + (current.endYear - 1) + '년)';
    else if (refYear < items[0].startYear) note = '아직 첫 대운이 시작되기 전입니다(대운수 ' + result.daeun.years + '년). 해설은 원국과 세운만으로 봅니다.';
    else note = '10개 대운 범위를 벗어난 시점입니다. 해설은 원국과 세운만으로 봅니다.';
    return { items: items, current: current, note: note, direction: result.basis.daeunDirection };
  }

  /* ---------- 세운 ---------- */
  function ganjiRelation(aStem, aBranch, bStem, bBranch) {
    var T = SA._internal;
    var out = [];
    if (!T || !T.STEM_HAP) return out;
    var key = Math.min(aStem, bStem) + '-' + Math.max(aStem, bStem);
    var hap = T.STEM_HAP[key];
    if (hap) out.push({ k: '합', text: MR.STEMS[aStem].ko + MR.STEMS[bStem].ko + '합' });
    function pairIn(table, a, b) {
      return table.some(function (x) { return (x.pair[0] === a && x.pair[1] === b) || (x.pair[1] === a && x.pair[0] === b); });
    }
    T.YUKHAP.forEach(function (y) { if (pairIn([y], aBranch, bBranch)) out.push({ k: '합', text: y.name }); });
    T.CHUNG.forEach(function (c) { if (pairIn([c], aBranch, bBranch)) out.push({ k: '충', text: c.name }); });
    T.HYEONG_PAIRS.forEach(function (h) { if (pairIn([h], aBranch, bBranch)) out.push({ k: '형', text: h.name }); });
    T.PA.forEach(function (p) { if (pairIn([p], aBranch, bBranch)) out.push({ k: '파', text: p.name }); });
    T.HAE.forEach(function (h) { if (pairIn([h], aBranch, bBranch)) out.push({ k: '해', text: h.name }); });
    return out;
  }

  function seunTimeline(result, analysis, refYear, count) {
    var birthYear = result.solar.year;
    var last = Math.min(2050, refYear + (count || 10));
    var items = [];
    var daeunItems = daeunTimeline(result, analysis, refYear).items;
    for (var y = refYear; y <= last; y++) {
      if (y < 1900) continue;
      var stem = ((y - 4) % 10 + 10) % 10;
      var branch = ((y - 4) % 12 + 12) % 12;
      var rel = SA.relateExternal(result, { stem: stem, branch: branch });
      var sctx = { order: y - refYear, key: 'seun:' + y, span: 'year' };
      var fit = fitOf(analysis, MR.STEMS[stem].el, MR.BRANCHES[branch].el, sctx);
      var flow = flowText(MR.tenGod(result.pillars.day.stem, stem), MR.tenGod(result.pillars.day.stem, MR.BRANCHES[branch].hidden[0][0]), analysis, sctx);
      var theme = themeOf(flow.stem, flow.branch, analysis, sctx);
      var daeun = null;
      var daeunHit = null;
      daeunItems.forEach(function (d) { if (y >= d.startYear && y < d.endYear) daeunHit = d; });
      if (daeunHit) {
        var dr = ganjiRelation(stem, branch, daeunHit.stem, daeunHit.branch);
        daeun = {
          order: daeunHit.order, ko: daeunHit.ko, ageRange: daeunHit.ageRange,
          theme: daeunHit.theme.title, verdict: daeunHit.fit.verdict, current: !!daeunHit.current,
          relations: dr, summary: dr.map(function (x) { return x.text; }).join(' · ')
        };
      }
      items.push({
        year: y, age: y - birthYear,
        stem: stem, branch: branch,
        ko: MR.STEMS[stem].ko + MR.BRANCHES[branch].ko,
        hanja: MR.STEMS[stem].hanja + MR.BRANCHES[branch].hanja,
        stemGod: flow.stem, branchGod: flow.branch,
        stemElement: MR.STEMS[stem].el, branchElement: MR.BRANCHES[branch].el,
        relations: rel, fit: fit, flow: flow, theme: theme,
        headline: headlineOf(analysis, theme, fit, sctx),
        evidence: evidenceOf(analysis, { label: y + ' ' + MR.STEMS[stem].ko + MR.BRANCHES[branch].ko + '년', stemGod: flow.stem, branchGod: flow.branch, verdict: fit.verdict }),
        layerLink: layerOf(analysis, {
          span: 'year', year: y, ko: MR.STEMS[stem].ko + MR.BRANCHES[branch].ko,
          theme: theme.title, verdict: fit.verdict, order: y - refYear, isCurrent: y === refYear,
          daeun: daeun ? { order: daeun.order, ko: daeun.ko, ageRange: daeun.ageRange, theme: daeun.theme, verdict: daeun.verdict, current: daeun.current, daeunRel: daeun.summary } : null
        }),
        daeun: daeun,
        cautions: relationChecks(analysis, rel, fit, theme, 'year', sctx).slice(0, 3),
        do: guideOf(rel, flow.stem, flow.branch, 'year', analysis, sctx).do.slice(0, 2),
        avoid: guideOf(rel, flow.stem, flow.branch, 'year', analysis, sctx).avoid.slice(0, 2),
        current: y === refYear
      });
    }
    return { items: items, startYear: refYear, endYear: last, note: '세운은 입춘을 기준으로 바뀝니다. 나이는 출생 연도 기준 근사값입니다.' };
  }

  /* ---------- 월운 ---------- */
  function wolunTimeline(result, analysis, refYear, upper) {
    var dayStem = result.pillars.day.stem;
    var upD = (upper && upper.daeun) || null;
    var upS = (upper && upper.seun) || null;
    if (!upper && refYear) {
      /* 직접 부를 때도 3층 연결에 필요한 대운·세운을 계산해 둔다. */
      try {
        var dCur = daeunTimeline(result, analysis, refYear).current;
        var sCur = seunTimeline(result, analysis, refYear, 0).items[0];
        if (dCur) upD = { order: dCur.order, ko: dCur.ko, ageRange: dCur.ageRange, theme: dCur.theme.title, verdict: dCur.fit.verdict };
        if (sCur) upS = { year: sCur.year, ko: sCur.ko, theme: sCur.theme.title, verdict: sCur.fit.verdict };
      } catch (e) { /* 상위 값 없이 */ }
    }
    var items = (result.wolun || []).map(function (w, wi) {
      var rel = SA.relateExternal(result, { stem: w.stem, branch: w.branch });
      var wctx = { order: wi, key: 'wolun:' + w.ko, span: 'month' };
      var fit = fitOf(analysis, MR.STEMS[w.stem].el, MR.BRANCHES[w.branch].el, wctx);
      var flow = flowText(w.stemGod, w.branchGod, analysis, wctx);
      var theme = themeOf(w.stemGod, w.branchGod, analysis, wctx);
      var g = guideOf(rel, w.stemGod, w.branchGod, 'month', analysis, wctx);
      return {
        name: w.name, hanja: w.hanja, start: w.start,
        ko: w.ko, hanjaGanzi: w.hanjaGanzi,
        stem: w.stem, branch: w.branch,
        stemGod: w.stemGod, branchGod: w.branchGod,
        stemElement: MR.STEMS[w.stem].el, branchElement: MR.BRANCHES[w.branch].el,
        relations: rel, fit: fit, flow: flow, theme: theme,
        headline: headlineOf(analysis, theme, fit, wctx),
        evidence: evidenceOf(analysis, { label: w.name + ' ' + w.ko + '월', stemGod: w.stemGod, branchGod: w.branchGod, verdict: fit.verdict }),
        layerLink: layerOf(analysis, {
          span: 'month', name: w.name, ko: w.ko, theme: theme.title, verdict: fit.verdict, order: wi, rel: rel,
          daeun: upD ? { order: upD.order, ko: upD.ko, ageRange: upD.ageRange, theme: upD.theme, verdict: upD.verdict } : null,
          seun: upS ? { year: upS.year, ko: upS.ko, theme: upS.theme, verdict: upS.verdict } : null
        }),
        do: g.do, avoid: g.avoid, checks: g.checks
      };
    });
    return items;
  }

  /* ---------- 일진 ---------- */
  function dayFortune(result, analysis, dateParts) {
    var p = checkDate(dateParts) || checkDate(todayParts()) || { year: 2026, month: 1, day: 1 };
    var gz = dayGanzhiOf(p);
    var dayStem = result.pillars.day.stem;
    var rel = SA.relateExternal(result, { stem: gz.stem, branch: gz.branch });
    var dctx = { order: gz.index, key: 'day:' + gz.ko, span: 'day' };
    var fit = fitOf(analysis, MR.STEMS[gz.stem].el, MR.BRANCHES[gz.branch].el, dctx);
    var flow = flowText(MR.tenGod(dayStem, gz.stem), MR.tenGod(dayStem, MR.BRANCHES[gz.branch].hidden[0][0]), analysis, dctx);
    var theme = themeOf(flow.stem, flow.branch, analysis, dctx);
    var g = guideOf(rel, flow.stem, flow.branch, 'day', analysis, dctx);
    var weekday = '일월화수목금토'[Lunar.weekday(p.year, p.month, p.day)];
    var line = dayLine(rel, flow, fit, analysis, dctx);
    return {
      date: p.year + '-' + pad2(p.month) + '-' + pad2(p.day) + ' (' + weekday + ')',
      year: p.year, month: p.month, day: p.day, weekday: weekday,
      stem: gz.stem, branch: gz.branch, ko: gz.ko, hanja: gz.hanja,
      stemGod: flow.stem, branchGod: flow.branch,
      stemElement: MR.STEMS[gz.stem].el, branchElement: MR.BRANCHES[gz.branch].el,
      relations: rel, fit: fit, flow: flow, theme: theme,
      headline: headlineOf(analysis, theme, fit, dctx),
      evidence: evidenceOf(analysis, { label: p.year + '-' + pad2(p.month) + '-' + pad2(p.day) + ' ' + gz.ko + '일', stemGod: flow.stem, branchGod: flow.branch, verdict: fit.verdict }),
      do: g.do, avoid: g.avoid, checks: g.checks,
      line: line
    };
  }

  function dayLine(rel, flow, fit, analysis, ctx) {
    var V24 = global.NOAH && (global.NOAH.SajuV26 || global.NOAH.SajuV25 || global.NOAH.SajuV24);
    if (V24 && V24.dayLine) {
      try {
        var by24 = V24.dayLine(rel, flow, fit, analysis, ctx || {});
        if (by24) return by24;
      } catch (e) { /* 기존 문장으로 */ }
    }
    var parts = [];
    if (rel && rel.chung.length) parts.push('흐름이 한 번 끊기는 날이라 확정보다 확인이 나아요');
    if (rel && rel.hap.length) parts.push('사람과 일이 묶이기 쉬운 날이라 조건을 분명히 하면 좋아요');
    if (rel && rel.hyeong.length) parts.push('말과 서류에서 마찰이 생기기 쉬우니 한 번 더 보세요');
    if (rel && (rel.pa.length || rel.hae.length)) parts.push('약속이 어긋나기 쉬운 날이라 기록으로 남기세요');
    if (!parts.length) parts.push('내 사주와 크게 부딪히지 않는 담백한 날이에요. 미뤄 둔 일을 정리하기 좋아요');
    var E = global.NOAH && global.NOAH.SajuEasy;
    var name;
    if (E) {
      var a = E.godEasy(flow.stem), b = E.godEasy(flow.branch);
      name = a + (b && b !== a ? '과 ' + b : '');
    } else {
      name = flow.stem + '·' + flow.branch + '의 기운';
    }
    return '오늘은 ' + name + '이 함께 오는 날이에요. ' + parts.slice(0, 2).join('. ') + '.';
  }

  function sevenDays(result, analysis, dateParts) {
    var p = checkDate(dateParts) || checkDate(todayParts());
    var out = [];
    for (var i = 0; i < 7; i++) {
      var jdn = Lunar.toJDN(p.year, p.month, p.day) + i;
      var dt = Lunar.fromJDN(jdn);
      var idx = ((jdn + 49) % 60 + 60) % 60;
      var stem = idx % 10, branch = idx % 12;
      var rel = SA.relateExternal(result, { stem: stem, branch: branch });
      out.push({
        date: dt.year + '-' + pad2(dt.month) + '-' + pad2(dt.day),
        weekday: '일월화수목금토'[Lunar.weekday(dt.year, dt.month, dt.day)],
        ko: MR.STEMS[stem].ko + MR.BRANCHES[branch].ko,
        hanja: MR.STEMS[stem].hanja + MR.BRANCHES[branch].hanja,
        stemGod: MR.tenGod(result.pillars.day.stem, stem),
        branchGod: MR.tenGod(result.pillars.day.stem, MR.BRANCHES[branch].hidden[0][0]),
        relations: rel,
        current: i === 0
      });
    }
    return out;
  }

  /* 특정 날짜가 속한 절기월(월운)을 계산한다. 결과의 기준 연도와 무관하게
   * 오늘 날짜의 월운을 정확히 집기 위해 만세력과 같은 절입 기준을 쓴다. */
  var BRANCH_ORDER_FROM_IN = { 2: 0, 3: 1, 4: 2, 5: 3, 6: 4, 7: 5, 8: 6, 9: 7, 10: 8, 11: 9, 0: 10, 1: 11 };
  function monthContextAt(day) {
    if (!SolarTerms || !day) return null;
    var ms = Date.UTC(day.year, day.month - 1, day.day, 3, 0, 0); // 한국 표준시 정오
    var jeol = SolarTerms.lastJeolBefore(ms);
    if (!jeol) return null;
    var sajuYear = ms >= SolarTerms.ipchunOf(day.year).ms ? day.year : day.year - 1;
    var yStem = ((sajuYear - 4) % 10 + 10) % 10;
    var order = BRANCH_ORDER_FROM_IN[jeol.branch];
    if (order == null) return null;
    var stem = (yStem * 2 + 2 + order) % 10;
    return {
      name: jeol.key, hanja: jeol.hanja, start: SolarTerms.formatKst(jeol.kst, false),
      stem: stem, branch: jeol.branch,
      ko: MR.STEMS[stem].ko + MR.BRANCHES[jeol.branch].ko
    };
  }

  /* ---------- 오늘의 운세 브리핑 ---------- */
  function todayBrief(result, analysis, dateParts) {
    var day = dayFortune(result, analysis, dateParts);
    var refYear = day.year;
    var seun = seunTimeline(result, analysis, refYear, 0).items[0];
    var monthCtx = monthContextAt(day);
    var daeunCurrent = daeunTimeline(result, analysis, refYear).current;
    var monthMeta = null;
    if (monthCtx) {
      var mStemGod = MR.tenGod(result.pillars.day.stem, monthCtx.stem);
      var mBranchGod = MR.tenGod(result.pillars.day.stem, MR.BRANCHES[monthCtx.branch].hidden[0][0]);
      var mctx = { order: day.month - 1, key: 'wolun:' + monthCtx.ko, span: 'month' };
      var mFit = fitOf(analysis, MR.STEMS[monthCtx.stem].el, MR.BRANCHES[monthCtx.branch].el, mctx);
      var mTheme = themeOf(mStemGod, mBranchGod, analysis, mctx);
      monthMeta = { stemGod: mStemGod, branchGod: mBranchGod, fit: mFit.verdict, theme: mTheme.title };
    }
    var personaLine = day.line;
    var V24t = global.NOAH && (global.NOAH.SajuV25 || global.NOAH.SajuV24);
    if (!(V24t && V24t.dayLine)) {
      if (day.fit && day.fit.verdict === '부합') personaLine += ' 내게 잘 맞는 기운이 오는 날이라, 미뤄 둔 작은 일 하나를 처리하기 좋아요.';
      else if (day.fit && day.fit.verdict === '어긋남') personaLine += ' 내게 버거운 기운이 오는 날이라, 새로 시작하기보다 정리와 회복에 시간을 쓰는 편이 나아요.';
    }
    var dayLink = layerOf(analysis, {
      span: 'day', ko: day.ko, theme: day.theme.title, verdict: day.fit.verdict, order: day.day || 0,
      daeun: daeunCurrent ? { order: daeunCurrent.order, ko: daeunCurrent.ko, ageRange: daeunCurrent.ageRange, theme: daeunCurrent.theme.title, verdict: daeunCurrent.fit.verdict } : null,
      seun: seun ? { year: seun.year, ko: seun.ko, theme: seun.theme.title, verdict: seun.fit.verdict } : null,
      month: (monthCtx && monthMeta) ? { name: monthCtx.name, ko: monthCtx.ko, theme: monthMeta.theme, verdict: monthMeta.fit } : null
    });
    if (dayLink) day.layerLink = dayLink;
    return {
      date: day.date, day: day,
      month: monthCtx ? {
        ko: monthCtx.ko, name: monthCtx.name, start: monthCtx.start,
        stemGod: monthMeta.stemGod,
        branchGod: monthMeta.branchGod
      } : null,
      year: seun ? {
        year: seun.year, ko: seun.ko, stemGod: seun.stemGod, branchGod: seun.branchGod,
        flow: seun.flow.text, fit: seun.fit.verdict
      } : null,
      daeun: daeunCurrent ? {
        order: daeunCurrent.order, ko: daeunCurrent.ko, ageRange: daeunCurrent.ageRange,
        theme: daeunCurrent.theme.title, fit: daeunCurrent.fit.verdict
      } : null,
      layerLink: dayLink,
      line: personaLine,
      checklist: day.checks.slice(0, 2),
      week: sevenDays(result, analysis, dateParts),
      note: '일진은 자정(또는 조자시 기준 23시)에 바뀝니다. 하루의 운은 원국과 그날 간지의 관계만 본 것이며, 사건을 예고하지 않습니다.'
    };
  }

  /* ---------- 전체 ---------- */
  function build(result, analysis, opts) {
    if (!result || !result.ok) return null;
    var o = opts || {};
    var ref = checkDate(o.date) || checkDate(result.input && result.input.refDate) || checkDate(todayParts());
    var refYear = ref.year;
    var daeun = daeunTimeline(result, analysis, refYear);
    var seun = seunTimeline(result, analysis, refYear, 10);
    var curD = daeun.current;
    var curS = seun.items[0] || null;
    var wolun = wolunTimeline(result, analysis, refYear, {
      daeun: curD ? { order: curD.order, ko: curD.ko, ageRange: curD.ageRange, theme: curD.theme.title, verdict: curD.fit.verdict } : null,
      seun: curS ? { year: curS.year, ko: curS.ko, theme: curS.theme.title, verdict: curS.fit.verdict } : null
    });
    var today = todayBrief(result, analysis, ref);
    return {
      version: VERSION,
      refDate: ref,
      refYear: refYear,
      daeun: daeun,
      seun: seun,
      wolun: wolun,
      today: today,
      basis: {
        engine: 'NOAH TIMELINE v' + VERSION + ' (PHASE 4)',
        daeunRule: '만세력 대운 목록(월주 순행/역행, 3일=1년) + 시작 연도 = 출생 연도 + 대운수 + 10 × 순번',
        seunRule: '입춘 기준 연도 간지 · 기준 연도부터 10년',
        wolunRule: '12절 절입 시각 기준 월운(만세력 계산값)',
        iljinRule: '율리우스일 기반 60갑자(만세력과 동일)',
        fitRule: '억부·조후·통관 용신과 각 관점의 희신·기신·구신·한신을 오행 단위로 대조. 관점이 엇갈리면 혼재로 표시',
        fitNote: FIT_NOTE,
        note: '용신·기신 부합도는 명리학 체계 안의 해석 일치도이며 과학적 확률이 아닙니다. 사건을 예고하지 않습니다.'
      }
    };
  }

  global.NOAH = global.NOAH || {};
  global.NOAH.SajuTimeline = {
    VERSION: VERSION,
    build: build,
    daeunTimeline: daeunTimeline,
    seunTimeline: seunTimeline,
    wolunTimeline: wolunTimeline,
    dayFortune: dayFortune,
    todayBrief: todayBrief,
    sevenDays: sevenDays,
    preferenceMap: preferenceMap,
    fitOf: fitOf,
    FIT_NOTE: FIT_NOTE,
    _internal: {
      themeOf: themeOf, flowText: flowText, guideOf: guideOf, relationChecks: relationChecks,
      monthContextAt: monthContextAt,
      ganjiRelation: ganjiRelation, dayGanzhiOf: dayGanzhiOf, checkDate: checkDate,
      GROUP_ORDER: GROUP_ORDER, GOD_GROUP: GOD_GROUP
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
