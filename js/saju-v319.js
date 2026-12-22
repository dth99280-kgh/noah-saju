/* NOAH SAJU — v3.19 「7일 흐름」 하루씩 보기 — 날별 고유 한 줄
 * ------------------------------------------------------------------
 *   NOAH.SajuV319
 *     VERSION              3.19.0
 *     META_CLASS           'v319-day-meta'   (예: '경오일 · 겁재·편관')
 *     SEP_CLASS            'v319-day-sep'    (' — ')
 *     TIP_CLASS            'v319-day-tip'    (그 날의 기존 행동 조언)
 *     detailsFor(model, opts)  7일 창(model.days) → 줄 7개 데이터.
 *                          · 그 날의 일진 간지·천간/지지 십성은 기존 SajuTimeline.sevenDays 결과를 그대로 읽는다.
 *                          · 그 날의 행동 조언은 기존 SajuTimeline.dayFortune(...).do[0] 을 그대로 쓴다.
 *                          · 엔진 값이 없으면(테스트의 합성 모델 등) model.days[].ko 와 v3.18 상태별 조언으로만 만든다.
 *                          · 한 줄 = '{간지}일 · {천간 십성}·{지지 십성} — {그 날의 행동 조언}'
 *     enhance(box, opts)        v3.18 SajuV318.mount 가 그린 7줄 각각의 .v318-day-advice 를
 *                          위 날별 고유 한 줄로 바꾸고 data-v319-* · aria-label 을 갱신한다.
 *                          접힘·44px·aria-expanded·날짜 클릭 이동 등 v3.18 동작·DOM 구조는 그대로 둔다.
 *     mount(box, opts)     v3.18 mount → v3.19 enhance 순서로 부른다.
 *     readState(box)       v3.18 readState + 줄마다 { ganji, stemGod, branchGod, meta, tip, line, source }.
 *
 * 원칙
 *  · 새 명리 규칙·점수·확률·등급·새 문장을 만들지 않는다.
 *    기존 계산 결과(간지·십성·관계 상태·그 날의 '하면 좋은 일' 첫 항목)만 조합해 노출한다.
 *  · 같은 날짜·같은 사주 → 언제나 같은 문장(결정적 · 무작위 없음).
 *  · 날짜 이동은 app.js 의 기존 renderTodayBody 를 그대로 부른다(새 계산 없음).
 *  · 저장(localStorage)·백업 JSON 포맷을 건드리지 않는다.
 */
