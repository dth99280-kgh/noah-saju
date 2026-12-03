/* NOAH SAJU — 캐릭터(해설자) 모듈
 * ------------------------------------------------------------------
 * 사주를 보는 사람의 성별에 따라 해설자를 자동 매칭한다.
 *   남성 → 아씨(娥) / 여성 → 도령(郞) / 설정에서 고정 가능
 * 상황(홈·원국 분석·조언·HARD ROAST)에 따라 포즈를 고른다.
 * 이미지 8종: assets/characters/{assi|doryeong}-{base|analyze|advice|roast}.webp
 *
 * 이 파일은 표시용 메타데이터만 담는다. 해석 문장은 saju-interpretation.js가 만든다.
 */
(function (global) {
  'use strict';

  var POSES = ['base', 'analyze', 'advice', 'roast'];

  var ROSTER = {
    assi: {
      id: 'assi',
      name: '아씨',
      hanja: '娥',
      roman: 'ASSI',
      title: '연구실의 여성 명리학자',
      greeting: '어서 오세요. 오늘은 어떤 사주를 펼쳐 볼까요?',
      signature: '아씨',
      alt: '금박 족두리와 부채를 든 여성 명리학자 아씨'
    },
    doryeong: {
      id: 'doryeong',
      name: '도령',
      hanja: '郞',
      roman: 'DORYEONG',
      title: '연구실의 남성 명리학자',
      greeting: '어서 오게. 오늘은 어떤 사주를 펼쳐 볼까?',
      signature: '도령',
      alt: '금박 관을 쓰고 부채를 든 남성 명리학자 도령'
    }
  };

  /* 성별 → 해설자. 기본 규칙: 남성이면 아씨, 여성이면 도령.
   * setting: 'auto' | 'assi' | 'doryeong' */
  function resolve(setting, gender) {
    if (setting === 'assi' || setting === 'doryeong') return setting;
    if (gender === 'female') return 'doryeong';
    return 'assi';
  }

  /* 상황 → 포즈. HARD ROAST는 강도가 올라갈 때만 roast 포즈로 바뀐다. */
  function poseFor(context, intensity) {
    switch (context) {
      case 'home': return 'base';
      case 'briefing': return 'analyze';
      case 'personality':
      case 'strengths': return 'analyze';
      case 'love':
      case 'relation':
      case 'wealth':
      case 'career':
      case 'advice': return 'advice';
      case 'roast':
        if (intensity >= 8) return 'roast';
        return intensity >= 3 ? 'analyze' : 'advice';
      default: return 'base';
    }
  }

  function meta(id) { return ROSTER[id] || ROSTER.assi; }

  function src(persona, pose) {
    var id = ROSTER[persona] ? persona : 'assi';
    var p = POSES.indexOf(pose) >= 0 ? pose : 'base';
    return 'assets/characters/' + id + '-' + p + '.webp';
  }

  function label(persona, pose) {
    return meta(persona).name + ' · ' + ({ base: '기본', analyze: '원국 분석', advice: '조언', roast: 'HARD ROAST' }[pose] || '기본');
  }

  global.NOAH = global.NOAH || {};
  global.NOAH.Character = {
    POSES: POSES,
    ROSTER: ROSTER,
    resolve: resolve,
    poseFor: poseFor,
    src: src,
    meta: meta,
    label: label
  };
})(typeof window !== 'undefined' ? window : globalThis);
