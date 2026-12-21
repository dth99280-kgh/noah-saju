/* NOAH SAJU — v3.15 「7일 흐름」 이야기형 풀이
 * ------------------------------------------------------------------
 *   NOAH.SajuV315
 *     VERSION                 3.15.0
 *     summarize(model)        v3.13/v3.14 7일 스트립 모델(model.days)의 기운 상태
 *                             (부딪힘·묶임·답답·무난)만 세어 정리한 값 묶음.
 *                             상태별 날 수 · 가장 많은 상태(동률은 무거운 쪽 먼저) ·
 *                             가장 무거운 상태(부딪힘→답답→묶임→무난) · 가장 가벼운 상태
 *                             (무난→묶임→답답→부딪힘) · 가장 조심할 날 · 가장 가벼운 날 ·
 *                             지금 보고 있는 날(가운데 칸).
 *     buildWeekFlow(model)    7일 흐름 이야기 3문단.
 *                             ① 이번 7일의 결 (상태별 날 수·가장 많은 상태)
 *                             ② 가장 조심할 날 + 그 상태의 한 줄 조언, 가장 가벼운 날
 *                             ③ 이번 주 조언(가장 많은 상태 × 가장 무거운 상태) + 보고 있는 날
 *                             같은 model 이면 언제나 같은 문장(결정적, 새 점수·새 규칙 없음).
 *     flowHTML(flow)          읽는 카드 HTML — 터치 요소 없음. 제목 「7일 흐름」·범위·상태별 날 수 칩·3문단.
 *
 * 원칙
 *  · 기존 SajuTimeline.sevenDays 관계를 v3.13 tagOf 가 4상태(부딪힘·묶임·답답·무난)로 옮긴
 *    값만 쓴다. 점수·확률·새 명리 규칙을 만들지 않고, 없는 사실을 지어내지 않는다.
 *  · 같은 상태가 여러 날이면 「가장 조심할 날 · 가장 가벼운 날」은 그중 가장 빠른 날을 고른다.
 *  · 날짜 표기는 스트립과 같은 '12.22 (화)' 모양(model.days[].label)을 그대로 쓴다.
 */
