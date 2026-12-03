/* NOAH SAJU — KASI 호환 음양력 테이블 (자동 생성 파일)
 * 원천: korean_lunar_calendar (KASI/한국천문연구원 음양력 데이터, 1000~2050)
 * 구간: 음력 1900~2050년 / 생성: tools/gen_lunar_table.py
 * 수정하지 마세요. 테이블을 바꾸려면 생성 스크립트를 고쳐 다시 만드세요.
 * 코드 구조: bit30 양력윤년, bit25..17 음력년일수, bit15..12 윤달월,
 *            bit16 윤달크기, bit12-m m월 크기(1=30일)
 */
(function (global) {
  'use strict';
  var START_YEAR = 1900;
  var END_YEAR = 2050;
  // 1900-01-01(음력)에 대응하는 양력 날짜
  var ANCHOR = [1900, 1, 31];
  var CODES = [
    0x830084bd, 0x82c404ae, 0x82c60a57, 0x82fe554d, 0xc2c40d26, 0x82c60d95, 0x83014655, 0x82c4056a,
    0xc2c609ad, 0x8300255d, 0x82c404ae, 0x83006a5b, 0xc2c40a4d, 0x82c40d25, 0x83005da9, 0x82c60b55,
    0xc2c4056a, 0x83002ada, 0x82c6095d, 0x830074bb, 0xc2c4049b, 0x82c40a4b, 0x83005b4b, 0x82c406a9,
    0xc2c40ad4, 0x83024bb5, 0x82c402b6, 0x82c6095b, 0xc3002537, 0x82c40497, 0x82fe6656, 0x82c40e4a,
    0xc2c60ea5, 0x830156a9, 0x82c605b5, 0x82c402b6, 0xc30138ae, 0x82c4092e, 0x83017c8d, 0x82c40c95,
    0xc2c40d4a, 0x83016d8a, 0x82c60b69, 0x82c6056d, 0xc301425b, 0x82c4025d, 0x82c4092d, 0x83002d2b,
    0xc2c40a95, 0x83007d55, 0x82c40b4a, 0x82c60b55, 0xc3015555, 0x82c604db, 0x82c4025b, 0x83013857,
    0xc2c4052b, 0x83008a9b, 0x82c40695, 0x82c406aa, 0xc3006aea, 0x82c60ab5, 0x82c404b6, 0x83004aae,
    0xc2c60a57, 0x82c40527, 0x82fe3726, 0x82c60d95, 0xc30076b5, 0x82c4056a, 0x82c609ad, 0x830054dd,
    0xc2c404ae, 0x82c40a4e, 0x83004d4d, 0x82c40d25, 0xc3008d59, 0x82c40b54, 0x82c60d6a, 0x8301695a,
    0xc2c6095b, 0x82c4049b, 0x83004a9b, 0x82c40a4b, 0xc300ab27, 0x82c406a5, 0x82c406d4, 0x83026b75,
    0xc2c402b6, 0x82c6095b, 0x830054b7, 0x82c40497, 0xc2c4064b, 0x82fe374a, 0x82c60ea5, 0x830086d9,
    0xc2c605ad, 0x82c402b6, 0x8300596e, 0x82c4092e, 0xc2c40c96, 0x83004e95, 0x82c40d4a, 0x82c60da5,
    0xc3002755, 0x82c4056c, 0x83027abb, 0x82c4025d, 0xc2c4092d, 0x83005cab, 0x82c40a95, 0x82c40b4a,
    0xc3013b4a, 0x82c60b55, 0x8300955d, 0x82c404ba, 0xc2c60a5b, 0x83005557, 0x82c4052b, 0x82c40a95,
    0xc3004b95, 0x82c406aa, 0x82c60ad5, 0x830026b5, 0xc2c404b6, 0x83006a6e, 0x82c60a57, 0x82c40527,
    0xc2fe56a6, 0x82c60d93, 0x82c405aa, 0x83003b6a, 0xc2c6096d, 0x8300b4af, 0x82c404ae, 0x82c40a4d,
    0xc3016d0d, 0x82c40d25, 0x82c40d52, 0x83005dd4, 0xc2c60b6a, 0x82c6096d, 0x8300255b, 0x82c4049b,
    0xc3007a57, 0x82c40a4b, 0x82c40b25, 0x83015b25, 0xc2c406d4, 0x82c60ada, 0x830138b6
  ];
  var LEAP_MONTHS = {"1900": 8, "1903": 5, "1906": 4, "1909": 2, "1911": 6, "1914": 5, "1917": 2, "1919": 7, "1922": 5, "1925": 4, "1928": 2, "1930": 6, "1933": 5, "1936": 3, "1938": 7, "1941": 6, "1944": 4, "1947": 2, "1949": 7, "1952": 5, "1955": 3, "1957": 8, "1960": 6, "1963": 4, "1966": 3, "1968": 7, "1971": 5, "1974": 4, "1976": 8, "1979": 6, "1982": 4, "1984": 10, "1987": 6, "1990": 5, "1993": 3, "1995": 8, "1998": 5, "2001": 4, "2004": 2, "2006": 7, "2009": 5, "2012": 3, "2014": 9, "2017": 5, "2020": 4, "2023": 2, "2025": 6, "2028": 5, "2031": 3, "2033": 11, "2036": 6, "2039": 5, "2042": 2, "2044": 7, "2047": 5, "2050": 3};
  var TABLE = { START_YEAR: START_YEAR, END_YEAR: END_YEAR, ANCHOR: ANCHOR,
                CODES: CODES, LEAP_MONTHS: LEAP_MONTHS };
  global.NOAH_LUNAR_TABLE = TABLE;
  if (typeof module !== 'undefined' && module.exports) module.exports = TABLE;
})(typeof window !== 'undefined' ? window : globalThis);
