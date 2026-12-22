/* NOAH SAJU — v3.3 「14장 쉬운 풀이 확장」
 * ------------------------------------------------------------------
 *   NOAH.SajuV33
 *     VERSION      3.3.0
 *     NEW_TERMS    v3.2 사전(37개)에 더한 쉬운 용어 42개(사전 79개)
 *     factsFor     V32.factsOf 결과 + 년주·시주 등 확장값
 *     intros       결과 14장 각 장 첫머리 「이 장 한눈에」 2~3문장(계산값 반영)
 *     enhance      결과 화면에 14장 도입 요약 주입 · 14장 본문 용어 풀이 알약 · 쉬운 말만 보기 보완
 *     decorateTerms / markExpertExtra
 *     speakIntro   현재 장 「이 장 한눈에」 읽어 주기(지원 기기만)
 *
 *  · 새 계산·새 점수·기존 문장 수정은 없다. 이미 계산된 값(일간·월지·신강신약·오행·십성·격국·
 *    용신/기신·대운·2027 세운·월운)을 14장마다 2~3문장 도입 말로 풀고, 본문의 용어는
 *    기존 글자를 그대로 둔 채 <button class="v32-term">로 감싼다(::after 「풀이」 알약 재사용).
 */
(function (global) {
  'use strict';

  var NH = global.NOAH || (global.NOAH = {});
  var VERSION = '3.3.0';
  var V32 = NH.SajuV32 || null;
  var M_OPEN = '\u0001', M_CLOSE = '\u0002';

  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function pct1(v) { return (Math.round(Number(v) * 10) / 10) + '%'; }
  function pctNum(v) { return Math.round(Number(v) * 10) / 10; }
  function num(v) { return isFinite(Number(v)) ? Math.round(Number(v) * 10) / 10 : 0; }
  function T(k) { return M_OPEN + k + M_CLOSE; }
  function renderMarkers(s) {
    if (V32 && V32.renderMarkers) return V32.renderMarkers(s);
    return String(s).replace(/\u0001([^\u0001\u0002]+)\u0002/g, '$1');
  }
  function stripMarkers(s) { return String(s).replace(/\u0001([^\u0001\u0002]+)\u0002/g, '$1'); }
  function sentSplit(s) {
    s = String(s || '');
    var m = s.match(/^(.+?[.!?])\s*(.*)$/);
    if (m) return [m[1], m[2] || ''];
    return [s, ''];
  }
  function shortLine(s, max) {
    s = String(s || '').trim();
    if (s.length <= max) return s;
    var cut = s.slice(0, max);
    var sp = Math.max(cut.lastIndexOf(' '), cut.lastIndexOf(','), cut.lastIndexOf('·'));
    if (sp > max * 0.5) cut = cut.slice(0, sp);
    return cut.replace(/[\s,·]+$/, '') + '…';
  }

  var EL_KO = { 목: '나무', 화: '불', 토: '흙', 금: '쇠', 수: '물' };
  var EL_HANJA = { 목: '木', 화: '火', 토: '土', 금: '金', 수: '水' };
  var EL_ADJ = {
    목: '새로 시작하고 키우는', 화: '드러내고 열기를 내는', 토: '붙잡고 쌓아 두는',
    금: '정확하게 잘라내는', 수: '흐르고 받아들이는'
  };
  var GROUP_SHORT = {
    비겁: '내 주관을 펴는 힘', 식상: '표현하고 만들어 내는 힘', 재성: '돈과 결과를 다루는 힘',
    관성: '규칙과 책임을 지키는 힘', 인성: '배우고 채우는 힘'
  };
  var STRENGTH_SHORT = { 태약: '많이 약한 편', 태왕: '매우 센 편', 신강: '조금 센 편', 신약: '조금 여린 편', 중화: '딱 중간' };
  var TONE_N = 6;

  function termKeyOfStrength(f) {
    var lab = String(f.strength || '');
    var keys = ['태약', '태왕', '신강', '신약', '중화'];
    for (var i = 0; i < keys.length; i++) if (lab.indexOf(keys[i]) >= 0) return keys[i];
    return '';
  }
  function strengthWord(f) {
    var k = termKeyOfStrength(f);
    if (k) return STRENGTH_SHORT[k];
    return f.strength || '고른 편';
  }
  function strengthTip(f) {
    var k = termKeyOfStrength(f);
    if (k === '태약' || k === '신약') return '혼자보다 함께할 때 힘이 더 나와요';
    if (k === '태왕' || k === '신강') return '밀고 나가는 힘은 좋으니 남의 속도도 한 번 살펴보세요';
    return '어느 한쪽으로 치우치지 않아 균형을 잡는 감각이 좋아요';
  }
  function elKo(k) { return EL_KO[k] || k || ''; }
  function ro(s) {
    s = String(s || '');
    if (!s) return '';
    var c = s.charCodeAt(s.length - 1);
    if (c < 0xAC00 || c > 0xD7A3) return '로';
    return ((c - 0xAC00) % 28) ? '으로' : '로';
  }
  function seasonEasy(f) { return String(f.season || '').split('(')[0].trim() || '계절'; }
  function who(f) { return f.name ? f.name + ' 님' : '이 사주'; }
  function whoTopic(f) { return f.name ? f.name + ' 님은' : '이 사주는'; }

  function daeunAdvice(fit) {
    var s = String(fit || '');
    if (/부합|좋|잘/.test(s)) return '잘 맞는 기운을 살려 작게 시작해도 결과가 남아요';
    if (/견제/.test(s)) return '무리해 앞서가기보다 속도를 줄이고 확인하며 가는 게 좋아요';
    if (/혼재/.test(s)) return '좋은 기운과 부담이 섞여 있어 하나를 고르는 게 좋아요';
    if (/어긋|버거|조심/.test(s)) return '애쓰기보다 비우고 정비하는 데 힘을 쓰면 좋아요';
    return '흐름을 보며 내 속도를 정하면 좋아요';
  }
  function seunVerdict(fit) {
    var s = String(fit || '');
    if (/부합|좋|잘/.test(s)) return '잘 맞는 기운이 들어오는 해예요';
    if (/견제/.test(s)) return '견제하는 기운이 들어오니 서두르지 않는 게 좋아요';
    if (/혼재/.test(s)) return '좋은 기운과 부담이 섞여 들어오는 해예요';
    if (/어긋|버거/.test(s)) return '조금 버거운 기운이 들어오니 무리하지 않는 게 좋아요';
    return '흐름을 보며 속도를 정하면 좋아요';
  }

  /* ---------- v3.2 사전에 더하는 쉬운 용어 42개 ---------- */
  function pctOfGroup(f, g) { return (f && f.groups && isFinite(f.groups[g])) ? pct1(f.groups[g]) : '-'; }
  function pctOfEl(f, e) { return (f && f.elements && isFinite(f.elements[e])) ? pct1(f.elements[e]) : '-'; }
  function pillarOf(f, which) {
    if (!f) return '';
    if (which === 'day') return f.dayPillar || (f.dayKo ? f.dayKo + '일주' : '-');
    if (which === 'year') return f.yearPillar || '';
    if (which === 'month') return f.monthPillar || '';
    if (which === 'hour') return f.hourPillar || '';
    return '';
  }

  var NEW_TERMS = [
    /* 십성 umbrella */
    { key: '십성', ko: '십성', hanja: '十星', cat: '십성',
      one: '일간과 다른 글자들이 맺는 관계를 10가지 이름으로 부른 것이에요.',
      life: '반에서 친구마다 붙는 별명처럼, 여덟 글자 각각에 관계 이름표를 붙인 거예요.',
      ctx: function (f) { return '이 사주에서 가장 센 십성 묶음은 ' + f.strongGroup + ' ' + pctOfGroup(f, f.strongGroup) + ', 가장 약한 묶음은 ' + f.weakGroup + ' ' + pctOfGroup(f, f.weakGroup) + '이에요.'; } },
    /* 오행 umbrella */
    { key: '오행', ko: '오행', hanja: '五行', cat: '오행',
      one: '나무·불·흙·쇠·물 다섯 가지 기운이에요.',
      life: '세상 모든 기운을 다섯 가지 색으로 나눠 놓은 팔레트예요.',
      ctx: function (f) { return '이 사주에서 ' + elKo(f.strongEl) + ' 기운이 ' + pctOfEl(f, f.strongEl) + '로 가장 많고 ' + elKo(f.weakEl) + ' 기운이 ' + pctOfEl(f, f.weakEl) + '로 가장 적어요.'; } },

    /* 구조 — 기본 글자·강약 */
    { key: '천간', ko: '천간', hanja: '天干', cat: '구조',
      one: '사주 여덟 글자 중 위쪽 네 글자예요 — 하늘의 기운을 나타내요.',
      life: '사주 표의 윗줄에 놓인 네 글자라고 보면 돼요.',
      ctx: function (f) { return '이 사주는 ' + (f.dayHanja || '') + ' ' + f.dayKo + ' 일간이 중심이고, 년·월·일·시 천간에 각각 십성 이름이 붙어요.'; } },
    { key: '지지', ko: '지지', hanja: '地支', cat: '구조',
      one: '사주 여덟 글자 중 아래쪽 네 글자예요 — 땅과 계절의 기운을 나타내요.',
      life: '사주 표의 아랫줄에 놓인 네 글자예요.',
      ctx: function (f) { return '이 사주 지지는 월지 ' + (f.monthKo || '-') + '월, 일지 ' + pillarOf(f, 'day') + (pillarOf(f, 'year') ? ', 년지 ' + pillarOf(f, 'year') + ro(f.yearPillar) : '로') + ' 놓여 있어요.'; } },
    { key: '음양', ko: '음양', hanja: '陰陽', cat: '구조',
      one: '모든 기운이 가진 두 가지 결 — 차분한 음과 활발한 양이에요.',
      life: '낮과 밤, 겉과 속처럼 서로 다른 두 결이에요.',
      ctx: function (f) { return '이 사주 일간은 ' + f.dayKo + '(' + f.dayEl + ')이고 ' + (f.yy || '-') + ' 기운이에요 — ' + (f.yy === '음' ? '차분하고 안쪽을 살피는 쪽이에요.' : '활발하고 바깥으로 뻗는 쪽이에요.'); } },
    { key: '년지', ko: '년지', hanja: '年支', cat: '구조',
      one: '태어난 해의 아래 글자예요 — 초년과 가족 자리로 봐요.',
      life: '내가 태어난 해의 날씨가 담긴 자리예요.',
      ctx: function (f) { return '이 사주 년지는 ' + (pillarOf(f, 'year') || '-') + ro(f.yearPillar) + ', 초년과 가족 자리를 읽는 글자예요.'; } },
    { key: '중화', ko: '중화', hanja: '中和', cat: '구조',
      one: '내 기운이 넘치지도 부족하지도 않게 딱 중간인 상태예요.',
      life: '물컵에 물을 정확히 반만 채운 것처럼 균형 잡힌 상태예요.',
      ctx: function (f) { return '이 사주는 옛 방식으로 ' + num(f.strengthScore) + '점 ' + (f.strength || '-') + (f.modern && f.modern !== f.strength ? ', 요즘 방식으로는 ' + f.modern : '') + '으로 나와요.'; } },
    { key: '태약', ko: '태약', hanja: '太弱', cat: '구조',
      one: '내 기운이 많이 약한 편인 상태예요.',
      life: '혼자 무거운 짐을 들기에는 힘이 많이 모자란 상태예요.',
      ctx: function (f) { return '이 사주는 옛 방식으로 ' + num(f.strengthScore) + '점 ' + (f.strength || '-') + '로, ' + elKo(f.strongEl) + ' 기운이 ' + pctOfEl(f, f.strongEl) + '로 가장 많아요.'; } },
    { key: '태왕', ko: '태왕', hanja: '太旺', cat: '구조',
      one: '내 기운이 매우 넘쳐나는 상태예요.',
      life: '에너지가 가득해서 밖으로 뻗어 나가려는 상태예요.',
      ctx: function (f) { return '이 사주는 옛 방식으로 ' + num(f.strengthScore) + '점 ' + (f.strength || '-') + (f.modern ? ', 요즘 방식으로는 ' + f.modern : '') + '으로 나와요.'; } },

    /* 구조 — 십이운성·신살·지장간 */
    { key: '십이운성', ko: '십이운성', hanja: '十二運星', cat: '구조',
      one: '일간이 지지마다 얼마나 힘을 받는지 12단계로 나눈 표시예요.',
      life: '씨앗에서 싹이 나고 꽃이 피고 쉬어 가는 12단계 성장 표예요.',
      ctx: function (f) { return '십이운성은 일간 ' + f.dayKo + '을 기준으로 지지마다 12단계를 매겨요. 이 사주 일지는 ' + pillarOf(f, 'day') + '이에요.'; } },
    { key: '신살', ko: '신살', hanja: '神煞', cat: '구조',
      one: '사주에 특별히 붙는 작은 표시예요 — 재능이나 주의할 점을 알려 줘요.',
      life: '알림장에 붙는 작은 스티커 같은 표시예요.',
      ctx: function (f) { return '이 사주는 년지 ' + (pillarOf(f, 'year') || '-') + '·일지 ' + pillarOf(f, 'day') + '를 기준으로 신살을 계산해요.'; } },
    { key: '십이신살', ko: '십이신살', hanja: '十二神煞', cat: '구조',
      one: '삼합을 기준으로 년지·일지에 붙이는 12가지 표시예요.',
      life: '해마다 사람마다 붙는 12종 별명 스티커예요.',
      ctx: function (f) { return '십이신살은 삼합 기준으로 년지 ' + (pillarOf(f, 'year') || '-') + '와 일지 ' + pillarOf(f, 'day') + '에 각각 붙여 계산해요.'; } },
    { key: '지장간', ko: '지장간', hanja: '藏干', cat: '구조',
      one: '지지 안에 숨겨져 있는 천간이에요.',
      life: '서랍 안에 몰래 넣어 둔 카드 같은 기운이에요.',
      ctx: function (f) { return '지지는 안에 숨은 천간(지장간)을 품고 있어요. 이 사주 일지 ' + pillarOf(f, 'day') + '에도 지장간이 들어 있어요.'; } },
    { key: '통근', ko: '통근', hanja: '通根', cat: '구조',
      one: '일간이 지지에 뿌리를 내렸는지 보는 거예요.',
      life: '나무가 흙에 뿌리를 내려 바람에 잘 안 넘어지는 것과 같아요.',
      ctx: function (f) { return '일간이 지지에 뿌리를 내리는지가 통근이에요. 이 사주 일간은 ' + f.dayKo + '(' + f.dayEl + '), 일지는 ' + pillarOf(f, 'day') + '이에요.'; } },
    { key: '월령', ko: '월령', hanja: '月令', cat: '구조',
      one: '태어난 달의 계절이 가진 기운이에요.',
      life: '내가 태어난 계절의 날씨라고 보면 돼요.',
      ctx: function (f) { return '월령은 태어난 달의 계절 기운이에요. 이 사주는 ' + (f.monthKo || '-') + '월(' + seasonEasy(f) + ')생이에요.'; } },
    { key: '투출', ko: '투출', hanja: '透出', cat: '구조',
      one: '지지에 숨은 기운이 천간 위로 드러났는지 보는 거예요.',
      life: '서랍 속 카드가 책상 위로 나와 이름표를 단 느낌이에요.',
      ctx: function (f) { return '월지에 숨은 기운이 천간으로 드러났는지를 보는 게 투출이에요. 이 사주 격국은 ' + (f.gyeok || '-') + '으로 잡혀요.'; } },
    { key: '억부', ko: '억부', hanja: '抑扶', cat: '구조',
      one: '내 기운이 센지 약한지 먼저 보고 힘을 덜거나 보태는 방법이에요.',
      life: '너무 뜨거우면 식히고 너무 차가우면 따뜻하게 하는 것과 같아요.',
      ctx: function (f) { return '이 사주 억부 용신은 ' + elKo(f.eokbu) + ' 기운이에요. ' + (f.strength || '-') + ' ' + num(f.strengthScore) + '점 기준이에요.'; } },
    { key: '조후', ko: '조후', hanja: '調候', cat: '구조',
      one: '태어난 계절의 춥고 더운 기운을 맞춰 주는 관점이에요.',
      life: '추운 날엔 따뜻한 차, 더운 날엔 시원한 물처럼 계절을 맞춰 주는 거예요.',
      ctx: function (f) { return '이 사주는 ' + seasonEasy(f) + '생으로 조후 용신은 ' + elKo(f.johu) + ' 기운이에요.'; } },
    { key: '통관', ko: '통관', hanja: '通關', cat: '구조',
      one: '서로 부딪히는 두 기운 사이를 이어 주는 기운이에요.',
      life: '다투는 두 친구 사이에서 말을 이어 주는 중재자 같은 역할이에요.',
      ctx: function (f) { return '이 사주는 용신 ' + elKo(f.eokbu) + ' 기운을 중심으로, 조심할 기신은 ' + (f.gi ? elKo(f.gi) + ' 기운' : '뚜렷하지 않음') + '으로 봐요.'; } },
    { key: '한신', ko: '한신', hanja: '閑神', cat: '구조',
      one: '용신을 돕지도 방해하지도 않는 중간 기운이에요.',
      life: '무리 사이에서 그냥 지켜보는 조용한 친구 같아요.',
      ctx: function (f) { return '이 사주는 용신 ' + elKo(f.eokbu) + ', 기신 ' + (f.gi ? elKo(f.gi) : '-') + '로 보고 그 사이 기운을 한신이라 해요.'; } },
    { key: '설기', ko: '설기', hanja: '洩氣', cat: '구조',
      one: '내 기운이 밖으로 흘러 나가는 것 — 표현·재능으로 쓰이는 거예요.',
      life: '물통에 구멍이 나서 물이 밖으로 흐르는 대신 꽃을 피우는 것과 같아요.',
      ctx: function (f) { return '이 사주는 식상이 ' + pctOfGroup(f, '식상') + '로, ' + elKo(f.dayEl) + ' 일간의 기운이 밖으로 표현되는 비중이에요.'; } },
    { key: '득령', ko: '득령', hanja: '得令', cat: '구조',
      one: '태어난 달의 계절 기운을 받았는지 보는 기준이에요.',
      life: '추운 계절에 태어났는지 더운 계절에 태어났는지를 먼저 보는 거예요.',
      ctx: function (f) { return '이 사주는 ' + (f.monthKo || '-') + '월(' + seasonEasy(f) + ')생으로 힘 점수 ' + num(f.strengthScore) + '점 ' + (f.strength || '-') + '로 나와요.'; } },
    { key: '득지', ko: '득지', hanja: '得地', cat: '구조',
      one: '지지에 내 기운의 뿌리를 두었는지 보는 기준이에요.',
      life: '내 자리 바닥에 튼튼한 터가 잡혔는지 보는 거예요.',
      ctx: function (f) { return '이 사주 일지는 ' + pillarOf(f, 'day') + '로, 지지에 뿌리를 두었는지를 보는 기준이 득지예요.'; } },
    { key: '득세', ko: '득세', hanja: '得勢', cat: '구조',
      one: '나와 비슷한 기운(비겁·인성)이 얼마나 많은지 보는 기준이에요.',
      life: '편을 들어 줄 친구가 몇 명 있는지 세어 보는 거예요.',
      ctx: function (f) { return '이 사주는 비겁 ' + pctOfGroup(f, '비겁') + '·인성 ' + pctOfGroup(f, '인성') + '로 나와 비슷한 기운의 세력을 봐요.'; } },
    { key: '왕상휴수사', ko: '왕상휴수사', hanja: '旺相休囚死', cat: '구조',
      one: '계절에 따라 월지 기운의 세기를 5단계로 나눈 기준이에요.',
      life: '봄에 가장 기운 센 나무가 겨울에는 쉬어 가는 것처럼 계절별 세기 표예요.',
      ctx: function (f) { return '이 사주는 ' + (f.monthKo || '-') + '월 ' + seasonEasy(f) + '생이라 월령의 계절 세기를 5단계(왕상휴수사)로 매겨요.'; } },
    { key: '양인', ko: '양인', hanja: '羊刃', cat: '구조',
      one: '일간의 기운이 월지에서 가장 왕성한 자리에 든 것이에요.',
      life: '칼날처럼 날카롭고 힘센 기운이 격하게 드러난 상태예요.',
      ctx: function (f) { return '이 사주 격국은 ' + (f.gyeok || '-') + '이에요. 양인·건록은 월지 십이운성으로 판정해요.'; } },
    { key: '건록', ko: '건록', hanja: '建祿', cat: '구조',
      one: '일간이 월지에서 힘을 든든히 받는 자리예요.',
      life: '내가 태어난 자리에서 월급처럼 기운을 든든히 받는 느낌이에요.',
      ctx: function (f) { return '이 사주 격국은 ' + (f.gyeok || '-') + '이에요. 건록·양인은 월지 십이운성으로 판정해요.'; } },
    { key: '진태양시', ko: '진태양시', hanja: '眞太陽時', cat: '구조',
      one: '해가 실제로 가장 높이 뜬 시각을 기준으로 맞춘 시간이에요.',
      life: '시계가 아니라 해의 위치로 약속 시간을 정하는 거예요.',
      ctx: function (f) { return '이 사주는 ' + (f.solar || '-') + ' 출생으로' + (f.unknownTime ? ' 시간을 모름으로 두고' : ' 해의 위치에 맞춘 진태양시로') + ' 시주를 정해요.'; } },

    /* 운 — 대운 계산·절기 */
    { key: '순행', ko: '순행', hanja: '順行', cat: '운',
      one: '대운을 월주 순서대로 앞으로 계산하는 방식이에요.',
      life: '계절이 봄에서 여름으로 자연스럽게 흐르는 순서예요.',
      ctx: function (f) { return '대운을 월주 순서대로 계산하는 게 순행이에요. 이 사주는 지금 ' + (f.daeun ? (f.daeun.ageRange || '') + ' ' + (f.daeun.ko || '') + ' 대운' : '대운 시기') + '이에요.'; } },
    { key: '역행', ko: '역행', hanja: '逆行', cat: '운',
      one: '대운을 월주 거꾸로 계산하는 방식이에요.',
      life: '계절을 여름에서 봄으로 거꾸로 짚어 가는 순서예요.',
      ctx: function (f) { return '대운을 월주 거꾸로 계산하는 게 역행이에요. 이 사주는 지금 ' + (f.daeun ? (f.daeun.ageRange || '') + ' ' + (f.daeun.ko || '') + ' 대운' : '대운 시기') + '이에요.'; } },
    { key: '대운수', ko: '대운수', hanja: '大運數', cat: '운',
      one: '대운이 몇 살에 시작하는지 정하는 수예요.',
      life: '장거리 버스가 출발하기까지 남은 대기 시간 같은 수예요.',
      ctx: function (f) { return '이 사주는 지금 ' + (f.daeun ? (f.daeun.ageRange || (f.daeun.order + '번째')) + ' ' + (f.daeun.ko || '') + ' 대운' : '대운 시기') + '으로, 대운수로 시작 나이를 정해요.'; } },
    { key: '입춘', ko: '입춘', hanja: '立春', cat: '운',
      one: '봄이 시작되는 절기로, 사주에서는 이날부터 한 해가 바뀌어요.',
      life: '새해 첫날이 아니라 입춘이라는 봄의 시작을 새해로 세요.',
      ctx: function (f) { return '사주에서는 입춘부터 한 해가 바뀌어요. 이 사주는 ' + (f.solar || '-') + ' 출생이에요.'; } },
    { key: '절기', ko: '절기', hanja: '節氣', cat: '운',
      one: '한 해를 24개로 나눈 계절의 기준점이에요.',
      life: '달력에 표시된 계절의 칸막이예요.',
      ctx: function (f) { return '이 사주는 ' + (f.monthKo || '-') + '월생으로, 24절기의 절입 시각으로 달이 바뀌어요.'; } },
    { key: '절입', ko: '절입', hanja: '節入', cat: '운',
      one: '절기가 들어오는 정확한 시각이에요.',
      life: '계절 칸막이가 바뀌는 버스 시간표예요.',
      ctx: function (f) { return '이 사주는 ' + (f.monthKo || '-') + '월 ' + seasonEasy(f) + '에 해당하는 절입 시각 기준으로 월주가 정해져요.'; } },

    /* 관계 — 합·충 세부 */
    { key: '삼합', ko: '삼합', hanja: '三合', cat: '관계',
      one: '세 글자가 모여 하나의 큰 기운을 만드는 관계예요.',
      life: '셋이 힘을 합쳐 팀을 이루는 느낌이에요.' },
    { key: '육합', ko: '육합', hanja: '六合', cat: '관계',
      one: '두 글자가 가까이 손을 잡아 묶이는 관계예요.',
      life: '옆자리 친구와 손을 꼭 잡고 있는 느낌이에요.' },
    { key: '천간합', ko: '천간합', hanja: '天干合', cat: '관계',
      one: '천간 위의 두 글자가 서로 끌어당겨 묶이는 관계예요.',
      life: '윗줄에 나란히 선 두 사람이 짝을 이루는 느낌이에요.' },
    { key: '반합', ko: '반합', hanja: '半合', cat: '관계',
      one: '삼합 세 글자 중 두 글자만 모여 반쯤 힘을 낸 관계예요.',
      life: '셋이 모여야 할 팀인데 둘만 모여 반쯤 힘을 내는 거예요.' },
    { key: '가합', ko: '가합', hanja: '拱合', cat: '관계',
      one: '세 글자 중 한 글자가 비어도 빈자리를 채우듯 힘을 보태는 관계예요.',
      life: '빈 의자 하나를 남겨 두고도 팀 기운이 이어지는 느낌이에요.' },
    { key: '자형', ko: '자형', hanja: '自刑', cat: '관계',
      one: '같은 기운이 겹쳐 스스로를 소모하는 관계예요.',
      life: '나와 똑같은 사람과 부딪히며 내 힘을 스스로 깎는 느낌이에요.' },
    { key: '합충', ko: '합충', hanja: '合沖', cat: '관계',
      one: '두 글자가 묶이는 합과 부딪히는 충을 함께 이르는 말이에요.',
      life: '서로 끌어당기다가도 부딪히는 사이를 한 묶음으로 부르는 말이에요.' },
    { key: '합화', ko: '합화', hanja: '合化', cat: '관계',
      one: '두 글자가 묶이며 전혀 다른 기운으로 바뀌는 것이에요.',
      life: '서로 다른 두 재료가 만나 새 색으로 섞이는 것과 같아요.' }
  ];

  if (V32 && V32.addTerms) {
    try { V32.addTerms(NEW_TERMS); } catch (e) { }
  }

  /* ---------- 사실 묶음 확장 ---------- */
  function enrich(f, r) {
    if (!f) f = {};
    try {
      f.yearPillar = (r && r.pillars && r.pillars.year && r.pillars.year.ko) || f.yearPillar || '';
      f.monthPillar = f.monthPillar || (r && r.pillars && r.pillars.month && r.pillars.month.ko) || '';
      f.hourPillar = (r && r.pillars && r.pillars.hour && r.pillars.hour.ko) || f.hourPillar || '';
    } catch (e) { }
    return f;
  }
  function factsFor(r, a, interp, tl, ny) {
    if (!ny && a && NH.SajuNewYear && r) { try { ny = NH.SajuNewYear.build(r, a); } catch (e) { ny = null; } }
    var f = {};
    if (V32 && V32.factsOf) { try { f = V32.factsOf(r, a, interp, tl, ny) || {}; } catch (e) { f = {}; } }
    return enrich(f, r);
  }

  /* ---------- 14장 「이 장 한눈에」 ---------- */
  var CH_SPECS = [
    { no: 1, target: 'briefCard', title: '한 줄 평' },
    { no: 2, target: 'easyProfile', title: '타고난 성질' },
    { no: 3, target: 'pillarCard', title: '사주팔자' },
    { no: 4, target: 'icat-personality', title: '기본 성향' },
    { no: 5, target: 'icat-strengths', title: '장점과 약점' },
    { no: 6, target: 'icat-love', title: '연애·결혼' },
    { no: 7, target: 'icat-relation', title: '인간관계' },
    { no: 8, target: 'icat-wealth', title: '재물·경제' },
    { no: 9, target: 'icat-career', title: '직업·사업' },
    { no: 10, target: 'roastCard', title: 'HARD ROAST' },
    { no: 11, target: 'tlDaeunCard', title: '인생 흐름 · 대운' },
    { no: 12, target: 'fortuneTable', title: '세운 · 월운 · 일진' },
    { no: 13, target: 'qnaCard', title: '네 질문에 답한다' },
    { no: 14, target: 'basisCard', title: '계산 근거' }
  ];

  function introTexts(f, st) {
    f = f || {};
    var g = f.groups || {};
    var el = f.elements || {};
    var W = who(f), WT = whoTopic(f);
    var dayEl = f.dayEl || '';
    var day = f.dayKo ? f.dayKo + (dayEl ? '(' + dayEl + ')' : '') : '일간';
    var month = (f.monthKo || '태어난 달') + '월(' + seasonEasy(f) + ')';
    var thr = strengthWord(f);
    var score = num(f.strengthScore);
    var skey = termKeyOfStrength(f);
    var strTerm = skey ? T(skey) : thr;
    var sg = f.strongGroup || '', wg = f.weakGroup || '';
    var se = f.strongEl || '', we = f.weakEl || '';
    var gy = f.gyeok || '기본 틀';
    var eok = elKo(f.eokbu), johu = elKo(f.johu), gi = elKo(f.gi);
    var storyN = (st && st.paragraphs && st.paragraphs.length) || 7;
    var nick = (f.easy && (f.easy.nickname || f.easy.oneLiner)) || (f.briefing && f.briefing.core) || (elKo(dayEl) + ' 기운이 바탕인 사주');
    var d = f.daeun || null;
    var sn = f.seun || null;
    var ny = f.ny || null;
    var goodM = (ny && ny.goodMonths && ny.goodMonths.length) ? ny.goodMonths.map(function (m) { return m.label || (m.month + '월'); }).join('·') : '';
    var badM = (ny && ny.badMonths && ny.badMonths.length) ? ny.badMonths.map(function (m) { return m.label || (m.month + '월'); }).join('·') : '';
    var caution = (f.easy && f.easy.caution) || '';
    if (!caution && f.easy && f.easy.blocks && f.easy.blocks[2] && f.easy.blocks[2].points) {
      f.easy.blocks[2].points.forEach(function (p) { if (p.k === '조심할 버릇' && !caution) caution = p.t || ''; });
    }
    var cFirst = sentSplit(caution)[0].replace(/[.!?]\s*$/, '');
    cFirst = shortLine(cFirst.replace(/[“”]/g, '"'), 42);

    var outlines = [];

    /* 1장 한 줄 평 */
    var t1 = (f.name ? f.name + ' 님의 사주를' : '이 사주를') + ' 한 줄로 말하면 “' + stripMarkers(nick) + '”이에요. ' +
      '태어난 날의 ' + T('일간') + '은 ' + day + '이고, 태어난 달의 ' + T('월지') + '는 ' + month + '이라 ' + thr + ' 쪽으로 읽혀요. ' +
      '이 장에서는 한눈에 보기와 「내 사주 이야기」 ' + storyN + '문단을 먼저 읽고, 가장 큰 ' + T(sg) + ' ' + pctNum(g[sg] || 0) + '% 이야기를 「더 읽기」에서 이어 볼 수 있어요.';
    outlines.push(t1);

    /* 2장 타고난 성질 */
    var t2 = '이 장은 ' + W + '의 타고난 성격과 기운의 균형을 항목별로 풀어 놓은 곳이에요. ' +
      '가장 센 기운은 ' + T(sg) + '(' + pctNum(g[sg] || 0) + '%)이고 가장 약한 기운은 ' + T(wg) + '(' + pctNum(g[wg] || 0) + '%)이라서 ' + (GROUP_SHORT[sg] || '타고난 힘') + '이 내 무기예요. ' +
      '오행으로는 ' + elKo(se) + ' 기운이 ' + pctNum(el[se] || 0) + '%로 가장 많고 ' + elKo(we) + ' 기운이 ' + pctNum(el[we] || 0) + '%로 가장 적어요 — 힘의 세기는 ' + strTerm + ' ' + score + '점, ' + strengthTip(f) + '.';
    outlines.push(t2);

    /* 3장 사주팔자 */
    var t3 = '이 장은 ' + W + '의 태어난 연·월·일·시를 여덟 글자로 세워 놓은 사주팔자 표예요. ' +
      '나를 나타내는 ' + T('일간') + '은 ' + day + '이고, 태어난 달의 ' + T('월지') + '는 ' + month + '이라 ' + seasonEasy(f) + ' 기운이 깔려 있어요. ' +
      '글자마다 붙은 ' + T('십성') + '과 ' + T('십이운성') + '·' + T('지장간') + '은 어려워 보여도, ' + f.dayKo + ' 일간과 ' + (f.monthKo || '-') + '월 기준으로 눌러서 풀어 보거나 「쉬운 말만 보기」로 한자를 접고 보면 돼요.';
    outlines.push(t3);

    /* 4장 기본 성향 */
    var t4 = '이 장은 ' + W + '의 성격 바탕과 강점·약점을 항목별로 자세히 본 곳이에요. ' +
      '이 사주는 ' + T('격국') + ' ' + gy + '에 ' + T(sg) + ' ' + pctNum(g[sg] || 0) + '%가 실린 구조라, ' + (GROUP_SHORT[sg] || '타고난 힘') + '이 기본 성향으로 드러나요. ' +
      '힘의 세기는 ' + strTerm + ' ' + score + '점으로 나오니, ' + strengthTip(f) + '.';
    outlines.push(t4);

    /* 5장 장점과 약점 */
    var t5 = '이 장은 ' + W + '의 강점과 약점을 나란히 놓고 무엇을 살리고 무엇을 보완할지 보는 곳이에요. ' +
      '강점 쪽에서는 ' + T(sg) + ' ' + pctNum(g[sg] || 0) + '%의 힘이, 약점 쪽에서는 ' + T(wg) + ' ' + pctNum(g[wg] || 0) + '%가 가장 얇다는 점을 함께 봐요. ' +
      '가장 약한 ' + T(wg) + '은 없는 게 아니라 작은 편이니, ' + T(sg) + ' ' + pctNum(g[sg] || 0) + '%를 무기로 쓰면서 사람이나 환경으로 채우는 방법을 이 장에서 찾아보세요.';
    outlines.push(t5);

    /* 6장 연애·결혼 */
    var jae = g['재성'] || 0, gwan = g['관성'] || 0;
    var t6 = '이 장은 ' + W + '의 연애할 때 모습과 가까운 사람과 지내는 방식을 풀어 놓은 곳이에요. ' +
      '사랑은 배우자 자리인 ' + T('일지') + '(' + (f.dayPillar || day) + ')와 ' + T('재성') + ' ' + pctNum(jae) + '%·' + T('관성') + ' ' + pctNum(gwan) + '%를 함께 봐요. ' +
      (jae >= gwan
        ? T('재성') + ' ' + pctNum(jae) + '%가 ' + T('관성') + ' ' + pctNum(gwan) + '%보다 두터워 좋아하는 사람에게 표현하고 챙기는 쪽이 잘 맞아요.'
        : T('관성') + ' ' + pctNum(gwan) + '%가 ' + T('재성') + ' ' + pctNum(jae) + '%보다 두터워 상대의 선을 먼저 존중하고 천천히 가까워지는 쪽이 잘 맞아요.');
    outlines.push(t6);

    /* 7장 인간관계 */
    var sik = g['식상'] || 0;
    var t7 = '이 장은 ' + W + '의 가족·친구·동료 사이에서 거리를 두는 방식을 보는 곳이에요. ' +
      '사람 사이는 ' + T('식상') + ' ' + pctNum(sik) + '%와 ' + T('관성') + ' ' + pctNum(gwan) + '%의 비율로 읽어요 — ' +
      (sik >= gwan ? '표현하는 힘이 더 커서 먼저 말을 꺼내는 편이에요.' : '규칙과 책임을 지키는 쪽이 커서 상대의 선을 먼저 존중하는 편이에요.') + ' ' +
      '가장 큰 ' + T(sg) + ' ' + pctNum(g[sg] || 0) + '%의 바탕이 사람을 대하는 태도에도 묻어나요.';
    outlines.push(t7);

    /* 8장 재물·경제 */
    var t8 = '이 장은 ' + W + '의 돈을 버는 방식과 모으는 방식, 돈그릇의 크기를 보는 곳이에요. ' +
      '이 사주는 ' + T('재성') + ' ' + pctNum(jae) + '%, ' + T('관성') + ' ' + pctNum(gwan) + '%여서 ' +
      (jae >= gwan ? '버는 쪽에 강하고 지키는 쪽은 규칙으로 보완하면 좋아요.' : '지키고 관리하는 쪽이 더 두터워 꾸준히 모으는 쪽이 잘 맞아요.') + ' ' +
      T('용신') + '은 ' + eok + ' 기운, ' + T('기신') + '은 ' + (gi || '뚜렷하지 않은 기운') + '이니 — ' + T('재성') + ' ' + pctNum(jae) + '%의 흐름을 살려 돈이 새는 습관을 줄여 보세요.';
    outlines.push(t8);

    /* 9장 직업·사업 */
    var t9 = '이 장은 ' + W + '의 직업·사업 — 일에서 잘하는 것과 맞는 분야를 보는 곳이에요. ' +
      '이 사주는 ' + T('격국') + ' ' + gy + '에 ' + elKo(se) + ' 기운이 ' + pctNum(el[se] || 0) + '%라, ' + (EL_ADJ[se] || '자기 결을 살리는') + ' 쪽 일에서 손에 잘 붙어요. ' +
      '가장 약한 ' + T(wg) + ' ' + pctNum(g[wg] || 0) + '%는 동료나 도구로 채우면 일의 속도가 붙어요.';
    outlines.push(t9);

    /* 10장 HARD ROAST */
    var t10 = '이 장은 ' + W + '의 가차 없는 구조 점검 — 내가 듣기 싫은 말까지 근거와 함께 짚어 주는 곳이에요. ' +
      '이 사주(' + T('격국') + ' ' + gy + ')에서 가장 조심하라고 나온 것은 ‘' + (cFirst || (wg ? wg + ' 쪽의 얇은 기운' : '무리한 밀어붙이기')) + '’ 쪽이에요. ' +
      '쓴소리 뒤에는 ' + T(sg) + ' ' + pctNum(g[sg] || 0) + '%라는 강점이 버티고 있으니, 기분 나쁜 문장보다 고칠 점 하나만 챙겨 가세요.';
    outlines.push(t10);

    /* 11장 인생 흐름 · 대운 */
    var t11 = '이 장은 ' + W + '의 10년마다 바뀌는 큰 계절, ' + T('대운') + '의 흐름을 한눈에 보는 곳이에요. ';
    if (d) {
      var fitTxt = (d.fit && typeof d.fit === 'object') ? (d.fit.verdict || '') : (d.fit || '');
      var th = (typeof d.theme === 'string') ? d.theme : ((d.theme && d.theme.title) || '');
      t11 += '지금은 ' + (d.ageRange || ((d.order || '') + '번째')) + ' ' + (d.ko || '') + ' ' + T('대운') + '으로, 천간은 ' + T(d.stemGod || '') + '·지지는 ' + T(d.branchGod || '') + '이고 분위기는 ‘' + (th || '변화') + '’예요. ';
      t11 += '지금 ' + (d.ageRange || '') + ' ' + (d.ko || '') + ' 대운은 내게 ' + (fitTxt || '고른') + ' 쪽이라 — ' + daeunAdvice(fitTxt) + '.';
    } else {
      t11 += '이 사주는 ' + gy + '에 ' + strTerm + ' ' + score + '점으로, 지금 흐름은 대운 표에서 10년 단위로 확인해요. ' +
        '타고난 ' + elKo(se) + ' 기운 ' + pctNum(el[se] || 0) + '%를 살리는 시기를 표에서 골라 보세요.';
    }
    outlines.push(t11);

    /* 12장 세운 · 월운 · 일진 */
    var t12 = '이 장은 ' + W + '의 해마다 바뀌는 ' + T('세운') + ', 달마다 바뀌는 ' + T('월운') + ', 오늘의 ' + T('일진') + '을 표로 보는 곳이에요. ';
    if (sn) {
      var vd = (sn.fit && typeof sn.fit === 'object') ? (sn.fit.verdict || '') : (sn.fit || '');
      t12 += '2027 ' + (sn.ko || '정미') + '년 세운은 천간 ' + T(sn.stemGod || '') + '·지지 ' + T(sn.branchGod || '') + '으로, ' + T(sg) + ' ' + pctNum(g[sg] || 0) + '%인 이 사주에는 ' + seunVerdict(vd) + '. ';
    } else {
      t12 += '이 사주는 ' + T('격국') + ' ' + gy + '에 ' + T(sg) + ' ' + pctNum(g[sg] || 0) + '%로, 해와 달의 흐름을 표에서 확인해요. ';
    }
    t12 += (goodM && badM)
      ? '기운이 잘 맞는 달은 ' + goodM + ', 조금 조심할 달은 ' + badM + '이라 — ' + T('월운') + '은 절기마다 바뀌니 달력에 적어 두면 좋아요.'
      : '이 사주는 ' + T('월운') + '이 절기마다 바뀌니, 표에서 ' + elKo(se) + ' 기운 ' + pctNum(el[se] || 0) + '%를 살리는 달을 골라 보세요.';
    outlines.push(t12);

    /* 13장 네 질문에 답한다 */
    var t13 = '이 장은 ' + W + '의 가장 궁금한 것을 한 줄로 적으면 2~3문단 답을 만들어 주는 곳이에요. ' +
      '이 사주는 ' + T('격국') + ' ' + gy + '에 ' + T(sg) + ' ' + pctNum(g[sg] || 0) + '%가 강하고 ' + T('용신') + '은 ' + eok + ' 기운이라, 일·돈·관계 질문도 그 바탕 위에서 답이 나와요. ' +
      '외부로 보내지 않고 이 브라우저 안에서만, ' + day + ' 일간과 ' + month + '생을 바탕으로 답해요.';
    outlines.push(t13);

    /* 14장 계산 근거 */
    var t14 = '이 장은 ' + W + '의 결과가 어떻게 나왔는지 — 태어난 시각 보정부터 ' + T('신강') + '·' + T('신약') + ' 점수까지 기준을 적어 둔 곳이에요. ' +
      '이 사주는 ' + day + ' ' + T('일간') + '에 ' + month + ' 출생으로, ' + strTerm + ' ' + score + '점·' + T('격국') + ' ' + gy + '·' + T('용신') + ' ' + (eok ? eok + ' 기운' : '-') + '으로 계산됐어요. ' +
      '쉬운 말로 읽고 싶으면 「쉬운 말만 보기」를 켜면 돼요 — ' + (f.monthKo || '-') + '월 ' + f.dayKo + ' 일간 기준 한자와 퍼센트 표기는 접혀요.';
    outlines.push(t14);

    return outlines;
  }

  function buildIntros(f, st) {
    var texts = introTexts(f, st);
    var out = [];
    for (var i = 0; i < CH_SPECS.length; i++) {
      var spec = CH_SPECS[i];
      var plain = stripMarkers(texts[i]);
      out.push({
        no: spec.no, target: spec.target, title: spec.title,
        tone: ((spec.no - 1) % TONE_N) + 1,
        text: plain,
        html: renderMarkers(texts[i]),
        sentences: plain.split(/(?<=[.!?])\s+/).filter(Boolean)
      });
    }
    return out;
  }

  function introHTML(it) {
    var speak = canSpeak() ? '<button type="button" class="v33-speak" data-v33-speak="' + it.no + '" aria-pressed="false" aria-label="' + esc(it.no + '장 이 장 한눈에 읽어 주기') + '">읽어 주기</button>' : '';
    return '<aside class="v33-intro v33-tone-' + it.tone + '" id="v33Intro-' + esc(it.target) + '" data-v33-ch="' + it.no + '" data-v33-target="' + esc(it.target) + '" aria-label="' + esc(it.no + '장 ' + it.title + ' 이 장 한눈에') + '">' +
      '<div class="v33-intro-head"><span class="v33-intro-kicker"><i aria-hidden="true"></i>이 장 한눈에</span>' + speak + '</div>' +
      '<p class="v33-intro-text">' + it.html + '</p></aside>';
  }

  function insertIntros(view, intros) {
    var n = 0;
    intros.forEach(function (it) {
      var el = null;
      var tmp = document.createElement('div');
      tmp.innerHTML = introHTML(it);
      el = tmp.firstChild;
      if (it.target === 'briefCard') {
        var wrap = document.getElementById('v32Wrap');
        if (wrap) { wrap.insertBefore(el, wrap.firstChild); n++; return; }
        var brief = document.getElementById('briefCard');
        if (brief && brief.parentNode) { brief.parentNode.insertBefore(el, brief); n++; }
        return;
      }
      var node = document.getElementById(it.target);
      if (!node) return;
      var anchor = null;
      if (it.target === 'easyProfile') anchor = node.querySelector('.easy-head');
      else if (it.target === 'roastCard') anchor = node.querySelector('.roast-head');
      else anchor = node.querySelector('.icat-head, .card-title');
      if (anchor && anchor.parentNode === node) node.insertBefore(el, anchor.nextSibling);
      else node.insertBefore(el, node.firstChild);
      n++;
    });
    return n;
  }

  /* ---------- 14장 본문 용어 풀이 알약 ---------- */
  var DECOR_SKIP = 'button, a, input, select, textarea, option, summary, label, script, style, code, .v32-term, .v33-intro, .ch-head, .pillar-board, .chip-row, .ohaeng-legend, .v32-wrap, .v32-story, .v32-story-why, .roast-portrait, .v32-hero, .v32-flow, .v32-cards, .v32-order, .v32-tools, .v32-hide-easy, .v20-sel-tag, .v35-skip';
  var COMPOUND_TERM = { '조후용신': '용신', '억부용신': '용신', '통관용신': '용신' };
  var PART_RE = '(?:부터|까지|처럼|보다|이나|라도|이란|이라는|이다|이에요|입니다|이고|이며|이면|이라서|이지만|이므로|이라고|이라도|이어서|인지|인가요|인데요|인데|이면서|으로|을|를|이|가|은|는|에|의|도|로|와|과|만|요|쯤|씩|쪽|편|격|제|성|화|문|표|별|간|상|내|측|생|차)';
  var termRe = null, termKeyMap = null;

  function escapeRe(s) { return String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
  function buildTermRe() {
    if (termRe) return;
    var terms = (V32 && V32.TERMS) ? V32.TERMS : [];
    var keys = [];
    var seen = {};
    Object.keys(COMPOUND_TERM).forEach(function (k) { if (!seen[k]) { seen[k] = 1; keys.push(k); } });
    terms.forEach(function (t) {
      if (!t || !t.key || t.key.length < 2) return;
      if (!/^[가-힣]+$/.test(t.key)) return;
      if (seen[t.key]) return;
      seen[t.key] = 1; keys.push(t.key);
    });
    keys.sort(function (a, b) { return b.length - a.length; });
    termKeyMap = {};
    keys.forEach(function (k) { termKeyMap[k] = COMPOUND_TERM[k] || k; });
    termRe = new RegExp('(?<![가-힣0-9A-Za-z])(' + keys.map(escapeRe).join('|') + ')(?=(?:[^가-힣]|' + PART_RE + '))', 'g');
  }

  function wrapTermTextNode(node) {
    var text = node.nodeValue || '';
    if (!text || text.length < 2) return 0;
    buildTermRe();
    var re = termRe;
    re.lastIndex = 0;
    var m, last = 0, frag = null;
    while ((m = re.exec(text))) {
      var key = termKeyMap[m[1]];
      if (!key) continue;
      if (!frag) frag = [];
      if (m.index > last) frag.push(document.createTextNode(text.slice(last, m.index)));
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'v32-term v33-term';
      b.setAttribute('data-term', key);
      b.setAttribute('aria-label', key + ' 풀이 보기');
      b.textContent = m[1];
      frag.push(b);
      last = m.index + m[1].length;
    }
    if (!frag) return 0;
    if (last < text.length) frag.push(document.createTextNode(text.slice(last)));
    var parent = node.parentNode;
    if (!parent) return 0;
    var ref = node.nextSibling;
    parent.removeChild(node);
    frag.forEach(function (n) { parent.insertBefore(n, ref); });
    return 1;
  }

  function decorateTerms(root) {
    if (!root) return 0;
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
    var nodes = [], t, wrapped = 0;
    while ((t = walker.nextNode())) {
      if (!t.nodeValue || !t.nodeValue.trim()) continue;
      var p = t.parentElement;
      if (!p || p.closest(DECOR_SKIP)) continue;
      nodes.push(t);
    }
    nodes.forEach(function (n) { try { wrapped += wrapTermTextNode(n); } catch (e) { } });
    return wrapped;
  }

  /* ---------- 쉬운 말만 보기 보완(14장의 남은 한자·%·근거 태그) ---------- */
  var TOKEN_RES = [
    /\([\u4e00-\u9fff]+\)/,
    /[\u4e00-\u9fff]+\s*·\s*/,
    /[\u4e00-\u9fff]+/,
    /\d+(?:\.\d+)?%(?:로|으로|이|가|은|는|을|를|의|도|만|쯤|나)?/,
    /\d+\s*\/\s*\d+/
  ];
  var TOKEN_SKIP = '.v32-story, .v32-story-why, .v32-hero, .v32-flow, .v32-order, .v32-tools, .v33-intro, .v32-term, .v32-hide-easy, script, style, textarea, option, input, select';
  var HANJA_SKIP = '.v32-story-why, .v32-hero, .v32-flow, .v32-order, .v32-tools, .v33-intro, .v32-term, .v32-hide-easy, script, style, textarea, option, input, select';

  function wrapExpertNode(node, onlyHanja) {
    var text = node.nodeValue || '';
    var pats = onlyHanja ? TOKEN_RES.slice(0, 3) : TOKEN_RES;
    var re = new RegExp(pats.map(function (r) { return r.source; }).join('|'), 'g');
    var m, last = 0, frag = null;
    while ((m = re.exec(text))) {
      if (!m[0]) { re.lastIndex++; continue; }
      if (!frag) frag = [];
      if (m.index > last) frag.push(document.createTextNode(text.slice(last, m.index)));
      var sp = document.createElement('data');
      sp.className = 'v32-hide-easy v33-hide-token';
      sp.textContent = m[0];
      frag.push(sp);
      last = m.index + m[0].length;
    }
    if (!frag) return 0;
    if (last < text.length) frag.push(document.createTextNode(text.slice(last)));
    var parent = node.parentNode;
    if (!parent) return 0;
    var ref = node.nextSibling;
    parent.removeChild(node);
    frag.forEach(function (n) { parent.insertBefore(n, ref); });
    return 1;
  }

  function markExpertExtra(view) {
    if (!view) return 0;
    $$('.ev-tags', view).forEach(function (n) {
      if (!n.closest('.v32-story')) n.classList.add('v32-hide-easy');
    });
    var walker = document.createTreeWalker(view, NodeFilter.SHOW_TEXT, null);
    var nodes = [], t, n = 0;
    while ((t = walker.nextNode())) {
      var v = t.nodeValue || '';
      if (!v) continue;
      var p = t.parentElement;
      if (!p) continue;
      if (p.closest('.v32-story')) {
        if (!p.closest(HANJA_SKIP) && /[\u4e00-\u9fff]/.test(v)) nodes.push([t, true]);
        continue;
      }
      if (p.closest(TOKEN_SKIP)) continue;
      if (/[\u4e00-\u9fff]/.test(v) || /%/.test(v) || /\d+\s*\/\s*\d+/.test(v)) nodes.push([t, false]);
    }
    nodes.forEach(function (pair) { try { n += wrapExpertNode(pair[0], pair[1]); } catch (e) { } });
    return n;
  }

  /* ---------- 읽어 주기 ---------- */
  var lastIntros = null, lastView = null, curFacts = null;
  var speakingBtn = null, speakSeq = 0;
  function canSpeak() {
    return !!(global.speechSynthesis && global.SpeechSynthesisUtterance);
  }
  function resetSpeakUI() {
    if (speakingBtn) {
      try { speakingBtn.setAttribute('aria-pressed', 'false'); speakingBtn.textContent = '읽어 주기'; } catch (e) { }
    }
    speakingBtn = null;
    var b = document.getElementById('v32SpeakBtn');
    if (b) { b.setAttribute('aria-pressed', 'false'); b.textContent = '읽어 주기'; }
  }
  function stopSpeak33() {
    speakSeq++;
    try { if (canSpeak()) global.speechSynthesis.cancel(); } catch (e) { }
    resetSpeakUI();
  }
  function speakText(text, btn) {
    if (!canSpeak() || !text) return false;
    try { if (NH.SajuV325 && NH.SajuV325.ttsText) text = NH.SajuV325.ttsText(text); } catch (e) { }
    var seq = ++speakSeq;
    try {
      global.speechSynthesis.cancel();
      var u = new global.SpeechSynthesisUtterance(text);
      u.lang = 'ko-KR'; u.rate = 1; u.pitch = 1;
      u.onend = function () { if (seq === speakSeq) { resetSpeakUI(); } };
      u.onerror = function () { if (seq === speakSeq) { resetSpeakUI(); } };
      resetSpeakUI();
      speakingBtn = btn || null;
      if (speakingBtn) { speakingBtn.setAttribute('aria-pressed', 'true'); speakingBtn.textContent = '멈춤'; }
      var mainBtn = document.getElementById('v32SpeakBtn');
      if (mainBtn) { mainBtn.setAttribute('aria-pressed', 'true'); mainBtn.textContent = '멈춤'; }
      global.speechSynthesis.speak(u);
      return true;
    } catch (e) { resetSpeakUI(); return false; }
  }
  function introByNo(no) {
    if (!lastIntros) return null;
    for (var i = 0; i < lastIntros.length; i++) if (lastIntros[i].no === Number(no)) return lastIntros[i];
    return null;
  }
  function currentIntro() {
    if (!lastIntros || !lastIntros.length) return null;
    var i = 0;
    try {
      if (NH.SajuV19 && NH.SajuV19.mode && NH.SajuV19.mode() === 'paged' && NH.SajuV19.index) i = NH.SajuV19.index() || 0;
    } catch (e) { i = 0; }
    if (i < 0) i = 0;
    if (i > lastIntros.length - 1) i = lastIntros.length - 1;
    return lastIntros[i];
  }
  /* V32 「읽어 주기」가 현재 장의 「이 장 한눈에」 + 이야기를 읽도록 */
  function introTextForView() {
    var it = currentIntro();
    if (!it) return '';
    var view = lastView || document.getElementById('view-result');
    var paged = false;
    try { paged = !!(NH.SajuV19 && NH.SajuV19.mode && NH.SajuV19.mode() === 'paged'); } catch (e) { }
    if (paged && it.no !== 1) return it.text;
    var ch1 = introByNo(1);
    return ch1 ? ch1.text : '';
  }
  function toggleIntroSpeak(no, btn) {
    var it = introByNo(no);
    if (!it) return false;
    if (speakingBtn === btn && speakingBtn && speakingBtn.getAttribute('aria-pressed') === 'true') { stopSpeak33(); return false; }
    return speakText(it.text, btn);
  }

  /* ---------- 동적 영역(질문 답변·대운 상세·로스트) 보완 ---------- */
  var busy = false, observer = null, observerTimer = null;
  function refreshDecor(container) {
    if (!container) return;
    busy = true;
    try {
      decorateTerms(container);
      markExpertExtra(container);
      if (V32 && V32.refreshEasy) V32.refreshEasy();
    } catch (e) { }
    global.setTimeout(function () { busy = false; }, 0);
  }
  function observe(view) {
    if (!global.MutationObserver) return;
    if (observer) { try { observer.disconnect(); } catch (e) { } }
    observer = new global.MutationObserver(function (muts) {
      if (busy) return;
      var hosts = [];
      for (var i = 0; i < muts.length; i++) {
        var t = muts[i].target;
        while (t && t.nodeType !== 1) t = t.parentNode;
        if (t && t.closest && t.closest('#qnaAnswer, #tlDaeunDetail, #roastSections, #roastTop, #roastFinal, .v12-answer')) hosts.push(t);
      }
      if (!hosts.length) return;
      if (observerTimer) global.clearTimeout(observerTimer);
      observerTimer = global.setTimeout(function () {
        busy = true;
        try {
          hosts.forEach(function (h) { decorateTerms(h); markExpertExtra(h); });
          if (V32 && V32.refreshEasy) V32.refreshEasy();
        } catch (e) { }
        global.setTimeout(function () { busy = false; }, 0);
      }, 60);
    });
    observer.observe(view, { childList: true, subtree: true });
  }

  /* ---------- 이벤트(문서 위임) ---------- */
  var delegated = false;
  function bindDelegates() {
    if (delegated || typeof document === 'undefined') return;
    delegated = true;
    document.addEventListener('click', function (ev) {
      var tgt = ev.target;
      if (!tgt || !tgt.closest) return;
      var sp = tgt.closest('.v33-speak');
      if (sp) {
        ev.preventDefault();
        toggleIntroSpeak(sp.getAttribute('data-v33-speak'), sp);
        return;
      }
      var term = tgt.closest('.v32-term');
      if (term && !term.closest('#v32Wrap') && !term.closest('.v34-story') && !term.closest('.v14-report')) {
        ev.preventDefault();
        var key = term.getAttribute('data-term');
        if (key && V32 && V32.openTerm) V32.openTerm(key);
        return;
      }
      if (tgt.closest('#pgPrev, #pgNext, #pgFootPrev, #pgFootNext, #pgSheetList, #v32BarMore, #tocList .toc-item')) {
        stopSpeak33();
        return;
      }
      if (tgt.closest('[data-view], [data-view-toc]')) stopSpeak33();
    }, false);
  }

  /* ---------- 결과 화면 적용 ---------- */
  function enhance(view, r, a, interp, tl, storySt) {
    view = view || document.getElementById('view-result');
    if (!view || !r || !V32) return null;
    var ny = null;
    try { if (NH.SajuNewYear) ny = NH.SajuNewYear.build(r, a); } catch (e) { ny = null; }
    var st = storySt || null;
    if (!st) { try { st = V32.story(r, a, interp, tl, ny); } catch (e) { st = null; } }
    var f = enrich((st && st.facts) ? st.facts : factsFor(r, a, interp, tl, ny), r);
    lastView = view; curFacts = f;

    $$('.v33-intro', view).forEach(function (n) { if (n.parentNode) n.parentNode.removeChild(n); });
    var intros = buildIntros(f, st);
    lastIntros = intros;
    insertIntros(view, intros);

    busy = true;
    var stats = { terms: 0, tokens: 0 };
    try {
      stats.terms = decorateTerms(view);
      stats.tokens = markExpertExtra(view);
      if (V32.refreshEasy) V32.refreshEasy();
    } catch (e) { }
    bindDelegates();
    observe(view);
    global.setTimeout(function () { busy = false; }, 0);
    if (NH.SajuV19 && NH.SajuV19.refresh) { try { NH.SajuV19.refresh(); } catch (e) { } }
    return { intros: intros, stats: stats, facts: f };
  }

  function onViewChange(viewName) {
    if (viewName !== 'result') stopSpeak33();
  }

  function init() {
    if (typeof document === 'undefined') return;
    bindDelegates();
  }

  NH.SajuV33 = {
    VERSION: VERSION,
    NEW_TERMS: NEW_TERMS,
    CH_SPECS: CH_SPECS,
    factsFor: factsFor,
    buildIntros: buildIntros,
    intros: function (f, storyN) { return buildIntros(f, { paragraphs: new Array(storyN || 7) }); },
    introHTML: introHTML,
    decorateTerms: decorateTerms,
    markExpertExtra: markExpertExtra,
    enhance: enhance,
    onViewChange: onViewChange,
    toggleIntroSpeak: toggleIntroSpeak,
    introTextForView: introTextForView,
    stopSpeak: stopSpeak33,
    canSpeak: canSpeak,
    currentIntro: currentIntro,
    _internal: { introTexts: introTexts, enrich: enrich, termKeyOfStrength: termKeyOfStrength }
  };

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
  }
})(typeof window !== 'undefined' ? window : globalThis);
