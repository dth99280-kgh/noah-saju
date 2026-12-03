/* NOAH SAJU — 표준시·서머타임·진태양시 엔진
 * ------------------------------------------------------------------
 * 1) 한국 표준시 변천 (IANA tz database Asia/Seoul 기준)
 *      1908-04-01 ~ 1911-12-31 : UTC+8:30 (동경 127.5°)
 *      1912-01-01 ~ 1954-03-20 : UTC+9:00 (동경 135°)
 *      1954-03-21 ~ 1961-08-09 : UTC+8:30 (동경 127.5°)
 *      1961-08-10 ~ 현재       : UTC+9:00 (동경 135°)
 *    (1908-04-01 이전은 서울 지방평균시 UTC+8:27:52)
 * 2) 한국 서머타임 12개 구간 (1948~1951, 1955~1960, 1987~1988)
 * 3) 주요 출생 국가·도시의 표준시와 경도
 * 4) 지방평균태양시(LMT)와 균시차(Equation of Time)를 반영한 진태양시(TST)
 *
 * 진태양시 = UTC + (경도 × 4분) + 균시차
 *   기준 표준시 자오선과의 차이 (경도 - 자오선) × 4분 이 LMT 보정량이다.
 */
(function (global) {
  'use strict';

  var SolarTerms = global.NOAH.SolarTerms;
  var MIN = 60000;

  /* ---------- 한국 표준시 변천 ---------- */
  // from/to 는 그 시각이 적용되는 "지방 시계" 기준 [from, to)
  var KOREA_OFFSETS = [
    { from: null, to: [1908, 4, 1, 0, 0], offset: 508, meridian: 126.9645, label: '서울 지방평균시(UTC+8:27:52)' },
    { from: [1908, 4, 1, 0, 0], to: [1912, 1, 1, 0, 0], offset: 510, meridian: 127.5, label: '한국 표준시 UTC+8:30 (동경 127.5°)' },
    { from: [1912, 1, 1, 0, 0], to: [1954, 3, 21, 0, 0], offset: 540, meridian: 135, label: '한국 표준시 UTC+9:00 (동경 135°)' },
    { from: [1954, 3, 21, 0, 0], to: [1961, 8, 10, 0, 0], offset: 510, meridian: 127.5, label: '한국 표준시 UTC+8:30 (동경 127.5°)' },
    { from: [1961, 8, 10, 0, 0], to: null, offset: 540, meridian: 135, label: '한국 표준시 UTC+9:00 (동경 135°)' }
  ];

  // 서머타임: startLocal 은 시행 직전 시계, endLocal 은 시행 중 시계 기준
  var KOREA_DST = [
    { year: 1948, start: [1948, 6, 1, 0, 0], end: [1948, 9, 13, 0, 0], before: 540, during: 600 },
    { year: 1949, start: [1949, 4, 3, 0, 0], end: [1949, 9, 11, 0, 0], before: 540, during: 600 },
    { year: 1950, start: [1950, 4, 1, 0, 0], end: [1950, 9, 10, 0, 0], before: 540, during: 600 },
    { year: 1951, start: [1951, 5, 6, 0, 0], end: [1951, 9, 9, 0, 0], before: 540, during: 600 },
    { year: 1955, start: [1955, 5, 5, 0, 0], end: [1955, 9, 9, 0, 0], before: 510, during: 570 },
    { year: 1956, start: [1956, 5, 20, 0, 0], end: [1956, 9, 30, 0, 0], before: 510, during: 570 },
    { year: 1957, start: [1957, 5, 5, 0, 0], end: [1957, 9, 22, 0, 0], before: 510, during: 570 },
    { year: 1958, start: [1958, 5, 4, 0, 0], end: [1958, 9, 21, 0, 0], before: 510, during: 570 },
    { year: 1959, start: [1959, 5, 3, 0, 0], end: [1959, 9, 20, 0, 0], before: 510, during: 570 },
    { year: 1960, start: [1960, 5, 1, 0, 0], end: [1960, 9, 18, 0, 0], before: 510, during: 570 },
    { year: 1987, start: [1987, 5, 10, 2, 0], end: [1987, 10, 11, 3, 0], before: 540, during: 600 },
    { year: 1988, start: [1988, 5, 8, 2, 0], end: [1988, 10, 9, 3, 0], before: 540, during: 600 }
  ];

  /* ---------- 지역 데이터 ---------- */
  // kind:'korea' 는 위 표준시·서머타임 이력을 자동 적용한다.
  var COUNTRIES = [
    {
      id: 'KR', name: '대한민국', kind: 'korea', cities: [
        { id: 'seoul', name: '서울', lon: 126.9780 },
        { id: 'busan', name: '부산', lon: 129.0756 },
        { id: 'daegu', name: '대구', lon: 128.6014 },
        { id: 'dalseong', name: '대구 달성군', lon: 128.4320 },
        { id: 'incheon', name: '인천', lon: 126.7052 },
        { id: 'gwangju', name: '광주', lon: 126.8526 },
        { id: 'daejeon', name: '대전', lon: 127.3845 },
        { id: 'ulsan', name: '울산', lon: 129.3114 },
        { id: 'sejong', name: '세종', lon: 127.2890 },
        { id: 'suwon', name: '수원', lon: 127.0089 },
        { id: 'chuncheon', name: '춘천', lon: 127.7342 },
        { id: 'jeonju', name: '전주', lon: 127.1480 },
        { id: 'cheongju', name: '청주', lon: 127.4890 },
        { id: 'pohang', name: '포항', lon: 129.3650 },
        { id: 'changwon', name: '창원', lon: 128.6811 },
        { id: 'jeju', name: '제주', lon: 126.5312 },
        { id: 'mokpo', name: '목포', lon: 126.3922 },
        { id: 'gangneung', name: '강릉', lon: 128.8761 },
        { id: 'andong', name: '안동', lon: 128.7294 },
        { id: 'yeosu', name: '여수', lon: 127.6622 }
      ]
    },
    { id: 'JP', name: '일본', offset: 540, cities: [{ id: 'tokyo', name: '도쿄', lon: 139.6917 }, { id: 'osaka', name: '오사카', lon: 135.5023 }, { id: 'fukuoka', name: '후쿠오카', lon: 130.4017 }, { id: 'sapporo', name: '삿포로', lon: 141.3544 }] },
    { id: 'CN', name: '중국', offset: 480, cities: [{ id: 'beijing', name: '베이징', lon: 116.4074 }, { id: 'shanghai', name: '상하이', lon: 121.4737 }, { id: 'guangzhou', name: '광저우', lon: 113.2644 }, { id: 'yanji', name: '옌지(연변)', lon: 129.5080 }, { id: 'shenyang', name: '선양', lon: 123.4315 }] },
    { id: 'TW', name: '대만', offset: 480, cities: [{ id: 'taipei', name: '타이베이', lon: 121.5654 }, { id: 'kaohsiung', name: '가오슝', lon: 120.3014 }] },
    { id: 'HK', name: '홍콩', offset: 480, cities: [{ id: 'hongkong', name: '홍콩', lon: 114.1694 }] },
    { id: 'MO', name: '마카오', offset: 480, cities: [{ id: 'macau', name: '마카오', lon: 113.5439 }] },
    { id: 'KP', name: '조선민주주의인민공화국', offset: 540, cities: [{ id: 'pyongyang', name: '평양', lon: 125.7625 }, { id: 'hamhung', name: '함흥', lon: 127.5364 }] },
    { id: 'MN', name: '몽골', offset: 480, cities: [{ id: 'ulaanbaatar', name: '울란바토르', lon: 106.9057 }] },
    { id: 'VN', name: '베트남', offset: 420, cities: [{ id: 'hanoi', name: '하노이', lon: 105.8342 }, { id: 'hochiminh', name: '호찌민', lon: 106.6297 }, { id: 'danang', name: '다낭', lon: 108.2022 }] },
    { id: 'TH', name: '태국', offset: 420, cities: [{ id: 'bangkok', name: '방콕', lon: 100.5018 }] },
    { id: 'PH', name: '필리핀', offset: 480, cities: [{ id: 'manila', name: '마닐라', lon: 120.9842 }, { id: 'cebu', name: '세부', lon: 123.8854 }] },
    { id: 'SG', name: '싱가포르', offset: 480, cities: [{ id: 'singapore', name: '싱가포르', lon: 103.8198 }] },
    { id: 'MY', name: '말레이시아', offset: 480, cities: [{ id: 'kualalumpur', name: '쿠알라룸푸르', lon: 101.6869 }] },
    { id: 'ID', name: '인도네시아', offset: 420, cities: [{ id: 'jakarta', name: '자카르타', lon: 106.8456 }, { id: 'bali', name: '덴파사르', lon: 115.1889 }] },
    { id: 'IN', name: '인도', offset: 330, cities: [{ id: 'newdelhi', name: '뉴델리', lon: 77.2090 }, { id: 'mumbai', name: '뭄바이', lon: 72.8777 }] },
    { id: 'NP', name: '네팔', offset: 345, cities: [{ id: 'kathmandu', name: '카트만두', lon: 85.3240 }] },
    { id: 'AE', name: '아랍에미리트', offset: 240, cities: [{ id: 'dubai', name: '두바이', lon: 55.2708 }, { id: 'abudhabi', name: '아부다비', lon: 54.3773 }] },
    { id: 'SA', name: '사우디아라비아', offset: 180, cities: [{ id: 'riyadh', name: '리야드', lon: 46.6753 }] },
    { id: 'TR', name: '튀르키예', offset: 180, cities: [{ id: 'istanbul', name: '이스탄불', lon: 28.9784 }, { id: 'ankara', name: '앙카라', lon: 32.8597 }] },
    { id: 'RU', name: '러시아', offset: 180, cities: [{ id: 'moscow', name: '모스크바', lon: 37.6173 }, { id: 'vladivostok', name: '블라디보스토크', lon: 131.8855 }, { id: 'sakhalin', name: '유즈노사할린스크', lon: 142.7380 }] },
    { id: 'GB', name: '영국', offset: 0, cities: [{ id: 'london', name: '런던', lon: -0.1276 }] },
    { id: 'FR', name: '프랑스', offset: 60, cities: [{ id: 'paris', name: '파리', lon: 2.3522 }] },
    { id: 'DE', name: '독일', offset: 60, cities: [{ id: 'berlin', name: '베를린', lon: 13.4050 }, { id: 'frankfurt', name: '프랑크푸르트', lon: 8.6821 }] },
    { id: 'IT', name: '이탈리아', offset: 60, cities: [{ id: 'rome', name: '로마', lon: 12.4964 }] },
    { id: 'ES', name: '스페인', offset: 60, cities: [{ id: 'madrid', name: '마드리드', lon: -3.7038 }] },
    { id: 'NL', name: '네덜란드', offset: 60, cities: [{ id: 'amsterdam', name: '암스테르담', lon: 4.9041 }] },
    { id: 'US', name: '미국', offset: -300, cities: [
      { id: 'newyork', name: '뉴욕', lon: -74.0060, offset: -300 },
      { id: 'losangeles', name: '로스앤젤레스', lon: -118.2437, offset: -480 },
      { id: 'chicago', name: '시카고', lon: -87.6298, offset: -360 },
      { id: 'houston', name: '휴스턴', lon: -95.3698, offset: -360 },
      { id: 'seattle', name: '시애틀', lon: -122.3321, offset: -480 },
      { id: 'denver', name: '덴버', lon: -104.9903, offset: -420 },
      { id: 'atlanta', name: '애틀랜타', lon: -84.3880, offset: -300 },
      { id: 'honolulu', name: '호놀룰루', lon: -157.8583, offset: -600 }
    ] },
    { id: 'CA', name: '캐나다', offset: -300, cities: [{ id: 'toronto', name: '토론토', lon: -79.3832, offset: -300 }, { id: 'vancouver', name: '밴쿠버', lon: -123.1207, offset: -480 }] },
    { id: 'MX', name: '멕시코', offset: -360, cities: [{ id: 'mexicocity', name: '멕시코시티', lon: -99.1332 }] },
    { id: 'BR', name: '브라질', offset: -180, cities: [{ id: 'saopaulo', name: '상파울루', lon: -46.6333 }] },
    { id: 'AR', name: '아르헨티나', offset: -180, cities: [{ id: 'buenosaires', name: '부에노스아이레스', lon: -58.3816 }] },
    { id: 'AU', name: '호주', offset: 600, cities: [{ id: 'sydney', name: '시드니', lon: 151.2093 }, { id: 'melbourne', name: '멜버른', lon: 144.9631 }, { id: 'brisbane', name: '브리즈번', lon: 153.0251, offset: 600 }, { id: 'perth', name: '퍼스', lon: 115.8605, offset: 480 }] },
    { id: 'NZ', name: '뉴질랜드', offset: 720, cities: [{ id: 'auckland', name: '오클랜드', lon: 174.7633 }] },
    { id: 'EG', name: '이집트', offset: 120, cities: [{ id: 'cairo', name: '카이로', lon: 31.2357 }] },
    { id: 'ZA', name: '남아프리카공화국', offset: 120, cities: [{ id: 'capetown', name: '케이프타운', lon: 18.4241 }] },
    { id: 'KE', name: '케냐', offset: 180, cities: [{ id: 'nairobi', name: '나이로비', lon: 36.8219 }] },
    { id: 'IL', name: '이스라엘', offset: 120, cities: [{ id: 'telaviv', name: '텔아비브', lon: 34.7818 }] },
    { id: 'CUSTOM', name: '기타(직접 입력)', kind: 'custom', cities: [{ id: 'custom', name: '직접 입력', lon: null }] }
  ];

  function findCountry(id) {
    for (var i = 0; i < COUNTRIES.length; i++) if (COUNTRIES[i].id === id) return COUNTRIES[i];
    return null;
  }
  function findCity(country, cityId) {
    if (!country) return null;
    for (var i = 0; i < country.cities.length; i++) if (country.cities[i].id === cityId) return country.cities[i];
    return country.cities[0];
  }

  /* ---------- 날짜 유틸 ---------- */
  function localMinutes(parts) {
    // 로컬 달력 시각을 "1970-01-01 부터의 분" 으로 (UTC 기준 산술)
    return Date.UTC(parts[0], parts[1] - 1, parts[2], parts[3] || 0, parts[4] || 0, 0) / MIN;
  }

  function compareParts(a, b) {
    return localMinutes(a) - localMinutes(b);
  }

  /* ---------- 한국 표준시 판정 ---------- */
  function koreaStandardOffset(parts) {
    var t = localMinutes(parts);
    for (var i = 0; i < KOREA_OFFSETS.length; i++) {
      var e = KOREA_OFFSETS[i];
      var fromOk = !e.from || t >= localMinutes(e.from);
      var toOk = !e.to || t < localMinutes(e.to);
      if (fromOk && toOk) return e;
    }
    return KOREA_OFFSETS[KOREA_OFFSETS.length - 1];
  }

  function koreaDst(parts) {
    var t = localMinutes(parts);
    for (var i = 0; i < KOREA_DST.length; i++) {
      var d = KOREA_DST[i];
      if (t >= localMinutes(d.start) && t < localMinutes(d.end)) return d;
    }
    return null;
  }

  /* 한 시계 시각이 "사라진 시각"인지 확인 (서머타임 시작) */
  function koreaNonexistent(parts) {
    var t = localMinutes(parts);
    for (var i = 0; i < KOREA_DST.length; i++) {
      var d = KOREA_DST[i];
      var startStd = localMinutes(d.start); // 시작 직전 시계
      if (t >= startStd && t < startStd + 60) return d;
    }
    return null;
  }

  /* 한 시계 시각이 두 번 존재하는지 (서머타임 종료) */
  function koreaAmbiguous(parts) {
    var t = localMinutes(parts);
    for (var i = 0; i < KOREA_DST.length; i++) {
      var d = KOREA_DST[i];
      var endDst = localMinutes(d.end); // 서머타임 시계 기준 종료
      if (t >= endDst - 60 && t < endDst) return d;
    }
    return null;
  }

  /* ---------- 해석 ---------- */
  /**
   * @param {Object} o
   *   regionId, cityId, y,m,d,h,mi
   *   manualOffset (분), manualLon (도), useDst (해외 수동 서머타임)
   */
  function resolve(o) {
    var country = findCountry(o.regionId) || COUNTRIES[0];
    var city = findCity(country, o.cityId);
    var parts = [o.y, o.m, o.d, o.h || 0, o.mi || 0];
    var warnings = [];
    var result = {
      countryId: country.id, countryName: country.name,
      cityId: city.id, cityName: city.name,
      longitude: null, standardOffset: null, dstApplied: false,
      offset: null, meridian: null, label: '', dstNote: ''
    };

    if (country.kind === 'custom') {
      var off = typeof o.manualOffset === 'number' ? o.manualOffset : 540;
      var lon = typeof o.manualLon === 'number' ? o.manualLon : 127.5;
      result.standardOffset = off;
      result.dstApplied = !!o.useDst;
      result.offset = off + (o.useDst ? 60 : 0);
      result.meridian = off / 4;
      result.longitude = lon;
      result.label = '직접 입력 UTC' + formatOffset(off) + ' / 경도 ' + lon.toFixed(3) + '°';
      result.dstNote = o.useDst ? '서머타임 +1시간(직접 지정)' : '';
      return result;
    }

    if (country.kind === 'korea') {
      var std = koreaStandardOffset(parts);
      var dst = koreaDst(parts);
      var ne = koreaNonexistent(parts);
      var amb = koreaAmbiguous(parts);
      if (ne) warnings.push('입력한 시각은 서머타임이 시작되어 시계에서 사라진 시각입니다. 실제 순간이 하나로 정해지지 않습니다.');
      if (amb) warnings.push('입력한 시각은 서머타임이 끝나며 두 번 지나간 시각입니다. 서머타임 쪽 시각으로 해석했습니다.');
      result.standardOffset = std.offset;
      result.meridian = std.meridian;
      result.dstApplied = !!dst;
      result.offset = std.offset + (dst ? 60 : 0);
      result.longitude = city.lon;
      result.label = std.label;
      result.dstNote = dst ? (dst.start[0] + '년 서머타임(+1시간)') : '';
      result.warnings = warnings;
      return result;
    }

    var base = (typeof city.offset === 'number') ? city.offset : country.offset;
    result.standardOffset = base;
    result.dstApplied = !!o.useDst;
    result.offset = base + (o.useDst ? 60 : 0);
    result.meridian = base / 4;
    result.longitude = city.lon;
    result.label = country.name + ' 표준시 UTC' + formatOffset(base);
    result.dstNote = o.useDst ? '서머타임 +1시간(직접 지정)' : '';
    result.warnings = warnings;
    return result;
  }

  function formatOffset(min) {
    var sign = min < 0 ? '-' : '+';
    var a = Math.abs(min);
    var h = Math.floor(a / 60);
    var m = a % 60;
    return sign + h + (m ? ':' + (m < 10 ? '0' : '') + m : ':00');
  }

  /* ---------- UTC 순간으로 변환 ---------- */
  function toUtcMs(parts, offsetMinutes) {
    return localMinutes(parts) * MIN - offsetMinutes * MIN;
  }

  /* ---------- 진태양시 ---------- */
  /**
   * @param {number} utcMs
   * @param {number} longitude 도(동경 +)
   * @param {number} standardMeridian 기준 자오선(도)
   */
  function trueSolarTime(utcMs, longitude, standardMeridian) {
    var jdUT = SolarTerms.unixMsToJD(utcMs);
    var jdTT = jdUT + SolarTerms.deltaTSeconds(jdUT) / 86400;
    var eot = SolarTerms.equationOfTime(jdTT); // 분
    var lonCorrection = (longitude - standardMeridian) * 4; // 분
    var totalCorrection = lonCorrection + eot;
    var tstMs = utcMs + (longitude * 4 + eot) * MIN;
    var d = new Date(tstMs);
    return {
      correctionMinutes: totalCorrection,
      longitudeCorrectionMinutes: lonCorrection,
      equationOfTimeMinutes: eot,
      ms: tstMs,
      year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate(),
      hour: d.getUTCHours(), minute: d.getUTCMinutes(), second: d.getUTCSeconds()
    };
  }

  function localMeanTime(utcMs, longitude) {
    var ms = utcMs + longitude * 4 * MIN;
    var d = new Date(ms);
    return {
      ms: ms, year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate(),
      hour: d.getUTCHours(), minute: d.getUTCMinutes()
    };
  }

  global.NOAH = global.NOAH || {};
  global.NOAH.Timezone = {
    VERSION: '1.0.0',
    COUNTRIES: COUNTRIES,
    KOREA_OFFSETS: KOREA_OFFSETS,
    KOREA_DST: KOREA_DST,
    findCountry: findCountry,
    findCity: findCity,
    resolve: resolve,
    toUtcMs: toUtcMs,
    localMinutes: localMinutes,
    formatOffset: formatOffset,
    trueSolarTime: trueSolarTime,
    localMeanTime: localMeanTime,
    koreaStandardOffset: koreaStandardOffset,
    koreaDst: koreaDst
  };
})(typeof window !== 'undefined' ? window : globalThis);
