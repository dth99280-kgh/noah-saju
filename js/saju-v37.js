/* NOAH SAJU — v3.7 「오늘의 운세 · 길일(택일) 쉬운 풀이」
 * ------------------------------------------------------------------
 *   NOAH.SajuV37
 *     VERSION 3.7.0
 *     todayFacts(result, analysis, tl)       오늘 이야기용 사실 묶음(기존 timeline.today 값 그대로)
 *     buildTodayStory(facts)                 「오늘 이야기」 3문단 — ① 일진·십성·일간 관계·원국 관계
 *                                            ② 테마·할 일·피할 일 ③ 대운·세운·월운·행운 포인트·내일
 *     buildTaekilSummary(data, day, analysis) 「이 날 한눈에」 3문장 — 일진과 내 원국 관계·추천 이유·주의
 *     enhanceToday(tl, result, analysis)     오늘의 운세 맨 위(#todayBody 첫머리)에 주입 · 용어 알약 · 쉬운 말만 보기 · 읽어 주기
 *     enhanceTaekil(data, day, result, analysis) 택일 날짜 상세(.tk-detail)에 주입
 *     syncEasyToggle / onViewChange / canSpeak / toggleSpeak / stopSpeak
 *
 *  · 새 계산·새 점수·명리 규칙·기존 문장 수정은 없다. 이미 계산된 timeline.today와
 *    택일 buildMonth 결과(일진·십성·관계·점수·판정·goodSet)만 말랑 라이트 목소리로 다시 엮는다.
 *  · 같은 날짜 → 같은 문장(무작위 없음). 날짜가 바뀌면 일진·십성·테마·할 일·행운 포인트가 바뀌어
 *    문장도 바뀐다.
 */
