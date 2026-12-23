/* NOAH SAJU — v3.29 십이운성 12이름 용어 사전 · 표/칩/머리글 밑줄 탭 (표시층)
 * ------------------------------------------------------------------
 *   NOAH.SajuV329
 *     VERSION          3.29.0
 *     NEW_TERMS        십이운성 12이름(장생·목욕·관대·임관·제왕·쇠·병·사·묘·절·태·양) — 새 용어 12개
 *                      (v3.2·v3.3·v3.5 사전 82개 → 94개 · 기존 `건록`·`십이운성` 그대로 둠)
 *     apply()          표시층 정리를 지금 화면에 한 번에 적용한다(반복 호출해도 중복 없음).
 *     decorateStages() 사주팔자 카드의 십이운성 칸(`.pillar-col .stage`)과 「십이운성 · 십이신살」
 *                      표의 십이운성 칸에 v3.28 밑줄 탭(button.v328-tblterm)을 붙인다.
 *                      1글자 이름(쇠·병·사·묘·절·태·양)은 일반 낱말 규칙(2글자+)에 걸리지 않으므로
 *                      이 칸에서만 정확히 한 낱말일 때 감싼다(본문의 `병`·`사` 등 오탐 0).
 *     decorateChips()  사주팔자 칩의 `순행`·`역행`·`월령`을 같은 밑줄 탭으로 감싼다(사전 기존 항목 재사용).
 *     decorateHeads()  운세 표 머리글(`천간 십성`·`지지 십성`·`세운`·`월운`·`일진`·`입춘`·`절기`·`절입`)을 감싼다.
 *     syncEasy()       「쉬운 말만 보기」 켜짐/꺼짐 때 다시 적용.
 *     onViewChange()   화면을 옮기면 다시 적용(동적 렌더는 MutationObserver 가 따라간다).
 *
 * 원칙
 *  · 계산 엔진·점수·명리 규칙·원문 데이터·기존 문장은 건드리지 않는다 — 표시층(DOM)과 용어 사전만 바꾼다.
 *  · 누르면 기존 용어 풀이 시트(V32.openTerm)가 열린다 — v3.28 클릭 위임(button.v328-tblterm)을 그대로 쓴다.
 *  · 감춤은 v3.28 그대로 — 십이운성 칸은 「쉬운 말만 보기」와 무관하게 늘 밑줄 탭(단계 이름은 쉬운 말이 아니라 이름표).
 *  · 이미 감싼 곳(button · .v32-term · .v328-tblterm · .v32-hide-easy · .v32-sheet)은 다시 건드리지 않는다.
 */
