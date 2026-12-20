/* NOAH SAJU — v2.7 40항목·궁합 장면 확장 (답변 품질 4차)
 * ------------------------------------------------------------------
 *   NOAH.SajuV27
 *     VERSION = '2.7.0'
 *     sceneTip(cat, label, f, base)      40항목 중 나머지 25항목의 「오늘 해볼 것」에 항목 주제별 생활 장면 1문장
 *                                        (v2.6이 핵심 15항목을 맡고, v2.7은 나머지 25항목만 맡는다)
 *     compatScenes(res)                   궁합 9항목에 「이럴 땐 이렇게 말해 보세요」 대화·상황 장면 1줄
 *     layerLink(analysis, layer)          3층 연결의 둘째 문장을 원국 값으로 더 분산(첫 문장은 v2.6 그대로)
 *     relationChecks(...)                 점검·주의 문장에 원국 값 꼬리를 붙여 남은 전원공통(11개)을 분산
 *     guide(...)                          할 일·피할 일(v2.6 그대로) + 점검 문장에 원국 값 꼬리
 *
 * 원칙 (v2.6과 같다)
 *   · 새 계산·새 점수·새 명리 규칙을 만들지 않는다. 이미 계산된 값(일간·월지·십성 세력·오행 세력·
 *     격국·억부용신·신강/신약·합충·대운·세운·월운·일진)만 골라 문장을 고른다.
 *   · 판정(verdict) 자체는 바꾸지 않는다 — 문장만 그 판정의 결에 맞게 다듬는다.
 *   · 사건 확정·겁주기·임의 확률 금지. 겁주기·단정 없이 "~해 보세요 / ~좋아요" 제안형으로만 쓴다.
 *   · v2.6이 없으면(회귀 측정에서 잠시 끄는 경우 등) v2.5 동작으로 그대로 물러난다.
 */
