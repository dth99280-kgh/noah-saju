/* NOAH SAJU — v2.1 「원국 구조 카드 아코디언 · 나란히 비교 궁합 요약」
 * ------------------------------------------------------------------
 *   NOAH.SajuV21
 *     enhance(view)        결과를 그린 뒤 한 번 부른다(v2.0 enhance 다음).
 *                          원국 구조 패널(#panel-won)의 세부 카드 11개를 하나씩 접고 펼치는
 *                          아코디언으로 감싸고, 위에 「모두 펼치기 / 모두 접기」를 둔다.
 *     compareEnhance(cmp)  기록 「나란히 비교」 카드 위에 궁합 한 줄 요약과
 *                          「자세히 궁합 보기」 바로가기를 붙인다(cmp = SajuStorage.compare 결과).
 *     accordion            { openAll, closeAll, openIndex, state } — 검사·외부 호출용
 *     jumpCompat()         비교 카드의 A·B를 궁합 화면에 채워 넣고 바로 계산한다.
 *
 * 원칙
 *  · 새 명리 계산을 만들지 않는다. 카드 요약은 이미 계산된 구조 분석 값(a.strength·gyeokguk·
 *    yongsin·relations…)과 결과 값(r.tenGods·hiddenStems·stages)을 읽기만 한다.
 *  · 궁합 요약은 기존 궁합 엔진(NOAH.SajuCompatibility.analyze)을 그대로 부른다 — 기기 안 계산,
 *    외부 전송 없음. 점수는 v1.1의 100점 환산 한 곳뿐이고 새 점수를 만들지 않는다.
 *  · 카드 DOM은 옮기지 않고 자리에서 감싼다(제목 → 헤더 버튼, 나머지 → 접히는 몸통).
 *    인쇄에서는 모든 몸통을 펼쳐 종이에 내용이 빠지지 않게 한다.
 */
