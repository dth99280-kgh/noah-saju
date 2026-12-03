/* NOAH SAJU — PHASE 5 블라인드 분석 엔진 v1.0
 * ------------------------------------------------------------------
 * 인계서 11항(블라인드 분석)을 '코드 구조'로 구현한다.
 *
 *   A. analyzePureSaju(natalOnly)
 *        인자 하나 = 출생 정보로 계산된 사주 원국의 화이트리스트 객체.
 *        이 함수의 스코프에는 성향 입력·메모·저장소·DOM이 존재하지 않는다.
 *        금지 키가 섞여 들어오면 계산 전에 예외를 던진다.
 *   B. analyzeActualTraits(traitsOnly)
 *        인자 하나 = 사용자가 직접 고른 성향 답변과 메모.
 *        이 함수의 스코프에는 사주 원국·천간·지지·격국이 존재하지 않는다.
 *        원국 키가 섞여 들어오면 계산 전에 예외를 던진다.
 *   C. compareBlindResults(pureA, actualB)
 *        A와 B의 '독립된 결과'만 받는다. 두 결과는 A·B 단계에서 각각
 *        Object.freeze로 봉인되고, 비교 단계는 원본 입력을 볼 수 없다.
 *
 * 원칙 (인계서 11·13항)
 *   · 블라인드 격리는 프롬프트 지시가 아니라 함수 경계·화이트리스트·예외로 보장한다.
 *   · 일치도를 '과학적 정확도'나 '적중률'로 표현하지 않는다.
 *     일치/불일치/판단 보류 '항목 수'만 센다. 점수·백분율을 만들지 않는다.
 *   · 바넘 효과(누구에게나 해당하는 설명)와 확증 편향 가능성을 항상 함께 경고한다.
 *   · 비교는 미래 예측이 아니라 '검증 가능한 행동 가설'을 남기는 데 목적이 있다.
 */
