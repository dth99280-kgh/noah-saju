/* NOAH SAJU — v2.6 3층 연결 · 생활 장면 엔진 (답변 품질 3차)
 * ------------------------------------------------------------------
 *   NOAH.SajuV26
 *     VERSION = '2.6.0'
 *     layerLink(analysis, layer)         대운→세운→월운→오늘을 잇는 1~2문장 3층 연결 문단
 *     fitLine(analysis, fit, ctx)        용신 부합도 문장 — 원국 값({top}·{low}·{use})이 문장마다 들어가 사람마다 달라짐
 *     theme(stemGod, branchGod, analysis, ctx)   시기 분위기 — 원국 값으로 갈라 쓴 문장
 *     flow(stemGod, branchGod, analysis, ctx)    십성 흐름 문장 — 갈래 + 원국 값 꼬리
 *     guide(analysis, rel, stemGod, branchGod, span, ctx)  할 일·피할 일에 시간대·장면(아침에·점심 전에·오후 업무 중에·주말에 …)을 붙임
 *     relationChecks(...)                점검 문장 — 관계별 갈래 + 장면(메신저·계약 확인 전에 …)
 *     dayLine(rel, flow, fit, analysis, ctx)     오늘의 한 줄 — 시간대·장면을 넣어 3~4문장 유지
 *     sceneTip(cat, label, f, base)      40항목 중 핵심 영역의 「오늘 해볼 것」에 구체적 장면 한 문장
 *
 * 원칙 (v2.4·v2.5와 같다)
 *   · 새 계산·새 점수·새 명리 규칙을 만들지 않는다. 이미 계산된 값(일간·월지·십성 세력·
 *     오행 세력·격국·억부용신·신강/신약·합충·대운·세운·월운·일진)만 골라 문장을 고른다.
 *   · 판정(verdict) 자체는 바꾸지 않는다 — 문장만 그 판정의 결에 맞게 다듬는다.
 *   · 사건 확정·겁주기·임의 확률 금지. 쉬운 문장에는 명리 전문 용어를 쓰지 않는다.
 *   · 생활 장면은 "~할 수 있어요 / ~해 보세요" 제안형으로만 쓴다.
 */
