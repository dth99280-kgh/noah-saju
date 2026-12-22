/* NOAH SAJU — v3.24 「쉬운 말만 보기」 십성 묶음 이름 → 쉬운 말 (표시층)
 * ------------------------------------------------------------------
 *   NOAH.SajuV324
 *     VERSION        3.24.0
 *     PLAIN          십성 묶음 5종 → 쉬운 말 (독립 · 표현 · 실속 · 원칙 · 배움)
 *     plainWord(g)   묶음 이름 하나의 쉬운 말
 *     apply(root)    「쉬운 말만 보기」가 켜져 있을 때 화면 글자 속 십성 묶음 이름
 *                    (비겁 · 식상 · 재성 · 관성 · 인성)을 쉬운 말로 바꾼다.
 *                    텍스트 노드의 값만 바꾸고 바꾼 노드의 원래 글자를 보관한다.
 *     restore()      바꾼 텍스트 노드를 원래 글자로 되돌린다.
 *     syncEasy()     setEasyOnly(켜짐/꺼짐) 때 즉시 적용/복원.
 *     onViewChange() 화면을 옮기면 다시 적용(동적 렌더는 MutationObserver 가 따라간다).
 *     count(root)    보이는 글자 속 묶음 이름 개수(검증용).
 *
 * 원칙
 *  · 계산 엔진·점수·명리 규칙·원문 데이터·기존 문장은 건드리지 않는다 — 화면 글자만 바꾼다.
 *  · 쉬운 말은 기존 js/saju-easy.js 낱말에서만 가져온다:
 *      비겁 → 독립 · 식상 → 표현 · 재성 → 실속 · 관성 → 원칙   (SajuEasy.groupEasy(g) = GROUP[g].tag)
 *      인성 → 배움   (SajuEasy ROAST.인성 「배움이 강점일 때는…」 — tag '정리' 는 받침이 없어
 *                     「인성이」가 「정리가」로 조사가 어긋나므로 받침 있는 '배움'을 쓴다)
 *    다섯 낱말 모두 2글자·받침 끝이라 원래 말과 글자 폭이 같고, 뒤에 오는 조사
 *    (이 · 은 · 을 · 과 · 으로 · 이라 …)를 그대로 둘 수 있다.
 *  · 끄면 원래 글자로 정확히 되돌린다(노드별 원래 값 보관).
 *  · 용어 사전·용어 풀이 시트(.v32-sheet)와 이미 숨긴 전문 표기(.v32-hide-easy)는 그대로 둔다
 *    — 사전은 용어 이름이 곧 내용이라 바꾸지 않는다.
 *  · 낱말 경계: 앞이 한글·숫자·영문이면 제외(「일관성」의 「관성」 등), 뒤는 끝·문장부호·공백·조사만
 *    허용한다(「관성적으로」의 「관성」은 '적'이 조사가 아니라 제외).
 *  · 새 문장·새 해석을 만들지 않는다. 같은 화면·같은 상태 → 언제나 같은 결과(결정적).
 */
