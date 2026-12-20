/* NOAH SAJU — v2.4 답변 품질 엔진 (근거 중심 · 반복 제거)
 * ------------------------------------------------------------------
 *   NOAH.SajuV24
 *     fitLine(analysis, fit, ctx)      대운·세운·월운·오늘의 「용신 부합도」 문장을 사람·시기마다 갈라 쓴다
 *     guide(analysis, rel, stemGod, branchGod, span, ctx)   그 시기의 할 일·피할 일·점검
 *     relationChecks(...)              원국과 얽히는 구간의 점검 문장
 *     dayLine(rel, flow, fit, analysis, ctx)   오늘의 한 줄(오늘의 운세·오늘의 한마디)
 *     monthWhy(it, tone, analysis, ctx)        신년운세 좋은 달·조심할 달의 이유 한 줄
 *     halfParts(info, analysis)                신년운세 상·하반기 문단의 첫 두 문장
 *     pointExtra(key, analysis, result, seun, gc)  신년운세 일·돈·사랑·건강에 원국 근거 한 문장
 *     wordLine(base, analysis)                 신년운세 「올해의 한마디」
 *     compatCounters(res)                      궁합 9개 항목의 「반대 가능성」을 두 사람 값으로 갈라 쓴다
 *     dailyCloser(analysis, day, dateStr)      오늘의 한마디 닫는 문장
 *
 * 원칙 (v2.3과 같다)
 *   · 새 계산·새 점수·새 명리 규칙을 만들지 않는다. 이미 계산된 값(일간·월지·오행 세력·
 *     십성 세력·격국·억부용신·신강/신약·합충·대운 간지)만 골라 문장을 고른다.
 *   · 판정(verdict) 자체는 바꾸지 않는다 — 문장만 그 판정의 결에 맞게 다듬는다.
 *   · 같은 판정이라도 시기(순번)·사람(일간·월지)에 따라 다른 문장이 나오게 해,
 *     한 사람의 결과 안에서 같은 문장이 열 번 이상 되풀이되지 않게 한다.
 *   · 사건 확정·겁주기·임의 확률 금지. 쉬운 문장에는 명리 전문 용어를 쓰지 않는다.
 */
