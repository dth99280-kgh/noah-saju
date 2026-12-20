/* NOAH SAJU — 신년운세 (2027 정미년) v1.0
 * ------------------------------------------------------------------
 * PHASE 4 타임라인(NOAH.SajuTimeline)이 이미 계산하는 값만 가져다
 * '한 해 미리 보기' 한 장으로 다시 엮는다.
 *   · 세운 : 입춘 기준 그해의 간지·십성·용신 부합도·원국 관계·대운 관계
 *   · 월운 : 12절 입입 기준 12개월(달력 1~12월)의 간지·십성·부합도·관계
 * 새 명리 규칙이나 새 점수 엔진을 만들지 않는다. 문장만 새로 쓴다.
 *
 * 원칙
 *   · 확정 예언·공포 조장 금지. 사건(사망·이혼·질병·성공)을 단정하지 않는다.
 *   · 운세 점수·확률·등급을 만들지 않는다. 좋은 달/조심할 달은 기존
 *     용신·기신 부합도와 합·충 개수만으로 고른 '순서'이며 성적표가 아니다.
 *   · 쉬운 일상어가 본문, 한자·명리 근거는 접힌 토글(basis)에 담는다.
 *   · 캐릭터 규칙(보는 사람이 남성이면 아씨, 여성이면 도령)은 app.js가 정한다.
 *
 * 연도를 바꿀 때는 아래 NEW_YEAR 한 곳만 고치면 된다.
 * (간지·월운·문장·카드 제목이 모두 이 값에서 파생된다.)
 */
