/* NOAH SAJU — v3.16 「앞 7일과 비교 한 줄 · 보고 있는 날 미니 눈금」
 * ------------------------------------------------------------------
 *   NOAH.SajuV316
 *     VERSION                       3.16.0
 *     prevRange(model)              지금 보고 있는 7일 창(model.start ~ model.end)의 바로 앞 7일
 *                                   (첫날 −7일 ~ 첫날 −1일)의 날짜 범위와 라벨(12.12 ~ 12.18).
 *                                   지원 기간(1900~2050) 밖이거나 날짜가 잘못되면 null.
 *     prevDays(model, result, analysis)
 *                                   기존 NOAH.SajuTimeline.sevenDays(result, analysis, 앞 창 첫날)를
 *                                   날짜 인자로 한 번 불러 앞 7일의 원래 값(relations)을 가져온다.
 *                                   sevenDays가 범위 밖 날짜를 오늘로 조용히 바꿔 돌려주는 경우가 있어
 *                                   돌려받은 7개 날짜가 기대한 앞 7일과 하루도 어긋나지 않는지 확인한다.
 *                                   다르면 null(그 줄만 생략).
 *     buildCompare(model, prevRaw)  지금 창의 상태별 날 수(V315.summarize)와 앞 7일의 상태별 날 수
 *                                   (SajuV313.tagOf)를 견주어 한 줄 문장을 만든다.
 *                                     같은 흐름 → '앞의 7일과 같은 흐름이에요'
 *                                     한쪽만 변화 → '앞의 7일(12.12 ~ 12.18)보다 묶임 2일 늘었어요'
 *                                     둘 다 변화 → '앞의 7일(12.12 ~ 12.18)보다 묶임 2일 늘고 무난 1일 줄었어요'
 *                                   상태 순서는 V315.STATES(무거운 순 부딪힘→답답→묶임→무난), 새 점수·규칙 없음.
 *     compareWithPrev(model, result, analysis)  prevDays → buildCompare. 계산 불가면 null.
 *     compareHTML(cmp)              비교 한 줄 HTML — <p class="v316-flow-cmp" data-v316-cmp="…">, 터치 요소 없음.
 *     gaugeHTML(model)              7칸 미니 눈금 HTML — 칸마다 그 날 상태 색 점 + 날짜(일) 숫자,
 *                                   지금 보고 있는 날(가운데 칸, isCenter)을 is-viewing으로 강조.
 *                                   읽는 표시(role="img" + aria-label, 버튼·클릭 없음).
 *     enhanceFlowHTML(html, model, cmp)
 *                                   V315.flowHTML(flow) 결과에 비교 한 줄(칩 아래)과 미니 눈금(보고 있는 날
 *                                   문장이 든 3문단 바로 위)을 끼워 넣는다. v315.js 는 손대지 않는다.
 *
 * 원칙
 *  · 점수·확률·등급·새 명리 규칙을 만들지 않는다. 지금 창은 model.days[].tone, 앞 창은 이미 있던
 *    sevenDays의 relations를 v3.13 tagOf로 4상태로 옮긴 값만 센다.
 *  · 같은 입력·같은 날짜면 언제나 같은 문장(결정적).
 *  · 날짜 라벨은 v315 카드와 같은 'MM.DD'만 쓴다.
 */
