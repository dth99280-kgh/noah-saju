/* NOAH SAJU — v1.5 후속 기능 모듈
 * ------------------------------------------------------------------
 *   NOAH.SajuV15
 *     daily   오늘의 도령/아씨 한마디 카드(보는 사람 반대 성별) + 1080×1440 저장
 *     thread  스레드용 3~5연속 분할 글(띠 → 일간 → 이번 달 …)
 *     shorts  숏폼(25~50초 세로) 소재용 요약 카드 1080×1920, 첫 3초 질문형 훅
 *
 * 새 계산 없음 — 오늘 일진(타임라인)·띠 맛보기(v1.2)·해석·신년운세 값만 다시 엮는다.
 * 카드·글은 모두 사용자가 버튼을 눌렀을 때만 만들어지고, 서버로 나가지 않는다.
 */
(function (global) {
  'use strict';

  var NH = global.NOAH || (global.NOAH = {});
  var CH = NH.Character;
  var V12 = NH.SajuV12;
  var V13 = NH.SajuV13;

  var VERSION = '1.5.0';
  var FONT = '"Noto Sans CJK KR","Noto Sans KR",Pretendard,"Malgun Gothic","Apple SD Gothic Neo",sans-serif';

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function todayParts() {
    var d = new Date();
    return { year: d.getFullYear(), month: d.getMonth() + 1, day: d.getDate() };
  }
  function dateLabel(d) {
    return d.year + '-' + pad2(d.month) + '-' + pad2(d.day);
  }
  function appUrl() {
    var loc = global.location || {};
    if (loc.origin && loc.origin !== 'null' && loc.pathname) return loc.origin + loc.pathname;
    return 'https://dth99280-kgh.github.io/noah-saju/';
  }

  /* 보는 사람의 반대 성별 캐릭터 — 기존 규칙(남성→아씨, 여성→도령) 그대로 */
  function personaFor(gender) {
    if (CH && CH.resolve) return CH.resolve('auto', gender);
    return gender === 'female' ? 'doryeong' : 'assi';
  }
  function personaName(id) { return CH ? CH.meta(id).name : ''; }

  /* ================================================================
   * 1) 오늘의 도령/아씨 한마디
   * ================================================================ */
  var CLOSERS = [
    '오늘은 크게 벌이지 말고 하나만 끝내는 날로 쓰세요.',
    '말보다 기록이 편한 날 — 약속은 글로 남기세요.',
    '한 번 더 확인하면 실수가 줄어드는 날입니다.',
    '내 몫과 남의 몫을 나눠 두면 하루가 가벼워집니다.',
    '미뤄 둔 작은 일 하나를 오늘 안에 끝내 보세요.'
  ];

  function daily(result, analysis, timeline) {
    if (!result || !timeline || !timeline.today) return null;
    var persona = personaFor(result.input.gender);
    var t = timeline.today;
    var day = t.day || {};
    var yong = (analysis && analysis.yongsin && analysis.yongsin.eokbu) ? analysis.yongsin.eokbu.element : null;
    var relCounts = (day.relations && day.relations.counts) || {};
    var closer = CLOSERS[0];
    /* 날짜와 그날 십성으로 닫는 문장을 고른다(같은 날 같은 문장, 다음 날 바뀜) */
    var idx = ((t.date ? String(t.date).replace(/\D/g, '') : '0') | 0) % CLOSERS.length;
    closer = CLOSERS[idx];
    if (yong && day.stemElement === yong) closer = '오늘은 내게 맞는 기운이 오는 날 — 미뤄 둔 일 하나를 꺼내 보세요.';
    else if (relCounts['충']) closer = '오늘은 부딪히는 기운이 있는 날 — 큰 결정은 하루 미뤄 두세요.';
    /* v2.5(없으면 v2.4) — 닫는 문장도 사람(일간·용신·오늘 십성)과 날짜에 따라 갈라 쓴다. */
    var V24 = global.NOAH && (global.NOAH.SajuV25 || global.NOAH.SajuV24);
    if (V24 && V24.dailyCloser) {
      try {
        var by24 = V24.dailyCloser(analysis, day, t.date);
        if (by24) closer = by24;
      } catch (e) { /* 기존 문장 유지 */ }
    }
    return {
      date: t.date || dateLabel(todayParts()),
      persona: persona, personaName: personaName(persona),
      line: t.line || '오늘의 흐름을 계산하지 못했습니다.',
      closer: closer,
      tags: ['오늘 일진 ' + (day.ko || ''), (day.stemGod || '') + '/' + (day.branchGod || ''),
        (day.relations && day.relations.summary) || '특이 관계 없음'],
      note: '일진은 자정(자시 기준 23시)에 바뀌므로 이 한마디도 매일 달라집니다. 계산은 이 브라우저 안에서만 했습니다.',
      name: (result.input.name || '').trim()
    };
  }

  function roundRect(ctx, x, y, w, h, r) {
    var rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.lineTo(x + w - rr, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
    ctx.lineTo(x + w, y + h - rr);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
    ctx.lineTo(x + rr, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
    ctx.lineTo(x, y + rr);
    ctx.quadraticCurveTo(x, y, x + rr, y);
    ctx.closePath();
  }

  function wrap(ctx, text, x, y, maxWidth, lineH, maxLines) {
    var chars = Array.from(String(text || '')), lines = [], cur = '';
    for (var i = 0; i < chars.length; i++) {
      var test = cur + chars[i];
      if (ctx.measureText(test).width > maxWidth && cur) {
        lines.push(cur); cur = chars[i];
        if (maxLines && lines.length >= maxLines) break;
      } else cur = test;
    }
    if ((!maxLines || lines.length < maxLines) && cur) lines.push(cur);
    if (maxLines && lines.length > maxLines) lines = lines.slice(0, maxLines);
    lines.forEach(function (ln, i) { ctx.fillText(ln, x, y + i * lineH); });
    return lines.length;
  }

  function drawDaily(canvas, d, opts) {
    opts = opts || {};
    var W = 1080, H = 1440;
    canvas.width = W; canvas.height = H;
    var ctx = canvas.getContext('2d');
    ctx.fillStyle = '#080b12';
    ctx.fillRect(0, 0, W, H);
    var g1 = ctx.createRadialGradient(820, 180, 20, 820, 180, 640);
    g1.addColorStop(0, 'rgba(217,182,101,0.22)');
    g1.addColorStop(1, 'rgba(217,182,101,0)');
    ctx.fillStyle = g1; ctx.fillRect(0, 0, W, 900);
    var g2 = ctx.createRadialGradient(160, 1240, 20, 160, 1240, 560);
    g2.addColorStop(0, 'rgba(74,134,207,0.18)');
    g2.addColorStop(1, 'rgba(74,134,207,0)');
    ctx.fillStyle = g2; ctx.fillRect(0, 760, W, 680);

    ctx.strokeStyle = 'rgba(217,182,101,0.55)';
    ctx.lineWidth = 3;
    roundRect(ctx, 36, 36, W - 72, H - 72, 28);
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#d9b665';
    ctx.font = '700 44px ' + FONT;
    ctx.fillText('NOAH SAJU', 92, 132);
    ctx.fillStyle = 'rgba(236,233,226,0.62)';
    ctx.font = '400 26px ' + FONT;
    ctx.fillText('오늘의 한마디 · ' + d.date, 92, 172);

    /* 캐릭터 */
    var bx = 540, by = 470, br = 210;
    ctx.save();
    ctx.beginPath(); ctx.arc(bx, by, br + 8, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(16,20,30,0.96)'; ctx.fill();
    ctx.strokeStyle = 'rgba(217,182,101,0.7)'; ctx.lineWidth = 3; ctx.stroke();
    if (opts.image) {
      ctx.beginPath(); ctx.arc(bx, by, br, 0, Math.PI * 2); ctx.clip();
      var im = opts.image;
      var scale = Math.max((br * 2) / im.width, (br * 2) / im.height);
      try { ctx.drawImage(im, bx - im.width * scale / 2, by - im.height * scale / 2 + 20, im.width * scale, im.height * scale); } catch (e) { }
      ctx.restore();
      ctx.save();
      ctx.beginPath(); ctx.arc(bx, by, br + 8, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(217,182,101,0.7)'; ctx.lineWidth = 3; ctx.stroke();
    } else {
      ctx.restore();
      ctx.fillStyle = 'rgba(176,46,42,0.9)';
      roundRect(ctx, bx - 70, by - 70, 140, 140, 14); ctx.fill();
      ctx.fillStyle = '#f5e3b8'; ctx.font = '700 70px ' + FONT;
      ctx.textAlign = 'center'; ctx.fillText('命', bx, by + 24); ctx.textAlign = 'left';
    }
    ctx.textAlign = 'center';
    ctx.fillStyle = '#f5e3b8';
    ctx.font = '700 46px ' + FONT;
    ctx.fillText('오늘의 ' + d.personaName, bx, by + br + 78);
    ctx.textAlign = 'left';

    /* 한마디 */
    ctx.fillStyle = '#f2eee4';
    ctx.font = '700 46px ' + FONT;
    var n = wrap(ctx, d.line, 92, 850, 896, 62, 4);
    ctx.fillStyle = '#d9b665';
    ctx.font = '700 40px ' + FONT;
    wrap(ctx, d.closer, 92, 850 + n * 62 + 34, 896, 56, 3);

    ctx.fillStyle = 'rgba(236,233,226,0.55)';
    ctx.font = '400 24px ' + FONT;
    ctx.fillText(d.tags.join(' · '), 92, H - 180);
    ctx.fillStyle = 'rgba(236,233,226,0.38)';
    ctx.font = '400 20px ' + FONT;
    wrap(ctx, d.note, 92, H - 140, 896, 30, 2);
    return canvas;
  }

  /* ================================================================
   * 2) 스레드용 분할 글
   * ================================================================ */
  function zodiacOfYear(year) {
    var branch = ((year - 4) % 12 + 12) % 12;
    var z = null;
    (V12 && V12.zodiac ? V12.zodiac.LIST : []).forEach(function (x) { if (x.b === branch) z = x; });
    return { branch: branch, name: z ? z.name : '' };
  }

  function thread(result, analysis, interp, timeline, opts) {
    if (!result || !analysis) return null;
    opts = opts || {};
    var count = opts.count === 5 ? 5 : 3;
    var url = appUrl();
    var name = (result.input.name || '').trim();
    var z = zodiacOfYear(result.solar.year);
    var zLines = (V12 && V12.zodiac) ? V12.zodiac.lines(z.branch) : [];
    var z2027 = zLines[1] || zLines[0] || null;
    var nick = interp && interp.easy ? interp.easy.nickname : '';
    var one = interp && interp.easy ? interp.easy.oneLiner : '';
    var parts = [];

    parts.push({
      no: 1,
      title: '띠',
      text: (name ? name + ' 님의 ' : '') + z.name + '띠의 2027년 — ' +
        (z2027 ? (z2027.line + (z2027.rel.indexOf('특이 관계') === 0 ? '' : ' (' + z2027.rel + ')')) : '아직 계산하지 못했어요.') +
        '\n같은 띠라도 태어난 달·일·시에 따라 달라져요.'
    });

    var stem = result.dayMaster;
    var sx = (V13 && V13.ilgan) ? V13.ilgan.STEMS[stem.stem] : null;
    parts.push({
      no: 2,
      title: '일간',
      text: (sx ? sx.ko + sx.el + ' 일간(' + sx.hanja + ') — ' + sx.image + ', ' + sx.plain + '. ' : '') +
        (nick ? '내 사주 별명은 “' + nick + '”. ' : '') +
        (one || '일간은 태어난 날의 천간으로 해석의 중심이에요.')
    });

    var mon = null;
    if (timeline && timeline.wolun && timeline.wolun.length) {
      var mko = timeline.today && timeline.today.month ? timeline.today.month.ko : '';
      timeline.wolun.forEach(function (m) { if (m.ko === mko) mon = m; });
      if (!mon) mon = timeline.wolun[0];
    }
    parts.push({
      no: 3,
      title: '이번 달',
      text: mon ? ('이번 달 ' + mon.name + '월(' + mon.ko + ') — ' + (mon.fit && mon.fit.easyLine ? mon.fit.easyLine : '흐름을 계산했어요.') +
        (mon.fit && mon.fit.verdict ? ' (' + mon.fit.verdict + ')' : '')) : '이번 달 흐름은 앱의 오늘의 운세에서 볼 수 있어요.'
    });

    if (count === 5) {
      var roast = interp && interp.roast && interp.roast.core && interp.roast.core.top && interp.roast.core.top[0];
      parts.push({
        no: 4,
        title: '팩폭',
        text: roast ? ('팩폭 한 줄 — ' + (roast.easyCore || roast.core)) : 'HARD ROAST는 앱에서 강도를 골라 볼 수 있어요.'
      });
      parts.push({
        no: 5,
        title: '안내',
        text: '사주 계산은 여기서, 해석은 무료로. 기록은 저장할 때만 내 폰에 남고, 서버로 보내지 않아요.\n' + url
      });
    } else {
      parts[parts.length - 1].text += '\n\n전체 풀이는 무료 — ' + url;
    }

    parts.forEach(function (p) {
      p.head = p.no + '/' + count + ' · ' + p.title;
      p.full = p.head + '\n' + p.text;
    });
    return { count: count, parts: parts, url: url, note: '계산은 브라우저에서만 · 저장은 내가 누를 때만 · 무료' };
  }

  /* ================================================================
   * 3) 숏폼 소재 카드 (1080×1920)
   * ================================================================ */
  function shorts(result, analysis, interp, ny) {
    if (!result || !analysis) return null;
    var nick = interp && interp.easy ? interp.easy.nickname : '';
    var word = ny && ny.word ? ny.word : null;
    var good = ny && ny.card ? ny.card.goodLabel : '';
    var bad = ny && ny.card ? ny.card.badLabel : '';
    var beats = [];
    if (nick) beats.push({ k: '타고난 결', v: nick });
    if (good) beats.push({ k: '좋은 달', v: good });
    if (bad) beats.push({ k: '조심할 달', v: bad });
    if (word && word.actions && word.actions[0]) beats.push({ k: '지금 할 일', v: word.actions[0] });
    if (!beats.length) beats.push({ k: '타고난 결', v: analysis.gyeokguk ? analysis.gyeokguk.name : '사주 구조' });
    var hook = '2027년, 내 사주에서 뭐가 먼저 바뀔까요?';
    var V24 = global.NOAH && (global.NOAH.SajuV25 || global.NOAH.SajuV24);
    if (V24 && V24.shortsHook) { try { hook = V24.shortsHook(analysis) || hook; } catch (e) { /* 기존 훅 */ } }
    return {
      hook: hook,
      sub: '3초 안에 답이 궁금해지는 한 장',
      beats: beats.slice(0, 4),
      cta: 'NOAH SAJU — 내 사주, 쉬운 말로',
      note: '계산은 브라우저에서만 · 무료 · 기간 제한 없음',
      date: dateLabel(todayParts()),
      persona: personaFor(result.input.gender)
    };
  }

  function drawShorts(canvas, d, opts) {
    opts = opts || {};
    var W = 1080, H = 1920;
    canvas.width = W; canvas.height = H;
    var ctx = canvas.getContext('2d');
    ctx.fillStyle = '#06080d';
    ctx.fillRect(0, 0, W, H);
    var g = ctx.createRadialGradient(900, 120, 20, 900, 120, 700);
    g.addColorStop(0, 'rgba(217,182,101,0.25)');
    g.addColorStop(1, 'rgba(217,182,101,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, 1100);
    var g2 = ctx.createRadialGradient(120, 1700, 20, 120, 1700, 600);
    g2.addColorStop(0, 'rgba(224,96,90,0.2)');
    g2.addColorStop(1, 'rgba(224,96,90,0)');
    ctx.fillStyle = g2; ctx.fillRect(0, 1200, W, 720);

    ctx.strokeStyle = 'rgba(217,182,101,0.5)';
    ctx.lineWidth = 3;
    roundRect(ctx, 36, 36, W - 72, H - 72, 30);
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = '#d9b665';
    ctx.font = '700 40px ' + FONT;
    ctx.fillText('NOAH SAJU · 숏폼 소재', 92, 130);

    /* 첫 3초 훅 */
    ctx.fillStyle = 'rgba(224,96,90,0.9)';
    roundRect(ctx, 92, 200, 210, 52, 26); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = '700 26px ' + FONT;
    ctx.fillText('첫 3초 훅', 118, 235);
    ctx.fillStyle = '#f5efdf';
    ctx.font = '800 80px ' + FONT;
    var n = wrap(ctx, d.hook, 92, 350, 896, 96, 3);
    ctx.fillStyle = 'rgba(236,233,226,0.62)';
    ctx.font = '400 32px ' + FONT;
    wrap(ctx, d.sub, 92, 350 + n * 96 + 20, 896, 44, 2);

    /* 4비트 */
    var top = 780;
    d.beats.forEach(function (b, i) {
      var y = top + i * 210;
      ctx.fillStyle = 'rgba(22,30,46,0.92)';
      roundRect(ctx, 92, y, 896, 178, 20); ctx.fill();
      ctx.strokeStyle = 'rgba(217,182,101,0.35)';
      ctx.lineWidth = 2;
      roundRect(ctx, 92, y, 896, 178, 20); ctx.stroke();
      ctx.fillStyle = 'rgba(217,182,101,0.95)';
      ctx.font = '700 28px ' + FONT;
      ctx.fillText((i + 1) + ' · ' + b.k, 124, y + 48);
      ctx.fillStyle = '#f2eee4';
      ctx.font = '700 46px ' + FONT;
      wrap(ctx, b.v, 124, y + 112, 830, 54, 2);
    });

    /* 캐릭터 얼굴 */
    var bx = W - 150, by = 300, br = 82;
    ctx.save();
    ctx.beginPath(); ctx.arc(bx, by, br + 5, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(16,20,30,0.96)'; ctx.fill();
    ctx.strokeStyle = 'rgba(217,182,101,0.7)'; ctx.lineWidth = 3; ctx.stroke();
    if (opts.image) {
      ctx.beginPath(); ctx.arc(bx, by, br, 0, Math.PI * 2); ctx.clip();
      var im = opts.image;
      var scale = Math.max((br * 2) / im.width, (br * 2) / im.height);
      try { ctx.drawImage(im, bx - im.width * scale / 2, by - im.height * scale / 2 + 8, im.width * scale, im.height * scale); } catch (e) { }
      ctx.restore();
      ctx.save();
      ctx.beginPath(); ctx.arc(bx, by, br + 5, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(217,182,101,0.7)'; ctx.lineWidth = 3; ctx.stroke();
    } else {
      ctx.restore();
      ctx.fillStyle = 'rgba(176,46,42,0.9)';
      roundRect(ctx, bx - 40, by - 40, 80, 80, 10); ctx.fill();
      ctx.fillStyle = '#f5e3b8'; ctx.font = '700 40px ' + FONT;
      ctx.textAlign = 'center'; ctx.fillText('命', bx, by + 14); ctx.textAlign = 'left';
    }

    /* CTA */
    ctx.fillStyle = '#d9b665';
    ctx.font = '700 44px ' + FONT;
    ctx.fillText(d.cta, 92, H - 200);
    ctx.fillStyle = 'rgba(236,233,226,0.55)';
    ctx.font = '400 26px ' + FONT;
    ctx.fillText(d.note + ' · ' + d.date, 92, H - 150);
    return canvas;
  }

  /* ---------- 화면 조각 ---------- */
  function dailyCardHTML(d) {
    if (!d) return '';
    return '<div class="v15-daily" id="dailyCard">' +
      '<div class="v15-daily-head"><span class="v15-kicker">오늘의 한마디 · ' + esc(d.date) + '</span>' +
      '<b>오늘의 ' + esc(d.personaName) + '</b></div>' +
      '<p class="v15-daily-line">' + esc(d.line) + '</p>' +
      '<p class="v15-daily-close">' + esc(d.closer) + '</p>' +
      '<div class="ev-tags">' + d.tags.map(function (t) { return '<span class="ev-tag">' + esc(t) + '</span>'; }).join('') + '</div>' +
      '<p class="v15-note">' + esc(d.note) + '</p>' +
      '<div class="v15-actions"><button class="btn small" type="button" id="dailySaveBtn">오늘 카드 PNG 저장</button></div>' +
      '</div>';
  }

  function threadHTML(tr) {
    if (!tr) return '';
    return '<div class="v15-thread" id="threadBox" data-count="' + tr.count + '">' +
      '<div class="v15-thread-head"><b>스레드 분할 글</b><span class="v15-count">' + tr.count + '연속</span></div>' +
      '<div class="v15-seg" role="group" aria-label="분할 개수">' +
      '<button type="button" class="v15-seg-btn' + (tr.count === 3 ? ' active' : '') + '" data-count="3">3개</button>' +
      '<button type="button" class="v15-seg-btn' + (tr.count === 5 ? ' active' : '') + '" data-count="5">5개</button>' +
      '</div>' +
      tr.parts.map(function (p) {
        return '<div class="v15-post"><div class="v15-post-head"><span>' + esc(p.head) + '</span>' +
          '<button class="v15-copy" type="button" data-copy="' + p.no + '">복사</button></div>' +
          '<p>' + esc(p.text).replace(/\n/g, '<br>') + '</p></div>';
      }).join('') +
      '<div class="v15-actions"><button class="btn small" type="button" id="threadCopyAll">전체 복사</button></div>' +
      '<p class="v15-note">' + esc(tr.note) + '</p>' +
      '</div>';
  }

  function shortsHTML(s) {
    if (!s) return '';
    return '<div class="v15-shorts" id="shortsBox">' +
      '<div class="v15-thread-head"><b>숏폼 소재 카드</b><span class="v15-count">1080×1920</span></div>' +
      '<p class="v15-hook">“' + esc(s.hook) + '”</p>' +
      '<ul class="v15-beats">' + s.beats.map(function (b) {
        return '<li><b>' + esc(b.k) + '</b> ' + esc(b.v) + '</li>';
      }).join('') + '</ul>' +
      '<div class="v15-actions"><button class="btn small" type="button" id="shortsSaveBtn">숏폼 카드 PNG 저장</button></div>' +
      '<p class="v15-note">첫 3초에 질문을 던지고, 4개 비트를 25~50초에 나눠 말하면 됩니다. 카드는 세로 1080×1920입니다.</p>' +
      '</div>';
  }

  NH.SajuV15 = {
    VERSION: VERSION,
    personaFor: personaFor,
    daily: daily,
    drawDaily: drawDaily,
    dailyHTML: dailyCardHTML,
    thread: thread,
    threadHTML: threadHTML,
    shorts: shorts,
    drawShorts: drawShorts,
    shortsHTML: shortsHTML,
    _internal: { zodiacOfYear: zodiacOfYear, appUrl: appUrl, CLOSERS: CLOSERS }
  };
})(typeof window !== 'undefined' ? window : globalThis);
