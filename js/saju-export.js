/* NOAH SAJU — PHASE 6 내보내기 모듈 (텍스트 복사 · PDF/인쇄 · 공유용 PNG · 파일 저장)
 * ------------------------------------------------------------------
 *   NOAH.SajuExport
 *     summaryText(result, analysis, interp, opts)   복사용 평문 요약
 *     copyText(text)                                Clipboard API → execCommand 폴백
 *     printReport()                                 window.print() (인쇄 최적화 CSS)
 *     renderShareCard(result, analysis, interp, o)  고해상도(1080×1440) PNG 카드
 *     downloadDataUrl(dataUrl, filename)
 *     downloadText(text, filename, mime)
 *     saveShareImage(...)                           카드 생성 + 다운로드
 *
 * 외부 라이브러리 없이 순수 <canvas>로 그린다. 캐릭터 사진은 같은 출처(http/https)에서
 * 읽을 수 있을 때만 넣고, file:// 처럼 캔버스가 오염되는 환경에서는 낙관 인장 배지로 대체한다.
 */
(function (global) {
  'use strict';

  var FONT = '"Noto Sans CJK KR","Noto Sans KR",Pretendard,"Malgun Gothic","Apple SD Gothic Neo",sans-serif';
  var EL_COLOR = { 목: '#46b97a', 화: '#e0605a', 토: '#cf9f3f', 금: '#cfd6e2', 수: '#4a86cf' };
  var EL_HANJA = { 목: '木', 화: '火', 토: '土', 금: '金', 수: '水' };
  var EL_ORDER = ['목', '화', '토', '금', '수'];
  var CARD_W = 1080, CARD_H = 1440;

  function pad2(n) { return (n < 10 ? '0' : '') + n; }

  function doc() { return global.document || null; }

  /* ---------- 텍스트 ---------- */
  function summaryText(result, analysis, interp, opts) {
    opts = opts || {};
    if (!result) return '';
    var out = [];
    var name = (opts.name != null ? opts.name : (result.input.name || '')).trim();
    var solar = result.solar;
    out.push('NOAH SAJU — 사주 요약');
    out.push(name ? name + ' 님' : '사주 분석');
    out.push('');
    out.push('생년월일(양력) ' + solar.year + '-' + pad2(solar.month) + '-' + pad2(solar.day) +
      (result.lunar ? ' / 음력 ' + result.lunar.year + '-' + pad2(result.lunar.month) + '-' + pad2(result.lunar.day) + (result.lunar.leap ? ' (윤달)' : '') : ''));
    out.push('출생시간 ' + (result.input.unknownTime ? '모름(삼주)' : pad2(result.input.hour) + ':' + pad2(result.input.minute)) +
      ' · ' + (result.input.gender === 'female' ? '여성' : '남성') +
      (result.timezone ? ' · ' + result.timezone.countryName + ' ' + result.timezone.cityName : ''));
    out.push('');

    var order = ['년', '월', '일', '시'];
    var map = { 년: result.pillars.year, 월: result.pillars.month, 일: result.pillars.day, 시: result.pillars.hour };
    var line = [];
    order.forEach(function (p) {
      var pl = map[p];
      line.push(p + '주 ' + (pl ? pl.hanja + '(' + pl.ko + ')' : '미상'));
    });
    out.push('사주팔자(타고난 여덟 글자): ' + line.join('  '));
    out.push('나의 기운(일간): ' + result.dayMaster.stemHanja + ' ' + result.dayMaster.stemKo + ' · ' + result.dayMaster.element);

    var E = global.NOAH && global.NOAH.SajuEasy;
    if (analysis) {
      var els = analysis.elementPower.map(function (e) { return e.element + ' ' + (Math.round(e.ratio * 10) / 10) + '%'; });
      out.push('기운의 비율(오행 세력): ' + els.join(' / '));
      out.push('힘의 세기: ' + (E ? E.strengthShort(analysis.strength.traditional.label) : analysis.strength.traditional.label) +
        ' (' + analysis.strength.traditional.label + ' ' + analysis.strength.traditional.score + '/100 · 요즘 방식 ' +
        analysis.strength.modern.label + ' ' + (Math.round(analysis.strength.modern.ratio * 10) / 10) + '%)');
      out.push('성격 유형: ' + analysis.gyeokguk.name + (analysis.gyeokguk.hanja ? ' (' + analysis.gyeokguk.hanja + ')' : ''));
      out.push('잘 맞는 기운: ' + analysis.yongsin.eokbu.element + ' ' + analysis.yongsin.eokbu.tenGod +
        (analysis.yongsin.johu && analysis.yongsin.johu.element ? ' · 계절 보정 ' + analysis.yongsin.johu.element : '') +
        (analysis.yongsin.tonggwan && analysis.yongsin.tonggwan.element ? ' · 통관 ' + analysis.yongsin.tonggwan.element : ''));
    }
    if (interp && interp.easy) {
      out.push('');
      out.push('한 줄 별명: ' + interp.easy.nickname);
      out.push(interp.easy.oneLiner);
      var base = interp.easy.blocks && interp.easy.blocks[0];
      if (base && base.tip) out.push('오늘 해볼 것: ' + base.tip);
    }
    if (interp && interp.briefing) {
      out.push('');
      out.push('핵심 한줄평: ' + interp.briefing.line);
    }
    if (opts.qna && opts.qna.paragraphs && opts.qna.paragraphs.length) {
      out.push('');
      out.push('[네 질문에 답한다] ' + opts.qna.question);
      opts.qna.paragraphs.forEach(function (p) {
        out.push('· ' + p.title + ': ' + p.text);
        if (p.tags && p.tags.length) out.push('  근거: ' + p.tags.join(' · '));
      });
      if (opts.qna.note) out.push(opts.qna.note);
    }
    out.push('');
    out.push('사주명리학은 과학적으로 검증된 성격 진단이나 미래 예측 수단이 아닙니다. 이 요약은 전통 명리학의 계산 규칙에 따른 참고 자료입니다.');
    out.push('만든 곳: NOAH SAJU · NOAH 사주명리 연구실 (브라우저 안에서만 계산)');
    return out.join('\n');
  }

  function legacyCopy(text) {
    var d = doc();
    if (!d || !d.body) return { ok: false, method: 'none' };
    var ta = d.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', 'readonly');
    ta.style.position = 'fixed';
    ta.style.top = '-1000px';
    ta.style.left = '-1000px';
    ta.style.opacity = '0';
    d.body.appendChild(ta);
    var ok = false;
    try {
      ta.focus();
      ta.select();
      ta.setSelectionRange(0, text.length);
      ok = d.execCommand ? d.execCommand('copy') : false;
    } catch (e) { ok = false; }
    d.body.removeChild(ta);
    return { ok: !!ok, method: 'execCommand' };
  }

  function copyText(text) {
    var t = text == null ? '' : String(text);
    var nav = global.navigator;
    if (nav && nav.clipboard && typeof nav.clipboard.writeText === 'function') {
      return nav.clipboard.writeText(t).then(function () {
        return { ok: true, method: 'clipboard' };
      }).catch(function () {
        return legacyCopy(t);
      });
    }
    return Promise.resolve(legacyCopy(t));
  }

  function printReport() {
    if (typeof global.print !== 'function') return false;
    try { global.print(); return true; } catch (e) { return false; }
  }

  /* ---------- 공유 카드 (canvas) ---------- */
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

  function wrapText(ctx, text, x, y, maxWidth, lineHeight, maxLines) {
    var chars = Array.from(String(text == null ? '' : text));
    var lines = [], cur = '';
    for (var i = 0; i < chars.length; i++) {
      var test = cur + chars[i];
      if (ctx.measureText(test).width > maxWidth && cur) {
        lines.push(cur);
        cur = chars[i];
        if (maxLines && lines.length >= maxLines) break;
      } else {
        cur = test;
      }
    }
    if ((!maxLines || lines.length < maxLines) && cur) lines.push(cur);
    if (maxLines && lines.length > maxLines) lines = lines.slice(0, maxLines);
    var truncated = lines.join('').length < chars.length;
    if (truncated && lines.length) {
      var last = lines[lines.length - 1];
      while (last.length > 1 && ctx.measureText(last + '…').width > maxWidth) last = last.slice(0, -1);
      lines[lines.length - 1] = last + '…';
    }
    lines.forEach(function (ln, i) { ctx.fillText(ln, x, y + i * lineHeight); });
    return lines.length;
  }

  function buildCardData(result, analysis, interp, opts) {
    opts = opts || {};
    var name = (opts.name != null ? opts.name : (result.input.name || '')).trim();
    var p = result.pillars;
    var map = [['년', p.year], ['월', p.month], ['일', p.day], ['시', p.hour]];
    var pillars = map.map(function (m) {
      var pl = m[1];
      return pl ? {
        pos: m[0], hanja: pl.hanja, ko: pl.ko,
        stemHanja: pl.stemHanja, stemKo: pl.stemKo, stemElement: pl.stemElement,
        branchHanja: pl.branchHanja, branchKo: pl.branchKo, branchElement: pl.branchElement
      } : { pos: m[0], missing: true };
    });
    var elements = [];
    if (analysis && analysis.elementPower) {
      analysis.elementPower.forEach(function (e) {
        elements.push({ element: e.element, ratio: e.ratio, state: e.state });
      });
    } else {
      var total = result.counts.total || 1;
      EL_ORDER.forEach(function (el) {
        elements.push({ element: el, ratio: Math.round((result.counts.elements[el] || 0) / total * 1000) / 10, state: '' });
      });
    }
    return {
      name: name,
      birth: result.solar.year + '-' + pad2(result.solar.month) + '-' + pad2(result.solar.day),
      time: result.input.unknownTime ? '시간 모름' : pad2(result.input.hour) + ':' + pad2(result.input.minute),
      gender: result.input.gender === 'female' ? '여성' : '남성',
      pillars: pillars,
      elements: elements,
      strength: analysis ? (analysis.strength.traditional.label + ' ' + analysis.strength.traditional.score) : '',
      gyeok: analysis ? (analysis.gyeokguk.name + (analysis.gyeokguk.hanja ? ' ' + analysis.gyeokguk.hanja : '')) : '',
      yong: analysis ? (analysis.yongsin.eokbu.element + ' ' + analysis.yongsin.eokbu.tenGod) : '',
      strengthPlain: analysis
        ? ((global.NOAH && global.NOAH.SajuEasy) ? global.NOAH.SajuEasy.strengthShort(analysis.strength.traditional.label) : analysis.strength.traditional.label)
        : '',
      tagPlain: interp && interp.facts && interp.facts.groups ? (function () {
        var g = interp.facts.groups, best = '비겁', bestV = -1;
        var map = { 비겁: g['비겁'], 인성: g['인성'], 식상: g['식상'], 재성: g['재성'], 관성: g['관성'] };
        Object.keys(map).forEach(function (k) { if (map[k] > bestV) { bestV = map[k]; best = k; } });
        return (global.NOAH && global.NOAH.SajuEasy) ? global.NOAH.SajuEasy.groupEasy(best) : best;
      })() : '',
      fitPlain: analysis ? (function () {
        var el = analysis.yongsin.eokbu.element;
        var ez = (global.NOAH && global.NOAH.SajuEasy) ? global.NOAH.SajuEasy.elementEasy(el) : null;
        return (ez ? ez.noun : el) + ' 기운';
      })() : '',
      nick: interp && interp.easy ? interp.easy.nickname : '',
      oneLiner: interp && interp.easy ? interp.easy.oneLiner : '',
      line: interp && interp.briefing ? interp.briefing.line : '',
      persona: opts.persona || '',
      personaName: opts.personaName || '',
      dateLabel: opts.dateLabel || ''
    };
  }

  function drawCard(canvas, data, opts) {
    opts = opts || {};
    var ctx = canvas.getContext('2d');
    canvas.width = CARD_W;
    canvas.height = CARD_H;
    ctx.clearRect(0, 0, CARD_W, CARD_H);

    /* 배경 */
    var bg = ctx.createLinearGradient(0, 0, CARD_W, CARD_H);
    bg.addColorStop(0, '#0a0e17');
    bg.addColorStop(0.55, '#0d1320');
    bg.addColorStop(1, '#080b12');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, CARD_W, CARD_H);

    var glow = ctx.createRadialGradient(860, 120, 10, 860, 120, 620);
    glow.addColorStop(0, 'rgba(217,182,101,0.22)');
    glow.addColorStop(1, 'rgba(217,182,101,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, CARD_W, 700);

    var glow2 = ctx.createRadialGradient(120, 1240, 10, 120, 1240, 520);
    glow2.addColorStop(0, 'rgba(74,134,207,0.16)');
    glow2.addColorStop(1, 'rgba(74,134,207,0)');
    ctx.fillStyle = glow2;
    ctx.fillRect(0, 720, CARD_W, 720);

    /* 금박 테두리 */
    ctx.strokeStyle = 'rgba(217,182,101,0.55)';
    ctx.lineWidth = 3;
    roundRect(ctx, 34, 34, CARD_W - 68, CARD_H - 68, 28);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(217,182,101,0.18)';
    ctx.lineWidth = 1;
    roundRect(ctx, 46, 46, CARD_W - 92, CARD_H - 92, 22);
    ctx.stroke();

    /* 헤더 */
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#d9b665';
    ctx.font = '700 46px ' + FONT;
    ctx.fillText('NOAH SAJU', 92, 128);
    ctx.fillStyle = 'rgba(236,233,226,0.62)';
    ctx.font = '400 24px ' + FONT;
    ctx.fillText('NOAH 사주명리 연구실', 92, 166);

    /* 낙관 */
    ctx.fillStyle = 'rgba(176,46,42,0.92)';
    roundRect(ctx, CARD_W - 168, 88, 76, 76, 10);
    ctx.fill();
    ctx.strokeStyle = 'rgba(240,215,154,0.85)';
    ctx.lineWidth = 2;
    roundRect(ctx, CARD_W - 164, 92, 68, 68, 8);
    ctx.stroke();
    ctx.fillStyle = '#f5e3b8';
    ctx.font = '700 40px ' + FONT;
    ctx.textAlign = 'center';
    ctx.fillText('命', CARD_W - 130, 145);
    ctx.textAlign = 'left';

    /* 이름 · 생년월일 */
    ctx.fillStyle = '#f2eee4';
    ctx.font = '700 54px ' + FONT;
    ctx.fillText(data.name ? data.name : '사주 분석', 92, 276);
    var nameWidth = ctx.measureText(data.name || '사주 분석').width;
    if (data.name) {
      ctx.fillStyle = '#d9b665';
      ctx.font = '400 26px ' + FONT;
      ctx.fillText('님의 사주', 92 + nameWidth + 12, 274);
    }
    ctx.fillStyle = 'rgba(236,233,226,0.72)';
    ctx.font = '400 27px ' + FONT;
    ctx.fillText('양력 ' + data.birth + ' · ' + data.time + ' · ' + data.gender, 92, 316);

    /* 사주 4기둥 */
    var colW = 200, gap = 22, startX = 92, top = 362, colH = 302;
    data.pillars.forEach(function (pl, i) {
      var x = startX + i * (colW + gap);
      var color = pl.missing ? 'rgba(141,150,168,0.5)' : (EL_COLOR[pl.branchElement] || '#cfd6e2');
      ctx.fillStyle = 'rgba(19,26,40,0.88)';
      roundRect(ctx, x, top, colW, colH, 18);
      ctx.fill();
      ctx.strokeStyle = pl.missing ? 'rgba(141,150,168,0.3)' : color;
      ctx.lineWidth = 2;
      roundRect(ctx, x, top, colW, colH, 18);
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(236,233,226,0.55)';
      ctx.font = '400 22px ' + FONT;
      ctx.fillText(pl.pos + '주', x + colW / 2, top + 38);

      if (pl.missing) {
        ctx.fillStyle = 'rgba(141,150,168,0.8)';
        ctx.font = '400 24px ' + FONT;
        ctx.fillText('시간 모름', x + colW / 2, top + 168);
      } else {
        ctx.fillStyle = EL_COLOR[pl.stemElement] || '#f2eee4';
        ctx.font = '700 82px ' + FONT;
        ctx.fillText(pl.stemHanja, x + colW / 2, top + 136);
        ctx.fillStyle = EL_COLOR[pl.branchElement] || '#f2eee4';
        ctx.font = '700 82px ' + FONT;
        ctx.fillText(pl.branchHanja, x + colW / 2, top + 238);
        ctx.fillStyle = 'rgba(236,233,226,0.66)';
        ctx.font = '400 22px ' + FONT;
        ctx.fillText(pl.stemKo + ' · ' + pl.branchKo, x + colW / 2, top + 276);
      }
      ctx.textAlign = 'left';
    });

    /* 오행 세력 */
    var ey = 700;
    ctx.fillStyle = 'rgba(217,182,101,0.9)';
    ctx.font = '700 25px ' + FONT;
    ctx.fillText('오행 세력', 92, ey);
    ctx.fillStyle = 'rgba(236,233,226,0.5)';
    ctx.font = '400 20px ' + FONT;
    ctx.fillText('실제 세력 비중(월령·통근 반영)', 220, ey);

    data.elements.forEach(function (e, i) {
      var y = ey + 44 + i * 52;
      var color = EL_COLOR[e.element] || '#cfd6e2';
      ctx.fillStyle = color;
      ctx.font = '700 22px ' + FONT;
      ctx.fillText(EL_HANJA[e.element] + ' ' + e.element, 92, y + 8);
      var trackX = 220, trackW = 600;
      ctx.fillStyle = 'rgba(236,233,226,0.08)';
      roundRect(ctx, trackX, y - 12, trackW, 24, 12);
      ctx.fill();
      var w = Math.max(6, Math.min(trackW, trackW * (e.ratio / 100)));
      ctx.fillStyle = color;
      roundRect(ctx, trackX, y - 12, w, 24, 12);
      ctx.fill();
      ctx.fillStyle = 'rgba(236,233,226,0.85)';
      ctx.font = '700 22px ' + FONT;
      ctx.textAlign = 'right';
      ctx.fillText((Math.round(e.ratio * 10) / 10) + '%', CARD_W - 92, y + 8);
      ctx.textAlign = 'left';
    });

    /* 요약 지표 */
    var sy = 1024;
    var chips = [];
    if (data.strengthPlain) chips.push(['타고난 힘', data.strengthPlain]);
    if (data.tagPlain) chips.push(['대표 성질', data.tagPlain]);
    if (data.fitPlain) chips.push(['잘 맞는 기운', data.fitPlain]);
    chips.forEach(function (c, i) {
      var x = 92 + i * 300;
      ctx.fillStyle = 'rgba(19,26,40,0.9)';
      roundRect(ctx, x, sy - 34, 284, 74, 14);
      ctx.fill();
      ctx.strokeStyle = 'rgba(217,182,101,0.3)';
      ctx.lineWidth = 1.5;
      roundRect(ctx, x, sy - 34, 284, 74, 14);
      ctx.stroke();
      ctx.fillStyle = 'rgba(217,182,101,0.8)';
      ctx.font = '400 18px ' + FONT;
      ctx.fillText(c[0], x + 18, sy - 6);
      ctx.fillStyle = '#f2eee4';
      ctx.font = '700 26px ' + FONT;
      ctx.fillText(c[1].slice(0, 12), x + 18, sy + 26);
    });

    /* 한 줄 별명 */
    var ly = 1092;
    ctx.fillStyle = 'rgba(217,182,101,0.9)';
    ctx.font = '700 24px ' + FONT;
    ctx.fillText('한 줄 별명', 92, ly);
    ctx.fillStyle = '#f5e3b8';
    ctx.font = '700 33px ' + FONT;
    var nickLines = wrapText(ctx, data.nick || data.strengthPlain || '사주 분석', 92, ly + 44, 700, 40, 2);
    ctx.fillStyle = 'rgba(236,233,226,0.86)';
    ctx.font = '400 23px ' + FONT;
    wrapText(ctx, data.oneLiner || data.line || '해석을 만들지 못했습니다.', 92, ly + 50 + nickLines * 40, 700, 32, 2);

    /* 캐릭터 배지 */
    var bx = CARD_W - 156, by = 1218, br = 62;
    ctx.save();
    ctx.beginPath();
    ctx.arc(bx, by, br + 4, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(19,26,40,0.95)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(217,182,101,0.75)';
    ctx.lineWidth = 3;
    ctx.stroke();
    if (opts.image) {
      ctx.beginPath();
      ctx.arc(bx, by, br, 0, Math.PI * 2);
      ctx.clip();
      var im = opts.image;
      var scale = Math.max((br * 2) / im.width, (br * 2) / im.height);
      var dw = im.width * scale, dh = im.height * scale;
      try {
        ctx.drawImage(im, bx - dw / 2, by - dh / 2 + 8, dw, dh);
      } catch (e) { /* 그리기 실패 시 인장으로 대체 */ }
      ctx.restore();
      ctx.save();
      ctx.beginPath();
      ctx.arc(bx, by, br + 4, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(217,182,101,0.75)';
      ctx.lineWidth = 3;
      ctx.stroke();
    } else {
      /* 벡터 낙관 배지 */
      ctx.fillStyle = 'rgba(176,46,42,0.9)';
      roundRect(ctx, bx - 34, by - 34, 68, 68, 8);
      ctx.fill();
      ctx.strokeStyle = 'rgba(240,215,154,0.9)';
      ctx.lineWidth = 2;
      roundRect(ctx, bx - 30, by - 30, 60, 60, 6);
      ctx.stroke();
      ctx.fillStyle = '#f5e3b8';
      ctx.font = '700 34px ' + FONT;
      ctx.textAlign = 'center';
      ctx.fillText('命', bx, by + 12);
      ctx.textAlign = 'left';
    }
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(236,233,226,0.8)';
    ctx.font = '400 22px ' + FONT;
    ctx.fillText(data.personaName || 'NOAH SAJU', bx, by + br + 36);
    ctx.textAlign = 'left';

    /* 푸터 */
    ctx.fillStyle = 'rgba(236,233,226,0.4)';
    ctx.font = '400 19px ' + FONT;
    ctx.fillText('사주명리학은 과학적으로 검증된 진단·예측 수단이 아닙니다. 참고 자료로만 활용하세요.', 92, CARD_H - 92);
    ctx.fillStyle = 'rgba(217,182,101,0.55)';
    ctx.font = '400 19px ' + FONT;
    ctx.fillText('NOAH SYSTEM · 계산은 브라우저 안에서만', 92, CARD_H - 66);

    return ctx;
  }

  function loadImage(src) {
    return new Promise(function (resolve, reject) {
      var d = doc();
      if (!d) { reject(new Error('NO_DOCUMENT')); return; }
      var im = new global.Image();
      im.onload = function () {
        if (im.naturalWidth > 0) resolve(im); else reject(new Error('EMPTY_IMAGE'));
      };
      im.onerror = function () { reject(new Error('IMAGE_LOAD')); };
      im.src = src;
    });
  }

  /* 카드를 그리고 PNG dataURL을 돌려준다.
   * 사진을 넣은 캔버스가 오염되어 toDataURL이 실패하면 사진 없이 다시 그린다. */
  function renderShareCard(result, analysis, interp, opts) {
    opts = opts || {};
    var d = doc();
    if (!d) return Promise.reject(new Error('NO_DOCUMENT'));
    var data = buildCardData(result, analysis, interp, opts);
    var canvas = d.createElement('canvas');

    function finish(image, usedPhoto) {
      drawCard(canvas, data, { image: image });
      var dataUrl;
      try {
        dataUrl = canvas.toDataURL('image/png');
      } catch (e) {
        if (image) return finish(null, false);
        return null;
      }
      return {
        canvas: canvas, dataUrl: dataUrl, width: canvas.width, height: canvas.height,
        usedPhoto: !!usedPhoto, data: data
      };
    }

    if (opts.characterSrc) {
      return loadImage(opts.characterSrc).then(function (im) {
        return finish(im, true);
      }).catch(function () {
        return finish(null, false);
      });
    }
    return Promise.resolve(finish(null, false));
  }

  function sanitizeFilename(s) {
    return String(s || 'noah-saju').replace(/[\\/:*?"<>|\r\n\t]+/g, '-').replace(/\s+/g, '-').slice(0, 80);
  }

  function downloadDataUrl(dataUrl, filename) {
    var d = doc();
    if (!d) return false;
    var a = d.createElement('a');
    a.href = dataUrl;
    a.download = filename || 'noah-saju.png';
    d.body.appendChild(a);
    a.click();
    d.body.removeChild(a);
    return true;
  }

  function downloadText(text, filename, mime) {
    var d = doc();
    if (!d || !global.Blob || !global.URL) return false;
    var blob = new global.Blob([text], { type: mime || 'application/json;charset=utf-8' });
    var url = global.URL.createObjectURL(blob);
    var a = d.createElement('a');
    a.href = url;
    a.download = filename;
    d.body.appendChild(a);
    a.click();
    d.body.removeChild(a);
    setTimeout(function () { try { global.URL.revokeObjectURL(url); } catch (e) { } }, 1000);
    return true;
  }

  global.NOAH = global.NOAH || {};
  global.NOAH.SajuExport = {
    CARD_W: CARD_W,
    CARD_H: CARD_H,
    EL_COLOR: EL_COLOR,
    FONT: FONT,
    summaryText: summaryText,
    copyText: copyText,
    legacyCopy: legacyCopy,
    printReport: printReport,
    buildCardData: buildCardData,
    drawCard: drawCard,
    renderShareCard: renderShareCard,
    loadImage: loadImage,
    downloadDataUrl: downloadDataUrl,
    downloadText: downloadText,
    sanitizeFilename: sanitizeFilename,
    _internal: { roundRect: roundRect, wrapText: wrapText }
  };
})(typeof window !== 'undefined' ? window : globalThis);