(function (global) {
  'use strict';

  var VERSION = '1.0.0';

  /* ---------- 성향 축 정의 ---------- */
  var DIMENSIONS = [
    {
      key: 'decision', label: '의사결정 스타일', question: '중요한 결정을 내릴 때 나는',
      options: [
        { key: 'fast', label: '결론부터 정하고 움직인다' },
        { key: 'deliberate', label: '정보를 모아 비교한 뒤 정한다' },
        { key: 'delegate', label: '다른 사람과 상의해 정한다' },
        { key: 'avoid', label: '결정을 최대한 늦춘다' }
      ]
    },
    {
      key: 'stress', label: '스트레스 반응', question: '압박이 심할 때 나는',
      options: [
        { key: 'engage', label: '문제를 정면으로 들이받는다' },
        { key: 'withdraw', label: '자리를 피하고 혼자 정리한다' },
        { key: 'express', label: '말이나 행동으로 밖에 낸다' },
        { key: 'plan', label: '통제 가능한 것부터 정리한다' }
      ]
    },
    {
      key: 'relation', label: '대인관계 성향', question: '사람 사이에서 나는',
      options: [
        { key: 'wide', label: '여러 사람과 넓고 가볍게 연결된다' },
        { key: 'few', label: '소수와 좁고 오래 간다' },
        { key: 'support', label: '먼저 챙기고 돌보는 쪽이다' },
        { key: 'independent', label: '거리를 두고 필요할 때만 만난다' }
      ]
    },
    {
      key: 'work', label: '일 처리 방식', question: '일을 처리할 때 나는',
      options: [
        { key: 'sprint', label: '마감에 맞춰 몰아서 한다' },
        { key: 'routine', label: '정해진 루틴으로 꾸준히 한다' },
        { key: 'improve', label: '방식을 자주 바꿔 실험한다' },
        { key: 'complete', label: '끝까지 다듬어 완성도를 높인다' }
      ]
    },
    {
      key: 'energy', label: '에너지 충전 방식', question: '기운이 빠졌을 때 회복되는 방식은',
      options: [
        { key: 'people', label: '사람을 만나 이야기하면 풀린다' },
        { key: 'alone', label: '혼자 조용히 있어야 풀린다' },
        { key: 'nature', label: '몸을 움직이거나 밖에 나가야 풀린다' },
        { key: 'focus', label: '한 가지에 몰입해야 풀린다' }
      ]
    },
    {
      key: 'risk', label: '위험·변화 대응', question: '새로운 일이나 변화 앞에서 나는',
      options: [
        { key: 'try', label: '작게라도 먼저 시도한다' },
        { key: 'plan', label: '준비가 된 뒤 움직인다' },
        { key: 'hold', label: '확신이 설 때까지 지킨다' },
        { key: 'pivot', label: '안 되면 빨리 방향을 바꾼다' }
      ]
    }
  ];

  /* ---------- 격리 경계 상수 ----------
   * A(사주 전용)는 성향 관련 키가 들어오면 거부하고,
   * B(성향 전용)는 원국 관련 키가 들어오면 거부한다.
   * 두 목록은 서로 겹치지 않는다.
   */
  var BLOCKED_KEYS_A = ['answers', 'selfReport', 'memo', 'traits', 'traitAnswers', 'experience', 'occupation', 'income', 'hobby', 'interests'];
  var BLOCKED_KEYS_B = ['pillars', 'pillar', 'natal', 'chart', 'saju', 'dayStem', 'dayElement', 'dayMaster', 'elementRatio', 'gyeok', 'strengthVerdict', 'yongsin', 'threePillar'];
  var NATAL_KEYS = ['dayStem', 'dayElement', 'yongsin', 'elementRatio', 'groups', 'strength', 'gyeok', 'relations', 'pillars', 'threePillar'];
  var SCHEMA = 'noah.saju.natal.v1';

  function fail(code, msg) {
    var e = new Error(msg);
    e.code = code;
    throw e;
  }

  function walkKeys(obj, depth, seen) {
    if (obj == null || typeof obj !== 'object' || depth > 4) return [];
    if (seen.indexOf(obj) >= 0) return [];
    seen.push(obj);
    var keys = [];
    if (Array.isArray(obj)) {
      obj.forEach(function (v) { keys = keys.concat(walkKeys(v, depth + 1, seen)); });
    } else {
      Object.keys(obj).forEach(function (k) {
        keys.push(k);
        keys = keys.concat(walkKeys(obj[k], depth + 1, seen));
      });
    }
    return keys;
  }

  function assertNoKeys(payload, blocked, fnName) {
    var keys = walkKeys(payload, 0, []);
    var hit = keys.filter(function (k) { return blocked.indexOf(k) >= 0; });
    if (hit.length) {
      fail('ISOLATION_VIOLATION', fnName + '에 이 함수가 받으면 안 되는 키가 전달되었습니다: ' + hit.join(', '));
    }
  }

  function deepFreeze(o) {
    if (o == null || typeof o !== 'object' || Object.isFrozen(o)) return o;
    Object.freeze(o);
    Object.keys(o).forEach(function (k) { deepFreeze(o[k]); });
    return o;
  }

  function round1(v) { return Math.round((v || 0) * 10) / 10; }
  function p1(v) { return round1(v).toFixed(1) + '%'; }
  function pickDim(key) {
    var found = null;
    DIMENSIONS.forEach(function (d) { if (d.key === key) found = d; });
    return found;
  }
  function optionLabel(dimKey, valueKey) {
    var d = pickDim(dimKey);
    if (!d) return valueKey;
    var o = null;
    d.options.forEach(function (x) { if (x.key === valueKey) o = x; });
    return o ? o.label : valueKey;
  }

  /* ==================================================================
   * A. 순수 사주 분석 — 원국 화이트리스트만 받는다.
   * ================================================================== */

  /* 원국 전체 결과에서 A가 볼 수 있는 값만 뽑는다. 이 함수 밖에서는
   * analyzePureSaju가 원본 result/analysis에 접근하지 않는다. */
  function extractNatal(result, analysis) {
    if (!result || !result.ok || !analysis) fail('NO_NATAL', '사주 원국 분석 결과가 없습니다.');
    var dayPillar = null;
    analysis.pillars.forEach(function (p) { if (p.pos === '일') dayPillar = p; });
    var groups = analysis.strength.groups;
    var rel = analysis.relations;
    var relCount = function (arr) { return arr.length; };
    return {
      schema: SCHEMA,
      dayStem: analysis.dayStem,
      dayKo: analysis.dayKo,
      dayHanja: analysis.dayHanja,
      dayElement: analysis.dayElement,
      dayYinYang: analysis.dayYinYang,
      elementRatio: analysis.elementPower.reduce(function (o, e) { o[e.element] = e.ratio; return o; }, {}),
      groups: {
        비겁: round1(groups.biGyeop.ratio),
        인성: round1(groups.inSeong.ratio),
        식상: round1(groups.sikSang.ratio),
        재성: round1(groups.jaeSeong.ratio),
        관성: round1(groups.gwanSeong.ratio)
      },
      strength: {
        verdict: analysis.strength.verdict,
        traditional: analysis.strength.traditional.label,
        modern: analysis.strength.modern.label,
        allyRatio: analysis.strength.allyRatio
      },
      gyeok: { name: analysis.gyeokguk.name, hanja: analysis.gyeokguk.hanja, strength: analysis.gyeokguk.strength },
      yongsin: {
        eokbu: analysis.yongsin.eokbu.element,
        johu: analysis.yongsin.johu.element,
        tonggwan: analysis.yongsin.tonggwan.element || null,
        hee: analysis.yongsin.eokbu.helpers.hee.element,
        gi: analysis.yongsin.eokbu.helpers.gi.element
      },
      relations: {
        합: relCount(rel.stemHap) + relCount(rel.samhap) + relCount(rel.banghap) + relCount(rel.yukhap),
        충: relCount(rel.chung),
        형: relCount(rel.hyeong),
        파: relCount(rel.pa),
        해: relCount(rel.hae),
        dayChung: rel.chung.some(function (c) { return c.positions.indexOf(2) >= 0; }),
        monthChung: rel.chung.some(function (c) { return c.positions.indexOf(1) >= 0; })
      },
      pillars: analysis.pillars.map(function (p) {
        return {
          pos: p.pos, stem: p.stem, branch: p.branch,
          stemKo: p.stemKo, branchKo: p.branchKo,
          stemElement: p.stemEl, branchElement: p.branchEl,
          stemGod: p.pos === '일' ? '일간' : (result.tenGods.filter(function (t) { return t.pos === p.pos; })[0] || {}).stemGod,
          branchGod: (result.tenGods.filter(function (t) { return t.pos === p.pos; })[0] || {}).branchGod
        };
      }),
      threePillar: !!analysis.threePillar
    };
  }

  function readNatal(raw) {
    if (!raw || typeof raw !== 'object') fail('BAD_NATAL', '사주 원국 객체가 아닙니다.');
    assertNoKeys(raw, BLOCKED_KEYS_A, 'analyzePureSaju');
    var missing = NATAL_KEYS.filter(function (k) { return raw[k] == null; });
    if (missing.length) fail('BAD_NATAL', '원국 화이트리스트에 필요한 값이 없습니다: ' + missing.join(', '));
    if (!Array.isArray(raw.pillars) || (raw.pillars.length !== 3 && raw.pillars.length !== 4)) {
      fail('BAD_NATAL', '원국 기둥 수가 3(삼주) 또는 4가 아닙니다.');
    }
    return raw;
  }

  function pureEvidence(n, extra) {
    var g = n.groups;
    var parts = [
      '일간 ' + n.dayHanja + ' ' + n.dayKo + '(' + n.dayElement + ')',
      '비겁 ' + p1(g.비겁) + ' · 식상 ' + p1(g.식상) + ' · 재성 ' + p1(g.재성) + ' · 관성 ' + p1(g.관성) + ' · 인성 ' + p1(g.인성),
      '격국 ' + n.gyeok.name
    ];
    if (n.relations.충 || n.relations.형) parts.push('충 ' + n.relations.충 + ' · 형 ' + n.relations.형);
    if (extra) parts.push(extra);
    return parts.join(' / ');
  }

  function ptsOfRatio(r) { return r >= 30 ? 3 : r >= 25 ? 2 : r >= 20 ? 1 : 0; }
  function gradeOf(pts) { return pts >= 4 ? '높음' : pts >= 2 ? '보통' : '낮음'; }
  function gate(primary, alts, pts, anchors) {
    return {
      primary: primary,
      alternatives: alts || [],
      strength: gradeOf(pts),
      generic: pts < 2,
      anchors: anchors
    };
  }
  function alt(dimKey, key, reason) {
    return { key: key, label: optionLabel(dimKey, key), reason: reason };
  }

  /* 각 축의 예측: 원국의 실제 수치를 근거로만 만든다.
   * 근거 점수(pts) = 주도 십성의 세력(20% 이상 1, 25% 이상 2, 30% 이상 3)
   *   + 격국·관계·보조 조건이 확인될 때마다 1.
   * 4점 이상 높음, 2~3점 보통, 1점 이하 낮음(바넘 위험 표시). */
  function predictDecision(n) {
    var g = n.groups, a = [], pts = 0;
    var strong = n.strength.verdict === '신강' || n.strength.verdict === '태왕';
    if (g.관성 >= 22 && strong) {
      pts = ptsOfRatio(g.관성) + 1;
      a.push('관성 ' + p1(g.관성));
      a.push(n.strength.verdict);
      return gate('fast', [alt('decision', 'deliberate', '관성이 강해 절차를 확인하려는 성향도 함께 봅니다')], pts, a);
    }
    if (g.인성 >= 25 && g.식상 < 25) {
      pts = ptsOfRatio(g.인성);
      a.push('인성 ' + p1(g.인성));
      if (g.식상 < 20) { pts++; a.push('식상 ' + p1(g.식상) + '로 낮음'); } else a.push('식상 ' + p1(g.식상));
      if (n.relations.dayChung) { pts++; a.push('일지 충'); }
      return gate('deliberate', [alt('decision', 'avoid', '정보가 충분해도 확신이 늦어 결정이 밀릴 수 있음')], pts, a);
    }
    if (g.비겁 >= 30) {
      pts = ptsOfRatio(g.비겁);
      a.push('비겁 ' + p1(g.비겁));
      if (g.관성 < 15) { pts++; a.push('관성 ' + p1(g.관성)); }
      return gate('fast', [alt('decision', 'delegate', '비겁이 강하면 주변의 판단도 함께 쓰는 편')], pts, a);
    }
    if (g.식상 >= 25) {
      pts = ptsOfRatio(g.식상);
      a.push('식상 ' + p1(g.식상));
      if (n.gyeok.name.indexOf('상관') >= 0) { pts++; a.push('상관격'); }
      return gate('fast', [alt('decision', 'deliberate', '해 보고 판단하는 방식이라 결과를 본 뒤 정리하는 편')], pts, a);
    }
    if (g.재성 >= 25) {
      pts = ptsOfRatio(g.재성);
      a.push('재성 ' + p1(g.재성));
      return gate('deliberate', [alt('decision', 'fast', '실익이 분명하면 결론이 빨라질 수 있음')], pts, a);
    }
    a.push('뚜렷한 강세 축 없음');
    return gate('deliberate', [alt('decision', 'delegate', '중화 구조에서 주변 의견이 결정에 영향을 주기 쉬움')], 0, a);
  }

  function predictStress(n) {
    var g = n.groups, a = [], pts = 0;
    var weak = n.strength.verdict === '신약' || n.strength.verdict === '태약';
    if (g.식상 >= 25) {
      pts = ptsOfRatio(g.식상);
      a.push('식상 ' + p1(g.식상));
      if (n.gyeok.name.indexOf('상관') >= 0) { pts++; a.push('상관격'); }
      if (n.relations.충 + n.relations.형 >= 2) { pts++; a.push('충·형 ' + (n.relations.충 + n.relations.형)); }
      return gate('express', [alt('stress', 'plan', '표현한 뒤 정리하는 방식으로도 볼 수 있음')], pts, a);
    }
    if (g.관성 >= 22) {
      pts = ptsOfRatio(g.관성);
      a.push('관성 ' + p1(g.관성));
      if (weak) { pts++; a.push(n.strength.verdict); }
      return gate('plan', [alt('stress', 'withdraw', '압박이 크면 거리를 두고 정리하려는 반응도 함께 봅니다')], pts, a);
    }
    if (g.비겁 >= 30) {
      pts = ptsOfRatio(g.비겁);
      a.push('비겁 ' + p1(g.비겁));
      if (n.relations.충 + n.relations.형 >= 2) { pts++; a.push('충·형 ' + (n.relations.충 + n.relations.형)); }
      return gate('engage', [alt('stress', 'express', '정면 대응이 표현으로 드러나기 쉬움')], pts, a);
    }
    if (g.인성 >= 25) {
      pts = ptsOfRatio(g.인성);
      a.push('인성 ' + p1(g.인성));
      if (n.relations.해 >= 1) { pts++; a.push('해 ' + n.relations.해); }
      return gate('withdraw', [alt('stress', 'plan', '혼자 정리한 뒤 계획으로 옮기는 방식')], pts, a);
    }
    a.push('뚜렷한 강세 축 없음');
    return gate('plan', [alt('stress', 'withdraw', '중화 구조에서는 상황에 따라 반응이 달라질 수 있음')], 0, a);
  }

  function predictRelation(n) {
    var g = n.groups, a = [], pts = 0;
    if (g.비겁 >= 30) {
      pts = ptsOfRatio(g.비겁);
      a.push('비겁 ' + p1(g.비겁));
      if (g.식상 >= 20) { pts++; a.push('식상 ' + p1(g.식상)); }
      return gate('wide', [alt('relation', 'support', '사람을 먼저 챙기는 쪽으로도 나타남')], pts, a);
    }
    if (g.식상 >= 25 && g.비겁 < 30) {
      pts = ptsOfRatio(g.식상);
      a.push('식상 ' + p1(g.식상));
      return gate('support', [alt('relation', 'wide', '표현이 많아 관계가 넓게 퍼지기도 함')], pts, a);
    }
    if (g.인성 >= 25) {
      pts = ptsOfRatio(g.인성);
      a.push('인성 ' + p1(g.인성));
      if (n.relations.충 + n.relations.해 >= 2) { pts++; a.push('충·해 ' + (n.relations.충 + n.relations.해)); }
      return gate('few', [alt('relation', 'independent', '관계가 부딪히면 거리를 두는 쪽으로 기울 수 있음')], pts, a);
    }
    if (g.관성 >= 25) {
      pts = ptsOfRatio(g.관성);
      a.push('관성 ' + p1(g.관성));
      return gate('few', [alt('relation', 'support', '책임을 맡으면 챙기는 쪽으로 드러남')], pts, a);
    }
    if (g.재성 >= 25) {
      pts = ptsOfRatio(g.재성);
      a.push('재성 ' + p1(g.재성));
      return gate('wide', [alt('relation', 'few', '실리가 맞는 사람만 남기는 방식으로도 볼 수 있음')], pts, a);
    }
    a.push('뚜렷한 강세 축 없음');
    return gate('few', [alt('relation', 'wide', '중화 구조라 관계 폭이 상황을 탄다')], 0, a);
  }

  function predictWork(n) {
    var g = n.groups, a = [], pts = 0;
    if (g.식상 >= 30) {
      pts = ptsOfRatio(g.식상) + 1;
      a.push('식상 ' + p1(g.식상));
      return gate('improve', [alt('work', 'sprint', '아이디어가 몰릴 때 집중해 처리하는 방식')], pts, a);
    }
    if (g.인성 >= 25) {
      pts = ptsOfRatio(g.인성);
      a.push('인성 ' + p1(g.인성));
      if (n.gyeok.name.indexOf('인') >= 0) { pts++; a.push(n.gyeok.name); }
      if (g.식상 < 20) { pts++; a.push('식상 ' + p1(g.식상) + '로 낮음'); }
      return gate('complete', [alt('work', 'routine', '완성도를 위해 시간을 정해 두는 쪽')], pts, a);
    }
    if (g.관성 >= 25) {
      pts = ptsOfRatio(g.관성);
      a.push('관성 ' + p1(g.관성));
      return gate('routine', [alt('work', 'complete', '절차를 지키며 다듬는 방식')], pts, a);
    }
    if (g.비겁 >= 30) {
      pts = ptsOfRatio(g.비겁);
      a.push('비겁 ' + p1(g.비겁));
      if (n.relations.충 >= 1) { pts++; a.push('충 ' + n.relations.충); }
      return gate('sprint', [alt('work', 'improve', '밀어붙이는 힘이 방식 전환으로 나타나기도 함')], pts, a);
    }
    if (g.재성 >= 25) {
      pts = ptsOfRatio(g.재성);
      a.push('재성 ' + p1(g.재성));
      return gate('sprint', [alt('work', 'routine', '성과가 보이는 일은 꾸준히 이어 가는 편')], pts, a);
    }
    a.push('뚜렷한 강세 축 없음');
    return gate('routine', [alt('work', 'improve', '중화 구조라 일의 종류에 따라 방식이 달라진다')], 0, a);
  }

  function predictEnergy(n) {
    var g = n.groups, a = [], pts = 0;
    var el = n.elementRatio || {};
    if (g.비겁 + g.식상 >= 45) {
      pts = ptsOfRatio(g.비겁 + g.식상);
      a.push('비겁+식상 ' + p1(g.비겁 + g.식상));
      return gate('people', [alt('energy', 'nature', '활동량으로 푸는 방식도 함께 봅니다')], pts, a);
    }
    if (g.인성 >= 25) {
      pts = ptsOfRatio(g.인성);
      a.push('인성 ' + p1(g.인성));
      if (g.비겁 + g.식상 < 35) { pts++; a.push('비겁+식상 ' + p1(g.비겁 + g.식상) + '로 낮음'); }
      return gate('alone', [alt('energy', 'focus', '혼자 몰입하는 방식으로 회복')], pts, a);
    }
    if ((el.목 || 0) + (el.화 || 0) >= 45) {
      pts = ptsOfRatio((el.목 || 0) + (el.화 || 0));
      a.push('목+화 ' + p1((el.목 || 0) + (el.화 || 0)));
      return gate('nature', [alt('energy', 'people', '움직임이 사람을 만나는 쪽으로 이어지기도 함')], pts, a);
    }
    if (g.관성 >= 25) {
      pts = ptsOfRatio(g.관성);
      a.push('관성 ' + p1(g.관성));
      return gate('alone', [alt('energy', 'focus', '역할을 정리해야 마음이 놓이는 구조')], pts, a);
    }
    a.push('뚜렷한 강세 축 없음');
    return gate('alone', [alt('energy', 'people', '중화 구조라 상황에 따라 충전 방식이 바뀐다')], 0, a);
  }

  function predictRisk(n) {
    var g = n.groups, a = [], pts = 0;
    if (g.비겁 >= 30 && g.인성 < 25) {
      pts = ptsOfRatio(g.비겁);
      a.push('비겁 ' + p1(g.비겁));
      if (n.gyeok.name.indexOf('양인') >= 0) { pts++; a.push('양인격'); }
      return gate('try', [alt('risk', 'pivot', '안 되면 빨리 바꾸는 쪽으로도 나타남')], pts, a);
    }
    if (g.인성 >= 25) {
      pts = ptsOfRatio(g.인성);
      a.push('인성 ' + p1(g.인성));
      if (n.strength.verdict === '신약') { pts++; a.push(n.strength.verdict); }
      if (n.relations.충 >= 2) { pts++; a.push('충 ' + n.relations.충); }
      return gate('plan', [alt('risk', 'hold', '확신이 늦어 지키는 쪽으로 기울 수 있음')], pts, a);
    }
    if (g.관성 >= 25) {
      pts = ptsOfRatio(g.관성);
      a.push('관성 ' + p1(g.관성));
      return gate('hold', [alt('risk', 'plan', '절차를 확인한 뒤 움직이는 방식')], pts, a);
    }
    if (g.식상 >= 25) {
      pts = ptsOfRatio(g.식상);
      a.push('식상 ' + p1(g.식상));
      return gate('pivot', [alt('risk', 'try', '일단 해보고 방향을 트는 방식')], pts, a);
    }
    a.push('뚜렷한 강세 축 없음');
    return gate('plan', [alt('risk', 'try', '중화 구조에서는 준비와 시도가 번갈아 나타난다')], 0, a);
  }

  var PREDICTORS = {
    decision: predictDecision, stress: predictStress, relation: predictRelation,
    work: predictWork, energy: predictEnergy, risk: predictRisk
  };

  var TRADITIONAL_TEXT = {
    decision: { fast: '결단이 빠른 구조로 읽습니다. 관성·비겁이 강하면 밀어붙이는 힘이 생기고, 그 힘이 확인 절차를 줄이기도 합니다.', deliberate: '인성·재성이 강하면 따져 보고 움직이는 구조로 읽습니다. 느린 것이 아니라 기준이 있는 것으로 봅니다.' },
    stress: { engage: '비겁이 강하면 압박을 정면으로 받는 구조입니다. 버티는 힘은 세지만 소모도 큽니다.', express: '식상이 강하면 압박이 말과 행동으로 나가는 구조입니다. 배출이 빠른 대신 주변에 그대로 전달됩니다.', plan: '관성·인성이 강하면 통제 가능한 것부터 정리하는 구조입니다. 불안을 절차로 바꾸는 방식입니다.', withdraw: '인성이 강하고 충·해가 있으면 거리를 두고 정리하는 구조입니다.' },
    relation: { wide: '비겁·재성이 강하면 관계의 폭이 넓은 구조입니다. 사람을 통해 일이 커지고, 그만큼 비용도 생깁니다.', few: '인성·관성이 강하면 관계를 좁고 길게 가져가는 구조입니다.', support: '식상이 강하면 먼저 다가가 챙기는 구조로 읽습니다.', independent: '충·해가 있으면 거리를 두는 것이 안전장치로 작동하는 구조입니다.' },
    work: { sprint: '비겁·재성이 강하면 몰아서 처리하는 구조입니다.', routine: '관성이 강하면 정해진 절차로 오래 가는 구조입니다.', improve: '식상이 강하면 방식을 바꾸며 개선하는 구조입니다.', complete: '인성이 강하면 완성도를 높이는 구조입니다.' },
    energy: { people: '비겁·식상이 강하면 사람과 활동에서 기운이 도는 구조입니다.', alone: '인성이 강하면 혼자 정리할 때 기운이 회복되는 구조입니다.', nature: '목·화가 강하면 몸을 움직일 때 기운이 도는 구조로 봅니다.', focus: '인성·관성이 강하면 한 가지에 몰입할 때 안정되는 구조입니다.' },
    risk: { try: '비겁이 강하면 먼저 부딪히는 구조입니다.', plan: '인성이 강하면 준비한 뒤 움직이는 구조입니다.', hold: '관성이 강하면 지키는 쪽이 안전한 구조입니다.', pivot: '식상이 강하면 방향 전환이 빠른 구조입니다.' }
  };

  var MODERN_TEXT = {
    decision: '행동 가설: 결정을 내릴 때 결론이 정보 수집보다 먼저 나오는지, 반대로 정보가 충분해도 확정이 늦는지 관찰해 볼 수 있습니다.',
    stress: '행동 가설: 압박이 커질 때 대화량이 늘어나는지, 자리를 피하는지, 계획표를 다시 쓰는지가 이 축의 단서입니다.',
    relation: '행동 가설: 만남 뒤에 에너지가 남는지 빠지는지, 관계의 수보다 깊이가 중요한지로 확인할 수 있습니다.',
    work: '행동 가설: 마감 전 며칠에 일이 몰리는지, 같은 일을 처음부터 다시 다듬는지가 이 축의 단서입니다.',
    energy: '행동 가설: 기운이 빠진 날 회복에 실제로 쓰는 시간이 무엇인지 기록하면 이 축을 확인할 수 있습니다.',
    risk: '행동 가설: 새 일을 시작할 때 준비 기간이 길어지는지, 시작한 뒤 방향을 바꾸는 횟수가 많은지로 확인할 수 있습니다.'
  };

  function analyzePureSaju(natalOnly) {
    var natal = readNatal(natalOnly);
    var out = {
      version: VERSION,
      mode: 'A · 순수 사주 분석',
      schema: natal.schema,
      frozenAt: 'analyzePureSaju',
      facts: {
        day: natal.dayHanja + ' ' + natal.dayKo + '(' + natal.dayElement + ')',
        strength: natal.strength.verdict,
        gyeok: natal.gyeok.name,
        groups: natal.groups,
        threePillar: natal.threePillar
      },
      dimensions: [],
      limits: [
        '이 결과는 사주 원국만으로 만든 가설입니다. 사용자의 직업·경제 상황·경험·메모는 입력되지 않았습니다.',
        '같은 원국이라도 해석자의 학파에 따라 다른 결론이 나올 수 있습니다.',
        '근거 강도는 명리학 체계 안의 해석 일관도이며, 사람의 실제 성향과 일치한다는 뜻이 아닙니다.'
      ],
      disclaimer: '사주명리학은 과학적으로 검증된 성격 진단 수단이 아닙니다. 이 분석은 비교 검증을 위한 가설이며 확정된 성향 판정이 아닙니다.'
    };
    DIMENSIONS.forEach(function (d) {
      var p = PREDICTORS[d.key](natal);
      out.dimensions.push({
        key: d.key, label: d.label,
        primary: p.primary, primaryLabel: optionLabel(d.key, p.primary),
        alternatives: p.alternatives, strength: p.strength, generic: p.generic,
        anchors: p.anchors,
        evidence: pureEvidence(natal, p.anchors.join(' · ')),
        traditional: (TRADITIONAL_TEXT[d.key] || {})[p.primary] || '',
        modern: MODERN_TEXT[d.key],
        counter: p.alternatives.length
          ? '반대 해석: ' + p.alternatives.map(function (a) { return a.label + ' — ' + a.reason; }).join(' / ')
          : '반대 해석: 다른 축의 세력이 더 강해지면 정반대로 나타날 수 있습니다.'
      });
    });
    return deepFreeze(out);
  }

  /* ==================================================================
   * B. 실제 성향 분석 — 사용자가 직접 고른 답변과 메모만 받는다.
   * ================================================================== */

  var BARNUM_PATTERNS = ['완벽주의', '완벽을 기하', '섬세', '배려심', '배려를 잘', '책임감이 강', '감성적', '외로움을', '인정받고 싶', '눈치를', '조심스럽', '내성적', '겉으로는', '사실은 다', '누구나', '때로는', '가끔은', '생각이 많', '감정 기복', '자존심이 강', '고집이 세'];

  function readSelfReport(raw) {
    if (!raw || typeof raw !== 'object') fail('BAD_SELF_REPORT', '성향 답변 객체가 아닙니다.');
    assertNoKeys(raw, BLOCKED_KEYS_B, 'analyzeActualTraits');
    var answers = raw.answers || {};
    if (typeof answers !== 'object') fail('BAD_SELF_REPORT', 'answers는 객체여야 합니다.');
    var clean = {};
    DIMENSIONS.forEach(function (d) {
      var v = answers[d.key];
      if (v == null || v === '') return;
      var ok = d.options.some(function (o) { return o.key === v; });
      if (!ok) fail('BAD_SELF_REPORT', d.key + '의 답변 값이 목록에 없습니다: ' + v);
      clean[d.key] = v;
    });
    var memo = typeof raw.memo === 'string' ? raw.memo.slice(0, 2000) : '';
    return { answers: clean, memo: memo };
  }

  function analyzeActualTraits(traitsOnly) {
    var report = readSelfReport(traitsOnly);
    var dims = [];
    var answered = 0;
    DIMENSIONS.forEach(function (d) {
      var v = report.answers[d.key] || null;
      if (v) answered++;
      dims.push({
        key: d.key, label: d.label, question: d.question,
        value: v, valueLabel: v ? optionLabel(d.key, v) : '응답 없음',
        answered: !!v
      });
    });
    var memo = report.memo;
    var generic = BARNUM_PATTERNS.filter(function (w) { return memo.indexOf(w) >= 0; });
    var concrete = [];
    if (/\d+\s*(번|회|시간|분|개월|년|주)/.test(memo)) concrete.push('횟수·기간이 적힌 서술');
    if (/(지난|작년|지난달|최근)/.test(memo)) concrete.push('시점이 적힌 서술');
    if (/(했|했다|안 했|못 했|미뤘)/.test(memo)) concrete.push('실제 행동이 적힌 서술');

    var hypotheses = [];
    var HYP = {
      decision: {
        fast: '결정 전에 정보를 더 모으지 않고 결론이 먼저 나오는지 2주간 기록하기',
        deliberate: '결정까지 걸린 시간과 확인한 자료의 수를 2주간 기록하기',
        delegate: '중요한 결정에서 실제로 상의한 사람과 그 영향력을 적어 보기',
        avoid: '결정을 미룬 횟수와 미룬 이유를 하루 한 줄로 적기'
      },
      stress: {
        engage: '압박이 큰 날 실제로 맞붙은 횟수와 이후 상태를 기록하기',
        withdraw: '압박이 큰 날 자리를 피한 뒤 회복까지 걸린 시간을 기록하기',
        express: '말이나 행동으로 밖에 낸 뒤 상대의 반응을 관찰하기',
        plan: '압박 상황에서 정리한 목록이 실제로 줄었는지 확인하기'
      },
      relation: {
        wide: '한 주에 만난 사람 수와 만남 뒤 에너지를 함께 기록하기',
        few: '한 달간 새로 만난 사람 수와 오래 간 사람 수를 비교하기',
        support: '먼저 챙긴 횟수와 그 뒤 도움을 받은 횟수를 비교하기',
        independent: '거리를 둔 뒤 관계가 유지된 기간을 기록하기'
      },
      work: {
        sprint: '마감 전 며칠에 실제 작업량이 몰리는지 기록하기',
        routine: '루틴이 깨진 날과 지킨 날의 결과물 차이를 비교하기',
        improve: '방식을 바꾼 횟수와 결과가 좋아진 횟수를 비교하기',
        complete: '완성도를 높인 작업이 실제로 쓰였는지 확인하기'
      },
      energy: {
        people: '사람을 만난 날과 혼자 있은 날의 다음 날 컨디션을 비교하기',
        alone: '혼자 회복한 시간과 그 뒤 집중도를 기록하기',
        nature: '몸을 움직인 날과 아닌 날의 수면·기분을 비교하기',
        focus: '한 가지에 몰입한 시간과 산출물을 기록하기'
      },
      risk: {
        try: '새로 시작한 일의 수와 실제로 이어진 수를 비교하기',
        plan: '준비 기간이 길어진 일이 실제로 시작됐는지 확인하기',
        hold: '지킨 결정과 바꾼 결정의 결과를 비교하기',
        pivot: '방향을 바꾼 횟수와 그 이유를 기록하기'
      }
    };
    dims.forEach(function (d) {
      if (!d.value) return;
      hypotheses.push({
        dimension: d.key, label: d.label,
        text: (HYP[d.key] || {})[d.value] || d.label + '을 한 달간 기록하기',
        period: '2주', source: 'B · 사용자 자기 보고'
      });
    });

    var tension = [];
    var ans = report.answers;
    if (ans.decision === 'fast' && ans.risk === 'plan') tension.push('결정은 빠르게, 변화는 준비 후에 움직인다고 답했습니다. 상황에 따라 두 방식이 번갈아 나타나는지 확인해 볼 수 있습니다.');
    if (ans.decision === 'avoid' && ans.work === 'sprint') tension.push('결정은 미루지만 일은 마감에 몰아서 한다고 답했습니다. 미루는 시간이 실제 작업 준비인지 확인해 볼 수 있습니다.');
    if (ans.stress === 'express' && ans.relation === 'few') tension.push('압박을 밖으로 내지만 관계는 좁게 가진다고 답했습니다. 소수에게 표현이 집중되는지 관찰할 수 있습니다.');

    return deepFreeze({
      version: VERSION,
      mode: 'B · 실제 성향 분석',
      answeredCount: answered,
      dimensions: dims,
      memo: {
        length: memo.length,
        genericPhrases: generic,
        concreteSignals: concrete,
        note: memo.length ? '메모는 성향 판정에 쓰지 않고, 비교 단계에서 일반적 서술과 구체적 서술을 구분하는 데만 씁니다.' : '메모가 비어 있습니다. 메모 없이도 6개 축의 답변만으로 비교할 수 있습니다.'
      },
      tension: tension,
      hypotheses: hypotheses,
      limits: [
        '이 결과는 사용자가 스스로 고른 답변과 메모만으로 만든 것입니다. 사주 원국은 입력되지 않았습니다.',
        '자기 보고는 기억과 현재 기분에 영향을 받습니다. 관찰 기록으로 확인하기 전에는 확정하지 않습니다.',
        '문항은 6개 축으로 단순화한 것으로, 성격 전체를 대표하지 않습니다.'
      ]
    });
  }

  /* ==================================================================
   * C. 비교 검증 — A·B의 독립된 결과만 받는다.
   * ================================================================== */

  function compareBlindResults(pureA, actualB) {
    if (!pureA || !pureA.dimensions || !actualB || !actualB.dimensions) {
      fail('BAD_COMPARE', 'A와 B의 분석 결과가 모두 필요합니다.');
    }
    /* 비교 단계는 A·B 결과 외의 어떤 입력도 받지 않는다. */
    var byKey = {};
    actualB.dimensions.forEach(function (d) { byKey[d.key] = d; });
    var items = [];
    var counts = { 일치: 0, '부분 일치': 0, 불일치: 0, '판단 보류': 0, '확인 불가': 0 };
    var barnum = [];
    var common = [], differences = [], mismatches = [];

    pureA.dimensions.forEach(function (p) {
      var a = byKey[p.key] || { value: null, valueLabel: '응답 없음', answered: false };
      var item = {
        key: p.key, label: p.label,
        pure: { value: p.primary, label: p.primaryLabel, strength: p.strength, generic: p.generic, alternatives: p.alternatives },
        actual: { value: a.value, label: a.valueLabel },
        status: '', note: ''
      };
      if (!a.value) {
        item.status = '확인 불가';
        item.note = 'B에서 이 축에 답하지 않아 비교하지 않았습니다.';
      } else if (p.strength === '낮음' || p.generic) {
        item.status = '판단 보류';
        item.note = 'A의 이 항목은 구조적 근거가 약하거나 누구에게나 해당할 수 있는 설명이라, 일치·불일치로 세지 않습니다.';
      } else if (a.value === p.primary) {
        item.status = '일치';
        item.note = 'A의 주 가설과 B의 자기 보고가 같은 방향입니다.';
      } else if (p.alternatives.some(function (x) { return x.key === a.value; })) {
        item.status = '부분 일치';
        item.note = 'A가 제시한 대안 가설 중 하나와 같습니다.';
      } else {
        item.status = '불일치';
        item.note = 'A의 가설과 B의 자기 보고가 다른 방향입니다.';
      }
      counts[item.status]++;
      items.push(item);

      if (item.status === '일치' || item.status === '부분 일치') {
        common.push(item.label + ': A는 ‘' + p.primaryLabel + '’, B는 ‘' + a.valueLabel + '’ — 같은 방향');
        if (p.strength === '보통') {
          barnum.push(item.label + '의 일치는 근거 강도 ‘보통’입니다. 이 설명이 주변 사람에게도 해당하는지 먼저 확인해 보세요.');
        }
      } else if (item.status === '불일치') {
        differences.push(item.label + ': A는 ‘' + p.primaryLabel + '’, B는 ‘' + a.valueLabel + '’');
        mismatches.push({
          label: item.label,
          pure: p.primaryLabel, actual: a.valueLabel,
          alternatives: p.alternatives.map(function (x) { return x.label; })
        });
        if (p.alternatives.some(function (x) { return x.key === a.value; })) {
          differences[differences.length - 1] += ' (A가 대안으로 제시한 값)';
        }
      }
    });

    var totalCompared = counts['일치'] + counts['부분 일치'] + counts['불일치'];
    var barnumWarnings = [];
    if (counts['판단 보류'] > 0) {
      barnumWarnings.push('판단 보류 ' + counts['판단 보류'] + '개 항목은 A의 근거가 약해 일치로 세지 않았습니다. 일치 항목 수만 보고 결론 내리지 마세요.');
    }
    if (totalCompared > 0 && counts['일치'] + counts['부분 일치'] === totalCompared) {
      barnumWarnings.push('비교한 모든 항목이 같은 방향입니다. 이것은 사주가 정확하다는 증거가 아니라, 문항이 넓고 A의 대안 가설이 많기 때문일 수 있습니다.');
    }
    if (actualB.memo && actualB.memo.genericPhrases && actualB.memo.genericPhrases.length) {
      barnumWarnings.push('B 메모에 누구에게나 해당할 수 있는 표현이 있습니다: ' + actualB.memo.genericPhrases.join(', ') + '. 이런 서술은 일치 판단에서 빼는 것이 안전합니다.');
    }
    if (!barnum.length && totalCompared > 0) {
      barnum.push('일치 항목의 근거 강도가 낮지 않은지 위 표의 근거 강도를 함께 보세요.');
    }

    var confirmation = [
      'A를 먼저 본 뒤 B를 답했다면, B의 답변이 A에 끌렸을 수 있습니다. 이 도구는 A·B를 코드로 분리하지만, 사람의 기억까지 분리하지는 못합니다.',
      '일치한 항목만 기억하고 불일치를 흘려보내는 확증 편향을 경계하세요.',
      '서로 다른 축의 답변을 조합해 "그럴듯한 이야기"를 만들면 어떤 결과든 설명할 수 있습니다. 아래 행동 가설로 확인하세요.'
    ];
    if (actualB.tension && actualB.tension.length) {
      confirmation.push('B 답변 안에 긴장이 있습니다: ' + actualB.tension.join(' '));
    }

    var hypotheses = mismatches.map(function (m) {
      return {
        from: '불일치 · ' + m.label,
        text: 'A는 ‘' + m.pure + '’, B는 ‘' + m.actual + '’로 갈렸습니다. 2주간 실제 행동을 기록해 어느 쪽이 가까운지 확인해 보세요.',
        period: '2주'
      };
    });
    (actualB.hypotheses || []).slice(0, 3).forEach(function (h) {
      hypotheses.push({ from: 'B · ' + h.label, text: h.text, period: h.period || '2주' });
    });

    return deepFreeze({
      version: VERSION,
      mode: 'C · 비교 검증 분석',
      counts: counts,
      comparedCount: totalCompared,
      summary: '비교 가능 ' + totalCompared + '항목 — 일치 ' + counts['일치'] + ' · 부분 일치 ' + counts['부분 일치'] +
        ' · 불일치 ' + counts['불일치'] + ' · 판단 보류 ' + counts['판단 보류'] + ' · 확인 불가 ' + counts['확인 불가'],
      items: items,
      common: common,
      differences: differences,
      mismatches: mismatches,
      barnumWarnings: barnumWarnings,
      genericityNotes: barnum,
      confirmationBias: confirmation,
      hypotheses: hypotheses,
      limits: [
        '이 일치 수는 사주명리학의 과학적 정확도가 아닙니다. 항목을 몇 개 비교했고 몇 개가 같은 방향이었는지만 센 값입니다.',
        '문항 6개는 성격의 극히 일부입니다. 일치·불일치 어느 쪽도 사람을 규정하지 않습니다.',
        'A와 B는 서로의 결과를 보지 못하도록 별도 함수로 분리되어 있습니다. 다만 같은 사람이 연속으로 답하므로 기억의 영향은 남습니다.'
      ],
      disclaimer: '사주명리학은 과학적으로 검증된 성격 진단 수단이 아닙니다. 이 비교는 자기 이해를 위한 가설 검증이며, 일치도를 정확도로 표현하지 않습니다.'
    });
  }

  /* ---------- 세션: A·B 순서와 무관하게 각각 봉인 ---------- */
  function createSession() {
    var state = { pure: null, actual: null, order: [], comparison: null };
    return {
      analyzeA: function (natalOnly) {
        state.pure = analyzePureSaju(natalOnly);
        state.order.push('A');
        state.comparison = null;
        return state.pure;
      },
      analyzeB: function (traitsOnly) {
        state.actual = analyzeActualTraits(traitsOnly);
        state.order.push('B');
        state.comparison = null;
        return state.actual;
      },
      compare: function () {
        if (!state.pure || !state.actual) fail('NOT_READY', 'A와 B를 모두 분석한 뒤 비교할 수 있습니다.');
        state.comparison = compareBlindResults(state.pure, state.actual);
        return state.comparison;
      },
      status: function () {
        return {
          hasA: !!state.pure, hasB: !!state.actual, order: state.order.slice(),
          ready: !!(state.pure && state.actual)
        };
      },
      reset: function () {
        state.pure = null; state.actual = null; state.order = []; state.comparison = null;
      }
    };
  }

  /* ---------- 격리 감사 (테스트·화면 표시용) ---------- */
  function auditIsolation() {
    var aSrc = String(analyzePureSaju);
    var bSrc = String(analyzeActualTraits);
    return {
      aArity: analyzePureSaju.length,
      bArity: analyzeActualTraits.length,
      aMentionsSelfReport: /traits|answers|memo|selfReport|experience|occupation/i.test(aSrc),
      bMentionsNatal: /natal|pillars|dayStem|dayMaster|chart|saju|elementRatio|gyeok/i.test(bSrc),
      aBlockedKeys: BLOCKED_KEYS_A.slice(),
      bBlockedKeys: BLOCKED_KEYS_B.slice(),
      frozenResult: Object.isFrozen(analyzePureSaju({
        schema: SCHEMA, dayStem: 0, dayKo: '갑', dayHanja: '甲', dayElement: '목', dayYinYang: '양',
        elementRatio: { 목: 20, 화: 20, 토: 20, 금: 20, 수: 20 },
        groups: { 비겁: 20, 인성: 20, 식상: 20, 재성: 20, 관성: 20 },
        strength: { verdict: '중화', traditional: '중화', modern: '중화', allyRatio: 40 },
        gyeok: { name: '비견격', hanja: '', strength: '보통' },
        yongsin: { eokbu: '화', johu: '수', tonggwan: null, hee: '목', gi: '금' },
        relations: { 합: 0, 충: 0, 형: 0, 파: 0, 해: 0, dayChung: false, monthChung: false },
        pillars: [
          { pos: '년', stem: 0, branch: 0, stemKo: '갑', branchKo: '자', stemElement: '목', branchElement: '수', stemGod: '비견', branchGod: '정인' },
          { pos: '월', stem: 0, branch: 0, stemKo: '갑', branchKo: '자', stemElement: '목', branchElement: '수', stemGod: '비견', branchGod: '정인' },
          { pos: '일', stem: 0, branch: 0, stemKo: '갑', branchKo: '자', stemElement: '목', branchElement: '수', stemGod: '일간', branchGod: '정인' }
        ],
        threePillar: true
      }))
    };
  }

  global.NOAH = global.NOAH || {};
  global.NOAH.SajuBlind = {
    VERSION: VERSION,
    DIMENSIONS: DIMENSIONS,
    extractNatal: extractNatal,
    analyzePureSaju: analyzePureSaju,
    analyzeActualTraits: analyzeActualTraits,
    compareBlindResults: compareBlindResults,
    createSession: createSession,
    auditIsolation: auditIsolation,
    optionLabel: optionLabel,
    _internal: {
      readNatal: readNatal, readSelfReport: readSelfReport, deepFreeze: deepFreeze,
      BARNUM_PATTERNS: BARNUM_PATTERNS, BLOCKED_KEYS_A: BLOCKED_KEYS_A, BLOCKED_KEYS_B: BLOCKED_KEYS_B,
      predictDecision: predictDecision, predictStress: predictStress, predictRelation: predictRelation,
      predictWork: predictWork, predictEnergy: predictEnergy, predictRisk: predictRisk
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
