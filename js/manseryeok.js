/* NOAH SAJU — 만세력(사주) 계산 엔진 v1.0
 * ------------------------------------------------------------------
 * AI와 완전히 독립된 결정적 계산 엔진. 외부 API·네트워크를 쓰지 않는다.
 *
 * 계산 기준
 *   년주 : 입춘 절입 시각 기준 (그 이전 출생은 전년도)
 *   월주 : 12절(節) 절입 시각 기준
 *   일주 : 율리우스일(JDN) 기반 60갑자 (JDN+49) % 60 = 0(甲子)
 *   시주 : 2시간 단위 12시진, 일간에 따른 시간(時干)
 *   야자시/조자시 : 23시 이후 일주 처리 방식 선택
 *   진태양시 : 경도 보정 + 균시차 (선택)
 *   대운 : 년간 음양 + 성별로 순행/역행, 출생~절입 시각 차이로 기산
 *
 * 천간·지지·오행·십성·지장간·십이운성·십이신살은 아래 표를 따른다.
 * 학파에 따라 달라지는 항목(지장간 배분, 신살 기준 등)은 결과에 기준을 함께 남긴다.
 */
(function (global) {
  'use strict';

  var Lunar = global.NOAH.Lunar;
  var SolarTerms = global.NOAH.SolarTerms;
  var Timezone = global.NOAH.Timezone;
  var DAY = 86400000;

  /* ---------- 기본 표 ---------- */
  var STEMS = [
    { ko: '갑', hanja: '甲', el: '목', yy: '양' },
    { ko: '을', hanja: '乙', el: '목', yy: '음' },
    { ko: '병', hanja: '丙', el: '화', yy: '양' },
    { ko: '정', hanja: '丁', el: '화', yy: '음' },
    { ko: '무', hanja: '戊', el: '토', yy: '양' },
    { ko: '기', hanja: '己', el: '토', yy: '음' },
    { ko: '경', hanja: '庚', el: '금', yy: '양' },
    { ko: '신', hanja: '辛', el: '금', yy: '음' },
    { ko: '임', hanja: '壬', el: '수', yy: '양' },
    { ko: '계', hanja: '癸', el: '수', yy: '음' }
  ];

  var BRANCHES = [
    { ko: '자', hanja: '子', el: '수', yy: '양', animal: '쥐', hidden: [[9, 20]] },
    { ko: '축', hanja: '丑', el: '토', yy: '음', animal: '소', hidden: [[5, 18], [9, 9], [7, 3]] },
    { ko: '인', hanja: '寅', el: '목', yy: '양', animal: '호랑이', hidden: [[0, 16], [2, 7], [4, 7]] },
    { ko: '묘', hanja: '卯', el: '목', yy: '음', animal: '토끼', hidden: [[1, 20], [0, 10]] },
    { ko: '진', hanja: '辰', el: '토', yy: '양', animal: '용', hidden: [[4, 18], [1, 9], [9, 3]] },
    { ko: '사', hanja: '巳', el: '화', yy: '음', animal: '뱀', hidden: [[2, 16], [6, 7], [4, 7]] },
    { ko: '오', hanja: '午', el: '화', yy: '양', animal: '말', hidden: [[3, 11], [5, 9], [2, 10]] },
    { ko: '미', hanja: '未', el: '토', yy: '음', animal: '양', hidden: [[5, 18], [3, 9], [1, 3]] },
    { ko: '신', hanja: '申', el: '금', yy: '양', animal: '원숭이', hidden: [[6, 16], [8, 7], [4, 7]] },
    { ko: '유', hanja: '酉', el: '금', yy: '음', animal: '닭', hidden: [[7, 20], [6, 10]] },
    { ko: '술', hanja: '戌', el: '토', yy: '양', animal: '개', hidden: [[4, 18], [7, 9], [3, 3]] },
    { ko: '해', hanja: '亥', el: '수', yy: '음', animal: '돼지', hidden: [[8, 16], [0, 7], [4, 7]] }
  ];

  // 지장간 항목: [천간index, 일수] — 정기(主氣)를 앞에 둔다
  // 표기 순서는 여기→중기→정기. 연해자평 계열 배분을 따르며,
  // 문헌에 따라 일수·순서가 다를 수 있음을 결과에 명시한다.

  var ELEMENTS = ['목', '화', '토', '금', '수'];
  var ELEMENT_HANJA = { 목: '木', 화: '火', 토: '土', 금: '金', 수: '水' };
  var ELEMENT_COLOR = { 목: 'mok', 화: 'hwa', 토: 'to', 금: 'geum', 수: 'su' };
  var GENERATES = { 목: '화', 화: '토', 토: '금', 금: '수', 수: '목' };
  var CONTROLS = { 목: '토', 토: '수', 수: '화', 화: '금', 금: '목' };

  var STAGES = ['장생', '목욕', '관대', '임관', '제왕', '쇠', '병', '사', '묘', '절', '태', '양'];
  var STAGES_HANJA = ['長生', '沐浴', '冠帶', '臨官', '帝旺', '衰', '病', '死', '墓', '絶', '胎', '養'];
  var JANGSAENG = { 0: 11, 1: 6, 2: 2, 3: 9, 4: 2, 5: 9, 6: 5, 7: 0, 8: 8, 9: 3 };

  var SINSAL_NAMES = ['겁살', '재살', '천살', '지살', '년살', '월살', '망신살', '장성살', '반안살', '역마살', '육해살', '화개살'];
  var SINSAL_HANJA = ['劫殺', '災殺', '天殺', '地殺', '年殺', '月殺', '亡身殺', '將星殺', '攀鞍殺', '驛馬殺', '六害殺', '華蓋殺'];
  // 삼합국별 12신살 시작 지지: 인오술→해, 신자진→사, 사유축→인, 해묘미→신
  var SINSAL_START = { 2: 11, 6: 11, 10: 11, 8: 5, 0: 5, 4: 5, 5: 2, 9: 2, 1: 2, 11: 8, 3: 8, 7: 8 };

  var TEN_GODS = {
    same: { sameYY: '비견', diffYY: '겁재' },
    output: { sameYY: '식신', diffYY: '상관' },
    wealth: { sameYY: '편재', diffYY: '정재' },
    officer: { sameYY: '편관', diffYY: '정관' },
    resource: { sameYY: '편인', diffYY: '정인' }
  };

  var BRANCH_ORDER_FROM_IN = { 2: 0, 3: 1, 4: 2, 5: 3, 6: 4, 7: 5, 8: 6, 9: 7, 10: 8, 11: 9, 0: 10, 1: 11 };

  /* ---------- 유틸 ---------- */
  function ganziOfSexagenary(n) {
    n = ((n % 60) + 60) % 60;
    return { stem: n % 10, branch: n % 12, index: n };
  }

  function sexagenaryIndexOf(stem, branch) {
    for (var k = 0; k < 60; k++) {
      if (k % 10 === stem && k % 12 === branch) return k;
    }
    return -1;
  }

  function stemObj(i) { return STEMS[i]; }
  function branchObj(i) { return BRANCHES[i]; }

  function elementOfStem(i) { return STEMS[i].el; }
  function elementOfBranch(i) { return BRANCHES[i].el; }

  function tenGod(dayStem, otherStem) {
    var d = STEMS[dayStem], o = STEMS[otherStem];
    var sameYY = (d.yy === o.yy);
    if (d.el === o.el) return sameYY ? TEN_GODS.same.sameYY : TEN_GODS.same.diffYY;
    if (GENERATES[d.el] === o.el) return sameYY ? TEN_GODS.output.sameYY : TEN_GODS.output.diffYY;
    if (GENERATES[o.el] === d.el) return sameYY ? TEN_GODS.resource.sameYY : TEN_GODS.resource.diffYY;
    if (CONTROLS[o.el] === d.el) return sameYY ? TEN_GODS.officer.sameYY : TEN_GODS.officer.diffYY;
    if (CONTROLS[d.el] === o.el) return sameYY ? TEN_GODS.wealth.sameYY : TEN_GODS.wealth.diffYY;
    return '?';
  }

  function stageOf(dayStem, branch) {
    var js = JANGSAENG[dayStem];
    var yang = STEMS[dayStem].yy === '양';
    var idx = yang ? (branch - js + 12) % 12 : (js - branch + 12) % 12;
    return { ko: STAGES[idx], hanja: STAGES_HANJA[idx], index: idx };
  }

  function sinsalOf(baseBranch, branch) {
    var start = SINSAL_START[baseBranch];
    var idx = (branch - start + 12) % 12;
    return { ko: SINSAL_NAMES[idx], hanja: SINSAL_HANJA[idx], index: idx };
  }

  function hourBranchOf(hour) {
    // 23:00~00:59 자시(0), 01:00~02:59 축시(1) ...
    return Math.floor(((hour + 1) % 24) / 2);
  }

  function hourStemOf(dayStem, hourBranch) {
    return (dayStem * 2 + hourBranch) % 10;
  }

  function pad2(n) { return (n < 10 ? '0' : '') + n; }

  function formatDateTime(p) {
    return p.year + '-' + pad2(p.month) + '-' + pad2(p.day) + ' ' +
      pad2(p.hour) + ':' + pad2(p.minute || 0);
  }

  function pillar(stem, branch) {
    return {
      stem: stem, branch: branch,
      stemKo: STEMS[stem].ko, stemHanja: STEMS[stem].hanja,
      branchKo: BRANCHES[branch].ko, branchHanja: BRANCHES[branch].hanja,
      ko: STEMS[stem].ko + BRANCHES[branch].ko,
      hanja: STEMS[stem].hanja + BRANCHES[branch].hanja,
      stemElement: STEMS[stem].el, branchElement: BRANCHES[branch].el,
      stemYY: STEMS[stem].yy, branchYY: BRANCHES[branch].yy
    };
  }

  /* ---------- 계산 ---------- */
  function compute(input) {
    var warnings = [];
    var errors = [];

    var name = (input.name || '').trim();
    var gender = input.gender === 'female' ? 'female' : 'male';
    var unknownTime = !!input.unknownTime;
    var calendar = input.calendar === 'lunar' ? 'lunar' : 'solar';

    var y = toInt(input.year), m = toInt(input.month), d = toInt(input.day);
    var hh = unknownTime ? 0 : toInt(input.hour);
    var mi = unknownTime ? 0 : toInt(input.minute);

    if (!y || y < 1900 || y > 2050) errors.push('출생 연도는 1900~2050년 사이여야 합니다.');
    if (m == null || m < 1 || m > 12) errors.push('출생 월을 확인해 주세요.');
    if (d == null || d < 1 || d > 31) errors.push('출생 일을 확인해 주세요.');
    if (!unknownTime) {
      if (hh == null || hh < 0 || hh > 23) errors.push('출생 시(0~23)를 확인해 주세요.');
      if (mi == null || mi < 0 || mi > 59) errors.push('출생 분(0~59)을 확인해 주세요.');
    }
    if (errors.length) return { ok: false, errors: errors, warnings: warnings };

    /* 1. 양력 변환 */
    var solar;
    var lunarInfo = null;
    if (calendar === 'lunar') {
      var lc = Lunar.checkLunar(y, m, d, !!input.leap);
      if (lc) return { ok: false, errors: [Lunar.ERRORS[lc] || '음력 날짜를 확인해 주세요.'], warnings: warnings };
      var conv = Lunar.lunarToSolar(y, m, d, !!input.leap);
      if (!conv.ok) return { ok: false, errors: [Lunar.ERRORS[conv.error]], warnings: warnings };
      solar = { year: conv.year, month: conv.month, day: conv.day };
      lunarInfo = { year: y, month: m, day: d, leap: !!input.leap };
      if (conv.year !== y) warnings.push('음력 ' + y + '년 ' + m + '월 ' + (input.leap ? '윤' : '') + d + '일은 양력 ' + conv.year + '-' + conv.month + '-' + conv.day + '일에 해당합니다.');
    } else {
      var sc = Lunar.checkSolar(y, m, d);
      if (sc) return { ok: false, errors: [Lunar.ERRORS[sc] || '양력 날짜를 확인해 주세요.'], warnings: warnings };
      solar = { year: y, month: m, day: d };
      var lun = Lunar.solarToLunar(y, m, d);
      if (lun.ok) lunarInfo = { year: lun.year, month: lun.month, day: lun.day, leap: lun.leap };
    }

    /* 2. 표준시 해석 */
    var tz = Timezone.resolve({
      regionId: input.regionId, cityId: input.cityId,
      y: solar.year, m: solar.month, d: solar.day, h: hh, mi: mi,
      manualOffset: input.manualOffset, manualLon: input.manualLon, useDst: input.useDst
    });
    (tz.warnings || []).forEach(function (w) { warnings.push(w); });

    var wallParts = { year: solar.year, month: solar.month, day: solar.day, hour: hh, minute: mi };
    var utcMs = Timezone.toUtcMs([solar.year, solar.month, solar.day, hh, mi], tz.offset);

    /* 3. 진태양시 */
    var tst = null;
    var effective = wallParts;
    if (!unknownTime) {
      tst = Timezone.trueSolarTime(utcMs, tz.longitude == null ? 135 : tz.longitude, tz.meridian == null ? 135 : tz.meridian);
      if (input.applyTST) {
        effective = { year: tst.year, month: tst.month, day: tst.day, hour: tst.hour, minute: tst.minute };
      }
    }

    /* 4. 년주 (입춘 기준) */
    var ipchunThis = SolarTerms.ipchunOf(solar.year);
    var sajuYear = utcMs >= ipchunThis.ms ? solar.year : solar.year - 1;
    var ipchunUsed = utcMs >= ipchunThis.ms ? ipchunThis : SolarTerms.ipchunOf(solar.year - 1);
    var yStem = ((sajuYear - 4) % 10 + 10) % 10;
    var yBranch = ((sajuYear - 4) % 12 + 12) % 12;

    /* 5. 월주 (12절 기준) */
    var lastJeol = SolarTerms.lastJeolBefore(utcMs);
    if (!lastJeol) return { ok: false, errors: ['월 기준 절입을 찾지 못했습니다.'], warnings: warnings };
    var mBranch = lastJeol.branch;
    var monthOrder = BRANCH_ORDER_FROM_IN[mBranch];
    var mStem = (yStem * 2 + 2 + monthOrder) % 10;

    /* 6. 일주 */
    var dayParts = effective;
    var joJa = input.jaSiMode === 'jo'; // 조자시(23시부터 다음날 일주)
    if (!unknownTime && joJa && effective.hour >= 23) {
      var nd = Lunar.fromJDN(Lunar.toJDN(effective.year, effective.month, effective.day) + 1);
      dayParts = { year: nd.year, month: nd.month, day: nd.day, hour: effective.hour, minute: effective.minute };
    }
    var dayJdn = Lunar.toJDN(dayParts.year, dayParts.month, dayParts.day);
    var dayIdx60 = ((dayJdn + 49) % 60 + 60) % 60;
    var dStem = dayIdx60 % 10;
    var dBranch = dayIdx60 % 12;

    /* 7. 시주 */
    var hourPillar = null;
    var hourBranch = null;
    if (!unknownTime) {
      hourBranch = hourBranchOf(effective.hour);
      var hStem = hourStemOf(dStem, hourBranch);
      hourPillar = pillar(hStem, hourBranch);
    }

    var yearP = pillar(yStem, yBranch);
    var monthP = pillar(mStem, mBranch);
    var dayP = pillar(dStem, dBranch);

    /* 8. 분포 */
    var chars = [
      { pos: '년', kind: 'stem', stem: yStem, branch: yBranch },
      { pos: '월', kind: 'stem', stem: mStem, branch: mBranch },
      { pos: '일', kind: 'stem', stem: dStem, branch: dBranch }
    ];
    var elementsCount = { 목: 0, 화: 0, 토: 0, 금: 0, 수: 0 };
    var yyCount = { 양: 0, 음: 0 };
    function addCount(el, yy) { elementsCount[el]++; yyCount[yy]++; }
    [yStem, mStem, dStem].forEach(function (s) { addCount(STEMS[s].el, STEMS[s].yy); });
    [yBranch, mBranch, dBranch].forEach(function (b) { addCount(BRANCHES[b].el, BRANCHES[b].yy); });
    if (hourPillar) {
      addCount(STEMS[hourPillar.stem].el, STEMS[hourPillar.stem].yy);
      addCount(BRANCHES[hourPillar.branch].el, BRANCHES[hourPillar.branch].yy);
    }

    /* 9. 십성 */
    var tenGodTable = [
      { pos: '년', stem: yStem, branch: yBranch, stemGod: tenGod(dStem, yStem), branchGod: tenGod(dStem, BRANCHES[yBranch].hidden[0][0]) },
      { pos: '월', stem: mStem, branch: mBranch, stemGod: tenGod(dStem, mStem), branchGod: tenGod(dStem, BRANCHES[mBranch].hidden[0][0]) },
      { pos: '일', stem: dStem, branch: dBranch, stemGod: '일간(我)', branchGod: tenGod(dStem, BRANCHES[dBranch].hidden[0][0]) }
    ];
    if (hourPillar) {
      tenGodTable.push({
        pos: '시', stem: hourPillar.stem, branch: hourPillar.branch,
        stemGod: tenGod(dStem, hourPillar.stem),
        branchGod: tenGod(dStem, BRANCHES[hourPillar.branch].hidden[0][0])
      });
    }

    /* 10. 지장간 */
    var hiddenTable = [
      { pos: '년', branch: yBranch },
      { pos: '월', branch: mBranch },
      { pos: '일', branch: dBranch }
    ];
    if (hourPillar) hiddenTable.push({ pos: '시', branch: hourPillar.branch });
    hiddenTable = hiddenTable.map(function (row) {
      return {
        pos: row.pos,
        branch: row.branch,
        branchKo: BRANCHES[row.branch].ko,
        branchHanja: BRANCHES[row.branch].hanja,
        items: hiddenItems(row.branch, dStem)
      };
    });

    /* 11. 십이운성 */
    var stageRows = [
      { pos: '년', branch: yBranch }, { pos: '월', branch: mBranch }, { pos: '일', branch: dBranch }
    ];
    if (hourPillar) stageRows.push({ pos: '시', branch: hourPillar.branch });
    stageRows = stageRows.map(function (r) {
      var s = stageOf(dStem, r.branch);
      return { pos: r.pos, branchKo: BRANCHES[r.branch].ko, branchHanja: BRANCHES[r.branch].hanja, stage: s.ko, stageHanja: s.hanja, stageIndex: s.index };
    });

    /* 12. 십이신살 (년지 기준·일지 기준 각각) */
    var sinsalRows = [
      { pos: '년', branch: yBranch }, { pos: '월', branch: mBranch }, { pos: '일', branch: dBranch }
    ];
    if (hourPillar) sinsalRows.push({ pos: '시', branch: hourPillar.branch });
    sinsalRows = sinsalRows.map(function (r) {
      var byYear = sinsalOf(yBranch, r.branch);
      var byDay = sinsalOf(dBranch, r.branch);
      return {
        pos: r.pos, branchKo: BRANCHES[r.branch].ko, branchHanja: BRANCHES[r.branch].hanja,
        byYear: { ko: byYear.ko, hanja: byYear.hanja },
        byDay: { ko: byDay.ko, hanja: byDay.hanja }
      };
    });

    /* 13. 대운 */
    var yearYY = STEMS[yStem].yy;
    var forward = (yearYY === '양' && gender === 'male') || (yearYY === '음' && gender === 'female');
    var anchorTerm = forward ? SolarTerms.nextJeolAfter(utcMs) : SolarTerms.lastJeolBefore(utcMs);
    var diffMs = anchorTerm ? Math.abs(anchorTerm.ms - utcMs) : 0;
    var diffDays = diffMs / DAY;
    var totalMonthsExact = diffDays * 4; // 3일 = 1년 = 12개월 → 1일 = 4개월
    var daeunYears = Math.floor(diffDays / 3);
    var remMonths = totalMonthsExact - daeunYears * 12;
    var daeunMonths = Math.floor(remMonths);
    var daeunDays = Math.round((remMonths - daeunMonths) * 30);

    var monthSexa = sexagenaryIndexOf(mStem, mBranch);
    var daeunList = [];
    for (var i = 0; i < 10; i++) {
      var step = forward ? (i + 1) : -(i + 1);
      var g = ganziOfSexagenary(monthSexa + step);
      daeunList.push({
        order: i + 1,
        age: daeunYears + i * 10,
        startYear: solar.year + daeunYears + i * 10,
        stem: g.stem, branch: g.branch,
        ko: STEMS[g.stem].ko + BRANCHES[g.branch].ko,
        hanja: STEMS[g.stem].hanja + BRANCHES[g.branch].hanja,
        stemGod: tenGod(dStem, g.stem),
        branchGod: tenGod(dStem, BRANCHES[g.branch].hidden[0][0])
      });
    }

    /* 14. 세운 */
    var ref = input.refDate && input.refDate.year ? input.refDate : todayParts();
    var refY = Math.max(1900, Math.min(2050, toInt(ref.year) || solar.year));
    var seun = [];
    for (var sy = refY - 2; sy <= refY + 8; sy++) {
      if (sy < 1900 || sy > 2050) continue;
      var sStem = ((sy - 4) % 10 + 10) % 10;
      var sBranch = ((sy - 4) % 12 + 12) % 12;
      var ip = SolarTerms.ipchunOf(sy);
      seun.push({
        year: sy,
        age: sy - solar.year,
        stem: sStem, branch: sBranch,
        ko: STEMS[sStem].ko + BRANCHES[sBranch].ko,
        hanja: STEMS[sStem].hanja + BRANCHES[sBranch].hanja,
        stemGod: tenGod(dStem, sStem),
        branchGod: tenGod(dStem, BRANCHES[sBranch].hidden[0][0]),
        ipchun: SolarTerms.formatKst(ip.kst, false),
        current: sy === refY
      });
    }

    /* 15. 월운 (기준 연도의 입춘~다음 해 소한) */
    var wolun = [];
    var yTerms = SolarTerms.termsBetween(refY, refY + 1);
    for (var wi = 0; wi < yTerms.length; wi++) {
      var t = yTerms[wi];
      if (!t.jeol) continue;
      if (t.ms < SolarTerms.ipchunOf(refY).ms) continue;
      var wOrder = BRANCH_ORDER_FROM_IN[t.branch];
      var wYear = t.ms >= SolarTerms.ipchunOf(refY + 1).ms ? refY + 1 : refY;
      var wYearStem = ((wYear - 4) % 10 + 10) % 10;
      var wStem = (wYearStem * 2 + 2 + wOrder) % 10;
      wolun.push({
        name: t.key, hanja: t.hanja, branch: t.branch,
        stem: wStem,
        ko: STEMS[wStem].ko + BRANCHES[t.branch].ko,
        hanjaGanzi: STEMS[wStem].hanja + BRANCHES[t.branch].hanja,
        start: SolarTerms.formatKst(t.kst, false),
        stemGod: tenGod(dStem, wStem),
        branchGod: tenGod(dStem, BRANCHES[t.branch].hidden[0][0])
      });
      if (wolun.length >= 12) break;
    }

    /* 16. 일진 (기준일부터 7일) */
    var iljin = [];
    var baseJdn = Lunar.toJDN(refY, toInt(ref.month) || solar.month, toInt(ref.day) || solar.day);
    for (var di = 0; di < 7; di++) {
      var j = baseJdn + di;
      var dt = Lunar.fromJDN(j);
      var idx60 = ((j + 49) % 60 + 60) % 60;
      iljin.push({
        date: dt.year + '-' + pad2(dt.month) + '-' + pad2(dt.day),
        weekday: '일월화수목금토'[Lunar.weekday(dt.year, dt.month, dt.day)],
        stem: idx60 % 10, branch: idx60 % 12,
        ko: STEMS[idx60 % 10].ko + BRANCHES[idx60 % 12].ko,
        hanja: STEMS[idx60 % 10].hanja + BRANCHES[idx60 % 12].hanja,
        stemGod: tenGod(dStem, idx60 % 10),
        current: di === 0
      });
    }

    /* 17. 계산 근거 */
    var basis = {
      engine: 'NOAH PRECISION SAJU v1.0',
      solarDate: solar.year + '-' + pad2(solar.month) + '-' + pad2(solar.day),
      lunarDate: lunarInfo ? lunarInfo.year + '-' + pad2(lunarInfo.month) + '-' + pad2(lunarInfo.day) + (lunarInfo.leap ? ' (윤달)' : '') : null,
      timezoneLabel: tz.label,
      standardOffset: Timezone.formatOffset(tz.standardOffset),
      appliedOffset: Timezone.formatOffset(tz.offset),
      dstApplied: tz.dstApplied,
      dstNote: tz.dstNote,
      longitude: tz.longitude,
      meridian: tz.meridian,
      utc: new Date(utcMs).toISOString().replace('.000Z', 'Z'),
      wallClock: unknownTime ? '출생시간 미상' : formatDateTime(wallParts),
      tstApplied: !!input.applyTST && !unknownTime,
      tstCorrectionMinutes: tst ? round2(tst.correctionMinutes) : null,
      tstLongitudeCorrection: tst ? round2(tst.longitudeCorrectionMinutes) : null,
      tstEquationOfTime: tst ? round2(tst.equationOfTimeMinutes) : null,
      tstTime: tst ? formatDateTime({ year: tst.year, month: tst.month, day: tst.day, hour: tst.hour, minute: tst.minute }) : null,
      effectiveTime: unknownTime ? '출생시간 미상' : formatDateTime(effective),
      jaSiMode: joJa ? '조자시 (23시부터 다음날 일주)' : '야자시 (23시는 당일 일주 유지)',
      sajuYear: sajuYear,
      ipchun: SolarTerms.formatKst(ipchunUsed.kst, true),
      ipchunNote: sajuYear === solar.year ? '입춘 이후 출생 → 해당 연도 년주' : '입춘 이전 출생 → 전년도 년주',
      monthTerm: lastJeol.key,
      monthTermTime: SolarTerms.formatKst(lastJeol.kst, true),
      monthTermNote: lastJeol.key + ' 절입 이후 → ' + BRANCHES[mBranch].ko + '월',
      dayJdn: dayJdn,
      dayNote: '율리우스일 ' + dayJdn + ' 기준 60갑자',
      daeunDirection: forward ? '순행' : '역행',
      daeunDirectionNote: (yearYY + '년 ' + (gender === 'male' ? '남' : '여')) + ' → ' + (forward ? '순행' : '역행'),
      daeunStartDiff: round1(diffDays) + '일',
      daeunAnchor: anchorTerm ? anchorTerm.key + ' ' + SolarTerms.formatKst(anchorTerm.kst, true) : null,
      daeunYears: daeunYears + '년 ' + daeunMonths + '개월 ' + daeunDays + '일',
      daeunRule: '3일=1년, 1일=4개월, 1시간=5일 · 대운수는 버림',
      deltatSeconds: round2(SolarTerms.deltaTSeconds(SolarTerms.unixMsToJD(utcMs))),
      termsSource: 'VSOP87D(IMCCE) + Meeus 장동·광행차, ΔT=IERS 표',
      lunarSource: 'korean_lunar_calendar (KASI 호환) 1900~2050',
      hiddenNote: '지장간 일수·순서는 문헌(연해자평 계열)에 따라 다를 수 있습니다.',
      sinsalNote: '십이신살은 삼합 기준 년지·일지 각각으로 산출했습니다.',
      stageNote: '십이운성은 일간 기준으로 산출했습니다.'
    };

    /* 18. 주의 사항 */
    if (unknownTime) {
      warnings.push('출생시간을 모르므로 시주를 만들지 않고 삼주(년·월·일)만 표시합니다. 23시 이후 출생이었다면 일주가 하루 달라질 수 있습니다.');
    }
    if (input.applyTST && tst) {
      var diffMin = tst.correctionMinutes;
      if (Math.abs(diffMin) >= 30) {
        warnings.push('진태양시 보정량이 ' + round1(diffMin) + '분입니다. 시주 경계(짝수 시)에 가까우면 시주가 달라질 수 있으니 보정 전후를 비교해 보세요.');
      }
    }
    if (Math.abs(diffMs) < 3600000 && anchorTerm) {
      warnings.push('출생 시각이 ' + anchorTerm.key + ' 절입 시각과 1시간 이내로 가깝습니다. 대운 기산과 월주가 절입 시각에 민감합니다.');
    }

    return {
      ok: true,
      warnings: warnings,
      input: {
        name: name, gender: gender, calendar: calendar, leap: !!input.leap,
        year: y, month: m, day: d, hour: unknownTime ? null : hh, minute: unknownTime ? null : mi,
        unknownTime: unknownTime, regionId: input.regionId, cityId: input.cityId,
        applyTST: !!input.applyTST, jaSiMode: joJa ? 'jo' : 'ya', refDate: ref
      },
      solar: solar,
      lunar: lunarInfo,
      timezone: tz,
      tst: tst,
      effective: effective,
      pillars: { year: yearP, month: monthP, day: dayP, hour: hourPillar },
      dayMaster: {
        stem: dStem, stemKo: STEMS[dStem].ko, stemHanja: STEMS[dStem].hanja,
        element: STEMS[dStem].el, elementHanja: ELEMENT_HANJA[STEMS[dStem].el], yinYang: STEMS[dStem].yy
      },
      counts: { elements: elementsCount, yinYang: yyCount, total: hourPillar ? 8 : 6 },
      tenGods: tenGodTable,
      hiddenStems: hiddenTable,
      stages: stageRows,
      sinsal: { rows: sinsalRows, baseYear: BRANCHES[yBranch].ko, baseDay: BRANCHES[dBranch].ko },
      daeun: {
        forward: forward, years: daeunYears, months: daeunMonths, days: daeunDays,
        startAge: daeunYears, list: daeunList
      },
      seun: seun,
      wolun: wolun,
      iljin: iljin,
      basis: basis
    };
  }

  // 지장간 표시용: 여기 → 중기 → 정기 순으로, 역할 이름을 붙인다
  function hiddenItems(branch, dayStem) {
    var raw = BRANCHES[branch].hidden; // [정기, 중기, 여기] 순서로 저장됨
    var roles = raw.length === 1 ? ['정기'] : raw.length === 2 ? ['정기', '여기'] : ['정기', '중기', '여기'];
    var items = raw.map(function (it, i) {
      return {
        stem: it[0], stemKo: STEMS[it[0]].ko, stemHanja: STEMS[it[0]].hanja,
        element: STEMS[it[0]].el, days: it[1], role: roles[i], tenGod: tenGod(dayStem, it[0])
      };
    });
    return items.slice().reverse();
  }

  function round1(v) { return Math.round(v * 10) / 10; }
  function round2(v) { return Math.round(v * 100) / 100; }
  function toInt(v) {
    if (v === null || v === undefined || v === '') return null;
    var n = typeof v === 'number' ? v : parseInt(String(v).replace(/[^0-9-]/g, ''), 10);
    return isNaN(n) ? null : n;
  }
  function todayParts() {
    var d = new Date();
    return { year: d.getFullYear(), month: d.getMonth() + 1, day: d.getDate() };
  }

  global.NOAH = global.NOAH || {};
  global.NOAH.Manseryeok = {
    VERSION: '1.0.0',
    STEMS: STEMS,
    BRANCHES: BRANCHES,
    ELEMENTS: ELEMENTS,
    ELEMENT_HANJA: ELEMENT_HANJA,
    ELEMENT_COLOR: ELEMENT_COLOR,
    STAGES: STAGES,
    SINSAL_NAMES: SINSAL_NAMES,
    compute: compute,
    tenGod: tenGod,
    stageOf: stageOf,
    sinsalOf: sinsalOf,
    hourBranchOf: hourBranchOf
  };
})(typeof window !== 'undefined' ? window : globalThis);