(function (global) {
  'use strict';

  var NH = global.NOAH || (global.NOAH = {});
  var VERSION = '3.29.0';

  /* 십이운성 12단계 — 만세력 엔진(manseryeok.js STAGES)과 같은 순서·이름 */
  var STAGES = [
    ['장생', '長生', 1], ['목욕', '沐浴', 2], ['관대', '冠帶', 3], ['임관', '臨官', 4],
    ['제왕', '帝旺', 5], ['쇠', '衰', 6], ['병', '病', 7], ['사', '死', 8],
    ['묘', '墓', 9], ['절', '絶', 10], ['태', '胎', 11], ['양', '養', 12]
  ];
  var STAGE_ONE = {
    '장생': '일간의 기운이 갓 태어나 처음으로 힘을 얻는 1번째 단계예요.',
    '목욕': '태어난 기운을 씻기며 자라는 2번째 단계예요 — 아직 여려 흔들리기 쉬워요.',
    '관대': '관을 쓰고 어른 옷을 갖추는 3번째 단계예요 — 성장과 자신감의 때예요.',
    '임관': '벼슬자리에 올라 제 몫을 해내는 4번째 단계예요 — 건록과 같은 자리예요.',
    '제왕': '기운이 가장 왕성하게 치솟는 5번째 단계예요 — 절정의 힘이에요.',
    '쇠': '절정을 지나 기운이 한풀 가라앉는 6번째 단계예요.',
    '병': '기운이 약해져 안으로 쏠리는 7번째 단계예요 — 몸이 아니라 기의 세기예요.',
    '사': '겉으로 움직이던 기운이 멈추고 안으로 거두어지는 8번째 단계예요.',
    '묘': '거두어 갈무리하고 창고에 저장하는 9번째 단계예요.',
    '절': '이어지던 기운이 끊어지고 새 기운이 이어질 자리를 비우는 10번째 단계예요.',
    '태': '새 기운이 잉태되어 막 가능성이 깃드는 11번째 단계예요.',
    '양': '태 속에서 길러지며 세상에 나갈 준비를 하는 12번째 단계예요.'
  };
  var STAGE_LIFE = {
    '장생': '씨앗에서 막 싹이 트는 느낌이에요. 호기심이 많고 주변 도움을 받으며 순수하게 자라요.',
    '목욕': '갓난아이를 처음 목욕시키는 때예요. 감각이 예민하고 매력이 드러나지만 마음이 자주 흔들려요.',
    '관대': '성인식에서 정장을 처음 입어 보는 날 같아요. 의욕이 오르고 체면도 챙기게 돼요.',
    '임관': '첫 출근해서 내 자리를 받고 월급을 받기 시작하는 느낌이에요. 스스로 서는 힘이 생겨요.',
    '제왕': '한여름 대낮 해처럼 힘이 넘쳐요. 주도권을 잡기 쉽지만 고집이 세질 수 있어요.',
    '쇠': '오후 햇살처럼 한 줄기 덜 뜨거워진 느낌이에요. 경험으로 다스리고 신중하게 움직이는 힘이에요.',
    '병': '감기에 걸린 날처럼 생각이 많아지는 때예요. 쉬어 가며 살피는 섬세함이 생겨요.',
    '사': '하루 일을 접고 불을 끄는 저녁 같아요. 조용히 파고들어 연구하거나 마음을 가다듬는 힘이에요.',
    '묘': '수확한 곡식을 곳간에 넣어 두는 느낌이에요. 아끼고 모으고 깊이 간직하는 힘이에요.',
    '절': '밤이 가장 길고 새벽이 오기 직전의 정적이에요. 비우고 버리며 새로 시작할 틈을 만들어요.',
    '태': '땅속에 씨앗이 처음 앉는 순간이에요. 아직 모양은 없지만 호기심과 가능성이 싹터요.',
    '양': '어머니 품에서 몸을 갖춰 가는 때예요. 보호받으며 차근차근 준비하는 힘이에요.'
  };
  var STAGE_CTX_TAIL = {
    '장생': '새로 시작하는 자리로 읽어요.',
    '목욕': '감각이 열리고 마음이 흔들리기 쉬운 자리로 읽어요.',
    '관대': '의욕과 자신감이 자라는 자리로 읽어요.',
    '임관': '스스로 서서 제 몫을 해내는 자리로 읽어요.',
    '제왕': '기운이 가장 왕성한 절정의 자리로 읽어요.',
    '쇠': '경험으로 다스리며 신중해지는 자리로 읽어요.',
    '병': '쉬어 가며 안을 살피는 섬세한 자리로 읽어요.',
    '사': '조용히 안으로 거두어 깊이 파고드는 자리로 읽어요.',
    '묘': '모으고 간직하고 갈무리하는 자리로 읽어요.',
    '절': '비우고 새로 시작할 틈을 만드는 자리로 읽어요.',
    '태': '가능성이 막 깃드는 자리로 읽어요.',
    '양': '보호받으며 차근차근 준비하는 자리로 읽어요.'
  };

  /* ---------- 1) 십이운성 12이름 용어 사전 추가 (기존 82개 → 94개) ---------- */
  function buildTerms() {
    return STAGES.map(function (s) {
      var key = s[0], hanja = s[1], order = s[2];
      return {
        key: key, ko: key, hanja: hanja, cat: '구조',
        one: STAGE_ONE[key],
        life: STAGE_LIFE[key],
        ctx: function (f) {
          var day = (f && f.dayKo) ? f.dayKo : '일간';
          return '이 사주 일간 ' + day + ' 기준으로 지지마다 십이운성이 붙어요. ‘' + key + '’은 열두 단계 중 ' + order + '번째 — ' + STAGE_CTX_TAIL[key];
        }
      };
    });
  }
  var NEW_TERMS = buildTerms();

  if (NH.SajuV32 && typeof NH.SajuV32.addTerms === 'function') {
    try { NH.SajuV32.addTerms(NEW_TERMS); } catch (e) { }
  }

  /* ---------- 공통 ---------- */
  var STAGE_KEY = {};
  STAGES.forEach(function (s) { STAGE_KEY[s[0]] = s[0]; });
  /* 표에 `건록`으로 적힌 경우도 기존 사전 항목으로 연결한다 */
  STAGE_KEY['건록'] = '건록';

  var SKIP = '.v32-sheet, .v32-term, .v328-tblterm, .v32-hide-easy, script, style, noscript, textarea, option, input, select';
  var CHIP_KEYS = ['순행', '역행', '월령'];

  function closest(p, sel) { return (p && p.closest) ? p.closest(sel) : null; }

  function makeBtn(key, label, where) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'v328-tblterm v329-tap';
    b.setAttribute('data-term', key);
    b.setAttribute('data-v329', where);
    b.setAttribute('aria-label', key + ' 풀이 보기');
    b.textContent = label || key;
    return b;
  }

  /* ---------- 2) 십이운성 칸 — 정확히 단계 이름 하나일 때만 감싼다 ---------- */
  function wrapStageNode(node) {
    var text = node.nodeValue || '';
    var m = text.match(/^(\s*)([가-힣]{1,2})(\s*)$/);
    if (!m) return 0;
    var key = STAGE_KEY[m[2]];
    if (!key) return 0;
    var p = node.parentElement;
    if (!p || closest(p, SKIP)) return 0;
    var frag = document.createDocumentFragment();
    if (m[1]) frag.appendChild(document.createTextNode(m[1]));
    frag.appendChild(makeBtn(key, m[2], 'stage'));
    if (m[3]) frag.appendChild(document.createTextNode(m[3]));
    node.parentNode.replaceChild(frag, node);
    return 1;
  }

  function wrapHost(host) {
    if (!host) return 0;
    var walker = document.createTreeWalker(host, NodeFilter.SHOW_TEXT, null);
    var nodes = [], t;
    while ((t = walker.nextNode())) {
      if (!t.nodeValue || !t.nodeValue.trim()) continue;
      var p = t.parentElement;
      if (!p || closest(p, SKIP)) continue;
      nodes.push(t);
    }
    var n = 0;
    nodes.forEach(function (x) { try { n += wrapStageNode(x); } catch (e) { } });
    return n;
  }

  /* 「십이운성 · 십이신살」 표(원국 구조 탭) — 머리글에 '십이운성'이 있는 표의 본문 칸 */
  function isStageTable(tbl) {
    var ths = tbl.querySelectorAll('thead th');
    for (var i = 0; i < ths.length; i++) {
      if (String(ths[i].textContent || '').indexOf('십이운성') >= 0) return true;
    }
    return false;
  }

  function decorateStages() {
    if (typeof document === 'undefined') return 0;
    var n = 0;
    var hosts = document.querySelectorAll('#pillarCard .pillar-board .pillar-col .stage');
    Array.prototype.forEach.call(hosts, function (h) { n += wrapHost(h); });
    var tables = document.querySelectorAll('#panel-won table.data');
    Array.prototype.forEach.call(tables, function (t) {
      if (!isStageTable(t)) return;
      /* v3.3 이 먼저 감싼 두 글자 이름(제왕·목욕 등) 알약은 같은 밑줄 탭으로 바꿔 칸 안 모양을 하나로 맞춘다 */
      var pills = t.querySelectorAll('tbody button.v32-term');
      Array.prototype.forEach.call(pills, function (b) {
        var dk = b.getAttribute('data-term') || '';
        var lab = String(b.textContent || '').trim();
        var k = STAGE_KEY[dk] || STAGE_KEY[lab];
        if (!k) return;
        var nb = makeBtn(k, lab || k, 'stage');
        if (b.parentNode) { b.parentNode.replaceChild(nb, b); n++; }
      });
      var tds = t.querySelectorAll('tbody td');
      Array.prototype.forEach.call(tds, function (td) {
        /* 십이운성 칸은 3번째 칸(`구분 · 지지 · 십이운성 · 십이신살`) — 글자 노드가 단계 이름 하나일 때만 */
        var first = null;
        for (var c = td.firstChild; c; c = c.nextSibling) { if (c.nodeType === 3 && c.nodeValue && c.nodeValue.trim()) { first = c; break; } }
        if (!first) return;
        var v = first.nodeValue.trim();
        if (!STAGE_KEY[v]) return;
        try { n += wrapStageNode(first); } catch (e) { }
      });
    });
    return n;
  }

  /* ---------- 3) 사주팔자 칩 — 순행 · 역행 · 월령 (사전 기존 항목) ---------- */
  function wrapChipText(node) {
    var text = node.nodeValue || '';
    if (!text) return 0;
    var p = node.parentElement;
    if (!p || closest(p, SKIP)) return 0;
    var re = /(?<![가-힣0-9A-Za-z])(순행|역행|월령)(?=(?:[^가-힣]|$))/g;
    var m, last = 0, frag = null;
    while ((m = re.exec(text))) {
      if (!frag) frag = [];
      if (m.index > last) frag.push(document.createTextNode(text.slice(last, m.index)));
      frag.push(makeBtn(m[1], m[1], 'chip'));
      last = m.index + m[1].length;
    }
    if (!frag) return 0;
    if (last < text.length) frag.push(document.createTextNode(text.slice(last)));
    var ref = node.nextSibling;
    node.parentNode.removeChild(node);
    frag.forEach(function (x) { p.insertBefore(x, ref); });
    return 1;
  }

  function decorateChips() {
    if (typeof document === 'undefined') return 0;
    var n = 0;
    var chips = document.querySelectorAll('#pillarCard .chip-row .chip');
    Array.prototype.forEach.call(chips, function (chip) {
      var walker = document.createTreeWalker(chip, NodeFilter.SHOW_TEXT, null);
      var nodes = [], t;
      while ((t = walker.nextNode())) {
        if (!t.nodeValue) continue;
        var p = t.parentElement;
        if (!p || closest(p, SKIP)) continue;
        nodes.push(t);
      }
      nodes.forEach(function (x) { try { n += wrapChipText(x); } catch (e) { } });
    });
    return n;
  }

  /* ---------- 4) 운세 표 머리글 — 사전에 있는 낱말(십성·천간·지지·세운·월운·일진·입춘·절기·절입) ---------- */
  var headRe = null, headKeyMap = null;
  function escapeRe(s) { return String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
  function buildHeadRe() {
    if (headRe) return;
    var V32 = NH.SajuV32;
    var terms = (V32 && V32.TERMS) ? V32.TERMS : [];
    var keys = [], seen = {};
    terms.forEach(function (t) {
      if (!t || !t.key || t.key.length < 2) return;
      if (!/^[가-힣]+$/.test(t.key)) return;
      if (seen[t.key]) return;
      seen[t.key] = 1; keys.push(t.key);
    });
    keys.sort(function (a, b) { return b.length - a.length; });
    headKeyMap = {};
    keys.forEach(function (k) { headKeyMap[k] = k; });
    headRe = new RegExp('(?<![가-힣0-9A-Za-z])(' + keys.map(escapeRe).join('|') + ')(?=(?:[^가-힣]|$))', 'g');
  }

  function wrapHeadText(node) {
    var text = node.nodeValue || '';
    if (!text.trim()) return 0;
    var p = node.parentElement;
    if (!p || closest(p, SKIP)) return 0;
    buildHeadRe();
    headRe.lastIndex = 0;
    var m, last = 0, frag = null;
    while ((m = headRe.exec(text))) {
      var key = headKeyMap[m[1]];
      if (!key) continue;
      if (!frag) frag = [];
      if (m.index > last) frag.push(document.createTextNode(text.slice(last, m.index)));
      frag.push(makeBtn(key, m[1], 'head'));
      last = m.index + m[1].length;
    }
    if (!frag) return 0;
    if (last < text.length) frag.push(document.createTextNode(text.slice(last)));
    var ref = node.nextSibling;
    node.parentNode.removeChild(node);
    frag.forEach(function (x) { p.insertBefore(x, ref); });
    return 1;
  }

  function decorateHeads() {
    if (typeof document === 'undefined') return 0;
    var n = 0;
    var ths = document.querySelectorAll('#fortuneTable thead th');
    Array.prototype.forEach.call(ths, function (th) {
      var walker = document.createTreeWalker(th, NodeFilter.SHOW_TEXT, null);
      var nodes = [], t;
      while ((t = walker.nextNode())) {
        if (!t.nodeValue || !t.nodeValue.trim()) continue;
        var p = t.parentElement;
        if (!p || closest(p, SKIP)) continue;
        nodes.push(t);
      }
      nodes.forEach(function (x) { try { n += wrapHeadText(x); } catch (e) { } });
    });
    return n;
  }

  function apply() {
    var n = decorateStages();
    n += decorateChips();
    n += decorateHeads();
    return n;
  }

  /* ---------- 동적 렌더 따라가기 ---------- */
  var timer = null, observed = false;

  function schedule() {
    if (timer) return;
    timer = global.setTimeout(function () {
      timer = null;
      try { apply(); } catch (e) { /* 표시층 — 실패해도 앱은 계속 */ }
    }, 60);
  }

  function observe() {
    if (observed || typeof document === 'undefined' || !document.body || !global.MutationObserver) return;
    observed = true;
    var mo = new global.MutationObserver(function (muts) {
      for (var i = 0; i < muts.length; i++) {
        if (muts[i].addedNodes && muts[i].addedNodes.length) { schedule(); return; }
      }
    });
    try { mo.observe(document.body, { childList: true, subtree: true }); } catch (e) { observed = false; }
  }

  function syncEasy() {
    if (typeof document === 'undefined' || !document.body) return 0;
    observe();
    return apply();
  }

  function onViewChange() {
    if (typeof document === 'undefined' || !document.body) return 0;
    observe();
    var n = apply();
    schedule();
    return n;
  }

  function init() {
    if (typeof document === 'undefined' || !document.body) return;
    observe();
    try { apply(); } catch (e) { }
  }

  NH.SajuV329 = {
    VERSION: VERSION,
    NEW_TERMS: NEW_TERMS,
    STAGES: STAGES.map(function (s) { return s[0]; }),
    decorateStages: decorateStages,
    decorateChips: decorateChips,
    decorateHeads: decorateHeads,
    apply: apply,
    syncEasy: syncEasy,
    onViewChange: onViewChange
  };

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
  }
})(typeof window !== 'undefined' ? window : globalThis);
