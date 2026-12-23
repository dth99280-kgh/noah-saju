/* NOAH SAJU — v3.26 「쉬운 말만 보기」 읽어 주기(TTS) 한자·% 표기 정리 (표시층)
 * ------------------------------------------------------------------
 *   NOAH.SajuV326
 *     VERSION         3.26.0
 *     speechClean(str) TTS 문장에서 화면이 `.v32-hide-easy` 로 가리는 한자 병기
 *                      (`辛 신(금)` 의 辛 · `편재격(偏財格)` 의 (偏財格) · `음(陰)` · `진(辰)` 등)를
 *                      지우고, % 표기를 소리로 읽는 꼴(`30.2퍼센트`, `28퍼센트포인트`)로 바꾼다.
 *                      바꿀 것이 없으면 원래 문자열을 그대로 돌려준다.
 *     ttsText(str)     「쉬운 말만 보기」가 켜져 있을 때만 SajuV325.plainText(십성 묶음 → 쉬운 말)
 *                      뒤에 speechClean 을 적용한 새 문자열을 돌려준다(꺼짐 = 원문 그대로).
 *     install()        SajuV325.ttsText 를 이 파일의 ttsText 로 이어 준다 — 다섯 읽어 주기 지점
 *                      (saju-v32·v33·v34·v35·v37)은 고치지 않고 그대로 V325.ttsText 를 부른다.
 *                      로드할 때 한 번 자동 설치.
 *     isEasyOn()       지금 「쉬운 말만 보기」 상태(검증용).
 *
 * 원칙
 *  · 계산 엔진·점수·명리 규칙·원문 데이터·화면 글자는 건드리지 않는다 — 읽어 주기 문자열만 바꾼다.
 *  · 한자 제거는 v3.3 `markExpertExtra` 가 `.v32-story` 안에서 `.v32-hide-easy` 로 감싸는
 *    토큰 모양(`(한자)`, `한자·`, `한자`)과 같다 — 화면에서 가린 한자는 소리로도 읽지 않는다.
 *  · % 는 지우지 않고 소리로 읽는 꼴로만 바꾼다(`30.2%` → `30.2퍼센트`, `28%p` → `28퍼센트포인트`).
 *    숫자를 통째로 빼면 뒤에 붙던 조사가 갈 곳이 없어 문장이 무너지기 때문이다.
 *  · 어색하게 읽히는 기호도 소리 꼴로만 다듬는다 — 범위 `30~39세` → `30세에서 39세`,
 *    짝 `토/금` → `토와 금`(받침에 맞춰 과/와), `혼자 vs 함께` → `혼자 대 함께`.
 *  · 한자를 지우며 남는 겹공백·빈 괄호·문장부호 앞 공백만 다스리고, 나머지 문장·수치는 그대로 둔다.
 *  · 끄면 SajuV325.ttsText 가 원문 문자열을 그대로 돌려준다(원문 데이터 무변경).
 */
