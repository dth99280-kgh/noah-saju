/* NOAH SAJU — v3.27 「쉬운 말만 보기」 14장·리포트 본문 남은 전문 표기 정리 (표시층)
 * ------------------------------------------------------------------
 *   NOAH.SajuV327
 *     VERSION          3.27.0
 *     apply(root)      「쉬운 말만 보기」 화면에서 남은 전문 표기를 정리한다.
 *                        1) 괄호 속 한글 전문 용어를 괄호째 `.v32-hide-easy` 로 감춘다 —
 *                           `봄(토왕)` → `봄` · `대운(정미)` → `대운` · `일지(신해)` → `일지`
 *                           · `배우자 자리(일지)` → `배우자 자리`. 끄면 CSS 가 다시 보여 준다.
 *                        2) 용어 풀이 알약이 없던 「내 사주 이야기」와 「이 장 한눈에 · 이 리포트 한눈에」
 *                           안의 어려운 용어(천간·지지·편관·편인·일지·배우자성 …)를 기존 용어 사전
 *                           (V32.TERMS 82개) 그대로 풀이 알약(button.v32-term)으로 감싼다 —
 *                           켜져 있을 때만. 끄면 감싼 알약을 원래 글자로 되돌린다.
 *     undecorate(root) 이 파일이 감싼 알약(data-v327="1")만 원래 글자로 되돌린다.
 *     syncEasy(root)   setEasyOnly(켜짐/꺼짐) 때 즉시 적용/복원.
 *     onViewChange()   화면을 옮기면 다시 적용(동적 렌더는 MutationObserver 가 따라간다).
 *     isEasyOn()       지금 「쉬운 말만 보기」 상태(검증용).
 *
 * 원칙
 *  · 계산 엔진·점수·명리 규칙·원문 데이터·기존 문장은 건드리지 않는다 — 표시층(DOM)만 바꾼다.
 *  · 감추는 것은 v3.3 markExpertExtra 와 같은 `.v32-hide-easy` 클래스(켜짐 CSS 가 display:none).
 *    끄면 원래 글자가 그대로 보인다(요소를 지우지 않고 감쌀 뿐).
 *  · 용어 알약은 v3.3 decorateTerms 와 같은 사전(V32.TERMS) · 같은 낱말 경계 규칙 · 같은 모양
 *    (button.v32-term.v33-term · data-term · aria-label `{용어} 풀이 보기`)이다. 새 뜻·새 문장 0.
 *  · 이미 알약(.v32-term)·감춘 표기(.v32-hide-easy)·근거 접기(.v32-story-why)·용어 시트(.v32-sheet)·
 *    입력칸·버튼 안 글자는 건드리지 않는다.
 *  · 억지로 바꾸면 어색한 것(간지 이름 `신해` · 사주팔자 표 · 운세 표의 십성 이름 · % 수치)은 그대로 둔다.
 */
