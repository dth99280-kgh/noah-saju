/* NOAH SAJU — PHASE 3 상세 해석 엔진 v1.0
 * ------------------------------------------------------------------
 * PHASE 1 만세력(NOAH.Manseryeok)과 PHASE 2 구조 분석(NOAH.SajuAnalysis)이
 * 확정한 값만 입력받아, 해석 문장을 규칙으로 조립한다.
 * AI API·네트워크를 쓰지 않는다. 100% 오프라인·무료로 동작한다.
 *
 * 출력 원칙 (인계서 8·9·13·17항)
 *   · 모든 주요 항목은  명리학적 근거 → 전통적 해석 → 현대적 행동 가설 →
 *     반대 가능성 → 근거 강도(높음·보통·낮음) → 현실적인 대응  순서로 제시한다.
 *   · 특정 사건(결혼·이혼·질병·사망·재산 증식 등)을 확정 예언하지 않는다.
 *   · 객관적 근거가 없는 운세 점수·백분율을 만들지 않는다.
 *     화면에 나오는 %는 모두 PHASE 2가 계산한 오행·십성 '세력 비중'이다.
 *   · HARD ROAST의 강도는 어조에만 적용한다. 항목과 근거는 강도와 무관하게 같다.
 *   · 사주명리학은 과학적으로 검증된 진단·예측 수단이 아님을 항상 함께 밝힌다.
 */
