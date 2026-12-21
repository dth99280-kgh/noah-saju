/* NOAH SAJU — v2.2 「내 사주 한눈에」 공유 카드 · 상단 프로필 빠른 전환 칩
 * ------------------------------------------------------------------
 *   NOAH.SajuV22
 *     enhance(view)          결과를 그린 뒤 한 번 부른다(v2.1 enhance 다음).
 *                            결과 상단(한 장씩 보기 바 아래)에 「내 사주 한눈에」 카드 패널을 붙이고
 *                            프로필 빠른 전환 칩을 새로 읽는다.
 *     refreshProfiles()      저장된 기록(최근 최대 5건)을 빠른 전환 칩으로 다시 그린다.
 *     profiles()             칩에 올라온 프로필 목록(최근순, 최대 5건).
 *     openProfile(id)        칩을 누른 것과 같은 동작 — 기록을 다시 계산해 결과 화면으로 연다.
 *     buildCard()            지금 보고 있는 사주로 「내 사주 한눈에」 PNG 카드를 만든다.
 *     card                   { last, build, download, share }
 *     style() / setStyle(s)  v3.12: 카드 스타일('light' 말랑 라이트 | 'navy' 남색·금박).
 *                            칩을 누르면 안내 문구가 바뀌고, 미리보기가 떠 있으면 바로 다시 그린다.
 *                            v3.13: 고른 스타일을 localStorage 키 'noah.saju.card.style.v1'에 저장해
 *                            새로고침·재실행 뒤에도 유지한다(설정·백업 JSON 포맷은 그대로).
 *     resetStyle()           v3.13: 저장한 스타일을 지우고 기본 'light'로 되돌린다(전체 데이터 삭제).
 *     styleStorageKey        v3.13: 저장 키 이름('noah.saju.card.style.v1').
 *
 * 원칙
 *  · 새 명리 계산을 만들지 않는다. 카드는 NOAH.SajuV22Card 가 이미 계산된 결과·구조 분석·
 *    해석 값을 읽어서 그린다. 프로필 전환은 기존 NOAH.App.openRecord 를 그대로 부른다.
 *  · 프로필 칩은 저장된 기록(localStorage)만 읽는다. 서버 전송 없음.
 *  · 빠른 칩은 홈 · 사주 입력 · 사주 결과 화면 위에만 보인다. 기록이 0건이면 숨긴다.
 */
