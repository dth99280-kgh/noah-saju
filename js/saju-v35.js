/* NOAH SAJU — v3.5 「주제별 리포트 21종 쉬운 풀이 확장」
 * ------------------------------------------------------------------
 *   NOAH.SajuV35
 *     VERSION      3.5.0
 *     NEW_TERMS    v3.3 사전(79개)에 더한 용어 3개(사전 82개) — 배우자성·시주·원국
 *     topicFacts   V33.factsFor + 일지·시지 자리(dayBranch·hourState) 확장값
 *     buildIntro   주제별 리포트 21종 각각의 첫머리 「이 리포트 한눈에」 3문장
 *     buildIntros  한 사람의 21개 리포트 도입 문구 한꺼번에
 *     enhanceTopics 리포트 카드 첫머리 주입 · 문단 용어 풀이 알약 · 쉬운 말만 보기 보완 · 읽어 주기
 *
 *  · 새 계산·새 점수·명리 규칙·기존 8문단 문장 수정은 없다. 이미 계산된 값(일간·강약·격국·용신·기신,
 *    십성·오행 비율, 일지·시주, 지금 대운, 2027 세운·좋은 달·조심할 달, TOPICS의 promise/learn/
 *    caution/actions)만 말랑 라이트 목소리 3문장으로 다시 엮는다.
 *  · 문단 용어는 기존 글자를 그대로 둔 채 v3.2/v3.3 용어 사전(82개)의 두 글자 이상 용어를
 *    <button class="v32-term">로 감싸고, 누르면 바텀시트(한 줄 뜻 → 생활 비유 → 이 사주에서는)가 열린다.
 */
