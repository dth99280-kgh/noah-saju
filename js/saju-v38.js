/* NOAH SAJU — v3.8 「블라인드 쉬운 안내 · 용어 사전 읽기 편하게」
 * ------------------------------------------------------------------
 *   NOAH.SajuV38
 *     VERSION 3.8.0
 *     GUIDE_LINE / GUIDE_SUB   블라인드 화면 맨 위 쉬운 말 안내 한 줄
 *     ensureGuide()            「쉬운 말로 먼저」 안내 카드(#v38BlindGuide)를 #view-blind 첫머리에 넣는다
 *     decorate(root)           블라인드 결과 글에 용어 풀이 알약(V33.decorateTerms)과
 *                              전문 표기 표시(V33.markExpertExtra)를 입힌다.
 *                              A 카드의 '근거' 수치 줄(.dim-row)은 쉬운 말만 보기에서 통째로 접는다.
 *     refreshBlind()           안내 카드 + 토글 상태 동기화 + 현재 결과 다시 꾸미기
 *     setBlindFacts(r, a)      A를 실행한 사람의 사실 묶음(용어 시트의 '○○ 님 사주에서는' 문맥)
 *     syncEasyToggle(scope)    v3.2 「쉬운 말만 보기」 상태를 블라인드 토글에 맞춘다
 *     onViewChange(viewName)   다른 화면으로 옮기면 용어 시트 정리
 *     init()
 *
 *  · 블라인드 엔진(A·B·C 판정·점수·격리)은 하나도 바꾸지 않는다. 화면에 나온 글자를
 *    기존 용어 사전(82개)으로 풀어 주고, 쉬운 말만 보기 상태에 맞춰 표시만 바꾼다.
 *  · 새 계산·새 점수·명리 규칙·기존 문장 수정은 없다.
 */
