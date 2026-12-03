/* NOAH SAJU — 음양력 변환 엔진
 * ------------------------------------------------------------------
 * KASI(한국천문연구원) 호환 음양력 데이터(korean_lunar_calendar, 1000~2050)에서
 * 1900~2050년 구간을 뽑아 쓴다. 계산은 전부 이 파일 안에서 끝나며 외부 API·AI에
 * 의존하지 않는다.
 *
 * 지원 범위
 *   음력 1900-01-01 ~ 2050-11-18
 *   양력 1900-01-31 ~ 2050-12-31
 *
 * 윤달: 해당 연도의 윤달이 아니면 변환을 거부한다(임의 보정 없음).
 * 존재하지 않는 날짜(2월 30일 등)도 거부한다.
 */
(function (global) {
  'use strict';

  var TABLE = global.NOAH_LUNAR_TABLE;
  if (!TABLE) {
    throw new Error('lunar-table.js 를 먼저 불러와야 합니다.');
  }

  var START_YEAR = TABLE.START_YEAR;
  var END_YEAR = TABLE.END_YEAR;
  var CODES = TABLE.CODES;
  var ANCHOR = TABLE.ANCHOR; // [1900, 1, 31] = 음력 1900-01-01

  /* ---------- 그레고리력 <-> JDN ---------- */
  function toJDN(y, m, d) {
    var a = Math.floor((14 - m) / 12);
    var y2 = y + 4800 - a;
    var m2 = m + 12 * a - 3;
    return d + Math.floor((153 * m2 + 2) / 5) + 365 * y2 +
      Math.floor(y2 / 4) - Math.floor(y2 / 100) + Math.floor(y2 / 400) - 32045;
  }

  function fromJDN(jdn) {
    var a = jdn + 32044;
    var b = Math.floor((4 * a + 3) / 146097);
    var c = a - Math.floor(146097 * b / 4);
    var d = Math.floor((4 * c + 3) / 1461);
    var e = c - Math.floor(1461 * d / 4);
    var m = Math.floor((5 * e + 2) / 153);
    return {
      year: 100 * b + d - 4800 + Math.floor(m / 10),
      month: m + 3 - 12 * Math.floor(m / 10),
      day: e - Math.floor((153 * m + 2) / 5) + 1
    };
  }

  function isGregorianLeap(y) {
    return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
  }

  function gregorianMonthDays(y, m) {
    if (m === 2) return isGregorianLeap(y) ? 29 : 28;
    return [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1];
  }

  /* ---------- 음력 테이블 해석 ---------- */
  function codeOf(year) {
    return CODES[year - START_YEAR];
  }

  function lunarYearDays(year) {
    return (codeOf(year) >>> 17) & 0x1ff;
  }

  function leapMonthOf(year) {
    return (codeOf(year) >>> 12) & 0x0f;
  }

  function lunarMonthDays(year, month) {
    return ((codeOf(year) >>> (12 - month)) & 0x01) ? 30 : 29;
  }

  function lunarLeapMonthDays(year) {
    return ((codeOf(year) >>> 16) & 0x01) ? 30 : 29;
  }

  function solarLeapOfLunarYear(year) {
    // 해당 음력년의 설날이 속한 양력년이 윤년인지 (테이블 bit30)
    return !!((codeOf(year) >>> 30) & 0x01);
  }

  var ANCHOR_JDN = toJDN(ANCHOR[0], ANCHOR[1], ANCHOR[2]);
  var LAST_LUNAR_JDN = (function () {
    var days = 0;
    for (var y = START_YEAR; y < END_YEAR; y++) days += lunarYearDays(y);
    var code = codeOf(END_YEAR);
    var lm = leapMonthOf(END_YEAR);
    for (var m = 1; m < 11; m++) {
      days += lunarMonthDays(END_YEAR, m);
      if (lm === m) days += lunarLeapMonthDays(END_YEAR);
    }
    return ANCHOR_JDN + days + 18 - 1; // 음력 2050-11-18
  })();
  var LAST_SOLAR_JDN = toJDN(END_YEAR, 12, 31);

  /* ---------- 검증 ---------- */
  function checkSolar(y, m, d) {
    if (!isInt(y) || !isInt(m) || !isInt(d)) return 'INVALID_TYPE';
    if (m < 1 || m > 12) return 'INVALID_MONTH';
    if (d < 1 || d > gregorianMonthDays(y, m)) return 'INVALID_DAY';
    var j = toJDN(y, m, d);
    if (j < ANCHOR_JDN) return 'OUT_OF_RANGE';
    if (j > LAST_SOLAR_JDN) return 'OUT_OF_RANGE';
    return null;
  }

  function lunarOrdinal(y, m, d, leap) {
    var days = 0;
    for (var yy = START_YEAR; yy < y; yy++) days += lunarYearDays(yy);
    var leapM = leapMonthOf(y);
    for (var mm = 1; mm < m; mm++) {
      days += lunarMonthDays(y, mm);
      if (leapM === mm) days += lunarLeapMonthDays(y);
    }
    if (leap) days += lunarMonthDays(y, m);
    return days + d - 1;
  }

  function checkLunar(y, m, d, leap) {
    if (!isInt(y) || !isInt(m) || !isInt(d)) return 'INVALID_TYPE';
    if (y < START_YEAR || y > END_YEAR) return 'OUT_OF_RANGE';
    if (m < 1 || m > 12) return 'INVALID_MONTH';
    if (leap && leapMonthOf(y) !== m) return 'INVALID_LEAP_MONTH';
    var limit = leap ? lunarLeapMonthDays(y) : lunarMonthDays(y, m);
    if (d < 1 || d > limit) return 'INVALID_DAY';
    if (ANCHOR_JDN + lunarOrdinal(y, m, d, leap) > LAST_SOLAR_JDN) return 'OUT_OF_RANGE';
    return null;
  }

  function isInt(v) {
    return typeof v === 'number' && isFinite(v) && Math.floor(v) === v;
  }

  /* ---------- 변환 ---------- */
  function solarToLunar(y, m, d) {
    var err = checkSolar(y, m, d);
    if (err) return { ok: false, error: err };
    var n = toJDN(y, m, d) - ANCHOR_JDN; // 음력 1900-01-01 부터 지난 날 수
    var ly = START_YEAR;
    while (ly <= END_YEAR && n >= lunarYearDays(ly)) {
      n -= lunarYearDays(ly);
      ly++;
    }
    if (ly > END_YEAR) return { ok: false, error: 'OUT_OF_RANGE' };
    var lm = 1;
    var leap = false;
    var leapM = leapMonthOf(ly);
    while (lm <= 12) {
      var md = lunarMonthDays(ly, lm);
      if (n < md) break;
      n -= md;
      if (leapM === lm) {
        var lmd = lunarLeapMonthDays(ly);
        if (n < lmd) { leap = true; break; }
        n -= lmd;
      }
      lm++;
    }
    if (lm > 12) return { ok: false, error: 'INTERNAL' };
    return {
      ok: true, year: ly, month: lm, day: n + 1, leap: leap,
      solarLeapYear: solarLeapOfLunarYear(ly)
    };
  }

  function lunarToSolar(y, m, d, leap) {
    var err = checkLunar(y, m, d, leap);
    if (err) return { ok: false, error: err };
    var days = lunarOrdinal(y, m, d, leap);
    var s = fromJDN(ANCHOR_JDN + days);
    return { ok: true, year: s.year, month: s.month, day: s.day };
  }

  /* ---------- 편의 함수 ---------- */
  function daysInLunarMonth(y, m, leap) {
    if (leap) return leapMonthOf(y) === m ? lunarLeapMonthDays(y) : 0;
    return lunarMonthDays(y, m);
  }

  function lunarMonthList(y) {
    // 그 해의 달 순서: [{month, leap, days}...]
    var out = [];
    var lm = leapMonthOf(y);
    for (var m = 1; m <= 12; m++) {
      out.push({ month: m, leap: false, days: lunarMonthDays(y, m) });
      if (lm === m) out.push({ month: m, leap: true, days: lunarLeapMonthDays(y) });
    }
    return out;
  }

  function weekday(y, m, d) {
    // 0 = 일요일
    return (toJDN(y, m, d) + 1) % 7;
  }

  function rangeInfo() {
    var first = fromJDN(ANCHOR_JDN);
    var last = fromJDN(LAST_SOLAR_JDN);
    return {
      lunarMin: { year: START_YEAR, month: 1, day: 1 },
      lunarMax: { year: END_YEAR, month: 11, day: 18 },
      solarMin: first,
      solarMax: last
    };
  }

  var ERRORS = {
    OUT_OF_RANGE: '지원 범위(양력 1900-01-31 ~ 2050-12-31)를 벗어난 날짜입니다.',
    INVALID_DATE: '존재하지 않는 날짜입니다.',
    INVALID_DAY: '그 달에 없는 날짜입니다.',
    INVALID_MONTH: '월은 1~12 사이여야 합니다.',
    INVALID_LEAP_MONTH: '그 해에는 해당 월의 윤달이 없습니다.',
    INVALID_TYPE: '날짜 형식이 올바르지 않습니다.',
    INTERNAL: '변환 중 내부 오류가 발생했습니다.'
  };

  global.NOAH = global.NOAH || {};
  global.NOAH.Lunar = {
    VERSION: '1.0.0',
    RANGE: rangeInfo(),
    ERRORS: ERRORS,
    toJDN: toJDN,
    fromJDN: fromJDN,
    isGregorianLeap: isGregorianLeap,
    gregorianMonthDays: gregorianMonthDays,
    solarToLunar: solarToLunar,
    lunarToSolar: lunarToSolar,
    lunarYearDays: lunarYearDays,
    lunarMonthDays: daysInLunarMonth,
    lunarMonthList: lunarMonthList,
    leapMonthOf: leapMonthOf,
    leapMonths: TABLE.LEAP_MONTHS,
    weekday: weekday,
    checkSolar: checkSolar,
    checkLunar: checkLunar
  };
})(typeof window !== 'undefined' ? window : globalThis);
