/* NOAH SAJU — v3.9 「블라인드 라벨 정리 · 기록 검색 · 빠른 궁합」
 * ------------------------------------------------------------------
 *   NOAH.SajuV39
 *     VERSION 3.9.0
 *     cleanBlindText(kind, text)  블라인드 A 카드의 행 라벨과 본문이 겹쳐 나오지 않게
 *                                 표시용으로 앞의 중복 접두어만 떼어 낸다.
 *                                 ('modern' → '행동 가설: ', 'counter' → '반대 해석: ')
 *                                 엔진(js/saju-blind.js)의 출력은 그대로 두고 화면에
 *                                 그릴 때만 쓴다.
 *     quickCompat(recA, recB)     저장 기록 2개를 기존 궁합 화면(ca·cb 폼)에 채우고
 *                                 기존 「궁합 분석하기」 버튼을 눌러 준다. 궁합 점수·
 *                                 계산 규칙은 기존 엔진(NOAH.SajuCompatibility) 그대로다.
 *     fillCompatForm(prefix, input, name)  위 동작에 쓰는 폼 채우기(검사용으로도 공개)
 *
 *  · 새 계산·새 점수·명리 규칙·블라인드 판정은 만들지 않는다.
 */
(function (global) {
  'use strict';

  var NH = global.NOAH || (global.NOAH = {});
  var VERSION = '3.9.0';

  /* ---------- 1. 블라인드 A 카드 중복 접두어 ---------- */
  var BLIND_PREFIXES = {
    modern: ['행동 가설:', '행동 가설 :', '행동 가설'],
    counter: ['반대 해석:', '반대 해석 :', '반대 해석']
  };

  function cleanBlindText(kind, text) {
    var s = String(text == null ? '' : text).replace(/^\s+/, '');
    var list = BLIND_PREFIXES[kind] || [];
    for (var i = 0; i < list.length; i++) {
      var p = list[i];
      if (s.indexOf(p) === 0) {
        var rest = s.slice(p.length).replace(/^[\s:：\-–—]+/, '');
        /* 접두어만 있고 뒤가 비면 원문을 그대로 둔다(빈 줄 방지) */
        return rest ? rest : s;
      }
    }
    return s;
  }

  /* ---------- 2. 기록 → 궁합 화면으로 값만 채워 이동 ---------- */
  function $(id) { return typeof document !== 'undefined' ? document.getElementById(id) : null; }

  function displayName(rec) {
    var n = (rec && (rec.name || (rec.input && rec.input.name) || '')).trim();
    return n || '이름 없음';
  }

  function setText(id, v) {
    var el = $(id);
    if (el && v != null) el.value = String(v);
  }
  function setCheck(id, on) {
    var el = $(id);
    if (el) el.checked = !!on;
  }
  function setRadio(name, v) {
    if (typeof document === 'undefined') return;
    var el = document.querySelector('input[name="' + name + '"][value="' + v + '"]');
    if (el) el.checked = true;
  }
  function fire(el, type) {
    if (!el || !global.Event) return;
    try { el.dispatchEvent(new global.Event(type)); } catch (e) { }
  }

  function fillCompatForm(prefix, input, name) {
    if (!input) return false;
    setText(prefix + '_name', (name || input.name || '').slice(0, 24));
    setRadio(prefix + '_gender', input.gender === 'female' ? 'female' : 'male');
    setRadio(prefix + '_calendar', input.calendar === 'lunar' ? 'lunar' : 'solar');
    setCheck(prefix + '_leap', !!input.leap);
    setText(prefix + '_year', input.year);
    setText(prefix + '_month', input.month);
    setText(prefix + '_day', input.day);
    var unknown = !!input.unknownTime;
    setCheck(prefix + '_unknown', unknown);
    setText(prefix + '_hour', unknown ? 12 : (input.hour == null ? 12 : input.hour));
    setText(prefix + '_minute', unknown ? 0 : (input.minute == null ? 0 : input.minute));
    fire($(prefix + '_unknown'), 'change');
    var country = $(prefix + '_country');
    if (country) {
      var want = input.regionId || 'KR';
      country.value = want;
      if (country.value !== want) country.value = 'KR';
      fire(country, 'change');
    }
    var city = $(prefix + '_city');
    if (city) {
      var wantCity = input.cityId || 'seoul';
      city.value = wantCity;
      if (!city.value && city.options && city.options.length) city.selectedIndex = 0;
    }
    setCheck(prefix + '_tst', !!input.applyTST);
    setCheck(prefix + '_dst', !!input.useDst);
    return !!$(prefix + '_year');
  }

  function quickCompat(recA, recB) {
    if (!recA || !recB) return { ok: false, error: '궁합을 볼 기록 2개를 선택해 주세요.' };
    if (recA.id && recB.id && recA.id === recB.id) return { ok: false, error: '서로 다른 기록 2개를 선택해 주세요.' };
    var App = NH.App;
    if (!App || !App.setView) return { ok: false, error: '궁합 화면으로 넘기지 못했습니다.' };
    App.setView('compat', { noScroll: true });
    var okA = fillCompatForm('ca', recA.input, displayName(recA));
    var okB = fillCompatForm('cb', recB.input, displayName(recB));
    if (!okA || !okB) return { ok: false, error: '궁합 화면 입력칸을 찾지 못했습니다.' };
    var err = $('compatError');
    if (err) { err.innerHTML = ''; err.classList.remove('show'); }
    var btn = $('compatSubmit');
    if (!btn) return { ok: false, error: '궁합 분석 버튼을 찾지 못했습니다.' };
    try { btn.click(); } catch (e) { return { ok: false, error: '궁합을 계산하지 못했습니다.' }; }
    var body = $('compatBody');
    var errShown = err && err.classList.contains('show') && err.textContent.trim();
    if (!body || !body.innerHTML || errShown) {
      return { ok: false, error: (errShown ? err.textContent.trim() : '') || '궁합을 계산하지 못했습니다.' };
    }
    var total = $('cmTotal');
    return {
      ok: true,
      a: displayName(recA),
      b: displayName(recB),
      total: total ? String(total.textContent || '').trim() : null
    };
  }

  NH.SajuV39 = {
    VERSION: VERSION,
    BLIND_PREFIXES: BLIND_PREFIXES,
    cleanBlindText: cleanBlindText,
    quickCompat: quickCompat,
    fillCompatForm: fillCompatForm,
    _internal: { displayName: displayName }
  };
})(typeof window !== 'undefined' ? window : globalThis);