(function (global) {
  'use strict';

  var NH = global.NOAH || (global.NOAH = {});
  var VERSION = '3.27.0';

  /* 괄호 속 한글 전문 용어 — 켜면 괄호째 감춘다 */
  var PAREN_DROP = /\((토왕|일지)\)/g;
  /* 괄호 속 두 글자 간지 — 앞말이 대운·일지·월지·세운·일진일 때만 감춘다: 대운(정미) · 일지(신해) */
  var GANJI_HEAD = /^\([가-힣]{2}\)/;
  var AFTER_WORDS = /(대운|일지|월지|세운|일진)$/;

  /* 이 파일이 손대는 화면 — 14장 결과(#view-result)와 주제별 리포트(#topicReport) */
  var ROOT_SEL = '#view-result, #topicReport';
  /* 건드리지 않는 곳 — 용어 시트·이미 풀이 알약·이미 감춘 표기·근거 접기·입력칸·코드 */
  var SKIP = '.v32-sheet, .v32-term, .v32-hide-easy, .v32-story-why, script, style, noscript, textarea, option, input, select';
  /* 알약을 감쌀 곳 — 「내 사주 이야기」 · 「이 장 한눈에 · 이 리포트 한눈에」 · 리포트 목차(.v14-learn, v3.28 추가) */
  var DECOR_ZONE = '.v32-story, .v33-intro, .v14-learn';
  var DECOR_SKIP = 'button, a, summary, label, script, style, noscript, textarea, option, input, select, .v32-sheet, .v32-term, .v32-hide-easy, .v32-story-why';

  /* ---------- 용어 사전 낱말 경계 (v3.3 buildTermRe 와 같은 규칙) ---------- */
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
    /* v3.3 규칙에 글자 끝($) 하나를 더한다 — 끈 뒤 다시 켤 때 낱말 하나만 남은 텍스트 노드(`천간`)도 잡히게 */
    termRe = new RegExp('(?<![가-힣0-9A-Za-z])(' + keys.map(escapeRe).join('|') + ')(?=(?:[^가-힣]|' + PART_RE + '|$))', 'g');
  }

  function isEasyOn() {
    var V32 = NH.SajuV32;
    if (V32 && typeof V32.isEasyOnly === 'function') {
      try { return !!V32.isEasyOnly(); } catch (e) { /* 아래 body 클래스로 */ }
    }
    return typeof document !== 'undefined' && !!(document.body && document.body.classList && document.body.classList.contains('v32-easy-only'));
  }

  function roots() {
    if (typeof document === 'undefined') return [];
    return Array.prototype.slice.call(document.querySelectorAll(ROOT_SEL));
  }
  function closest(p, sel) { return (p && p.closest) ? p.closest(sel) : null; }

  /* 바로 앞 형제(같은 부모 안)의 마지막 글자 — `대운` 알약 뒤의 `(정미)` 를 알아보는 데 쓴다 */
  function prevSiblingText(node) {
    var p = node.previousSibling;
    while (p) {
      if (p.nodeType === 3) {
        var t = String(p.nodeValue || '').replace(/\s+/g, ' ').trim();
        if (t) return t;
      } else if (p.nodeType === 1) {
        var tt = String(p.textContent || '').replace(/\s+/g, ' ').trim();
        if (tt) return tt;
      }
      p = p.previousSibling;
    }
    return '';
  }

  /* ---------- 1) 괄호 속 전문 용어 감추기 (.v32-hide-easy 로 감싼다) ---------- */
  function hideParensInNode(node) {
    var text = node.nodeValue;
    if (!text || text.indexOf('(') < 0) return 0;
    var p = node.parentElement;
    if (!p || closest(p, SKIP)) return 0;
    var hits = [], m;
    PAREN_DROP.lastIndex = 0;
    while ((m = PAREN_DROP.exec(text))) hits.push([m.index, m.index + m[0].length]);
    if (text.charAt(0) === '(') {
      var gm = text.match(GANJI_HEAD);
      if (gm && AFTER_WORDS.test(prevSiblingText(node))) hits.push([0, gm[0].length]);
    }
    if (!hits.length) return 0;
    hits.sort(function (a, b) { return a[0] - b[0]; });
    var frag = document.createDocumentFragment(), last = 0;
    hits.forEach(function (h) {
      if (h[0] < last) return;
      if (h[0] > last) frag.appendChild(document.createTextNode(text.slice(last, h[0])));
      var sp = document.createElement('data');
      sp.className = 'v32-hide-easy v327-hide-token';
      sp.textContent = text.slice(h[0], h[1]);
      frag.appendChild(sp);
      last = h[1];
    });
    if (last < text.length) frag.appendChild(document.createTextNode(text.slice(last)));
    if (node.parentNode) node.parentNode.replaceChild(frag, node);
    return hits.length;
  }

  function hideParens(root) {
    var n = 0;
    roots().forEach(function (r) {
      if (root && root !== document && r !== root && !r.contains(root) && !root.contains(r)) return;
      var walker = document.createTreeWalker(r, NodeFilter.SHOW_TEXT, null);
      var nodes = [], t;
      while ((t = walker.nextNode())) {
        if (t.nodeValue && t.nodeValue.indexOf('(') >= 0) nodes.push(t);
      }
      nodes.forEach(function (x) { try { n += hideParensInNode(x); } catch (e) { } });
    });
    return n;
  }

  /* ---------- 2) 용어 풀이 알약 감싸기 (v3.3 알약과 같은 모양 · 켜져 있을 때만) ---------- */
  function wrapTextNode(node) {
    var text = node.nodeValue || '';
    if (text.length < 2) return 0;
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
      b.className = 'v32-term v33-term';
      b.setAttribute('data-term', key);
      b.setAttribute('data-v327', '1');
      b.setAttribute('aria-label', key + ' 풀이 보기');
      b.textContent = m[1];
      /* #v32Wrap(이야기·1장 소개) 안은 v32.bindStory 가 렌더 때 한 번만 이벤트를 걸어 두어
         나중에 감싼 알약에 클릭이 닿지 않는다 — 이 알약만 직접 열어 준다 */
      b.addEventListener('click', function (ev) {
        if (!b.closest || !b.closest('#v32Wrap')) return;
        ev.preventDefault(); ev.stopPropagation();
        var k = b.getAttribute('data-term');
        if (k && NH.SajuV32 && NH.SajuV32.openTerm) NH.SajuV32.openTerm(k);
      });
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

  function decorateExtra(root) {
    if (typeof document === 'undefined' || !isEasyOn()) return 0;
    var n = 0;
    roots().forEach(function (r) {
      if (root && root !== document && r !== root && !r.contains(root) && !root.contains(r)) return;
      var zones = r.querySelectorAll(DECOR_ZONE);
      Array.prototype.forEach.call(zones, function (z) {
        var walker = document.createTreeWalker(z, NodeFilter.SHOW_TEXT, null);
        var nodes = [], t;
        while ((t = walker.nextNode())) {
          if (!t.nodeValue || !t.nodeValue.trim()) continue;
          var p = t.parentElement;
          if (!p || closest(p, DECOR_SKIP)) continue;
          nodes.push(t);
        }
        nodes.forEach(function (x) { try { n += wrapTextNode(x); } catch (e) { } });
      });
    });
    return n;
  }

  /* 이 파일이 감싼 알약만 원래 글자로 되돌린다 — 끄면 원문 그대로 */
  function undecorate(root) {
    if (typeof document === 'undefined') return 0;
    var scope = (root && root.querySelectorAll) ? root : document;
    var btns = scope.querySelectorAll('button.v32-term[data-v327="1"]');
    var n = 0;
    Array.prototype.forEach.call(btns, function (b) {
      var t = document.createTextNode(b.textContent || '');
      if (b.parentNode) { b.parentNode.replaceChild(t, b); n++; }
    });
    return n;
  }

  function apply() {
    var n = hideParens();
    n += decorateExtra();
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
    if (isEasyOn()) {
      observe();
      return apply();
    }
    return undecorate();
  }

  function onViewChange() {
    if (typeof document === 'undefined' || !document.body) return 0;
    observe();
    var n = hideParens();
    if (isEasyOn()) n += decorateExtra();
    schedule();
    return n;
  }

  function init() {
    if (typeof document === 'undefined' || !document.body) return;
    observe();
    try { apply(); } catch (e) { }
  }

  NH.SajuV327 = {
    VERSION: VERSION,
    isEasyOn: isEasyOn,
    hideParens: hideParens,
    decorateExtra: decorateExtra,
    undecorate: undecorate,
    apply: apply,
    syncEasy: syncEasy,
    onViewChange: onViewChange
  };

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
  }
})(typeof window !== 'undefined' ? window : globalThis);
