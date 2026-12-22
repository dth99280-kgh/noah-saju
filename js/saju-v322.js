/* NOAH SAJU — v3.22 「하루씩 보기」 줄 aria-label 에 부합 배지 값 반영
 * ------------------------------------------------------------------
 *   NOAH.SajuV322
 *     VERSION               3.22.0
 *     labelWithFit(label, fit)
 *                           v3.20 이 만든 줄 aria-label 앞머리
 *                           `12.22 (화), 답답, 오늘, 지금 보는 날. …` 의 주제 칩 뒤에
 *                           부합 값(`부합`·`부분 부합`·`혼재`·`어긋남`·`견제`·`중립`)을 넣는다.
 *                           → `12.22 (화), 답답, 어긋남, 오늘, 지금 보는 날. …`
 *                           · 값이 없으면 원래 글자 그대로 · 마침표 뒤 본문은 건드리지 않는다
 *     enhanceFlow(box)      V321.enhanceFlow 로 배지를 붙인 뒤, data-v319-fit 이 있는 줄의
 *                           aria-label 에 같은 값을 넣는다. 두 번 실행해도 한 번만 들어간다.
 *                           · V320 이 aria-label 을 다시 쓰면(쉬운 말만 보기 토글 등)
 *                             그 새 기본 글 위에 다시 값을 얹는다(data-v322-aria-base/out).
 *     readFlowAria(box)     줄마다 { date, fit, aria, applied } 읽기(검증용)
 *
 * 원칙
 *  · 계산 엔진·점수·명리 규칙·저장(localStorage)을 건드리지 않는다.
 *  · 보이는 배지 글자(span.v321-fit)와 aria-label 값은 언제나 같은 data-v319-fit 이다.
 *  · 같은 날짜·같은 사주 → 언제나 같은 결과(결정적 · 무작위 없음).
 */

(function (global) {
  'use strict';

  var NH = global.NOAH || (global.NOAH = {});
  var VERSION = '3.22.0';
  var ROW_CLASS = 'v318-day-row';
  var BASE_ATTR = 'data-v322-aria-base';
  var OUT_ATTR = 'data-v322-aria-out';
  var FIT_ATTR = 'data-v322-aria-fit';

  function textOf(el) {
    return el ? String(el.textContent || '').replace(/\s+/g, ' ').trim() : '';
  }

  function cardOf(box) {
    if (!box) return null;
    if (box.id === 'todayWeekFlow' || (box.classList && box.classList.contains('v315-flow-card'))) return box;
    if (box.querySelector) return box.querySelector('#todayWeekFlow') || box.querySelector('.v315-flow-card');
    return box;
  }

  /* `12.22 (화), 답답, 오늘, 지금 보는 날. 조언…` → 주제 칩 뒤에 fit 삽입 */
  function labelWithFit(label, fit) {
    var base = String(label == null ? '' : label);
    var f = String(fit == null ? '' : fit).replace(/\s+/g, ' ').trim();
    if (!base || !f) return base;
    var cut = base.indexOf('. ');
    var head = cut >= 0 ? base.slice(0, cut) : base;
    var tail = cut >= 0 ? base.slice(cut) : '';
    var parts = head.split(', ');
    if (parts.length >= 3 && parts[2] === f) return base;
    if (parts.length >= 2) parts.splice(2, 0, f);
    else parts.push(f);
    return parts.join(', ') + tail;
  }

  /* V321.enhanceFlow 로 배지를 맞춘 뒤 줄 aria-label 에 fit 값을 얹는다 */
  function enhanceFlow(box) {
    box = cardOf(box);
    if (!box || !box.querySelectorAll) return 0;
    var V321 = NH.SajuV321;
    if (V321 && typeof V321.enhanceFlow === 'function') {
      try { V321.enhanceFlow(box); } catch (e) { /* 배지는 v3.21 에 그대로 맡긴다 */ }
    }
    var rows = box.querySelectorAll('.' + ROW_CLASS);
    var hit = 0;
    Array.prototype.forEach.call(rows, function (row) {
      var fit = String(row.getAttribute('data-v319-fit') || '').replace(/\s+/g, ' ').trim();
      var cur = row.getAttribute('aria-label') || '';
      var lastOut = row.getAttribute(OUT_ATTR) || '';
      var storedBase = row.getAttribute(BASE_ATTR) || '';
      /* 지난번에 우리가 쓴 그대로이면 저장해 둔 기본 글에서, V320 이 다시 썼으면 그 글에서 시작 */
      var base = (lastOut && cur === lastOut) ? storedBase : cur;
      if (!fit) {
        if (lastOut && cur === lastOut && storedBase) row.setAttribute('aria-label', storedBase);
        row.removeAttribute(BASE_ATTR);
        row.removeAttribute(OUT_ATTR);
        row.removeAttribute(FIT_ATTR);
        return;
      }
      if (!base) return;
      var out = labelWithFit(base, fit);
      if (!out) return;
      row.setAttribute('aria-label', out);
      row.setAttribute(BASE_ATTR, base);
      row.setAttribute(OUT_ATTR, out);
      row.setAttribute(FIT_ATTR, fit);
      hit += 1;
    });
    return hit;
  }

  function readFlowAria(box) {
    box = cardOf(box);
    if (!box || !box.querySelectorAll) return [];
    return Array.prototype.map.call(box.querySelectorAll('.' + ROW_CLASS), function (row) {
      var el = row.querySelector('.v321-fit');
      return {
        date: row.getAttribute('data-v320-date') || row.getAttribute('data-v318-date') || '',
        fit: row.getAttribute('data-v319-fit') || '',
        badge: el ? textOf(el) : '',
        aria: row.getAttribute('aria-label') || '',
        applied: row.getAttribute(FIT_ATTR) || ''
      };
    });
  }

  NH.SajuV322 = {
    VERSION: VERSION,
    BASE_ATTR: BASE_ATTR,
    OUT_ATTR: OUT_ATTR,
    FIT_ATTR: FIT_ATTR,
    labelWithFit: labelWithFit,
    enhanceFlow: enhanceFlow,
    readFlowAria: readFlowAria
  };
})(typeof window !== 'undefined' ? window : globalThis);
