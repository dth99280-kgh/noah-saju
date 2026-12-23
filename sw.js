/* NOAH SAJU — Service Worker (v3.6 PWA: 홈 화면 설치 + 오프라인 · v3.7·v3.8·v3.9·v3.10·v3.11·v3.12·v3.13·v3.14·v3.15·v3.16·v3.17·v3.18·v3.19·v3.20·v3.21·v3.22·v3.23·v3.24·v3.25·v3.26·v3.27 앱 셸 갱신)
 * ------------------------------------------------------------------
 *  · 캐시 이름에 버전을 넣는다. 새 배포 때 VERSION(CACHE_NAME)을 올리면
 *    install에서 새 캐시에 앱 셸을 다시 받고, activate에서 이 앱의 옛 캐시
 *    (noah-saju-*)만 지운다. 같은 github.io 출처의 다른 앱 캐시는 건드리지 않는다.
 *  · fetch: 같은 출처 GET만 처리한다.
 *      - 화면 이동(navigate): 네트워크 우선 → 실패하면 요청 캐시 → index.html
 *      - 정적 자원(css·js·data·이미지): 캐시 우선 → 없으면 네트워크에서 받아 캐시
 *      - /tests/ 와 sw.js 자신은 캐시하지 않는다.
 *  · 비밀값·개인정보는 캐시하지 않는다(정적 앱 셸만). 분석 기록은 localStorage에만 있다.
 */
'use strict';

var VERSION = '3.30.0';
var CACHE_NAME = 'noah-saju-v3.30.0-1';
var CACHE_PREFIX = 'noah-saju-';

