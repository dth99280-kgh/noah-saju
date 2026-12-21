/* NOAH SAJU — v3.18 「7일 흐름」 하루씩 보기 목록
 * ------------------------------------------------------------------
 *   NOAH.SajuV318
 *     VERSION              3.18.0
 *     TOGGLE_ID            'todayWeekDaysToggle'
 *     LIST_ID              'todayWeekDaysList'
 *     CLOSED_LABEL         '하루씩 보기'   (접혀 있을 때 버튼이 하는 일)
 *     OPEN_LABEL           '하루씩 접기'   (펼쳐져 있을 때 버튼이 하는 일)
 *     adviceFor(tone)      v3.15 SajuV315._internal.centerLine 의 상태별 한 줄 조언(— 뒤)을 그대로 꺼내 쓴다.
 *                          (chung·hyeong·hap·neutral 4가지 · 새 문장 0 · v315 없으면 같은 기존 문장)
 *     rowsFor(model)       model.days(지금 7일 창) → 줄 7개 데이터.
 *                          날짜·요일 라벨 · 상태(tag·tone) · 오늘(isToday) · 지금 보는 날(isCenter) ·
 *                          조언(adviceFor) · aria 라벨.
 *     rowsHTML(model)      줄 7개 HTML — <ul id="todayWeekDaysList"> 안 <button type="button" class="v318-day-row">.
 *                          44px 이상 터치 · data-v318-date · data-v318-tone · aria-pressed(지금 보는 날) ·
 *                          오늘이면 aria-current="date" · 오늘 배지 · 상태 점·칩 · 한 줄 조언.
 *     mount(box, opts)     v3.15~v3.17 이 그린 #todayWeekFlow 카드에 「하루씩 보기」 토글·7줄 목록을 단다.
 *                            · v3.17 접히는 부분(#todayWeekFlowMore · .v317-flow-more) 맨 아래(3문단 뒤)에 넣는다.
 *                              v3.17 「짧게 보기」에서는 그 부분이 통째로 hidden 이 되어 토글·목록도 함께 숨는다.
 *                            · opts.model · opts.open(기본 false = 접힘) · opts.onToggle(nextOpen) ·
 *                              opts.onPick(dateStr) — 지금 보는 날 줄은 무시(스트립과 같은 규칙).
 *     applyOpen(box, open) 상태만 반영(버튼 글자·aria-expanded·aria-label·목록 hidden·카드 .v318-open).
 *     readState(box)       지금 카드의 상태를 읽는다(검증용): { open, label, ariaExpanded, rows, ... }
 *
 * 원칙
 *  · 새 명리 규칙·점수·확률·등급·새 문장을 만들지 않는다. model.days 의 기존 상태(tone·tag)와
 *    v3.15 centerLine 의 상태별 한 줄 조언만 그대로 쓴다.
 *  · 날짜 이동은 app.js 의 기존 renderTodayBody 를 부른다(새 계산 없음).
 *  · 펼침 상태는 화면 메모리(app.js todayFlowDayOpen)에만 둔다 — localStorage·저장/백업 JSON 포맷을
 *    건드리지 않는다. 새로고침하면 접힘 기본으로 돌아온다.
 */
