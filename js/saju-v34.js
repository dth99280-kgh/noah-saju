/* NOAH SAJU — v3.4 「신년운세·궁합 이야기형 풀이」
 * ------------------------------------------------------------------
 *   NOAH.SajuV34
 *     VERSION            3.4.0
 *     newYearStory(r,a,ny)   「2027 내 이야기」 4~6문단(계산값으로 매번 새로 엮는다)
 *     compatStory(res,type)  「우리 사이 이야기」 4~6문단(관계 유형 8종마다 관계 문단이 바뀐다)
 *     enhanceNewYear(...)    신년운세 맨 위에 이야기 주입 · 용어 풀이 알약 · 읽어 주기
 *     enhanceCompat(...)     궁합 맨 위(관계 유형 칩 카드 바로 아래)에 이야기 주입
 *     onCompatType(type)     관계 유형 칩 전환 시 이야기 다시 그림
 *
 *  · 새 계산·새 점수·기존 문장 수정은 없다. 이미 계산된 값(신년운세 NY.build, 궁합 CP.analyze,
 *    v3.0/v3.1 관계 유형·돈그릇·3년 흐름·말하기 카드)만 골라 말랑 라이트 목소리로 이어 쓴다.
 *  · 용어는 v3.2/v3.3 용어 사전(79개)을 그대로 쓴다(별도 사전 없음).
 */
