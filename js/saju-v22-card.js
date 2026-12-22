/* NOAH SAJU — v2.2 「내 사주 한눈에」 공유 카드 (canvas 1080×1440) · v3.12 카드 스타일 2종
 * ------------------------------------------------------------------
 *   NOAH.SajuV22Card
 *     dataOf(result, analysis, interp, opts)  결과 → 카드에 그릴 값
 *                                             opts.style = 'light' | 'navy' (기본 'light')
 *     draw(canvas, data)                      카드 그리기(순수 canvas, 외부 라이브러리 없음)
 *     render(result, analysis, interp, opts)  카드 생성 → {canvas, dataUrl, width, height, data}
 *     filename(result)                        내려받기 파일 이름
 *     STYLES / DEFAULT_STYLE / normalizeStyle(style) / styleLabel(style) / styleInfo(style)
 *
 * 카드에 담는 것: 이름 · 생년월일시 · 일간(글자·뜻) · 사주 원국 8글자 ·
 * 오행 분포(세력 비중 %) · 신강/신약(정통 점수 + 쉬운 말) · 용신(억부) ·
 * 격국 · 성향 핵심 한 줄(한 줄 별명 + 요약) · NOAH SAJU v3.16 푸터(앱 버전 표기를 따라 올림).
 *
 * 카드 스타일(v3.12)
 *  · light 「말랑 라이트」 — 앱의 말랑 라이트 테마와 같은 따뜻한 크림(#FFFBF7~#FCEFE7) 바탕에
 *    복숭아·연보라 파스텔 포인트, 오행은 앱의 라이트 오행 색(초록·주황·노랑·보라·파랑). 기본.
 *  · navy  「남색·금박」 — v2.2부터 쓰던 남색(#0a0e17~#080b12) 바탕에 금박(#d9b665) 테두리. 그대로 유지.
 *  · 두 스타일 모두 같은 값(이미 계산된 result·analysis·interp)을 읽어 배치만 같은 틀로 그리고,
 *    명리 계산·점수·문장은 하나도 바꾸지 않는다.
 *
 * 원칙
 *  · 새 명리 계산을 만들지 않는다. 이미 계산된 result.pillars · analysis.elementPower ·
 *    analysis.strength · analysis.yongsin · analysis.gyeokguk · interp.easy 값을 읽기만 한다.
 *  · 사진·외부 글꼴을 쓰지 않으므로 file:// 에서도 캔버스가 오염되지 않는다.
 */