(function (global) {
  'use strict';

  var NH = global.NOAH || (global.NOAH = {});
  var VERSION = '3.18.0';
  var TOGGLE_ID = 'todayWeekDaysToggle';
  var LIST_ID = 'todayWeekDaysList';
  var CLOSED_LABEL = '하루씩 보기';
  var OPEN_LABEL = '하루씩 접기';

  var TAG = { chung: '부딪힘', hyeong: '답답', hap: '묶임', neutral: '무난' };
  /* v3.15 SajuV315._internal.centerLine 의 상태별 꼬리와 같은 기존 문장 — v315 를 읽지 못할 때만 쓴다 */
  var FALLBACK_ADVICE = {
    chung: '약속 시간과 조건을 한 번 더 확인해 보세요.',
    hyeong: '말이나 서류는 한 번 더 읽고 넘기세요.',
    hap: '겹치는 약속이 없는지 한 줄만 메모해 두세요.',
    neutral: '부담 없이 하던 일을 이어 가 보세요.'
  };

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function textOf(el) {
    return el ? String(el.textContent || '').replace(/\s+/g, ' ').trim() : '';
  }

  /* v3.15 의 기존 상태별 한 줄 조언을 그대로 — centerLine 의 ' — ' 뒤만 꺼낸다 */
  function adviceFor(tone) {
    var key = (tone && FALLBACK_ADVICE[tone] != null) ? tone : 'neutral';
    var V315 = NH.SajuV315;
    if (V315 && V315._internal && typeof V315._internal.centerLine === 'function') {
      try {
        var line = V315._internal.centerLine({ centerDay: { isToday: false, label: '', day: '', key: key } });
        var cut = String(line || '').lastIndexOf(' — ');
        if (cut >= 0) {
          var tail = line.slice(cut + 3);
          if (tail) return tail;
        }
      } catch (e) { /* 아래 기존 문장으로 */ }
    }
    return FALLBACK_ADVICE[key];
  }

  function ariaFor(r) {
    var parts = [r.label, r.tag];
    if (r.isToday) parts.push('오늘');
    if (r.isViewing) parts.push('지금 보는 날');
    return parts.join(', ') + (r.advice ? '. ' + r.advice : '');
  }

  /* 지금 7일 창(model.days) → 줄 7개 */
  function rowsFor(model) {
    if (!model || !model.days || !model.days.length) return [];
    var days = model.days;
    var hasCenter = days.some(function (d) { return !!(d && d.isCenter); });
    var mid = Math.floor(days.length / 2);
    return days.map(function (d, i) {
      var tone = (d && d.tone && TAG[d.tone]) ? d.tone : 'neutral';
      var tag = (d && d.tag) ? String(d.tag) : TAG[tone];
      var isViewing = hasCenter ? !!(d && d.isCenter) : (i === mid);
      var label = String((d && (d.label || d.mmdd)) || '').trim();
      var advice = adviceFor(tone);
      var r = {
        index: i,
        date: (d && d.date) || '',
        label: label,
        weekday: (d && d.weekday) || '',
        tone: tone,
        tag: tag,
        isToday: !!(d && d.isToday),
        isViewing: isViewing,
        advice: advice
      };
      r.ariaLabel = ariaFor(r);
      return r;
    });
  }

  function toggleHTML() {
    return '<button type="button" class="v318-day-toggle" id="' + TOGGLE_ID + '"' +
      ' aria-expanded="false" aria-controls="' + LIST_ID + '" aria-label="7일 하루씩 보기">' + CLOSED_LABEL + '</button>';
  }

  function rowsHTML(model) {
    var rows = rowsFor(model);
    if (!rows.length) return '';
    var html = '<ul class="v318-day-list" id="' + LIST_ID + '" aria-label="7일 하루씩 보기 — 날짜를 누르면 그 날의 운세로 바뀝니다" hidden>';
    rows.forEach(function (r) {
      html += '<li class="v318-day-li">' +
        '<button type="button" class="v318-day-row' + (r.isViewing ? ' is-viewing' : '') + (r.isToday ? ' is-today' : '') + '"' +
        ' data-v318-date="' + esc(r.date) + '" data-v318-tone="' + esc(r.tone) + '"' +
        ' aria-pressed="' + (r.isViewing ? 'true' : 'false') + '"' +
        (r.isToday ? ' aria-current="date"' : '') +
        ' aria-label="' + esc(r.ariaLabel) + '">' +
        '<span class="v318-day-head">' +
        '<span class="v318-day-date">' + esc(r.label) + '</span>' +
        (r.isToday ? '<span class="v318-day-badge">오늘</span>' : '') +
        '<span class="v318-day-chip"><i class="v318-day-dot" aria-hidden="true"></i>' + esc(r.tag) + '</span>' +
        '</span>' +
        (r.advice ? '<span class="v318-day-advice">' + esc(r.advice) + '</span>' : '') +
        '</button></li>';
    });
    html += '</ul>';
    return html;
  }

  function cardOf(box) {
    if (!box) return null;
    if (box.id === 'todayWeekFlow' || (box.classList && box.classList.contains('v315-flow-card'))) return box;
    if (box.querySelector) return box.querySelector('#todayWeekFlow') || box.querySelector('.v315-flow-card');
    return null;
  }

  /* v3.17 접히는 부분이 있으면 그 안 맨 아래(3문단 뒤)에 넣는다 — 짧게 보기에서 함께 숨는다 */
  function hostOf(box) {
    return box.querySelector('#todayWeekFlowMore') || box.querySelector('.v317-flow-more') || box;
  }

  function applyOpen(box, open) {
    box = cardOf(box);
    if (!box) return false;
    var isOpen = !!open;
    if (box.classList) box.classList.toggle('v318-open', isOpen);
    var wrap = box.querySelector('.v318-day-wrap');
    if (wrap && wrap.classList) wrap.classList.toggle('v318-open', isOpen);
    var btn = box.querySelector('.v318-day-toggle');
    var list = box.querySelector('#' + LIST_ID);
    if (btn) {
      btn.textContent = isOpen ? OPEN_LABEL : CLOSED_LABEL;
      btn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
      btn.setAttribute('aria-label', isOpen ? '7일 하루씩 접기' : '7일 하루씩 보기');
    }
    if (list) list.hidden = !isOpen;
    return true;
  }

  function mount(box, opts) {
    box = cardOf(box);
    if (!box) return false;
    var o = opts || {};
    var model = o.model;
    var rows = rowsFor(model);
    if (!rows.length) return false;
    var old = box.querySelector('.v318-day-wrap');
    if (old && old.parentNode) old.parentNode.removeChild(old);
    var host = hostOf(box);
    var wrap = box.ownerDocument.createElement('div');
    wrap.className = 'v318-day-wrap';
    wrap.innerHTML = toggleHTML() + rowsHTML(model);
    host.appendChild(wrap);
    var btn = wrap.querySelector('.v318-day-toggle');
    var list = wrap.querySelector('#' + LIST_ID);
    if (btn) {
      btn.addEventListener('click', function () {
        var nextOpen = btn.getAttribute('aria-expanded') !== 'true';
        applyOpen(box, nextOpen);
        if (typeof o.onToggle === 'function') {
          try { o.onToggle(nextOpen); } catch (e) { /* 상태 콜백 실패는 화면을 막지 않는다 */ }
        }
      });
    }
    if (list) {
      var center = String(model.center || '');
      Array.prototype.forEach.call(list.querySelectorAll('.v318-day-row'), function (row) {
        row.addEventListener('click', function () {
          var dateStr = row.getAttribute('data-v318-date') || '';
          if (!dateStr) return;
          if (center && dateStr === center) return; /* 지금 보는 날 줄은 그대로 */
          if (typeof o.onPick === 'function') {
            try { o.onPick(dateStr); } catch (e) { /* 이동 실패는 화면을 막지 않는다 */ }
          }
        });
      });
    }
    applyOpen(box, !!o.open);
    return true;
  }

  function readState(box) {
    box = cardOf(box);
    if (!box) return null;
    var wrap = box.querySelector('.v318-day-wrap');
    var btn = box.querySelector('.v318-day-toggle');
    var list = box.querySelector('#' + LIST_ID);
    var more = box.querySelector('#todayWeekFlowMore') || box.querySelector('.v317-flow-more');
    var rows = [];
    Array.prototype.forEach.call(box.querySelectorAll('.v318-day-row'), function (r) {
      var b = r.getBoundingClientRect();
      rows.push({
        date: r.getAttribute('data-v318-date') || '',
        tone: r.getAttribute('data-v318-tone') || '',
        label: textOf(r.querySelector('.v318-day-date')),
        tag: (function () {
          var chip = r.querySelector('.v318-day-chip');
          if (!chip) return '';
          var c = chip.cloneNode(true);
          var dot = c.querySelector('.v318-day-dot');
          if (dot && dot.parentNode) dot.parentNode.removeChild(dot);
          return textOf(c);
        })(),
        advice: textOf(r.querySelector('.v318-day-advice')),
        isToday: r.classList.contains('is-today'),
        hasTodayBadge: !!r.querySelector('.v318-day-badge'),
        todayBadge: textOf(r.querySelector('.v318-day-badge')),
        isViewing: r.classList.contains('is-viewing'),
        ariaPressed: r.getAttribute('aria-pressed'),
        ariaCurrent: r.getAttribute('aria-current'),
        ariaLabel: r.getAttribute('aria-label') || '',
        tagName: r.tagName,
        type: r.getAttribute('type'),
        rect: { w: Math.round(b.width), h: Math.round(b.height) }
      });
    });
    return {
      version: VERSION,
      hasWrap: !!wrap,
      hasToggle: !!btn,
      toggleId: btn ? btn.id : null,
      toggleTag: btn ? btn.tagName : null,
      toggleType: btn ? btn.getAttribute('type') : null,
      label: btn ? textOf(btn) : '',
      ariaExpanded: btn ? btn.getAttribute('aria-expanded') : null,
      ariaControls: btn ? btn.getAttribute('aria-controls') : null,
      ariaLabel: btn ? btn.getAttribute('aria-label') : null,
      open: !!(box.classList && box.classList.contains('v318-open')),
      listHidden: list ? !!list.hidden : null,
      listVisible: !!(list && list.getClientRects && list.getClientRects().length > 0),
      toggleVisible: !!(btn && btn.getClientRects && btn.getClientRects().length > 0),
      toggleRect: (function () {
        if (!btn) return null;
        var b = btn.getBoundingClientRect();
        return { w: Math.round(b.width), h: Math.round(b.height) };
      })(),
      listId: list ? list.id : null,
      wrapperInsideMore: !!(wrap && more && more.contains(wrap)),
      toggleInsideMore: !!(btn && more && more.contains(btn)),
      listInsideMore: !!(list && more && more.contains(list)),
      rowCount: rows.length,
      rows: rows
    };
  }

  NH.SajuV318 = {
    VERSION: VERSION,
    TOGGLE_ID: TOGGLE_ID,
    LIST_ID: LIST_ID,
    CLOSED_LABEL: CLOSED_LABEL,
    OPEN_LABEL: OPEN_LABEL,
    adviceFor: adviceFor,
    rowsFor: rowsFor,
    rowsHTML: rowsHTML,
    mount: mount,
    applyOpen: applyOpen,
    readState: readState
  };
})(typeof window !== 'undefined' ? window : globalThis);