(function (global) {
  'use strict';

  var NH = global.NOAH || (global.NOAH = {});
  var VERSION = '2.4.0';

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
  function pickRot(bank, salt, order) {
    if (!bank || !bank.length) return '';
    var i = (hash(String(salt || '') + '|' + String(order || 0)) % bank.length);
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
  var EL_LINE = { 목: '새로 시작하는 일', 화: '먼저 말을 거는 자리', 토: '같은 시간의 루틴', 금: '기준을 정해 자르는 연습', 수: '조용히 정리하는 시간' };
  var TEMP_WORD = { 한: '차가운', 열: '뜨거운', 온: '온화한' };

  /* ================================================================
   * 1) 용신 부합도 문장 — 판정은 그대로, 표현만 갈라 쓴다
   * ================================================================ */
  var FIT_PRO = {
    '부합': [
      '용신과 겹치는 기운입니다. 미뤄 둔 일을 일정에 넣어 볼 여지가 있습니다.',
      '내게 필요한 기운이 들어오는 구간입니다. 준비해 둔 일을 꺼내 움직여 볼 만합니다.',
      '용신 방향과 같은 오행이 들어옵니다. 막혀 있던 일을 다시 시작하기 좋은 때입니다.',
      '필요한 기운이 제때 들어옵니다. 미뤄 둔 결정을 이 구간에 내려도 좋습니다.',
      '용신이 받쳐 주는 구간입니다. 큰일보다 해 두려던 일의 마무리에 힘을 주세요.'
    ],
    '부분 부합': [
      '직접 용신은 아니지만 보조가 되는 기운입니다. 작은 시도부터 쌓기 좋습니다.',
      '곁에서 돕는 기운이 들어오는 구간입니다. 큰일보다 작은 시작을 붙이기 좋습니다.',
      '보조가 되는 기운이 함께 옵니다. 준비해 둔 것을 하나씩 꺼내 보기 좋은 때입니다.'
    ],
    '혼재': [
      '용신과 기신이 함께 걸린 기운입니다. 좋고 나쁨보다 무엇을 먼저 할지의 문제로 봅니다.',
      '한쪽은 용신, 한쪽은 기신과 겹칩니다. 되는 일과 버거운 일이 같이 오는 시기로 봅니다.',
      '도움과 부담이 한꺼번에 들어오는 기운입니다. 할 일과 미룰 일을 나눠 두면 흔들림이 줄어듭니다.'
    ],
    '어긋남': [
      '기신과 겹치는 기운입니다. 새로 벌이기보다 정비·회복에 무게를 두는 편이 낫습니다.',
      '버거운 기운이 들어오는 구간입니다. 속도를 줄이고 하던 일을 다듬는 쪽이 안전합니다.',
      '힘이 새기 쉬운 오행이 들어옵니다. 지출과 약속을 먼저 정리해 두면 손실이 줄어듭니다.',
      '기신이 들어오는 구간입니다. 새 일을 벌이기보다 하던 일의 빈틈을 메우는 쪽이 낫습니다.',
      '속도를 올리기보다 내려놓을 일을 고르는 구간입니다. 무리한 확장은 다음으로 미루세요.'
    ],
    '견제': [
      '구신이 걸린 기운입니다. 힘이 새는 지점을 먼저 막는 것이 좋습니다.',
      '안쪽에서 기운을 흘리는 구간입니다. 새는 곳을 막고 몸과 일정의 여유를 먼저 챙기세요.',
      '겉으로는 괜찮아 보여도 기력이 빠지기 쉬운 구간입니다. 무리한 확장보다 점검이 먼저입니다.'
    ],
    '중립': [
      '세 관점의 용신·기신에 뚜렷이 걸리지 않는 기운입니다. 원국의 기본 성향이 그대로 드러납니다.',
      '어느 쪽에도 크게 기울지 않는 구간입니다. 평소의 방식과 습관이 그대로 결과로 이어집니다.',
      '특별히 밀거나 당기는 기운이 없는 구간입니다. 스스로 정한 순서가 가장 큰 변수가 됩니다.'
    ]
  };
  var FIT_EASY = {
    '부합': [
      '내게 잘 맞는 기운이 오는 때예요. 미뤄 둔 일을 일정에 넣어 보기 좋아요.',
      '일이 한결 수월하게 풀리는 기운이 와요. 미뤄 둔 연락이나 정리 하나를 꺼내 보세요.',
      '힘이 실리는 때예요. 해 보고 싶던 일 하나를 이번 구간에 넣어 보세요.',
      '방향이 잘 맞는 기운이 들어와요. 작게 시작해도 결과가 남기 쉬운 때예요.',
      '흐름이 나를 도와주는 때예요. 해 두려던 일을 미루지 말고 꺼내 보세요.',
      '손이 잘 붙는 때예요. 작은 일 하나를 끝내 두면 다음 구간이 편해져요.'
    ],
    '부분 부합': [
      '직접 잘 맞는 기운은 아니지만 도움은 되는 때예요. 작은 시도부터 쌓기 좋아요.',
      '곁에서 도와주는 기운이 와요. 큰일보다 작은 시작 하나를 붙이기 좋아요.',
      '조금씩 힘이 붙는 때예요. 준비해 둔 것을 하나씩 꺼내 보세요.'
    ],
    '혼재': [
      '좋은 기운과 버거운 기운이 섞인 때예요. 벌이는 일과 지키는 일을 나눠서 하세요.',
      '되는 일과 버거운 일이 함께 와요. 새로 벌일 것과 미룰 것을 먼저 나눠 두세요.',
      '밀고 나갈 힘과 쉬어 갈 힘이 같이 들어요. 오전에는 벌이고 저녁에는 정리해 보세요.'
    ],
    '어긋남': [
      '내게 버거운 기운이 오는 때예요. 새로 벌이기보다 정리와 회복에 힘을 쓰세요.',
      '속도를 줄이는 게 이로운 때예요. 하던 일을 다듬고 잠·식사 시간부터 되돌려 보세요.',
      '기운이 무겁게 느껴질 수 있어요. 큰 결정은 미루고 몸과 일정의 여유를 먼저 챙기세요.',
      '서두르면 지치기 쉬운 때예요. 하나만 남기고 나머지는 다음으로 넘겨 보세요.',
      '버거움이 크면 멈추는 것도 방법이에요. 잠·밥·이동 시간부터 원래대로 되돌리세요.'
    ],
    '견제': [
      '힘이 새는 지점이 있는 때예요. 먼저 새는 곳을 막으세요.',
      '겉은 괜찮아도 기력이 빠지기 쉬운 때예요. 지출과 약속을 한 번 점검해 보세요.',
      '조용히 빠져나가는 기운이 있어요. 하려던 일의 수를 줄이고 하나만 남기세요.'
    ],
    '중립': [
      '특별히 밀거나 당기는 기운이 없는 때예요. 평소 방식이 그대로 나와요.',
      '어느 쪽으로도 기울지 않는 때예요. 스스로 정한 순서와 습관이 결과를 만듭니다.',
      '담백하게 흘러가는 때예요. 하던 일을 같은 속도로 이어 가기 좋아요.'
    ]
  };
  var FIT_TAIL = {
    plus: [
      '원국에서 {top} {topPct} 쪽이 두터우니 이 기운을 {use}에 먼저 붙여 보세요.',
      '평소 {use} 쪽에서 힘을 쓰는 사주({top} {topPct})라, 이 구간에 그 일의 순서를 한 번에 정리하기 좋습니다.',
      '가장 약한 {low}({lowPct})은 그대로 두고, 강한 {top} 쪽에 기회를 몰아 주세요.'
    ],
    minus: [
      '원국에서 {top} {topPct} 쪽이 두터우니 {use}에서 무리하지 말고 하던 일 다듬기에 시간을 쓰세요.',
      '가장 약한 {low}({lowPct})이 더 흔들리기 쉬운 구간이라, 그 영역은 사람이나 절차에 맡기세요.',
      '강한 {top} 기운이 과속하지 않도록 속도만 반으로 줄이면 손실이 줄어듭니다.'
    ],
    mid: [
      '원국에서 {top} {topPct}·{low} {lowPct}의 균형을 그대로 두고, 정해 둔 순서를 이어 가세요.',
      '강한 {use} 쪽은 그대로 살리고, 약한 {low} 쪽은 새로 만들지 말고 사람에게 맡기세요.',
      '이 구간의 결과는 기운보다 {use}에서 정해 둔 기준이 좌우합니다.'
    ]
  };
  function fillTpl(tpl, f) {
    return String(tpl || '')
      .replace(/\{top\}/g, GROUP_DO_WORD[f.top] ? f.top : f.top)
      .replace(/\{topPct\}/g, pct(f.topRatio))
      .replace(/\{low\}/g, f.low)
      .replace(/\{lowPct\}/g, pct(f.lowRatio))
      .replace(/\{use\}/g, GROUP_USE[f.top] || '하던 일');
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
    var easy = pickRot(FIT_EASY[v] || FIT_EASY['중립'], salt, order);
    return { line: pro + ' ' + tail, easyLine: easy };
  }

  /* ================================================================
   * 2) 그 시기의 할 일 · 피할 일 · 점검
   * ================================================================ */
  var GROUP_DO_BANK = {
    비겁: ['내 몫과 비용을 먼저 합의하기', '함께 쓰는 돈과 역할을 처음에 정해 두기', '경쟁보다 분업으로 나눌 일 정하기', '같이 하는 일의 지분과 순서를 적어 두기'],
    식상: ['생각을 글로 남기고 하나를 끝내기', '만들어 둔 것 하나를 밖으로 꺼내 보기', '말로 낸 아이디어 하나를 눈에 보이게 만들기', '벌여 둔 일 중 하나만 골라 마무리하기'],
    재성: ['현금 흐름과 지출 항목을 숫자로 확인하기', '고정 지출과 새는 돈부터 점검하기', '들어오는 돈과 나가는 돈을 나눠 적기', '이번 달 지출을 세 줄로 요약해 보기'],
    관성: ['역할·책임의 범위를 문서로 정리하기', '맡은 일의 범위와 마감을 글로 남기기', '약속한 일정과 절차를 한 번 더 확인하기', '해야 할 일의 우선순위를 셋으로 줄이기'],
    인성: ['배운 것을 한 번 써먹을 곳 찾기', '모아 둔 자료 하나를 정리해 꺼내 쓰기', '공부한 내용을 한 장으로 요약하기', '읽어 둔 것 하나를 실제 일에 붙여 보기']
  };
  var GROUP_AVOID_BANK = {
    비겁: ['경쟁에 감정적으로 맞불 놓기', '내 몫을 말 없이 넘겨짚기', '역할이 겹치는 일을 떠안기'],
    식상: ['말이 앞서는 논쟁', '생각을 정리하지 않고 내보내기', '여러 가지를 한 번에 벌이기'],
    재성: ['즉흥 결제·충동 투자', '큰 지출을 그날 바로 결정하기', '수입보다 지출을 먼저 늘리기'],
    관성: ['말로만 약속하고 넘기기', '책임 범위를 흐리게 두기', '기준 없이 예외를 허락하기'],
    인성: ['정보만 모으고 결정 미루기', '배우기만 하고 써먹지 않기', '생각만 오래 하다 시작 놓치기']
  };
  var REL_DO_BANK = {
    chung: ['변경·이동은 한 번 더 확인하기', '일정이 바뀌면 바로 기록으로 남기기'],
    hyeong: ['서류·절차·말투를 점검하기', '계약이나 약속 문구를 한 번 더 읽기'],
    paehae: ['구두 약속을 기록으로 남기기', '애매한 부탁은 조건부터 물어보기'],
    hap2: ['사람과 일이 묶이는 흐름을 살려 협업을 제안하기', '여러 사람이 묶이면 기준과 조건을 먼저 적기'],
    none: ['미뤄 둔 정리·연락을 처리하기', '책상과 일정을 한 번 정리하기']
  };
  var REL_AVOID_BANK = {
    chung: ['계약·이사·큰 결정을 그날 즉흥적으로 정하기', '바뀐 일정을 구두로만 넘기기'],
    hyeong: ['규정을 가볍게 넘기기', '서운한 말을 그날 바로 쏟아내기'],
    paehae: ['애매한 부탁을 떠안기', '약속 시간을 어림잡아 정하기'],
    hap2: ['조건 없이 묶이는 약속', '여러 일을 한꺼번에 떠안기']
  };
  var PERSON_DO_BANK = {
    목: ['아침에 새로 시작할 일 하나 정하기', '이번 구간에 새로 배울 것 하나 정하기'],
    화: ['먼저 말 걸 사람 한 명 정하기', '표현할 자리 하나를 미리 잡아 두기'],
    토: ['같은 시간에 하는 루틴 하나 만들기', '잠·식사 시간을 평소대로 맞추기'],
    금: ['정리할 기준 하나 정해 자르기', '끝낼 일을 하나만 골라 마무리하기'],
    수: ['조용히 생각할 시간 30분 두기', '모아 둔 정보를 한 번 정리하기']
  };
  var AVOID_FILLER = ['충동적으로 결정하기', '한 번에 여러 일을 벌이기', '약속을 어림잡아 잡기'];

  var REL_CHECK_BANK = {
    chung: ['흐름이 끊기는 지점 — 확정보다 확인이 먼저', '일정이 바뀌기 쉬운 구간 — 기록으로 남기기', '변동이 오는 지점 — 큰 결정은 하루 두고 보기'],
    hap: ['사람·일이 묶이는 지점 — 조건을 분명히', '일이 묶이기 쉬운 구간 — 역할과 조건 먼저 정하기', '약속이 묶이는 구간 — 조건과 기한을 적어 두기'],
    hyeong: ['말과 서류의 마찰 — 한 번 더 읽기', '서류·절차를 점검하는 구간 — 구두 약속은 기록으로', '절차가 꼬이기 쉬운 구간 — 순서대로 다시 확인하기'],
    none: ['원국과 크게 부딪히지 않는 담백한 흐름', '부딪힘이 적은 구간 — 기본 루틴으로 성과 내기', '잔잔한 흐름 — 하던 일의 속도를 유지하기'],
    etc: ['원국과 얽히는 구간 — 조건과 순서를 한 번 더 확인하기']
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
    /* 사람의 용신 오행을 일상에 옮기는 한 가지 — 늘 맨 뒤에 붙인다 */
    if (f.yongEl && PERSON_DO_BANK[f.yongEl]) doArr.push(pickRot(PERSON_DO_BANK[f.yongEl], salt + 'yd', order));
    doArr = uniq(doArr).slice(0, span === 'day' ? 2 : 3);
    avoidArr = uniq(avoidArr).slice(0, span === 'day' ? 2 : 3);
    if (!avoidArr.length) avoidArr.push(pickRot(AVOID_FILLER, salt + 'af', order));
    return { do: doArr, avoid: avoidArr, checks: guideChecks(rel, span, salt, order) };
  }

  /* ---------- 원국과 얽히는 구간의 점검 (대운·세운·월운·신년) ---------- */
  var CHECK_BANK = {
    dayChung: ['생활 리듬과 가까운 관계가 흔들리기 쉬운 구간 — 수면·식사·약속의 기본을 먼저 지키기', '가까운 사이의 리듬이 바뀌기 쉬운 구간 — 일정표를 먼저 맞춰 보기'],
    monthChung: ['일과 역할의 기준이 바뀌기 쉬운 구간 — 직함보다 실제로 하는 일을 확인하기', '조직 안의 역할이 바뀌기 쉬운 구간 — 맡은 일의 범위를 글로 확인하기'],
    hyeong: ['서류·계약·말실수를 줄이는 점검 — 구두 약속은 기록으로 남기기', '절차와 말투를 한 번 더 다듬는 구간 — 계약 문구를 다시 읽기'],
    paehae: ['약속이 어긋나기 쉬운 구간 — 조건과 일정을 한 번 더 확인하기', '작은 오해가 쌓이기 쉬운 구간 — 애매한 부탁은 글로 남기기'],
    multi: ['변동이 겹치는 구간 — 이사·계약·큰 지출은 결정 전에 하루 이상 두고 보기', '바뀌는 일이 겹치는 구간 — 큰 지출은 하루 뒤에 다시 보기'],
    fitGood: ['용신과 겹치는 구간 — 미뤄 둔 학습·정리·지원을 실제 일정에 넣어 보기', '내게 맞는 기운이 드는 구간 — 미뤄 둔 일 하나를 이번 안에 끝내기'],
    fitBad: ['기신과 겹치는 구간 — 새로 벌이기보다 회복·정비에 시간을 배정하기', '버거운 기운이 드는 구간 — 지출과 약속을 줄이고 잠·식사 시간부터 지키기'],
    fitMix: ['용신과 기신이 섞인 구간 — 벌이는 일과 지키는 일을 분리해 관리하기', '되는 일과 버거운 일이 섞임 — 먼저 끝낼 것 하나만 고르기']
  };
  var GROUP_CHECK_BANK = {
    비겁: ['공동 비용과 경쟁 관계를 숫자로 정리하기', '함께 쓰는 돈의 몫을 먼저 적어 두기'],
    식상: ['만들고 있는 것을 하나 끝내 남기기', '벌인 일의 수를 세어 보고 둘만 남기기'],
    재성: ['현금 흐름표를 월 1회 확인하기', '고정 지출 항목을 세 줄로 줄여 적기'],
    관성: ['책임 범위를 넘겨받지 않도록 경계를 정하기', '약속한 마감을 달력에 먼저 적기'],
    인성: ['배움에 쓸 고정 시간을 확보하기', '모아 둔 자료를 한 장으로 정리하기']
  };
  var GROUP_TAIL_CHECK_BANK = {
    식상: ['재능을 밖으로 꺼내 보기 — 작은 결과물 하나 공개하기'],
    비겁: ['경쟁보다 분업 — 혼자 맡을 일과 나눌 일 구분하기']
  };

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
    if (rel && rel.hap.length >= 2) out.push('여러 기운이 한 방향으로 묶이는 구간 — 한 가지에 집중할수록 효과가 큼');
    if (rel && !rel.hasAny) out.push('운의 간지가 원국과 크게 얽히지 않는 구간 — 기본 루틴이 성과를 만듦');
    if (rel && span === 'year' && rel.chung.length === 0 && rel.hyeong.length === 0 && rel.pa.length === 0) {
      out.push('크게 부딪히는 관계가 적은 해 — 미뤄 둔 일을 조용히 진행하기 좋음');
    }
    return uniq(out).slice(0, 4);
  }

  /* ================================================================
   * 3) 오늘의 한 줄 (오늘의 운세 · 오늘의 한마디)
   * ================================================================ */
  var DAY_REL_BANK = {
    chung: ['흐름이 한 번 끊기는 날이라 확정보다 확인이 나아요', '일정이 중간에 바뀌기 쉬운 날이라 여유를 조금 남겨 두세요', '한 번 더 확인하면 실수가 줄어드는 날이에요'],
    hap: ['사람과 일이 묶이기 쉬운 날이라 조건을 분명히 하면 좋아요', '약속과 일이 한 방향으로 묶이는 날이라 역할을 먼저 나눠 두세요', '사람을 통해 일이 풀리기 쉬운 날이라 연락을 한 번 보내 보세요'],
    hyeong: ['말과 서류에서 마찰이 생기기 쉬우니 한 번 더 보세요', '서류와 말투를 한 번 더 확인하면 편한 날이에요', '절차를 건너뛰지 말고 순서대로 하면 편한 날이에요'],
    paehae: ['약속이 어긋나기 쉬운 날이라 기록으로 남기세요', '조건이 바뀌기 쉬운 날이라 구두 약속은 글로 남겨 두세요', '작은 오해가 생기기 쉬운 날이라 한 번 더 물어보세요'],
    none: ['내 사주와 크게 부딪히지 않는 담백한 날이에요. 미뤄 둔 일을 정리하기 좋아요', '평소 흐름이 그대로 이어지는 날이라 하던 일을 같은 속도로 해도 좋아요', '특별히 부딪히는 기운이 없어 기본 루틴을 지키기 좋은 날이에요']
  };
  var DAY_GROUP_BANK = {
    비겁: ['내 기준을 세우기 좋은 날이라, 결정 하나를 직접 정해 보세요.', '내 몫을 먼저 말해 두면 편한 날이에요.'],
    식상: ['생각을 꺼내 보기 좋은 날이라, 하나를 글로 남겨 보세요.', '만들어 둔 것을 하나 밖으로 꺼내 보기 좋은 날이에요.'],
    재성: ['돈과 숫자를 확인하기 좋은 날이라, 지출 한 줄을 적어 보세요.', '들어오고 나가는 돈을 세어 보기 좋은 날이에요.'],
    관성: ['역할과 약속을 정리하기 좋은 날이라, 마감을 한 번 확인하세요.', '해야 할 일의 순서를 적어 두면 편한 날이에요.'],
    인성: ['배우고 정리하기 좋은 날이라, 읽어 둔 자료를 한 장으로 요약해 보세요.', '조용히 정리할 시간을 10분 두면 좋은 날이에요.'],
    _default: ['하던 일의 순서를 한 번 확인해 보세요.']
  };
  var DAY_YONG_BANK = {
    목: ['아침에 새로 시작할 일 하나를 정해 보세요.', '오늘 처음 하는 일을 하나 두면 기운이 살아나요.'],
    화: ['먼저 말을 걸어 볼 사람 한 명을 정해 보세요.', '표정이나 말로 먼저 표현해 보면 풀리는 날이에요.'],
    토: ['같은 시간에 하는 루틴 하나를 지켜 보세요.', '밥·잠 시간을 평소대로 맞추면 편한 날이에요.'],
    금: ['정리할 기준 하나를 정해 자르는 연습을 해 보세요.', '오늘 안에 끝낼 일을 하나만 골라 마무리해 보세요.'],
    수: ['조용히 생각할 시간 30분을 따로 두어 보세요.', '정보를 정리하고 흘려보내는 시간을 가져 보세요.']
  };
  var DAY_FIT_BANK = {
    good: ['게다가 내게 잘 맞는 기운이 오는 날이라, 미뤄 둔 작은 일 하나를 처리하기 좋아요.', '오늘은 내게 맞는 기운이 함께 와서, 미뤄 둔 일을 꺼내기 좋아요.'],
    bad: ['게다가 내게 버거운 기운이 오는 날이라, 새로 시작하기보다 정리와 회복에 시간을 쓰는 편이 나아요.', '오늘은 버거운 기운이 함께 와서, 큰 결정보다 정리와 휴식을 먼저 챙기세요.']
  };
  function dayLineFn(rel, flow, fit, analysis, ctx) {
    var f = factsOf(analysis);
    var salt = ((ctx && ctx.salt) || (f.dayKo + f.monthKo)) + '|' + ((ctx && ctx.key) || '');
    var order = (ctx && ctx.order) || 0;
    var parts = [];
    if (rel && rel.chung.length) parts.push(pickRot(DAY_REL_BANK.chung, salt + 'c', order));
    if (rel && rel.hap.length) parts.push(pickRot(DAY_REL_BANK.hap, salt + 'h', order));
    if (rel && rel.hyeong.length) parts.push(pickRot(DAY_REL_BANK.hyeong, salt + 'y', order));
    if (rel && (rel.pa.length || rel.hae.length)) parts.push(pickRot(DAY_REL_BANK.paehae, salt + 'p', order));
    if (!parts.length) parts.push(pickRot(DAY_REL_BANK.none, salt + 'n', order));
    var E = NH.SajuEasy;
    var name;
    if (E) {
      var a = E.godEasy(flow.stem), b = E.godEasy(flow.branch);
      name = a + (b && b !== a ? '과 ' + b : '');
    } else {
      name = flow.stem + '·' + flow.branch + '의 기운';
    }
    var g = groupOf(flow.stem) || groupOf(flow.branch);
    var personal = pickRot(DAY_GROUP_BANK[g] || DAY_GROUP_BANK._default, salt + 'g', order);
    var yongLine = f.yongEl && DAY_YONG_BANK[f.yongEl] ? ' ' + pickRot(DAY_YONG_BANK[f.yongEl], salt + 'y', order) : '';
    var tail = '';
    if (fit && (fit.verdict === '부합' || fit.verdict === '부분 부합')) tail = ' ' + pickRot(DAY_FIT_BANK.good, salt + 'f', order);
    else if (fit && (fit.verdict === '어긋남' || fit.verdict === '견제')) tail = ' ' + pickRot(DAY_FIT_BANK.bad, salt + 'f', order);
    /* 맞는/버거운 날에는 그 안내를, 아니면 용신 오행 습관 한 가지를 붙인다(길이를 4문장 안으로). */
    return '오늘은 ' + name + '이 함께 오는 날이에요. ' + parts.slice(0, 2).join('. ') + '. ' + personal + (tail || yongLine);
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
    if (tone === 'good') {
      var goodLead = (v === '부합' || v === '부분 부합')
        ? ['내게 ' + fitWord(v) + ' 기운이 와요.', '이 달은 내게 ' + fitWord(v) + ' 기운이 들어와요.', '힘이 좀 더 실리는 달이에요.']
        : ['크게 부딪히는 기운은 아니에요.', '세게 밀지는 않지만 흐름은 무난해요.', '부딪힘 없이 지나가는 달이에요.'];
      parts.push(pickRot(goodLead, salt, order));
      if (it.relations.hap.length >= 2) parts.push(pickRot(['사람과 일이 한 방향으로 묶이기 쉬워요.', '일과 사람이 한 방향으로 묶이는 달이에요.'], salt + 'r', order));
      else if (it.relations.hap.length === 1) parts.push(pickRot(['원국과 묶이는 관계가 하나 있어요.', '한 가지 일이 원국과 이어져 풀려요.'], salt + 'r', order));
      else parts.push(pickRot(['원국과 크게 부딪히지 않아요.', '원국과 얽히는 관계가 적어 담백해요.'], salt + 'r', order));
      if (it.guide && it.guide.do && it.guide.do.length) {
        parts.push(pickRot(['이 달에는 ' + it.guide.do[0] + ' 좋아요.', '이 달 안에 ' + it.guide.do[0] + ' 좋아요.', '이 달에는 ' + it.guide.do[0] + '가 먼저예요.'], salt + 'd', order));
      } else {
        parts.push(pickRot(['미뤄 둔 일을 일정에 넣기 좋아요.', '미뤄 둔 연락이나 정리 하나를 꺼내기 좋은 달이에요.'], salt + 'd', order));
      }
    } else {
      var badLead = (v === '어긋남' || v === '견제')
        ? ['내게 ' + fitWord(v) + ' 기운이 와요.', '이 달은 내게 ' + fitWord(v) + ' 기운이 들어와요.', '속도를 줄이는 게 이로운 달이에요.']
        : ['기운이 세게 밀지는 않아요.', '크게 흔들리지는 않는 달이에요.', '부딪힘이 크지 않은 달이에요.'];
      parts.push(pickRot(badLead, salt, order));
      if (it.relations.chung.length) parts.push(pickRot(['원국과 부딪히는 관계가 있어요.', '원국과 부딪히는 자리가 있어 일정이 흔들리기 쉬워요.'], salt + 'r', order));
      else if (it.relations.hyeong.length) parts.push(pickRot(['서류·말에서 마찰이 생기기 쉬워요.', '서류와 말투에서 걸리는 일이 생기기 쉬워요.'], salt + 'r', order));
      else if (it.relations.pa.length || it.relations.hae.length) parts.push(pickRot(['약속이 어긋나기 쉬워요.', '약속 시간이나 조건이 틀어지기 쉬워요.'], salt + 'r', order));
      else parts.push(pickRot(['뚜렷하게 부딪히는 관계는 적어요.', '원국과 크게 부딪히는 자리는 없어요.'], salt + 'r', order));
      parts.push(pickRot([
        '큰 결정은 하루 두고 보고, 계약·이사는 서두르지 마세요.',
        '계약과 이사는 하루 묵혀 두고 확인하세요.',
        '중요한 결정은 하루 뒤에 다시 보고 정하세요.'
      ], salt + 'e', order));
    }
    return parts.join(' ');
  }

  var HALF_LEAD = {
    favor: ['{label}는 내게 잘 맞는 기운이 이어져요.', '{label}는 힘이 실리는 달이 많아요.', '{label}는 내게 맞는 달이 앞쪽에 몰려 있어요.'],
    against: ['{label}는 내게 버거운 기운이 자주 와요.', '{label}는 속도를 줄여야 하는 달이 많아요.', '{label}는 버거운 달이 섞여 있어 계획을 여유 있게 잡는 편이 좋아요.'],
    mixed: ['{label}는 좋은 기운과 버거운 기운이 섞여 와요.', '{label}는 되는 달과 버거운 달이 번갈아 와요.', '{label}는 밀어붙일 달과 쉬어 갈 달이 함께 있어요.']
  };
  var HALF_BODY = {
    비겁: ['이 기간에는 내 힘으로 밀어붙이는 일이 많아요.', '이 기간에는 역할이 겹치는 일이 늘어요.', '이 기간에는 혼자 결정할 자리가 많아져요.'],
    식상: ['이 기간에는 만들어 내고 표현하는 일이 많아요.', '이 기간에는 결과물을 밖으로 꺼내는 일이 늘어요.', '이 기간에는 아이디어를 밖으로 보여 줄 자리가 생겨요.'],
    재성: ['이 기간에는 현실의 숫자를 다루는 일이 많아요.', '이 기간에는 돈과 조건을 확인할 일이 늘어요.', '이 기간에는 계약과 비용을 따질 일이 많아져요.'],
    관성: ['이 기간에는 역할과 책임을 지는 일이 많아요.', '이 기간에는 맡는 일의 범위가 커져요.', '이 기간에는 기준과 절차를 맞출 일이 늘어요.'],
    인성: ['이 기간에는 배우고 정리하는 일이 많아요.', '이 기간에는 공부하거나 자료를 정리할 일이 늘어요.', '이 기간에는 자격과 문서를 챙길 일이 생겨요.'],
    _default: ['이 기간에는 하던 일을 이어 가는 흐름이에요.', '이 기간에는 익숙한 일의 순서를 다듬는 흐름이에요.', '이 기간에는 평소 하던 방식이 그대로 이어져요.']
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
        return '원국에서 ' + (GROUP_PLAIN[f.top] || '') + ' 쪽이 ' + pct(f.topRatio) + '로 가장 두터우니, 올해도 그 방식으로 일을 풀어 보세요.';
      }
      if (key === '돈') {
        var j = (gc && gc['정재']) || 0, p = (gc && gc['편재']) || 0;
        var jae = (f.g && f.g['재성']) || 0;
        return '원국에는 꾸준한 수입 쪽 글자가 ' + j + '개, 기회 쪽 글자가 ' + p + '개 있고, 재물 쪽 기운은 ' + pct(jae) + '예요.';
      }
      if (key === '사랑') {
        var MR = NH.Manseryeok;
        var br = (result && result.pillars && result.pillars.day) ? MR.BRANCHES[result.pillars.day.branch].ko : '';
        return '일지 ' + br + ' 자리가 가까운 사이의 리듬을 정하니, 서운함은 그날 짧게 말로 꺼내 보세요.';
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
    var tail = GROUP_DO_WORD[f.top] ? ' — 올해는 ' + GROUP_DO_WORD[f.top] + '에 힘을 주세요' : '';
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
      '일간 ' + (A.dayKo || '') + '·' + (B.dayKo || '') + '의 관계는 기운의 시작점일 뿐, 실제 관계의 방향을 정하지 않습니다.'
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
    bank('hourBranch', [
      '시지는 출생시간 정확도에 따라 달라지므로 다른 항목보다 근거 강도를 낮게 봅니다.',
      '속마음 자리는 출생시간을 정확히 알아야 믿을 수 있어요. 시각이 아리송하면 이 항목은 가볍게 보세요.'
    ]);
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
   * 6) 오늘의 한마디 — 닫는 문장 · 스레드/숏폼
   * ================================================================ */
  var DAILY_CLOSER_BANK = {
    yong: ['오늘은 내게 맞는 기운이 오는 날 — 미뤄 둔 일 하나를 꺼내 보세요.', '힘이 실리는 날이에요. 미뤄 둔 연락 하나를 오늘 안에 해 보세요.'],
    chung: ['오늘은 부딪히는 기운이 있는 날 — 큰 결정은 하루 미뤄 두세요.', '흐름이 끊기기 쉬운 날이라 계약·이사 결정은 하루 두고 보세요.'],
    비겁: ['오늘은 크게 벌이지 말고 하나만 끝내는 날로 쓰세요.', '내 몫을 먼저 말해 두면 하루가 가벼워지는 날이에요.'],
    식상: ['말보다 기록이 편한 날 — 약속은 글로 남기세요.', '오늘은 생각 하나를 글로 꺼내 보기 좋은 날이에요.'],
    재성: ['오늘은 지출 한 줄만 적어 두면 남는 게 보이는 날이에요.', '작은 돈이라도 확인하고 쓰면 하루가 편해져요.'],
    관성: ['오늘은 해야 할 일의 순서를 적어 두면 편한 날이에요.', '약속과 마감을 한 번 확인하고 움직이면 실수가 줄어요.'],
    인성: ['오늘은 미뤄 둔 작은 정리 하나를 끝내 보세요.', '읽어 둔 자료를 한 장으로 정리하면 편한 날이에요.']
  };
  /* 숏폼 첫 3초 훅 — 사람의 최강 성질에 따라 질문을 바꾼다(질문형 유지). */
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

  NH.SajuV24 = {
    VERSION: VERSION,
    facts: factsOf,
    fitLine: fitLine,
    guide: guideFn,
    relationChecks: checksFn,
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
      FIT_PRO: FIT_PRO, FIT_EASY: FIT_EASY, GROUP_DO_BANK: GROUP_DO_BANK,
      DAY_REL_BANK: DAY_REL_BANK, DAILY_CLOSER_BANK: DAILY_CLOSER_BANK
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