(function (global) {
  'use strict';

  var NH = global.NOAH || (global.NOAH = {});
  var VERSION = '2.2.0';
  var MAX_PROFILES = 5;
  var BAR_VIEWS = { home: 1, form: 1, result: 1 };

  var lastCard = null;
  var cardBusy = false;
  var CARD_STYLE_KEY = 'noah.saju.card.style.v1';   /* v3.13: 카드 스타일 기억(별도 localStorage 키) */
  var cardStyle = 'light';   /* v3.12: 기본 「말랑 라이트」 — 앱의 말랑 라이트 테마와 같은 팔레트. v3.13: 저장값이 있으면 그것 */
  var barEl = null;
  var watched = false;
  var recordListObserver = null;
  var lastProfileKey = '';

  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function app() { return NH.App || null; }
  function storage() { return NH.SajuStorage || null; }

  function toast(msg) {
    var t = document.getElementById('toast');
    if (!t) return;
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { t.classList.remove('show'); }, 3200);
  }

  /* ================================================================
   * 1. 상단 프로필 빠른 전환 칩
   * ================================================================ */
  function allRecords() {
    var ST = storage();
    if (!ST || !ST.list) return [];
    var list;
    try { list = ST.list() || []; } catch (e) { list = []; }
    list.sort(function (a, b) {
      return String(b.updatedAt || '').localeCompare(String(a.updatedAt || ''));
    });
    return list;
  }

  function profiles() {
    return allRecords().slice(0, MAX_PROFILES);
  }

  function nameOf(rec) {
    var n = (rec && rec.name ? rec.name : '').trim();
    if (!n && rec && rec.display && rec.display.name) n = String(rec.display.name).trim();
    if (!n && rec && rec.input && rec.input.name) n = String(rec.input.name).trim();
    return n || '이름 없음';
  }

  function subOf(rec) {
    var d = (rec && rec.display) || {};
    var parts = [];
    if (d.birth) parts.push(String(d.birth).replace(/-/g, '.'));
    var dm = d.dayMaster;
    if (dm && dm.ko) parts.push(dm.ko + (dm.element || ''));
    if (!parts.length && rec && rec.input) {
      parts.push(rec.input.year + '.' + pad2(rec.input.month) + '.' + pad2(rec.input.day));
    }
    return parts.join(' · ');
  }

  function avatarOf(rec) {
    var n = nameOf(rec);
    return n === '이름 없음' ? '命' : Array.from(n)[0];
  }

  function activeSignature() {
    var A = app();
    var ST = storage();
    var r = A && A.getLastResult ? A.getLastResult() : null;
    if (!r || !ST || !ST.signature) return '';
    try { return ST.signature(r.input); } catch (e) { return ''; }
  }

  function isActive(rec) {
    var ST = storage();
    var sig = activeSignature();
    if (!sig || !ST || !ST.signature || !rec || !rec.input) return false;
    return ST.signature(rec.input) === sig;
  }

  function activeViewName() {
    var node = document.querySelector('.view.active');
    if (!node || !node.id) return '';
    return node.id.replace(/^view-/, '');
  }

  function mountBar() {
    if (barEl && barEl.parentNode) return barEl;
    var main = document.querySelector('main');
    if (!main) return null;
    var bar = document.createElement('div');
    bar.className = 'v22-quickbar';
    bar.id = 'v22QuickBar';
    bar.setAttribute('role', 'navigation');
    bar.setAttribute('aria-label', '저장한 프로필 빠른 전환');
    bar.hidden = true;
    var first = main.firstElementChild;
    main.insertBefore(bar, first || null);
    bar.addEventListener('click', onBarClick, false);
    barEl = bar;
    return bar;
  }

  function buildBarHTML(list) {
    var more = allRecords().length;
    var chips = list.map(function (rec) {
      var active = isActive(rec);
      return '<button class="v22-chip' + (active ? ' is-active' : '') + '" type="button"' +
        ' data-v22-record="' + esc(rec.id) + '"' +
        (active ? ' aria-current="true"' : '') +
        ' aria-label="' + esc(nameOf(rec)) + ' 사주 바로 보기, ' + esc(subOf(rec)) + '">' +
        '<span class="v22-chip-avatar" aria-hidden="true">' + esc(avatarOf(rec)) + '</span>' +
        '<span class="v22-chip-body"><b>' + esc(nameOf(rec)) + '</b>' +
        '<small>' + esc(subOf(rec)) + '</small></span>' +
        '</button>';
    }).join('');
    return '<div class="v22-quick-head">' +
      '<span class="v22-quick-label">최근 프로필</span>' +
      '<span class="v22-quick-count">' + (more > list.length ? ('최근 ' + list.length + ' / 전체 ' + more + '건') : (list.length + '건')) + '</span>' +
      '<button class="v22-quick-all" type="button" data-v22-all-records="1">전체 기록 ›</button>' +
      '</div>' +
      '<div class="v22-quick-list" role="list">' + chips + '</div>';
  }

  function refreshProfiles() {
    var bar = mountBar();
    if (!bar) return [];
    var list = profiles();
    var view = activeViewName();
    var show = list.length > 0 && !!BAR_VIEWS[view];
    /* 저장/삭제/전환 때마다 모양이 달라지므로 목록 키가 바뀌면 다시 그린다 */
    var key = list.map(function (r) { return r.id + ':' + (r.updatedAt || ''); }).join('|') + '#' + activeSignature();
    if (key !== lastProfileKey) {
      lastProfileKey = key;
      bar.innerHTML = buildBarHTML(list);
    }
    bar.hidden = !show;
    bar.setAttribute('data-v22-count', String(list.length));
    bar.setAttribute('data-v22-view', view);
    return list;
  }

  function onBarClick(ev) {
    var t = ev.target;
    if (!t || !t.closest) return;
    var allBtn = t.closest('[data-v22-all-records]');
    if (allBtn) {
      var A = app();
      if (A && A.setView) A.setView('records');
      return;
    }
    var chip = t.closest('[data-v22-record]');
    if (!chip) return;
    openProfile(chip.getAttribute('data-v22-record'));
  }

  function openProfile(id) {
    var ST = storage();
    var A = app();
    if (!ST || !A || !A.openRecord) return false;
    var rec = ST.get(id);
    if (!rec) { refreshProfiles(); return false; }
    A.openRecord(rec);
    refreshProfiles();
    return true;
  }

  /* 화면 전환·기록 변경을 가볍게 따라간다 */
  function watchViews() {
    if (watched) return;
    watched = true;
    if (typeof MutationObserver !== 'undefined') {
      var mo = new MutationObserver(function () { refreshProfiles(); });
      $$('.view').forEach(function (v) {
        mo.observe(v, { attributes: true, attributeFilter: ['class'] });
      });
      var rl = document.getElementById('recordList');
      if (rl) {
        recordListObserver = new MutationObserver(function () { refreshProfiles(); });
        recordListObserver.observe(rl, { childList: true, subtree: true });
      }
    }
    /* 저장 버튼은 기록 목록을 다시 그리지 않으므로 클릭 뒤 한 번 더 읽는다 */
    document.addEventListener('click', function (ev) {
      var t = ev.target;
      if (!t || !t.closest) return;
      if (t.closest('#saveRecordBtn') || t.closest('[data-act="delete-yes"]') ||
          t.closest('[data-rec-restore-yes]') || t.closest('[data-v22-refresh]')) {
        setTimeout(refreshProfiles, 80);
      }
    }, false);
  }

  /* ================================================================
   * 2. 「내 사주 한눈에」 공유 카드 패널
   * ================================================================ */
  function cardLib() { return NH.SajuV22Card || null; }
  function normalizeCardStyle(s) {
    var C = cardLib();
    return C && C.normalizeStyle ? C.normalizeStyle(s) : (s === 'navy' ? 'navy' : 'light');
  }
  function styleLabelOf(s) {
    var C = cardLib();
    return C && C.styleLabel ? C.styleLabel(s) : (normalizeCardStyle(s) === 'navy' ? '남색·금박' : '말랑 라이트');
  }
  function styleHintOf(s) {
    var C = cardLib();
    var info = C && C.styleInfo ? C.styleInfo(s) : null;
    return info && info.hint ? info.hint : '';
  }

  /* v3.13: 카드 스타일을 이 브라우저에 기억한다(새로고침·재실행 뒤에도 유지) */
  function readStoredStyle() {
    var raw = null;
    try { raw = global.localStorage ? global.localStorage.getItem(CARD_STYLE_KEY) : null; } catch (e) { raw = null; }
    return raw ? normalizeCardStyle(raw) : 'light';
  }
  function storeStyle(s) {
    try { if (global.localStorage) global.localStorage.setItem(CARD_STYLE_KEY, s); } catch (e) { }
  }

  cardStyle = readStoredStyle();

  function oneLookHTML() {
    return '<div class="card-title"><h2>내 사주 한눈에</h2><span class="hint">1080×1440 PNG</span></div>' +
      '<p class="v22-one-desc">이름 · 생년월일시 · <b>일간</b> · 원국 8글자 · 오행 분포 · 신강/신약 · 용신 · 성향 한 줄을 ' +
      '<b id="v22OneLookStyleName">' + esc(styleLabelOf(cardStyle)) + '</b> 카드 한 장으로 담습니다. 이 기기에서만 그립니다.</p>' +
      '<div class="v312-style-row">' +
      '<span class="v312-style-label" id="v312StyleLabel">카드 스타일</span>' +
      '<div class="v312-style-chips" role="group" aria-labelledby="v312StyleLabel">' +
      '<button class="v312-style-chip" type="button" data-v22-style="light" aria-pressed="false">말랑 라이트</button>' +
      '<button class="v312-style-chip" type="button" data-v22-style="navy" aria-pressed="false">남색·금박</button>' +
      '</div>' +
      '<span class="v312-style-hint" id="v22OneLookStyleHint"></span>' +
      '</div>' +
      '<div class="v22-one-actions">' +
      '<button class="btn primary small" id="v22OneLookBtn" type="button">내 사주 한눈에 카드 만들기</button>' +
      '<button class="btn ghost small" id="v22OneLookShare" type="button" hidden>공유하기</button>' +
      '</div>' +
      '<p class="inline-error" id="v22OneLookError" role="alert"></p>' +
      '<div class="v22-one-preview" id="v22OneLookPreview" hidden>' +
      '<img id="v22OneLookImg" alt="내 사주 한눈에 공유 카드 미리보기" width="1080" height="1440">' +
      '<div class="row">' +
      '<button class="btn primary small" id="v22OneLookDownload" type="button">PNG 다운로드</button>' +
      '<button class="btn ghost small" id="v22OneLookClose" type="button">닫기</button>' +
      '</div>' +
      '<p class="note" id="v22OneLookNote"></p>' +
      '</div>';
  }

  function oneLookCardNode() {
    var card = document.getElementById('v22OneLookCard');
    if (card) return card;
    card = document.createElement('div');
    card.className = 'card v22-onelook';
    card.id = 'v22OneLookCard';
    card.setAttribute('data-v22', '1');
    /* 한 장씩 보기의 첫 장(한 줄 평)에서 함께 보인다 */
    card.setAttribute('data-pg-keep', 'briefCard');
    card.innerHTML = oneLookHTML();
    return card;
  }

  function syncStyleUI(card) {
    card = card || document.getElementById('v22OneLookCard');
    if (!card) return;
    card.setAttribute('data-v22-style', cardStyle);
    $$('.v312-style-chip', card).forEach(function (b) {
      var on = b.getAttribute('data-v22-style') === cardStyle;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    var nm = document.getElementById('v22OneLookStyleName');
    if (nm) nm.textContent = styleLabelOf(cardStyle);
    var hint = document.getElementById('v22OneLookStyleHint');
    if (hint) hint.textContent = styleHintOf(cardStyle);
  }

  function setStyle(style) {
    var next = normalizeCardStyle(style);
    var changed = next !== cardStyle;
    cardStyle = next;
    storeStyle(cardStyle);
    syncStyleUI();
    var prev = document.getElementById('v22OneLookPreview');
    /* 이미 미리보기를 띄운 상태라면 바꾼 스타일로 바로 다시 그린다 */
    if (changed && lastCard && prev && !prev.hidden) buildCard();
    return cardStyle;
  }

  /* v3.13: 「전체 데이터 삭제」 — 저장한 카드 스타일을 지우고 기본 말랑 라이트로 되돌린다 */
  function resetStyle() {
    cardStyle = 'light';
    try { if (global.localStorage) global.localStorage.removeItem(CARD_STYLE_KEY); } catch (e) { }
    syncStyleUI();
    return cardStyle;
  }

  function bindOneLook(card) {
    var btn = $('#v22OneLookBtn', card);
    if (!btn) return;
    btn.addEventListener('click', function () { buildCard(); });
    $$('.v312-style-chip', card).forEach(function (b) {
      b.addEventListener('click', function () { setStyle(b.getAttribute('data-v22-style')); });
    });
    syncStyleUI(card);
    var dl = $('#v22OneLookDownload', card);
    if (dl) dl.addEventListener('click', function () { downloadCard(); });
    var sh = $('#v22OneLookShare', card);
    if (sh) sh.addEventListener('click', function () { shareCard(); });
    var close = $('#v22OneLookClose', card);
    if (close) close.addEventListener('click', function () {
      var p = $('#v22OneLookPreview', card);
      if (p) p.hidden = true;
    });
  }

  function showOneLookError(card, msg) {
    var box = $('#v22OneLookError', card) || document.getElementById('v22OneLookError');
    if (!box) { toast(msg); return; }
    box.innerHTML = '<ul><li>' + esc(msg) + '</li></ul>';
    box.classList.add('show');
  }
  function clearOneLookError(card) {
    var box = $('#v22OneLookError', card) || document.getElementById('v22OneLookError');
    if (box) { box.innerHTML = ''; box.classList.remove('show'); }
  }

  function canShareFiles(file) {
    try {
      return !!(global.navigator && global.navigator.canShare && global.navigator.share &&
        typeof global.File !== 'undefined' && global.navigator.canShare({ files: [file] }));
    } catch (e) { return false; }
  }

  function buildCard() {
    var A = app();
    var V22Card = NH.SajuV22Card;
    if (!A || !V22Card || cardBusy) return Promise.resolve(null);
    var res = A.getLastResult ? A.getLastResult() : null;
    if (!res) return Promise.resolve(null);
    var an = A.getAnalysis ? A.getAnalysis() : null;
    var interp = A.getInterpretation ? A.getInterpretation() : null;
    var card = document.getElementById('v22OneLookCard');
    clearOneLookError(card);
    cardBusy = true;
    var btn = document.getElementById('v22OneLookBtn');
    var oldLabel = btn ? btn.textContent : '';
    if (btn) { btn.disabled = true; btn.textContent = '카드 그리는 중…'; }

    return V22Card.render(res, an, interp, { name: (res.input && res.input.name) || '', style: cardStyle }).then(function (out) {
      cardBusy = false;
      if (btn) { btn.disabled = false; btn.textContent = '내 사주 한눈에 다시 만들기'; }
      lastCard = {
        dataUrl: out.dataUrl,
        filename: V22Card.filename(res),
        width: out.width,
        height: out.height,
        style: out.data.style,
        data: out.data
      };
      var preview = document.getElementById('v22OneLookPreview');
      var img = document.getElementById('v22OneLookImg');
      var note = document.getElementById('v22OneLookNote');
      if (img) img.src = out.dataUrl;
      if (preview) preview.hidden = false;
      if (note) {
        note.textContent = '스타일 ' + styleLabelOf(out.data.style) + ' · PNG ' + out.width + '×' + out.height + ' · ' +
          (out.data.name ? out.data.name + ' 님 · ' : '') +
          '일간 ' + (out.data.day.hanja || '—') + ' ' + (out.data.day.ko || '') +
          ' · 원국 8글자 · 오행 분포 · 신강/신약 · 용신 · 성향 한 줄 포함';
      }
      /* 파일 공유를 지원하는 기기에서만 「공유하기」를 보여 준다 */
      var sh = document.getElementById('v22OneLookShare');
      if (sh) {
        var okShare = false;
        try {
          var f = new global.File([dataUrlToBlob(out.dataUrl)], lastCard.filename, { type: 'image/png' });
          okShare = canShareFiles(f);
        } catch (e) { okShare = false; }
        sh.hidden = !okShare;
      }
      toast('내 사주 한눈에 카드를 만들었습니다. PNG로 내려받을 수 있습니다.');
      return lastCard;
    }).catch(function (e) {
      cardBusy = false;
      if (btn) { btn.disabled = false; btn.textContent = oldLabel || '내 사주 한눈에 카드 만들기'; }
      showOneLookError(card, '카드를 만들지 못했습니다: ' + (e && e.message ? e.message : e));
      return null;
    });
  }

  function dataUrlToBlob(dataUrl) {
    var parts = String(dataUrl || '').split(',');
    var mime = (parts[0] || '').match(/data:([^;]+)/);
    var bin = atob(parts[1] || '');
    var len = bin.length;
    var arr = new Uint8Array(len);
    for (var i = 0; i < len; i++) arr[i] = bin.charCodeAt(i);
    return new global.Blob([arr], { type: mime ? mime[1] : 'image/png' });
  }

  function downloadCard() {
    if (!lastCard || !lastCard.dataUrl) return false;
    var EX = NH.SajuExport;
    if (EX && EX.downloadDataUrl) EX.downloadDataUrl(lastCard.dataUrl, lastCard.filename);
    else {
      var a = document.createElement('a');
      a.href = lastCard.dataUrl;
      a.download = lastCard.filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    }
    toast('내 사주 한눈에 카드 PNG를 내려받았습니다.');
    return true;
  }

  function shareCard() {
    if (!lastCard || !lastCard.dataUrl) return Promise.resolve(false);
    try {
      var file = new global.File([dataUrlToBlob(lastCard.dataUrl)], lastCard.filename, { type: 'image/png' });
      if (!global.navigator || !global.navigator.share) {
        toast('이 브라우저는 파일 공유를 지원하지 않아요. PNG 다운로드를 이용해 주세요.');
        return Promise.resolve(false);
      }
      return global.navigator.share({
        files: [file],
        title: '내 사주 한눈에',
        text: (lastCard.data.name ? lastCard.data.name + ' 님의 ' : '') + 'NOAH SAJU 내 사주 한눈에 카드'
      }).then(function () { return true; }).catch(function () { return false; });
    } catch (e) {
      toast('공유를 열지 못했습니다. PNG 다운로드를 이용해 주세요.');
      return Promise.resolve(false);
    }
  }

  /* ================================================================
   * 3. 화면에 붙이기
   * ================================================================ */
  function enhance(view) {
    view = view || document.getElementById('view-result');
    mountBar();
    watchViews();
    if (view) {
      var card = oneLookCardNode();
      var pgOpts = view.querySelector('#pgOpts');
      var anchor = pgOpts || view.querySelector('.card');
      if (anchor && anchor.parentNode === view) {
        if (card.previousElementSibling !== anchor) view.insertBefore(card, anchor.nextSibling);
      } else if (card.parentNode !== view) {
        view.insertBefore(card, view.firstChild);
      }
      /* 한 장씩 보기에서 첫 장이 아닌 장을 보던 중이면 지금은 숨긴다 */
      if (view.getAttribute('data-pg') === 'paged' &&
          view.getAttribute('data-pg-ch') && view.getAttribute('data-pg-ch') !== 'briefCard') {
        card.classList.add('pg-hide');
      }
      bindOneLook(card);
      view.setAttribute('data-v22', '1');
    }
    refreshProfiles();
    return VERSION;
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { mountBar(); watchViews(); refreshProfiles(); });
  } else {
    mountBar();
    watchViews();
    refreshProfiles();
  }

  NH.SajuV22 = {
    VERSION: VERSION,
    MAX_PROFILES: MAX_PROFILES,
    enhance: enhance,
    refreshProfiles: refreshProfiles,
    profiles: profiles,
    openProfile: openProfile,
    buildCard: buildCard,
    style: function () { return cardStyle; },
    setStyle: setStyle,
    resetStyle: resetStyle,
    styleStorageKey: CARD_STYLE_KEY,
    card: {
      last: function () { return lastCard; },
      build: buildCard,
      download: downloadCard,
      share: shareCard
    },
    _internal: { allRecords: allRecords, activeSignature: activeSignature, subOf: subOf, dataUrlToBlob: dataUrlToBlob }
  };
})(typeof window !== 'undefined' ? window : globalThis);