(function (global) {
  'use strict';

  var NH = global.NOAH || (global.NOAH = {});
  var VERSION = '3.7.0';
  var V32 = NH.SajuV32 || null;
  var V33 = NH.SajuV33 || null;
  var M_OPEN = '\u0001', M_CLOSE = '\u0002';

  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function T(k) { return M_OPEN + k + M_CLOSE; }
  function stripMarkers(s) { return String(s).replace(/\u0001([^\u0001\u0002]+)\u0002/g, '$1'); }
  function renderMarkers(s) {
    if (V32 && V32.renderMarkers) return V32.renderMarkers(s);
    return stripMarkers(s);
  }
  function hasJong(word) {
    var s = String(word == null ? '' : word).replace(/[\u2019\u201d'"\s]+$/, '');
    if (!s) return false;
    var c = s.charCodeAt(s.length - 1);
    if (c < 0xAC00 || c > 0xD7A3) return false;
    return ((c - 0xAC00) % 28) !== 0;
  }
  /* 받침에 맞춰 조사를 고른다: j('편관','이','가') → '편관이' */
  function j(word, withJong, withoutJong) { return String(word == null ? '' : word) + (hasJong(word) ? withJong : withoutJong); }
  function jEoyo(word) { return hasJong(word) ? '이에요' : '예요'; }
  function partGa(word) { return hasJong(word) ? '이' : '가'; }
  function partEun(word) { return hasJong(word) ? '은' : '는'; }
  function iGa(word) { return j(word, '이', '가'); }
  function ro(word) {
    var s = String(word == null ? '' : word);
    if (!s) return '로';
    var c = s.charCodeAt(s.length - 1);
    if (c < 0xAC00 || c > 0xD7A3) return '로';
    var jong = (c - 0xAC00) % 28;
    return (jong === 0 || jong === 8) ? '로' : '으로';
  }
  function termKeyOf(k) { return (V32 && V32.term && V32.term(k)) ? k : null; }
  function splitSentences(text) {
    var s = String(text || '').replace(/\s+/g, ' ').trim();
    if (!s) return [];
    return s.split(/(?<=[.!?])\s+/).map(function (x) { return x.trim(); }).filter(Boolean);
  }

  var EL_KO = { 목: '나무', 화: '불', 토: '흙', 금: '쇠', 수: '물' };
  var EL_ADJ = {
    목: '새로 시작하고 키우는', 화: '드러내고 열기를 내는', 토: '붙잡고 쌓아 두는',
    금: '정확하게 잘라내는', 수: '흐르고 받아들이는'
  };
  var FIT_WORD = {
    '부합': '잘 맞는 때', '부분 부합': '조금 맞는 때', '혼재': '섞인 때',
    '어긋남': '버거운 때', '견제': '조심할 때', '중립': '평범한 때'
  };
  var REL_ORDER = ['천간합', '육합', '삼합', '반합', '방합', '가합', '충', '형', '파', '해', '천간극'];
  var HAP_TYPES = ['천간합', '육합', '삼합', '반합', '방합', '가합'];
  var WEEKDAY_KO = ['일', '월', '화', '수', '목', '금', '토'];
  var TAEKIL_TIP = {
    meeting: '인사와 질문을 하나씩 미리 준비해 가세요',
    contract: '조건과 기한을 한 줄로 적어 서로 같은 글자를 보게 하세요',
    move: '짐 목록과 옮기는 순서를 미리 적어 두면 덜 지쳐요',
    interview: '내 강점 한 가지를 첫 문장으로 정해 두세요'
  };

  function elKo(k) { return EL_KO[k] || k || ''; }
  function fitWord(v) {
    var E = NH.SajuEasy;
    if (E && E.fitEasy) { try { var x = E.fitEasy(v); if (x) return x; } catch (e) { } }
    return FIT_WORD[v] || v || '';
  }
  function godEasy(g) {
    var E = NH.SajuEasy;
    if (E && E.godEasy) { try { var x = E.godEasy(g); if (x) return x; } catch (e) { } }
    return g || '';
  }
  function toneOf(verdict) {
    if (verdict === '부합' || verdict === '부분 부합') return 3;
    if (verdict === '어긋남') return 2;
    if (verdict === '혼재' || verdict === '견제' || verdict === '중립') return 5;
    return 1;
  }

  /* ================================================================
   * 1) 오늘의 운세 — 「오늘 이야기」 3문단
   * ================================================================ */
  function todayFacts(result, analysis, tl) {
    var t = tl && tl.today;
    if (!t || !t.day) return null;
    var f = (V32 && V32.factsOf) ? V32.factsOf(result, analysis, null, tl, null) : {};
    var d = t.day;
    var rel = d.relations || {};
    var parts = (d.fit && d.fit.parts) || [];
    var favorEl = '';
    parts.forEach(function (p) { if (!favorEl && p && p.kind === 'favor') favorEl = p.element; });
    var input = (result && result.input) || {};
    var nm = String(input.name || '').trim();
    return {
      name: nm,
      who: nm ? nm + ' 님' : '이 사주',
      whoPos: nm ? nm + ' 님의' : '이 사주의',
      date: t.date || '',
      dayKo: d.ko || '', dayHanja: d.hanja || '',
      stemKo: rel.stemKo || '', branchKo: rel.branchKo || '',
      stemGod: d.stemGod || '', branchGod: d.branchGod || '',
      stemEl: d.stemElement || '', branchEl: d.branchElement || '',
      dayMaster: (analysis && analysis.dayKo) || f.dayKo || '',
      dayEl: (analysis && analysis.dayElement) || f.dayEl || '',
      theme: (d.theme && d.theme.title) || '',
      verdict: (d.fit && d.fit.verdict) || '',
      flowGroups: (d.flow && d.flow.groups) || [],
      relCounts: rel.counts || {},
      relItems: rel.items || [],
      favorEl: favorEl,
      eokbu: f.eokbu || (analysis && analysis.yongsin && analysis.yongsin.eokbu && analysis.yongsin.eokbu.element) || '',
      strongGroup: f.strongGroup || '', weakGroup: f.weakGroup || '',
      doList: d.do || [], avoidList: d.avoid || [],
      daeun: t.daeun || null,
      year: t.year || null,
      month: t.month || null,
      week: t.week || []
    };
  }

  /* 오늘 일진과 내 원국 지지가 얽힌 관계 — 종류별 개수와 실제 이름(기갑합·사신 합수 등) */
  function relSummaryBits(rel) {
    var items = (rel && rel.items) || [];
    var order = [], map = {};
    items.forEach(function (it) {
      var ty = it && it.type ? it.type : '';
      if (!ty) return;
      if (!map[ty]) { map[ty] = { type: ty, count: 0, names: [] }; order.push(ty); }
      map[ty].count += 1;
      var nm = String(it.name || '').replace(/\s*\([^)]*[\u4e00-\u9fff][^)]*\)/g, '').trim();
      if (nm && map[ty].names.indexOf(nm) < 0) map[ty].names.push(nm);
    });
    order.sort(function (a, b) { return REL_ORDER.indexOf(a) - REL_ORDER.indexOf(b); });
    return order.map(function (ty) {
      var e = map[ty];
      var nm = e.names.length ? '(' + esc(e.names.join('·')) + ')' : '';
      return {
        type: ty, count: e.count,
        plain: ty + ' ' + e.count + '개' + stripMarkers(nm),
        html: esc(ty) + ' ' + e.count + '개' + nm
      };
    });
  }

  function todayRelCaution(f) {
    var c = f.relCounts || {};
    var neg = ['충', '형', '파', '해'].filter(function (k) { return c[k]; });
    var plainWords = neg.slice();
    var htmlWords = neg.map(function (k) { return esc(k); });
    if (c['천간극']) { plainWords.push('천간극'); htmlWords.push('천간극'); }
    var hap = HAP_TYPES.filter(function (k) { return c[k]; });
    var head = f.dayKo + '일은 ';
    if (plainWords.length) {
      var last = plainWords[plainWords.length - 1];
      var subj = htmlWords.join('·') + (plainWords.length > 1 ? '가 함께' : partGa(last)) + ' 있어 ';
      var tips = [];
      if (c['충']) tips.push('약속 시간이나 조건이 한 번 바뀔 수 있으니 여유를 두세요');
      if (c['형']) tips.push('말이나 서류에서 걸리는 지점이 있으니 한 번 더 확인하세요');
      if (c['파']) tips.push('작은 약속이 어긋날 수 있으니 기록으로 남기세요');
      if (c['해']) tips.push('서운한 감정이 남기 쉬우니 짧게라도 짚고 넘어가세요');
      if (c['천간극']) tips.push('윗사람이나 규칙과 부딪히기 쉬우니 표현을 부드럽게 하세요');
      return head + subj + tips.slice(0, 2).join(' — ') + '.';
    }
    if (hap.length) {
      return head + T('합') + '으로 사람과 일이 묶이기 쉬워요 — 조건을 한 줄 적어 두면 오히려 든든한 날이에요.';
    }
    return head + '내 원국과 부딪히거나 얽히는 관계가 거의 없는 담백한 날이에요.';
  }

  function buildTodayStory(f) {
    if (!f) return null;
    var paras = [];
    var themeTxt = f.theme || '오늘의 흐름';

    /* 1문단 — 오늘 일진(간지·십성)과 내 일간의 관계, 내 원국과의 관계 */
    var p1 = [];
    p1.push('오늘 ' + T('일진') + '은 ' + f.dayKo + '일이에요.');
    p1.push(f.whoPos + ' ' + T('일간') + ' ' + f.dayMaster + '(' + f.dayEl + ')에게 천간 ' +
      f.stemKo + partEun(f.stemKo) + ' ' + T(f.stemGod) + ', 지지 ' + f.branchKo + partEun(f.branchKo) + ' ' +
      T(f.branchGod) + ro(f.branchGod) + ' 들어와요.');
    var g1 = godEasy(f.stemGod), g2 = godEasy(f.branchGod);
    if (f.stemGod === f.branchGod) {
      p1.push(esc(f.stemGod) + partEun(f.stemGod) + ' ' + g1 + ' — 같은 기운이 천간과 지지에 나란히 들어온 날이에요.');
    } else {
      p1.push(esc(f.stemGod) + partEun(f.stemGod) + ' ' + g1 + '이고, ' + esc(f.branchGod) + partEun(f.branchGod) + ' ' + g2 + '이에요.');
    }
    var bits = relSummaryBits({ items: f.relItems });
    if (bits.length) {
      /* '천간합 2개'처럼 개수로 끝나는 말 뒤에는 받침과 무관하게 '가'를 붙인다(개이 ✗ → 개가 ○). */
      p1.push('내 원국과는 ' + bits.map(function (b) { return b.html; }).join(', ') + '가 엮여요.');
      p1.push(todayRelCaution(f));
    } else {
      p1.push(f.dayKo + '일은 내 원국과 부딪히거나 얽히는 관계가 거의 없는 담백한 날이에요.');
    }
    paras.push(p1);

    /* 2문단 — 오늘의 기운·테마, 하면 좋은 일·피하면 좋은 일 */
    var p2 = [];
    var head = f.dayKo + '일의 주제는 “' + esc(themeTxt) + '”' + jEoyo(themeTxt);
    var gs = (f.flowGroups || []).filter(Boolean);
    if (gs.length) {
      var gHtml = gs.map(function (g) { return termKeyOf(g) ? T(g) : esc(g); }).join('·');
      p2.push(head + ' — ' + gHtml + ' 쪽 기운이 함께 와서, 내게는 ' + fitWord(f.verdict) + '예요.');
    } else {
      p2.push(head + '이고, 내게는 ' + fitWord(f.verdict) + '예요.');
    }
    var dos = (f.doList || []).slice(0, 2);
    if (dos.length) {
      var qd = dos.map(function (x) { return '“' + esc(x) + '”'; }).join(', ');
      p2.push('오늘 하면 좋은 일은 ' + qd + jEoyo(dos[dos.length - 1]) + '.');
    }
    var avs = (f.avoidList || []).slice(0, 2);
    if (avs.length) {
      var qa = avs.map(function (x) { return '“' + esc(x) + '”'; }).join(', ');
      p2.push('피하면 좋은 일은 ' + qa + jEoyo(avs[avs.length - 1]) + '.');
    }
    paras.push(p2);

    /* 3문단 — 대운·세운·월운 위에서의 오늘, 행운 포인트, 내일 이어짐 */
    var p3 = [];
    var flows = [];
    if (f.daeun && f.daeun.ko) flows.push((f.daeun.ageRange ? f.daeun.ageRange + ' ' : '') + T('대운') + ' “' + esc(f.daeun.ko) + '”(' + esc(f.daeun.theme || '') + ')');
    if (f.year && f.year.ko) flows.push(f.year.year + '년 ' + T('세운') + ' ' + esc(f.year.ko));
    if (f.month && f.month.ko) flows.push((f.month.name ? esc(f.month.name) + ' ' : '') + T('월운') + ' ' + esc(f.month.ko) + '월');
    if (flows.length) p3.push('오늘 ' + f.dayKo + '일은 ' + flows.join(' · ') + ' 위에 놓여 있어요.');
    else p3.push('오늘 ' + f.dayKo + '일은 지금 흐름을 따라가는 날이에요.');

    if (f.favorEl && EL_ADJ[f.favorEl]) {
      var tail;
      if (f.verdict === '어긋남') tail = '새로 벌이기보다 ' + EL_ADJ[f.favorEl] + ' 작은 일 하나로 몸을 풀어 보세요.';
      else if (f.verdict === '혼재' || f.verdict === '견제' || f.verdict === '중립') tail = EL_ADJ[f.favorEl] + ' 쪽 일에 작은 확인 하나를 곁들이면 흔들림을 줄일 수 있어요.';
      else tail = EL_ADJ[f.favorEl] + ' 일 하나를 곁들이면 하루가 한결 부드러워요.';
      p3.push(f.dayKo + '일의 행운 포인트는 ' + elKo(f.favorEl) + '(' + f.favorEl + ') 기운이에요 — ' + tail);
    } else if (f.eokbu) {
      p3.push(f.dayKo + '일의 행운 포인트는 평소 ' + T('용신') + '인 ' + elKo(f.eokbu) + '(' + f.eokbu + ') 기운이에요 — 오늘 일진에 힘을 보태는 기운이 뚜렷하지 않으니 ' + elKo(f.eokbu) + ' 기운을 곁들이면 좋아요.');
    } else if (f.strongGroup && termKeyOf(f.strongGroup)) {
      p3.push(f.dayKo + '일의 행운 포인트는 원국의 강한 ' + T(f.strongGroup) + ' 쪽을 살려 작게 움직이는 거예요.');
    } else {
      p3.push(f.dayKo + '일의 행운 포인트는 무리하지 않고 작은 일 하나를 끝내는 거예요.');
    }

    var tm = (f.week && f.week.length > 1) ? f.week[1] : null;
    if (tm && tm.ko) {
      if (tm.stemGod === tm.branchGod) {
        p3.push('내일 ' + tm.ko + '일은 ' + godEasy(tm.stemGod) + '이 한 번 더 이어져요 — 오늘의 “' + esc(themeTxt) + '” 결을 메모로 남겨 두면 이어 가기 좋아요.');
      } else {
        p3.push('내일 ' + tm.ko + '일은 ' + godEasy(tm.stemGod) + '과 ' + godEasy(tm.branchGod) + '이 이어져요 — 오늘의 “' + esc(themeTxt) + '” 결을 메모로 남겨 두면 이어 가기 좋아요.');
      }
    } else {
      p3.push(f.dayKo + '일의 “' + esc(themeTxt) + '” 결을 한 줄 메모로 남겨 두면 흐름을 이어 가기 좋아요.');
    }
    paras.push(p3);

    var outParas = paras.map(function (arr, i) {
      var plain = arr.map(function (x) { return stripMarkers(x).replace(/\s+/g, ' ').trim(); });
      return {
        no: i + 1,
        sentences: plain,
        text: plain.join(' '),
        html: arr.map(function (x) { return renderMarkers(x); }).join(' ')
      };
    });
    var allSentences = [];
    outParas.forEach(function (p) { p.sentences.forEach(function (s) { allSentences.push(s); }); });
    return {
      kind: 'today', kicker: '오늘 이야기', title: '오늘 이야기',
      tone: toneOf(f.verdict), dateLabel: f.date,
      paragraphs: outParas, sentences: allSentences,
      text: outParas.map(function (p) { return p.text; }).join(' '),
      facts: f
    };
  }

  /* ================================================================
   * 2) 길일(택일) — 「이 날 한눈에」 3문장
   * ================================================================ */
  function dayRecord(data, day) {
    var out = null;
    ((data && data.days) || []).forEach(function (x) { if (x.day === day) out = x; });
    return out;
  }

  function taekilFacts(data, d) {
    if (!data || !d) return null;
    var counts = d.relations || {};
    var reasons = d.reasons || [];
    var fitKind = '';
    for (var i = 0; i < reasons.length; i++) {
      if (reasons[i].indexOf('내게 맞는 기운') >= 0) { fitKind = 'favor'; break; }
      if (reasons[i].indexOf('내게 버거운 기운') >= 0) { fitKind = 'against'; break; }
    }
    return {
      year: data.year, month: data.month, topic: data.topic || {},
      day: d.day, weekday: WEEKDAY_KO[d.weekday] || '',
      ganzhi: d.ganzhi, hanja: d.hanja, stemKo: d.stemKo, branchKo: d.branchKo,
      stemEl: d.stemElement, branchEl: d.branchElement,
      stemGod: d.stemGod, branchGod: d.branchGod,
      score: d.score, good: !!(data.goodSet && data.goodSet[d.day]),
      counts: counts, fitKind: fitKind
    };
  }

  function taekilRelBits(counts) {
    return REL_ORDER.filter(function (k) { return counts && counts[k]; }).map(function (k) {
      return {
        type: k, count: counts[k],
        plain: k + ' ' + counts[k] + '개',
        html: esc(k) + ' ' + counts[k] + '개'
      };
    });
  }

  function buildTaekilSummary(data, day, analysis) {
    if (!data) return null;
    var d = dayRecord(data, day);
    if (!d) return null;
    var f = taekilFacts(data, d);
    var a = analysis || {};
    var dayMaster = a.dayKo || '';
    var dayEl = a.dayElement || '';
    var topic = f.topic || {};
    var label = topic.label || '이 자리';
    var wk = f.weekday ? ' ' + f.weekday + '요일' : '';
    var s = [];

    /* 1문장 — 그날 일진과 내 일간의 관계 */
    var p1 = f.month + '월 ' + f.day + '일' + wk + '의 ' + T('일진') + '은 ' + f.ganzhi + '일이고, ';
    if (dayMaster) {
      p1 += '내 ' + T('일간') + ' ' + dayMaster + '(' + dayEl + ')에게 천간 ' + f.stemKo + partEun(f.stemKo) + ' ' +
        T(f.stemGod) + '(' + godEasy(f.stemGod) + '), 지지 ' + f.branchKo + partEun(f.branchKo) + ' ' +
        T(f.branchGod) + '(' + godEasy(f.branchGod) + ')' + ro(f.branchGod) + ' 들어와요.';
    } else {
      p1 += '천간 ' + f.stemKo + partEun(f.stemKo) + ' ' + T(f.stemGod) + ', 지지 ' + f.branchKo + partEun(f.branchKo) + ' ' +
        T(f.branchGod) + ro(f.branchGod) + ' 들어와요.';
    }
    s.push(p1);

    /* 2문장 — 내 원국과의 관계 + 이 주제에 고른 이유 */
    var bits = taekilRelBits(f.counts);
    var p2;
    if (bits.length) {
      p2 = '내 원국과는 ' + bits.map(function (b) { return b.html; }).join(', ') + '가 엮이고, ';
    } else {
      p2 = '내 원국과 특별히 얽히는 합·충 관계는 없고, ';
    }
    var fitClause;
    var elPair = f.stemEl + '/' + f.branchEl;
    /* 천간과 지지의 오행이 같으면 '오행 화/화가'처럼 두 번 쓰지 않고 '오행 중 화가'로 한 번만 쓴다. */
    var elPhrase = (f.stemEl === f.branchEl)
      ? '오행 중 ' + f.branchEl + partGa(f.branchEl)
      : '오행 ' + elPair + partGa(f.branchEl);
    if (f.fitKind === 'favor') fitClause = elPhrase + ' 내게 맞는 기운이라';
    else if (f.fitKind === 'against') fitClause = elPhrase + ' 내게 버거운 기운이라';
    else if (f.stemGod === f.branchGod) fitClause = T(f.stemGod) + ' 기운이 들어온 날이라';
    else fitClause = T(f.stemGod) + '과 ' + T(f.branchGod) + ' 기운이 들어온 날이라';
    if (f.good) p2 += fitClause + ' — 이 주제(' + esc(label) + ')에 순한 날로 골랐어요.';
    else p2 += fitClause + ' — 이 주제(' + esc(label) + ')에는 강하게 권하지는 않는 날이에요.';
    s.push(p2);

    /* 3문장 — 주의 */
    var c = f.counts || {};
    var negPlain = [], negHtml = [], tips = [];
    if (c['충']) { negPlain.push('충 ' + c['충'] + '개'); negHtml.push('충 ' + c['충'] + '개'); tips.push('약속 시간이나 조건이 한 번 바뀔 수 있으니 여유를 두세요'); }
    if (c['형']) { negPlain.push('형 ' + c['형'] + '개'); negHtml.push('형 ' + c['형'] + '개'); tips.push('말이나 서류에서 걸리는 지점이 있으니 한 번 더 확인하세요'); }
    if (c['파']) { negPlain.push('파 ' + c['파'] + '개'); negHtml.push('파 ' + c['파'] + '개'); tips.push('작은 약속이 어긋날 수 있으니 기록으로 남기세요'); }
    if (c['해']) { negPlain.push('해 ' + c['해'] + '개'); negHtml.push('해 ' + c['해'] + '개'); tips.push('서운한 감정이 남기 쉬우니 짧게라도 짚고 넘어가세요'); }
    if (c['천간극']) { negPlain.push('천간극 ' + c['천간극'] + '개'); negHtml.push('천간극 ' + c['천간극'] + '개'); tips.push('윗사람이나 규칙과 부딪히기 쉬우니 표현을 부드럽게 하세요'); }
    var p3;
    if (negPlain.length) {
      /* '충 1개'처럼 개수로 끝나므로 '개'에 맞는 '가'를 붙인다(개이 ✗ → 개가 ○). */
      p3 = '다만 ' + negHtml.join(', ') + partGa(negPlain[negPlain.length - 1]) + ' 있어 ' + tips.slice(0, 2).join(' — ') + '.';
    } else if (f.good) {
      p3 = '부딪히는 충·형·파는 없어 비교적 편안한 날이에요 — ' + (TAEKIL_TIP[topic.key] || '조건을 한 줄 적어 두고 들어가세요') + '.';
    } else {
      p3 = '부딪히는 충·형·파는 없지만 이 주제에 힘을 실어 줄 기운이 약한 날이에요 — 다른 날과 견줘 보고 고르세요.';
    }
    s.push(p3);

    return {
      kind: 'taekil', kicker: '이 날 한눈에',
      tone: f.good ? 3 : 1,
      dateLabel: f.month + '월 ' + f.day + '일' + wk,
      day: f.day, good: f.good,
      sentences: s.map(function (x) { return stripMarkers(x); }),
      text: s.map(function (x) { return stripMarkers(x); }).join(' '),
      html: s.map(function (x) { return renderMarkers(x); }).join(' '),
      facts: f
    };
  }

  /* ================================================================
   * 화면 주입 — 용어 알약 · 쉬운 말만 보기 · 읽어 주기
   * ================================================================ */
  var lastToday = null, lastTk = null, lastFacts = null, lastLabel = '';
  var busy = false;

  function canSpeak() { return !!(global.speechSynthesis && global.SpeechSynthesisUtterance); }
  var speakingBtn = null, speakSeq = 0;
  function resetSpeakUI() {
    if (speakingBtn) {
      try { speakingBtn.setAttribute('aria-pressed', 'false'); speakingBtn.textContent = '읽어 주기'; } catch (e) { }
    }
    speakingBtn = null;
  }
  function stopSpeak() {
    speakSeq++;
    try { if (canSpeak()) global.speechSynthesis.cancel(); } catch (e) { }
    resetSpeakUI();
  }
  function toggleSpeak(btn) {
    if (!canSpeak() || !btn) return false;
    if (btn.getAttribute('aria-pressed') === 'true') { stopSpeak(); return false; }
    var kind = btn.getAttribute('data-v37-kind') || '';
    var st = kind === 'taekil' ? lastTk : lastToday;
    if (!st) return false;
    var text = (kind === 'taekil' ? '이 날 한눈에. ' : '오늘 이야기. ') + st.text;
    try { if (NH.SajuV325 && NH.SajuV325.ttsText) text = NH.SajuV325.ttsText(text); } catch (e) { }
    var seq = ++speakSeq;
    try {
      global.speechSynthesis.cancel();
      var u = new global.SpeechSynthesisUtterance(text);
      u.lang = 'ko-KR'; u.rate = 1; u.pitch = 1;
      u.onend = function () { if (seq === speakSeq) resetSpeakUI(); };
      u.onerror = function () { if (seq === speakSeq) resetSpeakUI(); };
      resetSpeakUI();
      speakingBtn = btn;
      btn.setAttribute('aria-pressed', 'true');
      btn.textContent = '멈춤';
      global.speechSynthesis.speak(u);
      return true;
    } catch (e) { resetSpeakUI(); return false; }
  }

  function toolsHTML(kind) {
    var speak = canSpeak()
      ? '<button type="button" class="v37-tool-btn v37-speak" data-v37-action="speak" data-v37-kind="' + kind + '" aria-pressed="false" aria-label="' + (kind === 'taekil' ? '이 날 한눈에 읽어 주기' : '오늘 이야기 읽어 주기') + '">읽어 주기</button>'
      : '';
    return '<div class="v37-tools">' +
      '<button type="button" class="v37-easy-toggle" data-v37-action="easy" aria-pressed="false"><span>쉬운 말만 보기</span><span class="v32-sw" aria-hidden="true"></span></button>' +
      '<button type="button" class="v37-tool-btn" data-v37-action="dict">쉬운 용어 사전</button>' + speak +
      '</div>';
  }

  function todayStoryHTML(st) {
    var paras = st.paragraphs.map(function (p) {
      return '<p class="v33-intro-text v37-p">' + p.html + '</p>';
    }).join('');
    return '<div class="v33-intro-head"><span class="v33-intro-kicker"><i aria-hidden="true"></i>오늘 이야기</span><span class="v37-date">' + esc(st.dateLabel) + '</span></div>' +
      '<div class="v37-paras" id="v37TodayParas">' + paras + '</div>' + toolsHTML('today');
  }

  function taekilHTML(st) {
    return '<div class="v33-intro-head"><span class="v33-intro-kicker"><i aria-hidden="true"></i>이 날 한눈에</span><span class="v37-date">' + esc(st.dateLabel) + '</span></div>' +
      '<p class="v33-intro-text v37-tk-text" id="v37TkText">' + st.html + '</p>' + toolsHTML('taekil');
  }

  function taekilTermFacts(result, analysis, data, d) {
    var f = (V32 && V32.factsOf) ? V32.factsOf(result, analysis, null, null, null) : {};
    var wk = WEEKDAY_KO[d.weekday] || '';
    f.today = {
      date: data.year + '-' + pad2(data.month) + '-' + pad2(d.day) + ' (' + wk + ')',
      day: {
        ko: d.ganzhi, hanja: d.hanja, stemGod: d.stemGod, branchGod: d.branchGod,
        headline: d.ganzhi + '일 · ' + d.stemGod + '·' + d.branchGod,
        theme: { title: (data.topic && data.topic.label) || '' }
      },
      month: null, year: null
    };
    return f;
  }

  function enhanceToday(tl, result, analysis) {
    if (typeof document === 'undefined') return null;
    var body = document.getElementById('todayBody');
    if (!body || !tl || !tl.today) return null;
    stopSpeak();
    var f = todayFacts(result, analysis, tl);
    if (!f) return null;
    var st = buildTodayStory(f);
    if (!st) return null;
    lastToday = st;
    lastFacts = (V32 && V32.factsOf) ? V32.factsOf(result, analysis, null, tl, null) : null;
    lastLabel = f.name ? f.name + ' 님 사주에서는' : '이 사주에서는';
    var old = document.getElementById('v37TodayStory');
    if (old && old.parentNode) old.parentNode.removeChild(old);
    var sec = document.createElement('aside');
    sec.className = 'v33-intro v37-story v37-today v33-tone-' + st.tone;
    sec.id = 'v37TodayStory';
    sec.setAttribute('data-v37-kind', 'today');
    sec.setAttribute('aria-label', '오늘 이야기 · ' + st.dateLabel);
    sec.innerHTML = todayStoryHTML(st);
    body.insertBefore(sec, body.firstChild);
    body.classList.add('v37-scope');
    busy = true;
    try {
      if (V33 && V33.markExpertExtra) V33.markExpertExtra(body);
      var have = document.getElementById('todayHaveResult');
      if (have && V33 && V33.markExpertExtra) V33.markExpertExtra(have);
      $$('.tl-evidence', body).forEach(function (n) { n.classList.add('v32-hide-easy'); });
      syncEasyToggle(document);
      if (V32 && V32.refreshEasy) V32.refreshEasy();
    } catch (e) { }
    global.setTimeout(function () { busy = false; }, 0);
    return st;
  }

  function enhanceTaekil(data, day, result, analysis) {
    if (typeof document === 'undefined') return null;
    var box = document.getElementById('tkDetailBox');
    if (!box || !data) return null;
    var d = dayRecord(data, day);
    if (!d) return null;
    var st = buildTaekilSummary(data, day, analysis);
    if (!st) return null;
    stopSpeak();
    lastTk = st;
    lastFacts = taekilTermFacts(result, analysis, data, d);
    lastLabel = lastFacts.name ? lastFacts.name + ' 님 사주에서는' : '이 사주에서는';
    var detail = box.querySelector('.tk-detail') || box;
    var old = detail.querySelector('#v37TkIntro');
    if (old && old.parentNode) old.parentNode.removeChild(old);
    var sec = document.createElement('aside');
    sec.className = 'v33-intro v37-story v37-tk v33-tone-' + st.tone;
    sec.id = 'v37TkIntro';
    sec.setAttribute('data-v37-kind', 'taekil');
    sec.setAttribute('aria-label', '이 날 한눈에 · ' + st.dateLabel);
    sec.innerHTML = taekilHTML(st);
    var head = detail.querySelector('.tk-detail-head');
    if (head && head.parentNode === detail) detail.insertBefore(sec, head.nextSibling);
    else detail.insertBefore(sec, detail.firstChild);
    box.classList.add('v37-scope');
    busy = true;
    try {
      if (V33 && V33.markExpertExtra) {
        V33.markExpertExtra(box);
        var have = document.getElementById('taekilHaveResult');
        if (have) V33.markExpertExtra(have);
      }
      $$('.tk-detail-line', box).forEach(function (n) { n.classList.add('v32-hide-easy'); });
      $$('.tk-why', box).forEach(function (n) { n.classList.add('v32-hide-easy'); });
      syncEasyToggle(document);
      if (V32 && V32.refreshEasy) V32.refreshEasy();
    } catch (e) { }
    global.setTimeout(function () { busy = false; }, 0);
    return st;
  }

  function syncEasyToggle(scope) {
    var on = false;
    try { on = !!(V32 && V32.isEasyOnly && V32.isEasyOnly()); } catch (e) { on = false; }
    $$('.v37-easy-toggle', scope || document).forEach(function (b) { b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
  }

  function onViewChange(viewName) {
    stopSpeak();
    try { syncEasyToggle(document); } catch (e) { }
  }

  /* ---------- 이벤트(문서 캡처 위임) — v3.3 위임보다 먼저 잡아 용어 시트를 한 번만 연다 ---------- */
  var delegated = false;
  function bindDelegates() {
    if (delegated || typeof document === 'undefined') return;
    delegated = true;
    document.addEventListener('click', function (ev) {
      var tgt = ev.target;
      if (!tgt || !tgt.closest) return;
      var scope = tgt.closest('.v37-scope');
      if (!scope) return;
      var term = tgt.closest('.v32-term');
      if (term) {
        ev.preventDefault();
        ev.stopPropagation();
        var key = term.getAttribute('data-term');
        if (key && V32 && V32.openTerm) V32.openTerm(key, lastFacts, lastLabel);
        return;
      }
      var act = tgt.closest('[data-v37-action]');
      if (act) {
        ev.preventDefault();
        ev.stopPropagation();
        var a = act.getAttribute('data-v37-action');
        if (a === 'easy') {
          if (V32 && V32.setEasyOnly) { V32.setEasyOnly(!V32.isEasyOnly()); syncEasyToggle(document); }
        } else if (a === 'dict') {
          if (V32 && V32.openDict) V32.openDict();
        } else if (a === 'speak') {
          toggleSpeak(act);
        }
      }
    }, true);
  }

  function init() {
    if (typeof document === 'undefined') return;
    bindDelegates();
  }

  NH.SajuV37 = {
    VERSION: VERSION,
    todayFacts: todayFacts,
    buildTodayStory: buildTodayStory,
    buildTaekilSummary: buildTaekilSummary,
    taekilFacts: taekilFacts,
    enhanceToday: enhanceToday,
    enhanceTaekil: enhanceTaekil,
    todayStoryHTML: todayStoryHTML,
    taekilHTML: taekilHTML,
    syncEasyToggle: syncEasyToggle,
    onViewChange: onViewChange,
    canSpeak: canSpeak,
    toggleSpeak: toggleSpeak,
    stopSpeak: stopSpeak,
    _internal: {
      relSummaryBits: relSummaryBits, todayRelCaution: todayRelCaution, taekilRelBits: taekilRelBits,
      dayRecord: dayRecord, toneOf: toneOf, splitSentences: splitSentences, TAEKIL_TIP: TAEKIL_TIP
    }
  };

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
  }
})(typeof window !== 'undefined' ? window : globalThis);
