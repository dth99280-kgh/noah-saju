/* NOAH SAJU — v3.25 「쉬운 말만 보기」 읽어 주기(TTS)·aria-label 일관성 (표시층)
 * ------------------------------------------------------------------
 *   NOAH.SajuV325
 *     VERSION        3.25.0
 *     PLAIN          십성 묶음 5종 → 쉬운 말 (독립 · 표현 · 실속 · 원칙 · 배움) — v3.24 와 같은 쌍
 *     plainText(str) 문자열 속 십성 묶음 이름을 v3.24 와 같은 낱말 경계 규칙으로 쉬운 말로 바꾼다.
 *     ttsText(str)   「쉬운 말만 보기」가 켜져 있을 때만 plainText 를 적용한 읽어 주기 문장을 돌려준다.
 *                    (꺼져 있으면 원래 문자열 그대로 — 원문 문장·데이터는 건드리지 않는다)
 *     applyAttrs(root)  root 아래 요소의 aria-label · aria-description · title · alt · placeholder
 *                    속 십성 묶음 이름을 쉬운 말로 바꾸고 원래 값을 보관한다.
 *                    .v32-sheet(용어 사전·용어 풀이 시트)·.v32-term(v3.24 가 따로 맞춘 알약)은 그대로 둔다.
 *     restoreAttrs() 바꾼 속성을 원래 값으로 되돌린다.
 *     syncEasy()     setEasyOnly(켜짐/꺼짐) 때 즉시 적용/복원.
 *     onViewChange() 화면을 옮기면 다시 적용(동적 렌더는 MutationObserver 가 따라간다).
 *     listAttrs(root) 검증용 — 아직 묶음 이름이 남은 속성 목록(치환 제외 구역 밖).
 *
 * 원칙
 *  · 계산 엔진·점수·명리 규칙·원문 데이터·기존 문장은 건드리지 않는다 — 표시층(화면 글자는 v324,
 *    읽어 주기 문장과 속성 이름은 v325)만 바꾼다.
 *  · 낱말 경계·치환표는 js/saju-v324.js 와 똑같다: 앞이 한글·숫자·영문이면 제외(「일관성」의 「관성」),
 *    뒤는 끝·문장부호·공백·조사만 허용(「관성적으로」 제외).
 *  · 끄면 원래 글자·원래 속성으로 정확히 되돌린다(요소·속성별 원래 값 보관).
 *  · 용어 사전·용어 풀이 시트(.v32-sheet)는 용어 이름이 곧 내용이라 바꾸지 않는다.
 */
