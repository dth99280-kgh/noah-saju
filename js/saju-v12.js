/* NOAH SAJU — v1.2 후속 기능 모듈
 * ------------------------------------------------------------------
 *   NOAH.SajuV12
 *     invite    궁합 초대 링크: 출생 정보를 URL 해시에만 담는 서버 없는 링크
 *               encode/decode/buildUrl/readHash/summary/readPerson
 *     evidence  해석 문장 옆에 붙는 짧은 근거 태그(계산 근거 패널 데이터 재사용)
 *     question  「네 질문에 답한다」 — 한 줄 질문을 기존 계산·해석으로 2~3문단 답변
 *     zodiac    첫 화면 12띠 한 줄 맛보기 (태어난 해 지지 하나만 사용)
 *     notice    기간 제한 없음 · 겁주지 않기 원칙 문구
 *
 * 새 계산 엔진을 만들지 않는다. 만세력·구조 분석·해석·신년운세 결과를 문장으로
 * 다시 엮기만 하고, 모든 문장 옆에 어떤 값에서 나왔는지 짧은 태그를 붙인다.
 * 입력 정보는 어디로도 보내지 않는다(외부 호출 없음).
 */
(function (global) {
  'use strict';

  var NH = global.NOAH || (global.NOAH = {});
  var MR = NH.Manseryeok;
  var SA = NH.SajuAnalysis;
  var Lunar = NH.Lunar;
  var TZ = NH.Timezone;
  var VERSION = '2.3.0';

  var EL_HANJA = { 목: '木', 화: '火', 토: '土', 금: '金', 수: '水' };
  var EL_ORDER = ['목', '화', '토', '금', '수'];

  /* ---------- 유틸 ---------- */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function n1(v) { return Math.round((v || 0) * 10) / 10; }
  function p1(v) { return n1(v).toFixed(1) + '%'; }
  function trim(s, max) {
    s = String(s == null ? '' : s);
    return s.length > max ? s.slice(0, max - 1) + '…' : s;
  }
  function utf8Bytes(str) {
    var out = [], i, c, c2, cp;
    for (i = 0; i < str.length; i++) {
      c = str.charCodeAt(i);
      if (c < 0x80) out.push(c);
      else if (c < 0x800) { out.push(0xc0 | (c >> 6), 0x80 | (c & 63)); }
      else if (c >= 0xd800 && c <= 0xdbff) {
        c2 = str.charCodeAt(++i);
        cp = 0x10000 + ((c - 0xd800) << 10) + (c2 - 0xdc00);
        out.push(0xf0 | (cp >> 18), 0x80 | ((cp >> 12) & 63), 0x80 | ((cp >> 6) & 63), 0x80 | (cp & 63));
      } else { out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63)); }
    }
    return out;
  }
  function bytesToString(bytes) {
    var s = '', i;
    for (i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
    return s;
  }
  function stringToUtf8(bin) {
    var out = '', i = 0, b, cp;
    while (i < bin.length) {
      b = bin.charCodeAt(i++);
      if (b < 0x80) out += String.fromCharCode(b);
      else if (b >= 0xc0 && b < 0xe0) {
        out += String.fromCharCode(((b & 31) << 6) | (bin.charCodeAt(i++) & 63));
      } else if (b >= 0xe0 && b < 0xf0) {
        out += String.fromCharCode(((b & 15) << 12) | ((bin.charCodeAt(i++) & 63) << 6) | (bin.charCodeAt(i++) & 63));
      } else {
        cp = ((b & 7) << 18) | ((bin.charCodeAt(i++) & 63) << 12) | ((bin.charCodeAt(i++) & 63) << 6) | (bin.charCodeAt(i++) & 63);
        cp -= 0x10000;
        out += String.fromCharCode(0xd800 + (cp >> 10), 0xdc00 + (cp & 1023));
      }
    }
    return out;
  }
  function toB64Url(bytes) {
    var bin = bytesToString(bytes);
    var b64 = (typeof global.btoa === 'function') ? global.btoa(bin)
      : (typeof Buffer !== 'undefined' ? Buffer.from(bin, 'binary').toString('base64') : '');
    return b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function fromB64Url(s) {
    var b64 = String(s || '').replace(/-/g, '+').replace(/_/g, '/');
    while (b64.length % 4) b64 += '=';
    var bin;
    try {
      bin = (typeof global.atob === 'function') ? global.atob(b64)
        : (typeof Buffer !== 'undefined' ? Buffer.from(b64, 'base64').toString('binary') : '');
    } catch (e) { return null; }
    if (!bin) return null;
    try { return stringToUtf8(bin); } catch (e2) { return null; }
  }
  function checksum(str) {
    var h = 5381;
    for (var i = 0; i < str.length; i++) h = ((h * 33) ^ str.charCodeAt(i)) >>> 0;
    return ('0000' + h.toString(16).toUpperCase()).slice(-4);
  }

  /* ================================================================
   * 1) 궁합 초대 링크
   * ================================================================ */
  var INVITE_PREFIX = 'invite=';
  var INVITE_VERSION = 1;
  var INVITE_MAX_NICK = 12;

  function personOf(input) {
    /* 궁합 계산에 필요한 최소 항목만 남긴다. 이름·메모·질문은 담지 않는다. */
    var p = input || {};
    var cal = p.calendar === 'lunar' ? 'lunar' : 'solar';
    var unknown = !!p.unknownTime;
    return {
      calendar: cal,
      leap: cal === 'lunar' ? !!p.leap : false,
      year: p.year != null ? parseInt(p.year, 10) : null,
      month: p.month != null ? parseInt(p.month, 10) : null,
      day: p.day != null ? parseInt(p.day, 10) : null,
      hour: unknown ? null : (p.hour != null ? parseInt(p.hour, 10) : null),
      minute: unknown ? null : (p.minute != null ? parseInt(p.minute, 10) : 0),
      unknownTime: unknown,
      gender: p.gender === 'female' ? 'female' : 'male',
      regionId: (p.regionId || 'KR').slice(0, 8),
      cityId: (p.cityId || 'seoul').slice(0, 16),
      applyTST: !!p.applyTST,
      useDst: !!p.useDst,
      jaSiMode: p.jaSiMode === 'ya' ? 'ya' : 'jo'
    };
  }

  function packPerson(person, nickname) {
    var p = personOf(person);
    var o = {
      v: INVITE_VERSION,
      c: p.calendar === 'lunar' ? 'l' : 's',
      y: p.year, m: p.month, d: p.day,
      g: p.gender === 'female' ? 'f' : 'm',
      r: p.regionId, t: p.cityId,
      j: p.jaSiMode === 'ya' ? 'y' : 'o'
    };
    if (p.leap) o.l = 1;
    if (p.unknownTime) o.u = 1;
    else { o.h = p.hour; o.i = p.minute; }
    if (p.applyTST) o.s = 1;
    if (p.useDst) o.z = 1;
    var nick = String(nickname == null ? '' : nickname).trim();
    if (nick) o.n = nick.slice(0, INVITE_MAX_NICK);
    return o;
  }

  function encode(person, nickname) {
    var packed = packPerson(person, nickname);
    var json = JSON.stringify(packed);
    return INVITE_VERSION + '-' + toB64Url(utf8Bytes(json)) + '-' + checksum(json);
  }

  function decode(token) {
    var raw = String(token == null ? '' : token).trim();
    if (!raw) return { ok: false, error: '링크에 초대 정보가 없습니다.' };
    var parts = raw.split('-');
    if (parts.length !== 3) return { ok: false, error: '초대 링크 형식이 올바르지 않습니다.' };
    if (parseInt(parts[0], 10) !== INVITE_VERSION) {
      return { ok: false, error: '이 앱 버전에서 읽을 수 없는 초대 링크입니다.' };
    }
    var json;
    try { json = fromB64Url(parts[1]); } catch (e) { json = null; }
    if (!json) return { ok: false, error: '초대 링크가 손상되었습니다. 링크를 다시 받아 주세요.' };
    if (checksum(json) !== parts[2].toUpperCase()) {
      return { ok: false, error: '초대 링크가 일부 잘렸거나 손상되었습니다. 링크 전체를 다시 복사해 주세요.' };
    }
    var o;
    try { o = JSON.parse(json); } catch (e) { o = null; }
    if (!o || typeof o !== 'object') return { ok: false, error: '초대 정보를 읽지 못했습니다.' };

    var y = parseInt(o.y, 10), m = parseInt(o.m, 10), d = parseInt(o.d, 10);
    var cal = o.c === 'l' ? 'lunar' : 'solar';
    var unknown = !!o.u;
    var hour = unknown ? null : parseInt(o.h, 10);
    var minute = unknown ? null : parseInt(o.i, 10);
    if (!y || y < 1900 || y > 2050 || !m || m < 1 || m > 12 || !d || d < 1) {
      return { ok: false, error: '초대 링크의 생년월일 범위가 맞지 않습니다(1900~2050년).' };
    }
    if (cal === 'solar') {
      if (Lunar && Lunar.checkSolar && Lunar.checkSolar(y, m, d)) return { ok: false, error: '초대 링크의 날짜가 실제 달력에 없습니다.' };
    } else {
      if (Lunar && Lunar.checkLunar && Lunar.checkLunar(y, m, d, !!o.l)) return { ok: false, error: '초대 링크의 음력 날짜가 실제 달력에 없습니다.' };
    }
    if (!unknown && (isNaN(hour) || hour < 0 || hour > 23 || isNaN(minute) || minute < 0 || minute > 59)) {
      return { ok: false, error: '초대 링크의 출생시간이 범위를 벗어났습니다.' };
    }
    var person = {
      calendar: cal,
      leap: cal === 'lunar' ? !!o.l : false,
      year: y, month: m, day: d,
      hour: unknown ? null : hour,
      minute: unknown ? null : minute,
      unknownTime: unknown,
      gender: o.g === 'f' ? 'female' : 'male',
      regionId: o.r || 'KR',
      cityId: o.t || 'seoul',
      applyTST: !!o.s,
      useDst: !!o.z,
      jaSiMode: o.j === 'y' ? 'ya' : 'jo'
    };
    /* 지역 id가 목록에 없으면 한국 서울로 되돌리되, 조용히 넘기지 않고 알린다. */
    var regionFixed = false;
    if (TZ && TZ.findCountry) {
      var c = TZ.findCountry(person.regionId);
      if (!c) { person.regionId = 'KR'; regionFixed = true; }
      else {
        var hasCity = c.cities.some(function (x) { return x.id === person.cityId; });
        if (!hasCity) { person.cityId = c.cities[0].id; regionFixed = true; }
      }
    }
    return {
      ok: true, person: person, nickname: o.n ? String(o.n).slice(0, INVITE_MAX_NICK) : '',
      regionFixed: regionFixed
    };
  }

  function buildUrl(person, nickname) {
    var token = encode(person, nickname);
    var loc = global.location || {};
    var base = '';
    if (loc.origin && loc.origin !== 'null' && loc.pathname) base = loc.origin + loc.pathname;
    else if (loc.href) base = String(loc.href).split('#')[0];
    return base + '#invite=' + token;
  }

  function readHash(hash) {
    var h = hash != null ? String(hash) : String((global.location && global.location.hash) || '');
    h = h.replace(/^#/, '');
    if (h.indexOf(INVITE_PREFIX) !== 0) return null;
    var token = h.slice(INVITE_PREFIX.length);
    var cut = token.indexOf('&');
    if (cut >= 0) token = token.slice(0, cut);
    return decodeTokenSafe(token);
  }
  function decodeTokenSafe(token) {
    try { return decode(token); } catch (e) { return { ok: false, error: '초대 링크를 읽는 중 오류가 났습니다.' }; }
  }

  function regionName(person) {
    if (!TZ || !TZ.findCountry) return '';
    var c = TZ.findCountry(person.regionId);
    if (!c) return '';
    var city = c.cities.filter(function (x) { return x.id === person.cityId; })[0];
    return c.name + ' ' + (city ? city.name : '');
  }

  /* 사람이 읽는 초대 정보 한 줄 (이름·메모는 원래 담기지 않는다) */
  function summary(person) {
    if (!person) return '';
    var date = (person.calendar === 'lunar' ? '음력 ' : '양력 ') +
      person.year + '-' + pad2(person.month) + '-' + pad2(person.day) + (person.leap ? ' (윤달)' : '');
    var time = person.unknownTime ? '시간 모름' : pad2(person.hour) + ':' + pad2(person.minute);
    return date + ' · ' + time + ' · ' + (person.gender === 'female' ? '여성' : '남성') +
      (regionName(person) ? ' · ' + regionName(person) : '');
  }

  /* 폼 입력 DOM을 읽어 사람 정보로 (궁합 화면의 readPersonForm과 같은 규칙) */
  function readPerson(prefix, doc) {
    var d = doc || global.document;
    if (!d) return null;
    function val(id) {
      var el = d.getElementById(id);
      return el ? el.value : '';
    }
    function checked(id) {
      var el = d.getElementById(id);
      return !!(el && el.checked);
    }
    function radio(name) {
      var els = d.querySelectorAll ? d.querySelectorAll('input[name="' + name + '"]:checked') : [];
      return els && els.length ? els[0].value : null;
    }
    var unknown = checked(prefix + '_unknown');
    var cal = radio(prefix + '_calendar') || 'solar';
    var num = function (v) { var n = parseInt(v, 10); return isNaN(n) ? null : n; };
    return {
      calendar: cal,
      leap: cal === 'lunar' && checked(prefix + '_leap'),
      year: num(val(prefix + '_year')),
      month: num(val(prefix + '_month')),
      day: num(val(prefix + '_day')),
      hour: unknown ? null : num(val(prefix + '_hour')),
      minute: unknown ? null : num(val(prefix + '_minute')),
      unknownTime: unknown,
      gender: radio(prefix + '_gender') || 'male',
      regionId: val(prefix + '_country') || 'KR',
      cityId: val(prefix + '_city') || 'seoul',
      applyTST: checked(prefix + '_tst'),
      useDst: checked(prefix + '_dst'),
      jaSiMode: 'jo'
    };
  }

  function inviteCardHTML(opts) {
    opts = opts || {};
    var a = opts.a || null, b = opts.b || null;
    var html = '<div class="card v12-invite" id="compatInviteCard">';
    html += '<div class="card-title"><h2>궁합 초대 링크</h2><span class="hint">서버 없이 링크 안에만</span></div>';
    html += '<p class="notice" style="margin-top:0"><b>링크에 생일 정보가 담기며, 어디에도 전송·저장되지 않습니다.</b> 받은 사람이 링크를 열면 자기 정보만 넣고 바로 궁합을 볼 수 있어요. 이름·메모는 담기지 않습니다.</p>';
    html += '<div class="field"><label for="inviteNick">보내는 사람 별명 (선택)</label>' +
      '<input type="text" id="inviteNick" maxlength="' + INVITE_MAX_NICK + '" autocomplete="off" placeholder="예: 기헌">' +
      '<span class="desc">받은 사람 화면에 “○○님이 궁합을 청했어요”로 보입니다. 비우면 “누군가”로 표시됩니다.</span></div>';
    html += '<div class="v12-invite-actions">';
    if (a) html += '<button class="btn small" type="button" data-invite-person="ca">' + esc(a.label + ' 정보로 초대 링크') + '</button>';
    if (b) html += '<button class="btn ghost small" type="button" data-invite-person="cb">' + esc(b.label + ' 정보로 답장 링크') + '</button>';
    html += '</div>';
    html += '<div class="inline-error" id="inviteError" role="alert"></div>';
    html += '<div class="v12-invite-out" id="inviteOut" hidden>' +
      '<label for="inviteUrl">복사할 링크</label>' +
      '<input type="text" id="inviteUrl" readonly>' +
      '<div class="row"><button class="btn primary small" type="button" id="inviteCopy">링크 복사</button>' +
      '<button class="btn ghost small" type="button" id="inviteOpen">미리 열어 보기</button></div>' +
      '<p class="note" id="inviteNote"></p></div>';
    html += '</div>';
    return html;
  }

  function inviteBannerHTML(inv) {
    var who = inv && inv.nickname ? esc(inv.nickname) + '님이' : '누군가';
    var html = '<div class="card v12-invite-banner" id="compatInviteBanner">';
    html += '<div class="v12-banner-k">궁합 초대</div>';
    html += '<h2>' + who + ' 궁합을 청했어요</h2>';
    if (inv && inv.person) {
      html += '<p class="v12-invite-meta">초대한 사람 — ' + esc(summary(inv.person)) + '</p>';
    }
    html += '<p class="notice">아래 B 칸에 <b>내 출생 정보</b>만 넣고 “궁합 보기”를 누르면 바로 결과가 나옵니다. 초대 정보는 링크를 연 이 브라우저 밖으로 나가지 않으며, 저장되지 않습니다.</p>';
    if (inv && inv.regionFixed) html += '<p class="notice v12-warn">링크의 출생지역을 이 앱에서 알아보지 못해 한국 서울로 맞췄습니다. 결과 위 “초대 정보 고치기”에서 확인해 주세요.</p>';
    html += '<button class="btn ghost small" type="button" id="inviteEditToggle">초대 정보 고치기</button>';
    html += '</div>';
    return html;
  }

  function inviteErrorMessage(err) {
    return '<div class="card v12-invite-error" id="compatInviteError"><div class="card-title"><h2>초대 링크를 열 수 없어요</h2></div>' +
      '<p class="notice" style="margin-top:0">' + esc(err || '링크가 손상되었습니다.') + '</p>' +
      '<p class="notice">궁합은 아래에서 두 사람의 생년월일을 직접 넣어도 볼 수 있습니다. 링크를 보낸 사람에게 <b>링크 전체</b>를 다시 복사해 달라고 해 보세요.</p></div>';
  }

  /* ================================================================
   * 2) 근거 태그
   * ================================================================ */
  function factsOf(result, analysis) {
    if (!result || !analysis) return null;
    var els = (analysis.elementPower || []).slice().sort(function (x, y) { return y.ratio - x.ratio; });
    return {
      dayKo: result.dayMaster.stemKo,
      dayHanja: result.dayMaster.stemHanja,
      dayEl: result.dayMaster.element,
      monthKo: result.pillars.month ? result.pillars.month.branchKo : '',
      strength: analysis.strength.traditional,
      modern: analysis.strength.modern,
      gyeok: analysis.gyeokguk ? analysis.gyeokguk.name : '',
      yong: analysis.yongsin && analysis.yongsin.eokbu ? analysis.yongsin.eokbu : null,
      top: els[0] || null,
      low: els[els.length - 1] || null
    };
  }

  function baseTags(result, analysis) {
    var f = factsOf(result, analysis);
    if (!f) return [];
    var out = [];
    out.push('일간 ' + f.dayKo + '·' + f.dayEl);
    if (f.monthKo) out.push('월령 ' + f.monthKo + '월');
    out.push(f.strength.label + ' ' + f.strength.score);
    if (f.top) out.push('오행 ' + f.top.element + ' ' + p1(f.top.ratio));
    if (f.low && f.low.element !== f.top.element) out.push('오행 ' + f.low.element + ' ' + p1(f.low.ratio));
    return out;
  }

  /* 성질 카드의 항목(k)에 맞는 태그 하나 */
  function pointTag(k, result, analysis) {
    var f = factsOf(result, analysis);
    if (!f) return '';
    var s = String(k || '');
    if (/바탕|성격/.test(s)) return '일간 ' + f.dayKo + ' ' + EL_HANJA[f.dayEl] + ' ' + f.dayEl;
    if (/균형|힘/.test(s)) return f.strength.label + ' ' + f.strength.score + '/100';
    if (/센 기운|강한/.test(s) && f.top) return '오행 ' + f.top.element + ' ' + p1(f.top.ratio);
    if (/약한 기운|부족/.test(s) && f.low) return '오행 ' + f.low.element + ' ' + p1(f.low.ratio);
    if (/격국/.test(s) && f.gyeok) return '격국 ' + f.gyeok;
    if (/용신|맞는 기운/.test(s) && f.yong) return '용신 ' + f.yong.element;
    return '';
  }

  /* 명리 근거 문장(basis/evidence)을 짧은 태그로 */
  function compactTag(text) {
    var s = String(text || '').trim();
    if (!s) return '';
    var m;
    if ((m = s.match(/일간\s+(\S+)\s+(\S+)/))) return '일간 ' + m[2] + '·' + m[1];
    if ((m = s.match(/월령\s*([가-힣]+월)/))) return '월령 ' + m[1];
    if ((m = s.match(/(신강|신약|중화)[^\d]*(\d+)\s*\/\s*100/))) return m[1] + ' ' + m[2];
    if ((m = s.match(/오행\s*(목|화|토|금|수)\s*([\d.]+)\s*%/))) return '오행 ' + m[1] + ' ' + m[2] + '%';
    if ((m = s.match(/격국\s*(\S+)/))) return '격국 ' + m[1];
    if ((m = s.match(/(?:억부|조후|통관)\s*용신\s*([목화토금수])/))) return '용신 ' + m[1];
    if ((m = s.match(/일지\s*(\S+)/))) return '일지 ' + m[1];
    if ((m = s.match(/(비겁|인성|식상|재성|관성)\s*([\d.]+)\s*%/))) return m[1] + ' ' + m[2] + '%';
    if ((m = s.match(/세운[^)]*?([가-힣]{2})\(/))) return '세운 ' + m[1];
    return trim(s.replace(/\s+/g, ' '), 16);
  }

  function itemTags(it, result, analysis, max) {
    var out = [], seen = {};
    var src = (it && it.basis && it.basis.length) ? it.basis : (it && it.evidence ? [it.evidence] : []);
    src.forEach(function (s) {
      var t = compactTag(s);
      if (t && !seen[t]) { seen[t] = 1; out.push(t); }
    });
    if (!out.length) out = baseTags(result, analysis);
    return out.slice(0, max || 2);
  }

  function tagHTML(tags, cls) {
    if (!tags || !tags.length) return '';
    return '<span class="ev-tags ' + (cls || '') + '">' + tags.map(function (t) {
      return '<span class="ev-tag">' + esc(t) + '</span>';
    }).join('') + '</span>';
  }

  /* ================================================================
   * 3) 질문 한 줄 → 「네 질문에 답한다」
   * ================================================================ */
  var TOPICS = [
    {
      key: 'work', label: '일·직장', cat: 'career', point: '일',
      words: ['이직', '직장', '회사', '커리어', '취업', '진로', '승진', '퇴사', '창업', '사업', '면접', '업무', '알바', '공무원', '연봉', '부업'],
      q: '일은 어떻게 풀릴까요',
      lead: '일·직장 쪽으로 읽어 볼게요.'
    },
    {
      key: 'love', label: '연애·결혼', cat: 'love', point: '사랑',
      words: ['연애', '사랑', '결혼', '재회', '이별', '썸', '짝', '배우자', '남친', '여친', '애인', '소개팅', '고백', '결별'],
      q: '연애는 어떻게 흘러갈까요',
      lead: '연애·결혼 쪽으로 읽어 볼게요.'
    },
    {
      key: 'money', label: '돈·재물', cat: 'wealth', point: '돈',
      words: ['돈', '재물', '재산', '투자', '월급', '빚', '대출', '부동산', '주식', '수입', '지출', '돈벌', '금전'],
      q: '돈은 어떻게 다뤄야 할까요',
      lead: '돈·재물 쪽으로 읽어 볼게요.'
    },
    {
      key: 'health', label: '건강·생활', cat: null, point: '건강',
      words: ['건강', '몸', '잠', '불면', '병원', '체력', '다이어트', '수면', '피로', '스트레스', '운동'],
      q: '건강은 어떻게 챙겨야 할까요',
      lead: '건강·생활 쪽으로 읽어 볼게요.'
    },
    {
      key: 'study', label: '공부·시험', cat: 'strengths', point: '일',
      words: ['공부', '시험', '합격', '수능', '자격증', '유학', '대학', '학업', '논문', '면접시험'],
      q: '공부·시험은 어느 쪽으로 힘을 쓰면 좋을까요',
      lead: '공부·시험 쪽으로 읽어 볼게요.'
    },
    {
      key: 'relation', label: '인간관계', cat: 'relation', point: '사랑',
      words: ['친구', '인간관계', '가족', '부모', '동료', '사람', '관계', '손절', '모임', '형제', '자녀'],
      q: '사람 사이는 어떻게 풀릴까요',
      lead: '인간관계 쪽으로 읽어 볼게요.'
    },
    {
      key: 'general', label: '전체 흐름', cat: 'personality', point: '일',
      words: [],
      q: '지금 내 사주에서 제일 중요한 건 뭘까요',
      lead: '질문에서 특정 주제를 찾지 못해, 사주 전체 흐름으로 답할게요.'
    }
  ];

  function detectTopic(q) {
    var s = String(q || '');
    var best = null, bestScore = 0;
    TOPICS.forEach(function (t) {
      var score = 0;
      t.words.forEach(function (w) { if (w && s.indexOf(w) >= 0) score += w.length; });
      if (score > bestScore) { bestScore = score; best = t; }
    });
    return best || TOPICS[TOPICS.length - 1];
  }
  function topicOf(key) {
    var found = null;
    TOPICS.forEach(function (t) { if (t.key === key) found = t; });
    return found || TOPICS[TOPICS.length - 1];
  }

  function catOf(interp, key) {
    if (!interp || !interp.categories) return null;
    var found = null;
    interp.categories.forEach(function (c) { if (c.key === key) found = c; });
    return found;
  }

  function nyFor(result, analysis, opts) {
    if (opts && opts.ny) return opts.ny;
    var NY = NH.SajuNewYear;
    if (!NY || !result || !analysis) return null;
    try { return NY.build(result, analysis); } catch (e) { return null; }
  }

  function seunTags(ny) {
    if (!ny || !ny.seun) return [];
    var out = [];
    out.push(ny.seun.year + ' ' + ny.seun.ko + ' ' + (ny.seun.stemGod || ''));
    if (ny.card && ny.card.goodLabel) out.push('좋은 달 ' + ny.card.goodLabel.split(' · ')[0]);
    return out;
  }

  /* 질문 한 줄 → 2~3문단 답변 (기존 계산·해석만 사용) */
  function answer(result, analysis, interp, question, opts) {
    opts = opts || {};
    if (!result || !analysis) return null;
    var q = String(question == null ? '' : question).trim();
    var topic = detectTopic(q);
    var cat = catOf(interp, topic.cat);
    var f = factsOf(result, analysis);
    var ny = nyFor(result, analysis, opts);
    var tl = opts.timeline || null;
    var paras = [];

    /* 1문단 — 지금 구조 */
    var p1 = [];
    p1.push('타고난 힘은 ' + f.strength.label + '(' + f.strength.score + '/100)이고, ' +
      f.top.element + ' 기운이 ' + p1f(f.top.ratio) + '로 제일 세요. ' +
      f.low.element + ' 기운은 ' + p1f(f.low.ratio) + '로 가장 적습니다.');
    if (f.gyeok) p1.push('성격 유형은 ' + f.gyeok + '으로, ' + gyeokPlain(f.gyeok, f) + '이에요.');
    if (cat && cat.items && cat.items[0] && cat.items[0].easy) {
      p1.push(cat.items[0].easy.line);
    }
    paras.push({ key: 'structure', title: '지금 구조에서', text: p1.join(' '),
      tags: [ '일간 ' + f.dayKo + '·' + f.dayEl, f.strength.label + ' ' + f.strength.score, '오행 ' + f.top.element + ' ' + p1f(f.top.ratio) ] });

    /* 2문단 — 시기 */
    var p2 = [];
    if (ny && ny.seun) {
      var verdict = ny.seun.fit ? ny.seun.fit.verdict : '';
      p2.push('2027 정미년은 ' + (ny.seun.fit && ny.seun.fit.easyLine ? ny.seun.fit.easyLine : verdict + ' 기운이 오는 해입니다.'));
      var good = (ny.goodMonths || []).map(function (m) { return m.label; });
      var bad = (ny.badMonths || []).map(function (m) { return m.label; });
      if (good.length) p2.push('그중 ' + good.join(' · ') + '이 편한 달이고,');
      if (bad.length) p2.push(bad.join(' · ') + '은 힘이 새기 쉬운 달이에요.');
      var pt = (ny.points || []).filter(function (x) { return x.key === topic.point; })[0];
      if (pt && pt.text) p2.push(topic.point + ' 쪽으로는 “' + pt.text + '”');
    } else {
      p2.push('이번 해 운세는 계산하지 못했습니다. 아래 할 일만 참고해 주세요.');
    }
    if (tl && tl.daeun && tl.daeun.current) {
      var cur = tl.daeun.current;
      if (cur.ko) p2.push('지금은 ' + (cur.ageRange || '') + ' ' + cur.ko + ' 대운 흐름 위에 있어요.');
    }
    paras.push({ key: 'timing', title: '앞으로의 시기', text: p2.join(' '), tags: seunTags(ny) });

    /* 3문단 — 할 것 */
    var acts = [];
    if (cat && cat.items) {
      cat.items.forEach(function (it) {
        if (it.easy && it.easy.tip) acts.push(it.easy.tip);
      });
    }
    if (ny && ny.word && ny.word.actions) ny.word.actions.slice(0, 2).forEach(function (a) { acts.push(a); });
    var seen = {}, uniq = [];
    acts.forEach(function (a) { if (a && !seen[a]) { seen[a] = 1; uniq.push(a); } });
    uniq = uniq.slice(0, 3).map(function (x) { return String(x || '').replace(/[.!?\s]+$/, ''); }).filter(Boolean);
    if (!uniq.length) uniq = ['오늘 할 일을 한 줄로 적고, 그 한 줄만 끝내기'];
    /* v2.4 — 조언 문장이 이미 마침표로 끝나는 경우 '..'가 찍히던 것을 정리했다. */
    paras.push({
      key: 'action', title: '그래서 이렇게',
      text: '말로만 정하지 말고 하나씩 해 보세요. ' + uniq.join(' / ') + '.',
      tags: [topic.label]
    });

    return {
      topic: topic.key, topicLabel: topic.label, question: q || topic.q, lead: topic.lead,
      paragraphs: paras,
      note: '이 답은 위 계산값과 이미 만든 해석 문장을 규칙으로 엮은 것입니다. 건강·돈·시험 결과 같은 사건을 단정하지 않습니다.',
      basis: '근거: ' + ['일간·월령·힘의 세기·오행 비율', ny ? '2027 세운·12달 월운' : null, cat ? topic.label + ' 해석 항목' : null].filter(Boolean).join(' · ') + ' (모두 이 브라우저에서 계산)'
    };
  }
  function p1f(v) { return n1(v).toFixed(1) + '%'; }
  function topicLabelPhrase(t) {
    return ({ work: '일에서는', love: '연애에서는', money: '돈에서는', health: '몸에서는', study: '공부에서는', relation: '사람 사이에서는', general: '성격에서는' })[t.key] || '여기에서는';
  }
  function gyeokPlain(name, f) {
    var map = {
      '편재격': '현실의 숫자와 실속을 먼저 보는 쪽', '정재격': '안정된 수입과 계획을 쌓는 쪽',
      '편관격': '압박을 견디며 책임을 지는 쪽', '정관격': '규칙과 절차를 지키는 쪽',
      '정인격': '배우고 정리해 자기 것으로 만드는 쪽', '편인격': '남다른 관점으로 파고드는 쪽',
      '식신격': '편하게 만들어 내고 나누는 쪽', '상관격': '재주를 드러내고 판을 흔드는 쪽',
      '비견격': '내 힘으로 밀어붙이는 쪽', '겁재격': '경쟁 속에서 힘을 쓰는 쪽',
      '건록격': '내 자리에서 힘을 쓰는 쪽', '양인격': '강하게 밀어붙이는 쪽'
    };
    if (map[name]) return map[name];
    if (f && f.top) return f.top.element + ' 기운을 중심으로 쓰는 쪽';
    return '자기 기운을 중심으로 쓰는 쪽';
  }

  var CHIPS = ['이직해도 될까', '연애는 언제쯤', '돈을 어떻게 모을까', '건강은 괜찮을까', '시험 합격할 수 있을까', '사람 관계가 힘들어'];

  function questionCardHTML() {
    var html = '<div class="card v12-qna" id="qnaCard">';
    html += '<div class="card-title"><h2>네 질문에 답한다</h2><span class="hint">한 줄이면 충분해요</span></div>';
    html += '<p class="notice" style="margin-top:0">지금 가장 궁금한 것을 한 줄로 적어 주세요. 위에서 계산한 값과 해석만으로 2~3문단으로 답합니다. <b>외부로 보내지 않고 이 브라우저 안에서만 계산합니다.</b></p>';
    html += '<div class="field"><label for="qnaInput">가장 궁금한 것 한 줄</label>' +
      '<input type="text" id="qnaInput" maxlength="80" autocomplete="off" placeholder="예: 이직해도 될까?">' +
      '<span class="desc">이직·연애·돈·건강·공부·인간관계 중 하나가 들어가면 그 주제로 답합니다.</span></div>';
    html += '<div class="v12-chips" id="qnaChips">' + CHIPS.map(function (c) {
      return '<button type="button" class="v12-chip" data-q="' + esc(c) + '">' + esc(c) + '</button>';
    }).join('') + '</div>';
    html += '<button class="btn primary block" type="button" id="qnaRun">답변 보기</button>';
    html += '<div class="inline-error" id="qnaError" role="alert"></div>';
    html += '<div id="qnaAnswer" class="v12-answer" hidden></div>';
    html += '</div>';
    return html;
  }

  function answerHTML(a) {
    if (!a) return '';
    var html = '<div class="v12-answer-head"><span class="v12-topic">' + esc(a.topicLabel) + '</span>' +
      '<b id="qnaEcho">' + esc(a.question) + '</b></div>';
    html += '<p class="v12-answer-lead">' + esc(a.lead) + '</p>';
    a.paragraphs.forEach(function (p) {
      html += '<div class="v12-para"><h4>' + esc(p.title) + '</h4>' +
        '<p>' + esc(p.text) + '</p>' + tagHTML(p.tags) + '</div>';
    });
    html += '<p class="notice">' + esc(a.note) + '</p>';
    html += '<p class="v12-basis-line">' + esc(a.basis) + '</p>';
    return html;
  }

  /* ================================================================
   * 4) 12띠 한 줄 맛보기 (첫 화면)
   * ================================================================ */
  var ZODIAC = [
    { b: 0, name: '쥐' }, { b: 1, name: '소' }, { b: 2, name: '호랑이' }, { b: 3, name: '토끼' },
    { b: 4, name: '용' }, { b: 5, name: '뱀' }, { b: 6, name: '말' }, { b: 7, name: '양' },
    { b: 8, name: '원숭이' }, { b: 9, name: '닭' }, { b: 10, name: '개' }, { b: 11, name: '돼지' }
  ];
  var YEAR_PICKS = [
    { year: 2026, ko: '병오', branch: 6, label: '올해 2026' },
    { year: 2027, ko: '정미', branch: 7, label: '2027' }
  ];

  function pairDef(list, a, b) {
    var found = null;
    (list || []).forEach(function (x) {
      var pair = x.pair || x.members;
      if (!pair) return;
      if (pair.indexOf(a) >= 0 && pair.indexOf(b) >= 0) found = x;
    });
    return found;
  }
  function relationOf(a, b) {
    var I = SA && SA._internal ? SA._internal : null;
    if (!I) return null;
    if (a === b) {
      if (I.JAHYEONG && I.JAHYEONG.indexOf(a) >= 0) return { type: '형', name: '자형' };
      return null;
    }
    var y = pairDef(I.YUKHAP, a, b); if (y) return { type: '육합', name: y.name };
    var c = pairDef(I.CHUNG, a, b); if (c) return { type: '충', name: c.name };
    var h = pairDef(I.HYEONG_PAIRS, a, b); if (h) return { type: '형', name: h.name };
    var p = pairDef(I.PA, a, b); if (p) return { type: '파', name: p.name };
    var e = pairDef(I.HAE, a, b); if (e) return { type: '해', name: e.name };
    var s = null;
    (I.SAMHAP || []).forEach(function (x) { if (x.members.indexOf(a) >= 0 && x.members.indexOf(b) >= 0) s = x; });
    if (s) return { type: '삼합', name: s.name };
    (I.BANGHAP || []).forEach(function (x) { if (x.members.indexOf(a) >= 0 && x.members.indexOf(b) >= 0) s = x; });
    if (s && s.name) return { type: '방합', name: s.name };
    return null;
  }
  var REL_LINE = {
    '충': '부딪히면서 바뀌는 해 — 큰 결정은 서두르지 말고 순서를 정하세요.',
    '형': '절차와 서운함이 걸리기 쉬운 해 — 말보다 문서로 남기세요.',
    '파': '약속이 어긋나기 쉬운 해 — 날짜와 조건을 한 번 더 확인하세요.',
    '해': '은근한 방해가 있는 해 — 내 몫과 경계를 먼저 정하세요.',
    '육합': '잘 맞물리는 해 — 미뤄 둔 일을 꺼내기 좋아요.',
    '삼합': '기운이 모이는 해 — 사람과 함께하는 일이 잘 풀려요.',
    '방합': '한 방향으로 힘이 모이는 해 — 밀어붙일 때예요.'
  };
  /* v2.3 — 12띠 × 2년 = 24문장을 띠마다 따로 쓴다.
   * 기존에는 관계 7종 + 오행 4종, 11개 문장을 돌려 써서 여러 띠가 같은 줄로 보였다.
   * 아래 표는 띠(지지)마다 [2026 병오년, 2027 정미년] 두 문장을 직접 적은 것이고,
   * 합·충·형·파·해 관계 이름(배지)은 지금처럼 relationOf() 계산값을 그대로 쓴다.
   * 표의 문장은 그 해의 관계와 오행 관계를 함께 반영한다(예: 충이면 부딪힘, 화생토면 도움). */
  var ZODIAC_LINES = {
    0: [ /* 쥐 · 자 — 2026 자오 충 / 2027 자미 해 */
      '들어오려는 힘과 나가려는 힘이 정면으로 부딪히는 해 — 새로 벌이기보다 벌여 둔 일의 순서를 다시 짜면 손실이 줄어요.',
      '하는 말과 전해지는 말이 달라지기 쉬운 해 — 부탁과 약속은 구두로 끝내지 말고 한 줄로 남기세요.'
    ],
    1: [ /* 소 · 축 — 2026 축오 해 / 2027 축미 충 (화생토로 받쳐 주는 해) */
      '일은 꾸준히 되는데 크고 작은 간섭이 따라붙는 해 — 도와주는 손은 잡고, 참견은 웃어넘기면 됩니다.',
      '버티던 자리가 한 번 크게 흔들리는 해 — 붙잡으려 애쓰기보다 자리를 다시 잡으면 오히려 넓어져요.'
    ],
    2: [ /* 호랑이 · 인 — 2026 인오술 삼합 / 2027 관계 없음 (목생화로 내 기운을 쓰는 해) */
      '같은 방향을 보는 사람이 모여 판이 커지는 해 — 혼자 쥐고 있던 일을 하나 맡기면 속도가 붙어요.',
      '내가 낸 힘이 고스란히 밖으로 나가는 해 — 새 일을 벌이기보다 지금 하는 일의 끝을 맺는 데 쓰면 남아요.'
    ],
    3: [ /* 토끼 · 묘 — 2026 묘오 파 / 2027 해묘미 삼합 */
      '날짜와 조건이 자꾸 어긋나는 해 — 구두로 정한 약속은 그날 안에 글로 남기세요.',
      '세 사람이 한 방향으로 묶이는 해 — 모임에서 내 몫을 분명히 말하면 일이 커집니다.'
    ],
    4: [ /* 용 · 진 — 두 해 모두 관계 없음 (화생토로 바닥이 단단해지는 해) */
      '겉으로 조용한 대신 바닥이 단단해지는 해 — 크게 띄우기보다 기반을 다지면 다음 해에 힘이 붙어요.',
      '남의 판에 끼기보다 내 자리를 다지는 해 — 배우고 정리해 둔 것을 문서로 남기면 값이 붙습니다.'
    ],
    5: [ /* 뱀 · 사 — 두 해 모두 사오미 방합 */
      '같은 계절의 기운 셋이 한 방향으로 모이는 해 — 목표를 하나로 좁히면 밀어붙일 힘이 생깁니다.',
      '뜨거운 셋이 다시 모이는 해 — 올해 세운 목표를 끝까지 가져가면 성과가 크게 남아요.'
    ],
    6: [ /* 말 · 오 — 2026 자형 / 2027 오미 육합 */
      '같은 자리에서 두 번 생각하게 되는 해 — 고집인지 결단인지 헷갈리면 하루를 두고 다시 보세요.',
      '맞물리는 자리가 새로 생기는 해 — 미뤄 둔 제안이나 인연은 이때 꺼내면 잘 붙습니다.'
    ],
    7: [ /* 양 · 미 — 2026 오미 육합 / 2027 관계 없음 */
      '받쳐 주는 손이 생기는 해 — 혼자 감당하던 일을 나눠 맡기면 결과가 두 배로 남아요.',
      '관계는 담백하고 기반만 두터워지는 해 — 사람을 늘리기보다 지키던 사람을 챙기면 힘이 됩니다.'
    ],
    8: [ /* 원숭이 · 신 — 두 해 모두 관계 없음 (화극금으로 누르는 해) */
      '바깥에서 누르는 힘이 오는 해 — 확장보다 정비, 새 계획보다 마감 점검이 이득이에요.',
      '기준과 평가가 빡빡해지는 해 — 규칙을 먼저 확인하고 그 안에서 실력을 증명하면 인정받습니다.'
    ],
    9: [ /* 닭 · 유 — 두 해 모두 관계 없음 (화극금으로 누르는 해) */
      '정밀함이 요구되는 해 — 대충 넘긴 숫자와 서류가 문제가 되니 한 번 더 확인하세요.',
      '지적과 잔소리가 늘어나는 해 — 반박보다 수정으로 답하면 평가가 올라갑니다.'
    ],
    10: [ /* 개 · 술 — 2026 인오술 삼합 / 2027 술미 형 */
      '뜻이 맞는 사람과 판이 커지는 해 — 먼저 손을 내미는 쪽이 유리해요.',
      '정해 둔 약속이 어긋나고 서운함이 쌓이는 해 — 조건을 다시 확인하고, 대신할 사람을 미리 정해 두세요.'
    ],
    11: [ /* 돼지 · 해 — 2026 관계 없음 / 2027 해묘미 삼합 */
      '물 흐르듯 조용히 지나가는 해 — 굳이 밀지 않아도 되니 몸과 생활 리듬을 먼저 챙기세요.',
      '멀리 있던 사람과 다시 이어지는 해 — 오래된 인연에 먼저 연락해 보세요.'
    ]
  };
  /* 표와 계산된 관계 배지가 어긋나지 않는지 확인할 때 쓰는 기준값 */
  var ZODIAC_REL_EXPECT = {
    0: ['충', '해'], 1: ['해', '충'], 2: ['삼합', null], 3: ['파', '삼합'],
    4: [null, null], 5: ['방합', '방합'], 6: ['형', '육합'], 7: ['육합', null],
    8: [null, null], 9: [null, null], 10: ['삼합', '형'], 11: [null, '삼합']
  };
  function elementRelation(yearStemEl, branchEl) {
    var GEN = { 목: '화', 화: '토', 토: '금', 금: '수', 수: '목' };
    var CTL = { 목: '토', 토: '수', 수: '화', 화: '금', 금: '목' };
    if (!yearStemEl || !branchEl) return 'none';
    if (GEN[yearStemEl] === branchEl) return 'help';
    if (CTL[yearStemEl] === branchEl) return 'press';
    if (GEN[branchEl] === yearStemEl) return 'spend';
    return 'none';
  }
  function zodiacLines(branch) {
    return YEAR_PICKS.map(function (y, yi) {
      var rel = relationOf(branch, y.branch);
      var st = MR ? MR.STEMS : null;
      var stemEl = null;
      if (st && y.year) {
        /* 연도 천간: 2026 병(화), 2027 정(화) — 계산으로 확인 */
        var idx = null;
        (st || []).forEach(function (s, i) { if (s.ko === y.ko.charAt(0)) idx = i; });
        if (idx != null) stemEl = st[idx].el;
      }
      var el = MR ? MR.BRANCHES[branch].el : null;
      var erel = elementRelation(stemEl, el);
      var line;
      var own = ZODIAC_LINES[branch];
      if (own && own[yi]) line = own[yi];
      else if (rel && REL_LINE[rel.type]) line = REL_LINE[rel.type];
      else if (erel === 'help') line = '도움을 받는 기운이 오는 해 — 사람을 통해 풀려요.';
      else if (erel === 'press') line = '누르는 기운이 오는 해 — 무리한 확장보다 정비가 낫습니다.';
      else if (erel === 'spend') line = '내 기운을 쓰는 해 — 벌인 일을 끝까지 마무리하세요.';
      else line = '잔잔한 해 — 새 일보다 익힌 것을 다듬기 좋아요.';
      return {
        year: y.year, label: y.label + ' ' + y.ko + '년', branch: y.ko + '(' + MR.BRANCHES[y.branch].hanja + ')',
        rel: rel ? rel.type + ' ' + rel.name : '특이 관계 없음', line: line
      };
    });
  }

  function zodiacCardBody(branch) {
    if (branch == null) {
      return '<p class="v12-zodiac-hint">띠를 고르면 올해와 2027년 한 줄 요약이 바로 나옵니다.</p>';
    }
    var z = ZODIAC[branch];
    var lines = zodiacLines(branch);
    var html = '<div class="v12-zodiac-out" id="zodiacOut" data-branch="' + branch + '">';
    html += '<div class="v12-zodiac-title">' + esc(z.name) + '띠 <small>' + esc(MR.BRANCHES[branch].hanja + ' ' + MR.BRANCHES[branch].ko) + ' · ' + esc(MR.BRANCHES[branch].el) + '</small></div>';
    lines.forEach(function (l) {
      html += '<div class="v12-zodiac-row"><span class="v12-zodiac-year">' + esc(l.label) + '</span>' +
        '<p>' + esc(l.line) + '</p>' +
        '<span class="v12-zodiac-rel">' + esc(l.rel) + '</span></div>';
    });
    html += '<p class="notice">띠는 태어난 해의 지지 하나만 봅니다. 같은 띠라도 태어난 달·일·시에 따라 달라지니 맛보기로만 보세요.</p>';
    html += '</div>';
    return html;
  }

  /* ================================================================
   * 5) 원칙 문구
   * ================================================================ */
  var NOTICE = {
    keep: '이 리포트는 기간 제한 없이 내 브라우저에 저장·PDF로 보관됩니다. 결제·회원가입·열람 기간이 없습니다.',
    dontScare: '건강·돈·시험 결과 같은 사건은 단정하지 않습니다. 이 화면은 구조와 시기를 짚는 참고 자료입니다.',
    local: '입력한 정보는 서버로 보내지 않고, 이 브라우저 안에서만 계산합니다.'
  };

  NH.SajuV12 = {
    VERSION: VERSION,
    esc: esc,
    pad2: pad2,
    invite: {
      MAX_NICK: INVITE_MAX_NICK,
      personOf: personOf,
      encode: encode,
      decode: decode,
      buildUrl: buildUrl,
      readHash: readHash,
      summary: summary,
      regionName: regionName,
      readPerson: readPerson,
      cardHTML: inviteCardHTML,
      bannerHTML: inviteBannerHTML,
      errorHTML: inviteErrorMessage
    },
    evidence: {
      facts: factsOf,
      baseTags: baseTags,
      pointTag: pointTag,
      compactTag: compactTag,
      itemTags: itemTags,
      html: tagHTML
    },
    question: {
      TOPICS: TOPICS,
      detectTopic: detectTopic,
      topicOf: topicOf,
      answer: answer,
      cardHTML: questionCardHTML,
      answerHTML: answerHTML
    },
    zodiac: {
      LIST: ZODIAC,
      lines: zodiacLines,
      body: zodiacCardBody,
      table: ZODIAC_LINES,
      expected: ZODIAC_REL_EXPECT
    },
    notice: NOTICE,
    _internal: { checksum: checksum, utf8Bytes: utf8Bytes, stringToUtf8: stringToUtf8, toB64Url: toB64Url, fromB64Url: fromB64Url, relationOf: relationOf }
  };
})(typeof window !== 'undefined' ? window : globalThis);