(function (global) {
  'use strict';

  var NH = global.NOAH || (global.NOAH = {});
  var VERSION = '3.26.0';

  /* 화면이 「쉬운 말만 보기」에서 가리는 한자 토큰 — v3.3 TOKEN_RES 와 같은 모양 */
  var HANJA_PAREN = /\(\s*[\u4e00-\u9fff]+\s*\)/g;
  var HANJA_DOT = /[\u4e00-\u9fff]+\s*·\s*/g;
  var HANJA_ANY = /[\u4e00-\u9fff]+/g;
  /* % 는 소리로 읽는 꼴로 — %p(퍼센트포인트)를 먼저 바꾼다 */
  var PCT_POINT = /(\d+(?:\.\d+)?)\s*%p(?![A-Za-z])/g;
  var PCT = /(\d+(?:\.\d+)?)\s*%/g;
  /* 소리로 읽기 어색한 기호 — 범위(~) · 짝(/) · vs */
  var RANGE_BOTH = /(\d+)\s*(월|세|문단)\s*~\s*(\d+)\s*\2/g;
  var RANGE_TILDE = /(\d+)\s*~\s*(\d+)\s*(세|월|문단)/g;
  var KO_SLASH = /([가-힣])\s*\/\s*([가-힣])/g;
  var VS_WORD = /\s+vs\.?\s+/gi;
  /* v3.27: 화면이 「쉬운 말만 보기」에서 감추는 괄호 속 한글 전문 용어 — 소리로도 읽지 않는다 */
  var KO_PAREN_DROP = /\((토왕|일지)\)/g;
  var GANJI_AFTER = /(대운|일지|월지|세운|일진)\([가-힣]{2}\)/g;

  function hasHanja(s) { return /[\u4e00-\u9fff]/.test(s); }
  function hasJong(word) {
    var s = String(word == null ? '' : word);
    if (!s) return false;
    var c = s.charCodeAt(s.length - 1);
    if (c < 0xAC00 || c > 0xD7A3) return false;
    return ((c - 0xAC00) % 28) !== 0;
  }

  /* 읽어 주기 문장 정리 — 한자 병기를 지우고 % 를 읽는 꼴로 바꾼다. */
  function speechClean(text) {
    if (typeof text !== 'string' || !text) return text;
    var s = text;
    if (hasHanja(s)) {
      s = s.replace(HANJA_PAREN, '').replace(HANJA_DOT, '').replace(HANJA_ANY, '');
      s = s.replace(/\(\s*\)/g, '').replace(/\s+/g, ' ').replace(/\s+([,.!?])/g, '$1').trim();
    }
    if (s.indexOf('(토왕)') >= 0 || s.indexOf('(일지)') >= 0 || /(대운|일지|월지|세운|일진)\([가-힣]{2}\)/.test(s)) {
      s = s.replace(KO_PAREN_DROP, '').replace(GANJI_AFTER, '$1');
      s = s.replace(/\s+/g, ' ').replace(/\s+([,.!?])/g, '$1').trim();
    }
    if (s.indexOf('%') >= 0) {
      s = s.replace(PCT_POINT, '$1퍼센트포인트').replace(PCT, '$1퍼센트');
    }
    if (s.indexOf('~') >= 0) s = s.replace(RANGE_BOTH, '$1$2에서 $3$2').replace(RANGE_TILDE, '$1$3에서 $2$3');
    if (s.indexOf('/') >= 0) s = s.replace(KO_SLASH, function (m, a, b) { return a + (hasJong(a) ? '과 ' : '와 ') + b; });
    if (/vs/i.test(s)) s = s.replace(VS_WORD, ' 대 ');
    return s;
  }

  function isEasyOn() {
    var V32 = NH.SajuV32;
    if (V32 && typeof V32.isEasyOnly === 'function') {
      try { return !!V32.isEasyOnly(); } catch (e) { /* 아래 body 클래스로 */ }
    }
    return typeof document !== 'undefined' && !!(document.body && document.body.classList && document.body.classList.contains('v32-easy-only'));
  }

  /* 「쉬운 말만 보기」 켜짐: 십성 묶음 이름(v3.25) → 한자·% 정리(v3.26). 꺼짐: 원문 그대로. */
  function ttsText(text) {
    if (typeof text !== 'string' || !text) return text;
    if (!isEasyOn()) return text;
    var base = text;
    try {
      var V25 = NH.SajuV325;
      if (V25 && typeof V25.plainText === 'function') base = V25.plainText(text);
    } catch (e) { base = text; }
    try { return speechClean(base); } catch (e) { return base; }
  }

  var installed = false;
  function install() {
    if (installed) return true;
    var V25 = NH.SajuV325;
    if (!V25 || typeof V25.ttsText !== 'function') return false;
    V25.ttsText = ttsText;   /* 다섯 읽어 주기 지점은 그대로 V325.ttsText 를 부른다 */
    installed = true;
    return true;
  }

  NH.SajuV326 = {
    VERSION: VERSION,
    speechClean: speechClean,
    ttsText: ttsText,
    install: install,
    isEasyOn: isEasyOn
  };

  install();
  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', install);
    else install();
  }
})(typeof window !== 'undefined' ? window : globalThis);
