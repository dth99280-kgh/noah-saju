/* NOAH SAJU — 24절기 / 태양 황경 엔진
 * ------------------------------------------------------------------
 * Jean Meeus, Astronomical Algorithms(2nd ed.) 방식
 *   - 지구 황경은 VSOP87D(IMCCE) 계수를 절단해 사용 (data 는 solar-terms-data.js)
 *     · L 343항, B 65항, R 213항(A >= 1e-8 rad). 남는 항 합계 ≈ 0.4″ 이하
 *   - 황경에 장동(Δψ), 광행차(-20.4898″/R), FK5 보정(-0.09033″)을 적용해
 *     "겉보기 태양 황경"을 구한다.
 *   - 태양 겉보기 황경이 15°의 배수가 되는 순간을 뉴턴 반복으로 찾는다.
 *   - 시간 인자는 TT(지구시)로 계산하고, ΔT 표로 UT로 되돌린 뒤 KST(UTC+9)로 표시.
 *
 * 정확도(교차검증 결과는 tests/ 참고)
 *   - 태양 황경: JPL DE421(skyfield) 대비 1900~2050년 최대 0.53″
 *   - 절입 시각: KASI 발표값과 분 단위 일치(±1분 이내, 대부분 초 단위 일치)
 */
(function (global) {
  'use strict';

  var DATA = global.NOAH_SOLAR_DATA;
  if (!DATA) throw new Error('solar-terms-data.js 를 먼저 불러와야 합니다.');

  var D2R = Math.PI / 180;
  var R2D = 180 / Math.PI;
  var J2000 = 2451545.0;
  var MS_PER_DAY = 86400000;

  /* ---------- 24절기 정의 ---------- */
  // 황경 0°(춘분)부터 15° 간격. isJeol = 절(節) — 사주의 월이 바뀌는 경계
  var TERMS = [
    { lon: 0, ko: '춘분', hanja: '春分', month: 3, day: 20, jeol: false },
    { lon: 15, ko: '청명', hanja: '淸明', month: 4, day: 5, jeol: true, branch: 4 },
    { lon: 30, ko: '곡우', hanja: '穀雨', month: 4, day: 20, jeol: false },
    { lon: 45, ko: '입하', hanja: '立夏', month: 5, day: 5, jeol: true, branch: 5 },
    { lon: 60, ko: '소만', hanja: '小滿', month: 5, day: 21, jeol: false },
    { lon: 75, ko: '망종', hanja: '芒種', month: 6, day: 6, jeol: true, branch: 6 },
    { lon: 90, ko: '하지', hanja: '夏至', month: 6, day: 21, jeol: false },
    { lon: 105, ko: '소서', hanja: '小暑', month: 7, day: 7, jeol: true, branch: 7 },
    { lon: 120, ko: '대서', hanja: '大暑', month: 7, day: 23, jeol: false },
    { lon: 135, ko: '입추', hanja: '立秋', month: 8, day: 7, jeol: true, branch: 8 },
    { lon: 150, ko: '처서', hanja: '處暑', month: 8, day: 23, jeol: false },
    { lon: 165, ko: '백로', hanja: '白露', month: 9, day: 7, jeol: true, branch: 9 },
    { lon: 180, ko: '추분', hanja: '秋分', month: 9, day: 23, jeol: false },
    { lon: 195, ko: '한로', hanja: '寒露', month: 10, day: 8, jeol: true, branch: 10 },
    { lon: 210, ko: '상강', hanja: '霜降', month: 10, day: 23, jeol: false },
    { lon: 225, ko: '입동', hanja: '立冬', month: 11, day: 7, jeol: true, branch: 11 },
    { lon: 240, ko: '소설', hanja: '小雪', month: 11, day: 22, jeol: false },
    { lon: 255, ko: '대설', hanja: '大雪', month: 12, day: 7, jeol: true, branch: 0 },
    { lon: 270, ko: '동지', hanja: '冬至', month: 12, day: 22, jeol: false },
    { lon: 285, ko: '소한', hanja: '小寒', month: 1, day: 5, jeol: true, branch: 1 },
    { lon: 300, ko: '대한', hanja: '大寒', month: 1, day: 20, jeol: false },
    { lon: 315, ko: '입춘', hanja: '立春', month: 2, day: 4, jeol: true, branch: 2 },
    { lon: 330, ko: '우수', hanja: '雨水', month: 2, day: 19, jeol: false },
    { lon: 345, ko: '경칩', hanja: '驚蟄', month: 3, day: 5, jeol: true, branch: 3 }
  ];
  var BY_LON = {};
  TERMS.forEach(function (t, i) { t.index = i; BY_LON[t.lon] = t; });

  /* ---------- 시간 변환 ---------- */
  function unixMsToJD(ms) { return ms / MS_PER_DAY + 2440587.5; }
  function jdToUnixMs(jd) { return (jd - 2440587.5) * MS_PER_DAY; }

  /* ---------- ΔT (TT - UT1 근사) ---------- */
  var DT = DATA.DELTA_T;
  function deltaTSeconds(jd) {
    var year = 2000 + (jd - J2000) / 365.25;
    if (year <= DT[0][0]) return DT[0][1];
    var last = DT[DT.length - 1];
    if (year >= last[0]) return last[1];
    var i = Math.floor(year - DT[0][0]);
    var a = DT[i], b = DT[i + 1];
    var t = (year - a[0]) / (b[0] - a[0]);
    return a[1] + (b[1] - a[1]) * t;
  }

  /* ---------- VSOP87 합산 ---------- */
  function seriesSum(terms, T) {
    var total = 0;
    for (var p = 0; p < terms.length; p++) {
      var power = terms[p][0];
      var terms3 = terms[p][1];
      var sum = 0;
      for (var i = 0; i < terms3.length; i++) {
        var t3 = terms3[i];
        sum += t3[0] * Math.cos(t3[1] + t3[2] * T);
      }
      total += sum * Math.pow(T, power);
    }
    return total;
  }

  /* ---------- 장동(Δψ) — Meeus 22장 축약식(정확도 0.5″) ---------- */
  function nutationLongitude(jdTT) {
    var T = (jdTT - J2000) / 36525; // 율리우스 세기
    var Om = 125.04452 - 1934.136261 * T + 0.0020708 * T * T + T * T * T / 450000;
    var Ls = 280.4665 + 36000.7698 * T;
    var Lm = 218.3165 + 481267.8813 * T;
    var dpsi = (-17.20 * Math.sin(Om * D2R) - 1.32 * Math.sin(2 * Ls * D2R) -
      0.23 * Math.sin(2 * Lm * D2R) + 0.21 * Math.sin(2 * Om * D2R)) / 3600;
    return dpsi; // 도
  }

  function meanObliquity(jdTT) {
    var T = (jdTT - J2000) / 36525;
    return 23 + 26 / 60 + 21.448 / 3600 -
      (46.8150 * T + 0.00059 * T * T - 0.001813 * T * T * T) / 3600;
  }

  /* ---------- 태양 위치 ---------- */
  function sunPosition(jdTT) {
    var T = (jdTT - J2000) / 365250; // 율리우스 천년
    var L = seriesSum(DATA.VSOP.L, T) * R2D + 180; // 지구 황경 + 180°
    var B = seriesSum(DATA.VSOP.B, T) * R2D;
    var R = seriesSum(DATA.VSOP.R, T);
    return { lon: ((L % 360) + 360) % 360, lat: -B, radius: R };
  }

  function apparentLongitude(jdTT) {
    var p = sunPosition(jdTT);
    var dpsi = nutationLongitude(jdTT);
    var aberration = -20.4898 / (3600 * p.radius);
    var lon = p.lon + dpsi + aberration - 0.09033 / 3600;
    return ((lon % 360) + 360) % 360;
  }

  /* ---------- 특정 황경이 되는 순간(TT) ---------- */
  function solveLongitude(targetLon, jdGuessTT) {
    var jd = jdGuessTT;
    for (var i = 0; i < 12; i++) {
      var lon = apparentLongitude(jd);
      var diff = ((targetLon - lon + 540) % 360) - 180;
      jd += diff / 0.9856473;
      if (Math.abs(diff) < 1e-9) break;
    }
    return jd;
  }

  /* ---------- KST 표시 ---------- */
  function jdToKstParts(jdUT) {
    var ms = jdToUnixMs(jdUT) + 9 * 3600000;
    var dt = new Date(ms);
    return {
      year: dt.getUTCFullYear(), month: dt.getUTCMonth() + 1, day: dt.getUTCDate(),
      hour: dt.getUTCHours(), minute: dt.getUTCMinutes(), second: dt.getUTCSeconds(),
      ms: ms
    };
  }

  function pad(n, w) {
    var s = String(Math.abs(n));
    while (s.length < (w || 2)) s = '0' + s;
    return s;
  }

  function formatKst(parts, withSeconds) {
    return parts.year + '-' + pad(parts.month) + '-' + pad(parts.day) + ' ' +
      pad(parts.hour) + ':' + pad(parts.minute) +
      (withSeconds ? ':' + pad(parts.second) : '');
  }

  /* ---------- 절기 계산 ---------- */
  var yearCache = {};

  function termInstant(year, term) {
    // 그레고리력 연도 year 안의 절기 순간
    var seedMs = Date.UTC(year, term.month - 1, term.day, 12, 0, 0);
    var jdGuessTT = unixMsToJD(seedMs) + deltaTSeconds(unixMsToJD(seedMs)) / 86400;
    var jdTT = solveLongitude(term.lon, jdGuessTT);
    var jdUT = jdTT - deltaTSeconds(jdTT) / 86400;
    return {
      key: term.ko, hanja: term.hanja, lon: term.lon, jeol: term.jeol,
      branch: term.branch === undefined ? null : term.branch,
      jdTT: jdTT, jdUT: jdUT, ms: jdToUnixMs(jdUT),
      kst: jdToKstParts(jdUT)
    };
  }

  function termsOfYear(year) {
    if (yearCache[year]) return yearCache[year];
    var out = [];
    for (var i = 0; i < TERMS.length; i++) out.push(termInstant(year, TERMS[i]));
    out.sort(function (a, b) { return a.ms - b.ms; });
    yearCache[year] = out;
    return out;
  }

  // 여러 해 범위를 평평하게
  function termsBetween(yearFrom, yearTo) {
    var out = [];
    for (var y = yearFrom; y <= yearTo; y++) out = out.concat(termsOfYear(y));
    out.sort(function (a, b) { return a.ms - b.ms; });
    return out;
  }

  // 주어진 순간(UTC ms) 이전의 가장 가까운 절(節) — 사주의 월 경계
  function lastJeolBefore(ms) {
    var y = new Date(ms + 9 * 3600000).getUTCFullYear();
    var list = termsBetween(y - 2, y + 1);
    var found = null;
    for (var i = 0; i < list.length; i++) {
      if (list[i].jeol && list[i].ms <= ms) found = list[i];
      if (list[i].ms > ms) break;
    }
    return found;
  }

  // 주어진 순간 이후의 가장 가까운 절(節) — 대운 기산용
  function nextJeolAfter(ms) {
    var y = new Date(ms + 9 * 3600000).getUTCFullYear();
    var list = termsBetween(y - 1, y + 2);
    for (var i = 0; i < list.length; i++) {
      if (list[i].jeol && list[i].ms > ms) return list[i];
    }
    return null;
  }

  // 해당 양력 연도의 입춘
  function ipchunOf(year) {
    return termInstant(year, BY_LON[315]);
  }

  /* ---------- 균시차(Equation of Time) ---------- */
  // 반환: 분. 진태양시 = 평균태양시 + 균시차 (여기서는 서 → 동 부호 규약)
  function equationOfTime(jdTT) {
    var T = (jdTT - J2000) / 36525;
    var L0 = 280.46646 + 36000.76983 * T + 0.0003032 * T * T; // 태양 평균황경
    var eps = meanObliquity(jdTT) + nutationObliquityShort(jdTT);
    var p = sunPosition(jdTT);
    var dpsi = nutationLongitude(jdTT);
    var lambda = p.lon + dpsi + (-20.4898 / (3600 * p.radius));
    // 겉보기 적경
    var alpha = Math.atan2(Math.cos(eps * D2R) * Math.sin(lambda * D2R), Math.cos(lambda * D2R)) * R2D;
    alpha = ((alpha % 360) + 360) % 360;
    var eot = L0 - 0.0057183 - alpha + dpsi * Math.cos(eps * D2R);
    eot = ((eot + 180) % 360 + 360) % 360 - 180;
    return eot * 4; // 분
  }

  function nutationObliquityShort(jdTT) {
    var T = (jdTT - J2000) / 36525;
    var Om = 125.04452 - 1934.136261 * T;
    var Ls = 280.4665 + 36000.7698 * T;
    var Lm = 218.3165 + 481267.8813 * T;
    return (9.20 * Math.cos(Om * D2R) + 0.57 * Math.cos(2 * Ls * D2R) +
      0.10 * Math.cos(2 * Lm * D2R) - 0.09 * Math.cos(2 * Om * D2R)) / 3600;
  }

  global.NOAH = global.NOAH || {};
  global.NOAH.SolarTerms = {
    VERSION: '1.0.0',
    TERMS: TERMS,
    deltaTSeconds: deltaTSeconds,
    apparentLongitude: apparentLongitude,
    sunPosition: sunPosition,
    nutationLongitude: nutationLongitude,
    solveLongitude: solveLongitude,
    unixMsToJD: unixMsToJD,
    jdToUnixMs: jdToUnixMs,
    jdToKstParts: jdToKstParts,
    formatKst: formatKst,
    pad: pad,
    termInstant: termInstant,
    termsOfYear: termsOfYear,
    termsBetween: termsBetween,
    lastJeolBefore: lastJeolBefore,
    nextJeolAfter: nextJeolAfter,
    ipchunOf: ipchunOf,
    equationOfTime: equationOfTime,
    meanObliquity: meanObliquity
  };
})(typeof window !== 'undefined' ? window : globalThis);
