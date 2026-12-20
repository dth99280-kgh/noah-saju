/* NOAH SAJU — 쉬운 설명 엔진 v1.0 (EASY LAYER)
 * ------------------------------------------------------------------
 * PHASE 1(만세력)·PHASE 2(구조 분석)가 확정한 값만 받아서
 *   · 한 줄 별명과 핵심 요약
 *   · 타고난 성격과 기운의 균형
 *   · 일·공부·돈 쓰는 스타일
 *   · 사람을 대하는 스타일과 조심할 습관
 * 을 '초등학생도 바로 알아듣는 말'로 다시 쓴다.
 *
 * 원칙
 *   · 모든 문장은 실제 계산값(일간·월지·신강신약·오행 세력·십성 세력·격국·관계)의
 *     조합으로만 만든다. 점수·백분율을 새로 만들지 않는다.
 *   · 화면에 쓰는 %는 PHASE 2가 계산한 오행·십성 '세력 비중'뿐이다.
 *   · 특정 사건(결혼·이혼·질병·사망·재산)을 확정하지 않는다.
 *   · 전문 용어는 여기서 쓰지 않는다. 근거는 basis 배열에 담아 접힌 토글에 넣는다.
 *
 * 말투: 해요체(친근한 설명). 전문 해석(합니다체)은 saju-interpretation.js가 담당한다.
 */
