/* NOAH SAJU — v3.30 표 머리글·원국 구조 표 용어 밑줄 탭 · 사전 97개 (표시층)
 * ------------------------------------------------------------------
 *   NOAH.SajuV330
 *     VERSION          3.30.0
 *     NEW_TERMS        사주 기둥 이름 3개(년주·월주·일주) — 사전 94 → 97 (구조 48 → 51)
 *                      (v3.5 가 넣은 `시주`는 이미 사전에 있어 그대로 두고 네 기둥 이름을 맞춘다)
 *     apply()          표시층 정리를 지금 화면에 한 번에 적용한다(반복 호출해도 중복 없음).
 *     decoratePillarHeads() 사주팔자 카드 기둥 머리글(`.pillar-col .pos` — 시주·일주·월주·년주)에
 *                      v3.28 밑줄 탭(button.v328-tblterm)을 붙인다. 한자·글자 모양은 그대로,
 *                      누르면 기존 용어 풀이 시트(V32.openTerm)가 열린다.
 *     decorateWonTables() 「원국 구조」 탭의 표(`#panel-won table.data`) 머리글(th)과 본문 칸(td)에서
 *                      사전 낱말(십이운성·십이신살·천간·지지·오행·십성·지장간·십성 이름·기둥 이름 등)을
 *                      같은 밑줄 탭으로 감싼다. v3.3 낱말 규칙은 글자 노드가 용어 하나로 끝나면(`$`)
 *                      놓쳐서 표 머리글·표 칸이 빠져 있던 자리.
 *     syncEasy()       「쉬운 말만 보기」 켜짐/꺼짐 때 다시 적용.
 *     onViewChange()   화면을 옮기면 다시 적용(동적 렌더는 MutationObserver 가 따라간다).
 *
 * 원칙
 *  · 계산 엔진·점수·명리 규칙·원문 데이터·기존 문장은 건드리지 않는다 — 표시층(DOM)과 용어 사전만 바꾼다.
 *  · 누르면 기존 용어 풀이 시트(V32.openTerm)가 열린다 — v3.28 클릭 위임(button.v328-tblterm)을 그대로 쓴다.
 *  · 이미 감싼 곳(button · .v32-term · .v328-tblterm · .v329-tap · .v32-hide-easy · .v32-sheet · .rel 배지)은
 *    다시 건드리지 않는다.
 *  · 한 글자 용어(목·화·토·금·수, 합·충·형·파·해)는 일반 낱말 규칙에서 제외한다(오탐 0) —
 *    십이운성 한 글자 이름은 v3.29 가 칸 안에서만 따로 감싼다.
 */