(function (global) {
  'use strict';

  var NH = global.NOAH || (global.NOAH = {});
  var VERSION = '3.8.0';
  var V32 = NH.SajuV32 || null;
  var V33 = NH.SajuV33 || null;

  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  var GUIDE_LINE = '사주 글자만 본 A와 직접 답한 B를 따로 봉인한 뒤, 마지막에 두 결과를 나란히 맞춰 보는 검사예요.';
  var GUIDE_SUB = 'A에는 태어난 여덟 글자만, B에는 직접 고른 성향 답만 넣어요. 「쉬운 말만 보기」를 켜면 한자와 퍼센트 표기가 접혀요.';

  function guideHTML() {
    return '<div class="v33-intro-head"><span class="v33-intro-kicker"><i aria-hidden="true"></i>쉬운 말로 먼저</span></div>' +
      '<h2 class="v38-blind-title" id="v38BlindGuideTitle">' + esc(GUIDE_LINE) + '</h2>' +
      '<p class="v38-blind-sub">' + esc(GUIDE_SUB) + '</p>' +
      '<div class="v37-tools v38-blind-tools">' +
      '<button type="button" class="v37-easy-toggle v38-easy-toggle" data-v38-action="easy" aria-pressed="false"><span>쉬운 말만 보기</span><span class="v32-sw" aria-hidden="true"></span></button>' +
      '<button type="button" class="v37-tool-btn v38-dict-btn" data-v38-action="dict">쉬운 용어 사전</button>' +
      '</div>';
  }

  function ensureGuide() {
    if (typeof document === 'undefined') return null;
    var view = document.getElementById('view-blind');
    if (!view) return null;
    var old = document.getElementById('v38BlindGuide');
    if (old && old.parentNode) return old;
    var sec = document.createElement('section');
    sec.className = 'card v38-blind-guide';
    sec.id = 'v38BlindGuide';
    sec.setAttribute('aria-labelledby', 'v38BlindGuideTitle');
    sec.innerHTML = guideHTML();
    view.insertBefore(sec, view.firstChild);
    syncEasyToggle(sec);
    return sec;
  }

  function syncEasyToggle(scope) {
    var on = false;
    try { on = !!(V32 && V32.isEasyOnly && V32.isEasyOnly()); } catch (e) { on = false; }
    $$('.v38-easy-toggle', scope || document).forEach(function (b) { b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
  }

  /* 블라인드 A를 실행한 사람의 사실 묶음 — 용어 시트의 '○○ 님 사주에서는' 문맥에 쓴다. */
  var blindFacts = null, blindLabel = '';

  function setBlindFacts(result, analysis) {
    try {
      if (!result || !analysis || !V32 || !V32.factsOf) { blindFacts = null; blindLabel = ''; return; }
      blindFacts = V32.factsOf(result, analysis, null, null, null);
      var nm = result.input && result.input.name ? String(result.input.name).trim() : '';
      blindLabel = nm ? nm + ' 님 사주에서는' : '이 사주에서는';
    } catch (e) { blindFacts = null; blindLabel = ''; }
  }

  function clearBlindFacts() { blindFacts = null; blindLabel = ''; }

  function decorate(root) {
    if (!root) return;
    try { if (V33 && V33.decorateTerms) V33.decorateTerms(root); } catch (e) { }
    /* v3.2 「쉬운 말만 보기」는 화면의 <details>를 접는 규칙이 있다. 블라인드 결과·한계 안내는
       흐름의 일부라 .v32-keep으로 남겨 둔다(접힌 A 결과를 열어 볼 수 있어야 한다). */
    $$('details', root).forEach(function (d) { d.classList.add('v32-keep'); });
    /* A 카드의 '근거' 줄은 한자·퍼센트 수치가 몰린 전문 줄이라 쉬운 말만 보기에서 통째로 접는다. */
    $$('.dim-row', root).forEach(function (row) {
      var b = row.querySelector('b');
      if (b && String(b.textContent || '').trim() === '근거') row.classList.add('v32-hide-easy');
    });
    try { if (V33 && V33.markExpertExtra) V33.markExpertExtra(root); } catch (e) { }
    try { if (V32 && V32.refreshEasy) V32.refreshEasy(); } catch (e) { }
  }

  function refreshBlind() {
    if (typeof document === 'undefined') return;
    ensureGuide();
    ['blindAHave', 'blindSealedA', 'blindBody', 'blindCompare'].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) decorate(el);
    });
    syncEasyToggle(document);
  }

  function onViewChange(viewName) {
    if (viewName === 'blind') { try { refreshBlind(); } catch (e) { } }
  }

  var delegated = false;
  function bindDelegates() {
    if (delegated || typeof document === 'undefined') return;
    delegated = true;
    document.addEventListener('click', function (ev) {
      var tgt = ev.target;
      if (!tgt || !tgt.closest) return;
      if (!tgt.closest('#view-blind')) return;
      var term = tgt.closest('.v32-term');
      if (term) {
        ev.preventDefault();
        ev.stopPropagation();
        var key = term.getAttribute('data-term');
        if (key && V32 && V32.openTerm) {
          if (blindFacts) V32.openTerm(key, blindFacts, blindLabel);
          else V32.openTerm(key);
        }
        return;
      }
      var act = tgt.closest('[data-v38-action]');
      if (act) {
        ev.preventDefault();
        ev.stopPropagation();
        var a = act.getAttribute('data-v38-action');
        if (a === 'easy') {
          if (V32 && V32.setEasyOnly) { V32.setEasyOnly(!V32.isEasyOnly()); syncEasyToggle(document); }
        } else if (a === 'dict') {
          if (V32 && V32.openDict) V32.openDict();
        }
      }
    }, true);
  }

  function init() {
    if (typeof document === 'undefined') return;
    bindDelegates();
    ensureGuide();
  }

  NH.SajuV38 = {
    VERSION: VERSION,
    GUIDE_LINE: GUIDE_LINE,
    GUIDE_SUB: GUIDE_SUB,
    guideHTML: guideHTML,
    ensureGuide: ensureGuide,
    decorate: decorate,
    refreshBlind: refreshBlind,
    setBlindFacts: setBlindFacts,
    clearBlindFacts: clearBlindFacts,
    syncEasyToggle: syncEasyToggle,
    onViewChange: onViewChange
  };

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
  }
})(typeof window !== 'undefined' ? window : globalThis);
