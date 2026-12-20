/* NOAH SAJU — 명리학 구조 분석 엔진 v2.0 (PHASE 2)
 * ------------------------------------------------------------------
 * PHASE 1 만세력 엔진(NOAH.Manseryeok)이 확정한 사주 원국을 입력받아
 * 명리학 구조 분석만 수행하는 독립 모듈이다. AI·네트워크·외부 API를 쓰지 않는다.
 *
 * 다루는 것
 *   · 통근·투간·득령·득지·득세
 *   · 오행 실제 세력(월령 왕상휴수사 + 통근 + 합충 반영) vs 단순 개수
 *   · 신강·신약 (정통 3요소 판정 / 현대 세력 비례 판정) + 태왕·태약·종격 후보
 *   · 격국 (자평진전: 월지 본기·투간 중심) + 성격·파격 요인
 *   · 억부·조후·통관 용신 후보 + 희신·기신·구신·한신 + 반대 가능성(Red Team)
 *   · 천간합 5종 / 지지 삼합·반합·방합·육합·충·형·파·해 전수 탐지 + 합화 성립 조건
 *   · 생극제화 흐름
 *   · 출생시간 미상(삼주) 민감도
 *
 * 원칙
 *   · 모든 판정은 확정값이 아니라 '후보'와 '근거 강도'로 제시한다.
 *   · 세력 점수는 이 앱이 정의한 상대 지수이며 과학적 확률이 아니다.
 *   · 세력 계산은 2단계다. (1) 월령·통근만 반영한 기본 세력 → (2) 기본 세력으로 합화 성립을
 *     판정한 뒤 합충·합화를 반영해 다시 계산한다. 판정 근거를 화면에 그대로 남긴다.
 */
