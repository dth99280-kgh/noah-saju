/* NOAH SAJU — 2027 정미년 일간별 페이지 렌더러
 * ------------------------------------------------------------------
 * 정적 페이지(pages/2027/ilgan-N.html)가 <body data-stem="N">으로 부르면
 * NOAH.SajuV13.ilgan.build(N)의 계산값만으로 화면을 채운다.
 * 새 계산 엔진 없음 — 천간 십성(만세력 표)과 월운 간지만 쓴다.
 * 개인정보(생년월일)는 이 페이지에서 받지도 저장하지도 않는다.
 */
(function (global) {
  'use strict';

  var NH = global.NOAH || {};
  var V13 = NH.SajuV13;

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function render() {
    var host = document.getElementById('ilganApp');
    if (!host || !V13) return;
    var body = document.body;
    var idx = parseInt(body.getAttribute('data-stem'), 10);
    if (isNaN(idx) || idx < 0 || idx > 9) idx = 0;
    var d = V13.ilgan.build(idx);
    var others = V13.ilgan.STEMS.map(function (m, i) {
      return '<a href="ilgan-' + i + '.html"' + (i === idx ? ' class="cur" aria-current="page"' : '') + '>' +
        esc(m.hanja + ' ' + m.ko + '') + '</a>';
    }).join('');

    var html = '';
    html += '<section class="card ilgan-hero">';
    html += '<div class="ilgan-kicker">2027 정미년 · 일간 10종 중 ' + (idx + 1) + '</div>';
    html += '<h1>' + esc(d.meta.ko + d.meta.el + ' 일간(' + d.meta.hanja + ')의 2027년') + '</h1>';
    html += '<p class="ilgan-image">' + esc(d.meta.image + ' — ' + d.meta.plain) + '</p>';
    html += '<p class="ilgan-summary">' + esc(d.summary) + '</p>';
    html += '<p class="ilgan-word"><b>한마디</b> ' + esc(d.word) + '</p>';
    html += '<div class="ilgan-marks">' +
      d.good.map(function (m) { return '<span class="ilgan-mark">좋은 달 ' + esc(m.monthNo + '월') + '</span>'; }).join('') +
      d.bad.map(function (m) { return '<span class="ilgan-mark care">조심 ' + esc(m.monthNo + '월') + '</span>'; }).join('') +
      '</div>';
    html += '<div class="hero-actions" style="margin-top:14px"><a class="btn primary" href="../../index.html#form">내 생년월일시로 정확히 보기</a>' +
      '<a class="btn ghost" href="../../index.html#newyear">2027 신년운세 전체</a></div>';
    html += '</section>';

    html += '<section class="card"><div class="card-title"><h2>2027년의 기운</h2><span class="hint">일간 하나만 본 계산</span></div>';
    html += '<div class="ilgan-grid2">';
    html += '<div class="ilgan-box"><b>세운</b><br>정미(丁未) — 천간 정(火)이 <b>' + esc(d.seun.stemGod) + '</b>, 지지 미의 본기 기(土)가 <b>' + esc(d.seun.branchGod) + '</b>으로 옵니다.</div>';
    html += '<div class="ilgan-box"><b>내 일간</b><br>' + esc(d.meta.hanja + ' ' + d.meta.ko) + ' · ' + esc(d.meta.el) + ' · ' + esc(d.meta.yy) +
      '<br>' + esc(d.meta.image) + '의 결로 읽습니다.</div>';
    html += '</div></section>';

    html += '<section class="card"><div class="card-title"><h2>좋은 달 3 · 조심할 달 2</h2><span class="hint">월운 간지와의 십성</span></div>';
    html += '<ul class="ilgan-months">';
    d.good.forEach(function (m) {
      html += '<li><span class="ilgan-m"><span class="ilgan-tag">좋음</span>' + esc(m.label) + '</span><span class="ilgan-gz">' + esc(m.ko) + '</span>' +
        '<span class="ilgan-god">' + esc(m.stemGod + ' / ' + m.branchGod + ' — ' + m.plain) + '</span></li>';
    });
    d.bad.forEach(function (m) {
      html += '<li><span class="ilgan-m"><span class="ilgan-tag care">조심</span>' + esc(m.label) + '</span><span class="ilgan-gz">' + esc(m.ko) + '</span>' +
        '<span class="ilgan-god">' + esc(m.stemGod + ' / ' + m.branchGod + ' — ' + m.plain) + '</span></li>';
    });
    html += '</ul></section>';

    html += '<section class="card"><div class="card-title"><h2>12달 흐름</h2><span class="hint">입춘월부터</span></div>';
    html += '<ul class="ilgan-months">';
    d.months.forEach(function (m) {
      html += '<li><span class="ilgan-m">' + esc(m.label) + '</span><span class="ilgan-gz">' + esc(m.ko) + '</span>' +
        '<span class="ilgan-god">' + esc(m.stemGod + ' / ' + m.branchGod + ' — ' + m.plain) + '</span></li>';
    });
    html += '</ul></section>';

    html += '<section class="card"><div class="card-title"><h2>다른 일간 보기</h2><span class="hint">10종</span></div>' +
      '<div class="ilgan-links">' + others + '</div></section>';

    html += '<p class="ilgan-foot">' + esc(d.note) + '<br>' +
      '이 페이지는 이름·생년월일을 받지 않고, 계산도 브라우저에서 하지 않습니다(표만 읽습니다). 일간 하나만 본 맛보기이므로 실제 풀이는 앱에서 태어난 달·일·시까지 넣어 확인하세요.</p>';

    host.innerHTML = html;
    document.title = '2027 정미년 ' + d.meta.ko + d.meta.el + ' 일간(' + d.meta.hanja + ') 운세 — NOAH SAJU';
    var h1 = document.querySelector('h1');
    if (h1) h1.setAttribute('data-ready', '1');
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', render);
  else render();
})(typeof window !== 'undefined' ? window : globalThis);
