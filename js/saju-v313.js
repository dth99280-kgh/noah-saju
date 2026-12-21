/* NOAH SAJU — v3.13 「오늘의 운세」 7일 빠른 이동 스트립 · 카드 스타일 기억 · 기록 「신년 운세」
 * ------------------------------------------------------------------
 *   NOAH.SajuV313
 *     VERSION                3.13.0
 *     buildWeekStrip(result, analysis, centerDate, todayDate)
 *                            오늘의 운세 화면 위 7일 빠른 이동 스트립의 값 묶음.
 *                            고른 날(centerDate) 기준 앞뒤 3일 = 7칸. 날짜·요일·그날 기운 상태
 *                            (기존 타임라인 sevenDays 의 합·충·형 관계만 읽어 부딪힘/묶임/답답/무난)을
 *                            그대로 담는다. 새 명리 계산 없음.
 *     stripHTML(model)        스트립 HTML — 44px 이상 터치 칸 · 선택 날짜 aria-pressed · 오늘 aria-current
 *     parseDate(str)          'YYYY-MM-DD' → { year, month, day }
 *     dateKey(parts)          { year, month, day } → 'YYYY-MM-DD'
 *     clearLocalPrefs()       「전체 데이터 삭제」 때 v3.12 카드 스타일 기억(localStorage) 정리
 *
 * 원칙
 *  · 계산은 기존 NOAH.SajuTimeline.sevenDays / Lunar 만 쓴다. 점수·규칙을 새로 만들지 않는다.
 *  · 카드 스타일 저장 키는 saju-v22.js 가 소유하고, 이 파일은 V22.resetStyle() 을 통해서만 지운다.
 */
