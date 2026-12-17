/* NOAH SAJU — v1.7 궁합 100점 공유 카드 (canvas 1080×1440)
 * ------------------------------------------------------------------
 *   NOAH.SajuCompatCard
 *     dataOf(res, opts)     궁합 결과 → 카드에 그릴 값
 *     draw(canvas, data)    카드 그리기(순수 canvas, 외부 라이브러리 없음)
 *     render(res, opts)     카드 생성 → {canvas, dataUrl, width, height, data}
 *     filename(res)         내려받기 파일 이름
 *
 * 카드에 담는 것: 두 사람의 이름(또는 호칭) · 일간/오행 궁합 요약 ·
 * 100점 총점 배지 · 점수가 매겨진 항목의 막대 그래프 · 핵심 조언 한 줄 ·
 * NOAH SAJU v1.7 푸터. 사진을 쓰지 않으므로 file:// 에서도 캔버스가 오염되지 않는다.
 *
 * 원칙: 카드의 100점은 관계의 성공 확률·지속 가능성이 아니라 두 원국의
 * 맞물림을 100점 척도로 옮긴 표시다(기존 NOAH.SajuCompatibility.compatScore 재사용).
 */
(function (global) {
  'use strict';

  var VERSION = '1.7.0';
  var W = 1080, H = 1440;
  var FONT = '"Noto Sans CJK KR","Noto Sans KR",Pretendard,"Malgun Gothic","Apple SD Gothic Neo",sans-serif';
  var GOLD = '#d9b665';
  var GOLD_SOFT = '#f0d79a';
  var PAPER = '#f2eee4';
  var MUTED = 'rgba(236,233,226,0.62)';
  var FAINT = 'rgba(236,233,226,0.34)';

  function doc() { return global.document || null; }
  function pct1(v) { return (Math.round((v || 0) * 10) / 10) + '%'; }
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

  function personOf(p, fallback) {
    p = p || {};
    return {
      name: (p.name || '').trim() || fallback,
      label: p.label || fallback,
      dayKo: p.dayKo || '',
      dayHanja: p.dayHanja || '',
      dayElement: p.dayElement || '',
      solar: p.solar || '',
      gender: p.gender === 'female' ? '여성' : '남성',
      unknownTime: !!p.unknownTime
    };
  }

  /* ---------- 카드 값 ---------- */
  function dataOf(res, opts) {
    opts = opts || {};
    res = res || {};
    var E = global.NOAH && global.NOAH.SajuEasy;
    function elNoun(el) { var x = E && E.elementEasy ? E.elementEasy(el) : null; return x ? x.noun : el; }

    var score = res.score || {};
    var all = score.items || [];
    var items = all.filter(function (it) { return it.score != null; });
    var na = all.filter(function (it) { return it.score == null; });

    var rel = (res.relations && res.relations.dayStem) || {};
    var el = (res.cards && res.cards.elements && res.cards.elements.detail) || null;
    var elLine = '서로 크게 채우거나 겹치는 기운은 없어요';
    if (el && (el.complement || []).length) {
      var c = el.complement[0];
      var a = el.a[c], b = el.b[c];
      var fromA = a >= b;
      elLine = (fromA ? 'A' : 'B') + '의 ' + elNoun(c) + ' 기운 ' + pct1(fromA ? a : b) +
        '이 ' + (fromA ? 'B' : 'A') + '의 부족(' + pct1(fromA ? b : a) + ')을 채워요';
    } else if (el && (el.excess || []).length) {
      var ex = el.excess[0];
      elLine = '두 사람을 합치면 ' + elNoun(ex) + ' 기운이 ' + pct1(el.combined[ex]) + '로 겹쳐요';
    } else if (el && (el.missing || []).length) {
      elLine = '두 사람 모두 ' + elNoun(el.missing[0]) + ' 기운이 거의 없어요';
    }

    var adviceItems = (res.cards && res.cards.strategy && res.cards.strategy.items) || [];
    var advice = adviceItems[0] || '두 사람의 구조에서 나온 제안을 하나씩 시도해 보세요.';

    return {
      a: personOf(res.a, 'A'),
      b: personOf(res.b, 'B'),
      dayRel: rel.name || '뚜렷한 관계 없음',
      elLine: elLine,
      total: score.total,
      scoredCount: score.scoredCount || items.length,
      items: items,
      na: na,
      advice: advice,
      date: todayLabel(),
      version: 'NOAH SAJU v1.7',
      engine: 'NOAH COMPATIBILITY v1.1'
    };
  }

  /* ---------- 그리기 ---------- */
  function draw(canvas, data) {
    var ctx = canvas.getContext('2d');
    canvas.width = W;
    canvas.height = H;
    ctx.clearRect(0, 0, W, H);

    /* 배경 — 남색 */
    var bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#0a0e17');
    bg.addColorStop(0.5, '#0d1320');
    bg.addColorStop(1, '#080b12');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    var glow = ctx.createRadialGradient(880, 80, 10, 880, 80, 640);
    glow.addColorStop(0, 'rgba(217,182,101,0.20)');
    glow.addColorStop(1, 'rgba(217,182,101,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, 720);

    var glow2 = ctx.createRadialGradient(120, 1280, 10, 120, 1280, 520);
    glow2.addColorStop(0, 'rgba(74,134,207,0.14)');
    glow2.addColorStop(1, 'rgba(74,134,207,0)');
    ctx.fillStyle = glow2;
    ctx.fillRect(0, 760, W, 680);

    /* 금박 테두리 — 얇게 두 겹 */
    ctx.strokeStyle = 'rgba(217,182,101,0.52)';
    ctx.lineWidth = 2.5;
    roundRect(ctx, 34, 34, W - 68, H - 68, 26);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(217,182,101,0.16)';
    ctx.lineWidth = 1;
    roundRect(ctx, 46, 46, W - 92, H - 92, 20);
    ctx.stroke();

    /* 헤더 */
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = GOLD;
    ctx.font = '700 42px ' + FONT;
    ctx.fillText('NOAH SAJU', 88, 122);
    ctx.fillStyle = MUTED;
    ctx.font = '400 22px ' + FONT;
    ctx.fillText('궁합 카드 · 두 원국의 구조 비교', 88, 158);

    /* 낙관 合 */
    ctx.fillStyle = 'rgba(150,36,32,0.92)';
    roundRect(ctx, 924, 74, 76, 76, 10);
    ctx.fill();
    ctx.strokeStyle = 'rgba(240,215,154,0.8)';
    ctx.lineWidth = 2;
    roundRect(ctx, 928, 78, 68, 68, 8);
    ctx.stroke();
    ctx.fillStyle = '#f5e3b8';
    ctx.font = '700 38px ' + FONT;
    ctx.textAlign = 'center';
    ctx.fillText('合', 962, 128);
    ctx.textAlign = 'left';

    /* 이름 */
    ctx.fillStyle = GOLD;
    ctx.font = '700 21px ' + FONT;
    ctx.fillText('궁합 100점 환산', 88, 216);

    var nameText = data.a.name + '  ·  ' + data.b.name;
    fitFont(ctx, nameText, 640, 52, 30, 700);
    var nameA = data.a.name;
    var sepW = ctx.measureText('  ·  ').width;
    ctx.fillStyle = PAPER;
    ctx.fillText(nameA, 88, 278);
    var aw = ctx.measureText(nameA).width;
    ctx.fillStyle = GOLD;
    ctx.fillText('  ·  ', 88 + aw, 278);
    ctx.fillStyle = GOLD_SOFT;
    ctx.fillText(data.b.name, 88 + aw + sepW, 278);
    ctx.fillStyle = PAPER;

    /* 일간 · 오행 요약 */
    var dayLine = 'A 일간 ' + (data.a.dayHanja ? data.a.dayHanja + ' ' : '') + data.a.dayKo +
      (data.a.dayElement ? '(' + data.a.dayElement + ')' : '') + ' · B 일간 ' +
      (data.b.dayHanja ? data.b.dayHanja + ' ' : '') + data.b.dayKo +
      (data.b.dayElement ? '(' + data.b.dayElement + ')' : '') + ' — ' + data.dayRel;
    fitFont(ctx, dayLine, 660, 27, 20, 400);
    ctx.fillStyle = 'rgba(236,233,226,0.84)';
    ctx.fillText(dayLine, 88, 322);
    fitFont(ctx, data.elLine, 660, 24, 19, 400);
    ctx.fillStyle = MUTED;
    ctx.fillText(data.elLine, 88, 360);

    /* 100점 배지 */
    var cx = 862, cy = 268, rr = 104;
    ctx.beginPath();
    ctx.arc(cx, cy, rr, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(19,26,40,0.92)';
    ctx.fill();
    var ring = ctx.createLinearGradient(cx - rr, cy - rr, cx + rr, cy + rr);
    ring.addColorStop(0, 'rgba(240,215,154,0.95)');
    ring.addColorStop(0.5, 'rgba(217,182,101,0.55)');
    ring.addColorStop(1, 'rgba(163,124,37,0.95)');
    ctx.strokeStyle = ring;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, rr - 11, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(217,182,101,0.20)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = GOLD_SOFT;
    ctx.font = '800 82px ' + FONT;
    ctx.fillText(data.total == null ? '—' : String(data.total), cx, cy + 22);
    ctx.fillStyle = MUTED;
    ctx.font = '400 21px ' + FONT;
    ctx.fillText('/ 100', cx, cy + 56);
    ctx.fillStyle = 'rgba(217,182,101,0.75)';
    ctx.font = '700 16px ' + FONT;
    ctx.fillText('총점', cx, cy - 56);
    ctx.textAlign = 'left';

    /* 구분선 */
    ctx.strokeStyle = 'rgba(217,182,101,0.14)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(88, 404);
    ctx.lineTo(992, 404);
    ctx.stroke();

    /* 항목별 점수 */
    ctx.fillStyle = GOLD;
    ctx.font = '700 26px ' + FONT;
    ctx.fillText('항목별 점수', 88, 446);
    ctx.fillStyle = MUTED;
    ctx.font = '400 20px ' + FONT;
    ctx.textAlign = 'right';
    ctx.fillText('숫자를 매긴 ' + data.scoredCount + '개 항목' +
      (data.na.length ? ' · 해석 ' + data.na.length + '개는 점수 없음' : ''), 992, 446);
    ctx.textAlign = 'left';

    var rowTop = 500, step = data.items.length >= 6 ? 92 : 104, trackX = 88, trackW = 904, trackH = 16;
    data.items.forEach(function (it, i) {
      var y = rowTop + i * step;
      ctx.fillStyle = 'rgba(236,233,226,0.92)';
      ctx.font = '600 26px ' + FONT;
      ctx.fillText(it.easyTitle || it.title, trackX, y);
      ctx.fillStyle = GOLD_SOFT;
      ctx.font = '800 30px ' + FONT;
      ctx.textAlign = 'right';
      ctx.fillText(String(it.score), 992, y);
      ctx.textAlign = 'left';

      ctx.fillStyle = 'rgba(236,233,226,0.08)';
      roundRect(ctx, trackX, y + 18, trackW, trackH, trackH / 2);
      ctx.fill();

      var w = Math.max(trackH, trackW * Math.max(0, Math.min(100, it.score)) / 100);
      var fill = ctx.createLinearGradient(trackX, 0, trackX + trackW, 0);
      fill.addColorStop(0, '#8f6c22');
      fill.addColorStop(0.55, '#d9b665');
      fill.addColorStop(1, '#f2dda4');
      ctx.fillStyle = fill;
      roundRect(ctx, trackX, y + 18, w, trackH, trackH / 2);
      ctx.fill();
    });
    /* 점수가 없는 항목(성향·의사소통·개선 전략, 출생시간 모름)은 위 머리글에 숫자로 밝힌다 */

    /* 핵심 조언 */
    var boxY = 1044, boxH = 186;
    ctx.fillStyle = 'rgba(217,182,101,0.07)';
    roundRect(ctx, 88, boxY, 904, boxH, 18);
    ctx.fill();
    ctx.strokeStyle = 'rgba(217,182,101,0.34)';
    ctx.lineWidth = 1.5;
    roundRect(ctx, 88, boxY, 904, boxH, 18);
    ctx.stroke();
    ctx.fillStyle = GOLD;
    roundRect(ctx, 114, boxY + 26, 4, boxH - 52, 2);
    ctx.fill();
    ctx.fillStyle = GOLD;
    ctx.font = '700 22px ' + FONT;
    ctx.fillText('핵심 조언', 134, boxY + 46);
    ctx.fillStyle = '#f5e3b8';
    ctx.font = '600 31px ' + FONT;
    wrapText(ctx, data.advice, 134, boxY + 92, 816, 44, 3);

    /* 푸터 */
    ctx.strokeStyle = 'rgba(217,182,101,0.14)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(88, 1268);
    ctx.lineTo(992, 1268);
    ctx.stroke();

    ctx.fillStyle = GOLD;
    ctx.font = '700 24px ' + FONT;
    ctx.fillText(data.version, 88, 1308);
    ctx.fillStyle = MUTED;
    ctx.font = '400 20px ' + FONT;
    ctx.textAlign = 'right';
    ctx.fillText('NOAH 사주명리 연구실 · ' + data.date, 992, 1308);
    ctx.textAlign = 'left';

    ctx.fillStyle = 'rgba(236,233,226,0.44)';
    ctx.font = '400 19px ' + FONT;
    wrapText(ctx, '사주명리학은 과학적으로 검증된 관계 진단 수단이 아닙니다. 이 100점은 관계의 성공 확률이나 오래 갈 가능성이 아니라, 두 원국이 얼마나 맞물리고 부딪히는지를 100점 척도로 옮긴 표시입니다.', 88, 1348, 904, 28, 2);

    return ctx;
  }

  /* ---------- 생성 ---------- */
  function render(res, opts) {
    return new Promise(function (resolve, reject) {
      var d = doc();
      if (!d) { reject(new Error('NO_DOCUMENT')); return; }
      try {
        var data = dataOf(res, opts || {});
        var canvas = d.createElement('canvas');
        draw(canvas, data);
        resolve({
          canvas: canvas,
          dataUrl: canvas.toDataURL('image/png'),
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
    return String(s || 'compat').replace(/[\\/:*?"<>|\r\n\t]+/g, '-').replace(/\s+/g, '-').slice(0, 60);
  }

  function filename(res) {
    var d = new Date();
    var a = (res && res.a && res.a.name ? res.a.name : 'A');
    var b = (res && res.b && res.b.name ? res.b.name : 'B');
    return 'noah-saju-compat-' + sanitize(a) + '-' + sanitize(b) + '-' +
      d.getFullYear() + pad2(d.getMonth() + 1) + pad2(d.getDate()) + '.png';
  }

  global.NOAH = global.NOAH || {};
  global.NOAH.SajuCompatCard = {
    VERSION: VERSION,
    W: W,
    H: H,
    FONT: FONT,
    dataOf: dataOf,
    draw: draw,
    render: render,
    filename: filename,
    _internal: { roundRect: roundRect, wrapText: wrapText, fitFont: fitFont }
  };
})(typeof window !== 'undefined' ? window : globalThis);