(function (global) {
  'use strict';

  var NH = global.NOAH || (global.NOAH = {});
  var VERSION = '3.16.0';
  var PREV_SHIFT = -7;
  var MIN_YEAR = 1900;
  var MAX_YEAR = 2050;

  function pad2(n) { return (n < 10 ? '0' : '') + n; }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  var FALLBACK_STATES = [
    { key: 'chung', tone: 'chung', tag: '부딪힘' },
    { key: 'hyeong', tone: 'hyeong', tag: '답답' },
    { key: 'hap', tone: 'hap', tag: '묶임' },
    { key: 'neutral', tone: 'neutral', tag: '무난' }
  ];
  var TAG = { chung: '부딪힘', hyeong: '답답', hap: '묶임', neutral: '무난' };

  function states() {
    var V315 = NH.SajuV315;
    return (V315 && V315.STATES && V315.STATES.length) ? V315.STATES : FALLBACK_STATES;
  }

  /* 지원 기간(타임라인 checkDate와 같은 1900~2050년) 안의 실제 있는 날짜인가 */
  function inRange(p) {
    if (!p || !p.year || !p.month || !p.day) return false;
    if (p.year < MIN_YEAR || p.year > MAX_YEAR) return false;
    var L = NH.Lunar;
    if (L && L.checkSolar) {
      try { return !L.checkSolar(p.year, p.month, p.day); } catch (e) { return false; }
    }
    return true;
  }

  /* 지금 7일 창 바로 앞 7일 = 첫날 −7일 ~ 첫날 −1일 */
  function prevRange(model) {
    var V313 = NH.SajuV313;
    if (!V313 || !V313.parseDate || !V313.shiftParts || !V313.dateKey) return null;
    if (!model || !model.start) return null;
    var firstParts = V313.parseDate(model.start);
    if (!firstParts) return null;
    var startParts = V313.shiftParts(firstParts, PREV_SHIFT);
    var endParts = V313.shiftParts(firstParts, -1);
    if (!inRange(startParts) || !inRange(endParts)) return null;
    return {
      startParts: startParts,
      endParts: endParts,
      startKey: V313.dateKey(startParts),
      endKey: V313.dateKey(endParts),
      label: pad2(startParts.month) + '.' + pad2(startParts.day) + ' ~ ' + pad2(endParts.month) + '.' + pad2(endParts.day)
    };
  }

  /* 기존 SajuTimeline.sevenDays를 앞 7일 첫날로 한 번 불러 온다.
     범위 밖이면 sevenDays가 오늘부터 7일을 돌려주므로, 날짜가 앞 7일과 정확히 같은지 확인한다. */
  function prevDays(model, result, analysis) {
    var range = prevRange(model);
    if (!range) return null;
    var TL = NH.SajuTimeline;
    var V313 = NH.SajuV313;
    if (!TL || !TL.sevenDays || !result || !analysis || !V313 || !V313.shiftParts || !V313.parseDate) return null;
    var raw = null;
    try { raw = TL.sevenDays(result, analysis, range.startParts); } catch (e) { raw = null; }
    if (!raw || raw.length !== 7) return null;
    var expect = range.startParts;
    for (var i = 0; i < 7; i++) {
      var p = V313.parseDate(raw[i] && raw[i].date);
      if (!p) return null;
      if (V313.dateKey(p) !== V313.dateKey(expect)) return null;
      expect = V313.shiftParts(expect, 1);
    }
    if (raw[6].date !== range.endKey) return null;
    return raw;
  }

  /* 앞 7일 원래 값(relations) → 4상태 날 수. 이미 있는 v3.13 tagOf만 쓴다 */
  function countRaw(raw) {
    var counts = { chung: 0, hyeong: 0, hap: 0, neutral: 0 };
    var V313 = NH.SajuV313;
    (raw || []).forEach(function (d) {
      var t = (V313 && V313.tagOf) ? V313.tagOf(d && d.relations) : null;
      var tone = (t && counts[t.tone] != null) ? t.tone : 'neutral';
      counts[tone] += 1;
    });
    return counts;
  }

  /* 지금 7일 창의 상태별 날 수 — v3.15 summarize와 같은 셈 */
  function countModel(model) {
    var V315 = NH.SajuV315;
    if (!V315 || !V315.summarize) return null;
    var s = V315.summarize(model);
    if (!s || !s.counts) return null;
    return { chung: s.counts.chung, hyeong: s.counts.hyeong, hap: s.counts.hap, neutral: s.counts.neutral };
  }

  /* 지금 창과 앞 7일을 견준 한 줄 */
  function buildCompare(model, prevRaw) {
    var range = prevRange(model);
    if (!range || !prevRaw || prevRaw.length !== 7) return null;
    var cur = countModel(model);
    if (!cur) return null;
    var prev = countRaw(prevRaw);
    var up = [], down = [], delta = {};
    states().forEach(function (st) {
      var d = (cur[st.key] || 0) - (prev[st.key] || 0);
      delta[st.key] = d;
      if (d > 0) up.push({ key: st.key, tag: st.tag, delta: d, text: st.tag + ' ' + d + '일' });
      else if (d < 0) down.push({ key: st.key, tag: st.tag, delta: -d, text: st.tag + ' ' + (-d) + '일' });
    });
    var kind, text;
    if (!up.length && !down.length) {
      kind = 'same';
      text = '앞의 7일과 같은 흐름이에요';
    } else {
      kind = (up.length && down.length) ? 'mixed' : (up.length ? 'up' : 'down');
      var head = '앞의 7일(' + range.label + ')보다 ';
      var upStr = up.map(function (x) { return x.text; }).join(' · ');
      var downStr = down.map(function (x) { return x.text; }).join(' · ');
      if (up.length && down.length) text = head + upStr + ' 늘고 ' + downStr + ' 줄었어요';
      else if (up.length) text = head + upStr + ' 늘었어요';
      else text = head + downStr + ' 줄었어요';
    }
    return {
      version: VERSION,
      text: text,
      kind: kind,
      prevLabel: range.label,
      prevStart: range.startKey,
      prevEnd: range.endKey,
      curCounts: cur,
      prevCounts: prev,
      delta: delta,
      up: up,
      down: down
    };
  }

  /* 앞 7일 계산 → 비교. 지원 기간 밖·계산 불가면 null(그 줄만 생략) */
  function compareWithPrev(model, result, analysis) {
    var raw = prevDays(model, result, analysis);
    if (!raw) return null;
    return buildCompare(model, raw);
  }

  function compareHTML(cmp) {
    if (!cmp || !cmp.text) return '';
    return '<p class="v316-flow-cmp" data-v316-cmp="' + esc(cmp.kind) + '">' + esc(cmp.text) + '</p>';
  }

  /* 7칸 미니 눈금 — 읽는 표시(버튼 아님) */
  function gaugeHTML(model) {
    if (!model || !model.days || !model.days.length) return '';
    var days = model.days;
    var hasCenter = days.some(function (d) { return !!d.isCenter; });
    var mid = Math.floor(days.length / 2);
    var parts = [];
    var cells = '';
    days.forEach(function (d, i) {
      var tone = (d && d.tone && TAG[d.tone]) ? d.tone : 'neutral';
      var tag = TAG[tone];
      var isView = hasCenter ? !!d.isCenter : (i === mid);
      var num = (d && d.day != null) ? pad2(d.day) : '';
      if (!num && d && d.mmdd) num = String(d.mmdd).split('.')[1] || '';
      var cls = 'v316-gauge-cell' + (isView ? ' is-viewing' : '') + (d && d.isToday ? ' is-today' : '');
      cells += '<span class="' + cls + '" data-v316-tone="' + esc(tone) + '">' +
        '<i class="v316-gauge-dot" aria-hidden="true"></i>' +
        '<span class="v316-gauge-num" aria-hidden="true">' + esc(num) + '</span>' +
        '</span>';
      parts.push(String((d && d.label) || '').trim() + ' ' + tag +
        (d && d.isToday ? ' (오늘)' : '') + (isView ? ' (지금 보는 날)' : ''));
    });
    var cur = null;
    days.forEach(function (d, i) {
      if (cur) return;
      if (hasCenter ? d.isCenter : i === mid) cur = d;
    });
    var curLabel = cur ? String(cur.label || '').trim() : '';
    var curTag = cur ? TAG[(cur.tone && TAG[cur.tone]) ? cur.tone : 'neutral'] : '';
    var aria = '7일 눈금 — 지금 보는 날 ' + curLabel + ' ' + curTag + '. ' + parts.join(', ');
    return '<div class="v316-gauge-wrap">' +
      '<span class="v316-gauge-cap" aria-hidden="true">7일 눈금</span>' +
      '<div class="v316-gauge" role="img" aria-label="' + esc(aria) + '">' + cells + '</div>' +
      '</div>';
  }

  /* v3.15 카드 HTML에 비교 한 줄(칩 아래)과 미니 눈금(보고 있는 날 문장이 든 문단 바로 위)을 끼운다 */
  function enhanceFlowHTML(html, model, cmp) {
    if (!html) return html;
    var out = html;
    var cmpHtml = compareHTML(cmp);
    if (cmpHtml) {
      var ulEnd = out.indexOf('</ul>');
      if (ulEnd >= 0) out = out.slice(0, ulEnd + 5) + cmpHtml + out.slice(ulEnd + 5);
    }
    var gauge = gaugeHTML(model);
    if (gauge) {
      var marker = '<p class="v315-flow-p">';
      var last = out.lastIndexOf(marker);
      if (last >= 0) out = out.slice(0, last) + gauge + out.slice(last);
    }
    return out;
  }

  NH.SajuV316 = {
    VERSION: VERSION,
    PREV_SHIFT: PREV_SHIFT,
    prevRange: prevRange,
    prevDays: prevDays,
    countRaw: countRaw,
    buildCompare: buildCompare,
    compareWithPrev: compareWithPrev,
    compareHTML: compareHTML,
    gaugeHTML: gaugeHTML,
    enhanceFlowHTML: enhanceFlowHTML,
    _internal: { inRange: inRange, countModel: countModel, TAG: TAG }
  };
})(typeof window !== 'undefined' ? window : globalThis);
