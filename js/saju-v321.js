/* NOAH SAJU — v3.21 오늘의 운세 본문 요일 보정 · 「하루씩 보기」 부합 배지
 * ------------------------------------------------------------------
 *   NOAH.SajuV321
 *     VERSION               3.21.0
 *     DO_ID                 'todayDo'      (오늘의 운세 화면 「하면 좋은 일 / 피하면 좋은 일 / 점검」 목록 상자)
 *     FIT_CLASS             'v321-fit'     (「하루씩 보기」 각 줄 머리의 내게 부합 배지)
 *     dateKeyOf(date)       '2026-12-22' · {year,month,day} · Date → 'YYYY-MM-DD'
 *     fixText(text, dateStr) V320.fixWeekday 를 그대로 불러 요일 접두만 보정(같은 요일이면 유지)
 *     fixQuotes(text, dateStr) 문장 속 인용 “…” 안의 요일 접두만 같은 규칙으로 보정(오늘 이야기 2문단)
 *     fixItems(items, dateStr) 목록 항목 배열을 보정 결과 배열로 바꾼다
 *     enhanceTodayBody(date, opts)
 *                           #todayBody 안의 #todayDo 목록(하면 좋은 일·피하면 좋은 일·점검)과
 *                           오늘 이야기(#v37TodayStory) 인용을 실제 선택 날짜의 요일 기준으로 보정한다.
 *                           · 표시 글자만 바꾸고 계산 결과(tl)·엔진 문장은 그대로 둔다
 *                           · 원문은 li 의 data-v321-raw 에 남긴다(재실행해도 같은 결과 — idempotent)
 *                           · opts.story 로 V37.enhanceToday 가 돌려준 이야기 객체를 받으면
 *                             읽어 주기 문장(st.text·paragraphs[].text/sentences)도 함께 보정한다
 *     enhanceFlow(box)      「7일 흐름 · 하루씩 보기」 7줄 머리에 data-v319-fit(dayFortune().fit.verdict)이
 *                           있을 때만 작은 부합 배지(span.v321-fit)를 붙인다(없으면 붙이지 않는다).
 *     readTodayDo(root)     #todayDo 목록·오늘 이야기의 보정 상태 읽기(검증용)
 *     readFlowFit(box)      7줄 부합 배지 읽기(검증용)
 *
 * 원칙
 *  · 계산 엔진(saju-timeline.js)·명리 규칙·점수·확률·등급·저장(localStorage)·백업 JSON 포맷을 건드리지 않는다.
 *  · 새 문장·새 해석을 만들지 않는다 — v3.20 fixWeekday 가 벗긴 요일 접두를 목록·이야기에도 똑같이 적용할 뿐이다.
 *  · 같은 날짜·같은 사주 → 언제나 같은 결과(결정적 · 무작위 없음).
 */

