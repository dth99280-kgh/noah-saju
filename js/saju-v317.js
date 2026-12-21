/* NOAH SAJU — v3.17 「7일 흐름」 카드 짧게 보기 토글 · 날짜 바뀜 점검
 * ------------------------------------------------------------------
 *   NOAH.SajuV317
 *     VERSION                3.17.0
 *     SHORT_LABEL            '짧게 보기'   (전체 보기일 때 버튼이 하는 일)
 *     FULL_LABEL             '전체 보기'   (짧게 보기일 때 버튼이 하는 일)
 *     MORE_ID                'todayWeekFlowMore'  (aria-controls 가 가리키는 접히는 부분)
 *     TOGGLE_ID              'todayWeekFlowToggle'
 *     labelFor(short)        short ? '전체 보기' : '짧게 보기' — 버튼은 「지금 누르면 될 일」을 말한다.
 *     expandedFor(short)     short ? 'false' : 'true' — 접히는 부분(.v317-flow-more)이 보이면 true.
 *     ariaLabelFor(short)    '7일 흐름 전체 보기' / '7일 흐름 짧게 보기'
 *     visibleParagraphs(short)  short ? 1 : 3 — 짧게 보기는 첫 문단까지만 보여 준다.
 *     mount(box, opts)       v3.15·v3.16 이 그린 #todayWeekFlow 카드에 토글 버튼을 다는 DOM 후처리.
 *                            · 머리(.v315-flow-head) 오른쪽에 범위 + 버튼(.v317-flow-toggle) 묶음을 넣는다.
 *                              <button type="button" aria-expanded="true|false" aria-controls="todayWeekFlowMore">
 *                              — 44px 이상 터치 목표, Enter·Space 로 눌린다(네이티브 button).
 *                            · 접히는 부분 = 두 번째·세 번째 문단(.v315-flow-p) + 미니 눈금(.v316-gauge-wrap)을
 *                              <div class="v317-flow-more" id="todayWeekFlowMore"> 하나로 묶는다(순서 유지: 2문단 → 눈금 → 3문단).
 *                            · opts.short(기본 false = 전체 보기) · opts.onToggle(nextShort) 로 화면 상태를 알린다.
 *     applyShort(box, short) 상태만 반영(버튼 글자·aria-expanded·aria-label·more.hidden·카드 .v317-short).
 *     readState(box)         지금 카드의 상태를 읽는다(검증용): { short, label, expanded, hidden, moreId, ... }
 *
 * 원칙
 *  · 새 문장·새 점수·새 명리 규칙을 만들지 않는다. 기존 v3.15·v3.16 카드의 문단·눈금을 접고 펴기만 한다.
 *  · 기본은 지금까지처럼 전체 보기(문단 3개·눈금 모두 보임). 짧게 보기는 상태 칩 + 앞 7일 비교 한 줄 +
 *    첫 문단만 남기고 두 번째·세 번째 문단과 미니 눈금을 숨긴다.
 *  · 토글 상태는 화면 메모리(app.js `todayFlowShort`)에만 둔다 — localStorage·저장/백업 JSON 포맷을 건드리지 않는다.
 *    창 이동(이전/다음 주·날짜 입력·오늘로)·기록 모드에서 카드를 다시 그려도 app.js 가 같은 상태를 넘긴다.
 *  · 문장·숫자·색은 하나도 새로 만들지 않고 v3.15·v3.16 이 그린 DOM 만 옮기고 감춘다.
 */