(function (global) {
  'use strict';

  var NH = global.NOAH || (global.NOAH = {});
  var VERSION = '3.13.0';
  var WEEK_SPAN = 3; /* 고른 날 앞뒤 3일 = 7칸 */

  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function todayParts() {
    var d = new Date();
    return { year: d.getFullYear(), month: d.getMonth() + 1, day: d.getDate() };
  }

  function parseDate(str) {
    var m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(String(str || ''));
    if (!m) return null;
    var p = { year: parseInt(m[1], 10), month: parseInt(m[2], 10), day: parseInt(m[3], 10) };
    if (!p.year || p.month < 1 || p.month > 12 || p.day < 1 || p.day > 31) return null;
    return p;
  }

  function dateKey(p) {
    if (!p || !p.year) return '';
    return p.year + '-' + pad2(p.month) + '-' + pad2(p.day);
  }

  function shiftParts(p, delta) {
    var L = NH.Lunar;
    if (L && L.toJDN && L.fromJDN) {
      var dt = L.fromJDN(L.toJDN(p.year, p.month, p.day) + delta);
      return { year: dt.year, month: dt.month, day: dt.day };
    }
    var d = new Date(Date.UTC(p.year, p.month - 1, p.day + delta));
    return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate() };
  }

  /* 기존 「앞으로 7일」 스트립과 같은 관계 기반 기운 상태 */
  function tagOf(rel) {
    if (rel && rel.chung && rel.chung.length) return { tag: '부딪힘', tone: 'chung' };
    if (rel && rel.hap && rel.hap.length) return { tag: '묶임', tone: 'hap' };
    if (rel && rel.hyeong && rel.hyeong.length) return { tag: '답답', tone: 'hyeong' };
    return { tag: '무난', tone: 'neutral' };
  }

  var WEEKDAY_FULL = { '일': '일요일', '월': '월요일', '화': '화요일', '수': '수요일', '목': '목요일', '금': '금요일', '토': '토요일' };

  function buildWeekStrip(result, analysis, centerDate, todayDate) {
    var TL = NH.SajuTimeline;
    if (!TL || !TL.sevenDays || !result) return null;
    var center = (centerDate && centerDate.year) ? centerDate : todayParts();
    var today = (todayDate && todayDate.year) ? todayDate : todayParts();
    var start = shiftParts(center, -WEEK_SPAN);
    var raw;
    try { raw = TL.sevenDays(result, analysis, start); } catch (e) { raw = null; }
    if (!raw || !raw.length) return null;
    var todayKey = dateKey(today);
    var selKey = dateKey(center);
    var days = [];
    raw.forEach(function (d, i) {
      var p = parseDate(d.date);
      if (!p) return;
      var t = tagOf(d.relations);
      days.push({
        index: i,
        date: d.date,
        year: p.year, month: p.month, day: p.day,
        mmdd: pad2(p.month) + '.' + pad2(p.day),
        weekday: d.weekday,
        label: pad2(p.month) + '.' + pad2(p.day) + ' (' + d.weekday + ')',
        tag: t.tag,
        tone: t.tone,
        ko: d.ko || '',
        hanja: d.hanja || '',
        isToday: d.date === todayKey,
        isSelected: d.date === selKey,
        isCenter: i === WEEK_SPAN
      });
    });
    if (!days.length) return null;
    var first = days[0], last = days[days.length - 1];
    return {
      version: VERSION,
      span: WEEK_SPAN,
      center: selKey,
      today: todayKey,
      start: first.date,
      end: last.date,
      startLabel: first.mmdd,
      endLabel: last.mmdd,
      todayInStrip: days.some(function (d) { return d.isToday; }),
      days: days
    };
  }

  function ariaFor(d) {
    var wd = WEEKDAY_FULL[d.weekday] || d.weekday || '';
    var parts = [d.month + '월 ' + d.day + '일 ' + wd, d.tag];
    if (d.isToday) parts.push('오늘');
    if (d.isSelected) parts.push('지금 보는 날');
    return parts.join(', ');
  }

  function stripHTML(model) {
    if (!model || !model.days || !model.days.length) return '';
    var html = '<div class="v313-week-head">' +
      '<span class="v313-week-kicker">7일 빠른 이동</span>' +
      '<span class="v313-week-range">' + esc(model.startLabel) + ' ~ ' + esc(model.endLabel) + '</span>' +
      (model.center !== model.today ? '<button type="button" class="v313-week-today-btn" data-v313-today="1">오늘로</button>' : '') +
      '</div>' +
      '<div class="v313-week-track" role="group" aria-label="앞뒤 7일 날짜 골라 보기. 날짜를 누르면 그 날의 운세로 바뀝니다">';
    model.days.forEach(function (d) {
      html += '<button type="button" class="v313-day' + (d.isSelected ? ' is-selected' : '') + (d.isToday ? ' is-today' : '') + '"' +
        ' data-v313-date="' + esc(d.date) + '" data-v313-tone="' + esc(d.tone) + '"' +
        ' aria-pressed="' + (d.isSelected ? 'true' : 'false') + '"' +
        (d.isToday ? ' aria-current="date"' : '') +
        ' aria-label="' + esc(ariaFor(d)) + '">' +
        (d.isToday ? '<span class="v313-day-badge">오늘</span>' : '') +
        '<span class="v313-day-date">' + esc(d.label) + '</span>' +
        '<span class="v313-day-tag"><i class="v313-day-dot" aria-hidden="true"></i>' + esc(d.tag) + '</span>' +
        '</button>';
    });
    html += '</div>';
    return html;
  }

  /* 「전체 데이터 삭제」 — v3.12 카드 스타일 기억(localStorage)을 지우고 기본 'light'로 되돌린다 */
  function clearLocalPrefs() {
    var V22 = NH.SajuV22;
    if (V22 && V22.resetStyle) return V22.resetStyle();
    if (V22 && V22.styleStorageKey) {
      try { if (global.localStorage) global.localStorage.removeItem(V22.styleStorageKey); } catch (e) { }
    }
    return 'light';
  }

  NH.SajuV313 = {
    VERSION: VERSION,
    WEEK_SPAN: WEEK_SPAN,
    buildWeekStrip: buildWeekStrip,
    stripHTML: stripHTML,
    parseDate: parseDate,
    dateKey: dateKey,
    shiftParts: shiftParts,
    tagOf: tagOf,
    clearLocalPrefs: clearLocalPrefs,
    _internal: { todayParts: todayParts, ariaFor: ariaFor }
  };
})(typeof window !== 'undefined' ? window : globalThis);