(function (global) {
  'use strict';

  var NH = global.NOAH || (global.NOAH = {});
  var VERSION = '3.25.0';

  /* 십성 묶음 → 쉬운 말 (2글자·받침 끝) — v3.24 PLAIN 과 같은 쌍 */
  var PLAIN = { '비겁': '독립', '식상': '표현', '재성': '실속', '관성': '원칙', '인성': '배움' };

  /* 뒤에 바로 붙을 수 있는 조사(긴 것부터) — v3.24 와 같은 목록 */
  var PART = '(?:이라는|이라고|이라도|이라서|이라면|이지만|이에요|입니다|이랑|이란|이나|보다|처럼|부터|까지|에게|에서|으로|이라|이고|이며|이면|이야|이|은|을|과|와|로|도|만|의|에|나|야|라)';
  var GROUP_RE = new RegExp('(?<![가-힣0-9A-Za-z])(비겁|식상|재성|관성|인성)(?=(?:$|[^가-힣]|' + PART + '(?![가-힣])))', 'g');

  /* 바꾸지 않고 그대로 두는 곳 — 용어 사전·용어 풀이 시트, v3.24 가 따로 맞춘 용어 알약, 이미 숨긴 전문 표기, 입력칸·코드 */
  var SKIP = '.v32-sheet, .v32-term, .v32-hide-easy, script, style, noscript, textarea, option, input, select';

  /* 바꿀 속성 */
  var ATTRS = ['aria-label', 'aria-description', 'title', 'alt', 'placeholder'];

  /* 바꾼 속성 기록: { el, attr, orig, val } */
  var recs = [];
  var timer = null;
  var observed = false;

  function isEasyOn() {
    var V32 = NH.SajuV32;
    if (V32 && typeof V32.isEasyOnly === 'function') {
      try { return !!V32.isEasyOnly(); } catch (e) { /* 아래 body 클래스로 */ }
    }
    return typeof document !== 'undefined' && !!(document.body && document.body.classList && document.body.classList.contains('v32-easy-only'));
  }

  function hasTerm(s) {
    return typeof s === 'string' && (s.indexOf('비겁') >= 0 || s.indexOf('식상') >= 0 || s.indexOf('재성') >= 0 || s.indexOf('관성') >= 0 || s.indexOf('인성') >= 0);
  }

  /* 문자열 하나 — v3.24 와 같은 GROUP_RE 로 바꾼다. */
  function plainText(text) {
    if (typeof text !== 'string' || !text || !hasTerm(text)) return text;
    GROUP_RE.lastIndex = 0;
    return text.replace(GROUP_RE, function (m) { return PLAIN[m] || m; });
  }

  /* 읽어 주기(TTS) 문장 — 켜져 있을 때만 쉬운 말로 바꾼 새 문자열을 돌려준다. 꺼짐 = 원문 그대로. */
  function ttsText(text) {
    if (typeof text !== 'string' || !text) return text;
    if (!isEasyOn()) return text;
    try { return plainText(text); } catch (e) { return text; }
  }

  function prune() {
    for (var k = recs.length - 1; k >= 0; k--) {
      if (!recs[k].el || !recs[k].el.isConnected) recs.splice(k, 1);
    }
  }

  /* 한 번 훑기 — root 아래 요소의 속성 중 바꿀 수 있는 것만 골라 바꾼다. */
  function applyAttrs(root) {
    if (typeof document === 'undefined') return 0;
    root = root || document.body;
    if (!root) return 0;
    prune();
    var list = [root];
    if (root.querySelectorAll) {
      var found = root.querySelectorAll('[aria-label], [aria-description], [title], [alt], [placeholder]');
      for (var i = 0; i < found.length; i++) list.push(found[i]);
    }
    var changed = 0;
    list.forEach(function (el) {
      if (!el || el.nodeType !== 1) return;
      if (el.closest && el.closest(SKIP)) return;
      for (var a = 0; a < ATTRS.length; a++) {
        var attr = ATTRS[a];
        if (!el.hasAttribute || !el.hasAttribute(attr)) continue;
        var before = el.getAttribute(attr);
        if (!hasTerm(before)) continue;
        var out = plainText(before);
        if (out === before) continue;
        /* 이미 같은 값으로 바꿔 둔 기록이 있으면 건너뛴다 */
        var exists = false;
        for (var r = 0; r < recs.length; r++) {
          if (recs[r].el === el && recs[r].attr === attr && recs[r].val === before) { exists = true; break; }
        }
        if (exists) continue;
        recs.push({ el: el, attr: attr, orig: before, val: out });
        el.setAttribute(attr, out);
        changed++;
      }
    });
    return changed;
  }

  function restoreAttrs() {
    var n = 0;
    for (var i = 0; i < recs.length; i++) {
      var r = recs[i];
      if (r.el && r.el.isConnected && r.el.getAttribute(r.attr) === r.val) {
        r.el.setAttribute(r.attr, r.orig);
        n++;
      }
    }
    recs = [];
    return n;
  }

  /* 검증용 — 아직 십성 묶음 이름이 남은 속성 목록(치환 제외 구역 밖) */
  function listAttrs(root) {
    if (typeof document === 'undefined') return [];
    root = root || document.body;
    if (!root || !root.querySelectorAll) return [];
    var out = [];
    var els = root.querySelectorAll('[aria-label], [aria-description], [title], [alt], [placeholder]');
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      if (el.closest && el.closest(SKIP)) continue;
      for (var a = 0; a < ATTRS.length; a++) {
        var v = el.getAttribute(ATTRS[a]);
        if (!v) continue;
        if (hasTerm(v) && plainText(v) !== v) {
          out.push({ tag: el.tagName, id: el.id || '', cls: (el.className || '').toString().slice(0, 60), attr: ATTRS[a], val: v.slice(0, 120) });
        }
      }
    }
    return out;
  }

  function schedule() {
    if (timer) return;
    timer = global.setTimeout(function () {
      timer = null;
      if (!isEasyOn()) return;
      try { applyAttrs(document.body); } catch (e) { /* 표시층 — 실패해도 앱은 계속 */ }
    }, 60);
  }

  function observe() {
    if (observed || typeof document === 'undefined' || !document.body || !global.MutationObserver) return;
    observed = true;
    var mo = new global.MutationObserver(function (muts) {
      if (!isEasyOn()) return;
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
      return applyAttrs(document.body);
    }
    return restoreAttrs();
  }

  function onViewChange() {
    if (typeof document === 'undefined' || !document.body) return 0;
    if (!isEasyOn()) return 0;
    observe();
    var n = applyAttrs(document.body);
    schedule();
    return n;
  }

  function init() {
    if (typeof document === 'undefined' || !document.body) return;
    observe();
    if (isEasyOn()) { try { applyAttrs(document.body); } catch (e) { } }
  }

  NH.SajuV325 = {
    VERSION: VERSION,
    PLAIN: PLAIN,
    plainText: plainText,
    ttsText: ttsText,
    applyAttrs: applyAttrs,
    restoreAttrs: restoreAttrs,
    listAttrs: listAttrs,
    syncEasy: syncEasy,
    onViewChange: onViewChange
  };

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
    if (document.readyState !== 'complete' && global.addEventListener) {
      global.addEventListener('load', function () { if (isEasyOn()) { try { applyAttrs(document.body); } catch (e) { } } });
    }
  }
})(typeof window !== 'undefined' ? window : globalThis);
