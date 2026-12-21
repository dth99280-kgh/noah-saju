/* NOAH SAJU — v3.10 「글자 크기 선택 · 분석 저장 바로가기 · 다크 대비 보정」
 * ------------------------------------------------------------------
 *   NOAH.SajuV310
 *     VERSION 3.10.0
 *     normalizeFont(v)        'large' | 'normal' (기본 'normal')
 *     applyFont(font)         html[data-font] 설정 + 설정 화면 라디오 동기화
 *     getFont()               지금 적용된 글자 크기('normal' | 'large')
 *     enhance(view, opts)     결과 화면 상단(「내 사주 한눈에」 카드 위)에
 *                             「분석 저장」 바로가기 바를 붙인다.
 *                             opts.saved = { name } | null — 이미 저장된 기록 이름
 *     setSavedState(rec, name) 바로가기 상태 표시 갱신('아직 저장 안 함' / '저장됨 · 이름')
 *     saveNow()               기존 NOAH.App.saveCurrentResult(false)를 그대로 호출
 *
 *  · 저장 로직은 새로 만들지 않는다. 기존 saveCurrentResult·기존 기록 저장소를 그대로 쓴다.
 *  · 한 장씩 넘겨 보기에서도 보이도록 바로가기 바에 data-pg-keep="*"를 붙인다.
 *  · 계산 엔진·점수·명리 규칙·기존 문장은 건드리지 않는다.
 */
(function (global) {
  'use strict';

  var NH = global.NOAH || (global.NOAH = {});
  var VERSION = '3.10.0';

  var BAR_ID = 'v310SaveBar';
  var STATE_ID = 'v310SaveState';
  var BTN_ID = 'v310SaveBtn';

  function $(id) { return typeof document !== 'undefined' ? document.getElementById(id) : null; }

  /* ---------- 1. 글자 크기 ---------- */
  function normalizeFont(v) {
    return v === 'large' ? 'large' : 'normal';
  }

  function applyFont(font) {
    font = normalizeFont(font);
    if (typeof document !== 'undefined') {
      document.documentElement.setAttribute('data-font', font);
      var rs = document.querySelectorAll('input[name="fontChoice"]');
      for (var i = 0; i < rs.length; i++) rs[i].checked = rs[i].value === font;
    }
    return font;
  }

  function getFont() {
    if (typeof document === 'undefined') return 'normal';
    return normalizeFont(document.documentElement.getAttribute('data-font'));
  }

  /* ---------- 2. 결과 상단 「분석 저장」 바로가기 ---------- */
  function barHTML() {
    return '<div class="v310-save-bar" id="' + BAR_ID + '" data-pg-keep="*" role="group" aria-label="분석 저장 바로가기">' +
      '<span class="v310-save-state" id="' + STATE_ID + '" aria-live="polite">아직 저장 안 함</span>' +
      '<button type="button" class="v310-save-btn" id="' + BTN_ID + '" data-saved="0" aria-label="분석 저장">분석 저장</button>' +
      '</div>';
  }

  function nameOf(rec) {
    if (!rec) return '';
    if (typeof rec === 'string') return rec;
    var n = rec.name || (rec.input && rec.input.name) || '';
    return String(n).trim();
  }

  function setSavedState(rec, name) {
    var bar = $(BAR_ID);
    if (!bar) return false;
    var saved = !!rec;
    var label = saved ? (String(name == null ? nameOf(rec) : name).trim() || '이름 없음') : '';
    var st = $(STATE_ID);
    var btn = $(BTN_ID);
    if (st) {
      st.classList.toggle('is-saved', saved);
      st.textContent = saved ? ('저장됨 · ' + label) : '아직 저장 안 함';
    }
    if (btn) {
      btn.setAttribute('data-saved', saved ? '1' : '0');
      btn.setAttribute('aria-label', saved ? '분석 저장 — 이미 저장됨 (' + label + ')' : '분석 저장');
    }
    bar.setAttribute('data-saved', saved ? '1' : '0');
    return true;
  }

  function saveNow() {
    var App = NH.App;
    if (!App || !App.saveCurrentResult) return { ok: false };
    var res = App.saveCurrentResult(false);
    if (res && res.ok && res.record) setSavedState(res.record, nameOf(res.record) || '이름 없음');
    return res || { ok: false };
  }

  function enhance(view, opts) {
    if (typeof document === 'undefined') return null;
    view = view || document.getElementById('view-result');
    if (!view) return null;
    opts = opts || {};

    var old = $(BAR_ID);
    if (old && old.parentNode) old.parentNode.removeChild(old);

    var box = document.createElement('div');
    box.innerHTML = barHTML();
    var bar = box.firstChild;

    /* 「내 사주 한눈에」 카드 바로 위 — 1장씩 보기 바(#pgOpts) 아래에 온다. */
    var card = document.getElementById('v22OneLookCard');
    var pgOpts = document.getElementById('pgOpts');
    if (card && card.parentNode === view) view.insertBefore(bar, card);
    else if (pgOpts && pgOpts.parentNode === view) view.insertBefore(bar, pgOpts.nextSibling);
    else if (view.firstChild) view.insertBefore(bar, view.firstChild.nextSibling);
    else view.appendChild(bar);

    var btn = $(BTN_ID);
    if (btn) btn.addEventListener('click', function () { saveNow(); });

    if (opts.saved) setSavedState(opts.saved, opts.saved.name || '');
    else setSavedState(null, '');
    view.setAttribute('data-v310', '1');
    return bar;
  }

  NH.SajuV310 = {
    VERSION: VERSION,
    BAR_ID: BAR_ID,
    normalizeFont: normalizeFont,
    applyFont: applyFont,
    getFont: getFont,
    enhance: enhance,
    setSavedState: setSavedState,
    saveNow: saveNow
  };
})(typeof window !== 'undefined' ? window : globalThis);
