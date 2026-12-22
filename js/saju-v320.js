/* NOAH SAJU — v3.20 「7일 흐름 · 하루씩 보기」 요일 보정 + 「쉬운 말만 보기」 연동
 * ------------------------------------------------------------------
 *   NOAH.SajuV320
 *     VERSION               3.20.0
 *     EASY_WORD             십성 → 쉬운 말 짧은 꼬리 (SajuEasy.godEasy 정의에서 뽑은 말만 쓴다)
 *     fixWeekday(tip, dateStr, weekdayChar)
 *                           dayFortune().do[0] 앞머리에 실제 요일과 어긋나는 요일 접두
 *                           ('월요일 아침에 …' 등)가 있으면 표시에서만 벗겨 낸다.
 *                           · 요일이 같으면 그대로 둔다 · 요일이 다르면 요일(과 붙은 조사)만 벗김
 *                           · 뒤가 '아침에/오전에/…' 같은 장면이면 그 장면은 남긴다
 *                           · 벗기고 남는 것이 없으면 실제 요일로 바꾼다
 *     easyMetaFor(ko, stemGod, branchGod)
 *                           '{간지}일 · {쉬운 말}/{쉬운 말} 기운' — 원어 십성 대신 기존
 *                           SajuEasy.godEasy 정의의 핵심 말만 사용한다(새 뜻·새 규칙 0).
 *     detailsFor(model, opts)   V319.detailsFor(model, opts) 결과를 그대로 받아
 *                           tip(요일 보정)·meta(쉬운 말 토글 반영)·line·ariaLabel 만 다시 만든다.
 *                           opts.easy 를 주면 그 값으로, 없으면 SajuV32.isEasyOnly() 상태를 따른다.
 *     enhance(box, opts)    V319.enhance 로 7줄을 그린 뒤, 각 줄의 .v318-day-advice 글자와
 *                           aria-label 을 v3.20 한 줄로 맞춘다. data-v320-* 속성으로 근거를 남긴다.
 *                           v3.18 의 접힘·44px·클릭 날짜 이동·DOM 구조는 그대로 둔다.
 *     syncEasy(scope)       「쉬운 말만 보기」가 켜지고 꺼질 때( SajuV32.setEasyOnly ) 지금 그려진
 *                           7줄의 메타·aria 만 다시 칠한다. 다시 계산하지 않는다.
 *     mount(box, opts)      V319.mount → enhance.
 *     readState(box)        V319.readState + 줄마다 tipRaw·weekdayFixed·removedWeekday·easy·easyMeta.
 *
 * 원칙
 *  · 계산 엔진·명리 규칙·점수·확률·등급·저장(localStorage)·백업 JSON 포맷을 건드리지 않는다.
 *  · 새 문장·새 해석을 만들지 않는다 — 요일 접두는 표시에서 벗기고, 쉬운 말은 SajuEasy 정의만 쓴다.
 *  · 같은 날짜·같은 사주·같은 토글 상태 → 언제나 같은 문장(결정적 · 무작위 없음).
 */

