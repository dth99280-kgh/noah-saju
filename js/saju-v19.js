/* NOAH SAJU — v1.9 「한 장씩 넘겨 보기」(Paged View)
 * ------------------------------------------------------------------
 *   NOAH.SajuV19
 *     enhance   결과 화면을 책처럼 한 장씩 보는 기본 보기로 바꾼다
 *     setMode   「한 장씩 / 전체 펼치기」 전환 (전체 펼치기는 기존 스크롤 보기 그대로)
 *     goTo      장 번호로 이동 (목차·이전/다음)
 *     openToc   목차 시트 열기 / closeToc 닫기
 *
 * 원칙
 *  · 새 계산·새 문장을 만들지 않는다. 이미 그려진 장(章) DOM을 보이거나 숨기기만 한다.
 *    (그래서 v1.8 가독성·말투·색선·접힌 근거·버튼이 그대로 살아 있다)
 *  · 장 목록은 app.js의 buildChapters()가 실제 DOM에서 만든 것만 쓴다.
 *    「핵심만 보기」에서 가려진 장은 장 목록에서도 빠진다(1/5 ~ 5/5).
 *  · 인쇄에서는 전체 장이 종이에 나오도록 beforeprint에 전체 펼치기로 바꾼다.
 */
(function (global) {
  'use strict';

  var NH = global.NOAH || (global.NOAH = {});
  var VERSION = '1.9.0';

  var MODE_PAGED = 'paged';
  var MODE_FULL = 'full';
  var mode = MODE_PAGED;
  var idx = 0;
  var target = null;
  var view = null;
  /* 결과를 다시 그릴 때(말투·캐릭터 변경 등) 보던 모드와 장을 되살리기 위한 기억 */
  var savedMode = MODE_PAGED;
  var savedTarget = null;

  var bar = null, opts = null, titleText = null, countEl = null;
  var prevBtn = null, nextBtn = null, tocBtn = null;
  var foot = null, footPrev = null, footNext = null;
  var footPrevT = null, footNextT = null;
  var sheet = null, sheetList = null, sheetCount = null, sheetClose = null;
  var sheetBound = false;
  var printRestore = null;

  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function norm(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }
  function has(list, el) { for (var i = 0; i < list.length; i++) { if (list[i] === el) return true; } return false; }

  /* (v2.0) 장이 아닌 요소를 그 장에서만 함께 보이게 하는 표시.
   *  data-pg-keep="장 target" 이면 그 장에서 숨기지 않는다(12장의 세운·월운 타임라인, 3장의 원국 구조 토글). */
  function keepExtra(el) {
    var k = el && el.getAttribute ? el.getAttribute('data-pg-keep') : null;
    return !!k && (k === target || k === '*');
  }

  function chapters() {
    return (NH.App && NH.App.getChapters) ? NH.App.getChapters() : [];
  }
  function allChapters() {
    return (NH.App && NH.App.getAllChapters) ? NH.App.getAllChapters() : [];
  }
  function indexOfTarget(list, t) {
    for (var i = 0; i < list.length; i++) { if (list[i].target === t) return i; }
    return -1;
  }
  function noInAll(list, t) {
    for (var i = 0; i < list.length; i++) { if (list[i].target === t) return i + 1; }
    return 0;
  }

  /* ---------- 화면 구성 ---------- */
  function barHTML() {
    return '<div class="pg-bar" id="pgBar" role="group" aria-label="장 넘기기">' +
      '<button type="button" class="pg-step pg-prev" id="pgPrev" aria-label="이전 장">' +
      '<span class="pg-arrow" aria-hidden="true">‹</span><span class="pg-step-t">이전</span></button>' +
      '<p class="pg-title" id="pgTitle"><b id="pgTitleText">한 장씩 보기</b> <span class="pg-count" id="pgCount"></span></p>' +
      '<button type="button" class="pg-step pg-next" id="pgNext" aria-label="다음 장">' +
      '<span class="pg-step-t">다음</span><span class="pg-arrow" aria-hidden="true">›</span></button>' +
      '<button type="button" class="pg-toc-btn" id="pgTocBtn" aria-haspopup="dialog" aria-expanded="false">' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M5 7h14M5 12h14M5 17h9"/></svg>' +
      '<span class="pg-toc-t">목차 보기</span></button>' +
      '</div>';
  }

  function optsHTML() {
    return '<div class="pg-opts" id="pgOpts">' +
      '<div class="pg-seg" role="group" aria-label="보기 방식">' +
      '<button type="button" class="pg-mode-btn active" data-mode="paged" aria-pressed="true">한 장씩</button>' +
      '<button type="button" class="pg-mode-btn" data-mode="full" aria-pressed="false">전체 펼치기</button>' +
      '</div>' +
      '<div class="pg-tone" role="group" aria-label="말투">' +
      '<span class="pg-tone-k">말투</span>' +
      '<button type="button" class="pg-tone-btn" data-tone="0" aria-pressed="false">위로</button>' +
      '<button type="button" class="pg-tone-btn" data-tone="5" aria-pressed="true">보통</button>' +
      '<button type="button" class="pg-tone-btn" data-tone="10" aria-pressed="false">팩폭</button>' +
      '</div>' +
      '</div>';
  }

  function footHTML() {
    return '<div class="pg-foot" id="pgFoot">' +
      '<button type="button" class="pg-foot-btn pg-foot-prev" id="pgFootPrev">' +
      '<span class="pg-foot-k">‹ 이전 장</span><b id="pgFootPrevT">첫 장</b></button>' +
      '<button type="button" class="pg-foot-btn pg-foot-next" id="pgFootNext">' +
      '<span class="pg-foot-k">다음 장 ›</span><b id="pgFootNextT">마지막 장</b></button>' +
      '</div>';
  }

  function sheetHTML() {
    return '<div class="pg-sheet" id="pgSheet" hidden>' +
      '<div class="pg-sheet-bg" id="pgSheetBg"></div>' +
      '<div class="pg-sheet-panel" role="dialog" aria-modal="true" aria-labelledby="pgSheetTitle">' +
      '<div class="pg-sheet-head">' +
      '<h2 id="pgSheetTitle">목차 <span class="pg-sheet-count" id="pgSheetCount"></span></h2>' +
      '<button type="button" class="pg-sheet-close" id="pgSheetClose" aria-label="목차 닫기">✕</button>' +
      '</div>' +
      '<p class="pg-sheet-note">장을 누르면 그 장으로 바로 넘어갑니다.</p>' +
      '<ol class="pg-sheet-list" id="pgSheetList"></ol>' +
      '</div></div>';
  }

  function ensureSheet() {
    if (sheet && sheet.parentNode) return sheet;
    var box = document.createElement('div');
    box.innerHTML = sheetHTML();
    sheet = box.firstChild;
    document.body.appendChild(sheet);
    sheetList = $('#pgSheetList', sheet);
    sheetCount = $('#pgSheetCount', sheet);
    sheetClose = $('#pgSheetClose', sheet);
    if (!sheetBound) {
      sheetBound = true;
      document.addEventListener('keydown', function (ev) {
        if (ev.key === 'Escape' && sheet && !sheet.hidden) { ev.preventDefault(); closeToc(); }
      });
    }
    return sheet;
  }

  function buildUI() {
    /* 이미 있으면 지운다(결과를 다시 그릴 때 새 DOM이므로 대개 없다) */
    ['pgBar', 'pgOpts', 'pgFoot'].forEach(function (id) {
      var n = document.getElementById(id);
      if (n && n.parentNode) n.parentNode.removeChild(n);
    });

    var anchor = view.firstElementChild;
    var at = anchor ? anchor.nextSibling : view.firstChild;
    var box = document.createElement('div');
    box.innerHTML = barHTML() + optsHTML();
    var frag = document.createDocumentFragment();
    while (box.firstChild) frag.appendChild(box.firstChild);
    view.insertBefore(frag, at);

    bar = document.getElementById('pgBar');
    opts = document.getElementById('pgOpts');
    titleText = document.getElementById('pgTitleText');
    countEl = document.getElementById('pgCount');
    prevBtn = document.getElementById('pgPrev');
    nextBtn = document.getElementById('pgNext');
    tocBtn = document.getElementById('pgTocBtn');

    var fbox = document.createElement('div');
    fbox.innerHTML = footHTML();
    foot = fbox.firstChild;
    /* 아직 문서에 붙기 전이라 document가 아니라 상자 안에서 찾는다. */
    footPrev = $('#pgFootPrev', fbox);
    footNext = $('#pgFootNext', fbox);
    footPrevT = $('#pgFootPrevT', fbox);
    footNextT = $('#pgFootNextT', fbox);

    /* v1.8 「핵심만 보기 / 14장 전체」 토글을 같은 줄로 옮긴다(동작·이벤트 그대로). */
    var focus = document.getElementById('v18Focus');
    if (focus && opts) opts.insertBefore(focus, opts.querySelector('.pg-tone'));

    bind();
    ensureSheet();
    syncBarTop();
  }

  function bind() {
    if (prevBtn) prevBtn.addEventListener('click', function () { goTo(idx - 1, { scroll: true }); });
    if (nextBtn) nextBtn.addEventListener('click', function () { goTo(idx + 1, { scroll: true }); });
    if (footPrev) footPrev.addEventListener('click', function () { goTo(idx - 1, { scroll: true }); });
    if (footNext) footNext.addEventListener('click', function () { goTo(idx + 1, { scroll: true }); });
    if (tocBtn) tocBtn.addEventListener('click', function () { openToc(); });

    $$('.pg-mode-btn', opts).forEach(function (b) {
      b.addEventListener('click', function () { setMode(b.getAttribute('data-mode'), { scroll: true }); });
    });
    $$('.pg-tone-btn', opts).forEach(function (b) {
      b.addEventListener('click', function () {
        var lvl = parseInt(b.getAttribute('data-tone'), 10);
        if (NH.App && NH.App.setTone) NH.App.setTone(lvl);
        syncTone();
      });
    });

    /* v1.8 핵심/전체 전환 — 장 수와 번호가 바뀌므로 지금 장을 다시 맞춘다. */
    $$('.v18-focus-btn', opts).forEach(function (b) {
      b.addEventListener('click', function () {
        global.setTimeout(function () {
          pickAfterScope();
          if (mode === MODE_PAGED) applyPaged({ scroll: false });
          else syncModeButtons();
        }, 0);
      });
    });

    global.addEventListener('resize', function () { syncBarTop(); }, { passive: true });
    global.addEventListener('orientationchange', function () { syncBarTop(); });

    global.addEventListener('beforeprint', function () {
      if (mode !== MODE_PAGED) return;
      printRestore = MODE_PAGED;
      setMode(MODE_FULL, { scroll: false });
    });
    global.addEventListener('afterprint', function () {
      if (!printRestore) return;
      printRestore = null;
      setMode(MODE_PAGED, { scroll: false });
    });
  }

  function syncBarTop() {
    if (!bar) return;
    var h = $('.app-header');
    var top = h ? Math.round(h.offsetHeight) : 0;
    bar.style.top = top + 'px';
  }

  function scrollTop() {
    try { global.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e) { global.scrollTo(0, 0); }
  }

  /* ---------- 보이기/숨기기 ---------- */
  function clearHide() {
    $$('.pg-hide', view).forEach(function (n) { n.classList.remove('pg-hide'); });
    $$('[data-pg-cur]', view).forEach(function (n) { n.removeAttribute('data-pg-cur'); });
  }

  function nodeOf(ch) { return ch ? document.getElementById(ch.target) : null; }

  function placeFoot(node) {
    if (!foot || !node || !node.parentNode) return;
    node.parentNode.insertBefore(foot, node.nextSibling);
  }

  function hideOthers(node) {
    var keep = [node, bar, opts, foot];
    var head = node.previousElementSibling;
    var keepHead = false, foldHead = null;
    if (head && head.classList && head.classList.contains('ch-head')) {
      /* 상세 해석 장은 패널 안에 자기 제목(.icat-head)이 있으니 장 머리는 접는다. */
      if (node.classList.contains('icat-panel')) foldHead = head;
      else { keepHead = true; keep.push(head); }
    }

    var chain = [];
    var p = node.parentNode;
    while (p && p !== view) { chain.push(p); keep.push(p); p = p.parentNode; }

    allChapters().forEach(function (c) {
      var n = document.getElementById(c.target);
      if (!n) return;
      var h = n.previousElementSibling;
      if (h && h.classList && h.classList.contains('ch-head') && !has(keep, h)) h.classList.add('pg-hide');
      if (!has(keep, n)) n.classList.add('pg-hide');
    });
    if (foldHead) foldHead.classList.add('pg-hide');

    var boxes = [view].concat(chain);
    boxes.forEach(function (box) {
      Array.prototype.forEach.call(box.children, function (el) {
        if (has(keep, el) || keepExtra(el)) return;
        el.classList.add('pg-hide');
      });
    });
  }

  /* ---------- 현재 장 ---------- */
  function currentChapter() {
    var chs = chapters();
    if (!chs.length) return null;
    if (idx < 0) idx = 0;
    if (idx > chs.length - 1) idx = chs.length - 1;
    return chs[idx];
  }

  /* v1.4 잠금 해제 문구는 「보이는 details」에만 붙는다 — 한 장씩 보기에서는
   * 화면을 그린 뒤에 숨어 있어 붙지 않으므로, 장을 보여 준 다음 다시 시도한다. */
  function reapplyUnlock() {
    try {
      if (NH.SajuV14 && NH.SajuV14.unlock && NH.SajuV14.unlock.apply) NH.SajuV14.unlock.apply(view);
    } catch (e) { }
  }

  function applyPaged(o) {
    o = o || {};
    if (!view) return;
    savedMode = MODE_PAGED;
    var chs = chapters();
    view.setAttribute('data-pg', MODE_PAGED);
    view.classList.add('pg-on');
    document.body.setAttribute('data-pg', MODE_PAGED);
    clearHide();
    var ch = currentChapter();
    if (!ch) { syncBar(); return; }
    target = ch.target;
    if (ch.panel && NH.App && NH.App.activatePanel) NH.App.activatePanel(ch.panel);
    if (ch.cat && NH.App && NH.App.activateCategory) NH.App.activateCategory(ch.cat);
    if (ch.openDetails) {
      var d = document.getElementById(ch.openDetails);
      if (d && d.tagName === 'DETAILS') d.open = true;
    }
    var node = nodeOf(ch);
    if (!node) { syncBar(); return; }
    placeFoot(node);
    hideOthers(node);
    node.setAttribute('data-pg-cur', '1');
    syncBar();
    syncSheet();
    syncModeButtons();
    syncTone();
    syncBarTop();
    reapplyUnlock();
    if (o.scroll) scrollTop();
    view.setAttribute('data-pg-ch', ch.target);
    savedTarget = ch.target;
  }

  function setMode(m, o) {
    o = o || {};
    if (!view) return mode;
    mode = m === MODE_FULL ? MODE_FULL : MODE_PAGED;
    savedMode = mode;
    if (mode === MODE_FULL) {
      view.setAttribute('data-pg', MODE_FULL);
      view.classList.remove('pg-on');
      document.body.setAttribute('data-pg', MODE_FULL);
      clearHide();
      if (foot && foot.parentNode) foot.parentNode.removeChild(foot);
      syncModeButtons();
      reapplyUnlock();
      if (o.scroll) scrollTop();
    } else {
      applyPaged({ scroll: !!o.scroll });
    }
    syncTone();
    return mode;
  }

  function goTo(i, o) {
    o = o || {};
    var chs = chapters();
    if (!chs.length) return;
    if (i < 0) i = 0;
    if (i > chs.length - 1) i = chs.length - 1;
    idx = i;
    if (o.close) closeToc();
    if (mode === MODE_FULL) {
      mode = MODE_PAGED;
      view.classList.add('pg-on');
    }
    applyPaged({ scroll: o.scroll !== false });
  }

  function pickAfterScope() {
    var chs = chapters();
    if (!chs.length) { idx = 0; return; }
    var i = indexOfTarget(chs, target);
    if (i >= 0) { idx = i; return; }
    var all = allChapters();
    var base = noInAll(all, target) || 1;
    var best = 0, gap = 999;
    chs.forEach(function (c, j) {
      var d2 = Math.abs((noInAll(all, c.target) || 1) - base);
      if (d2 < gap) { gap = d2; best = j; }
    });
    idx = best;
  }

  /* ---------- 표시 갱신 ---------- */
  function syncBar() {
    var chs = chapters();
    var ch = chs[idx];
    if (!ch) return;
    if (titleText) titleText.textContent = ch.no + '장 ' + ch.title;
    if (countEl) countEl.textContent = '(' + ch.no + '/' + chs.length + ')';
    if (bar) bar.setAttribute('aria-label', '장 넘기기 — ' + ch.no + '장 ' + ch.title + ' (' + ch.no + '/' + chs.length + ')');

    var prev = chs[idx - 1], next = chs[idx + 1];
    if (prevBtn) prevBtn.disabled = !prev;
    if (nextBtn) nextBtn.disabled = !next;
    if (prevBtn) prevBtn.setAttribute('aria-label', prev ? '이전 장 — ' + prev.no + '장 ' + prev.title : '첫 장입니다');
    if (nextBtn) nextBtn.setAttribute('aria-label', next ? '다음 장 — ' + next.no + '장 ' + next.title : '마지막 장입니다');

    if (footPrevT) footPrevT.textContent = prev ? prev.no + '장 ' + prev.title : '첫 장입니다';
    if (footNextT) footNextT.textContent = next ? next.no + '장 ' + next.title : '마지막 장입니다';
    if (footPrev) { footPrev.disabled = !prev; footPrev.hidden = !prev; }
    if (footNext) { footNext.disabled = !next; footNext.hidden = !next; }
    if (foot) foot.setAttribute('data-single', (!prev || !next) ? '1' : '0');
  }

  function syncModeButtons() {
    if (!opts) return;
    $$('.pg-mode-btn', opts).forEach(function (b) {
      var on = b.getAttribute('data-mode') === mode;
      b.classList.toggle('active', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }

  function toneStep(lvl) {
    var x = Number(lvl);
    if (isNaN(x)) x = 5;
    var best = 5, gap = 99;
    [0, 5, 10].forEach(function (v) { var g = Math.abs(x - v); if (g < gap) { gap = g; best = v; } });
    return best;
  }

  function syncTone() {
    if (!opts) return;
    var lvl = 5;
    try {
      var it = NH.App && NH.App.getInterpretation ? NH.App.getInterpretation() : null;
      if (it && it.tone) lvl = it.tone.level;
    } catch (e) { }
    var step = toneStep(lvl);
    $$('.pg-tone-btn', opts).forEach(function (b) {
      var on = parseInt(b.getAttribute('data-tone'), 10) === step;
      b.classList.toggle('active', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }

  function syncSheet() {
    ensureSheet();
    if (!sheetList) return;
    var chs = chapters();
    sheetList.innerHTML = chs.map(function (c, i) {
      var on = i === idx;
      return '<li class="pg-sheet-row"><button type="button" class="pg-sheet-item' + (on ? ' active' : '') + '"' +
        ' data-index="' + i + '"' + (on ? ' aria-current="true"' : '') + '>' +
        '<span class="pg-sheet-no">' + c.no + '</span>' +
        '<span class="pg-sheet-t">' + esc(c.title) + '</span>' +
        '<span class="pg-sheet-go" aria-hidden="true">›</span></button></li>';
    }).join('');
    if (sheetCount) sheetCount.textContent = chs.length + '장';
    $$('.pg-sheet-item', sheetList).forEach(function (b) {
      b.addEventListener('click', function () {
        goTo(parseInt(b.getAttribute('data-index'), 10), { close: true, scroll: true });
      });
    });
  }

  /* ---------- 목차 시트 ---------- */
  function openToc() {
    ensureSheet();
    syncSheet();
    var chs = chapters();
    if (!chs.length) return;
    sheet.hidden = false;
    document.body.classList.add('pg-lock');
    if (tocBtn) tocBtn.setAttribute('aria-expanded', 'true');
    var cur = $('.pg-sheet-item.active', sheet) || $('.pg-sheet-item', sheet);
    if (cur && cur.focus) { try { cur.focus({ preventScroll: true }); } catch (e) { } }
    if (sheetClose) sheetClose.addEventListener('click', closeToc, { once: true });
    var bg = document.getElementById('pgSheetBg');
    if (bg) bg.addEventListener('click', closeToc, { once: true });
  }

  function closeToc() {
    if (!sheet) return;
    sheet.hidden = true;
    document.body.classList.remove('pg-lock');
    if (tocBtn) { tocBtn.setAttribute('aria-expanded', 'false'); try { tocBtn.focus({ preventScroll: true }); } catch (e) { } }
  }

  /* ---------- 결과 화면에 적용 ----------
   * o.keep = true 이면 결과를 다시 그려도 보던 모드·장을 그대로 둔다(캐릭터·설정 변경). */
  function enhance(v, o) {
    view = v || document.getElementById('view-result');
    if (!view) return null;
    var keep = !!(o && o.keep);
    mode = keep ? savedMode : MODE_PAGED;
    target = keep ? savedTarget : null;
    idx = 0;
    buildUI();
    if (mode === MODE_FULL) {
      view.setAttribute('data-pg', MODE_FULL);
      document.body.setAttribute('data-pg', MODE_FULL);
      view.classList.remove('pg-on');
      var fs = indexOfTarget(chapters(), target);
      idx = fs > 0 ? fs : 0;
      syncModeButtons();
      syncTone();
      if (o && o.scroll) scrollTop();
    } else {
      var i = keep ? indexOfTarget(chapters(), target) : -1;
      idx = i > 0 ? i : 0;
      applyPaged({ scroll: !!(o && o.scroll) });
    }
    return mode;
  }

  function refresh() {
    if (!view || !view.parentNode) return;
    if (mode === MODE_PAGED) applyPaged({ scroll: false });
  }

  NH.SajuV19 = {
    VERSION: VERSION,
    enhance: enhance,
    refresh: refresh,
    setMode: function (m) { return setMode(m, { scroll: true }); },
    goTo: function (i) { goTo(i, { scroll: true }); },
    openToc: openToc,
    closeToc: closeToc,
    mode: function () { return mode; },
    index: function () { return idx; },
    chapters: chapters
  };
})(typeof window !== 'undefined' ? window : globalThis);