(function (global) {
  'use strict';

  var NH = global.NOAH || (global.NOAH = {});
  var VERSION = '2.7.0';

  /* ---------- 유틸 (v2.6과 같은 해시·고르기) ---------- */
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
  function uniq(arr) {
    var seen = {}, out = [];
    (arr || []).forEach(function (x) { if (x && !seen[x]) { seen[x] = 1; out.push(x); } });
    return out;
  }
  function hasJong(w) {
    var s = String(w || '');
    if (!s) return null;
    var c = s.charCodeAt(s.length - 1);
    if (c < 0xac00 || c > 0xd7a3) return null;
    return ((c - 0xac00) % 28) !== 0;
  }
  function jEul(w) { var j = hasJong(w); return j == null ? '을' : (j ? '을' : '를'); }
  function jEun(w) { var j = hasJong(w); return j == null ? '은' : (j ? '은' : '는'); }
  function jI(w) { var j = hasJong(w); return j == null ? '이' : (j ? '이' : '가'); }
  function jWa(w) { var j = hasJong(w); return j == null ? '와' : (j ? '과' : '와'); }
  function jRo(w) {
    var s = String(w || '');
    var c = s.charCodeAt(s.length - 1);
    var jong = (c >= 0xac00 && c <= 0xd7a3) ? ((c - 0xac00) % 28) : 0;
    return (jong === 0 || jong === 8) ? '로' : '으로';
  }

  function V26() { return NH.SajuV26 || null; }
  function V25() { return NH.SajuV25 || null; }

  function factsOf(analysis) {
    var v25 = V25();
    if (v25 && v25.facts) return v25.facts(analysis || {});
    return {};
  }
  /* 해석 엔진(SajuInterpretation)이 넘기는 facts는 {groups:{인성:30.2,…}, eokbu, strength} 모양이라
   * v2.6 fillTpl이 쓰는 {top·topRatio·low·lowRatio·yongEl} 모양으로 맞춰 준다. */
  function normFacts(f) {
    var fact = f || {};
    if (fact.top && fact.topRatio != null) return fact;
    /* 해석 엔진 factsOf의 전체 f — topGroup·topGroupRatio·lowGroup·lowGroupRatio·eokbuEl·strengthKey */
    if (fact.topGroup && fact.topGroupRatio != null) {
      return {
        dayKo: fact.dayKo || '', dayEl: fact.dayEl || '', monthKo: fact.monthKo || '',
        strength: fact.strength || fact.strengthKey || '', gyeok: fact.gyeok || fact.gyeokguk || '',
        top: fact.topGroup, low: fact.lowGroup || fact.topGroup,
        topRatio: fact.topGroupRatio, lowRatio: fact.lowGroupRatio != null ? fact.lowGroupRatio : fact.topGroupRatio,
        yongEl: fact.yongEl || fact.eokbuEl || fact.eokbu || null, johuEl: fact.johuEl || fact.johu || null
      };
    }
    /* 해석 결과에 실린 요약 facts — groups:{인성:30.2,…} 또는 g:{bi,in,sik,jae,gwan} */
    var groups = fact.groups;
    if (!groups && fact.g && typeof fact.g === 'object') {
      groups = { 비겁: fact.g.bi, 인성: fact.g['in'], 식상: fact.g.sik, 재성: fact.g.jae, 관성: fact.g.gwan };
    }
    if (groups && typeof groups === 'object') {
      var keys = Object.keys(groups).filter(function (k) { return typeof groups[k] === 'number'; });
      if (keys.length) {
        var sorted = keys.slice().sort(function (a, b) { return groups[b] - groups[a]; });
        var top = sorted[0], low = sorted[sorted.length - 1];
        return {
          dayKo: fact.dayKo || '', dayEl: fact.dayEl || '', monthKo: fact.monthKo || '',
          strength: fact.strength || fact.strengthKey || '', gyeok: fact.gyeok || fact.gyeokguk || '',
          top: top, low: low, topRatio: groups[top], lowRatio: groups[low],
          yongEl: fact.yongEl || fact.eokbuEl || fact.eokbu || null, johuEl: fact.johuEl || fact.johu || null
        };
      }
    }
    return fact;
  }
  /* 문장 틀의 원국 값 자리표시자를 채운다(v2.6 fillTpl과 같은 치환 + {yong} 기본값 보강). */
  function fillTpl(tpl, f) {
    var s = String(tpl == null ? '' : tpl);
    var fact = f || {};
    return s
      .replace(/\{top\}/g, fact.top || '강점')
      .replace(/\{topPct\}/g, pct(fact.topRatio))
      .replace(/\{low\}/g, fact.low || '약한 쪽')
      .replace(/\{lowPct\}/g, pct(fact.lowRatio))
      .replace(/\{use\}/g, GROUP_USE[fact.top] || '하던 일')
      .replace(/\{plain\}/g, GROUP_PLAIN[fact.top] || '하던')
      .replace(/\{strength\}/g, STRENGTH_WORD[fact.strength] || '고른 편')
      .replace(/\{yong\}/g, fact.yongEl || '용신')
      .replace(/\{dayEl\}/g, fact.dayEl || '타고난');
  }
  var GROUP_USE = { 비겁: '혼자 결정하는 자리', 인성: '배우고 정리하는 자리', 식상: '만들어 알리는 자리', 재성: '숫자로 따지는 자리', 관성: '책임을 지는 자리' };
  var GROUP_PLAIN = { 비겁: '내 힘으로 밀어붙이는', 인성: '배우고 정리하는', 식상: '만들어 내고 표현하는', 재성: '현실의 숫자를 다루는', 관성: '역할과 책임을 지는' };
  var STRENGTH_WORD = { '신강': '센 편', '태강': '아주 센 편', '중화': '고른 편', '신약': '여린 편', '태약': '많이 여린 편' };

  /* ================================================================
   * 1) 40항목 중 나머지 25항목 — 「오늘 해볼 것」에 항목 주제별 생활 장면 1문장
   *    v2.6의 CORE_SCENES(핵심 15항목)와 겹치지 않는 25키만 둔다.
   *    문장마다 원국 값({top}/{topPct}/{low}/{lowPct}/{use}/{plain}/{strength}/{yong}/{dayEl})을
   *    넣어 같은 항목이라도 사람마다 장면이 달라진다.
   * ================================================================ */
  var ITEM_SCENES = {
    'personality/타고난 성향': [
      '아침에 거울 보며 오늘 기분을 한 단어로 정해 보세요 — {dayEl} 기운의 타고난 결과 {top} {topPct} 쪽 강점을 함께 확인하는 시작이에요.',
      '점심 시간에 5분 혼자 걸으며 {top} {topPct} 쪽 강점이 드러난 순간을 하나 떠올려 보세요.',
      '저녁에 오늘 나답게 행동한 순간 하나를 적어 보세요 — {plain} 쪽 강점({topPct})이 잘 드러나는 장면이에요.',
      '주말 아침에 평소보다 20분 늦게 일어나 내 리듬을 확인해 보세요 — 가장 약한 {low}({lowPct}) 쪽은 억지로 채우지 않아도 돼요.'
    ],
    'personality/사고방식': [
      '아침에 떠오른 생각 하나를 종이에 적고 사실과 추측을 나눠 표시해 보세요 — {top} {topPct} 쪽이 잘하는 순서예요.',
      '점심 전에 고민 하나를 세 줄로 적어 보세요 — {top} {topPct} 쪽 강점이 먼저 할 일을 드러내 줘요.',
      '저녁 정리할 때 오늘 배운 것 하나를 내 말로 한 줄 요약해 보세요 — {top} {topPct} 쪽 강점으로 바꿔 말해 보는 연습이에요.',
      '주말에 미뤄 둔 결정 하나를 골라 장단점을 두 칸으로 적어 보세요 — {top} {topPct} 쪽 기준으로 한 칸을 먼저 채우면 편해요.'
    ],
    'personality/창의성': [
      '오후 업무 중에 쉬는 시간 5분에 떠오른 아이디어 두 개만 메모장에 적어 보세요 — 약한 {low}({lowPct}) 쪽 판단은 잠시 접어 두고요.',
      '저녁에 걸어 보거나 샤워하면서 떠오른 생각을 한 줄 남겨 보세요 — {top} {topPct} 쪽 강점이 잘 붙는 순간이에요.',
      '주말에 평소 안 가던 길이나 카페를 한 번 가 보며 익숙하지 않은 자극을 넣어 보세요 — {top} {topPct} 쪽 강점으로 새로 만드는 연습이에요.',
      '아침에 어제 본 것 하나를 내 방식대로 바꿔 말해 보세요 — {top} {topPct} 쪽 강점으로 새로 만들어 보는 연습이에요.'
    ],
    'personality/독립성': [
      '아침에 오늘 내가 정할 일과 물어볼 일을 각각 하나씩 나눠 적어 보세요 — {top} {topPct} 쪽 강점이 드러나는 자리를 남겨요.',
      '점심 전에 미뤄 둔 의견 하나를 회의나 대화에서 한 번 꺼내 보세요 — {top} {topPct} 쪽 강점이 드러나는 의견으로요.',
      '주말에 혼자 결정할 일 하나를 정하고 일주일 동안 혼자 마무리해 보세요 — {top} {topPct} 쪽 강점을 혼자 끝까지 써 보는 연습이에요.',
      '퇴근길에 오늘 지시받은 일 중 내 방식대로 바꿔도 되는 부분과 약한 {low}({lowPct}) 쪽으로 남길 부분을 나눠 적어 보세요.'
    ],
    'personality/자존심': [
      '저녁에 오늘 서운했던 일 한 가지를 세 줄로 적어 두고 하루 뒤에 다시 읽어 보세요 — {top} {topPct} 쪽 기준으로 다시 읽으면 감정과 사실이 나뉘어요.',
      '메신저로 답장을 쓰다가 기분이 올라오면 보내기 전에 한 번 지웠다 다시 써 보세요 — 약한 {low}({lowPct}) 쪽은 한 박자 두고요.',
      '아침에 오늘 잘 해낸 일 하나를 스스로 칭찬하는 말로 적어 보세요 — {top} {topPct} 쪽 강점이 먼저 보이게요.',
      '주말에 부탁 하나를 정중히 거절해 보고, 그때 든 기분을 한 줄 적어 보세요 — 약한 {low}({lowPct}) 쪽은 억지로 맞추지 않아도 돼요.'
    ],
    'personality/인정 욕구': [
      '아침에 오늘 목표를 남의 평가 대신 내 기준 하나로 적어 보세요 — {top} {topPct} 쪽 강점이 기준이 돼요.',
      '저녁에 오늘 스스로 칭찬할 일 하나를 공책에 적어 보세요 — 남이 몰라도 남기는 {top} {topPct} 쪽 기준의 기록이에요.',
      '오후 업무 중에 결과를 공유할 때 어디까지 바랄지 미리 한 줄 적어 두고 전해 보세요 — {top} {topPct} 쪽 강점이 통하는 방식으로 요청하면 편해요.',
      '주말에 잘해 낸 일 하나를 골라 스스로에게 작은 선물 하나를 주어 보세요 — {top} {topPct} 쪽 강점으로 해낸 몫이에요.'
    ],
    'personality/감정 표현': [
      '저녁 식사 자리에서 오늘 기분을 한 단어로 먼저 말해 보세요 — {dayEl} 기운의 감정도 {top} {topPct} 쪽 방식으로 꺼내면 가벼워져요.',
      '메신저로 연락할 때 지금 상태를 한 줄 먼저 적어 보내 보세요 — {top} {topPct} 쪽 강점은 말로 꺼낼 때 더 가벼워져요.',
      '주말에 가까운 사람에게 최근 고마웠던 일 하나를 말로 전해 보세요 — {top} {topPct} 쪽 강점이 말로 드러나는 연습이에요.',
      '잠들기 전에 오늘 들었던 감정에 이름을 하나 붙여 보세요 — 약한 {low}({lowPct}) 쪽은 억누르지 말고 적어만 둬도 돼요.'
    ],
    'strengths/핵심 강점': [
      '아침에 오늘 강점을 쓸 일 하나를 정해 첫 15분에 쏟아 보세요 — {top} {topPct} 쪽 강점이에요.',
      '오후 업무 중에 맡은 일 하나를 내 강점에 맞는 방식으로 바꿔 해 보세요 — {top} {topPct} 쪽 강점이 가장 빨리 붙는 방식으로요.',
      '주말에 지난달 성과가 좋았던 일 하나를 골라 그 이유를 세 줄로 적어 보세요 — {top} {topPct} 쪽 강점이 쓰인 자리를 찾아보세요.',
      '점심 전에 팀이나 가족에게 {use}에서 도와줄 일 하나를 먼저 물어보세요 — 약한 {low}({lowPct}) 쪽은 맡기고 강점만 쓰면 편해요.'
    ],
    'strengths/자기모순 가능성': [
      '아침에 오늘 지키기로 한 약속 하나만 적어 두고 저녁에 체크해 보세요 — {top} {topPct} 쪽이 흔들리지 않게 적어 두는 거예요.',
      '저녁에 아침에 세운 계획과 실제로 한 일을 나란히 적어 보세요 — 약한 {low}({lowPct}) 쪽이 흔들린 자리일 수 있어요.',
      '결정한 일은 24시간 안에 바꾸지 않는다는 규칙을 하나 정해 놓고 지켜 보세요 — {top} {topPct} 쪽 기준이면 버티기 쉬워요.',
      '주말에 이번 주에 마음이 바뀌었던 일을 떠올려, 바뀐 이유를 한 줄 적어 보세요 — {top} {topPct} 쪽 기준과 약한 {low}({lowPct}) 쪽이 부딪힌 자리일 수 있어요.'
    ],
    'strengths/반복 패턴': [
      '주말에 이번 주 비슷한 일이 두 번 겹쳤던 장면 하나를 골라 표로 적어 보세요 — {top} {topPct} 쪽이 반복해서 나온 자리예요.',
      '저녁 정리할 때 오늘 같은 방식으로 넘어간 일이 있었는지 한 줄로 확인해 보세요 — {top} {topPct} 쪽 습관이 반복되는 자리예요.',
      '아침에 지난주 같은 요일에 했던 일을 떠올려, 반복되는 순서 하나를 바꿔 보세요 — 약한 {low}({lowPct}) 쪽 대신 잘하는 쪽 순서부터 바꿔 보세요.',
      '메신저로 같은 답을 반복해서 보냈다면, 표준 답장 문장을 미리 하나 정해 두세요 — {top} {topPct} 쪽 강점이 드러나는 문장으로요.'
    ],
    'strengths/실패 위험': [
      '주말에 큰 지출이나 결정을 앞두고 최악의 경우 손실 한 줄을 적어 보세요 — {top} {topPct} 쪽 강점으로 감당할 수 있는 범위인지 보게요.',
      '주말에 진행 중인 일 하나의 그만둘 기준을 숫자로 미리 정해 보세요 — {top} {topPct} 쪽 강점으로 감당할 수 있는 범위로요.',
      '메신저로 받은 조건은 답장 보내기 전에 한 번 더 읽어 보세요 — 약한 {low}({lowPct}) 쪽 조건은 사람에게 확인해 보세요.',
      '월요일 아침에 이번 주에 무리해서 넣은 일정 하나를 빼 보세요 — {top} {topPct} 쪽 강점에 시간을 남기는 편이에요.'
    ],
    'love/연애 성향': [
      '저녁에 관심 있는 사람에게 오늘 있었던 일 하나를 짧게 보내 보세요 — {top} {topPct} 쪽 강점이 담긴 표현이면 충분해요.',
      '주말에 좋아하는 사람이 원하는 표현 방식(말·행동·시간)을 한 번 물어보세요 — {top} {topPct} 쪽 방식만 고집하지 않게요.',
      '아침에 오늘 연인이나 가까운 사람에게 고마운 점 하나를 정해 두고 말해 보세요 — {top} {topPct} 쪽 강점이 말로 전해져요.',
      '점심 시간에 연락을 미루지 말고 먼저 한 줄 보내 보세요 — {top} {topPct} 쪽 강점으로 먼저 다가가는 연습이에요.'
    ],
    'love/이상형': [
      '주말에 내가 중요하게 보는 기준 세 가지를 적고, 그중 하나를 실제로 지키는 사람을 떠올려 보세요 — {top} {topPct} 쪽이 원하는 기준이에요.',
      '저녁에 끌리는 사람의 공통점을 두 명 비교해 한 줄로 적어 보세요 — {top} {topPct} 쪽 강점이 원하는 기준인지 적어 보세요.',
      '아침에 내가 성장했다고 느끼는 순간을 떠올려, 그런 사람과 함께 있을 때를 적어 보세요 — {top} {topPct} 쪽 강점이 이끌리는 기준이에요.',
      '주말 모임에서 처음 보는 사람과 대화할 때 방향이 뚜렷한지 한두 가지 질문으로 살펴보세요 — 가장 약한 {low}({lowPct}) 쪽은 상대가 채워 주기를 바라지 말고 함께 맞춰 보세요.'
    ],
    'love/관계에서 중시하는 요소': [
      '저녁 식사 때 이번 관계에서 가장 중요했던 것 한 가지를 상대에게 말해 보세요 — {top} {topPct} 쪽 기준이에요.',
      '주말에 다음 약속에서 무엇을 우선할지 하나만 정해 보세요 — {top} {topPct} 쪽 기준으로 하나만 고르면 편해요.',
      '아침에 오늘 가까운 사람에게 시간을 내어 주는 일 하나를 먼저 적어 보세요 — {top} {topPct} 쪽 강점을 나눠 주는 자리예요.',
      '메신저로 오해가 생긴 날에는 말을 늘리기보다 전화로 짧게 확인해 보세요 — 약한 {low}({lowPct}) 쪽은 약속으로 채워 주기 어렵다고 말해 보세요.'
    ],
    'love/배우자 관련 전통 해석': [
      '저녁에 가까운 사람과 지금 상태를 한 문장으로 주고받아 보세요 — {top} {topPct} 쪽 강점이 먼저 보이는 문장으로요.',
      '주말에 함께 시간을 보내는 방식 하나를 바꿔(산책·식사 등) 반응을 살펴보세요 — {top} {topPct} 쪽 강점이 편하게 나오는 방식으로요.',
      '메신저로 말투가 차가워졌다 싶으면 답장을 보내기 전에 한 번 더 읽어 보세요 — 약한 {low}({lowPct}) 쪽은 서운함을 말로 꺼내 보세요.',
      '아침에 상대가 좋아하는 방식 하나를 떠올려 작게 챙겨 보세요 — {top} {topPct} 쪽 장점을 살려 보면 편해요.'
    ],
    'relation/가족 관계': [
      '저녁에 가족에게 오늘 있었던 일 한 가지를 먼저 꺼내 보세요 — {top} {topPct} 쪽 강점이 대화의 문을 열어요.',
      '주말 식사 자리에서 부탁할 일 하나를 기대가 아닌 부탁의 말로 해 보세요 — {top} {topPct} 쪽 강점이 고르게 통하는 말이에요.',
      '아침에 부모나 형제에게 안부 문자 한 줄을 먼저 보내 보세요 — {top} {topPct} 쪽 강점으로 다가가는 말이에요.',
      '가족과 부딪힌 날에는 답장을 미루고 저녁에 천천히 다시 말해 보세요 — 약한 {low}({lowPct}) 쪽은 기대하지 말고 부탁으로 꺼내 보세요.'
    ],
    'relation/친구 관계': [
      '주말에 오랜만에 연락할 친구 한 명에게 먼저 안부를 보내 보세요 — {top} {topPct} 쪽 강점이 편하게 통하는 사이예요.',
      '점심 시간에 만나기로 한 약속의 날짜와 장소를 먼저 정해 보세요 — {top} {topPct} 쪽이 편한 방식으로 잡으면 돼요.',
      '저녁에 오늘 고마웠던 친구 한 명을 떠올려 짧게 전해 보세요 — {top} {topPct} 쪽 강점이 담긴 표현이면 충분해요.',
      '주말에 여럿이 모이는 자리보다 한두 명과 깊게 이야기 나눌 시간을 한 번 잡아 보세요 — {top} {topPct} 쪽 강점이 통하는 방식이에요.'
    ],
    'relation/직장 관계': [
      '아침에 오늘 보고할 일과 상의할 일을 한 줄씩 나눠 적어 보세요 — {top} {topPct} 쪽 강점이 잘 드러나는 자리를 남겨요.',
      '오후 업무 중에 결과를 공유할 때 내 몫과 동료의 몫을 나눠 말해 보세요 — {top} {topPct} 쪽 강점이 공으로 보이는 문장으로요.',
      '점심 전에 부탁받은 일의 마감과 조건을 확인하는 메시지를 보내 보세요 — 약한 {low}({lowPct}) 쪽은 서두르지 말고 확인부터요.',
      '퇴근 전에 오늘 수고한 동료 한 명에게 한 줄 감사를 남겨 보세요 — 약한 {low}({lowPct}) 쪽은 미리 정중히 양해를 구해 보세요.'
    ],
    'relation/사회생활': [
      '오후 모임이나 행사에 가기 전에 오늘 말할 주제 하나만 정해 보세요 — {top} {topPct} 쪽 강점이 살아나는 주제로요.',
      '점심 시간에 낯선 사람에게 먼저 질문 한 마디를 던져 보세요 — {top} {topPct} 쪽 강점이 드러나는 질문으로요.',
      '주말 모임에서 내 의견을 말한 뒤 상대 의견을 한 번 더 물어보세요 — {top} {topPct} 쪽 강점이 배려로 보이는 순간이에요.',
      '저녁에 오늘 처음 만난 사람의 이름과 기억할 점을 한 줄 적어 보세요 — 가장 약한 {low}({lowPct}) 쪽 사람은 다음 만남에 천천히 더 알아가 보세요.'
    ],
    'wealth/재성 구조': [
      '월요일 아침에 이번 달 들어올 돈과 나갈 돈을 세 줄로 적어 보세요 — {top} {topPct} 쪽 강점으로 숫자를 정리해요.',
      '아침에 고정 지출 항목 하나를 확인해 자동이체로 묶어 보세요 — {top} {topPct} 쪽 강점으로 숫자를 묶어 두면 오래가요.',
      '저녁 정리할 때 통장에 남은 금액과 이번 주 예정 지출을 한 줄로 적어 보세요 — {top} {topPct} 쪽 강점으로 숫자를 보면 덜 흔들려요.',
      '주말에 수입원별로 한 달 평균을 간단히 계산해 보세요 — 약한 {low}({lowPct}) 쪽은 지출을 셋으로 줄여 보면 편해요.'
    ],
    'wealth/재물 획득 성향': [
      '아침에 내가 잘하는 한 가지로 만들 수 있는 결과물을 한 줄 적어 보세요 — {top} {topPct} 쪽 강점으로 {use}에서 버는 길을 적어 보세요.',
      '점심 전에 지난달에 돈이 들어온 일 하나를 떠올려 그 일을 반복할 방법을 적어 보세요 — {top} {topPct} 쪽 강점이 붙는 일이에요.',
      '주말에 부업이나 업무 결과물 하나를 사람에게 보여 주는 일을 해 보세요 — {top} {topPct} 쪽 강점이 돈으로 이어지는 첫걸음이에요.',
      '저녁에 오늘 만든 것 중 남에게 보여 줄 수 있는 것 하나를 골라 두세요 — 약한 {low}({lowPct}) 쪽 일은 미리 사람에게 맡겨 보세요.'
    ],
    'wealth/수익 창출 방식': [
      '주말에 잘하는 일과 운영·관리를 겹칠 수 있는 방법 하나를 적어 보세요 — {top} {topPct} 쪽 강점을 살리는 방식으로요.',
      '점심 전에 이번 달에 시도해 볼 수 있는 작은 수입원 하나를 정해 보세요 — 약한 {low}({lowPct}) 쪽은 욕심내지 말고 하나만요.',
      '아침에 기존에 해 오던 일 중 돈이 되는 부분을 한 줄로 표시해 보세요 — {top} {topPct} 쪽 강점이 이어지는 자리를 찾아보면 편해요.',
      '저녁 정리할 때 최근 3개월 수입원별 비중을 한 번 확인해 보세요 — 약한 {low}({lowPct}) 쪽은 과감히 줄여 보세요.'
    ],
    'career/직업적 강점': [
      '아침에 오늘 업무 중 내 강점이 가장 잘 드러날 일 하나를 먼저 해 보세요 — {top} {topPct} 쪽 강점이에요.',
      '오후 업무 중에 맡은 일에서 내가 남보다 빠른 부분을 한 줄 적어 보세요 — {top} {topPct} 쪽 강점이 드러나는 자리예요.',
      '점심 전에 이번 분기 성과에 내 강점을 붙일 방법 하나를 적어 보세요 — {top} {topPct} 쪽 강점을 숫자로 남기는 방법으로요.',
      '주말에 잘한 업무 사례 하나를 골라 세 줄로 정리해 두세요 — 약한 {low}({lowPct}) 쪽 일은 동료에게 나눠 주면 좋아요.'
    ],
    'career/적합한 업무 환경': [
      '아침에 일하는 자리의 조명·소음·온도를 한 번 정돈해 보세요 — {top} {topPct} 쪽 강점이 잘 나오는 환경을 만들어요.',
      '점심 시간에 오늘 일한 환경에서 편했던 점과 불편했던 점을 하나씩 적어 보세요 — {top} {topPct} 쪽 강점이 나오는 조건을 찾아요.',
      '오후 업무 중에 집중이 잘 되는 시간대를 한 줄 적어 두고 그 시간에 중요한 일을 배치해 보세요 — {top} {topPct} 쪽 강점이 잘 나오는 시간대를 골라 보세요.',
      '주말에 다음 주 업무 환경 중 바꿀 수 있는 것 하나를 정해 보세요 — 가장 약한 {low}({lowPct}) 쪽 부담을 줄이는 쪽으로요.'
    ],
    'career/사업 관련 장단점': [
      '주말에 사업 아이디어 하나의 수익 구조와 비용을 세 줄로 적어 보세요 — {top} {topPct} 쪽 강점이 숫자로 나오는지 확인해요.',
      '아침에 동업이나 협업을 한다면 지분·역할·정리 방법을 문서로 적어 보세요 — 약한 {low}({lowPct}) 쪽을 사람에게 맡기는 조항도 넣어요.',
      '점심 전에 이번 달에 확인할 관리 절차 하나를 사람에게 맡겨 보세요 — {top} {topPct} 쪽 강점을 지키고 나머지는 맡기는 거예요.',
      '저녁에 사업에서 위험해질 수 있는 부분 하나를 골라 대비책을 한 줄 적어 보세요 — 약한 {low}({lowPct}) 쪽은 미리 기준을 정해 두면 편해요.'
    ]
  };
  function sceneTipFn(cat, label, f, base) {
    var key = String(cat || '') + '/' + String(label || '');
    var bank = ITEM_SCENES[key];
    if (!bank) return '';
    var fact = normFacts(f);
    if (!fact.top) return String(base == null ? '' : base);
    var salt = String(fact.dayKo || '') + String(fact.monthKo || '') + '|s27|' + key;
    var scene = fillTpl(pickRot(bank, salt, 0), fact);
    if (!scene) return '';
    var b = String(base || '').replace(/\s+$/, '');
    if (!b) return scene;
    if (b.indexOf(scene) >= 0) return b;
    return b + ' ' + scene;
  }

  /* ================================================================
   * 2) 점검 은행 11개 분산 — 점검·주의 문장 끝에 원국 값 꼬리를 붙인다.
   *    v2.6의 남은 전원공통 11개(관계·부합도별 점검 문장)가 5명에게 똑같이 남지 않게
   *    원국 값(강점·약점·힘·필요 오행)으로 문장을 갈라 쓴다.
   * ================================================================ */
  var CHECK_TAIL = [
    '원국의 {top} {topPct} 쪽 강점은 그대로 살리기',
    '약한 {low}({lowPct}) 쪽은 욕심내지 않기',
    '{use}에서 {top} {topPct} 쪽 강점이 통하는 일 하나만 남기기',
    '원국의 힘이 {strength}이고 {top} {topPct} 쪽이 강한 만큼 일정에 여유 두기',
    '{yong} 기운을 채우는 쪽으로 고르기 ({top} {topPct} 쪽 강점은 유지)',
    '{plain} 쪽 강점({topPct})이 통하는 방식으로 고르기'
  ];
  function decorateChecks(list, f, salt, order) {
    return (list || []).map(function (s, i) {
      if (!s || typeof s !== 'string') return s;
      if (s.indexOf('%') >= 0) return s;
      var tail = fillTpl(pickRot(CHECK_TAIL, salt + '|ck' + i, (order || 0) + i), f);
      return tail ? (s + ' · ' + tail) : s;
    });
  }
  function relationChecksFn(analysis, rel, fit, theme, span, ctx) {
    var v26 = V26(), v25 = V25();
    var c = ctx || {};
    if (!v26 || !v26.relationChecks) {
      if (v25 && v25.relationChecks) {
        try { return v25.relationChecks(analysis, rel, fit, theme, span, c) || []; } catch (e) { return []; }
      }
      return [];
    }
    var base = [];
    try { base = v26.relationChecks(analysis, rel, fit, theme, span, c) || []; } catch (e) { return []; }
    var f = factsOf(analysis || {});
    if (!f.top) return base;
    var salt = ((f.dayKo + f.monthKo) || '') + '|' + (c.key || '');
    return uniq(decorateChecks(base, f, salt, c.order || 0));
  }
  function guideFn(analysis, rel, stemGod, branchGod, span, ctx) {
    var v26 = V26(), v25 = V25();
    var c = ctx || {};
    if (!v26 || !v26.guide) {
      if (v25 && v25.guide) {
        try { return v25.guide(analysis, rel, stemGod, branchGod, span, c); } catch (e) { return null; }
      }
      return null;
    }
    var base = null;
    try { base = v26.guide(analysis, rel, stemGod, branchGod, span, c); } catch (e) { base = null; }
    if (!base) return null;
    var f = factsOf(analysis || {});
    if (!f.top) return base;
    var salt = ((f.dayKo + f.monthKo) || '') + '|' + (c.key || '');
    var out = { do: (base.do || []).slice(), avoid: (base.avoid || []).slice(), checks: decorateChecks(base.checks || [], f, salt, c.order || 0) };
    if (out.do.length && !base.do) out.do = [];
    return out;
  }

  /* ================================================================
   * 3) 3층 연결 둘째 문장 — v2.6의 첫 문장은 그대로 두고,
   *    둘째 문장을 원국 값으로 갈라 쓴 넉넉한 뱅크로 바꾼다.
   * ================================================================ */
  var LINK_FIT = {
    '부합': ['내게 잘 맞는 흐름이에요', '힘이 실리는 흐름이에요', '내 편인 흐름이에요'],
    '부분 부합': ['곁에서 돕는 흐름이에요', '조금씩 힘이 붙는 흐름이에요', '작은 시작이 붙는 흐름이에요'],
    '혼재': ['되는 일과 버거운 일이 섞인 흐름이에요', '좋은 기운과 버거운 기운이 함께 오는 흐름이에요', '한쪽은 되고 한쪽은 버거운 흐름이에요'],
    '어긋남': ['속도를 줄이는 게 나은 흐름이에요', '정비와 회복에 무게를 두는 흐름이에요', '하던 일을 다듬기 좋은 흐름이에요'],
    '견제': ['힘이 새기 쉬워 점검이 먼저인 흐름이에요', '몸과 일정의 여유가 필요한 흐름이에요', '하나만 남기는 게 좋은 흐름이에요'],
    '중립': ['담백하게 지나가는 흐름이에요', '평소 방식이 그대로 통하는 흐름이에요', '정한 순서가 힘이 되는 흐름이에요']
  };
  function fitFam(v) {
    return (v === '부합' || v === '부분 부합') ? 'good' : (v === '어긋남' || v === '견제') ? 'bad' : 'mix';
  }
  var LINK_YEAR = {
    good_good: [
      '큰 흐름이 받쳐 주는 위에 올해도 힘이 실리니, {top} {topPct} 쪽 강점으로 연초에 정한 목표 하나를 올해 안에 마무리해 보세요.',
      '대운과 세운이 같은 방향이라, 올해는 1월 첫째 주에 {top} {topPct} 쪽 강점을 쓰는 일 셋만 적어 두고 분기마다 한 번씩 점검해 보세요.',
      '큰 흐름과 올해의 결이 잘 맞으니, 약한 {low}({lowPct}) 쪽은 사람에게 맡기고 상반기에 시작한 일을 하반기에 마무리해 보세요.',
      '올해는 원국의 {top} {topPct} 쪽 강점이 잘 통하는 해라, 그 강점을 쓰는 일에 시간을 먼저 배정해 보세요.'
    ],
    good_bad: [
      '대운이 받쳐 주는 동안 올해만 잠시 속도를 줄이는 결이니, {top} {topPct} 쪽 강점을 살려 해 둔 일을 다듬는 쪽이 편해요.',
      '큰 흐름은 좋지만 올해 기운이 무거우니, 약한 {low}({lowPct}) 쪽은 욕심내지 말고 큰 결정은 하루 두고 보세요.',
      '대운이 버텨 주니 올해는 무리한 확장만 피하면 됩니다 — {top} {topPct} 쪽 강점은 지키고 지출과 약속은 저녁에 정리해 보세요.',
      '올해는 새로 벌이기보다 {use}에서 해 오던 일을 다듬는 해로 보고, 약한 {low}({lowPct}) 쪽 확장은 서두르지 마세요.'
    ],
    bad_good: [
      '대운이 무거운 가운데 올해는 숨통이 트이는 결이니, 올해 안에 끝낼 수 있는 작은 시작 하나를 {top} {topPct} 쪽 강점으로 꺼내 보세요.',
      '큰 흐름은 버겁지만 올해 기운이 곁에서 도와주니, 약한 {low}({lowPct}) 쪽은 접어 두고 상반기에 작은 일 하나를 시작해 보세요.',
      '대운의 압박을 올해 기운이 풀어 주니, {top} {topPct} 쪽 강점으로 미뤄 둔 연락이나 정리 하나를 올해 안에 끝내 보세요.',
      '올해는 원국의 {top} {topPct} 쪽 강점이 드디어 통하는 해라, 작은 시도를 하나 시작해 보세요.'
    ],
    bad_bad: [
      '큰 흐름과 올해가 같은 방향으로 무거우니, 올해는 지키는 일에 힘을 주고 잠·식사 같은 기본 리듬부터 챙겨 보세요 — {top} {topPct} 쪽 강점만 남겨요.',
      '대운과 세운이 모두 속도를 줄이라고 하니, 올해는 약한 {low}({lowPct}) 쪽은 사람에게 맡기고 하던 일의 빈틈을 메우는 데 시간을 쓰세요.',
      '올해는 밀어붙이기보다 쉬어 가는 해로 보고, 저녁 정리할 때 하루 일정을 세 줄로 줄여 보세요 — 원국의 힘이 {strength}이고 {top} {topPct} 쪽이 강한 만큼 무리하지 마세요.',
      '올해는 새 일을 벌이지 말고 {top} {topPct} 쪽 강점이 쓰이는 해 오던 일 하나만 끝내 보세요.'
    ],
    mix: [
      '큰 흐름과 올해의 결이 서로 달라, 상반기와 하반기에 할 일의 무게를 나눠 두면 편해요 — {top} {topPct} 쪽 강점은 상반기에 쓰세요.',
      '대운과 세운의 결이 엇갈리니, 올해는 새로 시작할 일을 하나로 좁히고 약한 {low}({lowPct}) 쪽은 다음 해로 넘겨 보세요.',
      '큰 흐름과 올해가 다르게 움직이니, 분기마다 {top} {topPct} 쪽 강점 기준으로 계획을 한 번씩 다시 적어 보세요.',
      '올해는 되는 일과 버거운 일이 함께 오니, {top} {topPct} 쪽 강점을 기준으로 먼저 끝낼 것 하나를 정해 보세요.'
    ],
    rel_chung: [
      '세운 간지가 대운과 충으로 얽혀 올해는 일정이 바뀌기 쉬우니, 분기마다 계획을 다시 적고 {top} {topPct} 쪽 강점을 기준으로 우선순위를 정해 보세요.',
      '올해는 대운과 세운이 부딪히는 해라 바뀌는 일이 생기기 쉬우니, 약한 {low}({lowPct}) 쪽은 사람에게 맡기고 계약·이사는 하루 두고 결정하세요.'
    ],
    rel_hap: [
      '세운 간지가 대운과 합으로 묶여 사람과 일이 모이기 쉬우니, 올해는 {top} {topPct} 쪽 강점이 통하는 조건을 적어 두고 한 가지 일을 함께 시작해 보세요.',
      '대운과 세운이 묶이는 해라, 올해는 역할을 나누고 {top} {topPct} 쪽 강점을 앞세워 한 방향을 정해 두면 수월해요.'
    ]
  };
  var LINK_MONTH = {
    good_good: [
      '세운과 이번 달이 같은 방향으로 받쳐 주니, 이번 달 첫째 주 월요일에 {top} {topPct} 쪽 강점을 쓰는 일 셋만 정해 두고 하나씩 끝내 보세요.',
      '올해 기운과 이번 달 기운이 함께 받쳐 주니, 이번 달 안에 {top} {topPct} 쪽 강점으로 미뤄 둔 일 하나를 끝내 보세요.',
      '흐름이 잘 맞는 달이라, 아침에 그달에 끝낼 일 하나를 먼저 적어 두면 수월해요 — 약한 {low}({lowPct}) 쪽은 사람에게 맡기고요.',
      '이번 달은 원국의 힘이 {strength}인 만큼 무리하지 않고 {top} {topPct} 쪽 강점으로 순서대로 진행해 보기 좋아요.'
    ],
    good_bad: [
      '세운은 받쳐 주는데 이번 달이 무거우니, 이번 달은 새 일을 미루고 {top} {topPct} 쪽 강점이 들어가는 하던 일의 마무리에만 집중해 보세요.',
      '올해 기운은 좋아도 이번 달만 속도를 줄이는 결이니, 약한 {low}({lowPct}) 쪽은 접어 두고 큰 결정은 다음 달로 넘겨 보세요.',
      '이번 달은 지출과 약속을 평소보다 조금 줄이고, 저녁에 {top} {topPct} 쪽 강점이 들어가는 일 하나만 남겨 보세요.',
      '이번 달은 버거운 기운이 도는 때라, {top} {topPct} 쪽 강점을 지키고 새로 벌이는 일은 다음 달로 미뤄 보세요.'
    ],
    bad_good: [
      '세운이 무거워도 이번 달은 숨통이 트이니, 이번 달 안에 끝낼 수 있는 작은 일 하나를 {top} {topPct} 쪽 강점으로 꺼내 보세요.',
      '올해 기운이 무거운 가운데 이번 달이 곁에서 도와주니, 점심 전에 약한 {low}({lowPct}) 쪽 대신 작은 시작 하나를 꺼내 보세요.',
      '이번 달은 숨을 돌리기 좋은 달이라, 주말에 {top} {topPct} 쪽 강점으로 다음 달 할 일을 미리 적어 두면 편해요.',
      '이번 달은 작은 추진이 통하는 달이라, 아침에 {top} {topPct} 쪽 강점을 쓰는 일 하나를 먼저 골라 보세요.'
    ],
    bad_bad: [
      '세운과 이번 달이 모두 무거우니, 이번 달은 지출과 약속을 줄이고 잠·식사 시간부터 평소대로 지켜 보세요 — {top} {topPct} 쪽 강점만 남기고요.',
      '올해 기운도 이번 달 기운도 속도를 줄이라고 하니, 이번 달은 약한 {low}({lowPct}) 쪽은 맡기고 하던 일의 빈틈만 메워 보세요.',
      '이번 달은 새 일을 벌이지 말고 저녁 정리할 때 지출과 일정을 세 줄로 줄여 보세요 — 원국의 힘이 {strength}이고 {top} {topPct} 쪽이 강한 만큼 쉬어 가요.',
      '이번 달은 {top} {topPct} 쪽 강점이 쓰이는 해 오던 일 하나만 다듬고 나머지는 다음 달로 넘겨 보세요.'
    ],
    mix: [
      '세운과 이번 달의 결이 달라, 이번 달은 먼저 끝낼 것 하나만 정해 두고 나머지는 다음 달로 넘겨 보세요 — {top} {topPct} 쪽 강점이 기준이에요.',
      '올해 흐름과 이번 달 흐름이 다르게 움직이니, 이번 달 계획은 {top} {topPct} 쪽 강점 기준으로 주 단위로 짧게 적어 보세요.',
      '이번 달은 되는 일과 버거운 일이 섞여 오니, 약한 {low}({lowPct}) 쪽은 미뤄 두고 점심 전에 우선순위 하나만 남기면 편해요.',
      '이번 달은 좋은 기운과 버거운 기운이 함께 오니, {top} {topPct} 쪽 강점을 살릴 일부터 먼저 정해 보세요.'
    ],
    rel_chung: [
      '이번 달은 원국과 부딪히는 자리가 있어 일정이 바뀌기 쉬우니, 점심 전에 약속 시간을 한 번 더 확인하고 {top} {topPct} 쪽 강점을 기준으로 우선순위를 정하세요.',
      '이번 달은 부딪히는 관계가 있어 계획이 틀어지기 쉬우니, 약한 {low}({lowPct}) 쪽은 사람에게 맡기고 여유 시간을 조금 남겨 두세요.',
      '이번 달은 일정이 흔들리기 쉬우니, {top} {topPct} 쪽 강점이 꼭 필요한 일 하나만 남기고 나머지는 다음 달로 넘겨 보세요.',
      '이번 달은 원국과 부딪히는 자리가 있어 서두르면 틀어지기 쉬우니, 아침에 {top} {topPct} 쪽 강점으로 순서를 먼저 정해 보세요.'
    ],
    rel_hyeong: [
      '이번 달은 서류·말의 마찰이 생기기 쉬우니, 메신저로 조건을 주고받기 전에 한 번 더 읽고 약한 {low}({lowPct}) 쪽은 사람에게 확인해 보세요.',
      '이번 달은 절차가 꼬이기 쉬우니, 계약서 문구를 서명하기 전에 다시 읽고 {top} {topPct} 쪽 강점이 드러나는 말투로 전하세요.',
      '이번 달은 말이 앞서기 쉬우니, 답장 보내기 전에 {top} {topPct} 쪽 기준으로 한 번 더 읽고 전해 보세요.',
      '이번 달은 규칙이 걸림돌이 되기 쉬우니, 점심 전에 {top} {topPct} 쪽 강점으로 이유를 확인하고 맞춰 보세요.'
    ],
    rel_paehae: [
      '이번 달은 약속이 어긋나기 쉬우니, 메신저로 받은 조건과 일정을 한 번 더 확인하고 {top} {topPct} 쪽 강점으로 우선순위를 적어 두세요.',
      '이번 달은 작은 오해가 생기기 쉬우니, 약한 {low}({lowPct}) 쪽 부탁은 애매하게 넘기지 말고 글로 남겨 보세요.',
      '이번 달은 날짜가 틀어지기 쉬우니, 아침에 {top} {topPct} 쪽 강점으로 챙길 약속 시간을 다시 확인해 보세요.',
      '이번 달은 조건이 바뀌기 쉬우니, 메신저로 구두 약속을 글로 남기고 {top} {topPct} 쪽 강점으로 정리해 두세요.'
    ],
    rel_hap: [
      '이번 달은 원국과 묶이는 자리가 있어 사람을 통해 일이 풀리기 쉬우니, 점심 시간에 연락 한 번을 보내 보세요 — {top} {topPct} 쪽 강점이 통해요.',
      '이번 달은 사람과 일이 묶이기 쉬우니, 약한 {low}({lowPct}) 쪽은 맡기고 {top} {topPct} 쪽 강점을 쓸 역할을 먼저 나눠 보세요.',
      '이번 달은 인연이 이어지는 지점이 있어 고마움을 말로 전하기 좋으니, 저녁에 {top} {topPct} 쪽 강점을 채워 준 사람에게 한마디 전해 보세요.',
      '이번 달은 사람을 통해 일이 풀리기 쉬우니, 점심 시간에 {top} {topPct} 쪽 강점이 필요한 자리에 연락을 한 번 보내 보세요.'
    ]
  };
  var LINK_DAY = {
    good_good: [
      '이번 달과 오늘 기운이 같은 방향으로 받쳐 주니, 아침에 {top} {topPct} 쪽 강점이 들어가는 작은 일 하나를 먼저 꺼내 보세요.',
      '이번 달과 오늘 흐름이 잘 맞으니, 점심 전에 {top} {topPct} 쪽 강점으로 끝낼 일 하나를 먼저 처리해 보세요.',
      '흐름이 나란히 받쳐 주는 날이라, 오전에 약한 {low}({lowPct}) 쪽은 접어 두고 중요한 일 하나를 먼저 해 두면 좋아요.',
      '이번 달과 오늘의 결이 잘 맞으니, 원국의 힘이 {strength}인 만큼 {top} {topPct} 쪽 강점을 한 번에 몰아 써 보세요.'
    ],
    good_bad: [
      '이번 달은 좋지만 오늘만 무거우니, 오늘은 새 일을 미루고 점심 전에 {top} {topPct} 쪽 강점으로 하던 일 하나만 다듬어 보세요.',
      '이번 달 흐름은 좋아도 오늘 기운이 버거우니, 약한 {low}({lowPct}) 쪽은 사람에게 맡기고 큰 결정은 내일로 미뤄 보세요.',
      '오늘은 속도를 줄이는 게 낫겠어요 — 오후 업무 중에 {top} {topPct} 쪽 강점이 쓰이는 하던 일 하나만 확인하고 마무리하세요.',
      '이번 달은 받쳐 주지만 오늘만 기운이 무거우니, 저녁에는 일찍 쉬고 {top} {topPct} 쪽 강점을 쓸 일은 내일로 넘겨 보세요.'
    ],
    bad_good: [
      '이번 달이 무거워도 오늘은 숨통이 트이니, 오후 업무 중에 {top} {topPct} 쪽 강점으로 작은 일 하나를 끝내 보세요.',
      '이번 달 흐름은 버거워도 오늘 기운이 도와주니, 점심 전에 약한 {low}({lowPct}) 쪽 대신 미뤄 둔 일 하나를 처리해 보세요.',
      '오늘은 작은 추진이 통하는 날이라, 아침에 {top} {topPct} 쪽 강점으로 할 일 하나만 골라 먼저 해 보세요.',
      '이번 달이 무거워도 오늘만은 기운이 받쳐 주니, {top} {topPct} 쪽 강점을 쓰는 작은 연락 하나를 보내 보세요.'
    ],
    bad_bad: [
      '이번 달과 오늘 모두 무거우니, 오늘은 큰 결정을 미루고 저녁에 잠·식사 시간부터 챙겨 보세요 — {top} {topPct} 쪽 강점만 남기고요.',
      '이번 달도 오늘도 속도를 줄이라고 하니, 오늘은 약한 {low}({lowPct}) 쪽은 맡기고 하던 일의 빈틈만 메우고 일찍 쉬어 보세요.',
      '오늘은 새 일을 벌이기보다 정리하는 날로 보고, 퇴근길에 {top} {topPct} 쪽 강점으로 내일 할 일 하나만 적어 두세요.',
      '이번 달과 오늘 모두 힘이 무거우니, 원국의 힘이 {strength}인 만큼 오늘은 {top} {topPct} 쪽 강점 하나만 쓰고 쉬어 가요.'
    ],
    mix: [
      '이번 달과 오늘의 결이 달라, 오늘은 먼저 끝낼 일 하나만 정해 두고 오후에는 정리하는 데 시간을 쓰세요 — {top} {topPct} 쪽 강점이 기준이에요.',
      '이번 달과 오늘 흐름이 엇갈리니, 점심 전에 오늘 할 일 셋만 적어 두고 약한 {low}({lowPct}) 쪽은 하나만 남겨 보세요.',
      '이번 달과 오늘 기운이 서로 달라, 오전에는 {top} {topPct} 쪽 강점으로 벌이고 저녁에는 정리하는 순서가 편해요.',
      '이번 달과 오늘의 결이 다르니, {top} {topPct} 쪽 강점을 쓸 일 하나만 골라 오전에 끝내 보세요.'
    ]
  };
  function monthRelKey(rel) {
    if (!rel) return '';
    if (rel.chung && rel.chung.length) return 'rel_chung';
    if (rel.hyeong && rel.hyeong.length) return 'rel_hyeong';
    if ((rel.pa && rel.pa.length) || (rel.hae && rel.hae.length)) return 'rel_paehae';
    if (rel.hap && rel.hap.length) return 'rel_hap';
    return '';
  }
  function relKindOf(summary) {
    var s = String(summary || '');
    if (!s) return '';
    if (/충/.test(s)) return 'rel_chung';
    if (/합/.test(s)) return 'rel_hap';
    return '';
  }
  function layerLinkFn(analysis, layer) {
    var v26 = V26();
    if (!v26 || !v26.layerLink || !layer) return '';
    var base = '';
    try { base = v26.layerLink(analysis, layer) || ''; } catch (e) { return ''; }
    if (!base) return '';
    var f = factsOf(analysis || {});
    if (!f.top) return base;
    var m = base.match(/^([\s\S]*?[.!?])\s+([\s\S]*)$/);
    if (!m) return base;
    var s1 = m[1];
    var span = layer.span || 'year';
    var curVerdict = layer.verdict || '중립';
    var salt = (f.dayKo + f.monthKo) + '|link27|' + span + '|' + (layer.ko || '') + '|' + (layer.year || layer.name || '');
    var order = layer.order || 0;
    var cf = fitFam(curVerdict);
    var s2 = '';
    if (span === 'year') {
      var d = layer.daeun || null;
      var rk = d ? relKindOf(d.daeunRel) : '';
      var bankKey;
      if (rk) bankKey = rk;
      else if (d) {
        var df = fitFam(d.verdict);
        bankKey = (df === 'mix' || cf === 'mix') ? 'mix' : (df + '_' + cf);
      } else bankKey = 'mix';
      s2 = pickRot(LINK_YEAR[bankKey] || LINK_YEAR.mix, salt + '|s2', order);
      if (layer.isCurrent === false) s2 = s2.replace(/올해는/g, '그 해는').replace(/올해/g, '그 해');
    } else if (span === 'month') {
      var sm = layer.seun || null;
      var mrk = monthRelKey(layer.rel);
      var mKey;
      if (mrk) mKey = mrk;
      else if (sm) {
        var sf = fitFam(sm.verdict);
        mKey = (sf === 'mix' || cf === 'mix') ? 'mix' : (sf + '_' + cf);
      } else mKey = 'mix';
      s2 = pickRot(LINK_MONTH[mKey] || LINK_MONTH.mix, salt + '|s2', order);
    } else {
      var dayM = layer.month || null;
      var dKey;
      if (dayM) {
        var mf = fitFam(dayM.verdict);
        dKey = (mf === 'mix' || cf === 'mix') ? 'mix' : (mf + '_' + cf);
      } else dKey = 'mix';
      s2 = pickRot(LINK_DAY[dKey] || LINK_DAY.mix, salt + '|s2', order);
    }
    if (!s2) return base;
    s2 = fillTpl(s2, f);
    return (s1 + ' ' + s2).trim();
  }

  /* ================================================================
   * 4) 궁합 9항목 — 「이럴 땐 이렇게 말해 보세요」 실전 대화·상황 장면 1줄
   *    두 사람의 일간/일지/시지 관계, 오행 보완·편중, 십성 관계, 성향, 말투,
   *    갈등점, 개선 전략 값으로 갈라 쓴다. 새 점수·새 판정은 없다.
   * ================================================================ */
  var COMPAT_KEYS = ['dayStem', 'dayBranch', 'hourBranch', 'elements', 'tenGods', 'personality', 'communication', 'conflict', 'strategy'];
  function compatScenesFn(res) {
    if (!res || !res.ok || !res.cards) return;
    var c = res.cards, A = res.a || {}, B = res.b || {};
    var E = NH.SajuEasy;
    function godEasy(g) { var x = (E && E.godEasy) ? E.godEasy(g) : null; return x || g || ''; }
    function grpEasy(g) { var x = (E && E.groupEasy) ? E.groupEasy(g) : null; return x || g || ''; }
    function elNoun(el) { var x = (E && E.elementEasy) ? E.elementEasy(el) : null; return x ? x.noun : el; }
    var aKo = A.dayKo || 'A', bKo = B.dayKo || 'B';
    var aDay = (A.pillars && A.pillars.day) || '', bDay = (B.pillars && B.pillars.day) || '';
    var aBr = aDay.slice(1) || '일지', bBr = bDay.slice(1) || '일지';
    var ga = A.topGroup || '', gb = B.topGroup || '';
    var salt = aKo + bKo + '|' + aDay + '|' + bDay;
    function put(key, arr, tag) {
      if (!c[key] || !arr || !arr.length) return;
      c[key].scene = pickRot(arr, salt + '|' + key + '|' + (tag || ''), 0);
    }

    /* 1. 일간 관계 */
    var stem = (c.dayStem && c.dayStem.relation) || {};
    var st = stem.type || '무관';
    var giver = (stem.dir === 'B→A') ? 'B' : 'A';
    var taker = (stem.dir === 'B→A') ? 'A' : 'B';
    var stemBanks = {
      '합': [
        '이럴 땐 "' + aKo + '·' + bKo + ' 합이라 빨리 가까워지는 만큼, 큰 결정은 하루 두고 보자."처럼 속도를 맞추는 말을 먼저 꺼내 보세요.',
        '이럴 땐 "빨리 결정하지 말고 내일 다시 보자."처럼 한 박자 늦추는 말을 꺼내 보세요 — ' + aKo + '·' + bKo + ' 합은 속도가 빠른 결이에요.'
      ],
      '생': [
        '이럴 땐 ' + giver + '가 먼저 챙겼을 때 ' + taker + '가 "고마워, 오늘은 내가 할게."처럼 고마움을 먼저 말해 보세요 — ' + aKo + '·' + bKo + ' 생 관계는 받는 쪽이 먼저 물어볼 때 오래가요.',
        '이럴 땐 "오늘 뭐 챙겨 줄 거 있어?"처럼 받는 쪽(' + taker + ')이 먼저 물어보는 말을 보내 보세요 — ' + aKo + '·' + bKo + ' 생 관계는 한쪽으로 쏠리기 쉬워요.'
      ],
      '극': [
        '이럴 땐 "이번 건은 네가 먼저 말해 봐, 내 의견은 그다음에 붙일게."처럼 순서를 정하는 말을 해 보세요 — ' + aKo + '·' + bKo + ' 극 관계는 주도권이 앞서기 쉬워요.',
        '이럴 땐 "이번 주는 내가 정하고 다음 주는 네가 정하자."처럼 역할을 번갈아 맡는 말을 먼저 꺼내 보세요 — ' + aKo + '·' + bKo + ' 일간처럼 기운이 부딪힐수록 순서가 약이 돼요.'
      ],
      '비화': [
        '이럴 땐 "우리 둘 다 이럴 때 빨리 지치니까, 오늘은 한 사람만 결정하자."처럼 같은 약점을 미리 말로 정해 보세요 — ' + aKo + '·' + bKo + ' 같은 오행끼리 만난 조합이에요.',
        '이럴 땐 "너는 어떻게 생각해? 나는 이렇게 생각했어."처럼 한 번 더 물어보는 말을 해 보세요 — ' + aKo + '·' + bKo + ' 비슷한 기운끼리는 같은 답만 나오기 쉬워요.'
      ],
      '무관': [
        '이럴 땐 "오늘은 각자 알아서 정하고, 저녁에 맞춰 보자."처럼 방향을 함께 정하는 말을 먼저 꺼내 보세요 — ' + aKo + '·' + bKo + ' 뚜렷한 관계가 없어 말로 정할 몫이 커요.',
        '이럴 땐 "이번 주에 같이 해 보고 싶은 것 하나만 말해 보자."처럼 동작을 꺼내는 질문을 해 보세요 — ' + aKo + '·' + bKo + ' 관계는 두 사람이 정하기 나름이에요.'
      ]
    };
    put('dayStem', stemBanks[st] || stemBanks['무관'], st);

    /* 2. 일지 관계 */
    var brs = (c.dayBranch && c.dayBranch.relations) || [];
    var btypes = brs.map(function (r) { return r.type; });
    var bnames = brs.map(function (r) { return r.name; }).join('·');
    var bcat = btypes.indexOf('충') >= 0 ? '충'
      : btypes.indexOf('형') >= 0 ? '형'
        : (btypes.indexOf('파') >= 0 || btypes.indexOf('해') >= 0) ? 'pae'
          : (btypes.indexOf('육합') >= 0 || btypes.indexOf('반합') >= 0 || btypes.indexOf('삼합') >= 0) ? '합'
            : btypes.indexOf('비화') >= 0 ? '비화' : 'none';
    var brBanks = {
      '충': [
        '이럴 땐 "' + aBr + '·' + bBr + ' 충이니까 주말 오전은 각자, 오후는 같이 보내자."처럼 시간·공간 규칙을 먼저 정하는 말을 해 보세요.',
        '이럴 땐 "' + aBr + '·' + bBr + ' 충이 있으니, 약속 시간은 전날 저녁에 한 번 더 확인하자."처럼 일정을 글로 맞추는 말을 해 보세요.'
      ],
      '형': [
        '이럴 땐 "' + aBr + '·' + bBr + ' 형이니까 그때 그 말은 나를 답답하게 했어."처럼 사실과 느낌을 나눠 말해 보세요.',
        '이럴 땐 "' + aBr + '·' + bBr + ' 형이니 말이 길어지면 한 번 멈추고 다시 말하자."처럼 말투 규칙을 정해 보세요.'
      ],
      'pae': [
        '이럴 땐 "' + aBr + '·' + bBr + ' 파·해가 있으니 약속 시간은 전날 저녁에 문자로 확인하자."처럼 구두 약속을 글로 남기는 말을 해 보세요.',
        '이럴 땐 "' + aBr + '·' + bBr + ' 오해가 생기면 바로 묻고 넘어가자."처럼 작은 오해를 쌓지 않는 말을 해 보세요.'
      ],
      '합': [
        '이럴 땐 "' + aBr + '·' + bBr + ' 합이니 같이 있기 좋은 만큼, 각자 시간도 하나씩 남겨 두자."처럼 함께하는 시간과 혼자 시간을 나눠 말해 보세요.',
        '이럴 땐 "' + aBr + '·' + bBr + ' 잘 맞으니 이번 계획은 둘이 같이 정하자."처럼 함께 정하는 말을 먼저 꺼내 보세요.'
      ],
      '비화': [
        '이럴 땐 "' + aBr + '·' + bBr + ' 일지처럼 생활 리듬이 비슷하니 다른 점 하나만 규칙으로 정하자."처럼 다른 점 하나를 골라 말해 보세요.',
        '이럴 땐 "' + aBr + '·' + bBr + ' 일지가 비슷하니까 가끔은 한 사람이 양보하고 번갈아 하자."처럼 번갈아 정하는 말을 해 보세요.'
      ],
      'none': [
        '이럴 땐 "' + aBr + '·' + bBr + ' 일지에 뚜렷한 합·충이 없으니, 오늘 서로 바라는 것 하나씩 말해 보자."처럼 생활 규칙을 함께 정하는 말을 해 보세요.',
        '이럴 땐 "' + aBr + '·' + bBr + ' 일지처럼 생활 리듬은 서로 다를 수 있으니, 이번 주에 한 가지씩 맞춰 보자."처럼 규칙을 만드는 말을 해 보세요.'
      ]
    };
    put('dayBranch', brBanks[bcat], bcat + '|' + bnames);

    /* 3. 시지 관계 */
    var hbCard = c.hourBranch || {};
    var hbRel = hbCard.relations || [];
    var ha = (A.pillars && A.pillars.hour) || '', hb = (B.pillars && B.pillars.hour) || '';
    var hbNames = hbRel.map(function (r) { return r.name; }).join('·');
    if (hbCard.skipped || !ha || !hb) {
      put('hourBranch', [
        '출생시간을 몰라 이 항목은 비워 두었어요 — 이럴 땐 "나는 저녁에 말이 잘 풀려."처럼 자기 속마음 리듬을 한 문장으로 서로 말해 보세요.',
        '출생시간을 알아내면 좋겠지만, 이럴 땐 "나는 마음이 상하면 말수가 줄어."처럼 나오는 방식을 먼저 말해 보세요.'
      ], 'skip|' + aKo + bKo);
    } else if (hbRel.length) {
      put('hourBranch', [
        '이럴 땐 "지금은 조용히 있어 주면 고마워."처럼 말하지 않은 기대를 한 문장으로 꺼내 보세요 — A 시지 ' + ha + '·B 시지 ' + hb + '의 ' + hbNames + ' 관계는 그런 기대가 쌓이기 쉬워요.',
        '이럴 땐 "나는 지금 혼자 정리할 시간이 필요해."처럼 속마음 자리에서 원하는 걸 먼저 말해 보세요 — A 시지 ' + ha + '·B 시지 ' + hb + ' 조합이에요.'
      ], 'rel|' + hbNames + '|' + ha + hb);
    } else {
      put('hourBranch', [
        '이럴 땐 "오늘 기분은 어땠어?"처럼 하루 한 번 속마음을 묻는 질문을 정해 두세요 — A 시지 ' + ha + '·B 시지 ' + hb + ' 사이에는 뚜렷한 합·충이 없어요.',
        '이럴 땐 "요즘 마음속에 있는 거 하나만 말해 보자."처럼 먼저 물어보는 말을 해 보세요 — 시지가 달라도 하루 한 번 묻는 습관이 더 커요.'
      ], 'none|' + ha + hb);
    }

    /* 4. 오행 보완·편중 */
    var el = (c.elements && c.elements.detail) || {};
    var elBanks;
    if (el.complement && el.complement.length) {
      var e0 = el.complement[0];
      var from = ((el.a && el.a[e0] >= 15)) ? 'A' : 'B';
      var to = from === 'A' ? 'B' : 'A';
      var en = elNoun(e0);
      elBanks = [
        '이럴 땐 "' + from + '가 ' + en + ' 기운으로 챙겨 주는 부분은 고마워, 나는 내 몫을 맡을게."처럼 서로의 부족한 ' + en + ' 기운을 역할로 나눠 말해 보세요.',
        '이럴 땐 "' + en + ' 기운이 필요한 일은 ' + from + '에게 먼저 부탁해 보자."처럼 ' + to + '가 부족한 ' + en + ' 기운을 ' + from + '에게 자연스럽게 부탁하는 말을 해 보세요.'
      ];
    } else if (el.excess && el.excess.length) {
      var x0 = el.excess[0];
      var xn = elNoun(x0);
      elBanks = [
        '이럴 땐 "' + xn + ' 기운이 우리 둘 다 세니, 결정은 하루 두고 보자."처럼 같은 기운이 겹칠 때 멈추는 말을 정해 두세요.',
        '이럴 땐 "이번 일은 다른 사람 의견도 하나 들어 보자."처럼 ' + xn + ' 기운이 과해질 때 외부의 시선을 빌리는 말을 해 보세요.'
      ];
    } else if (el.missing && el.missing.length) {
      var m0 = el.missing[0];
      var mn = elNoun(m0);
      elBanks = [
        '이럴 땐 "' + mn + ' 기운은 우리 둘 다 부족하니, 그 부분은 친구나 전문가에게 물어보자."처럼 관계 밖에서 채우는 말을 해 보세요.',
        '이럴 땐 "' + mn + ' 기운이 필요한 일은 이번 주에 따로 시간을 잡아 보자."처럼 부족한 기운을 둘이 아닌 밖에서 채우는 계획을 말해 보세요.'
      ];
    } else {
      elBanks = [
        '이럴 땐 "우리 오행이 크게 치우치지 않으니, 이번 주엔 해 보고 싶은 것 하나씩 말해 보자."처럼 담백한 조합을 확인하는 말을 해 보세요.',
        '이럴 땐 "서로 부족한 걸 채우기보다 역할을 나눠 해 보자."처럼 역할 분담을 말로 정해 보세요.'
      ];
    }
    put('elements', elBanks, 'el|' + (el.complement || []).join(',') + '|' + (el.excess || []).join(',') + '|' + (el.missing || []).join(','));

    /* 5. 십성 관계 */
    var tg = c.tenGods || {};
    var toA = tg.toA || '', toB = tg.toB || '';
    var eA = godEasy(toA), eB = godEasy(toB);
    put('tenGods', [
      '이럴 땐 "너는 나한테 ' + eA + ' 같은 사람이야."처럼 서로를 어떤 눈으로 보는지 한 번 말해 보세요 — A는 B를 ' + eA + jRo(eA) + ', B는 A를 ' + eB + jRo(eB) + ' 봐요.',
      '이럴 땐 "나랑 있으면 너는 ' + eB + ' 쪽으로 나오는 것 같아."처럼 상대와 있을 때 나오는 모습을 말해 보세요 — A는 B를 ' + toA + jRo(toA) + ', B는 A를 ' + toB + jRo(toB) + ' 봐요.',
      '이럴 땐 "오늘은 네가 말하는 방식을 먼저 들어 볼게."처럼 서로를 보는 눈을 한 번 바꿔 보세요 — A는 B를 ' + eA + jRo(eA) + ', B는 A를 ' + eB + jRo(eB) + ' 느껴요.'
    ], 'tg|' + toA + '|' + toB);

    /* 6. 성향 차이 */
    var gEa = grpEasy(ga), gEb = grpEasy(gb);
    var rA = A.topGroupRatio, rB = B.topGroupRatio;
    var perBanks;
    if (ga && ga === gb) {
      perBanks = [
        '이럴 땐 "우리 둘 다 ' + gEa + ' 쪽이 세니까, 이번 결정은 한 사람이 정하자."처럼 같은 성향이 겹칠 때 역할을 나누는 말을 해 보세요 — A ' + ga + ' ' + pct(rA) + '·B ' + gb + ' ' + pct(rB) + '로 결이 같아요.',
        '이럴 땐 "약점도 닮았으니 어려울 때는 같은 방식으로 흔들리지 말고 먼저 말하자."처럼 같은 성향을 미리 말로 정해 보세요 — 두 사람 모두 ' + gEa + ' 쪽이 강해요.'
      ];
    } else {
      perBanks = [
        '이럴 땐 "이번 일은 네가 ' + gEb + ' 방식으로 해 봐, 나는 내 방식대로 붙일게."처럼 서로 다른 방식을 인정하는 말을 해 보세요 — A는 ' + gEa + '(' + pct(rA) + '), B는 ' + gEb + '(' + pct(rB) + ') 쪽이에요.',
        '이럴 땐 "나는 ' + gEa + ' 쪽이라 이렇게 하는 게 편해, 너는 어때?"처럼 내 방식을 먼저 설명하는 말을 해 보세요 — A ' + ga + ' ' + pct(rA) + '·B ' + gb + ' ' + pct(rB) + '로 강점 방향이 달라요.'
      ];
    }
    put('personality', perBanks, 'per|' + ga + '|' + gb);

    /* 7. 의사소통 방식 */
    var TALK = { 비겁: '결론부터 직설적으로', 식상: '감정과 생각을 바로 말로', 재성: '실무와 결과 중심으로', 관성: '절차와 약속을 확인하며', 인성: '정리한 뒤에' };
    var NEED = { 비겁: '맞서는 말보다 역할을 나누는 합의', 식상: '말이 앞설 때 한 번 멈추는 신호', 재성: '감정 이야기에도 시간을 배정하기', 관성: '규칙 밖의 여유를 허용하기', 인성: '침묵을 거절로 오해하지 않기' };
    var talkA = TALK[ga] || '자기 방식대로', talkB = TALK[gb] || '자기 방식대로';
    var needA = NEED[ga] || '서로의 방식을 맞추는 말', needB = NEED[gb] || '서로의 방식을 맞추는 말';
    var commBanks;
    if (ga && ga === gb) {
      commBanks = [
        '이럴 땐 "사실은 어제 늦은 게 나를 서운하게 했어. 다음엔 한 줄만 미리 보내 줘."처럼 (1) 사실 (2) 내 기분 (3) 부탁 순서로 말해 보세요 — 두 사람 다 ' + gEa + ' 쪽이라 같은 방식으로 부딪히면 물러설 사람이 없어요.',
        '이럴 땐 "잠깐만, 내 말 끝까지 들어 볼래?"처럼 한 사람이 말할 차례를 정하는 말을 먼저 해 보세요 — A는 ' + talkA + ' 말하고, B도 ' + talkB + ' 말하는 편이에요.'
      ];
    } else {
      commBanks = [
        '이럴 땐 "오늘 연락이 없었어(사실). 나는 좀 불안했어(기분). 다음엔 한 줄만 보내 줘(부탁)."처럼 세 단계로 말해 보세요 — A는 ' + talkA + ', B는 ' + talkB + ' 말하는 편이에요.',
        '이럴 땐 "너는 어떻게 들렸어?"처럼 상대에게 한 번 다시 물어보는 말을 해 보세요 — A에게는 ' + needA + jEul(needA) + ', B에게는 ' + needB + jI(needB) + ' 필요해요.'
      ];
    }
    put('communication', commBanks, 'comm|' + ga + '|' + gb);

    /* 8. 갈등 가능성 */
    var pts = (c.conflict && c.conflict.points) || [];
    var ptext = pts.map(function (p) { return p.text; }).join(' ');
    var pcat = ptext.indexOf('일간의 극') >= 0 ? '극'
      : ptext.indexOf('일지의 충') >= 0 ? '충'
        : ptext.indexOf('일지의 형') >= 0 ? '형'
          : ptext.indexOf('파·해') >= 0 ? 'pae'
            : ptext.indexOf('오행 편중') >= 0 ? '편중'
              : ptext.indexOf('최강 십성이 같음') >= 0 ? '같음' : 'none';
    var hiN = pts.filter(function (p) { return p.strength === '높음'; }).length;
    var excessNames = ((el.excess || []).map(elNoun)).join('·') || '같은';
    var confBanks = {
      '극': [
        '이럴 땐 "이번 결정은 네가 먼저 말해 봐, 그다음에 내 의견을 붙일게."처럼 순서를 정하는 말을 해 보세요 — 일간의 극(주도권)이 ' + aKo + '·' + bKo + ' 사이의 첫 충돌점이에요.',
        '이럴 땐 "이번 주는 내가 정하고 다음 주는 네가 정하자."처럼 주도권을 번갈아 갖는 말을 해 보세요 — ' + aKo + '·' + bKo + ' 일간의 극을 풀어 주는 문장이에요.'
      ],
      '충': [
        '이럴 땐 "주말 오전은 각자, 오후는 같이 보내자."처럼 시간·공간을 나누는 문장을 미리 정해 두세요 — 일지의 충(' + aBr + '·' + bBr + ')이 생활 리듬에서 부딪히기 쉬워요.',
        '이럴 땐 "약속 시간은 전날 저녁에 한 번 더 확인하자."처럼 일정을 글로 맞추는 말을 해 보세요 — 일지의 충(' + aBr + '·' + bBr + ')이 있을 때 특히 도움이 돼요.'
      ],
      '형': [
        '이럴 땐 "그 말이 왜 답답했는지 세 줄로 말해 볼게."처럼 말과 절차를 확인하는 대화를 해 보세요 — 일지의 형이 말투에서 답답함을 만들기 쉬워요.',
        '이럴 땐 "우리 말이 길어지면 한 번 멈추고 다시 말하자."처럼 말투 규칙을 정해 보세요 — 일지의 형(' + aBr + '·' + bBr + ')을 다루는 문장이에요.'
      ],
      'pae': [
        '이럴 땐 "약속 시간은 전날 저녁에 문자로 확인하자."처럼 날짜·조건을 글로 남기는 말을 해 보세요 — 일지의 파·해가 약속 어긋남을 만들기 쉬워요.',
        '이럴 땐 "서운한 게 있으면 그날 안에 한 줄이라도 말하자."처럼 작은 서운함을 쌓지 않는 말을 해 보세요 — 일지의 파·해(' + aBr + '·' + bBr + ')를 줄이는 문장이에요.'
      ],
      '편중': [
        '이럴 땐 "우리 둘 다 이 부분은 고집이 세니, 다른 사람 의견을 하나 들어 보자."처럼 외부의 시선을 빌리는 말을 해 보세요 — 두 사람을 합치면 ' + excessNames + ' 기운이 겹쳐요.',
        '이럴 땐 "이번 결정은 하루 두고 다시 보자."처럼 같은 기운이 겹칠 때 멈추는 말을 정해 두세요 — ' + excessNames + ' 기운이 두 사람 모두에게 강해요.'
      ],
      '같음': [
        '이럴 땐 "우리 둘 다 이럴 때 빨리 지치니까, 어려울 때는 서로 먼저 말하자."처럼 위기 대화 규칙을 정해 보세요 — 최강 십성이 ' + ga + '로 같은 ' + aKo + '·' + bKo + ' 조합이에요.',
        '이럴 땐 "장점도 약점도 닮았으니, 한 사람이 무너질 때 다른 사람이 먼저 멈추자."처럼 역할을 정해 보세요 — 두 사람 모두 ' + gEa + ' 쪽이 강해요.'
      ],
      'none': [
        '이럴 땐 "요즘 불편한 거 하나만 골라 말해 보자."처럼 생활 조건의 갈등을 미리 꺼내 보세요 — 구조적 충돌점이 적은 ' + aKo + '·' + bKo + ' 조합이에요.',
        '이럴 땐 "이번 주에 서로 바라는 것 하나씩 말해 보자."처럼 갈등을 미리 꺼내는 말을 해 보세요 — 뚜렷한 충돌점이 없어 말로 정할 몫이 커요.'
      ]
    };
    put('conflict', confBanks[pcat] || confBanks['none'], 'conf|' + pcat + '|' + hiN);

    /* 9. 관계 개선 전략 */
    var stg = (c.strategy && c.strategy.items) || [];
    var s0 = stg[0] || '';
    var scat = s0.indexOf('경계') >= 0 ? 'boundary'
      : s0.indexOf('베푸는') >= 0 ? 'give'
        : s0.indexOf('주도권') >= 0 ? 'turn'
          : s0.indexOf('영역') >= 0 ? 'space'
            : s0.indexOf('고마움') >= 0 ? 'thanks'
              : s0.indexOf('외부') >= 0 ? 'outside' : 'default';
    var elNames = ((el.complement || []).map(elNoun)).join('·') || '서로';
    var stratBanks = {
      'boundary': [
        '이럴 땐 "이번 주 토요일 오전은 각자 시간, 오후는 함께 보내자."처럼 시간·공간 경계를 이번 주 약속 하나로 정해 보세요 — ' + aBr + '·' + bBr + ' 일지의 충을 채우는 첫걸음이에요.',
        '이럴 땐 "평일 저녁은 각자, 주말 저녁은 같이 보내자."처럼 규칙 하나를 정해 보세요 — ' + aKo + '·' + bKo + ' 생활 리듬을 맞추는 말이에요.'
      ],
      'give': [
        '이럴 땐 "오늘은 내가 먼저 물어볼게, 요즘 어떤 것 같아?"처럼 받는 쪽(' + taker + ')이 먼저 물어보는 말을 정해 보세요 — ' + aKo + '·' + bKo + ' 생 관계에서 베푸는 쪽(' + giver + ')의 소모를 줄이는 말이에요.',
        '이럴 땐 "챙겨 줘서 고마워, 다음엔 내가 먼저 해 볼게."처럼 고마움을 먼저 말해 보세요 — ' + giver + '가 먼저 베푸는 구조에서 기울지 않게 하는 문장이에요.'
      ],
      'turn': [
        '이럴 땐 "이번 주는 내가 정하고 다음 주는 네가 정하자."처럼 주도권을 번갈아 갖는 규칙을 이번 주에 하나 정해 보세요 — ' + aKo + '·' + bKo + ' 극 관계를 풀어 보는 말이에요.',
        '이럴 땐 "이번 건은 네가 먼저 말해 봐."처럼 순서를 넘겨주는 말을 한 번 해 보세요 — ' + aKo + '·' + bKo + ' 사이에서 주도권이 한쪽으로 쏠리지 않게 해요.'
      ],
      'space': [
        '이럴 땐 "이번 주말 하루는 각자 시간으로 남겨 두자."처럼 서로의 영역을 남기는 약속을 하나 정해 보세요 — ' + aKo + '·' + bKo + ' 가까운 사이일수록 필요한 말이에요.',
        '이럴 땐 "가까워도 각자 좋아하는 걸 하나씩은 그대로 두자."처럼 영역을 인정하는 말을 해 보세요 — ' + aBr + '·' + bBr + ' 관계에서 특히 도움이 돼요.'
      ],
      'thanks': [
        '이럴 땐 "이번 주에 네가 챙겨 준 것 중 하나가 이거였어, 고마워."처럼 고마움을 말로 확인해 보세요 — ' + elNames + ' 기운의 보완을 당연하게 여기지 않는 말이에요.',
        '이럴 땐 "내가 부족한 부분을 네가 채워 주는구나, 고마워."처럼 한 번씩 말해 보세요 — ' + aKo + '·' + bKo + ' 서로의 역할을 고르게 보는 문장이에요.'
      ],
      'outside': [
        '이럴 땐 "이번 결정은 다른 사람 의견도 하나 들어 보자."처럼 같은 기운이 겹칠 때 외부의 관점을 빌리는 말을 해 보세요 — ' + excessNames + ' 기운이 겹치는 두 사람에게 필요한 말이에요.',
        '이럴 땐 "우리끼리만 정하지 말고, 한 번은 밖에서 조언을 구해 보자."처럼 외부의 시선을 빌리는 말을 해 보세요.'
      ],
      'default': [
        '이럴 땐 "이번 주에 같이 해 볼 작은 약속 하나만 정해 보자."처럼 전략 하나를 골라 이번 주에 해 보세요 — ' + aKo + '·' + bKo + ' 구조에서 나온 제안이에요.',
        '이럴 땐 "이번 주에 하나만 시도해 보고 다음 주에 이야기하자."처럼 작은 실천을 정해 보세요 — ' + aKo + '·' + bKo + ' 관계 개선 전략을 하나로 좁히는 말이에요.'
      ]
    };
    put('strategy', stratBanks[scat] || stratBanks['default'], 'strat|' + scat);
    return c;
  }

  NH.SajuV27 = {
    VERSION: VERSION,
    sceneTip: sceneTipFn,
    compatScenes: compatScenesFn,
    relationChecks: relationChecksFn,
    guide: guideFn,
    layerLink: layerLinkFn,
    itemScenes: Object.keys(ITEM_SCENES),
    compatKeys: COMPAT_KEYS.slice(),
    _internal: {
      ITEM_SCENES: ITEM_SCENES, CHECK_TAIL: CHECK_TAIL,
      LINK_YEAR: LINK_YEAR, LINK_MONTH: LINK_MONTH, LINK_DAY: LINK_DAY, LINK_FIT: LINK_FIT,
      fillTpl: fillTpl, jEul: jEul, jEun: jEun, jI: jI, jWa: jWa, jRo: jRo
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