(function (global) {
  'use strict';

  var MR = global.NOAH && global.NOAH.Manseryeok;
  if (!MR) throw new Error('SajuAnalysis: Manseryeok 모듈이 먼저 로드되어야 합니다.');

  var STEMS = MR.STEMS;
  var BRANCHES = MR.BRANCHES;
  var ELEMENTS = ['목', '화', '토', '금', '수'];
  var HANJA = { 목: '木', 화: '火', 토: '土', 금: '金', 수: '水' };
  var GEN = { 목: '화', 화: '토', 토: '금', 금: '수', 수: '목' };
  var CTL = { 목: '토', 토: '수', 수: '화', 화: '금', 금: '목' };
  var GEN_BY = {}, CTL_BY = {};
  ELEMENTS.forEach(function (e) { GEN_BY[GEN[e]] = e; CTL_BY[CTL[e]] = e; });

  var POS = ['년', '월', '일', '시'];
  var VERSION = '2.0.0';

  /* ---------- 세력 모델 상수 ---------- */
  var W_STEM = 10;             // 천간 1자
  var W_BRANCH = 20;           // 지지 1자 (지장간 일수 비례로 나눔)
  var SEASON_FACTOR = { 왕: 1.35, 상: 1.15, 휴: 0.85, 수: 0.72, 사: 0.58 };
  var ROOT_FACTOR = { 본기: 1.0, 중기: 0.9, 여기: 0.75, 무근: 0.52 };
  var ROLE_RANK = { 본기: 3, 중기: 2, 여기: 1 };
  var ROLE_TO_DEPTH = { '정기': '본기', '중기': '중기', '여기': '여기' };

  /* 월지(지지 index)별 계절·한난조습·왕상휴수사 */
  var SEASON_OF = [
    /* 子 */ { season: '겨울', temp: '한', hum: '습', states: { 수: '왕', 목: '상', 금: '휴', 토: '수', 화: '사' } },
    /* 丑 */ { season: '겨울(토왕)', temp: '한', hum: '습', states: { 토: '왕', 수: '상', 금: '휴', 목: '수', 화: '사' } },
    /* 寅 */ { season: '봄', temp: '온', hum: '중', states: { 목: '왕', 화: '상', 수: '휴', 금: '수', 토: '사' } },
    /* 卯 */ { season: '봄', temp: '온', hum: '중', states: { 목: '왕', 화: '상', 수: '휴', 금: '수', 토: '사' } },
    /* 辰 */ { season: '봄(토왕)', temp: '온', hum: '습', states: { 토: '왕', 목: '상', 수: '휴', 금: '수', 화: '사' } },
    /* 巳 */ { season: '여름', temp: '열', hum: '조', states: { 화: '왕', 토: '상', 목: '휴', 수: '수', 금: '사' } },
    /* 午 */ { season: '여름', temp: '열', hum: '조', states: { 화: '왕', 토: '상', 목: '휴', 수: '수', 금: '사' } },
    /* 未 */ { season: '여름(토왕)', temp: '열', hum: '조', states: { 토: '왕', 화: '상', 목: '휴', 수: '수', 금: '사' } },
    /* 申 */ { season: '가을', temp: '량', hum: '조', states: { 금: '왕', 수: '상', 토: '휴', 화: '수', 목: '사' } },
    /* 酉 */ { season: '가을', temp: '량', hum: '조', states: { 금: '왕', 수: '상', 토: '휴', 화: '수', 목: '사' } },
    /* 戌 */ { season: '가을(토왕)', temp: '량', hum: '조', states: { 토: '왕', 금: '상', 화: '휴', 목: '수', 수: '사' } },
    /* 亥 */ { season: '겨울', temp: '한', hum: '습', states: { 수: '왕', 목: '상', 금: '휴', 토: '수', 화: '사' } }
  ];

  /* ---------- 관계 표 ---------- */
  function pairKey(a, b) { return Math.min(a, b) + '-' + Math.max(a, b); }

  var STEM_HAP = {};
  [[0, 5, '토'], [1, 6, '금'], [2, 7, '수'], [3, 8, '목'], [4, 9, '화']].forEach(function (x) {
    STEM_HAP[pairKey(x[0], x[1])] = { to: x[2], pair: [Math.min(x[0], x[1]), Math.max(x[0], x[1])] };
  });

  var SAMHAP = [
    { members: [8, 0, 4], to: '수', name: '신자진 수국', wang: 1 },
    { members: [11, 3, 7], to: '목', name: '해묘미 목국', wang: 1 },
    { members: [2, 6, 10], to: '화', name: '인오술 화국', wang: 1 },
    { members: [5, 9, 1], to: '금', name: '사유축 금국', wang: 1 }
  ];
  var BANGHAP = [
    { members: [2, 3, 4], to: '목', name: '인묘진 목방' },
    { members: [5, 6, 7], to: '화', name: '사오미 화방' },
    { members: [8, 9, 10], to: '금', name: '신유술 금방' },
    { members: [11, 0, 1], to: '수', name: '해자축 수방' }
  ];
  var YUKHAP = [
    { pair: [0, 1], to: '토', name: '자축 합토' },
    { pair: [2, 11], to: '목', name: '인해 합목' },
    { pair: [3, 10], to: '화', name: '묘술 합화' },
    { pair: [4, 9], to: '금', name: '진유 합금' },
    { pair: [5, 8], to: '수', name: '사신 합수' },
    { pair: [6, 7], to: '토', name: '오미 합토' }
  ];
  var CHUNG = [
    { pair: [0, 6], name: '자오 충' }, { pair: [1, 7], name: '축미 충' },
    { pair: [2, 8], name: '인신 충' }, { pair: [3, 9], name: '묘유 충' },
    { pair: [4, 10], name: '진술 충' }, { pair: [5, 11], name: '사해 충' }
  ];
  var HYEONG_PAIRS = [
    { pair: [2, 5], group: '인사신', name: '인사 형' },
    { pair: [5, 8], group: '인사신', name: '사신 형' },
    { pair: [2, 8], group: '인사신', name: '인신 형' },
    { pair: [1, 10], group: '축술미', name: '축술 형' },
    { pair: [10, 7], group: '축술미', name: '술미 형' },
    { pair: [1, 7], group: '축술미', name: '축미 형' },
    { pair: [0, 3], group: '자묘', name: '자묘 상형' }
  ];
  var HYEONG3 = {
    인사신: { members: [2, 5, 8], name: '인사신 삼형(무은지형)' },
    축술미: { members: [1, 10, 7], name: '축술미 삼형(지세지형)' }
  };
  var JAHYEONG = [4, 6, 9, 11]; // 진오유해 자형
  var PA = [
    { pair: [0, 9], name: '자유 파' }, { pair: [3, 6], name: '묘오 파' },
    { pair: [4, 1], name: '진축 파' }, { pair: [7, 10], name: '미술 파' },
    { pair: [2, 11], name: '인해 파' }, { pair: [5, 8], name: '사신 파' }
  ];
  var HAE = [
    { pair: [0, 7], name: '자미 해' }, { pair: [1, 6], name: '축오 해' },
    { pair: [2, 5], name: '인사 해' }, { pair: [3, 4], name: '묘진 해' },
    { pair: [8, 11], name: '신해 해' }, { pair: [9, 10], name: '유술 해' }
  ];

  /* ---------- 유틸 ---------- */
  function round(v, n) {
    var p = Math.pow(10, n == null ? 1 : n);
    return Math.round(v * p) / p;
  }
  function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
  function zn(n) { return (n >= 10 ? '' : '0') + n; }
  /* 오행 이름 뒤 조사 (화·토·수는 받침이 없다) */
  function jI(el) { return (el === '화' || el === '토' || el === '수') ? '가' : '이'; }
  function jEul(el) { return (el === '화' || el === '토' || el === '수') ? '를' : '을'; }
  function jEun(el) { return (el === '화' || el === '토' || el === '수') ? '는' : '은'; }
  /* 받침 기준 조사 — 지지·격국 이름 같은 명사 뒤 (v2.8) */
  function bJong(w) { var t = String(w == null ? '' : w); var c = t.charCodeAt(t.length - 1); return (c >= 0xac00 && c <= 0xd7a3) ? ((c - 0xac00) % 28) : 0; }
  function bI(w) { return bJong(w) ? '이' : '가'; }
  function bEul(w) { return bJong(w) ? '을' : '를'; }

  function tenGodOf(dayStem, otherStem) { return MR.tenGod(dayStem, otherStem); }

  function elementRoleOf(dayEl, el) {
    if (el === dayEl) return '비겁';
    if (GEN[dayEl] === el) return '식상';
    if (CTL[dayEl] === el) return '재성';
    if (CTL[el] === dayEl) return '관성';
    return '인성';
  }

  function makePillar(pos, idx, stem, branch) {
    var br = BRANCHES[branch];
    var total = 0;
    br.hidden.forEach(function (h) { total += h[1]; });
    var roles = br.hidden.length === 1 ? ['정기']
      : br.hidden.length === 2 ? ['정기', '여기'] : ['정기', '중기', '여기'];
    var hidden = br.hidden.map(function (h, i) {
      return {
        stem: h[0], stemKo: STEMS[h[0]].ko, stemHanja: STEMS[h[0]].hanja,
        element: STEMS[h[0]].el, days: h[1],
        share: total ? h[1] / total : 0, role: roles[i]
      };
    });
    return {
      pos: pos, idx: idx, stem: stem, branch: branch,
      stemKo: STEMS[stem].ko, stemHanja: STEMS[stem].hanja,
      branchKo: br.ko, branchHanja: br.hanja,
      stemEl: STEMS[stem].el, branchEl: br.el, hidden: hidden,
      label: POS[idx] + '주'
    };
  }

  function buildPillars(result) {
    var out = [];
    var keys = [['년', 'year'], ['월', 'month'], ['일', 'day'], ['시', 'hour']];
    keys.forEach(function (k, i) {
      var p = result.pillars[k[1]];
      if (p) out.push(makePillar(k[0], i, p.stem, p.branch));
    });
    return out;
  }

  /* ---------- 통근·투간 ---------- */
  function rootsOf(stem, pillars) {
    var el = STEMS[stem].el;
    var roots = [];
    pillars.forEach(function (p) {
      p.hidden.forEach(function (h) {
        if (h.element === el) {
          roots.push({
            pos: p.pos, idx: p.idx, branch: p.branch,
            branchKo: p.branchKo, branchHanja: p.branchHanja,
            role: h.role, hiddenStem: h.stem, hiddenStemKo: h.stemKo,
            self: p.pos === '일'
          });
        }
      });
    });
    var depth = '무근', rank = 0;
    roots.forEach(function (r) {
      var d = ROLE_TO_DEPTH[r.role] || '무근';
      if ((ROLE_RANK[d] || 0) > rank) { rank = ROLE_RANK[d] || 0; depth = d; }
    });
    return { roots: roots, depth: depth, factor: ROOT_FACTOR[depth] };
  }

  function transparencies(pillars) {
    var out = [];
    pillars.forEach(function (bp) {
      bp.hidden.forEach(function (h) {
        pillars.forEach(function (sp) {
          if (sp.pos === '일') return; // 일간은 기준이므로 투출 대상에서 제외
          if (sp.stem === h.stem) {
            out.push({
              branchPos: bp.pos, branchKo: bp.branchKo, branchHanja: bp.branchHanja,
              role: h.role, stem: h.stem, stemKo: h.stemKo, stemHanja: h.stemHanja,
              stemPos: sp.pos, element: h.element,
              exact: true, viaDayStem: sp.pos === '일'
            });
          }
        });
      });
    });
    return out;
  }

  /* ---------- 세력 계산 ---------- */
  function computePower(pillars, dayStem) {
    var dayPillar = null, monthPillar = null;
    pillars.forEach(function (p) { if (p.pos === '일') dayPillar = p; if (p.pos === '월') monthPillar = p; });
    var dayEl = STEMS[dayStem].el;
    var season = SEASON_OF[monthPillar.branch];

    /* 1단계: 월령·통근만 반영한 기본 세력 */
    var units = [];
    pillars.forEach(function (p) {
      var r = rootsOf(p.stem, pillars);
      units.push({
        type: 'stem', pos: p.pos, idx: p.idx, element: p.stemEl,
        weight: W_STEM * SEASON_FACTOR[season.states[p.stemEl]] * r.factor,
        stem: p.stem, rootDepth: r.depth
      });
      var total = 0;
      p.hidden.forEach(function (h) { total += h.days; });
      p.hidden.forEach(function (h) {
        units.push({
          type: 'hidden', pos: p.pos, idx: p.idx, element: h.element,
          weight: W_BRANCH * (h.days / total) * SEASON_FACTOR[season.states[h.element]],
          stem: h.stem, role: h.role, branch: p.branch
        });
      });
    });
    var base = sumElements(units);
    var baseRatio = toRatio(base);

    /* 2단계: 관계 탐지(기본 세력으로 합화 성립 판정) → 보정 */
    var rel = detectRelations(pillars, monthPillar, baseRatio, season, dayStem);
    var adjusted = applyRelations(units, rel);
    var finalScores = sumElements(adjusted);
    var ratio = toRatio(finalScores);

    return {
      pillars: pillars, dayStem: dayStem, dayEl: dayEl,
      monthPillar: monthPillar, dayPillar: dayPillar,
      season: season, units: adjusted, base: base, baseRatio: baseRatio,
      score: finalScores, ratio: ratio, relations: rel,
      total: sumValues(finalScores)
    };
  }

  function sumElements(units) {
    var o = { 목: 0, 화: 0, 토: 0, 금: 0, 수: 0 };
    units.forEach(function (u) { o[u.element] = (o[u.element] || 0) + u.weight; });
    return o;
  }
  function sumValues(o) {
    var t = 0;
    ELEMENTS.forEach(function (e) { t += o[e] || 0; });
    return t;
  }
  function toRatio(o) {
    var t = sumValues(o);
    var r = {};
    ELEMENTS.forEach(function (e) { r[e] = t ? (o[e] || 0) / t * 100 : 0; });
    return r;
  }

  /* ---------- 관계 탐지 ---------- */
  function detectRelations(pillars, monthPillar, baseRatio, season, dayStem) {
    var stems = pillars.map(function (p) { return p.stem; });
    var branches = pillars.map(function (p) { return p.branch; });
    var idxByBranch = {};
    pillars.forEach(function (p) {
      (idxByBranch[p.branch] = idxByBranch[p.branch] || []).push(p.idx);
    });
    function posLabel(i) { return pillars[i] ? pillars[i].pos + '주' : '?'; }
    function posPair(a, b) {
      var l = [a, b].sort(function (x, y) { return x - y; });
      return posLabel(l[0]) + '-' + posLabel(l[1]);
    }

    /* 천간합 */
    var stemHap = [];
    for (var i = 0; i < pillars.length; i++) {
      for (var j = i + 1; j < pillars.length; j++) {
        var key = pairKey(stems[i], stems[j]);
        var def = STEM_HAP[key];
        if (!def) continue;
        var adjacent = Math.abs(pillars[i].idx - pillars[j].idx) === 1;
        var monthHiddenEls = monthPillar.hidden.map(function (h) { return h.element; });
        var st = season.states[def.to];
        var monthSupports = (st === '왕' || st === '상' || monthPillar.branchEl === def.to ||
          monthHiddenEls.indexOf(def.to) >= 0);
        var blocker = CTL_BY[def.to];
        var blockerStrong = baseRatio[blocker] > baseRatio[def.to] + 8;
        var hasHwa = baseRatio[def.to] >= 8;
        var reasons = [];
        if (adjacent) reasons.push(posPair(pillars[i].idx, pillars[j].idx) + '로 인접');
        else reasons.push(posPair(pillars[i].idx, pillars[j].idx) + '로 떨어져 있음(원거리 합)');
        reasons.push('월령 ' + season.season + ': ' + def.to + jI(def.to) + ' ' + st);
        if (blockerStrong) reasons.push('화신을 극하는 ' + blocker + ' 세력 ' + round(baseRatio[blocker], 1) + '% > ' + def.to + ' ' + round(baseRatio[def.to], 1) + '%');
        if (!hasHwa && !monthSupports) reasons.push(def.to + ' 세력이 약해 化神으로 설 자리가 없음');

        var jahwa, strength;
        if (!adjacent) { jahwa = '불성립'; strength = '낮음'; }
        else if (monthSupports && !blockerStrong) { jahwa = '성립'; strength = hasHwa ? '높음' : '보통'; }
        else { jahwa = '합반'; strength = '낮음'; }

        stemHap.push({
          type: '천간합',
          positions: [pillars[i].idx, pillars[j].idx].sort(function (a, b) { return a - b; }),
          posLabels: [posLabel(pillars[i].idx), posLabel(pillars[j].idx)],
          posText: posPair(pillars[i].idx, pillars[j].idx),
          stems: [stems[i], stems[j]],
          stemKos: [STEMS[stems[i]].ko, STEMS[stems[j]].ko],
          stemHanjas: [STEMS[stems[i]].hanja, STEMS[stems[j]].hanja],
          name: STEMS[stems[i]].ko + STEMS[stems[j]].ko + '합',
          to: def.to, adjacent: adjacent, jahwa: jahwa, strength: strength,
          reasons: reasons
        });
      }
    }

    function collect(groups) {
      /* groups: [{members:[...], ...}] — 실제로 존재하는 지지만 */
      var found = [];
      groups.forEach(function (g) {
        var present = g.members.filter(function (m) { return idxByBranch[m]; });
        if (present.length === g.members.length) {
          found.push({ group: g, present: present, complete: true });
        } else if (g.members.length === 3 && present.length === 2) {
          found.push({ group: g, present: present, complete: false });
        }
      });
      return found;
    }

    /* 삼합·방합 */
    var samhap = [], banghap = [];
    collect(SAMHAP).forEach(function (f) {
      var g = f.group;
      var hasWangBranch = f.present.some(function (m) { return m === g.members[g.wang]; });
      if (!f.complete && !hasWangBranch) return; // 旺支 없는 둘은 아래 가합 처리
      var positions = f.present.map(function (m) { return idxByBranch[m][0]; }).sort(function (a, b) { return a - b; });
      var extras = [];
      f.present.forEach(function (m) {
        var list = idxByBranch[m] || [];
        for (var k = 1; k < list.length; k++) extras.push(list[k]);
      });
      var st = season.states[g.to];
      var monthSupports = (st === '왕' || st === '상' || monthPillar.branchEl === g.to);
      var isBan = !f.complete;
      var item = {
        type: isBan ? '반합' : '삼합',
        name: (isBan ? '반합 ' : '삼합 ') + g.name,
        to: g.to,
        positions: positions,
        posText: positions.map(function (pi) { return POS[pi] + '주'; }).join('·'),
        members: g.members.map(function (m) { return BRANCHES[m].ko; }).join(''),
        complete: f.complete,
        extras: extras,
        jahwa: monthSupports ? '성립' : '불성립',
        strength: f.complete ? (monthSupports ? '높음' : '보통') : (monthSupports ? '보통' : '낮음'),
        reasons: [
          (f.complete ? '삼지가 모두 갖추어짐' : '왕지(旺支)를 포함한 두 지지로 반합'),
          '월령 ' + season.season + ': ' + g.to + jI(g.to) + ' ' + st,
          monthSupports ? '월령이 ' + g.to + jEul(g.to) + ' 도와 局이 성립' : '월령이 ' + g.to + jEul(g.to) + ' 돕지 못해 局의 힘이 약함'
        ]
      };
      if (isBan) samhap.push(item); else samhap.push(item);
    });
    /* 旺支 없는 두 지지 삼합 = 拱合(가합) */
    collect(SAMHAP).forEach(function (f) {
      if (f.complete) return;
      var g = f.group;
      var positions = f.present.map(function (m) { return idxByBranch[m][0]; }).sort(function (a, b) { return a - b; });
      var hasWang = f.present.some(function (m) { return m === g.members[g.wang]; });
      if (hasWang) return;
      samhap.push({
        type: '가합', name: '가합(拱合) ' + g.name, to: g.to,
        positions: positions, posText: positions.map(function (pi) { return POS[pi] + '주'; }).join('·'),
        members: f.present.map(function (m) { return BRANCHES[m].ko; }).join(''),
        complete: false, extras: [], jahwa: '미성립', strength: '낮음',
        reasons: ['왕지가 없어 局으로 묶이지 않고 방향만 같은 상태']
      });
    });

    collect(BANGHAP).forEach(function (f) {
      if (!f.complete) return;
      var g = f.group;
      var positions = g.members.map(function (m) { return idxByBranch[m][0]; }).sort(function (a, b) { return a - b; });
      var st = season.states[g.to];
      var monthSupports = (st === '왕' || st === '상' || monthPillar.branchEl === g.to);
      banghap.push({
        type: '방합', name: '방합 ' + g.name, to: g.to,
        positions: positions,
        posText: positions.map(function (pi) { return POS[pi] + '주'; }).join('·'),
        members: g.members.map(function (m) { return BRANCHES[m].ko; }).join(''),
        complete: true, extras: [],
        jahwa: monthSupports ? '성립' : '불성립',
        strength: monthSupports ? '높음' : '보통',
        reasons: ['같은 계절의 세 지지가 모여 방(方)을 이룸', '월령 ' + season.season + ': ' + g.to + jI(g.to) + ' ' + st]
      });
    });

    /* 육합 */
    var yukhap = [];
    YUKHAP.forEach(function (y) {
      var a = idxByBranch[y.pair[0]], b = idxByBranch[y.pair[1]];
      if (!a || !b) return;
      var st = season.states[y.to];
      var monthSupports = (st === '왕' || st === '상' || monthPillar.branchEl === y.to);
      yukhap.push({
        type: '육합', name: y.name, to: y.to,
        positions: [a[0], b[0]].sort(function (x, z) { return x - z; }),
        posText: POS[a[0]] + '주-' + POS[b[0]] + '주',
        members: BRANCHES[y.pair[0]].ko + BRANCHES[y.pair[1]].ko,
        complete: true, extras: [],
        jahwa: monthSupports ? '성립' : '합반',
        strength: monthSupports ? '보통' : '낮음',
        reasons: ['육합 성립', '월령 ' + season.season + ': ' + y.to + jI(y.to) + ' ' + st]
      });
    });

    /* 충·형·파·해 */
    function pairRelations(table, type, extraName) {
      var out = [];
      table.forEach(function (t) {
        var a = idxByBranch[t.pair[0]], b = idxByBranch[t.pair[1]];
        if (!a || !b) return;
        out.push({
          type: type, name: t.name, positions: [a[0], b[0]].sort(function (x, z) { return x - z; }),
          posText: POS[a[0]] + '주-' + POS[b[0]] + '주',
          members: BRANCHES[t.pair[0]].ko + BRANCHES[t.pair[1]].ko,
          group: t.group || null
        });
      });
      return out;
    }
    var chung = pairRelations(CHUNG, '충');
    var hyeong = pairRelations(HYEONG_PAIRS, '형');
    var pa = pairRelations(PA, '파');
    var hae = pairRelations(HAE, '해');

    /* 자형 */
    JAHYEONG.forEach(function (b) {
      var list = idxByBranch[b] || [];
      if (list.length >= 2) {
        hyeong.push({
          type: '형', name: '자형(自刑)', positions: list.slice(0, 2),
          posText: list.map(function (i) { return POS[i] + '주'; }).join('·'),
          members: BRANCHES[b].ko + BRANCHES[b].ko, group: '자형'
        });
      }
    });

    /* 삼형 완성 표시 */
    Object.keys(HYEONG3).forEach(function (g) {
      var def = HYEONG3[g];
      var have = def.members.filter(function (m) { return idxByBranch[m]; });
      if (have.length === 3) {
        var positions = def.members.map(function (m) { return idxByBranch[m][0]; }).sort(function (a, b) { return a - b; });
        hyeong.push({
          type: '형', name: def.name, positions: positions,
          posText: positions.map(function (i) { return POS[i] + '주'; }).join('·'),
          members: def.members.map(function (m) { return BRANCHES[m].ko; }).join(''),
          group: g, samhyeong: true
        });
      }
    });

    /* 같은 쌍에 합과 파/형이 겹치는 경우 */
    var overlaps = [];
    function pairId(a, b) { return Math.min(a, b) + ':' + Math.max(a, b); }
    var hapPairs = {};
    yukhap.forEach(function (y) { hapPairs[pairId(y.positions[0], y.positions[1])] = '육합'; });
    pa.forEach(function (p) { var k = pairId(p.positions[0], p.positions[1]); if (hapPairs[k]) overlaps.push(POS[p.positions[0]] + '-' + POS[p.positions[1]] + ' 지지에 육합과 파가 겹침'); });
    hyeong.forEach(function (h) { var k = pairId(h.positions[0], h.positions[1]); if (hapPairs[k]) overlaps.push(POS[h.positions[0]] + '-' + POS[h.positions[1]] + ' 지지에 육합과 형이 겹침'); });
    chung.forEach(function (c) { var k = pairId(c.positions[0], c.positions[1]); if (hapPairs[k]) overlaps.push(POS[c.positions[0]] + '-' + POS[c.positions[1]] + ' 지지에 육합과 충이 겹침(합이 충을 푼다/합이 묶인다로 해석 갈림)'); });

    return {
      stemHap: stemHap, samhap: samhap, banghap: banghap, yukhap: yukhap,
      chung: chung, hyeong: hyeong, pa: pa, hae: hae, overlaps: overlaps,
      all: [].concat(stemHap, samhap, banghap, yukhap, chung, hyeong, pa, hae)
    };
  }

  /* 관계 보정: 합화 변환 + 충형파해 감소 */
  function applyRelations(units, rel) {
    var stemConv = {}, stemMul = {}, branchConv = {}, branchMul = {};
    function mul(map, idx, f) { map[idx] = (map[idx] == null ? 1 : map[idx]) * f; }

    rel.stemHap.forEach(function (h) {
      if (h.jahwa === '성립') {
        h.positions.forEach(function (i) { stemConv[i] = { to: h.to, share: 0.7 }; });
      } else if (h.jahwa === '합반') {
        h.positions.forEach(function (i) { mul(stemMul, i, 0.9); });
      }
    });
    rel.samhap.forEach(function (h) {
      var share = h.type === '삼합' ? (h.jahwa === '성립' ? 0.35 : 0.22)
        : h.type === '반합' ? (h.jahwa === '성립' ? 0.22 : 0.14)
          : 0.08;
      h.positions.forEach(function (i) { branchConv[i] = { to: h.to, share: share }; });
    });
    rel.banghap.forEach(function (h) {
      h.positions.forEach(function (i) { branchConv[i] = { to: h.to, share: h.jahwa === '성립' ? 0.3 : 0.18 }; });
    });
    rel.yukhap.forEach(function (h) {
      h.positions.forEach(function (i) { branchConv[i] = { to: h.to, share: h.jahwa === '성립' ? 0.2 : 0.1 }; });
    });
    rel.chung.forEach(function (c) { c.positions.forEach(function (i) { mul(branchMul, i, 0.78); }); });
    rel.hyeong.forEach(function (c) { c.positions.forEach(function (i) { mul(branchMul, i, 0.92); }); });
    rel.pa.forEach(function (c) { c.positions.forEach(function (i) { mul(branchMul, i, 0.92); }); });
    rel.hae.forEach(function (c) { c.positions.forEach(function (i) { mul(branchMul, i, 0.96); }); });

    var out = [];
    units.forEach(function (u) {
      var conv, m = 1;
      if (u.type === 'stem') {
        conv = stemConv[u.idx];
        m = stemMul[u.idx] == null ? 1 : stemMul[u.idx];
      } else {
        conv = branchConv[u.idx];
        m = branchMul[u.idx] == null ? 1 : branchMul[u.idx];
      }
      m = Math.max(0.55, m);
      var w = u.weight * m;
      if (conv) {
        out.push({
          type: u.type, pos: u.pos, idx: u.idx, element: conv.to,
          weight: w * conv.share, stem: u.stem, role: u.role, converted: true
        });
        out.push({
          type: u.type, pos: u.pos, idx: u.idx, element: u.element,
          weight: w * (1 - conv.share), stem: u.stem, role: u.role
        });
      } else {
        out.push({
          type: u.type, pos: u.pos, idx: u.idx, element: u.element,
          weight: w, stem: u.stem, role: u.role
        });
      }
    });
    return out;
  }

  /* ---------- 외부 간지(대운·세운·월운·일진)와 원국의 관계 ----------
   * PHASE 4가 운(運)의 간지를 원국에 얹어 합·충·형·파·해를 판정할 때 쓴다.
   * 원국 내부 관계(detectRelations)와 같은 표를 쓰되, 상대가 하나뿐이라
   * 위치쌍 대신 '어느 기둥과 얽혔는지'를 남긴다.
   */
  function relateExternal(result, ext) {
    if (!result || !result.ok) return null;
    var pillars = buildPillars(result);
    var dayStem = result.pillars.day.stem;
    var idxByBranch = {};
    pillars.forEach(function (p) {
      (idxByBranch[p.branch] = idxByBranch[p.branch] || []).push(p);
    });
    var out = {
      stem: ext.stem, branch: ext.branch,
      stemKo: STEMS[ext.stem].ko, stemHanja: STEMS[ext.stem].hanja,
      branchKo: BRANCHES[ext.branch].ko, branchHanja: BRANCHES[ext.branch].hanja,
      stemElement: STEMS[ext.stem].el, branchElement: BRANCHES[ext.branch].el,
      stemGod: tenGodOf(dayStem, ext.stem),
      branchGod: tenGodOf(dayStem, BRANCHES[ext.branch].hidden[0][0]),
      items: [], counts: {},
      hap: [], chung: [], hyeong: [], pa: [], hae: [], geuk: []
    };
    var bucketOf = {
      '천간합': out.hap, '육합': out.hap, '삼합': out.hap, '반합': out.hap, '방합': out.hap, '가합': out.hap,
      '충': out.chung, '형': out.hyeong, '파': out.pa, '해': out.hae, '천간극': out.geuk
    };
    function add(kind, name, withLabel, note) {
      var it = { type: kind, name: name, with: withLabel, note: note || '' };
      out.items.push(it);
      out.counts[kind] = (out.counts[kind] || 0) + 1;
      if (bucketOf[kind]) bucketOf[kind].push(it);
    }
    function posLabel(p) { return p.pos + '주 ' + p.branchKo + '(' + p.branchHanja + ')'; }

    /* 천간: 합은 원국 모든 천간과, 극은 일간과의 관계만 본다 */
    pillars.forEach(function (p) {
      var def = STEM_HAP[pairKey(ext.stem, p.stem)];
      if (def) {
        add('천간합', STEMS[ext.stem].ko + STEMS[p.stem].ko + '합', p.pos + '주 ' + p.stemKo + '(' + p.stemHanja + ')',
          '화 ' + HANJA[def.to] + '(' + def.to + ') 가능 — 인접·월령에 따라 성립 판단');
      }
    });
    var dEl = STEMS[dayStem].el, xEl = STEMS[ext.stem].el;
    if (dayStem !== ext.stem && !STEM_HAP[pairKey(ext.stem, dayStem)]) {
      if (CTL[xEl] === dEl) {
        add('천간극', STEMS[ext.stem].ko + ' → ' + STEMS[dayStem].ko + ' 극', '일간 ' + STEMS[dayStem].ko + '(' + STEMS[dayStem].hanja + ')',
          '운의 기운이 일간을 누름 — 일간 기준 ' + tenGodOf(dayStem, ext.stem));
      } else if (CTL[dEl] === xEl) {
        add('천간극', STEMS[dayStem].ko + ' → ' + STEMS[ext.stem].ko + ' 극', '일간이 운의 기운을 씀',
          '일간이 운의 기운을 소모함 — 일간 기준 ' + tenGodOf(dayStem, ext.stem));
      }
    }

    /* 지지: 육합·충·형·파·해 + 자형 */
    pillars.forEach(function (p) {
      var a = ext.branch, b = p.branch;
      YUKHAP.forEach(function (y) {
        if ((y.pair[0] === a && y.pair[1] === b) || (y.pair[1] === a && y.pair[0] === b)) {
          add('육합', y.name, posLabel(p), '묶이는 관계 — 화 ' + HANJA[y.to] + '(' + y.to + ') 가능');
        }
      });
      CHUNG.forEach(function (c) {
        if ((c.pair[0] === a && c.pair[1] === b) || (c.pair[1] === a && c.pair[0] === b)) {
          add('충', c.name, posLabel(p), '서로 부딪히는 관계 — 이동·변화의 신호');
        }
      });
      HYEONG_PAIRS.forEach(function (h) {
        if ((h.pair[0] === a && h.pair[1] === b) || (h.pair[1] === a && h.pair[0] === b)) {
          add('형', h.name, posLabel(p), '마찰·절차 문제로 해석');
        }
      });
      if (a === b && JAHYEONG.indexOf(a) >= 0) {
        add('형', '자형(自刑)', posLabel(p), '같은 기운이 겹쳐 스스로를 소모하는 관계');
      }
      PA.forEach(function (x) {
        if ((x.pair[0] === a && x.pair[1] === b) || (x.pair[1] === a && x.pair[0] === b)) {
          add('파', x.name, posLabel(p), '합을 깨거나 어긋나게 하는 관계');
        }
      });
      HAE.forEach(function (x) {
        if ((x.pair[0] === a && x.pair[1] === b) || (x.pair[1] === a && x.pair[0] === b)) {
          add('해', x.name, posLabel(p), '은근한 방해로 해석');
        }
      });
    });

    /* 삼합·방합: 운의 지지가 원국의 둘을 채워 局을 완성하는 경우 */
    SAMHAP.forEach(function (g) {
      if (g.members.indexOf(ext.branch) < 0) return;
      var others = g.members.filter(function (m) { return m !== ext.branch; });
      var have = others.filter(function (m) { return idxByBranch[m]; });
      var wangBranch = g.members[g.wang];
      if (have.length === 2) {
        add('삼합', '삼합 ' + g.name, have.map(function (m) { return BRANCHES[m].ko; }).join('·'),
          '운의 지지가 두 지지를 채워 局 완성');
      } else if (have.length === 1 && (ext.branch === wangBranch || have[0] === wangBranch)) {
        add('반합', '반합 ' + g.name, BRANCHES[have[0]].ko, '왕지를 포함한 두 지지의 半合');
      } else if (have.length === 1) {
        add('가합', '가합 ' + g.name, BRANCHES[have[0]].ko, '왕지가 없어 방향만 같은 상태');
      }
    });
    BANGHAP.forEach(function (g) {
      if (g.members.indexOf(ext.branch) < 0) return;
      var others = g.members.filter(function (m) { return m !== ext.branch; });
      var have = others.filter(function (m) { return idxByBranch[m]; });
      if (have.length === 2) {
        add('방합', '방합 ' + g.name, have.map(function (m) { return BRANCHES[m].ko; }).join('·'),
          '같은 계절의 세 지지가 모여 方 완성');
      }
    });

    var parts = [];
    ['천간합', '천간극', '육합', '삼합', '반합', '방합', '가합', '충', '형', '파', '해'].forEach(function (k) {
      if (out.counts[k]) parts.push(k.replace('천간', '') + ' ' + out.counts[k]);
    });
    out.summary = parts.join(' · ');
    out.hasAny = out.items.length > 0;
    return out;
  }

  /* ---------- 신강·신약 ---------- */
  function strengthOf(ctx) {
    var dayEl = ctx.dayEl;
    var ratio = ctx.ratio;
    var dayPillar = ctx.dayPillar;
    var monthPillar = ctx.monthPillar;

    /* 득령: 월지 본기 오행이 일간과 같거나 생하는가 */
    var mainEl = monthPillar.hidden[0].element;
    var deukryeong = { ok: false, score: 0, kind: '-', label: '실령', reason: '' };
    if (mainEl === dayEl) {
      deukryeong = { ok: true, score: 40, kind: '비겁', label: '득령', reason: '월지 본기 ' + HANJA[mainEl] + '(' + mainEl + ')' + jI(mainEl) + ' 일간과 같은 오행' };
    } else if (GEN[mainEl] === dayEl) {
      deukryeong = { ok: true, score: 36, kind: '인성', label: '득령', reason: '월지 본기 ' + HANJA[mainEl] + '(' + mainEl + ')' + jI(mainEl) + ' 일간을 生(인성)' };
    } else {
      var sub = monthPillar.hidden.slice(1).filter(function (h) { return h.element === dayEl || GEN[h.element] === dayEl; });
      if (sub.length) {
        deukryeong = {
          ok: true, score: 18, kind: sub[0].element === dayEl ? '비겁(지장간)' : '인성(지장간)',
          label: '득령(약)', reason: '월지 본기가 아닌 지장간 ' + HANJA[sub[0].element] + '(' + sub[0].element + ')' + jI(sub[0].element) + ' 일간을 도움'
        };
      } else {
        var state = ctx.season.states[dayEl];
        deukryeong.reason = '월지 본기 ' + HANJA[mainEl] + '(' + mainEl + ')' + jI(mainEl) + ' 일간을 돕지 않음 · 계절상 일간은 ' + state;
      }
    }

    /* 득지: 일지에 통근 */
    var dayRoot = rootsOf(ctx.dayStem, [dayPillar]);
    var deukji = { ok: false, score: 0, depth: dayRoot.depth, label: '실지', reason: '' };
    if (dayRoot.depth === '본기') deukji = { ok: true, score: 25, depth: '본기', label: '득지', reason: '일지 ' + dayPillar.branchKo + '의 정기와 같은 오행으로 통근' };
    else if (dayRoot.depth === '중기') deukji = { ok: true, score: 21, depth: '중기', label: '득지', reason: '일지 ' + dayPillar.branchKo + '의 중기와 같은 오행으로 통근' };
    else if (dayRoot.depth === '여기') deukji = { ok: true, score: 16, depth: '여기', label: '득지(약)', reason: '일지 ' + dayPillar.branchKo + '의 여기와 같은 오행으로 얕게 통근' };
    else if (GEN[dayPillar.hidden[0].element] === dayEl) deukji = { ok: false, score: 8, depth: '무근', label: '실지(생조)', reason: '일지 ' + dayPillar.branchKo + '에 통근하지 못하고 인성의 生만 받음' };
    else deukji = { ok: false, score: 0, depth: '무근', label: '실지', reason: '일지 ' + dayPillar.branchKo + '에 일간의 뿌리가 없음' };

    /* 득세: 비겁·인성 세력 */
    var biEl = dayEl, inEl = GEN_BY[dayEl];
    var allyRatio = round(ratio[biEl] + ratio[inEl], 1);
    var deukse = { ok: false, score: 0, ratio: allyRatio, label: '실세', reason: '' };
    if (allyRatio >= 55) deukse = { ok: true, score: 35, ratio: allyRatio, label: '득세', reason: '비겁·인성 세력 ' + round(allyRatio, 1) + '%로 압도적' };
    else if (allyRatio >= 45) deukse = { ok: true, score: 28, ratio: allyRatio, label: '득세', reason: '비겁·인성 세력 ' + round(allyRatio, 1) + '%로 우세' };
    else if (allyRatio >= 35) deukse = { ok: false, score: 21, ratio: allyRatio, label: '득세(약)', reason: '비겁·인성 세력 ' + round(allyRatio, 1) + '%로 반반' };
    else if (allyRatio >= 25) deukse = { ok: false, score: 14, ratio: allyRatio, label: '실세', reason: '비겁·인성 세력 ' + round(allyRatio, 1) + '%로 열세' };
    else deukse = { ok: false, score: 7, ratio: allyRatio, label: '실세', reason: '비겁·인성 세력 ' + round(allyRatio, 1) + '%로 거의 없음' };

    var total = deukryeong.score + deukji.score + deukse.score;
    var trad = verdictOf(total, 'traditional');

    /* 현대 세력 비례 판정 */
    var modern = verdictOf(allyRatio, 'modern');

    var agree = trad.key === modern.key;
    return {
      deukryeong: deukryeong, deukji: deukji, deukse: deukse,
      traditional: { score: total, key: trad.key, label: trad.label, band: trad.band },
      modern: { ratio: round(allyRatio, 1), key: modern.key, label: modern.label, band: modern.band },
      allyRatio: allyRatio,
      opponentRatio: round(100 - allyRatio, 1),
      agree: agree,
      verdict: trad.key,
      verdictBasis: agree ? '정통·현대 두 방식 일치' : '정통 3요소 기준(현대 판정과 갈림)',
      candidates: agree ? [trad.key] : [trad.key, modern.key],
      groups: {
        biGyeop: { element: biEl, ratio: round(ratio[biEl], 1) },
        inSeong: { element: inEl, ratio: round(ratio[inEl], 1) },
        sikSang: { element: GEN[dayEl], ratio: round(ratio[GEN[dayEl]], 1) },
        jaeSeong: { element: CTL[dayEl], ratio: round(ratio[CTL[dayEl]], 1) },
        gwanSeong: { element: CTL_BY[dayEl], ratio: round(ratio[CTL_BY[dayEl]], 1) }
      }
    };
  }

  function verdictOf(v, mode) {
    var t = mode === 'traditional'
      ? [[78, '태왕', '태강'], [60, '신강', '강'], [45, '중화', '중화'], [28, '신약', '약'], [-1, '태약', '태약']]
      : [[62, '태왕', '태강'], [52, '신강', '강'], [44, '중화', '중화'], [34, '신약', '약'], [-1, '태약', '태약']];
    for (var i = 0; i < t.length; i++) {
      if (v >= t[i][0]) return { key: t[i][1], label: t[i][1], band: t[i][2] };
    }
    return { key: '태약', label: '태약', band: '태약' };
  }

  /* 종격 후보 */
  function jonggyeokOf(ctx, st) {
    var dayEl = ctx.dayEl, r = ctx.ratio;
    var rootDepth = rootsOf(ctx.dayStem, ctx.pillars).depth;
    var jae = CTL[dayEl], gwan = CTL_BY[dayEl], sik = GEN[dayEl], inEl = GEN_BY[dayEl];
    var out = { candidate: false, type: null, strength: '낮음', conditions: [], caveats: [] };

    if (st.allyRatio >= 70 && st.traditional.score >= 78) {
      out = {
        candidate: true, type: '종왕격(從旺格)·종강격 후보', strength: st.allyRatio >= 78 ? '보통' : '낮음',
        conditions: ['비겁·인성 세력 ' + round(st.allyRatio, 1) + '%', '정통 점수 ' + st.traditional.score + '/100'],
        caveats: ['종격은 상대 세력이 거의 없고 일간이 월령의 지원을 받을 때 성립한다는 설이 일반적입니다.',
          '이 사주는 인성(생조)이 강한 구조라 종왕보다 신강으로 보는 학파가 더 많습니다.']
      };
      return out;
    }
    if (st.allyRatio <= 22 && rootDepth === '무근' && st.traditional.score <= 30) {
      var cands = [
        { el: jae, name: '종재격(從財格)' },
        { el: gwan, name: '종살격(從殺格)' },
        { el: sik, name: '종아격(從兒格)' }
      ].sort(function (a, b) { return r[b.el] - r[a.el]; });
      var top = cands[0];
      out = {
        candidate: true, type: top.name + ' 후보', strength: r[top.el] >= 45 ? '보통' : '낮음',
        conditions: ['일간 무근', '비겁·인성 세력 ' + round(st.allyRatio, 1) + '%', top.el + ' 세력 ' + round(r[top.el], 1) + '%로 최강'],
        caveats: ['종격은 학파 간 이견이 큰 영역입니다. 재성·관성·식상이 한쪽으로 쏠리고 일간이 완전히 무력할 때만 성립합니다.',
          '일간의 뿌리가 조금이라도 있으면 정격(신약)으로 봅니다.']
      };
    }
    return out;
  }

  /* ---------- 격국 ---------- */
  var GYEOK_HANJA = {
    정관격: '正官格', 편관격: '偏官格', 정재격: '正財格', 편재격: '偏財格',
    정인격: '正印格', 편인격: '偏印格', 식신격: '食神格', 상관격: '傷官格',
    건록격: '建祿格', 양인격: '羊刃格', 비견격: '比肩格', 겁재격: '劫財格'
  };

  function gyeokgukOf(ctx) {
    var monthP = ctx.monthPillar;
    var dayStem = ctx.dayStem;
    var stage = MR.stageOf(dayStem, monthP.branch);
    var main = monthP.hidden[0];
    /* 천간 자리 (일간은 투출 판정의 기준이므로 제외) */
    var stemSlots = [];
    ctx.pillars.forEach(function (p) {
      if (p.pos !== '일') stemSlots.push({ pos: p.pos, stem: p.stem });
    });

    function transparencyOf(hidden) {
      var exact = stemSlots.filter(function (s) { return s.stem === hidden.stem; })
        .map(function (s) { return { pos: s.pos, viaDay: false }; });
      var sameEl = stemSlots.filter(function (s) {
        return s.stem !== hidden.stem && STEMS[s.stem].el === hidden.element;
      }).map(function (s) { return { pos: s.pos, stem: s.stem }; });
      return { exact: exact, sameEl: sameEl };
    }

    var result = {
      name: null, hanja: null, type: '내격', basis: '', strength: '보통',
      monthBranch: monthP.branchKo, monthHanja: monthP.branchHanja,
      mainStem: main.stemKo + '(' + main.stemHanja + ')', mainRole: main.role,
      mainTenGod: tenGodOf(dayStem, main.stem),
      detail: [], alternatives: [], support: [], breaks: []
    };

    /* 1) 건록·양인: 월지가 일간의 임관·제왕 */
    if (stage.index === 3) {
      result.name = '건록격'; result.hanja = GYEOK_HANJA['건록격'];
      result.basis = '월지 ' + monthP.branchKo + bI(monthP.branchKo) + ' 일간 ' + STEMS[dayStem].ko + '의 녹(임관지)';
      result.strength = '높음';
      result.detail.push('일간이 월지에서 건록을 얻어 자립하는 구조');
    } else if (stage.index === 4) {
      result.name = '양인격'; result.hanja = GYEOK_HANJA['양인격'];
      result.basis = '월지 ' + monthP.branchKo + bI(monthP.branchKo) + ' 일간 ' + STEMS[dayStem].ko + '의 제왕지(양인)';
      result.strength = '높음';
      result.detail.push('기세가 강한 양인을 관성·식상으로 제어하는 것이 관건');
    } else {
      /* 2) 정격: 월지 지장간 투출 우선순위
       *     (1순위) 그대로 투출 — 본기 → 중기 → 여기
       *     (2순위) 같은 오행(동기) 천간으로 투출 — 본기 → 중기 → 여기 */
      var chosen = null;
      ['exact', 'sameEl'].forEach(function (mode) {
        if (chosen) return;
        for (var i = 0; i < monthP.hidden.length; i++) {
          var h = monthP.hidden[i];
          var tr = transparencyOf(h);
          if (mode === 'exact' ? tr.exact.length : (!tr.exact.length && tr.sameEl.length)) {
            chosen = { hidden: h, tr: tr, index: i };
            break;
          }
        }
      });
      var god;
      if (chosen) {
        god = tenGodOf(dayStem, chosen.hidden.stem);
        result.basis = '월지 ' + monthP.branchKo + '의 ' + chosen.hidden.role + ' ' +
          chosen.hidden.stemKo + '(' + HANJA[chosen.hidden.element] + ')' + jI(chosen.hidden.element) + ' ' +
          (chosen.tr.exact.length ? '천간에 그대로 투출' : '같은 오행의 천간으로 투출') +
          ' → ' + god;
        result.strength = chosen.index === 0
          ? (chosen.tr.exact.length ? '높음' : '보통')
          : chosen.index === 1 ? '보통' : '낮음';
        result.detail.push('월지 본기 ' + main.stemKo + '(' + HANJA[main.element] + ') 기준 십성은 ' + tenGodOf(dayStem, main.stem));
        if (chosen.index > 0) result.detail.push('본기 ' + main.stemKo + '가 천간에 드러나지 않아 ' + chosen.hidden.role + '를 사용');
        if (!chosen.tr.exact.length) result.detail.push('정확히 같은 천간은 아니고 같은 오행(동기)의 천간이 있어 투출로 인정 — 학파에 따라 불인정 가능');
      } else {
        god = tenGodOf(dayStem, main.stem);
        result.basis = '월지 ' + monthP.branchKo + ' 본기 ' + main.stemKo + '(' + HANJA[main.element] + ')' + jI(main.element) + ' 천간에 투출하지 않아 본기 십성으로 격을 삼음 → ' + god;
        result.strength = '보통';
        result.detail.push('월지 본기의 십성 ' + god + '를 격으로 보는 방식(투출이 없을 때의 원칙)');
      }
      var baseName = god + '격';
      result.name = baseName;
      result.hanja = GYEOK_HANJA[baseName] || '';
      if (god === '편관') result.detail.push('편관격은 칠살격(七殺格)이라고도 합니다');

      /* 대안 격 */
      monthP.hidden.forEach(function (h, idx) {
        if (chosen && idx === chosen.index) return;
        var tr = transparencyOf(h);
        var g = tenGodOf(dayStem, h.stem);
        if (tr.exact.length || tr.sameEl.length) {
          result.alternatives.push({
            name: g + '격', god: g,
            reason: '월지 ' + h.role + ' ' + h.stemKo + '(' + HANJA[h.element] + ')' + jI(h.element) + ' ' + (tr.exact.length ? '천간에 투출' : '동기 천간으로 투출') + ' — 학파에 따라 이 격을 쓸 수 있음',
            strength: tr.exact.length ? '보통' : '낮음'
          });
        }
      });
      if (chosen && chosen.index !== 0) {
        var gMain = tenGodOf(dayStem, main.stem);
        result.alternatives.push({
          name: gMain + '격', god: gMain, strength: '보통',
          reason: '월지 본기 ' + main.stemKo + '(' + HANJA[main.element] + ') 기준 — 본기 우선 원칙을 엄격히 적용하는 학파의 판정'
        });
      }
      if (!result.alternatives.length) {
        var g2 = tenGodOf(dayStem, main.stem);
        result.alternatives.push({ name: '월지 본기 기준 ' + g2 + '격', god: g2, reason: '투출이 없어 본기 십성만으로 판단', strength: '낮음' });
      }
    }

    /* 성격·파격 요인 */
    var presentStemGods = {};
    stemSlots.forEach(function (s) { presentStemGods[tenGodOf(dayStem, s.stem)] = true; });
    var g = result.name ? result.name.replace('격', '') : '';
    var r = ctx.ratio;

    if (g === '정관' && presentStemGods['정인']) result.support.push('관인상생(官印相生) — 정관이 인성을 생해 관을 받들 구조');
    if (g === '편관' && presentStemGods['정인']) result.support.push('살인상생(殺印相生) — 편관의 압박을 인성이 완충');
    if (g === '식신' && (presentStemGods['정재'] || presentStemGods['편재'])) result.support.push('식신생재(食神生財) — 식신이 재성을 생하는 흐름');
    if ((g === '정재' || g === '편재') && (presentStemGods['정관'] || presentStemGods['편관'])) result.support.push('재생관(財生官) — 재성이 관성을 받침');
    if (g === '상관' && (presentStemGods['정인'] || presentStemGods['편인'])) result.support.push('상관패인(傷官佩印) — 상관의 날카로움을 인성이 제어');
    if (r[GEN[ctx.dayEl]] >= 20 && result.support.length === 0) result.support.push('식상 세력 ' + round(r[GEN[ctx.dayEl]], 1) + '%로 일간의 기운이 설기되는 구조');

    if (g === '상관' && presentStemGods['정관']) result.breaks.push('상관견관(傷官見官) — 상관과 정관이 함께 드러나 관이 상함');
    if (presentStemGods['편인'] && (g === '식신' || presentStemGods['식신'])) result.breaks.push('효신탈식(梟神奪食) — 편인이 식신을 빼앗는 구조');
    if (r[ctx.dayEl] + r[GEN_BY[ctx.dayEl]] >= 50 && r[CTL[ctx.dayEl]] > 0) result.breaks.push('군겁쟁재(群劫爭財) 가능성 — 비겁·인성이 강해 재성을 다투는 구조');
    if (r[CTL[ctx.dayEl]] >= 30 && ctx.ratio[ctx.dayEl] + ctx.ratio[GEN_BY[ctx.dayEl]] < 35) result.breaks.push('재다신약(財多身弱) — 재성이 많아 일간이 감당하기 어려운 구조');
    if (presentStemGods['정관'] && presentStemGods['편관']) result.breaks.push('관살혼잡(官殺混雜) — 정관과 편관이 함께 있어 관의 역할이 흐려짐');
    ctx.relations.chung.concat(ctx.relations.hyeong, ctx.relations.pa).forEach(function (c) {
      c.positions.forEach(function (pi) {
        if (ctx.pillars[pi] && ctx.pillars[pi].pos === '월') {
          var txt = '월지 ' + ctx.monthPillar.branchKo + bI(ctx.monthPillar.branchKo) + ' ' + c.type + '의 영향을 받아 격의 뿌리가 흔들림';
          if (result.breaks.indexOf(txt) < 0) result.breaks.push(txt);
        }
      });
    });

    if (!result.support.length) result.support.push('뚜렷한 성격(成格) 요인을 규칙만으로는 찾지 못함 — 해석자의 판단이 필요한 영역');
    /* 특격 후보 */
    var special = [];
    if (ctx.relations.stemHap.some(function (h) { return h.jahwa === '성립'; })) {
      special.push('화격(化格) 후보 — 천간합이 성립해 일간의 오행이 변했다고 보는 학파가 있음');
    }
    var maxEl = ELEMENTS.slice().sort(function (a, b) { return r[b] - r[a]; })[0];
    if (r[maxEl] >= 55) special.push('일행득기격(一行得氣格) 후보 — ' + maxEl + ' 세력 ' + round(r[maxEl], 1) + '%로 한쪽에 쏠림');
    result.special = special;
    result.caveats = [
      '격국은 월지 본기·투출을 기준으로 한 자평진전식 판정입니다. 현대 실전 명리에서는 월지의 합·충, 일간의 강약을 함께 보아 격을 다시 정하는 경우가 많습니다.',
      '투출을 같은 오행까지 인정할지, 중기·여기를 쓸지에 따라 격이 달라집니다.'
    ];
    return result;
  }

  /* ---------- 용신 ---------- */
  function helpersOf(y, ratio) {
    var hee = GEN_BY[y];
    var gi = CTL_BY[y];
    var gu = CTL_BY[hee];
    var han = ELEMENTS.filter(function (e) { return [y, hee, gi, gu].indexOf(e) < 0; });
    return {
      hee: { element: hee, ratio: round(ratio[hee], 1) },
      gi: { element: gi, ratio: round(ratio[gi], 1) },
      gu: { element: gu, ratio: round(ratio[gu], 1) },
      han: han.map(function (e) { return { element: e, ratio: round(ratio[e], 1) }; })
    };
  }

  function eokbuOf(ctx, st) {
    var d = ctx.dayEl, r = ctx.ratio;
    var sik = GEN[d], jae = CTL[d], gwan = CTL_BY[d], inEl = GEN_BY[d], bi = d;
    var strong = st.verdict === '신강' || st.verdict === '태왕';
    var weak = st.verdict === '신약' || st.verdict === '태약';
    var cands = [];
    var reasons = [];
    var element, strength, score, alternatives = [];

    if (strong) {
      var s1 = 30 + (r[bi] - 20) * 0.8 - (r[sik] > 30 ? 12 : 0);
      var s2 = 25 + (r[inEl] - 15) * 0.7 + (r[jae] < 18 ? 5 : 0);
      var s3 = 20 + (r[bi] - 25) * 0.6 + (r[gwan] >= 12 ? 6 : -6);
      cands = [{ el: sik, god: '식상', score: s1 }, { el: jae, god: '재성', score: s2 }, { el: gwan, god: '관성', score: s3 }];
      cands.sort(function (a, b) { return b.score - a.score; });
      element = cands[0].el;
      score = cands[0].score;
      reasons.push('일간이 ' + st.verdict + '이므로 기운을 설기(식상)하거나 소모(재성)·제어(관성)하는 오행이 필요');
      reasons.push(cands[0].god + '(' + HANJA[cands[0].el] + ')이 가장 적합 — 현재 세력 ' + round(r[cands[0].el], 1) + '%');
      if (r[cands[0].el] >= 30) reasons.push('다만 ' + cands[0].god + '이 이미 ' + round(r[cands[0].el], 1) + '%로 많아 추가 이득이 제한적');
      alternatives = cands.slice(1).map(function (c) { return { element: c.el, tenGod: c.god, reason: c.god + '로 보는 대안 — 세력 ' + round(r[c.el], 1) + '%' }; });
      strength = (st.verdict === '태왕' || st.traditional.score >= 70) ? '높음' : '보통';
      if (Math.abs(cands[0].score - cands[1].score) < 4) strength = '보통';
    } else if (weak) {
      var w1 = 35 + (r[gwan] - 10) * 0.8 - (r[inEl] > 30 ? 12 : 0);
      var w2 = 25 + (r[jae] - 20) * 0.8 + (r[inEl] < 10 ? 6 : 0);
      cands = [{ el: inEl, god: '인성', score: w1 }, { el: bi, god: '비겁', score: w2 }];
      cands.sort(function (a, b) { return b.score - a.score; });
      element = cands[0].el;
      score = cands[0].score;
      reasons.push('일간이 ' + st.verdict + '이므로 생조(인성)하거나 힘을 보태는(비겁) 오행이 필요');
      reasons.push(cands[0].god + '(' + HANJA[cands[0].el] + ')이 가장 적합 — 현재 세력 ' + round(r[cands[0].el], 1) + '%');
      if (r[inEl] >= 30) reasons.push('다만 인성이 이미 ' + round(r[inEl], 1) + '%로 많아 비겁으로 보는 학파도 있음');
      alternatives = cands.slice(1).map(function (c) { return { element: c.el, tenGod: c.god, reason: c.god + '로 보는 대안 — 세력 ' + round(r[c.el], 1) + '%' }; });
      strength = (st.verdict === '태약' || st.traditional.score <= 30) ? '높음' : '보통';
    } else {
      /* 중화: 가장 약한 오행 또는 통관 필요 오행을 후보로 */
      var sorted = ELEMENTS.slice().sort(function (a, b) { return r[a] - r[b]; });
      element = sorted[0];
      score = 20;
      reasons.push('일간이 중화에 가까워 억부만으로 용신이 뚜렷하게 정해지지 않음');
      reasons.push('가장 약한 ' + HANJA[sorted[0]] + '(' + sorted[0] + ', ' + round(r[sorted[0]], 1) + '%)를 보완하는 관점이 참고가 됨');
      alternatives = sorted.slice(1, 3).map(function (e) {
        return { element: e, tenGod: elementRoleOf(d, e), reason: '차선 후보 — 세력 ' + round(r[e], 1) + '%' };
      });
      strength = '낮음';
    }

    var helpers = helpersOf(element, r);
    var redTeam = [];
    if (!st.agree) {
      redTeam.push('신강·신약 판정이 갈립니다(정통 ' + st.traditional.label + ' / 현대 ' + st.modern.label + '). 억부용신의 방향 자체가 학파에 따라 뒤집힐 수 있습니다.');
    }
    if (st.verdict === '중화') {
      redTeam.push('중화 경계라 억부용신의 실익이 적고, 조후·통관을 우선하는 학파의 해석이 더 설득력 있을 수 있습니다.');
    }
    if (ctx.jong && ctx.jong.candidate) {
      redTeam.push('종격 후보(' + ctx.jong.type + ')로 보면 억부용신 대신 종격의 從神을 써야 하므로 결론이 달라집니다.');
    }
    if (ctx.relations.stemHap.some(function (h) { return h.jahwa === '성립'; }) || ctx.relations.samhap.some(function (h) { return h.jahwa === '성립'; })) {
      redTeam.push('합화가 성립했다고 보면 오행 자체가 바뀌어 세력 계산과 용신이 달라집니다(합화 불성립설도 있음).');
    }
    if (ctx.pillars.length === 3) {
      redTeam.push('출생시간을 몰라 삼주로 계산했습니다. 시주에 따라 일간의 세력과 용신이 달라질 수 있습니다.');
    }
    var modernEls = [];
    if (!st.agree) {
      var mStrong = ['신강', '태왕'].indexOf(st.modern.key) >= 0;
      var mWeak = ['신약', '태약'].indexOf(st.modern.key) >= 0;
      modernEls = mStrong ? [sik, jae, gwan] : mWeak ? [inEl, bi] : [ELEMENTS.slice().sort(function (a, b) { return r[a] - r[b]; })[0]];
      redTeam.push('현대 세력 비례 판정은 ‘' + st.modern.label + '’입니다. 그 기준을 따르면 ' + modernEls.map(function (e) { return HANJA[e] + '(' + e + ')'; }).join('·') + ' 쪽이 용신 후보가 됩니다.');
    }
    redTeam.push('억부용신은 신강·신약 판정에 전적으로 의존합니다. 판정이 바뀌면 용신도 바뀝니다.');

    return {
      element: element, hanja: HANJA[element], tenGod: elementRoleOf(d, element),
      strength: strength, score: round(score, 1),
      reasons: reasons, alternatives: alternatives, helpers: helpers, redTeam: redTeam,
      modernAlt: { verdict: st.modern.label, elements: modernEls }
    };
  }

  function johuOf(ctx) {
    var season = ctx.season;
    var r = ctx.ratio;
    var need = [], element, secondary = null, strength, reasons = [];
    var tempTxt = season.temp === '한' ? '한랭' : season.temp === '열' ? '조열' : season.temp === '량' ? '서늘' : '온화';
    var humTxt = season.hum === '습' ? '습함' : season.hum === '조' ? '건조함' : '보통';

    if (season.temp === '한') {
      element = '화';
      secondary = '목';
      reasons.push('겨울·한랭한 계절(월지 ' + ctx.monthPillar.branchKo + ') → 火로 데워야 함');
    } else if (season.temp === '열') {
      element = '수';
      secondary = '금';
      reasons.push('여름·조열한 계절(월지 ' + ctx.monthPillar.branchKo + ') → 水로 식혀야 함');
    } else if (season.temp === '량' || season.hum === '조') {
      element = '수';
      secondary = '화';
      reasons.push('서늘하고 건조한 계절(월지 ' + ctx.monthPillar.branchKo + ') → 水로 윤택하게, 火로 온기를 보충');
    } else if (season.hum === '습') {
      element = '화';
      secondary = '목';
      reasons.push('습한 계절(월지 ' + ctx.monthPillar.branchKo + ') → 火로 습기를 말림');
    } else {
      element = '화';
      secondary = '수';
      reasons.push('뚜렷한 한난이 없는 계절 → 조후의 필요가 약함');
    }

    var needRatio = r[element];
    var switchedToSecondary = false;
    if (needRatio >= 30) {
      switchedToSecondary = true;
      reasons.push(element + '이 이미 ' + round(needRatio, 1) + '%로 충분해 조후의 실익이 작음');
      strength = '낮음';
      element = secondary || element;
      secondary = null;
      reasons.push('대신 보조 요소 ' + HANJA[element] + '(' + element + ')를 봄');
    } else if (needRatio < 8) {
      strength = (season.temp === '한' || season.temp === '열') ? '높음' : '보통';
      if (strength === '높음') reasons.push(element + '이 ' + round(needRatio, 1) + '%로 거의 없어 조후가 절실함');
    } else {
      strength = '보통';
    }
    if (!switchedToSecondary) {
      if (season.temp === '한' && (ctx.monthPillar.branch === 0 || ctx.monthPillar.branch === 1)) strength = '높음';
      if (season.temp === '열' && (ctx.monthPillar.branch === 5 || ctx.monthPillar.branch === 6)) strength = '높음';
    }

    var helpers = helpersOf(element, r);
    return {
      element: element, hanja: HANJA[element], tenGod: elementRoleOf(ctx.dayEl, element),
      secondary: secondary ? { element: secondary, hanja: HANJA[secondary] } : null,
      strength: strength,
      condition: { temp: tempTxt, hum: humTxt, season: season.season },
      reasons: reasons, helpers: helpers,
      redTeam: [
        '조후용신은 계절의 한난조습을 우선하는 궁통보감 계열 관점입니다. 억부(자평진전 계열)와 충돌할 때 어느 쪽을 먼저 볼지는 학파마다 다릅니다.',
        '월지의 계절만 반영하고 실제 기후(출생 지역·난방·생활 환경)는 반영하지 않습니다.'
      ]
    };
  }

  function tonggwanOf(ctx, st) {
    var d = ctx.dayEl, r = ctx.ratio;
    var gwan = CTL_BY[d], jae = CTL[d];
    var pairs = [
      { a: gwan, b: d, label: '관성→일간', mediator: GEN[gwan], god: '관성' },
      { a: d, b: jae, label: '일간→재성', mediator: GEN[d], god: '재성' }
    ];
    var best = null;
    pairs.forEach(function (p) {
      if (r[p.a] >= 18 && r[p.b] >= 18) {
        var sev = Math.min(r[p.a], r[p.b]);
        if (!best || sev > best.sev) best = { p: p, sev: sev };
      }
    });
    if (!best) {
      return {
        element: null, strength: '낮음',
        reasons: ['통관이 필요한 만큼 강한 두 세력의 상극이 뚜렷하지 않음(' + HANJA[d] + ' ' + round(r[d], 1) + '%, 관성 ' + HANJA[gwan] + ' ' + round(r[gwan], 1) + '%, 재성 ' + HANJA[jae] + ' ' + round(r[jae], 1) + '%)'],
        redTeam: ['세력 비율이 이 모델의 기준선(각 18%)에 못 미쳐 통관을 논하기 어렵습니다.']
      };
    }
    var med = best.p.mediator;
    return {
      element: med, hanja: HANJA[med], tenGod: elementRoleOf(d, med),
      strength: best.sev >= 28 ? '높음' : best.sev >= 22 ? '보통' : '낮음',
      pair: best.p.label,
      reasons: [
        HANJA[best.p.a] + '(' + round(r[best.p.a], 1) + '%)와 ' + HANJA[best.p.b] + '(' + round(r[best.p.b], 1) + '%)가 강하게 맞서는 구조',
        '중간에서 生으로 이어 주는 ' + HANJA[med] + '(' + med + ')' + jI(med) + ' 통관 역할 — ' + HANJA[best.p.a] + '→' + HANJA[med] + '→' + HANJA[best.p.b]
      ],
      helpers: helpersOf(med, r),
      redTeam: [
        '통관용신은 상극이 실제로 문제를 일으킨다고 볼 때 유효합니다. 상극을 오히려 조절 장치로 보는 학파도 있습니다.',
        '통관 오행의 현재 세력은 ' + round(r[med], 1) + '%입니다. 이미 강하면 통관의 효용이 줄고, 약하면 중간 역할을 하기 어렵습니다.'
      ]
    };
  }

  /* ---------- 생극제화 ---------- */
  function saenggeukOf(ctx) {
    var r = ctx.ratio, d = ctx.dayEl;
    var rank = ELEMENTS.slice().sort(function (a, b) { return r[b] - r[a]; });
    var flows = [];
    var order = ['목', '화', '토', '금', '수'];
    order.forEach(function (e) {
      var nxt = GEN[e];
      if (r[e] >= 8) {
        flows.push({
          type: '생', from: e, to: nxt,
          strength: Math.min(r[e], r[nxt]) >= 15 ? '높음' : '보통',
          text: HANJA[e] + '(' + round(r[e], 1) + '%) → ' + HANJA[nxt] + '(' + round(r[nxt], 1) + '%) 상생'
        });
      }
    });
    var geuk = [];
    order.forEach(function (e) {
      var target = CTL[e];
      if (r[e] >= 12 && r[target] >= 8) {
        var breaker = CTL_BY[e];
        var controlled = r[breaker] >= 12;
        geuk.push({
          type: '극', from: e, to: target, controlled: controlled,
          text: HANJA[e] + '(' + round(r[e], 1) + '%) → ' + HANJA[target] + '(' + round(r[target], 1) + '%) 상극' +
            (controlled ? ' · ' + HANJA[breaker] + '이 ' + HANJA[e] + '을 극해 제화(制化) 작용' : ' · 제화 없이 그대로 작용')
        });
      }
    });
    var notes = [];
    notes.push('가장 강한 오행은 ' + HANJA[rank[0]] + '(' + rank[0] + ', ' + round(r[rank[0]], 1) + '%), 가장 약한 오행은 ' + HANJA[rank[4]] + '(' + rank[4] + ', ' + round(r[rank[4]], 1) + '%)');
    if (r[GEN[rank[0]]] >= 12) notes.push(HANJA[rank[0]] + jI(rank[0]) + ' ' + HANJA[GEN[rank[0]]] + jEul(GEN[rank[0]]) + ' 생해 기운이 이어짐');
    else notes.push(HANJA[rank[0]] + '의 기운을 받아 줄 ' + HANJA[GEN[rank[0]]] + jI(GEN[rank[0]]) + ' 약해 기운이 고이기 쉬움');
    var weakEl = rank[4];
    if (r[CTL_BY[weakEl]] >= 10) notes.push('약한 ' + HANJA[weakEl] + jEul(weakEl) + ' 극하는 ' + HANJA[CTL_BY[weakEl]] + jI(CTL_BY[weakEl]) + ' 강해 ' + HANJA[weakEl] + jI(weakEl) + ' 더 눌림');
    if (r[GEN_BY[weakEl]] >= 10) notes.push('약한 ' + HANJA[weakEl] + jEul(weakEl) + ' 생하는 ' + HANJA[GEN_BY[weakEl]] + jI(GEN_BY[weakEl]) + ' 있어 회생의 여지가 있음');
    return { flows: flows, geuk: geuk, notes: notes, rank: rank.map(function (e) { return { element: e, ratio: round(r[e], 1) }; }) };
  }

  /* ---------- 출생시간 미상 민감도 ---------- */
  function unknownTimeOf(baseResult, basePillars) {
    var dayStem = baseResult.pillars.day.stem;
    var rows = [];
    var counts = {};
    var yongCounts = {};
    for (var hb = 0; hb < 12; hb++) {
      var hs = (dayStem * 2 + hb) % 10;
      var trial = basePillars.concat([makePillar('시', 3, hs, hb)]);
      var ctx = computePower(trial, dayStem);
      var st = strengthOf(ctx);
      ctx.jong = jonggyeokOf(ctx, st);
      var eb = eokbuOf(ctx, st);
      counts[st.verdict] = (counts[st.verdict] || 0) + 1;
      yongCounts[eb.element] = (yongCounts[eb.element] || 0) + 1;
      rows.push({
        branch: hb, branchKo: BRANCHES[hb].ko, branchHanja: BRANCHES[hb].hanja,
        stem: hs, stemKo: STEMS[hs].ko, stemHanja: STEMS[hs].hanja,
        pillar: STEMS[hs].ko + BRANCHES[hb].ko,
        verdict: st.verdict,
        allyRatio: round(st.allyRatio, 1),
        yongsin: eb.element
      });
    }
    var verdictList = Object.keys(counts).map(function (k) { return { verdict: k, count: counts[k] }; })
      .sort(function (a, b) { return b.count - a.count; });
    var yongList = Object.keys(yongCounts).map(function (k) { return { element: k, count: yongCounts[k] }; })
      .sort(function (a, b) { return b.count - a.count; });
    var dominant = verdictList[0];
    var consistent = verdictList.length === 1;
    return {
      rows: rows, verdictList: verdictList, yongList: yongList,
      consistent: consistent,
      agreeRate: round(dominant.count / 12 * 100, 1),
      dominant: dominant.verdict,
      note: consistent
        ? '시주 12개를 모두 가정해도 신강·신약 판정이 같습니다(‘' + dominant.verdict + '’). 시주에 따른 불확실성은 작은 편입니다.'
        : '시주에 따라 신강·신약 판정이 ' + verdictList.map(function (v) { return v.verdict + ' ' + v.count + '개'; }).join(', ') + '로 갈립니다. 판정과 용신을 확정하지 말고 후보로만 보세요.'
    };
  }

  /* ---------- 종합 ---------- */
  function analyze(result) {
    if (!result || !result.ok) return null;
    var pillars = buildPillars(result);
    var dayStem = result.pillars.day.stem;
    var ctx = computePower(pillars, dayStem);

    var stems = pillars.map(function (p) {
      var r = rootsOf(p.stem, pillars);
      var rootList = r.roots.map(function (x) {
        return { pos: x.pos, branchKo: x.branchKo, role: x.role, stemKo: x.hiddenStemKo, self: x.self };
      });
      return {
        pos: p.pos, stem: p.stem, stemKo: p.stemKo, stemHanja: p.stemHanja,
        element: p.stemEl, yinYang: STEMS[p.stem].yy,
        tenGod: p.pos === '일' ? '일간(我)' : tenGodOf(dayStem, p.stem),
        rootDepth: r.depth, rootFactor: r.factor, roots: rootList,
        rooted: r.roots.length > 0,
        note: r.depth === '무근' ? '천간에 떠 있으나 지지에 뿌리가 없어 기세가 약함' :
          '지지 ' + r.roots.map(function (x) { return x.branchKo + ' ' + x.role; }).join('·') + '에 통근'
      };
    });

    var trans = transparencies(pillars);
    var transByBranch = {};
    trans.forEach(function (t) {
      var k = t.branchPos;
      (transByBranch[k] = transByBranch[k] || []).push(t);
    });

    var branchRows = pillars.map(function (p) {
      return {
        pos: p.pos, branch: p.branch, branchKo: p.branchKo, branchHanja: p.branchHanja,
        element: p.branchEl,
        hidden: p.hidden.map(function (h) {
          return {
            stemKo: h.stemKo, stemHanja: h.stemHanja, element: h.element, role: h.role,
            days: h.days, tenGod: tenGodOf(dayStem, h.stem),
            transparency: trans.filter(function (t) { return t.branchPos === p.pos && t.stem === h.stem && t.role === h.role; })
          };
        })
      };
    });

    var st = strengthOf(ctx);
    ctx.jong = jonggyeokOf(ctx, st);
    var gyeok = gyeokgukOf(ctx);
    var eb = eokbuOf(ctx, st);
    var jh = johuOf(ctx);
    var tg = tonggwanOf(ctx, st);
    var sg = saenggeukOf(ctx);

    /* 용신 삼각 비교 */
    var yongSet = {};
    [eb, jh, tg].forEach(function (y, i) { if (y && y.element) yongSet[y.element] = (yongSet[y.element] || []).concat([['억부', '조후', '통관'][i]]); });
    var yongElements = Object.keys(yongSet);
    var strengthOrder = { '높음': 3, '보통': 2, '낮음': 1 };
    var minStrength = ['높음', '보통', '낮음'][0];
    [eb, jh, tg].forEach(function (y) {
      if (y && y.strength && strengthOrder[y.strength] < strengthOrder[minStrength]) minStrength = y.strength;
    });
    var perspectives = [];
    [eb, jh, tg].forEach(function (y, i) {
      if (y && y.element && y.element === yongElements[0]) perspectives.push(['억부', '조후', '통관'][i]);
    });
    var consensus = {
      same: yongElements.length === 1,
      strength: minStrength,
      perspectives: yongElements.length === 1 ? perspectives : [],
      elements: yongElements.map(function (e) {
        return { element: e, hanja: HANJA[e], from: yongSet[e] };
      }),
      note: yongElements.length === 1
        ? perspectives.join('·') + ' 관점이 모두 ' + HANJA[yongElements[0]] + '(' + yongElements[0] + ')' + jEul(yongElements[0]) + ' 가리킵니다. ' +
          (minStrength === '낮음'
            ? '다만 근거 강도가 낮은 관점이 섞여 있어 일치만으로 단정하지 않습니다.'
            : '관점이 일치해 근거가 상대적으로 단단합니다.')
        : yongElements.map(function (e) { return yongSet[e].join('·') + ' = ' + HANJA[e]; }).join(', ') +
          ' — 관점에 따라 용신이 달라집니다. 어느 관점을 우선할지는 학파·상황에 따라 갈리므로 후보로만 봅니다.'
    };

    var unknown = result.pillars.hour ? null : unknownTimeOf(result, pillars);

    var simple = result.counts.elements;
    var elementPower = ELEMENTS.map(function (e) {
      return {
        element: e, hanja: HANJA[e],
        count: simple[e] || 0,
        countPct: round((simple[e] || 0) / result.counts.total * 100, 1),
        base: round(ctx.base[e], 1),
        score: round(ctx.score[e], 1),
        ratio: round(ctx.ratio[e], 1),
        state: ctx.season.states[e],
        group: elementRoleOf(ctx.dayEl, e)
      };
    });

    var basis = {
      engine: 'NOAH STRUCTURE ANALYSIS v' + VERSION + ' (PHASE 2)',
      powerModel: '천간 10 · 지지 20(지장간 일수 비례) × 월령 왕상휴수사 배율 × 통근 배율 → 합화·합충 보정(2단계)',
      strengthModel: '정통: 득령 40 + 득지 25 + 득세 35 / 현대: (비겁+인성) 세력 비중',
      gyeokgukRule: '자평진전식 — 월지 본기·투출 우선, 건록·양인은 월지 십이운성으로 판정',
      johuRule: '궁통보감 계열 조후 원리(계절 한난조습)를 원리 기반으로 적용 — 문헌별 배정 차이 있음',
      johuCondition: ctx.season.season + ' · ' + ctx.season.temp + ' · ' + (ctx.season.hum === '중' ? '중간 습도' : ctx.season.hum),
      notes: [
        '세력 점수는 이 앱이 정의한 상대 지수입니다. 과학적 확률이나 운세 점수가 아닙니다.',
        '합화·합충 보정은 기본 세력으로 성립을 판정한 뒤 다시 계산합니다.',
        '지장간 일수·격국 판정·조후 배정은 학파에 따라 다릅니다. 결과 화면에 기준을 함께 표시합니다.'
      ]
    };

    return {
      version: VERSION,
      dayStem: dayStem, dayKo: STEMS[dayStem].ko, dayHanja: STEMS[dayStem].hanja,
      dayElement: ctx.dayEl, dayYinYang: STEMS[dayStem].yy,
      pillars: pillars, stems: stems, branches: branchRows,
      transparency: trans,
      elementPower: elementPower,
      season: {
        branch: ctx.monthPillar.branch, branchKo: ctx.monthPillar.branchKo,
        label: ctx.season.season, temp: ctx.season.temp, hum: ctx.season.hum,
        states: ctx.season.states
      },
      strength: st,
      jonggyeok: ctx.jong,
      gyeokguk: gyeok,
      yongsin: { eokbu: eb, johu: jh, tonggwan: tg, consensus: consensus },
      relations: ctx.relations,
      saenggeuk: sg,
      unknownTime: unknown,
      threePillar: !result.pillars.hour,
      basis: basis
    };
  }

  global.NOAH = global.NOAH || {};
  global.NOAH.SajuAnalysis = {
    VERSION: VERSION,
    analyze: analyze,
    relateExternal: relateExternal,
    // 테스트·검증용 내부 함수
    _internal: {
      computePower: computePower,
      strengthOf: strengthOf,
      gyeokgukOf: gyeokgukOf,
      eokbuOf: eokbuOf,
      johuOf: johuOf,
      tonggwanOf: tonggwanOf,
      jonggyeokOf: jonggyeokOf,
      saenggeukOf: saenggeukOf,
      rootsOf: rootsOf,
      buildPillars: buildPillars,
      makePillar: makePillar,
      detectRelations: detectRelations,
      SEASON_OF: SEASON_OF,
      STEM_HAP: STEM_HAP,
      SAMHAP: SAMHAP,
      BANGHAP: BANGHAP,
      YUKHAP: YUKHAP,
      CHUNG: CHUNG,
      HYEONG_PAIRS: HYEONG_PAIRS,
      JAHYEONG: JAHYEONG,
      PA: PA,
      HAE: HAE,
      GEN: GEN, CTL: CTL, GEN_BY: GEN_BY, CTL_BY: CTL_BY,
      SEASON_FACTOR: SEASON_FACTOR, ROOT_FACTOR: ROOT_FACTOR
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
