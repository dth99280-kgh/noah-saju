/* NOAH SAJU — v1.8 가독성 모듈
 * ------------------------------------------------------------------
 *   NOAH.SajuV18
 *     focus   「핵심만 보기 / 14장 전체」 전환 — 보이는 장만 목차·점프에 연결
 *     body    해석 카드 본문을 「굵은 결론 한 줄 + 2문장씩 문단 + 아래 태그 칩」으로
 *     tone    긍정·강점 포인트는 민트, 주의·보완 포인트는 코랄 왼쪽 색선
 *
 * 새 계산을 하지 않는다. 이미 계산된 해석 문장을 나누고 옮겨 놓기만 하며,
 * 화면에 있던 문장은 버리지 않는다(옮긴 문장은 카드 아래 칩이나 접힌 근거에 남는다).
 * 원국·오행 비율·판정 값은 건드리지 않는다.
 */
(function (global) {
  'use strict';

  var NH = global.NOAH || (global.NOAH = {});
  var VERSION = '1.8.0';

  /* 핵심 5장 — 이 장들만 「핵심만 보기」에 남는다. */
  var CORE_TARGETS = ['briefCard', 'easyProfile', 'icat-personality', 'icat-strengths', 'tlDaeunCard'];
  var currentMode = 'full';   /* 첫 결과는 14장 전체(기존 동작 그대로) */

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function each(sel, root, fn) {
    Array.prototype.forEach.call((root || document).querySelectorAll(sel), fn);
  }
  function norm(s) {
    return String(s == null ? '' : s).replace(/\s+/g, ' ').trim();
  }

  /* ---------- 문장 나누기 (마침표·물음표·느낌표 뒤 띄어쓰기 기준) ---------- */
  function sentences(text) {
    var src = norm(text);
    var out = [], buf = '', i, ch;
    for (i = 0; i < src.length; i++) {
      ch = src.charAt(i);
      buf += ch;
      if (ch === '.' || ch === '?' || ch === '!') {
        /* 닫는 따옴표·괄호가 따라오면 문장부호 뒤로 붙인다. */
        while (i + 1 < src.length && /[)"'’”\]]/.test(src.charAt(i + 1))) { buf += src.charAt(++i); }
        var next = src.charAt(i + 1);
        if (next === '' || next === ' ') {
          if (buf.trim()) out.push(buf.trim());
          buf = '';
          if (next === ' ') i++;
        }
      }
    }
    if (buf.trim()) out.push(buf.trim());
    return out;
  }

  /* ---------- 본문 속 긴 괄호 설명 뽑아내기 ----------
   * 수치·%·명리 용어가 든 16자 이상 괄호만 옮긴다. 짧은 괄호(예: (辛))는 본문에 둔다. */
  var NOTE_RE = /[0-9%]|일간|십성|격국|용신|오행|천간|지지|신강|신약|중화|월령|절기/;
  function extractNotes(text) {
    var src = String(text == null ? '' : text);
    var out = '', notes = [], i = 0;
    while (i < src.length) {
      if (src.charAt(i) === '(') {
        var depth = 0, j = i, end = -1;
        for (; j < src.length; j++) {
          var c = src.charAt(j);
          if (c === '(') depth++;
          else if (c === ')') { depth--; if (depth === 0) { end = j; break; } }
        }
        if (end > 0) {
          var inner = src.slice(i + 1, end);
          if (inner.length >= 16 && NOTE_RE.test(inner)) {
            notes.push(norm(inner));
            i = end + 1;
            if (src.charAt(i) === ' ') i++;
            out += ' ';
            continue;
          }
        }
      }
      out += src.charAt(i++);
    }
    return { text: norm(out), notes: notes };
  }

  /* ---------- 긍정/주의 색선 분류 ---------- */
  var CAUTION_KEY = /(조심|약점|약한|주의|힘들|서운|마찰|엄격|실수|부족|걱정|무너|느려|어려|흔들|갈리|치우|눌리|새는|지칠|바빠|불리|스트레스|아쉬|걸리)/;
  var MINT_KEY = /(강점|강해|좋아|잘 맞|유리|탄탄|정교|균형|넉넉|편해|오래가|능력|단단|익혀|유연|센 기운|바탕)/;
  var CAUTION_WORD = /(조심|약점|약한|주의|힘들|서운|마찰|엄격|실수|부족|걱정|무너|느려|어려|흔들|치우|눌리|새는|지칠|바빠|불리|스트레스|아쉬)/g;
  var MINT_WORD = /(강해|좋아|잘 맞|유리|탄탄|정교|균형|넉넉|편해|오래가|능력|강점|단단|익혀|유연|편이)/g;

  function toneOf(key, text) {
    var k = String(key || '');
    if (/(조심|약한|약점|힘들|부족|주의)/.test(k)) return 'coral';
    if (/(강점|잘하는|바탕|센 기운|균형)/.test(k)) return 'mint';
    var corpus = String(text || '');
    var c = (corpus.match(CAUTION_WORD) || []).length;
    var m = (corpus.match(MINT_WORD) || []).length;
    return c > m ? 'coral' : 'mint';
  }

  /* ---------- 본문 → 결론 한 줄 + 문단 + 태그 ---------- */
  function bodyParts(text) {
    var ex = extractNotes(text);
    var sents = sentences(ex.text);
    var concl = '';
    var rest = sents;
    if (sents.length) {
      concl = sents[0];
      rest = sents.slice(1);
      if (rest.length >= 2 && concl.length < 46) { concl += ' ' + rest.shift(); }
    }
    var groups = [], i;
    for (i = 0; i < rest.length; i += 2) groups.push(rest.slice(i, i + 2).join(' '));
    return { concl: concl, groups: groups, notes: ex.notes };
  }

  function bodyHTML(text, tagHTML) {
    var p = bodyParts(text);
    var html = '';
    if (p.concl) html += '<span class="v18-concl">' + esc(p.concl) + '</span>';
    p.groups.forEach(function (g) { html += '<span class="v18-para">' + esc(g) + '</span>'; });
    var chips = p.notes.map(function (n) { return '<span class="v18-chip v18-chip-note">' + esc(n) + '</span>'; }).join('');
    if (chips || tagHTML) html += '<span class="v18-note">' + (tagHTML || '') + chips + '</span>';
    return html;
  }

  /* 항목 카드처럼 태그를 본문 밖(카드 하단)에 두어야 하는 곳 */
  function noteHTML(text, tagHTML) {
    var p = bodyParts(text);
    var chips = p.notes.map(function (n) { return '<span class="v18-chip v18-chip-note">' + esc(n) + '</span>'; }).join('');
    if (!chips && !tagHTML) return '';
    return '<div class="v18-note">' + (tagHTML || '') + chips + '</div>';
  }

  /* 브리핑 한 줄평 — 말투를 바꿀 때마다 다시 부른다(app.js). */
  function briefLine(el, text) {
    if (!el) return;
    var t = norm(text);
    if (!t) { el.textContent = ''; return; }
    el.setAttribute('data-v18-raw', t);
    var ex = extractNotes(t);
    var sents = sentences(ex.text);
    var concl = sents.length ? sents[0] : ex.text;
    var rest = sents.slice(1);
    var html = '<span class="v18-concl">' + esc(concl) + '</span>';
    var groups = [], i;
    for (i = 0; i < rest.length; i += 2) groups.push(rest.slice(i, i + 2).join(' '));
    groups.forEach(function (g) { html += '<span class="v18-para">' + esc(g) + '</span>'; });
    var chips = ex.notes.map(function (n) { return '<span class="v18-chip v18-chip-note">' + esc(n) + '</span>'; }).join('');
    if (chips) html += '<span class="v18-note">' + chips + '</span>';
    el.innerHTML = html;
  }

  /* ---------- 본문 카드 한 장 다듬기 ---------- */
  function bodyOf(el, removeSel) {
    var clone = el.cloneNode(true);
    (removeSel || []).forEach(function (sel) {
      each(sel, clone, function (n) { n.parentNode.removeChild(n); });
    });
    return norm(clone.textContent);
  }

  function decorate(el, bodyEl, text, key, tagHTML) {
    if (!bodyEl) return;
    if (!el.getAttribute('data-v18-raw')) el.setAttribute('data-v18-raw', norm(text));
    bodyEl.innerHTML = bodyHTML(text, '');
    var note = noteHTML(text, tagHTML);
    if (note) {
      var box = document.createRange().createContextualFragment(note);
      bodyEl.parentNode.insertBefore(box, bodyEl.nextSibling);
    }
    el.classList.remove('v18-mint', 'v18-coral');
    el.classList.add(toneOf(key, text) === 'coral' ? 'v18-coral' : 'v18-mint');
    el.setAttribute('data-v18-tone', toneOf(key, text));
  }

  function enhanceIntItem(item) {
    if (item.getAttribute('data-v18-done') === '1') return;
    var body = item.querySelector('.int-plain');
    if (!body) { item.setAttribute('data-v18-done', '1'); return; }
    var head = item.querySelector('.int-head h4');
    var key = head ? norm(head.textContent) : '';
    var tags = item.querySelector('.int-plain + .ev-tags');
    var tagHTML = tags ? tags.outerHTML : '';
    if (tags) tags.parentNode.removeChild(tags);
    /* .int-plain 안의 문장만 쓴다(태그·팁·접힌 근거는 형제라 빠진다). */
    var text = norm(body.textContent);
    decorate(item, body, text, key, tagHTML);
    item.setAttribute('data-v18-done', '1');
  }

  function enhanceEasyPoint(li) {
    if (li.getAttribute('data-v18-done') === '1') return;
    var b = li.querySelector('b');
    var key = b ? norm(b.textContent) : '';
    var tags = li.querySelector('.ev-tags');
    var tagHTML = tags ? tags.outerHTML : '';
    if (tags) tags.parentNode.removeChild(tags);
    var text = bodyOf(li, ['b', '.ev-tags']);
    li.innerHTML = (key ? '<span class="v18-k">' + esc(key) + '</span>' : '') + bodyHTML(text, tagHTML);
    li.setAttribute('data-v18-raw', text);
    var tone = toneOf(key, text);
    li.classList.add(tone === 'coral' ? 'v18-coral' : 'v18-mint');
    li.setAttribute('data-v18-tone', tone);
    li.setAttribute('data-v18-done', '1');
  }

  function enhanceEasyCard(card) {
    each('.easy-block', card, function (block) {
      var lead = block.querySelector('.easy-lead');
      if (lead && !lead.classList.contains('v18-concl')) lead.classList.add('v18-concl');
      each('.easy-points li', block, enhanceEasyPoint);
    });
    /* 성질 카드 안 강점/약점 상자도 같은 색 규칙으로 */
    each('.col-box.good', card, function (n) { n.classList.add('v18-mint'); });
    each('.col-box.bad', card, function (n) { n.classList.add('v18-coral'); });
  }

  function enhanceCategory(cat) {
    each('.int-item', cat, enhanceIntItem);
    each('.col-box.good', cat, function (n) { n.classList.add('v18-mint'); });
    each('.col-box.bad', cat, function (n) { n.classList.add('v18-coral'); });
  }

  /* ---------- 「핵심만 보기 / 14장 전체」 ---------- */
  function chapterCount(all) { return all.length; }

  function focusHTML(all) {
    var total = chapterCount(all);
    return '<div class="v18-focus" id="v18Focus">' +
      '<div class="v18-focus-pill" role="group" aria-label="보기 범위">' +
      '<button type="button" class="v18-focus-btn" data-mode="core" aria-pressed="false">핵심만 보기</button>' +
      '<button type="button" class="v18-focus-btn active" data-mode="full" aria-pressed="true">' + total + '장 전체</button>' +
      '</div>' +
      '<p class="v18-focus-note" id="v18FocusNote">한 줄 평 · 타고난 성질 · 기본 성향 · 장점과 약점 · 인생 흐름 — 핵심 5장만 골라 읽을 수 있어요.</p>' +
      '</div>';
  }

  function applyMode(mode) {
    var view = document.getElementById('view-result');
    if (!view) return;
    currentMode = mode === 'core' ? 'core' : 'full';
    var all = (NH.App && NH.App.getAllChapters) ? NH.App.getAllChapters() : [];
    var core = {};
    CORE_TARGETS.forEach(function (t) { core[t] = 1; });

    all.forEach(function (ch) {
      var node = document.getElementById(ch.target);
      if (!node) return;
      var off = currentMode === 'core' && !core[ch.target];
      node.setAttribute('data-v18-off', off ? '1' : '0');
      var prev = node.previousElementSibling;
      if (prev && prev.classList && prev.classList.contains('ch-head')) prev.setAttribute('data-v18-off', off ? '1' : '0');
    });

    /* 상세 해석 영역 탭도 같은 기준으로 */
    each('.icat-btn', view, function (b) {
      var off = currentMode === 'core' && !core['icat-' + b.getAttribute('data-cat')];
      b.setAttribute('data-v18-off', off ? '1' : '0');
    });

    /* 지금 보고 있던 영역이 가려지면 첫 핵심 영역으로 옮긴다. */
    var active = view.querySelector('.icat-panel.active');
    if (active && active.getAttribute('data-v18-off') === '1' && NH.App && NH.App.activateCategory) {
      NH.App.activateCategory('personality');
    }

    /* 목차·장 머리를 지금 보이는 장 기준으로 다시 만든다. */
    if (NH.App && NH.App.renderToc) NH.App.renderToc();

    each('.v18-focus-btn', view, function (b) {
      var on = b.getAttribute('data-mode') === currentMode;
      b.classList.toggle('active', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    var note = document.getElementById('v18FocusNote');
    if (note) {
      note.textContent = currentMode === 'core'
        ? '핵심 5장만 보는 중이에요. 「' + chapterCount(all) + '장 전체」를 누르면 모든 장이 다시 나옵니다.'
        : '지금은 ' + chapterCount(all) + '장 전체를 보는 중이에요. 「핵심만 보기」로 5장만 골라 읽을 수 있어요.';
    }
    var tocNote = document.querySelector('#tocCard .toc-notice');
    if (tocNote) {
      tocNote.textContent = currentMode === 'core'
        ? '지금은 핵심 5장만 목차에 있어요. 장을 누르면 그 자리로 이동합니다.'
        : '장을 누르면 그 자리로 이동합니다.';
    }
    view.setAttribute('data-v18-mode', currentMode);
    return currentMode;
  }

  function setMode(mode) { return applyMode(mode); }
  function mode() { return currentMode; }

  function bindFocus(view) {
    each('.v18-focus-btn', view, function (b) {
      b.addEventListener('click', function () { applyMode(b.getAttribute('data-mode')); });
    });
    /* 핵심만 보기에서 숨은 장으로 보내는 버튼은 먼저 전체 보기로 돌린다. */
    ['#nextChapterCard', '#basisJump'].forEach(function (sel) {
      var node = view.querySelector(sel);
      if (!node) return;
      node.addEventListener('click', function (ev) {
        if (currentMode !== 'core') return;
        var btn = ev.target && ev.target.closest ? ev.target.closest('.v14-next-btn, #basisJump') : null;
        if (btn) applyMode('full');
      }, true);
    });
  }

  /* ---------- 결과 화면에 적용 ---------- */
  function enhance(view, interp) {
    view = view || document.getElementById('view-result');
    if (!view) return null;

    /* 1) 전환 토글 — 목차 위 */
    var toc = document.getElementById('tocCard');
    var all = (NH.App && NH.App.getAllChapters) ? NH.App.getAllChapters() : [];
    var old = document.getElementById('v18Focus');
    if (old) old.parentNode.removeChild(old);
    if (toc && toc.parentNode) toc.parentNode.insertBefore(document.createRange().createContextualFragment(focusHTML(all)), toc);

    /* 2) 해석 카드 다듬기 */
    each('.brief-card .brief-line', view, function (el) { briefLine(el, el.textContent); });
    each('.easy-card', view, enhanceEasyCard);
    each('.icat-panel', view, enhanceCategory);

    /* 3) 보기 범위 적용 + 이벤트 */
    bindFocus(view);
    applyMode(currentMode);
    return currentMode;
  }

  NH.SajuV18 = {
    VERSION: VERSION,
    CORE_TARGETS: CORE_TARGETS.slice(),
    enhance: enhance,
    setMode: setMode,
    mode: mode,
    briefLine: briefLine,
    sentences: sentences,
    extractNotes: extractNotes,
    bodyHTML: bodyHTML,
    noteHTML: noteHTML,
    toneOf: toneOf
  };
})(typeof window !== 'undefined' ? window : globalThis);
