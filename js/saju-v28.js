/* NOAH SAJU — v2.8 신년운세 12달 실천 장면 (답변 품질 5차)
 * ------------------------------------------------------------------
 *   NOAH.SajuV28
 *     VERSION = '2.8.0'
 *     monthScene(monthInfo, analysis)  그 달 간지·십성·관계·계절에 맞는 「이 달에 해볼 것」 실천 한 줄
 *
 * 원칙
 *   · 새 계산·새 점수·새 명리 규칙을 만들지 않는다. 신년운세(build)가 이미 계산해 둔
 *     달별 간지·천간/지지 십성·원국 관계(합·충·형·파·해)·판정(부합/혼합/조심)과
 *     원국 값(SajuV25.facts: 강점·약점·비율·일간·힘·용신)만 골라 문장을 고른다.
 *   · 판정을 바꾸지 않는다 — 문장은 그 판정의 결(잘 맞는 달 / 섞인 달 / 조심할 달)에 맞춰 쓴다.
 *   · 사건 확정·겁주기·임의 확률 금지. "~해 보세요 / ~하세요" 제안형 한 줄.
 *   · 12달 실천 문장은 구조가 셋이다.
 *       ① 계절·십성 행동(1~12월 × 비겁·식상·재성·관성·인성, 60개)  → 그 달·그 십성에 맞는 생활 장면
 *       ② 판정·관계 결(부합·혼재·어긋남/견제 × 합·충·형·파해·없음) → 그 달의 관계에 맞는 태도
 *       ③ 원국 값(강점·약점 %·일간)                                   → 사람마다 문장이 달라지는 꼬리
 *     같은 달이라도 십성·판정·관계·원국 값이 다르면 문장이 달라진다.
 *   · v2.8 이전(또는 SajuV28이 없을 때)에는 신년운세가 이 문장을 붙이지 않는다.
 */