(function (global) {
  'use strict';

  var NEW_YEAR = 2027;          /* ← 다음 해 신년운세는 이 값만 바꾼다 */
  var VERSION = '1.0.0';
  var APP_URL = 'dth99280-kgh.github.io/noah-saju';
  var CARD_W = 1080, CARD_H = 1440;

  var MR = global.NOAH && global.NOAH.Manseryeok;
  var SA = global.NOAH && global.NOAH.SajuAnalysis;
  var TL = global.NOAH && global.NOAH.SajuTimeline;
  if (!MR || !SA || !TL) throw new Error('SajuNewYear: Manseryeok·SajuAnalysis·SajuTimeline 모듈이 먼저 로드되어야 합니다.');

  function E() { return global.NOAH && global.NOAH.SajuEasy ? global.NOAH.SajuEasy : null; }
  function godEasy(g) { var e = E(); return e && g ? e.godEasy(g) : (g || ''); }
  function fitEasy(v) { var e = E(); return e && v ? e.fitEasy(v) : (v || ''); }
  /* 문장 안에 바로 붙는 형태: '내게 잘 맞는 기운' 처럼 관형형으로 쓴다. */
  var FIT_WORD = {
    '부합': '잘 맞는', '부분 부합': '조금 맞는', '혼재': '섞인',
    '어긋남': '버거운', '견제': '힘이 새는', '중립': '평범한'
  };
  function fitWord(v) { return FIT_WORD[v] || (v || ''); }
  function groupOf(g) { return TL._internal.GOD_GROUP[g] || null; }
  function uniq(arr) {
    var seen = {}, out = [];
    arr.forEach(function (x) { if (x && !seen[x]) { seen[x] = 1; out.push(x); } });
    return out;
  }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }

  /* ---------- 연도 ---------- */
  function yearGanji(year) {
    var stem = ((year - 4) % 10 + 10) % 10;
    var branch = ((year - 4) % 12 + 12) % 12;
    return {
      year: year, stem: stem, branch: branch,
      ko: MR.STEMS[stem].ko + MR.BRANCHES[branch].ko,
      hanja: MR.STEMS[stem].hanja + MR.BRANCHES[branch].hanja,
      stemKo: MR.STEMS[stem].ko, stemHanja: MR.STEMS[stem].hanja, stemElement: MR.STEMS[stem].el,
      branchKo: MR.BRANCHES[branch].ko, branchHanja: MR.BRANCHES[branch].hanja, branchElement: MR.BRANCHES[branch].el,
      label: year + ' ' + MR.STEMS[stem].ko + MR.BRANCHES[branch].ko + '년',
      labelHanja: year + ' ' + MR.STEMS[stem].hanja + MR.BRANCHES[branch].hanja + '년'
    };
  }

  /* 신년운세를 보여 줄 시기인가: 그해와 바로 전 해(12월부터)에만 보여 준다.
   * 해가 지나면 배너·버튼이 자연히 사라진다. */
  function isActive(now) {
    var y = (now && now.getFullYear) ? now.getFullYear() : new Date().getFullYear();
    return y === NEW_YEAR || y === NEW_YEAR - 1;
  }

  function yearTitle(year) {
    var gz = yearGanji(year || NEW_YEAR);
    return gz.year + ' ' + gz.ko + '년 신년운세';
  }

  /* ---------- 세운 · 월운 (기존 엔진 값) ---------- */
  function seunOf(result, analysis, year) {
    var list = TL.seunTimeline(result, analysis, year, 0).items;
    return list[0] || null;
  }

  function monthOf(result, analysis, year, month) {
    var ctx = TL._internal.monthContextAt({ year: year, month: month, day: 15 });
    if (!ctx) return null;
    var dayStem = result.pillars.day.stem;
    var stemGod = MR.tenGod(dayStem, ctx.stem);
    var branchGod = MR.tenGod(dayStem, MR.BRANCHES[ctx.branch].hidden[0][0]);
    var rel = SA.relateExternal(result, { stem: ctx.stem, branch: ctx.branch });
    var mctx = { order: month - 1, key: 'newyear:' + year + ':' + month, span: 'month' };
    var fit = TL.fitOf(analysis, MR.STEMS[ctx.stem].el, MR.BRANCHES[ctx.branch].el, mctx);
    var theme = TL._internal.themeOf(stemGod, branchGod, analysis, mctx);
    var guide = TL._internal.guideOf(rel, stemGod, branchGod, 'month', analysis, mctx);
    return {
      month: month, label: month + '월', jeol: ctx.name, start: ctx.start,
      stem: ctx.stem, branch: ctx.branch,
      ko: ctx.ko, hanja: MR.STEMS[ctx.stem].hanja + MR.BRANCHES[ctx.branch].hanja,
      stemElement: MR.STEMS[ctx.stem].el, branchElement: MR.BRANCHES[ctx.branch].el,
      stemGod: stemGod, branchGod: branchGod,
      fit: fit, relations: rel, theme: theme, guide: guide,
      score: monthScore(fit, rel)
    };
  }

  /* 좋은 달/조심할 달 고르기: 기존 용신·기신 부합도 + 합·충·형·파·해 개수만 센다.
   * 점수는 화면에 쓰지 않고 정렬에만 쓴다(운세 점수 아님). */
  var FIT_SCORE = { '부합': 30, '부분 부합': 20, '중립': 0, '혼재': -10, '견제': -15, '어긋남': -25 };
  function monthScore(fit, rel) {
    var s = FIT_SCORE[fit && fit.verdict] || 0;
    if (!rel) return s;
    s += rel.hap.length;
    s -= rel.chung.length + rel.hyeong.length + rel.pa.length + rel.hae.length;
    return s;
  }

  function byScore(a, b) {
    if (b.score !== a.score) return b.score - a.score;
    return a.month - b.month;
  }

  /* 12달 캘린더 색 구분 (v1.1)
   * 새 점수를 만들지 않고, 이 해 12달을 서로 견준 상대 순서만 쓴다(이미 좋은 달·조심할 달을
   * 고를 때 쓰는 monthScore 그대로). 위에서 4달=좋음, 가운데 4달=보통, 아래 4달=조심.
   * 다른 해·다른 사람과 비교한 점수도, 등급도 아니다. */
  var MONTH_GRADE = {
    '부합': 'good', '부분 부합': 'good',
    '중립': 'mid',
    '혼재': 'care', '견제': 'care', '어긋남': 'care'
  };
  var GRADE_WORD = { good: '좋음', mid: '보통', care: '조심' };
  function monthGradeOf(fit) {
    return MONTH_GRADE[(fit && fit.verdict) || ''] || 'mid';
  }

  /* ---------- 문장 사전 ---------- */
  var WORK_LINE = {
    비겁: '내가 결정하고 내가 책임지는 일이 늘어요. 역할이 겹치면 힘이 빠지니 경계를 먼저 정하세요.',
    식상: '만들고 알리는 일에서 힘이 나요. 벌인 일 중 하나를 끝까지 끝내면 성과가 남아요.',
    재성: '숫자와 결과로 말하는 일이 늘어요. 관리할 대상을 줄이면 남는 게 커져요.',
    관성: '맡는 역할이 커지고 기준이 생겨요. 책임의 범위를 문서로 정해 두면 훨씬 편해요.',
    인성: '배우고 정리하는 일이 힘이 돼요. 모으기만 하지 말고 하나를 써먹어 보세요.',
    _default: '하던 일의 순서를 다시 정하는 해예요. 새로 벌이기보다 하나를 끝내는 쪽이 남아요.'
  };
  var FIT_HINT = {
    '부합': '내게 잘 맞는 기운이라 미뤄 둔 일을 꺼내기 좋아요.',
    '부분 부합': '작은 시도부터 쌓기 좋아요.',
    '혼재': '벌이는 일과 지키는 일을 나눠서 하세요.',
    '어긋남': '새로 벌이기보다 하던 일을 정리하는 쪽이 편해요.',
    '견제': '힘이 새는 지점을 먼저 막으세요.',
    '중립': '평소 방식이 그대로 나와요.'
  };
  var WORK_SHORT = {
    비겁: '역할 경계를 먼저 정하기',
    식상: '하나를 끝까지 끝내기',
    재성: '관리할 대상 줄이기',
    관성: '책임 범위 문서로 정하기',
    인성: '배운 것 하나 써먹기',
    _default: '하던 일의 순서 정리'
  };
  var YEAR_WORD = {
    '자립과 경쟁': '여럿보다 하나, 같이보다 내 기준',
    '경쟁과 분배': '몫과 비용은 처음에 정하기',
    '표현과 생산': '하나를 오래 이어 가기',
    '재능의 확장과 마찰': '말을 다듬어 재능 남기기',
    '기회와 확장': '벌이되, 챙길 사람 정하기',
    '관리와 축적': '새는 돈부터 막기',
    '압박과 돌파': '버티기보다 순서 정하기',
    '질서와 책임': '자리를 확인하고 지킬 것 지키기',
    '탐구와 재편': '배우되 하나는 정하기',
    '학습과 보호': '채운 것을 밖으로 꺼내 쓰기'
  };
  var YEAR_TAG = {
    '자립과 경쟁': '내 기준을 세우는',
    '경쟁과 분배': '몫을 정하는',
    '표현과 생산': '하나를 끝내는',
    '재능의 확장과 마찰': '말을 다듬는',
    '기회와 확장': '판을 넓히는',
    '관리와 축적': '새는 돈을 막는',
    '압박과 돌파': '순서를 정하는',
    '질서와 책임': '자리를 지키는',
    '탐구와 재편': '하나를 고르는',
    '학습과 보호': '채워서 쓰는',
    _default: '흐름을 타는'
  };

  /* ---------- 월별 한 줄 ---------- */
  function monthWhy(it, tone, analysis) {
    var V24 = global.NOAH && (global.NOAH.SajuV25 || global.NOAH.SajuV24);
    if (V24 && V24.monthWhy) {
      try {
        var by24 = V24.monthWhy(it, tone, analysis, { order: (it.month || 1) - 1, key: 'why:' + it.month });
        if (by24) return by24;
      } catch (e) { /* 기존 문장으로 */ }
    }
    var parts = [];
    if (tone === 'good') {
      if (it.fit.verdict === '부합' || it.fit.verdict === '부분 부합') parts.push('내게 ' + fitWord(it.fit.verdict) + ' 기운이 와요.');
      else parts.push('크게 부딪히는 기운은 아니에요.');
      if (it.relations.hap.length >= 2) parts.push('사람과 일이 한 방향으로 묶이기 쉬워요.');
      else if (it.relations.hap.length === 1) parts.push('원국과 묶이는 관계가 하나 있어요.');
      else parts.push('원국과 크게 부딪히지 않아요.');
      if (it.guide.do.length) parts.push('이 달에는 ' + it.guide.do[0] + ' 좋아요.');
      else parts.push('미뤄 둔 일을 일정에 넣기 좋아요.');
    } else {
      if (it.fit.verdict === '어긋남' || it.fit.verdict === '견제') parts.push('내게 ' + fitWord(it.fit.verdict) + ' 기운이 와요.');
      else parts.push('기운이 세게 밀지는 않아요.');
      if (it.relations.chung.length) parts.push('원국과 부딪히는 관계가 있어요.');
      else if (it.relations.hyeong.length) parts.push('서류·말에서 마찰이 생기기 쉬워요.');
      else if (it.relations.pa.length || it.relations.hae.length) parts.push('약속이 어긋나기 쉬워요.');
      else parts.push('뚜렷하게 부딪히는 관계는 적어요.');
      parts.push('큰 결정은 하루 두고 보고, 계약·이사는 서두르지 마세요.');
    }
    return parts.join(' ');
  }

  function monthCardLine(it) {
    if (it.fit.verdict === '부합') return '잘 맞는 기운 + ' + (it.relations.hap.length ? '묶이는 관계' : '무난한 흐름');
    if (it.fit.verdict === '부분 부합') return '조금 맞는 기운 + ' + (it.relations.hap.length ? '묶이는 관계' : '무난한 흐름');
    if (it.relations.chung.length) return '부딪히는 기운 + 충';
    if (it.relations.hyeong.length) return '답답한 기운 + 형';
    if (it.relations.pa.length || it.relations.hae.length) return '어긋나기 쉬운 달';
    return it.fit.verdict === '견제' ? '힘이 새기 쉬운 달' : '속도를 늦추면 편한 달';
  }

  /* ---------- 상·하반기 ---------- */
  function halfOf(months, from, to, label, analysis) {
    var arr = months.filter(function (m) { return m.month >= from && m.month <= to; });
    var favor = 0, against = 0, mixed = 0, groups = {}, best = null;
    arr.forEach(function (m) {
      var v = m.fit.verdict;
      if (v === '부합' || v === '부분 부합') favor++;
      else if (v === '어긋남' || v === '견제') against++;
      else mixed++;
      [groupOf(m.stemGod), groupOf(m.branchGod)].forEach(function (g) { if (g) groups[g] = (groups[g] || 0) + 1; });
      if (!best || m.score > best.score) best = m;
    });
    var fam = (favor >= 3 && favor > against) ? 'favor' : (against >= 3 && against > favor) ? 'against' : 'mixed';
    var lead;
    if (fam === 'favor') lead = label + '는 내게 잘 맞는 기운이 이어져요.';
    else if (fam === 'against') lead = label + '는 내게 버거운 기운이 자주 와요.';
    else lead = label + '는 좋은 기운과 버거운 기운이 섞여 와요.';

    var dom = null, domN = -1;
    Object.keys(groups).forEach(function (g) { if (groups[g] > domN) { domN = groups[g]; dom = g; } });
    var plain = { 비겁: '내 힘으로 밀어붙이는', 식상: '만들어 내고 표현하는', 재성: '현실의 숫자를 다루는', 관성: '역할과 책임을 지는', 인성: '배우고 정리하는' }[dom] || '하던 일을 이어 가는';
    var body = '이 기간에는 ' + plain + ' 일이 많아요.';
    /* v2.5(없으면 v2.4) — 반기 문단의 첫 두 문장도 사람·반기 값에 따라 갈라 쓴다. */
    var V24h = global.NOAH && (global.NOAH.SajuV25 || global.NOAH.SajuV24);
    if (V24h && V24h.halfParts) {
      try {
        var hp = V24h.halfParts({ label: label, favor: favor, against: against, dominant: dom, fam: fam }, analysis);
        if (hp && hp.lead && hp.body) { lead = hp.lead; body = hp.body; }
      } catch (e) { /* 기존 문장 유지 */ }
    }

    var action = best && best.guide.do.length ? best.guide.do[0] : '';
    var tail = '';
    if (best) {
      /* v2.5 — 버거운 반기에서는 '제일 편해요'라고 단정하지 않는다. */
      var bestLead = fam === 'against'
        ? '그중 ' + best.month + '월(' + best.jeol + '월)이 그나마 숨을 돌리기 좋은 달이에요.'
        : fam === 'favor'
          ? '그중 ' + best.month + '월(' + best.jeol + '월)이 제일 편해요.'
          : '그중 ' + best.month + '월(' + best.jeol + '월)이 무난한 달이에요.';
      tail = bestLead + ' ' + (action ? action + ' 좋아요.' : '미뤄 둔 일을 꺼내기 좋아요.');
    }
    return {
      key: label, from: from, to: to,
      months: arr.map(function (m) { return m.label; }),
      text: lead + ' ' + body + (tail ? ' ' + tail : ''),
      cardLine: lead.replace(label + '는 ', '').replace(/\.$/, ''),
      counts: { favor: favor, against: against, mixed: mixed },
      dominant: dom, best: best ? best.month : null,
      action: action, bestDo: best ? best.guide.do.slice(0, 2) : [],
      basis: arr.map(function (m) {
        return m.month + '월 ' + m.jeol + '월 ' + m.ko + '(' + m.hanja + ') · ' +
          '천간 ' + m.stemGod + ' · 지지 ' + m.branchGod + ' · 내게 ' + m.fit.verdict +
          (m.relations.summary ? ' · 원국 ' + m.relations.summary : ' · 원국과 뚜렷한 관계 없음');
      })
    };
  }

  /* ---------- 일·돈·사랑·건강 ---------- */
  function pointOf(key, text, short, note, basis, evidence) {
    return { key: key, label: key, text: text, short: short, note: note || '', basis: basis, evidence: evidence || '' };
  }

  function dayPalaceHits(seun) {
    var out = { chung: false, hap: false, hyeong: false, paehae: false };
    (seun.relations.items || []).forEach(function (it) {
      var withDay = it.with && it.with.indexOf('일주') === 0;
      if (!withDay) return;
      if (it.type === '충') out.chung = true;
      else if (it.type === '육합' || it.type === '삼합' || it.type === '반합' || it.type === '방합' || it.type === '가합' || it.type === '천간합') out.hap = true;
      else if (it.type === '형') out.hyeong = true;
      else if (it.type === '파' || it.type === '해') out.paehae = true;
    });
    return out;
  }

  function godCounts(result) {
    var c = { 비견: 0, 겁재: 0, 식신: 0, 상관: 0, 편재: 0, 정재: 0, 편관: 0, 정관: 0, 편인: 0, 정인: 0 };
    (result.tenGods || []).forEach(function (t) {
      if (c[t.stemGod] != null) c[t.stemGod]++;
      if (c[t.branchGod] != null) c[t.branchGod]++;
    });
    return c;
  }

  function pointsOf(result, analysis, seun, months) {
    var gc = godCounts(result);
    var g1 = groupOf(seun.stemGod), g2 = groupOf(seun.branchGod);
    var groups = uniq([g1, g2]);
    var dayStemKo = result.dayMaster.stemKo, dayStemHanja = result.dayMaster.stemHanja;
    var mainG = g1 || g2;
    var fitHint = FIT_HINT[seun.fit.verdict] || '';
    var v25f = (global.NOAH && global.NOAH.SajuV25) ? global.NOAH.SajuV25.facts(analysis || {}) : null;
    var topTxt = v25f && v25f.top ? (v25f.top + ' ' + (Math.round((v25f.topRatio || 0) * 10) / 10).toFixed(1) + '%') : '';
    var out = [];

    /* 일 */
    var work = WORK_LINE[mainG] || WORK_LINE._default;
    var stH = MR.STEMS[seun.stem].hanja, stK = MR.STEMS[seun.stem].ko;
    var brH = MR.BRANCHES[seun.branch].hanja, brK = MR.BRANCHES[seun.branch].ko;
    out.push(pointOf(
      '일', work + ' ' + fitHint, WORK_SHORT[mainG] || WORK_SHORT._default,
      '',
      [
        '2027 세운 ' + seun.ko + '(' + seun.hanja + ') — 천간 ' + stH + '(' + stK + ')은 일간 ' +
          dayStemHanja + '(' + dayStemKo + ') 기준 ' + seun.stemGod + ', 지지 ' + brH + '(' + brK + ')의 본기 기운은 ' + seun.branchGod,
        '올해의 십성 묶음: ' + groups.join(' · ') + ' (그룹: ' + (g1 ? '천간 ' + g1 : '천간 뚜렷하지 않음') + ' / ' + (g2 ? '지지 ' + g2 : '지지 뚜렷하지 않음') + ')',
        '용신·기신 부합도: ' + seun.fit.verdict + ' — ' + seun.fit.parts.map(function (p) { return p.text; }).join(' / ')
      ],
      '근거: ' + seun.year + ' ' + seun.ko + ' 세운 · 천간 ' + seun.stemGod + ' · 지지 ' + seun.branchGod + (topTxt ? ' · 원국 ' + topTxt : '')
    ));

    /* 돈 */
    var money, moneyShort;
    if (groups.indexOf('재성') >= 0) {
      money = '돈이 눈에 보이는 해예요. 들어오는 돈보다 나가는 돈을 먼저 적으면 남는 게 보여요.';
      moneyShort = '나가는 돈 먼저 적기';
    } else if (groups.indexOf('비겁') >= 0) {
      money = '사람과 함께 쓰는 돈에서 새기 쉬워요. 같이 쓰는 돈은 처음에 몫을 정해 두세요.';
      moneyShort = '같이 쓰는 돈은 몫 정하기';
    } else {
      money = '큰돈을 새로 만드는 해라기보다, 새는 돈을 막는 해예요. 고정 지출을 한 번 정리해 보세요.';
      moneyShort = '고정 지출 정리하기';
    }
    if (seun.fit.verdict === '어긋남' || seun.fit.verdict === '견제') money += ' 특히 즉흥 결제는 하루만 미뤄 보세요.';
    out.push(pointOf(
      '돈', money, moneyShort, '',
      [
        '재성(편재·정재)이 세운에 있는가: ' + (groups.indexOf('재성') >= 0 ? '있음 — ' + seun.stemGod + '·' + seun.branchGod : '없음 — 이번 해의 십성은 ' + groups.join('·')),
        '비겁(비견·겁재) 동반: ' + (groups.indexOf('비겁') >= 0 ? '있음 — 사람과 나누는 돈에 주의' : '없음'),
        '원국의 재물 성향 기준: 정재 ' + gc['정재'] + '개 · 편재 ' + gc['편재'] + '개'
      ],
      '근거: 원국 정재 ' + gc['정재'] + '개 · 편재 ' + gc['편재'] + '개 · 세운 십성 ' + groups.join('·')
    ));

    /* 사랑 */
    var hit = dayPalaceHits(seun);
    var love, loveShort;
    if (hit.chung) {
      love = '가까운 사이에서 말투 때문에 부딪히기 쉬워요. 사실 → 내 기분 → 부탁, 세 문장으로 나눠 말해 보세요.';
      loveShort = '말투보다 순서';
    } else if (hit.hap) {
      love = '사람과 인연이 묶이는 일이 생기기 쉬운 해예요. 조건과 속도를 처음에 맞춰 두세요.';
      loveShort = '약속·조건 먼저 정하기';
    } else {
      love = '가까운 사이에서 크게 흔들리는 지점은 적어요. 대신 서운함을 말로 꺼내는 연습이 필요해요.';
      loveShort = '서운함은 말로 꺼내기';
    }
    if (groups.indexOf('관성') >= 0) love += ' 약속을 중요하게 여기는 기운이 함께 와요.';
    out.push(pointOf(
      '사랑', love, loveShort, '',
      [
        '배우자 자리(일지)와 2027 세운의 관계: ' + (hit.chung ? '충' : hit.hap ? '합' : hit.hyeong ? '형' : hit.paehae ? '파·해' : '뚜렷한 관계 없음'),
        '원국 관계 전체: ' + (seun.relations.summary || '뚜렷한 합·충 없음'),
        '관성(책임·약속) 동반: ' + (groups.indexOf('관성') >= 0 ? '있음' : '없음')
      ],
      '근거: 일지와 세운 관계 ' + (hit.chung ? '충' : hit.hap ? '합' : hit.hyeong ? '형' : hit.paehae ? '파·해' : '뚜렷한 관계 없음') + ' · 관성 ' + (groups.indexOf('관성') >= 0 ? '포함' : '없음')
    ));

    /* 건강 */
    var press = groups.indexOf('관성') >= 0;
    var monthHit = (seun.relations.items || []).some(function (it) {
      return it.with && it.with.indexOf('월주') === 0 && (it.type === '충' || it.type === '형');
    });
    var health, healthShort;
    if (press || monthHit) {
      health = '책임이 몰리는 달에 몸이 먼저 굳어요. 잠·밥·이동 중 하나만 먼저 다시 맞추세요.';
      healthShort = '잠·밥·이동 먼저';
    } else {
      health = '생활 리듬이 크게 흔들리는 신호는 적어요. 오래 앉아 있는 시간만 줄이면 충분해요.';
      healthShort = '오래 앉아 있지 않기';
    }
    out.push(pointOf(
      '건강', health, healthShort, '건강 문장은 사건을 예고하는 말이 아니라 생활 점검용이에요.',
      [
        '관성(책임·압박) 동반: ' + (press ? '있음 — 책임이 몸에 먼저 쌓이기 쉬움' : '없음'),
        '월주와의 충·형: ' + (monthHit ? '있음' : '없음'),
        '일간 ' + dayStemHanja + '(' + dayStemKo + ')의 오행 ' + result.dayMaster.element + ' 기준 — 세운 천간 ' + seun.stemElement + ' · 지지 ' + seun.branchElement
      ],
      '근거: 관성 ' + (press ? '포함' : '없음') + ' · 월주와 충·형 ' + (monthHit ? '있음' : '없음')
    ));

    /* v2.5(없으면 v2.4) — 일·돈·사랑·건강마다 원국 값에서 나온 근거 한 문장을 덧붙인다. */
    var V24p = global.NOAH && (global.NOAH.SajuV25 || global.NOAH.SajuV24);
    if (V24p && V24p.pointExtra) {
      out = out.map(function (pt) {
        try {
          var ex = V24p.pointExtra(pt.key, analysis, result, seun, gc);
          if (ex) { pt.text = pt.text + ' ' + ex; }
        } catch (e) { /* 기존 문장 유지 */ }
        return pt;
      });
    }
    return out;
  }

  /* ---------- 전체 ---------- */
  function build(result, analysis, opts) {
    if (!result || !result.ok) return null;
    var a = analysis;
    if (!a) {
      try { a = SA.analyze(result); } catch (e) { return null; }
    }
    var year = (opts && opts.year) || NEW_YEAR;
    var gz = yearGanji(year);
    var seun = seunOf(result, a, year);
    if (!seun) return null;

    var months = [];
    for (var m = 1; m <= 12; m++) {
      var it = monthOf(result, a, year, m);
      if (it) months.push(it);
    }
    if (months.length !== 12) return null;

    var sorted = months.slice().sort(byScore);
    /* 12달 캘린더 색 — 이 해 안에서의 상대 순서 4/4/4 */
    sorted.forEach(function (m, i) {
      m.grade = i < 4 ? 'good' : i < 8 ? 'mid' : 'care';
      m.gradeWord = GRADE_WORD[m.grade];
    });
    var good = sorted.slice(0, 2).sort(function (x, y) { return x.month - y.month; });
    var bad = sorted.slice(-2).sort(function (x, y) { return x.month - y.month; });
    good.forEach(function (g) { g.tone = 'good'; g.why = monthWhy(g, 'good', a); g.cardLine = monthCardLine(g); });
    bad.forEach(function (b) { b.tone = 'caution'; b.why = monthWhy(b, 'caution', a); b.cardLine = monthCardLine(b); });
    /* v2.8 — 12달 「이 달에 해볼 것」 실천 장면 한 줄. 좋은 달·조심할 달 카드도 같은 달 객체의 문장을 그대로 쓴다. */
    var V28 = global.NOAH && global.NOAH.SajuV28;
    months.forEach(function (m) {
      var sc = '';
      if (V28 && V28.monthScene) { try { sc = V28.monthScene(m, a) || ''; } catch (e) { sc = ''; } }
      m.scene = sc;
    });

    var halves = [halfOf(months, 1, 6, '상반기', a), halfOf(months, 7, 12, '하반기', a)];
    /* 두 반쪽의 마무리 행동이 같으면 하반기는 두 번째 제안으로 바꿔 반복감을 줄인다. */
    if (halves[0].action && halves[0].action === halves[1].action && halves[1].bestDo[1]) {
      var alt = halves[1].bestDo[1];
      halves[1].text = halves[1].text.split(halves[1].action + ' 좋아요.').join(alt + ' 좋아요.');
      halves[1].action = alt;
    }
    var points = pointsOf(result, a, seun, months);

    var stemEz = E() && E()._internal.STEM[result.pillars.day.stemKo];
    var tag = YEAR_TAG[seun.theme.title] || YEAR_TAG._default;
    var nickname = (stemEz ? stemEz.adj + ' ' + stemEz.name + ', ' : '') + '올해는 ‘' + tag + '’ 해';
    var summary = year + ' ' + gz.ko + '년은 내게 ' + fitWord(seun.fit.verdict) + ' 기운이 오는 해예요. ' +
      '‘' + seun.theme.title + '’ 흐름이라 ' + (YEAR_WORD[seun.theme.title] || YEAR_WORD._default) + ' 쪽이 잘 맞아요.';

    var actions = uniq(
      [seun.do[0], seun.do[1]]
        .concat(good.map(function (g) { return g.guide.do[0]; }))
    ).slice(0, 3);
    var mi = 0;
    while (actions.length < 3 && mi < months.length) {
      var cand = months[mi].guide.do[0];
      mi++;
      if (cand && actions.indexOf(cand) < 0) actions.push(cand);
    }

    var personaLine = year + '년은 ' + (seun.fit.verdict === '부합' || seun.fit.verdict === '부분 부합'
      ? '내게 잘 맞는 기운이 오는 해예요. 미뤄 둔 일을 꺼내기 좋아요.'
      : seun.fit.verdict === '어긋남' || seun.fit.verdict === '견제'
        ? '내게 버거운 기운이 오는 해예요. 새로 벌이기보다 정리와 회복에 힘을 쓰세요.'
        : '좋은 기운과 버거운 기운이 섞여 오는 해예요. 벌이는 일과 지키는 일을 나눠서 하세요.') +
      ' 올해는 ' + (YEAR_WORD[seun.theme.title] || YEAR_WORD._default) + ' 쪽으로 잡아 보세요.';

    return {
      version: VERSION,
      year: year,
      ganji: gz,
      title: yearTitle(year),
      kicker: gz.year + ' · ' + gz.ko + '년 (' + gz.hanja + ')',
      name: (result.input && result.input.name || '').trim(),
      nickname: nickname,
      summary: summary,
      personaLine: personaLine,
      seun: {
        year: seun.year, age: seun.age, ko: seun.ko, hanja: seun.hanja,
        stemGod: seun.stemGod, branchGod: seun.branchGod,
        stemElement: seun.stemElement, branchElement: seun.branchElement,
        fit: seun.fit, relations: seun.relations, theme: seun.theme,
        daeun: seun.daeun, do: seun.do, avoid: seun.avoid, themeTitle: seun.theme.title
      },
      halves: halves,
      points: points,
      goodMonths: good.map(monthPublic),
      badMonths: bad.map(monthPublic),
      months: months.map(monthPublic),
      word: {
        line: (function () {
          var base = YEAR_WORD[seun.theme.title] || YEAR_WORD._default;
          var V24w = global.NOAH && (global.NOAH.SajuV25 || global.NOAH.SajuV24);
          if (V24w && V24w.wordLine) { try { return V24w.wordLine(base, a) || base; } catch (e) { return base; } }
          return base;
        })(),
        actions: actions,
        avoid: (seun.avoid || []).slice(0, 2)
      },
      card: cardDataOf({
        title: yearTitle(year), kicker: gz.year + ' · ' + gz.ko + '년',
        name: (result.input && result.input.name || '').trim(),
        nickname: nickname,
        halves: halves.map(function (h) { return { key: h.key, line: h.cardLine }; }),
        points: points.map(function (p) { return { key: p.key, short: p.short }; }),
        good: good, bad: bad, months: months, year: year
      }),
      basis: {
        engine: 'NOAH NEW YEAR v' + VERSION + ' (PHASE 4 타임라인 재사용)',
        seunRule: '세운은 입춘 기준 연도 간지. ' + year + '년 = ' + gz.ko + '(' + gz.hanja + ')',
        monthRule: '월운은 12절 절입 시각 기준 달력 1~12월(각 달 15일이 속한 절기월)',
        pickRule: '좋은 달·조심할 달은 용신·기신 부합도와 합·충·형·파·해 개수만으로 정한 순서이며, 운세 점수나 성적표가 아닙니다.',
        calRule: '12달 달력의 색은 이 해 12달을 서로 견준 상대 순서입니다 — 용신·기신 부합도와 합·충·형·파·해 개수를 더해 위에서 4달=좋음, 가운데 4달=보통, 아래 4달=조심. 다른 해나 다른 사람과 비교한 점수도, 등급도 아닙니다.',
        sceneRule: '「이 달에 해볼 것」 한 줄은 그 달의 간지·십성·원국 관계와 계절에 맞춘 생활 제안입니다. 판정·순서를 바꾸지 않으며, 사건을 예고하는 말이 아닙니다.',
        fitNote: '용신·기신은 학파와 관점(억부·조후·통관)에 따라 달라질 수 있습니다. 이 판정은 후보 비교이며 사건의 발생 여부를 뜻하지 않습니다.',
        note: '새 명리 규칙·점수를 만들지 않고 기존 계산 결과만 다시 엮었습니다.'
      },
      disclaimer: '사주명리학은 과학적으로 검증된 미래 예측 수단이 아닙니다. 이 신년운세는 원국과 세운·월운 간지의 관계를 전통 규칙으로 풀어 쓴 참고 자료이며, 특정 사건을 확정하지 않습니다.'
    };
  }

  function monthPublic(m) {
    var grade = m.grade || monthGradeOf(m.fit);
    return {
      month: m.month, label: m.label, jeol: m.jeol, start: m.start, ko: m.ko, hanja: m.hanja,
      stemGod: m.stemGod, branchGod: m.branchGod,
      stemElement: m.stemElement, branchElement: m.branchElement,
      fit: m.fit, relations: m.relations, theme: m.theme, guide: m.guide,
      grade: grade, gradeWord: m.gradeWord || GRADE_WORD[grade],
      tone: m.tone || '', why: m.why || '', cardLine: m.cardLine || '',
      scene: m.scene || ''
    };
  }

  /* ================================================================
   * 공유 카드 (1080×1440 PNG)
   * ================================================================ */
  var FONT = '"Noto Sans CJK KR","Noto Sans KR",Pretendard,"Malgun Gothic","Apple SD Gothic Neo",sans-serif';

  function cardDataOf(d) {
    var iPad = { '일': '일', '돈': '돈', '사랑': '사랑', '건강': '건강' };
    return {
      kicker: d.kicker,
      title: d.title,
      name: d.name,
      nickname: d.nickname,
      halves: d.halves,
      points: d.points.map(function (p) { return { key: p.key, label: iPad[p.key] || p.key, short: p.short }; }),
      goodLabel: d.good.map(function (m) { return m.label; }).join(' · '),
      goodLine: d.good.length ? d.good[0].cardLine : '',
      badLabel: d.bad.map(function (m) { return m.label; }).join(' · '),
      badLine: d.bad.length ? d.bad[0].cardLine : '',
      year: d.year || NEW_YEAR,
      /* 12달 스트립 — 12칸 달력과 같은 grade(good/mid/care)를 그대로 받아 쓴다. */
      months: (d.months || []).map(function (m) {
        return { month: m.month, label: m.label || (m.month + '월'), grade: m.grade, gradeWord: m.gradeWord };
      }),
      calNote: '색은 이 해 12달을 서로 견준 상대 순서 — 다른 해·사람과 비교한 점수·등급이 아닙니다.',
      url: APP_URL
    };
  }

  function roundRect(ctx, x, y, w, h, r) {
    var EX = global.NOAH && global.NOAH.SajuExport;
    if (EX && EX._internal && EX._internal.roundRect) return EX._internal.roundRect(ctx, x, y, w, h, r);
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

  function wrapText(ctx, text, x, y, maxWidth, lineHeight, maxLines) {
    var EX = global.NOAH && global.NOAH.SajuExport;
    if (EX && EX._internal && EX._internal.wrapText) return EX._internal.wrapText(ctx, text, x, y, maxWidth, lineHeight, maxLines);
    ctx.fillText(String(text || ''), x, y);
    return 1;
  }

  function iconWork(ctx, cx, cy) {
    ctx.beginPath();
    roundRect(ctx, cx - 11, cy - 5, 22, 15, 3);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - 5, cy - 5);
    ctx.lineTo(cx - 5, cy - 10);
    ctx.lineTo(cx + 5, cy - 10);
    ctx.lineTo(cx + 5, cy - 5);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - 11, cy + 2);
    ctx.lineTo(cx + 11, cy + 2);
    ctx.stroke();
  }

  function iconMoney(ctx, cx, cy) {
    ctx.beginPath();
    ctx.arc(cx - 4, cy + 3, 8, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx + 4, cy - 3, 8, 0, Math.PI * 2);
    ctx.stroke();
  }

  function iconLove(ctx, cx, cy) {
    ctx.beginPath();
    ctx.moveTo(cx, cy + 9);
    ctx.bezierCurveTo(cx - 16, cy - 1, cx - 10, cy - 12, cx, cy - 5);
    ctx.bezierCurveTo(cx + 10, cy - 12, cx + 16, cy - 1, cx, cy + 9);
    ctx.stroke();
  }

  function iconHealth(ctx, cx, cy) {
    ctx.beginPath();
    roundRect(ctx, cx - 4, cy - 12, 8, 24, 2);
    ctx.stroke();
    ctx.beginPath();
    roundRect(ctx, cx - 12, cy - 4, 24, 8, 2);
    ctx.stroke();
  }

  function drawCard(canvas, d, opts) {
    opts = opts || {};
    var ctx = canvas.getContext('2d');
    canvas.width = CARD_W;
    canvas.height = CARD_H;
    ctx.clearRect(0, 0, CARD_W, CARD_H);
    ctx.textBaseline = 'alphabetic';
    ctx.textAlign = 'left';

    /* 배경 */
    var bg = ctx.createLinearGradient(0, 0, CARD_W, CARD_H);
    bg.addColorStop(0, '#0a0e17');
    bg.addColorStop(0.55, '#0d1320');
    bg.addColorStop(1, '#080b12');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, CARD_W, CARD_H);

    var glow = ctx.createRadialGradient(860, 150, 10, 860, 150, 640);
    glow.addColorStop(0, 'rgba(217,182,101,0.20)');
    glow.addColorStop(1, 'rgba(217,182,101,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, CARD_W, 760);

    var glow2 = ctx.createRadialGradient(140, 1260, 10, 140, 1260, 520);
    glow2.addColorStop(0, 'rgba(74,134,207,0.16)');
    glow2.addColorStop(1, 'rgba(74,134,207,0)');
    ctx.fillStyle = glow2;
    ctx.fillRect(0, 760, CARD_W, 680);

    /* 금박 테두리 */
    ctx.strokeStyle = 'rgba(217,182,101,0.55)';
    ctx.lineWidth = 3;
    roundRect(ctx, 34, 34, CARD_W - 68, CARD_H - 68, 28);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(217,182,101,0.18)';
    ctx.lineWidth = 1;
    roundRect(ctx, 46, 46, CARD_W - 92, CARD_H - 92, 22);
    ctx.stroke();

    /* 헤더 */
    ctx.fillStyle = '#d9b665';
    ctx.font = '700 42px ' + FONT;
    ctx.fillText('NOAH SAJU', 92, 122);
    ctx.fillStyle = 'rgba(236,233,226,0.62)';
    ctx.font = '400 22px ' + FONT;
    ctx.fillText('NOAH 사주명리 연구실', 92, 158);

    ctx.fillStyle = 'rgba(176,46,42,0.92)';
    roundRect(ctx, CARD_W - 168, 84, 76, 76, 10);
    ctx.fill();
    ctx.strokeStyle = 'rgba(240,215,154,0.85)';
    ctx.lineWidth = 2;
    roundRect(ctx, CARD_W - 164, 88, 68, 68, 8);
    ctx.stroke();
    ctx.fillStyle = '#f5e3b8';
    ctx.font = '700 40px ' + FONT;
    ctx.textAlign = 'center';
    ctx.fillText('命', CARD_W - 130, 141);
    ctx.textAlign = 'left';

    ctx.strokeStyle = 'rgba(217,182,101,0.28)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(92, 196);
    ctx.lineTo(CARD_W - 92, 196);
    ctx.stroke();

    /* 제목 */
    ctx.fillStyle = 'rgba(217,182,101,0.95)';
    ctx.font = '700 24px ' + FONT;
    ctx.fillText(d.kicker, 92, 240);
    ctx.fillStyle = '#f5e3b8';
    ctx.font = '700 56px ' + FONT;
    wrapText(ctx, d.title, 92, 300, 896, 62, 1);

    ctx.fillStyle = 'rgba(236,233,226,0.7)';
    ctx.font = '400 25px ' + FONT;
    ctx.fillText(d.name ? d.name + ' 님의 한 해' : '나의 한 해 미리 보기', 92, 340);

    /* 올해의 별명 */
    ctx.fillStyle = 'rgba(217,182,101,0.08)';
    roundRect(ctx, 92, 364, 896, 96, 18);
    ctx.fill();
    ctx.strokeStyle = 'rgba(217,182,101,0.32)';
    ctx.lineWidth = 1.5;
    roundRect(ctx, 92, 364, 896, 96, 18);
    ctx.stroke();
    ctx.fillStyle = 'rgba(217,182,101,0.9)';
    ctx.font = '700 17px ' + FONT;
    ctx.fillText('올해의 별명', 116, 396);
    ctx.fillStyle = '#f5e3b8';
    ctx.font = '700 31px ' + FONT;
    wrapText(ctx, d.nickname, 116, 438, 848, 35, 1);

    /* 상반기 / 하반기 */
    d.halves.forEach(function (h, i) {
      var y = 492 + i * 74;
      ctx.fillStyle = 'rgba(217,182,101,0.16)';
      roundRect(ctx, 92, y, 116, 36, 10);
      ctx.fill();
      ctx.fillStyle = '#f0d79a';
      ctx.font = '700 20px ' + FONT;
      ctx.textAlign = 'center';
      ctx.fillText(h.key, 92 + 58, y + 25);
      ctx.textAlign = 'left';
      ctx.fillStyle = '#ece9e2';
      ctx.font = '400 26px ' + FONT;
      wrapText(ctx, h.line, 226, y + 26, 762, 32, 2);
    });

    /* 일·돈·사랑·건강 */
    var icons = { '일': iconWork, '돈': iconMoney, '사랑': iconLove, '건강': iconHealth };
    d.points.forEach(function (p, i) {
      var x = 92 + (i % 2) * 458;
      var y = 644 + Math.floor(i / 2) * 168;
      ctx.fillStyle = 'rgba(19,26,40,0.9)';
      roundRect(ctx, x, y, 438, 156, 18);
      ctx.fill();
      ctx.strokeStyle = 'rgba(217,182,101,0.26)';
      ctx.lineWidth = 1.5;
      roundRect(ctx, x, y, 438, 156, 18);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(217,182,101,0.75)';
      ctx.lineWidth = 2;
      var icon = icons[p.key] || iconWork;
      icon(ctx, x + 50, y + 44);

      ctx.fillStyle = '#f0d79a';
      ctx.font = '700 26px ' + FONT;
      ctx.fillText(p.label, x + 92, y + 52);

      ctx.fillStyle = 'rgba(236,233,226,0.8)';
      ctx.font = '400 23px ' + FONT;
      wrapText(ctx, p.short, x + 26, y + 98, 386, 28, 2);
    });

    /* 12달 스트립 (v1.1.1)
     * 12칸 달력(js/app.js · css/v11.css)과 같은 grade 색만 쓴다.
     * 새 점수·등급 규칙을 만들지 않고 data.card.months의 grade/gradeWord를 그대로 옮긴다. */
    var GRADE_TONE = {
      good: { text: '#58b894', fill: 'rgba(88,184,148,0.14)', line: 'rgba(88,184,148,0.46)' },
      mid: { text: '#d9b665', fill: 'rgba(217,182,101,0.12)', line: 'rgba(217,182,101,0.38)' },
      care: { text: '#e08777', fill: 'rgba(206,96,84,0.14)', line: 'rgba(206,96,84,0.46)' }
    };
    ctx.strokeStyle = 'rgba(217,182,101,0.18)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(92, 978);
    ctx.lineTo(988, 978);
    ctx.stroke();

    ctx.fillStyle = 'rgba(217,182,101,0.92)';
    ctx.font = '700 21px ' + FONT;
    ctx.fillText('12달 흐름', 92, 1004);

    /* 범례: 오른쪽 정렬 */
    var legend = [['care', '조심'], ['mid', '보통'], ['good', '좋음']];
    var lx = 988;
    legend.forEach(function (lg, i) {
      var tone = GRADE_TONE[lg[0]];
      ctx.font = '700 16px ' + FONT;
      var tw = ctx.measureText(lg[1]).width;
      ctx.fillStyle = tone.text;
      ctx.fillText(lg[1], lx - tw, 1004);
      roundRect(ctx, lx - tw - 6 - 12, 992, 12, 12, 3);
      ctx.fill();
      lx = lx - tw - 6 - 12 - (i < legend.length - 1 ? 18 : 0);
    });

    var cells = d.months || [];
    var cw = (896 - 5 * 8) / 6;
    var chh = 54;
    cells.forEach(function (m, i) {
      var x = 92 + (i % 6) * (cw + 8);
      var y = 1012 + Math.floor(i / 6) * (chh + 8);
      var tone = GRADE_TONE[m.grade] || GRADE_TONE.mid;
      ctx.fillStyle = tone.fill;
      roundRect(ctx, x, y, cw, chh, 10);
      ctx.fill();
      ctx.strokeStyle = tone.line;
      ctx.lineWidth = 1.5;
      roundRect(ctx, x, y, cw, chh, 10);
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.fillStyle = '#f2eee4';
      ctx.font = '700 24px ' + FONT;
      ctx.fillText(m.label || (m.month + '월'), x + cw / 2, y + 25);
      ctx.fillStyle = tone.text;
      ctx.font = '700 15px ' + FONT;
      ctx.fillText(m.gradeWord || GRADE_WORD[m.grade] || '', x + cw / 2, y + 45);
      ctx.textAlign = 'left';
    });

    ctx.fillStyle = 'rgba(236,233,226,0.62)';
    ctx.font = '400 17px ' + FONT;
    ctx.fillText(d.calNote || '색은 이 해 12달을 서로 견준 상대 순서입니다.', 92, 1152);

    /* 좋은 달 / 조심할 달 */
    var gb = [
      { label: '좋은 달', value: d.goodLabel, line: d.goodLine, color: '#58b894' },
      { label: '조심할 달', value: d.badLabel, line: d.badLine, color: '#d9b665' }
    ];
    gb.forEach(function (m, i) {
      var x = 92 + i * 458;
      var y = 1170;
      ctx.fillStyle = 'rgba(19,26,40,0.9)';
      roundRect(ctx, x, y, 438, 106, 18);
      ctx.fill();
      ctx.strokeStyle = 'rgba(217,182,101,0.26)';
      ctx.lineWidth = 1.5;
      roundRect(ctx, x, y, 438, 106, 18);
      ctx.stroke();

      ctx.fillStyle = m.color;
      ctx.font = '700 19px ' + FONT;
      ctx.fillText(m.label, x + 26, y + 30);
      ctx.fillStyle = '#f2eee4';
      ctx.font = '700 34px ' + FONT;
      ctx.fillText(m.value || '-', x + 26, y + 70);
      ctx.fillStyle = 'rgba(236,233,226,0.66)';
      ctx.font = '400 18px ' + FONT;
      wrapText(ctx, m.line || '', x + 26, y + 96, 386, 22, 1);
    });

    /* 푸터 */
    ctx.fillStyle = 'rgba(236,233,226,0.42)';
    ctx.font = '400 18px ' + FONT;
    ctx.fillText('사주명리학은 과학적으로 검증된 진단·예측 수단이 아닙니다. 참고 자료로만 활용하세요.', 92, 1306);
    ctx.fillStyle = 'rgba(217,182,101,0.6)';
    ctx.font = '400 18px ' + FONT;
    ctx.fillText('NOAH SYSTEM · 계산은 브라우저 안에서만', 92, 1334);
    ctx.fillStyle = 'rgba(240,215,154,0.85)';
    ctx.font = '700 20px ' + FONT;
    ctx.fillText(d.url, 92, 1362);

    return ctx;
  }

  function renderCard(result, analysis, data, opts) {
    opts = opts || {};
    var d = data && data.card ? data.card : data;
    if (!d) return Promise.reject(new Error('NO_DATA'));
    var doc = global.document;
    if (!doc) return Promise.reject(new Error('NO_DOCUMENT'));
    var canvas = doc.createElement('canvas');

    function finish(image) {
      drawCard(canvas, d, { image: image });
      var dataUrl;
      try {
        dataUrl = canvas.toDataURL('image/png');
      } catch (e) {
        /* file:// 처럼 사진이 캔버스를 오염시키는 환경에서는 사진 없이 다시 그린다. */
        if (image) return finish(null);
        return null;
      }
      return {
        canvas: canvas, dataUrl: dataUrl, width: canvas.width, height: canvas.height,
        usedPhoto: !!image, data: d
      };
    }

    var EX = global.NOAH && global.NOAH.SajuExport;
    if (EX && opts.characterSrc) {
      return EX.loadImage(opts.characterSrc).then(function (im) { return finish(im); }).catch(function () { return finish(null); });
    }
    return Promise.resolve(finish(null));
  }

  global.NOAH = global.NOAH || {};
  global.NOAH.SajuNewYear = {
    VERSION: VERSION,
    NEW_YEAR: NEW_YEAR,
    APP_URL: APP_URL,
    CARD_W: CARD_W,
    CARD_H: CARD_H,
    isActive: isActive,
    yearGanji: yearGanji,
    yearTitle: yearTitle,
    build: build,
    renderCard: renderCard,
    drawCard: drawCard,
    _internal: {
      monthOf: monthOf, monthScore: monthScore, monthWhy: monthWhy, halfOf: halfOf,
      monthGradeOf: monthGradeOf, MONTH_GRADE: MONTH_GRADE, GRADE_WORD: GRADE_WORD,
      FIT_SCORE: FIT_SCORE, YEAR_WORD: YEAR_WORD
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
