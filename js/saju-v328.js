/* NOAH SAJU — v3.28 「쉬운 말만 보기」 리포트 부제 괄호·목차 알약·표 안 용어 밑줄 (표시층)
 * ------------------------------------------------------------------
 *   NOAH.SajuV328
 *     VERSION          3.28.0
 *     apply()          표시층 정리를 지금 화면에 한 번에 적용한다(반복 호출해도 중복 없음).
 *     hideParenPills() v3.27 이 놓친 「괄호 + 풀이 알약」 짝을 괄호째 감춘다.
 *                        예: 결혼 리포트 부제 `배우자 자리( [일지] )와` — v3.3 이 괄호 안 `일지`를
 *                        풀이 알약으로 먼저 감싸 글자 노드가 `(` · 알약 · `)` 로 갈라져
 *                        v3.27 의 글자 노드 규칙(`(일지)`)에 걸리지 않던 자리.
 *                        `(` · 알약 · `)` 에 같은 `.v32-hide-easy` 경로를 붙인다 —
 *                        켜면 `배우자 자리와` 로 보이고, 끄면 `배우자 자리(일지)와` 원문 그대로.
 *     decorateTables() 사주팔자 표(십성 이름·일간·`통근`)와 운세 표(td 의 십성 이름)에
 *                        밑줄만 있는 가벼운 용어 탭 `button.v328-tblterm` 을 붙인다.
 *                        v3.3 낱말 경계가 글자 끝(`정재`·`통근`)을 놓쳐 알약이 없던 자리.
 *                        44px 알약(`v32-term`)을 쓰면 좁은 표가 무너져(열 높이·줄 높이 증가)
 *                        표 구조를 지키는 밑줄형(글자는 같은 모양·누를 수 있는 영역만 넓힘)을 쓴다.
 *                        누르면 기존 용어 풀이 시트(V32.openTerm)가 열린다.
 *     syncEasy()       「쉬운 말만 보기」 켜짐/꺼짐 때 다시 적용.
 *     onViewChange()   화면을 옮기면 다시 적용(동적 렌더는 MutationObserver 가 따라간다).
 *     isEasyOn()       지금 「쉬운 말만 보기」 상태(검증용).
 *
 * 원칙
 *  · 계산 엔진·점수·명리 규칙·원문 데이터·기존 문장은 건드리지 않는다 — 표시층(DOM)만 바꾼다.
 *  · 감춤은 v3.2/v3.3/v3.27 과 같은 `.v32-hide-easy` 클래스(켜짐 CSS 가 display:none)만 쓴다.
 *  · 용어 사전은 V32.TERMS(82개) 그대로 — 새 뜻·새 문장 0.
 *  · 사전 용어가 아닌 말(십이운성 이름 대부분·`무근`·연도·한자)은 감싸지 않는다.
 *  · 이미 감싼 곳(.v32-term · button · .v328-tblterm · .v32-hide-easy)은 다시 건드리지 않는다.
 */