(function (global) {
  'use strict';

  var NH = global.NOAH || (global.NOAH = {});
  var VERSION = '3.5.0';
  var V32 = NH.SajuV32 || null;
  var V33 = NH.SajuV33 || null;
  var V14 = NH.SajuV14 || null;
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
  function sentSplit(s) {
    s = String(s || '');
    var m = s.match(/^(.+?[.!?])\s*(.*)$/);
    if (m) return [m[1], m[2] || ''];
    return [s, ''];
  }
  function hasJong(word) {
    var s = String(word == null ? '' : word).replace(/[\u2019\u201d'"\s]+$/, '');
    if (!s) return false;
    var c = s.charCodeAt(s.length - 1);
    if (c < 0xAC00 || c > 0xD7A3) return false;
    return ((c - 0xAC00) % 28) !== 0;
  }
  function j(word, withJong, withoutJong) {
    return String(word == null ? '' : word) + (hasJong(word) ? withJong : withoutJong);
  }
  function particle(word, withJong, withoutJong) {
    return hasJong(word) ? withJong : withoutJong;
  }
  function ro(word) {
    var s = String(word == null ? '' : word);
    if (!s) return '';
    var c = s.charCodeAt(s.length - 1);
    if (c < 0xAC00 || c > 0xD7A3) return '로';
    var jong = (c - 0xAC00) % 28;
    return (jong === 0 || jong === 8) ? '로' : '으로';
  }

  var EL_KO = { 목: '나무', 화: '불', 토: '흙', 금: '쇠', 수: '물' };
  var EL_ADJ = {
    목: '새로 시작하고 키우는', 화: '드러내고 열기를 내는', 토: '붙잡고 쌓아 두는',
    금: '정확하게 잘라내는', 수: '흐르고 받아들이는'
  };
  var GROUP_SHORT = {
    비겁: '내 주관을 펴는 힘', 식상: '표현하고 만들어 내는 힘', 재성: '돈과 결과를 다루는 힘',
    관성: '규칙과 책임을 지키는 힘', 인성: '배우고 채우는 힘'
  };
  var STRENGTH_SHORT = { 태약: '많이 약한 편', 태왕: '매우 센 편', 신강: '조금 센 편', 신약: '조금 여린 편', 중화: '딱 중간' };
  var STRENGTH_KEYS = ['태약', '태왕', '신강', '신약', '중화'];
  var STAR_NAME = {
    spouse: { male: '재성', female: '관성' }, child: { male: '관성', female: '식상' },
    wealth: { male: '재성', female: '재성' }, officer: { male: '관성', female: '관성' },
    resource: { male: '인성', female: '인성' }, peer: { male: '비겁', female: '비겁' },
    parent: { male: '인성', female: '인성' }, body: { male: null, female: null }
  };
  var BRANCH_TRAIT = {
    목: '곧게 밀어붙이는 쪽', 화: '감정을 드러내는 쪽', 토: '버티고 쌓는 쪽',
    금: '선을 긋고 정리하는 쪽', 수: '받아들이고 흘려보내는 쪽'
  };

  /* ---------- v3.5: 사전에 더하는 용어 3개(79 → 82) ---------- */
  function starWordOf(f) {
    var female = (f && (f.gender === '여성' || f.gender === 'female'));
    return female ? '관성' : '재성';
  }
  function pctGroups(f, k) {
    var g = (f && f.groups) || {};
    return isFinite(Number(g[k])) ? pct1(g[k]) : '-';
  }
  var NEW_TERMS = [
    { key: '배우자성', ko: '배우자성', hanja: '配偶者星', cat: '십성',
      one: '짝이나 배우자 자리를 보는 별이에요 — 남자는 재성, 여자는 관성을 봐요.',
      life: '내 옆자리에 누가 오래 앉는지 보는 의자 같은 별이에요.',
      ctx: function (f) {
        var n = starWordOf(f);
        return '이 사주는 ' + (f.gender || '남성') + ' 기준으로 배우자성을 ' + n + '으로 봐요. 이 사주 ' + n + '은 ' + pctGroups(f, n) + '예요.';
      } },
    { key: '시주', ko: '시주', hanja: '時柱', cat: '구조',
      one: '태어난 시간의 두 글자예요 — 말년과 자녀 자리로 봐요.',
      life: '하루의 마지막 시간대처럼, 인생의 저녁 자리에 놓인 두 글자예요.',
      ctx: function (f) {
        if (f && f.hourPillar) return '이 사주 시주는 ' + f.hourPillar + '이고, 태어난 시간을 바탕으로 말년과 자녀 자리를 봐요.';
        return '이 사주는 태어난 시간을 몰라 시주 없이 년·월·일 세 기둥으로 봐요.';
      } },
    { key: '원국', ko: '원국', hanja: '原局', cat: '구조',
      one: '태어난 여덟 글자 그 자체를 이르는 말이에요.',
      life: '타고난 손바닥 무늬처럼, 바뀌지 않고 평생 남는 내 기본 도면이에요.',
      ctx: function (f) {
        var parts = [];
        if (f && f.yearPillar) parts.push('년주 ' + f.yearPillar);
        if (f && f.monthPillar) parts.push('월주 ' + f.monthPillar);
        if (f && f.dayPillar) parts.push('일주 ' + f.dayPillar);
        if (f && f.hourPillar) parts.push('시주 ' + f.hourPillar);
        return '이 사주 원국은 ' + (parts.length ? parts.join(' · ') : '태어난 여덟 글자') + '로, 대운·세운이 들어왔을 때의 바탕이에요.';
      } }
  ];
  if (V32 && V32.addTerms) {
    try { V32.addTerms(NEW_TERMS); } catch (e) { }
  }

  /* ---------- 사실 묶음(계산값) ---------- */
  function topicFacts(r, a, interp, tl, ny) {
    if (!ny && NH.SajuNewYear && r) { try { ny = NH.SajuNewYear.build(r, a); } catch (e) { ny = null; } }
    var f = {};
    if (V33 && V33.factsFor) { try { f = V33.factsFor(r, a, interp, tl, ny) || {}; } catch (e) { f = {}; } }
    if (V14 && V14._internal && V14._internal.facts) {
      try {
        var vf = V14._internal.facts(r, a) || {};
        if (!f.dayBranch) f.dayBranch = vf.dayBranch || '';
        if (!f.dayBranchEl) f.dayBranchEl = vf.dayBranchEl || '';
        if (!f.dayStage) f.dayStage = vf.dayStage || '';
        if (!f.hourState) f.hourState = vf.hourState || '';
      } catch (e) { }
    }
    if (!f.dayBranch && f.dayPillar) f.dayBranch = String(f.dayPillar).slice(1);
    return f;
  }

  function termKeyOfStrength(f) {
    var lab = String((f && f.strength) || '');
    for (var i = 0; i < STRENGTH_KEYS.length; i++) if (lab.indexOf(STRENGTH_KEYS[i]) >= 0) return STRENGTH_KEYS[i];
    return '';
  }
  function elKo(k) { return EL_KO[k] || k || ''; }
  function who(f) { return f.name ? f.name + ' 님' : '이 사주'; }
  function whoTopic(f) { return f.name ? f.name + ' 님은' : '이 사주는'; }
  function whoPos(f) { return f.name ? f.name + ' 님의' : '이 사주의'; }
  function whoTo(f) { return f.name ? f.name + ' 님에게' : '이 사주에게'; }
  function starOf(t, f) {
    var map = STAR_NAME[t.star] || {};
    var female = (f && (f.gender === '여성' || f.gender === 'female'));
    var name = map[female ? 'female' : 'male'] || null;
    var g = (f && f.groups) || {};
    return { name: name, pct: name && isFinite(Number(g[name])) ? num(g[name]) : 0 };
  }
  function verdictPlain(v) {
    var s = String(v || '');
    if (/부분\s*부합/.test(s)) return '조금 맞는 기운이 흐르는 해';
    if (/부합|좋|잘/.test(s)) return '잘 맞는 기운이 흐르는 해';
    if (/혼재/.test(s)) return '좋은 기운과 부담이 섞여 흐르는 해';
    if (/중립/.test(s)) return '평소와 비슷한 흐름이 이어지는 해';
    if (/어긋|버거/.test(s)) return '조금 버거운 기운이 흐르는 해';
    if (/견제/.test(s)) return '힘이 새는 기운이 흐르는 해';
    return '흐름을 보며 속도를 정하면 좋은 해';
  }
  function verdictPhrase(v) {
    var s = String(v || '');
    if (/부합|좋|잘/.test(s)) return '잘 맞는 기운이 들어와 미뤄 둔 일을 꺼내기 좋아요';
    if (/견제/.test(s)) return '힘이 새는 기운이 들어와 지킬 것부터 챙기는 게 좋아요';
    if (/혼재/.test(s)) return '좋은 기운과 부담이 섞여 들어와 하나를 고르면 편해요';
    if (/어긋|버거/.test(s)) return '조금 버거운 기운이 들어와 하던 일을 정리하는 쪽이 편해요';
    return '흐름을 보며 내 속도를 정하면 좋아요';
  }

  function buildCtx(t, f, idx) {
    var g = f.groups || {}, el = f.elements || {};
    var se = f.strongEl || '', we = f.weakEl || '', sg = f.strongGroup || '', wg = f.weakGroup || '';
    var skey = termKeyOfStrength(f);
    var star = starOf(t, f);
    var dayPillar = f.dayPillar || '';
    var dayBranch = f.dayBranch || (dayPillar ? dayPillar.slice(1) : '');
    var dayBranchEl = f.dayBranchEl || '';
    var d = (f.daeun && typeof f.daeun === 'object') ? f.daeun : null;
    var sn = (f.seun && typeof f.seun === 'object') ? f.seun : null;
    var ny = f.ny || null;
    var good = (ny && ny.goodMonths) ? ny.goodMonths : [];
    var bad = (ny && ny.badMonths) ? ny.badMonths : [];
    var snFit = sn ? ((sn.fit && typeof sn.fit === 'object') ? (sn.fit.verdict || '') : (sn.fit || '')) : '';
    var dfit = d ? ((d.fit && typeof d.fit === 'object') ? (d.fit.verdict || '') : (d.fit || '')) : '';
    var dTheme = d ? (typeof d.theme === 'string' ? d.theme : ((d.theme && (d.theme.title || d.theme.text)) || '')) : '';
    var c1 = sentSplit(t.caution)[0].replace(/[.!?]\s*$/, '');
    var pShort = '';
    if (ny && ny.points) {
      ny.points.forEach(function (p) { if (!pShort && p.key === t.nyPoint) pShort = p.short || ''; });
    }
    return {
      t: t, f: f, idx: idx || 0,
      W: who(f), WT: whoTopic(f), WP: whoPos(f), WO: whoTo(f),
      dayKo: f.dayKo || '', dayEl: f.dayEl || '',
      day: f.dayKo ? f.dayKo + '(' + (f.dayEl || '') + ')' : '일간',
      month: (f.monthKo || '태어난 달') + '월(' + (String(f.season || '').split('(')[0].trim() || '계절') + ')',
      skey: skey,
      thrWord: skey ? STRENGTH_SHORT[skey] : (f.strength || '고른 편'),
      thrTerm: skey ? T(skey) : (f.strength || '고른 편'),
      score: num(f.strengthScore),
      gy: f.gyeok || '기본 틀',
      eok: elKo(f.eokbu) || '-', eokEl: f.eokbu || '',
      johu: elKo(f.johu) || '', gi: elKo(f.gi) || '뚜렷하지 않은 기운',
      sg: sg, wg: wg, sgPct: pct1(g[sg] || 0), wgPct: pct1(g[wg] || 0),
      se: se, we: we, sePct: pct1(el[se] || 0), wePct: pct1(el[we] || 0),
      g: g, el: el,
      gPct: function (k) { return pct1(g[k] || 0); },
      ePct: function (k) { return pct1(el[k] || 0); },
      starName: star.name || '', starPct: star.pct, starTxt: star.name ? star.pct + '%' : '',
      dayPillar: dayPillar, dayBranch: dayBranch, dayBranchEl: dayBranchEl,
      branchTrait: BRANCH_TRAIT[dayBranchEl] || '제 방식대로 하는 쪽',
      hourPillar: f.hourPillar || '',
      monthPillar: f.monthPillar || '', yearPillar: f.yearPillar || '',
      seunKo: sn ? (sn.ko || '정미') : '정미',
      stemGod: sn ? (sn.stemGod || '세운') : '세운',
      branchGod: sn ? (sn.branchGod || '세운') : '세운',
      verdict: snFit,
      verdictPlain: verdictPlain(snFit),
      themeTitle: sn ? (sn.themeTitle || (sn.theme && sn.theme.title) || '') : '',
      daeunKo: d ? (d.ko || '') : '', daeunAge: d ? (d.ageRange || '') : '', daeunTheme: dTheme,
      daeunFit: dfit,
      good0: good[0] ? good[0].label : '좋은 달', good1: good[1] ? good[1].label : '',
      bad0: bad[0] ? bad[0].label : '조심할 달', bad1: bad[1] ? bad[1].label : '',
      goodAll: good.length ? good.map(function (m) { return m.label; }).join('·') : '좋은 달',
      badAll: bad.length ? bad.map(function (m) { return m.label; }).join('·') : '조심할 달',
      pShort: pShort,
      learn0: (t.learn && t.learn[0]) || '', learn1: (t.learn && t.learn[1]) || '', learn2: (t.learn && t.learn[2]) || '',
      action0: (t.actions && t.actions[0]) || '', action1: (t.actions && t.actions[1]) || '', action2: (t.actions && t.actions[2]) || '',
      caution1: c1,
      cautionFull: t.caution || '',
      titleShort: String(t.title || '').split(' — ')[0],
      promiseEasy: String(t.promise || '').replace(/\s*봅니다[.]?\s*$/, ' 보는 곳이에요').replace(/[.]\s*$/, '')
    };
  }

  /* ---------- 리포트별 두 번째 문장(그 주제의 핵심 계산값) ---------- */
  var TOPIC_S2 = {
    'love-main': function (c) {
      return '가장 두터운 ' + c.se + ' 기운(' + c.sePct + ')이 ' + (EL_ADJ[c.se] || '자기 결을 살리는') + ' 쪽으로 먼저 움직이고, ' +
        c.we + ' 기운(' + c.wePct + ')이 얇아 그 반대 결을 가진 사람에게 마음이 끌려요 — 배우자성 ' + T(c.starName) + ' ' + c.starPct + '%도 함께 봐요.';
    },
    'reunion': function (c) {
      return '재회의 문은 일지 ' + c.dayPillar + '와 배우자성 ' + T(c.starName) + ' ' + c.starPct + '%가 잡고 있어요 — 일지 ' + c.dayBranch + ' 기운은 ' + c.branchTrait + '이라서, 2027 ' + T('세운') + '은 천간 ' + c.stemGod + '·지지 ' + j(c.branchGod, '이', '가') + ' 들어와 ' + c.verdictPlain + '예요.';
    },
    'crush': function (c) {
      return '감정은 ' + c.se + ' 기운(' + c.sePct + ')을 따라 ' + (EL_ADJ[c.se] || '자기 결을 살리는') + ' 쪽으로 굳고, 말을 꺼내는 힘은 ' + c.we + ' 기운(' + c.wePct + ')이 얇아 결심이 늦게 서요 — 2027 ' + T('세운') + '은 ' + c.verdictPlain + '이고, 배우자성 ' + T(c.starName) + ' ' + c.starPct + '%가 마음의 문턱이에요.';
    },
    'routine': function (c) {
      return '익숙해지면 지루해지는 지점은 가장 센 ' + c.se + ' 기운(' + c.sePct + ')이 ' + (EL_ADJ[c.se] || '자기 결을 살리는') + ' 쪽으로 몰려 있어서예요 — 배우자성 ' + T(c.starName) + ' ' + c.starPct + '%와 지금 ' + (c.daeunAge ? c.daeunAge + ' ' : '') + T('대운') + (c.daeunTheme ? ' ‘' + c.daeunTheme + '’' : '') + ' 흐름을 함께 봐요.';
    },
    'marriage': function (c) {
      return '배우자 자리인 일지 ' + j(c.dayPillar, '은', '는') + ' ' + (elKo(c.dayBranchEl) || '한 가지') + ' 기운이라, 가까운 사이에서 ' + c.branchTrait.replace(/쪽$/, '결') + '이 그대로 보여요 — 배우자성 ' + T(c.starName) + ' ' + c.starPct + '%, 2027 ' + T('세운') + '은 ' + c.verdictPlain + '예요.';
    },
  'money': function (c) {
      var trait = Number(c.g['재성'] || 0) >= Number(c.g['비겁'] || 0)
        ? '들어오는 돈을 재는 눈은 있지만 쓸 때도 기준이 분명한 편이에요'
        : '벌어도 새는 곳이 생기기 쉬워 나가는 돈을 먼저 잡아야 해요';
      return '재성 ' + c.gPct('재성') + '와 비겁 ' + j(c.gPct('비겁'), '을', '를') + ' 견주면 ' + (Number(c.g['재성'] || 0) >= Number(c.g['비겁'] || 0) ? '재성' : '비겁') + ' 쪽이 커서 ' + trait + ' — ' + T('용신') + ' ' + c.eok + ' 기운과 ' + T('기신') + ' ' + c.gi + ' 기운을 함께 봐요.';
    },
  'job': function (c) {
      var trait = Number(c.g['관성'] || 0) >= Number(c.g['인성'] || 0)
        ? '맡은 역할을 끝까지 지키는 쪽이라 기준이 분명한 자리에서 오래 가요'
        : '배우고 정리하는 쪽이 강해 혼자 파고드는 일에서 힘을 내요';
      return '일은 관성 ' + c.gPct('관성') + '와 인성 ' + c.gPct('인성') + '의 균형으로 봐요 — ' + c.WT + ' ' + trait + ' — 2027 ' + T('세운') + '은 천간 ' + c.stemGod + '·지지 ' + c.branchGod + (hasJong(c.branchGod) ? '이라' : '라') + ' 역할이 바뀌는 신호예요.';
    },
    'career': function (c) {
      return '이직 운은 관성 ' + c.gPct('관성') + '·인성 ' + c.gPct('인성') + '의 움직임으로 보고, 2027 ' + T('세운') + ' ' + c.stemGod + '·' + j(c.branchGod, '이', '가') + ' ' + c.verdictPlain + '라 역할이 바뀌는 신호예요 — 지금 ' + T('대운') + (c.daeunTheme ? '은 ‘' + c.daeunTheme + '’ 흐름' : ' 흐름') + '이에요.';
    },
    'business': function (c) {
      var trait = Number(c.g['비겁'] || 0) >= Number(c.g['재성'] || 0)
        ? '내 힘으로 밀어붙이는 쪽이라 혼자 하는 일이 편해요'
        : '숫자와 실속을 보는 쪽이라 같이 하는 일에서 돈 관리가 편해요';
      return '사업은 비겁 ' + c.gPct('비겁') + '와 재성 ' + c.gPct('재성') + '의 배분으로 봐요 — ' + trait + ', 지금 ' + T('대운') + (c.daeunTheme ? ' ‘' + c.daeunTheme + '’ 흐름' : ' 흐름') + '과 2027 ' + T('세운') + ' ' + c.stemGod + '·' + j(c.branchGod, '을', '를') + ' 함께 봐요.';
    },
  'sidejob': function (c) {
      var trait = Number(c.g['식상'] || 0) >= 20
        ? '만들어 내는 힘이 있어 기술·콘텐츠 쪽 부업이 잘 붙어요'
        : '식상이 크지 않아 새로 배우기보다 익힌 것을 파는 쪽이 편해요';
      return '부업은 식상 ' + j(c.gPct('식상'), '이', '가') + ' 재성 ' + c.gPct('재성') + ro(c.gPct('재성')) + ' 이어지는지로 봐요 — ' + trait + ' — 가장 센 ' + c.se + ' 기운(' + c.sePct + ')을 살리는 기술이 돈으로 이어지기 쉬워요.';
    },
  'cut': function (c) {
      var trait = Number(c.g['비겁'] || 0) >= Number(c.g['식상'] || 0)
        ? '관계에서 내 기준이 먼저 서고 말보다 행동으로 정리하는 편이에요'
        : '표현이 먼저 나와 말로 상처를 주고 나서 후회하는 일이 생겨요';
      return '관계는 비겁 ' + c.gPct('비겁') + '와 식상 ' + c.gPct('식상') + ro(c.gPct('식상')) + ' 봐요 — ' + trait + ' — ' + c.WT + ' 가장 센 ' + T(c.sg) + ' ' + c.sgPct + ' 기운이 사람을 고르는 기준에도 묻어나요.';
    },
  'friend': function (c) {
      return '사람은 일지 ' + c.dayBranch + '(' + (elKo(c.dayBranchEl) || '한 가지') + ')와 비겁 ' + c.gPct('비겁') + ro(c.gPct('비겁')) + ' 이어져요 — 가까워질수록 ' + c.branchTrait + '이 두드러지고, 2027 ' + T('세운') + ' ' + c.stemGod + '·' + j(c.branchGod, '이', '가') + ' ' + c.verdictPlain + '예요.';
    },
  'boss': function (c) {
      var trait = Number(c.g['관성'] || 0) >= 20
        ? '윗사람의 기준에 민감해 부당하다고 느끼면 바로 티가 나요'
        : '관성이 크지 않아 간섭을 싫어하고 지시가 애매하면 스스로 정해 버려요';
      return '상사·부하는 관성 ' + c.gPct('관성') + ro(c.gPct('관성')) + ' 봐요 — ' + trait + ', 가장 센 ' + c.se + ' 기운(' + c.sePct + ')과 가장 약한 ' + c.we + ' 기운(' + c.wePct + ')의 차이만큼 윗사람과 맞부딪히는 지점이 달라요.';
    },
  'fate': function (c) {
      return '인연은 일지 ' + c.dayBranch + '와 2027 ' + T('세운') + ' ' + c.seunKo + '년의 합·충으로 봐요 — 천간 ' + c.stemGod + '·지지 ' + j(c.branchGod, '이', '가') + ' ' + c.verdictPlain + '고, 식상 ' + c.gPct('식상') + '·비겁 ' + j(c.gPct('비겁'), '이', '가') + ' 사람을 받아들이는 문턱이에요.';
    },
  'child': function (c) {
      var hourTxt = (c.hourPillar && !c.f.unknownTime) ? T('시주') + ' ' + j(c.hourPillar, '이', '가') + ' 있어요' : '태어난 시간을 몰라 ' + T('시주') + ' 없이 봐요';
      return '자녀 자리는 ' + T(c.starName) + ' ' + c.starPct + '%로 봐요 — ' + hourTxt + ', 2027 ' + T('세운') + '은 천간 ' + c.stemGod + '·지지 ' + j(c.branchGod, '이', '가') + ' 들어와 ' + c.verdictPlain + '예요.';
    },
    'edu': function (c) {
      var trait = Number(c.g['인성'] || 0) >= Number(c.g['식상'] || 0)
        ? '배운 것을 정리해 가르치는 쪽이라 설명이 길어지기 쉬워요'
        : '직접 해 보게 하는 쪽이라 아이가 틀리는 걸 기다리지 못해요';
      return '교육은 인성 ' + c.gPct('인성') + '·식상 ' + c.gPct('식상') + '의 균형으로 봐요 — ' + trait + ' — 가장 센 ' + c.se + ' 기운(' + c.sePct + ')을 살려 아이와 이야기하는 시점이 좋아요.';
    },
  'parent': function (c) {
      var trait = Number(c.g['인성'] || 0) >= 20
        ? '가족의 기대를 먼저 읽어 참다가 한 번에 터지는 편이에요'
        : '가족과 거리를 두고 스스로 서는 쪽이라 연락이 뜸해도 크게 불편하지 않아요';
      return '부모·가족은 인성 ' + c.gPct('인성') + ro(c.gPct('인성')) + ' 봐요 — ' + trait + ', 2027 ' + T('세운') + '은 ' + c.verdictPlain + '라 지지 ' + c.branchGod + ' 쪽에 가족과 풀어 볼 말이 담겨 있어요.';
    },
  'exam': function (c) {
      var trait = Number(c.g['인성'] || 0) >= Number(c.g['식상'] || 0)
        ? '혼자 정리하고 반복하는 공부가 잘 맞아요'
        : '문제를 풀고 설명하면서 익히는 쪽이 잘 맞아요';
      return '공부는 인성 ' + c.gPct('인성') + '·식상 ' + c.gPct('식상') + ro(c.gPct('식상')) + ' 봐요 — ' + trait + ' — 가장 센 ' + c.se + ' 기운(' + c.sePct + ')을 어떻게 살리느냐가 공부의 속도를 정해요.';
    },
    'move': function (c) {
      var trait = Number(c.g['비겁'] || 0) >= 20
        ? '내 자리를 직접 만드는 쪽이라 이사도 스스로 결정해야 편해요'
        : '주변 조건에 맞춰 움직이는 쪽이라 집을 고를 때 사람과 동선이 중요해요';
      return '이사는 일지 ' + c.dayBranch + '와 2027 ' + T('세운') + ' ' + c.seunKo + '년의 충·합으로 봐요 — 천간 ' + c.stemGod + '·지지 ' + j(c.branchGod, '이', '가') + ' ' + c.verdictPlain + '고, ' + c.WT + ' ' + trait + '.';
    },
    'health': function (c) {
      var trait = Number(c.g['재성'] || 0) >= 25
        ? '현실 일에 몸을 많이 쓰는 구조라 쉬는 시간을 일정에 넣어야 해요'
        : '생각이 많은 구조라 몸을 먼저 움직여야 머리가 풀려요';
      return '몸은 가장 센 ' + c.se + ' 기운(' + c.sePct + ')과 가장 약한 ' + c.we + ' 기운(' + c.wePct + ')의 차이로 봐요 — ' + trait + ', 2027 ' + T('세운') + '은 ' + c.verdictPlain + '라 ' + c.goodAll + '에 몸을 움직이는 습관을 붙이면 좋아요.';
    },
    'year2027': function (c) {
      return '2027 정미년은 천간 ' + c.stemGod + '·지지 ' + j(c.branchGod, '이', '가') + ' 들어와 ' + c.verdictPlain + '고, 좋은 달은 ' + c.goodAll + '·조심할 달은 ' + c.badAll + '이에요 — ' + T('대운') + (c.daeunTheme ? ' ‘' + c.daeunTheme + '’ 흐름' : ' 흐름') + ' 위에서 한 해의 순서를 정해요.';
    }
  };

  /* ---------- 세 번째 문장(조심할 것 + 2027 달 + 실천 하나) ---------- */
  var S3_TRAIL = {
    love: '마음이 급해지기 쉬운 달이라 한 박자 쉬어 가세요.',
    work: '결정을 미루는 게 나은 달이에요.',
    relation: '말을 아끼는 게 좋아요.',
    family: '서운한 말을 오래 끌지 마세요.',
    timing: '새 일을 벌이기보다 정리하는 달로 쓰세요.'
  };

  function s1Of(c) {
    return '‘' + c.titleShort + '’ 리포트는 ' + c.promiseEasy + ' — ' + c.WT + ' ' + T('일간') + ' ' + c.day + '·' + T('격국') + ' ' + c.gy +
      '·힘 ' + c.thrTerm + ' ' + c.score + '점·' + T('용신') + ' ' + c.eok + ' 기운을 바탕으로 ‘' + c.learn0 + '’' + particle(c.learn0, '을', '를') + ' 짚어요.';
  }
  function s2Of(c) {
    var fn = TOPIC_S2[c.t.key];
    return fn ? fn(c) : '';
  }
  function s3Of(c) {
    var tail = S3_TRAIL[c.t.group] || S3_TRAIL.timing;
    return '다만 ‘' + c.caution1 + '’ — 이 말은 기억하고, 2027 정미년 ' + c.good0 + '에 ‘' + c.action0 + '’부터 해 보고 ' + j(c.bad0, '은', '는') + ' ' + tail;
  }

  function introTexts(t, f, idx) {
    var c = buildCtx(t, f, idx);
    var out = [s1Of(c), s2Of(c), s3Of(c)];
    return out.map(function (s) { return String(s || '').replace(/\s+/g, ' ').trim(); });
  }

  function buildIntro(t, f, idx) {
    if (!t) return null;
    var texts = introTexts(t, f, idx || 0);
    var plain = texts.map(stripMarkers).join(' ');
    return {
      key: t.key, group: t.group, title: t.title, short: String(t.title || '').split(' — ')[0],
      no: (idx || 0) + 1,
      tone: ((idx || 0) % 6) + 1,
      text: plain,
      html: texts.map(renderMarkers).join(' '),
      sentences: plain.split(/(?<=[.!?])\s+/).filter(Boolean)
    };
  }

  function buildIntros(f) {
    var topics = (V14 && V14.TOPICS) ? V14.TOPICS : [];
    var out = [];
    for (var i = 0; i < topics.length; i++) {
      out.push(buildIntro(topics[i], f, i));
    }
    return out;
  }

  /* ================================================================
   * 화면 주입 — 「이 리포트 한눈에」 · 용어 알약 · 쉬운 말만 보기 · 읽어 주기
   * ================================================================ */
  var lastIntro = null, lastFacts = null, lastLabel = '';
  var busy = false;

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
    if (!lastIntro) return false;
    var text = lastIntro.text;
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

  function introHTML(it) {
    var speak = canSpeak()
      ? '<button type="button" class="v35-tool-btn v35-speak" data-v35-action="speak" aria-pressed="false" aria-label="이 리포트 한눈에 읽어 주기">읽어 주기</button>'
      : '';
    return '<aside class="v33-intro v35-intro v33-tone-' + it.tone + '" id="v35Intro" data-v35-topic="' + esc(it.key) + '" aria-label="이 리포트 한눈에 · ' + esc(it.short) + '">' +
      '<div class="v33-intro-head"><span class="v33-intro-kicker"><i aria-hidden="true"></i>이 리포트 한눈에</span></div>' +
      '<p class="v33-intro-text">' + it.html + '</p>' +
      '<div class="v35-tools">' +
      '<button type="button" class="v35-easy-toggle" data-v35-action="easy" aria-pressed="false"><span>쉬운 말만 보기</span><span class="v32-sw" aria-hidden="true"></span></button>' +
      '<button type="button" class="v35-tool-btn" data-v35-action="dict">쉬운 용어 사전</button>' +
      speak +
      '</div></aside>';
  }

  /* ---------- 쉬운 말만 보기: 리포트 문단의 한자·%·점수·근거 접기 ---------- */
  var REPORT_TOKEN = new RegExp([
    '\\(\\s*[가-힣]\\s+\\d+(?:\\.\\d+)?%\\s*\\)',                 /* (토 30.2%) */
    '\\(\\s*\\d+(?:\\.\\d+)?%?\\s*/\\s*\\d+\\s*\\)',               /* (57/100) */
    '\\(\\s*\\d+(?:\\.\\d+)?%\\s*\\)',                            /* (28.1%) */
    '\\(\\s*\\d+(?:\\.\\d+)?\\s*\\)',                             /* (8) (28.1) */
    '\\(\\s*[\\u4e00-\\u9fff]+\\s*\\)',                           /* (丁) (時柱) */
    '\\((?:목|화|토|금|수)·(?:음|양)\\)',                          /* (금·음) */
    '\\d+(?:\\.\\d+)?%(?:로|으로|이|가|은|는|을|를|의|도|만|쯤|나)?', /* 30.2%로 */
    '\\d+\\s*/\\s*\\d+',
    '[\\u4e00-\\u9fff]+'
  ].join('|'), 'g');
  var REPORT_SKIP = '.v35-intro, .v32-term, .ev-tags, .v14-basis, .v14-note, .v14-report-actions, button, script, style, textarea, option, input, select';

  function wrapReportTextNode(node) {
    var text = node.nodeValue || '';
    if (!text || !(/%|[0-9]/.test(text) || /[\u4e00-\u9fff]/.test(text))) return 0;
    if (!(/%|[\u4e00-\u9fff]|\(\s*\d|\(\s*[가-힣]\s+\d/.test(text))) return 0;
    REPORT_TOKEN.lastIndex = 0;
    var m, last = 0, frag = null;
    while ((m = REPORT_TOKEN.exec(text))) {
      if (!m[0]) { REPORT_TOKEN.lastIndex++; continue; }
      if (!frag) frag = [];
      if (m.index > last) frag.push(document.createTextNode(text.slice(last, m.index)));
      var sp = document.createElement('data');
      sp.className = 'v32-hide-easy v35-hide-token';
      sp.textContent = m[0];
      frag.push(sp);
      last = m.index + m[0].length;
    }
    if (!frag) return 0;
    if (last < text.length) frag.push(document.createTextNode(text.slice(last)));
    var parent = node.parentNode;
    if (!parent) return 0;
    var ref = node.nextSibling;
    parent.removeChild(node);
    frag.forEach(function (n) { parent.insertBefore(n, ref); });
    return 1;
  }

  function markReportEasy(view) {
    if (!view) return 0;
    $$('.ev-tags', view).forEach(function (n) { n.classList.add('v32-hide-easy'); });
    $$('.v14-basis', view).forEach(function (n) { n.classList.add('v32-hide-easy'); });
    var walker = document.createTreeWalker(view, NodeFilter.SHOW_TEXT, null);
    var nodes = [], t, n = 0;
    while ((t = walker.nextNode())) {
      if (!t.nodeValue) continue;
      var p = t.parentElement;
      if (!p || p.closest(REPORT_SKIP)) continue;
      nodes.push(t);
    }
    nodes.forEach(function (node) { try { n += wrapReportTextNode(node); } catch (e) { } });
    return n;
  }

  function syncEasyToggle(view) {
    var on = false;
    try { on = !!(V32 && V32.isEasyOnly && V32.isEasyOnly()); } catch (e) { on = false; }
    var scope = view || document;
    $$('.v35-easy-toggle', scope).forEach(function (b) { b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
  }

  /* ---------- 결과 화면 적용 ---------- */
  function enhanceTopics(body, rep, r, a, interp, tl) {
    if (!body || !rep) return null;
    stopSpeak();
    var view = null;
    try { view = body.querySelector ? (body.querySelector('#topicReport') || body) : body; } catch (e) { view = body; }
    if (!view) return null;
    $$('.v35-intro', view).forEach(function (n) { if (n.parentNode) n.parentNode.removeChild(n); });
    var topic = (V14 && V14.topicOf) ? V14.topicOf(rep.key) : null;
    if (!topic) return null;
    var topics = (V14 && V14.TOPICS) ? V14.TOPICS : [];
    var idx = 0;
    for (var i = 0; i < topics.length; i++) if (topics[i].key === topic.key) idx = i;
    var f = topicFacts(r, a, interp, tl, null);
    var it = buildIntro(topic, f, idx);
    if (!it) return null;
    lastIntro = it;
    lastFacts = f;
    lastLabel = f.name ? f.name + ' 님 사주에서는' : '이 사주에서는';

    var tmp = document.createElement('div');
    tmp.innerHTML = introHTML(it);
    var el = tmp.firstChild;
    var head = view.querySelector ? view.querySelector('.v14-report-head') : null;
    if (head && head.parentNode === view) view.insertBefore(el, head.nextSibling);
    else view.insertBefore(el, view.firstChild);

    busy = true;
    var stats = { terms: 0, tokens: 0 };
    try {
      $$('.ev-tags, .v14-basis, .v14-note, .v14-report-actions', view).forEach(function (n) { n.classList.add('v35-skip'); });
      if (V33 && V33.decorateTerms) stats.terms = V33.decorateTerms(view);
      stats.tokens = markReportEasy(view);
      syncEasyToggle(view);
      if (V32 && V32.refreshEasy) V32.refreshEasy();
    } catch (e) { }
    global.setTimeout(function () { busy = false; }, 0);
    return { intro: it, stats: stats, facts: f };
  }

  function refreshEasyOnView() { syncEasyToggle(document); }
  function onViewChange(viewName) {
    if (viewName !== 'topics') stopSpeak();
    else syncEasyToggle(document);
  }

  /* ---------- 이벤트(문서 위임) ---------- */
  var delegated = false;
  function bindDelegates() {
    if (delegated || typeof document === 'undefined') return;
    delegated = true;
    document.addEventListener('click', function (ev) {
      var tgt = ev.target;
      if (!tgt || !tgt.closest) return;
      var term = tgt.closest('.v14-report .v32-term');
      if (term) {
        ev.preventDefault();
        var key = term.getAttribute('data-term');
        if (key && V32 && V32.openTerm) V32.openTerm(key, lastFacts, lastLabel);
        return;
      }
      var act = tgt.closest('.v14-report [data-v35-action]');
      if (act) {
        var a = act.getAttribute('data-v35-action');
        if (a === 'easy') {
          ev.preventDefault();
          if (V32 && V32.setEasyOnly) { V32.setEasyOnly(!V32.isEasyOnly()); syncEasyToggle(document); }
        } else if (a === 'dict') {
          ev.preventDefault();
          if (V32 && V32.openDict) V32.openDict();
        } else if (a === 'speak') {
          ev.preventDefault();
          toggleSpeak(act);
        }
      }
    }, false);
  }

  function init() {
    if (typeof document === 'undefined') return;
    bindDelegates();
  }

  NH.SajuV35 = {
    VERSION: VERSION,
    NEW_TERMS: NEW_TERMS,
    topicFacts: topicFacts,
    buildIntro: buildIntro,
    buildIntros: buildIntros,
    introHTML: introHTML,
    enhanceTopics: enhanceTopics,
    markReportEasy: markReportEasy,
    syncEasyToggle: syncEasyToggle,
    refreshEasyOnView: refreshEasyOnView,
    onViewChange: onViewChange,
    canSpeak: canSpeak,
    toggleSpeak: toggleSpeak,
    stopSpeak: stopSpeak,
    _internal: {
      introTexts: introTexts, buildCtx: buildCtx, TOPIC_S2: TOPIC_S2,
      verdictPlain: verdictPlain, starOf: starOf
    }
  };

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
  }
})(typeof window !== 'undefined' ? window : globalThis);
