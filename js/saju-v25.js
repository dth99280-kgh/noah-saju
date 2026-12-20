/* NOAH SAJU — v2.5 답변 품질 2차 엔진 (반복 안내문 정리 · 남은 반복 줄이기 · 문장 다듬기)
 * ------------------------------------------------------------------
 *   NOAH.SajuV25
 *     VERSION = '2.5.0'
 *     FIT_NOTE                                「용신·기신은 학파와…」 고지문 — 화면에 한 번만 보여 준다
 *     fitLine(analysis, fit, ctx)             용신 부합도 문장 — 판정은 그대로, 문장 갈래 확대·어색한 말투 수정
 *     guide(analysis, rel, stemGod, branchGod, span, ctx)   할 일·피할 일·점검 — 갈래 확대
 *     relationChecks(...)                     원국과 얽히는 구간의 점검 — 고정 문장도 갈래로
 *     themeExtra(analysis, theme, ctx)         시기 분위기 문장 끝에 원국 값(강점·약점·힘·필요 오행) 한 줄
 *     dayLine(rel, flow, fit, analysis, ctx)  오늘의 한 줄 — 4문장 이내, 갈래 확대
 *     monthWhy(it, tone, analysis, ctx)       신년운세 좋은 달·조심할 달 이유 — 달마다 할 일이 겹치지 않게
 *     halfParts(info, analysis)               신년운세 상·하반기 첫 두 문장
 *     pointExtra(key, analysis, result, seun, gc)  일·돈·사랑·건강 원국 근거 한 문장(어색한 '0개 있고' 등 수정)
 *     wordLine(base, analysis)                「올해의 한마디」
 *     compatCounters(res)                     궁합 9항목 반대 가능성 — 남은 시지 항목까지 두 사람 값으로
 *     dailyCloser(analysis, day, dateStr)     오늘의 한마디 닫는 문장
 *     shortsHook(analysis)                    숏폼 첫 3초 훅
 *
 * 원칙 (v2.4와 같다)
 *   · 새 계산·새 점수·새 명리 규칙을 만들지 않는다. 이미 계산된 값(일간·월지·오행 세력·
 *     십성 세력·격국·억부용신·신강/신약·합충·대운 간지)만 골라 문장을 고른다.
 *   · 판정(verdict) 자체는 바꾸지 않는다 — 문장만 그 판정의 결에 맞게 다듬는다.
 *   · 사건 확정·겁주기·임의 확률 금지. 쉬운 문장에는 명리 전문 용어를 쓰지 않는다.
 *   · 안내문(고지)은 카드마다 반복하지 않고 화면에 한 번, 분명히 보여 준다.
 */
