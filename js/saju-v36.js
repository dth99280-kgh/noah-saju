/* NOAH SAJU — v3.6 「PWA: 홈 화면 설치 · 오프라인」
 * ------------------------------------------------------------------
 *   NOAH.SajuV36
 *     VERSION      3.6.0
 *     SW_PATH      './sw.js'
 *     CACHE_NAME   'noah-saju-v3.11.0-1'  (sw.js의 캐시 이름과 같아야 한다)
 *     isSupportedContext()  Service Worker를 등록해도 되는 환경인지(https · localhost · 127.0.0.1)
 *     register()   Service Worker 등록 — 실패는 조용히 무시한다(앱은 그대로 동작).
 *
 *  · file:// 로 바로 연 경우, 아주 오래된 브라우저, 등록 실패 시에는 아무 일도 하지 않고
 *    콘솔 오류도 남기지 않는다. 계산·화면·저장 기능은 서비스 워커와 무관하게 동작한다.
 *  · 새 배포 때는 sw.js의 CACHE_NAME과 이 파일의 CACHE_NAME을 함께 올린다.
 */
(function (global) {
  'use strict';

  var NH = global.NOAH || (global.NOAH = {});
  var VERSION = '3.6.0';
  var SW_PATH = './sw.js';
  var CACHE_NAME = 'noah-saju-v3.11.0-1';

  function isSupportedContext() {
    if (typeof window === 'undefined' || !window.navigator || !('serviceWorker' in window.navigator)) return false;
    var loc = window.location;
    if (!loc) return false;
    if (loc.protocol === 'https:') return true;
    var host = String(loc.hostname || '').toLowerCase();
    return loc.protocol === 'http:' && (host === 'localhost' || host === '127.0.0.1' || host === '[::1]');
  }

  function register() {
    if (!isSupportedContext()) return null;
    try {
      var p = window.navigator.serviceWorker.register(SW_PATH);
      if (p && typeof p.catch === 'function') {
        p.catch(function () { /* 등록 실패는 조용히 무시 — 앱은 그대로 동작 */ });
      }
      return p;
    } catch (e) {
      return null;
    }
  }

  NH.SajuV36 = {
    VERSION: VERSION,
    SW_PATH: SW_PATH,
    CACHE_NAME: CACHE_NAME,
    isSupportedContext: isSupportedContext,
    register: register
  };

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', register);
    else register();
  }
})(typeof window !== 'undefined' ? window : globalThis);