(function (global) {
  'use strict';

  var NH = global.NOAH || (global.NOAH = {});
  var VERSION = '3.19.0';
  var META_CLASS = 'v319-day-meta';
  var SEP_CLASS = 'v319-day-sep';
  var TIP_CLASS = 'v319-day-tip';
  var TIP_SOURCE = 'dayFortune';
  var FALLBACK_SOURCE = 'tone';

  var TAG = { chung: '부딪힘', hyeong: '답답', hap: '묶임', neutral: '무난' };
  /* v3.18 이 v3.15 centerLine 꼬리에서 꺼내 쓰던 상태별 조언과 같은 기존 문장 — 엔진 값이 없을 때만 쓴다 */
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

  function cardOf(box) {
    if (!box) return null;
    if (box.id === 'todayWeekFlow' || (box.classList && box.classList.contains('v315-flow-card'))) return box;
    if (box.querySelector) return box.querySelector('#todayWeekFlow') || box.querySelector('.v315-flow-card');
    return null;
  }

  /* v3.18 상태별 조언(기존 v3.15 centerLine 꼬리) — v3.19 에서는 엔진 값이 없을 때의 fallback */
  function toneAdvice(tone) {
    var V318 = NH.SajuV318;
    if (V318 && typeof V318.adviceFor === 'function') {
      try {
        var a = V318.adviceFor(tone);
        if (a) return a;
      } catch (e) { /* 아래 기존 문장으로 */ }
    }
    var key = (tone && FALLBACK_ADVICE[tone] != null) ? tone : 'neutral';
    return FALLBACK_ADVICE[key];
  }

  /* '{간지}일 · {천간 십성}·{지지 십성}' — 없는 조각은 건너뛴다 */
  function metaFor(ko, stemGod, branchGod) {
    var parts = [];
    if (ko) parts.push(String(ko) + '일');
    var gods = [];
    if (stemGod) gods.push(String(stemGod));
    if (branchGod) gods.push(String(branchGod));
    if (gods.length) parts.push(gods.join('·'));
    return parts.join(' · ');
  }

  function endsSentence(s) {
    return /[.?!]$/.test(String(s || '').trim());
  }

  /* 지금 7일 창(model.days) → 날별 고유 한 줄 7개 데이터 */
  function detailsFor(model, opts) {
    if (!model || !model.days || !model.days.length) return [];
    var o = opts || {};
    var days = model.days;
    var TL = NH.SajuTimeline;
    var V313 = NH.SajuV313;

    /* 기존 엔진(sevenDays)으로 그 창의 일진 간지·천간/지지 십성을 다시 읽는다 — 새 계산 없음 */
    var seven = null;
    if (o.result && o.analysis && TL && typeof TL.sevenDays === 'function' && V313 && V313.parseDate) {
      var startP = V313.parseDate(model.start || (days[0] && days[0].date) || '');
      if (startP) {
        try { seven = TL.sevenDays(o.result, o.analysis, startP); } catch (e) { seven = null; }
      }
    }
    var byDate = {};
    (seven || []).forEach(function (s) { if (s && s.date) byDate[s.date] = s; });

    var hasCenter = days.some(function (d) { return !!(d && d.isCenter); });
    var mid = Math.floor(days.length / 2);

    return days.map(function (d, i) {
      var tone = (d && d.tone && TAG[d.tone]) ? d.tone : 'neutral';
      var tag = (d && d.tag) ? String(d.tag) : TAG[tone];
      var isViewing = hasCenter ? !!(d && d.isCenter) : (i === mid);
      var label = String((d && (d.label || d.mmdd)) || '').trim();
      var dateStr = (d && d.date) || '';
      var raw = byDate[dateStr] || (seven && seven[i]) || null;

      var ko = (raw && raw.ko) ? String(raw.ko) : String((d && d.ko) || '');
      var stemGod = (raw && raw.stemGod) ? String(raw.stemGod) : '';
      var branchGod = (raw && raw.branchGod) ? String(raw.branchGod) : '';

      /* 기존 오늘의 운세 엔진이 그 날 계산하는 테마·할 일 첫 항목을 그대로 읽는다 */
      var df = null;
      if (raw && o.result && o.analysis && TL && typeof TL.dayFortune === 'function' && V313 && V313.parseDate) {
        var parts = V313.parseDate(dateStr);
        if (parts) {
          try { df = TL.dayFortune(o.result, o.analysis, parts); } catch (e) { df = null; }
        }
      }
      var themeTitle = (df && df.theme && df.theme.title) ? String(df.theme.title) : '';
      var fit = (df && df.fit && df.fit.verdict) ? String(df.fit.verdict) : '';
      var tip = '';
      if (df && df.do && df.do.length && df.do[0]) tip = String(df.do[0]).trim();
      var source = tip ? TIP_SOURCE : FALLBACK_SOURCE;
      var advice = tip || toneAdvice(tone);

      var meta = metaFor(ko, stemGod, branchGod);
      var line = meta ? (meta + ' — ' + advice) : advice;
      var headParts = [label, tag];
      if (d && d.isToday) headParts.push('오늘');
      if (isViewing) headParts.push('지금 보는 날');
      var ariaLabel = headParts.join(', ') + '. ' + line + (endsSentence(line) ? '' : '.');

      return {
        index: i,
        date: dateStr,
        label: label,
        weekday: (d && d.weekday) || '',
        tone: tone,
        tag: tag,
        isToday: !!(d && d.isToday),
        isViewing: isViewing,
        ko: ko,
        hanja: (raw && raw.hanja) ? String(raw.hanja) : String((d && d.hanja) || ''),
        stemGod: stemGod,
        branchGod: branchGod,
        themeTitle: themeTitle,
        fit: fit,
        tip: tip,
        advice: advice,
        source: source,
        meta: meta,
        line: line,
        ariaLabel: ariaLabel
      };
    });
  }

  /* v3.18 이 그린 7줄을 날별 고유 한 줄로 바꾼다(DOM 구조·접힘·클릭 핸들러는 그대로) */
  function enhance(box, opts) {
    box = cardOf(box);
    if (!box) return false;
    var o = opts || {};
    var list = box.querySelector('#todayWeekDaysList');
    if (!list) return false;
    var details = detailsFor(o.model, o);
    if (!details.length) return false;
    var byDate = {};
    details.forEach(function (d) { if (d.date) byDate[d.date] = d; });
    var rows = list.querySelectorAll('.v318-day-row');
    if (!rows.length) return false;
    var hit = 0;
    Array.prototype.forEach.call(rows, function (row, i) {
      var dateStr = row.getAttribute('data-v318-date') || '';
      var d = byDate[dateStr] || details[i];
      if (!d) return;
      row.setAttribute('data-v319-date', d.date);
      row.setAttribute('data-v319-ganji', d.ko);
      row.setAttribute('data-v319-stem-god', d.stemGod);
      row.setAttribute('data-v319-branch-god', d.branchGod);
      row.setAttribute('data-v319-theme', d.themeTitle);
      row.setAttribute('data-v319-fit', d.fit);
      row.setAttribute('data-v319-source', d.source);
      var adv = row.querySelector('.v318-day-advice');
      if (adv) {
        adv.innerHTML = (d.meta ? '<span class="' + META_CLASS + '">' + esc(d.meta) + '</span>' +
          '<span class="' + SEP_CLASS + '"> — </span>' : '') +
          '<span class="' + TIP_CLASS + '">' + esc(d.advice) + '</span>';
      }
      row.setAttribute('aria-label', d.ariaLabel);
      hit += 1;
    });
    return hit > 0;
  }

  /* v3.18 mount 뒤 v3.19 enhance — app.js 와 검증에서 함께 쓴다 */
  function mount(box, opts) {
    var V318 = NH.SajuV318;
    var o = opts || {};
    var base = false;
    if (V318 && typeof V318.mount === 'function') {
      try { base = V318.mount(box, o); } catch (e) { base = false; }
    }
    var up = false;
    try { up = enhance(box, o); } catch (e) { up = false; }
    return base || up;
  }

  function readState(box) {
    box = cardOf(box);
    if (!box) return null;
    var V318 = NH.SajuV318;
    var base = (V318 && typeof V318.readState === 'function') ? V318.readState(box) : null;
    if (!base) return null;
    var rowsEl = box.querySelectorAll('.v318-day-row');
    (base.rows || []).forEach(function (r, i) {
      var el = rowsEl[i];
      if (!el) return;
      r.ganji = el.getAttribute('data-v319-ganji') || '';
      r.stemGod = el.getAttribute('data-v319-stem-god') || '';
      r.branchGod = el.getAttribute('data-v319-branch-god') || '';
      r.themeTitle = el.getAttribute('data-v319-theme') || '';
      r.fit = el.getAttribute('data-v319-fit') || '';
      r.source = el.getAttribute('data-v319-source') || '';
      r.meta = textOf(el.querySelector('.' + META_CLASS));
      r.tip = textOf(el.querySelector('.' + TIP_CLASS));
      r.line = textOf(el.querySelector('.v318-day-advice'));
      r.hasMeta = !!el.querySelector('.' + META_CLASS);
      r.hasTip = !!el.querySelector('.' + TIP_CLASS);
      r.adviceRectH = (function () {
        var a = el.querySelector('.v318-day-advice');
        if (!a) return 0;
        var b = a.getBoundingClientRect();
        return Math.round(b.height);
      })();
    });
    base.v318Version = base.version;
    base.version = VERSION;
    return base;
  }

  NH.SajuV319 = {
    VERSION: VERSION,
    META_CLASS: META_CLASS,
    SEP_CLASS: SEP_CLASS,
    TIP_CLASS: TIP_CLASS,
    TIP_SOURCE: TIP_SOURCE,
    FALLBACK_SOURCE: FALLBACK_SOURCE,
    toneAdvice: toneAdvice,
    metaFor: metaFor,
    detailsFor: detailsFor,
    enhance: enhance,
    mount: mount,
    readState: readState
  };
})(typeof window !== 'undefined' ? window : globalThis);