(function (global) {
  'use strict';

  var NH = global.NOAH || (global.NOAH = {});
  var VERSION = '3.20.0';
  var META_CLASS = 'v319-day-meta';
  var SEP_CLASS = 'v319-day-sep';
  var TIP_CLASS = 'v319-day-tip';

  var WEEKDAY_FULL = { '일': '일요일', '월': '월요일', '화': '화요일', '수': '수요일', '목': '목요일', '금': '금요일', '토': '토요일' };
  var WEEKDAY_CHAR = { '일요일': '일', '월요일': '월', '화요일': '화', '수요일': '수', '목요일': '목', '금요일': '금', '토요일': '토' };
  var WEEKDAY_LIST = ['일', '월', '화', '수', '목', '금', '토'];
  var WEEKDAY_RE = /^(일요일|월요일|화요일|수요일|목요일|금요일|토요일)/;
  /* 요일 뒤에 바로 붙는 조사 — 요일을 벗길 때 함께 벗긴다('월요일에 …' → '…') */
  var PARTICLE_RE = /^(에는|에|부터|까지|만|쯤|도|은|는|이|가)\s*/;

  /* 십성 → 쉬운 말 짧은 꼬리. 모두 SajuEasy.godEasy(g) 정의 문구에서 뽑은 말이다.
   *   비견 '내 힘으로 밀어붙이는 기운' → '내 힘'
   *   겁재 '경쟁하고 몫을 나누는 기운' → '경쟁'
   *   식신 '꾸준히 만들어 내는 기운' → '만들기'
   *   상관 '재능을 밖으로 드러내는 기운' → '재능'
   *   편재 '기회를 넓히는 기운' → '기회'
   *   정재 '알뜰하게 관리하는 기운' → '알뜰 관리'
   *   편관 '압박을 견디는 기운' → '압박'
   *   정관 '책임과 자리를 지키는 기운' → '책임'
   *   편인 '새로운 걸 파고드는 기운' → '파고들기'
   *   정인 '배우고 채우는 기운' → '배우기' */
  var EASY_WORD = {
    비견: '내 힘', 겁재: '경쟁', 식신: '만들기', 상관: '재능', 편재: '기회',
    정재: '알뜰 관리', 편관: '압박', 정관: '책임', 편인: '파고들기', 정인: '배우기'
  };
  var EASY_SUFFIX = ' 기운';

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function textOf(el) {
    return el ? String(el.textContent || '').replace(/\s+/g, ' ').trim() : '';
  }

  function cardOf(box) {
    if (!box) return null;
    if (box.id === 'todayWeekFlow' || (box.classList && box.classList.contains('v315-flow-card'))) return box;
    if (box.querySelector) return box.querySelector('#todayWeekFlow') || box.querySelector('.v315-flow-card');
    return null;
  }

  function endsSentence(s) {
    return /[.?!]$/.test(String(s || '').trim());
  }

  /* 'YYYY-MM-DD' → '일'~'토'. 시간대 영향을 받지 않게 UTC 기준 요일만 읽는다. */
  function weekdayCharOfDate(dateStr) {
    var m = String(dateStr || '').match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
    if (!m) return '';
    var d = new Date(Date.UTC(parseInt(m[1], 10), parseInt(m[2], 10) - 1, parseInt(m[3], 10)));
    if (isNaN(d.getTime())) return '';
    return WEEKDAY_LIST[d.getUTCDay()] || '';
  }

  function weekdayFullOf(dateStr, weekdayChar) {
    var ch = (weekdayChar && WEEKDAY_FULL[weekdayChar]) ? weekdayChar : weekdayCharOfDate(dateStr);
    return WEEKDAY_FULL[ch] || '';
  }

  /* do[0] 앞머리의 요일 접두 보정 — 표시 전용, 엔진 문장은 그대로 둔다.
   * 반환 { text, fixed, from, to } */
  function fixWeekday(tip, dateStr, weekdayChar) {
    var s = String(tip == null ? '' : tip).replace(/\s+/g, ' ').trim();
    if (!s) return { text: '', fixed: false, from: '', to: '' };
    var m = s.match(WEEKDAY_RE);
    if (!m) return { text: s, fixed: false, from: '', to: '' };
    var from = m[1];
    var actual = weekdayFullOf(dateStr, weekdayChar);
    if (!actual) return { text: s, fixed: false, from: from, to: '' };
    if (from === actual) return { text: s, fixed: false, from: from, to: actual };

    var rest = s.slice(from.length);
    /* '월요일에 …' 처럼 조사가 바로 붙으면 조사까지 벗기고, '월요일 아침에 …' 처럼
     * 장면이 이어지면 요일만 벗겨 '아침에 …' 가 남게 한다. */
    rest = rest.replace(PARTICLE_RE, '');
    rest = rest.replace(/^\s+/, '');
    if (!rest) {
      /* 요일 한 단어뿐이면 실제 요일로 바꾼다 */
      return { text: s.replace(from, actual), fixed: true, from: from, to: actual };
    }
    return { text: rest, fixed: true, from: from, to: actual };
  }

  /* 십성 하나의 쉬운 말 — EASY_WORD 에 없거나 SajuEasy 정의가 없으면 원어 그대로 */
  function easyWordFor(god) {
    var g = String(god || '');
    if (!g) return '';
    var E = NH.SajuEasy;
    if (E && typeof E.godEasy === 'function') {
      try {
        var full = E.godEasy(g);
        if (!full || full === g) return g; /* 정의 없는 십성은 원어 유지 */
      } catch (e) { return g; }
    }
    return EASY_WORD[g] || g;
  }

  /* '{간지}일 · {쉬운 말}/{쉬운 말} 기운' — 같은 십성이면 한 번만 */
  function easyMetaFor(ko, stemGod, branchGod) {
    var words = [];
    var a = easyWordFor(stemGod);
    var b = easyWordFor(branchGod);
    if (a) words.push(a);
    if (b && b !== a) words.push(b);
    var parts = [];
    if (ko) parts.push(String(ko) + '일');
    if (words.length) parts.push(words.join('/') + EASY_SUFFIX);
    return parts.join(' · ');
  }

  function isEasyOn() {
    var V32 = NH.SajuV32;
    if (V32 && typeof V32.isEasyOnly === 'function') {
      try { return !!V32.isEasyOnly(); } catch (e) { /* body 클래스로 */ }
    }
    return typeof document !== 'undefined' && !!(document.body && document.body.classList.contains('v32-easy-only'));
  }

  function ariaFor(d, line) {
    var headParts = [d.label, d.tag];
    if (d.isToday) headParts.push('오늘');
    if (d.isViewing) headParts.push('지금 보는 날');
    return headParts.join(', ') + '. ' + line + (endsSentence(line) ? '' : '.');
  }

  /* v3.20 한 줄 계산 — V319 detail 하나 + 요일 보정 + 쉬운 말 토글 */
  function transform(base, easyOn) {
    var V319 = NH.SajuV319;
    var rawTip = String(base.tip || '');
    var fix = fixWeekday(rawTip, base.date, base.weekday);
    var tip = fix.text;
    var rawMeta = (V319 && typeof V319.metaFor === 'function')
      ? V319.metaFor(base.ko, base.stemGod, base.branchGod)
      : (base.meta || '');
    var easyMeta = easyMetaFor(base.ko, base.stemGod, base.branchGod);
    var meta = easyOn ? (easyMeta || rawMeta) : rawMeta;
    var line = meta ? (meta + ' — ' + tip) : tip;
    return {
      index: base.index,
      date: base.date,
      label: base.label,
      weekday: base.weekday,
      tone: base.tone,
      tag: base.tag,
      isToday: base.isToday,
      isViewing: base.isViewing,
      ko: base.ko,
      hanja: base.hanja,
      stemGod: base.stemGod,
      branchGod: base.branchGod,
      themeTitle: base.themeTitle,
      fit: base.fit,
      tipRaw: rawTip,
      tip: tip,
      advice: tip,
      source: base.source,
      weekdayFixed: !!fix.fixed,
      removedWeekday: fix.fixed ? fix.from : '',
      weekdayActual: fix.to || '',
      easy: !!easyOn,
      rawMeta: rawMeta,
      easyMeta: easyMeta,
      meta: meta,
      line: line,
      ariaLabel: ariaFor(base, line)
    };
  }

  function detailsFor(model, opts) {
    var V319 = NH.SajuV319;
    if (!V319 || typeof V319.detailsFor !== 'function') return [];
    var base = V319.detailsFor(model, opts) || [];
    if (!base.length) return [];
    var o = opts || {};
    var easyOn = (o.easy != null) ? !!o.easy : isEasyOn();
    return base.map(function (d) { return transform(d, easyOn); });
  }

  function writeRow(row, d) {
    if (!row || !d) return;
    row.setAttribute('data-v320-date', d.date);
    row.setAttribute('data-v320-tip', d.tip);
    row.setAttribute('data-v320-tip-raw', d.tipRaw);
    row.setAttribute('data-v320-weekday-fixed', d.weekdayFixed ? '1' : '0');
    row.setAttribute('data-v320-weekday-removed', d.removedWeekday || '');
    row.setAttribute('data-v320-weekday-actual', d.weekdayActual || '');
    row.setAttribute('data-v320-easy', d.easy ? '1' : '0');
    row.setAttribute('data-v320-meta-raw', d.rawMeta || '');
    row.setAttribute('data-v320-meta-easy', d.easyMeta || '');
    var adv = row.querySelector('.v318-day-advice');
    if (adv) {
      adv.innerHTML = (d.meta ? '<span class="' + META_CLASS + '">' + esc(d.meta) + '</span>' +
        '<span class="' + SEP_CLASS + '"> — </span>' : '') +
        '<span class="' + TIP_CLASS + '">' + esc(d.tip) + '</span>';
    }
    row.setAttribute('aria-label', d.ariaLabel);
  }

  /* V319.enhance 로 그린 7줄을 v3.20 한 줄(요일 보정·쉬운 말 토글)로 맞춘다 */
  function enhance(box, opts) {
    box = cardOf(box);
    if (!box) return false;
    var o = opts || {};
    var details = detailsFor(o.model, o);
    if (!details.length) return false;
    var V319 = NH.SajuV319;
    if (V319 && typeof V319.enhance === 'function') {
      var baseOk = false;
      try { baseOk = V319.enhance(box, o); } catch (e) { baseOk = false; }
      if (!baseOk) return false;
    }
    var list = box.querySelector('#todayWeekDaysList');
    if (!list) return false;
    var byDate = {};
    details.forEach(function (d) { if (d.date) byDate[d.date] = d; });
    var rows = list.querySelectorAll('.v318-day-row');
    if (!rows.length) return false;
    var hit = 0;
    Array.prototype.forEach.call(rows, function (row, i) {
      var dateStr = row.getAttribute('data-v318-date') || row.getAttribute('data-v320-date') || '';
      var d = byDate[dateStr] || details[i];
      if (!d) return;
      writeRow(row, d);
      hit += 1;
    });
    /* 같은 카드를 토글만 바꿔 다시 칠할 수 있게 마지막 계산값을 카드에 기억한다(저장 안 함) */
    box.__v320Details = details;
    return hit > 0;
  }

  /* 「쉬운 말만 보기」 토글 반영 — 지금 그려진 7줄의 메타·aria 만 다시 칠한다(재계산 없음) */
  function syncEasy(scope) {
    var root = scope || (typeof document !== 'undefined' ? document : null);
    if (!root || !root.querySelectorAll) return 0;
    var easyOn = isEasyOn();
    var boxes = [];
    if (root.id === 'todayWeekFlow' || (root.classList && root.classList.contains('v315-flow-card'))) boxes.push(root);
    Array.prototype.push.apply(boxes, root.querySelectorAll('#todayWeekFlow'));
    var touched = 0;
    boxes.forEach(function (box) {
      var rows = box.querySelectorAll('.v318-day-row');
      if (!rows.length) return;
      Array.prototype.forEach.call(rows, function (row) {
        var base = rowBaseFromDom(row, easyOn);
        if (!base) return;
        writeRow(row, transform(base, easyOn));
        touched += 1;
      });
    });
    return touched;
  }

  /* syncEasy 용 — 행의 data 속성·기존 DOM 에서 V319 detail 과 같은 모양을 다시 읽는다 */
  function rowBaseFromDom(row, easyOn) {
    var dateStr = row.getAttribute('data-v318-date') || row.getAttribute('data-v320-date') || '';
    if (!dateStr) return null;
    var metaEl = row.querySelector('.' + META_CLASS);
    var dateEl = row.querySelector('.v318-day-date');
    var chipEl = row.querySelector('.v318-day-chip');
    var label = dateEl ? textOf(dateEl) : '';
    var tag = chipEl ? textOf(chipEl).replace(/^[●•\s]+/, '') : '';
    var wdMatch = label.match(/\(([일월화수목금토])\)/);
    var rawMeta = row.getAttribute('data-v320-meta-raw') || (easyOn ? '' : textOf(metaEl));
    if (!rawMeta) rawMeta = row.getAttribute('data-v319-ganji') ? '' : textOf(metaEl);
    var ko = row.getAttribute('data-v319-ganji') || '';
    var stemGod = row.getAttribute('data-v319-stem-god') || '';
    var branchGod = row.getAttribute('data-v319-branch-god') || '';
    var rawTip = row.getAttribute('data-v320-tip-raw');
    if (rawTip == null) rawTip = textOf(row.querySelector('.' + TIP_CLASS));
    return {
      index: 0, date: dateStr, label: label, weekday: wdMatch ? wdMatch[1] : '',
      tone: row.getAttribute('data-v318-tone') || '', tag: tag,
      isToday: row.classList.contains('is-today'), isViewing: row.classList.contains('is-viewing'),
      ko: ko, hanja: '', stemGod: stemGod, branchGod: branchGod,
      themeTitle: row.getAttribute('data-v319-theme') || '', fit: row.getAttribute('data-v319-fit') || '',
      tip: rawTip, source: row.getAttribute('data-v319-source') || '', meta: rawMeta
    };
  }

  function mount(box, opts) {
    var V319 = NH.SajuV319;
    var o = opts || {};
    var base = false;
    if (V319 && typeof V319.mount === 'function') {
      try { base = V319.mount(box, o); } catch (e) { base = false; }
    }
    var up = false;
    try { up = enhance(box, o); } catch (e) { up = false; }
    return base || up;
  }

  function readState(box) {
    box = cardOf(box);
    if (!box) return null;
    var V319 = NH.SajuV319;
    var base = (V319 && typeof V319.readState === 'function') ? V319.readState(box) : null;
    if (!base) return null;
    var rowsEl = box.querySelectorAll('.v318-day-row');
    (base.rows || []).forEach(function (r, i) {
      var el = rowsEl[i];
      if (!el) return;
      r.tipRaw = el.getAttribute('data-v320-tip-raw') || '';
      r.tip = textOf(el.querySelector('.' + TIP_CLASS));
      r.meta = textOf(el.querySelector('.' + META_CLASS));
      r.line = textOf(el.querySelector('.v318-day-advice'));
      r.weekdayFixed = el.getAttribute('data-v320-weekday-fixed') === '1';
      r.removedWeekday = el.getAttribute('data-v320-weekday-removed') || '';
      r.easy = el.getAttribute('data-v320-easy') === '1';
      r.easyMeta = el.getAttribute('data-v320-meta-easy') || '';
      r.metaRaw = el.getAttribute('data-v320-meta-raw') || '';
      r.ariaLabel = el.getAttribute('aria-label') || '';
      r.adviceRectH = (function () {
        var a = el.querySelector('.v318-day-advice');
        if (!a) return 0;
        var b = a.getBoundingClientRect();
        return Math.round(b.height);
      })();
    });
    base.v319Version = base.version;
    base.version = VERSION;
    return base;
  }

  NH.SajuV320 = {
    VERSION: VERSION,
    META_CLASS: META_CLASS,
    SEP_CLASS: SEP_CLASS,
    TIP_CLASS: TIP_CLASS,
    EASY_WORD: EASY_WORD,
    EASY_SUFFIX: EASY_SUFFIX,
    WEEKDAY_FULL: WEEKDAY_FULL,
    weekdayCharOfDate: weekdayCharOfDate,
    fixWeekday: fixWeekday,
    easyWordFor: easyWordFor,
    easyMetaFor: easyMetaFor,
    isEasyOn: isEasyOn,
    detailsFor: detailsFor,
    enhance: enhance,
    syncEasy: syncEasy,
    mount: mount,
    readState: readState
  };
})(typeof window !== 'undefined' ? window : globalThis);
