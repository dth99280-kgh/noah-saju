/* NOAH SAJU — v1.4 후속 기능 모듈
 * ------------------------------------------------------------------
 *   NOAH.SajuV14
 *     reports  주제별 리포트 21종(5묶음) — 기존 계산·해석만으로 6~10문단
 *     honest   「태어난 시간 모름」 정직 처리(확정되는 것 / 시각에 따라 갈리는 것)
 *     unlock   접힌 카드 잠금 해제 안내 문구
 *     audit    상충 해석·누구에게나 맞는 문구 점검
 *     next     「많이 보는 다음 장」 내부 이동
 *
 * 새 계산·새 점수 없음. 모든 리포트는 무료·로컬·기간 제한 없음.
 */
(function (global) {
  'use strict';

  var NH = global.NOAH || (global.NOAH = {});
  var MR = NH.Manseryeok;
  var SA = NH.SajuAnalysis;
  var NY = NH.SajuNewYear;
  var VERSION = '1.4.0';

  var EL_HANJA = { 목: '木', 화: '火', 토: '土', 금: '金', 수: '水' };

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function n1(v) { return Math.round((v || 0) * 10) / 10; }
  function p1(v) { return n1(v).toFixed(1) + '%'; }
  /* 받침 기준 조사 (v2.8 문장 교정) */
  function hasJong(w) { var t = String(w == null ? '' : w); var c = t.charCodeAt(t.length - 1); return (c >= 0xac00 && c <= 0xd7a3) ? (((c - 0xac00) % 28) !== 0) : null; }
  function jEun(w) { var j = hasJong(w); return j == null ? '은' : (j ? '은' : '는'); }
  function jI(w) { var j = hasJong(w); return j == null ? '이' : (j ? '이' : '가'); }
  function jWa(w) { var j = hasJong(w); return j == null ? '와' : (j ? '과' : '와'); }
  function jRo(w) { var t = String(w == null ? '' : w); var c = t.charCodeAt(t.length - 1); var jong = (c >= 0xac00 && c <= 0xd7a3) ? ((c - 0xac00) % 28) : 0; return (jong === 0 || jong === 8) ? '로' : '으로'; }
  function trim(s, n) { s = String(s || ''); return s.length > n ? s.slice(0, n - 1) + '…' : s; }

  var GROUPS = [
    { key: 'love', label: '연애·인연', desc: '끌리는 사람, 반복되는 패턴, 들어오는 시기' },
    { key: 'work', label: '일·돈', desc: '돈의 길, 맞는 일, 이직·창업·부업' },
    { key: 'relation', label: '인간관계', desc: '손절, 친구·동료, 상사·부하, 인연의 때' },
    { key: 'family', label: '가족', desc: '자녀 자리, 교육·진로, 부모·가족' },
    { key: 'timing', label: '시기·생활', desc: '시험, 이사·택일, 건강 습관, 2027 총운' }
  ];

  /* 21종 — 제목은 '결과를 약속하는' 형태. angle은 데이터가 채워지는 문장. */
  var TOPICS = [
    /* 연애·인연 */
    {
      key: 'love-main', group: 'love', cat: 'love', nyPoint: '사랑', star: 'spouse',
      title: '내 연애의 결 — 나는 누구에게 오래 끌리는가',
      promise: '연애에서 반복되는 패턴과, 나와 오래 맞물리는 사람의 결을 봅니다.',
      learn: ['내가 끌리는 사람의 결', '연애에서 반복되는 실수', '2027년 연애의 시기'],
      angle: '연애에서는 {topEl} 기운({topPct})이 먼저 움직입니다. 그래서 {topPlain} 쪽 사람에게 끌리고, {lowEl} 기운({lowPct})이 약해 그 반대쪽을 대신해 줄 사람을 찾기 쉽습니다.',
      caution: '끌림이 곧 오래 감은 아닙니다. 이 리포트는 상대의 마음을 확정하지 않습니다.',
      actions: ['호감을 느낀 이유를 한 줄로 적어 보기', '연락 텀을 상대에게 맞춰 보기', '서운한 것은 그날 안에 말로 꺼내기']
    },
    {
      key: 'reunion', group: 'love', cat: 'love', nyPoint: '사랑', star: 'spouse',
      title: '그 사람 마음, 지금 어디에 있나 — 재회를 봅니다',
      promise: '끊어진 인연이 다시 움직이는 조건과, 내가 반복하는 미련의 모양을 봅니다.',
      learn: ['재회가 움직이는 시기', '내가 같은 사람에게 돌아가는 이유', '다시 만나면 달라질 지점'],
      angle: '재회는 상대 마음 하나로 정해지지 않습니다. 내 사주에서는 {spouseStar} 기운이 {spousePct}이고, 일지 {dayBranchI} 관계의 문을 잡고 있습니다.',
      caution: '상대의 현재 마음은 이 앱이 알 수 없습니다. 여기서 보는 것은 내 쪽 조건과 시기뿐입니다.',
      actions: ['먼저 연락할 이유를 한 문장으로 정리하기', '다시 만날 때 바뀔 점 하나를 말로 약속하기', '답이 없을 때의 기한을 미리 정해 두기']
    },
    {
      key: 'crush', group: 'love', cat: 'love', nyPoint: '사랑', star: 'spouse',
      title: '고백, 지금 해도 될까 — 짝사랑의 시기',
      promise: '지금 고백이 어긋날지, 한 박자 늦출지, 내 사주와 2027년 달로 봅니다.',
      learn: ['고백에 유리한 달', '내가 말을 아끼는 이유', '관계를 깨지 않는 타이밍'],
      angle: '내 사주는 {topEl} 기운이 강해 감정이 {topPlain} 쪽으로 움직입니다. 말을 꺼내는 힘은 {lowEl}({lowPct})이 약해, 결심이 늦게 굳는 편입니다.',
      caution: '상대의 대답을 미리 정해 두면 어떤 결과도 실패로 느껴집니다. 고백은 결과가 아니라 정보를 얻는 일로 보세요.',
      actions: ['고백 전에 상대의 최근 반응 3가지를 적어 보기', '말할 자리와 시간을 미리 정해 두기', '거절당했을 때의 다음 행동을 정해 두기']
    },
    {
      key: 'routine', group: 'love', cat: 'love', nyPoint: '사랑', star: 'spouse',
      title: '권태기, 식은 마음을 다시 데우는 법',
      promise: '관계가 식는 지점과, 다시 온도를 올리는 구체적인 방법을 봅니다.',
      learn: ['내가 지루함을 느끼는 지점', '상대에게 반복하는 요구', '다시 움직이는 달'],
      angle: '권태는 애정이 없어서가 아니라 자극이 줄어서 옵니다. 내 사주에서는 {topEl} 기운이 강해 {topPlain} 자극에 익숙하고, 익숙해지면 쉽게 지루해집니다.',
      caution: '권태기를 이별의 신호로 단정하지 않습니다. 사람에 따라 그냥 계절일 뿐입니다.',
      actions: ['같이 해 본 적 없는 일 하나 정하기', '요구 대신 부탁으로 말 바꾸기', '일주일에 한 번 30분은 화면 없이 이야기하기']
    },
    {
      key: 'marriage', group: 'love', cat: 'love', nyPoint: '사랑', star: 'spouse',
      title: '결혼, 언제·누구와 — 배우자 자리',
      promise: '배우자 자리(일지)와 배우자성으로 결혼의 결·시기를 봅니다.',
      learn: ['배우자 자리의 성질', '결혼이 빨라지는 시기', '결혼 후 반복될 갈등'],
      angle: '배우자 자리는 일지 {dayBranch}입니다. {dayBranchEl} 기운이 {dayBranchState} 자리에 놓여, 가까운 사이에서 {branchTrait}으로 드러납니다.',
      caution: '결혼 여부·시기를 단정하지 않습니다. 이 리포트는 조건과 시기를 짚는 참고 자료입니다.',
      actions: ['결혼에서 절대 양보 못 할 조건 3개 적기', '상대와 돈·집·가족 이야기를 먼저 꺼내기', '갈등이 생겼을 때의 규칙을 정해 두기']
    },

    /* 일·돈 */
    {
      key: 'money', group: 'work', cat: 'wealth', nyPoint: '돈', star: 'wealth',
      title: '돈이 들어오는 길 — 내 재물의 그릇',
      promise: '돈이 새는 지점과 들어오는 길, 2027년에 돈을 다루는 순서를 봅니다.',
      learn: ['내 재물의 그릇 크기', '돈이 새는 습관', '2027년 돈이 도는 달'],
      angle: '재물은 재성 기운({wealthPct})과 비겁({biPct})의 줄다리기로 봅니다. 지금은 {wealthCompare} 쪽이 세서 {moneyTrait}',
      caution: '구체적인 투자 종목·수익률은 다루지 않습니다. 이 리포트는 돈을 대하는 성향과 순서만 봅니다.',
      actions: ['고정 지출을 한 장에 적어 보기', '들어오는 돈의 10%를 먼저 떼어 두기', '큰 지출 전에 하루 묵혀 두기']
    },
    {
      key: 'job', group: 'work', cat: 'career', nyPoint: '일', star: 'officer',
      title: '내게 맞는 직업 — 타고난 일의 결',
      promise: '내 사주가 편한 일의 방식과, 오래 버티는 자리의 조건을 봅니다.',
      learn: ['내가 편한 일의 방식', '버티기 어려운 환경', '2027년 역할 변화'],
      angle: '일은 관성({officerPct})과 인성({resourcePct})의 균형으로 봅니다. 내 사주는 {jobTrait}',
      caution: '특정 직업을 정해 주지 않습니다. 같은 사주도 경험과 선택에 따라 다른 일을 합니다.',
      actions: ['지금 일에서 에너지가 남는 순간을 적어 보기', '싫은 일 3가지를 이유까지 적기', '작은 프로젝트 하나를 끝까지 해 보기']
    },
    {
      key: 'career', group: 'work', cat: 'career', nyPoint: '일', star: 'officer',
      title: '이직, 지금이 맞을까 — 커리어의 갈림길',
      promise: '이직이 풀리는 시기, 옮겨도 반복될 문제, 준비 순서를 봅니다.',
      learn: ['이직에 유리한 달', '옮겨도 반복될 문제', '지금 회사에서 먼저 바꿀 것'],
      angle: '이직 운은 관성·인성의 움직임으로 봅니다. 내 사주는 {jobTrait} 2027년 세운이 {seunGodRo} 와 역할이 바뀌는 신호가 있습니다.',
      caution: '이직 여부를 대신 정하지 않습니다. 시기와 준비를 짚을 뿐입니다.',
      actions: ['옮기고 싶은 이유를 3개로 줄이기', '지금 자리에서 먼저 바꿀 수 있는 것 1개 시도하기', '이직 전 3개월치 생활비 확인하기']
    },
    {
      key: 'business', group: 'work', cat: 'career', nyPoint: '일', star: 'officer',
      title: '사업·창업, 혼자 vs 함께 — 내 사주의 그릇',
      promise: '혼자 하는 일과 같이 하는 일 중 어느 쪽이 편한지, 돈이 새는 구조를 봅니다.',
      learn: ['혼자/함께 중 편한 쪽', '동업에서 부딪히는 지점', '첫해에 지킬 선'],
      angle: '사업은 비겁({biPct})과 재성({wealthPct})의 배분으로 봅니다. 내 사주는 {bizTrait}',
      caution: '사업 성공·실패를 예측하지 않습니다. 동업·투자 결정은 전문가와 상의하세요.',
      actions: ['동업이면 지분·역할·탈퇴 조건을 문서로 남기기', '첫해 목표를 매출보다 비용으로 잡기', '혼자 할 일과 맡길 일을 나눠 적기']
    },
    {
      key: 'sidejob', group: 'work', cat: 'wealth', nyPoint: '돈', star: 'wealth',
      title: '부업·N잡, 내가 돈이 되는 기술',
      promise: '내 사주에서 돈이 되는 기술의 결, 부업이 본업을 갉아먹지 않는 선을 봅니다.',
      learn: ['내게 맞는 부업의 결', '본업과 부딪히는 지점', '돈이 되는 달'],
      angle: '부업은 식상({outputPct})이 재성({wealthPct})으로 이어지는지로 봅니다. 내 사주는 {sideTrait}',
      caution: '구체적인 수익 보장은 없습니다. 부업은 시간을 먼저 쓰는 일입니다.',
      actions: ['하루 1시간 안에서 끝나는 부업부터 고르기', '첫 3개월은 돈보다 습관을 목표로 두기', '본업에 지장이 생기면 접을 기준 정하기']
    },

    /* 인간관계 */
    {
      key: 'cut', group: 'relation', cat: 'relation', nyPoint: '사랑', star: 'peer',
      title: '손절, 해야 할까 — 인간관계 정리',
      promise: '내가 사람을 정리하는 방식과, 손절 뒤에 남는 패턴을 봅니다.',
      learn: ['내가 관계를 끊는 방식', '반복되는 사람 유형', '정리 뒤 후회하는 지점'],
      angle: '관계는 비겁({biPct})과 식상({outputPct})으로 봅니다. 내 사주는 {relTrait}',
      caution: '손절을 권하지 않습니다. 관계의 결을 짚고 판단은 당신 몫으로 남깁니다.',
      actions: ['지금 힘든 사람에게서 받은 것과 잃은 것 적기', '바로 끊지 말고 한 달 거리 두기', '끊는다면 이유를 상대에게 한 번은 말하기']
    },
    {
      key: 'friend', group: 'relation', cat: 'relation', nyPoint: '사랑', star: 'peer',
      title: '친구·동료, 오래 가는 사람의 결',
      promise: '나와 오래 가는 사람의 성질과, 가까워질수록 부딪히는 지점을 봅니다.',
      learn: ['오래 가는 사람의 결', '가까울수록 부딪히는 이유', '관계가 넓어지는 달'],
      angle: '내 사주에서 사람은 일지 {dayBranch}·비겁({biPct})으로 이어집니다. 가까워질수록 {branchTrait}이 드러납니다.',
      caution: '사람의 됨됨이를 사주로 판정하지 않습니다. 궁합은 두 사람의 결을 비교하는 것뿐입니다.',
      actions: ['요즘 자주 보는 사람 3명의 공통점 적기', '먼저 연락해 본 사람 한 명 정하기', '약속을 지키는 작은 습관 만들기']
    },
    {
      key: 'boss', group: 'relation', cat: 'relation', nyPoint: '일', star: 'officer',
      title: '상사·부하, 부딪히는 지점',
      promise: '윗사람과 부딪히는 이유, 내가 부하에게 반복하는 말을 봅니다.',
      learn: ['상사와 부딪히는 지점', '내가 반복하는 지시 방식', '관계가 풀리는 달'],
      angle: '상사·부하는 관성({officerPct})으로 봅니다. 내 사주는 {bossTrait}',
      caution: '상사의 성격을 단정하지 않습니다. 내가 반응하는 방식만 짚습니다.',
      actions: ['상사에게 받은 지시를 글로 확인하기', '부하에게 물어보는 질문을 하나 늘리기', '감정이 올라올 때 하루 뒤에 말하기']
    },
    {
      key: 'fate', group: 'relation', cat: 'relation', nyPoint: '사랑', star: 'peer',
      title: '인연의 시기 — 사람이 들어오는 때',
      promise: '새 사람이 들어오는 달과, 내가 사람을 받아들이는 문턱을 봅니다.',
      learn: ['사람이 들어오는 달', '내가 사람을 거르는 기준', '만남이 이어지는 조건'],
      angle: '인연은 일지와 세운의 합·충으로 봅니다. 내 사주는 일지 {dayBranch}이고, 2027년은 {seunBranchI} 옵니다.',
      caution: '특정 사람을 지목하지 않습니다. 시기와 조건만 봅니다.',
      actions: ['새로 만난 사람에게 두 번은 먼저 연락하기', '만남의 자리를 한 달에 한 번 만들기', '첫인상과 달랐던 사람을 한 번 더 보기']
    },

    /* 가족 */
    {
      key: 'child', group: 'family', cat: 'love', nyPoint: '사랑', star: 'child',
      title: '임신·자녀, 내 사주에 자녀 자리',
      promise: '자녀 자리의 성질과, 아이와의 관계에서 반복될 지점을 봅니다.',
      learn: ['자녀 자리의 성질', '아이와 부딪힐 지점', '가족이 늘어나는 시기'],
      angle: '자녀 자리는 {childStar}으로 봅니다. 내 사주는 {childPct}이고, 시주(時柱)가 {hourState}입니다.',
      caution: '임신·출산 여부와 시기를 절대 단정하지 않습니다. 건강 문제는 병원에서 확인하세요.',
      actions: ['아이에게 물려주고 싶은 것 3가지 적기', '배우자와 양육 역할을 미리 나누기', '가족이 늘어날 때의 집·돈 계획 세우기']
    },
    {
      key: 'edu', group: 'family', cat: 'strengths', nyPoint: '일', star: 'child',
      title: '자녀 교육·진로, 아이의 결',
      promise: '아이를 다그치는 지점과, 아이 결에 맞는 공부·진로 방향을 봅니다.',
      learn: ['내가 아이에게 반복하는 요구', '아이 결에 맞는 공부법', '진로를 정하는 시기'],
      angle: '교육은 인성({resourcePct})과 식상({outputPct})으로 봅니다. 내 사주는 {eduTrait}',
      caution: '아이의 사주를 보지 않고 아이 성격을 단정하지 않습니다. 부모 쪽 성향만 봅니다.',
      actions: ['아이에게 “왜”를 묻는 대신 “어땠어”로 묻기', '점수 대신 과정 한 가지를 칭찬하기', '아이가 혼자 하는 시간을 지켜 주기']
    },
    {
      key: 'parent', group: 'family', cat: 'relation', nyPoint: '사랑', star: 'parent',
      title: '부모·가족, 가까워서 어려운 사이',
      promise: '부모·가족과 부딪히는 지점과, 거리를 두는 방법을 봅니다.',
      learn: ['가족과 부딪히는 지점', '내가 참는 방식의 한계', '관계가 풀리는 달'],
      angle: '부모·가족은 인성({resourcePct})으로 봅니다. 내 사주는 {parentTrait}',
      caution: '가족 관계의 단절을 권하지 않습니다. 반복되는 반응만 짚습니다.',
      actions: ['가족에게 못 한 말 한 가지를 종이에 적기', '명절·모임 전에 시간을 미리 정하기', '돈 이야기는 감정과 분리해 말하기']
    },

    /* 시기·생활 */
    {
      key: 'exam', group: 'timing', cat: 'strengths', nyPoint: '일', star: 'resource',
      title: '수능·시험, 합격을 부르는 공부법',
      promise: '내 사주에 맞는 공부 방식과, 시험에 유리한 달을 봅니다.',
      learn: ['내게 맞는 공부 방식', '집중이 흐트러지는 시기', '시험 전 조심할 것'],
      angle: '공부는 인성({resourcePct})과 식상({outputPct})으로 봅니다. 내 사주는 {studyTrait}',
      caution: '합격 여부를 단정하지 않습니다. 준비 방식과 시기만 봅니다.',
      actions: ['하루 공부량을 시간이 아니라 문제 수로 정하기', '틀린 문제를 같은 노트에 모으기', '시험 전날은 새 내용 대신 정리만 하기']
    },
    {
      key: 'move', group: 'timing', cat: 'wealth', nyPoint: '돈', star: 'wealth',
      title: '이사·택일, 움직여도 될까',
      promise: '이사에 유리한 달과, 옮기면 반복될 문제를 봅니다.',
      learn: ['이사에 좋은 달', '옮겨서 반복될 문제', '집을 고르는 기준'],
      angle: '이사는 {dayBranchWa} 세운의 충·합으로 봅니다. 내 사주는 {moveTrait}',
      caution: '이사 날짜를 확정하지 않습니다. 앱의 택일 화면에서 하루 단위로 확인하세요.',
      actions: ['이사 이유를 한 문장으로 적기', '집 조건에서 양보 못 할 3개 정하기', '이사 후 3개월 생활비를 남겨 두기']
    },
    {
      key: 'health', group: 'timing', cat: null, nyPoint: '건강', star: 'body',
      title: '건강·생활 습관, 몸이 먼저 굳는 지점',
      promise: '기운이 몰리는 곳과, 몸이 먼저 굳는 시기를 봅니다.',
      learn: ['기운이 몰리는 오행', '몸이 굳는 달', '지금 바꿀 습관 하나'],
      angle: '몸은 가장 센 오행({topEl} {topPct})과 가장 약한 오행({lowEl} {lowPct})의 차이로 봅니다. 내 사주는 {healthTrait}',
      caution: '질병을 진단하거나 예측하지 않습니다. 몸이 불편하면 병원에서 확인하세요.',
      actions: ['잠드는 시간을 30분 앞당기기', '하루 20분 걷기', '카페인 마지막 시간 정하기']
    },
    {
      key: 'year2027', group: 'timing', cat: 'career', nyPoint: '일', star: 'body',
      title: '2027 정미년 총운 — 버티기보다 순서 정하기',
      promise: '2027년의 큰 흐름과 좋은 달·조심할 달, 한 해의 순서를 봅니다.',
      learn: ['2027년의 큰 기운', '좋은 달·조심할 달', '올해 먼저 할 일'],
      angle: '2027 정미년은 천간 정(丁)이 {seunGod}, 지지 미(未)의 본기가 {seunBranchGodRo} 옵니다. 내 사주는 {yearTrait}',
      caution: '특정 사건(합격·결혼·질병·투자 수익)을 단정하지 않습니다.',
      actions: ['올해 할 일을 분기별로 3개만 남기기', '좋은 달에 미뤄 둔 일 배치하기', '조심할 달에는 새로 벌이지 않기']
    }
  ];

  function topicsByGroup(group) {
    return TOPICS.filter(function (t) { return t.group === group; });
  }
  function topicOf(key) {
    var f = null;
    TOPICS.forEach(function (t) { if (t.key === key) f = t; });
    return f;
  }

  function factsOf(result, analysis) {
    var els = (analysis.elementPower || []).slice().sort(function (x, y) { return y.ratio - x.ratio; });
    var groups = (analysis.strength && analysis.strength.groups) || {};
    var g = {
      비겁: ratioOf(groups.biGyeop), 인성: ratioOf(groups.inSeong), 식상: ratioOf(groups.sikSang),
      재성: ratioOf(groups.jaeSeong), 관성: ratioOf(groups.gwanSeong)
    };
    function ratioOf(o) { return o ? n1(o.ratio) : 0; }
    var E = NH.SajuEasy;
    return {
      dayKo: result.dayMaster.stemKo, dayHanja: result.dayMaster.stemHanja, dayEl: result.dayMaster.element,
      dayBranch: result.pillars.day ? result.pillars.day.branchKo : '',
      dayBranchEl: result.pillars.day ? result.pillars.day.branchElement : '',
      top: els[0], low: els[els.length - 1], groups: g,
      strength: analysis.strength.traditional, modern: analysis.strength.modern,
      gyeok: analysis.gyeokguk ? analysis.gyeokguk.name : '',
      yong: analysis.yongsin && analysis.yongsin.eokbu ? analysis.yongsin.eokbu.element : '',
      gender: result.input.gender,
      dayStage: (function () { var st = null; (result.stages || []).forEach(function (s) { if (s.pos === '일') st = s.stage; }); return st; })(),
      hourState: result.pillars.hour ? '있음' : '시간 모름(삼주)',
      topPlain: E && E.elementEasy ? (E.elementEasy(els[0].element).noun || els[0].element) : els[0].element,
      lowPlain: E && E.elementEasy ? (E.elementEasy(els[els.length - 1].element).noun || els[els.length - 1].element) : els[els.length - 1].element
    };
  }

  function branchTrait(el) {
    return ({ 목: '곧게 밀어붙이는 쪽', 화: '감정을 드러내는 쪽', 토: '버티고 쌓는 쪽', 금: '선을 긋고 정리하는 쪽', 수: '받아들이고 흘려보내는 쪽' })[el] || '제 방식대로 하는 쪽';
  }

  function nyOf(result, analysis) {
    if (!NY) return null;
    try { return NY.build(result, analysis); } catch (e) { return null; }
  }

  function pickCategoryItems(interp, key, n) {
    if (!interp || !interp.categories) return [];
    var cat = null;
    interp.categories.forEach(function (c) { if (c.key === key) cat = c; });
    if (!cat) return [];
    return (cat.items || []).slice(0, n || 2);
  }

  var STAR_NAME = {
    spouse: { male: '재성', female: '관성' }, child: { male: '관성', female: '식상' },
    wealth: { male: '재성', female: '재성' }, officer: { male: '관성', female: '관성' },
    resource: { male: '인성', female: '인성' }, peer: { male: '비겁', female: '비겁' },
    parent: { male: '인성', female: '인성' }, body: { male: null, female: null }
  };
  function starInfo(star, gender, groups) {
    var map = STAR_NAME[star] || {};
    var name = map[gender] || null;
    return { name: name, pct: name ? (groups[name] || 0) : 0 };
  }

  function fill(tpl, data) {
    return String(tpl || '').replace(/\{(\w+)\}/g, function (m, k) {
      return data[k] != null ? String(data[k]) : '';
    });
  }

  /* ---------- 리포트 생성 (6~10문단) ---------- */
  function buildReport(result, analysis, interp, timeline, topicKey) {
    if (!result || !analysis) return null;
    var t = topicOf(topicKey) || TOPICS[0];
    var f = factsOf(result, analysis);
    var star = starInfo(t.star, f.gender, f.groups);
    var ny = nyOf(result, analysis);
    var data = {
      topEl: f.top.element, topPct: p1(f.top.ratio), topPlain: f.topPlain,
      lowEl: f.low.element, lowPct: p1(f.low.ratio), lowPlain: f.lowPlain,
      dayBranch: f.dayBranch, dayBranchEl: f.dayBranchEl, branchTrait: branchTrait(f.dayBranchEl),
      dayBranchI: f.dayBranch + jI(f.dayBranch), dayBranchWa: f.dayBranch + jWa(f.dayBranch),
      dayBranchState: f.dayStage || '배우자',
      spouseStar: star.name || '배우자성', spousePct: star.pct + '%',
      wealthPct: f.groups['재성'] + '%', biPct: f.groups['비겁'] + '%',
      officerPct: f.groups['관성'] + '%', resourcePct: f.groups['인성'] + '%',
      outputPct: f.groups['식상'] + '%',
      wealthCompare: f.groups['재성'] >= f.groups['비겁'] ? '재성' : '비겁',
      moneyTrait: f.groups['재성'] >= f.groups['비겁']
        ? '들어오는 돈을 재는 눈은 있지만, 쓸 때도 기준이 분명한 편입니다.'
        : '벌어도 새는 곳이 생기기 쉬워, 나가는 돈을 먼저 잡아야 합니다.',
      jobTrait: f.groups['관성'] >= f.groups['인성']
        ? '맡은 역할을 끝까지 지키는 쪽이라, 기준이 분명한 자리에서 오래 갑니다.'
        : '배우고 정리하는 쪽이 강해, 혼자 파고드는 일에서 힘을 냅니다.',
      bizTrait: f.groups['비겁'] >= f.groups['재성']
        ? '내 힘으로 밀어붙이는 쪽이라 혼자 하는 일이 편하지만, 사람을 쓰면 새기 쉽습니다.'
        : '숫자와 실속을 보는 쪽이라 같이 하는 일에서 돈 관리가 편합니다.',
      sideTrait: f.groups['식상'] >= 20
        ? '만들어 내는 힘이 있어 기술·콘텐츠 쪽 부업이 잘 붙습니다.'
        : '식상이 크지 않아, 새로 배우기보다 익힌 것을 파는 쪽이 편합니다.',
      relTrait: f.groups['비겁'] >= f.groups['식상']
        ? '관계에서 내 기준이 먼저 서고, 말보다 행동으로 정리하는 편입니다.'
        : '표현이 먼저 나와, 말로 상처를 주고 나서 후회하는 일이 생깁니다.',
      bossTrait: f.groups['관성'] >= 20
        ? '윗사람의 기준에 민감해, 부당하다고 느끼면 바로 티가 납니다.'
        : '관성이 크지 않아 간섭을 싫어하고, 지시가 애매하면 스스로 정해 버립니다.',
      eduTrait: f.groups['인성'] >= f.groups['식상']
        ? '배운 것을 정리해 가르치는 쪽이라, 아이에게 설명이 길어지기 쉽습니다.'
        : '직접 해 보게 하는 쪽이라, 아이가 틀리는 걸 기다리지 못합니다.',
      parentTrait: f.groups['인성'] >= 20
        ? '가족의 기대를 먼저 읽어, 참다가 한 번에 터지는 편입니다.'
        : '가족과 거리를 두고 스스로 서는 쪽이라, 연락이 뜸해도 크게 불편하지 않습니다.',
      studyTrait: f.groups['인성'] >= f.groups['식상']
        ? '혼자 정리하고 반복하는 공부가 잘 맞습니다.'
        : '문제를 풀고 설명하면서 익히는 쪽이 잘 맞습니다.',
      moveTrait: f.groups['비겁'] >= 20
        ? '내 자리를 직접 만드는 쪽이라 이사도 스스로 결정해야 편합니다.'
        : '주변 조건에 맞춰 움직이는 쪽이라, 집을 고를 때 사람과 동선이 중요합니다.',
      healthTrait: f.groups['재성'] >= 25
        ? '현실 일에 몸을 많이 쓰는 구조라, 쉬는 시간을 일정에 넣어야 합니다.'
        : '생각이 많은 구조라, 몸을 먼저 움직여야 머리가 풀립니다.',
      yearTrait: f.gyeok + '이라 ' + (ny && ny.word ? '2027년에는 ' + ny.word.line + ' 쪽이 맞습니다.' : '한 해의 순서를 직접 정하는 편이 좋습니다.'),
      seunGod: ny && ny.seun ? ny.seun.stemGod : '세운',
      seunGodRo: (ny && ny.seun ? ny.seun.stemGod : '세운') + jRo(ny && ny.seun ? ny.seun.stemGod : '세운'),
      seunBranch: ny && ny.seun ? ny.seun.ko : '2027년',
      seunBranchI: (ny && ny.seun ? ny.seun.ko : '2027년') + jI(ny && ny.seun ? ny.seun.ko : '2027년'),
      seunBranchGod: ny && ny.seun ? ny.seun.branchGod : '십성',
      seunBranchGodRo: (ny && ny.seun ? ny.seun.branchGod : '십성') + jRo(ny && ny.seun ? ny.seun.branchGod : '십성'),
      childStar: star.name === '식상' ? '식상' : star.name === '관성' ? '관성' : '식상·관성',
      childPct: (f.groups['식상'] || 0) + '% · ' + (f.groups['관성'] || 0) + '%'
    };

    var items = pickCategoryItems(interp, t.cat, 2);
    var paras = [];

    paras.push({
      key: 'open', title: '이 리포트에서 알 수 있는 것',
      text: '이 리포트는 위에서 계산한 원국·해석·세운만으로 만들었습니다. 무료·로컬 계산이고, 기간 제한 없이 저장하거나 PDF로 보관할 수 있습니다. 문단마다 어떤 값에서 나왔는지 태그를 붙였습니다.',
      tags: ['무료 · 로컬 계산', '기간 제한 없음']
    });

    paras.push({
      key: 'structure', title: '타고난 결',
      text: '일간은 ' + f.dayHanja + ' ' + f.dayKo + '(' + f.dayEl + '·' + (result.dayMaster.yinYang || '') + ')이고, 힘은 ' +
        f.strength.label + '(' + f.strength.score + '/100)입니다. ' + f.top.element + ' 기운이 ' + p1(f.top.ratio) +
        '로 가장 세고 ' + f.low.element + jEun(f.low.element) + ' ' + p1(f.low.ratio) + '로 가장 적어, ' + fill(t.angle, data),
      tags: ['일간 ' + f.dayKo + '·' + f.dayEl, '오행 ' + f.top.element + ' ' + p1(f.top.ratio), f.strength.label + ' ' + f.strength.score]
    });

    if (items.length) {
      paras.push({
        key: 'engine', title: t.learn[0],
        text: items.map(function (it) { return it.easy ? it.easy.line : it.modern; }).join(' '),
        tags: items[0] && items[0].basis ? [items[0].basis[0]].filter(Boolean) : ['해석 항목']
      });
    }

    var starLine = star.name
      ? '이 주제에서 보는 별은 ' + star.name + '(' + star.pct + ')입니다. '
      : '';
    paras.push({
      key: 'star', title: t.learn[1],
      text: starLine + groupInsight(t.group, f, star),
      tags: [star.name ? star.name + ' ' + star.pct : '오행 비율', '비겁 ' + f.groups['비겁'] + '%', '재성 ' + f.groups['재성'] + '%']
    });

    var when = '';
    if (ny && ny.seun) {
      when = '2027 정미년은 ' + (ny.seun.fit ? ny.seun.fit.easyLine : ny.seun.stemGod + ' 기운이 오는 해입니다.') +
        (ny.card && ny.card.goodLabel ? ' 좋은 달은 ' + ny.card.goodLabel + '이고,' : '') +
        (ny.card && ny.card.badLabel ? ' ' + ny.card.badLabel + '은 힘이 새기 쉬운 달입니다.' : '');
    } else {
      when = '2027년 운세는 계산하지 못했습니다. 아래 할 일만 참고해 주세요.';
    }
    paras.push({ key: 'when', title: t.learn[2], text: when, tags: ny && ny.seun ? ['2027 ' + ny.seun.ko, ny.seun.stemGod + '/' + ny.seun.branchGod] : ['세운'] });

    var daeunText = '';
    var daeunTag = [];
    if (timeline && timeline.daeun && timeline.daeun.current) {
      var cur = timeline.daeun.current;
      daeunText = '지금은 ' + (cur.ageRange || '') + ' 대운(' + (cur.ko || '') + ')입니다. ' +
        (cur.theme && cur.theme.text ? cur.theme.text + ' ' : '') +
        (cur.checks && cur.checks.length ? '이 시기에 해볼 점검은 “' + cur.checks[0] + '”입니다.' : '');
      daeunTag = ['대운 ' + (cur.ko || ''), (cur.theme && cur.theme.title) || '흐름'];
    } else {
      daeunText = '지금 대운 정보를 계산하지 못했습니다. 2027 세운과 아래 할 일만 참고해 주세요.';
      daeunTag = ['대운'];
    }
    paras.push({ key: 'daeun', title: '지금 흐름', text: daeunText, tags: daeunTag });

    var tips = t.actions.slice();
    items.forEach(function (it) { if (it.easy && it.easy.tip && tips.length < 5) tips.push(it.easy.tip); });
    paras.push({
      key: 'action', title: '그래서 이렇게',
      text: tips.map(function (x, i) { return (i + 1) + ') ' + x; }).join(' '),
      tags: [t.group === 'love' ? '연애' : t.group === 'work' ? '일·돈' : t.group === 'relation' ? '인간관계' : t.group === 'family' ? '가족' : '시기']
    });

    paras.push({
      key: 'caution', title: '조심할 것',
      text: t.caution + ' 태어난 시간을 모르면 시주·자녀 자리·말년 해석이 달라지니, 결과 화면 위의 “태어난 시간 모름” 안내를 함께 보세요.',
      tags: ['한계 고지']
    });

    return {
      key: t.key, group: t.group, title: t.title, promise: t.promise, learn: t.learn,
      paragraphs: paras, actions: tips,
      note: '이 리포트는 위 계산값과 이미 만든 해석 문장을 규칙으로 엮은 무료 참고 자료입니다. 사건을 단정하지 않고, 건강·투자·법률 판단을 대신하지 않습니다.',
      basis: '근거: ' + ['일간·오행 비율·힘', '격국 ' + f.gyeok, ny ? '2027 세운·12달' : null, timeline ? '대운' : null, star.name ? star.name + ' ' + star.pct : null].filter(Boolean).join(' · ')
    };
  }

  function groupInsight(group, f, star) {
    var g = f.groups;
    if (group === 'love') {
      return '감정은 ' + (g['식상'] >= 20 ? '표현이 먼저 나오는 쪽' : '안으로 쌓아 두는 쪽') + '입니다. ' +
        '배우자성 ' + (star.name || '') + '이 ' + (star.pct >= 25 ? '두터워 관계를 오래 끌고 가는 힘이 있고' : star.pct >= 15 ? '보통이라 상대에게 맞추는 연습이 필요하고' : '얇아 내가 먼저 다가가는 쪽이 잘 풀립니다') + '.';
    }
    if (group === 'work') {
      return '재성 ' + g['재성'] + '% · 비겁 ' + g['비겁'] + '% · 관성 ' + g['관성'] + '% · 인성 ' + g['인성'] + '%입니다. ' +
        (g['재성'] >= g['비겁'] ? '버는 힘보다 지키는 힘이 앞서는 구조입니다.' : '버는 힘은 있지만 새는 곳을 막는 일이 먼저입니다.');
    }
    if (group === 'relation') {
      return '비겁 ' + g['비겁'] + '% · 식상 ' + g['식상'] + '% · 관성 ' + g['관성'] + '%입니다. ' +
        (g['비겁'] >= g['식상'] ? '내 기준이 먼저 서서 사람을 고르는 편입니다.' : '말이 먼저 나가 사람을 놓치기 쉬워, 한 박자 쉬는 연습이 필요합니다.');
    }
    if (group === 'family') {
      return '인성 ' + g['인성'] + '% · 식상 ' + g['식상'] + '%입니다. ' +
        (g['인성'] >= g['식상'] ? '가족의 기대를 먼저 읽는 구조입니다.' : '가족과 거리를 두고 스스로 서는 구조입니다.');
    }
    return '오행 ' + f.top.element + ' ' + p1(f.top.ratio) + ' · ' + f.low.element + ' ' + p1(f.low.ratio) +
      ', 힘 ' + f.strength.label + '입니다. 몰리는 기운과 빈 기운의 차이가 이 주제의 속도를 정합니다.';
  }

  /* ================================================================
   * 태어난 시간 모름 — 확정되는 것 / 시각에 따라 갈리는 것
   * ================================================================ */
  function unknownTimeHTML(result, analysis) {
    if (!result || !result.input.unknownTime) return '';
    var a = analysis;
    var confirmed = [
      '년·월·일 세 기둥(여섯 글자)과 일간 ' + result.dayMaster.stemHanja + ' ' + result.dayMaster.stemKo,
      '태어난 달의 계절과 월지(월령)로 본 힘의 방향',
      '오행 비율에서 시주를 뺀 여섯 글자 기준의 대략적인 치우침',
      a && a.gyeokguk ? '격국 후보 ' + a.gyeokguk.name + '(월지 기준)' : '월지 기준 격국 후보',
      a && a.strength ? '신강·신약 판단의 큰 방향(정통 ' + a.strength.traditional.label + ')' : '신강·신약의 큰 방향'
    ];
    var varies = [
      '시주(時柱) 두 글자 — 말년·자녀 자리와 시간대별 기운',
      '시지와 원국의 합·충·형·파·해 관계',
      '시주가 만드는 십성과 그에 따른 직업·관계 해석의 무게',
      '일부 신살과 대운·세운 해석의 세부 강도',
      '자녀 자리(남성 관성·여성 식상)의 구체적인 모양'
    ];
    var html = '<div class="card v14-unknown" id="unknownTimeCard">';
    html += '<div class="card-title"><h2>태어난 시간을 모릅니다 — 어디까지 확정인가</h2><span class="badge soon">삼주 기준</span></div>';
    html += '<p class="notice" style="margin-top:0">시간을 모르면 시주를 만들지 않고 <b>년·월·일 세 기둥</b>으로 계산합니다. 아래 둘을 나눠서 보세요. 시각을 대략이라도 알면 원국 구조 탭의 <b>삼주 12시주 민감도</b>에서 12개 시주를 비교할 수 있습니다.</p>';
    html += '<div class="v14-split">';
    html += '<div class="v14-split-col ok"><h3>확정되는 것</h3><ul>' + confirmed.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>';
    html += '<div class="v14-split-col vary"><h3>시각에 따라 갈리는 것</h3><ul>' + varies.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>';
    html += '</div>';
    html += '<button class="btn ghost small" type="button" id="unknownSensitivityBtn">삼주 12시주 민감도 비교 보기</button>';
    html += '</div>';
    return html;
  }

  /* ================================================================
   * 잠금 해제 연출
   * ================================================================ */
  var UNLOCK_TEXT = '여기를 펼치면 네 사주에서 왜 그런지 나옵니다';

  function applyUnlock(root) {
    var d = (root && root.ownerDocument) ? root.ownerDocument : (global.document || null);
    if (!d) return 0;
    var scope = root && root.querySelectorAll ? root : d;
    var n = 0;
    var list = scope.querySelectorAll('details.easy-basis > summary, details.easy-fold > summary, details.basis > summary');
    Array.prototype.forEach.call(list, function (sum) {
      if (sum.querySelector('.v14-unlock')) return;
      if (sum.getClientRects && sum.getClientRects().length === 0) return;
      var span = d.createElement('span');
      span.className = 'v14-unlock';
      span.textContent = UNLOCK_TEXT;
      sum.appendChild(span);
      n++;
    });
    return n;
  }

  /* ================================================================
   * 상충 해석 · 뻔한 문구 점검
   * ================================================================ */
  var GENERIC = [
    '노력하면 됩니다', '긍정적으로 생각', '때로는 쉬어야', '누구에게나', '운이 좋아지면',
    '자신을 믿으면', '마음을 비우면', '지금이 중요', '모든 것은 마음먹기'
  ];

  function audit(text, analysis) {
    var issues = [];
    var s = String(text || '');
    if (!analysis) return issues;
    var ratio = {};
    (analysis.elementPower || []).forEach(function (e) { ratio[e.element] = e.ratio; });
    /* '변화가 많고'처럼 다른 낱말 속 글자를 오행으로 오해하지 않도록 앞 글자를 확인한다 */
    var re = /(목|화|토|금|수)\s*(?:기운)?\s*(?:이|가|은|는)?\s*(많|과다|강하|강한|강해|강함|넘치|넘친|넘쳐|부족|적다|적은|적어|적습|약하|약한|약해)/g;
    var m;
    while ((m = re.exec(s))) {
      var prev = m.index > 0 ? s.charAt(m.index - 1) : '';
      if (/[가-힣]/.test(prev)) continue;
      /* "강하면", "적으면" 같은 가정법은 지금 원국의 상태 주장이 아니다 */
      var after = s.charAt(m.index + m[0].length);
      if (after === '면') continue;
      var el = m[1], word = m[2], v = ratio[el];
      if (v == null) continue;
      var positive = /많|과다|강|넘치|넘친|넘쳐/.test(word);
      var negative = /부족|적|약/.test(word);
      if (positive && v < 20) issues.push({ type: 'conflict', el: el, word: word, ratio: v, text: s.slice(Math.max(0, m.index - 12), m.index + 18) });
      if (negative && v > 25) issues.push({ type: 'conflict', el: el, word: word, ratio: v, text: s.slice(Math.max(0, m.index - 12), m.index + 18) });
    }
    GENERIC.forEach(function (g) { if (s.indexOf(g) >= 0) issues.push({ type: 'generic', text: g }); });
    return issues;
  }

  function dedupeIssues(list) {
    var seen = {}, out = [];
    list.forEach(function (i) {
      var k = i.type + '|' + (i.el || '') + '|' + (i.word || '') + '|' + (i.text || '').slice(0, 30);
      if (!seen[k]) { seen[k] = 1; out.push(i); }
    });
    return out;
  }

  /* ================================================================
   * 많이 보는 다음 장
   * ================================================================ */
  var NEXT = {
    money: [{ view: 'result', panel: 'detail', cat: 'wealth', label: '재물·경제 자세히' },
      { view: 'newyear', label: '2027 신년운세' }, { view: 'taekil', label: '길일 찾기' }],
    love: [{ view: 'result', panel: 'detail', cat: 'love', label: '연애·결혼 자세히' },
      { view: 'compat', label: '궁합 분석' }, { view: 'newyear', label: '2027 신년운세' }],
    roast: [{ view: 'result', panel: 'detail', cat: 'strengths', label: '장점과 약점' },
      { view: 'topics', topic: 'cut', label: '손절 리포트' }],
    default: [{ view: 'result', panel: 'detail', cat: 'personality', label: '기본 성향' },
      { view: 'newyear', label: '2027 신년운세' }, { view: 'today', label: '오늘의 운세' }]
  };

  NH.SajuV14 = {
    VERSION: VERSION,
    GROUPS: GROUPS,
    TOPICS: TOPICS,
    topicsByGroup: topicsByGroup,
    topicOf: topicOf,
    build: buildReport,
    unknownTimeHTML: unknownTimeHTML,
    unlock: { TEXT: UNLOCK_TEXT, apply: applyUnlock },
    audit: audit,
    dedupe: dedupeIssues,
    generic: GENERIC,
    next: NEXT,
    _internal: { facts: factsOf, fill: fill, starInfo: starInfo }
  };
})(typeof window !== 'undefined' ? window : globalThis);