(function (global) {
  'use strict';

  var NH = global.NOAH || (global.NOAH = {});
  var VERSION = '3.15.0';

  /* 기운 상태 4가지 — 무거운 순: 부딪힘 → 답답 → 묶임 → 무난 (v3.13 SajuV313.tagOf 의 tone·tag 그대로) */
  var STATES = [
    { key: 'chung', tone: 'chung', tag: '부딪힘', day: '부딪히는 날', weight: 4 },
    { key: 'hyeong', tone: 'hyeong', tag: '답답', day: '답답한 날', weight: 3 },
    { key: 'hap', tone: 'hap', tag: '묶임', day: '묶이는 날', weight: 2 },
    { key: 'neutral', tone: 'neutral', tag: '무난', day: '무난한 날', weight: 1 }
  ];

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function stateByKey(key) {
    for (var i = 0; i < STATES.length; i++) { if (STATES[i].key === key) return STATES[i]; }
    return STATES[3];
  }

  function stateByTone(tone) {
    for (var i = 0; i < STATES.length; i++) { if (STATES[i].tone === tone) return STATES[i]; }
    return STATES[3];
  }

  function joinLabels(list) {
    return list.map(function (d) { return d.label; }).join(' · ');
  }

  /* 7일 스트립 모델에서 상태별 날 수·가장 조심할 날·가장 가벼운 날을 센다 */
  function summarize(model) {
    if (!model || !model.days || !model.days.length) return null;
    var days = model.days;
    var counts = { chung: 0, hyeong: 0, hap: 0, neutral: 0 };
    var byKey = { chung: [], hyeong: [], hap: [], neutral: [] };
    var items = [];
    var centerDay = null;
    days.forEach(function (d, i) {
      var st = stateByTone(d.tone);
      counts[st.key] += 1;
      var item = {
        index: i,
        date: d.date || '',
        label: d.label || d.mmdd || '',
        tag: st.tag,
        day: st.day,
        tone: st.tone,
        key: st.key,
        weekday: d.weekday || '',
        isToday: !!d.isToday,
        isCenter: !!d.isCenter
      };
      items.push(item);
      byKey[st.key].push(item);
    });
    items.forEach(function (it) {
      if (!centerDay && it.isCenter) centerDay = it;
    });
    if (!centerDay) centerDay = items[Math.floor(items.length / 2)] || null;

    var total = items.length;
    var present = STATES.filter(function (s) { return counts[s.key] > 0; });
    /* 상태별 날 수 표시 순서 — 많은 날 먼저, 같으면 무거운 상태 먼저 */
    var ordered = present.slice().sort(function (a, b) {
      return (counts[b.key] - counts[a.key]) || (b.weight - a.weight);
    });
    var maxCount = 0;
    present.forEach(function (s) { if (counts[s.key] > maxCount) maxCount = counts[s.key]; });
    var leaders = STATES.filter(function (s) { return maxCount > 0 && counts[s.key] === maxCount; });
    var heaviest = present[0];                    /* 무거운 순 목록의 첫 상태 */
    var lightest = present[present.length - 1];   /* 무거운 순 목록의 마지막 상태 */
    var heaviestDays = byKey[heaviest.key];
    var lightestDays = byKey[lightest.key];

    return {
      total: total,
      first: items[0],
      last: items[items.length - 1],
      items: items,
      centerDay: centerDay,
      counts: counts,
      present: present,
      ordered: ordered,
      maxCount: maxCount,
      leaders: leaders,
      dominant: leaders.length ? leaders[0] : heaviest, /* 동률이면 무거운 쪽을 대표로 */
      heaviest: heaviest,
      lightest: lightest,
      heaviestDays: heaviestDays,
      lightestDays: lightestDays,
      heaviestDay: heaviestDays[0],
      lightestDay: lightestDays[0],
      allSame: present.length === 1
    };
  }

  /* 가장 많은 상태 하나 — 1문단 */
  function dominantLine(domKey, n) {
    if (domKey === 'chung') return '부딪힘이 가장 많은 한 주예요 — 그날 기운이 내 사주와 맞부딪히는 날이 ' + n + '일이에요. 약속 시간이나 조건이 한 번씩 바뀌기 쉬워요.';
    if (domKey === 'hyeong') return '답답이 가장 많은 한 주예요 — 그날 기운이 내 사주와 걸리는 날이 ' + n + '일이에요. 말이나 서류에서 막히는 지점이 생기기 쉬워요.';
    if (domKey === 'hap') return '묶임이 가장 많은 한 주예요 — 그날 기운이 내 사주와 합으로 얽히는 날이 ' + n + '일이에요. 사람과 일이 자꾸 엮이기 쉬워요.';
    return '무난이 가장 많은 한 주예요 — 그날 기운이 내 사주와 특별히 얽히지 않는 날이 ' + n + '일이에요. 부담이 적어 하던 일을 이어 가기 좋아요.';
  }

  /* 상태가 여럿 나란히 가장 많을 때 — 1문단 */
  function tieLine(leaders, maxCount) {
    var names = leaders.map(function (s) { return s.tag; });
    var joined = names.length === 2 ? (names[0] + '과 ' + names[1]) : names.join('·');
    var note;
    if (leaders.some(function (s) { return s.key === 'chung'; })) note = '부딪히는 날은 약속 시간과 조건을 한 번 더 확인해 보세요.';
    else if (leaders.some(function (s) { return s.key === 'hyeong'; })) note = '걸리는 날은 말이나 서류를 한 번 더 읽어 보세요.';
    else if (leaders.some(function (s) { return s.key === 'hap'; })) note = '엮이는 날은 일정을 하루에 하나씩만 잡아 보세요.';
    else note = '부담이 고른 만큼 하던 일을 차분히 이어 가기 좋아요.';
    return joined + '이 ' + maxCount + '일씩 나란히 많은 한 주예요. ' + note;
  }

  /* 7일 내내 같은 상태일 때 — 1문단 */
  function allSameLine(key) {
    if (key === 'chung') return '부딪힘이 이어지는 한 주예요. 그날 기운이 내 사주와 맞부딪히는 날이 계속되니 일정마다 여유를 두는 게 좋아요.';
    if (key === 'hyeong') return '답답이 이어지는 한 주예요. 그날 기운이 내 사주와 걸리는 날이 계속되니 말이나 서류에서 막히는 지점이 생기기 쉬워요.';
    if (key === 'hap') return '묶임이 이어지는 한 주예요. 그날 기운이 내 사주와 합으로 얽히는 날이 계속되니 사람과 일이 꼬리에 꼬리를 물 듯 엮이기 쉬워요.';
    return '무난하게 흘러가는 한 주예요. 부딪힘이나 얽힘 없이 담백하니 특별히 무겁게 조심할 날은 없어요.';
  }

  var HEAVY_TIP = {
    chung: '약속 시간이나 조건이 바뀌기 쉬우니 여유를 두고 움직여 보세요.',
    hyeong: '말이나 서류에서 걸리는 지점이 있으니 한 번 더 확인해 보세요.',
    hap: '일정이 겹치기 쉬우니 미리 조건을 한 줄 적어 두면 든든해요.',
    neutral: ''
  };

  /* 가장 조심할 날 — 2문단 앞 */
  function heaviestLine(s) {
    var st = s.heaviest;
    var ds = s.heaviestDays;
    if (s.allSame) {
      if (st.key === 'neutral') return '어느 날을 골라도 고르게 무난해요. 첫날 ' + s.first.label + '부터 가볍게 시작해 보세요.';
      if (st.key === 'chung') return '7일 모두 부딪히는 날이라 하루만 조심하면 되는 건 아니에요. 첫날 ' + s.first.label + '부터 약속 시간과 조건을 한 번 더 확인해 보세요.';
      if (st.key === 'hap') return '7일 모두 묶이는 날이라 하루만 따로 조심할 날은 없어요. 첫날 ' + s.first.label + '부터 일정이 겹치지 않았는지 살펴보세요.';
      return '7일 모두 답답한 날이라 하루만 따로 조심할 날은 없어요. 첫날 ' + s.first.label + '부터 말이나 서류를 한 번 더 읽어 보세요.';
    }
    var head;
    if (ds.length === 1) head = '가장 조심할 날은 ' + ds[0].label + ', ' + st.day + '이에요.';
    else if (ds.length <= 3) head = '조심할 날은 ' + joinLabels(ds) + ', ' + st.day + '이에요.';
    else head = '조심할 날은 ' + joinLabels(ds.slice(0, 3)) + ' 등 ' + st.day + '이에요.';
    return head + ' ' + HEAVY_TIP[st.key];
  }

  /* 가장 가벼운 날 — 2문단 뒤 */
  function lightestLine(s) {
    var st = s.lightest;
    if (s.allSame) return '';
    var tail;
    if (st.key === 'neutral') tail = '가벼운 약속이나 정리를 이날에 두면 편해요.';
    else if (st.key === 'hap') tail = '무난한 날이 없으니 가벼운 일 하나만 두고 겹치는 약속은 줄여 보세요.';
    else tail = '무난한 날이 없으니 서류 확인처럼 꼼꼼한 일을 이날에 두면 좋아요.';
    return '가장 가벼운 날은 ' + s.lightestDay.label + ', ' + st.day + '이에요. ' + tail;
  }

  /* 이번 주 조언 — 가장 많은 상태 × 가장 무거운 상태. 같은 조합 안에서 두 가지 문장을 돌려 쓴다 */
  var ADVICE = {
    'chung|chung': [
      '이번 주는 새 약속을 늘리기보다 이미 잡아 둔 일을 여유 있게 처리하는 쪽이 편해요.',
      '부딪히는 날이 많은 주일수록 일정 사이에 빈칸을 두세요. 서두르지 않으면 훨씬 수월해요.'
    ],
    'hyeong|chung': [
      '확인할 일이 많은 주예요. 서류나 일정은 전날 미리 점검하고, 부딪히는 날은 한 박자 쉬어 가세요.',
      '걸리는 일이 겹치는 주이니 애매한 말은 짧게 글로 남기고, 급한 결정은 하루 뒤에 해도 늦지 않아요.'
    ],
    'hyeong|hyeong': [
      '머리로 정리할 일이 많은 주예요. 애매한 말은 짧게 글로 남겨 두면 답답함이 줄어요.',
      '답답한 날에는 혼자 끙끙대기보다 한 번 더 물어보세요. 확인 하나가 막힌 곳을 열어 줘요.'
    ],
    'hap|chung': [
      '약속이 몰리다 한 번 어긋나기 쉬운 주예요. 일정은 하루에 하나씩만 잡아 보세요.',
      '엮이는 일이 많은 주일수록 시간 약속은 넉넉하게 잡으세요. 한 가지씩만 해도 충분해요.'
    ],
    'hap|hyeong': [
      '사람 사이 일이 엮이며 확인할 것도 늘어나는 주예요. 약속은 조건까지 한 줄 적어 두면 좋아요.',
      '연락이 오가는 일이 많은 주예요. 말로만 정한 건 짧게라도 메모해 두면 나중이 편해요.'
    ],
    'hap|hap': [
      '사람과 일이 잘 엮이는 주예요. 미뤄 둔 연락이나 약속을 정리하기에 좋아요.',
      '약속이 겹치는 날은 하나를 다음 주로 미뤄도 괜찮아요. 조건을 한 줄 적어 두면 든든해요.'
    ],
    'neutral|chung': [
      '대체로 담백한 주예요. 부딪히는 날만 약속 시간을 여유 있게 잡으면 나머지는 편하게 흘러가요.',
      '무난한 날이 많은 주예요. 중요한 일은 무난한 날에 두고, 부딪히는 날은 가볍게 보내세요.'
    ],
    'neutral|hyeong': [
      '대체로 무난한 주예요. 걸리는 일이 있는 날만 서류를 한 번 더 확인하면 편안해요.',
      '무난한 날이 많은 주예요. 답답한 날에는 확인할 일을 몰아 두지 말고 여유를 조금 남겨 두세요.'
    ],
    'neutral|hap': [
      '대체로 편안한 주예요. 엮이는 날은 약속을 하루에 하나로 줄이면 든든해요.',
      '무난한 날이 많은 주예요. 묶이는 날에는 겹치는 약속만 정리해도 한 주가 가벼워져요.'
    ],
    'neutral|neutral': [
      '이번 주는 새 일을 크게 벌이기보다 하던 일을 차분히 마무리하기 좋아요.',
      '특별히 조심할 날이 없으니 미뤄 둔 정리나 가벼운 약속을 골고루 해 보세요.'
    ]
  };

  /* 지금 보고 있는 날(가운데 칸) 한 줄 — 3문단 뒤 */
  function centerLine(s) {
    var c = s.centerDay;
    if (!c) return '';
    var lead = c.isToday
      ? ('오늘은 ' + c.label + ', ' + c.day + '이에요')
      : ('지금 보고 있는 날은 ' + c.label + ', ' + c.day + '이에요');
    var tail;
    if (c.key === 'chung') tail = '약속 시간과 조건을 한 번 더 확인해 보세요.';
    else if (c.key === 'hyeong') tail = '말이나 서류는 한 번 더 읽고 넘기세요.';
    else if (c.key === 'hap') tail = '겹치는 약속이 없는지 한 줄만 메모해 두세요.';
    else tail = '부담 없이 하던 일을 이어 가 보세요.';
    return lead + ' — ' + tail;
  }

  /* 7일 스트립 모델 → 3문단 이야기 */
  function buildWeekFlow(model) {
    var s = summarize(model);
    if (!s) return null;
    var firstLabel = s.first.label;
    var lastLabel = s.last.label;
    var rangeLabel = firstLabel + ' ~ ' + lastLabel;
    var head = firstLabel + '부터 ' + lastLabel + '까지 ' + s.total + '일';

    var p1;
    if (s.allSame) {
      p1 = head + ' 내내 ' + allSameLine(s.heaviest.key);
    } else if (s.leaders.length > 1) {
      p1 = head + '은 ' + tieLine(s.leaders, s.maxCount);
    } else {
      p1 = head + '은 ' + dominantLine(s.dominant.key, s.counts[s.dominant.key]);
    }

    var heavy = heaviestLine(s);
    var light = lightestLine(s);
    var p2 = light ? (heavy + ' ' + light) : heavy;

    var dKey = s.dominant.key + '|' + s.heaviest.key;
    var list = ADVICE[dKey] || ADVICE['neutral|neutral'];
    var dayNum = parseInt(String((s.centerDay && s.centerDay.date) || '').slice(-2), 10) || 0;
    var seed = s.counts.chung * 1 + s.counts.hyeong * 2 + s.counts.hap * 3 + s.counts.neutral * 5 + dayNum;
    var variant = ((seed % 2) + 2) % 2;
    var advice = list[variant % list.length];
    var p3 = advice + ' ' + centerLine(s);

    var texts = [p1, p2, p3];
    var paragraphs = texts.map(function (t) { return { text: t, html: esc(t) }; });

    return {
      version: VERSION,
      total: s.total,
      start: s.first.date,
      end: s.last.date,
      startLabel: firstLabel,
      endLabel: lastLabel,
      rangeLabel: rangeLabel,
      center: model.center || '',
      centerLabel: s.centerDay ? s.centerDay.label : '',
      centerTag: s.centerDay ? s.centerDay.tag : '',
      centerIsToday: !!(s.centerDay && s.centerDay.isToday),
      counts: s.counts,
      countItems: s.ordered.map(function (st) {
        return { key: st.key, tone: st.tone, tag: st.tag, count: s.counts[st.key], text: st.tag + ' ' + s.counts[st.key] + '일' };
      }),
      dominant: s.dominant.key,
      dominantTag: s.dominant.tag,
      heaviest: s.heaviest.key,
      heaviestTag: s.heaviest.tag,
      lightest: s.lightest.key,
      lightestTag: s.lightest.tag,
      tie: s.leaders.length > 1,
      allSame: s.allSame,
      heaviestDays: s.heaviestDays.map(function (d) { return { date: d.date, label: d.label, tag: d.tag }; }),
      heaviestDay: s.heaviestDay.label,
      lightestDay: s.lightestDay.label,
      variant: variant,
      paragraphs: paragraphs,
      text: texts.join(' ')
    };
  }

  /* 읽는 카드 HTML — 버튼·입력칸 없는 정적 카드 */
  function flowHTML(flow) {
    if (!flow || !flow.paragraphs) return '';
    var html = '<div class="v315-flow-head">' +
      '<h3 class="v315-flow-kicker"><i aria-hidden="true"></i>7일 흐름</h3>' +
      '<span class="v315-flow-range">' + esc(flow.rangeLabel) + '</span>' +
      '</div>' +
      '<ul class="v315-flow-counts" aria-label="기운 상태별 날 수">';
    (flow.countItems || []).forEach(function (c) {
      html += '<li class="v315-flow-count" data-v315-tone="' + esc(c.tone) + '">' +
        '<i class="v315-flow-dot" aria-hidden="true"></i>' + esc(c.text) + '</li>';
    });
    html += '</ul>';
    flow.paragraphs.forEach(function (p) {
      html += '<p class="v315-flow-p">' + p.html + '</p>';
    });
    return html;
  }

  NH.SajuV315 = {
    VERSION: VERSION,
    STATES: STATES,
    summarize: summarize,
    buildWeekFlow: buildWeekFlow,
    flowHTML: flowHTML,
    _internal: { heaviestLine: heaviestLine, lightestLine: lightestLine, centerLine: centerLine, ADVICE: ADVICE, tieLine: tieLine }
  };
})(typeof window !== 'undefined' ? window : globalThis);
