/* NOAH SAJU — v3.14 「기록 안내 조사 교정 · 라이트 대비 · 7일 스트립 이전 주 / 다음 주」
 * ------------------------------------------------------------------
 *   NOAH.SajuV314
 *     VERSION                        3.14.0
 *     roFor(word)                    받침에 맞춰 '로' / '으로' — 한글 받침 없음·ㄹ 받침은 '로',
 *                                    그 외 받침은 '으로'. 한글이 아닌 끝 글자(숫자·영문 등)는
 *                                    기존 조사 처리(saju-v37.js ro())와 같이 '로'.
 *     withRo(word)                   word + roFor(word)  (예: 아씨 → 아씨로 · 도령 → 도령으로)
 *     recordNote(kind, name)         기록 출처 안내 문장 —
 *                                    kind 'newyear' → '기록 「민지」로 2027 신년운세를 보고 있습니다.'
 *                                    그 외 'today'  → '기록 「민지」로 오늘의 운세를 보고 있습니다.'
 *     buildWeekStrip(result, analysis, centerDate, todayDate)
 *                                    v3.13 SajuV313.buildWeekStrip 그대로 + 이전 주·다음 주 이동 정보.
 *                                    새 명리 계산 없음(기존 sevenDays·Lunar만 쓴다).
 *     stripHTML(model)               v3.13 스트립 HTML + 머리 아래 「‹ 이전 주 · 다음 주 ›」 줄
 *                                    (버튼 44px 이상 · aria-label · data-v314-week = -7 / +7)
 *     weekShift(centerDate, delta)   고른 날({ year, month, day })에서 delta일(±7) 옮긴 날짜
 *
 * 원칙
 *  · 계산은 기존 NOAH.SajuTimeline.sevenDays / SajuV313 만 쓴다. 점수·규칙을 새로 만들지 않는다.
 *  · 스트립의 날짜 선택·「오늘로」·날짜 입력 동기화는 기존 app.js renderTodayBody 그대로다.
 */
(function (global) {
  'use strict';

  var NH = global.NOAH || (global.NOAH = {});
  var VERSION = '3.14.0';
  var WEEK_STEP = 7; /* 이전 주 / 다음 주 = 7일 */

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* 받침 판정 — saju-v37.js hasJong()과 같은 규칙(끝의 따옴표·공백은 떼고 본다) */
  function hasJong(word) {
    var s = String(word == null ? '' : word).replace(/[\u2019\u201d'"\s]+$/, '');
    if (!s) return false;
    var c = s.charCodeAt(s.length - 1);
    if (c < 0xAC00 || c > 0xD7A3) return false;
    return ((c - 0xAC00) % 28) !== 0;
  }

  /* 받침에 맞춰 '로/으로'를 고른다. ㄹ 받침(8)은 '로' (예: 민철 → 민철로 · 서울 → 서울로).
     한글이 아닌 끝 글자는 기존 saju-v37.js ro()와 같이 '로'. */
  function roFor(word) {
    var s = String(word == null ? '' : word).replace(/[\u2019\u201d'"\s]+$/, '');
    if (!s) return '로';
    var c = s.charCodeAt(s.length - 1);
    if (c < 0xAC00 || c > 0xD7A3) return '로';
    var jong = (c - 0xAC00) % 28;
    return (jong === 0 || jong === 8) ? '로' : '으로';
  }

  function withRo(word) {
    return String(word == null ? '' : word) + roFor(word);
  }

  /* 기록에서 넘어온 화면 위 출처 안내 — 받침 없는 이름은 '로' (기록 「민지」로 …) */
  function recordNote(kind, name) {
    var what = (kind === 'newyear') ? '2027 신년운세' : '오늘의 운세';
    return '기록 「' + String(name == null ? '' : name) + '」' + roFor(name) + ' ' + what + '를 보고 있습니다.';
  }

  /* v3.13 스트립 모델 + 이전 주·다음 주 고른 날(±7일) */
  function buildWeekStrip(result, analysis, centerDate, todayDate) {
    var V313 = NH.SajuV313;
    if (!V313 || !V313.buildWeekStrip) return null;
    var model = V313.buildWeekStrip(result, analysis, centerDate, todayDate);
    if (!model) return null;
    var centerParts = V313.parseDate(model.center) || centerDate;
    var prevParts = V313.shiftParts(centerParts, -WEEK_STEP);
    var nextParts = V313.shiftParts(centerParts, WEEK_STEP);
    model.version = VERSION;
    model.weekStep = WEEK_STEP;
    model.prevCenter = V313.dateKey(prevParts);
    model.nextCenter = V313.dateKey(nextParts);
    return model;
  }

  function weekShift(centerDate, delta) {
    var V313 = NH.SajuV313;
    if (!V313 || !V313.shiftParts) return centerDate;
    var d = (delta == null ? 0 : delta);
    return V313.shiftParts(centerDate, d);
  }

  /* v3.13 스트립 HTML(머리·트랙)에 이전 주 / 다음 주 버튼 줄을 머리 바로 아래에 넣는다. */
  function stripHTML(model) {
    var V313 = NH.SajuV313;
    if (!V313 || !V313.stripHTML) return '';
    if (!model || !model.days || !model.days.length) return '';
    var base = V313.stripHTML(model);
    var nav = '<div class="v314-week-nav" role="group" aria-label="7일 창을 이전 주·다음 주로 옮기기">' +
      '<button type="button" class="v314-week-btn v314-week-prev" data-v314-week="-7" aria-label="이전 주 7일 보기">‹ 이전 주</button>' +
      '<button type="button" class="v314-week-btn v314-week-next" data-v314-week="7" aria-label="다음 주 7일 보기">다음 주 ›</button>' +
      '</div>';
    var marker = '<div class="v313-week-track"';
    var idx = base.indexOf(marker);
    if (idx < 0) return base;
    return base.slice(0, idx) + nav + base.slice(idx);
  }

  NH.SajuV314 = {
    VERSION: VERSION,
    WEEK_STEP: WEEK_STEP,
    hasJong: hasJong,
    roFor: roFor,
    withRo: withRo,
    recordNote: recordNote,
    buildWeekStrip: buildWeekStrip,
    weekShift: weekShift,
    stripHTML: stripHTML
  };
})(typeof window !== 'undefined' ? window : globalThis);
