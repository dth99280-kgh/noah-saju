/* NOAH SAJU — v3.12 「내 사주 한눈에 카드 스타일 · 기록 오늘 운세 · 전체 삭제 메타 정리」
 * ------------------------------------------------------------------
 *   NOAH.SajuV312
 *     VERSION 3.12.0
 *     META_KEY                    'noah.saju.backup.meta.v1' (v3.11 마지막 백업 시각 키)
 *     normalizeStyle(s)           'light' | 'navy' (기본 'light' 말랑 라이트)
 *     styleLabel(s)               '말랑 라이트' | '남색·금박'
 *     styleInfo(s)                { id, label, hint } — 팔레트 정보는 NOAH.SajuV22Card.STYLES
 *     clearBackupMeta()           v3.11 마지막 백업 시각 메타 키를 지운다 → '아직 백업 전'
 *
 *  · 「전체 데이터 삭제」(js/app.js)가 기록·설정·AI 키와 함께 v3.11의 마지막 백업 시각
 *    (noah.saju.backup.meta.v1)도 지워 「아직 백업 전」으로 돌아가게 한다.
 *    백업 JSON 파일 안의 내용·형식은 건드리지 않는다.
 *  · 카드 스타일 팔레트·그리기는 js/saju-v22-card.js, 선택 칩 UI는 js/saju-v22.js 가 맡는다.
 *  · 계산 엔진·점수·명리 규칙·기존 문장은 하나도 바꾸지 않는다.
 */
(function (global) {
  'use strict';

  var NH = global.NOAH || (global.NOAH = {});
  var VERSION = '3.12.0';
  var META_KEY = 'noah.saju.backup.meta.v1';
  var DEFAULT_STYLE = 'light';
  var LABELS = { light: '말랑 라이트', navy: '남색·금박' };
  var HINTS = {
    light: '따뜻한 크림 바탕에 파스텔 포인트',
    navy: '남색 바탕에 금박 테두리'
  };

  function normalizeStyle(s) {
    return s === 'navy' ? 'navy' : DEFAULT_STYLE;
  }
  function styleLabel(s) {
    return LABELS[normalizeStyle(s)];
  }
  function styleInfo(s) {
    var C = NH.SajuV22Card;
    if (C && C.styleInfo) {
      try { return C.styleInfo(s); } catch (e) { }
    }
    var id = normalizeStyle(s);
    return { id: id, label: LABELS[id], hint: HINTS[id] };
  }

  function store() {
    try { return global.localStorage; } catch (e) { return null; }
  }

  /* v3.11 마지막 백업 시각 메타 키 삭제 → 기록·설정 화면 표시도 '아직 백업 전'으로 */
  function clearBackupMeta() {
    var ls = store();
    if (!ls) return false;
    var ok = false;
    try {
      var key = (NH.SajuV311 && NH.SajuV311.META_KEY) || META_KEY;
      ls.removeItem(key);
      /* SajuV311.META_KEY 와 같은 키 — 혹시 달라졌다면 둘 다 지운다 */
      if (key !== META_KEY) ls.removeItem(META_KEY);
      ok = true;
    } catch (e) { ok = false; }
    try {
      if (NH.SajuV311 && NH.SajuV311.refreshMeta) {
        NH.SajuV311.refreshMeta('rec');
        NH.SajuV311.refreshMeta('set');
      }
    } catch (e) { }
    return ok;
  }

  NH.SajuV312 = {
    VERSION: VERSION,
    META_KEY: META_KEY,
    DEFAULT_STYLE: DEFAULT_STYLE,
    STYLE_LABELS: LABELS,
    normalizeStyle: normalizeStyle,
    styleLabel: styleLabel,
    styleInfo: styleInfo,
    clearBackupMeta: clearBackupMeta
  };
})(typeof window !== 'undefined' ? window : globalThis);