(function (global) {
  'use strict';

  var NH = global.NOAH || (global.NOAH = {});
  var VERSION = '2.6.0';

  /* ---------- 유틸 (v2.5와 같은 해시·고르기) ---------- */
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
  var GOD_GROUP = { 비견: '비겁', 겁재: '비겁', 식신: '식상', 상관: '식상', 편재: '재성', 정재: '재성', 편관: '관성', 정관: '관성', 편인: '인성', 정인: '인성' };
  function groupOf(g) { return GOD_GROUP[g] || null; }
  var GROUP_USE = { 비겁: '혼자 결정하는 자리', 인성: '배우고 정리하는 자리', 식상: '만들어 알리는 자리', 재성: '숫자로 따지는 자리', 관성: '책임을 지는 자리' };
  var GROUP_PLAIN = { 비겁: '내 힘으로 밀어붙이는', 인성: '배우고 정리하는', 식상: '만들어 내고 표현하는', 재성: '현실의 숫자를 다루는', 관성: '역할과 책임을 지는' };
  var GROUP_TEXT = { 비겁: '자기 힘', 식상: '표현·산출', 재성: '재물·현실', 관성: '책임·역할', 인성: '배움·보호' };
  var GROUP_ORDER = ['비겁', '식상', '재성', '관성', '인성'];
  var STRENGTH_WORD = { '신강': '센 편', '태강': '아주 센 편', '중화': '고른 편', '신약': '여린 편', '태약': '많이 여린 편' };

  function factsOf(analysis) {
    var V25 = NH.SajuV25;
    if (V25 && V25.facts) return V25.facts(analysis || {});
    return {};
  }
  /* 문장 틀의 원국 값 자리표시자를 채운다. */
  function fillTpl(tpl, f) {
    return String(tpl || '')
      .replace(/\{top\}/g, f.top || '강점')
      .replace(/\{topPct\}/g, pct(f.topRatio))
      .replace(/\{low\}/g, f.low || '약한 쪽')
      .replace(/\{lowPct\}/g, pct(f.lowRatio))
      .replace(/\{use\}/g, GROUP_USE[f.top] || '하던 일')
      .replace(/\{plain\}/g, GROUP_PLAIN[f.top] || '하던')
      .replace(/\{strength\}/g, STRENGTH_WORD[f.strength] || '고른 편')
      .replace(/\{yong\}/g, f.yongEl || '')
      .replace(/\{dayEl\}/g, f.dayEl || '');
  }

  /* ================================================================
   * 1) 용신 부합도 문장 — 문장마다 원국 값({top}·{topPct}·{low}·{use})이 들어가
   *    같은 판정이라도 사람마다 문장이 달라진다(v2.5는 판정별 4~7갈래라 5명이 겹쳤다).
   * ================================================================ */
  var FIT_PRO = {
    '부합': [
      '용신과 겹치는 기운입니다 — {top} {topPct} 쪽 강점을 꺼내 쓰기 좋은 구간입니다.',
      '내게 필요한 기운이 들어옵니다. {plain} 쪽이 {topPct}로 강한 사주라, 준비해 둔 일을 꺼내 움직여 볼 만합니다.',
      '용신 방향과 같은 오행이 들어옵니다 — 약한 {low}({lowPct}) 쪽은 접어 두고 {use}에서 시작해 보세요.',
      '필요한 기운이 제때 들어옵니다. 원국의 {top} {topPct} 쪽이 받쳐 주니, 미뤄 둔 결정을 이 구간에 내려도 좋습니다.',
      '용신이 받쳐 주는 구간입니다. {top} {topPct}의 장점을 살려 해 두고 싶던 일의 마무리에 힘을 주세요.',
      '흐름이 내게 맞아떨어지는 구간입니다 — 평소 {plain} 방식대로 미뤄 둔 일 하나를 꺼내 보세요.',
      '부족하던 기운이 채워지는 때입니다. 가장 약한 {low}({lowPct}) 쪽은 사람에게 맡기고, 잘하는 {top} 쪽에 힘을 모아 보세요.'
    ],
    '부분 부합': [
      '직접 용신은 아니지만 보조가 되는 기운입니다 — {top} {topPct} 쪽 강점에 작은 시도부터 붙여 보세요.',
      '곁에서 돕는 기운이 들어오는 구간입니다. {plain} 쪽이 {topPct}로 강한 사주라, 큰일보다 작은 시작이 잘 붙습니다.',
      '보조가 되는 기운이 함께 옵니다 — 약한 {low}({lowPct}) 쪽은 미뤄 두고 준비해 둔 것을 하나씩 꺼내 보기 좋은 때입니다.',
      '받쳐 주는 기운이 조금씩 붙는 구간입니다. {use}에서 무리하지 않고 한 가지씩 해 보세요.',
      '직접 밀어 주지는 않아도 돕는 기운이 옵니다 — {top} {topPct}의 강점을 그대로 이어 가기 좋습니다.'
    ],
    '혼재': [
      '용신과 기신이 함께 걸린 기운입니다 — {top} {topPct} 쪽은 살리고, 약한 {low}({lowPct}) 쪽은 미뤄 두세요.',
      '한쪽은 용신, 한쪽은 기신과 겹칩니다. {plain} 쪽이 {topPct}로 강한 사주라, 되는 일과 버거운 일을 나눠 보는 시기입니다.',
      '도움과 부담이 한꺼번에 들어오는 기운입니다. {use}에서 할 일과 미룰 일을 나눠 두면 흔들림이 줄어듭니다.',
      '되는 일과 버거운 일이 섞여 오는 구간입니다 — 원국의 {top} {topPct} 쪽을 기준으로 먼저 끝낼 것 하나를 정해 보세요.',
      '밀어 주는 기운과 당기는 기운이 함께 옵니다. 가장 약한 {low}({lowPct}) 쪽은 줄이고, 잘하는 {top} 쪽에 시간을 몰아 주세요.'
    ],
    '어긋남': [
      '기신과 겹치는 기운입니다 — {top} {topPct} 쪽 강점은 지키고, 새로 벌이기보다 정비·회복에 무게를 두는 편이 낫습니다.',
      '버거운 기운이 들어오는 구간입니다. {plain} 쪽이 {topPct}로 강한 사주라, 속도를 줄이고 하던 일을 다듬는 쪽이 안전합니다.',
      '힘이 새기 쉬운 오행이 들어옵니다 — 약한 {low}({lowPct}) 쪽은 사람에게 맡기고 지출과 약속을 먼저 정리해 두세요.',
      '기신이 들어오는 구간입니다. {use}에서 새 일을 벌이기보다 하던 일의 빈틈을 메우는 쪽이 낫습니다.',
      '속도를 올리기보다 내려놓을 일을 고르는 구간입니다 — {top} {topPct}의 강점만 남기고 무리한 확장은 다음으로 미루세요.',
      '흐름이 무겁게 느껴질 수 있는 구간입니다. {top} {topPct} 쪽 강점을 기준으로 잠·식사처럼 기본 리듬부터 지키면 버티기 쉽습니다.'
    ],
    '견제': [
      '구신이 걸린 기운입니다 — {top} {topPct} 쪽에 집중하고, 힘이 새는 지점을 먼저 막는 것이 좋습니다.',
      '안쪽에서 기운을 흘리는 구간입니다. 약한 {low}({lowPct}) 쪽을 줄이고 몸과 일정의 여유를 먼저 챙기세요.',
      '겉으로는 괜찮아 보여도 기력이 빠지기 쉬운 구간입니다 — {use}에서 무리한 확장보다 점검이 먼저입니다.',
      '조용히 기운이 빠져나가는 구간입니다. 하려던 일의 수를 줄이고 {top} {topPct} 쪽 하나만 남기세요.'
    ],
    '중립': [
      '세 관점의 용신·기신에 뚜렷이 걸리지 않는 기운입니다 — {plain} 쪽이 {topPct}로 강한 사주라, 원국의 기본 성향이 그대로 드러납니다.',
      '어느 쪽에도 크게 기울지 않는 구간입니다 — 강점 {top} {topPct} 쪽을 기준으로 평소의 방식과 습관이 그대로 결과로 이어집니다.',
      '특별히 밀거나 당기는 기운이 없는 구간입니다. 약한 {low}({lowPct}) 쪽은 욕심내지 말고 {use}에서 정한 순서가 가장 큰 변수가 됩니다.',
      '담백하게 지나가는 구간입니다 — {top} {topPct}의 강점을 유지하며 하던 일의 속도를 이어 가기 좋습니다.',
      '기운이 한쪽으로 치우치지 않는 때입니다. 지금 정해 둔 루틴과 {top} {topPct} 쪽 강점이 그대로 힘이 됩니다.'
    ]
  };
  var FIT_EASY = {
    '부합': [
      '내게 잘 맞는 기운이 오는 때예요 — {top} {topPct} 쪽 강점을 살려 미뤄 둔 일 하나를 꺼내 보세요.',
      '일이 한결 수월하게 풀리는 기운이 와요. {plain} 쪽이 {topPct}로 강한 사주라, 미뤄 둔 연락이나 정리 하나를 꺼내 보세요.',
      '힘이 실리는 때예요 — 약한 {low}({lowPct}) 쪽은 접어 두고 {use}에서 해 보고 싶던 일 하나를 꺼내 보세요.',
      '방향이 잘 맞는 기운이 들어와요. 원국의 {top} {topPct} 쪽 강점을 살려 작게 시작해도 결과가 남기 쉬운 때예요.',
      '흐름이 나를 도와주는 때예요 — 평소 {plain} 방식대로 해 두고 싶던 일 하나를 꺼내 보세요.',
      '손이 잘 붙는 때예요. {top} {topPct} 쪽 강점을 쓰는 작은 일 하나를 끝내 두면 다음 구간이 편해져요.',
      '필요한 기운이 들어오는 때예요 — 가장 약한 {low}({lowPct}) 쪽은 미뤄 두고 미뤄 둔 일 하나를 먼저 꺼내 보세요.'
    ],
    '부분 부합': [
      '직접 잘 맞는 기운은 아니지만 도움은 되는 때예요 — {top} {topPct} 쪽 강점에 작은 시도부터 붙여 보세요.',
      '곁에서 도와주는 기운이 와요. {plain} 쪽이 {topPct}로 강한 사주라, 큰일보다 작은 시작 하나를 붙이기 좋아요.',
      '조금씩 힘이 붙는 때예요 — 약한 {low}({lowPct}) 쪽은 미뤄 두고 준비해 둔 것을 하나씩 꺼내 보세요.',
      '받쳐 주는 기운이 조금씩 오는 때예요. {use}에서 해 오던 일을 그대로 이어 가 보세요.',
      '눈에 띄게 밀어 주지는 않아도 도움은 되는 때예요 — {top} {topPct} 쪽 강점으로 작은 정리부터 해 보세요.'
    ],
    '혼재': [
      '좋은 기운과 버거운 기운이 섞인 때예요 — {top} {topPct} 쪽은 살리고 약한 {low}({lowPct}) 쪽은 미뤄 두세요.',
      '되는 일과 버거운 일이 함께 와요. {plain} 쪽이 {topPct}로 강한 사주라, 새로 벌일 것과 미룰 것을 먼저 나눠 두세요.',
      '밀고 나갈 힘과 쉬어 갈 힘이 같이 들어요. {use}에서 오전에는 벌이고 저녁에는 정리해 보세요.',
      '좋은 일과 버거운 일이 번갈아 올 수 있어요 — 원국의 {top} {topPct} 쪽을 기준으로 먼저 끝낼 것 하나만 정해 두세요.',
      '되는 쪽과 막히는 쪽이 함께 오는 때예요. 약한 {low}({lowPct}) 쪽은 접어 두고 할 일의 순서를 정해 두면 편해요.'
    ],
    '어긋남': [
      '내게 버거운 기운이 오는 때예요 — {top} {topPct} 쪽 강점은 지키고, 새로 벌이기보다 정리와 회복에 힘을 쓰세요.',
      '속도를 줄이는 게 이로운 때예요. {plain} 쪽이 {topPct}로 강한 사주라, 하던 일을 다듬고 잠·식사 시간부터 되돌려 보세요.',
      '기운이 무겁게 느껴질 수 있어요 — 약한 {low}({lowPct}) 쪽은 사람에게 맡기고, 큰 결정은 미루고 여유를 먼저 챙기세요.',
      '서두르면 지치기 쉬운 때예요. {use}에서 하나만 남기고 나머지는 다음으로 넘겨 보세요.',
      '버거움이 크면 멈추는 것도 방법이에요 — {top} {topPct} 쪽 강점만 남기고 잠·밥·이동 시간부터 원래대로 되돌리세요.',
      '흐름이 무겁게 느껴질 수 있어요. {use}에서 하던 일의 빈틈을 메우는 데 시간을 쓰세요.',
      '무리한 확장은 오히려 부담이 돼요 — 가장 약한 {low}({lowPct}) 쪽은 욕심내지 말고 오늘 할 일의 수를 줄이고 정리부터 해 보세요.',
      '내게 버거운 기운이 오는 때예요. 약한 {low}({lowPct}) 쪽은 접어 두고 {top} {topPct} 쪽 강점으로 하던 일만 다듬으세요.'
    ],
    '견제': [
      '힘이 새는 지점이 있는 때예요 — {top} {topPct} 쪽 강점에 집중하고 먼저 새는 곳을 막으세요.',
      '겉은 괜찮아도 기력이 빠지기 쉬운 때예요. 약한 {low}({lowPct}) 쪽은 줄이고 지출과 약속을 한 번 점검해 보세요.',
      '조용히 빠져나가는 기운이 있어요 — {use}에서 하려던 일의 수를 줄이고 {top} 쪽 하나만 남기세요.',
      '에너지가 스며 나가기 쉬운 때예요. {top} {topPct} 쪽 강점을 기준으로 몸과 일정의 빈틈부터 챙겨 보세요.',
      '힘이 새는 지점이 있는 때예요 — 약한 {low}({lowPct}) 쪽보다 잘하는 {top} 쪽에 집중하세요.'
    ],
    '중립': [
      '특별히 밀거나 당기는 기운이 없는 때예요 — {plain} 쪽이 {topPct}로 강한 사주라, 평소 방식이 그대로 나와요.',
      '어느 쪽으로도 기울지 않는 때예요 — 강점 {top} {topPct} 쪽을 기준으로 스스로 정한 순서와 습관이 결과를 만듭니다.',
      '담백하게 흘러가는 때예요. 약한 {low}({lowPct}) 쪽은 욕심내지 말고 {use}에서 하던 일을 같은 속도로 이어 가기 좋아요.',
      '기운이 한쪽으로 치우치지 않아요 — {top} {topPct} 쪽 강점을 살린 평소의 루틴이 그대로 도움이 돼요.',
      '크게 밀거나 당기지 않는 때예요. {use}에서 정해 둔 순서대로 움직이기 좋아요.',
      '특별히 밀거나 당기는 기운이 없는 때예요 — 평소 {plain} 방식이 그대로 나와요.'
    ]
  };
  function fitLineFn(analysis, fit, ctx) {
    var V25 = NH.SajuV25;
    var f = factsOf(analysis);
    if (!f.top) {
      if (V25 && V25.fitLine) return V25.fitLine(analysis, fit, ctx || {});
      return { line: '', easyLine: '' };
    }
    var v = (fit && fit.verdict) || '중립';
    var salt = ((ctx && ctx.salt) || (f.dayKo + f.monthKo)) + '|' + v + '|' + ((ctx && ctx.key) || '');
    var order = (ctx && ctx.order) || 0;
    var pro = fillTpl(pickRot(FIT_PRO[v] || FIT_PRO['중립'], salt, order), f);
    var fam = (v === '부합' || v === '부분 부합') ? 'plus' : (v === '어긋남' || v === '견제') ? 'minus' : 'mid';
    var tailSrc = (V25 && V25._internal && V25._internal.FIT_TAIL) ? V25._internal.FIT_TAIL[fam] : [];
    var tailBank = tailSrc.map(function (t) { return fillTpl(t, f); });
    var tail = pickRot(tailBank, salt + '|tail', order);
    var easy = fillTpl(pickRot(FIT_EASY[v] || FIT_EASY['중립'], salt, order), f);
    return { line: pro + (tail ? ' ' + tail : ''), easyLine: easy };
  }

  /* ================================================================
   * 2) 시기 분위기 — 첫 문장(원국 기준 어구 + 핵심) 뒤의 문장도 원국 값으로 갈라 쓴다
   * ================================================================ */
  var THEME = {
    비견: { title: '자립과 경쟁', core: '내 힘으로 세우는 시기로 봅니다', bank: [
      '힘은 세지만 같은 기운끼리 부딪히기 쉬워, 협업보다 역할 분담이 관건입니다 — {top} {topPct} 쪽 강점을 앞세워 맡을 일부터 가르면 편합니다.',
      '원국에서 {top} {topPct} 쪽이 두터운 사주라, 내 힘으로 세우되 역할 경계를 먼저 정해 두면 수월합니다.',
      '가장 약한 {low}({lowPct}) 쪽은 욕심내지 말고, {use}에서 내 몫을 분명히 해 두는 편이 좋습니다.'
    ] },
    겁재: { title: '경쟁과 분배', core: '판이 커지고 사람이 몰리는 시기로 봅니다', bank: [
      '몫과 비용을 처음에 정하지 않으면 뒤에서 문제가 됩니다 — {top} {topPct} 쪽 강점을 살리되 함께 쓰는 돈은 먼저 적어 두세요.',
      '원국에서 {top} {topPct} 쪽이 강한 사주라, 사람이 몰릴수록 역할과 몫을 글로 남기는 편이 안전합니다.',
      '가장 약한 {low}({lowPct}) 쪽은 비우고, {use}에서 정한 기준으로 몫을 나누면 수월합니다.'
    ] },
    식신: { title: '표현과 생산', core: '꾸준히 만들어 내는 힘이 붙는 시기로 봅니다', bank: [
      '크게 벌이기보다 하나를 오래 이어 갈 때 성과가 남습니다 — {top} {topPct} 쪽 강점을 오래 붙일 일 하나에 써 보세요.',
      '원국에서 {top} {topPct} 쪽이 두터우니, 만들어 내는 힘을 한 가지에 모아 오래 이어 가기 좋습니다.',
      '가장 약한 {low}({lowPct}) 쪽은 서두르지 말고, {use}에서 하나를 끝낸 뒤 다음으로 넘어가세요.'
    ] },
    상관: { title: '재능의 확장과 마찰', core: '재능이 밖으로 드러나는 시기로 봅니다', bank: [
      '기존 규칙과 부딪히기 쉬워 말과 절차를 한 번 더 다듬어야 합니다 — {top} {topPct} 쪽 강점은 드러내되 말투는 한 박자 늦추세요.',
      '원국에서 {top} {topPct} 쪽이 강한 사주라, 재능을 밖으로 꺼내되 절차와 말투를 한 번 더 확인하는 편이 좋습니다.',
      '가장 약한 {low}({lowPct}) 쪽은 줄이고, {use}에서 기준을 정해 놓은 뒤 드러내 보세요.'
    ] },
    편재: { title: '기회와 확장', core: '판을 넓히고 새로운 돈의 흐름을 만지는 시기로 봅니다', bank: [
      '벌이는 힘에 비해 관리가 약해지기 쉽습니다 — {top} {topPct} 쪽 강점이 있어도 지출 구조는 따로 적어 두세요.',
      '원국에서 {top} {topPct} 쪽이 두터운 사주라, 판을 넓히되 들어오고 나가는 돈을 함께 적으면 수월합니다.',
      '가장 약한 {low}({lowPct}) 쪽은 줄이고, {use}에서 정한 범위 안에서 기회를 넓혀 보세요.'
    ] },
    정재: { title: '관리와 축적', core: '현실 기반을 다지는 시기로 봅니다', bank: [
      '빠른 확장보다 지출 구조와 습관을 정리할 때 남는 것이 큽니다 — {top} {topPct} 쪽 강점을 살려 고정 지출부터 적어 보세요.',
      '원국에서 {top} {topPct} 쪽이 강한 사주라, 들어오는 돈과 나가는 돈을 나눠 적으면 축적이 쉬워집니다.',
      '가장 약한 {low}({lowPct}) 쪽은 새로 만들지 말고, {use}에서 정한 순서대로 쌓아 가세요.'
    ] },
    편관: { title: '압박과 돌파', core: '책임과 압박이 커지는 시기로 봅니다', bank: [
      '버티는 힘은 붙지만 몸과 일정의 여유를 함께 챙겨야 합니다 — {top} {topPct} 쪽 강점을 쓰되 잠·식사 시간부터 지켜 보세요.',
      '원국에서 {top} {topPct} 쪽이 두터운 사주라, 책임이 커질수록 일정의 여유를 먼저 적어 두는 편이 좋습니다.',
      '가장 약한 {low}({lowPct}) 쪽은 사람에게 맡기고, {use}에서 맡은 일 하나에 집중해 보세요.'
    ] },
    정관: { title: '질서와 책임', core: '자리와 역할이 정해지는 시기로 봅니다', bank: [
      '규칙을 지키는 쪽이 유리하지만, 맞지 않는 자리를 억지로 지키면 소모가 큽니다 — {top} {topPct} 쪽 강점을 살릴 자리인지 먼저 확인하세요.',
      '원국에서 {top} {topPct} 쪽이 강한 사주라, 맡는 역할이 {use} 쪽과 맞는지 먼저 살피면 수월합니다.',
      '가장 약한 {low}({lowPct}) 쪽은 기준으로 묶어 두고, {use}에서 한 번 더 확인한 뒤 맡으세요.'
    ] },
    편인: { title: '탐구와 재편', core: '관점이 바뀌고 관심사가 옮겨 가는 시기로 봅니다', bank: [
      '배움은 늘지만 결정을 미루기 쉽습니다 — {top} {topPct} 쪽 강점을 살려 정할 시간을 정해 두고 결정하세요.',
      '원국에서 {top} {topPct} 쪽이 두터운 사주라, 관심이 옮겨 갈수록 마감을 먼저 적어 두는 편이 좋습니다.',
      '가장 약한 {low}({lowPct}) 쪽은 미뤄 두고, {use}에서 하나를 골라 끝까지 해 보세요.'
    ] },
    정인: { title: '학습과 보호', core: '기반을 채우고 정리하는 시기로 봅니다', bank: [
      '안정은 좋지만 익숙한 것에 머물면 변화의 때를 놓칠 수 있습니다 — {top} {topPct} 쪽 강점을 새 일에 한 번 붙여 보세요.',
      '원국에서 {top} {topPct} 쪽이 강한 사주라, 배우고 정리한 것을 꺼내 쓸 자리부터 정하면 수월합니다.',
      '가장 약한 {low}({lowPct}) 쪽은 사람에게 맡기고, {use}에서 배운 것을 하나 실제로 써 보세요.'
    ] },
    _default: { title: '기본 흐름', core: '운의 간지가 원국의 성향을 그대로 드러내는 시기로 봅니다', bank: [
      '운의 간지가 원국의 성향을 그대로 드러내는 시기입니다 — {top} {topPct} 쪽 강점을 기준으로 보세요.',
      '원국의 {top} {topPct} 쪽 강점이 그대로 드러나는 시기라, 평소 방식대로 움직이면 편합니다.',
      '가장 약한 {low}({lowPct}) 쪽은 줄이고, {use}에서 정한 순서를 이어 가세요.'
    ] }
  };
  function themeFn(stemGod, branchGod, analysis, ctx) {
    var a = THEME[stemGod] || THEME[branchGod] || THEME._default;
    var f = factsOf(analysis || {});
    var c = ctx || {};
    var salt = (f.dayKo + f.monthKo) + '|theme|' + (a.title || '') + '|' + (c.key || '');
    var order = c.order || 0;
    var V25 = NH.SajuV25;
    var pfx = '', tie = '';
    if (analysis && V25) {
      try { if (V25.themePrefix) pfx = V25.themePrefix(analysis, c) || ''; } catch (e) { pfx = ''; }
      try { if (V25.themeExtra) tie = V25.themeExtra(analysis, { title: a.title }, c) || ''; } catch (e) { tie = ''; }
    }
    var coreBank = a.bank;
    if (tie && tie.indexOf('가장 약한') >= 0) {
      /* 꼬리 문장과 '가장 약한 …' 표현이 겹치면 다음 갈래로 바꿔 같은 말이 반복되지 않게 한다. */
      var alt = a.bank.filter(function (t) { return t.indexOf('가장 약한') < 0; });
      if (alt.length) coreBank = alt;
    }
    var core2 = f.top ? fillTpl(pickRot(coreBank, salt, order), f) : a.bank[0].replace(/\{[^}]+\}/g, '');
    var g1 = groupOf(stemGod), g2 = groupOf(branchGod);
    var extra = '';
    if (g1 && g2 && f.top) {
      var eb;
      if (g1 !== g2) {
        eb = [
          '천간은 ' + GROUP_PLAIN[g1] + ' 쪽, 지지는 ' + GROUP_PLAIN[g2] + ' 쪽이라 두 방향을 함께 보는데, 약한 {low}({lowPct}) 쪽은 욕심내지 말고 하나만 먼저 잡으면 수월합니다.',
          GROUP_PLAIN[g1] + ' 기운(천간)과 ' + GROUP_PLAIN[g2] + ' 기운(지지)이 함께 오니, 원국의 힘이 {strength}인 만큼 한 번에 한 방향씩만 움직여 보세요.',
          '천간의 ' + GROUP_PLAIN[g1] + ' 쪽과 지지의 ' + GROUP_PLAIN[g2] + ' 쪽이 겹치는 시기라, {topPct}로 강한 {top} 쪽 강점을 두 방향에 나눠 쓰면 편합니다.'
        ];
      } else {
        eb = [
          '천간과 지지가 모두 ' + g1 + '이라 그 성향이 진하게 드러나는데, 원국의 힘이 {strength}인 만큼 한 가지 일에 집중하면 수월합니다.',
          g1 + ' 기운이 천간과 지지에 나란히 서서 성향이 또렷해집니다 — 약한 {low}({lowPct}) 쪽은 사람에게 맡겨 보세요.',
          '천간·지지가 같은 ' + g1 + ' 기운이라, {top} {topPct} 쪽 강점에 힘을 실을수록 효과가 진해집니다.'
        ];
      }
      extra = fillTpl(pickRot(eb, salt + '|x', order), f);
    } else if (g1 && g2) {
      extra = (g1 !== g2)
        ? '천간은 ' + GROUP_PLAIN[g1] + ' 쪽, 지지는 ' + GROUP_PLAIN[g2] + ' 쪽이라 두 방향을 함께 봅니다.'
        : '천간과 지지가 모두 ' + g1 + '이라 그 성향이 진하게 드러납니다.';
    }
    var parts = [];
    parts.push((pfx ? pfx + a.core : a.core) + '.');
    parts.push(core2);
    if (extra) parts.push(extra);
    if (tie) parts.push(tie);
    return { title: a.title, text: parts.join(' '), stemGod: stemGod, branchGod: branchGod };
  }

  /* ================================================================
   * 3) 십성 흐름 문장 — 갈래 + 원국 값 꼬리 (한 문장 안에 넣어 사람마다 달라짐)
   * ================================================================ */
  var FLOW_TAIL = [
    ' — 원국의 {top} {topPct} 쪽을 축으로 풀면 수월합니다.',
    ' — 원국의 {top} {topPct} 쪽 강점이 통하는 방식으로 움직여 보세요.',
    ' — 가장 약한 {low}({lowPct}) 쪽은 사람에게 맡기고 강한 {top} 쪽에 힘을 모으세요.',
    ' — {use}에서의 강점을 앞세우면 수월합니다.',
    ' — 원국의 힘이 {strength}이라, 정한 순서대로 가면 편합니다.'
  ];
  function flowFn(stemGod, branchGod, analysis, ctx) {
    var g1 = groupOf(stemGod), g2 = groupOf(branchGod);
    if (!g1 || !g2) return '';
    var f = factsOf(analysis || {});
    var c = ctx || {};
    var salt = (f.dayKo + f.monthKo) + '|flow|' + g1 + '|' + g2 + '|' + (c.key || '');
    var order = c.order || 0;
    var i1 = GROUP_ORDER.indexOf(g1), i2 = GROUP_ORDER.indexOf(g2);
    var bank;
    if (g1 === g2) {
      bank = [
        '같은 기운이 겹쳐 ' + GROUP_TEXT[g1] + ' 쪽이 진하게 드러나는 흐름',
        GROUP_TEXT[g1] + ' 기운이 두 번 겹쳐 한 방향으로 진하게 드러나는 흐름',
        GROUP_TEXT[g1] + ' 쪽 기운이 천간과 지지에 나란히 서서 힘이 실리는 흐름',
        GROUP_TEXT[g1] + ' 기운이 겹쳐, 한 가지 일에 몰아 쓰기 좋은 흐름'
      ];
    } else if ((i1 + 1) % 5 === i2) {
      bank = [
        GROUP_TEXT[g1] + jI(GROUP_TEXT[g1]) + ' ' + GROUP_TEXT[g2] + jRo(GROUP_TEXT[g2]) + ' 이어지는 순한 흐름',
        GROUP_TEXT[g1] + '에서 ' + GROUP_TEXT[g2] + jRo(GROUP_TEXT[g2]) + ' 자연스럽게 넘어가는 흐름',
        GROUP_TEXT[g1] + ' 기운이 ' + GROUP_TEXT[g2] + jRo(GROUP_TEXT[g2]) + ' 이어져 힘이 한 방향으로 흐르는 흐름'
      ];
    } else if ((i2 + 1) % 5 === i1) {
      bank = [
        GROUP_TEXT[g2] + '에서 ' + GROUP_TEXT[g1] + jRo(GROUP_TEXT[g1]) + ' 거슬러 오르는 흐름 — 에너지가 분산되기 쉬움',
        GROUP_TEXT[g1] + ' 쪽 기운이 ' + GROUP_TEXT[g2] + ' 쪽으로 거슬러 올라 힘이 나뉘기 쉬운 흐름',
        GROUP_TEXT[g2] + ' 기운 위에 ' + GROUP_TEXT[g1] + jI(GROUP_TEXT[g1]) + ' 얹혀 방향이 살짝 엇갈리는 흐름'
      ];
    } else {
      bank = [
        GROUP_TEXT[g1] + jWa(GROUP_TEXT[g1]) + ' ' + GROUP_TEXT[g2] + jI(GROUP_TEXT[g2]) + ' 맞서는 흐름 — 우선순위를 정해야 함',
        GROUP_TEXT[g1] + jWa(GROUP_TEXT[g1]) + ' ' + GROUP_TEXT[g2] + jI(GROUP_TEXT[g2]) + ' 서로 맞서는 흐름 — 하나를 먼저 정해야 함',
        GROUP_TEXT[g1] + ' 쪽과 ' + GROUP_TEXT[g2] + ' 쪽이 팽팽히 맞서는 흐름 — 순서를 정하면 풀림'
      ];
    }
    var base = pickRot(bank, salt, order);
    if (!f.top) return base;
    var tailBank = FLOW_TAIL.map(function (t) { return fillTpl(t, f); });
    return base + pickRot(tailBank, salt + '|t', order);
  }

  /* ================================================================
   * 4) 할 일 · 피할 일 — 시간대·장면을 앞에 붙인다 (월운·세운·오늘)
   * ================================================================ */
  var DO_SCENES = ['아침에', '점심 전에', '오후 업무 중에', '퇴근길에', '저녁 정리할 때', '주말에', '월요일 아침에', '잠깐 쉬는 시간에'];
  var AVOID_SCENES = ['서두를 때', '오후에', '주말에', '퇴근 무렵에', '아침에', '점심 전에', '저녁에', '여럿이 모였을 때'];
  function endsGi(s) { return /기$/.test(String(s || '').trim()); }
  function alreadyScene(s) { return /^(아침|점심|오전|오후|저녁|퇴근|출근|주말|잠들|자기 전|월요일|먼저|하루|오늘|매일|그날|처음)/.test(String(s || '').trim()); }

  /* 점검 문장 은행 — 관계(충·합·형·파해·겹침)마다 갈래 + 장면(메신저·계약 확인 전에 …) */
  var REL_CHECK = {
    chung: [
      '흐름이 끊기는 지점 — 점심 전에 확정된 일정부터 한 번 더 확인하기',
      '일정이 바뀌기 쉬운 구간 — 메신저로 바뀐 시간이 오면 글로 남겨 두기',
      '변동이 오는 지점 — 오후 업무 중에 약속 시간을 한 번 더 확인하기',
      '속도가 들쭉날쭉해지기 쉬운 때 — 아침에 그날 순서를 먼저 적어 두기',
      '예정이 틀어지기 쉬운 구간 — 퇴근 전에 여유 시간을 남겨 두기',
      '약속이 흔들리기 쉬운 지점 — 저녁에 다음 날 일정을 한 번 확인하기'
    ],
    hap: [
      '사람·일이 묶이는 지점 — 점심 전에 조건을 분명히 해 두기',
      '일이 묶이기 쉬운 구간 — 아침에 역할과 조건 먼저 정하기',
      '약속이 묶이는 구간 — 오전에 조건과 기한을 적어 두기',
      '인연이 이어지는 지점 — 저녁에 고마움을 말로 전하기',
      '함께 가는 일이 늘 때 — 주말에 역할을 나눠 두기',
      '사람을 통해 일이 풀리는 지점 — 점심 시간에 연락 한 번 보내기'
    ],
    hyeong: [
      '말과 서류의 마찰 — 계약서·서류 문구를 한 번 더 읽기',
      '서류·절차를 점검하는 구간 — 메신저로 약속한 말은 기록으로 남기기',
      '절차가 꼬이기 쉬운 구간 — 오전에 순서대로 다시 확인하기',
      '말투가 날카로워지기 쉬운 때 — 답장 보내기 전에 한 박자 두고 말하기',
      '규칙이 걸림돌이 되는 지점 — 점심 전에 이유를 확인하고 맞추기',
      '서류가 꼬이기 쉬운 때 — 서명하기 전에 조항 하나만 다시 읽기'
    ],
    none: [
      '원국과 크게 부딪히지 않는 담백한 흐름 — 아침에 하던 루틴 그대로 시작하기',
      '부딪힘이 적은 구간 — 점심 전에 오늘 할 일 셋만 적어 두기',
      '잔잔한 흐름 — 저녁 정리할 때 하던 일의 속도를 확인하기',
      '큰 파도 없는 구간 — 주말에 다음 주 계획을 한 장으로 정리하기',
      '마찰이 적은 때 — 아침에 기본 루틴부터 지키기'
    ],
    etc: [
      '원국과 얽히는 구간 — 메신저·계약 확인 전에 조건과 순서를 한 번 더 확인하기',
      '관계가 얽히는 구간 — 저녁에 서두르지 말고 확인하기'
    ]
  };
  var CHECK = {
    dayChung: [
      '생활 리듬과 가까운 관계가 흔들리기 쉬운 구간 — 잠들기 전에 수면·식사 시간을 평소대로 맞춰 두기',
      '가까운 사이의 리듬이 바뀌기 쉬운 구간 — 저녁 식사 자리에서 일정표를 먼저 맞춰 보기',
      '가까운 사람과 부딪히기 쉬운 때 — 답장 보내기 전에 말투를 한 번 더 다듬기',
      '생활 환경이 바뀌기 쉬운 구간 — 아침에 잠·밥 시간부터 지키기'
    ],
    monthChung: [
      '일과 역할의 기준이 바뀌기 쉬운 구간 — 점심 전에 직함보다 실제로 하는 일을 확인하기',
      '조직 안의 역할이 바뀌기 쉬운 구간 — 오전에 맡은 일의 범위를 글로 확인하기',
      '일자리 조건이 흔들리기 쉬운 때 — 계약서를 다시 읽고 조건을 확인하기',
      '업무 환경이 바뀌기 쉬운 구간 — 메신저로 바뀐 일정을 문서로 남기기'
    ],
    hyeong: [
      '서류·계약·말실수를 줄이는 점검 — 서명하기 전에 구두 약속은 기록으로 남기기',
      '절차와 말투를 한 번 더 다듬는 구간 — 계약 문구를 다시 읽기',
      '규칙을 확인하는 구간 — 점심 전에 서류를 읽고 서명하기',
      '말이 앞서기 쉬운 때 — 답장 보내기 전에 한 번 더 읽고 전하기'
    ],
    paehae: [
      '약속이 어긋나기 쉬운 구간 — 메신저로 받은 조건과 일정을 한 번 더 확인하기',
      '작은 오해가 쌓이기 쉬운 구간 — 애매한 부탁은 글로 남기기',
      '날짜가 틀어지기 쉬운 때 — 아침에 약속 시간을 다시 확인하기',
      '조건이 바뀌기 쉬운 구간 — 메신저로 구두 약속을 글로 남기기'
    ],
    multi: [
      '변동이 겹치는 구간 — 이사·계약·큰 지출은 결정 전에 하루 이상 두고 보기',
      '바뀌는 일이 겹치는 구간 — 큰 지출은 결제 버튼 누르기 전에 하루 뒤에 다시 보기',
      '여러 일이 한꺼번에 바뀌는 때 — 큰 결정은 미루고 저녁에 기록부터 남기기'
    ],
    fitGood: [
      '용신과 겹치는 구간 — 아침에 미뤄 둔 학습·정리·지원을 실제 일정에 넣어 보기',
      '내게 맞는 기운이 드는 구간 — 점심 전에 미뤄 둔 일 하나를 이번 안에 끝내기',
      '힘이 실리는 구간 — 오전에 시작해 두고 싶던 일을 일정에 넣기',
      '잘 맞는 기운이 도는 때 — 주말에 준비해 둔 일을 꺼내 움직이기'
    ],
    fitBad: [
      '기신과 겹치는 구간 — 저녁 정리할 때 회복·정비에 쓸 시간을 먼저 배정하기',
      '버거운 기운이 드는 구간 — 저녁에 지출과 약속을 줄이고 잠·식사 시간부터 지키기',
      '힘이 새기 쉬운 구간 — 점심 전에 할 일의 수를 줄이고 정리부터 하기',
      '속도를 줄이는 게 좋은 구간 — 주말에 미뤄 둔 정리에 시간 쓰기'
    ],
    fitMix: [
      '용신과 기신이 섞인 구간 — 아침에 벌이는 일과 지키는 일을 나눠 적기',
      '되는 일과 버거운 일이 섞임 — 점심 전에 먼저 끝낼 것 하나만 고르기',
      '도움과 부담이 함께 오는 때 — 저녁에 할 일과 미룰 일을 나눠 두기',
      '좋고 나쁨이 섞인 구간 — 아침에 순서를 정해 둔 대로 진행하기'
    ]
  };
  var GROUP_CHECK = {
    비겁: ['주말에 공동 비용과 경쟁 관계를 숫자로 정리하기', '점심 전에 함께 쓰는 돈의 몫을 먼저 적어 두기', '오전에 역할이 겹치는 일은 나눠 맡기', '아침에 비교보다 내 속도에 맞춘 계획 세우기'],
    식상: ['오후 업무 중에 만들고 있는 것 하나 끝내 남기기', '저녁 정리할 때 벌인 일의 수를 세어 보고 둘만 남기기', '아침에 아이디어 하나를 글로 남기기', '점심 전에 하고 싶은 말은 세 줄로 정리하기'],
    재성: ['월요일 아침에 현금 흐름표를 한 번 확인하기', '주말에 고정 지출 항목을 세 줄로 줄여 적기', '저녁 정리할 때 씀씀이를 한 달에 한 번 숫자로 정리하기', '주말에 결제 내역을 한 번 확인하기'],
    관성: ['오전에 책임 범위를 넘겨받지 않도록 경계를 정하기', '아침에 약속한 마감을 달력에 먼저 적기', '점심 전에 맡은 일의 조건을 확인하고 시작하기', '월요일 아침에 해야 할 일의 우선순위를 셋으로 줄이기'],
    인성: ['아침에 배움에 쓸 고정 시간을 확보하기', '주말에 모아 둔 자료를 한 장으로 정리하기', '저녁 정리할 때 배운 것 하나를 실제로 써 볼 자리 찾기', '점심 전에 읽어 둔 자료 하나를 요약해 보기']
  };
  var HAP2_CHECK = [
    '여러 기운이 한 방향으로 묶이는 구간 — 아침에 한 가지 목표만 적어 두기',
    '사람과 일이 같은 방향으로 모이는 구간 — 주말에 한 가지부터 차례로 계획하기',
    '기운이 겹쳐 힘이 모이는 때 — 점심 전에 우선순위 하나만 남기기'
  ];
  var NONE_CHECK = [
    '운의 간지가 원국과 크게 얽히지 않는 구간 — 아침에 기본 루틴부터 지키기',
    '부딪힘이 적은 구간 — 점심 전에 하던 루틴을 그대로 적어 두기',
    '잔잔한 흐름 — 저녁 정리할 때 일정과 습관을 정돈하기'
  ];
  var YEAR_QUIET = [
    '크게 부딪히는 관계가 적은 해 — 아침에 미뤄 둔 일 하나를 조용히 꺼내 보기',
    '올해는 원국과 부딪힘이 적어 — 점심 전에 해 두고 싶던 일을 차례로 적어 보기',
    '큰 변동이 적은 해 — 주말에 꾸준히 해 온 일의 다음 단계를 정리해 보기'
  ];

  function guideChecksFn(rel, span, salt, order) {
    var out = [];
    if (!rel) return out;
    if (rel.chung.length) out.push(pickRot(REL_CHECK.chung, salt + 'gc', order));
    if (rel.hap.length) out.push(pickRot(REL_CHECK.hap, salt + 'gh', order));
    if (rel.hyeong.length) out.push(pickRot(REL_CHECK.hyeong, salt + 'gy', order));
    if (!rel.hasAny) out.push(pickRot(REL_CHECK.none, salt + 'gn', order));
    if (!out.length) out.push(pickRot(REL_CHECK.etc, salt + 'ge', order));
    return uniq(out).slice(0, span === 'day' ? 1 : 2);
  }

  function guideFn(analysis, rel, stemGod, branchGod, span, ctx) {
    var V25 = NH.SajuV25;
    var f = factsOf(analysis);
    var c = ctx || {};
    var salt = ((c.salt) || (f.dayKo + f.monthKo)) + '|' + (c.key || '');
    var order = c.order || 0;
    var base = (V25 && V25.guide) ? V25.guide(analysis, rel, stemGod, branchGod, span, c) : { do: [], avoid: [], checks: [] };
    var out = {
      do: (base.do || []).slice(),
      avoid: (base.avoid || []).slice(),
      checks: guideChecksFn(rel, span, salt, order)
    };
    if (out.do.length && !alreadyScene(out.do[0])) {
      out.do[0] = pickRot(DO_SCENES, salt + '|sdo', order) + ' ' + out.do[0];
    }
    if (out.avoid.length && endsGi(out.avoid[0]) && !alreadyScene(out.avoid[0])) {
      out.avoid[0] = pickRot(AVOID_SCENES, salt + '|sav', order) + ' ' + out.avoid[0];
    }
    /* 나머지 항목에도 시간대·장면을 붙여 월운·세운·오늘 조언이 구체적으로 읽히게 한다.
     * (인덱스 1은 용신 오행 습관 항목이라 이미 사람마다 문장이 달라 그대로 둔다.) */
    for (var di = 1; di < out.do.length; di++) {
      if (di === 1) continue;
      if (out.do[di] && !alreadyScene(out.do[di])) {
        out.do[di] = pickRot(DO_SCENES, salt + '|sdo' + di, order + di) + ' ' + out.do[di];
      }
    }
    for (var ai = 1; ai < out.avoid.length; ai++) {
      if (out.avoid[ai] && endsGi(out.avoid[ai]) && !alreadyScene(out.avoid[ai])) {
        out.avoid[ai] = pickRot(AVOID_SCENES, salt + '|sav' + ai, order + ai) + ' ' + out.avoid[ai];
      }
    }
    return out;
  }

  function checksFn(analysis, rel, fit, theme, span, ctx) {
    var f = factsOf(analysis);
    var c = ctx || {};
    var salt = ((c.salt) || (f.dayKo + f.monthKo)) + '|' + (c.key || '');
    var order = c.order || 0;
    var out = [];
    var day = null, month = null;
    (analysis && analysis.pillars || []).forEach(function (p) { if (p.pos === '일') day = p; if (p.pos === '월') month = p; });
    if (rel) {
      if (day && rel.chung.some(function (x) { return x.with.indexOf('일주') === 0; })) out.push(pickRot(CHECK.dayChung, salt + 'd', order));
      if (month && rel.chung.some(function (x) { return x.with.indexOf('월주') === 0; })) out.push(pickRot(CHECK.monthChung, salt + 'm', order));
      if (rel.hyeong.length) out.push(pickRot(CHECK.hyeong, salt + 'h', order));
      if (rel.pa.length || rel.hae.length) out.push(pickRot(CHECK.paehae, salt + 'p', order));
      if (rel.chung.length + rel.hyeong.length >= 2) out.push(pickRot(CHECK.multi, salt + 'x', order));
      if (fit && fit.verdict === '부합') out.push(pickRot(CHECK.fitGood, salt + 'fg', order));
      else if (fit && fit.verdict === '어긋남') out.push(pickRot(CHECK.fitBad, salt + 'fb', order));
      else if (fit && fit.verdict === '혼재') out.push(pickRot(CHECK.fitMix, salt + 'fm', order));
    }
    var g = groupOf((theme && theme.stemGod) || '');
    if (g && GROUP_CHECK[g]) out.push(pickRot(GROUP_CHECK[g], salt + '|' + g, order));
    if (rel && rel.hap.length >= 2) out.push(pickRot(HAP2_CHECK, salt + 'h2', order));
    if (rel && !rel.hasAny) out.push(pickRot(NONE_CHECK, salt + 'n0', order));
    if (rel && span === 'year' && rel.chung.length === 0 && rel.hyeong.length === 0 && rel.pa.length === 0) {
      out.push(pickRot(YEAR_QUIET, salt + 'yq', order));
    }
    var res = uniq(out).slice(0, 4);
    if (res.length) return res;
    if (V25 && V25.relationChecks) {
      try { return V25.relationChecks(analysis, rel, fit, theme, span, c) || []; } catch (e) { /* 아래 빈 배열 */ }
    }
    return [];
  }

  /* ================================================================
   * 5) 오늘의 한 줄 — 시간대·장면을 넣어 3~4문장 유지
   * ================================================================ */
  var DAY_LEAD = [
    '오늘은 {name}이 함께 오는 날이에요.',
    '오늘은 {name}이 들어오는 날이에요.',
    '오늘은 {name}이 도는 날이에요.'
  ];
  var DAY_GROUP = {
    비겁: ['아침에 오늘의 기준 하나를 직접 정해 두세요.', '점심 전에 내 몫을 먼저 말해 두면 편한 날이에요.', '퇴근 전에 내 일의 순서를 내 방식대로 정해 보세요.'],
    식상: ['오전에 생각 하나를 글로 꺼내 보세요.', '점심 전에 만들어 둔 것 하나를 밖으로 꺼내 보기 좋은 날이에요.', '저녁 정리할 때 하고 싶었던 말 하나를 세 줄로 적어 보세요.'],
    재성: ['아침에 오늘 쓴 돈 한 줄을 적어 보세요.', '점심 전에 고정 지출 하나를 점검해 보기 좋은 날이에요.', '저녁 정리할 때 들어오고 나가는 돈을 세어 보세요.'],
    관성: ['아침에 오늘 마감을 달력에 먼저 적어 보세요.', '점심 전에 해야 할 일의 순서를 적어 두면 편한 날이에요.', '오후 업무 중에 약속한 일 하나를 끝내 두면 편해요.'],
    인성: ['아침에 읽어 둔 자료 한 장을 요약해 보세요.', '점심 전에 조용히 정리할 시간 10분을 두면 좋은 날이에요.', '저녁에 배운 것 하나를 꺼내 써 보기 좋은 날이에요.'],
    _default: ['아침에 오늘 할 일 하나를 먼저 정해 보세요.', '점심 전에 하던 일의 순서를 한 번 확인해 보세요.']
  };
  var DAY_YONG = {
    목: ['아침에 새로운 일 하나를 먼저 꺼내 보세요.', '아침 식사 뒤에 배우고 싶던 것 하나를 펼쳐 보세요.', '오전에 새로 시작할 일 하나를 정해 두면 기운이 살아나요.', '점심 전에 처음 하는 일 하나를 천천히 시작해 보세요.'],
    화: ['오전에 따뜻한 말 한마디를 먼저 건네 보세요.', '점심 시간에 고마운 마음 한 번을 말로 전해 보세요.', '오후에 밝은 사람과 짧게라도 이야기 나눠 보세요.', '저녁에 표정이나 말로 먼저 표현해 보면 풀리는 날이에요.'],
    토: ['아침에 평소 먹던 시간에 맞춰 식사해 보세요.', '점심 전에 10분 천천히 걸어 보세요.', '저녁에 같은 시간에 하는 루틴 하나를 지켜 보세요.', '오후 업무 중에 잠깐 쉬는 시간을 정해 두면 편해요.'],
    금: ['아침에 미뤄 둔 물건 하나를 정리해 보세요.', '점심 전에 기준을 하나 정해 할 일과 안 해도 될 일을 나눠 보세요.', '오후에 오늘 안에 끝낼 일 하나만 골라 마무리해 보세요.', '저녁 정리할 때 책상 위 하나만 정리해 보세요.'],
    수: ['아침에 조용히 생각할 시간 10분을 두어 보세요.', '점심 전에 말하기 전에 잠깐 멈춰 생각해 보세요.', '퇴근길에 혼자만의 시간 10분을 확보해 보세요.', '잠들기 전에 모아 둔 정보를 한 번 정리해 보세요.']
  };
  var DAY_FIT = {
    good: [
      '게다가 내게 잘 맞는 기운이 오는 날이라, 오전에 미뤄 둔 작은 일 하나를 처리하기 좋아요.',
      '오늘은 내게 맞는 기운이 함께 와서, 점심 전에 미뤄 둔 연락 하나를 해 보세요.',
      '흐름이 내게 잘 맞는 날이라, 오후에 작게 시작한 일이 잘 붙어요.'
    ],
    bad: [
      '게다가 내게 버거운 기운이 오는 날이라, 퇴근 후엔 새 일을 미루고 정리와 휴식에 시간을 쓰세요.',
      '오늘은 버거운 기운이 함께 와서, 저녁 약속은 짧게 잡고 정리와 휴식을 먼저 챙기세요.',
      '흐름이 무거울 수 있는 날이라, 오후 업무 중에는 하던 일 하나만 다듬어도 충분해요.'
    ]
  };
  function dayLineFn(rel, flow, fit, analysis, ctx) {
    var V25 = NH.SajuV25;
    var f = factsOf(analysis);
    var c = ctx || {};
    var salt = ((c.salt) || (f.dayKo + f.monthKo)) + '|' + (c.key || '');
    var order = c.order || 0;
    var E = NH.SajuEasy;
    var name;
    if (E) {
      var a = E.godEasy(flow.stem), b = E.godEasy(flow.branch);
      name = a + (b && b !== a ? '과 ' + b : '');
    } else {
      name = flow.stem + '·' + flow.branch + '의 기운';
    }
    var relBank = (V25 && V25._internal && V25._internal.DAY_REL_BANK) ? V25._internal.DAY_REL_BANK : null;
    var relSents = [];
    if (relBank) {
      if (rel && rel.chung.length) relSents.push(pickRot(relBank.chung, salt + 'c', order));
      if (rel && rel.hap.length) relSents.push(pickRot(relBank.hap, salt + 'h', order));
      if (rel && rel.hyeong.length) relSents.push(pickRot(relBank.hyeong, salt + 'y', order));
      if (rel && (rel.pa.length || rel.hae.length)) relSents.push(pickRot(relBank.paehae, salt + 'p', order));
      if (!relSents.length) relSents.push(pickRot(relBank.none, salt + 'n', order));
    }
    var g = groupOf(flow.stem) || groupOf(flow.branch);
    var personal = pickRot(DAY_GROUP[g] || DAY_GROUP._default, salt + 'g', order);
    var tail = '';
    if (fit && (fit.verdict === '부합' || fit.verdict === '부분 부합')) tail = pickRot(DAY_FIT.good, salt + 'f', order);
    else if (fit && (fit.verdict === '어긋남' || fit.verdict === '견제')) tail = pickRot(DAY_FIT.bad, salt + 'f', order);
    else if (f.yongEl && DAY_YONG[f.yongEl]) tail = pickRot(DAY_YONG[f.yongEl], salt + 'y', order);
    var lead = pickRot(DAY_LEAD, salt + 'l', order).replace(/\{name\}/g, name);
    var parts = [lead, relSents[0], personal];
    if (relSents[0]) { /* 위에서 첫 문장만 */ }
    if (tail) parts.push(tail);
    parts = parts.filter(function (s) { return !!s; });
    return parts.map(function (s) { return String(s).replace(/[.?!]\s*$/, ''); }).join('. ') + '.';
  }

  /* ================================================================
   * 6) 3층 연결 문단 — 대운→세운→월운→오늘
   *    이미 계산된 값(대운 순번·간지·주제·부합도, 세운 간지·주제·부합도, 월운 이름·간지·주제·부합도, 일진 간지·주제·부합도)만 잇는다.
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
  function linkFit(v, salt, order) { return pickRot(LINK_FIT[v] || LINK_FIT['중립'], salt, order); }

  var LINK_YEAR = {
    good_good: [
      '큰 흐름이 받쳐 주는 위에 올해도 힘이 실리니, 연초에 정한 목표 하나를 올해 안에 마무리해 보세요.',
      '대운과 세운이 같은 방향이라, 1월 첫째 주에 올해 할 일 셋만 적어 두고 분기마다 한 번씩 점검해 보세요.',
      '큰 흐름과 올해의 결이 잘 맞으니, 상반기에 시작한 일을 하반기에 마무리하는 순서가 편해요.'
    ],
    good_bad: [
      '대운이 받쳐 주는 동안 올해만 잠시 속도를 줄이는 결이니, 새 일을 벌이기보다 해 둔 일을 다듬는 쪽이 편해요.',
      '큰 흐름은 좋지만 올해 기운이 무거우니, 큰 결정은 하루 두고 보고 계약·이사는 서두르지 마세요.',
      '대운이 버텨 주니 올해는 무리한 확장만 피하면 됩니다 — 지출과 약속을 저녁에 한 번씩 정리해 보세요.'
    ],
    bad_good: [
      '대운이 무거운 가운데 올해는 숨통이 트이는 결이니, 올해 안에 끝낼 수 있는 작은 시작 하나를 꺼내 보세요.',
      '큰 흐름은 버겁지만 올해 기운이 곁에서 도와주니, 상반기에 작은 일 하나를 시작해 보세요.',
      '대운의 압박을 올해 기운이 풀어 주니, 미뤄 둔 연락이나 정리 하나를 올해 안에 끝내 보세요.'
    ],
    bad_bad: [
      '큰 흐름과 올해가 같은 방향으로 무거우니, 올해는 지키는 일에 힘을 주고 잠·식사 같은 기본 리듬부터 챙겨 보세요.',
      '대운과 세운이 모두 속도를 줄이라고 하니, 새로 벌이기보다 하던 일의 빈틈을 메우는 데 시간을 쓰세요.',
      '올해는 밀어붙이기보다 쉬어 가는 해로 보고, 저녁 정리할 때 하루 일정을 세 줄로 줄여 보세요.'
    ],
    mix: [
      '큰 흐름과 올해의 결이 서로 달라, 상반기와 하반기에 할 일의 무게를 나눠 두면 편해요.',
      '대운과 세운의 결이 엇갈리니, 새로 시작할 일은 하나로 좁히고 나머지는 다음 해로 넘겨 보세요.',
      '큰 흐름과 올해가 다르게 움직이니, 분기마다 계획을 한 번씩 다시 적어 보세요.'
    ],
    rel_chung: [
      '세운 간지가 대운과 충으로 얽혀 일정이 바뀌기 쉬우니, 분기마다 계획을 한 번씩 다시 적어 보세요.',
      '올해는 대운과 세운이 부딪히는 해라 바뀌는 일이 생기기 쉬우니, 계약·이사는 하루 두고 결정하세요.'
    ],
    rel_hap: [
      '세운 간지가 대운과 합으로 묶여 사람과 일이 모이기 쉬우니, 조건을 적어 두고 한 가지 일을 함께 시작해 보세요.',
      '대운과 세운이 묶이는 해라, 역할을 나누고 한 방향을 정해 두면 수월해요.'
    ]
  };
  var LINK_MONTH = {
    good_good: [
      '세운과 이번 달이 같은 방향으로 받쳐 주니, 이번 달 첫째 주 월요일에 할 일 셋만 정해 두고 하나씩 끝내 보세요.',
      '올해 기운과 이번 달 기운이 함께 받쳐 주니, 이번 달 안에 미뤄 둔 일 하나를 끝내 보세요.',
      '흐름이 잘 맞는 달이라, 아침에 그달에 끝낼 일 하나를 먼저 적어 두면 수월해요.'
    ],
    good_bad: [
      '세운은 받쳐 주는데 이번 달이 무거우니, 이번 달은 새 일을 미루고 하던 일의 마무리에만 집중해 보세요.',
      '올해 기운은 좋아도 이번 달만 속도를 줄이는 결이니, 큰 결정은 다음 달로 넘겨 보세요.',
      '이번 달은 지출과 약속을 평소보다 조금 줄이고, 저녁에 하루 일정을 정리해 보세요.'
    ],
    bad_good: [
      '세운이 무거워도 이번 달은 숨통이 트이니, 이번 달 안에 끝낼 수 있는 작은 일 하나를 꺼내 보세요.',
      '올해 기운이 무거운 가운데 이번 달이 곁에서 도와주니, 점심 전에 작은 시작 하나를 꺼내 보세요.',
      '이번 달은 숨을 돌리기 좋은 달이라, 주말에 다음 달 할 일을 미리 적어 두면 편해요.'
    ],
    bad_bad: [
      '세운과 이번 달이 모두 무거우니, 이번 달은 지출과 약속을 줄이고 잠·식사 시간부터 평소대로 지켜 보세요.',
      '올해 기운도 이번 달 기운도 속도를 줄이라고 하니, 이번 달은 하던 일의 빈틈만 메워 보세요.',
      '이번 달은 새 일을 벌이지 말고, 저녁 정리할 때 지출과 일정을 세 줄로 줄여 보세요.'
    ],
    mix: [
      '세운과 이번 달의 결이 달라, 이번 달은 먼저 끝낼 것 하나만 정해 두고 나머지는 다음 달로 넘겨 보세요.',
      '올해 흐름과 이번 달 흐름이 다르게 움직이니, 이번 달 계획은 주 단위로 짧게 적어 보세요.',
      '이번 달은 되는 일과 버거운 일이 섞여 오니, 점심 전에 우선순위 하나만 남기면 편해요.'
    ],
    rel_chung: [
      '이번 달은 원국과 부딪히는 자리가 있어 일정이 바뀌기 쉬우니, 점심 전에 약속 시간을 한 번 더 확인하세요.',
      '이번 달은 부딪히는 관계가 있어 계획이 틀어지기 쉬우니, 여유 시간을 조금 남겨 두세요.'
    ],
    rel_hyeong: [
      '이번 달은 서류·말의 마찰이 생기기 쉬우니, 메신저로 조건을 주고받기 전에 한 번 더 읽어 보세요.',
      '이번 달은 절차가 꼬이기 쉬우니, 계약서 문구를 서명하기 전에 다시 읽어 보세요.'
    ],
    rel_paehae: [
      '이번 달은 약속이 어긋나기 쉬우니, 조건과 날짜는 글로 남겨 두세요.',
      '이번 달은 작은 오해가 생기기 쉬우니, 애매한 부탁은 메신저로 다시 확인해 보세요.'
    ],
    rel_hap: [
      '이번 달은 원국과 묶이는 자리가 있어 사람을 통해 일이 풀리기 쉬우니, 점심 시간에 연락 한 번을 보내 보세요.',
      '이번 달은 사람과 일이 묶이기 쉬우니, 조건과 역할을 먼저 적어 두고 함께 움직여 보세요.'
    ]
  };
  var LINK_DAY = {
    good_good: [
      '이번 달과 오늘 기운이 같은 방향으로 받쳐 주니, 아침에 미뤄 둔 작은 일 하나를 먼저 꺼내 보세요.',
      '이번 달과 오늘 흐름이 잘 맞으니, 점심 전에 끝낼 일 하나를 먼저 처리해 보세요.',
      '흐름이 나란히 받쳐 주는 날이라, 오전에 중요한 일 하나를 먼저 해 두면 좋아요.'
    ],
    good_bad: [
      '이번 달은 좋지만 오늘만 무거우니, 오늘은 새 일을 미루고 점심 전에 하던 일 하나만 다듬어 보세요.',
      '이번 달 흐름은 좋아도 오늘 기운이 버거우니, 큰 결정은 내일로 미루고 저녁에는 일찍 쉬어 보세요.',
      '오늘은 속도를 줄이는 게 낫겠어요 — 오후 업무 중에는 하던 일 하나만 확인하고 마무리하세요.'
    ],
    bad_good: [
      '이번 달이 무거워도 오늘은 숨통이 트이니, 오후 업무 중에 작은 일 하나를 끝내 보세요.',
      '이번 달 흐름은 버거워도 오늘 기운이 도와주니, 점심 전에 미뤄 둔 일 하나를 처리해 보세요.',
      '오늘은 작은 추진이 통하는 날이라, 아침에 할 일 하나만 골라 먼저 해 보세요.'
    ],
    bad_bad: [
      '이번 달과 오늘 모두 무거우니, 오늘은 큰 결정을 미루고 저녁에 잠·식사 시간부터 챙겨 보세요.',
      '이번 달도 오늘도 속도를 줄이라고 하니, 오늘은 하던 일의 빈틈만 메우고 일찍 쉬어 보세요.',
      '오늘은 새 일을 벌이기보다 정리하는 날로 보고, 퇴근길에 내일 할 일 하나만 적어 두세요.'
    ],
    mix: [
      '이번 달과 오늘의 결이 달라, 오늘은 먼저 끝낼 일 하나만 정해 두고 오후에는 정리하는 데 시간을 쓰세요.',
      '이번 달과 오늘 흐름이 엇갈리니, 점심 전에 오늘 할 일 셋만 적어 두고 하나만 마무리해 보세요.',
      '이번 달과 오늘 기운이 서로 달라, 오전에는 벌이고 저녁에는 정리하는 순서가 편해요.'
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
    var f = factsOf(analysis || {});
    if (!layer || !f.top) return '';
    var span = layer.span || 'year';
    var ko = layer.ko || '';
    var curTitle = layer.theme || '흐름';
    var curVerdict = layer.verdict || '중립';
    var salt = (f.dayKo + f.monthKo) + '|link|' + span + '|' + ko + '|' + (layer.year || layer.name || '');
    var order = layer.order || 0;
    var cp = linkFit(curVerdict, salt + '|cf', order);
    var cf = fitFam(curVerdict);
    var s1 = '', s2 = '';

    if (span === 'year') {
      var d = layer.daeun || null;
      var yearLabel = (layer.year ? layer.year + '년 ' : '');
      if (d) {
        s1 = (d.current ? '지금 ' : '그 해가 속한 ') + (d.order != null ? d.order + '번째 ' : '') + '대운 ' + d.ko +
          '(' + (d.ageRange ? d.ageRange + '·' : '') + (d.theme || '흐름') + ' 분위기) 안에서, ' +
          yearLabel + ko + ' 세운은 \'' + curTitle + '\' 결로 ' + cp + '.';
      } else {
        s1 = '아직 대운이 시작되기 전이라, ' + yearLabel + ko + ' 세운만 보면 \'' + curTitle + '\' 결로 ' + cp + '.';
      }
      var rk = d ? relKindOf(d.daeunRel) : '';
      var bankKey;
      if (rk) bankKey = rk;
      else if (d) {
        var df = fitFam(d.verdict);
        bankKey = (df === 'mix' || cf === 'mix') ? 'mix' : (df + '_' + cf);
      } else bankKey = 'mix';
      var bank = LINK_YEAR[bankKey] || LINK_YEAR.mix;
      s2 = pickRot(bank, salt + '|s2', order);
      /* 지나간 해·다가올 해는 '올해' 대신 '그 해'로 읽힌다(현재 연도만 '올해'). */
      if (layer.isCurrent === false) s2 = s2.replace(/올해는/g, '그 해는').replace(/올해/g, '그 해');
    } else if (span === 'month') {
      var dm = layer.daeun || null;
      var sm = layer.seun || null;
      var mLabel = (layer.name ? layer.name + ' ' : '') + ko + '월';
      if (dm && sm) {
        s1 = '지금 ' + dm.ko + ' 대운(' + (dm.theme || '흐름') + ' 분위기)과 ' + (sm.year ? sm.year + '년 ' : '') + sm.ko +
          ' 세운(\'' + (sm.theme || '흐름') + '\') 위에서, ' + mLabel + '은 \'' + curTitle + '\' 결로 ' + cp + '.';
      } else if (sm) {
        s1 = (sm.year ? sm.year + '년 ' : '') + sm.ko + ' 세운(\'' + (sm.theme || '흐름') + '\') 위에서, ' + mLabel + '은 \'' + curTitle + '\' 결로 ' + cp + '.';
      } else if (dm) {
        s1 = '지금 ' + dm.ko + ' 대운(' + (dm.theme || '흐름') + ' 분위기) 안에서, ' + mLabel + '은 \'' + curTitle + '\' 결로 ' + cp + '.';
      } else {
        s1 = mLabel + '은 \'' + curTitle + '\' 결로 ' + cp + '.';
      }
      var mrk = monthRelKey(layer.rel);
      var mKey;
      if (mrk) mKey = mrk;
      else if (sm) {
        var sf = fitFam(sm.verdict);
        mKey = (sf === 'mix' || cf === 'mix') ? 'mix' : (sf + '_' + cf);
      } else mKey = 'mix';
      var mBank = LINK_MONTH[mKey] || LINK_MONTH.mix;
      s2 = pickRot(mBank, salt + '|s2', order);
    } else {
      var dayM = layer.month || null;
      var dayS = layer.seun || null;
      var up = [];
      if (dayM) up.push((dayM.name ? dayM.name + ' ' : '') + dayM.ko + '월(\'' + (dayM.theme || '흐름') + '\')');
      if (dayS) up.push((dayS.year ? dayS.year + '년 ' : '') + dayS.ko + ' 세운(\'' + (dayS.theme || '흐름') + '\')');
      if (up.length) {
        s1 = up.length === 2
          ? '이번 달 ' + up[0] + '과 ' + up[1] + ' 흐름 안에서, 오늘 일진(' + ko + ')은 \'' + curTitle + '\' 결로 ' + cp + '.'
          : up[0] + ' 흐름 안에서, 오늘 일진(' + ko + ')은 \'' + curTitle + '\' 결로 ' + cp + '.';
      } else {
        s1 = '오늘 일진(' + ko + ')은 \'' + curTitle + '\' 결로 ' + cp + '.';
      }
      var dKey;
      if (dayM) {
        var mf = fitFam(dayM.verdict);
        dKey = (mf === 'mix' || cf === 'mix') ? 'mix' : (mf + '_' + cf);
      } else dKey = 'mix';
      var dBank = LINK_DAY[dKey] || LINK_DAY.mix;
      s2 = pickRot(dBank, salt + '|s2', order);
    }
    return (s1 + ' ' + s2).trim();
  }

  /* ================================================================
   * 7) 40항목 중 핵심 영역 — 「오늘 해볼 것」 끝에 구체적 장면 한 문장
   * ================================================================ */
  var CORE_SCENES = {
    'personality/판단력': [
      '점심 전에 오늘 내릴 결정 하나를 10분 안에 정해 보세요.',
      '아침에 결정할 일 하나를 골라 최악의 손실 한 줄만 적어 보세요.',
      '저녁 정리할 때 내일 내릴 결정 하나를 미리 메모해 두세요.'
    ],
    'personality/실행력': [
      '오전 10시 전에 가장 중요한 일 하나만 20분 먼저 해 보세요.',
      '점심 전에 첫 단계 하나만 끝내 두면 오후가 가벼워져요.',
      '아침 출근길에 오늘 끝낼 일 하나를 먼저 정해 보세요.'
    ],
    'personality/스트레스 반응': [
      '오후 업무 중에 5분이라도 일어나 어깨를 펴 보세요.',
      '잠들기 전에 화면을 끄고 10분 먼저 누워 보세요.',
      '저녁 식사 뒤에 10분 천천히 걸어 보세요.'
    ],
    'strengths/핵심 약점': [
      '주말에 다음 주에 맡길 일 하나를 골라 사람에게 부탁해 보세요.',
      '아침에 자동이체나 알림처럼 나를 대신해 줄 장치 하나를 확인해 보세요.',
      '점심 전에 자료 정리 템플릿 하나만 만들어 두세요.'
    ],
    'strengths/개선 전략': [
      '아침에 새 습관 하나를 정해 5분만 해 보세요.',
      '잠들기 전에 오늘 지킨 습관 하나를 체크해 두세요.',
      '주말에 이번 주에 바꿔 볼 습관 하나만 골라 보세요.'
    ],
    'love/갈등 가능성': [
      '저녁 식사 자리에서 오늘 기분을 한 문장으로 먼저 말해 보세요.',
      '메신저로 답장 보내기 전에 한 번 더 읽고 보내세요.',
      '주말에 산책하며 서운했던 일 하나만 짧게 꺼내 보세요.'
    ],
    'love/관계 개선 전략': [
      '저녁 9시에 10분 통화 시간을 정해 두세요.',
      '주말에 함께 먹을 식사 하나를 미리 정해 두세요.',
      '잠들기 전에 고마웠던 일 한 가지를 말로 전해 보세요.'
    ],
    'relation/의사소통 방식': [
      '메신저로 길게 쓰기 전에 세 줄로 줄여 보내 보세요.',
      '점심 시간에 중요한 이야기는 짧게 통화로 물어보세요.',
      '오전에 보낼 메시지 하나를 소리 내어 읽고 보내세요.'
    ],
    'relation/갈등 관리': [
      '저녁에 말을 꺼내기 전에 사실과 느낌을 나눠 적어 보세요.',
      '답장을 보내기 전에 10분 두고 다시 읽어 보세요.',
      '주말에 서운했던 일을 하나만 골라 차분히 말해 보세요.'
    ],
    'wealth/재물 관리 성향': [
      '저녁 정리할 때 오늘 쓴 돈 세 줄만 적어 보세요.',
      '아침에 고정 지출 항목을 한 번 훑어 보세요.',
      '주말에 이번 주 결제 내역을 한 번 확인해 보세요.'
    ],
    'wealth/현실적인 재무 관리 전략': [
      '월요일 아침에 이번 달 고정 지출을 세 줄로 정리해 보세요.',
      '주말에 비상금 통장과 자동이체 목록을 한 번 확인해 보세요.',
      '결제 버튼을 누르기 전에 장바구니에 하루 두고 다시 보세요.'
    ],
    'wealth/소비·투자 위험 행동 가설': [
      '오후에 충동이 올라오면 장바구니에 담아 두고 하루 묵혀 보세요.',
      '결제 버튼을 누르기 전에 가격과 이유를 한 줄 적어 보세요.',
      '주말에 큰 지출 하나는 하루 뒤에 다시 결정해 보세요.'
    ],
    'career/조직생활과 독립 활동': [
      '오전에 맡은 일의 범위를 세 줄로 적어 보세요.',
      '점심 전에 부탁받은 일의 마감과 조건을 확인해 보세요.',
      '퇴근길에 오늘 회사에서 배운 것 한 가지를 메모해 보세요.'
    ],
    'career/전문성 개발 방향': [
      '아침에 15분만 배우고 싶던 자료를 펼쳐 보세요.',
      '점심 전에 배운 것 하나를 한 장으로 요약해 보세요.',
      '저녁에 오늘 배운 것 하나를 실제 일에 붙여 볼 곳을 적어 보세요.'
    ],
    'career/실패 가능성과 대응 전략': [
      '계약서에 서명하기 전에 조항 하나만 다시 읽어 보세요.',
      '점심 전에 큰 결정 하나를 하루 뒤로 미뤄 두세요.',
      '주말에 이번 달 손익을 세 줄로 점검해 보세요.'
    ]
  };
  function sceneTipFn(cat, label, f, base) {
    var key = String(cat || '') + '/' + String(label || '');
    var bank = CORE_SCENES[key];
    if (!bank) return '';
    var fact = f || {};
    var salt = String(fact.dayKo || '') + String(fact.monthKo || '') + '|scene|' + key;
    var scene = pickRot(bank, salt, 0);
    if (!scene) return '';
    var b = String(base || '').replace(/\s+$/, '');
    if (!b) return scene;
    if (b.indexOf(scene) >= 0) return b;
    return b + ' ' + scene;
  }

  NH.SajuV26 = {
    VERSION: VERSION,
    layerLink: layerLinkFn,
    fitLine: fitLineFn,
    theme: themeFn,
    flow: flowFn,
    guide: guideFn,
    relationChecks: checksFn,
    dayLine: dayLineFn,
    sceneTip: sceneTipFn,
    coreScenes: CORE_SCENES,
    _internal: {
      FIT_PRO: FIT_PRO, FIT_EASY: FIT_EASY, THEME: THEME, FLOW_TAIL: FLOW_TAIL,
      DO_SCENES: DO_SCENES, AVOID_SCENES: AVOID_SCENES, REL_CHECK: REL_CHECK, CHECK: CHECK,
      LINK_FIT: LINK_FIT, LINK_YEAR: LINK_YEAR, LINK_MONTH: LINK_MONTH, LINK_DAY: LINK_DAY,
      CORE_SCENES: CORE_SCENES, DAY_GROUP: DAY_GROUP, DAY_YONG: DAY_YONG, DAY_FIT: DAY_FIT, DAY_LEAD: DAY_LEAD,
      fillTpl: fillTpl, jEul: jEul, jEun: jEun, jI: jI, jRo: jRo, jWa: jWa
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