(function (global) {
  'use strict';

  var NH = global.NOAH || (global.NOAH = {});
  var VERSION = '2.8.0';

  /* ---------- 유틸 (v2.7과 같은 해시·고르기) ---------- */
  function hash(s) {
    var h = 2166136261;
    s = String(s == null ? '' : s);
    for (var i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = (h * 16777619) >>> 0;
    }
    return h >>> 0;
  }
  function mix32(h) {
    h = (h ^ (h >>> 16)) >>> 0;
    h = Math.imul(h, 0x7feb352d) >>> 0;
    h = (h ^ (h >>> 15)) >>> 0;
    h = Math.imul(h, 0x846ca68b) >>> 0;
    return (h ^ (h >>> 16)) >>> 0;
  }
  function pickRot(bank, salt, order) {
    if (!bank || !bank.length) return '';
    var i = (mix32(hash(String(salt || '') + '|' + String(order || 0))) % bank.length);
    return bank[i];
  }
  function n1(v) { return Math.round((v || 0) * 10) / 10; }
  function pct(v) { return n1(v).toFixed(1) + '%'; }

  var GROUP_OF = {
    비견: '비겁', 겁재: '비겁', 식신: '식상', 상관: '식상',
    편재: '재성', 정재: '재성', 편관: '관성', 정관: '관성', 편인: '인성', 정인: '인성'
  };
  var STRENGTH_WORD = { '태강': '아주 센 편', '신강': '센 편', '중화': '고른 편', '신약': '여린 편', '태약': '많이 여린 편' };

  function V25() { return NH.SajuV25 || null; }
  function factsOf(analysis) {
    var v25 = V25();
    if (v25 && v25.facts) { try { return v25.facts(analysis || {}) || {}; } catch (e) { return {}; } }
    return {};
  }
  /* 문장 틀의 원국 값 자리표시자를 채운다. */
  function fillTpl(tpl, f) {
    var fact = f || {};
    return String(tpl == null ? '' : tpl)
      .replace(/\{top\}/g, fact.top || '강점')
      .replace(/\{topPct\}/g, pct(fact.topRatio))
      .replace(/\{low\}/g, fact.low || '약한 쪽')
      .replace(/\{lowPct\}/g, pct(fact.lowRatio))
      .replace(/\{dayKo\}/g, fact.dayKo || '')
      .replace(/\{dayEl\}/g, fact.dayEl || '')
      .replace(/\{strength\}/g, STRENGTH_WORD[fact.strength] || '고른 편')
      .replace(/\{yong\}/g, fact.yongEl || '용신');
  }

  /* ================================================================
   * 1) 달(1~12월) × 십성 묶음(비겁·식상·재성·관성·인성) — 계절과 달의 십성에 맞는 행동 한 줄
   *    · 1월 소한(한겨울·새해 시작) … 12월 대설(한 해 마무리)의 계절 감각을 앞에 두고,
   *      그 달 천간 십성의 묶음에 맞는 생활 장면을 붙였다.
   *    · 새 계산 없이 이미 계산된 월운 십성(SajuNewYear monthOf)만 받아 고른다.
   * ================================================================ */
  var ACTIONS = {
    1: {
      비겁: '1월 첫 주에 올해 내 몫으로 가져갈 일 하나와 넘길 일 하나를 적어 보세요',
      식상: '1월엔 지난해 배운 것 중 하나를 골라 짧은 글로 남겨 보세요',
      재성: '1월엔 연말정산 서류와 고정 지출을 한 장에 모아 보세요',
      관성: '1월엔 올해 지킬 약속 세 가지를 달력에 먼저 적어 보세요',
      인성: '1월엔 올해 배우고 싶은 것 하나를 정해 첫 강의를 들어 보세요'
    },
    2: {
      비겁: '2월 입춘 지나 새로 세운 목표 중 내가 직접 할 일 하나를 골라 보세요',
      식상: '2월엔 미뤄 둔 글·제안 하나를 세 줄로 줄여 보내 보세요',
      재성: '2월엔 새해 자동이체와 구독 내역을 한 번 훑어 보세요',
      관성: '2월엔 올해 맡을 역할의 범위와 마감을 글로 적어 보세요',
      인성: '2월엔 관심 가던 분야의 책이나 강의 하나를 시작해 보세요'
    },
    3: {
      비겁: '3월엔 새 일정표에 내가 혼자 결정할 일 하나를 표시해 보세요',
      식상: '3월엔 떠오른 아이디어 하나를 메모로 옮겨 첫 문단을 써 보세요',
      재성: '3월엔 이번 달 쓸 돈의 상한을 먼저 정해 두세요',
      관성: '3월엔 새로 맡은 일의 마감과 조건을 한 줄로 확인해 보세요',
      인성: '3월엔 배우기 시작한 것 하나를 점심 전에 15분 복습해 보세요'
    },
    4: {
      비겁: '4월엔 1분기 계획 중 내가 직접 끝낼 것 하나만 남겨 보세요',
      식상: '4월엔 만들어 둔 초안 하나를 지인에게 보여 주고 의견을 들어 보세요',
      재성: '4월엔 봄맞이 정리하며 안 쓰는 구독 하나를 해지해 보세요',
      관성: '4월엔 달력의 약속 세 개를 골라 조건을 다시 확인해 보세요',
      인성: '4월엔 읽어 둔 자료 하나를 한 장으로 요약해 보세요'
    },
    5: {
      비겁: '5월엔 가족·동료와 나눌 몫을 미리 말로 정해 보세요',
      식상: '5월엔 평소 고맙다고 말 못 했던 사람에게 한 문장으로 전해 보세요',
      재성: '5월엔 선물·외식 지출을 미리 예산으로 정해 두세요',
      관성: '5월엔 부탁받은 일의 마감을 공휴일 전에 다시 확인해 보세요',
      인성: '5월엔 가족이나 가까운 사람에게 배운 것 하나를 나눠 보세요'
    },
    6: {
      비겁: '6월엔 상반기에 혼자 감당한 일 하나를 내려놓아 보세요',
      식상: '6월엔 상반기 성과 중 하나를 한 장으로 정리해 보여 주세요',
      재성: '6월엔 상반기 가계부를 열어 새는 돈 한 곳만 막아 보세요',
      관성: '6월엔 상반기 맡은 일의 마감을 달력에 다시 적어 보세요',
      인성: '6월엔 상반기 배운 것 중 실제로 써먹은 하나를 꼽아 보세요'
    },
    7: {
      비겁: '7월엔 휴가 일정에 나 혼자 쉬는 시간을 먼저 적어 보세요',
      식상: '7월엔 밀린 연락 하나에 짧게 답장을 보내 보세요',
      재성: '7월엔 휴가 예산과 지출을 나눠 적어 보세요',
      관성: '7월엔 휴가 전에 맡은 일의 인수인계를 한 장으로 정리해 보세요',
      인성: '7월엔 휴가 때 읽을 책 한 권을 가방에 넣어 보세요'
    },
    8: {
      비겁: '8월엔 하반기 목표 중 내 몫을 다시 확인해 보세요',
      식상: '8월엔 미뤄 둔 제안서나 글 하나를 다시 꺼내 다듬어 보세요',
      재성: '8월엔 지난달 지출 내역에서 반복되는 결제를 찾아 보세요',
      관성: '8월엔 하반기 일정의 마감과 우선순위를 다시 적어 보세요',
      인성: '8월엔 새로 배운 것을 업무나 생활에 한 번 적용해 보세요'
    },
    9: {
      비겁: '9월엔 추석 전에 가족과 나눌 일의 몫을 미리 정해 보세요',
      식상: '9월엔 여름에 만든 결과물 하나를 정리해 보여 주세요',
      재성: '9월엔 추석 지출과 경조사비를 미리 적어 보세요',
      관성: '9월엔 연휴 전에 확인해야 할 약속과 서류를 적어 두세요',
      인성: '9월엔 가을에 배울 것 하나를 정해 첫걸음을 떼 보세요'
    },
    10: {
      비겁: '10월엔 올해 끝까지 가져갈 일 하나를 고르고 나머지는 정리해 보세요',
      식상: '10월엔 올해 만든 것 중 하나를 결과물로 묶어 보세요',
      재성: '10월엔 올해 쓴 돈을 돌아보며 내년 예산을 미리 적어 보세요',
      관성: '10월엔 연말에 몰릴 업무와 마감을 미리 나눠 두세요',
      인성: '10월엔 올해 배운 것 중 자격·기록으로 남길 하나를 적어 보세요'
    },
    11: {
      비겁: '11월엔 연말 모임 전에 내가 쓸 시간과 돈의 한도를 정해 보세요',
      식상: '11월엔 남은 두 달 동안 마무리할 결과물 하나를 정해 보세요',
      재성: '11월엔 연말 지출과 내년 고정비를 한 장에 정리해 보세요',
      관성: '11월엔 연말 약속과 서류 마감을 달력에 다시 적어 보세요',
      인성: '11월엔 겨울 동안 정리할 공부 목록을 세 줄로 적어 보세요'
    },
    12: {
      비겁: '12월엔 올해 스스로 정한 일 중 잘한 하나를 적어 두세요',
      식상: '12월엔 올해 남긴 글·기록 중 하나를 골라 다듬어 보세요',
      재성: '12월엔 연말정산과 내년 예산을 미리 정리해 보세요',
      관성: '12월엔 내년에 맡을 역할과 마감을 미리 적어 보세요',
      인성: '12월엔 올해 배운 것 중 내년에도 이어 갈 하나를 골라 보세요'
    }
  };
  function actionFor(month, group) {
    var m = ACTIONS[month];
    if (!m) return '';
    if (group && m[group]) return m[group];
    return month + '월엔 미뤄 둔 일 하나를 골라 먼저 끝내 보세요';
  }

  /* ================================================================
   * 2) 판정·관계 결 꼬리 — "— " 뒤에 붙는 문장.
   *    · favor  : 부합·부분 부합  (잘 맞는 기운이 오는 달)
   *    · mixed  : 혼재·중립        (좋은 기운과 버거운 기운이 섞인 달)
   *    · caution: 어긋남·견제      (버거운 기운이 오는 달 — 겁주지 않고 할 일로)
   *    · 관계 키: 합(hap)·충(chung)·형(hyeong)·파해(pae)·없음(none)
   *      판정마다 우선순위는 신년운세 monthWhy와 같은 결을 따른다
   *      (좋은 달은 묶이는 관계 → 충 순, 조심할 달은 충 → 형 → 파해 순).
   *    · 문장마다 {top} {topPct} 또는 {low} {lowPct} 가 들어가 사람마다 달라진다.
   * ================================================================ */
  var TAILS = {
    favor_hap: [
      '원국과 묶이는 관계가 있어 사람과 약속이 몰리기 쉬운 달이에요. 원국의 강점 {top} {topPct} 쪽 기준으로 우선순위를 정하세요.',
      '원국과 묶이는 관계가 있는 달이라, 미뤄 둔 일을 {top} {topPct} 쪽 강점으로 풀어 보기 좋아요.',
      '사람과 일이 한 방향으로 묶이기 쉬운 달이에요. 약한 {low} {lowPct} 쪽은 주변에 맡기고 {top} {topPct} 쪽에 힘을 쓰세요.',
      '원국과 묶이는 관계가 있어 일이 한꺼번에 들어올 수 있으니, {top} {topPct} 쪽 강점으로 하나씩 처리하세요.'
    ],
    favor_chung: [
      '원국과 부딪히는 관계가 겹치는 달이라 일정이 바뀌기 쉬우니, {top} {topPct} 쪽 기준으로 우선순위를 정하세요.',
      '잘 맞는 기운이지만 원국과 부딪히는 자리가 있어 기대와 달라질 수 있어요. 약한 {low} {lowPct} 쪽은 미리 확인해 두세요.',
      '속도는 내되 일정이 바뀔 수 있으니, 원국의 {top} {topPct} 쪽 강점이 통하는 일부터 처리하세요.',
      '미뤄 둔 일을 꺼내기 좋지만 부딪히는 관계가 있으니, {top} {topPct} 쪽 강점으로 가려서 하세요.'
    ],
    favor_none: [
      '내게 잘 맞는 기운이 오는 달이에요. 원국의 강점 {top} {topPct} 쪽으로 미뤄 둔 일을 꺼내 보세요.',
      '크게 부딪히는 자리가 없는 달이라, 가장 센 {top} {topPct} 쪽 강점에 힘을 실어 보기 좋아요.',
      '원국의 {top} {topPct} 쪽이 잘 받쳐 주는 달이에요. 약한 {low} {lowPct} 쪽은 조금만 손보고 지나가세요.',
      '{dayKo}{dayEl} 일간의 결대로 움직이기 좋은 달이에요. 원국의 {top} {topPct} 쪽 강점이 결과로 이어지기 쉬워요.'
    ],
    mixed_chung: [
      '원국과 부딪히는 자리가 섞여 있어 일정이 흔들리기 쉬우니, 큰 일정은 {top} {topPct} 쪽 기준으로 다시 잡으세요.',
      '좋은 기운과 부딪히는 자리가 섞여 오니, 약한 {low} {lowPct} 쪽은 한 박자 두고 확인하세요.',
      '큰 결정은 하루 두고, 원국의 {top} {topPct} 쪽 강점이 통하는 일부터 처리하세요.',
      '{dayKo}{dayEl} 일간의 페이스를 지키며, 부딪히는 관계가 있는 날은 약속을 하루 두고 확인하세요. 강점은 {top} {topPct} 쪽이에요.'
    ],
    mixed_hap: [
      '원국과 묶이는 관계가 있어 사람과 약속이 몰리기 쉬우니, {top} {topPct} 쪽 강점으로 하나씩 처리하세요.',
      '벌이는 일과 지키는 일을 나눠서 하고, 원국의 {top} {topPct} 쪽 강점에 맞는 쪽부터 맡으세요.',
      '묶이는 관계가 있는 달이라 약한 {low} {lowPct} 쪽은 무리해서 채우지 말고, {top} {topPct} 쪽에 힘을 쓰세요.',
      '사람과 일이 한꺼번에 몰리기 쉬운 달이니, {top} {topPct} 쪽 강점으로 순서를 정해 움직이세요.'
    ],
    mixed_hyeong: [
      '말이나 서류에서 오해가 생기기 쉬운 달이에요. 보내기 전에 한 번 더 읽고 {top} {topPct} 쪽 기준으로 다듬어 보세요.',
      '답답함이 쌓이기 쉬우니, 약한 {low} {lowPct} 쪽은 억지로 맞추지 말고 {top} {topPct} 쪽 강점대로 말해 보세요.',
      '좋은 기운과 답답한 자리가 섞여 오니, {top} {topPct} 쪽 강점이 드러나는 일부터 꺼내 보세요.',
      '{dayKo}{dayEl} 일간의 말투를 한 번 더 다듬어 보세요. 원국의 {top} {topPct} 쪽 강점이 통하는 방식으로요.'
    ],
    mixed_pae: [
      '약속이 어긋나기 쉬운 달이니 일정은 글로 남기고, {top} {topPct} 쪽 기준으로 한 번 더 확인하세요.',
      '좋은 기운과 어긋남이 섞여 오니, 약한 {low} {lowPct} 쪽은 미리 적어 두고 확인하세요.',
      '조건이 바뀔 수 있으니 {dayKo}{dayEl} 일간의 속도대로, {top} {topPct} 쪽 강점이 통하는 일부터 처리하세요.',
      '{dayKo}{dayEl} 일간의 속도를 유지하되, 어긋나기 쉬운 약속은 {top} {topPct} 쪽 기준으로 다시 잡으세요.'
    ],
    mixed_none: [
      '좋은 기운과 버거운 기운이 섞여 오니, 벌이는 일과 지키는 일을 나눠서 하고 {top} {topPct} 쪽 강점부터 맡으세요.',
      '평소 방식대로 가되, 약한 {low} {lowPct} 쪽은 무리해서 채우지 마세요. {top} {topPct} 쪽이 기준이에요.',
      '원국의 {top} {topPct} 쪽 강점이 드러나는 선택에 힘을 실어 보세요.',
      '{dayKo}{dayEl} 일간의 리듬대로 움직이고, 큰 일정은 원국의 {top} {topPct} 쪽 기준으로 확인하세요.'
    ],
    caution_chung: [
      '원국과 부딪히는 관계가 있는 달이라 일정이 바뀌기 쉬우니, 큰 결정은 하루 두고 {top} {topPct} 쪽 기준으로 정하세요.',
      '이 달은 속도를 늦추고, 약한 {low} {lowPct} 쪽이 흔들릴 자리는 미리 확인해 두세요.',
      '계약·이사·큰 지출은 하루 두고 보세요. 원국의 {top} {topPct} 쪽 강점이 기준이 돼요.',
      '{dayKo}{dayEl} 일간의 페이스를 지키세요. 부딪히는 관계가 있으니 {top} {topPct} 쪽 강점이 통하는 일부터 처리하세요.'
    ],
    caution_hyeong: [
      '서류·말에서 마찰이 생기기 쉬운 달이라, 보내기 전에 한 번 더 읽고 {top} {topPct} 쪽 기준으로 정리하세요.',
      '답답함이 쌓이기 쉬우니, 약한 {low} {lowPct} 쪽은 사람에게 맡기고 {top} {topPct} 쪽 강점을 쓰세요.',
      '큰 결정은 하루 두고, 원국의 {top} {topPct} 쪽 강점이 통하는 방식으로 말해 보세요.',
      '{dayKo}{dayEl} 일간의 말투를 한 번 더 다듬고, {top} {topPct} 쪽 강점이 드러나는 일부터 하세요.'
    ],
    caution_pae: [
      '약속이 어긋나기 쉬운 달이라 일정은 전날 한 번 더 확인하고, {top} {topPct} 쪽 기준으로 정리하세요.',
      '서두르면 놓치기 쉬우니, 약한 {low} {lowPct} 쪽은 미리 적어 두고 확인하세요.',
      '약속 시간과 조건을 글로 남겨 두고, 원국의 {top} {topPct} 쪽 강점이 통하는 일부터 움직이세요.',
      '{dayKo}{dayEl} 일간의 속도를 낮추고, {top} {topPct} 쪽 강점을 기준으로 다시 확인하세요.'
    ],
    caution_none: [
      '기운이 세게 밀지는 않지만, 큰 결정은 하루 두고 원국의 {top} {topPct} 쪽 기준으로 정하세요.',
      '속도를 조금 늦추고, 약한 {low} {lowPct} 쪽은 무리해서 채우지 마세요. {top} {topPct} 쪽이 기준이에요.',
      '새로 벌이기보다 하던 일을 정리하고, 원국의 {top} {topPct} 쪽 강점이 통하는 일에 집중하세요.',
      '{dayKo}{dayEl} 일간의 페이스를 지키며, {top} {topPct} 쪽 강점이 드러나는 일부터 처리하세요.'
    ]
  };

  function familyOf(verdict) {
    if (verdict === '부합' || verdict === '부분 부합') return 'favor';
    if (verdict === '어긋남' || verdict === '견제') return 'caution';
    return 'mixed';
  }
  function relKeyOf(m, fam) {
    var r = (m && m.relations) || {};
    var hap = (r.hap || []).length, chung = (r.chung || []).length;
    var hyeong = (r.hyeong || []).length, pae = (r.pa || []).length + (r.hae || []).length;
    if (fam === 'caution') {
      if (chung) return 'chung';
      if (hyeong) return 'hyeong';
      if (pae) return 'pae';
      return 'none';
    }
    if (fam === 'favor') {
      if (hap) return 'hap';
      if (chung) return 'chung';
      return 'none';
    }
    if (chung) return 'chung';
    if (hap) return 'hap';
    if (hyeong) return 'hyeong';
    if (pae) return 'pae';
    return 'none';
  }

  /* ---------- 공개: 달별 실천 장면 한 줄 ---------- */
  function monthScene(monthInfo, analysis) {
    var m = monthInfo || {};
    var month = parseInt(m.month, 10);
    if (!(month >= 1 && month <= 12)) return '';
    var f = factsOf(analysis);
    if (!f || !f.top || f.topRatio == null || !f.dayKo) return '';
    var stemGod = m.stemGod || '';
    var branchGod = m.branchGod || '';
    var group = GROUP_OF[stemGod] || GROUP_OF[branchGod] || '';
    var verdict = (m.fit && m.fit.verdict) || '중립';
    var fam = familyOf(verdict);
    var relKey = relKeyOf(m, fam);
    var bank = TAILS[fam + '_' + relKey] || TAILS[fam + '_none'] || TAILS.mixed_none;
    var salt = [month, m.ko || '', stemGod, branchGod, verdict, f.dayKo || '', f.top || ''].join('|');
    var tail = pickRot(bank, salt, month);
    var act = actionFor(month, group);
    if (!act || !tail) return '';
    return fillTpl(act + ' — ' + tail, f);
  }

  /* 테스트·문서용: 한 달에 어떤 십성 묶음 행동이 있는지 */
  function gridOf(month) {
    var m = ACTIONS[parseInt(month, 10)];
    return m ? { 비겁: m.비겁, 식상: m.식상, 재성: m.재성, 관성: m.관성, 인성: m.인성 } : null;
  }

  NH.SajuV28 = {
    VERSION: VERSION,
    monthScene: monthScene,
    gridOf: gridOf,
    tailKeys: Object.keys(TAILS),
    _internal: {
      ACTIONS: ACTIONS, TAILS: TAILS, GROUP_OF: GROUP_OF,
      familyOf: familyOf, relKeyOf: relKeyOf, fillTpl: fillTpl, actionFor: actionFor
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
