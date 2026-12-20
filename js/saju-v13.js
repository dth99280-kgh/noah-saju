/* NOAH SAJU — v1.3 후속 기능 모듈
 * ------------------------------------------------------------------
 *   NOAH.SajuV13
 *     taekil   길일(택일) 캘린더 — 기존 일진·관계 엔진으로 주제별 좋은 날
 *     ilgan    2027 정미년 일간별 운세 10종 (일간 하나만 보는 맛보기)
 *     cards    공유 카드 템플릿 확장 — 오행 5종 · 일간 10종 시리즈(1080×1440)
 *     speaker  메뉴별 화자 고정 + 진입 한 줄 대사
 *     prompt   「계산은 여기서, 더 깊은 해석은 AI로」 프롬프트(개인정보 없음)
 *
 * 새 계산 엔진을 만들지 않는다. 만세력 일진·관계 표·용신 후보·월운만 다시 엮는다.
 * 모든 계산은 브라우저 안에서 끝나고, 입력 정보는 전송하지 않는다.
 */
(function (global) {
  'use strict';

  var NH = global.NOAH || (global.NOAH = {});
  var MR = NH.Manseryeok;
  var SA = NH.SajuAnalysis;
  var Lunar = NH.Lunar;
  var CH = NH.Character;
  var VERSION = '1.3.0';

  /* 받침 기준 '으로/로' (v2.8 문장 교정) */
  function jRo13(w) { var t = String(w == null ? '' : w); var c = t.charCodeAt(t.length - 1); var jong = (c >= 0xac00 && c <= 0xd7a3) ? ((c - 0xac00) % 28) : 0; return (jong === 0 || jong === 8) ? '로' : '으로'; }

  var EL = ['목', '화', '토', '금', '수'];
  var EL_HANJA = { 목: '木', 화: '火', 토: '土', 금: '金', 수: '水' };
  var GOD_GROUP = {
    비견: '비겁', 겁재: '비겁', 식신: '식상', 상관: '식상',
    편재: '재성', 정재: '재성', 편관: '관성', 정관: '관성',
    편인: '인성', 정인: '인성'
  };

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function n1(v) { return Math.round((v || 0) * 10) / 10; }
  function p1(v) { return n1(v).toFixed(1) + '%'; }
  function uniq(a) { var s = {}, o = []; a.forEach(function (x) { if (x && !s[x]) { s[x] = 1; o.push(x); } }); return o; }

  /* ---------- 일진 ---------- */
  function dayGanzhi(y, m, d) {
    var jdn = Lunar.toJDN(y, m, d);
    var idx = ((jdn + 49) % 60 + 60) % 60;
    return {
      jdn: jdn, index: idx, stem: idx % 10, branch: idx % 12,
      ko: MR.STEMS[idx % 10].ko + MR.BRANCHES[idx % 12].ko,
      hanja: MR.STEMS[idx % 10].hanja + MR.BRANCHES[idx % 12].hanja,
      stemKo: MR.STEMS[idx % 10].ko, branchKo: MR.BRANCHES[idx % 12].ko,
      stemElement: MR.STEMS[idx % 10].el, branchElement: MR.BRANCHES[idx % 12].el
    };
  }

  /* ---------- 용신 선호 지도(타임라인과 같은 규칙, 화면용 요약만) ---------- */
  function preferMap(analysis) {
    var map = {};
    function add(el, score) { if (!el) return; map[el] = (map[el] || 0) + score; }
    var y = analysis && analysis.yongsin;
    if (!y) return map;
    [['억부', y.eokbu], ['조후', y.johu], ['통관', y.tonggwan]].forEach(function (row) {
      var p = row[1];
      if (!p || !p.element) return;
      add(p.element, 3);
      if (p.helpers) {
        add(p.helpers.hee && p.helpers.hee.element, 1);
        add(p.helpers.gi && p.helpers.gi.element, -3);
        add(p.helpers.gu && p.helpers.gu.element, -1.5);
        (p.helpers.han || []).forEach(function (h) { add(h.element, -1); });
      }
    });
    return map;
  }

  var TAEKIL_TOPICS = [
    {
      key: 'meeting', label: '미팅·상견례',
      desc: '낯선 사람과 처음 만나 이야기를 나누는 자리',
      rules: { hap: 2, chung: -2, hyeong: -1, pa: -1, hae: -1, gods: { 식신: 1, 정재: 1 } },
      why: '서로 묶이는 관계(합)와 편안하게 말이 나오는 기운을 봅니다.'
    },
    {
      key: 'contract', label: '계약·서류',
      desc: '도장을 찍고 조건을 확정하는 자리',
      rules: { hap: 1, chung: -2, hyeong: -2, pa: -1, hae: -1, gods: { 정재: 2, 정관: 2, 겁재: -1, 편관: -1 } },
      why: '조건이 흔들리지 않는 정재·정관 기운을 먼저 보고 부딪힘을 피합니다.'
    },
    {
      key: 'move', label: '이사·이전',
      desc: '짐을 옮기고 자리를 바꾸는 날',
      rules: { hap: 2, chung: -1, hyeong: -2, pa: -2, hae: -1, gods: { 편재: 1, 식신: 1 } },
      why: '자리가 묶이는 합을 살리고 절차가 꼬이는 형·파를 피합니다.'
    },
    {
      key: 'interview', label: '면접·발표',
      desc: '나를 보여 주고 평가받는 자리',
      rules: { hap: 1, chung: -2, hyeong: -1, pa: -1, hae: -1, gods: { 정관: 1.5, 편관: 1, 정인: 1, 편인: 1, 상관: -1 } },
      why: '책임·역할(관성)과 준비(인성) 기운을 살리고 말이 앞서는 상관은 줄입니다.'
    }
  ];

  function topicOf(key) {
    var t = TAEKIL_TOPICS[0];
    TAEKIL_TOPICS.forEach(function (x) { if (x.key === key) t = x; });
    return t;
  }

  /* 하루 점수와 근거 — 점수는 우열이 아니라 '이 주제에 얼마나 순한가' */
  function scoreDay(chart, analysis, topic, gz) {
    var map = preferMap(analysis);
    var rel = SA.relateExternal(chart, { stem: gz.stem, branch: gz.branch });
    var r = topic.rules;
    var score = 0, reasons = [];

    var stemFit = map[gz.stemElement] || 0;
    var branchFit = map[gz.branchElement] || 0;
    if (stemFit || branchFit) {
      score += stemFit + branchFit;
      reasons.push('오행 ' + gz.stemElement + '/' + gz.branchElement + ' — ' +
        (stemFit + branchFit > 0 ? '내게 맞는 기운' : '내게 버거운 기운') + ' (' + (stemFit + branchFit) + ')');
    }

    var dayStemGod = gz.stemGod || rel.stemGod;
    var branchGod = rel.branchGod;
    if (r.gods[dayStemGod]) {
      score += r.gods[dayStemGod];
      reasons.push('천간 ' + gz.stemKo + ' ' + dayStemGod + ' (' + (r.gods[dayStemGod] > 0 ? '+' : '') + r.gods[dayStemGod] + ')');
    }
    if (r.gods[branchGod]) {
      score += r.gods[branchGod];
      reasons.push('지지 ' + gz.branchKo + ' ' + branchGod + ' (' + (r.gods[branchGod] > 0 ? '+' : '') + r.gods[branchGod] + ')');
    }

    ['육합', '삼합', '반합', '방합', '가합'].forEach(function (k) {
      if (rel.counts[k]) {
        score += r.hap * rel.counts[k];
        reasons.push(k + ' ' + rel.counts[k] + ' (' + (r.hap > 0 ? '+' : '') + (r.hap * rel.counts[k]) + ')');
      }
    });
    [['충', 'chung'], ['형', 'hyeong'], ['파', 'pa'], ['해', 'hae']].forEach(function (row) {
      if (rel.counts[row[0]]) {
        var v = (r[row[1]] || 0) * rel.counts[row[0]];
        score += v;
        reasons.push(row[0] + ' ' + rel.counts[row[0]] + ' (' + v + ')');
      }
    });
    if (!reasons.length) reasons.push('원국과 특이 관계 없음 — 잔잔한 날');

    return { score: Math.round(score * 10) / 10, reasons: reasons, relation: rel };
  }

  function buildMonth(chart, analysis, year, month, topicKey) {
    if (!chart || !chart.ok || !analysis) return null;
    var topic = topicOf(topicKey);
    var days = [];
    var total = Lunar.gregorianMonthDays(year, month);
    var check = Lunar.checkSolar(year, month, 1);
    if (check) return null;
    for (var d = 1; d <= total; d++) {
      var gz = dayGanzhi(year, month, d);
      gz.stemGod = MR.tenGod(chart.pillars.day.stem, gz.stem);
      var sc = scoreDay(chart, analysis, topic, gz);
      days.push({
        day: d, weekday: Lunar.weekday(year, month, d), ganzhi: gz.ko, hanja: gz.hanja,
        stemKo: gz.stemKo, branchKo: gz.branchKo,
        stemElement: gz.stemElement, branchElement: gz.branchElement,
        stemGod: gz.stemGod, branchGod: sc.relation.branchGod,
        score: sc.score, reasons: sc.reasons,
        relations: sc.relation.counts, hasAny: sc.relation.hasAny
      });
    }
    var ranked = days.slice().sort(function (a, b) {
      if (b.score !== a.score) return b.score - a.score;
      return a.day - b.day;
    });
    var goodCap = 6;
    var good = ranked.filter(function (x) { return x.score > 1; }).slice(0, goodCap);
    var goodSet = {};
    good.forEach(function (x) { goodSet[x.day] = 1; });
    var best = ranked.length ? ranked[0] : null;
    var worst = ranked[ranked.length - 1];
    return {
      year: year, month: month, topic: topic, days: days,
      good: good, goodSet: goodSet, best: best, worst: worst,
      firstWeekday: Lunar.weekday(year, month, 1),
      rule: topic.why,
      basis: '일진은 율리우스일 기반 60갑자(만세력과 같은 규칙)이고, 관계(합·충·형·파·해)는 원국 지지와 대조했습니다. 용신·기신 후보는 억부·조후·통관 세 관점을 합산했습니다.'
    };
  }

  function weekdayName(w) { return ['일', '월', '화', '수', '목', '금', '토'][w] || ''; }

  function monthGridHTML(data) {
    if (!data) return '<p class="notice">이 달의 달력을 계산하지 못했습니다.</p>';
    var html = '<div class="tk-grid" role="grid" aria-label="' + data.year + '년 ' + data.month + '월 택일 달력">';
    ['일', '월', '화', '수', '목', '금', '토'].forEach(function (w, i) {
      html += '<div class="tk-wd' + (i === 0 ? ' sun' : i === 6 ? ' sat' : '') + '" role="columnheader">' + w + '</div>';
    });
    for (var i = 0; i < data.firstWeekday; i++) html += '<div class="tk-empty" aria-hidden="true"></div>';
    data.days.forEach(function (d) {
      var good = !!data.goodSet[d.day];
      var cls = 'tk-day' + (good ? ' good' : '') + (d.weekday === 0 ? ' sun' : d.weekday === 6 ? ' sat' : '');
      html += '<button type="button" role="gridcell" class="' + cls + '" data-day="' + d.day + '"' +
        ' aria-label="' + data.month + '월 ' + d.day + '일 ' + d.ganzhi + (good ? ' 좋은 날' : '') + '">' +
        '<span class="tk-num">' + d.day + '</span>' +
        '<span class="tk-gz">' + esc(d.ganzhi) + '</span>' +
        (good ? '<span class="tk-dot" aria-hidden="true"></span>' : '') +
        '</button>';
    });
    html += '</div>';
    return html;
  }

  function dayDetailHTML(data, day) {
    if (!data) return '';
    var d = null;
    data.days.forEach(function (x) { if (x.day === day) d = x; });
    if (!d) return '';
    var html = '<div class="tk-detail" id="tkDetail">';
    html += '<div class="tk-detail-head"><b>' + data.month + '월 ' + d.day + '일 (' + weekdayName(d.weekday) + ')</b>' +
      '<span class="tk-detail-gz">' + esc(d.hanja) + ' <small>' + esc(d.ganzhi) + '</small></span></div>';
    html += '<p class="tk-detail-line">' + esc(d.ganzhi) + '일 — 천간 ' + esc(d.stemKo) + '(' + esc(d.stemElement) + '·' + esc(d.stemGod) + '), ' +
      '지지 ' + esc(d.branchKo) + '(' + esc(d.branchElement) + '·' + esc(d.branchGod) + ')</p>';
    if (data.goodSet[d.day]) html += '<p class="tk-badge-good">이 주제에 순한 날로 골랐습니다 (' + d.score + '점)</p>';
    else html += '<p class="tk-badge-mid">강하게 권하지는 않는 날입니다 (' + d.score + '점)</p>';
    html += '<ul class="tk-why">' + d.reasons.map(function (r) { return '<li>' + esc(r) + '</li>'; }).join('') + '</ul>';
    html += '<p class="notice">점수는 우열이나 운세 등급이 아니라, 이 주제에서 부딪힘이 적은 순서입니다. 하루의 일진과 내 원국 지지의 관계만 본 것입니다.</p>';
    html += '</div>';
    return html;
  }

  function dayListHTML(data) {
    if (!data) return '';
    if (!data.good.length) return '<p class="notice">이 달에는 이 주제에 강하게 권할 날이 없습니다. 다음 달을 보거나 다른 주제를 골라 보세요.</p>';
    return '<div class="tk-good-list"><span class="tk-good-k">이 달의 좋은 날</span>' +
      data.good.map(function (d) {
        return '<button type="button" class="tk-good-btn" data-day="' + d.day + '">' + d.day + '일 <small>' + esc(d.ganzhi) + '</small></button>';
      }).join('') + '</div>';
  }

  /* ================================================================
   * 2027 정미년 일간별 (일간 하나만 보는 맛보기)
   * ================================================================ */
  var STEM_META = [
    { hanja: '甲', ko: '갑', el: '목', yy: '양', image: '큰 나무', plain: '곧게 자라며 방향을 세우는 힘' },
    { hanja: '乙', ko: '을', el: '목', yy: '음', image: '풀과 넝쿨', plain: '휘어도 끊기지 않고 자라나는 힘' },
    { hanja: '丙', ko: '병', el: '화', yy: '양', image: '태양', plain: '드러내고 데우는 힘' },
    { hanja: '丁', ko: '정', el: '화', yy: '음', image: '촛불·등불', plain: '한 곳을 밝히는 집중의 힘' },
    { hanja: '戊', ko: '무', el: '토', yy: '양', image: '산', plain: '버티고 품는 힘' },
    { hanja: '己', ko: '기', el: '토', yy: '음', image: '밭', plain: '가꾸고 쌓는 힘' },
    { hanja: '庚', ko: '경', el: '금', yy: '양', image: '바위·도끼', plain: '끊고 밀어붙이는 힘' },
    { hanja: '辛', ko: '신', el: '금', yy: '음', image: '보석·칼날', plain: '정확하게 잘라내는 힘' },
    { hanja: '壬', ko: '임', el: '수', yy: '양', image: '바다', plain: '넓게 받아 흐르는 힘' },
    { hanja: '癸', ko: '계', el: '수', yy: '음', image: '비·이슬', plain: '스며들어 채우는 힘' }
  ];

  function monthGanzhi2027(i) {
    /* 2027 = 정미년. 寅월 천간 = (년간*2 + 2) % 10, 이후 한 달씩 +1 */
    var yearStem = 3; /* 정(丁) */
    var branches = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 0, 1]; /* 인묘진사오미신유술해자축 */
    var stems = [];
    for (var k = 0; k < 12; k++) stems.push((yearStem * 2 + 2 + k) % 10);
    return {
      stem: stems[i], branch: branches[i],
      ko: MR.STEMS[stems[i]].ko + MR.BRANCHES[branches[i]].ko,
      hanja: MR.STEMS[stems[i]].hanja + MR.BRANCHES[branches[i]].hanja,
      monthNo: i + 1,
      label: ['2월(입춘월)', '3월(경칩월)', '4월(청명월)', '5월(입하월)', '6월(망종월)', '7월(소서월)',
        '8월(입추월)', '9월(백로월)', '10월(한로월)', '11월(입동월)', '12월(대설월)', '1월(소한월)'][i]
    };
  }

  var GROUP_PLAIN = {
    비겁: { support: 2, plain: '내 힘을 쓰는 달', advice: '혼자 다 하지 말고 나눠서 하세요.' },
    인성: { support: 2, plain: '배우고 정리하는 달', advice: '미뤄 둔 공부·서류를 꺼내기 좋아요.' },
    식상: { support: 1, plain: '만들어 내고 표현하는 달', advice: '생각만 하지 말고 하나 만들어 보세요.' },
    재성: { support: 1, plain: '현실의 숫자를 다루는 달', advice: '들어오는 돈과 나가는 돈을 같이 적어 보세요.' },
    관성: { support: -1, plain: '역할과 책임이 커지는 달', advice: '맡기 전에 범위와 기한을 문서로 정하세요.' }
  };

  function ilgan2027(stemIndex) {
    var meta = STEM_META[stemIndex] || STEM_META[0];
    var dayStem = stemIndex;
    var seunStemGod = MR.tenGod(dayStem, 3); /* 정(丁) */
    var miMain = MR.BRANCHES[7].hidden[0][0]; /* 미의 본기 */
    var seunBranchGod = MR.tenGod(dayStem, miMain);
    var seunGroup = GOD_GROUP[seunStemGod];
    var months = [];
    for (var i = 0; i < 12; i++) {
      var g = monthGanzhi2027(i);
      var stemGod = MR.tenGod(dayStem, g.stem);
      var branchGod = MR.tenGod(dayStem, MR.BRANCHES[g.branch].hidden[0][0]);
      var group = GOD_GROUP[stemGod] || '';
      var bgroup = GOD_GROUP[branchGod] || '';
      var score = (GROUP_PLAIN[group] ? GROUP_PLAIN[group].support : 0) +
        (GROUP_PLAIN[bgroup] ? GROUP_PLAIN[bgroup].support : 0) * 0.5;
      /* 일간과 같은 오행(비겁)·생해 주는 오행(인성)은 힘을 보탠다 */
      months.push({
        i: i, monthNo: g.monthNo, label: g.label, ko: g.ko, hanja: g.hanja,
        stemGod: stemGod, branchGod: branchGod, group: group, bgroup: bgroup,
        score: Math.round(score * 10) / 10,
        plain: (GROUP_PLAIN[group] ? GROUP_PLAIN[group].plain : '') +
          (bgroup && bgroup !== group ? ' · ' + (GROUP_PLAIN[bgroup] ? GROUP_PLAIN[bgroup].plain : '') : '')
      });
    }
    var ranked = months.slice().sort(function (a, b) { return b.score - a.score; });
    var good = ranked.slice(0, 3);
    var bad = ranked.slice(-2).reverse();
    var wordByGroup = {
      관성: '역할이 커지는 해 — 책임의 범위를 먼저 정하세요.',
      인성: '배우고 정리하기 좋은 해 — 자격·공부를 꺼내 보세요.',
      재성: '숫자를 다루는 해 — 새는 돈을 먼저 막으세요.',
      식상: '표현이 잘 되는 해 — 만들어 내고 나누세요.',
      비겁: '내 힘을 쓰는 해 — 혼자 다 하지 말고 나누세요.'
    };
    return {
      year: 2027, stemIndex: stemIndex, meta: meta,
      seun: { ko: '정미', hanja: '丁未', stemGod: seunStemGod, branchGod: seunBranchGod, group: seunGroup },
      summary: '2027 정미년은 ' + meta.ko + meta.el + ' 일간에게 천간 정(丁)이 ' + seunStemGod + ', 지지 미(未)의 본기가 ' + seunBranchGod + jRo13(seunBranchGod) + ' 오는 해입니다.',
      months: months, good: good, bad: bad,
      word: wordByGroup[seunGroup] || '한 해의 흐름을 미리 적어 두고 하나씩 지워 보세요.',
      note: '일간 하나만 본 맛보기입니다. 태어난 달·일·시와 원국 구조에 따라 같은 ' + meta.ko + '일간도 다르게 풀립니다.'
    };
  }

  /* ================================================================
   * 공유 카드 시리즈 (오행 5종 · 일간 10종, 1080×1440)
   * ================================================================ */
  var EL_TONE = {
    목: { hanja: '木', line1: '자라게 하는 힘', line2: '새로 시작하고 키우는 쪽' },
    화: { hanja: '火', line1: '드러내는 힘', line2: '열기를 내고 사람을 움직이는 쪽' },
    토: { hanja: '土', line1: '붙잡는 힘', line2: '쌓고 가꾸어 자리를 만드는 쪽' },
    금: { hanja: '金', line1: '잘라내는 힘', line2: '정확하게 고르고 끝내는 쪽' },
    수: { hanja: '水', line1: '흐르는 힘', line2: '받아들이고 이어 주는 쪽' }
  };
  var FONT = '"Noto Sans CJK KR","Noto Sans KR",Pretendard,"Malgun Gothic","Apple SD Gothic Neo",sans-serif';
  var EL_COLOR = { 목: '#46b97a', 화: '#e0605a', 토: '#cf9f3f', 금: '#cfd6e2', 수: '#4a86cf' };

  function seriesData(kind, result, analysis, interp) {
    var out = [];
    if (kind === 'element') {
      EL.forEach(function (el, i) {
        var row = (analysis.elementPower || []).filter(function (x) { return x.element === el; })[0];
        var ratio = row ? n1(row.ratio) : 0;
        var rank = (analysis.elementPower || []).slice().sort(function (a, b) { return b.ratio - a.ratio; })
          .map(function (x) { return x.element; }).indexOf(el);
        out.push({
          key: el, index: i + 1, total: 5, header: '오행 5종',
          big: EL_TONE[el].hanja + ' ' + el,
          lines: [EL_TONE[el].line1, EL_TONE[el].line2],
          stat: '내 사주에서 ' + p1(ratio) + (rank === 0 ? ' · 가장 센 기운' : rank === 4 ? ' · 가장 적은 기운' : ''),
          caption: '색이 진할수록 내 기운에서 큰 몫입니다', tone: EL_COLOR[el]
        });
      });
    } else {
      STEM_META.forEach(function (m, i) {
        var mine = result && result.dayMaster && result.dayMaster.stem === i;
        out.push({
          key: m.ko, index: i + 1, total: 10, header: '일간 10종',
          big: m.hanja + ' ' + m.ko,
          lines: [m.image, m.plain],
          stat: mine ? '내 일간입니다 · ' + m.el + ' · ' + m.yy : m.el + ' · ' + m.yy,
          caption: '일간은 태어난 날의 천간 — 해석의 중심입니다', tone: EL_COLOR[m.el]
        });
      });
    }
    return out;
  }

  function roundRect(ctx, x, y, w, h, r) {
    var rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.lineTo(x + w - rr, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
    ctx.lineTo(x + w, y + h - rr);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
    ctx.lineTo(x + rr, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
    ctx.lineTo(x, y + rr);
    ctx.quadraticCurveTo(x, y, x + rr, y);
    ctx.closePath();
  }

  function wrapLines(ctx, lines, x, y, maxWidth, lineH) {
    var out = [];
    lines.forEach(function (text) {
      var chars = Array.from(String(text || '')), cur = '';
      chars.forEach(function (c) {
        var t = cur + c;
        if (ctx.measureText(t).width > maxWidth && cur) { out.push(cur); cur = c; }
        else cur = t;
      });
      if (cur) out.push(cur);
    });
    out.forEach(function (ln, i) { ctx.fillText(ln, x, y + i * lineH); });
    return out.length;
  }

  function drawSeriesCard(canvas, d, opts) {
    opts = opts || {};
    var W = 1080, H = 1440;
    canvas.width = W; canvas.height = H;
    var ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#07090e';
    ctx.fillRect(0, 0, W, H);
    var glow = ctx.createRadialGradient(880, 220, 20, 880, 220, 700);
    glow.addColorStop(0, 'rgba(217,182,101,0.16)');
    glow.addColorStop(1, 'rgba(217,182,101,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, 900);
    var glow2 = ctx.createRadialGradient(150, 1180, 20, 150, 1180, 600);
    glow2.addColorStop(0, (d.tone || '#4a86cf') + '33');
    glow2.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow2;
    ctx.fillRect(0, 700, W, 740);

    ctx.strokeStyle = 'rgba(217,182,101,0.5)';
    ctx.lineWidth = 3;
    roundRect(ctx, 36, 36, W - 72, H - 72, 28);
    ctx.stroke();

    ctx.textBaseline = 'alphabetic';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#d9b665';
    ctx.font = '700 42px ' + FONT;
    ctx.fillText('NOAH SAJU', 92, 132);
    ctx.fillStyle = 'rgba(236,233,226,0.6)';
    ctx.font = '400 24px ' + FONT;
    ctx.fillText(d.header + ' · ' + d.index + '/' + d.total, 92, 170);

    /* 큰 글자 2~3줄 */
    ctx.fillStyle = d.tone || '#f2eee4';
    ctx.font = '800 130px ' + FONT;
    ctx.fillText(d.big, 92, 470);
    ctx.fillStyle = '#f5efdf';
    ctx.font = '700 64px ' + FONT;
    var n = wrapLines(ctx, d.lines, 92, 600, 880, 82);
    ctx.fillStyle = 'rgba(236,233,226,0.8)';
    ctx.font = '400 34px ' + FONT;
    var y = 620 + n * 82;
    wrapLines(ctx, [d.stat], 92, y, 860, 46);

    /* 작은 캡션 */
    ctx.fillStyle = 'rgba(236,233,226,0.5)';
    ctx.font = '400 24px ' + FONT;
    wrapLines(ctx, [d.caption], 92, H - 220, 700, 34);

    /* 도령/아씨 얼굴 */
    var bx = W - 170, by = H - 290, br = 84;
    ctx.save();
    ctx.beginPath();
    ctx.arc(bx, by, br + 5, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(16,20,30,0.96)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(217,182,101,0.7)';
    ctx.lineWidth = 3;
    ctx.stroke();
    if (opts.image) {
      ctx.beginPath();
      ctx.arc(bx, by, br, 0, Math.PI * 2);
      ctx.clip();
      var im = opts.image;
      var scale = Math.max((br * 2) / im.width, (br * 2) / im.height);
      try { ctx.drawImage(im, bx - im.width * scale / 2, by - im.height * scale / 2 + 10, im.width * scale, im.height * scale); } catch (e) { }
      ctx.restore();
      ctx.save();
      ctx.beginPath();
      ctx.arc(bx, by, br + 5, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(217,182,101,0.7)';
      ctx.lineWidth = 3;
      ctx.stroke();
    } else {
      ctx.restore();
      ctx.fillStyle = 'rgba(176,46,42,0.9)';
      roundRect(ctx, bx - 42, by - 42, 84, 84, 10);
      ctx.fill();
      ctx.fillStyle = '#f5e3b8';
      ctx.font = '700 40px ' + FONT;
      ctx.textAlign = 'center';
      ctx.fillText('命', bx, by + 14);
      ctx.textAlign = 'left';
    }
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(236,233,226,0.75)';
    ctx.font = '400 24px ' + FONT;
    ctx.fillText(opts.personaName || 'NOAH SAJU', bx, by + br + 44);
    ctx.textAlign = 'left';

    ctx.fillStyle = 'rgba(236,233,226,0.38)';
    ctx.font = '400 20px ' + FONT;
    ctx.fillText('사주명리학은 검증된 예측 수단이 아닙니다. 참고 자료로만 활용하세요.', 92, H - 132);
    ctx.fillStyle = 'rgba(217,182,101,0.55)';
    ctx.fillText('NOAH SYSTEM · 계산은 브라우저 안에서만', 92, H - 104);
  }

  /* ================================================================
   * 메뉴별 화자 고정 + 진입 한 줄
   * ================================================================ */
  var SPEAKERS = {
    form: { menu: '정통 사주', pose: 'analyze', line: '태어난 날과 시간만 있으면, 여덟 글자로 풀어 드립니다.' },
    newyear: { menu: '2027 신년운세', pose: 'advice', line: '2027년, 어디에 힘을 줄지 미리 그려 볼까요?' },
    compat: { menu: '궁합', pose: 'advice', line: '두 사람 사이는 점수보다 결을 먼저 봅니다.' },
    taekil: { menu: '택일', pose: 'analyze', line: '날을 고를 때는 그날의 기운과 내 자리를 함께 봅니다.' },
    topics: { menu: '주제별 리포트', pose: 'advice', line: '궁금한 주제를 고르면, 네 사주 안에서만 답을 찾아 드립니다.' },
    roast: { menu: 'HARD ROAST', pose: 'roast', line: '돌려 말하지 않겠습니다. 대신 근거는 남깁니다.' }
  };

  function speakerHTML(menu, persona, opts) {
    opts = opts || {};
    var cfg = SPEAKERS[menu] || SPEAKERS.form;
    var id = (CH && CH.ROSTER[persona]) ? persona : 'assi';
    var meta = CH ? CH.meta(id) : { name: '', alt: '' };
    var src = CH ? CH.src(id, cfg.pose) : '';
    var html = '<div class="v13-speaker" id="speaker-' + esc(menu) + '" data-pose="' + esc(cfg.pose) + '">';
    html += '<img src="' + esc(src) + '" alt="' + esc(meta.alt + ' ' + cfg.menu + ' 포즈') + '" width="240" height="360" loading="lazy">';
    html += '<div class="v13-speaker-body"><span class="v13-speaker-menu">' + esc(cfg.menu) + ' · ' + esc(meta.name) + '</span>' +
      '<p class="v13-speaker-line">' + esc(opts.line || cfg.line) + '</p></div>';
    html += '</div>';
    return html;
  }

  /* ================================================================
   * AI 프롬프트 (개인정보 없이 계산 요약만)
   * ================================================================ */
  function aiPrompt(result, analysis, interp, ny) {
    if (!result || !analysis) return '';
    var p = result.pillars;
    var lines = [];
    lines.push('너는 전통 명리학 해석을 돕는 조수다. 아래는 사용자가 브라우저에서 계산을 마친 사주 요약이다.');
    lines.push('이름·생년월일·출생지 같은 개인정보는 들어 있지 않다. 없는 정보를 추측해 채우지 말 것.');
    lines.push('');
    lines.push('[여덟 글자] 년 ' + p.year.hanja + '(' + p.year.ko + ') · 월 ' + p.month.hanja + '(' + p.month.ko + ')' +
      (p.day ? ' · 일 ' + p.day.hanja + '(' + p.day.ko + ')' : '') +
      (p.hour ? ' · 시 ' + p.hour.hanja + '(' + p.hour.ko + ')' : ' · 시 미상'));
    lines.push('[일간] ' + result.dayMaster.stemHanja + ' ' + result.dayMaster.stemKo + ' (' + result.dayMaster.element + ' · ' + result.dayMaster.yinYang + ')');
    lines.push('[오행 세력] ' + analysis.elementPower.map(function (e) { return e.element + ' ' + e.ratio + '%'; }).join(' / '));
    lines.push('[힘] 정통 ' + analysis.strength.traditional.label + ' ' + analysis.strength.traditional.score + '/100 · 현대 ' +
      analysis.strength.modern.label + ' ' + n1(analysis.strength.modern.ratio) + '%');
    lines.push('[격국] ' + analysis.gyeokguk.name + ' · [용신 후보] ' + analysis.yongsin.eokbu.element + ' ' + analysis.yongsin.eokbu.tenGod);
    if (interp && interp.briefing) lines.push('[한 줄 평] ' + interp.briefing.line);
    if (ny && ny.seun) {
      lines.push('[2027 세운] 정미(丁未) — ' + ny.seun.stemGod + ' / ' + ny.seun.branchGod +
        (ny.card && ny.card.goodLabel ? ' · 좋은 달 ' + ny.card.goodLabel : '') +
        (ny.card && ny.card.badLabel ? ' · 조심할 달 ' + ny.card.badLabel : ''));
    }
    lines.push('');
    lines.push('요청: 위 구조만 근거로 (1) 지금 가장 힘이 새는 지점 1가지 (2) 2027년에 해볼 일 3가지 (3) 반복되는 습관 2가지를 한국어로, 각 2문장 이내로 써 줘.');
    lines.push('조건: 특정 사건(합격·결혼·질병·투자 수익)을 단정하지 말 것. 의학·법률·투자 조언은 하지 말 것. 근거가 약하면 "학파에 따라 다르다"고 밝힐 것.');
    return lines.join('\n');
  }

  NH.SajuV13 = {
    VERSION: VERSION,
    taekil: {
      TOPICS: TAEKIL_TOPICS,
      build: buildMonth,
      gridHTML: monthGridHTML,
      detailHTML: dayDetailHTML,
      listHTML: dayListHTML,
      dayGanzhi: dayGanzhi
    },
    ilgan: {
      STEMS: STEM_META,
      build: ilgan2027,
      months: monthGanzhi2027
    },
    cards: {
      data: seriesData,
      draw: drawSeriesCard
    },
    speaker: {
      CONFIG: SPEAKERS,
      html: speakerHTML
    },
    prompt: aiPrompt,
    _internal: { preferMap: preferMap, scoreDay: scoreDay, GOD_GROUP: GOD_GROUP }
  };
})(typeof window !== 'undefined' ? window : globalThis);