(function (global) {
  'use strict';

  var VERSION = '1.0.0';
  var ELS = ['목', '화', '토', '금', '수'];
  var HANJA = { 목: '木', 화: '火', 토: '土', 금: '金', 수: '水' };

  function n1(v) { return Math.round((v || 0) * 10) / 10; }
  function pct(v) { return n1(v) + '%'; }
  function has(v) { return v != null && v !== '' && !isNaN(v); }
  /* 받침에 따라 '으로/로', '이/가' */
  /* 받침에 따라 '이에요/예요' */
  function jEoyo(w) {
    var str = String(w || '');
    var c = str.charCodeAt(str.length - 1);
    if (c < 0xac00 || c > 0xd7a3) return '예요';
    return ((c - 0xac00) % 28) === 0 ? '예요' : '이에요';
  }
  function jRo(w) {
    var c = String(w || '').charCodeAt(String(w || '').length - 1);
    if (c < 0xac00 || c > 0xd7a3) return '로';
    var jong = (c - 0xac00) % 28;
    return (jong === 0 || jong === 8) ? '로' : '으로';
  }
  function jEul(w) {
    var c = String(w || '').charCodeAt(String(w || '').length - 1);
    if (c < 0xac00 || c > 0xd7a3) return '을';
    return ((c - 0xac00) % 28) ? '을' : '를';
  }

  /* ---------- 낱말 사전 ---------- */
  var STEM = {
    갑: {
      name: '큰 나무', adj: '곧게 뻗은',
      core: '한번 방향을 정하면 위로 쭉 뻗어요. 앞에서 이끄는 게 자연스러워요.',
      flip: '다만 방향이 한 번 틀어지면 “그래도 간다”로 밀어붙여요.',
      tip: '3개월에 한 번, 지금 가는 방향이 맞는지 10분만 돌아보세요.'
    },
    을: {
      name: '덩굴', adj: '유연한',
      core: '뿌리내린 자리에서 환경에 맞춰 뻗어 나가요. 눈치가 빠르고 적응이 좋아요.',
      flip: '다만 기댈 곳이 없으면 방향을 잃기 쉬워요.',
      tip: '큰 결정 전에 “지금 맞추는 중인지, 미루는 중인지” 한 줄로 적어 보세요.'
    },
    병: {
      name: '태양', adj: '환한',
      core: '먼저 말하고 먼저 다가가는 편이에요. 분위기를 밝히는 재주가 있어요.',
      flip: '다만 한 가지를 깊게 끝내기보다 여러 개에 손이 가요.',
      tip: '말로 낸 일을 하나씩 지우는 목록을 만들어 보세요.'
    },
    정: {
      name: '촛불', adj: '은은한',
      core: '관심 있는 것에는 아주 깊게 몰입해요. 좋아하는지 아닌지가 성과를 갈라요.',
      flip: '다만 관심 밖의 일에는 손이 잘 안 가요.',
      tip: '몰입할 시간과 양을 미리 정해 두면 지치지 않아요.'
    },
    무: {
      name: '큰 산', adj: '묵직한',
      core: '쉽게 흔들리지 않고 자리를 지켜요. 그래서 사람들이 기대를 걸어요.',
      flip: '다만 바꿔야 할 때도 버티는 쪽으로 가요.',
      tip: '“버틸 일”과 “바꿀 일”을 종이에 나눠 적어 보세요.'
    },
    기: {
      name: '기름진 밭', adj: '포근한',
      core: '사람과 자원을 잘 챙기고 조율해요. 주변을 편하게 만드는 힘이 있어요.',
      flip: '다만 내 몫을 뒤로 미루다 지쳐요.',
      tip: '챙기는 목록에 “내 몫” 한 칸을 꼭 넣으세요.'
    },
    경: {
      name: '도끼', adj: '단호한',
      core: '문제를 정면으로 다루고 빠르게 정리해요. 결단이 빨라요.',
      flip: '다만 속도가 사람을 앞지르면 관계에 금이 가요.',
      tip: '결론을 말하기 전에 상대 속도를 한 박자 확인하세요.'
    },
    신: {
      name: '보석', adj: '차분한',
      core: '작은 차이를 잘 알아채고, 대충 넘기는 걸 싫어해요. 손끝이 정교해요.',
      flip: '다만 기준이 높아서 나와 남에게 모두 엄격해져요.',
      tip: '“충분히 좋은 수준”을 미리 정해 두고 거기서 멈춰 보세요.'
    },
    임: {
      name: '바다', adj: '넓은',
      core: '큰 그림을 보고 흐름을 타요. 웬만한 일에 놀라지 않아요.',
      flip: '다만 범위가 넓어 마무리가 흐려져요.',
      tip: '큰일마다 “끝나는 지점”을 날짜로 정하세요.'
    },
    계: {
      name: '샘물', adj: '조용한',
      core: '분위기와 맥락을 먼저 읽고 움직여요. 말보다 관찰이 앞서요.',
      flip: '다만 생각이 안에서만 돌면 표현이 늦어요.',
      tip: '느낀 것을 하루 한 줄이라도 밖으로 꺼내 보세요.'
    }
  };

  var GROUP = {
    비겁: {
      nick: '내 뜻을 세우는 독립파', tag: '독립',
      think: '내 판단이 먼저예요. 남이 뭐라든 “내가 맞다” 싶으면 밀고 나가요.',
      thinkTip: '결정을 내리기 전에 반대 의견을 일부러 한 번 들어 보세요.',
      work: '혼자 결정하고 혼자 책임지는 일에서 힘이 나요. 역할이 겹치는 팀에서는 답답해져요.',
      money: '내 돈은 내가 관리해야 직성이 풀려요. 대신 같이 쓰는 돈에서는 손해를 보기 쉬워요.',
      rel: '좋아하는 사람에게는 끝까지 가고, 아닌 사람에게는 선을 그어요. 호불호가 분명해요.',
      caution: '내 기준을 앞세우다 보면 “또 네 얘기만 한다”는 소리를 들어요.',
      tip: '오늘 한 번, “네 말이 맞는 것 같아”를 먼저 말해 보세요.'
    },
    인성: {
      nick: '배우고 정리하는 탐구파', tag: '정리',
      think: '뭘 하든 먼저 찾아보고 정리한 다음 움직여요. 그래서 실수는 적은데 시작이 느려요.',
      thinkTip: '조사에 쓸 시간을 먼저 정하고, 시간이 되면 일단 시작하세요.',
      work: '자료를 모으고 구조를 잡는 일에서 강해요. 기획서·정리·검토가 손에 붙어요.',
      money: '안전한 쪽을 좋아해요. 손해 보기 싫어서 새 투자보다 익숙한 곳에 돈을 둬요.',
      rel: '먼저 다가가기보다 상대를 관찰해요. 한 번 마음을 열면 오래가요.',
      caution: '준비만 하다가 “이제 하려던 참이었어”로 끝나는 일이 생겨요.',
      tip: '오늘 할 일 하나는 준비 없이 10분만 시작해 보세요.'
    },
    식상: {
      nick: '만들고 표현하는 창작파', tag: '표현',
      think: '떠오르면 바로 말하고 바로 만들어요. 머릿속이 밖으로 잘 나와요.',
      thinkTip: '내보내기 전에 한 줄 요약을 먼저 적어 두세요.',
      work: '만들고 알리는 일에서 강해요. 기획·글·영상·설명이 손에 붙어요.',
      money: '내가 만든 결과물로 돈을 버는 쪽이 잘 맞아요. 아이디어가 곧 수입이에요.',
      rel: '감정을 말로 잘 표현해요. 좋으면 좋다, 싫으면 싫다가 금방 드러나요.',
      caution: '벌여 놓고 마무리를 못 해서 “일만 많아 보이는” 사람이 되기 쉬워요.',
      tip: '말로 낸 일 하나를 오늘 안에 끝내 보세요.'
    },
    재성: {
      nick: '계산이 빠른 실속파', tag: '실속',
      think: '“이게 남는 일인가”를 먼저 따져요. 쓸데없는 데 시간을 안 써요.',
      thinkTip: '판단 기준에 “사람 마음” 한 줄을 넣어 두세요.',
      work: '숫자와 결과가 보이는 일에서 강해요. 영업·관리·기획 모두 숫자로 말해요.',
      money: '돈의 흐름을 잘 봐요. 버는 것보다 “새는 곳”을 잘 찾아요.',
      rel: '관계에서도 실속을 봐요. 말보다 행동으로 챙겨 주는 편이에요.',
      caution: '계산이 앞서면 “사람을 비용으로 본다”는 인상을 줄 수 있어요.',
      tip: '오늘 한 사람에게 계산 없이 커피 한 잔을 사 보세요.'
    },
    관성: {
      nick: '책임을 지는 원칙파', tag: '원칙',
      think: '기준과 순서를 먼저 세워요. 규칙이 있으면 오히려 편해요.',
      thinkTip: '규칙을 하나 정할 때 예외도 하나 같이 정하세요.',
      work: '역할과 책임이 분명한 일에서 강해요. 맡은 일은 끝까지 해내요.',
      money: '계획대로 쓰는 편이에요. 정해진 지출은 잘 지키지만 예외 지출에 약해요.',
      rel: '약속을 중요하게 생각해요. 어기는 사람에게는 마음이 닫혀요.',
      caution: '규칙에 너무 매이면 “융통성 없다”는 말을 들어요.',
      tip: '오늘 하나는 계획을 조금 어겨도 넘어가 보세요.'
    }
  };

  var WEAK = {
    비겁: '내 주장을 세우는 힘이 얇아서, 남의 속도에 끌려가요.',
    인성: '배운 걸 오래 붙잡지 못하고, 확인 없이 뛰어들어요.',
    식상: '하고 싶은 말을 못 해서 오해를 사요.',
    재성: '정산·관리에서 새요. 돈이 어디로 갔는지 모를 때가 있어요.',
    관성: '규칙·서열에 맞추는 게 힘들어서, 조직 생활에서 마찰이 생겨요.'
  };

  var EL = {
    목: { noun: '나무', trait: '새로 시작하고 키우는 힘', scene: '새 프로젝트를 벌이고 오래 키우는 일', env: '사람이 자라고 배우는 곳', lack: '새로운 걸 시작하는 힘' },
    화: { noun: '불', trait: '드러내고 열기를 내는 힘', scene: '발표하고 분위기를 띄우는 일', env: '사람을 만나 반응이 바로 오는 곳', lack: '먼저 나서서 분위기를 띄우는 힘' },
    토: { noun: '흙', trait: '붙잡고 쌓아 두는 힘', scene: '맡은 일을 끝까지 붙잡고 정리하는 일', env: '절차가 안정적이고 성과가 쌓이는 곳', lack: '버티고 쌓아 두는 힘' },
    금: { noun: '쇠', trait: '정확하게 잘라내는 힘', scene: '기준을 세우고 정확하게 판단하는 일', env: '기준이 분명하고 결과가 숫자로 보이는 곳', lack: '칼같이 정리하고 결단하는 힘' },
    수: { noun: '물', trait: '흐르고 받아들이는 힘', scene: '정보를 읽고 유연하게 흘러가는 일', env: '변화가 많고 움직일 여지가 큰 곳', lack: '유연하게 받아들이고 흐르는 힘' }
  };

  var STRENGTH = {
    태왕: { short: '아주 센 편', line: '내 힘이 넘쳐요. 밀고 나가는 힘은 최고인데 브레이크가 약해서 멈출 때를 놓치기 쉬워요.', tip: '시작 전에 “언제 그만둘지”를 먼저 정해 두세요.' },
    신강: { short: '조금 센 편', line: '내 힘이 넉넉한 편이에요. 웬만한 압박에는 잘 안 흔들려요.', tip: '도움을 청하는 걸 “지는 것”으로 생각하지 마세요.' },
    중화: { short: '딱 중간', line: '기운이 한쪽으로 치우치지 않아서 균형이 좋아요. 세게 밀지 않아도 제자리를 찾아요.', tip: '결정을 미룰 때는 “내일 이 시간까지”라고 기한을 정하세요.' },
    신약: { short: '조금 약한 편', line: '혼자 다 짊어지면 금방 지쳐요. 대신 주변 힘을 잘 빌리면 오래 가요.', tip: '큰일은 혼자 시작하지 말고 한 사람과 같이 시작하세요.' },
    태약: { short: '많이 약한 편', line: '기운이 얇아서 무리하면 바로 티가 나요. 대신 눈치가 빠르고 섬세해요.', tip: '하루에 큰일은 하나만 하세요.' }
  };

  var GYEOK = {
    편재: '돈과 기회를 보는 눈이 있는 유형이에요. “이 일이 얼마짜리인가”를 감으로 빨리 알아채요. 대신 벌인 일을 다 챙기느라 바빠지기 쉬워요.',
    정재: '차곡차곡 쌓는 유형이에요. 정해진 수입을 안정적으로 관리하는 데 강해요.',
    식신: '꾸준히 만들어 내는 유형이에요. 오래 가고 편안한 걸 잘 만들어요.',
    상관: '재능이 밖으로 튀는 유형이에요. 말과 재주가 좋은데, 윗사람과 부딪히기 쉬워요.',
    정관: '규칙과 책임을 지키는 유형이에요. 조직에서 신뢰를 받아요.',
    편관: '압박을 이겨내는 유형이에요. 어려운 일을 맡으면 오히려 힘이 나요.',
    정인: '배우고 정리하는 유형이에요. 기반을 탄탄하게 다져요.',
    편인: '새로운 걸 파고드는 유형이에요. 관심이 옮겨 다녀요.',
    건록: '스스로 해내는 유형이에요. 남에게 기대지 않고 내 힘으로 세워요.',
    양인: '밀어붙이는 힘이 센 유형이에요. 무시당하면 크게 반응해요.'
  };

  var EL_WORK_EASY = {
    목: '기획·교육·출판·설계처럼 자라남을 다루는 일',
    화: '마케팅·콘텐츠·예술·영업처럼 드러내는 일',
    토: '운영·관리·부동산·행정처럼 기반을 지키는 일',
    금: '재무·법·기술·품질처럼 정확함이 필요한 일',
    수: '연구·상담·유통·데이터처럼 흐름을 다루는 일'
  };
  var EL_MONEY_EASY = {
    목: '기획·교육·콘텐츠처럼 시간을 들여 키우는 쪽',
    화: '노출·영업·콘텐츠처럼 주목을 받아 판을 바꾸는 쪽',
    토: '운영·정리·누적처럼 쌓아 두는 쪽',
    금: '기술·자격·정산처럼 정확도로 값을 매기는 쪽',
    수: '중개·유통·정보·연구처럼 흐름을 타는 쪽'
  };
  var EL_PERSON_EASY = {
    목: '자기 방향이 뚜렷한 사람', 화: '밝게 표현하는 사람', 토: '약속을 잘 지키는 사람',
    금: '기준이 분명한 사람', 수: '말이 통하는 사람'
  };
  var EL_VALUE_EASY = {
    목: '함께 자라는 방향', 화: '함께 뜨거운 순간', 토: '흔들리지 않는 생활',
    금: '서로의 기준을 존중하는 태도', 수: '말이 통하는 이해'
  };
  var GROUP_VALUE_EASY = {
    재성: '생활의 실속 — 돈·시간·역할 분담',
    관성: '약속과 책임 — 말보다 지키는 태도',
    인성: '말이 통하고 감싸 주는 것',
    식상: '대화와 재미 — 함께 웃고 떠드는 것',
    비겁: '서로 간섭하지 않는 자유'
  };
  var HIT_KIND = { 충: '부딪히는', 형: '답답하게 만드는', 파: '어긋나는', 해: '서운하게 만드는' };
  var GOD_EASY = {
    비견: '내 힘으로 밀어붙이는 기운', 겁재: '경쟁하고 몫을 나누는 기운',
    식신: '꾸준히 만들어 내는 기운', 상관: '재능을 밖으로 드러내는 기운',
    편재: '기회를 넓히는 기운', 정재: '알뜰하게 관리하는 기운',
    편관: '압박을 견디는 기운', 정관: '책임과 자리를 지키는 기운',
    편인: '새로운 걸 파고드는 기운', 정인: '배우고 채우는 기운'
  };

  function godEasy(g) { return GOD_EASY[g] || g || ''; }
  function groupEasy(g) { return (GROUP[g] && GROUP[g].tag) || g || ''; }
  function strengthShort(label) {
    var k = { 태왕: '아주 센 편', 신강: '조금 센 편', 중화: '딱 중간', 신약: '조금 약한 편', 태약: '많이 약한 편' };
    return k[label] || label;
  }
  function hitKind(list) {
    if (!list || !list.length) return '';
    return HIT_KIND[list[0].type] || '걸리는';
  }
  function secondGroup(f) {
    var arr = [['비겁', f.g.bi], ['인성', f.g.in], ['식상', f.g.sik], ['재성', f.g.jae], ['관성', f.g.gwan]]
      .sort(function (x, y) { return y[1] - x[1]; });
    return { key: arr[1][0], ratio: arr[1][1], gap: arr[0][1] - arr[1][1] };
  }

  /* ---------- 한 줄 별명 · 핵심 요약 ---------- */
  function nicknameOf(f) {
    var stem = STEM[f.dayKo] || STEM['신'];
    var top = GROUP[f.topGroup] || GROUP['인성'];
    var sec = secondGroup(f);
    var nick = '겉은 ' + stem.adj + ' ' + stem.name + ', 속은 ' + top.nick;
    if (sec.gap <= 5 && sec.key !== f.topGroup) nick += '이자 ' + ((GROUP[sec.key] || {}).tag || '') + '형';
    return nick;
  }

  function oneLinerOf(f) {
    var stem = STEM[f.dayKo] || STEM['신'];
    var st = STRENGTH[f.strengthKey] || STRENGTH['중화'];
    var top = GROUP[f.topGroup] || GROUP['인성'];
    return '겉은 ' + stem.adj + ' ' + stem.name + ', 안으로는 ' + top.tag + ' 쪽이 잘 맞아요. 힘은 ' + st.short + '이에요.';
  }

  function tagsOf(f) {
    var stem = STEM[f.dayKo] || STEM['신'];
    var top = GROUP[f.topGroup] || GROUP['인성'];
    var stTag = { 태왕: '추진력', 신강: '추진력', 중화: '균형', 신약: '섬세함', 태약: '섬세함' }[f.strengthKey] || '균형';
    return [stem.adj.replace('한', '함').replace('은', '음'), top.tag, (EL[f.dominant] || {}).noun || '', stTag];
  }

  /* ---------- 통합 성질 분석 ---------- */
  function build(f) {
    if (!f || !f.g) return null;
    var stem = STEM[f.dayKo] || STEM['신'];
    var st = STRENGTH[f.strengthKey] || STRENGTH['중화'];
    var top = GROUP[f.topGroup] || GROUP['인성'];
    var low = GROUP[f.lowGroup] || GROUP['관성'];
    var dom = EL[f.dominant] || EL['토'];
    var weak = EL[f.weakest] || EL['화'];
    var sec = secondGroup(f);
    var gyeokKey = String(f.gyeok || '').slice(0, 2);
    var gyeokEasy = GYEOK[gyeokKey] || '한 가지로 딱 잘라 말하기 어려운, 경계에 있는 유형이에요. 상황에 따라 다른 모습이 나와요.';

    var basePoints = [
      { k: '나의 바탕', t: stem.core + ' ' + stem.flip },
      {
        k: '힘의 균형',
        /* v1.8: 긴 괄호·점수 설명은 본문에서 걷어내고 블록의 「명리 용어·근거 보기」로 내린다. */
        t: st.line
      },
      {
        k: '제일 센 기운',
        t: dom.trait + '이 ' + pct(f.el[f.dominant]) + '로 제일 세요. ' + dom.scene + '에서 특히 강해요.'
      },
      {
        k: '제일 약한 기운',
        t: weak.trait + '은 ' + pct(f.el[f.weakest]) + '로 제일 약해요. ' + weak.lack +
          '은 혼자 억지로 만들기보다 사람이나 도구로 채우는 편이 편해요.'
      }
    ];
    if (f.missing && f.missing.length) {
      basePoints.push({
        k: '아예 없는 기운',
        t: f.missing.map(function (e) { return (EL[e] || {}).noun || e; }).join('·') +
          ' 기운이 글자에 하나도 없어요. 이건 약점이라기보다 “그 방식은 원래 안 쓴다”는 뜻이에요.'
      });
    }

    var studyLine;
    if (f.g.in >= 22) studyLine = '공부는 “이해하고 정리”할 때 잘 붙어요. 노트로 구조를 그려 두면 오래 기억해요.';
    else if (f.g.sik >= 22) studyLine = '직접 만들어 보거나 남에게 설명할 때 실력이 늘어요. 읽기만 하면 잘 안 남아요.';
    else if (f.g.jae >= 22) studyLine = '목표와 보상이 보여야 움직여요. “이걸 배우면 뭐가 되나”가 분명할 때 집중해요.';
    else if (f.g.gwan >= 22) studyLine = '계획표를 세우면 강해요. 시험·자격처럼 기준이 분명한 공부에 잘 맞아요.';
    else studyLine = '짧게 여러 번 반복하는 쪽이 효율적이에요. 한 번에 오래 앉아 있으면 집중이 빨리 끊겨요.';

    var jung = f.counts['정재'], pyeon = f.counts['편재'];
    var moneyLine;
    if (pyeon > jung) moneyLine = '돈은 들어오고 나가는 폭이 커요. 크게 벌고 크게 쓰는 편이라 통장을 나눠 두는 게 좋아요.';
    else if (jung > pyeon) moneyLine = '돈은 “새는 데를 막는” 쪽에 강해요. 큰돈보다 새는 돈을 먼저 찾는 편이에요.';
    else moneyLine = '모으는 쪽과 쓰는 쪽이 반반이에요. 정해진 저축을 먼저 빼 두면 나머지는 편하게 써도 돼요.';
    moneyLine += ' 돈을 다루는 힘은 ' + pct(f.g.jae) + '예요.';

    var workPoints = [
      { k: '일하는 순서', t: top.work },
      { k: '타고난 성격 유형', t: gyeokEasy },
      { k: '공부 스타일', t: studyLine },
      { k: '돈 쓰는 스타일', t: moneyLine }
    ];

    var talkLine;
    if (f.g.sik >= f.g.in + 10) talkLine = '느끼면 바로 말해요. 돌려 말하는 걸 답답해해요.';
    else if (f.g.in >= f.g.sik + 10) talkLine = '말하기 전에 머릿속에서 정리해요. 그래서 답이 늦고, 상대는 “고민 중인가?” 싶어 해요.';
    else talkLine = '상황에 따라 바로 말했다가 곧바로 정정해요. 속마음이 자주 바뀌는 편이에요.';

    var closeLine = f.dayHits && f.dayHits.length
      ? '멀 때는 좋은데 가까워질수록 서운함이 쌓여요. ' + hitKind(f.dayHits) + ' 관계가 내 자리에 걸려 있어요.'
      : '가까운 사이에서 크게 흔들리는 지점은 적어요. 대신 서운함을 말로 안 해서 쌓일 수 있어요.';

    var stressLine;
    if ((f.monthHits && f.monthHits.length) || (f.dayHits && f.dayHits.length)) {
      stressLine = '압박이 오면 생활 리듬부터 흐트러져요. 잠이나 밥이 먼저 무너져요.';
    } else {
      stressLine = '스트레스가 와도 생활 리듬은 잘 지켜요. 대신 속으로 오래 곱씹어요.';
    }
    if (f.g.gwan >= 22) stressLine += ' 책임이 몰리면 몸이 먼저 굳어요.';

    var peoplePoints = [
      { k: '말하는 방식', t: talkLine },
      { k: '가까운 사이', t: closeLine },
      { k: '조심할 버릇', t: top.caution },
      { k: '약한 부분', t: WEAK[f.lowGroup] || low.caution },
      { k: '힘들 때 나오는 모습', t: stressLine }
    ];

    var basisBase = [
      '태어난 날의 기운 ' + f.dayHanja + ' ' + f.dayKo + '(' + f.dayEl + ' · ' + f.yy + ')',
      '태어난 달 ' + f.monthKo + '월(' + f.monthHanja + '월) · ' + f.seasonLabel,
      '힘의 세기 ' + f.strengthLabel + ' ' + f.tradScore + '/100 · 요즘 방식 ' + f.modernLabel + ' ' + pct(f.modernRatio),
      '오행 세력 ' + ELS.map(function (e) { return HANJA[e] + ' ' + pct(f.el[e]); }).join(' / ')
    ];
    if (!f.agree) {
      basisBase.push('힘의 균형 해설 — 옛 계산은 ' + strengthShort(f.strengthLabel) + ' ' + f.tradScore + '/100, 요즘 계산은 ' +
        strengthShort(f.modernLabel) + ' ' + pct(f.modernRatio) + '로 갈립니다. 두 방식의 중간인 “평균 근처”로 보면 잘 맞습니다.');
    }
    var basisWork = [
      '가장 두터운 성질 ' + f.topGroup + ' ' + pct(f.topGroupRatio) + ' · 다음 ' + sec.key + ' ' + pct(sec.ratio),
      '성격 유형 ' + f.gyeok + ' (' + f.gyeokStrength + ')',
      '정재 ' + jung + '개 · 편재 ' + pyeon + '개 · 돈 다루는 힘 ' + pct(f.g.jae)
    ];
    var basisPeople = [
      '표현하는 힘 ' + pct(f.g.sik) + ' · 배우고 정리하는 힘 ' + pct(f.g.in),
      '내 자리(일지) ' + f.dayBranchKo + (f.dayBranchGod ? ' · ' + f.dayBranchGod : ''),
      '가장 얇은 성질 ' + f.lowGroup + ' ' + pct(f.lowGroupRatio)
    ];

    return {
      version: VERSION,
      nickname: nicknameOf(f),
      oneLiner: oneLinerOf(f),
      tags: tagsOf(f),
      blocks: [
        {
          key: 'base', title: '타고난 성격과 기운의 균형',
          lead: '타고난 힘은 ' + st.short + '이고, 제일 센 기운은 ' + dom.noun + jEoyo(dom.noun) + '.',
          points: basePoints,
          elements: ELS.map(function (e) {
            return { element: e, hanja: HANJA[e], ratio: n1(f.el[e]), plain: (EL[e] || {}).trait || '' };
          }),
          tip: st.tip,
          basis: basisBase
        },
        {
          key: 'work', title: '일·공부·돈 쓰는 스타일',
          lead: '일할 때는 “' + top.tag + '” 쪽이 제일 편해요. ' + top.think,
          points: workPoints,
          tip: studyLine.indexOf('정리') >= 0 ? '오늘은 배운 것 하나를 세 줄로 정리해 보세요.' : '오늘 할 일 하나만 “끝까지” 해 보세요. 그게 제일 큰 자신감이 돼요.',
          basis: basisWork
        },
        {
          key: 'people', title: '사람을 대하는 스타일과 조심할 버릇',
          lead: '사람 사이에서는 ' + top.rel,
          points: peoplePoints,
          tip: top.tip,
          basis: basisPeople
        }
      ],
      caution: top.caution + ' ' + (WEAK[f.lowGroup] || ''),
      basis: basisBase.concat(basisWork, basisPeople)
    };
  }

  /* ---------- 브리핑 말풍선 ---------- */
  function briefing(f, level) {
    var stem = STEM[f.dayKo] || STEM['신'];
    var st = STRENGTH[f.strengthKey] || STRENGTH['중화'];
    var top = GROUP[f.topGroup] || GROUP['인성'];
    var hook = {
      0: ' 이 결을 알면 훨씬 편하게 갈 수 있어요.',
      3: ' 좋은 점과 아쉬운 점이 같은 뿌리에서 나와요.',
      5: ' 그래서 같은 실수가 반복되기 쉬워요.',
      8: ' 이건 변명할 수 없는 구조예요.',
      10: ' 포장하지 않을게요. 이게 이 사주의 바닥이에요.'
    }[level] || '';
    var core = stem.adj + ' ' + stem.name + ' · ' + st.short + ' · ' + top.tag + ' 쪽으로 풀리는 사주';
    return {
      line: '“' + nicknameOf(f) + '” — 힘은 ' + st.short + '이고, ' + top.tag + ' 쪽이 제일 잘 맞아요.' + hook,
      core: core,
      pose: 'analyze'
    };
  }

  /* ---------- 영역별 쉬운 항목 ---------- */
  function itemText(cat, it, f) {
    var label = it && it.label ? it.label : '';
    var fn = (ITEMS[cat] || {})[label];
    if (fn) {
      try {
        var out = fn(f, it) || {};
        return {
          label: out.label || label,
          line: out.line || it.modern,
          tip: tipOf(cat, label, f, out.tip || it.action)
        };
      } catch (e) { /* 아래 폴백 */ }
    }
    return { label: label, line: it && it.modern ? it.modern : '', tip: tipOf(cat, label, f, it && it.action ? it.action : '') };
  }

  /* v2.3 — 「오늘 해볼 것」을 사람마다 다르게. 개인화 문장이 없으면 기존 문장을 쓴다.
   * v2.6 — 40항목 중 핵심 영역에는 구체적 생활 장면·시간대 한 문장을 덧붙인다(sceneTip).
   * v2.7 — 나머지 25항목에도 항목 주제별 생활 장면 한 문장을 덧붙인다(SajuV27.sceneTip). */
  function tipOf(cat, label, f, base) {
    var out = base;
    var V = global.NOAH && global.NOAH.SajuV23;
    if (V && V.tipFor) {
      try { out = V.tipFor(cat, label, f, base) || base; } catch (e) { out = base; }
    }
    var V26 = global.NOAH && global.NOAH.SajuV26;
    if (V26 && V26.sceneTip) {
      try {
        var withScene = V26.sceneTip(cat, label, f, out);
        if (withScene) out = withScene;
      } catch (e) { /* 장면 문장을 못 붙이면 기본 조언 유지 */ }
    }
    /* v2.7 — 핵심 15항목 밖의 나머지 25항목에도 항목 주제별 생활 장면 한 문장을 덧붙인다. */
    var V27 = global.NOAH && global.NOAH.SajuV27;
    if (V27 && V27.sceneTip) {
      try {
        var withScene27 = V27.sceneTip(cat, label, f, out);
        if (withScene27) out = withScene27;
      } catch (e) { /* 장면 문장을 못 붙이면 기본 조언 유지 */ }
    }
    return out;
  }

  function categoryIntroFor(cat, f) {
    var stem = STEM[f.dayKo] || STEM['신'];
    var top = GROUP[f.topGroup] || GROUP['인성'];
    var V = global.NOAH && global.NOAH.SajuV23;
    if (V && V.categoryIntro) {
      try {
        var v = V.categoryIntro(cat, f);
        if (v) return v;
      } catch (e) { /* 기본 문구로 */ }
    }
    return {
      personality: '태어난 날의 기운(' + stem.name + ')과 제일 센 성질(' + top.tag + ')부터 볼게요. 성격은 바꾸기 어렵지만, 어디서 힘이 새는지는 알 수 있어요.',
      strengths: '잘하는 것과 약한 것은 같은 뿌리에서 나와요. 뭘 살리고 뭘 막을지가 이 장의 목적이에요.',
      love: '가까운 사이에서 어떻게 다가가고 어디서 부딪히는지를 봐요. 누가 맞는지보다 어떻게 부딪히는지가 중요해요.',
      relation: '사람 사이의 거리는 타고난 성질에 그대로 드러나요. 가까운 사이일수록 더 또렷해져요.',
      wealth: '돈은 “얼마 버나”보다 “어떻게 다루나”예요. 버는 힘과 지키는 힘을 나눠서 볼게요.',
      career: '일할 때 어디서 힘이 나고 어떤 환경이 편한지를 봐요. 회사와 혼자는 우열이 아니라 재량의 문제예요.'
    }[cat] || '';
  }

  var ITEMS = {
    personality: {
      '타고난 성향': function (f) {
        var stem = STEM[f.dayKo] || STEM['신'];
        var st = STRENGTH[f.strengthKey] || STRENGTH['중화'];
        return { label: '타고난 성격', line: stem.core + ' ' + st.line, tip: stem.tip };
      },
      '사고방식': function (f) {
        var top = GROUP[f.topGroup] || GROUP['인성'];
        return { label: '생각하는 방식', line: top.think, tip: top.thinkTip };
      },
      '판단력': function (f) {
        var line = f.g.gwan >= 18
          ? '기준이 분명해서 결정이 빨라요. 맞다 싶으면 밀고, 아니면 바로 접어요.'
          : f.g.in >= 22
            ? '결정 전에 이것저것 따져 봐요. 실수는 적지만 “빨리 정해 달라”는 말을 자주 들어요.'
            : '정해진 기준이 없으면 오래 고민해요. 대신 한번 정하면 잘 안 바꿔요.';
        if (f.dayHits && f.dayHits.length) line += ' 가까운 사람과의 일에서는 결정이 흔들리기 쉬워요.';
        return { label: '결정이 빠른 사람인가', line: line, tip: '큰 결정은 하루 재우고 다시 보세요. 마음이 바뀌면 그게 진짜 답이에요.' };
      },
      '창의성': function (f) {
        var line = f.g.sik >= 22
          ? '아이디어가 잘 떠올라요. 말하다 보면 정리가 돼요.'
          : f.g.sik >= 12
            ? '필요할 때 아이디어를 꺼내는 편이에요. 평소엔 조용해요.'
            : '새로 만드는 것보다 잘 다듬는 쪽에 강해요.';
        if (f.g.in >= 25) line += ' 다만 떠오른 걸 검증하다가 지칠 수 있어요.';
        return { label: '아이디어가 잘 떠오르나', line: line, tip: '아이디어는 하나만 남기고 나머지는 “보류 목록”에 넣으세요.' };
      },
      '실행력': function (f) {
        var ex = f.g.bi + f.g.sik;
        var line = ex >= 40
          ? '시작도 빠르고 끝내는 힘도 있어요. 맡기면 알아서 해내는 편이에요.'
          : ex >= 25
            ? '시작은 빠른데 마무리가 느려요. 중간에 다른 일이 끼어들면 그것부터 해요.'
            : '계획은 잘 세우는데 첫걸음이 늦어요. 머릿속에서 이미 다 해 봤기 때문이에요.';
        return {
          label: '시작하고 끝내는 힘', line: line,
          tip: f.noRoot ? '큰일은 동료 한 명과 같이 시작하세요. 중간에 힘이 빠지는 걸 막아 줘요.' : '“첫 10분에 할 일” 하나만 정하고 시작하세요.'
        };
      },
      '독립성': function (f) {
        return {
          label: '혼자 하는 게 편한가, 같이 하는 게 편한가',
          line: f.g.bi >= f.g.gwan
            ? '혼자 정하는 게 편해요. 지시받으면 오히려 의욕이 떨어져요.'
            : '틀이 정해져 있을 때 오히려 성과가 나요. 혼자 다 하면 불안해요.',
          tip: '재량이 필요한 일과 규칙이 필요한 일을 나눠서 배치하세요.'
        };
      },
      '자존심': function (f) {
        return {
          label: '자존심이 센가',
          line: f.g.bi >= 22
            ? '무시당했다고 느끼면 바로 반응해요. 그만큼 나를 지키는 힘도 세요.'
            : '무시당해도 바로 티를 안 내요. 대신 속에 오래 남겨요.',
          tip: '기분이 상한 날은 그날 말하지 말고 하루 뒤에 말하세요.'
        };
      },
      '인정 욕구': function (f) {
        return {
          label: '칭찬에 강한가',
          line: (f.g.gwan + f.g.sik) >= 30
            ? '칭찬받으면 확 달려요. 반대로 아무 반응이 없으면 흥미가 뚝 떨어져요.'
            : '인정받고 싶은 마음은 있지만, 앞에 내세우지는 않아요.',
          tip: '칭찬받고 싶은 대상을 한 명으로 좁히면 마음이 덜 쓰려요.'
        };
      },
      '감정 표현': function (f) {
        var line = f.g.sik >= 18
          ? '좋고 싫은 게 얼굴에 다 나와요. 말로도 잘 표현해요.'
          : '감정을 안에서 정리해요. 그래서 “속을 모르겠다”는 말을 들어요.';
        if (f.el['토'] >= 28) line += ' 웃으면서도 중요한 서운함은 눌러 두는 편이에요.';
        return { label: '속마음을 말로 꺼내나', line: line, tip: '하루 한 번, 지금 기분을 한 단어로 적어 보세요.' };
      },
      '스트레스 반응': function (f) {
        var hit = (f.monthHits || []).concat(f.dayHits || []).length;
        var line = hit
          ? '압박이 오면 생활 리듬부터 흐트러져요. 잠이나 밥이 먼저 무너져요.'
          : '스트레스가 와도 생활 리듬은 잘 지켜요. 대신 속으로 오래 곱씹어요.';
        if (f.g.gwan >= 22) line += ' 책임이 몰리면 몸이 먼저 굳어요.';
        return { label: '스트레스 받으면 어떻게 되는가', line: line, tip: '잠·밥·이동 중에 하나만 먼저 다시 맞추면 회복이 빨라요.' };
      }
    },

    strengths: {
      '핵심 강점': function (f) {
        var top = GROUP[f.topGroup] || GROUP['인성'];
        return {
          label: '제일 잘하는 것',
          line: '제일 잘하는 건 ' + top.tag + ' 쪽이에요. ' + top.work,
          tip: '잘하는 일을 세 가지로 좁혀서, 그중 하나만 더 파 보세요.'
        };
      },
      '핵심 약점': function (f) {
        return {
          label: '제일 약한 것',
          line: (WEAK[f.lowGroup] || '') + (f.breaks && f.breaks.length ? ' 구조적으로 삐끗하는 지점도 하나 있어요.' : ''),
          tip: '약한 부분은 의지로 고치기보다 체크리스트로 막는 게 빨라요.'
        };
      },
      '자기모순 가능성': function (f) {
        var modShort = strengthShort(f.modernLabel);
        var line = !f.agree
          ? '옛 계산으로는 힘이 ' + strengthShort(f.strengthLabel) + ', 요즘 계산으로는 ' + modShort + jRo(modShort) + ' 갈려요. 그래서 컨디션에 따라 다른 사람 같아 보여요.'
          : (f.overlaps && f.overlaps.length)
            ? '붙잡으려는 마음과 놓으려는 마음이 같이 와요. 그래서 결정한 뒤에 자주 흔들려요.'
            : '비슷한 크기의 두 마음이 있어서, 상황에 따라 기준이 바뀌어요.';
        return { label: '스스로 갈등하는 부분', line: line, tip: '결정하고 24시간은 뒤집지 않기로 정해 두세요.' };
      },
      '반복 패턴': function (f) {
        var line = (f.monthHits && f.monthHits.length)
          ? '일이 어느 정도 잘 풀리면 중간에 한 번 끊기는 일이 반복돼요. 실력 문제가 아니라 흐름의 문제예요.'
          : f.noRoot
            ? '시작은 가볍게 하는데 중간에 힘이 빠져 방향을 바꿔요.'
            : f.g.in >= 25
              ? '준비를 오래 하다가 시작해요. 그래서 늘 “이제 하려던 참”이에요.'
              : f.g.sik >= 25
                ? '벌이는 일이 늘고 수습이 뒤로 밀려요.'
                : '비슷한 상황에서 늘 같은 방식으로 대응해요. 그게 안정이자 한계예요.';
        return { label: '같은 일이 반복되는 이유', line: line, tip: '반복되는 지점을 세 번만 적어 보세요. 두 번은 같은 이유일 거예요.' };
      },
      '실패 위험': function (f) {
        return {
          label: '삐끗하기 쉬운 지점',
          line: (f.breaks && f.breaks.length)
            ? '구조에서 확인된 걸림돌이 있어요. 그 자리에서 삐끗하면 손실이 커져요.'
            : '큰 걸림돌은 없어요. 위험은 사주가 아니라 습관에서 와요.',
          tip: '최악의 경우 손실 금액을 먼저 적어 두세요. 숫자가 보이면 대응이 빨라져요.'
        };
      },
      '개선 전략': function (f) {
        var line = '부족한 건 ' + (GROUP[f.lowGroup] || {}).tag + ' 쪽이에요. 이건 노력으로 채우기보다 사람·도구·절차로 대신하는 게 빨라요.';
        if (f.eokbuEl && EL[f.eokbuEl]) line += ' 기운으로는 ' + EL[f.eokbuEl].trait + '을 일상에 넣으면 좋아요.';
        return { label: '어떻게 고치면 되는가', line: line, tip: '한 번에 하나만 바꾸세요. 여러 개를 같이 바꾸면 뭐가 효과였는지 몰라요.' };
      }
    },

    love: {
      '연애 성향': function (f) {
        var sp = f.spouseGroup === '재성' ? f.g.jae : f.g.gwan;
        var line = sp >= 22
          ? '좋아하면 티가 나요. 챙기고 표현하는 쪽이에요.'
          : sp >= 10
            ? '관심은 있는데 먼저 고백하는 쪽은 아니에요. 상대가 다가오면 열려요.'
            : '연애보다 내 일이 먼저예요. 좋아해도 겉으로는 잘 안 보여요.';
        line += f.g.sik >= 18 ? ' 감정은 말로 표현하는 편이에요.' : ' 확신이 설 때까지 마음을 안에 둬요.';
        return { label: '연애할 때 어떤 사람인가', line: line, tip: '호감은 말로 한 번, 행동으로 한 번 — 두 번 표현하면 오해가 줄어요.' };
      },
      '이상형': function (f) {
        var spEl = f.spouseGroup === '재성' ? f.gEl.jae : f.gEl.gwan;
        var valEasy = (EL_VALUE_EASY[spEl] || '서로의 기준을 존중하는 태도');
        var line = '끌리는 사람은 ' + (EL_PERSON_EASY[spEl] || '자기 기준이 있는 사람') + ' 쪽이에요. ' +
          valEasy + jEul(valEasy) + ' 관계의 기준으로 봐요.';
        return { label: '어떤 사람에게 끌리는가', line: line, tip: '내가 사람을 고르는 기준 세 가지를 적어 보면 반복되는 패턴이 보여요.' };
      },
      '관계에서 중시하는 요소': function (f) {
        var arr = [['재성', f.g.jae], ['관성', f.g.gwan], ['인성', f.g.in], ['식상', f.g.sik], ['비겁', f.g.bi]]
          .sort(function (x, y) { return y[1] - x[1]; });
        return {
          label: '관계에서 제일 중요한 것',
          line: '관계에서 제일 중요한 건 ' + GROUP_VALUE_EASY[arr[0][0]] + '이에요. 이게 안 맞으면 마음이 있어도 오래 못 가요.',
          tip: '내가 양보할 수 없는 한 가지와 양보할 수 있는 두 가지를 미리 정해 두세요.'
        };
      },
      '배우자 관련 전통 해석': function (f) {
        var line = (f.dayHits && f.dayHits.length)
          ? '멀 때는 좋은데 가까워질수록 서운함이 쌓여요. 사소한 말투에 크게 반응해요.'
          : '가까운 사이에서도 크게 흔들리는 지점은 적어요. 대신 서운함을 말로 안 해서 쌓일 수 있어요.';
        if (f.dayBranchGod) line += ' 전통적으로는 배우자 자리에 “' + godEasy(f.dayBranchGod) + '”이 있어서, 상대도 그런 성향을 가졌다고 봐요.';
        return { label: '가까운 사이에서 생기는 특징', line: line, tip: '서운할 때 “왜 그랬어”보다 “나는 이렇게 느꼈어”로 말해 보세요.' };
      },
      '갈등 가능성': function (f) {
        var line = (f.dayHits && f.dayHits.length)
          ? '가까운 사이에서 말투·생활 리듬 때문에 부딪히기 쉬워요.'
          : f.g.bi >= f.g.gwan + 15
            ? '내 기준을 앞세우다 보니 “내 말만 한다”는 소리를 들어요.'
            : f.g.gwan >= f.g.bi + 15
              ? '상대 기준에 맞추다가 지쳐서 한 번에 터져요.'
              : '큰 갈등보다 생활 속도 차이에서 서운함이 생겨요.';
        return { label: '어디서 부딪히기 쉬운가', line: line, tip: '싸우면 결론보다 사실 확인부터 하세요. 감정 올라온 결론은 대부분 되돌려요.' };
      },
      '관계 개선 전략': function (f) {
        return {
          label: '싸웠을 때 푸는 방법',
          line: f.g.sik >= f.g.in
            ? '말로 풀어야 속이 시원한 편이에요. 다만 말이 빨라서 상처를 줄 수 있어요.'
            : '혼자 정리할 시간이 필요해요. 그 시간을 달라고 먼저 말하면 오해가 줄어요.',
          tip: '일주일에 한 번, 서로 기분을 묻는 10분을 정해 두세요.'
        };
      }
    },

    relation: {
      '가족 관계': function (f) {
        var line = f.g.in >= 22
          ? '가족에게 기대는 편이에요. 편한 만큼 서운함도 크게 느껴요.'
          : '일찍부터 혼자 해결하는 편이었어요. 그래서 도움을 청하는 게 어색해요.';
        if (f.yearHits && f.yearHits.length) line += ' 어린 시절 집안 분위기가 자주 바뀌었을 수 있어요.';
        return { label: '가족과의 거리', line: line, tip: '가족에게 바라는 걸 한 문장으로 적어 두면 서운함이 줄어요.' };
      },
      '친구 관계': function (f) {
        return {
          label: '친구 관계 스타일',
          line: f.g.bi >= 22
            ? '친구가 많은 편은 아니지만, 한 번 친해지면 오래가요.'
            : '친구 수보다 깊이를 봐요. 얕은 모임에서는 에너지가 빨리 빠져요.',
          tip: '에너지를 빼앗는 관계를 한 명만 정리해도 하루가 가벼워져요.'
        };
      },
      '직장 관계': function (f) {
        var line = f.g.gwan >= 18
          ? '윗사람과 규칙을 잘 따르는 편이에요. 조직에서 신뢰를 얻어요.'
          : '서열보다 실력으로 인정받으려는 편이에요. 그래서 “왜 나한테 지시하지?”가 먼저 들어요.';
        if (f.monthHits && f.monthHits.length) line += ' 일이 중간에 바뀌는 일이 잦을 수 있어요.';
        return { label: '직장에서의 처세', line: line, tip: '상사에게는 결론부터, 동료에게는 과정부터 말해 보세요.' };
      },
      '사회생활': function (f) {
        var line = (f.g.sik + f.g.jae) >= 35
          ? '말과 실무로 신뢰를 쌓아요. 보여 주는 걸 잘해요.'
          : '조용히 맡은 일을 해내며 신뢰를 쌓아요. 대신 내 공을 못 챙겨요.';
        if (f.g.gwan < 12) line += ' 규칙보다 성과로 말하는 쪽이에요.';
        return { label: '사회에서 먹히는 방식', line: line, tip: '한 사람에게 보여 줄 모습을 하나만 정하면 피로가 줄어요.' };
      },
      '의사소통 방식': function (f) {
        return {
          label: '말하는 스타일',
          line: f.g.sik >= f.g.in + 10
            ? '느끼면 바로 말해요. 돌려 말하는 걸 답답해해요.'
            : f.g.in >= f.g.sik + 10
              ? '말하기 전에 정리해요. 그래서 답이 늦고, 상대는 “고민 중인가?” 싶어 해요.'
              : '상황에 따라 바로 말했다가 정정해요.',
          tip: '중요한 대화는 글로 한 번 남겨 두세요.'
        };
      },
      '갈등 관리': function (f) {
        var line = f.g.gwan >= 18
          ? '규칙과 절차로 정리해요. 감정보다 사실을 먼저 봐요.'
          : '거리를 두고 시간을 둬요. 그런데 참은 감정은 안 사라져요.';
        if ((f.monthHits || []).concat(f.dayHits || []).length) line += ' 생활 중심이 흔들리면 갈등이 크게 번져요.';
        return { label: '갈등이 생겼을 때', line: line, tip: '사실 → 내 감정 → 부탁, 세 문장으로 나눠 말해 보세요.' };
      }
    },

    wealth: {
      '재성 구조': function (f) {
        var j = f.counts['정재'], p = f.counts['편재'];
        var line = p > j
          ? '돈이 들어오고 나가는 폭이 큰 편이에요. 한 번에 크게 벌고 크게 써요.'
          : j > p
            ? '차곡차곡 모으는 쪽이에요. 정해진 수입을 안정적으로 관리해요.'
            : '안정과 확장이 반반이에요.';
        line += ' 돈을 다루는 힘은 ' + pct(f.g.jae) + '예요.';
        return { label: '돈을 대하는 기본 성질', line: line, tip: '통장을 “쓰는 돈 / 모으는 돈” 두 개로 나누면 관리가 쉬워져요.' };
      },
      '재물 획득 성향': function (f) {
        var line = (f.g.sik >= 15 && f.g.jae >= 15)
          ? '내가 만든 결과물로 돈을 버는 쪽이 잘 맞아요. 기술·콘텐츠·서비스예요.'
          : f.g.jae >= 25
            ? '기회를 알아보는 눈이 빨라요. 다만 여러 곳에 손대면 관리가 안 돼요.'
            : (f.strengthKey === '신약' || f.strengthKey === '태약')
              ? '하고 싶은 일이 많지만 감당할 힘이 적어요. 일을 줄이는 게 곧 돈 관리예요.'
              : '큰돈보다 실력과 신뢰를 쌓아 값을 올리는 쪽이 안정적이에요.';
        return { label: '돈을 버는 방식', line: line, tip: '수입원을 세 칸으로 나눠 보고, 제일 약한 칸을 3개월 동안 채워 보세요.' };
      },
      '재물 관리 성향': function (f) {
        var j = f.counts['정재'], p = f.counts['편재'];
        return {
          label: '돈을 지키는 방식',
          line: j >= p && j > 0
            ? '정해진 수입은 잘 관리해요. 대신 지출 항목이 늘면 통제감을 잃어요.'
            : p > j
              ? '들어오고 나가는 게 커서, 통장을 안 나누면 남는 돈이 안 보여요.'
              : '관리 자체를 시스템에 맡기는 게 편해요.',
          tip: '수입·고정지출·변동지출을 각각 다른 계좌로 분리하세요.'
        };
      },
      '소비·투자 위험 행동 가설': function (f) {
        var line = (f.g.bi >= 28 && f.g.jae <= 18)
          ? '사람과 함께 쓰는 돈에서 새요. 동업·보증·공동 지출 정산이 약점이에요.'
          : ((f.strengthKey === '신약' || f.strengthKey === '태약') && f.g.jae >= 28)
            ? '투자 규모를 키울수록 감당이 안 돼요.'
            : f.g.in >= 28
              ? '안전하다고 믿는 곳에 돈이 묶여요.'
              : '위험은 성격이 아니라 상황에서 와요. 특히 ' + (f.g.bi >= 25 ? '사람과 같이 하는 결정' : '혼자 빨리 내리는 결정') + '에서 커져요.';
        return { label: '돈이 새기 쉬운 습관', line: line, tip: '큰 지출은 48시간 뒤에 다시 보세요. 손실 한도는 미리 숫자로 정하세요.' };
      },
      '수익 창출 방식': function (f) {
        return {
          label: '돈이 되는 일',
          line: '잘 맞는 방식은 ' + (EL_MONEY_EASY[f.eokbuEl] || '내가 만든 것으로 값을 받는 방식') +
            '이에요. ' + (EL_MONEY_EASY[f.dominant] || '') + '도 잘 통해요.',
          tip: '한 가지 방식을 정해 6개월만 반복해 보세요. 바꾸는 것보다 쌓는 게 남아요.'
        };
      },
      '현실적인 재무 관리 전략': function (f) {
        return {
          label: '통장 관리법',
          line: '의지는 3개월을 못 넘겨요. 자동이체로 나누는 게 제일 효과적이에요.',
          tip: '월 1회 15분, 수입·고정지출·남은 돈 세 줄만 확인하세요.'
        };
      }
    },

    career: {
      '직업적 강점': function (f) {
        var top = GROUP[f.topGroup] || GROUP['인성'];
        return {
          label: '일에서 잘하는 것',
          line: '일에서는 ' + top.tag + ' 쪽이 강해요. ' + top.work,
          tip: '강점이 나오는 업무 세 가지를 적고, 그중 하나를 다음 분기 목표로 삼으세요.'
        };
      },
      '적합한 업무 환경': function (f) {
        var dom = EL[f.dominant] || EL['토'];
        return {
          label: '어떤 환경에서 잘 맞는가',
          line: '잘 맞는 일은 ' + (EL_WORK_EASY[f.dominant] || '') + ' 쪽이에요. 환경은 ' + dom.env + '이 편해요.',
          tip: '이직을 고민하면 연봉보다 환경을 먼저 비교하세요.'
        };
      },
      '조직생활과 독립 활동': function (f) {
        var org = f.g.gwan + f.g.in, free = f.g.bi + f.g.sik;
        return {
          label: '회사가 맞나, 혼자가 맞나',
          line: org > free + 10
            ? '회사·조직이 편해요. 역할이 정해져 있으면 성과가 나요.'
            : free > org + 10
              ? '혼자 재량을 갖는 일이 편해요.'
              : '둘 다 가능해요. 역할이 분명할 때 만족도가 높아요.',
          tip: '지금 하는 일에서 재량이 몇 점인지(0~10) 적어 보세요. 3/10 이하면 한 가지를 요청해 보세요.'
        };
      },
      '사업 관련 장단점': function (f) {
        var pros = [];
        if (f.g.jae >= 18) pros.push('숫자를 보는 감각');
        if (f.g.sik >= 18) pros.push('상품을 만드는 힘');
        if (f.g.bi >= 18) pros.push('밀고 나가는 힘');
        if (f.g.gwan >= 18) pros.push('규정을 지키는 힘');
        if (!pros.length) pros.push('전문성으로 신뢰를 쌓는 방식');
        var cons = [];
        if (f.g.jae <= 10) cons.push('돈 관리');
        if (f.g.bi >= 28 && f.g.jae <= 18) cons.push('사람과 함께하는 돈');
        if (f.breaks && f.breaks.length) cons.push('구조적인 걸림돌');
        if (!cons.length) cons.push('관리 절차를 사람에게 맡기는 습관');
        return {
          label: '사업하면 유리한 점과 위험한 점',
          line: '유리한 건 ' + pros.slice(0, 2).join(', ') + '이에요. 위험한 건 ' + cons.slice(0, 2).join(', ') + '이에요.',
          tip: '동업은 지분·역할·나가는 방법을 문서로 먼저 정하세요.'
        };
      },
      '전문성 개발 방향': function (f) {
        var top = GROUP[f.topGroup] || GROUP['인성'];
        return {
          label: '실력을 키우는 방법',
          line: (f.g.in >= 22 ? '자격·학위처럼 체계적으로 배우는 쪽이 실제 성과로 이어져요.' : '긴 공부보다 짧게 배워 바로 써먹는 쪽이 빨라요.') +
            ' 잘하는 분야(' + top.tag + ')에 붙이면 빨리 자라요.',
          tip: '6개월 안에 남이 돈을 낼 만한 결과물 하나를 만들어 보세요.'
        };
      },
      '실패 가능성과 대응 전략': function (f) {
        return {
          label: '일이 꼬였을 때',
          line: f.noRoot ? '오래 준비하다 힘이 빠지는 지점을 조심하세요.' : '갑자기 무너지기보다 서서히 지치는 쪽이 위험이에요.',
          tip: '그만둘 기준을 미리 정하세요. 예: 6개월 안에 목표의 절반에 못 미치면 방향을 바꾼다.'
        };
      }
    }
  };

  /* ---------- HARD ROAST 쉬운 말 ---------- */
  var ROAST = {
    brake: function (f) {
      return {
        title: '밀어붙이다가 멈출 줄 모름',
        core: '밀고 나가는 힘은 센데 멈추게 하는 힘(규칙·책임)이 ' + pct(f.g.gwan) + '밖에 안 돼요. 그래서 시작은 빠른데, 손해가 커질 때까지 안 멈춰요.'
      };
    },
    overload: function (f) {
      return {
        title: '하고 싶은 일이 감당할 수 있는 양보다 많음',
        core: '하고 싶은 일은 많은데(돈·현실 감각 ' + pct(f.g.jae) + ') 그걸 다 감당할 힘은 ' + strengthShort(f.strengthLabel) + '이에요. 벌여 놓고 못 끝내는 일이 생겨요.'
      };
    },
    delay: function (f) {
      return {
        title: '준비만 하다가 끝나 버림',
        core: '정리하는 힘(' + pct(f.g.in) + ')이 밖으로 내보내는 힘(' + pct(f.g.sik) + ')보다 훨씬 커요. 계획만 세우다 하루가 끝나요.'
      };
    },
    mouth: function (f) {
      return {
        title: '말이 먼저 나가고 수습이 늦음',
        core: '하고 싶은 말(' + pct(f.g.sik) + ')이 절제하는 힘(' + pct(f.g.gwan) + ')보다 훨씬 빨라요. 말해 놓고 나서 뒤처리에 시간을 써요.'
      };
    },
    stubborn: function (f) {
      return {
        title: '내 방식이 손해로 바뀌는 지점',
        core: '내 기준(' + pct(f.g.bi) + ')은 센데 남의 말을 받아들이는 통로가 좁아요. 틀렸다는 걸 늘 늦게 알아요.'
      };
    },
    'verify-speak': function (f) {
      return {
        title: '말했다가 취소하는 패턴',
        core: '말하고 싶은 마음(' + pct(f.g.sik) + ')과 확인하고 싶은 마음(' + pct(f.g.in) + ')이 둘 다 세요. 그래서 “아까 한 말 취소할게요”가 반복돼요.'
      };
    },
    rulebound: function (f) {
      return {
        title: '스스로 만든 규칙에 갇힘',
        core: '규칙·책임(' + pct(f.g.gwan) + ')이 너무 커서 예외를 못 만들어요. 그래서 나도 남도 답답해져요.'
      };
    },
    'result-first': function (f) {
      return {
        title: '결과는 챙기는데 명분이 약함',
        core: '돈·실속(' + pct(f.g.jae) + ')을 먼저 보느라 과정 설명을 건너뛰어요. 일은 잘했는데 신뢰를 잃어요.'
      };
    },
    center: function (f) {
      return {
        title: '한 번씩 중심이 끊기는 패턴',
        core: '일이 어느 정도 올라가면 중간에 한 번 끊기는 일이 반복돼요. 실력 문제가 아니라 흐름의 문제예요.'
      };
    },
    close: function (f) {
      return {
        title: '가까울수록 부딪히는 패턴',
        core: '멀 때는 좋은데 가까워질수록 서운함이 쌓여요. 내 자리에 ' + hitKind(f.dayHits) + ' 관계가 걸려 있어요.'
      };
    },
    root: function (f) {
      return {
        title: '중간에 힘이 빠짐',
        core: '시작할 땐 의욕이 넘치는데 중반에 연료가 떨어져요. 게을러서가 아니라 뿌리가 얇아서예요.'
      };
    },
    excess: function (f) {
      return {
        title: '한쪽으로 쏠린 기운',
        core: '쓰는 방법이 하나예요. 그 방법이 통할 땐 최강인데, 막히면 대안이 없어요.'
      };
    },
    protect: function (f) {
      return {
        title: '안전한 것만 고르다 기회를 놓침',
        core: '안전한 선택만 고르다 보니, 정작 필요한 기회를 흘려보내요.'
      };
    },
    settle: function (f) {
      return {
        title: '돈이 새는 지점',
        core: '돈이 없어서가 아니라 “남은 돈이 안 보여서” 새요. 관리가 습관이 아니라 기억에 맡겨져 있어요.'
      };
    },
    jong: function (f) {
      return {
        title: '해석이 갈리는 경계',
        core: '성격 유형이 경계에 있어서, 어떤 해석을 쓰느냐에 따라 결론이 뒤집혀요. 그래서 단정하지 않는 게 맞아요.'
      };
    },
    dominant: function (f) {
      return {
        title: '제일 잘 쓰는 방법에 기대는 편',
        core: '문제가 생기면 늘 같은 방법(' + (EL[f.dominant] || {}).trait + ')으로 풀어요. 그 방법이 안 통할 때 제일 크게 흔들려요.'
      };
    },
    deficit: function (f) {
      return {
        title: '약한 부분을 남에게 맡기는 편',
        core: '약한 부분(' + (EL[f.weakest] || {}).trait + ')은 늘 남이 채워 줘요. 그 사람이 없어지면 바로 드러나요.'
      };
    },
    pace: function (f) {
      return {
        title: '속도와 마감이 안 맞음',
        core: f.g.sik > f.g.in + 6
          ? '만드는 속도(' + pct(f.g.sik) + ')가 정리하는 속도(' + pct(f.g.in) + ')보다 빨라요. 벌인 일이 남고, 남은 일이 판단을 흐려요.'
          : '정리하는 속도(' + pct(f.g.in) + ')가 만드는 속도(' + pct(f.g.sik) + ')보다 빨라요. 충분히 봤는데도 시작을 못 해요.'
      };
    },
    distance: function (f) {
      return {
        title: '가까워지는 속도 조절',
        core: '가까워지는 속도와 적당한 거리를 두는 속도가 달라요. 그래서 상대의 작은 변화에 크게 반응해요.'
      };
    },
    'strength-shadow': function (f) {
      return {
        title: strengthShort(f.strengthLabel) + ' 힘의 그늘',
        core: '힘이 ' + strengthShort(f.strengthLabel) + '이라는 것 자체가 무기이자 함정이에요. ' +
          ((f.strengthKey === '신강' || f.strengthKey === '태왕')
            ? '힘이 세면 “도와줘”라는 말이 늦어져요.'
            : (f.strengthKey === '신약' || f.strengthKey === '태약')
              ? '힘이 약하면 필요한 순간에 “내가 하겠습니다”를 못 해요.'
              : '중간은 안정이지만, 결정이 한 박자 늦어요.')
      };
    }
  };
  var ROAST_SECTIONS = {
    habits: function (f) {
      var top = GROUP[f.topGroup] || GROUP['인성'];
      return '제일 잘하는 힘(' + top.tag + ')을 한 곳에만 쓰면, 그게 습관이 돼요. ' + top.caution;
    },
    patterns: function (f) {
      if (f.monthHits && f.monthHits.length) return '어느 정도 올라간 뒤 중간에 끊기는 패턴이에요. 끊기는 시점이 비슷하다면 그건 운이 아니라 순서예요.';
      if (f.noRoot) return '시작은 빠른데 중반에 연료가 떨어져 방향을 바꾸는 패턴이에요. 같은 지점에서 멈춘다면 구조를 의심하세요.';
      return '준비와 실행의 비율이 매번 같아서 결과도 매번 비슷해요. 방식을 안 바꾸면 결론도 안 바뀌어요.';
    },
    flip: function (f) {
      var map = {
        비겁: '자신감이 강점일 때는 추진력이지만, 과해지면 남의 말을 안 듣는 고집이 돼요.',
        인성: '배움이 강점일 때는 안정감이지만, 과해지면 시작하지 못하는 핑계가 돼요.',
        식상: '표현이 강점일 때는 설득력이지만, 과해지면 책임 없는 말이 돼요.',
        재성: '계산이 강점일 때는 실속이지만, 과해지면 사람을 비용으로 보게 돼요.',
        관성: '책임이 강점일 때는 신뢰지만, 과해지면 융통성 없는 규칙이 돼요.'
      };
      return (map[f.topGroup] || '') + ' 바뀌는 지점은 대개 성과가 나기 시작할 때예요. 칭찬이 같은 습관을 키우니까요.';
    },
    stubborn: function (f) {
      return f.g.bi >= 22
        ? '내 판단에 대한 확신(' + pct(f.g.bi) + ')이 강해요. 확신이 강할수록 틀렸을 때 발견이 늦어요.'
        : '바깥 기준을 잘 따르는 편이에요. 다만 그 기준이 틀렸을 때 같이 틀려요.';
    },
    relations: function (f) {
      if (f.dayHits && f.dayHits.length) return '가까운 사람에게 솔직함이 무기가 되지만, 그 솔직함이 상처가 되는 지점을 놓쳐요. 가까워질수록 같은 문제가 반복돼요.';
      if (f.g.sik >= 22) return '할 말을 다 하고 나서 관계가 멀어지는 패턴이 생겨요. 옳은 말과 도움이 되는 말은 달라요.';
      return '관계에서 참다가 한 번에 터지는 패턴이 생겨요. 참은 감정은 사라지지 않고 쌓여요.';
    }
  };

  function roast(key, f) {
    var fn = ROAST[key];
    return fn ? fn(f) : null;
  }
  function roastSection(key, f) {
    var fn = ROAST_SECTIONS[key];
    return fn ? fn(f) : '';
  }
  function roastFinalBase(f, strengthKey) {
    var stem = STEM[f.dayKo] || STEM['신'];
    return stem.name + ' 기운 · 힘은 ' + strengthShort(f.strengthLabel) + ' — ' +
      (strengthKey === '태왕' || strengthKey === '신강' ? '힘은 충분한데 브레이크가 약한 사주'
        : strengthKey === '태약' || strengthKey === '신약' ? '의지는 있는데 연료가 부족한 사주'
          : '균형은 좋은데 결단이 한 박자 늦는 사주');
  }

  /* ---------- 운세·궁합·공유 카드용 쉬운 말 ---------- */
  function fitEasy(v) {
    return {
      '부합': '잘 맞는 때', '부분 부합': '조금 맞는 때', '혼재': '섞인 때',
      '어긋남': '버거운 때', '견제': '조심할 때', '중립': '평범한 때'
    }[v] || v || '';
  }
  function themeEasy(it) {
    if (!it) return '';
    var t = it.theme && it.theme.title ? it.theme.title : '';
    var g1 = godEasy(it.stemGod), g2 = godEasy(it.branchGod);
    return (t ? t + ' — ' : '') + g1 + (g2 && g2 !== g1 ? '과 ' + g2 : '') + '이 함께 오는 때예요.';
  }
  function compatEasy(res) {
    if (!res || !res.ok) return null;
    var a = res.a, b = res.b;
    var relA = res.relations.dayStem || {};
    var ga = GROUP[a.topGroup] || {}, gb = GROUP[b.topGroup] || {};
    var lead;
    if (a.topGroup === b.topGroup) {
      lead = '두 사람 모두 ' + ga.tag + ' 쪽이 강해요. 말이 잘 통하고 취향도 비슷한 대신, 약점도 같이 나와요.';
    } else {
      lead = 'A는 ' + ga.tag + ' 쪽, B는 ' + gb.tag + ' 쪽이 강해요. 서로 없는 걸 채워 주는 조합이에요.';
    }
    var stemLine = {
      '합': '첫인상부터 끌리는 힘이 있어요. 빨리 가까워지는 대신, 서로의 방식을 고집하는 지점이 남아요.',
      '생': '한쪽이 먼저 챙겨 주고 다른 쪽이 받는 구조예요. 베푸는 쪽이 지치지 않게 중간에 확인하는 게 좋아요.',
      '극': '주도권을 잡으려는 힘이 서로 부딪혀요. 역할을 번갈아 맡으면 훨씬 편해져요.',
      '비화': '비슷한 사람끼리 만난 조합이에요. 이해가 빠른 대신 같은 약점이 같이 나와요.',
      '무관': '첫인상에 큰 끌림이나 거부감이 없는 조합이에요. 관계의 방향은 두 사람이 정하기 나름이에요.'
    }[relA.type] || '두 사람의 관계는 두 사람이 만드는 거예요.';
    var dayBranch = res.relations.dayBranch || [];
    var branchLine = dayBranch.length
      ? '가까운 생활에서는 ' + dayBranch.map(function (r) { return r.name; }).join(', ') + ' 관계가 있어서, 생활 리듬을 맞추는 데서 갈등이 생기기 쉬워요.'
      : '가까운 생활에서 부딪히는 지점은 적은 편이에요. 대신 관계를 만드는 몫이 두 사람에게 남아 있어요.';
    return {
      lead: lead + ' ' + stemLine,
      branch: branchLine,
      tip: (function () {
        var V = global.NOAH && global.NOAH.SajuV23;
        if (V && V.compatTip) { try { var t = V.compatTip(res); if (t) return t; } catch (e) { /* 기본 */ } }
        return '중요한 이야기는 (1) 사실 (2) 내 기분 (3) 부탁할 것 순서로 나눠서 말해 보세요.';
      })()
    };
  }

  global.NOAH = global.NOAH || {};
  global.NOAH.SajuEasy = {
    VERSION: VERSION,
    build: build,
    briefing: briefing,
    itemText: itemText,
    categoryIntro: categoryIntroFor,
    roast: roast,
    roastSection: roastSection,
    roastFinalBase: roastFinalBase,
    nicknameOf: nicknameOf,
    godEasy: godEasy,
    groupEasy: groupEasy,
    strengthShort: strengthShort,
    elementEasy: function (el) { return EL[el] || null; },
    fitEasy: fitEasy,
    themeEasy: themeEasy,
    compatEasy: compatEasy,
    _internal: { ITEMS: ITEMS, ROAST: ROAST, STEM: STEM, GROUP: GROUP, EL: EL, STRENGTH: STRENGTH }
  };
})(typeof window !== 'undefined' ? window : globalThis);