(function (global) {
  'use strict';

  var NH = global.NOAH || (global.NOAH = {});
  var VERSION = '3.28.0';

  /* 이 파일이 손대는 화면 — 14장 결과(#view-result)와 주제별 리포트(#topicReport) */
  var ROOT_SEL = '#view-result, #topicReport';
  /* 건드리지 않는 곳 — 용어 시트·이미 풀이 알약·이미 감춘 표기·근거 접기·입력칸·코드 */
  var SKIP = '.v32-sheet, .v32-term, .v32-hide-easy, .v32-story-why, script, style, noscript, textarea, option, input, select';

  /* 괄호째 감출 용어 — v3.27 PAREN_DROP 과 같은 낱말이 풀이 알약으로 갈라진 경우 */
  var DROP_KEYS = { '일지': 1, '토왕': 1 };

  /* 표 안 용어를 감쌀 곳 — 사주팔자 표(천간·지지 십성 이름 · 통근)와 운세 표(td 의 십성 이름) */
  var TABLE_SEL = '#pillarCard .pillar-board .god, #pillarCard .pillar-board .root-tag, #fortuneTable .table-wrap tbody td';
  var TABLE_SKIP = 'button, .v32-term, .v328-tblterm, .v32-hide-easy, .v32-sheet, script, style, noscript, textarea, option, input, select, small';

  /* ---------- 용어 사전 낱말 경계 (v3.27 buildTermRe 와 같은 규칙 · 글자 끝 포함) ---------- */
  var COMPOUND_TERM = { '조후용신': '용신', '억부용신': '용신', '통관용신': '용신' };
  var PART_RE = '(?:부터|까지|처럼|보다|이나|라도|이란|이라는|이다|이에요|입니다|이고|이며|이면|이라서|이지만|이므로|이라고|이라도|이어서|인지|인가요|인데요|인데|이면서|으로|을|를|이|가|은|는|에|의|도|로|와|과|만|요|쯤|씩|쪽|편|격|제|성|화|문|표|별|간|상|내|측|생|차)';
  var termRe = null, termKeyMap = null;

  function escapeRe(s) { return String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }

  function buildTermRe() {
    if (termRe) return;
    var V32 = NH.SajuV32;
    var terms = (V32 && V32.TERMS) ? V32.TERMS : [];
    var keys = [], seen = {};
    Object.keys(COMPOUND_TERM).forEach(function (k) { if (!seen[k]) { seen[k] = 1; keys.push(k); } });
    terms.forEach(function (t) {
      if (!t || !t.key || t.key.length < 2) return;
      if (!/^[가-힣]+$/.test(t.key)) return;
      if (seen[t.key]) return;
      seen[t.key] = 1; keys.push(t.key);
    });
    keys.sort(function (a, b) { return b.length - a.length; });
    termKeyMap = {};
    keys.forEach(function (k) { termKeyMap[k] = COMPOUND_TERM[k] || k; });
    termRe = new RegExp('(?<![가-힣0-9A-Za-z])(' + keys.map(escapeRe).join('|') + ')(?=(?:[^가-힣]|' + PART_RE + '|$))', 'g');
  }

  function isEasyOn() {
    var V32 = NH.SajuV32;
    if (V32 && typeof V32.isEasyOnly === 'function') {
      try { return !!V32.isEasyOnly(); } catch (e) { /* 아래 body 클래스로 */ }
    }
    return typeof document !== 'undefined' && !!(document.body && document.body.classList && document.body.classList.contains('v32-easy-only'));
  }

  function closest(p, sel) { return (p && p.closest) ? p.closest(sel) : null; }

  /* 의미 있는 다음 형제(빈 글자 노드 건너뜀) */
  function nextMeaning(node) {
    var s = node ? node.nextSibling : null;
    while (s) {
      if (s.nodeType === 1) return s;
      if (s.nodeType === 3 && String(s.nodeValue || '').trim() !== '') return s;
      s = s.nextSibling;
    }
    return null;
  }

  /* ---------- 1) 괄호 + 풀이 알약 짝 감추기 ---------- */
  function hideParenPillAt(node) {
    var text = node.nodeValue || '';
    if (!/\(\s*$/.test(text)) return 0;
    var p = node.parentElement;
    if (!p || closest(p, SKIP)) return 0;
    var btn = nextMeaning(node);
    if (!btn || btn.nodeType !== 1 || !btn.classList || !btn.classList.contains('v32-term')) return 0;
    var key = btn.getAttribute('data-term') || '';
    var label = String(btn.textContent || '').trim();
    if (!DROP_KEYS[key] && !DROP_KEYS[label]) return 0;
    var close = nextMeaning(btn);
    if (!close || close.nodeType !== 3) return 0;
    var cv = close.nodeValue || '';
    var mm = cv.match(/^\s*\)/);
    if (!mm) return 0;

    var openAt = text.lastIndexOf('(');
    var before = text.slice(0, openAt);
    var openParen = text.slice(openAt);
    var frag = document.createDocumentFragment();
    if (before) frag.appendChild(document.createTextNode(before));
    var d1 = document.createElement('data');
    d1.className = 'v32-hide-easy v328-hide-token';
    d1.textContent = openParen;
    frag.appendChild(d1);
    node.parentNode.replaceChild(frag, node);

    /* 알약 자체를 켜짐 CSS 가 감춘다 — 끄면 원문 그대로 다시 보인다 */
    btn.classList.add('v32-hide-easy');
    btn.setAttribute('data-v328-hid', '1');

    var closeParen = mm[0];
    var after = cv.slice(closeParen.length);
    var cf = document.createDocumentFragment();
    var d2 = document.createElement('data');
    d2.className = 'v32-hide-easy v328-hide-token';
    d2.textContent = closeParen;
    cf.appendChild(d2);
    if (after) cf.appendChild(document.createTextNode(after));
    close.parentNode.replaceChild(cf, close);
    return 1;
  }

  function hideParenPills() {
    if (typeof document === 'undefined') return 0;
    var n = 0;
    var roots = document.querySelectorAll(ROOT_SEL);
    Array.prototype.forEach.call(roots, function (r) {
      var walker = document.createTreeWalker(r, NodeFilter.SHOW_TEXT, null);
      var nodes = [], t;
      while ((t = walker.nextNode())) {
        if (t.nodeValue && /\(\s*$/.test(t.nodeValue)) nodes.push(t);
      }
      nodes.forEach(function (x) { try { n += hideParenPillAt(x); } catch (e) { } });
    });
    return n;
  }

  /* ---------- 2) 표 안 용어 밑줄 탭 (button.v328-tblterm) ---------- */
  function wrapTableTextNode(node) {
    var text = node.nodeValue || '';
    if (!text || text.length < 2) return 0;
    buildTermRe();
    termRe.lastIndex = 0;
    var m, last = 0, frag = null;
    while ((m = termRe.exec(text))) {
      var key = termKeyMap[m[1]];
      if (!key) continue;
      if (!frag) frag = [];
      if (m.index > last) frag.push(document.createTextNode(text.slice(last, m.index)));
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'v328-tblterm';
      b.setAttribute('data-term', key);
      b.setAttribute('data-v328', '1');
      b.setAttribute('aria-label', key + ' 풀이 보기');
      b.textContent = m[1];
      frag.push(b);
      last = m.index + m[1].length;
    }
    if (!frag) return 0;
    if (last < text.length) frag.push(document.createTextNode(text.slice(last)));
    var parent = node.parentNode;
    if (!parent) return 0;
    var ref = node.nextSibling;
    parent.removeChild(node);
    frag.forEach(function (x) { parent.insertBefore(x, ref); });
    return 1;
  }

  function decorateTables() {
    if (typeof document === 'undefined') return 0;
    var n = 0;
    var hosts = document.querySelectorAll(TABLE_SEL);
    Array.prototype.forEach.call(hosts, function (h) {
      var walker = document.createTreeWalker(h, NodeFilter.SHOW_TEXT, null);
      var nodes = [], t;
      while ((t = walker.nextNode())) {
        if (!t.nodeValue || !t.nodeValue.trim()) continue;
        var p = t.parentElement;
        if (!p || closest(p, TABLE_SKIP)) continue;
        nodes.push(t);
      }
      nodes.forEach(function (x) { try { n += wrapTableTextNode(x); } catch (e) { } });
    });
    return n;
  }

  function apply() {
    var n = hideParenPills();
    n += decorateTables();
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
    bindDelegates();
    observe();
    try { apply(); } catch (e) { }
  }

  /* ---------- 이벤트(문서 위임) — 표 안 용어를 누르면 기존 용어 풀이 시트 ---------- */
  var delegated = false;
  function bindDelegates() {
    if (delegated || typeof document === 'undefined') return;
    delegated = true;
    document.addEventListener('click', function (ev) {
      var tgt = ev.target;
      if (!tgt || !tgt.closest) return;
      var b = tgt.closest('button.v328-tblterm');
      if (!b) return;
      ev.preventDefault();
      var key = b.getAttribute('data-term');
      if (key && NH.SajuV32 && NH.SajuV32.openTerm) NH.SajuV32.openTerm(key);
    }, false);
  }

  NH.SajuV328 = {
    VERSION: VERSION,
    isEasyOn: isEasyOn,
    hideParenPills: hideParenPills,
    decorateTables: decorateTables,
    apply: apply,
    syncEasy: syncEasy,
    onViewChange: onViewChange
  };

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
  }
})(typeof window !== 'undefined' ? window : globalThis);