(function (global) {
  'use strict';

  var VERSION = '2.2.0';
  var W = 1080, H = 1440;
  var FONT = '"Noto Sans CJK KR","Noto Sans KR",Pretendard,"Malgun Gothic","Apple SD Gothic Neo",sans-serif';
  var EL_HANJA = { 목: '木', 화: '火', 토: '土', 금: '金', 수: '水' };
  var EL_ORDER = ['목', '화', '토', '금', '수'];

  var DEFAULT_STYLE = 'light';

  /* ---------- 카드 스타일 팔레트 2종 ---------- */
  var STYLES = {
    light: {
      id: 'light',
      label: '말랑 라이트',
      hint: '따뜻한 크림 바탕에 파스텔 포인트',
      bg: ['#FFFBF7', '#FFF6EF', '#FCEFE7'],
      glow1: ['rgba(240,138,110,0.22)', 'rgba(240,138,110,0)'],
      glow2: ['rgba(139,124,232,0.14)', 'rgba(139,124,232,0)'],
      border: 'rgba(226,104,63,0.50)',
      borderInner: 'rgba(226,104,63,0.18)',
      accent: '#B54A28',
      accentSoft: '#8A3A1F',
      text: '#3A3230',
      textSoft: '#574B48',
      muted: '#6E615D',
      disclaimer: '#6E615D',
      sealBg: '#E2683F',
      sealBorder: 'rgba(255,248,243,0.90)',
      sealText: '#FFF8F3',
      dayBadgeBg: '#FFFFFF',
      dayRing: ['#F08A6E', '#F7C6B5', '#E2683F'],
      dayRingInner: 'rgba(226,104,63,0.22)',
      dayLabel: '#B54A28',
      dayKo: '#574B48',
      divider: 'rgba(226,104,63,0.16)',
      pillarBg: '#FFFFFF',
      pillarDayBg: '#FDEDE6',
      pillarBorder: 'rgba(226,104,63,0.30)',
      pillarDayBorder: '#E2683F',
      pillarMissingBorder: 'rgba(138,127,122,0.36)',
      pillarPos: '#6E615D',
      pillarPosDay: '#B54A28',
      pillarMini: '#B54A28',
      missingText: '#8A7F7A',
      pillarSub: '#574B48',
      el: { 목: '#4E8A3A', 화: '#D9644A', 토: '#B67A12', 금: '#6A59D6', 수: '#3D7FCB' },
      elTrack: '#F3E7E0',
      elValue: '#3A3230',
      metricBg: '#FFFFFF',
      metricBorder: '#F7C6B5',
      metricLabel: '#B54A28',
      quoteBg: '#FDEDE6',
      quoteBorder: '#F7C6B5',
      quoteBar: '#E2683F',
      quoteLine: '#3A3230',
      footerRule: 'rgba(226,104,63,0.16)'
    },
    navy: {
      id: 'navy',
      label: '남색·금박',
      hint: '남색 바탕에 금박 테두리',
      bg: ['#0a0e17', '#0d1320', '#080b12'],
      glow1: ['rgba(217,182,101,0.20)', 'rgba(217,182,101,0)'],
      glow2: ['rgba(74,134,207,0.14)', 'rgba(74,134,207,0)'],
      border: 'rgba(217,182,101,0.52)',
      borderInner: 'rgba(217,182,101,0.16)',
      accent: '#d9b665',
      accentSoft: '#f0d79a',
      text: '#f2eee4',
      textSoft: 'rgba(236,233,226,0.78)',
      muted: 'rgba(236,233,226,0.62)',
      disclaimer: 'rgba(236,233,226,0.44)',
      sealBg: 'rgba(150,36,32,0.92)',
      sealBorder: 'rgba(240,215,154,0.8)',
      sealText: '#f5e3b8',
      dayBadgeBg: 'rgba(19,26,40,0.92)',
      dayRing: ['rgba(240,215,154,0.95)', 'rgba(217,182,101,0.55)', 'rgba(163,124,37,0.95)'],
      dayRingInner: 'rgba(217,182,101,0.20)',
      dayLabel: 'rgba(217,182,101,0.8)',
      dayKo: 'rgba(236,233,226,0.82)',
      divider: 'rgba(217,182,101,0.14)',
      pillarBg: 'rgba(19,26,40,0.88)',
      pillarDayBg: 'rgba(28,34,48,0.94)',
      pillarBorder: 'rgba(217,182,101,0.26)',
      pillarDayBorder: 'rgba(240,215,154,0.9)',
      pillarMissingBorder: 'rgba(141,150,168,0.3)',
      pillarPos: 'rgba(236,233,226,0.55)',
      pillarPosDay: '#d9b665',
      pillarMini: 'rgba(217,182,101,0.8)',
      missingText: 'rgba(141,150,168,0.8)',
      pillarSub: 'rgba(236,233,226,0.66)',
      el: { 목: '#46b97a', 화: '#e0605a', 토: '#cf9f3f', 금: '#cfd6e2', 수: '#4a86cf' },
      elTrack: 'rgba(236,233,226,0.08)',
      elValue: 'rgba(236,233,226,0.85)',
      metricBg: 'rgba(19,26,40,0.9)',
      metricBorder: 'rgba(217,182,101,0.32)',
      metricLabel: 'rgba(217,182,101,0.82)',
      quoteBg: 'rgba(217,182,101,0.07)',
      quoteBorder: 'rgba(217,182,101,0.34)',
      quoteBar: '#d9b665',
      quoteLine: '#f5e3b8',
      footerRule: 'rgba(217,182,101,0.14)'
    }
  };

  function normalizeStyle(style) {
    return (style === 'navy' || style === 'light') ? style : DEFAULT_STYLE;
  }
  function styleOf(style) {
    return STYLES[normalizeStyle(style)];
  }
  function styleLabel(style) {
    return styleOf(style).label;
  }

  function doc() { return global.document || null; }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }

  function todayLabel() {
    var d = new Date();
    return d.getFullYear() + '.' + pad2(d.getMonth() + 1) + '.' + pad2(d.getDate());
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

  /* 글자 단위로 줄을 나누고, maxLines를 넘으면 말줄임. 그린 줄 수를 돌려준다. */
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

  /* 한 줄에 들어가도록 글자 크기를 줄인다(최소 minSize). */
  function fitFont(ctx, text, maxWidth, startSize, minSize, weight) {
    var size = startSize;
    while (size > minSize) {
      ctx.font = (weight || 700) + ' ' + size + 'px ' + FONT;
      if (ctx.measureText(text).width <= maxWidth) break;
      size -= 2;
    }
    return size;
  }

  /* ---------- 카드 값 ---------- */
  function dataOf(result, analysis, interp, opts) {
    opts = opts || {};
    result = result || {};
    var st = styleOf(opts.style);
    var E = global.NOAH && global.NOAH.SajuEasy;
    var inp = result.input || {};
    var p = result.pillars || {};
    var map = [['년', p.year], ['월', p.month], ['일', p.day], ['시', p.hour]];
    var pillars = map.map(function (m) {
      var pl = m[1];
      if (!pl) return { pos: m[0], missing: true };
      return {
        pos: m[0], missing: false,
        stemHanja: pl.stemHanja || '', stemKo: pl.stemKo || '', stemElement: pl.stemElement || '',
        branchHanja: pl.branchHanja || '', branchKo: pl.branchKo || '', branchElement: pl.branchElement || ''
      };
    });

    var day = pillars[2] || {};
    var dayEl = day.stemElement || (analysis && analysis.dayElement) || '';
    var stemName = '';
    if (E && E._internal && E._internal.STEM && day.stemKo && E._internal.STEM[day.stemKo]) {
      stemName = E._internal.STEM[day.stemKo].name || '';
    }
    var elEasy = E && E.elementEasy ? E.elementEasy(dayEl) : null;
    var elNoun = elEasy ? (elEasy.noun || '') : '';

    var elements = EL_ORDER.map(function (el) {
      var found = null;
      if (analysis && analysis.elementPower) {
        analysis.elementPower.forEach(function (e) { if (e.element === el) found = e; });
      }
      var ratio = found ? Number(found.ratio) : 0;
      if (!found && result.counts && result.counts.elements) {
        var total = result.counts.total || 1;
        ratio = Math.round((result.counts.elements[el] || 0) / total * 1000) / 10;
      }
      if (!isFinite(ratio)) ratio = 0;
      return { element: el, hanja: EL_HANJA[el], ratio: Math.round(ratio * 10) / 10 };
    });

    var stg = analysis && analysis.strength ? analysis.strength : null;
    var trad = stg && stg.traditional ? stg.traditional : null;
    var modern = stg && stg.modern ? stg.modern : null;
    var strength = trad ? {
      label: trad.label || '',
      score: trad.score != null ? trad.score : null,
      easy: E && E.strengthShort ? E.strengthShort(trad.label) : (trad.label || ''),
      modern: modern ? (modern.label + ' ' + (Math.round((modern.ratio || 0) * 10) / 10) + '%') : ''
    } : null;

    var ys = analysis && analysis.yongsin ? analysis.yongsin.eokbu : null;
    var yongsin = null;
    if (ys && ys.element) {
      var ye = E && E.elementEasy ? E.elementEasy(ys.element) : null;
      yongsin = {
        element: ys.element,
        hanja: ys.hanja || EL_HANJA[ys.element] || '',
        tenGod: ys.tenGod || '',
        easy: ye ? (ye.noun + ' 기운') : (ys.element + ' 기운')
      };
    }

    var gk = analysis && analysis.gyeokguk ? analysis.gyeokguk : null;
    var gyeok = gk && gk.name ? {
      name: gk.name,
      hanja: gk.hanja || '',
      strength: gk.strength || '',
      mainStem: gk.mainStem || ''
    } : null;

    var easy = interp && interp.easy ? interp.easy : null;
    var facts = interp && interp.facts ? interp.facts : null;
    var nickname = (easy && easy.nickname) || '';
    var oneLiner = (easy && easy.oneLiner) || '';
    if (!oneLiner && interp && interp.briefing && interp.briefing.line) oneLiner = interp.briefing.line;
    if (!nickname && strength) nickname = '타고난 힘은 ' + strength.easy;

    var name = String(opts.name != null ? opts.name : (inp.name || '')).trim();
    var solar = result.solar || {};
    var birth = solar.year ? (solar.year + '-' + pad2(solar.month) + '-' + pad2(solar.day)) : '';
    var time = inp.unknownTime ? '시간 모름'
      : (inp.hour != null ? pad2(inp.hour) + ':' + pad2(inp.minute || 0) : '');

    return {
      name: name,
      birth: birth,
      time: time,
      gender: inp.gender === 'female' ? '여성' : '남성',
      style: st.id,
      styleLabel: st.label,
      day: {
        hanja: day.stemHanja || '', ko: day.stemKo || '', element: dayEl,
        stemName: stemName, elementNoun: elNoun
      },
      pillars: pillars,
      elements: elements,
      strength: strength,
      yongsin: yongsin,
      gyeok: gyeok,
      nickname: nickname,
      oneLiner: oneLiner,
      dayKo: (facts && facts.dayKo) || day.stemKo || '',
      dayHanja: (facts && facts.dayHanja) || day.stemHanja || '',
      date: todayLabel(),
      version: 'NOAH SAJU v3.26',
      engine: 'NOAH PRECISION SAJU v1.0'
    };
  }

  /* ---------- 그리기 ---------- */
  function draw(canvas, data) {
    var ctx = canvas.getContext('2d');
    var st = styleOf(data && data.style);
    var GOLD = st.accent;
    var GOLD_SOFT = st.accentSoft;
    var PAPER = st.text;
    var MUTED = st.muted;
    var EL_COLOR = st.el;

    canvas.width = W;
    canvas.height = H;
    ctx.clearRect(0, 0, W, H);

    /* 배경 — 스타일 팔레트 */
    var bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, st.bg[0]);
    bg.addColorStop(0.5, st.bg[1]);
    bg.addColorStop(1, st.bg[2]);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    var glow = ctx.createRadialGradient(880, 80, 10, 880, 80, 640);
    glow.addColorStop(0, st.glow1[0]);
    glow.addColorStop(1, st.glow1[1]);
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, 720);

    var glow2 = ctx.createRadialGradient(120, 1280, 10, 120, 1280, 520);
    glow2.addColorStop(0, st.glow2[0]);
    glow2.addColorStop(1, st.glow2[1]);
    ctx.fillStyle = glow2;
    ctx.fillRect(0, 760, W, 680);

    /* 테두리 — 얇게 두 겹 */
    ctx.strokeStyle = st.border;
    ctx.lineWidth = 2.5;
    roundRect(ctx, 34, 34, W - 68, H - 68, 26);
    ctx.stroke();
    ctx.strokeStyle = st.borderInner;
    ctx.lineWidth = 1;
    roundRect(ctx, 46, 46, W - 92, H - 92, 20);
    ctx.stroke();

    /* 헤더 */
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = GOLD;
    ctx.font = '700 40px ' + FONT;
    ctx.fillText('NOAH SAJU', 88, 112);
    ctx.fillStyle = MUTED;
    ctx.font = '400 21px ' + FONT;
    ctx.fillText('내 사주 한눈에 · 핵심 요약 카드', 88, 146);

    /* 낙관 命 */
    ctx.fillStyle = st.sealBg;
    roundRect(ctx, 924, 70, 76, 76, 10);
    ctx.fill();
    ctx.strokeStyle = st.sealBorder;
    ctx.lineWidth = 2;
    roundRect(ctx, 928, 74, 68, 68, 8);
    ctx.stroke();
    ctx.fillStyle = st.sealText;
    ctx.font = '700 38px ' + FONT;
    ctx.textAlign = 'center';
    ctx.fillText('命', 962, 124);
    ctx.textAlign = 'left';

    /* 이름 · 생년월일시 */
    ctx.fillStyle = GOLD;
    ctx.font = '700 20px ' + FONT;
    ctx.fillText('내 사주 한눈에', 88, 196);

    var nameText = data.name || '사주 분석';
    fitFont(ctx, nameText, 520, 50, 30, 700);
    ctx.fillStyle = PAPER;
    ctx.fillText(nameText, 88, 252);
    var nameW = ctx.measureText(nameText).width;
    if (data.name) {
      ctx.fillStyle = GOLD;
      ctx.font = '400 25px ' + FONT;
      ctx.fillText('님의 사주', 88 + nameW + 12, 250);
    }
    var meta = [];
    if (data.birth) meta.push('양력 ' + data.birth);
    if (data.time) meta.push(data.time);
    if (data.gender) meta.push(data.gender);
    fitFont(ctx, meta.join(' · '), 640, 25, 19, 400);
    ctx.fillStyle = st.textSoft;
    ctx.fillText(meta.join(' · '), 88, 296);

    /* 일간 배지 (오른쪽 원) */
    var cx = 862, cy = 236, rr = 92;
    ctx.beginPath();
    ctx.arc(cx, cy, rr, 0, Math.PI * 2);
    ctx.fillStyle = st.dayBadgeBg;
    ctx.fill();
    var ring = ctx.createLinearGradient(cx - rr, cy - rr, cx + rr, cy + rr);
    ring.addColorStop(0, st.dayRing[0]);
    ring.addColorStop(0.5, st.dayRing[1]);
    ring.addColorStop(1, st.dayRing[2]);
    ctx.strokeStyle = ring;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, rr - 10, 0, Math.PI * 2);
    ctx.strokeStyle = st.dayRingInner;
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = st.dayLabel;
    ctx.font = '700 17px ' + FONT;
    ctx.fillText('일간', cx, cy - 42);
    ctx.fillStyle = EL_COLOR[data.day.element] || GOLD_SOFT;
    ctx.font = '800 66px ' + FONT;
    ctx.fillText(data.day.hanja || '—', cx, cy + 22);
    ctx.fillStyle = st.dayKo;
    ctx.font = '600 18px ' + FONT;
    var dayLabel = (data.day.ko || '') + (data.day.element || '');
    ctx.fillText(dayLabel.slice(0, 12), cx, cy + 52);
    ctx.textAlign = 'left';

    /* 구분선 */
    ctx.strokeStyle = st.divider;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(88, 334);
    ctx.lineTo(992, 334);
    ctx.stroke();

    /* 사주 원국 8글자 */
    ctx.fillStyle = GOLD;
    ctx.font = '700 25px ' + FONT;
    ctx.fillText('사주 원국 8글자', 88, 374);
    ctx.fillStyle = MUTED;
    ctx.font = '400 18px ' + FONT;
    ctx.textAlign = 'right';
    ctx.fillText(data.day.stemName ? '일간 ' + data.day.ko + ' · ' + data.day.stemName : '일주 위 글자가 일간', 992, 374);
    ctx.textAlign = 'left';

    var colW = 214, gap = 18, startX = 88, top = 394, colH = 252;
    data.pillars.forEach(function (pl, i) {
      var x = startX + i * (colW + gap);
      var isDay = i === 2;
      ctx.fillStyle = isDay ? st.pillarDayBg : st.pillarBg;
      roundRect(ctx, x, top, colW, colH, 16);
      ctx.fill();
      ctx.strokeStyle = pl.missing ? st.pillarMissingBorder
        : (isDay ? st.pillarDayBorder : st.pillarBorder);
      ctx.lineWidth = isDay ? 2.5 : 1.5;
      roundRect(ctx, x, top, colW, colH, 16);
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.fillStyle = isDay ? st.pillarPosDay : st.pillarPos;
      ctx.font = '600 20px ' + FONT;
      ctx.fillText(pl.pos + '주', x + colW / 2, top + 32);
      if (isDay) {
        ctx.fillStyle = st.pillarMini;
        ctx.font = '600 15px ' + FONT;
        ctx.fillText('일간', x + colW - 26, top + 26);
      }

      if (pl.missing) {
        ctx.fillStyle = st.missingText;
        ctx.font = '400 24px ' + FONT;
        ctx.fillText('시간 모름', x + colW / 2, top + 138);
      } else {
        ctx.fillStyle = EL_COLOR[pl.stemElement] || PAPER;
        ctx.font = '700 72px ' + FONT;
        ctx.fillText(pl.stemHanja, x + colW / 2, top + 112);
        ctx.fillStyle = EL_COLOR[pl.branchElement] || PAPER;
        ctx.font = '700 72px ' + FONT;
        ctx.fillText(pl.branchHanja, x + colW / 2, top + 192);
        ctx.fillStyle = st.pillarSub;
        ctx.font = '400 19px ' + FONT;
        ctx.fillText(pl.stemKo + ' · ' + pl.branchKo, x + colW / 2, top + 232);
      }
      ctx.textAlign = 'left';
    });

    /* 오행 분포 */
    ctx.fillStyle = GOLD;
    ctx.font = '700 25px ' + FONT;
    ctx.fillText('오행 분포', 88, 694);
    ctx.fillStyle = MUTED;
    ctx.font = '400 18px ' + FONT;
    ctx.textAlign = 'right';
    ctx.fillText('세력 비중 % (월령·통근 반영)', 992, 694);
    ctx.textAlign = 'left';

    data.elements.forEach(function (e, i) {
      var y = 730 + i * 40;
      var color = EL_COLOR[e.element] || PAPER;
      ctx.fillStyle = color;
      ctx.font = '700 21px ' + FONT;
      ctx.fillText(e.hanja + ' ' + e.element, 88, y + 7);
      var trackX = 200, trackW = 690, trackH = 16;
      ctx.fillStyle = st.elTrack;
      roundRect(ctx, trackX, y - 9, trackW, trackH, trackH / 2);
      ctx.fill();
      var w = Math.max(trackH, Math.min(trackW, trackW * (e.ratio / 100)));
      ctx.fillStyle = color;
      roundRect(ctx, trackX, y - 9, w, trackH, trackH / 2);
      ctx.fill();
      ctx.fillStyle = st.elValue;
      ctx.font = '700 20px ' + FONT;
      ctx.textAlign = 'right';
      ctx.fillText(e.ratio + '%', 992, y + 7);
      ctx.textAlign = 'left';
    });

    /* 핵심 지표 3칸 — 신강/신약 · 용신 · 격국 */
    var boxTop = 920, boxH = 132, boxW = 290, boxGap = 17;
    var metrics = [];
    if (data.strength) {
      metrics.push({
        label: '신강 · 신약',
        main: data.strength.label + (data.strength.score != null ? ' ' + data.strength.score + '점' : ''),
        sub: data.strength.easy || ''
      });
    }
    if (data.yongsin) {
      metrics.push({
        label: '용신 (억부)',
        main: data.yongsin.element + (data.yongsin.hanja ? ' ' + data.yongsin.hanja : '') + (data.yongsin.tenGod ? ' · ' + data.yongsin.tenGod : ''),
        sub: data.yongsin.easy || ''
      });
    }
    if (data.gyeok) {
      metrics.push({
        label: '격국',
        main: data.gyeok.name + (data.gyeok.hanja ? ' ' + data.gyeok.hanja : ''),
        sub: data.gyeok.mainStem ? '월지 본기 ' + data.gyeok.mainStem : '월지 본기 기준'
      });
    }
    while (metrics.length < 3) {
      metrics.push({ label: '—', main: '—', sub: '' });
    }
    metrics.slice(0, 3).forEach(function (m, i) {
      var x = 88 + i * (boxW + boxGap);
      ctx.fillStyle = st.metricBg;
      roundRect(ctx, x, boxTop, boxW, boxH, 16);
      ctx.fill();
      ctx.strokeStyle = st.metricBorder;
      ctx.lineWidth = 1.5;
      roundRect(ctx, x, boxTop, boxW, boxH, 16);
      ctx.stroke();
      ctx.fillStyle = st.metricLabel;
      ctx.font = '600 18px ' + FONT;
      ctx.fillText(m.label, x + 18, boxTop + 32);
      ctx.fillStyle = PAPER;
      fitFont(ctx, m.main, boxW - 36, 29, 18, 700);
      ctx.fillText(m.main, x + 18, boxTop + 74);
      ctx.fillStyle = MUTED;
      fitFont(ctx, m.sub, boxW - 36, 19, 15, 400);
      ctx.fillText(m.sub, x + 18, boxTop + 108);
    });

    /* 성향 핵심 한 줄 */
    var nsY = 1076, nsH = 190;
    ctx.fillStyle = st.quoteBg;
    roundRect(ctx, 88, nsY, 904, nsH, 18);
    ctx.fill();
    ctx.strokeStyle = st.quoteBorder;
    ctx.lineWidth = 1.5;
    roundRect(ctx, 88, nsY, 904, nsH, 18);
    ctx.stroke();
    ctx.fillStyle = st.quoteBar;
    roundRect(ctx, 114, nsY + 26, 4, nsH - 52, 2);
    ctx.fill();
    ctx.fillStyle = GOLD;
    ctx.font = '700 20px ' + FONT;
    ctx.fillText('성향 핵심 한 줄', 134, nsY + 40);
    ctx.fillStyle = GOLD_SOFT;
    fitFont(ctx, data.nickname || '내 사주 성향', 820, 30, 20, 700);
    ctx.fillText(data.nickname || '내 사주 성향', 134, nsY + 82);
    ctx.fillStyle = st.quoteLine;
    ctx.font = '500 25px ' + FONT;
    wrapText(ctx, data.oneLiner || '해석을 만들지 못했습니다.', 134, nsY + 122, 820, 34, 2);

    /* 푸터 */
    ctx.strokeStyle = st.footerRule;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(88, 1294);
    ctx.lineTo(992, 1294);
    ctx.stroke();

    ctx.fillStyle = GOLD;
    ctx.font = '700 23px ' + FONT;
    ctx.fillText(data.version, 88, 1330);
    ctx.fillStyle = MUTED;
    ctx.font = '400 19px ' + FONT;
    ctx.textAlign = 'right';
    ctx.fillText('NOAH 사주명리 연구실 · ' + data.date, 992, 1330);
    ctx.textAlign = 'left';

    ctx.fillStyle = st.disclaimer;
    ctx.font = '400 17px ' + FONT;
    wrapText(ctx, '사주명리학은 과학적으로 검증된 성격 진단이나 미래 예측 수단이 아닙니다. 화면의 오행 %는 세력의 상대 비중이며 운세 점수·확률이 아닙니다. 이 카드는 전통 명리학 계산 규칙에 따른 참고 자료입니다.', 88, 1358, 904, 22, 2);

    return ctx;
  }

  /* ---------- 생성 ---------- */
  function render(result, analysis, interp, opts) {
    return new Promise(function (resolve, reject) {
      var d = doc();
      if (!d) { reject(new Error('NO_DOCUMENT')); return; }
      try {
        var data = dataOf(result, analysis, interp, opts || {});
        var canvas = d.createElement('canvas');
        draw(canvas, data);
        var dataUrl;
        try {
          dataUrl = canvas.toDataURL('image/png');
        } catch (e) {
          reject(new Error('CANVAS_EXPORT'));
          return;
        }
        resolve({
          canvas: canvas,
          dataUrl: dataUrl,
          width: canvas.width,
          height: canvas.height,
          data: data
        });
      } catch (e) {
        reject(e);
      }
    });
  }

  function sanitize(s) {
    return String(s || 'saju').replace(/[\\/:*?"<>|\r\n\t]+/g, '-').replace(/\s+/g, '-').slice(0, 60);
  }

  function filename(result) {
    var d = new Date();
    var n = (result && result.input && result.input.name ? String(result.input.name).trim() : '') || '사주';
    return 'noah-saju-onelook-' + sanitize(n) + '-' +
      d.getFullYear() + pad2(d.getMonth() + 1) + pad2(d.getDate()) + '.png';
  }

  global.NOAH = global.NOAH || {};
  global.NOAH.SajuV22Card = {
    VERSION: VERSION,
    W: W,
    H: H,
    FONT: FONT,
    STYLES: STYLES,
    DEFAULT_STYLE: DEFAULT_STYLE,
    EL_HANJA: EL_HANJA,
    EL_ORDER: EL_ORDER,
    normalizeStyle: normalizeStyle,
    styleLabel: styleLabel,
    styleInfo: styleOf,
    dataOf: dataOf,
    draw: draw,
    render: render,
    filename: filename,
    _internal: { roundRect: roundRect, wrapText: wrapText, fitFont: fitFont }
  };
})(typeof window !== 'undefined' ? window : globalThis);