(function (global) {
  'use strict';

  var NH = global.NOAH || (global.NOAH = {});
  var VERSION = '3.17.0';
  var SHORT_LABEL = '짧게 보기';
  var FULL_LABEL = '전체 보기';
  var MORE_ID = 'todayWeekFlowMore';
  var TOGGLE_ID = 'todayWeekFlowToggle';

  function labelFor(short) { return short ? FULL_LABEL : SHORT_LABEL; }
  function expandedFor(short) { return short ? 'false' : 'true'; }
  function ariaLabelFor(short) { return '7일 흐름 ' + labelFor(short); }
  function visibleParagraphs(short) { return short ? 1 : 3; }

  function cardOf(box) {
    if (!box) return null;
    if (box.id === 'todayWeekFlow' || (box.classList && box.classList.contains('v315-flow-card'))) return box;
    if (box.querySelector) return box.querySelector('#todayWeekFlow') || box.querySelector('.v315-flow-card');
    return null;
  }

  /* 접히는 부분(2문단 → 눈금 → 3문단)을 하나로 묶는다. 이미 묶여 있으면 그대로 돌려준다. */
  function ensureMore(box) {
    var more = box.querySelector('#' + MORE_ID) || box.querySelector('.v317-flow-more');
    if (more) return more;
    var paras = box.querySelectorAll('.v315-flow-p');
    if (!paras || paras.length < 2) return null;
    var gauge = box.querySelector('.v316-gauge-wrap');
    more = box.ownerDocument.createElement('div');
    more.className = 'v317-flow-more';
    more.id = MORE_ID;
    var p2 = paras[1];
    p2.parentNode.insertBefore(more, p2);
    more.appendChild(p2);
    if (gauge && gauge.parentNode !== more) more.appendChild(gauge);
    for (var i = 2; i < paras.length; i++) more.appendChild(paras[i]);
    return more;
  }

  /* 머리에 범위 + 토글 버튼 묶음(.v317-flow-head-r)을 만든다. 이미 있으면 그대로. */
  function ensureToggle(box, more, onToggle) {
    var head = box.querySelector('.v315-flow-head');
    if (!head) return null;
    var right = head.querySelector('.v317-flow-head-r');
    if (!right) {
      right = box.ownerDocument.createElement('div');
      right.className = 'v317-flow-head-r';
      var range = head.querySelector('.v315-flow-range');
      if (range) right.appendChild(range);
      head.appendChild(right);
    }
    var btn = right.querySelector('.v317-flow-toggle');
    if (!btn) {
      btn = box.ownerDocument.createElement('button');
      btn.type = 'button';
      btn.className = 'v317-flow-toggle';
      btn.id = TOGGLE_ID;
      btn.setAttribute('aria-controls', more.id || MORE_ID);
      btn.setAttribute('data-v317-toggle', '1');
      right.appendChild(btn);
      btn.addEventListener('click', function () {
        var nowShort = btn.getAttribute('aria-expanded') === 'false';
        var nextShort = !nowShort;
        applyShort(box, nextShort);
        if (typeof onToggle === 'function') {
          try { onToggle(nextShort); } catch (e) { /* 상태 콜백 실패는 화면을 막지 않는다 */ }
        }
      });
    }
    return btn;
  }

  function applyShort(box, short) {
    box = cardOf(box);
    if (!box) return false;
    var isShort = !!short;
    if (box.classList) box.classList.toggle('v317-short', isShort);
    var btn = box.querySelector('.v317-flow-toggle');
    var more = box.querySelector('#' + MORE_ID) || box.querySelector('.v317-flow-more');
    if (btn) {
      btn.textContent = labelFor(isShort);
      btn.setAttribute('aria-expanded', expandedFor(isShort));
      btn.setAttribute('aria-label', ariaLabelFor(isShort));
    }
    if (more) more.hidden = isShort;
    return true;
  }

  function mount(box, opts) {
    box = cardOf(box);
    if (!box) return false;
    var more = ensureMore(box);
    if (!more) return false;
    var o = opts || {};
    var btn = ensureToggle(box, more, o.onToggle);
    if (!btn) return false;
    applyShort(box, !!o.short);
    return true;
  }

  function readState(box) {
    box = cardOf(box);
    if (!box) return null;
    var btn = box.querySelector('.v317-flow-toggle');
    var more = box.querySelector('#' + MORE_ID) || box.querySelector('.v317-flow-more');
    var paras = box.querySelectorAll('.v315-flow-p');
    var gauge = box.querySelector('.v316-gauge-wrap');
    var shown = [];
    for (var i = 0; i < paras.length; i++) {
      var hidden = !!(more && more.hidden && more.contains(paras[i]));
      if (!hidden) shown.push(i);
    }
    return {
      version: VERSION,
      hasToggle: !!btn,
      label: btn ? String(btn.textContent || '').trim() : '',
      ariaExpanded: btn ? btn.getAttribute('aria-expanded') : null,
      ariaControls: btn ? btn.getAttribute('aria-controls') : null,
      ariaLabel: btn ? btn.getAttribute('aria-label') : null,
      short: !!(box.classList && box.classList.contains('v317-short')),
      moreHidden: more ? !!more.hidden : null,
      moreId: more ? more.id : null,
      moreHasP2: !!(more && paras[1] && more.contains(paras[1])),
      moreHasP3: !!(more && paras[2] && more.contains(paras[2])),
      moreHasGauge: !!(more && gauge && more.contains(gauge)),
      visibleParas: shown.length,
      gaugeHidden: !!(gauge && more && more.hidden),
      p1Outside: !!(paras[0] && more && !more.contains(paras[0])),
      chipOutside: !!(box.querySelector('.v315-flow-counts') && more && !more.contains(box.querySelector('.v315-flow-counts'))),
      cmpOutside: (function () {
        var cmp = box.querySelector('.v316-flow-cmp');
        return !cmp || (more && !more.contains(cmp));
      })()
    };
  }

  NH.SajuV317 = {
    VERSION: VERSION,
    SHORT_LABEL: SHORT_LABEL,
    FULL_LABEL: FULL_LABEL,
    MORE_ID: MORE_ID,
    TOGGLE_ID: TOGGLE_ID,
    labelFor: labelFor,
    expandedFor: expandedFor,
    ariaLabelFor: ariaLabelFor,
    visibleParagraphs: visibleParagraphs,
    mount: mount,
    applyShort: applyShort,
    readState: readState
  };
})(typeof window !== 'undefined' ? window : globalThis);