(function (global) {
  'use strict';

  var NH = global.NOAH || (global.NOAH = {});
  var VERSION = '3.24.0';

  /* 십성 묶음 → 쉬운 말 (2글자·받침 끝) */
  var PLAIN = { '비겁': '독립', '식상': '표현', '재성': '실속', '관성': '원칙', '인성': '배움' };

  /* 뒤에 바로 붙을 수 있는 조사(긴 것부터) — 이 목록 밖의 한글이 이어지면 낱말의 일부로 본다 */
  var PART = '(?:이라는|이라고|이라도|이라서|이라면|이지만|이에요|입니다|이랑|이란|이나|보다|처럼|부터|까지|에게|에서|으로|이라|이고|이며|이면|이야|이|은|을|과|와|로|도|만|의|에|나|야|라)';
  var GROUP_RE = new RegExp('(?<![가-힣0-9A-Za-z])(비겁|식상|재성|관성|인성)(?=(?:$|[^가-힣]|' + PART + '(?![가-힣])))', 'g');

  /* 바꾸지 않고 그대로 두는 곳 — 용어 사전·용어 풀이 시트, 이미 숨긴 전문 표기, 입력칸·코드 */
  var SKIP = '.v32-sheet, .v32-hide-easy, script, style, noscript, textarea, option, input, select';

  /* 바꾼 노드 기록: { node, orig, val, aria?: { el, orig, val } } */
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

  function plainWord(g) { return PLAIN[g] || ''; }

  /* 한 번 훑기 — root 아래 텍스트 노드 중 바꿀 수 있는 것만 골라 바꾼다. */
  function apply(root) {
    if (typeof document === 'undefined') return 0;
    root = root || document.body;
    if (!root) return 0;
    for (var k = recs.length - 1; k >= 0; k--) {
      if (recs[k].node && !recs[k].node.isConnected) recs.splice(k, 1);
    }
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
    var nodes = [], n;
    while ((n = walker.nextNode())) {
      var t = n.nodeValue;
      if (!t) continue;
      if (t.indexOf('비겁') < 0 && t.indexOf('식상') < 0 && t.indexOf('재성') < 0 && t.indexOf('관성') < 0 && t.indexOf('인성') < 0) continue;
      var p = n.parentElement;
      if (!p || (p.closest && p.closest(SKIP))) continue;
      nodes.push(n);
    }
    var changed = 0;
    nodes.forEach(function (node) {
      var before = node.nodeValue;
      GROUP_RE.lastIndex = 0;
      var out = before.replace(GROUP_RE, function (m) { return PLAIN[m] || m; });
      if (out === before) return;
      var rec = { node: node, orig: before, val: out };
      /* 용어 풀이 알약(.v32-term)이면 안내 문구도 바뀐 글자에 맞춘다 */
      var p = node.parentElement;
      var btn = p && p.closest ? p.closest('.v32-term') : null;
      if (btn && btn.textContent.trim() === before.trim()) {
        var key = btn.getAttribute('data-term') || '';
        if (PLAIN[key] && (btn.getAttribute('aria-label') || '') === key + ' 풀이 보기') {
          var oldAria = btn.getAttribute('aria-label');
          var newAria = PLAIN[key] + ' 풀이 보기 (' + key + ')';
          btn.setAttribute('aria-label', newAria);
          rec.aria = { el: btn, orig: oldAria, val: newAria };
        }
      }
      recs.push(rec);
      node.nodeValue = out;
      changed++;
    });
    return changed;
  }

  function restore() {
    for (var i = 0; i < recs.length; i++) {
      var r = recs[i];
      if (r.node && r.node.isConnected && r.node.nodeValue === r.val) r.node.nodeValue = r.orig;
      if (r.aria && r.aria.el && r.aria.el.isConnected && r.aria.el.getAttribute('aria-label') === r.aria.val) {
        r.aria.el.setAttribute('aria-label', r.aria.orig);
      }
    }
    recs = [];
    return 0;
  }

  function schedule() {
    if (timer) return;
    timer = global.setTimeout(function () {
      timer = null;
      if (!isEasyOn()) return;
      try { apply(document.body); } catch (e) { /* 표시층 — 실패해도 앱은 계속 */ }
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
      return apply(document.body);
    }
    return restore();
  }

  function onViewChange() {
    if (typeof document === 'undefined' || !document.body) return 0;
    if (!isEasyOn()) return 0;
    observe();
    var n = apply(document.body);
    schedule();
    return n;
  }

  /* 검증용 — root 아래 '보이는' 글자 속 묶음 이름 개수 (용어 시트·입력칸 제외).
   * 쉬운 말만 보기에서 숨겨진(.v32-hide-easy) 글자는 vis() 가 걸러 낸다. */
  function count(root) {
    if (typeof document === 'undefined') return 0;
    root = root || document.body;
    if (!root || !root.querySelectorAll) return 0;
    var COUNT_SKIP = '.v32-sheet, script, style, noscript, textarea, option, input, select';
    var vis = function (el) {
      if (!el || !el.getClientRects) return false;
      var r = el.getBoundingClientRect();
      if (r.width <= 0 || r.height <= 0) return false;
      var cs = global.getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) === 0) return false;
      return true;
    };
    var out = { '비겁': 0, '식상': 0, '재성': 0, '관성': 0, '인성': 0, total: 0 };
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
    var n;
    while ((n = walker.nextNode())) {
      var t = n.nodeValue || '';
      if (!t.trim()) continue;
      var p = n.parentElement;
      if (!p || !vis(p)) continue;
      if (p.closest('[hidden]') || p.closest('.app-header, .bottom-nav, .float-nav')) continue;
      if (p.closest(COUNT_SKIP)) continue;
      var m, re = new RegExp(GROUP_RE.source, 'g');
      while ((m = re.exec(t))) { out[m[1]]++; out.total++; }
    }
    return out;
  }

  function init() {
    if (typeof document === 'undefined' || !document.body) return;
    observe();
    if (isEasyOn()) { try { apply(document.body); } catch (e) { } }
  }

  NH.SajuV324 = {
    VERSION: VERSION,
    PLAIN: PLAIN,
    plainWord: plainWord,
    apply: apply,
    restore: restore,
    syncEasy: syncEasy,
    onViewChange: onViewChange,
    count: count
  };

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
    if (document.readyState !== 'complete' && global.addEventListener) {
      global.addEventListener('load', function () { if (isEasyOn()) { try { apply(document.body); } catch (e) { } } });
    }
  }
})(typeof window !== 'undefined' ? window : globalThis);