(function (global) {
  'use strict';

  var VERSION = '1.1.0';
  var ELS = ['목', '화', '토', '금', '수'];
  var HANJA = { 목: '木', 화: '火', 토: '土', 금: '金', 수: '水' };
  var GEN = { 목: '화', 화: '토', 토: '금', 금: '수', 수: '목' };
  var CTL = { 목: '토', 토: '수', 수: '화', 화: '금', 금: '목' };
  var GEN_BY = {}, CTL_BY = {};
  ELS.forEach(function (e) { GEN_BY[GEN[e]] = e; CTL_BY[CTL[e]] = e; });
  var GOD_EL = {
    비견: '비겁', 겁재: '비겁', 식신: '식상', 상관: '식상',
    편재: '재성', 정재: '재성', 편관: '관성', 정관: '관성',
    편인: '인성', 정인: '인성'
  };
  var GROUP_KO = { 비겁: '비겁', 인성: '인성', 식상: '식상', 재성: '재성', 관성: '관성' };

  /* ---------- 유틸 ---------- */
  function n1(v) { return Math.round((v || 0) * 10) / 10; }
  function p1(v) { return n1(v).toFixed(1) + '%'; }
  function jI(el) { return (el === '화' || el === '수') ? '가' : '이'; }
  function jEul(el) { return (el === '화' || el === '수') ? '를' : '을'; }
  function jEun(el) { return (el === '화' || el === '수') ? '는' : '은'; }
  /* 받침 기준 조사 — 관계 이름·명사(문장 조각) 뒤에 붙일 때 (v2.8) */
  function bJong(w) { var s = String(w == null ? '' : w); var c = s.charCodeAt(s.length - 1); return (c >= 0xac00 && c <= 0xd7a3) ? ((c - 0xac00) % 28) : 0; }
  function bI(w) { return bJong(w) ? '이' : '가'; }
  function bEul(w) { return bJong(w) ? '을' : '를'; }
  function bEun(w) { return bJong(w) ? '은' : '는'; }
  function bWa(w) { return bJong(w) ? '과' : '와'; }
  function bRo(w) { var j = bJong(w); return (j === 0 || j === 8) ? '로' : '으로'; }
  function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
  function uniq(arr) {
    var seen = {}, out = [];
    arr.forEach(function (x) { if (x && !seen[x]) { seen[x] = 1; out.push(x); } });
    return out;
  }
  function joinKo(arr) { return arr.filter(Boolean).join(' · '); }

  /* ---------- HARD ROAST 어조 ---------- */
  /* 항목과 근거는 강도와 무관하게 같고, 아래 어조만 바뀐다. */
  var TONES = {
    0: {
      level: 0, key: 'soft', label: '부드러운 분석', pose: 'advice', accent: 0,
      open: '차분하게, 있는 그대로 짚어 볼게요.',
      lead: '조심스럽게 말하면, ',
      tail: ' — 지금 알아차리면 충분히 조정할 수 있어요.',
      tails: [' — 지금 알아차리면 충분히 조정할 수 있어요.', ' — 서두르지 않아도 괜찮아요.', ' — 이 결을 알고 있으면 훨씬 수월해요.'],
      close: '이 구조를 탓할 필요는 없어요. 다만 반복되는 지점은 한 번쯤 들여다볼 만해요.'
    },
    3: {
      level: 3, key: 'balanced', label: '균형 잡힌 분석', pose: 'analyze', accent: 0.25,
      open: '좋은 점과 불편한 점을 같은 무게로 놓고 볼게요.',
      lead: '솔직히 짚으면, ',
      tail: ' — 장점과 같은 뿌리에서 나온 결이에요.',
      tails: [' — 장점과 같은 뿌리에서 나온 결이에요.', ' — 그래서 딱 잘라 말하기 어려워요.', ' — 한쪽만 보면 놓치는 부분이에요.'],
      close: '강점을 살리는 일과 약점을 줄이는 일은 결국 같은 작업이에요.'
    },
    5: {
      level: 5, key: 'direct', label: '현실적 직설', pose: 'analyze', accent: 0.5,
      open: '돌려 말하지 않고 현실적으로 말할게요.',
      lead: '지금 구조대로면, ',
      tail: ' — 이건 성격 문제가 아니라 구조의 문제예요.',
      tails: [' — 이건 성격 문제가 아니라 구조의 문제예요.', ' — 좋게 말하면 강점, 나쁘게 말하면 반복이에요.', ' — 지금 구조대로면 같은 일이 다시 생겨요.'],
      close: '구조를 알면 바꿀 수 있고, 모르면 같은 자리에서 반복돼요.'
    },
    8: {
      level: 8, key: 'sharp', label: '강한 비판', pose: 'roast', accent: 0.8,
      open: '불편해도 들어야 할 부분부터 말할게요.',
      lead: '변명할 여지 없이, ',
      tail: ' — 이 부분은 이미 여러 번 반복됐을 가능성이 커요.',
      tails: [' — 이 부분은 이미 여러 번 반복됐을 가능성이 커요.', ' — 변명할 여지가 없는 구조예요.', ' — 이건 운이 아니라 패턴이에요.'],
      close: '아픈 말은 미워서가 아니라, 같은 손실을 줄이려고 하는 거예요.'
    },
    10: {
      level: 10, key: 'roast', label: 'HARD ROAST', pose: 'roast', accent: 1,
      open: '각오하세요. 사주는 당신 편이 아니라 사실 편이에요.',
      lead: '팩트만 말하면, ',
      tail: ' — 좋게 포장해 줄 생각은 없어요.',
      tails: [' — 좋게 포장해 줄 생각은 없어요.', ' — 이게 당신이 반복해 온 방식이에요.', ' — 듣기 싫어도 사실이에요.'],
      close: '이 말이 불편하다면, 그 불편함이 정확히 다음 숙제예요.'
    }
  };
  var LEVELS = [0, 3, 5, 8, 10];

  function toneOf(v) {
    var x = Number(v);
    if (isNaN(x)) x = 5;
    var best = LEVELS[0], gap = Math.abs(x - best);
    LEVELS.forEach(function (l) { if (Math.abs(x - l) < gap) { best = l; gap = Math.abs(x - l); } });
    return TONES[best];
  }

  /* ---------- 일간(천간) 성향 ---------- */
  var STEM_PROFILE = {
    갑: {
      image: '큰 나무',
      traditional: '甲木은 하늘로 곧게 뻗는 큰 나무의 상(象)입니다. 방향을 세우면 그쪽으로 밀고 나가는 곧음과 앞장서는 기질로 읽습니다.',
      modern: '목표가 정해지면 장기 계획을 세워 유지하는 힘으로 나타날 수 있습니다. 반대로 방향이 한 번 틀어지면 수정보다 밀어붙이는 쪽으로 기울 수 있습니다.',
      counter: '비겁이 많으면 곧음이 고집으로 굳고, 금(金)의 제어가 강하면 유연함으로 바뀌어 해석이 달라집니다.',
      action: '분기마다 방향을 다시 확인하는 점검 장치를 두는 편이 좋습니다.'
    },
    을: {
      image: '덩굴과 풀',
      traditional: '乙木은 덩굴과 풀의 상입니다. 뿌리내린 자리에서 환경에 맞춰 뻗어 나가는 적응력과 생존력으로 읽습니다.',
      modern: '정면 돌파보다 우회와 협상을 택하는 경향으로 나타날 수 있습니다. 기댈 구조가 없으면 방향을 잃기 쉬워, 의지할 틀을 먼저 만드는 편이 효율적입니다.',
      counter: '인성이 두터우면 유연함이 아니라 우유부단으로 읽힐 수 있습니다.',
      action: '큰 결정 전에 지금 맞추고 있는 것인지 미루고 있는 것인지 구분해 보세요.'
    },
    병: {
      image: '태양',
      traditional: '丙火는 태양의 상입니다. 밝게 드러내고 주변을 데우는 확산의 기질로 읽습니다.',
      modern: '표현이 빠르고 분위기를 끌어올리는 힘으로 나타날 수 있습니다. 반면 집중이 분산되면 한 가지를 깊게 마무리하기 어려울 수 있습니다.',
      counter: '수의 제어가 강하면 드러냄이 줄고, 화가 과하면 열기만 남아 소모가 커집니다.',
      action: '말로 낸 일을 하나씩 끝내는 마감 장치를 두는 것이 핵심입니다.'
    },
    정: {
      image: '촛불',
      traditional: '丁火는 촛불·등불의 상입니다. 좁고 깊게 비추는 집중과 내밀한 열정으로 읽습니다.',
      modern: '관심 있는 대상에 몰입해 완성도를 높이는 힘으로 나타날 수 있습니다. 관심 밖의 일에는 에너지가 잘 붙지 않을 수 있습니다.',
      counter: '화가 약하면 열정이 아니라 예민함으로, 인성이 과하면 집착으로 읽힐 수 있습니다.',
      action: '몰입과 집착을 구분할 기준(시간·분량)을 미리 정해 두세요.'
    },
    무: {
      image: '산',
      traditional: '戊土는 산의 상입니다. 쉽게 움직이지 않고 자리를 지키는 신뢰와 중량으로 읽습니다.',
      modern: '급한 변화보다 검증된 방식을 선호하는 경향으로 나타날 수 있습니다. 변화가 필요한 순간에도 관성적으로 버티면 기회를 놓칠 수 있습니다.',
      counter: '목의 소통이 강하면 산이 아니라 막힘으로, 수가 많으면 진흙으로 읽힙니다.',
      action: '버틸 일과 바꿀 일을 목록으로 나눠 두는 습관이 도움이 됩니다.'
    },
    기: {
      image: '밭',
      traditional: '己土는 밭의 상입니다. 받아들여 기르고 세밀하게 관리하는 실용의 기질로 읽습니다.',
      modern: '사람과 자원을 챙기고 조율하는 역할로 나타날 수 있습니다. 반면 자기 몫을 뒤로 미루다 소진될 수 있습니다.',
      counter: '토가 과하면 수용이 아니라 자기 억제로, 목이 강하면 관리가 통제로 읽힐 수 있습니다.',
      action: '챙기는 목록에 내 몫 한 칸을 반드시 넣어 두세요.'
    },
    경: {
      image: '무쇠와 도끼',
      traditional: '庚金은 무쇠와 도끼의 상입니다. 결단과 직선적인 추진력으로 읽습니다.',
      modern: '문제를 정면으로 다루고 빠르게 정리하는 힘으로 나타날 수 있습니다. 속도가 사람을 앞지르면 관계에 마찰이 생길 수 있습니다.',
      counter: '수가 많으면 결단이 아니라 냉정함으로, 화가 강하면 강함이 조급함으로 읽힙니다.',
      action: '결론을 말하기 전에 상대의 속도를 한 박자 확인하는 습관이 마찰을 줄입니다.'
    },
    신: {
      image: '보석과 칼날',
      traditional: '辛金은 보석과 칼날의 상입니다. 정밀함과 완성도, 날카로운 감각으로 읽습니다.',
      modern: '디테일을 잡아내고 품질을 끌어올리는 힘으로 나타날 수 있습니다. 기준이 높아 자신과 타인 모두에게 엄격해질 수 있습니다.',
      counter: '토가 두터우면 보석이 묻혀 재능이 드러나기 어렵고, 화가 강하면 날이 무뎌집니다.',
      action: '충분히 좋은 수준을 미리 정해 두고 거기서 멈추는 연습을 해 보세요.'
    },
    임: {
      image: '바다와 큰물',
      traditional: '壬水는 바다와 큰물의 상입니다. 넓게 흐르고 품는 포용과 확장으로 읽습니다.',
      modern: '큰 그림을 보고 흐름을 타는 힘으로 나타날 수 있습니다. 범위가 넓어 마무리가 흐려질 수 있습니다.',
      counter: '토가 강하면 바다가 갇혀 답답해지고, 목이 많으면 흐름이 분산됩니다.',
      action: '큰 흐름마다 끝나는 지점을 숫자로 정해 두세요.'
    },
    계: {
      image: '이슬비와 샘',
      traditional: '癸水는 이슬비와 샘의 상입니다. 스며들어 감지하고 조용히 축적하는 지혜로 읽습니다.',
      modern: '분위기와 맥락을 먼저 읽고 움직이는 감각으로 나타날 수 있습니다. 생각이 안으로만 돌면 표현이 늦어질 수 있습니다.',
      counter: '토가 강하면 샘이 막혀 고이고, 화가 강하면 증발해 지속력이 약해집니다.',
      action: '느낀 것을 하루 한 줄이라도 밖으로 꺼내는 연습이 도움이 됩니다.'
    }
  };

  /* ---------- 오행별 직업·환경 키워드 ---------- */
  var EL_WORK = {
    목: { field: '기획·교육·출판·설계처럼 자라남과 구조를 다루는 일', env: '새로운 시도를 견디는 조직, 성장 단계의 팀' },
    화: { field: '마케팅·콘텐츠·예술·영업처럼 드러냄과 확산이 핵심인 일', env: '사람을 만나고 반응이 즉각 오는 환경' },
    토: { field: '운영·관리·부동산·농업·행정처럼 기반을 유지하는 일', env: '절차가 안정적이고 성과가 누적되는 환경' },
    금: { field: '재무·법·기술·품질·보안처럼 정밀함과 규율이 필요한 일', env: '기준이 분명하고 결과가 수치로 확인되는 환경' },
    수: { field: '연구·상담·유통·물류·데이터처럼 흐름과 정보를 다루는 일', env: '변화가 많고 이동과 재량이 넓은 환경' }
  };
  var EL_MONEY = {
    목: '기획·교육·콘텐츠처럼 시간을 들여 키우는 방식',
    화: '노출·영업·콘텐츠처럼 주목을 받아 바꾸는 방식',
    토: '운영·임대·누적 관리처럼 쌓아 두는 방식',
    금: '기술·자격·정산처럼 정확도로 값을 매기는 방식',
    수: '중개·유통·정보·연구처럼 흐름을 타는 방식'
  };

  /* ---------- 십성 그룹 요약 ---------- */
  var GROUP_TEXT = {
    비겁: {
      name: '비겁', keyword: '자기 확신과 추진',
      strong: '내 기준이 분명하고 밀고 나가는 힘이 강한 편입니다.',
      weak: '자기 주장을 세우는 힘이 얇아 남의 속도에 끌려가기 쉽습니다.',
      counter: '비겁이 강하다는 것은 자율성의 근거이지, 협업 능력의 근거는 아닙니다.'
    },
    인성: {
      name: '인성', keyword: '수용과 축적',
      strong: '정보를 모으고 검증해 자기 것으로 만드는 힘이 강합니다.',
      weak: '배움을 오래 붙잡지 못하고 검증 없이 뛰어들기 쉽습니다.',
      counter: '인성은 보호이자 지연입니다. 두터울수록 시작이 늦어질 수 있습니다.'
    },
    식상: {
      name: '식상', keyword: '표현과 산출',
      strong: '생각을 밖으로 꺼내 결과물로 만드는 힘이 강합니다.',
      weak: '표현이 늦어 속마음을 오해받기 쉽고, 결과물로 남기는 일이 적습니다.',
      counter: '식상은 소모이기도 합니다. 많이 내보내면 안쪽이 비어 판단이 흐려질 수 있습니다.'
    },
    재성: {
      name: '재성', keyword: '현실과 실익',
      strong: '현실의 자원과 이해관계를 계산하는 감각이 강합니다.',
      weak: '실무·정산·자원 관리에 대한 감각이 얇아 결과가 새기 쉽습니다.',
      counter: '재성은 대상이지 소유가 아닙니다. 많다고 관리 능력이 따라오지는 않습니다.'
    },
    관성: {
      name: '관성', keyword: '규율과 책임',
      strong: '규칙과 책임을 지키는 힘이 강해 조직에서 신뢰를 얻습니다.',
      weak: '외부의 기준에 묶이기보다 자기 방식대로 움직이려는 성향이 강합니다.',
      counter: '관성은 억제이자 보호입니다. 없으면 자유롭지만 중심이 흔들릴 수 있습니다.'
    }
  };

  /* ---------- 원국 사실 정리 ---------- */
  function factsOf(result, a) {
    var el = {}, elHanja = {}, elCount = {};
    a.elementPower.forEach(function (e) {
      el[e.element] = e.ratio; elHanja[e.element] = e.hanja; elCount[e.element] = e.count;
    });
    var g = a.strength.groups;
    var rel = a.relations;
    var idxOf = {};
    a.pillars.forEach(function (p, i) { idxOf[p.pos] = i; });

    function pairHits(idx, tables) {
      var out = [];
      tables.forEach(function (tb) {
        (rel[tb] || []).forEach(function (h) {
          if (h.positions && h.positions.indexOf(idx) >= 0) out.push(h);
        });
      });
      return out;
    }
    var HARM = ['chung', 'hyeong', 'pa', 'hae'];
    var HAP = ['yukhap', 'samhap', 'banghap'];

    var dayIdx = idxOf['일'] != null ? idxOf['일'] : 2;
    var monthIdx = idxOf['월'] != null ? idxOf['월'] : 1;
    var yearIdx = idxOf['년'] != null ? idxOf['년'] : 0;
    var hourIdx = idxOf['시'];

    var tg = [['비겁', g.biGyeop.ratio], ['인성', g.inSeong.ratio], ['식상', g.sikSang.ratio],
      ['재성', g.jaeSeong.ratio], ['관성', g.gwanSeong.ratio]]
      .sort(function (x, y) { return y[1] - x[1]; });

    var dayStemRow = null;
    a.stems.forEach(function (s) { if (s.pos === '일') dayStemRow = s; });

    var counts = { 비견: 0, 겁재: 0, 식신: 0, 상관: 0, 편재: 0, 정재: 0, 편관: 0, 정관: 0, 편인: 0, 정인: 0 };
    result.tenGods.forEach(function (t) {
      if (counts[t.stemGod] != null) counts[t.stemGod]++;
      if (counts[t.branchGod] != null) counts[t.branchGod]++;
    });
    var hiddenGods = { 비견: 0, 겁재: 0, 식신: 0, 상관: 0, 편재: 0, 정재: 0, 편관: 0, 정관: 0, 편인: 0, 정인: 0 };
    result.hiddenStems.forEach(function (h) {
      h.items.forEach(function (it) { if (hiddenGods[it.tenGod] != null) hiddenGods[it.tenGod]++; });
    });
    function godCount(gods) { return gods.reduce(function (s, k) { return s + counts[k]; }, 0); }

    var dayPillar = result.pillars.day;
    var monthPillar = result.pillars.month;
    var dayStage = null;
    result.stages.forEach(function (s) { if (s.pos === '일') dayStage = s; });

    var f = {
      name: (result.input.name || '').trim(),
      gender: result.input.gender,
      threePillar: !result.pillars.hour,
      dayKo: result.dayMaster.stemKo,
      dayHanja: result.dayMaster.stemHanja,
      dayEl: result.dayMaster.element,
      yy: result.dayMaster.yinYang,
      monthKo: monthPillar.branchKo,
      monthHanja: monthPillar.branchHanja,
      monthEl: monthPillar.branchElement,
      monthStemGod: null,
      seasonLabel: a.season.label,
      temp: a.season.temp,
      hum: a.season.hum,
      strengthKey: a.strength.verdict,
      strengthLabel: a.strength.traditional.label,
      tradScore: a.strength.traditional.score,
      modernLabel: a.strength.modern.label,
      modernRatio: a.strength.modern.ratio,
      agree: a.strength.agree,
      ally: a.strength.allyRatio,
      g: { bi: g.biGyeop.ratio, in: g.inSeong.ratio, sik: g.sikSang.ratio, jae: g.jaeSeong.ratio, gwan: g.gwanSeong.ratio },
      gEl: { bi: g.biGyeop.element, in: g.inSeong.element, sik: g.sikSang.element, jae: g.jaeSeong.element, gwan: g.gwanSeong.element },
      el: el,
      elHanja: elHanja,
      elCount: elCount,
      totalChars: result.counts.total,
      dominant: tg.length ? ELS.slice().sort(function (x, y) { return el[y] - el[x]; })[0] : '목',
      weakest: ELS.slice().sort(function (x, y) { return el[x] - el[y]; })[0],
      missing: ELS.filter(function (e) { return !(result.counts.elements[e] || 0); }),
      topGroup: tg[0][0], topGroupRatio: tg[0][1],
      lowGroup: tg[4][0], lowGroupRatio: tg[4][1],
      gyeok: a.gyeokguk.name,
      gyeokHanja: a.gyeokguk.hanja,
      gyeokStrength: a.gyeokguk.strength,
      gyeokBasis: a.gyeokguk.basis,
      support: a.gyeokguk.support.slice(),
      breaks: a.gyeokguk.breaks.slice(),
      eokbuEl: a.yongsin.eokbu.element,
      eokbuGod: a.yongsin.eokbu.tenGod,
      eokbuStrength: a.yongsin.eokbu.strength,
      johuEl: a.yongsin.johu.element,
      johuSecondary: a.yongsin.johu.secondary ? a.yongsin.johu.secondary.element : null,
      tongEl: a.yongsin.tonggwan.element,
      consensus: a.yongsin.consensus,
      counts: counts,
      hiddenGods: hiddenGods,
      godCount: godCount,
      dayBranchKo: dayPillar.branchKo,
      dayBranchHanja: dayPillar.branchHanja,
      dayBranchEl: dayPillar.branchElement,
      dayBranchGod: result.tenGods[2] ? result.tenGods[2].branchGod : '',
      dayStage: dayStage ? dayStage.stage : null,
      dayRoot: dayStemRow ? dayStemRow.rootDepth : null,
      noRoot: !!(dayStemRow && dayStemRow.rootDepth === '무근'),
      jong: a.jonggyeok && a.jonggyeok.candidate ? a.jonggyeok.type : null,
      spouseGroup: result.input.gender === 'female' ? '관성' : '재성',
      spouseGods: result.input.gender === 'female' ? ['정관', '편관'] : ['정재', '편재'],
      monthHits: pairHits(monthIdx, HARM),
      dayHits: pairHits(dayIdx, HARM),
      hourHits: hourIdx != null ? pairHits(hourIdx, HARM) : [],
      yearHits: pairHits(yearIdx, HARM),
      dayHaps: pairHits(dayIdx, HAP),
      monthHaps: pairHits(monthIdx, HAP),
      overlaps: rel.overlaps.slice(),
      relations: rel,
      saenggeukNotes: a.saenggeuk.notes.slice(),
      johuCondition: a.yongsin.johu.condition,
      unknown: a.unknownTime
    };
    f.monthStemGod = result.tenGods[1] ? result.tenGods[1].stemGod : null;
    f.stemProfile = STEM_PROFILE[f.dayKo] || STEM_PROFILE['갑'];
    f.elWork = EL_WORK[f.dominant];
    f.elWorkWeak = EL_WORK[f.weakest];
    return f;
  }

  /* ---------- 항목 · 카테고리 조립 ---------- */
  function item(label, ev, traditional, modern, counter, action) {
    var basis = ev.filter(Boolean);
    var strength = basis.length >= 3 ? '높음' : basis.length === 2 ? '보통' : '낮음';
    return {
      label: label,
      evidence: basis.join(' · '),
      basis: basis,
      traditional: traditional,
      modern: modern,
      counter: counter,
      strength: strength,
      action: action
    };
  }

  function category(key, title, hanja, pose, items, extra, f) {
    var c = {
      key: key, title: title, hanja: hanja, pose: pose,
      items: items,
      headlines: extra && extra.headlines ? extra.headlines : null,
      lists: extra && extra.lists ? extra.lists : null,
      checklist: extra && extra.checklist ? extra.checklist : null
    };
    /* 쉬운 설명 레이어: 화면은 easy를 먼저 보여 주고, 위의 6단 근거는 접힌 토글로 보낸다. */
    var Easy = global.NOAH && global.NOAH.SajuEasy;
    if (Easy && f) {
      try {
        c.easyIntro = Easy.categoryIntro(key, f);
        c.items.forEach(function (it) { it.easy = Easy.itemText(key, it, f); });
      } catch (e) { /* 쉬운 설명을 못 만들면 전문 해석만 표시한다 */ }
    }
    /* v2.3 — 고정 「반대 가능성」·「현실적인 대응」을 이 사주의 값에 맞춰 바꾼다. */
    var V23 = global.NOAH && global.NOAH.SajuV23;
    if (V23 && f) {
      c.items.forEach(function (it) {
        try {
          it.counter = V23.counterFor(key, it.label, f, it.counter);
          it.action = V23.actionFor(key, it.label, f, it.action);
        } catch (e) { /* 기존 문장 유지 */ }
      });
    }
    return c;
  }

  function hitText(h) {
    return { 충: '충', 형: '형', 파: '파', 해: '해' }[h.type] || h.type;
  }
  function hitsText(list) {
    if (!list.length) return '';
    var names = uniq(list.map(function (h) { return h.name; }));
    return names.slice(0, 3).join('·');
  }

  /* ---------- 1. 기본 성향 ---------- */
  function personalityCategory(f) {
    var sp = f.stemProfile;
    var items = [];

    /* 1) 타고난 성향 */
    items.push(item('타고난 성향',
      ['일간 ' + f.dayHanja + ' ' + f.dayKo + ' (' + f.dayEl + ' · ' + f.yy + ')',
        '월령 ' + f.monthKo + '월(' + f.monthHanja + '월) ' + f.seasonLabel + ' · 계절 ' + f.temp + '/' + f.hum,
        '신강·신약 ' + f.strengthLabel + ' (정통 ' + f.tradScore + '/100)'],
      sp.traditional,
      sp.modern + ' 일간의 뿌리는 ' + (f.noRoot ? '없어(무근) 기세가 떠 있는 편입니다.' : f.dayRoot + '까지 이어져 있습니다.'),
      sp.counter + (f.agree ? '' : ' 게다가 정통 판정(' + f.strengthLabel + ')과 현대 세력 판정(' + f.modernLabel + ')이 갈려 해석의 무게중심이 달라집니다.'),
      sp.action));

    /* 2) 사고방식 */
    var TH = {
      인성: { t: '인성이 ' + p1(f.g.in) + '로 가장 두터워, 정보를 모아 검증한 뒤 움직이는 축적형 사고입니다.', m: '근거를 쌓는 힘으로 나타나지만, 근거가 충분해도 시작이 늦어질 수 있습니다.', c: '인성이 두터워도 월지가 흔들리면 결론을 자주 뒤집습니다.', a: '조사 기간에 마감을 정해 두세요.' },
      식상: { t: '식상이 ' + p1(f.g.sik) + '로 가장 두터워, 떠오른 것을 바로 밖으로 꺼내는 발산형 사고입니다.', m: '아이디어를 빠르게 꺼내는 힘으로 나타나지만, 정리 없이 내보내면 뒤로 수습할 일이 늘어납니다.', c: '식상이 강해도 인성이 받쳐 주면 발산이 완성도로 바뀝니다.', a: '내보내기 전에 한 줄 요약을 먼저 만드는 습관이 효율을 높입니다.' },
      재성: { t: '재성이 ' + p1(f.g.jae) + '로 가장 두터워, 무엇이 남는 일인지 먼저 계산하는 실리형 사고입니다.', m: '효율을 판단하는 감각으로 나타나지만, 계산이 앞서면 사람의 마음을 놓칠 수 있습니다.', c: '재성이 많아도 일간이 약하면 계산만 하고 실행이 따라오지 못합니다.', a: '판단 기준에 사람과 관계 항목을 한 줄 넣어 두세요.' },
      관성: { t: '관성이 ' + p1(f.g.gwan) + '로 가장 두터워, 기준과 순서를 세워 움직이는 규범형 사고입니다.', m: '책임을 지키는 힘으로 나타나지만, 기준이 굳으면 예외 상황에서 경직될 수 있습니다.', c: '관성이 강해도 식상이 받쳐 주면 규율이 유연한 원칙으로 바뀝니다.', a: '예외를 허용할 범위를 미리 정해 두세요.' },
      비겁: { t: '비겁이 ' + p1(f.g.bi) + '로 가장 두터워, 남의 기준보다 자기 판단을 먼저 세우는 자기 기준형 사고입니다.', m: '결단이 빠른 힘으로 나타나지만, 검증 없이 밀면 같은 실수를 반복할 수 있습니다.', c: '비겁이 강해도 관성이 있으면 자기 기준이 사회적 기준과 조율됩니다.', a: '결정 전에 반대 의견을 한 번은 들어 보세요.' }
    }[f.topGroup];
    items.push(item('사고방식',
      ['십성 세력 1위 ' + f.topGroup + ' ' + p1(f.topGroupRatio),
        '2위 ' + (function () {
          var arr = [['비겁', f.g.bi], ['인성', f.g.in], ['식상', f.g.sik], ['재성', f.g.jae], ['관성', f.g.gwan]]
            .sort(function (x, y) { return y[1] - x[1]; });
          return arr[1][0] + ' ' + p1(arr[1][1]);
        })()],
      TH.t, TH.m, TH.c, TH.a));

    /* 3) 판단력 */
    var jd = f.g.gwan >= 22
      ? '관성이 ' + p1(f.g.gwan) + '로 받쳐 주어 기준이 분명한 판단을 합니다.'
      : f.g.gwan >= 12
        ? '관성이 ' + p1(f.g.gwan) + '로 중간 정도여서 상황에 따라 기준이 흔들릴 수 있습니다.'
        : '관성이 ' + p1(f.g.gwan) + '로 얇아 외부 기준보다 자기 판단에 의존합니다.';
    var jdSpeed = f.g.in >= 25 ? '신중한 편' : f.g.sik >= 20 ? '빠른 편' : '신중한 편';
    items.push(item('판단력',
      ['관성 ' + p1(f.g.gwan), '일간 ' + (f.noRoot ? '무근' : f.dayRoot + ' 통근'), f.dayHits.length ? '일지 ' + hitsText(f.dayHits) : ''],
      jd + ' 판단의 속도는 ' + jdSpeed + '입니다.',
      '결정을 내릴 때 ' + (jdSpeed === '신중한 편' ? '근거를 충분히 모은 뒤' : '경험이나 직감을 먼저') + ' 움직이는 경향으로 나타날 수 있습니다.',
      f.dayHits.length
        ? '일지가 ' + hitsText(f.dayHits) + '의 영향을 받아, 판단이 선 뒤에도 마음이 자주 바뀔 수 있습니다.'
        : '지지 관계가 단순해 판단이 흔들릴 구조적 요인은 크지 않습니다.',
      '큰 결정은 24시간을 두고 다시 확인하는 규칙을 두세요.'));

    /* 4) 창의성 */
    var cr = f.g.sik >= 25 ? '높음' : f.g.sik >= 13 ? '보통' : '낮음';
    items.push(item('창의성',
      ['식상 ' + p1(f.g.sik), '인성 ' + p1(f.g.in), f.el['화'] >= 18 ? '화 ' + p1(f.el['화']) : ''],
      cr === '높음'
        ? '식상이 ' + p1(f.g.sik) + '로 두터워 생각을 형태로 바꾸는 창의성이 활발한 구조입니다.'
        : cr === '보통'
          ? '식상이 ' + p1(f.g.sik) + '로 중간 정도여서, 필요할 때 아이디어를 꺼내는 편입니다.'
          : '식상이 ' + p1(f.g.sik) + '로 얇아 새것을 만들기보다 잘 다듬는 쪽에 강점이 있습니다.',
      '아이디어를 내는 방식은 ' + (f.g.in >= 20 ? '기존 재료를 조합하는 쪽' : '즉흥적으로 튀어나오는 쪽') + '으로 나타날 수 있습니다.',
      f.g.in >= 25 ? '인성이 강해 아이디어를 검증하다 지치는 쪽으로 흐를 수 있습니다.' : '식상이 과하면 벌인 일을 마무리하지 못할 수 있습니다.',
      '아이디어는 하나만 남기고 나머지는 보류 목록에 넣는 규칙이 도움이 됩니다.'));

    /* 5) 실행력 */
    var ex = f.g.bi + f.g.sik;
    items.push(item('실행력',
      ['비겁 ' + p1(f.g.bi) + ' + 식상 ' + p1(f.g.sik) + ' = ' + p1(ex),
        f.noRoot ? '일간 무근' : '일간 ' + f.dayRoot + ' 통근',
        f.dayHits.length ? '일지 ' + hitsText(f.dayHits) : ''],
      ex >= 40
        ? '추진력과 산출이 함께 받쳐 주어 시작과 마무리가 모두 가능한 구조입니다.'
        : ex >= 25
          ? '추진력은 있으나 기복이 있어, 시작은 빠르고 마무리는 느린 편입니다.'
          : '추진력이 얇아 계획은 세우지만 첫걸음이 늦어질 수 있습니다.',
      f.noRoot
        ? '초반에는 빠르게 나가다 중간에 힘이 빠지는 패턴이 나타날 수 있습니다.'
        : f.g.in >= 25
          ? '뿌리와 인성이 받쳐 주어 마무리까지 끌고 가는 힘은 있으나, 시작이 늦어질 수 있습니다.'
          : '뿌리가 있어 한 번 시작한 일을 오래 끌고 가는 힘이 있습니다.',
      '실행력은 의지의 문제가 아니라 구조의 문제입니다. 힘을 빌릴 사람을 정해 두는 편이 빠릅니다.',
      '시작 전에 첫 10분에 할 일을 하나 정해 두세요.'));

    /* 6) 독립성 */
    items.push(item('독립성',
      ['비겁 ' + p1(f.g.bi), '관성 ' + p1(f.g.gwan), /양인|건록/.test(f.gyeok) ? '격국 ' + f.gyeok : '격국 ' + f.gyeok],
      f.g.bi >= f.g.gwan
        ? '비겁이 관성보다 두터워 자기 결정으로 움직이려는 독립성이 강한 구조입니다.'
        : '관성이 비겁보다 두터워 조직의 틀 안에서 안정을 찾는 쪽입니다.',
      f.g.bi >= 25 ? '혼자 결정하고 혼자 책임지는 상황에서 힘이 나는 경향으로 나타날 수 있습니다.' : '틀이 정해져 있을 때 오히려 성과가 나는 경향으로 나타날 수 있습니다.',
      '독립성은 직업 선택의 문제이지 우열의 문제가 아닙니다. 재량의 폭이 성과를 좌우합니다.',
      '재량이 필요한 일과 규칙이 필요한 일을 구분해 배치하세요.'));

    /* 7) 자존심 */
    var pr = /양인/.test(f.gyeok) ? '양인' : /건록/.test(f.gyeok) ? '건록' : null;
    items.push(item('자존심',
      [pr ? '월지 ' + pr + ' 구조' : '월지 ' + f.monthKo + ' · ' + f.gyeok, '비겁 ' + p1(f.g.bi), '관성 ' + p1(f.g.gwan)],
      pr
        ? pr + ' 구조에 비겁이 ' + p1(f.g.bi) + '로 받쳐 주어 자존심이 강하고 무시당하는 것에 민감합니다.'
        : '비겁 ' + p1(f.g.bi) + ' 기준으로 자존심은 ' + (f.g.bi >= 22 ? '강한 편' : f.g.bi >= 12 ? '보통' : '낮은 편') + '입니다.',
      f.g.bi >= 22
        ? '자존심이 상하는 순간 반응이 커지고, 그 반응이 관계의 방향을 바꾸는 힘으로 작용할 수 있습니다.'
        : '자존심을 앞세우기보다 상황을 보는 쪽이라, 무시당해도 바로 반응하지 않는 대신 속으로 오래 남길 수 있습니다.',
      '자존심이 강해도 인성이 받쳐 주면 그것이 품위로 바뀌고, 식상이 받치면 자존심이 표현욕으로 바뀝니다.',
      '무시당했다고 느낄 때 바로 반응하지 말고 하루를 두세요.'));

    /* 8) 인정 욕구 */
    items.push(item('인정 욕구',
      ['관성 ' + p1(f.g.gwan), '식상 ' + p1(f.g.sik), '인성 ' + p1(f.g.in)],
      '관성과 식상의 합이 ' + p1(f.g.gwan + f.g.sik) + '로, ' +
      (f.g.gwan + f.g.sik >= 35 ? '인정과 평가에 대한 반응이 큰 구조입니다.' : '인정 욕구는 있으나 앞세우지 않는 구조입니다.'),
      '성과를 인정받을 때 동력이 붙고, 인정이 없으면 흥미를 잃는 경향으로 나타날 수 있습니다.',
      '인정 욕구가 강하다는 것은 허세가 아니라 에너지의 방향을 알려 주는 신호입니다.',
      '인정받고 싶은 대상을 한 명으로 좁히면 에너지 낭비가 줄어듭니다.'));

    /* 9) 감정 표현 */
    items.push(item('감정 표현',
      ['식상 ' + p1(f.g.sik), '인성 ' + p1(f.g.in), '토 ' + p1(f.el['토'])],
      f.g.sik >= 20
        ? '식상이 ' + p1(f.g.sik) + '로 감정을 밖으로 표현하는 쪽이 자연스럽습니다.'
        : '식상이 ' + p1(f.g.sik) + '로 감정을 안에서 정리하는 쪽입니다.',
      (f.el['토'] >= 30 && f.g.sik >= 18)
        ? '겉으로는 표현이 빠르지만, 토가 ' + p1(f.el['토']) + '로 두터워 중요한 감정은 눌러 두는 이중 구조로 나타날 수 있습니다. 누른 감정은 몸의 긴장으로 남기 쉽습니다.'
        : f.el['토'] >= 30
          ? '토가 ' + p1(f.el['토']) + '로 두터워 감정을 누르고 버티는 경향으로 나타날 수 있습니다. 누른 감정은 몸의 긴장으로 남기 쉽습니다.'
          : '감정의 기복이 겉으로 크게 드러나지 않을 수 있습니다.',
      f.g.in >= 25 ? '인성이 강해 표현하기 전에 말이 너무 많아질 수 있습니다.' : '표현이 적으면 오해를 사기 쉽습니다.',
      '감정은 결론이 아니라 정보입니다. 하루 한 번 상태를 한 단어로 적어 보세요.'));

    /* 10) 스트레스 반응 */
    var stressHits = f.monthHits.concat(f.dayHits);
    items.push(item('스트레스 반응',
      [stressHits.length ? '월지·일지 ' + hitsText(stressHits) : '월지·일지 관계 단순',
        '관성 ' + p1(f.g.gwan),
        '조후 ' + (f.temp === '한' ? '한랭' : f.temp === '열' ? '조열' : '중간')],
      stressHits.length
        ? '중심이 되는 지지가 ' + hitsText(stressHits) + '의 영향을 받아, 압박이 오면 생활 리듬부터 흔들리는 구조입니다.'
        : '지지가 단순해 스트레스가 와도 생활 리듬을 크게 잃지 않는 구조입니다.',
      f.g.gwan >= 22
        ? '책임이 몰릴 때 긴장이 오래 남고, 그 긴장이 판단을 경직시키는 경향으로 나타날 수 있습니다.'
        : '외부 압박보다 내적 동기 부족이 스트레스로 나타날 수 있습니다.',
      '스트레스 반응은 의지가 아니라 회복 장치의 문제입니다.',
      '잠·식사·이동 중 하나를 먼저 고정하면 회복이 빨라집니다.'));

    return category('personality', '기본 성향', '性', 'analyze', items, {
      headlines: ['타고난 결', '사고와 판단', '실행과 감정']
    }, f);
  }

  /* ---------- 2. 장점과 약점 ---------- */
  function strengthsCategory(f) {
    var top = GROUP_TEXT[f.topGroup];
    var low = GROUP_TEXT[f.lowGroup];
    var items = [];

    items.push(item('핵심 강점',
      ['십성 1위 ' + f.topGroup + ' ' + p1(f.topGroupRatio),
        '격국 ' + f.gyeok + ' (근거 ' + f.gyeokStrength + ')',
        f.support[0] || ''],
      top.strong + ' 격국은 ' + f.gyeok + '으로 잡혀, ' + f.gyeokBasis + '.',
      GROUP_TEXT[f.topGroup].keyword + ' 쪽에서 성과가 나올 가능성이 상대적으로 높습니다.',
      top.counter,
      '강점은 한 곳에 몰아 쓸 때 가장 크게 작동합니다. 잘하는 일의 종류를 세 가지로 좁혀 보세요.'));

    items.push(item('핵심 약점',
      ['십성 최하 ' + f.lowGroup + ' ' + p1(f.lowGroupRatio),
        f.breaks[0] || '파격 요인 두드러지지 않음',
        f.noRoot ? '일간 무근' : ''],
      low.weak + (f.breaks.length ? ' 여기에 ' + f.breaks[0] + bI(f.breaks[0]) + ' 겹칩니다.' : ''),
      '부족한 영역은 노력으로 채우기보다 구조로 보완하는 편이 효율적입니다.',
      '최하 그룹의 비중이 ' + p1(f.lowGroupRatio) + '로 완전히 없다고 단정할 수는 없습니다.',
      '약점은 사람을 바꾸는 대신 절차로 막습니다. 체크리스트가 그 절차입니다.'));

    /* 자기모순 */
    var contra;
    if (!f.agree) {
      contra = '정통 판정은 ' + f.strengthLabel + ', 현대 세력 판정은 ' + f.modernLabel + '입니다. 같은 사주를 두고 결론이 갈린다는 것은, 이 사람이 상황에 따라 다른 모습을 보인다는 뜻으로 읽을 수 있습니다.';
    } else if (f.overlaps.length) {
      contra = f.overlaps[0] + ' — 같은 자리에서 합과 충이 겹쳐, 붙잡으려는 마음과 놓으려는 마음이 동시에 생깁니다.';
    } else if (f.g.bi >= 20 && f.g.in >= 20) {
      contra = '비겁 ' + p1(f.g.bi) + '와 인성 ' + p1(f.g.in) + '가 함께 두터워, 혼자 밀고 나가려는 마음과 기대고 싶은 마음이 공존합니다.';
    } else if (f.g.sik >= 20 && f.g.in >= 20) {
      contra = '식상 ' + p1(f.g.sik) + '와 인성 ' + p1(f.g.in) + '가 함께 있어, 말하고 싶은 마음과 참고 싶은 마음이 부딪칩니다.';
    } else {
      contra = '서로 다른 두 기운이 비슷한 세력(' + f.topGroup + ' ' + p1(f.topGroupRatio) + ' / ' + f.lowGroup + ' ' + p1(f.lowGroupRatio) + ')으로 맞서, 상황에 따라 기준이 바뀌는 모습이 나타날 수 있습니다.';
    }
    items.push(item('자기모순 가능성',
      (f.agree ? ['정통·현대 판정 일치(' + f.strengthLabel + ')'] : ['정통 ' + f.strengthLabel, '현대 ' + f.modernLabel])
        .concat(f.overlaps.length ? ['겹치는 관계: ' + f.overlaps[0]] : [(function () {
          var arr = [['비겁', f.g.bi], ['인성', f.g.in], ['식상', f.g.sik], ['재성', f.g.jae], ['관성', f.g.gwan]]
            .sort(function (x, y) { return y[1] - x[1]; });
          return '상위 두 세력 ' + arr[0][0] + ' ' + p1(arr[0][1]) + ' · ' + arr[1][0] + ' ' + p1(arr[1][1]);
        })()]),
      contra,
      '이 모순은 결함이 아니라 상황 대응의 폭으로 볼 수도 있습니다. 다만 결정 직후의 후회로 나타나기 쉽습니다.',
      '모순이 있다는 해석 자체가 틀릴 수 있습니다. 한쪽 판정만 맞을 수도 있습니다.',
      '큰 결정을 내린 뒤 24시간 안에 뒤집지 않는다는 규칙을 두세요.'));

    /* 반복 패턴 */
    var pattern;
    if (f.monthHits.length) {
      pattern = '월지가 ' + hitsText(f.monthHits) + '의 영향을 받아, 일이 잘 풀리다가도 중심에서 한 번씩 끊기는 패턴이 반복될 수 있습니다.';
    } else if (f.noRoot) {
      pattern = '일간이 무근이라 시작은 가볍게 하지만, 중간에 힘이 빠져 방향을 바꾸는 패턴이 반복될 수 있습니다.';
    } else if (f.g.in >= 25) {
      pattern = '인성이 두터워 준비를 오래 하다가 시작하는 패턴이 반복될 수 있습니다.';
    } else if (f.g.sik >= 25) {
      pattern = '식상이 두터워 벌이는 일이 늘고, 수습이 뒤로 밀리는 패턴이 반복될 수 있습니다.';
    } else {
      pattern = '비슷한 상황에서 같은 방식으로 대응하는 습관이 있습니다. 그것이 안정이자 한계입니다.';
    }
    items.push(item('반복 패턴',
      [f.monthHits.length ? '월지 ' + hitsText(f.monthHits) : '월지 충·형 없음',
        '일간 ' + (f.noRoot ? '무근' : f.dayRoot + ' 통근'),
        '인성 ' + p1(f.g.in) + ' · 식상 ' + p1(f.g.sik)],
      pattern,
      '같은 패턴이 반복되는 이유는 의지가 아니라 구조가 같은 신호를 계속 보내기 때문입니다.',
      '패턴은 환경이 바뀌면 사라질 수도 있습니다. 모든 반복을 성격으로 단정하지 마세요.',
      '반복되는 지점을 세 번 기록하면, 그중 두 번은 환경 문제로 드러납니다.'));

    /* 실패 위험 */
    var risk = f.breaks.length
      ? '규칙 기준으로 확인된 위험 요인은 ' + f.breaks.slice(0, 2).join(', ') + '입니다.'
      : '규칙 기준으로 뚜렷한 파격 요인은 확인되지 않았습니다. 위험은 구조가 아니라 습관에서 올 수 있습니다.';
    items.push(item('실패 위험',
      f.breaks.length ? f.breaks.slice(0, 2) : ['파격 요인 없음', '십성 최하 ' + f.lowGroup + ' ' + p1(f.lowGroupRatio)],
      risk,
      '실패는 예측이 아니라 확률의 문제입니다. 위험 요인을 미리 알고 있으면 손실의 크기를 줄일 수 있습니다.',
      '파격 요인이 있어도 대운·환경에 따라 작용하지 않을 수 있습니다. 이 앱은 대운을 해석에 넣지 않습니다.',
      '위험 요인마다 "최악의 경우 손실 규모"를 먼저 적어 두세요. 숫자가 보이면 대응이 빨라집니다.'));

    /* 개선 전략 */
    var yongTxt = f.eokbuEl === f.johuEl ? f.eokbuEl : f.eokbuEl + '·' + f.johuEl;
    items.push(item('개선 전략',
      ['억부용신 ' + HANJA[f.eokbuEl] + '(' + f.eokbuEl + ') · ' + f.eokbuGod,
        '조후 ' + HANJA[f.johuEl] + '(' + f.johuEl + ')',
        '최하 그룹 ' + f.lowGroup + ' ' + p1(f.lowGroupRatio)],
      '전통적으로는 용신 방향(' + yongTxt + ')을 생활 환경과 습관으로 보완합니다.',
      '현대적으로는 부족한 십성 그룹(' + f.lowGroup + ')의 기능을 사람·도구·절차로 대체하는 방식이 현실적입니다.',
      '용신은 학파에 따라 달라질 수 있어, 특정 오행을 무조건 채우라는 조언은 근거가 약합니다.',
      '한 번에 하나만 바꾸세요. 여러 개를 동시에 바꾸면 무엇이 효과였는지 알 수 없습니다.'));

    /* 빠른 목록 */
    var strengths = [];
    if (f.support.length) strengths.push(f.support[0]);
    if (f.g.sik >= 18) strengths.push('표현·기획으로 형태를 만드는 힘 (식상 ' + p1(f.g.sik) + ')');
    if (f.g.in >= 18) strengths.push('검증하고 축적해 안정감을 만드는 힘 (인성 ' + p1(f.g.in) + ')');
    if (f.g.jae >= 18) strengths.push('현실의 실익을 계산하는 감각 (재성 ' + p1(f.g.jae) + ')');
    if (f.g.gwan >= 18) strengths.push('규칙과 책임을 지켜 신뢰를 얻는 힘 (관성 ' + p1(f.g.gwan) + ')');
    if (f.g.bi >= 18) strengths.push('밀고 나가는 추진력 (비겁 ' + p1(f.g.bi) + ')');
    if (!strengths.length) strengths.push(f.topGroup + ' ' + p1(f.topGroupRatio) + ' — 상대적으로 가장 두터운 기운');

    var weaknesses = [];
    f.breaks.forEach(function (b) { weaknesses.push(b); });
    if (f.g.in >= 30) weaknesses.push('준비가 길어져 시작이 늦어짐 (인성 ' + p1(f.g.in) + ')');
    if (f.g.sik >= 30) weaknesses.push('벌인 일이 늘어 마무리가 밀림 (식상 ' + p1(f.g.sik) + ')');
    if (f.g.bi >= 30) weaknesses.push('협업에서 내 기준을 앞세우기 쉬움 (비겁 ' + p1(f.g.bi) + ')');
    if (f.g.jae <= 8) weaknesses.push('정산·관리에서 새기 쉬움 (재성 ' + p1(f.g.jae) + ')');
    if (f.g.gwan <= 8) weaknesses.push('외부 기준이 약해 스스로를 통제하기 어려움 (관성 ' + p1(f.g.gwan) + ')');
    if (f.noRoot) weaknesses.push('중간에 힘이 빠져 방향을 바꿈 (일간 무근)');
    if (!weaknesses.length) weaknesses.push('뚜렷한 구조적 약점은 확인되지 않음 — 습관 점검이 우선');

    var pool = [];
    if (f.g.in >= 25) pool.push('정보를 더 모으지 않고 결정하는 연습');
    if (f.g.sik >= 25) pool.push('말로 끝내지 않고 산출물 한 개 남기기');
    if (f.g.bi >= 25) pool.push('내 의견을 말한 뒤 상대 의견을 끝까지 듣기');
    if (f.g.jae <= 12) pool.push('고정 지출과 수입을 월 1회 표로 확인');
    if (f.g.gwan <= 12) pool.push('스스로 정한 마감을 달력에 먼저 적기');
    if (f.noRoot) pool.push('큰일은 혼자 하지 않고 동료 한 명과 함께 시작');
    if (f.monthHits.length) pool.push('일이 끊기는 지점을 기록해 원인 찾기');
    pool.push('잠자는 시간을 7일간 기록하기');
    pool.push('한 주에 한 번, 결정한 일을 되돌아보는 10분 두기');
    pool.push('가장 미룬 일 하나를 15분만 시작하기');
    pool.push('이번 달 지출을 세 줄로 요약하기');

    var checklist = (function () {
      var V23 = global.NOAH && global.NOAH.SajuV23;
      if (V23 && V23.checklistFor) {
        try {
          var own = V23.checklistFor(f);
          if (own && own.length >= 5) return own;
        } catch (e) { /* 아래 기본 목록 */ }
      }
      return uniq(pool).slice(0, 6).map(function (t) { return { text: t }; });
    })();

    return category('strengths', '장점과 약점', '優', 'analyze', items, {
      lists: { strengths: uniq(strengths).slice(0, 4), weaknesses: uniq(weaknesses).slice(0, 4) },
      checklist: checklist
    }, f);
  }

  /* ---------- 3. 연애·결혼 ---------- */
  var EL_PERSON = {
    목: '성장과 계획이 있는 사람, 자기 방향을 가진 사람',
    화: '표현이 분명하고 분위기를 밝히는 사람',
    토: '약속을 지키고 생활을 안정시키는 사람',
    금: '기준이 분명하고 정확하게 마무리하는 사람',
    수: '맥락을 읽고 유연하게 흐르는 사람'
  };
  var EL_VALUE = {
    목: '함께 자라는 방향', 화: '함께 뜨거운 순간', 토: '흔들리지 않는 생활',
    금: '서로의 기준을 존중하는 태도', 수: '말이 통하는 이해'
  };

  function loveCategory(f) {
    var spGroup = f.spouseGroup;
    var spRatio = spGroup === '재성' ? f.g.jae : f.g.gwan;
    var spEl = spGroup === '재성' ? f.gEl.jae : f.gEl.gwan;
    var spouseGodsKo = f.spouseGods.join('·');
    var dayGod = f.dayBranchGod || '';
    var items = [];

    items.push(item('연애 성향',
      ['배우자성 ' + spGroup + ' ' + p1(spRatio),
        '식상 ' + p1(f.g.sik),
        '일지 ' + f.dayBranchKo + ' ' + (dayGod ? '(' + dayGod + ')' : '')],
      '남성은 재성, 여성은 관성을 배우자성으로 봅니다. 이 사주는 배우자성인 ' + spouseGodsKo + bI(spouseGodsKo) + ' ' + spGroup + ' ' + p1(spRatio) + '로 잡혀 있습니다. ' +
      (spRatio >= 22 ? '관계를 향한 관심과 에너지가 큰 편으로 읽습니다.' : spRatio >= 10 ? '관계에 대한 관심은 중간 정도로 읽습니다.' : '관계보다 자기 일에 먼저 몰두하는 쪽으로 읽습니다.'),
      '감정을 표현하는 방식은 식상 ' + p1(f.g.sik) + ' 기준으로 ' + (f.g.sik >= 18 ? '말과 행동으로 빨리 드러내는 쪽' : '확신이 설 때까지 안에 두는 쪽') + '으로 나타날 수 있습니다.',
      '배우자성이 약하다는 것이 관계가 없다는 뜻은 아닙니다. 관계를 여는 속도가 느리거나 다른 방식으로 표현한다는 뜻으로 읽는 편이 안전합니다.',
      '호감은 행동으로 한 번, 말로 한 번 표현하는 습관이 오해를 줄입니다.'));

    items.push(item('이상형',
      ['배우자성 ' + spGroup + ' ' + p1(spRatio),
        '배우자성 오행 ' + HANJA[spEl] + '(' + spEl + ')',
        '일지 ' + HANJA[f.dayBranchEl] + '(' + f.dayBranchEl + ')',
        '용신 방향 ' + HANJA[f.eokbuEl] + '(' + f.eokbuEl + ')'],
      '전통적으로는 배우자성의 오행과 일지의 오행을 이상형의 결로 읽습니다. ' + EL_PERSON[spEl] + ' 쪽에 끌리는 것으로 봅니다.',
      '실제로는 ' + EL_PERSON[f.dayBranchEl] + ' 유형에게 안정을 느끼고, ' + EL_VALUE[spEl] + bEul(EL_VALUE[spEl]) + ' 관계의 기준으로 삼을 가능성이 있습니다.',
      '이상형은 사주에 고정된 것이 아니라 경험과 나이에 따라 바뀝니다. 대운을 반영하지 않은 해석이므로 참고로만 보세요.',
      '내가 사람을 고르는 기준을 세 가지로 적어 보면, 반복되는 선택 패턴이 보입니다.'));

    var valMap = [['재성', f.g.jae, '생활의 실질 — 돈·시간·역할 분담'], ['관성', f.g.gwan, '신뢰와 책임 — 약속·명분·태도'],
      ['인성', f.g.in, '정서적 이해 — 말이 통하고 감싸 주는 것'], ['식상', f.g.sik, '대화와 재미 — 함께 웃고 떠드는 것'],
      ['비겁', f.g.bi, '동등함과 자율성 — 서로 간섭하지 않는 것']];
    valMap.sort(function (a, b) { return b[1] - a[1]; });
    items.push(item('관계에서 중시하는 요소',
      ['1순위 ' + valMap[0][0] + ' ' + p1(valMap[0][1]), '2순위 ' + valMap[1][0] + ' ' + p1(valMap[1][1])],
      '십성 세력 기준으로 ' + valMap[0][0] + '이 가장 두터워, 관계에서 ' + valMap[0][2] + '을 가장 중요하게 여기는 구조로 읽습니다.',
      '상대가 이 기준을 못 맞추면 애정이 있어도 관계가 흔들리는 경향으로 나타날 수 있습니다.',
      '이 기준이 상황에 따라 바뀔 수 있습니다. 특히 ' + valMap[0][0] + '과 ' + valMap[1][0] + '의 비중 차이가 ' + p1(Math.abs(valMap[0][1] - valMap[1][1])) + '로 작다면 우열을 단정하기 어렵습니다.',
      '내가 양보할 수 없는 한 가지와 양보할 수 있는 두 가지를 미리 정해 두세요.'));

    var dayHitTxt = f.dayHits.length
      ? '일지 ' + f.dayBranchKo + '(' + f.dayBranchHanja + ')에 ' + hitsText(f.dayHits) + bI(hitsText(f.dayHits)) + ' 걸립니다. 배우자궁이 흔들리는 구조로 읽습니다.'
      : '일지 ' + f.dayBranchKo + '에 충·형·파·해가 직접 걸리지 않아 배우자궁은 비교적 안정적으로 읽습니다.';
    items.push(item('배우자 관련 전통 해석',
      ['일지 ' + f.dayBranchKo + ' — ' + (dayGod || '십성 미상'), '일지 운성 ' + (f.dayStage || '-'),
        '배우자성 ' + spGroup + ' ' + p1(spRatio),
        f.dayHits.length ? '일지 ' + hitsText(f.dayHits) : '배우자궁 관계 단순'],
      dayHitTxt + ' 일지의 십성 ' + (dayGod || '-') + '은 배우자의 성향을 읽는 전통적 단서입니다.',
      '일지가 ' + f.dayBranchEl + '의 기운을 가진 사람과 생활 리듬이 맞을 가능성이 있습니다.',
      '일지 하나로 배우자의 성격이나 인연의 시기를 단정하는 것은 근거가 약합니다. 다른 글자와의 관계를 함께 봐야 합니다.',
      '배우자궁의 특성은 상대를 바꾸는 것이 아니라 갈등의 지점을 아는 데 쓰는 편이 현실적입니다.'));

    var conflict;
    if (f.dayHits.length) {
      conflict = '일지 ' + hitsText(f.dayHits) + bRo(hitsText(f.dayHits)) + ', 가까운 관계에서 결이 한 번씩 바뀌는 지점이 생길 수 있습니다.';
    } else if (f.g.bi >= f.g.gwan + 15) {
      conflict = '비겁 ' + p1(f.g.bi) + '가 관성 ' + p1(f.g.gwan) + '보다 훨씬 두터워, 관계에서 내 기준을 앞세우기 쉽습니다.';
    } else if (f.g.gwan >= f.g.bi + 15) {
      conflict = '관성 ' + p1(f.g.gwan) + '가 비겁 ' + p1(f.g.bi) + '보다 두터워, 상대의 기준에 맞추다 지칠 수 있습니다.';
    } else {
      conflict = '두 힘의 차이가 크지 않아, 갈등은 구조보다 생활의 속도 차이에서 생기는 편입니다.';
    }
    items.push(item('갈등 가능성',
      [f.dayHits.length ? '일지 ' + hitsText(f.dayHits) : '일지 관계 단순',
        '비겁 ' + p1(f.g.bi) + ' · 관성 ' + p1(f.g.gwan), f.overlaps[0] || ''],
      conflict,
      '갈등이 생기는 지점은 애정의 크기보다 결정의 속도와 기준의 차이에서 오는 경우가 많습니다.',
      '충·형이 있다고 해서 관계가 실패한다고 단정할 수 없습니다. 관계는 두 사람의 선택으로 달라집니다.',
      '갈등이 생기면 결론보다 사실 확인을 먼저 하세요. 감정이 올라온 상태의 결론은 대부분 되돌립니다.'));

    items.push(item('관계 개선 전략',
      ['식상 ' + p1(f.g.sik), '인성 ' + p1(f.g.in), '용신 ' + HANJA[f.eokbuEl] + '(' + f.eokbuEl + ')'],
      '전통적으로는 부족한 기운(' + f.eokbuEl + ')을 관계의 태도로 보완합니다. ' + (f.eokbuEl === '화' ? '온기를 먼저 건네는 태도' : f.eokbuEl === '수' ? '상대의 흐름을 읽고 맞춰 주는 태도' : f.eokbuEl === '목' ? '함께 방향을 세우는 태도' : f.eokbuEl === '금' ? '약속과 기준을 분명히 하는 태도' : '생활의 기반을 함께 만드는 태도') + '가 도움이 됩니다.',
      f.g.sik >= f.g.in
        ? '표현이 빠른 편이니, 말의 속도만 조금 늦추면 갈등의 절반이 줄어듭니다.'
        : '표현이 느린 편이니, 생각을 말로 옮기는 연습이 관계의 신뢰를 만듭니다.',
      '관계 개선은 상대를 바꾸는 일이 아니라 대화의 규칙을 정하는 일에 가깝습니다.',
      '일주일에 한 번, 서로의 상태를 묻는 10분을 정해 두세요.'));

    return category('love', '연애·결혼', '緣', 'advice', items, null, f);
  }

  /* ---------- 4. 인간관계 ---------- */
  function relationCategory(f) {
    var items = [];

    items.push(item('가족 관계',
      ['년주 ' + (f.yearHits.length ? hitsText(f.yearHits) : '관계 단순'),
        '인성 ' + p1(f.g.in), '일간 ' + (f.noRoot ? '무근' : f.dayRoot + ' 통근')],
      '년주는 초년과 가족의 자리로 봅니다. ' + (f.yearHits.length
        ? '년지가 ' + hitsText(f.yearHits) + '의 영향을 받아, 어린 시절 환경에 변화가 있었을 가능성이 있습니다.'
        : '년지에 뚜렷한 충·형이 없어 가족의 틀이 비교적 안정적이었을 가능성이 있습니다.'),
      '인성 ' + p1(f.g.in) + ' 기준으로 가족에게 기대는 힘과 독립하려는 힘의 균형이 ' + (f.g.in >= 25 ? '기대는 쪽으로' : f.g.in <= 10 ? '독립하는 쪽으로' : '중간에') + ' 기울 수 있습니다.',
      '년주 하나로 가족 관계를 단정할 수는 없습니다. 실제 관계는 훨씬 구체적입니다.',
      '가족에게 바라는 것을 한 문장으로 정리해 두면, 반복되는 서운함이 줄어듭니다.'));

    items.push(item('친구 관계',
      ['비겁 ' + p1(f.g.bi), '식상 ' + p1(f.g.sik), '격국 ' + f.gyeok],
      '비겁은 또래·동료의 자리입니다. ' + (f.g.bi >= 22
        ? '비겁이 ' + p1(f.g.bi) + '로 두터워 친구·동료의 영향이 큰 편으로 읽습니다.'
        : '비겁이 ' + p1(f.g.bi) + '로 얇아 친구의 수보다 깊이를 중시하는 편으로 읽습니다.'),
      '함께 있을 때 에너지가 오르는 사람과 그렇지 않은 사람이 뚜렷하게 갈릴 수 있습니다.',
      '비겁이 강하다는 것이 사회성이 좋다는 뜻은 아닙니다. 오히려 자기 기준이 강해 부딪히기 쉬운 구조일 수 있습니다.',
      '에너지를 빼앗는 관계를 한 명만 정리해도 생활의 밀도가 달라집니다.'));

    items.push(item('직장 관계',
      ['관성 ' + p1(f.g.gwan), '월지 ' + f.monthKo + ' ' + f.gyeok, f.monthHits.length ? '월지 ' + hitsText(f.monthHits) : '월지 안정'],
      '관성은 조직과 상사의 자리입니다. ' + (f.g.gwan >= 20
        ? '관성이 ' + p1(f.g.gwan) + '로 받쳐 주어 조직의 규칙과 역할을 이해하는 힘이 있습니다.'
        : '관성이 ' + p1(f.g.gwan) + '로 얇아 위계보다 실력과 자율성으로 인정받으려는 쪽입니다.'),
      '평가와 피드백을 받을 때 감정이 먼저 반응할 수 있습니다. 그 반응이 관계의 방향을 바꾸지 않도록 한 박자 두는 편이 좋습니다.',
      f.monthHits.length ? '월지가 흔들리는 구조라 직장의 변화가 잦을 수 있습니다. 이는 능력의 문제가 아닙니다.' : '월지가 안정적이어서 한 조직에 오래 머무는 쪽이 편할 수 있습니다.',
      '상사에게는 결론부터, 동료에게는 과정부터 말하는 방식이 마찰을 줄입니다.'));

    items.push(item('사회생활',
      ['식상 ' + p1(f.g.sik), '재성 ' + p1(f.g.jae), '관성 ' + p1(f.g.gwan)],
      '식상·재성·관성의 합은 ' + p1(f.g.sik + f.g.jae + f.g.gwan) + '입니다. 이 세 기운은 사회에서 쓰이는 힘입니다.',
      '사회생활에서는 ' + (f.g.sik + f.g.jae >= 35 ? '표현과 실무로 신뢰를 쌓는 쪽' : '조용히 맡은 일을 해내며 신뢰를 쌓는 쪽') + '으로 나타날 수 있습니다.',
      '사회적 평가와 자기 만족이 어긋날 때 스트레스가 커질 수 있습니다.',
      '한 사람에게 보여 줄 모습을 하나만 정하면, 관계의 피로가 줄어듭니다.'));

    items.push(item('의사소통 방식',
      ['식상 ' + p1(f.g.sik), '인성 ' + p1(f.g.in), '관성 ' + p1(f.g.gwan)],
      f.g.sik >= f.g.in + 10
        ? '식상이 인성보다 두터워, 느끼면 바로 말하는 직접적인 의사소통을 합니다.'
        : f.g.in >= f.g.sik + 10
          ? '인성이 식상보다 두터워, 말하기 전에 정리하고 확인하는 신중한 의사소통을 합니다.'
          : '식상과 인성이 비슷해, 상황에 따라 직접적으로 말했다가 곧바로 정정하는 방식이 나타날 수 있습니다.',
      '상대가 말을 끊으면 의사소통이 끊긴 것으로 느낄 수 있습니다.',
      '표현 방식은 고칠 수 있습니다. 다만 속도를 억지로 바꾸면 스트레스가 커지니, 형식을 바꾸는 편이 낫습니다.',
      '중요한 대화는 글로 한 번 남기면 오해가 줄어듭니다.'));

    var relHarm = f.monthHits.concat(f.dayHits);
    items.push(item('갈등 관리',
      [relHarm.length ? '월지·일지 ' + hitsText(relHarm) : '지지 관계 단순',
        '관성 ' + p1(f.g.gwan), '비겁 ' + p1(f.g.bi)],
      relHarm.length
        ? '중심 자리가 ' + hitsText(relHarm) + '의 영향을 받아, 갈등이 생기면 생활의 중심부터 흔들리는 구조입니다.'
        : '지지가 단순해 갈등이 생겨도 생활 전반으로 번지지 않는 구조입니다.',
      '갈등을 피하는 방식이 ' + (f.g.gwan >= 18 ? '규칙과 절차로 정리하는 쪽' : '거리를 두고 시간을 두는 쪽') + '으로 나타날 수 있습니다.',
      '갈등을 참는 것은 관리가 아닙니다. 참은 갈등은 다른 자리에서 터집니다.',
      '갈등이 생기면 ① 사실 ② 내 감정 ③ 요청 세 문장으로 나눠 말해 보세요.'));

    return category('relation', '인간관계', '和', 'advice', items, null, f);
  }

  /* ---------- 5. 재물·경제 ---------- */
  function wealthCategory(f) {
    var items = [];
    var jaeGods = f.counts['정재'] + f.counts['편재'];
    var jungJae = f.counts['정재'], pyeonJae = f.counts['편재'];

    items.push(item('재성 구조',
      ['재성 ' + p1(f.g.jae) + ' (' + HANJA[f.gEl.jae] + ')',
        '천간·지지 십성: 정재 ' + jungJae + ' · 편재 ' + pyeonJae,
        '지장간 포함: 정재 ' + f.hiddenGods['정재'] + ' · 편재 ' + f.hiddenGods['편재']],
      '재성은 ' + p1(f.g.jae) + '로 ' + (f.g.jae >= 25 ? '두터운 편' : f.g.jae >= 12 ? '중간 정도' : '얇은 편') + '입니다. ' +
      (pyeonJae > jungJae ? '편재가 더 많아 유동적·확장적 재물의 성격이 강합니다.' : jungJae > pyeonJae ? '정재가 더 많아 고정적·안정적 재물의 성격이 강합니다.' : '정재와 편재가 비슷해 안정과 확장이 함께 있는 구조입니다.'),
      '재성이 천간에 드러났는지 지장간에만 있는지에 따라 재물이 겉으로 드러나는 방식이 달라집니다. 이 사주는 ' + (jungJae + pyeonJae > 0 ? '재성 글자가 ' + (jungJae + pyeonJae) + '개 확인됩니다.' : '재성 글자가 뚜렷하지 않습니다.'),
      '재성의 양은 재물의 크기가 아닙니다. 재성을 감당하는 힘(일간)과 관리하는 힘(관성·인성)이 함께 봐야 합니다.',
      '재성의 결(정재/편재)에 맞춰 수입 구조를 설계하면 관리가 쉬워집니다.'));

    var acquire;
    if (f.strengthKey === '태약' || f.strengthKey === '신약') {
      acquire = '일간이 ' + f.strengthLabel + '이고 재성이 ' + p1(f.g.jae) + '로, 벌이는 일에 비해 감당하는 힘이 약한 구조입니다. 재다신약(財多身弱)으로 읽히면 일을 줄이는 것이 곧 수익 관리입니다.';
    } else if (f.g.sik >= 18 && f.g.jae >= 15) {
      acquire = '식상 ' + p1(f.g.sik) + '가 재성 ' + p1(f.g.jae) + '를 생하는 식신생재(食神生財)의 흐름이 보입니다. 기술·콘텐츠·서비스로 값을 만드는 방식이 구조와 맞습니다.';
    } else if (f.g.jae >= 25) {
      acquire = '재성이 ' + p1(f.g.jae) + '로 두터워 기회를 알아보는 감각이 빠릅니다. 다만 여러 곳에 손을 대면 관리가 어려워집니다.';
    } else {
      acquire = '재성이 ' + p1(f.g.jae) + '로 두텁지 않아, 큰돈을 좇기보다 실력과 신뢰를 쌓아 값을 올리는 방식이 안정적입니다.';
    }
    items.push(item('재물 획득 성향',
      ['신강·신약 ' + f.strengthLabel + ' (' + f.tradScore + '/100)',
        '식상 ' + p1(f.g.sik) + ' → 재성 ' + p1(f.g.jae),
        f.g.bi >= 25 ? '비겁 ' + p1(f.g.bi) + ' (재성을 다투는 힘)' : ''],
      acquire,
      '수익이 나는 지점은 ' + (f.g.sik >= 15 ? '내가 만든 결과물' : '맡은 역할의 신뢰') + ' 쪽일 가능성이 있습니다.',
      '식신생재로 읽히더라도 실제 사업 성과를 보장하지는 않습니다. 구조는 방향일 뿐입니다.',
      '수입원을 세 칸으로 나눠 보고, 가장 약한 칸을 한 분기 동안 보강하세요.'));

    var manage;
    if (jungJae >= pyeonJae && jungJae > 0) {
      manage = '정재가 우세해 정해진 수입을 안정적으로 관리하는 쪽입니다. 다만 지출 항목이 늘면 통제감을 잃기 쉽습니다.';
    } else if (pyeonJae > jungJae) {
      manage = '편재가 우세해 들어오고 나가는 흐름이 큰 편입니다. 통장을 나누지 않으면 남는 돈이 보이지 않을 수 있습니다.';
    } else {
      manage = '재성이 뚜렷하지 않아 관리 자체를 시스템에 맡기는 편이 효율적입니다.';
    }
    items.push(item('재물 관리 성향',
      ['정재 ' + jungJae + ' · 편재 ' + pyeonJae, '관성 ' + p1(f.g.gwan), '인성 ' + p1(f.g.in)],
      manage + ' 관성 ' + p1(f.g.gwan) + '와 인성 ' + p1(f.g.in) + '는 재물을 지키는 힘으로 읽습니다.',
      '관리 습관은 ' + (f.g.gwan + f.g.in >= 35 ? '규칙과 기록으로 유지되는 쪽' : '기분과 상황에 따라 흔들리는 쪽') + '으로 나타날 수 있습니다.',
      '정재가 많다고 저축을 잘하는 것은 아닙니다. 관리 능력은 별개의 기술입니다.',
      '수입·고정지출·변동지출을 각각 다른 계좌로 분리하세요.'));

    var risk = [];
    if (f.g.bi >= 28 && f.g.jae <= 18) risk.push('비겁 ' + p1(f.g.bi) + '가 강해 재성을 다투는 군겁쟁재(群劫爭財) 구조 — 동업·보증·공동지출에서 손실 위험이 커집니다.');
    if ((f.strengthKey === '신약' || f.strengthKey === '태약') && f.g.jae >= 28) risk.push('재다신약(財多身弱) — 투자 규모를 키울수록 감당하지 못할 수 있습니다.');
    if (pyeonJae >= 3) risk.push('편재가 ' + pyeonJae + '개로 많아 단기 수익에 끌리는 경향이 있습니다.');
    if (f.g.in >= 28) risk.push('인성 ' + p1(f.g.in) + '가 강해 안전하다고 믿는 자산에 과도하게 묶일 수 있습니다.');
    if (!risk.length) risk.push('규칙 기준으로 뚜렷한 재물 위험 구조는 확인되지 않았습니다. 위험은 습관에서 옵니다.');
    items.push(item('소비·투자 위험 행동 가설',
      [f.g.bi >= 28 && f.g.jae <= 18 ? '군겁쟁재 구조' : '',
        (f.strengthKey === '신약' || f.strengthKey === '태약') && f.g.jae >= 28 ? '재다신약 구조' : '',
        '재성 ' + p1(f.g.jae) + ' · 비겁 ' + p1(f.g.bi),
        '편재 ' + pyeonJae + '개'],
      risk[0],
      '위험 행동은 성격이 아니라 상황에서 나옵니다. 특히 ' + (f.g.bi >= 25 ? '사람과 함께하는 결정' : '혼자 내리는 빠른 결정') + '에서 커질 수 있습니다.',
      '이 항목은 검증된 투자 조언이 아닙니다. 실제 결정은 본인의 판단과 전문가 상담으로 하세요.',
      '큰 지출 전에 48시간 대기 규칙을 두고, 손실 한도를 미리 숫자로 정하세요.'));

    var earnEl = f.eokbuEl;
    items.push(item('수익 창출 방식',
      ['용신 방향 ' + HANJA[earnEl] + '(' + earnEl + ')', '주도 오행 ' + HANJA[f.dominant] + '(' + f.dominant + ')', '식상 ' + p1(f.g.sik)],
      '전통적으로는 용신의 오행이 재물의 통로로 읽힙니다. ' + HANJA[earnEl] + '(' + earnEl + ')의 방식 — ' + EL_MONEY[earnEl] + '이 구조와 맞습니다.',
      '현대적으로는 ' + EL_MONEY[f.dominant] + ' 쪽에서 성과가 날 가능성이 상대적으로 높습니다.',
      '이 방식이 유일한 정답은 아닙니다. 경험과 시장 상황이 구조보다 큰 영향을 줍니다.',
      '수익 방식 하나를 정하고 6개월간 반복해 보세요. 바꾸는 것보다 쌓는 것이 남습니다.'));

    items.push(item('현실적인 재무 관리 전략',
      ['재성 ' + p1(f.g.jae), '관성 ' + p1(f.g.gwan), '일간 ' + f.strengthLabel],
      '전통적으로는 재성을 지키는 관성·인성을 생활 규칙으로 세우는 방식이 권해집니다.',
      '현대적으로는 자동화가 가장 효과적입니다. 저축·고정지출·비상금을 자동이체로 분리하세요.',
      '의지로 관리하려는 계획은 대부분 3개월을 넘기지 못합니다. 구조로 관리해야 합니다.',
      '월 1회 15분, 세 줄(수입·고정지출·남은 돈)만 확인하는 루틴을 만드세요.'));

    return category('wealth', '재물·경제', '財', 'advice', items, null, f);
  }

  /* ---------- 6. 직업·사업 ---------- */
  function careerCategory(f) {
    var items = [];
    var orgScore = f.g.gwan + f.g.in;
    var freeScore = f.g.bi + f.g.sik;

    items.push(item('직업적 강점',
      ['격국 ' + f.gyeok, '십성 1위 ' + f.topGroup + ' ' + p1(f.topGroupRatio),
        f.support[0] || ''],
      '격국 ' + f.gyeok + '은 ' + f.gyeokBasis + '. ' + GROUP_TEXT[f.topGroup].strong,
      '업무에서는 ' + GROUP_TEXT[f.topGroup].keyword + '이 필요한 자리에서 강점이 드러날 가능성이 있습니다.',
      '격국은 학파에 따라 달라질 수 있습니다. 한 가지 격으로 진로를 단정하지 마세요.',
      '강점이 드러나는 업무를 세 가지 적어 보고, 그중 하나를 다음 분기의 목표로 삼으세요.'));

    var envMain = EL_WORK[f.dominant];
    var envSub = EL_WORK[f.weakest];
    items.push(item('적합한 업무 환경',
      ['주도 오행 ' + HANJA[f.dominant] + '(' + f.dominant + ')',
        '조후 ' + f.johuCondition.temp + ' · ' + f.johuCondition.hum,
        '부족 오행 ' + HANJA[f.weakest] + '(' + f.weakest + ') ' + p1(f.el[f.weakest]),
        '인성 ' + p1(f.g.in)],
      '주도 오행 기준으로 ' + envMain.field + ' 쪽이 구조와 맞습니다. 환경은 ' + envMain.env + '이 어울립니다.',
      '조후가 ' + f.johuCondition.temp + '하니, ' + (f.temp === '한' ? '햇빛과 온도가 확보된 실내, 사람의 온기가 있는 팀' : f.temp === '열' ? '집중할 수 있는 조용한 공간, 냉각과 휴식이 보장된 환경' : '온도와 소음이 급격히 바뀌지 않는 환경') + '에서 오래 버틸 수 있습니다.',
      '환경이 맞지 않으면 능력이 있어도 성과가 나지 않습니다. 반대로 환경만 맞으면 오래 갑니다.',
      '이직·전환을 고민한다면 연봉보다 환경 조건을 먼저 비교하세요.'));

    var dir = orgScore > freeScore + 10
      ? '조직 적합'
      : freeScore > orgScore + 10 ? '독립 적합' : '혼합 적합';
    items.push(item('조직생활과 독립 활동',
      ['관성+인성 ' + p1(orgScore), '비겁+식상 ' + p1(freeScore), '격국 ' + f.gyeok],
      dir === '조직 적합'
        ? '관성·인성이 ' + p1(orgScore) + '로 비겁·식상 ' + p1(freeScore) + '보다 두터워, 역할과 절차가 있는 조직에서 안정적으로 성과를 내는 구조입니다.'
        : dir === '독립 적합'
          ? '비겁·식상이 ' + p1(freeScore) + '로 관성·인성 ' + p1(orgScore) + '보다 두터워, 재량이 넓은 일에서 힘이 나는 구조입니다.'
          : '두 힘이 비슷해 조직과 독립 어느 쪽도 가능하지만, 역할이 분명할 때 만족도가 높습니다.',
      '독립은 성향의 문제가 아니라 현금흐름의 문제입니다. 최소 6개월의 고정비를 확보한 뒤 결정하는 편이 안전합니다.',
      '조직이 맞는다는 해석이 조직에 오래 있어야 한다는 뜻은 아닙니다. 재량의 폭을 조절하는 것이 핵심입니다.',
      '현재 역할에서 재량이 얼마나 있는지 0~10으로 적어 보고, 3 이하라면 조정을 요청하세요.'));

    var bizPros = [], bizCons = [];
    if (f.g.jae >= 18) bizPros.push('재성 ' + p1(f.g.jae) + ' — 수익 구조를 이해하는 감각');
    if (f.g.sik >= 18) bizPros.push('식상 ' + p1(f.g.sik) + ' — 상품·서비스로 형태를 만드는 힘');
    if (f.g.bi >= 18) bizPros.push('비겁 ' + p1(f.g.bi) + ' — 밀고 나가는 추진력');
    if (f.g.gwan >= 18) bizPros.push('관성 ' + p1(f.g.gwan) + ' — 규정과 리스크를 지키는 힘');
    if (!bizPros.length) bizPros.push('전문성으로 신뢰를 쌓는 방식');
    if (f.g.jae <= 10) bizCons.push('재성 ' + p1(f.g.jae) + ' — 정산·자금 관리가 약함');
    if (f.g.bi >= 28 && f.g.jae <= 18) bizCons.push('군겁쟁재 — 동업·공동지출에서 손실 위험');
    if (f.breaks.length) bizCons.push(f.breaks[0]);
    if (!bizCons.length) bizCons.push('구조적 약점은 크지 않으나, 관리 절차를 사람에 의존하기 쉬움');
    items.push(item('사업 관련 장단점',
      ['재성 ' + p1(f.g.jae), '비겁 ' + p1(f.g.bi), '식상 ' + p1(f.g.sik)],
      '장점은 ' + bizPros.slice(0, 2).join(', ') + '입니다. 단점은 ' + bizCons.slice(0, 2).join(', ') + '입니다.',
      '사업에서는 ' + (f.g.jae >= 18 && f.g.sik >= 18 ? '만든 것을 파는 구조' : f.g.gwan >= 18 ? '신뢰를 파는 구조' : '전문성을 파는 구조') + '가 맞습니다.',
      '사업 성패는 사주보다 시장·자본·파트너가 크게 좌우합니다. 이 해석은 참고일 뿐입니다.',
      '동업은 지분·역할·출구를 문서로 먼저 정하세요. 관계로 시작한 사업은 관계로 끝납니다.'));

    items.push(item('전문성 개발 방향',
      ['인성 ' + p1(f.g.in), '용신 ' + HANJA[f.eokbuEl] + '(' + f.eokbuEl + ')', '격국 ' + f.gyeok],
      '인성 ' + p1(f.g.in) + '는 배움과 자격의 힘입니다. ' + (f.g.in >= 22 ? '자격·학위·체계적인 학습이 실제 성과로 이어지는 구조입니다.' : '긴 학습보다 짧은 실습으로 익히는 쪽이 효율적입니다.'),
      '전문성은 ' + GROUP_TEXT[f.topGroup].keyword + ' 영역에 붙일 때 가장 빨리 자랍니다.',
      '자격증이 많다고 전문성이 되는 것은 아닙니다. 반복해서 남이 돈을 내는 기술 하나가 전문성입니다.',
      '6개월 안에 남에게 팔 수 있는 결과물 하나를 만드는 계획을 세우세요.'));

    var fail = f.breaks.length
      ? f.breaks.slice(0, 2).join(', ')
      : '규칙 기준으로 뚜렷한 실패 요인은 확인되지 않았습니다.';
    items.push(item('실패 가능성과 대응 전략',
      [f.breaks.length ? f.breaks[0] : '파격 요인 없음',
        f.noRoot ? '일간 무근' : '일간 ' + f.dayRoot + ' 통근',
        '관성 ' + p1(f.g.gwan)],
      '구조에서 읽히는 위험은 ' + fail + '입니다. ' + (f.noRoot ? '특히 오래 준비하다 힘이 빠지는 지점을 조심해야 합니다.' : '위험은 갑작스러운 실패보다 서서히 쌓이는 소모에서 옵니다.'),
      '대응은 속도보다 마감과 점검입니다. 3개월 단위로 손익과 체력을 함께 확인하세요.',
      '실패 가능성은 예측이 아니라 대비의 문제입니다. 어떤 사주도 실패를 확정하지 않습니다.',
      '중단 기준을 미리 정하세요. 예: 6개월 안에 최소 목표의 50%에 못 미치면 방향을 바꾼다.'));

    return category('career', '직업·사업', '業', 'advice', items, null, f);
  }

  /* ---------- 7. HARD ROAST ---------- */
  /* 강도와 무관한 '사실 코어'를 먼저 만들고, 어조만 입힌다. */
  function struggleCandidates(f) {
    var c = [];
    function add(score, key, title, basis, core, action) {
      var E = global.NOAH && global.NOAH.SajuEasy;
      var ez = null;
      if (E) { try { ez = E.roast(key, f); } catch (e) { ez = null; } }
      c.push({ score: score, key: key, title: title, basis: basis.filter(Boolean), core: core, action: action, easy: ez });
    }
    var strong = f.strengthKey === '신강' || f.strengthKey === '태왕';
    var weak = f.strengthKey === '신약' || f.strengthKey === '태약';

    if (strong && f.g.gwan < 14) {
      add(92 - f.g.gwan, 'brake', '브레이크가 약한 추진력',
        [f.strengthLabel + ' (' + f.tradScore + '/100)', '관성 ' + p1(f.g.gwan), '비겁 ' + p1(f.g.bi)],
        '밀어붙이는 힘에 비해 멈추게 하는 힘(관성 ' + p1(f.g.gwan) + ')이 얇습니다. 그래서 시작은 빠른데 멈출 줄 몰라 손실이 커집니다.',
        '결정 전에 중단 기준을 숫자로 정하고, 그 기준을 넘으면 스스로 멈추는 연습을 하세요.');
    }
    if (weak && f.g.jae >= 25) {
      add(90, 'overload', '감당보다 큰 판을 벌이는 구조',
        [f.strengthLabel + ' (' + f.tradScore + '/100)', '재성 ' + p1(f.g.jae), '일간 ' + (f.noRoot ? '무근' : f.dayRoot + ' 통근')],
        '재성이 ' + p1(f.g.jae) + '로 두터운데 일간은 ' + f.strengthLabel + '입니다. 일을 벌이는 힘과 감당하는 힘이 어긋나 있습니다.',
        '벌이는 일의 수를 줄이고, 하나를 끝낸 뒤 다음을 시작하세요.');
    }
    if (f.g.in >= 26 && f.g.sik <= 16) {
      add(86, 'delay', '준비만 하다 끝나는 구조',
        ['인성 ' + p1(f.g.in), '식상 ' + p1(f.g.sik), '격국 ' + f.gyeok],
        '인성 ' + p1(f.g.in) + '가 식상 ' + p1(f.g.sik) + '를 눌러, 생각은 많은데 밖으로 나오는 것이 적습니다. 배움과 준비가 성과를 대신합니다.',
        '준비 기간에 마감을 걸고, 마감이 오면 완성도와 무관하게 하나를 내보내세요.');
    }
    if (f.g.sik >= 26 && f.g.gwan <= 13) {
      add(84, 'mouth', '말이 앞서고 마무리가 약한 구조',
        ['식상 ' + p1(f.g.sik), '관성 ' + p1(f.g.gwan), '비겁 ' + p1(f.g.bi)],
        '식상 ' + p1(f.g.sik) + '가 관성 ' + p1(f.g.gwan) + '보다 훨씬 두터워, 말과 아이디어가 먼저 나가고 뒤처리가 남습니다.',
        '말한 일을 목록으로 적고, 한 줄씩 지우는 방식으로만 진행하세요.');
    }
    if (f.g.bi >= 26 && f.g.jae <= 16) {
      add(82, 'stubborn', '고집이 손실로 바뀌는 구조',
        ['비겁 ' + p1(f.g.bi), '재성 ' + p1(f.g.jae), '관성 ' + p1(f.g.gwan)],
        '비겁 ' + p1(f.g.bi) + '가 강하고 재성 ' + p1(f.g.jae) + '가 약해, 내 방식이 옳다는 확신이 실제 손실로 이어질 수 있습니다.',
        '반대 의견을 먼저 적는 습관을 두고, 그 의견이 맞을 경우의 손실을 계산해 보세요.');
    }
    if (f.g.in >= 20 && f.g.sik >= 20) {
      add(78, 'verify-speak', '검증과 표현이 서로 밀어내는 구조',
        ['인성 ' + p1(f.g.in), '식상 ' + p1(f.g.sik), '격국 ' + f.gyeok],
        '인성 ' + p1(f.g.in) + '와 식상 ' + p1(f.g.sik) + '가 함께 두터워, 말하고 싶은 마음과 확인하고 싶은 마음이 번갈아 작동합니다. 그래서 말했다가 취소하는 일이 반복됩니다.',
        '말하기 전에 결론 한 문장만 메모하고, 그 문장만 말하세요.');
    }
    if (f.g.gwan >= 30) {
      add(74, 'rulebound', '규칙에 갇히는 구조',
        ['관성 ' + p1(f.g.gwan), '식상 ' + p1(f.g.sik), '신강·신약 ' + f.strengthLabel],
        '관성 ' + p1(f.g.gwan) + '가 두터워 스스로 만든 규칙에 자기를 가둡니다. 예외를 허용하지 못해 사람과 일이 함께 경직됩니다.',
        '규칙을 하나 정할 때 예외 하나를 함께 정하세요.');
    }
    if (f.g.jae >= 25 && f.g.gwan <= 12) {
      add(70, 'result-first', '실속은 챙기지만 명분이 약한 구조',
        ['재성 ' + p1(f.g.jae), '관성 ' + p1(f.g.gwan), '비겁 ' + p1(f.g.bi)],
        '재성 ' + p1(f.g.jae) + '가 관성 ' + p1(f.g.gwan) + '보다 훨씬 두터워, 결과는 챙기지만 과정의 명분을 놓칩니다. 성과를 내고도 신뢰를 잃는 일이 생깁니다.',
        '결과를 말하기 전에 과정과 이유를 한 줄 먼저 말하세요.');
    }
    if (f.monthHits.length) {
      add(80, 'center', '중심이 한 번씩 끊기는 구조',
        ['월지 ' + f.monthKo, hitsText(f.monthHits), '격국 ' + f.gyeok],
        '월지 ' + f.monthKo + bI(f.monthKo) + ' ' + hitsText(f.monthHits) + bEul(hitsText(f.monthHits)) + ' 받습니다. 일이 어느 정도 올라가면 중심에서 한 번 끊기는 일이 반복됩니다.',
        '중요한 일은 중간 점검 지점을 미리 세 개 정해 두고, 그때마다 방향을 확인하세요.');
    }
    if (f.dayHits.length) {
      add(76, 'close', '가까운 관계에서 결이 바뀌는 구조',
        ['일지 ' + f.dayBranchKo, hitsText(f.dayHits), '배우자성 ' + (f.spouseGroup === '재성' ? '재성 ' + p1(f.g.jae) : '관성 ' + p1(f.g.gwan))],
        '일지 ' + f.dayBranchKo + bI(f.dayBranchKo) + ' ' + hitsText(f.dayHits) + '의 영향을 받아, 가까워질수록 갈등의 결이 달라집니다. 멀 때는 좋고 가까울수록 부딪히는 패턴입니다.',
        '가까운 사람에게는 결론보다 과정을 먼저 말하는 규칙을 두세요.');
    }
    if (f.noRoot) {
      add(74, 'root', '뿌리가 없어 중간에 힘이 빠지는 구조',
        ['일간 ' + f.dayKo, '일간 무근', '일간 ' + f.strengthLabel],
        '일간이 무근이라 시작할 때의 의욕과 중반의 지속력 사이에 간격이 큽니다. 포기가 아니라 연료가 떨어지는 것입니다.',
        '큰일은 동료·도구·자동화로 중간 연료를 확보한 뒤 시작하세요.');
    }
    if (f.el[f.dominant] >= 42) {
      add(66 + (f.el[f.dominant] - 42), 'excess', '한쪽으로 쏠린 기운',
        ['최강 오행 ' + HANJA[f.dominant] + '(' + p1(f.el[f.dominant]) + ')', '최약 오행 ' + HANJA[f.weakest] + '(' + p1(f.el[f.weakest]) + ')'],
        HANJA[f.dominant] + '(' + p1(f.el[f.dominant]) + ')에 기운이 쏠려, 그 방식이 통할 때는 강하지만 막히면 대안이 없습니다.',
        '평소 쓰지 않는 방식을 하나 정해 의도적으로 연습하세요.');
    }
    if (f.g.in >= 30) {
      add(70, 'protect', '보호가 과해 판단이 늦는 구조',
        ['인성 ' + p1(f.g.in), '식상 ' + p1(f.g.sik), '일간 ' + f.strengthLabel],
        '인성 ' + p1(f.g.in) + '가 두터워 안전한 선택만 고르다가, 정작 필요한 기회를 흘려보낼 수 있습니다.',
        '한 번은 안전하지 않은 선택을 작게 시도해 보세요. 실패 비용을 미리 정해 두면 됩니다.');
    }
    if (f.g.jae <= 8) {
      add(68, 'settle', '정산에서 새는 구조',
        ['재성 ' + p1(f.g.jae), '비겁 ' + p1(f.g.bi), '관성 ' + p1(f.g.gwan)],
        '재성 ' + p1(f.g.jae) + '로 정산·관리 감각이 얇습니다. 돈이 없어서가 아니라 남는 돈이 보이지 않아 새는 구조입니다.',
        '수입과 지출을 자동이체와 표로 분리해, 사람이 기억하지 않아도 남게 만드세요.');
    }
    if (f.jong) {
      add(64, 'jong', '해석이 갈리는 경계 구조',
        ['종격 후보 ' + f.jong, '신강·신약 ' + f.strengthLabel + ' (' + f.tradScore + '/100)', '비겁+인성 ' + p1(f.ally)],
        '종격 후보(' + f.jong + ')로 보면 해석이 뒤집힙니다. 경계에 서 있다는 것은 어떤 결론도 단정할 수 없다는 뜻입니다.',
        '중요한 결정은 한 가지 해석에 기대지 말고, 실제 결과를 확인하며 조정하세요.');
    }
    /* 항상 성립하는 기본 구조 3가지 (다른 후보가 적어도 5개를 채운다) */
    add(40, 'dominant', '가장 강한 기운에 의존하는 구조',
      ['주도 오행 ' + HANJA[f.dominant] + '(' + p1(f.el[f.dominant]) + ')', '십성 1위 ' + f.topGroup + ' ' + p1(f.topGroupRatio)],
      '가장 강한 ' + HANJA[f.dominant] + '(' + f.dominant + ')의 방식으로 대부분의 문제를 풉니다. 그 방식이 통하지 않는 상황에서 가장 크게 흔들립니다.',
      '잘 통하던 방식을 일부러 쓰지 않는 연습을 한 번 해 보세요.');
    add(36, 'deficit', '가장 약한 기운을 대신하는 구조',
      ['최약 오행 ' + HANJA[f.weakest] + '(' + p1(f.el[f.weakest]) + ')', '최하 십성 ' + f.lowGroup + ' ' + p1(f.lowGroupRatio)],
      HANJA[f.weakest] + '(' + p1(f.el[f.weakest]) + ')가 얇아, 그 영역은 사람이나 절차로 대신하게 됩니다. 대신하는 사람이 없어지면 바로 드러납니다.',
      '가장 약한 영역의 절차를 문서로 남겨, 사람이 바뀌어도 유지되게 하세요.');
    add(30, 'pace', '속도와 마감의 불균형',
      ['식상 ' + p1(f.g.sik), '인성 ' + p1(f.g.in), '관성 ' + p1(f.g.gwan)],
      f.g.sik > f.g.in + 6
        ? '내보내는 속도(식상 ' + p1(f.g.sik) + ')가 정리하는 속도(인성 ' + p1(f.g.in) + ')보다 빠릅니다. 그래서 벌인 일이 남고, 남은 일이 판단을 흐립니다.'
        : '정리하는 속도(인성 ' + p1(f.g.in) + ')가 내보내는 속도(식상 ' + p1(f.g.sik) + ')보다 빠릅니다. 그래서 충분히 검토했는데도 시작하지 못한 일이 남습니다.',
      '한 주에 한 번, 남아 있는 일의 수를 세어 보세요. 숫자가 줄지 않으면 속도가 아니라 구조의 문제입니다.');
    add(28, 'distance', '관계의 거리 조절',
      ['일지 ' + HANJA[f.dayBranchEl] + '(' + f.dayBranchEl + ')', '비겁 ' + p1(f.g.bi), '인성 ' + p1(f.g.in)],
      '가까워지는 속도와 적당한 거리를 두는 속도가 다릅니다. 그래서 관계가 깊어질수록 상대의 작은 변화에 크게 반응할 수 있습니다.',
      '가까운 사람에게는 기대치를 말로 확인하는 편이 안전합니다.');
    add(32, 'strength-shadow', f.strengthLabel + '의 그림자',
      ['신강·신약 ' + f.strengthLabel + ' (' + f.tradScore + '/100)', '현대 판정 ' + f.modernLabel + ' (' + p1(f.modernRatio) + ')'],
      f.strengthLabel + '이라는 판정 자체가 강점이자 한계입니다. ' +
      (strong ? '힘이 세면 주변의 도움을 요청하는 일이 늦어집니다.' : weak ? '힘이 약하면 필요한 순간에 자기 주장을 못 합니다.' : '중화는 안정이지만 결단이 늦어질 수 있습니다.'),
      '자기 힘의 크기를 인정하고, 부족한 부분을 미리 빌려 오는 편이 빠릅니다.');

    c.sort(function (x, y) { return y.score - x.score; });
    var seen = {}, out = [];
    c.forEach(function (x) { if (!seen[x.key]) { seen[x.key] = 1; out.push(x); } });
    return out;
  }

  function roastCore(f) {
    var cands = struggleCandidates(f).slice(0, 5);
    var top = cands.map(function (x, i) {
      return {
        rank: i + 1, key: x.key, title: x.title, basis: x.basis, core: x.core, action: x.action,
        easyTitle: x.easy ? x.easy.title : x.title,
        easyCore: x.easy ? x.easy.core : x.core
      };
    });
    var Easy = global.NOAH && global.NOAH.SajuEasy;
    function sec(key, text) { var v = ''; if (Easy) { try { v = Easy.roastSection(key, f); } catch (e) { v = ''; } } return v || text; }

    var habitEl = f.topGroup;
    var habits = {
      title: '스스로 망치는 습관',
      basis: ['십성 1위 ' + f.topGroup + ' ' + p1(f.topGroupRatio), '관성 ' + p1(f.g.gwan)],
      core: GROUP_TEXT[habitEl].strong + ' 그런데 이 힘을 ' + (habitEl === '인성' ? '준비' : habitEl === '식상' ? '말' : habitEl === '재성' ? '계산' : habitEl === '관성' ? '규칙' : '밀어붙이기') + '에만 쓰면, ' +
        (habitEl === '인성' ? '시작하지 않는 것이 습관이 됩니다.' : habitEl === '식상' ? '마무리하지 않는 것이 습관이 됩니다.' : habitEl === '재성' ? '사람을 계산하는 것이 습관이 됩니다.' : habitEl === '관성' ? '융통성 없는 사람이 됩니다.' : '주변을 피곤하게 만드는 것이 습관이 됩니다.'),
      action: '이 힘을 쓰는 시간을 하루 한 번으로 제한해 보세요.'
    };

    var patterns = {
      title: '반복되는 실패 패턴',
      basis: [f.monthHits.length ? '월지 ' + hitsText(f.monthHits) : '월지 관계 단순', f.noRoot ? '일간 무근' : '일간 ' + f.dayRoot + ' 통근'],
      core: f.monthHits.length
        ? '어느 정도 올라간 뒤 중심에서 끊기는 패턴입니다. 끊기는 시점이 비슷하다면 그것은 운이 아니라 구조입니다.'
        : f.noRoot
          ? '시작은 빠른데 중반에 연료가 떨어져 방향을 바꾸는 패턴입니다. 같은 지점에서 멈춘다면 구조를 의심하세요.'
          : '준비와 실행의 비율이 매번 같아서, 결과도 매번 비슷합니다. 방식을 바꾸지 않으면 결론도 바뀌지 않습니다.',
      action: '실패한 지점을 세 번 기록하면, 두 번은 같은 이유일 가능성이 큽니다.'
    };

    var flipMap = {
      비겁: '자기 확신이 강점일 때는 추진력이지만, 과해지면 남의 말을 듣지 않는 고집이 됩니다.',
      인성: '배움이 강점일 때는 안정감이지만, 과해지면 시작하지 못하는 핑계가 됩니다.',
      식상: '표현이 강점일 때는 설득력이지만, 과해지면 책임 없는 말이 됩니다.',
      재성: '계산이 강점일 때는 실속이지만, 과해지면 사람을 비용으로 보게 됩니다.',
      관성: '책임이 강점일 때는 신뢰지만, 과해지면 융통성 없는 규칙이 됩니다.'
    };
    var flip = {
      title: '장점이 단점으로 바뀌는 순간',
      basis: ['십성 1위 ' + f.topGroup + ' ' + p1(f.topGroupRatio), '격국 ' + f.gyeok],
      core: flipMap[f.topGroup] + ' 변하는 지점은 대개 성과가 나기 시작할 때입니다. 칭찬이 같은 습관을 강화하기 때문입니다.',
      action: '성과가 난 직후에 같은 방식을 한 번 의심해 보세요.'
    };

    var stubborn = {
      title: '고집 때문에 생기는 판단 착오',
      basis: ['비겁 ' + p1(f.g.bi), '관성 ' + p1(f.g.gwan), f.overlaps[0] || '겹치는 관계 없음'],
      core: f.g.bi >= 22
        ? '비겁 ' + p1(f.g.bi) + '로 자기 판단의 확신이 강합니다. 확신이 강할수록 틀렸을 때 발견이 늦습니다.'
        : '관성 ' + p1(f.g.gwan) + ' 기준으로 외부 기준을 따르는 편입니다. 다만 그 기준이 틀렸을 때 함께 틀립니다.',
      action: '내 판단이 틀렸다는 증거를 먼저 찾는 습관을 두세요.'
    };

    var rel = {
      title: '인간관계에서 반복되는 문제',
      basis: [f.dayHits.length ? '일지 ' + hitsText(f.dayHits) : '일지 관계 단순', '식상 ' + p1(f.g.sik), '비겁 ' + p1(f.g.bi)],
      core: f.dayHits.length
        ? '가까운 사람에게는 솔직함이 무기가 되지만, 그 솔직함이 상처가 되는 지점을 놓칩니다. 관계가 가까워질수록 같은 문제가 반복됩니다.'
        : f.g.sik >= 22
          ? '할 말을 다 하고 나서 관계가 멀어지는 패턴이 생길 수 있습니다. 옳은 말과 도움이 되는 말은 다릅니다.'
          : '관계에서 참다가 한 번에 폭발하는 패턴이 생길 수 있습니다. 참은 감정은 사라지지 않고 쌓입니다.',
      action: '관계가 불편해질 때 “내가 옳은가”보다 “이 말이 도움이 되는가”를 먼저 물으세요.'
    };

    habits.easy = sec('habits', habits.core);
    patterns.easy = sec('patterns', patterns.core);
    flip.easy = sec('flip', flip.core);
    stubborn.easy = sec('stubborn', stubborn.core);
    rel.easy = sec('relations', rel.core);

    var strategy = (function () {
      var V23 = global.NOAH && global.NOAH.SajuV23;
      var fallback = {
        title: '현실적인 개선 전략',
        items: [
          '가장 약한 영역(' + GROUP_TEXT[f.lowGroup].keyword + ' ' + p1(f.lowGroupRatio) + ')을 사람이나 절차로 대신할 방법을 하나 정하기',
          '월 1회, 같은 실수가 반복됐는지 세 줄로 점검하기',
          (f.g.in >= 25 ? '준비를 멈추는 마감 규칙 만들기' : '시작 전 10분 계획 규칙 만들기'),
          '결정 후 24시간 안에 뒤집지 않는다는 원칙 지키기'
        ]
      };
      if (!V23 || !V23.strategyFor) return fallback;
      try {
        var list = V23.strategyFor(f) || [];
        if (!list.length) return fallback;
        var seen = {}, out = [];
        (top[0] ? [top[0].action] : []).concat(list).forEach(function (t) {
          if (t && !seen[t]) { seen[t] = 1; out.push(t); }
        });
        return { title: '현실적인 개선 전략', items: out };
      } catch (e) { return fallback; }
    })();

    var finalBase = f.dayHanja + ' ' + f.dayKo + ' 일간 · ' + f.monthKo + '월(' + f.monthHanja + '월) ' + f.gyeok + ' — ' +
      (f.strengthKey === '태왕' || f.strengthKey === '신강' ? '힘은 충분하고 브레이크가 부족한 구조' :
        f.strengthKey === '태약' || f.strengthKey === '신약' ? '의지는 있지만 연료가 부족한 구조' : '균형은 있지만 결단이 늦는 구조');

    return {
      top: top,
      habits: habits,
      patterns: patterns,
      flip: flip,
      stubborn: stubborn,
      relations: rel,
      strategy: strategy,
      finalBase: finalBase,
      easyFinalBase: Easy ? (function () { try { return Easy.roastFinalBase(f, f.strengthKey); } catch (e) { return finalBase; } })() : finalBase
    };
  }

  var FINAL_LINES = {
    0: '구조를 알았으니, 서두르지 말고 하나씩 고쳐 가면 돼요.',
    3: '강점과 약점이 같은 뿌리라는 것, 그것만 기억해도 절반은 달라져요.',
    5: '바꾸지 않으면 같은 자리에서 같은 방식으로 넘어져요. 선택은 지금이에요.',
    8: '이 구조를 알고도 그대로 산다면, 그건 사주 탓이 아니라 선택이에요.',
    10: '사주는 변명이 아니에요. 같은 패턴을 또 반복한다면, 이제 핑계는 없어요.'
  };

  function roastOf(f, tone) {
    var core = roastCore(f);
    var V23 = global.NOAH && global.NOAH.SajuV23;
    var finalLine = FINAL_LINES[tone.level] || FINAL_LINES[5];
    if (V23 && V23.finalLineFor) {
      try { finalLine = V23.finalLineFor(f, tone.level) || finalLine; } catch (e) { /* 기본 문장 */ }
    }
    return {
      level: tone.level,
      key: tone.key,
      label: tone.label,
      pose: tone.pose,
      accent: tone.accent,
      voice: { open: tone.open, lead: tone.lead, tail: tone.tail, tails: tone.tails || [tone.tail], close: tone.close },
      core: core,
      finalLine: finalLine,
      finalBase: core.finalBase,
      disclaimer: 'HARD ROAST의 강도는 표현 방식에만 적용됩니다. 강도를 올려도 새로운 단점을 만들지 않으며, 사람을 공격하지 않습니다.'
    };
  }

  /* 화면·복사·테스트에서 쓰는 평문 렌더 */
  function renderRoastText(roast) {
    var v = roast.voice;
    var tails = v.tails && v.tails.length ? v.tails : [v.tail];
    function tailAt(i) { return tails[i % tails.length]; }
    var out = [];
    out.push('[' + roast.label + '] ' + v.open);
    var n = 0;
    roast.core.top.forEach(function (t) {
      out.push(t.rank + '. ' + (t.easyTitle || t.title) + ' — ' + v.lead + (t.easyCore || t.core) + tailAt(n++));
      out.push('   대응: ' + t.action);
    });
    [roast.core.habits, roast.core.patterns, roast.core.flip, roast.core.stubborn, roast.core.relations].forEach(function (sec) {
      out.push('· ' + sec.title + ' — ' + v.lead + (sec.easy || sec.core) + tailAt(n++));
    });
    out.push('· 개선 전략 — ' + roast.core.strategy.items.join(' / '));
    out.push('· 최종 한 문장 — ' + roast.finalLine);
    out.push(v.close);
    return out.join('\n');
  }

  /* ---------- 브리핑 한줄평 ---------- */
  function briefingOf(f, tone) {
    var core;
    if (f.strengthKey === '태왕' || f.strengthKey === '신강') {
      if (f.g.gwan < 14) core = '힘은 넘치는데 멈추게 하는 장치가 약한 구조';
      else if (f.g.sik >= 20) core = '강한 힘을 밖으로 풀어내는 구조';
      else core = '버티는 힘이 강해 쉽게 흔들리지 않는 구조';
    } else if (f.strengthKey === '태약' || f.strengthKey === '신약') {
      if (f.g.jae >= 25) core = '하고 싶은 일이 감당할 수 있는 양보다 많은 구조';
      else if (f.g.in >= 20) core = '받쳐 주는 힘으로 버티는 구조';
      else core = '의지는 있으나 연료를 채워야 하는 구조';
    } else {
      if (f.g.gwan >= 25) core = '기준은 분명한데 결단의 순간에 한 번 더 재는 구조';
      else if (f.g.in >= 25) core = '균형은 잡혔지만 시작이 늦어지는 구조';
      else if (f.g.sik >= 25) core = '균형은 잡혔지만 벌이는 일이 많은 구조';
      else if (f.g.jae >= 25) core = '균형은 잡혔지만 계산이 사람보다 앞서는 구조';
      else core = '균형은 있으나 결단의 순간에 흔들리는 구조';
    }
    var hook = { 0: ' 이 결을 알면 훨씬 편하게 갈 수 있습니다.', 3: ' 장점과 약점이 같은 뿌리입니다.', 5: ' 그래서 같은 자리에서 반복됩니다.', 8: ' 이건 변명할 수 없는 구조입니다.', 10: ' 포장하지 않겠습니다. 이게 당신의 구조입니다.' }[tone.level] || '';
    var baseLine = f.dayHanja + ' ' + f.dayKo + ' 일간 · ' + f.monthKo + '월(' + f.monthHanja + '월) ' + f.gyeok + ' — ' + core + '.' + hook;
    var Easy = global.NOAH && global.NOAH.SajuEasy;
    var easy = null;
    if (Easy) { try { easy = Easy.briefing(f, tone.level); } catch (e) { easy = null; } }
    return {
      line: easy ? easy.line : baseLine,
      core: easy ? easy.core : core,
      baseLine: baseLine,
      nickname: easy ? Easy.nicknameOf(f) : '',
      pose: 'analyze'
    };
  }

  /* ---------- 종합 ---------- */
  function build(result, analysis, options) {
    if (!result || !result.ok || !analysis) return null;
    var opts = options || {};
    var f = factsOf(result, analysis);
    var tone = toneOf(opts.intensity == null ? 5 : opts.intensity);

    var cats = [
      personalityCategory(f),
      strengthsCategory(f),
      loveCategory(f),
      relationCategory(f),
      wealthCategory(f),
      careerCategory(f)
    ];

    var caveats = [
      '사주명리학은 과학적으로 검증된 성격 진단이나 미래 예측 수단이 아닙니다.',
      '이 해석은 전통 명리학의 계산 규칙과 이 앱의 규칙 기반 문장으로 만든 참고 자료입니다.',
      '화면의 %는 모두 오행·십성의 상대적 세력 비중이며, 운세 점수나 실제 발생 확률이 아닙니다.',
      '결혼·이혼·질병·사망·재산 증식 같은 특정 사건을 확정하지 않습니다.'
    ];
    if (f.threePillar) {
      caveats.push('출생시간을 몰라 시주 없이 삼주로 해석했습니다. 시주가 더해지면 판정과 해석이 달라질 수 있습니다.');
    }

    var E = global.NOAH && global.NOAH.SajuEasy;
    var easy = null;
    if (E) { try { easy = E.build(f); } catch (e) { easy = null; } }
    return {
      version: VERSION,
      tone: { level: tone.level, key: tone.key, label: tone.label, pose: tone.pose, accent: tone.accent },
      facts: {
        dayKo: f.dayKo, dayHanja: f.dayHanja, dayEl: f.dayEl, yy: f.yy,
        monthKo: f.monthKo, season: f.seasonLabel,
        strength: f.strengthLabel, strengthScore: f.tradScore, modern: f.modernLabel,
        gyeok: f.gyeok, gyeokHanja: f.gyeokHanja,
        eokbu: f.eokbuEl, johu: f.johuEl, threePillar: f.threePillar,
        groups: { 비겁: f.g.bi, 인성: f.g.in, 식상: f.g.sik, 재성: f.g.jae, 관성: f.g.gwan },
        elements: f.el
      },
      briefing: briefingOf(f, tone),
      easy: easy,
      categories: cats,
      roast: roastOf(f, tone),
      meta: {
        engine: 'NOAH INTERPRETATION ENGINE v' + VERSION + ' (PHASE 3)',
        mode: '규칙 기반 · 오프라인 · AI 미사용',
        evidenceNote: '근거 강도는 명리학 체계 안에서 해석이 얼마나 일관성 있게 이어지는지를 뜻합니다. 과학적 정확도나 실제 발생 확률이 아닙니다.',
        disclaimer: '사주명리학은 과학적으로 검증된 성격 진단이나 미래 예측 수단이 아닙니다. 이 결과는 전통 명리학의 계산 규칙에 따른 참고 자료이며, 특정 사건을 확정하지 않습니다.',
        caveats: caveats
      }
    };
  }

  /* 해석 전체를 평문으로 (복사·내보내기용) — 쉬운 설명을 먼저, 전문 근거는 뒤로 */
  function renderText(interp) {
    if (!interp) return '';
    var out = [];
    out.push('NOAH SAJU — 사주 풀이 (' + interp.meta.engine + ')');
    out.push(interp.briefing.line);
    out.push('');
    if (interp.easy) {
      out.push('■ 한 줄 별명');
      out.push(interp.easy.nickname);
      out.push(interp.easy.oneLiner);
      out.push('');
      interp.easy.blocks.forEach(function (b) {
        out.push('■ ' + b.title);
        out.push(b.lead);
        (b.points || []).forEach(function (p) { out.push('· ' + p.k + ': ' + p.t); });
        out.push('→ 오늘 해볼 것: ' + b.tip);
        out.push('');
      });
    }
    interp.categories.forEach(function (c) {
      out.push('■ ' + c.title + ' (' + c.hanja + ')');
      if (c.easyIntro) out.push(c.easyIntro);
      c.items.forEach(function (it) {
        out.push('· ' + (it.easy && it.easy.label ? it.easy.label : it.label));
        if (it.easy && it.easy.line) out.push('  ' + it.easy.line);
        if (it.easy && it.easy.tip) out.push('  → ' + it.easy.tip);
      });
      if (c.lists) {
        out.push('  강점: ' + c.lists.strengths.join(' / '));
        out.push('  약점: ' + c.lists.weaknesses.join(' / '));
      }
      out.push('');
    });
    out.push('■ HARD ROAST (' + interp.roast.label + ')');
    out.push(renderRoastText(interp.roast));
    out.push('');
    out.push('■ 명리학적 근거 (전문 용어)');
    out.push('일간 ' + interp.facts.dayHanja + ' ' + interp.facts.dayKo + ' · 월령 ' + interp.facts.monthKo +
      ' · 신강·신약 ' + interp.facts.strength + ' · 격국 ' + interp.facts.gyeok + ' · 용신 ' + interp.facts.eokbu + '/' + interp.facts.johu);
    interp.categories.forEach(function (c) {
      c.items.forEach(function (it) {
        out.push('· ' + it.label + ' [근거 ' + it.strength + '] ' + it.evidence);
      });
    });
    out.push('');
    out.push(interp.meta.disclaimer);
    return out.join('\n');
  }

  /* 강도만 바꿔 다시 만들 때 (같은 원국) */
  function withIntensity(result, analysis, intensity, options) {
    var o = {};
    for (var k in (options || {})) if (Object.prototype.hasOwnProperty.call(options || {}, k)) o[k] = options[k];
    o.intensity = intensity;
    return build(result, analysis, o);
  }


  global.NOAH = global.NOAH || {};
  global.NOAH.SajuInterpretation = {
    VERSION: VERSION,
    TONES: TONES,
    LEVELS: LEVELS,
    toneOf: toneOf,
    build: build,
    withIntensity: withIntensity,
    renderRoastText: renderRoastText,
    renderText: renderText,
    _internal: {
      factsOf: factsOf,
      item: item,
      personalityCategory: personalityCategory,
      strengthsCategory: strengthsCategory,
      loveCategory: loveCategory,
      relationCategory: relationCategory,
      wealthCategory: wealthCategory,
      careerCategory: careerCategory,
      struggleCandidates: struggleCandidates,
      roastCore: roastCore,
      briefingOf: briefingOf,
      STEM_PROFILE: STEM_PROFILE,
      GROUP_TEXT: GROUP_TEXT
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