(function (global) {
  'use strict';

  var NH = global.NOAH || (global.NOAH = {});
  var VERSION = '3.21.0';
  var DO_ID = 'todayDo';
  var FIT_CLASS = 'v321-fit';
  var FIT_TONE = {
    '부합': 'favor', '부분 부합': 'favor',
    '혼재': 'mixed', '견제': 'mixed', '중립': 'neutral',
    '어긋남': 'against'
  };
  var WEEKDAY_LIST = ['일', '월', '화', '수', '목', '금', '토'];
  var QUOTE_RE = /“([^”]+)”/g;

  function pad2(n) { return (n < 10 ? '0' : '') + n; }

  function textOf(el) {
    return el ? String(el.textContent || '').replace(/\s+/g, ' ').trim() : '';
  }

  /* '2026-12-22' · {year,month,day} · Date → 'YYYY-MM-DD' (없으면 '') */
  function dateKeyOf(date) {
    if (date == null) return '';
    if (typeof date === 'string') {
      var m = date.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
      if (!m) return '';
      return m[1] + '-' + pad2(parseInt(m[2], 10)) + '-' + pad2(parseInt(m[3], 10));
    }
    if (typeof date === 'object') {
      if (date.year != null && date.month != null && date.day != null) {
        return String(date.year) + '-' + pad2(parseInt(date.month, 10)) + '-' + pad2(parseInt(date.day, 10));
      }
      if (typeof date.getFullYear === 'function' && !isNaN(date.getTime())) {
        return date.getFullYear() + '-' + pad2(date.getMonth() + 1) + '-' + pad2(date.getDate());
      }
    }
    return '';
  }

  /* 'YYYY-MM-DD' → '일'~'토' — v3.20 의 UTC 기준 요일 읽기를 그대로 쓴다 */
  function weekdayCharOfDate(dateStr) {
    var V320 = NH.SajuV320;
    if (V320 && typeof V320.weekdayCharOfDate === 'function') {
      var c = V320.weekdayCharOfDate(dateStr);
      if (c) return c;
    }
    var m = String(dateStr || '').match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
    if (!m) return '';
    var d = new Date(Date.UTC(parseInt(m[1], 10), parseInt(m[2], 10) - 1, parseInt(m[3], 10)));
    if (isNaN(d.getTime())) return '';
    return WEEKDAY_LIST[d.getUTCDay()] || '';
  }

  /* v3.20 fixWeekday 재사용 — 표시 글자만 보정한다(원문은 raw 에 남김) */
  function fixText(text, dateStr) {
    var raw = String(text == null ? '' : text).replace(/\s+/g, ' ').trim();
    if (!raw) return { raw: '', text: '', fixed: false, from: '', to: '' };
    var V320 = NH.SajuV320;
    if (!V320 || typeof V320.fixWeekday !== 'function') {
      return { raw: raw, text: raw, fixed: false, from: '', to: '' };
    }
    var fx = V320.fixWeekday(raw, dateStr, weekdayCharOfDate(dateStr));
    return { raw: raw, text: String(fx.text == null ? raw : fx.text), fixed: !!fx.fixed, from: fx.from || '', to: fx.to || '' };
  }

  /* 문장 속 인용 “…” 안의 요일 접두만 보정한다 — 인용 밖의 글자는 건드리지 않는다 */
  function fixQuotes(text, dateStr) {
    var src = String(text == null ? '' : text);
    var count = 0;
    var out = src.replace(QUOTE_RE, function (all, inner) {
      var fx = fixText(inner, dateStr);
      if (!fx.fixed) return all;
      count += 1;
      return '“' + fx.text + '”';
    });
    return { text: out, count: count };
  }

  function fixItems(items, dateStr) {
    var key = dateKeyOf(dateStr) || String(dateStr || '');
    return (items || []).map(function (x) {
      var fx = fixText(x, key);
      return { raw: fx.raw, text: fx.text, fixed: fx.fixed, removed: fx.fixed ? fx.from : '', actual: fx.to || '' };
    });
  }

  function kindOf(li) {
    var box = (li && li.closest) ? li.closest('.box') : null;
    if (!box || !box.classList) return '';
    if (box.classList.contains('good')) return 'do';
    if (box.classList.contains('bad')) return 'avoid';
    if (box.classList.contains('check')) return 'check';
    return '';
  }

  /* 보정이 필요한 li 안의 첫 글자 노드에서만 요일 접두를 벗긴다.
   * li 전체를 textContent 로 다시 쓰면 v3.7/V33.markExpertExtra 가 %·한자 토막에
   * 씌운 <data class="v32-hide-easy"> 를 지우므로(쉬운 말만 보기에서 %가 다시 보임)
   * 글자 노드만 건드리고 나머지 자식 노드는 그대로 둔다. */
  function stripLeadingInDom(li, dateStr) {
    if (!li || !li.ownerDocument) return false;
    var w = li.ownerDocument.createTreeWalker(li, 4 /* NodeFilter.SHOW_TEXT */, null);
    var node = w.nextNode();
    while (node && !String(node.nodeValue || '').trim()) node = w.nextNode();
    if (!node) return false;
    var v = String(node.nodeValue || '');
    var V320 = NH.SajuV320;
    if (V320 && typeof V320.fixWeekday === 'function') {
      var fx = V320.fixWeekday(v, dateStr, weekdayCharOfDate(dateStr));
      if (fx.fixed) { node.nodeValue = fx.text; return true; }
    }
    var m = v.match(/^(\s*)(일요일|월요일|화요일|수요일|목요일|금요일|토요일)(에는|에|부터|까지|만|쯤|도|은|는|이|가)?\s*/);
    if (!m) return false;
    var actual = weekdayCharOfDate(dateStr);
    var full = { '일': '일요일', '월': '월요일', '화': '화요일', '수': '수요일', '목': '목요일', '금': '금요일', '토': '토요일' }[actual] || '';
    if (m[2] === full) return false;
    var rest = v.slice(m[0].length);
    node.nodeValue = rest ? rest : (full || '');
    return true;
  }

  /* 오늘의 운세 화면 본문 — 「하면 좋은 일 / 피하면 좋은 일 / 점검」 목록 + 오늘 이야기 인용 */
  function enhanceTodayBody(date, opts) {
    if (typeof document === 'undefined') return null;
    var o = opts || {};
    var root = o.root || document.getElementById('todayBody');
    var key = dateKeyOf(date || o.date) || dateKeyOf(o.tl && o.tl.today && o.tl.today.day && o.tl.today.day.date) || '';
    if (!root || !key) return null;

    var container = root.querySelector('#' + DO_ID) || root.querySelector('.today-do');
    var total = 0, itemCount = 0;
    if (container) {
      var lis = container.querySelectorAll('li');
      Array.prototype.forEach.call(lis, function (li) {
        var raw = li.getAttribute('data-v321-raw');
        if (raw == null) raw = textOf(li);
        var fx = fixText(raw, key);
        if (fx.fixed) {
          if (li.getAttribute('data-v321-fixed') !== '1') stripLeadingInDom(li, key);
        } else if (li.getAttribute('data-v321-fixed') === '1') {
          /* 이전 실행에서 벗겼던 li 를 실제 같은 요일 날짜로 다시 볼 때 원문으로 되돌린다 */
          li.textContent = fx.raw;
          var V33 = NH.SajuV33;
          if (V33 && typeof V33.markExpertExtra === 'function') { try { V33.markExpertExtra(root); } catch (e) { } }
        }
        li.setAttribute('data-v321-raw', fx.raw);
        li.setAttribute('data-v321-fixed', fx.fixed ? '1' : '0');
        if (fx.fixed) li.setAttribute('data-v321-removed', fx.from);
        else li.removeAttribute('data-v321-removed');
        var kind = kindOf(li);
        if (kind) li.setAttribute('data-v321-kind', kind);
        if (fx.fixed) total += 1;
        itemCount += 1;
      });
      container.setAttribute('data-v321-date', key);
      container.setAttribute('data-v321-fixed-count', String(total));
      container.setAttribute('data-v321-item-count', String(itemCount));
    }

    /* 오늘 이야기(v3.7) 2문단이 「하면 좋은 일 / 피할 일」을 “…”로 인용한다 — 같은 규칙으로 보정.
     * opts.story 가 있으면 읽어 주기(toggleSpeak → st.text)까지 같은 글자가 되게 문장도 고친다. */
    var storyEl = root.querySelector('#v37TodayStory');
    var st = o.story || null;
    var storyFixed = 0;
    if (storyEl) {
      var domParas = storyEl.querySelectorAll('.v37-p');
      if (st && st.paragraphs && st.paragraphs.length) {
        st.paragraphs.forEach(function (p, i) {
          if (!p) return;
          if (p.sentences && p.sentences.length) {
            p.sentences = p.sentences.map(function (s) {
              var r = fixQuotes(s, key);
              storyFixed += r.count;
              return r.text;
            });
            p.text = p.sentences.join(' ');
          }
          if (typeof p.html === 'string') {
            var rh = fixQuotes(p.html, key);
            if (rh.count > 0) {
              p.html = rh.text;
              var el = domParas[i];
              if (el) el.innerHTML = p.html;
            }
          }
        });
        st.text = st.paragraphs.map(function (p) { return (p && p.text) || ''; }).join(' ').trim();
        var all = [];
        st.paragraphs.forEach(function (p) { ((p && p.sentences) || []).forEach(function (s) { all.push(s); }); });
        st.sentences = all;
      } else {
        Array.prototype.forEach.call(domParas, function (el) {
          var rh = fixQuotes(el.innerHTML, key);
          if (rh.count > 0) { el.innerHTML = rh.text; storyFixed += rh.count; }
        });
      }
    }

    root.setAttribute('data-v321-date', key);
    root.setAttribute('data-v321-fixed-count', String(total));
    root.setAttribute('data-v321-story-fixed', String(storyFixed));
    return { date: key, fixed: total, storyFixed: storyFixed, items: itemCount };
  }

  function cardOf(box) {
    if (!box) return null;
    if (box.id === 'todayWeekFlow' || (box.classList && box.classList.contains('v315-flow-card'))) return box;
    if (box.querySelector) return box.querySelector('#todayWeekFlow') || box.querySelector('.v315-flow-card');
    return null;
  }

  /* 「7일 흐름 · 하루씩 보기」 7줄 머리에 내게 부합 배지 — 엔진 fit 값이 있는 줄에만 붙인다 */
  function enhanceFlow(box) {
    if (typeof document === 'undefined') return 0;
    box = cardOf(box);
    if (!box) return 0;
    var rows = box.querySelectorAll('.v318-day-row');
    var hit = 0;
    Array.prototype.forEach.call(rows, function (row) {
      var head = row.querySelector('.v318-day-head') || row;
      var fit = String(row.getAttribute('data-v319-fit') || '').trim();
      var old = head.querySelector('.' + FIT_CLASS);
      if (!fit) {
        if (old && old.parentNode) old.parentNode.removeChild(old);
        row.removeAttribute('data-v321-fit');
        row.removeAttribute('data-v321-fit-tone');
        return;
      }
      var tone = FIT_TONE[fit] || 'neutral';
      var el = old;
      if (!el) {
        el = document.createElement('span');
        el.className = FIT_CLASS;
        head.appendChild(el);
      }
      el.setAttribute('data-v321-tone', tone);
      el.setAttribute('data-v321-fit', fit);
      el.textContent = fit;
      row.setAttribute('data-v321-fit', fit);
      row.setAttribute('data-v321-fit-tone', tone);
      hit += 1;
    });
    return hit;
  }

  function readTodayDo(root) {
    if (typeof document === 'undefined') return null;
    root = root || document.getElementById('todayBody');
    if (!root) return null;
    var container = root.querySelector('#' + DO_ID) || root.querySelector('.today-do');
    if (!container) return null;
    var items = Array.prototype.map.call(container.querySelectorAll('li'), function (li) {
      return {
        kind: li.getAttribute('data-v321-kind') || '',
        raw: li.getAttribute('data-v321-raw') || '',
        text: textOf(li),
        fixed: li.getAttribute('data-v321-fixed') === '1',
        removed: li.getAttribute('data-v321-removed') || ''
      };
    });
    var storyEl = root.querySelector('#v37TodayStory');
    var storyText = storyEl ? Array.prototype.map.call(storyEl.querySelectorAll('.v37-p'), textOf).join(' ') : '';
    return {
      date: container.getAttribute('data-v321-date') || '',
      fixedCount: parseInt(container.getAttribute('data-v321-fixed-count') || '0', 10) || 0,
      itemCount: items.length,
      items: items,
      storyText: storyText,
      storyFixed: parseInt(root.getAttribute('data-v321-story-fixed') || '0', 10) || 0,
      bodyText: textOf(root)
    };
  }

  function readFlowFit(box) {
    box = cardOf(box);
    if (!box) return [];
    return Array.prototype.map.call(box.querySelectorAll('.v318-day-row'), function (row) {
      var el = row.querySelector('.' + FIT_CLASS);
      return {
        date: row.getAttribute('data-v320-date') || row.getAttribute('data-v318-date') || '',
        fit: row.getAttribute('data-v319-fit') || '',
        shown: el ? textOf(el) : '',
        tone: el ? (el.getAttribute('data-v321-tone') || '') : '',
        has: !!el
      };
    });
  }

  NH.SajuV321 = {
    VERSION: VERSION,
    DO_ID: DO_ID,
    FIT_CLASS: FIT_CLASS,
    FIT_TONE: FIT_TONE,
    dateKeyOf: dateKeyOf,
    weekdayCharOfDate: weekdayCharOfDate,
    fixText: fixText,
    fixQuotes: fixQuotes,
    fixItems: fixItems,
    enhanceTodayBody: enhanceTodayBody,
    enhanceFlow: enhanceFlow,
    readTodayDo: readTodayDo,
    readFlowFit: readFlowFit
  };
})(typeof window !== 'undefined' ? window : globalThis);