(function (global) {
  'use strict';

  var NH = global.NOAH || (global.NOAH = {});
  var VERSION = '2.1.0';

  var modeWatcher = null;
  var lastMode = null;
  var bound = false;
  var lastCmp = null;

  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function num(v, d) { var n = Number(v); return isFinite(n) ? n : d; }
  function pct(v) { return (Math.round(num(v, 0) * 10) / 10) + '%'; }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function analysis() { return (NH.App && NH.App.getAnalysis) ? NH.App.getAnalysis() : null; }
  function result() { return (NH.App && NH.App.getLastResult) ? NH.App.getLastResult() : null; }

  /* ================================================================
   * 1. 카드별 핵심 한 줄 요약
   *    — 이미 계산된 값만 읽는다. 계산이 없는 카드는 빈 문자열.
   * ================================================================ */
  function sumDeuk(a) {
    var st = a && a.strength;
    if (!st) return '';
    var d = [st.deukryeong, st.deukji, st.deukse];
    if (d.some(function (x) { return !x; })) return '';
    var total = num(st.traditional && st.traditional.score, d[0].score + d[1].score + d[2].score);
    return '득령 ' + d[0].score + ' · 득지 ' + d[1].score + ' · 득세 ' + d[2].score +
      ' → ' + total + '점 · ' + ((st.traditional && st.traditional.label) || '—');
  }

  function sumStrength(a) {
    var st = a && a.strength;
    if (!st || !st.traditional || !st.modern) return '';
    return '정통 ' + st.traditional.score + '점 ' + st.traditional.label +
      ' · 현대 ' + pct(st.modern.ratio) + ' ' + st.modern.label +
      ' · ' + (st.agree ? '두 방식 일치' : '두 방식 갈림');
  }

  function sumGyeok(a) {
    var g = a && a.gyeokguk;
    if (!g || !g.name) return '';
    var parts = [g.name + (g.hanja ? ' ' + g.hanja : '')];
    if (g.strength) parts.push(g.strength);
    if (g.monthBranch) parts.push('월지 ' + g.monthBranch + (g.mainStem ? ' 본기 ' + g.mainStem : ''));
    return parts.join(' · ');
  }

  function sumYong(a) {
    var y = a && a.yongsin;
    if (!y) return '';
    function one(o) { return o && o.element ? o.element + (o.tenGod ? ' ' + o.tenGod : '') : '없음'; }
    return '억부 ' + one(y.eokbu) + ' · 조후 ' + one(y.johu) + ' · 통관 ' + one(y.tonggwan);
  }

  function sumRoot(a) {
    var stems = (a && a.stems) || [];
    if (!stems.length) return '';
    var rooted = stems.filter(function (s) { return s.rootDepth && s.rootDepth !== '무근'; }).length;
    var trans = ((a && a.transparency) || []).length;
    return '천간 ' + rooted + '/' + stems.length + '개 통근 · 지장간 투출 ' + trans + '건';
  }

  function sumRel(a) {
    var V20 = NH.SajuV20;
    if (!V20 || !V20._internal || !V20._internal.relChips) return '';
    var r = V20._internal.relChips(a && a.relations, 1);
    var c = r && r.counts;
    if (!c) return '';
    var rest = c.hyeong + c.pa + c.hae;
    var total = c.hap + c.chung + rest;
    if (!total) return '합·충·형·파·해 겹친 자리 없음';
    return '합 ' + c.hap + ' · 충 ' + c.chung + ' · 형 ' + c.hyeong + ' · 파 ' + c.pa + ' · 해 ' + c.hae;
  }

  function sumSaeng(a) {
    var sg = a && a.saenggeuk;
    if (!sg || !sg.flows || !sg.geuk) return '';
    return '생 흐름 ' + sg.flows.length + ' · 극 흐름 ' + sg.geuk.length;
  }

  function sumUnknown(a) {
    var u = a && a.unknownTime;
    if (!u || !u.verdictList) return '';
    var parts = u.verdictList.map(function (v) { return esc(v.verdict) + ' ' + v.count; });
    return '시주 12가지 중 ' + parts.join(' · ');
  }

  function sumTenGod(a, r) {
    if (!r || !r.tenGods || !r.tenGods.length) return '';
    var counts = {};
    r.tenGods.forEach(function (t) {
      if (t.stemGod) counts[t.stemGod] = (counts[t.stemGod] || 0) + 1;
      if (t.branchGod) counts[t.branchGod] = (counts[t.branchGod] || 0) + 1;
    });
    var list = Object.keys(counts).map(function (k) { return { k: k, n: counts[k] }; })
      .sort(function (x, y) { return y.n - x.n; });
    if (!list.length) return '';
    var head = r.dayMaster && r.dayMaster.stemKo
      ? '일간 ' + r.dayMaster.stemKo + ' 기준 · '
      : '';
    return head + list.slice(0, 3).map(function (x) { return x.k + ' ' + x.n; }).join(' · ') +
      (list.length > 3 ? ' 외 ' + (list.length - 3) + '종' : '');
  }

  function sumHidden(a, r) {
    if (!r || !r.hiddenStems || !r.hiddenStems.length) return '';
    var total = 0, roles = {};
    r.hiddenStems.forEach(function (h) {
      (h.items || []).forEach(function (it) {
        total++;
        var k = it.role || '기타';
        roles[k] = (roles[k] || 0) + 1;
      });
    });
    var keys = Object.keys(roles).sort(function (x, y) { return roles[y] - roles[x]; });
    return '지장간 ' + total + '개 · ' + keys.map(function (k) { return k + ' ' + roles[k]; }).join(' · ');
  }

  function sumStage(a, r) {
    if (!r || !r.stages || !r.stages.length) return '';
    var parts = [];
    if (r.stages[0]) parts.push('년지 ' + r.stages[0].stage);
    if (r.stages[2]) parts.push('일지 ' + r.stages[2].stage);
    var rows = (r.sinsal && r.sinsal.rows) || [];
    if (rows[0] && rows[0].byYear && rows[0].byYear.ko) parts.push('신살 ' + rows[0].byYear.ko);
    return parts.join(' · ');
  }

  var SUMMARY_RULES = [
    { key: '득령', fn: sumDeuk },
    { key: '신강', fn: sumStrength },
    { key: '격국', fn: sumGyeok },
    { key: '용신', fn: sumYong },
    { key: '통근', fn: sumRoot },
    { key: '합 · 충', fn: sumRel },
    { key: '합·충', fn: sumRel },
    { key: '생극', fn: sumSaeng },
    { key: '삼주', fn: sumUnknown },
    { key: '십성', fn: sumTenGod },
    { key: '지장간', fn: sumHidden },
    { key: '십이운성', fn: sumStage }
  ];

  function summaryFor(title) {
    var a = analysis(), r = result();
    for (var i = 0; i < SUMMARY_RULES.length; i++) {
      if (title.indexOf(SUMMARY_RULES[i].key) >= 0) {
        try { return SUMMARY_RULES[i].fn(a, r) || ''; } catch (e) { return ''; }
      }
    }
    return '';
  }

  /* ================================================================
   * 2. 원국 구조 카드 아코디언
   * ================================================================ */
  function cards(panel) {
    return Array.prototype.slice.call(panel.children).filter(function (n) {
      return n.classList && n.classList.contains('card');
    });
  }

  function headOf(card) { return card.querySelector(':scope > .v21-acc-head'); }
  function bodyOf(card) { return card.querySelector(':scope > .v21-acc-body'); }

  function setOpen(card, open) {
    var head = headOf(card), body = bodyOf(card);
    if (!head || !body) return;
    head.setAttribute('aria-expanded', open ? 'true' : 'false');
    body.hidden = !open;
    card.setAttribute('data-v21-open', open ? '1' : '0');
    card.classList.toggle('is-open', !!open);
    var lbl = head.querySelector('.v21-acc-lbl');
    if (lbl) lbl.textContent = open ? '접기' : '펼치기';
  }

  function wrapCard(card, i) {
    var titleEl = card.querySelector(':scope > .card-title');
    var h2 = titleEl ? titleEl.querySelector('h2, h3') : null;
    var title = (h2 ? h2.textContent : ('세부 카드 ' + (i + 1))).replace(/\s+/g, ' ').trim();
    var hintEl = titleEl ? titleEl.querySelector('.hint') : null;
    var hint = hintEl ? hintEl.textContent.replace(/\s+/g, ' ').trim() : '';
    var sum = summaryFor(title);

    var bodyId = 'v21AccBody' + (i + 1);

    var head = document.createElement('button');
    head.type = 'button';
    head.className = 'v21-acc-head';
    head.id = 'v21AccHead' + (i + 1);
    head.setAttribute('aria-expanded', 'false');
    head.setAttribute('aria-controls', bodyId);
    head.innerHTML =
      '<span class="v21-acc-n" aria-hidden="true">' + pad2(i + 1) + '</span>' +
      '<span class="v21-acc-t">' +
        '<b role="heading" aria-level="3">' + esc(title) + '</b>' +
        '<small>' + (sum ? esc(sum) : '펼쳐서 보기') +
          (hint ? ' <i>· ' + esc(hint) + '</i>' : '') + '</small>' +
      '</span>' +
      '<span class="v21-acc-x"><span class="v21-acc-caret" aria-hidden="true"></span>' +
        '<span class="v21-acc-lbl">펼치기</span></span>';

    var body = document.createElement('div');
    body.className = 'v21-acc-body';
    body.id = bodyId;
    body.hidden = true;

    /* 카드 제목은 헤더로 옮겼으므로 몸통에서 뺀다. 나머지 내용은 순서 그대로 몸통으로. */
    Array.prototype.slice.call(card.children).forEach(function (kid) {
      if (kid === titleEl) { card.removeChild(kid); return; }
      body.appendChild(kid);
    });
    card.appendChild(head);
    card.appendChild(body);
    card.classList.add('v21-acc');
    card.setAttribute('data-v21-open', '0');
    setOpen(card, false);
  }

  function buildAccordion() {
    var panel = document.getElementById('panel-won');
    if (!panel) return null;
    if (panel.getAttribute('data-v21') === '1') return accState();
    var list = cards(panel);
    if (!list.length) return null;

    var tools = document.createElement('div');
    tools.className = 'v21-acc-tools no-print';
    tools.id = 'v21AccTools';
    tools.innerHTML =
      '<span class="v21-acc-count">원국 구조 세부 카드 <b>' + list.length + '</b>개 · 필요한 것만 펼쳐 보세요</span>' +
      '<span class="v21-acc-btns">' +
        '<button type="button" class="v21-acc-all" data-v21-all="open" aria-controls="panel-won">모두 펼치기</button>' +
        '<button type="button" class="v21-acc-all" data-v21-all="close" aria-controls="panel-won">모두 접기</button>' +
      '</span>';
    panel.insertBefore(tools, panel.firstChild);

    list.forEach(function (card, i) { wrapCard(card, i); });
    panel.setAttribute('data-v21', '1');

    /* 기본: 첫 번째 핵심 카드(득령·득지·득세)만 펼침. 전체 펼치기 모드에서는 전부 펼침. */
    var view = document.getElementById('view-result');
    if (view && view.getAttribute('data-pg') === 'full') openAll();
    else openFirst();
    return accState();
  }

  function accState() {
    var panel = document.getElementById('panel-won');
    if (!panel) return { has: false, count: 0, open: 0, items: [] };
    var items = cards(panel).map(function (card, i) {
      var head = headOf(card), body = bodyOf(card);
      var hb = head ? head.querySelector('b') : null;
      return {
        index: i + 1,
        id: body ? body.id : '',
        title: hb ? hb.textContent.trim() : '',
        open: card.getAttribute('data-v21-open') === '1',
        expanded: head ? head.getAttribute('aria-expanded') : null,
        bodyHidden: body ? body.hidden : null,
        bodyShown: body ? (body.hidden ? false : !!body.offsetHeight) : false,
        headH: head ? Math.round(head.getBoundingClientRect().height) : 0,
        summary: head && head.querySelector('small') ? head.querySelector('small').textContent.replace(/\s+/g, ' ').trim() : ''
      };
    });
    return {
      has: true,
      count: items.length,
      open: items.filter(function (x) { return x.open; }).length,
      items: items
    };
  }

  function openAll() {
    var panel = document.getElementById('panel-won');
    if (!panel) return 0;
    var n = 0;
    cards(panel).forEach(function (c) { setOpen(c, true); n++; });
    return n;
  }

  function closeAll() {
    var panel = document.getElementById('panel-won');
    if (!panel) return 0;
    var n = 0;
    cards(panel).forEach(function (c) { setOpen(c, false); n++; });
    return n;
  }

  function openFirst() {
    var panel = document.getElementById('panel-won');
    if (!panel) return 0;
    var list = cards(panel);
    list.forEach(function (c, i) { setOpen(c, i === 0); });
    return list.length ? 1 : 0;
  }

  function openIndex(i) {
    var panel = document.getElementById('panel-won');
    if (!panel) return false;
    var list = cards(panel);
    if (!list.length) return false;
    var idx = Math.max(0, Math.min(list.length - 1, num(i, 0)));
    setOpen(list[idx], true);
    return true;
  }

  /* 보기 모드가 바뀌면 아코디언 기본값도 그 모드에 맞춘다.
   *   한 장씩 보기 → 첫 카드만 (3장이 길어지지 않게)
   *   전체 펼치기 → 전부 (예전 「원국 구조」 탭처럼 한 번에 훑어보게)
   * 사용자가 그 뒤에 접고 펴는 것은 그대로 둔다. */
  function watchMode(view) {
    if (modeWatcher && modeWatcher.disconnect) modeWatcher.disconnect();
    modeWatcher = null;
    if (!view || !global.MutationObserver) return;
    lastMode = view.getAttribute('data-pg');
    var mo = new MutationObserver(function () {
      var m = view.getAttribute('data-pg');
      if (m === lastMode) return;
      lastMode = m;
      if (m === 'full') openAll(); else openFirst();
    });
    mo.observe(view, { attributes: true, attributeFilter: ['data-pg'] });
    modeWatcher = mo;
  }

  /* ================================================================
   * 3. 기록 「나란히 비교」 — 궁합 한 줄 요약 + 바로가기
   * ================================================================ */
  function nameOf(rec) {
    var n = ((rec && rec.name) || (rec && rec.input && rec.input.name) || '').trim();
    return n || '이름 없음';
  }

  /* 기존 궁합 엔진을 그대로 쓴다. 서버 전송 없음 — 두 기록의 저장된 출생 정보만 사용. */
  function compatOf(cmp) {
    var CP = NH.SajuCompatibility;
    if (!CP || !cmp || !cmp.ok || !cmp.a || !cmp.b) return null;
    var ia = cmp.a.input, ib = cmp.b.input;
    if (!ia || !ib) return null;
    try {
      var res = CP.analyze(ia, ib);
      return res && res.ok ? res : null;
    } catch (e) { return null; }
  }

  function relationLine(res) {
    var c = (res && res.cards) || {};
    var stem = (c.dayStem && c.dayStem.relation && c.dayStem.relation.type) || '무관';
    var br = (c.dayBranch && c.dayBranch.relations) || [];
    var brTxt = br.length ? br.map(function (x) { return x.type; }).join('·') : '특이 관계 없음';
    return '일간 <b>' + esc(stem) + '</b> · 일지 <b>' + esc(brTxt) + '</b>';
  }

  function extremesLine(res) {
    var s = (res && res.score) || {};
    if (s.total == null) return '숫자를 매긴 항목이 없습니다.';
    if (!s.high || !s.low) return '항목별 점수를 매기지 못했습니다.';
    var h = s.high, l = s.low;
    return '가장 잘 맞물린 항목 <b>' + esc(h.easyTitle || h.title) + '</b> ' + h.score + '점 · ' +
      '가장 부딪히는 항목 <b>' + esc(l.easyTitle || l.title) + '</b> ' + l.score + '점';
  }

  function compatSummaryHTML(cmp, res) {
    var na = nameOf(cmp.a), nb = nameOf(cmp.b);
    var total = res && res.score && res.score.total != null ? res.score.total : null;
    var h = '<div class="v21-cc" id="v21CmpCompat">';
    h += '<div class="v21-cc-top">';
    h += '<span class="v21-cc-k"><b>' + esc(na) + ' ↔ ' + esc(nb) + '</b> 궁합 요약<small>기존 궁합 엔진 · 이 기기에서만 계산</small></span>';
    if (total != null) {
      h += '<span class="v21-cc-total"><b>' + total + '</b><small>/100</small></span>';
    } else {
      h += '<span class="v21-cc-total is-na"><b>—</b><small>/100</small></span>';
    }
    h += '</div>';
    if (total != null) {
      h += '<span class="v21-cc-bar" aria-hidden="true"><span style="width:' +
        Math.max(0, Math.min(100, total)) + '%"></span></span>';
    }
    if (res) {
      h += '<p class="v21-cc-line">' + relationLine(res) + ' — ' + extremesLine(res) + '.</p>';
      var stemEasy = (res.cards && res.cards.dayStem && res.cards.dayStem.easy) || '';
      if (stemEasy) h += '<p class="v21-cc-easy">' + esc(stemEasy) + '</p>';
    } else {
      h += '<p class="v21-cc-line">저장된 출생 정보로 궁합을 계산하지 못했습니다. 아래 버튼에서 직접 확인해 주세요.</p>';
    }
    h += '<div class="v21-cc-foot">';
    h += '<button type="button" class="v21-cc-go" data-v21-compat="1">자세히 궁합 보기 <span aria-hidden="true">→</span></button>';
    h += '<span class="v21-cc-note">100점은 관계의 확률·우열이 아닙니다. 두 원국이 얼마나 맞물리고 부딪히는지 옮긴 표시입니다.</span>';
    h += '</div>';
    h += '</div>';
    return h;
  }

  function compareEnhance(cmp) {
    var card = document.getElementById('compareCard');
    if (!card || !cmp || !cmp.ok) return null;
    lastCmp = cmp;
    var old = document.getElementById('v21CmpCompat');
    if (old && old.parentNode) old.parentNode.removeChild(old);
    var res = compatOf(cmp);
    var head = card.querySelector('.v20-cmp-head');
    var html = compatSummaryHTML(cmp, res);
    if (head && head.insertAdjacentHTML) head.insertAdjacentHTML('afterend', html);
    else card.insertAdjacentHTML('afterbegin', html);
    return { ok: true, scored: !!res, total: res && res.score ? res.score.total : null };
  }

  /* ---------- 궁합 화면으로 A·B를 그대로 넘긴다 ---------- */
  function setText(id, v) {
    var el = document.getElementById(id);
    if (el && v != null) el.value = String(v);
  }
  function setCheck(id, on) {
    var el = document.getElementById(id);
    if (el) el.checked = !!on;
  }
  function setRadio(name, v) {
    var el = document.querySelector('input[name="' + name + '"][value="' + v + '"]');
    if (el) el.checked = true;
  }
  function fire(id, type) {
    var el = document.getElementById(id);
    if (!el || !global.Event) return;
    try { el.dispatchEvent(new Event(type)); } catch (e) { }
  }

  function fillForm(prefix, input, name) {
    if (!input) return false;
    setText(prefix + '_name', (name || input.name || '').slice(0, 24));
    setRadio(prefix + '_gender', input.gender === 'female' ? 'female' : 'male');
    setRadio(prefix + '_calendar', input.calendar === 'lunar' ? 'lunar' : 'solar');
    setCheck(prefix + '_leap', !!input.leap);
    setText(prefix + '_year', input.year);
    setText(prefix + '_month', input.month);
    setText(prefix + '_day', input.day);
    var unknown = !!input.unknownTime;
    setCheck(prefix + '_unknown', unknown);
    setText(prefix + '_hour', unknown ? 12 : (input.hour == null ? 12 : input.hour));
    setText(prefix + '_minute', unknown ? 0 : (input.minute == null ? 0 : input.minute));
    fire(prefix + '_unknown', 'change');
    var country = document.getElementById(prefix + '_country');
    if (country) {
      var want = input.regionId || 'KR';
      country.value = want;
      if (country.value !== want) country.value = 'KR';
      fire(prefix + '_country', 'change');
    }
    var city = document.getElementById(prefix + '_city');
    if (city) {
      var wantCity = input.cityId || 'seoul';
      city.value = wantCity;
      if (!city.value && city.options.length) city.selectedIndex = 0;
    }
    setCheck(prefix + '_tst', !!input.applyTST);
    setCheck(prefix + '_dst', !!input.useDst);
    return true;
  }

  function jumpCompat() {
    var cmp = lastCmp;
    if (!cmp || !cmp.ok) return false;
    var App = NH.App;
    if (!App || !App.setView) return false;
    App.setView('compat', { noScroll: true });
    var okA = fillForm('ca', cmp.a && cmp.a.input, nameOf(cmp.a));
    var okB = fillForm('cb', cmp.b && cmp.b.input, nameOf(cmp.b));
    var btn = document.getElementById('compatSubmit');
    if (btn) { try { btn.click(); } catch (e) { } }
    return !!(okA && okB);
  }

  /* ================================================================
   * 4. 화면에 붙이기
   * ================================================================ */
  function onDocumentClick(ev) {
    var t = ev.target;
    if (!t || !t.closest) return;
    if (t.closest('[data-v21-compat]')) { jumpCompat(); return; }
    var all = t.closest('[data-v21-all]');
    if (all) {
      if (all.getAttribute('data-v21-all') === 'open') openAll(); else closeAll();
      return;
    }
    var head = t.closest('.v21-acc-head');
    if (head) {
      var card = head.closest('.v21-acc');
      if (!card) return;
      setOpen(card, head.getAttribute('aria-expanded') !== 'true');
    }
  }

  function enhance(view) {
    view = view || document.getElementById('view-result');
    if (!view) return null;
    buildAccordion();
    watchMode(view);
    bindOnce();
    view.setAttribute('data-v21', '1');
    return VERSION;
  }

  /* 비교 카드는 사주 결과를 열지 않고 기록 화면에서 바로 그려질 수도 있으므로,
   * 문서 단위 클릭·인쇄 리스너는 모듈이 로드될 때 한 번만 건다. */
  function bindOnce() {
    if (bound) return;
    bound = true;
    document.addEventListener('click', onDocumentClick, false);
    /* 인쇄는 v1.9가 beforeprint에 「전체 펼치기」로 바꾸고 afterprint에 되돌린다.
     * 그 모드 변화를 watchMode가 받아 카드를 전부 펼쳤다가(종이) 한 장씩 보기의 기본값으로
     * 돌려놓는다. v2.1이 따로 인쇄 상태를 저장하지 않는 이유다 — 순서가 겹치면
     * 사용자가 접어 둔 상태를 되돌리려다 오히려 풀어 버린다. CSS(@media print)도 한 번 더 보장한다. */
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bindOnce);
  } else {
    bindOnce();
  }

  NH.SajuV21 = {
    VERSION: VERSION,
    enhance: enhance,
    compareEnhance: compareEnhance,
    jumpCompat: jumpCompat,
    compatOf: compatOf,
    accordion: {
      openAll: openAll,
      closeAll: closeAll,
      openFirst: openFirst,
      openIndex: openIndex,
      state: accState
    },
    _internal: {
      summaryFor: summaryFor,
      compatSummaryHTML: compatSummaryHTML,
      fillForm: fillForm,
      setOpen: setOpen
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