/* 앱 셸 — 첫 방문 때 한 번에 받아 둔다(약 3.5MB: HTML·CSS 46·JS 63·데이터·캐릭터 8·아이콘 4·일간 페이지 10 = 135개). */
var PRECACHE = [
  './index.html',
  './manifest.webmanifest',
  './css/easy.css',
  './css/newyear.css',
  './css/phase3.css',
  './css/phase45.css',
  './css/phase6.css',
  './css/style.css',
  './css/v11.css',
  './css/v12.css',
  './css/v13.css',
  './css/v14.css',
  './css/v15.css',
  './css/v16.css',
  './css/v17.css',
  './css/v18.css',
  './css/v19.css',
  './css/v20.css',
  './css/v21.css',
  './css/v22.css',
  './css/v29.css',
  './css/v30.css',
  './css/v31.css',
  './css/v32-tone.css',
  './css/v32.css',
  './css/v33.css',
  './css/v34.css',
  './css/v35.css',
  './css/v36.css',
  './css/v37.css',
  './css/v38.css',
  './css/v39.css',
  './css/v310.css',
  './css/v311.css',
  './css/v312.css',
  './css/v313.css',
  './css/v314.css',
  './css/v315.css',
  './css/v316.css',
  './css/v317.css',
  './css/v318.css',
  './css/v319.css',
  './css/v320.css',
  './css/v321.css',
  './css/v322.css',
  './css/v323.css',
  './css/v324.css',
  './css/v328.css',
  './css/v329.css',
  './css/v330.css',
  './js/app.js',
  './js/character.js',
  './js/lunar.js',
  './js/manseryeok.js',
  './js/saju-ai.js',
  './js/saju-analysis.js',
  './js/saju-blind.js',
  './js/saju-compat-card.js',
  './js/saju-compatibility.js',
  './js/saju-easy.js',
  './js/saju-export.js',
  './js/saju-ilgan2027.js',
  './js/saju-interpretation.js',
  './js/saju-newyear.js',
  './js/saju-storage.js',
  './js/saju-timeline.js',
  './js/saju-v12.js',
  './js/saju-v13.js',
  './js/saju-v14.js',
  './js/saju-v15.js',
  './js/saju-v18.js',
  './js/saju-v19.js',
  './js/saju-v20.js',
  './js/saju-v21.js',
  './js/saju-v22-card.js',
  './js/saju-v22.js',
  './js/saju-v23.js',
  './js/saju-v24.js',
  './js/saju-v25.js',
  './js/saju-v26.js',
  './js/saju-v27.js',
  './js/saju-v28.js',
  './js/saju-v29.js',
  './js/saju-v30.js',
  './js/saju-v31.js',
  './js/saju-v32.js',
  './js/saju-v33.js',
  './js/saju-v34.js',
  './js/saju-v35.js',
  './js/solar-terms-data.js',
  './js/solar-terms.js',
  './js/timezone.js',
  './js/saju-v36.js',
  './js/saju-v37.js',
  './js/saju-v38.js',
  './js/saju-v39.js',
  './js/saju-v310.js',
  './js/saju-v311.js',
  './js/saju-v312.js',
  './js/saju-v313.js',
  './js/saju-v314.js',
  './js/saju-v315.js',
  './js/saju-v316.js',
  './js/saju-v317.js',
  './js/saju-v318.js',
  './js/saju-v319.js',
  './js/saju-v320.js',
  './js/saju-v321.js',
  './js/saju-v322.js',
  './js/saju-v324.js',
  './js/saju-v325.js',
  './js/saju-v326.js',
  './js/saju-v327.js',
  './js/saju-v328.js',
  './js/saju-v329.js',
  './js/saju-v330.js',
  './data/lunar-table.js',
  './assets/characters/assi-advice.webp',
  './assets/characters/assi-analyze.webp',
  './assets/characters/assi-base.webp',
  './assets/characters/assi-roast.webp',
  './assets/characters/doryeong-advice.webp',
  './assets/characters/doryeong-analyze.webp',
  './assets/characters/doryeong-base.webp',
  './assets/characters/doryeong-roast.webp',
  './assets/icons/apple-touch-icon.png',
  './assets/icons/icon-192.png',
  './assets/icons/icon-512.png',
  './assets/icons/icon-maskable-512.png',
  './pages/2027/ilgan-0.html',
  './pages/2027/ilgan-1.html',
  './pages/2027/ilgan-2.html',
  './pages/2027/ilgan-3.html',
  './pages/2027/ilgan-4.html',
  './pages/2027/ilgan-5.html',
  './pages/2027/ilgan-6.html',
  './pages/2027/ilgan-7.html',
  './pages/2027/ilgan-8.html',
  './pages/2027/ilgan-9.html'
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME).then(function (cache) {
      return cache.addAll(PRECACHE);
    }).then(function () {
      return self.skipWaiting();
    })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (key) {
        if (key.indexOf(CACHE_PREFIX) === 0 && key !== CACHE_NAME) {
          return caches.delete(key);
        }
        return null;
      }));
    }).then(function () {
      return self.clients.claim();
    })
  );
});

function isCacheablePath(pathname) {
  if (pathname.indexOf('/tests/') !== -1) return false;
  if (pathname === '/sw.js' || pathname.slice(-6) === '/sw.js') return false;
  return true;
}

self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (req.method !== 'GET') return;

  var url;
  try { url = new URL(req.url); } catch (e) { return; }
  if (url.origin !== self.location.origin) return;
  if (!isCacheablePath(url.pathname)) return;

  /* 화면 이동: 네트워크 우선, 오프라인이면 캐시 → index.html */
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req).then(function (res) {
        if (res && res.ok) {
          var copy = res.clone();
          caches.open(CACHE_NAME).then(function (cache) { cache.put(req, copy); });
        }
        return res;
      }).catch(function () {
        return caches.match(req, { ignoreSearch: true }).then(function (hit) {
          return hit || caches.match('./index.html');
        });
      })
    );
    return;
  }

  /* 정적 자원: 캐시 우선 → 없으면 네트워크 후 캐시에 저장(런타임 캐시) */
  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then(function (hit) {
      if (hit) return hit;
      return fetch(req).then(function (res) {
        if (res && res.ok && (res.type === 'basic' || res.type === 'default')) {
          var copy = res.clone();
          caches.open(CACHE_NAME).then(function (cache) { cache.put(req, copy); });
        }
        return res;
      });
    })
  );
});