(function (global) {
  'use strict';

  var NH = global.NOAH || (global.NOAH = {});
  var VERSION = '2.5.0';

  /* 화면에 한 번만 보여 주는 부합도 고지문 (v2.4에서 fit.note로 사람당 35회 반복되던 문장) */
  var FIT_NOTE = '용신·기신은 학파와 관점(억부·조후·통관)에 따라 달라질 수 있습니다. 이 판정은 후보 비교이며 사건의 발생 여부를 뜻하지 않습니다.';

  /* ---------- 유틸 ---------- */
  function hash(s) {
    var h = 2166136261;
    s = String(s == null ? '' : s);
    for (var i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = (h * 16777619) >>> 0;
    }
    return h >>> 0;
  }
  /* v2.5 — 해시 뒤에 섞기(mix)를 한 번 더해, 비슷한 salt끼리도 골고루 갈리게 한다. */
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
  function jRo(w) {
    var s = String(w || '');
    var c = s.charCodeAt(s.length - 1);
    var jong = (c >= 0xac00 && c <= 0xd7a3) ? ((c - 0xac00) % 28) : 0;
    return (jong === 0 || jong === 8) ? '로' : '으로';
  }
  function jWa(w) { var j = hasJong(w); return j == null ? '와' : (j ? '과' : '와'); }
  var GOD_GROUP = { 비견: '비겁', 겁재: '비겁', 식신: '식상', 상관: '식상', 편재: '재성', 정재: '재성', 편관: '관성', 정관: '관성', 편인: '인성', 정인: '인성' };
  function groupOf(g) { return GOD_GROUP[g] || null; }

  /* ---------- 분석값 → 사람 요약 ---------- */
  function factsOf(analysis) {
    var a = analysis || {};
    var gsrc = (a.strength && a.strength.groups) || {};
    var ratio = {
      비겁: (gsrc.biGyeop && gsrc.biGyeop.ratio) || 0,
      인성: (gsrc.inSeong && gsrc.inSeong.ratio) || 0,
      식상: (gsrc.sikSang && gsrc.sikSang.ratio) || 0,
      재성: (gsrc.jaeSeong && gsrc.jaeSeong.ratio) || 0,
      관성: (gsrc.gwanSeong && gsrc.gwanSeong.ratio) || 0
    };
    var order = ['비겁', '인성', '식상', '재성', '관성'].sort(function (x, y) { return ratio[y] - ratio[x]; });
    var el = {};
    (a.elementPower || []).forEach(function (p) { if (p && p.element) el[p.element] = p.ratio || 0; });
    var elOrder = ['목', '화', '토', '금', '수'].sort(function (x, y) { return (el[y] || 0) - (el[x] || 0); });
    var ys = a.yongsin || {};
    return {
      dayKo: a.dayKo || '', dayEl: a.dayElement || '',
      monthKo: (a.season && a.season.branchKo) || '',
      seasonLabel: (a.season && a.season.label) || '',
      temp: (a.season && a.season.temp) || '',
      hum: (a.season && a.season.hum) || '',
      yongEl: (ys.eokbu && ys.eokbu.element) || null,
      johuEl: (ys.johu && ys.johu.element) || null,
      strength: (a.strength && a.strength.verdict) || '',
      gyeok: (a.gyeokguk && a.gyeokguk.name) || '',
      g: ratio, top: order[0], low: order[4],
      topRatio: ratio[order[0]], lowRatio: ratio[order[4]],
      domEl: elOrder[0], weakEl: elOrder[4],
      el: el
    };
  }
  var GROUP_USE = { 비겁: '혼자 결정하는 자리', 인성: '배우고 정리하는 자리', 식상: '만들어 알리는 자리', 재성: '숫자로 따지는 자리', 관성: '책임을 지는 자리' };
  var GROUP_PLAIN = { 비겁: '내 힘으로 밀어붙이는', 인성: '배우고 정리하는', 식상: '만들어 내고 표현하는', 재성: '현실의 숫자를 다루는', 관성: '역할과 책임을 지는' };
  var GROUP_DO_WORD = { 비겁: '밀고 나가는 일', 인성: '배우고 정리하는 일', 식상: '만들어 알리는 일', 재성: '숫자로 따지는 일', 관성: '책임을 지는 일' };
  var TEMP_WORD = { 한: '차가운', 열: '뜨거운', 온: '온화한' };
  var STRENGTH_WORD = { '신강': '센 편', '태강': '아주 센 편', '중화': '고른 편', '신약': '여린 편', '태약': '많이 여린 편' };
  /* 시기 분위기 문장 앞에 붙는 원국 기준 어구 — 같은 주제라도 사람마다 문장이 달라지게 한다. */
  function themePrefixFn(analysis, ctx) {
    var f = factsOf(analysis || {});
    if (!f.top) return '';
    var salt = (f.dayKo + f.monthKo) + '|' + ((ctx && ctx.key) || '') + '|pfx';
    var order = (ctx && ctx.order) || 0;
    var bank = [
      '원국의 강점 ' + f.top + '(' + pct(f.topRatio) + ') 기준으로 보면, ',
      '원국의 힘이 ' + (STRENGTH_WORD[f.strength] || '고른 편') + '인 사주라, ',
      '가장 약한 쪽이 ' + f.low + '(' + pct(f.lowRatio) + ')인 사주라, ',
      '평소 ' + (GROUP_PLAIN[f.top] || '하던') + ' 쪽이 ' + pct(f.topRatio) + '로 강한 사주라, '
    ];
    return pickRot(bank, salt, order);
  }

  /* ================================================================
   * 1) 용신 부합도 문장 — 판정은 그대로, 표현만 갈라 쓴다
   * ================================================================ */
  var FIT_PRO = {
    '부합': [
      '용신과 겹치는 기운입니다. 미뤄 둔 일을 일정에 넣어 볼 여지가 있습니다.',
      '내게 필요한 기운이 들어오는 구간입니다. 준비해 둔 일을 꺼내 움직여 볼 만합니다.',
      '용신 방향과 같은 오행이 들어옵니다. 막혀 있던 일을 다시 시작하기 좋은 때입니다.',
      '필요한 기운이 제때 들어옵니다. 미뤄 둔 결정을 이 구간에 내려도 좋습니다.',
      '용신이 받쳐 주는 구간입니다. 큰일보다 해 두고 싶던 일의 마무리에 힘을 주세요.',
      '흐름이 내게 맞아떨어지는 구간입니다. 미뤄 둔 일 하나를 꺼내 보세요.',
      '부족하던 기운이 채워지는 때입니다. 작게 시작한 일이 끝까지 이어지기 쉽습니다.'
    ],
    '부분 부합': [
      '직접 용신은 아니지만 보조가 되는 기운입니다. 작은 시도부터 쌓기 좋습니다.',
      '곁에서 돕는 기운이 들어오는 구간입니다. 큰일보다 작은 시작을 붙이기 좋습니다.',
      '보조가 되는 기운이 함께 옵니다. 준비해 둔 것을 하나씩 꺼내 보기 좋은 때입니다.',
      '받쳐 주는 기운이 조금씩 붙는 구간입니다. 무리하지 않고 한 가지씩 해 보세요.',
      '직접 밀어 주지는 않아도 돕는 기운이 옵니다. 해 오던 일의 속도를 그대로 이어 가기 좋습니다.'
    ],
    '혼재': [
      '용신과 기신이 함께 걸린 기운입니다. 좋고 나쁨보다 무엇을 먼저 할지의 문제로 봅니다.',
      '한쪽은 용신, 한쪽은 기신과 겹칩니다. 되는 일과 버거운 일이 같이 오는 시기로 봅니다.',
      '도움과 부담이 한꺼번에 들어오는 기운입니다. 할 일과 미룰 일을 나눠 두면 흔들림이 줄어듭니다.',
      '되는 일과 버거운 일이 섞여 오는 구간입니다. 먼저 끝낼 것 하나를 정해 두면 편합니다.',
      '밀어 주는 기운과 당기는 기운이 함께 옵니다. 일의 순서를 정하면 흔들림이 줄어듭니다.'
    ],
    '어긋남': [
      '기신과 겹치는 기운입니다. 새로 벌이기보다 정비·회복에 무게를 두는 편이 낫습니다.',
      '버거운 기운이 들어오는 구간입니다. 속도를 줄이고 하던 일을 다듬는 쪽이 안전합니다.',
      '힘이 새기 쉬운 오행이 들어옵니다. 지출과 약속을 먼저 정리해 두면 손실이 줄어듭니다.',
      '기신이 들어오는 구간입니다. 새 일을 벌이기보다 하던 일의 빈틈을 메우는 쪽이 낫습니다.',
      '속도를 올리기보다 내려놓을 일을 고르는 구간입니다. 무리한 확장은 다음으로 미루세요.',
      '흐름이 무겁게 느껴질 수 있는 구간입니다. 잠·식사처럼 기본 리듬부터 지키면 버티기 쉽습니다.'
    ],
    '견제': [
      '구신이 걸린 기운입니다. 힘이 새는 지점을 먼저 막는 것이 좋습니다.',
      '안쪽에서 기운을 흘리는 구간입니다. 새는 곳을 막고 몸과 일정의 여유를 먼저 챙기세요.',
      '겉으로는 괜찮아 보여도 기력이 빠지기 쉬운 구간입니다. 무리한 확장보다 점검이 먼저입니다.',
      '조용히 기운이 빠져나가는 구간입니다. 하려던 일의 수를 줄이고 하나만 남기세요.'
    ],
    '중립': [
      '세 관점의 용신·기신에 뚜렷이 걸리지 않는 기운입니다. 원국의 기본 성향이 그대로 드러납니다.',
      '어느 쪽에도 크게 기울지 않는 구간입니다. 평소의 방식과 습관이 그대로 결과로 이어집니다.',
      '특별히 밀거나 당기는 기운이 없는 구간입니다. 스스로 정한 순서가 가장 큰 변수가 됩니다.',
      '담백하게 지나가는 구간입니다. 하던 일의 속도를 유지하기에 좋습니다.',
      '기운이 한쪽으로 치우치지 않는 때입니다. 지금 정해 둔 루틴이 그대로 힘이 됩니다.'
    ]
  };
  var FIT_EASY = {
    '부합': [
      '내게 잘 맞는 기운이 오는 때예요. 미뤄 둔 일을 일정에 넣어 보기 좋아요.',
      '일이 한결 수월하게 풀리는 기운이 와요. 미뤄 둔 연락이나 정리 하나를 꺼내 보세요.',
      '힘이 실리는 때예요. 해 보고 싶던 일 하나를 이번 구간에 넣어 보세요.',
      '방향이 잘 맞는 기운이 들어와요. 작게 시작해도 결과가 남기 쉬운 때예요.',
      '흐름이 나를 도와주는 때예요. 해 두고 싶던 일 하나를 꺼내 보세요.',
      '손이 잘 붙는 때예요. 작은 일 하나를 끝내 두면 다음 구간이 편해져요.',
      '필요한 기운이 들어오는 때예요. 미뤄 둔 일 하나를 먼저 꺼내 보세요.',
      '흐름이 순하게 이어지는 때예요. 준비해 둔 일을 시작하기 좋아요.',
      '{plain} 쪽 강점이 잘 붙는 때예요. 미뤄 둔 일 하나를 꺼내 보세요.',
      '평소 {plain} 쪽이 {topPct}로 강한 사주라, 그 방식이 그대로 통하는 때예요.'
    ],
    '부분 부합': [
      '직접 잘 맞는 기운은 아니지만 도움은 되는 때예요. 작은 시도부터 쌓기 좋아요.',
      '곁에서 도와주는 기운이 와요. 큰일보다 작은 시작 하나를 붙이기 좋아요.',
      '조금씩 힘이 붙는 때예요. 준비해 둔 것을 하나씩 꺼내 보세요.',
      '받쳐 주는 기운이 조금씩 오는 때예요. 해 오던 일을 그대로 이어 가 보세요.',
      '눈에 띄게 밀어 주지는 않아도 도움은 되는 때예요. 작은 정리부터 해 보세요.',
      '{plain} 쪽 강점에 작은 기회가 붙는 때예요. 작은 시도 하나부터 해 보세요.'
    ],
    '혼재': [
      '좋은 기운과 버거운 기운이 섞인 때예요. 벌이는 일과 지키는 일을 나눠서 하세요.',
      '되는 일과 버거운 일이 함께 와요. 새로 벌일 것과 미룰 것을 먼저 나눠 두세요.',
      '밀고 나갈 힘과 쉬어 갈 힘이 같이 들어요. 오전에는 벌이고 저녁에는 정리해 보세요.',
      '좋은 일과 버거운 일이 번갈아 올 수 있어요. 먼저 끝낼 것 하나만 정해 두세요.',
      '되는 쪽과 막히는 쪽이 함께 오는 때예요. 할 일의 순서를 정해 두면 편해요.',
      '되는 일과 버거운 일이 함께 와요. {plain} 쪽은 살리고 나머지는 미뤄 두세요.'
    ],
    '어긋남': [
      '내게 버거운 기운이 오는 때예요. 새로 벌이기보다 정리와 회복에 힘을 쓰세요.',
      '속도를 줄이는 게 이로운 때예요. 하던 일을 다듬고 잠·식사 시간부터 되돌려 보세요.',
      '기운이 무겁게 느껴질 수 있어요. 큰 결정은 미루고 몸과 일정의 여유를 먼저 챙기세요.',
      '서두르면 지치기 쉬운 때예요. 하나만 남기고 나머지는 다음으로 넘겨 보세요.',
      '버거움이 크면 멈추는 것도 방법이에요. 잠·밥·이동 시간부터 원래대로 되돌리세요.',
      '흐름이 무겁게 느껴질 수 있어요. 하던 일의 빈틈을 메우는 데 시간을 쓰세요.',
      '무리한 확장은 오히려 부담이 돼요. 오늘 할 일의 수를 줄이고 정리부터 해 보세요.',
      '내게 버거운 기운이 오는 때예요. 약한 {low}({lowPct}) 쪽은 접어 두고 하던 일만 다듬으세요.'
    ],
    '견제': [
      '힘이 새는 지점이 있는 때예요. 먼저 새는 곳을 막으세요.',
      '겉은 괜찮아도 기력이 빠지기 쉬운 때예요. 지출과 약속을 한 번 점검해 보세요.',
      '조용히 빠져나가는 기운이 있어요. 하려던 일의 수를 줄이고 하나만 남기세요.',
      '에너지가 스며 나가기 쉬운 때예요. 몸과 일정의 빈틈부터 챙겨 보세요.',
      '힘이 새는 지점이 있는 때예요. 약한 {low}({lowPct}) 쪽보다 잘하는 {top} 쪽에 집중하세요.'
    ],
    '중립': [
      '특별히 밀거나 당기는 기운이 없는 때예요. 평소 방식이 그대로 나와요.',
      '어느 쪽으로도 기울지 않는 때예요. 스스로 정한 순서와 습관이 결과를 만듭니다.',
      '담백하게 흘러가는 때예요. 하던 일을 같은 속도로 이어 가기 좋아요.',
      '기운이 한쪽으로 치우치지 않아요. 평소의 루틴이 그대로 도움이 돼요.',
      '크게 밀거나 당기지 않는 때예요. 정해 둔 순서대로 움직이기 좋아요.',
      '특별히 밀거나 당기는 기운이 없는 때예요. 평소 {plain} 방식이 그대로 나와요.'
    ]
  };
  /* {top}·{low}·{topPct}·{lowPct}·{use}·{plain} — v2.5에서 '강한 {use} 쪽'·'균형' 같은 어색한 치환을 고쳤다. */
  var FIT_TAIL = {
    plus: [
      '원국에서 {top} {topPct} 쪽이 두터우니 이 기운을 {use}에 먼저 붙여 보세요.',
      '평소 {plain} 쪽에서 힘을 쓰는 사주({top} {topPct})라, 이 구간에 그 일의 순서를 한 번에 정리하기 좋습니다.',
      '가장 약한 {low}({lowPct})는 그대로 두고, 강한 {top}({topPct}) 쪽에 기회를 몰아 주세요.',
      '{top} {topPct}의 강점을 이 기운에 얹어 {use}에서 작은 결과 하나를 남겨 보세요.',
      '원국의 장점인 {top}({topPct})를 살리면 이 기운이 더 수월하게 붙습니다.'
    ],
    minus: [
      '원국에서 {top} {topPct} 쪽이 두터우니 {use}에서 무리하지 말고 하던 일 다듬기에 시간을 쓰세요.',
      '가장 약한 {low}({lowPct})가 더 흔들리기 쉬운 구간이라, 그 영역은 사람이나 절차에 맡기세요.',
      '강한 {top}({topPct})가 과속하지 않도록 속도만 반으로 줄이면 손실이 줄어듭니다.',
      '{top} {topPct} 쪽 힘이 앞서는 사주라, 이 구간은 새 일보다 {use}의 빈틈을 메우는 데 쓰세요.',
      '약한 {low}({lowPct}) 쪽은 새로 만들지 말고, 잘하는 {top} 쪽에만 시간을 쓰세요.'
    ],
    mid: [
      '원국의 강점 {top}({topPct})는 그대로 살리고, 약한 {low}({lowPct})는 새로 만들지 말고 사람에게 맡기세요.',
      '{top} {topPct}의 장점을 살려 {use}에서 정해 둔 순서를 이어 가세요.',
      '이 구간의 결과는 기운보다 {use}에서 정해 둔 기준이 좌우합니다.',
      '가장 약한 {low}({lowPct}) 영역만 한 번 점검하고, 평소 {plain} 방식은 그대로 두세요.',
      '강한 {top} {topPct}와 약한 {low} {lowPct}를 있는 그대로 두고, 하던 순서를 지키세요.'
    ]
  };
  function fillTpl(tpl, f) {
    return String(tpl || '')
      .replace(/\{top\}/g, f.top)
      .replace(/\{topPct\}/g, pct(f.topRatio))
      .replace(/\{low\}/g, f.low)
      .replace(/\{lowPct\}/g, pct(f.lowRatio))
      .replace(/\{use\}/g, GROUP_USE[f.top] || '하던 일')
      .replace(/\{plain\}/g, GROUP_PLAIN[f.top] || '하던');
  }
  function fitLine(analysis, fit, ctx) {
    var f = factsOf(analysis);
    var v = (fit && fit.verdict) || '중립';
    var salt = ((ctx && ctx.salt) || (f.dayKo + f.monthKo)) + '|' + v + '|' + ((ctx && ctx.key) || '');
    var order = (ctx && ctx.order) || 0;
    var pro = pickRot(FIT_PRO[v] || FIT_PRO['중립'], salt, order);
    var fam = (v === '부합' || v === '부분 부합') ? 'plus' : (v === '어긋남' || v === '견제') ? 'minus' : 'mid';
    var tailBank = FIT_TAIL[fam].map(function (t) { return fillTpl(t, f); });
    var tail = pickRot(tailBank, salt + '|tail', order);
    var easyBank = (FIT_EASY[v] || FIT_EASY['중립']).map(function (t) { return fillTpl(t, f); });
    var easy = pickRot(easyBank, salt, order);
    return { line: pro + ' ' + tail, easyLine: easy };
  }

  /* ================================================================
   * 2) 그 시기의 할 일 · 피할 일 · 점검
   * ================================================================ */
  var GROUP_DO_BANK = {
    비겁: ['내 몫과 비용을 먼저 합의하기', '함께 쓰는 돈과 역할을 처음에 정해 두기', '경쟁보다 분업으로 나눌 일 정하기', '같이 하는 일의 지분과 순서를 적어 두기', '내 몫을 말로 분명히 해 두기', '여럿이 하는 일은 역할표부터 만들기', '비교보다 내 속도에 맞춘 계획 세우기', '함께 벌인 성과의 몫을 미리 적어 두기'],
    식상: ['생각을 글로 남기고 하나를 끝내기', '만들어 둔 것 하나를 밖으로 꺼내 보기', '말로 낸 아이디어 하나를 눈에 보이게 만들기', '벌여 둔 일 중 하나만 골라 마무리하기', '머릿속 생각 하나를 메모로 옮기기', '하려던 말을 세 줄로 정리해 전하기', '만들던 초안 하나를 오늘 안에 끝내기', '잘한 것을 한 번 기록으로 남기기'],
    재성: ['현금 흐름과 지출 항목을 숫자로 확인하기', '고정 지출과 새는 돈부터 점검하기', '들어오는 돈과 나가는 돈을 나눠 적기', '이번 달 지출을 세 줄로 요약해 보기', '구독·자동결제 목록을 한 번 훑기', '큰 지출 전에 하루 두고 다시 보기', '비상금 통장을 따로 만들어 두기', '살 것을 정한 뒤 가격을 비교해 보기'],
    관성: ['역할·책임의 범위를 문서로 정리하기', '맡은 일의 범위와 마감을 글로 남기기', '약속한 일정과 절차를 한 번 더 확인하기', '해야 할 일의 우선순위를 셋으로 줄이기', '오늘 안에 끝낼 일 하나를 먼저 정하기', '부탁받은 일의 마감과 조건을 확인하기', '달력에 마감을 먼저 적어 두기', '지킬 규칙과 줄일 규칙을 나눠 보기'],
    인성: ['배운 것을 한 번 써먹을 곳 찾기', '모아 둔 자료 하나를 정리해 꺼내 쓰기', '공부한 내용을 한 장으로 요약하기', '읽어 둔 것 하나를 실제 일에 붙여 보기', '미뤄 둔 정리 하나를 오늘 끝내기', '배우려던 것을 짧게라도 시작하기', '모르는 것 하나를 찾아서 익히기', '자료를 고르는 기준을 세워 두기']
  };
  var GROUP_AVOID_BANK = {
    비겁: ['경쟁에 감정적으로 맞불 놓기', '내 몫을 말 없이 넘겨짚기', '역할이 겹치는 일을 떠안기', '남과 비교하며 속도만 올리기', '혼자 다 감당하려고 나서기', '내 몫을 확인하지 않고 넘기기'],
    식상: ['말이 앞서는 논쟁', '생각을 정리하지 않고 내보내기', '여러 가지를 한 번에 벌이기', '기분 나쁜 말을 그 자리에서 쏟기', '약속 없이 즉흥적으로 제안하기', '끝난 일을 다시 꺼내 다투기'],
    재성: ['즉흥 결제·충동 투자', '큰 지출을 그날 바로 결정하기', '수입보다 지출을 먼저 늘리기', '비교 없이 일단 지르기', '작은 돈이라며 내역을 건너뛰기', '남의 소비를 따라 하기'],
    관성: ['말로만 약속하고 넘기기', '책임 범위를 흐리게 두기', '기준 없이 예외를 허락하기', '마감을 어림잡아 잡기', '부탁을 거절하지 못해 다 떠안기', '서류를 읽지 않고 서명하기'],
    인성: ['정보만 모으고 결정 미루기', '배우기만 하고 써먹지 않기', '생각만 오래 하다 시작 놓치기', '검색만 하다 시간을 다 보내기', '자료를 정리만 하고 끝내기', '결정 미루기를 신중함으로 착각하기']
  };
  var REL_DO_BANK = {
    chung: ['변경·이동은 한 번 더 확인하기', '일정이 바뀌면 바로 기록으로 남기기', '약속 시간 전에 한 번 더 확인하기', '바뀐 조건은 글로 주고받기'],
    hyeong: ['서류·절차·말투를 점검하기', '계약이나 약속 문구를 한 번 더 읽기', '말을 꺼내기 전에 한 번 생각하기', '절차 순서를 적어 두고 따라가기'],
    paehae: ['구두 약속을 기록으로 남기기', '애매한 부탁은 조건부터 물어보기', '날짜와 조건을 글로 확인하기', '작은 오해도 바로 짚고 넘어가기'],
    hap2: ['사람과 일이 묶이는 흐름을 살려 협업을 제안하기', '여러 사람이 묶이면 기준과 조건을 먼저 적기', '인연이 닿은 자리에서 한 가지 일을 함께 시작하기', '역할을 나누고 한 방향을 정해 두기'],
    none: ['미뤄 둔 정리·연락을 처리하기', '책상과 일정을 한 번 정리하기', '오래 미룬 연락 하나 보내기', '하던 일의 순서를 다시 적어 보기']
  };
  var REL_AVOID_BANK = {
    chung: ['계약·이사·큰 결정을 그날 즉흥적으로 정하기', '바뀐 일정을 구두로만 넘기기', '확인 없이 약속을 확정하기', '바뀐 조건을 그냥 넘기기'],
    hyeong: ['규정을 가볍게 넘기기', '서운한 말을 그날 바로 쏟아내기', '문구를 확인하지 않고 서명하기', '절차를 건너뛰고 먼저 진행하기'],
    paehae: ['애매한 부탁을 떠안기', '약속 시간을 어림잡아 정하기', '날짜를 말로만 정하기', '괜찮다고 넘기고 나중에 서운해하기'],
    hap2: ['조건 없이 묶이는 약속', '여러 일을 한꺼번에 떠안기', '분위기에 눌려 일정을 가득 채우기', '기준 없이 사람 따라가기']
  };
  var PERSON_DO_BANK = {
    목: ['아침에 새로 시작할 일 하나 정하기', '이번 구간에 새로 배울 것 하나 정하기', '천천히 시작해도 꾸준히 이어 가기', '새로운 자리나 모임에 한 번 나가 보기'],
    화: ['먼저 말 걸 사람 한 명 정하기', '표현할 자리 하나를 미리 잡아 두기', '고마운 마음 한 번 말로 전하기', '밝고 따뜻한 사람과 시간 보내기'],
    토: ['같은 시간에 하는 루틴 하나 만들기', '잠·식사 시간을 평소대로 맞추기', '하루 한 번 바깥을 천천히 걷기', '중간에 쉬는 시간을 정해 두기'],
    금: ['정리할 기준 하나 정해 자르기', '끝낼 일을 하나만 골라 마무리하기', '미뤄 둔 물건 하나 정리하기', '할 일과 하지 않아도 될 일을 가르기'],
    수: ['조용히 생각할 시간 30분 두기', '모아 둔 정보를 한 번 정리하기', '말하기 전에 잠깐 멈춰 생각하기', '혼자만의 시간을 일정에 미리 넣기']
  };
  var AVOID_FILLER = ['충동적으로 결정하기', '한 번에 여러 일을 벌이기', '약속을 어림잡아 잡기', '확인 없이 바로 진행하기', '남의 기준에 맞춰 서두르기'];

  var REL_CHECK_BANK = {
    chung: ['흐름이 끊기는 지점 — 확정보다 확인이 먼저', '일정이 바뀌기 쉬운 구간 — 기록으로 남기기', '변동이 오는 지점 — 큰 결정은 하루 두고 보기', '속도가 들쭉날쭉해지기 쉬운 때 — 순서를 적어 두기', '예정이 틀어지기 쉬운 구간 — 여유 시간을 남겨 두기'],
    hap: ['사람·일이 묶이는 지점 — 조건을 분명히', '일이 묶이기 쉬운 구간 — 역할과 조건 먼저 정하기', '약속이 묶이는 구간 — 조건과 기한을 적어 두기', '인연이 이어지는 지점 — 고마움을 말로 전하기', '함께 가는 일이 늘 때 — 역할을 나눠 두기'],
    hyeong: ['말과 서류의 마찰 — 한 번 더 읽기', '서류·절차를 점검하는 구간 — 구두 약속은 기록으로', '절차가 꼬이기 쉬운 구간 — 순서대로 다시 확인하기', '말투가 날카로워지기 쉬운 때 — 한 박자 두고 말하기', '규칙이 걸림돌이 되는 지점 — 이유를 확인하고 맞추기'],
    none: ['원국과 크게 부딪히지 않는 담백한 흐름', '부딪힘이 적은 구간 — 기본 루틴으로 성과 내기', '잔잔한 흐름 — 하던 일의 속도를 유지하기', '큰 파도 없는 구간 — 평소 하던 일을 이어 가기 좋음', '마찰이 적은 때 — 꾸준함이 가장 큰 힘'],
    etc: ['원국과 얽히는 구간 — 조건과 순서를 한 번 더 확인하기', '관계가 얽히는 구간 — 서두르지 말고 확인하기']
  };

  function guideChecks(rel, span, salt, order) {
    var out = [];
    if (!rel) return out;
    if (rel.chung.length) out.push(pickRot(REL_CHECK_BANK.chung, salt + 'gc', order));
    if (rel.hap.length) out.push(pickRot(REL_CHECK_BANK.hap, salt + 'gh', order));
    if (rel.hyeong.length) out.push(pickRot(REL_CHECK_BANK.hyeong, salt + 'gy', order));
    if (!rel.hasAny) out.push(pickRot(REL_CHECK_BANK.none, salt + 'gn', order));
    if (!out.length) out.push(pickRot(REL_CHECK_BANK.etc, salt + 'ge', order));
    return uniq(out).slice(0, span === 'day' ? 1 : 2);
  }

  function guideFn(analysis, rel, stemGod, branchGod, span, ctx) {
    var f = factsOf(analysis);
    var salt = ((ctx && ctx.salt) || (f.dayKo + f.monthKo)) + '|' + ((ctx && ctx.key) || '');
    var order = (ctx && ctx.order) || 0;
    var g1 = groupOf(stemGod), g2 = groupOf(branchGod);
    var groups = uniq([g1, g2]);
    var doArr = [], avoidArr = [];
    groups.forEach(function (g, gi) {
      if (GROUP_DO_BANK[g]) doArr.push(pickRot(GROUP_DO_BANK[g], salt + '|' + g, order + gi));
      if (GROUP_AVOID_BANK[g]) avoidArr.push(pickRot(GROUP_AVOID_BANK[g], salt + '|' + g, order + gi));
    });
    if (rel) {
      if (rel.chung.length) {
        doArr.push(pickRot(REL_DO_BANK.chung, salt + 'c', order));
        avoidArr.push(pickRot(REL_AVOID_BANK.chung, salt + 'c', order));
      }
      if (rel.hyeong.length) {
        doArr.push(pickRot(REL_DO_BANK.hyeong, salt + 'y', order));
        avoidArr.push(pickRot(REL_AVOID_BANK.hyeong, salt + 'y', order));
      }
      if (rel.pa.length || rel.hae.length) {
        doArr.push(pickRot(REL_DO_BANK.paehae, salt + 'p', order));
        avoidArr.push(pickRot(REL_AVOID_BANK.paehae, salt + 'p', order));
      }
      if (rel.hap.length >= 2) {
        doArr.push(pickRot(REL_DO_BANK.hap2, salt + 'h', order));
        avoidArr.push(pickRot(REL_AVOID_BANK.hap2, salt + 'h', order));
      }
      if (!rel.hasAny) doArr.push(pickRot(REL_DO_BANK.none, salt + 'n', order));
    }
    /* 사람의 용신 오행을 일상에 옮기는 한 가지 — 앞쪽에 두어 화면에 늘 보이게 한다(v2.5). */
    var yongDo = (f.yongEl && PERSON_DO_BANK[f.yongEl]) ? pickRot(PERSON_DO_BANK[f.yongEl], salt + 'yd', order) : '';
    doArr = uniq(doArr);
    if (yongDo) {
      doArr = doArr.filter(function (x) { return x !== yongDo; });
      doArr.splice(Math.min(1, doArr.length), 0, yongDo);
    }
    doArr = uniq(doArr).slice(0, span === 'day' ? 2 : 3);
    avoidArr = uniq(avoidArr).slice(0, span === 'day' ? 2 : 3);
    if (!avoidArr.length) avoidArr.push(pickRot(AVOID_FILLER, salt + 'af', order));
    return { do: doArr, avoid: avoidArr, checks: guideChecks(rel, span, salt, order) };
  }

  /* ---------- 원국과 얽히는 구간의 점검 (대운·세운·월운·신년) ---------- */
  var CHECK_BANK = {
    dayChung: ['생활 리듬과 가까운 관계가 흔들리기 쉬운 구간 — 수면·식사·약속의 기본을 먼저 지키기', '가까운 사이의 리듬이 바뀌기 쉬운 구간 — 일정표를 먼저 맞춰 보기', '가까운 사람과 부딪히기 쉬운 때 — 말투를 한 번 더 다듬기', '생활 환경이 바뀌기 쉬운 구간 — 잠·밥 시간부터 지키기'],
    monthChung: ['일과 역할의 기준이 바뀌기 쉬운 구간 — 직함보다 실제로 하는 일을 확인하기', '조직 안의 역할이 바뀌기 쉬운 구간 — 맡은 일의 범위를 글로 확인하기', '일자리 조건이 흔들리기 쉬운 때 — 계약 내용을 다시 읽기', '업무 환경이 바뀌기 쉬운 구간 — 바뀐 일정을 문서로 남기기'],
    hyeong: ['서류·계약·말실수를 줄이는 점검 — 구두 약속은 기록으로 남기기', '절차와 말투를 한 번 더 다듬는 구간 — 계약 문구를 다시 읽기', '규칙을 확인하는 구간 — 서류를 읽고 서명하기', '말이 앞서기 쉬운 때 — 한 번 더 읽고 전하기'],
    paehae: ['약속이 어긋나기 쉬운 구간 — 조건과 일정을 한 번 더 확인하기', '작은 오해가 쌓이기 쉬운 구간 — 애매한 부탁은 글로 남기기', '날짜가 틀어지기 쉬운 때 — 약속 시간을 다시 확인하기', '조건이 바뀌기 쉬운 구간 — 구두 약속은 글로 남기기'],
    multi: ['변동이 겹치는 구간 — 이사·계약·큰 지출은 결정 전에 하루 이상 두고 보기', '바뀌는 일이 겹치는 구간 — 큰 지출은 하루 뒤에 다시 보기', '여러 일이 한꺼번에 바뀌는 때 — 큰 결정은 미루고 기록부터 남기기'],
    fitGood: ['용신과 겹치는 구간 — 미뤄 둔 학습·정리·지원을 실제 일정에 넣어 보기', '내게 맞는 기운이 드는 구간 — 미뤄 둔 일 하나를 이번 안에 끝내기', '힘이 실리는 구간 — 시작해 두고 싶던 일을 일정에 넣기', '잘 맞는 기운이 도는 때 — 준비해 둔 일을 꺼내 움직이기'],
    fitBad: ['기신과 겹치는 구간 — 새로 벌이기보다 회복·정비에 시간을 배정하기', '버거운 기운이 드는 구간 — 지출과 약속을 줄이고 잠·식사 시간부터 지키기', '힘이 새기 쉬운 구간 — 할 일의 수를 줄이고 정리부터 하기', '속도를 줄이는 게 좋은 구간 — 미뤄 둔 정리에 시간 쓰기'],
    fitMix: ['용신과 기신이 섞인 구간 — 벌이는 일과 지키는 일을 분리해 관리하기', '되는 일과 버거운 일이 섞임 — 먼저 끝낼 것 하나만 고르기', '도움과 부담이 함께 오는 때 — 할 일과 미룰 일을 나눠 두기', '좋고 나쁨이 섞인 구간 — 순서를 정해 둔 대로 진행하기']
  };
  var GROUP_CHECK_BANK = {
    비겁: ['공동 비용과 경쟁 관계를 숫자로 정리하기', '함께 쓰는 돈의 몫을 먼저 적어 두기', '역할이 겹치는 일은 나눠 맡기', '비교보다 내 속도에 맞춘 계획 세우기'],
    식상: ['만들고 있는 것을 하나 끝내 남기기', '벌인 일의 수를 세어 보고 둘만 남기기', '아이디어 하나를 글로 남기기', '하고 싶은 말은 세 줄로 정리하기'],
    재성: ['현금 흐름표를 월 1회 확인하기', '고정 지출 항목을 세 줄로 줄여 적기', '씀씀이를 한 달에 한 번 숫자로 정리하기', '결제 내역을 주 1회 확인하기'],
    관성: ['책임 범위를 넘겨받지 않도록 경계를 정하기', '약속한 마감을 달력에 먼저 적기', '맡은 일의 조건을 확인하고 시작하기', '해야 할 일의 우선순위를 셋으로 줄이기'],
    인성: ['배움에 쓸 고정 시간을 확보하기', '모아 둔 자료를 한 장으로 정리하기', '배운 것 하나를 실제로 써 볼 자리 찾기', '읽어 둔 자료 하나를 요약해 보기']
  };
  var HAP2_CHECK = ['여러 기운이 한 방향으로 묶이는 구간 — 한 가지에 집중할수록 효과가 큼', '사람과 일이 같은 방향으로 모이는 구간 — 한 가지부터 차례로 하기', '기운이 겹쳐 힘이 모이는 때 — 우선순위 하나만 남기기'];
  var NONE_CHECK = ['운의 간지가 원국과 크게 얽히지 않는 구간 — 기본 루틴이 성과를 만듦', '부딪힘이 적은 구간 — 하던 루틴을 그대로 지키기', '잔잔한 흐름 — 일정과 습관을 정돈하기 좋은 때'];
  var YEAR_QUIET = ['크게 부딪히는 관계가 적은 해 — 미뤄 둔 일을 조용히 진행하기 좋음', '올해는 원국과 부딪힘이 적어 — 해 두고 싶던 일을 차례로 꺼내기 좋음', '큰 변동이 적은 해 — 꾸준히 해 온 일을 이어 가기 좋음'];

  function checksFn(analysis, rel, fit, theme, span, ctx) {
    var f = factsOf(analysis);
    var salt = ((ctx && ctx.salt) || (f.dayKo + f.monthKo)) + '|' + ((ctx && ctx.key) || '');
    var order = (ctx && ctx.order) || 0;
    var out = [];
    var day = null, month = null;
    (analysis && analysis.pillars || []).forEach(function (p) { if (p.pos === '일') day = p; if (p.pos === '월') month = p; });
    if (rel) {
      if (day && rel.chung.some(function (x) { return x.with.indexOf('일주') === 0; })) out.push(pickRot(CHECK_BANK.dayChung, salt + 'd', order));
      if (month && rel.chung.some(function (x) { return x.with.indexOf('월주') === 0; })) out.push(pickRot(CHECK_BANK.monthChung, salt + 'm', order));
      if (rel.hyeong.length) out.push(pickRot(CHECK_BANK.hyeong, salt + 'h', order));
      if (rel.pa.length || rel.hae.length) out.push(pickRot(CHECK_BANK.paehae, salt + 'p', order));
      if (rel.chung.length + rel.hyeong.length >= 2) out.push(pickRot(CHECK_BANK.multi, salt + 'x', order));
      if (fit && fit.verdict === '부합') out.push(pickRot(CHECK_BANK.fitGood, salt + 'fg', order));
      else if (fit && fit.verdict === '어긋남') out.push(pickRot(CHECK_BANK.fitBad, salt + 'fb', order));
      else if (fit && fit.verdict === '혼재') out.push(pickRot(CHECK_BANK.fitMix, salt + 'fm', order));
    }
    var g = groupOf((theme && theme.stemGod) || '');
    if (g && GROUP_CHECK_BANK[g]) out.push(pickRot(GROUP_CHECK_BANK[g], salt + '|' + g, order));
    if (rel && rel.hap.length >= 2) out.push(pickRot(HAP2_CHECK, salt + 'h2', order));
    if (rel && !rel.hasAny) out.push(pickRot(NONE_CHECK, salt + 'n0', order));
    if (rel && span === 'year' && rel.chung.length === 0 && rel.hyeong.length === 0 && rel.pa.length === 0) {
      out.push(pickRot(YEAR_QUIET, salt + 'yq', order));
    }
    return uniq(out).slice(0, 4);
  }

  /* ---------- 시기 분위기 문장 끝에 원국 값 한 줄 (v2.5) ---------- */
  function themeExtraFn(analysis, theme, ctx) {
    var f = factsOf(analysis || {});
    if (!f.top || !theme) return '';
    var salt = (f.dayKo + f.monthKo) + '|' + (theme.title || '') + '|' + ((ctx && ctx.key) || '') + '|' + ((ctx && ctx.span) || '');
    var order = (ctx && ctx.order) || 0;
    var bank = [
      '평소 ' + GROUP_PLAIN[f.top] + ' 쪽이 강한 사주(' + pct(f.topRatio) + ')라, 이 흐름도 그 방식으로 풀면 수월합니다.',
      '가장 약한 ' + f.low + '(' + pct(f.lowRatio) + ') 영역은 새로 만들지 말고, 강한 ' + f.top + ' 쪽에 힘을 몰아 주세요.',
      '원국의 힘은 ' + (STRENGTH_WORD[f.strength] || '고른 편') + '이라, 무리한 확장보다 ' + (GROUP_USE[f.top] || '하던 일') + '에서의 강점을 다듬는 쪽이 맞습니다.',
      (f.yongEl ? '내게 필요한 기운인 ' + f.yongEl + jEul(f.yongEl) + ' 일상 습관 하나로 옮겨 두면, 이 시기의 변동을 다루기 쉬워집니다.' : '지금의 루틴을 하나만 정해 두면 이 시기의 변동을 다루기 쉬워집니다.'),
      '강점 ' + f.top + '(' + pct(f.topRatio) + ')를 살리는 선택이 이 시기에 더 잘 남습니다.'
    ];
    return pickRot(bank, salt, order);
  }

  /* ================================================================
   * 3) 오늘의 한 줄 (오늘의 운세 · 오늘의 한마디)
   * ================================================================ */
  var DAY_LEAD = [
    '오늘은 {name}이 함께 오는 날이에요.',
    '오늘은 {name}이 들어오는 날이에요.',
    '오늘은 {name}이 도는 날이에요.'
  ];
  var DAY_REL_BANK = {
    chung: ['흐름이 한 번 끊기는 날이라 확정보다 확인이 나아요', '일정이 중간에 바뀌기 쉬운 날이라 여유를 조금 남겨 두세요', '한 번 더 확인하면 실수가 줄어드는 날이에요', '예정이 틀어지기 쉬운 날이라 여유 시간을 남겨 두세요', '바뀌는 일이 있으면 기록으로 남기기 좋은 날이에요'],
    hap: ['사람과 일이 묶이기 쉬운 날이라 조건을 분명히 하면 좋아요', '약속과 일이 한 방향으로 묶이는 날이라 역할을 먼저 나눠 두세요', '사람을 통해 일이 풀리기 쉬운 날이라 연락을 한 번 보내 보세요', '인연이 닿는 날이라 고마운 마음을 한 번 전해 보세요', '함께하는 일이 잘 풀리기 쉬운 날이라 역할을 나눠 두면 좋아요'],
    hyeong: ['말과 서류에서 마찰이 생기기 쉬우니 한 번 더 보세요', '서류와 말투를 한 번 더 확인하면 편한 날이에요', '절차를 건너뛰지 말고 순서대로 하면 편한 날이에요', '말이 앞서기 쉬운 날이라 한 박자 두고 말해 보세요', '규칙이나 절차를 한 번 더 확인하면 편한 날이에요'],
    paehae: ['약속이 어긋나기 쉬운 날이라 기록으로 남기세요', '조건이 바뀌기 쉬운 날이라 구두 약속은 글로 남겨 두세요', '작은 오해가 생기기 쉬운 날이라 한 번 더 물어보세요', '날짜와 조건을 다시 확인하면 편한 날이에요', '괜찮다고 넘기지 말고 한 번 더 짚어 보세요'],
    none: ['내 사주와 크게 부딪히지 않는 담백한 날이에요. 미뤄 둔 일을 정리하기 좋아요', '평소 흐름이 그대로 이어지는 날이라 하던 일을 같은 속도로 해도 좋아요', '특별히 부딪히는 기운이 없어 기본 루틴을 지키기 좋은 날이에요', '잔잔한 흐름이라 하던 일의 순서를 그대로 이어 가기 좋아요', '큰 파도가 없는 날이라 평소의 루틴이 힘이 돼요']
  };
  var DAY_GROUP_BANK = {
    비겁: ['내 기준을 세우기 좋은 날이라, 결정 하나를 직접 정해 보세요.', '내 몫을 먼저 말해 두면 편한 날이에요.', '내 일의 순서를 내 방식대로 정해 보기 좋은 날이에요.'],
    식상: ['생각을 꺼내 보기 좋은 날이라, 하나를 글로 남겨 보세요.', '만들어 둔 것을 하나 밖으로 꺼내 보기 좋은 날이에요.', '하고 싶었던 말 하나를 정리해서 전해 보기 좋은 날이에요.'],
    재성: ['돈과 숫자를 확인하기 좋은 날이라, 지출 한 줄을 적어 보세요.', '들어오고 나가는 돈을 세어 보기 좋은 날이에요.', '고정 지출 하나를 점검해 보기 좋은 날이에요.'],
    관성: ['역할과 약속을 정리하기 좋은 날이라, 마감을 한 번 확인하세요.', '해야 할 일의 순서를 적어 두면 편한 날이에요.', '약속한 일 하나를 끝내 두면 편한 날이에요.'],
    인성: ['배우고 정리하기 좋은 날이라, 읽어 둔 자료를 한 장으로 요약해 보세요.', '조용히 정리할 시간을 10분 두면 좋은 날이에요.', '배운 것 하나를 꺼내 써 보기 좋은 날이에요.'],
    _default: ['하던 일의 순서를 한 번 확인해 보세요.', '오늘 할 일 하나를 먼저 정해 보세요.']
  };
  var DAY_YONG_BANK = {
    목: ['새로운 일은 아침에 먼저 꺼내 보세요.', '오늘 처음 하는 일을 하나 두면 기운이 살아나요.', '새로운 일 하나를 천천히 시작해 보세요.', '배우고 싶던 것 하나를 오늘 펼쳐 보세요.'],
    화: ['따뜻한 말 한마디를 먼저 건네 보세요.', '표정이나 말로 먼저 표현해 보면 풀리는 날이에요.', '고마운 마음 한 번을 말로 전해 보세요.', '밝은 사람과 짧게라도 이야기 나눠 보세요.'],
    토: ['같은 시간에 하는 루틴을 지켜 보세요.', '밥·잠 시간을 평소대로 맞추면 편한 날이에요.', '하루 한 번 천천히 걷는 시간을 만들어 보세요.', '중간에 쉬는 시간을 정해 두면 편해요.'],
    금: ['기준을 하나 정해 정리해 보세요.', '오늘 안에 끝낼 일을 하나만 골라 마무리해 보세요.', '미뤄 둔 물건 하나를 정리해 보세요.', '할 일과 안 해도 될 일을 나눠 보세요.'],
    수: ['조용히 생각할 시간 30분을 따로 두어 보세요.', '정보를 정리하고 흘려보내는 시간을 가져 보세요.', '말하기 전에 잠깐 멈춰 생각해 보세요.', '혼자만의 시간을 10분이라도 확보해 보세요.']
  };
  var DAY_FIT_BANK = {
    good: ['게다가 내게 잘 맞는 기운이 오는 날이라, 미뤄 둔 작은 일 하나를 처리하기 좋아요.', '오늘은 내게 맞는 기운이 함께 와서, 미뤄 둔 일을 꺼내기 좋아요.', '흐름이 내게 잘 맞는 날이라, 작게 시작한 일이 잘 붙어요.'],
    bad: ['게다가 내게 버거운 기운이 오는 날이라, 새로 시작하기보다 정리와 회복에 시간을 쓰는 편이 나아요.', '오늘은 버거운 기운이 함께 와서, 큰 결정보다 정리와 휴식을 먼저 챙기세요.', '흐름이 무거울 수 있는 날이라, 하던 일 하나만 다듬어도 충분해요.']
  };
  function dayLineFn(rel, flow, fit, analysis, ctx) {
    var f = factsOf(analysis);
    var salt = ((ctx && ctx.salt) || (f.dayKo + f.monthKo)) + '|' + ((ctx && ctx.key) || '');
    var order = (ctx && ctx.order) || 0;
    var E = NH.SajuEasy;
    var name;
    if (E) {
      var a = E.godEasy(flow.stem), b = E.godEasy(flow.branch);
      name = a + (b && b !== a ? '과 ' + b : '');
    } else {
      name = flow.stem + '·' + flow.branch + '의 기운';
    }
    var relSents = [];
    if (rel && rel.chung.length) relSents.push(pickRot(DAY_REL_BANK.chung, salt + 'c', order));
    if (rel && rel.hap.length) relSents.push(pickRot(DAY_REL_BANK.hap, salt + 'h', order));
    if (rel && rel.hyeong.length) relSents.push(pickRot(DAY_REL_BANK.hyeong, salt + 'y', order));
    if (rel && (rel.pa.length || rel.hae.length)) relSents.push(pickRot(DAY_REL_BANK.paehae, salt + 'p', order));
    if (!relSents.length) relSents.push(pickRot(DAY_REL_BANK.none, salt + 'n', order));
    var g = groupOf(flow.stem) || groupOf(flow.branch);
    var personal = pickRot(DAY_GROUP_BANK[g] || DAY_GROUP_BANK._default, salt + 'g', order);
    var tail = '';
    if (fit && (fit.verdict === '부합' || fit.verdict === '부분 부합')) tail = pickRot(DAY_FIT_BANK.good, salt + 'f', order);
    else if (fit && (fit.verdict === '어긋남' || fit.verdict === '견제')) tail = pickRot(DAY_FIT_BANK.bad, salt + 'f', order);
    else if (f.yongEl && DAY_YONG_BANK[f.yongEl]) tail = pickRot(DAY_YONG_BANK[f.yongEl], salt + 'y', order);
    /* v2.5 — 4문장 안으로 줄인다: 도입 + 관계 1문장 + 오늘 할 일 + (맞는/버거운 날 안내 또는 필요 기운 습관) */
    var lead = pickRot(DAY_LEAD, salt + 'l', order).replace(/\{name\}/g, name);
    var parts = [lead, relSents[0], personal];
    if (tail) parts.push(tail);
    return parts.map(function (s) { return String(s).replace(/[.?!]\s*$/, ''); }).join('. ') + '.';
  }

  /* ================================================================
   * 4) 신년운세 — 달 이유 · 반기 문단 · 4포인트 · 한마디
   * ================================================================ */
  var FIT_WORD = { '부합': '잘 맞는', '부분 부합': '조금 맞는', '혼재': '섞인', '어긋남': '버거운', '견제': '힘이 새는', '중립': '평범한' };
  function fitWord(v) { return FIT_WORD[v] || (v || ''); }

  function monthWhyFn(it, tone, analysis, ctx) {
    var f = factsOf(analysis || {});
    var salt = ((ctx && ctx.salt) || (f.dayKo + f.monthKo)) + '|' + (it.month || '') + '|' + tone;
    var order = (ctx && ctx.order) || 0;
    var parts = [];
    var v = it.fit && it.fit.verdict;
    var rel = it.relations || {};
    var hap = (rel.hap || []).length, chung = (rel.chung || []).length, hyeong = (rel.hyeong || []).length;
    var pa = (rel.pa || []).length || (rel.hae || []).length;
    var dol = (it.guide && it.guide.do) || [];
    var doPick = dol.length ? pickRot(dol, salt + '|do', 0) : '';
    if (tone === 'good') {
      var goodLead = (v === '부합' || v === '부분 부합')
        ? ['내게 ' + fitWord(v) + ' 기운이 와요.', '이 달은 내게 ' + fitWord(v) + ' 기운이 들어와요.', '힘이 좀 더 실리는 달이에요.', '내게 ' + fitWord(v) + ' 기운이 함께해요.', '흐름이 내게 ' + fitWord(v) + ' 쪽으로 기울어요.']
        : ['크게 부딪히는 기운은 아니에요.', '세게 밀지는 않지만 흐름은 무난해요.', '부딪힘 없이 지나가는 달이에요.', '잔잔하게 지나가는 달이에요.', '힘이 세게 오르내리지 않는 달이에요.'];
      parts.push(pickRot(goodLead, salt, order));
      if (hap >= 2) parts.push(pickRot(['사람과 일이 한 방향으로 묶이기 쉬워요.', '일과 사람이 한 방향으로 묶이는 달이에요.', '여러 일이 한 방향으로 모이기 쉬워요.'], salt + 'r', order));
      else if (hap === 1) parts.push(pickRot(['원국과 묶이는 관계가 하나 있어요.', '한 가지 일이 원국과 이어져 풀려요.', '사람이나 일 하나가 원국과 이어져요.'], salt + 'r', order));
      else parts.push(pickRot(['원국과 크게 부딪히지 않아요.', '원국과 얽히는 관계가 적어 담백해요.', '원국과 부딪히는 자리가 거의 없어요.'], salt + 'r', order));
      if (doPick) {
        parts.push(pickRot([
          '이 달에는 ' + doPick + ' 좋아요.',
          '이 달 안에 ' + doPick + ' 좋아요.',
          '이 달에는 ' + doPick + '가 먼저예요.',
          '이 달에는 ' + doPick + '를 먼저 해 보세요.',
          '이 달 안에 ' + doPick + '를 해 두면 좋아요.'
        ], salt + 'd', order));
      } else {
        parts.push(pickRot(['미뤄 둔 일을 일정에 넣기 좋아요.', '미뤄 둔 연락이나 정리 하나를 꺼내기 좋은 달이에요.', '작은 일 하나를 끝내 두기 좋은 달이에요.'], salt + 'd', order));
      }
    } else {
      var badLead = (v === '어긋남' || v === '견제')
        ? ['내게 ' + fitWord(v) + ' 기운이 와요.', '이 달은 내게 ' + fitWord(v) + ' 기운이 들어와요.', '속도를 줄이는 게 이로운 달이에요.', '내게 ' + fitWord(v) + ' 기운이 함께해요.', '힘이 빠지기 쉬운 달이에요.']
        : ['기운이 세게 밀지는 않아요.', '크게 흔들리지는 않는 달이에요.', '부딪힘이 크지 않은 달이에요.', '잔잔하지만 조금 조심할 달이에요.', '흐름이 크게 요동하지는 않아요.'];
      parts.push(pickRot(badLead, salt, order));
      if (chung) parts.push(pickRot(['원국과 부딪히는 관계가 있어요.', '원국과 부딪히는 자리가 있어 일정이 흔들리기 쉬워요.', '원국과 부딪히는 자리가 하나 있어요.'], salt + 'r', order));
      else if (hyeong) parts.push(pickRot(['서류·말에서 마찰이 생기기 쉬워요.', '서류와 말투에서 걸리는 일이 생기기 쉬워요.', '절차나 말투에서 걸리는 일이 생기기 쉬워요.'], salt + 'r', order));
      else if (pa) parts.push(pickRot(['약속이 어긋나기 쉬워요.', '약속 시간이나 조건이 틀어지기 쉬워요.', '작은 약속이 어긋나기 쉬워요.'], salt + 'r', order));
      else parts.push(pickRot(['뚜렷하게 부딪히는 관계는 적어요.', '원국과 크게 부딪히는 자리는 없어요.', '원국과 얽히는 관계가 거의 없어요.'], salt + 'r', order));
      parts.push(pickRot([
        '큰 결정은 하루 두고 보고, 계약·이사는 서두르지 마세요.',
        '계약과 이사는 하루 묵혀 두고 확인하세요.',
        '중요한 결정은 하루 뒤에 다시 보고 정하세요.',
        '서두른 결정은 하루만 미뤄 두고 다시 보세요.',
        '바쁜 마음이 들면 하루 뒤에 다시 확인하세요.'
      ], salt + 'e', order));
    }
    return parts.join(' ');
  }

  var HALF_LEAD = {
    favor: ['{label}는 내게 잘 맞는 기운이 이어져요.', '{label}는 힘이 실리는 달이 많아요.', '{label}는 내게 맞는 달이 앞쪽에 몰려 있어요.', '{label}는 내게 잘 맞는 달이 넉넉해요.', '{label}는 흐름이 순하게 이어져요.'],
    against: ['{label}는 내게 버거운 기운이 자주 와요.', '{label}는 속도를 줄여야 하는 달이 많아요.', '{label}는 버거운 달이 섞여 있어 계획을 여유 있게 잡는 편이 좋아요.', '{label}는 쉬어 가는 달이 많아요.', '{label}는 힘이 빠지기 쉬운 달이 이어져요.'],
    mixed: ['{label}는 좋은 기운과 버거운 기운이 섞여 와요.', '{label}는 되는 달과 버거운 달이 번갈아 와요.', '{label}는 밀어붙일 달과 쉬어 갈 달이 함께 있어요.', '{label}는 좋은 달과 조심할 달이 고루 섞여 있어요.', '{label}는 흐름이 오르내리는 달이 뒤섞여 있어요.']
  };
  var HALF_BODY = {
    비겁: ['이 기간에는 내 힘으로 밀어붙이는 일이 많아요.', '이 기간에는 역할이 겹치는 일이 늘어요.', '이 기간에는 혼자 결정할 자리가 많아져요.', '이 기간에는 내 몫을 챙길 일이 늘어요.', '이 기간에는 경쟁보다 분업이 필요한 일이 생겨요.'],
    식상: ['이 기간에는 만들어 내고 표현하는 일이 많아요.', '이 기간에는 결과물을 밖으로 꺼내는 일이 늘어요.', '이 기간에는 아이디어를 밖으로 보여 줄 자리가 생겨요.', '이 기간에는 말과 글로 표현할 일이 늘어요.', '이 기간에는 만들던 것을 마무리할 기회가 와요.'],
    재성: ['이 기간에는 현실의 숫자를 다루는 일이 많아요.', '이 기간에는 돈과 조건을 확인할 일이 늘어요.', '이 기간에는 계약과 비용을 따질 일이 많아져요.', '이 기간에는 지출과 수입을 정리할 일이 생겨요.', '이 기간에는 결과와 성과를 숫자로 볼 일이 늘어요.'],
    관성: ['이 기간에는 역할과 책임을 지는 일이 많아요.', '이 기간에는 맡는 일의 범위가 커져요.', '이 기간에는 기준과 절차를 맞출 일이 늘어요.', '이 기간에는 약속과 마감을 챙길 일이 많아요.', '이 기간에는 책임의 범위를 정할 일이 생겨요.'],
    인성: ['이 기간에는 배우고 정리하는 일이 많아요.', '이 기간에는 공부하거나 자료를 정리할 일이 늘어요.', '이 기간에는 자격과 문서를 챙길 일이 생겨요.', '이 기간에는 모아 둔 것을 꺼내 쓸 일이 늘어요.', '이 기간에는 배운 것을 정리할 시간이 생겨요.'],
    _default: ['이 기간에는 하던 일을 이어 가는 흐름이에요.', '이 기간에는 익숙한 일의 순서를 다듬는 흐름이에요.', '이 기간에는 평소 하던 방식이 그대로 이어져요.', '이 기간에는 하던 일의 속도를 유지하는 흐름이에요.']
  };
  function halfParts(info, analysis) {
    var label = info.label;
    var fam = (info.favor >= 3 && info.favor > info.against) ? 'favor'
      : (info.against >= 3 && info.against > info.favor) ? 'against' : 'mixed';
    var f = factsOf(analysis || {});
    var salt = (f.dayKo + f.monthKo) + '|' + label;
    var lead = pickRot(HALF_LEAD[fam], salt + 'l', 0).replace(/\{label\}/g, label);
    var body = pickRot(HALF_BODY[info.dominant] || HALF_BODY._default, salt + 'b', 0);
    return { lead: lead, body: body };
  }

  function pointExtraFn(key, analysis, result, seun, gc) {
    var f = factsOf(analysis || {});
    try {
      if (key === '일') {
        return '평소 ' + (GROUP_PLAIN[f.top] || '') + ' 쪽이 ' + pct(f.topRatio) + '로 가장 두터우니, 올해 맡는 역할도 그 강점을 살려 풀어 보세요.';
      }
      if (key === '돈') {
        var j = (gc && gc['정재']) || 0, p = (gc && gc['편재']) || 0;
        var jae = (f.g && f.g['재성']) || 0;
        if (j && p) return '원국에는 꾸준한 수입 쪽 글자가 ' + j + '개, 기회 쪽 글자가 ' + p + '개 있고, 재물 쪽 기운은 ' + pct(jae) + '예요.';
        if (j) return '원국에는 꾸준한 수입 쪽 글자가 ' + j + '개 있고 기회 쪽 글자는 없어요. 재물 쪽 기운은 ' + pct(jae) + '예요.';
        if (p) return '원국에는 기회 쪽 글자가 ' + p + '개 있고 꾸준한 수입 쪽 글자는 없어요. 재물 쪽 기운은 ' + pct(jae) + '예요.';
        return '원국에는 꾸준한 수입 쪽과 기회 쪽 글자가 모두 없어요. 재물 쪽 기운은 ' + pct(jae) + '예요.';
      }
      if (key === '사랑') {
        var MR = NH.Manseryeok;
        var br = (result && result.pillars && result.pillars.day) ? MR.BRANCHES[result.pillars.day.branch].ko : '';
        return '일지 ' + br + ' 자리가 가까운 사이의 리듬을 정하니, 기대와 다를 때는 그날 짧게 물어보세요.';
      }
      if (key === '건강') {
        var tw = TEMP_WORD[f.temp] || '온화한';
        var habit = f.temp === '한' ? '몸을 데우는 가벼운 움직임' : f.temp === '열' ? '식히고 쉬는 시간' : '잠자는 시간 일정하게 맞추기';
        return '원국은 ' + tw + ' 기운이 도는 사주라, ' + habit + jEul(habit) + ' 먼저 챙기세요.';
      }
    } catch (e) { return ''; }
    return '';
  }

  function wordLineFn(base, analysis) {
    var f = factsOf(analysis || {});
    if (!base) return base || '';
    if (!GROUP_DO_WORD[f.top]) return base;
    var salt = (f.dayKo + f.monthKo) + '|word';
    var tail = pickRot([
      ' — 올해는 ' + GROUP_DO_WORD[f.top] + '에 힘을 주세요',
      ' — 올해는 ' + GROUP_DO_WORD[f.top] + ' 쪽에 무게를 두세요',
      ' — 올해는 ' + GROUP_DO_WORD[f.top] + '부터 챙겨 보세요'
    ], salt, 0);
    return base + tail;
  }

  /* ================================================================
   * 5) 궁합 — 반대 가능성(9항목)을 두 사람 값으로 갈라 쓴다
   * ================================================================ */
  function compatCounters(res) {
    if (!res || !res.ok || !res.cards) return;
    var c = res.cards, A = res.a || {}, B = res.b || {};
    var salt = (A.dayKo || '') + (B.dayKo || '') + (A.pillars && A.pillars.day || '') + (B.pillars && B.pillars.day || '');
    function bank(key, arr) {
      if (c[key] && arr && arr.length) c[key].counter = pickRot(arr, salt + key, 0);
    }
    var st = (c.dayStem && c.dayStem.relation) || {};
    var stName = st.name || '';
    bank('dayStem', [
      '두 일간의 관계(' + stName + ')는 첫인상에 크게 작용하지만, 오래 가는 힘은 대화 규칙에서 나옵니다.',
      '일간 ' + (A.dayKo || '') + '·' + (B.dayKo || '') + '의 관계는 기운의 시작점일 뿐, 실제 관계의 방향을 정하지 않습니다.',
      '일간의 ' + stName + '은 첫인상의 결일 뿐, 오래 가는 힘은 두 사람이 정하는 대화 규칙에서 나옵니다.'
    ]);
    var brRel = (c.dayBranch && c.dayBranch.relations) || [];
    var brNames = brRel.map(function (r) { return r.name; }).join('·');
    bank('dayBranch', brRel.length ? [
      '일지 ' + brNames + jEun(brNames) + ' 가까운 생활에서 부딪힐 수 있는 자리예요. 생활 규칙을 어떻게 합의하느냐가 더 큰 변수입니다.',
      '일지 ' + brNames + jI(brNames) + ' 있어도 함께 사는 방식을 맞춰 가면 충돌은 줄어듭니다. 시간·공간 규칙을 먼저 이야기해 보세요.'
    ] : [
      '일지에 뚜렷한 관계가 없어도 생활 방식의 차이는 대화로 맞춰야 합니다. 규칙을 정해 두면 훨씬 편해집니다.',
      '일지 관계가 단순하다는 것은 부딪힘이 적다는 뜻일 뿐, 생활 규칙을 정하지 않아도 된다는 뜻은 아닙니다.'
    ]);
    /* v2.5 — 남은 1항목(시지)도 두 사람의 시지 값으로 갈라 쓴다. 출생시간을 모르면 기존 안내. */
    var hbCard = c.hourBranch || {};
    var hbRel = hbCard.relations || [];
    var hbNames = hbRel.map(function (r) { return r.name; }).join('·');
    var ha = (A.pillars && A.pillars.hour) || '', hb = (B.pillars && B.pillars.hour) || '';
    if (hbCard.skipped || !ha || !hb) {
      bank('hourBranch', [
        '시지는 출생시간 정확도에 따라 달라지므로 다른 항목보다 근거 강도를 낮게 봅니다.',
        '속마음 자리는 출생시간을 정확히 알아야 믿을 수 있어요. 시각이 아리송하면 이 항목은 가볍게 보세요.'
      ]);
    } else if (hbRel.length) {
      bank('hourBranch', [
        'A 시지 ' + ha + '·B 시지 ' + hb + '의 ' + hbNames + ' 관계는 출생시간이 정확할 때만 의미가 있어 근거 강도를 낮게 봅니다.',
        '시지 ' + hbNames + jEun(hbNames) + ' 출생 시각이 조금만 달라도 바뀌는 자리라 다른 항목보다 근거 강도를 낮게 봅니다. 시각이 아리송하면 가볍게 보세요.'
      ]);
    } else {
      bank('hourBranch', [
        'A 시지 ' + ha + '·B 시지 ' + hb + ' 사이에는 뚜렷한 관계가 없지만, 출생시간 정확도에 따라 달라지므로 근거 강도를 낮게 봅니다.',
        '시지 ' + ha + '·' + hb + ' 조합은 뚜렷한 합·충이 없고 출생 시각이 정확할 때만 믿을 수 있어 가볍게 보세요.'
      ]);
    }
    var el = (c.elements && c.elements.detail) || {};
    var nComp = (el.complement || []).length, nExc = (el.excess || []).length;
    bank('elements', [
      '오행 보완 ' + nComp + '개·겹침 ' + nExc + '개는 구조 비교일 뿐, 실제 역할 분담에 따라 달라집니다. 부족한 기운을 상대가 다 채워 준다고 단정하지 않습니다.',
      '오행의 보완은 생활 속 역할 분담과 다를 수 있습니다. ' + (nComp ? '채워 주는 부분은 고마움을 말로 확인해 보세요.' : '겹치는 기운은 외부의 다른 관점으로 균형을 맞춰 보세요.')
    ]);
    var tgTo = (c.tenGods && c.tenGods.toA) || '', tgBo = (c.tenGods && c.tenGods.toB) || '';
    bank('tenGods', [
      'A가 B를 ' + tgTo + jRo(tgTo) + ', B가 A를 ' + tgBo + jRo(tgBo) + ' 본다는 것은 첫인상의 결에 가깝습니다. 오래된 관계에서는 실제 역할이 더 크게 작용합니다.',
      '서로를 ' + tgTo + '·' + tgBo + jRo(tgBo) + ' 느끼는 것은 시작의 인상일 뿐입니다. 관계가 길어질수록 역할과 경험이 더 큰 변수가 됩니다.'
    ]);
    var ga = A.topGroup || '', gb = B.topGroup || '';
    bank('personality', [
      'A ' + ga + '·B ' + gb + '의 성향 차이는 강점의 방향이 다르다는 뜻이지, 성격 전체가 다르다는 뜻은 아닙니다. 같은 환경에서는 비슷하게 반응하기도 합니다.',
      ga === gb ? '두 사람의 최강 십성이 같아도 격국·신강신약·생활 환경에 따라 전혀 다르게 나타날 수 있습니다.'
        : '최강 십성이 ' + ga + jWa(ga) + ' ' + gb + jRo(gb) + ' 달라도, 상황에 따라 누가 어떤 역할을 맡느냐로 인상이 바뀝니다.'
    ]);
    bank('communication', [
      'A ' + ga + '·B ' + gb + '의 말투 차이는 속도의 차이일 뿐 우열은 아닙니다. 실제 대화 기록을 몇 번 나눠 보면 더 정확합니다.',
      '말하는 방식이 ' + ga + ' 쪽과 ' + gb + ' 쪽으로 갈려도, 규칙 하나(예: 결론 먼저)면 충분히 맞춰집니다.'
    ]);
    var pts = (c.conflict && c.conflict.points) || [];
    var hi = pts.filter(function (p) { return p.strength === '높음'; }).length;
    bank('conflict', [
      '충돌점 ' + pts.length + '개(높음 ' + hi + ')는 갈등이 생길 수 있는 지점일 뿐, 관계의 결말을 뜻하지 않습니다. 갈등을 다루는 방식이 더 큰 변수입니다.',
      '구조의 충돌은 ' + pts.length + '개지만, 같은 갈등도 대응 방식에 따라 결과가 달라집니다. 결론보다 사실 확인을 먼저 해 보세요.'
    ]);
    var items = (c.strategy && c.strategy.items) || [];
    bank('strategy', [
      '전략 ' + items.length + '가지' + (items[0] ? '(예: ' + items[0] + ')' : '') + '는 구조에서 나온 제안일 뿐, 두 사람이 실제로 시도했을 때 효과가 다른 경우가 많습니다.',
      '제안은 ' + items.length + '개지만, 다 하려 하기보다 하나만 골라 2주만 해 보는 편이 효과를 확인하기 쉽습니다.'
    ]);
  }

  /* ================================================================
   * 6) 오늘의 한마디 — 닫는 문장 · 숏폼
   * ================================================================ */
  var DAILY_CLOSER_BANK = {
    yong: ['오늘은 내게 맞는 기운이 오는 날 — 미뤄 둔 일 하나를 꺼내 보세요.', '힘이 실리는 날이에요. 미뤄 둔 연락 하나를 오늘 안에 해 보세요.', '흐름이 내게 맞는 날이에요. 해 두고 싶던 일 하나를 꺼내 보세요.', '오늘은 내게 필요한 기운이 드는 날 — 작은 일 하나를 끝내기 좋아요.'],
    chung: ['오늘은 부딪히는 기운이 있는 날 — 큰 결정은 하루 미뤄 두세요.', '흐름이 끊기기 쉬운 날이라 계약·이사 결정은 하루 두고 보세요.', '일정이 바뀌기 쉬운 날이에요. 약속 시간을 한 번 더 확인하세요.', '확정보다 확인이 먼저인 날이에요. 서두른 결정은 내일로 미뤄요.'],
    비겁: ['오늘은 크게 벌이지 말고 하나만 끝내는 날로 쓰세요.', '내 몫을 먼저 말해 두면 하루가 가벼워지는 날이에요.', '내 기준대로 하나만 정해 두면 편한 날이에요.', '여럿보다 혼자 집중할 일 하나를 골라 보세요.'],
    식상: ['말보다 기록이 편한 날 — 약속은 글로 남기세요.', '오늘은 생각 하나를 글로 꺼내 보기 좋은 날이에요.', '하고 싶었던 말 하나를 정리해서 전해 보세요.', '만들어 둔 것 하나를 꺼내 보기 좋은 날이에요.'],
    재성: ['오늘은 지출 한 줄만 적어 두면 남는 게 보이는 날이에요.', '작은 돈이라도 확인하고 쓰면 하루가 편해져요.', '고정 지출 하나를 점검해 보기 좋은 날이에요.', '들어오고 나가는 돈을 한 번 세어 보세요.'],
    관성: ['오늘은 해야 할 일의 순서를 적어 두면 편한 날이에요.', '약속과 마감을 한 번 확인하고 움직이면 실수가 줄어요.', '해야 할 일 하나를 먼저 끝내 두면 편한 날이에요.', '오늘의 마감을 달력에 먼저 적어 보세요.'],
    인성: ['오늘은 미뤄 둔 작은 정리 하나를 끝내 보세요.', '읽어 둔 자료를 한 장으로 정리하면 편한 날이에요.', '배운 것 하나를 꺼내 써 보기 좋은 날이에요.', '조용히 생각할 시간 10분을 두면 좋은 날이에요.']
  };
  var SHORTS_HOOK = {
    비겁: '2027년, 내 힘으로 밀어붙일 때는 언제일까요?',
    인성: '2027년, 배운 것을 써먹기 좋은 달은 언제일까요?',
    식상: '2027년, 만들어 낸 것이 빛을 보는 달은 언제일까요?',
    재성: '2027년, 돈이 도는 달은 언제일까요?',
    관성: '2027년, 역할과 자리가 바뀌는 건 언제일까요?',
    _default: '2027년, 내 사주에서 뭐가 먼저 바뀔까요?'
  };
  function shortsHookFn(analysis) {
    var f = factsOf(analysis || {});
    return SHORTS_HOOK[f.top] || SHORTS_HOOK._default;
  }

  function dailyCloserFn(analysis, day, dateStr) {
    var f = factsOf(analysis || {});
    var salt = (f.dayKo + f.monthKo) + '|' + (dateStr || '');
    var rel = (day && day.relations) || {};
    if (f.yongEl && day && day.stemElement === f.yongEl) return pickRot(DAILY_CLOSER_BANK.yong, salt, 0);
    if (rel.chung && rel.chung.length) return pickRot(DAILY_CLOSER_BANK.chung, salt, 0);
    var g = groupOf((day && day.stemGod) || '');
    if (g && DAILY_CLOSER_BANK[g]) return pickRot(DAILY_CLOSER_BANK[g], salt, 0);
    return pickRot(DAILY_CLOSER_BANK.비겁, salt, 0);
  }

  /* ---------- 한 줄 결론(headline) · 근거 한 줄(evidence) — 유료·공개 샘플의 「결론 먼저 + 근거 병기」 구조 (v2.5) ---------- */
  var HEADLINES = {
    '부합': ['{t} — 내게 잘 맞는 흐름, 미뤄 둔 일을 꺼내기 좋아요', '{t} — 힘이 실리는 구간, 해 두고 싶던 일 하나를 시작해요', '{t} — 흐름이 내 편이에요. 작게 시작해도 남는 구간'],
    '부분 부합': ['{t} — 곁에서 돕는 흐름, 작은 시작부터 쌓아요', '{t} — 큰일보다 작은 시도가 잘 붙는 구간', '{t} — 무리하지 않고 한 가지씩 해 보기 좋아요'],
    '혼재': ['{t} — 되는 일과 버거운 일이 함께 와요', '{t} — 먼저 끝낼 것 하나만 정해 두세요', '{t} — 할 일과 미룰 일을 나눠 두면 편해요'],
    '어긋남': ['{t} — 속도를 줄이고 정리·회복에 힘을 주세요', '{t} — 새로 벌이기보다 하던 일의 빈틈을 메우는 구간', '{t} — 무리한 확장은 다음으로 미뤄 두세요'],
    '견제': ['{t} — 기력이 새기 쉬워 점검이 먼저예요', '{t} — 하려던 일의 수를 줄이고 하나만 남기세요'],
    '중립': ['{t} — 평소 루틴이 그대로 힘이 돼요', '{t} — 정해 둔 순서대로 이어 가기 좋은 구간', '{t} — 담백하게 지나가는 구간이에요']
  };
  function headlineFn(analysis, theme, fit, ctx) {
    var v = (fit && fit.verdict) || '중립';
    var t = (theme && theme.title) || '흐름';
    var f = factsOf(analysis || {});
    var salt = (f.dayKo + f.monthKo) + '|' + t + '|' + v + '|' + ((ctx && ctx.key) || '');
    var order = (ctx && ctx.order) || 0;
    return pickRot(HEADLINES[v] || HEADLINES['중립'], salt, order).replace(/\{t\}/g, t);
  }
  function evidenceFn(analysis, info) {
    var f = factsOf(analysis || {});
    var i = info || {};
    var bits = [];
    if (i.label) bits.push(i.label);
    if (i.stemGod || i.branchGod) {
      var g = [];
      if (i.stemGod) g.push('천간 ' + i.stemGod);
      if (i.branchGod) g.push('지지 ' + i.branchGod);
      bits.push(g.join(' · '));
    }
    if (i.extra) bits.push(i.extra);
    if (f.top) bits.push('원국 ' + f.top + ' ' + pct(f.topRatio) + '·' + f.low + ' ' + pct(f.lowRatio));
    if (i.verdict) bits.push('부합도 ' + i.verdict);
    return bits.length ? '근거: ' + bits.join(' · ') : '';
  }

  NH.SajuV25 = {
    VERSION: VERSION,
    FIT_NOTE: FIT_NOTE,
    facts: factsOf,
    fitLine: fitLine,
    guide: guideFn,
    relationChecks: checksFn,
    themeExtra: themeExtraFn,
    themePrefix: themePrefixFn,
    headline: headlineFn,
    evidence: evidenceFn,
    dayLine: dayLineFn,
    monthWhy: monthWhyFn,
    halfParts: halfParts,
    pointExtra: pointExtraFn,
    wordLine: wordLineFn,
    compatCounters: compatCounters,
    dailyCloser: dailyCloserFn,
    shortsHook: shortsHookFn,
    _internal: {
      hash: hash, pickRot: pickRot, jEul: jEul, jEun: jEun, jI: jI, jRo: jRo,
      FIT_PRO: FIT_PRO, FIT_EASY: FIT_EASY, FIT_TAIL: FIT_TAIL, GROUP_DO_BANK: GROUP_DO_BANK,
      DAY_REL_BANK: DAY_REL_BANK, DAILY_CLOSER_BANK: DAILY_CLOSER_BANK, HALF_LEAD: HALF_LEAD, HALF_BODY: HALF_BODY
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
