/* NOAH SAJU — v2.0 「원국 구조 접근 · 기록 비교 카드 · 대운·세운 선택 강조」
 * ------------------------------------------------------------------
 *   NOAH.SajuV20
 *     enhance(view)      결과를 그린 뒤 한 번 부른다(v1.9 enhance 다음).
 *                        3장 아래 「원국 구조」 접힌 토글을 만들고,
 *                        12장에 세운·월운 타임라인을 붙이고, 첫 선택을 표시한다.
 *     compareCard(cmp)   기록 「나란히 비교」 카드 HTML (cmp = NOAH.SajuStorage.compare 결과)
 *     fold.open/close    원국 구조 토글
 *     select(el)         대운·세운·월운 칸 하나를 고른 것으로 표시
 *
 * 원칙
 *  · 새 계산을 만들지 않는다. 이미 그려진 카드(#panel-won)를 접힌 몸통으로 옮겼다 돌려놓기만 한다.
 *  · 비교 카드의 합충만 저장된 출생 정보로 다시 계산한다(기록에 합충 스냅샷이 없기 때문).
 *  · 한 장씩 보기의 장 구분은 v1.9 그대로다. v2.0은 「같이 보일 요소」만 표시한다.
 */
(function (global) {
  'use strict';

  var NH = global.NOAH || (global.NOAH = {});
  var VERSION = '2.0.0';

  var foldOpen = false;
  var bound = false;
  var watcher = null;

  var ELS = ['목', '화', '토', '금', '수'];
  var HANJA = { 목: '木', 화: '火', 토: '土', 금: '金', 수: '水' };

  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function num(v, d) { var n = Number(v); return isFinite(n) ? n : d; }
  function pct(v) { return (Math.round(num(v, 0) * 10) / 10) + '%'; }
  function colorKey(el) {
    var map = (NH.Manseryeok && NH.Manseryeok.ELEMENT_COLOR) || {};
    return map[el] || 'geum';
  }
  function elClass(el) { return 'el-' + colorKey(el); }

  /* ================================================================
   * 1. 「원국 구조」 접힌 토글 — 3장 사주팔자 아래
   * ================================================================ */
  function wonSummary() {
    var a = (NH.App && NH.App.getAnalysis) ? NH.App.getAnalysis() : null;
    if (!a) return '구조 분석 결과가 없습니다';
    var parts = [];
    if (a.strength && a.strength.traditional) {
      parts.push(a.strength.traditional.label + ' ' + a.strength.traditional.score);
    }
    if (a.gyeokguk && a.gyeokguk.name) parts.push(a.gyeokguk.name);
    if (a.yongsin && a.yongsin.eokbu && a.yongsin.eokbu.element) {
      parts.push('억부용신 ' + a.yongsin.eokbu.element);
    }
    return parts.length ? parts.join(' · ') : '세부 표 보기';
  }

  function buildFold() {
    var old = document.getElementById('v20WonFold');
    if (old && old.parentNode) old.parentNode.removeChild(old);
    foldOpen = false;

    var card = document.getElementById('pillarCard');
    var panelWon = document.getElementById('panel-won');
    if (!card || !card.parentNode || !panelWon) return null;

    var sec = document.createElement('section');
    sec.className = 'v20-won';
    sec.id = 'v20WonFold';
    sec.setAttribute('data-pg-keep', 'pillarCard');
    sec.setAttribute('data-open', '0');
    sec.innerHTML =
      '<button type="button" class="v20-won-btn" id="v20WonBtn" aria-expanded="false" aria-controls="v20WonBody">' +
        '<span class="v20-won-t"><b>원국 구조</b><small id="v20WonSum">' + esc(wonSummary()) + '</small></span>' +
        '<span class="v20-won-x" id="v20WonX">펼치기</span>' +
      '</button>' +
      '<div class="v20-won-body" id="v20WonBody" hidden>' +
        '<div class="v20-won-slot" id="v20WonSlot"></div>' +
        '<button type="button" class="v20-won-foot" id="v20WonFoot">원국 구조 접기</button>' +
      '</div>';
    card.parentNode.insertBefore(sec, card.nextSibling);

    var btn = document.getElementById('v20WonBtn');
    if (btn) btn.addEventListener('click', function () { if (foldOpen) closeFold(); else openFold(); });
    var foot = document.getElementById('v20WonFoot');
    if (foot) foot.addEventListener('click', function () { closeFold(); scrollToFoldHead(); });
    return sec;
  }

  function scrollToFoldHead() {
    var sec = document.getElementById('v20WonFold');
    if (!sec) return;
    var head = $('.app-header');
    var bar = document.getElementById('pgBar');
    var barShown = bar && global.getComputedStyle && global.getComputedStyle(bar).display !== 'none';
    var pad = (head ? head.offsetHeight : 0) + (barShown ? bar.offsetHeight : 0) + 10;
    var top = Math.max(0, (global.pageYOffset || 0) + sec.getBoundingClientRect().top - pad);
    try { global.scrollTo({ top: top, behavior: 'smooth' }); } catch (e) { global.scrollTo(0, top); }
  }

  function openFold() {
    var body = document.getElementById('v20WonBody');
    var slot = document.getElementById('v20WonSlot') || body;
    var panelWon = document.getElementById('panel-won');
    if (!body || !panelWon) return;
    if (panelWon.parentNode !== slot) slot.appendChild(panelWon);
    panelWon.hidden = false;
    /* 한 장씩 보기에서 이 패널은 「현재 장 아님」으로 pg-hide가 붙어 있다 — 몸통 안에서는 뗀다. */
    panelWon.classList.remove('pg-hide');
    body.hidden = false;
    foldOpen = true;
    syncFold();
    /* 접힌 채로 그려져 잠금 해제 문구가 붙지 못한 카드가 있으면 다시 시도한다(v1.4). */
    try {
      if (NH.SajuV14 && NH.SajuV14.unlock && NH.SajuV14.unlock.apply) NH.SajuV14.unlock.apply(body);
    } catch (e) { }
  }

  function closeFold() {
    var body = document.getElementById('v20WonBody');
    var panelWon = document.getElementById('panel-won');
    var view = document.getElementById('view-result');
    if (body && panelWon && body.contains(panelWon)) {
      panelWon.hidden = true;
      var home = document.getElementById('panel-detail');
      if (view && home && home.parentNode === view) view.insertBefore(panelWon, home);
      else if (view) view.appendChild(panelWon);
      if (view && view.getAttribute('data-pg') === 'paged') panelWon.classList.add('pg-hide');
      else panelWon.classList.remove('pg-hide');
    }
    if (body) body.hidden = true;
    foldOpen = false;
    syncFold();
  }

  function syncFold() {
    var sec = document.getElementById('v20WonFold');
    var btn = document.getElementById('v20WonBtn');
    var x = document.getElementById('v20WonX');
    if (sec) sec.setAttribute('data-open', foldOpen ? '1' : '0');
    if (btn) btn.setAttribute('aria-expanded', foldOpen ? 'true' : 'false');
    if (x) x.textContent = foldOpen ? '접기' : '펼치기';
  }

  /* ================================================================
   * 2. 12장에 세운·월운 타임라인 함께 보이기
   * ================================================================ */
  function tagFortuneCards() {
    ['tlSeunCard', 'tlWolunCard'].forEach(function (id) {
      var n = document.getElementById(id);
      if (n) n.setAttribute('data-pg-keep', 'fortuneTable');
      else {
        var byClass = null;
        if (id === 'tlSeunCard') byClass = $('#tlSeunDetail');
        if (id === 'tlWolunCard') byClass = $('#tlWolunDetail');
        var card = byClass && byClass.closest ? byClass.closest('.card') : null;
        if (card) {
          card.id = id;
          card.setAttribute('data-pg-keep', 'fortuneTable');
        }
      }
    });
  }

  /* ================================================================
   * 3. 대운·세운·월운 선택 강조
   * ================================================================ */
  function ribbonText(btn) {
    var age = btn.querySelector('.tl-age');
    var gz = btn.querySelector('.tl-gz small');
    var parts = [];
    if (age) parts.push(age.textContent.replace(/\s+/g, ' ').trim());
    if (gz) parts.push(gz.textContent.replace(/\s+/g, ' ').trim());
    return parts.join(' · ');
  }

  function makeRibbon(btn) {
    var tag = document.createElement('p');
    tag.className = 'v20-sel-tag';
    tag.innerHTML = '<span aria-hidden="true">▸</span> 선택한 시기 · <b>' + esc(ribbonText(btn)) + '</b>';
    return tag;
  }

  function scrollItemIntoView(btn, track) {
    if (!track) return;
    var br = btn.getBoundingClientRect(), tr = track.getBoundingClientRect();
    if (br.left < tr.left + 4) track.scrollLeft -= (tr.left + 4 - br.left);
    else if (br.right > tr.right - 4) track.scrollLeft += (br.right - tr.right + 4);
  }

  function scrollDetailIntoView(detail) {
    if (!detail) return;
    var head = $('.app-header');
    var bar = document.getElementById('pgBar');
    var barShown = bar && global.getComputedStyle && global.getComputedStyle(bar).display !== 'none';
    var pad = (head ? head.offsetHeight : 0) + (barShown ? bar.offsetHeight : 0) + 12;
    var r = detail.getBoundingClientRect();
    var vh = global.innerHeight || document.documentElement.clientHeight;
    if (r.top >= pad - 2 && r.bottom <= vh - 8) return;
    var top = Math.max(0, (global.pageYOffset || 0) + r.top - pad);
    try { global.scrollTo({ top: top, behavior: 'smooth' }); } catch (e) { global.scrollTo(0, top); }
  }

  function selectItem(btn, o) {
    o = o || {};
    if (!btn) return;
    var track = btn.parentNode;
    if (track && track.classList && track.classList.contains('tl-track')) {
      $$('.tl-item', track).forEach(function (x) {
        if (x === btn) return;
        x.classList.remove('v20-sel');
        x.removeAttribute('aria-current');
      });
    }
    btn.classList.add('v20-sel');
    btn.setAttribute('aria-current', 'true');
    scrollItemIntoView(btn, track);

    var card = btn.closest ? btn.closest('.card') : null;
    var detail = card ? card.querySelector('.tl-detail') : null;
    if (!detail) return;

    var old = detail.querySelector('.v20-sel-tag');
    if (old && old.parentNode) old.parentNode.removeChild(old);
    detail.insertBefore(makeRibbon(btn), detail.firstChild);
    detail.classList.add('v20-focus');
    detail.classList.remove('v20-pop');
    void detail.offsetWidth;
    detail.classList.add('v20-pop');

    if (o.scroll !== false) scrollDetailIntoView(detail);
  }

  /* 처음부터 골라져 있던 칸(현재 대운·첫 세운·이번 달)에도 같은 표시를 붙인다. */
  function markTimeline() {
    ['tlDaeunCard', 'tlSeunCard', 'tlWolunCard'].forEach(function (id) {
      var card = document.getElementById(id);
      if (!card) return;
      var picked = card.querySelector('.tl-item.v20-sel') ||
        card.querySelector('.tl-item.active') ||
        card.querySelector('.tl-item.current') ||
        card.querySelector('.tl-item');
      if (!picked) return;
      if (!picked.classList.contains('v20-sel')) {
        picked.classList.add('v20-sel');
        picked.setAttribute('aria-current', 'true');
      }
      var detail = card.querySelector('.tl-detail');
      if (detail && !detail.querySelector('.v20-sel-tag')) {
        detail.insertBefore(makeRibbon(picked), detail.firstChild);
      }
    });
  }

  /* ================================================================
   * 4. 기록 「나란히 비교」 카드
   * ================================================================ */
  function nameOf(rec) {
    var n = ((rec && rec.name) || (rec && rec.input && rec.input.name) || '').trim();
    return n || '이름 없음';
  }
  function displayOf(rec) { return (rec && rec.display) || {}; }
  function analysisOf(rec) { return (rec && rec.analysis) || {}; }

  function metaLine(rec) {
    var d = displayOf(rec);
    var parts = [];
    if (d.birth) parts.push(d.birth);
    if (d.time) parts.push(d.time);
    if (d.genderKo) parts.push(d.genderKo);
    if (d.place) parts.push(d.place);
    return parts.join(' · ');
  }

  function pillarCells(rec) {
    var ps = displayOf(rec).pillars || [];
    if (!ps.length) return '<span class="v20-pil-none">사주팔자가 저장되지 않았습니다</span>';
    return ps.map(function (p) {
      return '<span class="v20-pil">' +
        '<i>' + esc(p.pos) + '</i>' +
        '<b class="' + elClass(p.stemElement) + '">' + esc(p.stemHanja || '') + '</b>' +
        '<b class="' + elClass(p.branchElement) + '">' + esc(p.branchHanja || '') + '</b>' +
        '<small>' + esc((p.stemKo || '') + (p.branchKo || '')) + '</small>' +
        '</span>';
    }).join('');
  }

  function personHead(rec, tag, name) {
    return '<div class="v20-cmp-p">' +
      '<span class="v20-cmp-tag">' + tag + '</span>' +
      '<b>' + esc(name) + '</b>' +
      '<small>' + esc(metaLine(rec)) + '</small>' +
      '</div>';
  }

  function leadText(a, b) {
    var la = displayOf(a).lunar, lb = displayOf(b).lunar;
    var parts = [];
    parts.push('저장된 두 기록을 같은 기준으로 나란히 놓았습니다.');
    if (la && lb) parts.push('음력 ' + la + ' / ' + lb + '.');
    return parts.join(' ');
  }

  function wonSection(a, b) {
    return '<div class="v20-cmp-sec">' +
      '<div class="v20-cmp-h"><h3>원국</h3><span>년 · 월 · 일 · 시</span></div>' +
      '<div class="v20-cmp-pillar-row"><span class="v20-cmp-k">A</span><span class="v20-pillars">' + pillarCells(a) + '</span></div>' +
      '<div class="v20-cmp-pillar-row"><span class="v20-cmp-k">B</span><span class="v20-pillars">' + pillarCells(b) + '</span></div>' +
      '</div>';
  }

  function dayBox(rec, tag) {
    var d = displayOf(rec).dayMaster || {};
    return '<div class="v20-box ' + tag + '">' +
      '<span class="v20-box-k">' + tag.toUpperCase() + '</span>' +
      '<span class="v20-day ' + elClass(d.element) + '">' +
      '<span class="hj">' + esc(d.hanja || '—') + '</span>' +
      '<b>' + esc((d.ko || '') + (d.element || '')) + '</b>' +
      '<small>' + esc(d.yinYang || '') + '</small>' +
      '</span></div>';
  }

  function daySection(a, b) {
    var da = displayOf(a).dayMaster || {}, db = displayOf(b).dayMaster || {};
    var same = da.hanja && db.hanja && da.hanja === db.hanja;
    var note;
    if (!da.hanja || !db.hanja) note = '일간 정보가 저장되지 않은 기록이 있습니다.';
    else if (same) note = '두 사람의 일간이 같습니다 — 같은 출발점(일간 ' + da.hanja + ')을 가진 사주입니다.';
    else note = '일간이 다릅니다 — A는 ' + (da.element || '—') + ', B는 ' + (db.element || '—') +
      '. 두 사주를 같은 잣대로 겹쳐 읽지 말고 각자 따로 봐야 합니다.';
    return '<div class="v20-cmp-sec">' +
      '<div class="v20-cmp-h"><h3>일간</h3><span>사주의 기준점</span></div>' +
      '<div class="v20-cmp-two">' + dayBox(a, 'a') + dayBox(b, 'b') + '</div>' +
      '<p class="v20-cmp-note">' + esc(note) + '</p>' +
      '</div>';
  }

  function ratioOf(rec, el) {
    var list = analysisOf(rec).elementPower || [];
    for (var i = 0; i < list.length; i++) if (list[i].element === el) return num(list[i].ratio, null);
    return null;
  }

  function ohaengSection(a, b) {
    var pa = ELS.map(function (e) { return ratioOf(a, e); });
    var pb = ELS.map(function (e) { return ratioOf(b, e); });
    var max = 1;
    pa.concat(pb).forEach(function (v) { if (v != null && v > max) max = v; });
    var rows = ELS.map(function (el, i) {
      var va = pa[i], vb = pb[i];
      var wa = va ? Math.max(2, va / max * 100) : 0;
      var wb = vb ? Math.max(2, vb / max * 100) : 0;
      var winA = va != null && vb != null && va > vb + 0.05;
      var winB = va != null && vb != null && vb > va + 0.05;
      return '<div class="v20-oh-row">' +
        '<span class="v20-oh-k ' + elClass(el) + '"><b>' + HANJA[el] + '</b><small>' + el + '</small></span>' +
        '<span class="v20-oh-bars">' +
        '<span class="v20-oh-line a"><i>A</i><span class="v20-bar"><span style="width:' + wa.toFixed(1) + '%"></span></span>' +
        '<b class="' + (winA ? 'win' : '') + '">' + (va == null ? '—' : pct(va)) + '</b></span>' +
        '<span class="v20-oh-line b"><i>B</i><span class="v20-bar"><span style="width:' + wb.toFixed(1) + '%"></span></span>' +
        '<b class="' + (winB ? 'win' : '') + '">' + (vb == null ? '—' : pct(vb)) + '</b></span>' +
        '</span></div>';
    }).join('');
    return '<div class="v20-cmp-sec">' +
      '<div class="v20-cmp-h"><h3>오행 분포</h3><span>A ↔ B 실제 세력</span></div>' +
      '<div class="v20-oh-legend"><span><i class="sw a"></i>A</span><span><i class="sw b"></i>B</span>' +
      '<span class="dim">막대는 둘 중 큰 값 기준 · 월령·통근·합충 반영</span></div>' +
      '<div class="v20-oh">' + rows + '</div>' +
      '<p class="v20-cmp-note">이 앱이 정의한 상대 지수입니다. 운세 점수나 확률이 아닙니다.</p>' +
      '</div>';
  }

  function strengthSection(a, b) {
    function box(rec, tag) {
      var s = analysisOf(rec).strength || {};
      var t = s.traditional || {}, m = s.modern || {};
      return '<div class="v20-box ' + tag + '">' +
        '<span class="v20-box-k">' + tag.toUpperCase() + '</span>' +
        '<b class="v20-strong-v">' + esc(t.label || '—') + (t.score != null ? ' <small>' + num(t.score, 0) + '</small>' : '') + '</b>' +
        '<span class="v20-gauge"><span style="width:' + Math.max(0, Math.min(100, num(t.score, 0))) + '%"></span></span>' +
        '<small class="v20-box-s">현대 세력 ' + (m.ratio != null ? pct(m.ratio) : '—') + ' → ' + esc(m.label || '—') + '</small>' +
        '</div>';
    }
    var la = (analysisOf(a).strength || {}).traditional || {};
    var lb = (analysisOf(b).strength || {}).traditional || {};
    var same = la.label && lb.label && la.label === lb.label;
    var note = !la.label || !lb.label ? '신강·신약 정보가 저장되지 않은 기록이 있습니다.'
      : same ? '두 사람 모두 ' + la.label + ' 쪽입니다 — 기운을 받아들이는 방향이 비슷합니다.'
        : 'A는 ' + la.label + ', B는 ' + lb.label + ' — 기운을 받아들이는 방향이 다릅니다.';
    return '<div class="v20-cmp-sec">' +
      '<div class="v20-cmp-h"><h3>신강 · 신약</h3><span>정통 100점 · 현대 세력</span></div>' +
      '<div class="v20-cmp-two">' + box(a, 'a') + box(b, 'b') + '</div>' +
      '<p class="v20-cmp-note">' + esc(note) + '</p>' +
      '</div>';
  }

  function gyeokYongSection(a, b) {
    var A = analysisOf(a), B = analysisOf(b);
    function gyeok(x) {
      var g = x.gyeokguk || {};
      return g.name ? g.name + (g.hanja ? ' ' + g.hanja : '') : '—';
    }
    function yong(x, key) {
      var y = (x.yongsin || {})[key] || {};
      if (!y.element) return '—';
      var s = y.element;
      if (y.tenGod) s += ' ' + y.tenGod;
      if (y.strength) s += ' (' + y.strength + ')';
      return s;
    }
    function row(k, va, vb) {
      var same = va !== '—' && String(va) === String(vb);
      return '<div class="v20-cmp-r' + (same ? ' same' : '') + '"><span class="k">' + k + '</span>' +
        '<span class="a">' + esc(va || '—') + '</span><span class="b">' + esc(vb || '—') + '</span></div>';
    }
    return '<div class="v20-cmp-sec">' +
      '<div class="v20-cmp-h"><h3>격국 · 용신</h3><span>확정값이 아닌 후보</span></div>' +
      '<div class="v20-cmp-rows">' +
      '<div class="v20-cmp-r head"><span class="k"></span><span class="a">A</span><span class="b">B</span></div>' +
      row('격국', gyeok(A), gyeok(B)) +
      row('억부', yong(A, 'eokbu'), yong(B, 'eokbu')) +
      row('조후', yong(A, 'johu'), yong(B, 'johu')) +
      row('통관', yong(A, 'tonggwan'), yong(B, 'tonggwan')) +
      '</div>' +
      '<p class="v20-cmp-note">용신은 억부·조후·통관 세 관점의 후보입니다. 관점이 갈리면 학파·상황에 따라 다르게 봅니다.</p>' +
      '</div>';
  }

  /* 기록에는 합충 스냅샷이 없어서, 저장된 출생 정보로 계산 엔진을 한 번 더 돌린다(서버 전송 없음). */
  function relationsOf(rec) {
    if (!rec || !rec.input || !NH.Manseryeok || !NH.SajuAnalysis) return null;
    try {
      var r = NH.Manseryeok.compute(rec.input);
      if (!r || !r.ok) return null;
      var a = NH.SajuAnalysis.analyze(r);
      return (a && a.relations) ? a.relations : null;
    } catch (e) { return null; }
  }

  function relChips(rel, limit) {
    var haps = [], others = [], counts = { hap: 0, chung: 0, hyeong: 0, pa: 0, hae: 0 };
    if (!rel) return { html: '<span class="v20-rel-empty">합충을 계산하지 못했습니다(저장된 출생 정보 확인 필요).</span>', counts: null };
    (rel.stemHap || []).forEach(function (h) {
      if (h.jahwa === '불성립') return;
      counts.hap++;
      haps.push('<span class="v20-rel-chip hap">' + esc('천간합 ' + (h.stemKos || []).join('') + ' · ' + h.posText + ' · ' + h.jahwa) + '</span>');
    });
    ['samhap', 'banghap', 'yukhap'].forEach(function (k) {
      (rel[k] || []).forEach(function (h) {
        if (h.jahwa === '불성립' || h.jahwa === '미성립') return;
        counts.hap++;
        haps.push('<span class="v20-rel-chip hap">' + esc((h.name || '') + ' ' + (h.members || '') + ' · ' + (h.posText || '') + ' · ' + h.jahwa) + '</span>');
      });
    });
    [['chung', 'chung'], ['hyeong', 'hyeong'], ['pa', 'pa'], ['hae', 'hae']].forEach(function (t) {
      (rel[t[0]] || []).forEach(function (h) {
        counts[t[1]]++;
        others.push('<span class="v20-rel-chip ' + t[1] + '">' + esc((h.name || '') + ' ' + (h.members || '') + ' · ' + (h.posText || '')) + '</span>');
      });
    });

    var total = haps.length + others.length;
    if (!total) {
      return { html: '<span class="v20-rel-empty">원국 안에 합·충·형·파·해가 겹친 자리가 없습니다.</span>', counts: counts };
    }
    var all = haps.concat(others);
    var shown = all.slice(0, limit || 5);
    var extra = all.length - shown.length;
    return {
      html: shown.join('') + (extra > 0 ? '<span class="v20-rel-more">외 ' + extra + '개</span>' : ''),
      counts: counts
    };
  }

  function countsLine(c) {
    if (!c) return '';
    var bits = ['합 <b>' + c.hap + '</b>'];
    bits.push('충 <b>' + c.chung + '</b>');
    var rest = c.hyeong + c.pa + c.hae;
    if (rest) bits.push('형·파·해 <b>' + rest + '</b>');
    return '<div class="v20-rel-counts">' + bits.map(function (x) { return '<span>' + x + '</span>'; }).join('') + '</div>';
  }

  function relSection(a, b) {
    var ra = relationsOf(a), rb = relationsOf(b);
    var ca = relChips(ra, 5), cb = relChips(rb, 5);
    return '<div class="v20-cmp-sec">' +
      '<div class="v20-cmp-h"><h3>합충 핵심</h3><span>각자의 원국 안에서</span></div>' +
      '<div class="v20-cmp-two">' +
      '<div class="v20-box a"><span class="v20-box-k">A</span>' + countsLine(ca.counts) +
      '<div class="v20-rel-chips">' + ca.html + '</div></div>' +
      '<div class="v20-box b"><span class="v20-box-k">B</span>' + countsLine(cb.counts) +
      '<div class="v20-rel-chips">' + cb.html + '</div></div>' +
      '</div>' +
      '<p class="v20-cmp-note">여기 합충은 각자의 원국 안에서 얽힌 관계입니다. 두 사람 사이의 궁합은 ' +
      '<button type="button" class="v20-cmp-link" data-v20-view="compat">궁합 분석</button>에서 따로 봅니다.</p>' +
      '</div>';
  }

  function compareCardHTML(cmp) {
    if (!cmp || !cmp.ok) return '';
    var a = cmp.a, b = cmp.b;
    var na = nameOf(a), nb = nameOf(b);
    var rows = (cmp.rows || []).map(function (row) {
      return '<tr class="' + (row.same ? 'is-same' : 'is-diff') + '"><th scope="row">' + esc(row.label) + '</th>' +
        '<td data-label="A">' + esc(row.a) + '</td><td data-label="B">' + esc(row.b) + '</td>' +
        '<td class="same-flag"><span class="flag' + (row.same ? '' : ' diff') + '">' + (row.same ? '같음' : '다름') + '</span></td></tr>';
    }).join('');

    var h = '<div class="card v20-cmp" id="compareCard">';
    h += '<div class="card-title"><h2>나란히 비교</h2><span class="hint">' + esc(na) + ' ↔ ' + esc(nb) + '</span></div>';
    h += '<div class="v20-cmp-head">' +
      personHead(a, 'A', na) +
      '<span class="v20-cmp-vs" aria-hidden="true">↔</span>' +
      personHead(b, 'B', nb) +
      '</div>';
    h += '<p class="v20-cmp-lead">' + esc(leadText(a, b)) + '</p>';
    h += wonSection(a, b);
    h += daySection(a, b);
    h += ohaengSection(a, b);
    h += strengthSection(a, b);
    h += gyeokYongSection(a, b);
    h += relSection(a, b);
    h += '<details class="v20-cmp-all"><summary>전체 항목 표로 보기<span>' + (cmp.rows || []).length + '개 항목</span></summary>' +
      '<div class="compare-wrap"><table class="compare-table"><thead><tr><th scope="col">항목</th>' +
      '<th scope="col">' + esc(na) + ' (A)</th><th scope="col">' + esc(nb) + ' (B)</th><th scope="col">비교</th>' +
      '</tr></thead><tbody>' + rows + '</tbody></table></div></details>';
    h += '<p class="compare-summary">같은 항목 ' + num(cmp.same, 0) + '개 · 다른 항목 ' + num(cmp.diff, 0) +
      '개. 우열이나 점수를 매기지 않습니다. 두 사주는 서로 다른 구조일 뿐입니다.</p>';
    h += '<div class="compare-head no-print"><button class="btn ghost small" id="comparePrintBtn" type="button">비교표 인쇄</button></div>';
    h += '<p class="notice">합충은 저장된 출생 정보로 이 기기에서 다시 계산했습니다. 외부로 보내지 않습니다.</p>';
    h += '</div>';
    return h;
  }

  /* ================================================================
   * 5. 화면에 붙이기
   * ================================================================ */
  function watch(view) {
    if (watcher && watcher.disconnect) watcher.disconnect();
    watcher = null;
    if (!view || !global.MutationObserver) return;
    var mo = new MutationObserver(function () {
      var mode = view.getAttribute('data-pg');
      var ch = view.getAttribute('data-pg-ch');
      if (foldOpen) {
        var body = document.getElementById('v20WonBody');
        var panelWon = document.getElementById('panel-won');
        if (mode === 'paged' && ch === 'pillarCard' && body && panelWon && body.contains(panelWon)) {
          panelWon.hidden = false;
          panelWon.classList.remove('pg-hide');
        } else {
          closeFold();          /* 다른 장으로 넘어가거나 전체 펼치기로 바뀌면 원래 자리로 돌려놓는다 */
        }
      }
      markTimeline();
    });
    mo.observe(view, { attributes: true, attributeFilter: ['data-pg', 'data-pg-ch'] });
    watcher = mo;
  }

  function onDocumentClick(ev) {
    var t = ev.target;
    if (!t || !t.closest) return;
    var jump = t.closest('[data-v20-view]');
    if (jump) {
      var v = jump.getAttribute('data-v20-view');
      if (v && NH.App && NH.App.setView) NH.App.setView(v);
      return;
    }
    var item = t.closest('.tl-item');
    if (item) selectItem(item, { scroll: true });
  }

  function enhance(view) {
    view = view || document.getElementById('view-result');
    if (!view) return null;
    buildFold();
    tagFortuneCards();
    watch(view);
    markTimeline();
    if (!bound) {
      bound = true;
      document.addEventListener('click', onDocumentClick, false);
      /* 인쇄는 곧바로 시작되므로 관찰자를 기다리지 않고 여기서 바로 접는다(원국 구조 패널을 종이에 싣기 위해). */
      global.addEventListener('beforeprint', function () { if (foldOpen) closeFold(); });
    }
    view.setAttribute('data-v20', '1');
    return VERSION;
  }

  NH.SajuV20 = {
    VERSION: VERSION,
    enhance: enhance,
    compareCard: compareCardHTML,
    fold: {
      open: openFold,
      close: closeFold,
      isOpen: function () { return foldOpen; }
    },
    select: function (el) { selectItem(el, { scroll: true }); },
    relationsOf: relationsOf,
    _internal: { wonSummary: wonSummary, relChips: relChips, ohaengSection: ohaengSection }
  };
})(typeof window !== 'undefined' ? window : globalThis);