(function (global) {
  'use strict';

  var NH = global.NOAH || (global.NOAH = {});
  var VERSION = '3.4.0';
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
  function num(v) { return isFinite(Number(v)) ? Math.round(Number(v) * 10) / 10 : 0; }
  function pct1(v) { return (Math.round(Number(v) * 10) / 10) + '%'; }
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
  function j(word, withJong, withoutJong) {
    return String(word == null ? '' : word) + (hasJong(word) ? withJong : withoutJong);
  }
  function firstSentence(s) {
    s = String(s || '').trim();
    var m = s.match(/^(.+?[.!?])(\s|$)/);
    return m ? m[1].trim() : s;
  }

  var EL_KO = { 목: '나무', 화: '불', 토: '흙', 금: '쇠', 수: '물' };
  var EL_ORDER = ['목', '화', '토', '금', '수'];
  var GROUP_PLAIN = {
    비겁: '내 주관을 펴는 일', 식상: '표현하고 만들어 내는 일', 재성: '돈과 결과를 다루는 일',
    관성: '규칙과 책임을 지는 일', 인성: '배우고 정리하는 일'
  };
  var GROUP_TRAIT = {
    비겁: '자기 힘을 먼저 세우는 쪽', 식상: '생각과 재능을 밖으로 표현하는 쪽', 재성: '숫자와 결과를 보고 움직이는 쪽',
    관성: '역할과 절차를 지키는 쪽', 인성: '배우고 정리하며 기반을 채우는 쪽'
  };
  var COMM_STYLE = {
    비겁: '할 말은 그 자리에서 바로 꺼내는 편', 식상: '감정과 생각을 말로 바로 꺼내는 편',
    재성: '핵심 숫자와 결과부터 꺼내는 편', 관성: '예의와 순서를 챙겨 말하는 편', 인성: '머릿속에서 정리한 뒤에 말하는 편'
  };
  var STRENGTH_KEYS = ['태약', '태왕', '신강', '신약', '중화'];
  var STRENGTH_WORD = { 태약: '많이 약한 편', 태왕: '매우 센 편', 신강: '조금 센 편', 신약: '조금 여린 편', 중화: '딱 중간' };
  var FIT_SENSE = {
    '부합': '잘 맞는 기운이 들어와 미뤄 둔 일을 꺼내기 좋아요',
    '부분 부합': '조금 맞는 기운이 들어와 작은 시도부터 쌓기 좋아요',
    '혼재': '좋은 기운과 버거운 기운이 섞여 와서 벌이는 일과 지키는 일을 나눠야 해요',
    '중립': '평소와 비슷한 기운이 흘러서 하던 방식이 그대로 통해요',
    '어긋남': '조금 버거운 기운이 들어와 새로 벌이기보다 하던 일을 정리하는 쪽이 편해요',
    '견제': '힘이 새는 기운이 들어와 지킬 것부터 챙기는 게 좋아요'
  };
  var STEM_SENSE = {
    '비화': '서로 닮은 결이라 이해가 빠른 대신 같은 약점이 같이 드러나요',
    '합': '서로 끌어당기는 결이라 처음부터 말이 잘 통해요',
    '생': '한쪽이 다른 쪽을 살려 주는 결이라 같이 있으면 기운이 차오르는 느낌이에요',
    '극': '서로 누르는 결이라 강점은 또렷하지만 말이 세지기 쉬워요',
    '무관': '뚜렷하게 얽히는 관계는 없어서 서로의 결을 그대로 인정하는 편이 좋아요'
  };
  var TYPE_LABEL_FALLBACK = { some: '썸', couple: '연인', spouse: '배우자', friend: '친구', work: '직장', family: '부모·자녀', sibling: '형제자매', partner: '사업 파트너' };
  var TYPE_CLOSE = {
    some: '마음을 단정하기보다 연락의 텀과 만남의 빈도를 서로 맞춰 보는 게 먼저예요',
    couple: '고마운 말과 미안한 말을 아끼지 말고, 약속은 가볍게 잡되 지키는 쪽으로 가 보세요',
    spouse: '생활비·집안일처럼 매일 반복되는 일의 몫을 글로 정해 두면 다툼이 줄어요',
    friend: '오래된 만큼 당연하게 여기기 쉬우니, 고마운 순간을 한 번 더 말로 남겨 보세요',
    work: '역할과 보고 순서를 먼저 맞추고, 감정보다 일정과 기준으로 이야기해 보세요',
    family: '서로의 말이 맞는지만 확인하고, 결론을 서두르지 않는 게 좋아요',
    sibling: '어릴 때의 역할을 그대로 두지 말고 지금의 처지를 한 번 나눠 말해 보세요',
    partner: '돈과 결정 권한을 처음에 글로 정하고, 수익 배분은 정기적으로 점검해 보세요'
  };

  function elKo(k) { return EL_KO[k] || k || ''; }
  function strengthKeyOf(label) {
    var lab = String(label || '');
    for (var i = 0; i < STRENGTH_KEYS.length; i++) if (lab.indexOf(STRENGTH_KEYS[i]) >= 0) return STRENGTH_KEYS[i];
    return '';
  }
  function strengthKeyOfFacts(f) { return strengthKeyOf(f && f.strength); }
  function strengthWord(label) {
    var k = strengthKeyOf(label);
    return k ? STRENGTH_WORD[k] : (label || '고른 편');
  }
  function topKey(obj) {
    var best = '', bv = -Infinity;
    EL_ORDER.forEach(function (k) { if (obj && isFinite(Number(obj[k])) && Number(obj[k]) > bv) { bv = Number(obj[k]); best = k; } });
    return best;
  }
  function lowKey(obj) {
    var worst = '', wv = Infinity;
    EL_ORDER.forEach(function (k) { if (obj && isFinite(Number(obj[k])) && Number(obj[k]) < wv) { wv = Number(obj[k]); worst = k; } });
    return worst;
  }

  /* ================================================================
   * 1) 신년운세 「2027 내 이야기」 — 6문단
   * ================================================================ */
  function buildNewYear(r, a, ny) {
    if (!ny && NH.SajuNewYear && r) { try { ny = NH.SajuNewYear.build(r, a); } catch (e) { ny = null; } }
    if (!ny) return null;
    var f = (V33 && V33.factsFor) ? V33.factsFor(r, a, null, null, ny) : {};
    var seun = ny.seun || {};
    var ganji = ny.ganji || {};
    var name = f.name || '';
    var whoPos = name ? name + ' 님의' : '이 사주의';
    var whoTo = name ? name + ' 님에게' : '이 사주에게';
    var whoTopic = name ? name + ' 님은' : '이 사주는';
    var dayTxt = f.dayKo ? f.dayKo + (f.dayEl ? '(' + elKo(f.dayEl) + ')' : '') : '';
    var sk = strengthKeyOfFacts(f);
    var verdict = (seun.fit && seun.fit.verdict) || '';
    var theme = seun.themeTitle || (seun.theme && seun.theme.title) || '';
    var themeFirst = seun.theme && seun.theme.text ? firstSentence(seun.theme.text).replace(/[.!?]\s*$/, '') : '';
    var relSum = (seun.relations && seun.relations.summary) || '뚜렷한 합·충 없음';
    var daeun = seun.daeun || f.daeun || null;
    var yearKo = ganji.ko || seun.ko || '정미';

    /* 1. 2027 첫인상 — 일간·강약·하늘/땅 기운·별명 */
    var p1 = whoPos + ' 2027년은 ' + yearKo + '년이에요 — 해의 천간은 ' + elKo(seun.stemElement) + ', 지지는 ' + elKo(seun.branchElement) + ' 기운이 들어와요. ';
    var p1b = '';
    if (f.dayKo) {
      p1b += '태어난 날의 ' + T('일간') + '이 ' + dayTxt + '인 ' + (name ? whoPos + ' 사주에는 ' : '이 사주에는 ') + '천간으로 ' + T(seun.stemGod || '세운') + ', 지지로 ' + T(seun.branchGod || '세운') + (hasJong(seun.branchGod) ? '이' : '가') + ' 들어오고';
    }
    if (sk) p1b += (p1b ? ', ' : '') + '사주의 힘은 ' + STRENGTH_WORD[sk] + '(' + T(sk) + ')';
    if (f.gyeok) p1b += (p1b ? '이고, ' : '') + T('격국') + '은 ' + f.gyeok;
    if (p1b) p1 += p1b + '이에요. ';
    p1 += '그래서 ' + whoPos + ' 2027년 별명은 “' + (ny.nickname || '새해의 주인공') + '”' + (hasJong(ny.nickname || '공') ? '이에요.' : '예요.');

    /* 2. 세운의 결 · 용신·기신 · 대운 */
    var p2 = '2027년 ' + T('세운') + '은 ' + whoTo + ' ' + (FIT_SENSE[verdict] || '흐름을 보며 속도를 정하면 좋아요') + '. ';
    if (theme) {
      p2 += '바탕에는 ‘' + theme + '’' + (hasJong(theme) ? '이라는' : '라는') + ' 흐름이 깔려 있어요';
      if (themeFirst) p2 += ' — ' + themeFirst;
      p2 += '. ';
    }
    var p2b = '원국과 맺는 관계는 ' + relSum;
    if (f.eokbu) {
      p2b += '이고, ' + (dayTxt ? dayTxt + ' 일간' : '이 사주') + '에 힘을 보태는 ' + T('용신') + '은 ' + elKo(f.eokbu) + ' 기운' + (f.johu && f.johu !== f.eokbu ? ', 조후로는 ' + elKo(f.johu) + ' 기운' : '') + '이고 ' + T('기신') + '은 ' + (f.gi ? elKo(f.gi) + ' 기운' : '뚜렷하지 않음') + '이에요. ';
    } else {
      p2b += '이에요. ';
    }
    p2 += p2b;
    if (daeun && daeun.ko) {
      var dv = daeun.verdict || (daeun.fit && typeof daeun.fit === 'object' ? daeun.fit.verdict : (daeun.fit || ''));
      p2 += '지금은 ' + (daeun.ageRange ? daeun.ageRange + ' ' : '') + T('대운') + ' “' + daeun.ko + '” 시기' + (dv ? '라 내게 ' + dv + ' 쪽으로 풀려요.' : '예요.');
    }

    /* 3. 상반기 · 하반기 — 달 수를 세어 말랑하게 */
    var p3 = '';
    (ny.halves || []).forEach(function (h) {
      var c = h.counts || {};
      var favor = c.favor || 0, against = c.against || 0, mixed = c.mixed || 0;
      var range = h.months && h.months.length ? h.months[0] + '~' + h.months[h.months.length - 1] : '';
      var fam = (favor >= 3 && favor > against) ? 'favor' : (against >= 3 && against > favor) ? 'against' : 'mixed';
      var lead = fam === 'favor' ? '잘 맞는 기운이 앞서요' : fam === 'against' ? '버거운 기운이 더 자주 와요' : '좋은 달과 버거운 달이 고루 섞여요';
      var bestWord = fam === 'favor' ? '제일 편한 달' : fam === 'against' ? '그나마 숨을 돌리기 좋은 달' : '무난한 달';
      p3 += range + ' ' + h.key + '는 ' + T('월운') + '을 세어 보면 잘 맞는 달 ' + favor + '개, 버거운 달 ' + against + '개, 섞인 달 ' + mixed + '개라 ' + lead + ' — ' +
        (h.dominant ? GROUP_PLAIN[h.dominant] || '하던 일' : '하던 일') + '이 가장 자주 겹치고, ' + (h.best ? h.best + '월' : '가운데 달') + '이 ' + bestWord + '이에요';
      if (h.action) p3 += ' — ' + h.key + '에 하나만 고른다면 ‘' + h.action + '’' + (hasJong(h.action) ? '을' : '를') + ' 해보세요. ';
      else p3 += '. ';
    });
    p3 = p3.trim();

    /* 4. 일·돈·사랑·건강 4포인트 — 기존 첫 문장 + 실천 한 줄 */
    var p4 = '';
    if (f.strongGroup) p4 += '평소 ' + T(f.strongGroup) + ' ' + pct1(f.groups && f.groups[f.strongGroup]) + '로 두터운 사주라, ';
    p4 += '올해 일·돈·사랑·건강 네 가지는 이렇게 풀려요. ';
    (ny.points || []).forEach(function (pt) {
      var s = firstSentence(pt.text).replace(/[.!?]\s*$/, '');
      var owner = (f.gyeok ? f.gyeok + ' ' : '') + (f.dayKo ? f.dayKo + ' 일간' : '이 사주');
      p4 += pt.key + '은 ' + owner + '에게 ' + s + ' — 한 줄로 줄이면 ‘' + pt.short + '’' + (hasJong(pt.short) ? '이에요' : '예요') + '. ';
    });
    p4 = p4.trim();

    /* 5. 좋은 달 · 조심할 달 · 12달 실천 한 줄 */
    var good = ny.goodMonths || [], bad = ny.badMonths || [];
    var mid = null;
    (ny.months || []).forEach(function (m) { if (!mid && m.grade === 'mid' && m.scene) mid = m; });
    var p5 = '';
    if (good.length) {
      p5 += '기운이 잘 맞는 달은 ' + good.map(function (m) { return m.label + '(' + m.jeol + '월 ' + m.ko + ')'; }).join(', ') +
        ', 조금 조심할 달은 ' + bad.map(function (m) { return m.label + '(' + m.jeol + '월 ' + m.ko + ')'; }).join(', ') + '이에요. ';
    }
    if (good[0] && good[0].scene) p5 += '잘 맞는 달을 하나 들면 ' + good[0].scene + ' ';
    if (bad[0] && bad[0].scene) p5 += '반대로 ' + bad[0].scene + ' ';
    if (mid && mid.scene) p5 += '흐름이 보통인 달을 하나 더 들면 ' + mid.scene + ' ';
    if (good.length && bad.length) {
      p5 += '이처럼 ' + good[0].label + '·' + bad[0].label + (mid ? '·' + mid.label : '') + ' 말고도 열두 달의 ' + T('월운') + '은 ' + T('절기') + '마다 바뀌니, 아래 12달 캘린더에서 그 달의 실천 한 줄을 꺼내 보세요.';
    }
    p5 = p5.trim();

    /* 6. 2027 한마디 · 해볼 일 · 피할 장면 · 마무리 */
    var word = ny.word || {};
    var actions = word.actions || [], avoid = word.avoid || [];
    var p6 = '';
    if (word.line) p6 += '2027년 한마디는 “' + word.line + '”' + (hasJong(word.line) ? '이에요. ' : '예요. ');
    if (actions.length) {
      var actQ = actions.map(function (x) { return '‘' + x + '’'; }).join(', ');
      p6 += '올해 해볼 일은 ' + actQ + (hasJong(actions[actions.length - 1]) ? '이에요. ' : '예요. ');
    }
    if (avoid.length) {
      var avQ = avoid.map(function (x) { return '‘' + x + '’'; }).join(', ');
      p6 += '대신 ' + avQ + ' 같은 장면은 한 번 멈춰 보세요. ';
    }
    p6 += '정해진 운명을 맞히는 이야기가 아니라, ' + (dayTxt || '이 사주') + ' ' + T('일간') + '에 ' + (f.gyeok || '기본 틀') + '인 사주가 2027 ' + yearKo + '년의 ' + T(seun.stemGod || '세운') + '·' + T(seun.branchGod || '세운') + ' 기운과 만나는 모습을 풀어 본 거예요.';
    p6 = p6.trim();

    var texts = [p1, p2, p3, p4, p5, p6].map(function (t) { return t.replace(/\s+/g, ' ').trim(); });
    var paras = texts.map(function (t, i) {
      return { no: i + 1, tone: 'p' + (i + 1), text: stripMarkers(t), html: renderMarkers(t) };
    });

    var why = [];
    if (ganji.label) why.push('2027 세운: ' + ganji.label + (ganji.hanja ? '(' + ganji.hanja + ')' : '') + ' — 천간 ' + (seun.stemGod || '-') + '(' + elKo(seun.stemElement) + ') · 지지 ' + (seun.branchGod || '-') + '(' + elKo(seun.branchElement) + ')');
    if (verdict) why.push('세운 판정: ' + verdict + (seun.fit && seun.fit.parts ? ' — ' + seun.fit.parts.map(function (x) { return x.text; }).join(' / ') : ''));
    why.push('원국 관계: ' + relSum);
    if (daeun && daeun.ko) why.push('지금 대운: ' + (daeun.ageRange || '') + ' ' + daeun.ko + (daeun.verdict ? ' · ' + daeun.verdict : ''));
    why.push('일간: ' + (f.dayHanja ? f.dayHanja + ' ' : '') + (f.dayKo || '-') + (f.dayEl ? ' (' + f.dayEl + ')' : '') + ' · 월지: ' + (f.monthKo || '-') + ' · 격국: ' + (f.gyeok || '-') + ' · 힘: ' + (f.strength || '-') + (f.strengthScore ? ' ' + num(f.strengthScore) + '점' : ''));
    why.push('용신: ' + (f.eokbu ? elKo(f.eokbu) + (f.johu && f.johu !== f.eokbu ? ' · 조후 ' + elKo(f.johu) : '') : '-') + ' · 기신: ' + (f.gi ? elKo(f.gi) : '뚜렷하지 않음'));
    if ((ny.halves || []).length === 2) {
      var h0 = ny.halves[0].counts || {}, h1 = ny.halves[1].counts || {};
      why.push('상반기: 잘 맞는 달 ' + (h0.favor || 0) + ' · 버거운 달 ' + (h0.against || 0) + ' · 섞인 달 ' + (h0.mixed || 0) + ' / 하반기: 잘 맞는 달 ' + (h1.favor || 0) + ' · 버거운 달 ' + (h1.against || 0) + ' · 섞인 달 ' + (h1.mixed || 0));
    }
    if (good.length && bad.length) {
      why.push('좋은 달: ' + good.map(function (m) { return m.label + '(' + m.jeol + '월 ' + m.ko + ')'; }).join(' · ') + ' / 조심할 달: ' + bad.map(function (m) { return m.label + '(' + m.jeol + '월 ' + m.ko + ')'; }).join(' · '));
    }
    why.push('새 점수·새 명리 규칙 없이 기존 신년운세 계산값과 문장만 다시 엮었습니다.');

    var meta = '2027 ' + yearKo + '년 · ' + (name ? name + ' 님 · ' : '') + paras.length + '문단';

    return {
      version: VERSION,
      kind: 'newyear',
      id: 'v34NY',
      title: '2027 내 이야기',
      meta: meta,
      lead: '2027년 계산값을 어려운 말 없이 이야기로 풀었어요. 모르는 말은 눌러서 풀어 보고, 아래에서 자세한 신년운세를 이어 볼 수 있어요.',
      paragraphs: paras,
      why: why,
      facts: f
    };
  }

  /* ================================================================
   * 2) 궁합 「우리 사이 이야기」 — 6문단 (관계 유형 8종)
   * ================================================================ */
  function personFacts(input) {
    if (!input || !NH.Manseryeok || !NH.SajuAnalysis) return null;
    try {
      var r = NH.Manseryeok.compute(input);
      if (!r || !r.ok) return null;
      var a = NH.SajuAnalysis.analyze(r);
      if (!a) return null;
      return (V33 && V33.factsFor) ? V33.factsFor(r, a, null, null, null) : {};
    } catch (e) { return null; }
  }
  function compatEngine() {
    var V31 = NH.SajuV31 || null, V30 = NH.SajuV30 || null;
    return (V31 && V31.headline) ? V31 : V30;
  }
  function periodOf(p) { return p ? String(p).slice(0, 1) : ''; }
  function whoPosOf(who) { return String(who || '').replace(/[\s]+$/, '') + '의'; }

  function buildCompat(res, typeKey, fa, fb) {
    if (!res || !res.ok) return null;
    var E = compatEngine();
    if (!E) return null;
    var tkey = E.normalizeType ? E.normalizeType(typeKey) : (typeKey || 'couple');
    var hl = null, mp = null, yf = null, tk = null;
    try { hl = E.headline(res, tkey); } catch (e) { hl = null; }
    try { mp = E.moneyPair ? E.moneyPair(res, tkey) : null; } catch (e) { mp = null; }
    try { yf = E.years ? E.years(res, tkey) : null; } catch (e) { yf = null; }
    try { tk = E.talkCards ? E.talkCards(res, tkey) : null; } catch (e) { tk = null; }
    var type = (hl && hl.type) || { key: tkey, label: TYPE_LABEL_FALLBACK[tkey] || '연인', desc: '' };
    var tLabel = type.label || TYPE_LABEL_FALLBACK[tkey] || '연인';

    var A = res.a || {}, B = res.b || {};
    var aWho = A.name ? A.name + ' 님' : 'A';
    var bWho = B.name ? B.name + ' 님' : 'B';
    var rel = res.relations || {};
    var rs = rel.dayStem || {};
    var brList = rel.dayBranch || [];
    var hrList = rel.hourBranch || [];
    var cards = res.cards || {};
    var aStKey = strengthKeyOf(A.strength), bStKey = strengthKeyOf(B.strength);
    var aDay = A.dayKo + '(' + elKo(A.dayElement) + ')';
    var bDay = B.dayKo + '(' + elKo(B.dayElement) + ')';

    /* 1. 일간·일지 관계 — 첫인상과 가까운 생활 */
    var p1 = j(aWho, '은', '는') + ' ' + T('일간') + ' ' + aDay + '에 힘은 ' + strengthWord(A.strength) + (aStKey ? '(' + T(aStKey) + ')' : '') + '이고 ' + T('격국') + '은 ' + (A.gyeok || '-') + '이며, ' +
      j(bWho, '은', '는') + ' ' + T('일간') + ' ' + bDay + '에 힘은 ' + strengthWord(B.strength) + (bStKey ? '(' + T(bStKey) + ')' : '') + '이고 ' + T('격국') + '은 ' + (B.gyeok || '-') + '이에요. ';
    if (rs.name) {
      p1 += '두 사람의 ' + T('일간') + '은 ' + rs.name + '(' + (rs.type || '무관') + ') 관계라 ' + (STEM_SENSE[rs.type] || STEM_SENSE['무관']) + ' — ' + whoPosOf(aWho) + ' 일간과 ' + whoPosOf(bWho) + ' 일간이 만나는 첫인상이에요. ';
    }
    var aDayBr = periodOf(A.pillars && A.pillars.day), bDayBr = periodOf(B.pillars && B.pillars.day);
    if (brList.length) {
      p1 += '가까운 생활을 보는 ' + T('일지') + ' ' + j(aDayBr, '과', '와') + ' ' + bDayBr + ' 사이에는 ' + brList.map(function (x) { return x.name; }).join(', ') + ' 관계가 있어요 — ' + branchSense(brList) + '. ';
    } else {
      p1 += '가까운 생활을 보는 ' + T('일지') + ' ' + j(aDayBr, '과', '와') + ' ' + bDayBr + ' 사이에는 뚜렷한 합·충이 없어요 — ' + branchSense(brList) + '. ';
    }
    if (A.pillars && B.pillars && A.pillars.hour && B.pillars.hour) {
      var aHr = periodOf(A.pillars.hour), bHr = periodOf(B.pillars.hour);
      if (hrList.length) p1 += '속마음 자리인 시지 ' + j(aHr, '과', '와') + ' ' + bHr + ' 사이에는 ' + hrList.map(function (x) { return x.name; }).join(', ') + ' 관계가 있어요. ';
      else p1 += '속마음 자리인 시지 ' + j(aHr, '과', '와') + ' ' + bHr + ' 사이에는 뚜렷한 관계가 없어요. ';
    }

    /* 2. 오행 보완 · 격국 · 용신 */
    var erA = A.elementRatio || {}, erB = B.elementRatio || {};
    var aTop = topKey(erA), aLow = lowKey(erA), bTop = topKey(erB), bLow = lowKey(erB);
    var p2 = '';
    if (aTop && bTop) {
      p2 += j(aWho, '은', '는') + ' ' + elKo(aTop) + ' 기운이 ' + pct1(erA[aTop]) + '로 가장 두텁고 ' + elKo(aLow) + ' 기운이 ' + pct1(erA[aLow]) + '로 가장 얇으며, ' +
        j(bWho, '은', '는') + ' ' + elKo(bTop) + ' 기운이 ' + pct1(erB[bTop]) + '로 가장 두텁고 ' + elKo(bLow) + ' 기운이 ' + pct1(erB[bLow]) + '로 가장 얇아요. ';
    }
    var elDetail = cards.elements && cards.elements.detail;
    if (elDetail) {
      var comp = elDetail.complement || [], exc = elDetail.excess || [], mis = elDetail.missing || [];
      if (comp.length) {
        comp.forEach(function (el) {
          var aHigh = erA[el] >= 15;
          var fromWho = aHigh ? aWho : bWho, toWho = aHigh ? bWho : aWho;
          var fromV = aHigh ? erA[el] : erB[el], toV = aHigh ? erB[el] : erA[el];
          p2 += fromWho + '의 ' + elKo(el) + ' 기운(' + pct1(fromV) + ')이 ' + toWho + '의 얇은 ' + elKo(el) + ' 기운(' + pct1(toV) + ')을 채워 주는 구조예요. ';
        });
      }
      if (exc.length) {
        p2 += j(aWho, '과', '와') + ' ' + j(bWho, '을', '를') + ' 합치면 ' + exc.map(function (el) { return elKo(el) + ' 기운이 ' + pct1(elDetail.combined[el]) + '로 편중'; }).join(', ') + '돼서 같은 성향이 과해지기 쉬워요. ';
      }
      if (mis.length) {
        p2 += '반대로 ' + mis.map(function (el) { return elKo(el) + ' 기운(' + pct1(elDetail.combined[el]) + ')'; }).join(', ') + '은 ' + j(aWho, '과', '와') + ' ' + bWho + ' 모두 거의 없어서 관계 밖에서 채워야 해요. ';
      }
      if (!comp.length && !exc.length && !mis.length) {
        var cTop = topKey(elDetail.combined), cLow = lowKey(elDetail.combined);
        if (cTop) p2 += j(aWho, '과', '와') + ' ' + j(bWho, '을', '를') + ' 합친 ' + elKo(cTop) + ' 기운이 ' + pct1(elDetail.combined[cTop]) + '로 가장 두텁고 ' + elKo(cLow) + ' 기운이 ' + pct1(elDetail.combined[cLow]) + '로 가장 얇지만, 서로 뚜렷하게 채워 주거나 겹치는 기운은 없어요. ';
      }
    }
    if (fa && fa.eokbu && fb && fb.eokbu) {
      p2 += j(aWho, '의', '의') + ' ' + T('용신') + '은 ' + elKo(fa.eokbu) + ' 기운' + (fa.johu && fa.johu !== fa.eokbu ? '(조후로는 ' + elKo(fa.johu) + ')' : '') + '이고 ' + T('기신') + '은 ' + (fa.gi ? elKo(fa.gi) + ' 기운' : '뚜렷하지 않음') + '이며, ' +
        j(bWho, '의', '의') + ' ' + T('용신') + '은 ' + elKo(fb.eokbu) + ' 기운' + (fb.johu && fb.johu !== fb.eokbu ? '(조후로는 ' + elKo(fb.johu) + ')' : '') + '이고 ' + T('기신') + '은 ' + (fb.gi ? elKo(fb.gi) + ' 기운' : '뚜렷하지 않음') + '이에요. ';
    } else if (fa && fa.eokbu) {
      p2 += j(aWho, '의', '의') + ' ' + T('용신') + '은 ' + elKo(fa.eokbu) + ' 기운이고 ' + T('기신') + '은 ' + (fa.gi ? elKo(fa.gi) + ' 기운' : '뚜렷하지 않음') + '이에요. ';
    }

    /* 3. 서로를 보는 눈 · 성격 · 말투 */
    var tg = cards.tenGods || {};
    var diffs = tg.diffs || [];
    var p3 = '';
    if (tg.toA && tg.toB) {
      p3 += '서로를 보는 눈을 ' + T('십성') + '으로 보면, ' + j(aWho, '은', '는') + ' ' + j(bWho, '을', '를') + ' ' + T(tg.toA) + ' 쪽으로, ' + j(bWho, '은', '는') + ' ' + j(aWho, '을', '를') + ' ' + T(tg.toB) + ' 쪽으로 느껴요. ';
    }
    if (diffs.length) {
      var d0 = diffs[0];
      p3 += '가장 크게 갈리는 ' + T(d0.group) + ' 세력은 ' + aWho + ' ' + pct1(d0.a) + ', ' + bWho + ' ' + pct1(d0.b) + '로 ' + pct1(d0.diff) + 'p 차이예요. ';
    }
    if (A.topGroup && B.topGroup) {
      p3 += '성격을 보면 ' + j(aWho, '은', '는') + ' ' + T(A.topGroup) + ' ' + pct1(A.topGroupRatio) + '로 ' + (GROUP_TRAIT[A.topGroup] || '자기 결이 분명한 쪽') + '이고 ' + j(bWho, '은', '는') + ' ' + T(B.topGroup) + ' ' + pct1(B.topGroupRatio) + '로 ' + (GROUP_TRAIT[B.topGroup] || '자기 결이 분명한 쪽') + '이며, ' +
        '말할 때도 ' + j(aWho, '은', '는') + ' ' + (COMM_STYLE[A.topGroup] || '생각을 정리해서 말하는 편') + ', ' + j(bWho, '은', '는') + ' ' + (COMM_STYLE[B.topGroup] || '바로 표현하는 편') + '이라 속도가 다를 수 있어요. ';
    }

    /* 4. 우리 돈그릇 */
    var p4 = '';
    if (mp && mp.ok) {
      var pa = mp.a.pot, pb = mp.b.pot, sa = mp.a.stats || {}, sb = mp.b.stats || {};
      p4 += aWho + '의 돈그릇은 ' + pa.size.word + '(' + T('재성') + ' ' + pa.size.ratioText + ')이고 ' + (sa.style ? sa.style.short : '') + ' 쪽이며, ' +
        bWho + '의 돈그릇은 ' + pb.size.word + '(' + T('재성') + ' ' + pb.size.ratioText + ')이고 ' + (sb.style ? sb.style.short : '') + ' 쪽이에요. ';
      if (mp.lead) p4 += '함께 쓰면 ' + mp.lead + ' ';
      var sc = (mp.together && mp.together.scenes) || [];
      if (sc.length) p4 += sc[0].text + ' ';
    }

    /* 5. 앞으로 3년 흐름 */
    var p5 = '';
    if (yf && yf.ok && yf.years && yf.years.length) {
      yf.years.forEach(function (y) {
        p5 += y.label + ' ' + T('세운') + '은 두 사람에게 ‘' + y.toneWord + '’ 해예요 — ' + j(aWho, '에게는', '에게는') + ' ' + y.a.fitWord + '(' + y.a.verdict + ', ' + y.a.theme + ')이, ' + bWho + '에게는 ' + y.b.fitWord + '(' + y.b.verdict + ', ' + y.b.theme + ')이 들어와요. ';
      });
      var y0 = yf.years[0];
      p5 += '특히 ' + y0.label + '에는 ' + j(aWho, '의', '의') + ' ‘' + y0.a.theme + '’ 흐름과 ' + j(bWho, '의', '의') + ' ‘' + y0.b.theme + '’ 흐름이 겹쳐서, ' +
        (y0.tone === 'good' ? '같이 새 일을 꺼내 보기 좋은 해예요' : y0.tone === 'care' ? '큰 결정은 하루 두고 함께 확인해 보는 게 좋아요' : '무리하지 않고 하던 흐름을 이어 가 보세요') + '.';
    }

    /* 6. 지금 우리 사이 — 관계 유형(8종)마다 달라지는 문단 */
    var p6 = '';
    p6 += '지금 ' + j(aWho, '과', '와') + ' ' + j(bWho, '은', '는') + ' ‘' + tLabel + '’ 사이로 보고 있어요' + (type.desc ? '(' + type.desc + ')' : '') + '. ';
    var cue = '일간 ' + (rs.name || '관계 없음') + ', ' + T('일지') + ' ' + (brList.length ? brList.map(function (x) { return x.name; }).join(' ') : aDayBr + '·' + bDayBr + ' 뚜렷한 관계 없음');
    p6 += cue + '인 두 사람이 ‘' + tLabel + '’' + (hasJong(tLabel) ? '으로' : '로') + ' 지낼 때는 ' + (TYPE_CLOSE[type.key] || TYPE_CLOSE.couple) + '. ';
    if (tk && tk.ok && tk.cards && tk.cards[0]) {
      var c0 = tk.cards[0];
      p6 += j(aWho, '과', '와') + ' ' + j(bWho, '이', '가') + ' ‘' + tLabel + '’ 사이에서 먼저 꺼내 볼 말은 ‘' + c0.label + '’' + (hasJong(c0.label) ? '이에요' : '예요') + ' — ' + c0.sip;
    }

    var texts = [p1, p2, p3, p4, p5, p6].map(function (t) { return String(t || '').replace(/\s+/g, ' ').trim(); });
    var paras = texts.map(function (t, i) {
      return { no: i + 1, tone: 'p' + (i + 1), text: stripMarkers(t), html: renderMarkers(t) };
    });

    var why = [];
    why.push('일간: A ' + (A.dayHanja ? A.dayHanja + ' ' : '') + (A.dayKo || '-') + '(' + elKo(A.dayElement) + ') · B ' + (B.dayHanja ? B.dayHanja + ' ' : '') + (B.dayKo || '-') + '(' + elKo(B.dayElement) + ') · 일간 관계 ' + ((rs.name || '-') + ' / ' + (rs.type || '-')));
    why.push('일지: A ' + (A.pillars ? A.pillars.day : '-') + ' · B ' + (B.pillars ? B.pillars.day : '-') + ' · ' + (brList.length ? brList.map(function (x) { return x.name; }).join(', ') : '뚜렷한 합·충 없음'));
    why.push('오행: A ' + EL_ORDER.map(function (k) { return k + ' ' + pct1(erA[k]); }).join(' · ') + ' / B ' + EL_ORDER.map(function (k) { return k + ' ' + pct1(erB[k]); }).join(' · '));
    why.push('최강 십성: A ' + (A.topGroup || '-') + ' ' + pct1(A.topGroupRatio) + ' · B ' + (B.topGroup || '-') + ' ' + pct1(B.topGroupRatio) + (diffs.length ? ' · 가장 큰 차이 ' + diffs[0].group + ' ' + pct1(diffs[0].diff) : ''));
    if (fa && fa.eokbu || fb && fb.eokbu) {
      why.push('격국·용신: A ' + (A.gyeok || '-') + ' · ' + (fa && fa.eokbu ? elKo(fa.eokbu) + (fa.johu && fa.johu !== fa.eokbu ? ' (조후 ' + elKo(fa.johu) + ')' : '') + ' · 기신 ' + (fa.gi ? elKo(fa.gi) : '뚜렷하지 않음') : '용신 미상') +
        ' / B ' + (B.gyeok || '-') + ' · ' + (fb && fb.eokbu ? elKo(fb.eokbu) + (fb.johu && fb.johu !== fb.eokbu ? ' (조후 ' + elKo(fb.johu) + ')' : '') + ' · 기신 ' + (fb.gi ? elKo(fb.gi) : '뚜렷하지 않음') : '용신 미상'));
    }
    if (mp && mp.ok) why.push('돈그릇: A ' + mp.a.pot.size.word + ' ' + mp.a.pot.size.ratioText + ' ' + (mp.a.stats && mp.a.stats.style ? mp.a.stats.style.short : '') + ' / B ' + mp.b.pot.size.word + ' ' + mp.b.pot.size.ratioText + ' ' + (mp.b.stats && mp.b.stats.style ? mp.b.stats.style.short : ''));
    if (yf && yf.ok && yf.years) why.push('3년 흐름: ' + yf.years.map(function (y) { return y.year + ' ' + y.ko + ' ' + y.toneWord; }).join(' · '));
    if (hl && hl.text) why.push('관계 유형 한 줄(' + tLabel + '): ' + stripMarkers(hl.text));
    why.push('관계 유형: ' + tLabel + (type.desc ? '(' + type.desc + ')' : '') + ' — 기존 궁합 값(일간·일지·오행·십성·돈그릇·3년)은 그대로 두고 말투와 장면만 유형에 맞춥니다.');
    why.push('새 점수·새 판정 없이 기존 궁합 계산값만 다시 엮었습니다.');

    var meta = (A.name ? A.name + ' 님' : 'A') + ' · ' + (B.name ? B.name + ' 님' : 'B') + ' · ' + tLabel + ' 기준 · ' + paras.length + '문단';

    return {
      version: VERSION,
      kind: 'compat',
      id: 'v34Compat',
      title: '우리 사이 이야기',
      meta: meta,
      lead: '두 사람의 계산값을 어려운 말 없이 이야기로 풀었어요. 지금 고른 ‘' + tLabel + '’ 기준이고, 아래 관계 유형 칩을 바꾸면 관계 문단이 그 유형에 맞게 바뀌어요.',
      paragraphs: paras,
      why: why,
      type: { key: type.key, label: tLabel, desc: type.desc || '' },
      facts: fa || null
    };
  }
  function stripPeriod(s) {
    var t = String(s || '').trim();
    return t.replace(/[.!?]\s*$/, '');
  }
  function branchSense(brList) {
    var types = (brList || []).map(function (x) { return x.type; });
    if (types.indexOf('충') >= 0) return '생활 리듬이 정면으로 부딪히기 쉬워서 시간·공간 규칙을 먼저 정해 두면 편해요';
    if (types.indexOf('형') >= 0) return '서류와 말에서 마찰이 생기기 쉬워서 중요한 약속은 글로 남기는 게 좋아요';
    if (types.indexOf('파') >= 0 || types.indexOf('해') >= 0) return '약속이 어긋나거나 서운함이 쌓이기 쉬워서 그날그날 확인하는 습관이 좋아요';
    var haps = ['육합', '삼합', '반합', '방합', '가합'];
    for (var i = 0; i < types.length; i++) if (haps.indexOf(types[i]) >= 0) return '서로 끌어당겨 묶이는 자리라 같이 지낼수록 리듬이 맞아요';
    if (types.indexOf('비화') >= 0) return '서로 닮은 결이라 편하게 지낼 수 있고 같은 약점은 같이 조심하면 좋아요';
    return '크게 부딪히는 지점은 적어서 편하게 지낼 수 있어요';
  }

  /* ================================================================
   * 3) 화면 주입 — 섹션 HTML · 용어 알약 · 쉬운 말만 보기 · 읽어 주기
   * ================================================================ */
  var lastNy = null, lastCompat = null, lastCompatCtx = null;
  var storyFacts = null, storyFactsLabel = '';

  function canSpeak() {
    return !!(global.speechSynthesis && global.SpeechSynthesisUtterance);
  }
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
    var kind = btn.getAttribute('data-v34-kind') || '';
    var st = kind === 'compat' ? lastCompat : lastNy;
    if (!st) return false;
    var text = st.title + '. ' + st.paragraphs.map(function (p) { return p.text; }).join(' ');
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

  function sectionHTML(st) {
    var paras = st.paragraphs.map(function (p) {
      return '<p class="v32-p p' + p.no + '" data-p="' + p.no + '">' + p.html + '</p>';
    }).join('');
    var why = '<details class="v32-story-why v34-why" id="' + esc(st.id) + 'Why"><summary>이 이야기는 무엇으로 나왔나요?<span>계산 근거 ▾</span></summary><ul>' +
      st.why.map(function (w) { return '<li>' + esc(w) + '</li>'; }).join('') + '</ul></details>';
    var tools = '<div class="v32-tools v34-tools">' +
      (canSpeak() ? '<button type="button" class="v32-tool-btn v34-speak" data-v34-action="speak" data-v34-kind="' + esc(st.kind) + '" aria-pressed="false">읽어 주기</button>' : '') +
      '<button type="button" class="v32-tool-btn" data-v34-action="dict">쉬운 용어 사전</button>' +
      '</div>';
    return '<div class="v32-story-head"><h2 id="' + esc(st.id) + 'Title">' + esc(st.title) + '</h2>' +
      '<span class="v32-story-meta">' + esc(st.meta) + '</span></div>' +
      '<p class="v32-story-lead">' + esc(st.lead) + '</p>' +
      '<div class="v34-body" id="' + esc(st.id) + 'Body">' + paras + '</div>' + why + tools;
  }

  function enhanceNewYear(body, result, analysis, data) {
    if (!body || !result) return null;
    stopSpeak();
    var st = null;
    try { st = buildNewYear(result, analysis, data); } catch (e) { st = null; }
    if (!st) return null;
    lastNy = st;
    storyFacts = st.facts || null;
    storyFactsLabel = '';
    var old = document.getElementById('v34NYStory');
    if (old && old.parentNode) old.parentNode.removeChild(old);
    var sec = document.createElement('section');
    sec.className = 'v32-story v34-story v34-ny';
    sec.id = 'v34NYStory';
    sec.setAttribute('data-v34-kind', 'newyear');
    sec.setAttribute('aria-labelledby', 'v34NYTitle');
    sec.innerHTML = sectionHTML(st);
    body.insertBefore(sec, body.firstChild);
    if (V32 && V32.refreshEasy) { try { V32.refreshEasy(); } catch (e) { } }
    return st;
  }

  function renderCompatStory(body) {
    var ctx = lastCompatCtx;
    if (!body || !ctx) return null;
    var st = null;
    try { st = buildCompat(ctx.res, ctx.typeKey, ctx.fa, ctx.fb); } catch (e) { st = null; }
    if (!st) return null;
    lastCompat = st;
    storyFacts = ctx.fa || null;
    storyFactsLabel = (ctx.res && ctx.res.a && ctx.res.a.name ? ctx.res.a.name + ' 님' : 'A') + ' 사주에서는';
    var sec = document.getElementById('v34CompatStory');
    if (!sec) {
      sec = document.createElement('section');
      sec.className = 'v32-story v34-story v34-compat';
      sec.id = 'v34CompatStory';
      sec.setAttribute('data-v34-kind', 'compat');
      sec.setAttribute('aria-labelledby', 'v34CompatTitle');
      var anchor = document.getElementById('compatTypeCard');
      if (anchor && anchor.parentNode === body) anchor.parentNode.insertBefore(sec, anchor.nextSibling);
      else body.insertBefore(sec, body.firstChild);
    }
    sec.innerHTML = sectionHTML(st);
    if (V32 && V32.refreshEasy) { try { V32.refreshEasy(); } catch (e) { } }
    return st;
  }

  function enhanceCompat(body, res) {
    if (!body || !res || !res.ok) return null;
    stopSpeak();
    var chip = body.querySelector('#rtChips .rt-chip.is-on');
    var E = compatEngine();
    var typeKey = chip ? chip.getAttribute('data-type') : (E && E.DEFAULT_TYPE) || 'couple';
    lastCompatCtx = {
      res: res, typeKey: typeKey,
      fa: personFacts(res.inputs && res.inputs.a),
      fb: personFacts(res.inputs && res.inputs.b)
    };
    return renderCompatStory(body);
  }

  function onCompatType(typeKey) {
    if (!lastCompatCtx) return null;
    lastCompatCtx.typeKey = typeKey;
    stopSpeak();
    return renderCompatStory(document.getElementById('compatBody'));
  }

  function onViewChange(viewName) {
    stopSpeak();
  }

  /* ---------- 이벤트(문서 위임) ---------- */
  var delegated = false;
  function bindDelegates() {
    if (delegated || typeof document === 'undefined') return;
    delegated = true;
    document.addEventListener('click', function (ev) {
      var tgt = ev.target;
      if (!tgt || !tgt.closest) return;
      var term = tgt.closest('.v34-story .v32-term');
      if (term) {
        ev.preventDefault();
        var key = term.getAttribute('data-term');
        if (key && V32 && V32.openTerm) V32.openTerm(key, storyFacts, storyFactsLabel);
        return;
      }
      var act = tgt.closest('.v34-story [data-v34-action]');
      if (act) {
        var a = act.getAttribute('data-v34-action');
        if (a === 'speak') { ev.preventDefault(); toggleSpeak(act); }
        else if (a === 'dict') { ev.preventDefault(); if (V32 && V32.openDict) V32.openDict(); }
      }
    }, false);
  }

  function init() {
    if (typeof document === 'undefined') return;
    bindDelegates();
  }

  NH.SajuV34 = {
    VERSION: VERSION,
    buildNewYear: buildNewYear,
    newYearStory: function (r, a, ny) { return buildNewYear(r, a, ny); },
    buildCompat: buildCompat,
    compatStory: function (res, typeKey, fa, fb) { return buildCompat(res, typeKey, fa, fb); },
    personFacts: personFacts,
    enhanceNewYear: enhanceNewYear,
    enhanceCompat: enhanceCompat,
    onCompatType: onCompatType,
    onViewChange: onViewChange,
    canSpeak: canSpeak,
    stopSpeak: stopSpeak,
    toggleSpeak: toggleSpeak,
    sectionHTML: sectionHTML,
    _internal: {
      TYPE_CLOSE: TYPE_CLOSE, STEM_SENSE: STEM_SENSE, FIT_SENSE: FIT_SENSE, firstSentence: firstSentence,
      stripPeriod: stripPeriod, topKey: topKey, lowKey: lowKey
    }
  };

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
  }
})(typeof window !== 'undefined' ? window : globalThis);