(function (global) {
  'use strict';

  var NH = global.NOAH || (global.NOAH = {});
  var VERSION = '3.30.0';

  /* ---------- 1) 사주 기둥 이름 3개 — 사전 94 → 97 ---------- */
  var NEW_TERMS = [
    { key: '년주', ko: '년주', hanja: '年柱', cat: '구조',
      one: '태어난 해의 천간·지지 두 글자를 묶어 부르는 기둥이에요.',
      life: '집으로 치면 대문과 마당 같아요 — 어릴 적 환경과 집안 분위기, 첫인상을 보는 자리예요.',
      ctx: function (f) {
        if (f && f.yearPillar) return '이 사주 년주는 ' + f.yearPillar + '이고, 태어난 해의 기운으로 어린 시절 환경과 집안 분위기를 봐요.';
        return '년주는 태어난 해의 천간·지지 두 글자로, 어린 시절 환경과 집안 분위기를 보는 자리예요.';
      } },
    { key: '월주', ko: '월주', hanja: '月柱', cat: '구조',
      one: '태어난 달의 천간·지지 두 글자를 묶어 부르는 기둥이에요.',
      life: '부모·형제와 함께 쓰는 거실 같은 자리예요 — 자라는 환경과 사회 초년의 결을 봐요.',
      ctx: function (f) {
        if (f && f.monthPillar) return '이 사주 월주는 ' + f.monthPillar + '이고, 태어난 달의 기운으로 부모·형제 환경과 사회 초년의 결을 봐요.';
        return '월주는 태어난 달의 천간·지지 두 글자로, 부모·형제 환경과 사회 초년의 결을 보는 자리예요.';
      } },
    { key: '일주', ko: '일주', hanja: '日柱', cat: '구조',
      one: '태어난 날의 천간·지지 두 글자를 묶어 부르는 기둥이에요.',
      life: '내가 앉는 의자 같은 자리예요 — 나 자신과 배우자 자리를 함께 봐요.',
      ctx: function (f) {
        if (f && f.dayPillar) return '이 사주 일주는 ' + f.dayPillar + '이고, 태어난 날의 두 글자로 나 자신과 배우자 자리를 봐요.';
        return '일주는 태어난 날의 천간·지지 두 글자로, 나 자신과 배우자 자리를 보는 자리예요.';
      } }
  ];
  if (NH.SajuV32 && typeof NH.SajuV32.addTerms === 'function') {
    try { NH.SajuV32.addTerms(NEW_TERMS); } catch (e) { }
  }

  /* ---------- 공통 ---------- */
  var PILLAR_KEYS = ['시주', '일주', '월주', '년주'];
  var SKIP = 'button, .v32-term, .v328-tblterm, .v329-tap, .v330-tap, .v32-hide-easy, .v32-sheet, .rel, script, style, noscript, textarea, option, input, select';
  var PART_RE = '(?:부터|까지|처럼|보다|이나|라도|이란|이라는|이다|이에요|입니다|이고|이며|이면|이라서|이지만|이므로|이라고|이라도|이어서|인지|인가요|인데요|인데|이면서|으로|을|를|이|가|은|는|에|의|도|로|와|과|만|요|쯤|씩|쪽|편|격|제|성|화|문|표|별|간|상|내|측|생|차)';

  function closest(p, sel) { return (p && p.closest) ? p.closest(sel) : null; }

  function makeBtn(key, label, where) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'v328-tblterm v330-tap';
    b.setAttribute('data-term', key);
    b.setAttribute('data-v330', where);
    b.setAttribute('aria-label', key + ' 풀이 보기');
    b.textContent = label || key;
    return b;
  }

  /* ---------- 2) 사주팔자 기둥 머리글 (.pillar-col .pos) ---------- */
  function decoratePillarHeads() {
    if (typeof document === 'undefined') return 0;
    var n = 0;
    var hosts = document.querySelectorAll('#pillarCard .pillar-board .pillar-col .pos');
    Array.prototype.forEach.call(hosts, function (el) {
      if (el.querySelector('button')) return;
      var t = String(el.textContent || '').trim();
      if (PILLAR_KEYS.indexOf(t) < 0) return;
      if (!(NH.SajuV32 && typeof NH.SajuV32.term === 'function' && NH.SajuV32.term(t))) return;
      el.textContent = '';
      el.appendChild(makeBtn(t, t, 'pillar'));
      n++;
    });
    return n;
  }

  /* ---------- 3) 원국 구조 표 머리글·칸 — 사전 97개 낱말 밑줄 탭 ---------- */
  var termRe = null, termKeyMap = null;
  function escapeRe(s) { return String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
  function buildTermRe() {
    if (termRe) return;
    var V32 = NH.SajuV32;
    var terms = (V32 && V32.TERMS) ? V32.TERMS : [];
    var keys = [], seen = {};
    terms.forEach(function (t) {
      if (!t || !t.key || t.key.length < 2) return;
      if (!/^[가-힣]+$/.test(t.key)) return;
      if (seen[t.key]) return;
      seen[t.key] = 1; keys.push(t.key);
    });
    keys.sort(function (a, b) { return b.length - a.length; });
    termKeyMap = {};
    keys.forEach(function (k) { termKeyMap[k] = k; });
    termRe = new RegExp('(?<![가-힣0-9A-Za-z])(' + keys.map(escapeRe).join('|') + ')(?=(?:[^가-힣]|' + PART_RE + '|$))', 'g');
  }

  function wrapTermTextNode(node) {
    var text = node.nodeValue || '';
    if (!text || text.length < 2) return 0;
    buildTermRe();
    termRe.lastIndex = 0;
    var m, last = 0, frag = null;
    while ((m = termRe.exec(text))) {
      var key = termKeyMap[m[1]];
      if (!key) continue;
      if (!frag) frag = [];
      if (m.index > last) frag.push(document.createTextNode(text.slice(last, m.index)));
      frag.push(makeBtn(key, m[1], 'won'));
      last = m.index + m[1].length;
    }
    if (!frag) return 0;
    if (last < text.length) frag.push(document.createTextNode(text.slice(last)));
    var parent = node.parentNode;
    if (!parent) return 0;
    var ref = node.nextSibling;
    parent.removeChild(node);
    frag.forEach(function (x) { parent.insertBefore(x, ref); });
    return 1;
  }

  function decorateWonTables() {
    if (typeof document === 'undefined') return 0;
    var n = 0;
    var hosts = document.querySelectorAll('#panel-won table.data thead th, #panel-won table.data tbody td');
    Array.prototype.forEach.call(hosts, function (h) {
      var walker = document.createTreeWalker(h, NodeFilter.SHOW_TEXT, null);
      var nodes = [], t;
      while ((t = walker.nextNode())) {
        if (!t.nodeValue || !t.nodeValue.trim()) continue;
        var p = t.parentElement;
        if (!p || closest(p, SKIP)) continue;
        nodes.push(t);
      }
      nodes.forEach(function (x) { try { n += wrapTermTextNode(x); } catch (e) { } });
    });
    return n;
  }

  function apply() {
    var n = decoratePillarHeads();
    n += decorateWonTables();
    return n;
  }

  /* ---------- 동적 렌더 따라가기 ---------- */
  var timer = null, observed = false;

  function schedule() {
    if (timer) return;
    timer = global.setTimeout(function () {
      timer = null;
      try { apply(); } catch (e) { /* 표시층 — 실패해도 앱은 계속 */ }
    }, 60);
  }

  function observe() {
    if (observed || typeof document === 'undefined' || !document.body || !global.MutationObserver) return;
    observed = true;
    var mo = new global.MutationObserver(function (muts) {
      for (var i = 0; i < muts.length; i++) {
        if (muts[i].addedNodes && muts[i].addedNodes.length) { schedule(); return; }
      }
    });
    try { mo.observe(document.body, { childList: true, subtree: true }); } catch (e) { observed = false; }
  }

  function syncEasy() {
    if (typeof document === 'undefined' || !document.body) return 0;
    observe();
    return apply();
  }

  function onViewChange() {
    if (typeof document === 'undefined' || !document.body) return 0;
    observe();
    var n = apply();
    schedule();
    return n;
  }

  function init() {
    if (typeof document === 'undefined' || !document.body) return;
    observe();
    try { apply(); } catch (e) { }
  }

  NH.SajuV330 = {
    VERSION: VERSION,
    NEW_TERMS: NEW_TERMS,
    decoratePillarHeads: decoratePillarHeads,
    decorateWonTables: decorateWonTables,
    apply: apply,
    syncEasy: syncEasy,
    onViewChange: onViewChange
  };

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
  }
})(typeof window !== 'undefined' ? window : globalThis);
