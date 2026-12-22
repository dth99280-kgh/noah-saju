/* NOAH SAJU — 화면(앱) 스크립트
 * ------------------------------------------------------------------
 * 입력 폼 · 검증 · 결과 대시보드 · 테마 · 화면 전환
 * 계산은 전부 NOAH.Manseryeok 등 엔진 모듈에서 수행한다(이 파일은 표시만 담당).
 */
(function (global) {
  'use strict';

  var Lunar = global.NOAH.Lunar;
  var SolarTerms = global.NOAH.SolarTerms;
  var Timezone = global.NOAH.Timezone;
  var MR = global.NOAH.Manseryeok;
  var SA = global.NOAH.SajuAnalysis;
  var CH = global.NOAH.Character;
  var SI = global.NOAH.SajuInterpretation;
  var AIBridge = global.NOAH.SajuAI;
  var TL = global.NOAH.SajuTimeline;
  var BL = global.NOAH.SajuBlind;
  var CP = global.NOAH.SajuCompatibility;
  var NY = global.NOAH.SajuNewYear;
  var V12 = global.NOAH.SajuV12;
  var V13 = global.NOAH.SajuV13;
  var V14 = global.NOAH.SajuV14;
  var V15 = global.NOAH.SajuV15;
  var V18 = global.NOAH.SajuV18;
  var V19 = global.NOAH.SajuV19;
  var V20 = global.NOAH.SajuV20;
  var V21 = global.NOAH.SajuV21;
  var V22 = global.NOAH.SajuV22;
  var V29 = global.NOAH.SajuV29;
  var V30 = global.NOAH.SajuV30;
  var V31 = global.NOAH.SajuV31;
  var V32 = global.NOAH.SajuV32;
  var V33 = global.NOAH.SajuV33;
  var V34 = global.NOAH.SajuV34;
  var V35 = global.NOAH.SajuV35;
  var V37 = global.NOAH.SajuV37;
  var V38 = global.NOAH.SajuV38;
  var V39 = global.NOAH.SajuV39;
  var V310 = global.NOAH.SajuV310;
  var V311 = global.NOAH.SajuV311;
  var V312 = global.NOAH.SajuV312;
  var V313 = global.NOAH.SajuV313;
  var V314 = global.NOAH.SajuV314;
  var V315 = global.NOAH.SajuV315;
  var V316 = global.NOAH.SajuV316;
  var V317 = global.NOAH.SajuV317;
  var V318 = global.NOAH.SajuV318;
  var V319 = global.NOAH.SajuV319;
  var V320 = global.NOAH.SajuV320;
  var V321 = global.NOAH.SajuV321;
  var V322 = global.NOAH.SajuV322;
  var CC = global.NOAH.SajuCompatCard;
  var lastCompatCal = null;
  var compatType = 'couple';
  var compatCalSelected = null;
  var lastCompatHeadline = null;
  var lastCompatMoney = null;
  var lastCompatYears = null;
  var lastCompatTalk = null;

  function compatEngine() { return (V31 && V31.headline) ? V31 : V30; }

  var STORE_KEY = 'noah.saju.settings.v2';
  var LEGACY_KEY = 'noah.saju.settings.v1';
  var settings = { theme: 'light', font: 'normal', defaultTST: false, defaultJaSi: 'jo', persona: 'auto', roastIntensity: 5, autoSave: false };
  var lastResult = null;
  var lastAnalysis = null;
  var lastInterp = null;
  var lastTimeline = null;
  var todayResult = null;
  var todayAnalysis = null;
  var todaySource = null;
  var blindSession = null;
  var blindPure = null;
  var blindActual = null;
  var blindComparison = null;
  var compatReady = false;
  var lastCompat = null;
  var compatShare = null;
  var compatBusy = false;
  var blindQuestionsReady = false;
  var nyResult = null;
  var nyAnalysis = null;
  var nySource = null;
  var nyData = null;
  var nyShare = null;
  var nyBusy = false;
  var lastPersona = 'assi';
  var currentView = 'home';
  var currentPanel = 'summary';
  var currentCat = 'personality';
  var currentRoast = 5;

  /* ---------- 저장소 ---------- */
  function loadSettings() {
    try {
      var raw = global.localStorage.getItem(STORE_KEY) || global.localStorage.getItem(LEGACY_KEY);
      if (raw) {
        var o = JSON.parse(raw);
        if (o && typeof o === 'object') {
          if (o.theme === 'light' || o.theme === 'dark') settings.theme = o.theme;
          settings.font = o.font === 'large' ? 'large' : 'normal';
          settings.defaultTST = !!o.defaultTST;
          settings.defaultJaSi = o.defaultJaSi === 'ya' ? 'ya' : 'jo';
          settings.persona = ['auto', 'assi', 'doryeong'].indexOf(o.persona) >= 0 ? o.persona : 'auto';
          var ri = parseInt(o.roastIntensity, 10);
          settings.roastIntensity = [0, 3, 5, 8, 10].indexOf(ri) >= 0 ? ri : 5;
          settings.autoSave = !!o.autoSave;
        }
      }
    } catch (e) { /* 저장소를 쓸 수 없으면 기본값 */ }
  }
  function saveSettings() {
    try { global.localStorage.setItem(STORE_KEY, JSON.stringify(settings)); } catch (e) { }
  }

  /* ---------- 유틸 ---------- */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function elClass(el) {
    return { 목: 'el-mok', 화: 'el-hwa', 토: 'el-to', 금: 'el-geum', 수: 'el-su' }[el] || '';
  }
  function tc(el) {
    return { 목: 't-el-mok', 화: 't-el-hwa', 토: 't-el-to', 금: 't-el-geum', 수: 't-el-su' }[el] || '';
  }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function todayStr() {
    var d = new Date();
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }
  function toast(msg) {
    var t = $('#toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { t.classList.remove('show'); }, 3200);
  }

  /* ---------- 캐릭터 ---------- */
  function personaFor(result) {
    if (settings.persona === 'assi' || settings.persona === 'doryeong') return settings.persona;
    if (result && result.input) return CH.resolve('auto', result.input.gender);
    return lastPersona;
  }

  function renderHomeCharacter() {
    var id = settings.persona === 'auto' ? lastPersona : settings.persona;
    var meta = CH.meta(id);
    var pose = 'base';
    var arch = $('#homeArch');
    if (!arch) return;
    arch.setAttribute('data-persona', id);
    arch.setAttribute('data-pose', pose);
    var img = $('#homeCharacter');
    img.src = CH.src(id, pose);
    img.alt = meta.alt;
    $('#homeCharName').textContent = meta.name;
    $('#homeCharRoman').textContent = meta.roman;
    $('#homeCharTitle').textContent = meta.title;
    $('#homeGreeting').textContent = meta.greeting;
  }

  function renderPersonaPreview() {
    var id = settings.persona === 'auto' ? 'assi' : settings.persona;
    var meta = CH.meta(id);
    var img = $('#personaPreview');
    if (!img) return;
    img.src = CH.src(id, 'base');
    img.alt = meta.alt;
    $('#personaName').textContent = meta.name + (settings.persona === 'auto' ? ' (자동)' : ' 고정');
    $('#personaRole').textContent = settings.persona === 'auto'
      ? '남성이면 아씨 · 여성이면 도령'
      : meta.title;
  }

  /* ---------- 테마 ---------- */
  function applyFont() {
    settings.font = (V310 && V310.normalizeFont) ? V310.normalizeFont(settings.font) : (settings.font === 'large' ? 'large' : 'normal');
    if (V310) V310.applyFont(settings.font);
    else document.documentElement.setAttribute('data-font', settings.font);
    return settings.font;
  }

  function applyTheme() {
    document.documentElement.setAttribute('data-theme', settings.theme);
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', settings.theme === 'light' ? '#FFFBF7' : '#1B1626');
    $('#themeIcon').textContent = settings.theme === 'light' ? '☀' : '☾';
    $('#themeLabel').textContent = settings.theme === 'light' ? '다크' : '라이트';
    $$('input[name="themeChoice"]').forEach(function (r) { r.checked = r.value === settings.theme; });
  }

  /* ---------- 화면 전환 ---------- */
  function setView(name, opts) {
    var target = name;
    if (name === 'result' && !lastResult) target = 'form';
    if (target === 'today') openTodayView(opts && opts.record ? opts.record : null);
    else if (target === 'newyear') openNewYearView(opts && opts.record ? opts.record : null);
    else if (target === 'blind') initBlindView();
    else if (target === 'compat') initCompatView();
    else if (target === 'taekil') openTaekilView();
    else if (target === 'topics') openTopicsView();
    else if (target === 'records' && ST) renderRecords();
    $$('.view').forEach(function (v) { v.classList.remove('active'); });
    var node = $('#view-' + target);
    if (node) node.classList.add('active');
    if (target === 'result' && V14) V14.unlock.apply(node);
    syncNav(target);
    currentView = target;
    /* v3.11: 기록·설정 화면에 들어올 때 「마지막 백업」 표시를 최신값으로 맞춘다 */
    if (V311 && (target === 'records' || target === 'settings')) {
      V311.refreshMeta('rec');
      V311.refreshMeta('set');
    }
    if (V32) V32.onViewChange(target);
    var back = $('#backToResult');
    if (back) back.hidden = !lastResult;
    if (global.location.hash !== '#' + target) {
      try { history.replaceState(null, '', '#' + target); } catch (e) { }
    }
    updateFloatNav();
    if (!opts || !opts.noScroll) global.scrollTo({ top: 0, behavior: 'smooth' });
  }

  /* ---------- v1.6: 상단 탭 4개 + 세부 메뉴 ----------
   * 탭은 ‘대표 메뉴’만 보여 주고, 같은 묶음의 다른 화면은 바로 아래 한 줄로 전환한다.
   * 모든 화면은 홈 메뉴 카드에서도 그대로 들어갈 수 있다(기존 접근 경로 유지). */
  var NAV_GROUPS = [
    { key: 'home', label: '홈', items: [{ view: 'home', label: '홈' }] },
    { key: 'saju', label: '사주 분석', items: [
      { view: 'form', label: '사주 분석' },
      { view: 'newyear', label: '신년운세' },
      { view: 'blind', label: '블라인드' }
    ] },
    { key: 'today', label: '오늘·택일', items: [
      { view: 'today', label: '오늘의 운세' },
      { view: 'taekil', label: '길일·택일' }
    ] },
    { key: 'compat', label: '궁합·리포트', items: [
      { view: 'compat', label: '궁합 분석' },
      { view: 'topics', label: '주제별 리포트' }
    ] }
  ];

  function groupOfView(view) {
    var v = view === 'result' ? 'form' : view;
    for (var i = 0; i < NAV_GROUPS.length; i++) {
      var items = NAV_GROUPS[i].items;
      for (var j = 0; j < items.length; j++) {
        if (items[j].view === v) return NAV_GROUPS[i];
      }
    }
    return null;
  }

  function renderSubnav(group) {
    var box = $('#subnav');
    if (!box) return;
    if (!group || group.items.length < 2) {
      box.hidden = true;
      box.innerHTML = '';
      return;
    }
    box.innerHTML = group.items.map(function (it) {
      return '<button class="nav-btn sub-btn" type="button" data-view="' + esc(it.view) + '">' + esc(it.label) + '</button>';
    }).join('');
    box.hidden = false;
    $$('.sub-btn', box).forEach(function (b) {
      b.addEventListener('click', function (ev) {
        ev.preventDefault();
        setView(b.getAttribute('data-view'));
      });
    });
  }

  function syncNav(view) {
    var group = groupOfView(view);
    var current = view === 'result' ? 'form' : view;
    renderSubnav(group);
    $$('.tab-btn').forEach(function (b) {
      var on = !!group && b.getAttribute('data-group') === group.key;
      b.classList.toggle('active', on);
      if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    });
    $$('.sub-btn').forEach(function (b) {
      b.classList.toggle('active', b.getAttribute('data-view') === current);
    });
    $$('.tool-btn').forEach(function (b) {
      b.classList.toggle('active', b.getAttribute('data-view') === view);
    });
  }

  /* ---------- v1.6: 긴 결과 화면의 떠 있는 목차·위로 버튼 ---------- */
  function updateFloatNav() {
    var box = $('#floatNav');
    if (!box) return;
    var y = global.pageYOffset || document.documentElement.scrollTop || 0;
    var show = currentView === 'result' && y > 420;
    box.hidden = !show;
    box.classList.toggle('show', show);
  }

  function bindFloatNav() {
    var box = $('#floatNav');
    if (!box) return;
    var top = $('#floatTopBtn'), toc = $('#floatTocBtn');
    if (top) top.addEventListener('click', function () { global.scrollTo({ top: 0, behavior: 'smooth' }); });
    if (toc) toc.addEventListener('click', function () {
      var node = $('#tocCard');
      if (!node) { global.scrollTo({ top: 0, behavior: 'smooth' }); return; }
      var header = $('.app-header');
      var offset = header ? header.getBoundingClientRect().height + 12 : 12;
      var y = node.getBoundingClientRect().top + (global.pageYOffset || 0) - offset;
      global.scrollTo({ top: Math.max(0, y), behavior: 'smooth' });
      try { node.classList.remove('flash'); void node.offsetWidth; node.classList.add('flash'); } catch (e) { }
    });
    global.addEventListener('scroll', updateFloatNav, { passive: true });
    global.addEventListener('resize', updateFloatNav);
    updateFloatNav();
  }

  /* ---------- v1.6: 입력 폼 세부 설정 접기/펼치기 ---------- */
  function bindAdvancedFields() {
    var btn = $('#advancedToggle');
    var box = $('#advancedFields');
    if (!btn || !box) return;
    btn.addEventListener('click', function () {
      var willOpen = box.hidden;
      box.hidden = !willOpen;
      btn.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
      btn.classList.toggle('open', willOpen);
      var t = $('#advancedTitle');
      if (t) t.textContent = willOpen ? '세부 설정 접기' : '세부 설정 펼치기';
    });
  }

  /* ---------- 폼 초기화 ---------- */
  function fillSelect(sel, items, selected) {
    sel.innerHTML = items.map(function (it) {
      return '<option value="' + it.v + '"' + (String(it.v) === String(selected) ? ' selected' : '') + '>' + esc(it.t) + '</option>';
    }).join('');
  }

  function buildStaticSelects() {
    var months = [];
    for (var m = 1; m <= 12; m++) months.push({ v: m, t: m + '월' });
    fillSelect($('#birthMonth'), months, 4);

    var hours = [];
    for (var h = 0; h <= 23; h++) hours.push({ v: h, t: pad2(h) + '시' });
    fillSelect($('#birthHour'), hours, 12);

    var mins = [];
    for (var i = 0; i < 60; i++) mins.push({ v: i, t: pad2(i) + '분' });
    fillSelect($('#birthMinute'), mins, 0);

    var countries = Timezone.COUNTRIES.map(function (c) { return { v: c.id, t: c.name }; });
    fillSelect($('#country'), countries, 'KR');
    refreshCities('KR', 'seoul');
  }

  function refreshCities(countryId, selectedCity) {
    var c = Timezone.findCountry(countryId);
    if (!c) return;
    var cities = c.cities.map(function (x) { return { v: x.id, t: x.name }; });
    fillSelect($('#city'), cities, selectedCity || c.cities[0].id);
    var custom = c.kind === 'custom';
    $('#customRegionFields').hidden = !custom;
    var korea = c.kind === 'korea';
    $('#dstField').hidden = korea;
  }

  function currentCalendar() {
    var r = document.querySelector('input[name="calendar"]:checked');
    return r ? r.value : 'solar';
  }

  function refreshDayOptions(keepValue) {
    var cal = currentCalendar();
    var y = parseInt($('#birthYear').value, 10);
    var m = parseInt($('#birthMonth').value, 10);
    var leap = $('#leap').checked && cal === 'lunar';
    var days = 31;
    if (cal === 'lunar') {
      if (y >= 1900 && y <= 2050) {
        var d = Lunar.lunarMonthDays(y, m, leap);
        days = d > 0 ? d : Lunar.lunarMonthDays(y, m, false) || 29;
      }
    } else if (y && m) {
      if (y >= 1900 && y <= 2050) days = Lunar.gregorianMonthDays(y, m);
      else days = new Date(y, m, 0).getDate();
    }
    // 지원 범위 밖으로 나가는 날짜는 목록에서 제외한다
    var minDay = 1;
    if (cal === 'lunar') {
      if (y === 2050 && m === 11) days = Math.min(days, 18);
    } else if (y === 1900 && m === 1) {
      minDay = 31;
    }
    var list = [];
    for (var i = minDay; i <= days; i++) list.push({ v: i, t: i + '일' });
    var prev = keepValue != null ? keepValue : parseInt($('#birthDay').value, 10);
    if (!(prev >= minDay && prev <= days)) prev = Math.min(Math.max(prev || minDay, minDay), days);
    fillSelect($('#birthDay'), list, prev);

    // 음력 안내 (윤달 목록)
    var hint = $('#calendarHint');
    if (cal === 'lunar') {
      var lm = (y >= 1900 && y <= 2050) ? Lunar.leapMonthOf(y) : 0;
      hint.textContent = '음력 1900-01-01 ~ 2050-11-18 지원' + (lm ? ' · ' + y + '년 윤' + lm + '월이 있습니다.' : ' · ' + (y ? y + '년에는 윤달이 없습니다.' : ''));
    } else {
      hint.textContent = '양력 1900-01-31 ~ 2050-12-31 지원';
    }
  }

  function syncFormMode() {
    var cal = currentCalendar();
    $('#leapField').hidden = cal !== 'lunar';
    var unknown = $('#unknownTime').checked;
    $('#timeFields').style.opacity = unknown ? '0.4' : '1';
    $('#timeFields').style.pointerEvents = unknown ? 'none' : '';
  }

  /* ---------- 검증 ---------- */
  function collectInput() {
    var errors = [];
    var cal = currentCalendar();
    var y = parseInt($('#birthYear').value, 10);
    var m = parseInt($('#birthMonth').value, 10);
    var d = parseInt($('#birthDay').value, 10);
    var h = parseInt($('#birthHour').value, 10);
    var mi = parseInt($('#birthMinute').value, 10);
    var unknown = $('#unknownTime').checked;
    var leap = cal === 'lunar' && $('#leap').checked;

    if (!y) errors.push('출생 연도를 입력해 주세요.');
    else if (y < 1900 || y > 2050) errors.push('출생 연도는 1900~2050년 사이만 지원합니다.');
    if (!m || m < 1 || m > 12) errors.push('출생 월을 선택해 주세요.');
    if (!d) errors.push('출생 일을 선택해 주세요.');

    if (!errors.length) {
      var code = cal === 'lunar' ? Lunar.checkLunar(y, m, d, leap) : Lunar.checkSolar(y, m, d);
      if (code === 'INVALID_LEAP_MONTH') errors.push(y + '년에는 윤' + m + '월이 없습니다. 윤달 선택을 해제하거나 다른 달을 선택해 주세요.');
      else if (code === 'INVALID_DAY') {
        errors.push(cal === 'lunar'
          ? '음력 ' + y + '년 ' + (leap ? '윤' : '') + m + '월에는 ' + d + '일이 없습니다.'
          : y + '년 ' + m + '월에는 ' + d + '일이 없습니다.');
      } else if (code === 'OUT_OF_RANGE') errors.push(Lunar.ERRORS.OUT_OF_RANGE);
      else if (code) errors.push(Lunar.ERRORS[code] || '날짜를 확인해 주세요.');
    }

    if (!unknown) {
      if (isNaN(h) || h < 0 || h > 23) errors.push('출생 시(0~23)를 선택해 주세요.');
      if (isNaN(mi) || mi < 0 || mi > 59) errors.push('출생 분(0~59)을 선택해 주세요.');
    }

    var countryId = $('#country').value;
    var custom = countryId === 'CUSTOM';
    var manualOffset = custom ? parseInt($('#manualOffset').value, 10) : undefined;
    var manualLon = custom ? parseFloat($('#manualLon').value) : undefined;
    if (custom) {
      if (isNaN(manualOffset) || manualOffset < -720 || manualOffset > 840) errors.push('표준시(분)를 -720 ~ 840 사이로 입력해 주세요.');
      if (isNaN(manualLon) || manualLon < -180 || manualLon > 180) errors.push('경도를 -180 ~ 180 사이로 입력해 주세요.');
    }

    var refRaw = $('#refDate').value || todayStr();
    var rp = refRaw.split('-').map(function (x) { return parseInt(x, 10); });
    if (rp.length !== 3 || isNaN(rp[0])) { rp = todayStr().split('-').map(Number); }
    if (rp[0] < 1900 || rp[0] > 2050) { errors.push('분석 기준 날짜는 1900~2050년 사이여야 합니다.'); }

    var input = {
      name: $('#name').value,
      gender: document.querySelector('input[name="gender"]:checked').value,
      calendar: cal,
      leap: leap,
      year: y, month: m, day: d,
      hour: h, minute: mi,
      unknownTime: unknown,
      regionId: countryId,
      cityId: $('#city').value,
      manualOffset: manualOffset,
      manualLon: manualLon,
      useDst: !$('#dstField').hidden && $('#useDst').checked,
      applyTST: $('#applyTST').checked,
      jaSiMode: document.querySelector('input[name="jaSiMode"]:checked').value,
      refDate: { year: rp[0], month: rp[1], day: rp[2] }
    };
    return { input: input, errors: errors };
  }

  function showErrors(errors) {
    var box = $('#formError');
    if (!errors || !errors.length) {
      box.classList.remove('show');
      box.innerHTML = '';
      return;
    }
    box.innerHTML = '<ul>' + errors.map(function (e) { return '<li>' + esc(e) + '</li>'; }).join('') + '</ul>';
    box.classList.add('show');
    box.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  /* ---------- 결과 렌더 (PHASE 1 + PHASE 2) ---------- */
  var ELS = ['목', '화', '토', '금', '수'];
  var EL_HANJA = { 목: '木', 화: '火', 토: '土', 금: '金', 수: '水' };
  var REL_STYLE = {
    합: { key: 'hap', label: '합' }, 천간합: { key: 'hap', label: '천간합' },
    삼합: { key: 'hap', label: '삼합' }, 반합: { key: 'hap', label: '반합' },
    방합: { key: 'hap', label: '방합' }, 육합: { key: 'hap', label: '육합' }, 가합: { key: 'hap', label: '가합' },
    충: { key: 'chung', label: '충' }, 형: { key: 'hyeong', label: '형' },
    파: { key: 'pa', label: '파' }, 해: { key: 'hae', label: '해' }
  };

  function pct1(v) { return (Math.round(v * 10) / 10) + '%'; }
  function gradeBadge(s) {
    var cls = s === '높음' ? 'high' : s === '보통' ? 'mid' : 'low';
    return '<span class="grade ' + cls + '">근거 ' + esc(s) + '</span>';
  }
  function elementChip(el, label) {
    return '<span class="chip ' + elClass(el) + '">' + esc(label || (EL_HANJA[el] + ' ' + el)) + '</span>';
  }
  function miniTile(k, v, s) {
    return '<div class="mini"><div class="k">' + esc(k) + '</div><div class="v">' + v + '</div>' +
      (s ? '<div class="s">' + s + '</div>' : '') + '</div>';
  }
  function relBadge(type) {
    var st = REL_STYLE[type] || { key: 'hap', label: type };
    return '<span class="rel rel-' + st.key + '">' + esc(type) + '</span>';
  }

  /* 요약 카드 */
  function summaryCard(r) {
    var hasName = !!(r.input.name && r.input.name.trim());
    var name = hasName ? esc(r.input.name.trim()) + ' 님' : '';
    var html = '<div class="card">';
    html += '<div class="summary-head"><h2 id="resultTitle">' + (hasName ? name + '의 사주' : '사주 분석 결과') + '</h2>';
    html += '<span class="badge done">계산 · 해석 완료</span>';
    if (r.input.unknownTime) html += '<span class="badge soon">시주 미상 · 삼주</span>';
    html += '</div>';
    html += '<div class="summary-meta">';
    html += '<span><b>양력</b> ' + r.solar.year + '-' + pad2(r.solar.month) + '-' + pad2(r.solar.day) + '</span>';
    if (r.lunar) html += '<span><b>음력</b> ' + r.lunar.year + '-' + pad2(r.lunar.month) + '-' + pad2(r.lunar.day) + (r.lunar.leap ? ' (윤달)' : '') + '</span>';
    html += '<span><b>시각</b> ' + (r.input.unknownTime ? '모름' : pad2(r.input.hour) + ':' + pad2(r.input.minute)) + '</span>';
    html += '<span><b>출생지</b> ' + esc(r.timezone.countryName + ' ' + r.timezone.cityName) + '</span>';
    html += '<span><b>성별</b> ' + (r.input.gender === 'female' ? '여성' : '남성') + '</span>';
    html += '<span><b>기준</b> ' + esc(r.basis.timezoneLabel) + (r.basis.dstApplied ? ' + 서머타임' : '') + '</span>';
    html += '</div>';
    if (r.warnings.length) {
      html += '<ul class="warn-list" style="margin-top:14px">' + r.warnings.map(function (w) { return '<li>' + esc(w) + '</li>'; }).join('') + '</ul>';
    }
    if (V12) html += '<p class="v12-keep"><b>기간 제한 없이</b> 내 브라우저에 저장되고 PDF로 보관됩니다 — 결제·회원가입·열람 기간이 없습니다.</p>';
    html += '</div>';
    return html;
  }

  /* ---------- v1.1: 목차(장) · 말투 토글 ----------
   * 유료 리포트처럼 결과를 '장'으로 나눠 보여 준다. 새 계산은 없다.
   * 장 목록은 실제로 그려진 DOM 섹션 id에서만 만들고(없는 장을 만들지 않는다),
   * 장 번호·제목은 그 섹션의 실제 내용을 그대로 쓴다. */
  var TONE_STEPS = [
    { level: 0, key: 'warm', label: '위로', desc: '부드러운 분석' },
    { level: 5, key: 'plain', label: '보통', desc: '현실적 직설' },
    { level: 10, key: 'fact', label: '팩폭', desc: 'HARD ROAST' }
  ];
  var currentTone = 5;

  function toneStepOf(level) {
    var x = Number(level);
    if (isNaN(x)) x = 5;
    var best = TONE_STEPS[0], gap = Math.abs(x - best.level);
    TONE_STEPS.forEach(function (s) { if (Math.abs(x - s.level) < gap) { best = s; gap = Math.abs(x - s.level); } });
    return best;
  }

  /* 말투 문장은 엔진이 이미 가진 TONES(0·5·10)의 문장만 쓴다. 새 문장을 만들지 않는다. */
  function toneLine(level) {
    if (!SI || !SI.TONES) return '';
    var t = SI.TONES[toneStepOf(level).level];
    return t ? t.close : '';
  }

  function toneNoteText(step) {
    if (!step) return '';
    if (step.level === 0) return '지금은 ‘위로’ 말투예요 — 부드러운 분석(0단계). 같은 구조를 탓하지 않고 짚어 줍니다.';
    if (step.level === 5) return '지금은 ‘보통’ 말투예요 — 현실적 직설(5단계). 기본값이고, 돌려 말하지 않습니다.';
    return '지금은 ‘팩폭’ 말투예요 — HARD ROAST(10단계). 표현이 가장 강하지만, 건강·돈·시험 결과 같은 사건을 단정하지는 않습니다.';
  }

  function toneCardHTML() {
    var step = toneStepOf(currentTone);
    var html = '<div class="card tone-card" id="toneCard">';
    html += '<div class="card-title"><h2>말투</h2><span class="hint">같은 사주, 다른 말투</span></div>';
    html += '<div class="tone-seg" role="group" aria-label="해석 말투 고르기">';
    TONE_STEPS.forEach(function (s) {
      var on = s.level === step.level;
      html += '<button type="button" class="tone-btn' + (on ? ' active' : '') + '" data-tone="' + s.level + '" aria-pressed="' + (on ? 'true' : 'false') + '">' +
        '<span class="tone-label">' + esc(s.label) + '</span><small>' + esc(s.desc) + '</small></button>';
    });
    html += '</div>';
    html += '<p class="tone-note" id="toneNote">' + esc(toneNoteText(step)) + '</p>';
    html += '<p class="notice tone-limit">말투는 <b>한 줄평 · 상세 해석 머리말 · HARD ROAST 문장</b>에 적용됩니다. 계산값·오행 비율·항목별 근거는 말투와 상관없이 같고, 말투는 저장되지 않습니다.</p>';
    html += '</div>';
    return html;
  }

  function tocCard() {
    return '<div class="card toc-card" id="tocCard">' +
      '<div class="card-title"><h2>목차</h2><span class="hint" id="tocCount">이 리포트는 —장</span></div>' +
      '<p class="notice toc-notice">장을 누르면 그 자리로 이동합니다.</p>' +
      '<ol class="toc-list" id="tocList"></ol>' +
      '<div class="toc-links" id="tocLinks"></div>' +
      '</div>';
  }

  /* 실제로 화면에 있는 section id만 장으로 삼는다(DOM 순서와 같게).
   * v1.8: 「핵심만 보기」에서 가려 둔 장(data-v18-off="1")은 목차에서 빼고,
   *       전체 목록이 필요할 때는 includeHidden으로 모두 받는다. */
  function buildChapters(interp, opts) {
    var includeHidden = !!(opts && opts.includeHidden);
    var specs = [
      { title: '한 줄 평', target: 'briefCard', panel: 'summary' },
      { title: '타고난 성질', target: 'easyProfile', panel: 'summary' },
      { title: '사주팔자', target: 'pillarCard', panel: 'summary' }
    ];
    if (interp && interp.categories) {
      interp.categories.forEach(function (c) {
        specs.push({ title: c.title, target: 'icat-' + c.key, panel: 'detail', cat: c.key });
      });
    }
    if (document.getElementById('roastCard')) specs.push({ title: 'HARD ROAST', target: 'roastCard', panel: 'roast' });
    if (document.getElementById('tlDaeunCard')) specs.push({ title: '인생 흐름 · 대운', target: 'tlDaeunCard', panel: 'fortune' });
    if (document.getElementById('fortuneTable')) specs.push({ title: '세운 · 월운 · 일진', target: 'fortuneTable', panel: 'fortune' });
    if (document.getElementById('qnaCard')) specs.push({ title: '네 질문에 답한다', target: 'qnaCard', panel: null });
    if (document.getElementById('basisCard')) specs.push({ title: '계산 근거', target: 'basisCard', panel: null, openDetails: 'calcBasis' });
    var out = [];
    specs.forEach(function (s) {
      var node = document.getElementById(s.target);
      if (!node) return;
      if (!includeHidden && node.getAttribute('data-v18-off') === '1') return;
      s.no = out.length + 1;
      out.push(s);
    });
    return out;
  }

  function renderTocAndHeads(interp) {
    var list = $('#tocList');
    if (!list) return;
    var chs = buildChapters(interp);
    list.innerHTML = chs.map(function (ch) {
      return '<li class="toc-row"><button type="button" class="toc-item" data-target="' + esc(ch.target) + '">' +
        '<span class="toc-no">' + ch.no + '</span><span class="toc-t">' + esc(ch.title) + '</span>' +
        '<span class="toc-arrow" aria-hidden="true">›</span></button></li>';
    }).join('');
    if ($('#tocCount')) $('#tocCount').textContent = '이 리포트는 ' + chs.length + '장';

    var links = [];
    if (nyAvailable()) links.push({ view: 'newyear', label: '2027 신년운세' });
    links.push({ view: 'today', label: '오늘의 운세' });
    links.push({ view: 'compat', label: '궁합 분석' });
    links.push({ view: 'taekil', label: '길일 찾기' });
    links.push({ view: 'topics', label: '주제별 리포트' });
    var linkBox = $('#tocLinks');
    if (linkBox) {
      linkBox.innerHTML = '<span class="toc-links-k">이어 보기</span>' + links.map(function (l) {
        return '<button type="button" class="toc-link" data-view-toc="' + l.view + '">' + esc(l.label) + '</button>';
      }).join('');
      $$('[data-view-toc]', linkBox).forEach(function (b) {
        b.addEventListener('click', function () { setView(b.getAttribute('data-view-toc')); });
      });
    }

    /* 장 머리 배지 — 카드 안쪽을 건드리지 않고 바로 앞에 제목 줄을 놓는다.
     * 이미 있으면 번호·이름만 고쳐 쓴다(v1.8 보기 범위 전환에서 번호가 밀리지 않게). */
    chs.forEach(function (ch) {
      var node = document.getElementById(ch.target);
      if (!node || !node.parentNode) return;
      var prevHead = node.previousElementSibling;
      /* v3.2 「내 사주 이야기」 묶음은 1장 머리와 본문 사이에 끼어 있으므로 건너뛰고 장 머리를 찾는다 */
      if (prevHead && prevHead.id === 'v32Wrap') prevHead = prevHead.previousElementSibling;
      if (prevHead && prevHead.classList && prevHead.classList.contains('ch-head')) {
        prevHead.setAttribute('data-chapter', String(ch.no));
        var noEl = prevHead.querySelector('.ch-no'), nameEl = prevHead.querySelector('.ch-name');
        if (noEl) noEl.textContent = ch.no + '장';
        if (nameEl) nameEl.textContent = ch.title;
        return;
      }
      var head = document.createElement('div');
      head.className = 'ch-head';
      head.setAttribute('data-chapter', String(ch.no));
      head.setAttribute('aria-hidden', 'false');
      head.innerHTML = '<span class="ch-no">' + ch.no + '장</span><span class="ch-name">' + esc(ch.title) + '</span>';
      node.parentNode.insertBefore(head, node);
    });

    $$('.toc-item', list).forEach(function (b) {
      b.addEventListener('click', function () { jumpToChapter(chs, b.getAttribute('data-target')); });
    });
  }

  function scrollBelowHeader(node) {
    if (!node) return;
    var header = $('.app-header');
    var offset = header ? header.getBoundingClientRect().height + 12 : 12;
    var top = node.getBoundingClientRect().top + (global.pageYOffset || 0) - offset;
    global.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
  }

  function jumpToChapter(chs, target) {
    var ch = null;
    chs.forEach(function (c) { if (c.target === target) ch = c; });
    if (!ch) return;
    if (ch.panel) activatePanel(ch.panel);
    if (ch.cat) activateCategory(ch.cat);
    if (ch.openDetails) {
      var d = document.getElementById(ch.openDetails);
      if (d && d.tagName === 'DETAILS') d.open = true;
    }
    var node = document.getElementById(ch.target);
    var anchor = node;
    var prev = node ? node.previousElementSibling : null;
    if (prev && prev.classList && prev.classList.contains('ch-head')) anchor = prev;
    scrollBelowHeader(anchor);
    if (node && node.tagName === 'DETAILS' && !node.open) node.open = true;
  }

  function updateToneUI() {
    var step = toneStepOf(currentTone);
    $$('.tone-btn').forEach(function (b) {
      var on = parseInt(b.getAttribute('data-tone'), 10) === step.level;
      b.classList.toggle('active', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    if ($('#toneNote')) $('#toneNote').textContent = toneNoteText(step);
    if ($('#icatTone')) {
      var b = $('#icatTone').querySelector('b');
      if (b) b.textContent = toneLine(currentTone);
    }
    document.body.setAttribute('data-tone', String(currentTone));
  }

  /* 말투 바꾸기 — 엔진을 같은 원국으로 다시 빌드하고, 어조에 묶인 화면만 새로 그린다. */
  function applyTone(level) {
    if (!lastInterp || !lastResult || !lastAnalysis || !SI) return;
    var next = null;
    try { next = SI.withIntensity(lastResult, lastAnalysis, level, {}); } catch (e) { next = null; }
    if (!next) return;
    lastInterp = next;
    currentTone = next.tone.level;
    currentRoast = next.roast ? next.roast.level : currentTone;
    refreshRoastUI();
    updatePoseImages();
    updateToneUI();
  }

  function bindToneToggle() {
    $$('.tone-btn').forEach(function (b) {
      b.addEventListener('click', function () { applyTone(parseInt(b.getAttribute('data-tone'), 10)); });
    });
  }

  /* ---------- v1.2: 질문 한 줄 → 마지막 장 ---------- */
  var lastQna = null;

  function runQuestion(r, a, interp) {
    var input = $('#qnaInput');
    var box = $('#qnaAnswer');
    var err = $('#qnaError');
    if (!input || !box || !err) return;
    var q = input.value.trim();
    err.classList.remove('show');
    err.innerHTML = '';
    if (!q) {
      err.innerHTML = '<ul><li>궁금한 것을 한 줄로 적어 주세요. 예: 이직해도 될까?</li></ul>';
      err.classList.add('show');
      input.focus();
      return;
    }
    var ans = null;
    try { ans = V12.question.answer(r, a, interp, q, { timeline: lastTimeline }); } catch (e) { ans = null; }
    if (!ans) {
      err.innerHTML = '<ul><li>답변을 만들지 못했습니다. 질문을 조금 짧게 바꿔 보세요.</li></ul>';
      err.classList.add('show');
      return;
    }
    lastQna = ans;
    box.innerHTML = V12.question.answerHTML(ans);
    box.hidden = false;
    scrollBelowHeader(box);
    toast('답변을 만들었습니다. 텍스트 복사·PDF 인쇄에도 함께 들어갑니다.');
  }

  function bindQuestion(r, a, interp) {
    if (!$('#qnaCard')) return;
    var input = $('#qnaInput');
    $$('#qnaChips .v12-chip').forEach(function (b) {
      b.addEventListener('click', function () {
        if (input) input.value = b.getAttribute('data-q') || b.textContent;
        runQuestion(r, a, interp);
      });
    });
    var run = $('#qnaRun');
    if (run) run.addEventListener('click', function () { runQuestion(r, a, interp); });
    if (input) input.addEventListener('keydown', function (ev) {
      if (ev.key === 'Enter') { ev.preventDefault(); runQuestion(r, a, interp); }
    });
  }

  /* 결과 탭 */
  function resultTabs() {
    return '<div class="result-tabs" role="tablist" aria-label="결과 구분">' +
      '<button class="rtab active" data-panel="summary" type="button" role="tab" aria-selected="true">종합</button>' +
      '<button class="rtab" data-panel="won" type="button" role="tab" aria-selected="false">원국 구조</button>' +
      '<button class="rtab" data-panel="detail" type="button" role="tab" aria-selected="false">상세 해석</button>' +
      '<button class="rtab" data-panel="roast" type="button" role="tab" aria-selected="false">HARD ROAST</button>' +
      '<button class="rtab" data-panel="fortune" type="button" role="tab" aria-selected="false">운세</button>' +
      '</div>';
  }

  /* 구조 요약 */
  function structureSummaryCard(a) {
    var st = a.strength;
    var g = a.gyeokguk;
    var eb = a.yongsin.eokbu;
    var html = '<div class="card">';
    html += '<div class="card-title"><h2>구조 요약</h2><span class="hint">확정값이 아닌 후보</span></div>';
    html += '<div class="mini-grid">';
    html += miniTile('신강 · 신약',
      esc(st.traditional.label) + ' <small>정통 ' + st.traditional.score + '</small>',
      '현대 세력 ' + pct1(st.modern.ratio) + ' → ' + esc(st.modern.label));
    html += miniTile('격국', esc(g.name) + ' <small>' + esc(g.hanja) + '</small>', esc(g.basis));
    html += miniTile('억부용신', elementChip(eb.element, EL_HANJA[eb.element] + ' ' + eb.element) + ' <small>' + esc(eb.tenGod) + '</small>', '근거 강도 ' + esc(eb.strength));
    html += miniTile('조후 · 통관',
      elementChip(a.yongsin.johu.element, EL_HANJA[a.yongsin.johu.element] + ' ' + a.yongsin.johu.element) +
      (a.yongsin.tonggwan.element ? ' ' + elementChip(a.yongsin.tonggwan.element, EL_HANJA[a.yongsin.tonggwan.element] + ' ' + a.yongsin.tonggwan.element) : ''),
      a.yongsin.tonggwan.element ? '조후 ' + a.yongsin.johu.strength + ' · 통관 ' + a.yongsin.tonggwan.strength : '조후 ' + a.yongsin.johu.strength + ' · 통관 해당 없음');
    html += '</div>';
    html += '<p class="notice">' + esc(a.yongsin.consensus.note) + '</p>';
    html += '</div>';
    return html;
  }

  /* 사주팔자 — 오행 색 세로 족자 */
  function pillarCard(r, a) {
    var p = r.pillars;
    var godByPos = {};
    r.tenGods.forEach(function (t) { godByPos[t.pos] = t; });
    var stageByPos = {};
    r.stages.forEach(function (s) { stageByPos[s.pos] = s; });
    var hiddenByPos = {};
    r.hiddenStems.forEach(function (h) { hiddenByPos[h.pos] = h; });
    var rootByPos = {};
    if (a) a.stems.forEach(function (s) { rootByPos[s.pos] = s; });

    var hiddenMini = function (pos) {
      var h = hiddenByPos[pos];
      if (!h) return '';
      return h.items.map(function (it) { return it.stemKo; }).join('·');
    };
    function colorKey(el) { return MR.ELEMENT_COLOR[el] || 'geum'; }

    function column(label, pl) {
      var isDay = label === '일';
      if (!pl) {
        return '<div class="pillar-col scroll is-missing">' +
          '<span class="rod top" aria-hidden="true"></span>' +
          '<div class="pos">' + label + '주</div>' +
          '<div class="char empty"><span class="ko">시주 미상</span></div>' +
          '<div class="god">출생시간 모름</div>' +
          '<span class="rod bottom" aria-hidden="true"></span></div>';
      }
      var g = godByPos[label] || {};
      var html = '<div class="pillar-col scroll el-' + colorKey(pl.branchElement) + (isDay ? ' is-day' : '') + '"' +
        ' data-el="' + esc(pl.branchElement) + '" data-hanja="' + esc(EL_HANJA[pl.branchElement] || '') + '">';
      html += '<span class="rod top" aria-hidden="true"></span>';
      html += '<div class="pos">' + label + '주</div>';
      html += '<div class="god" title="천간 십성">' + esc(isDay ? '일간(我)' : g.stemGod) + '</div>';
      html += '<div class="char ' + elClass(pl.stemElement) + '" data-el="' + esc(pl.stemElement) + '">' +
        '<span class="hanja">' + esc(pl.stemHanja) + '</span><span class="ko">' + esc(pl.stemKo) + ' ' + esc(pl.stemElement) + '</span></div>';
      html += '<div class="char ' + elClass(pl.branchElement) + '" data-el="' + esc(pl.branchElement) + '">' +
        '<span class="hanja">' + esc(pl.branchHanja) + '</span><span class="ko">' + esc(pl.branchKo) + ' ' + esc(pl.branchElement) + '</span></div>';
      html += '<div class="god" title="지지 십성(정기)">' + esc(g.branchGod) + '</div>';
      if (stageByPos[label]) html += '<div class="stage">' + esc(stageByPos[label].stage) + '</div>';
      if (rootByPos[label]) {
        html += '<div class="root-tag ' + (rootByPos[label].rootDepth === '무근' ? 'no-root' : '') + '">' +
          (rootByPos[label].rootDepth === '무근' ? '무근' : rootByPos[label].rootDepth + ' 통근') + '</div>';
      }
      html += '<div class="hidden-mini">' + hiddenMini(label) + '</div>';
      html += '<span class="rod bottom" aria-hidden="true"></span>';
      html += '</div>';
      return html;
    }

    var html = '<div class="card pillar-card" id="pillarCard">';
    html += '<div class="card-title"><h2>사주팔자</h2><span class="hint">시 · 일 · 월 · 년 · 오행 색 족자</span></div>';
    html += '<div class="pillar-board">';
    html += column('시', p.hour);
    html += column('일', p.day);
    html += column('월', p.month);
    html += column('년', p.year);
    html += '</div>';
    html += '<div class="chip-row" style="margin-top:14px">';
    html += '<span class="chip ' + elClass(r.dayMaster.element) + '">일간 ' + esc(r.dayMaster.stemHanja) + ' ' + esc(r.dayMaster.stemKo) + ' · ' + esc(r.dayMaster.element) + ' · ' + esc(r.dayMaster.yinYang) + '</span>';
    html += '<span class="chip">' + esc(p.day.hanja) + ' 일주</span>';
    html += '<span class="chip">' + esc(r.basis.daeunDirection) + ' 대운</span>';
    if (a) html += '<span class="chip">월령 ' + esc(a.season.branchKo) + '월 · ' + esc(a.season.label) + '</span>';
    html += '</div>';
    html += '<div class="ohaeng-legend" aria-label="오행 색 범례">' +
      '<span class="ol-mok"><b>木</b> 목</span><span class="ol-hwa"><b>火</b> 화</span><span class="ol-to"><b>土</b> 토</span>' +
      '<span class="ol-geum"><b>金</b> 금</span><span class="ol-su"><b>水</b> 수</span></div>';
    html += '<p class="notice" style="margin-top:10px">' + esc(r.basis.stageNote) + ' · 지장간은 여기→중기→정기 순으로 표시했습니다.</p>';
    html += '</div>';
    return html;
  }

  /* 오행 개수 vs 실제 세력 */
  function elementCard(r, a) {
    var total = r.counts.total;
    var html = '<div class="card">';
    html += '<div class="card-title"><h2>오행 · 음양 분포</h2><span class="hint">단순 개수 vs 실제 세력</span></div>';

    if (a) {
      html += '<div class="power-legend"><span><i class="lg-thin"></i>글자 단순 개수</span><span><i class="lg-thick"></i>실제 세력(월령·통근·합충 반영)</span></div>';
      html += '<div class="power-bars">';
      a.elementPower.forEach(function (e) {
        var c = r.counts.elements[e.element] || 0;
        html += '<div class="power-row">';
        html += '<span class="name ' + tc(e.element) + '">' + e.element + ' ' + e.hanja + '<small>' + esc(e.state) + '</small></span>';
        html += '<span class="pbar thin bar-' + MR.ELEMENT_COLOR[e.element] + '"><span style="width:' + (total ? c / total * 100 : 0) + '%"></span></span>';
        html += '<span class="pval">' + c + '자 · ' + pct1(e.countPct) + '</span>';
        html += '<span class="pbar bar-' + MR.ELEMENT_COLOR[e.element] + '"><span style="width:' + e.ratio + '%"></span></span>';
        html += '<span class="pval strong">' + pct1(e.ratio) + '</span>';
        html += '</div>';
      });
      html += '</div>';
      html += '<div class="state-row">';
      ELS.forEach(function (el) {
        html += '<span class="state-chip ' + elClass(el) + '">' + el + ' ' + EL_HANJA[el] + ' · ' + a.season.states[el] + '</span>';
      });
      html += '</div>';
      html += '<p class="notice">계절(월지 ' + esc(a.season.branchKo) + '월, ' + esc(a.season.label) + ') 기준 왕상휴수사 → ' + esc(a.basis.powerModel) + '.</p>';
    } else {
      html += '<div class="element-bars">';
      MR.ELEMENTS.forEach(function (el) {
        var c = r.counts.elements[el];
        var pct = total ? Math.round(c / total * 100) : 0;
        html += '<div class="elem-row"><span class="name ' + tc(el) + '">' + el + ' ' + MR.ELEMENT_HANJA[el] + '</span>' +
          '<span class="bar bar-' + MR.ELEMENT_COLOR[el] + '"><span style="width:' + (total ? (c / total * 100) : 0) + '%"></span></span>' +
          '<span class="count">' + c + ' <small style="color:var(--muted)">(' + pct + '%)</small></span></div>';
      });
      html += '</div>';
    }

    html += '<div class="yy-split">';
    html += '<div class="seg-box">양(陽) <b>' + r.counts.yinYang['양'] + '</b>개</div>';
    html += '<div class="seg-box">음(陰) <b>' + r.counts.yinYang['음'] + '</b>개</div>';
    html += '<div class="seg-box">글자 합계 <b>' + total + '</b>자</div>';
    html += '</div>';
    html += '<p class="notice">세력 점수는 이 앱이 정의한 상대 지수입니다. 운세 점수나 과학적 확률이 아니며, 학파에 따라 배점이 달라질 수 있습니다.</p>';
    html += '</div>';
    return html;
  }

  /* 오행 상생·상극 관계도 */
  function ohaengDiagram(a) {
    var ratio = {};
    a.elementPower.forEach(function (e) { ratio[e.element] = e.ratio; });
    var cx = 168, cy = 152, R = 98;
    var angles = { 목: -90, 화: -18, 토: 54, 금: 126, 수: 198 };
    var pos = {};
    ELS.forEach(function (el) {
      var rad = angles[el] * Math.PI / 180;
      pos[el] = { x: cx + R * Math.cos(rad), y: cy + R * Math.sin(rad) };
    });
    function trim(a1, b1, ra, rb) {
      var dx = b1.x - a1.x, dy = b1.y - a1.y;
      var d = Math.sqrt(dx * dx + dy * dy) || 1;
      return { x1: a1.x + dx / d * ra, y1: a1.y + dy / d * ra, x2: b1.x - dx / d * rb, y2: b1.y - dy / d * rb };
    }
    var svg = '<svg viewBox="0 0 336 300" class="ohaeng-svg" role="img" aria-label="오행 상생상극 관계도">';
    svg += '<defs>';
    ELS.forEach(function (el) {
      svg += '<marker id="arw-' + MR.ELEMENT_COLOR[el] + '" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="4.5" markerHeight="4.5" orient="auto">' +
        '<path d="M0,0 L10,5 L0,10 z" class="arw arw-' + MR.ELEMENT_COLOR[el] + '"/></marker>';
    });
    svg += '</defs>';

    /* 상생: 오행 순환(실선) */
    ELS.forEach(function (el) {
      var next = { 목: '화', 화: '토', 토: '금', 금: '수', 수: '목' }[el];
      var t = trim(pos[el], pos[next], 27, 29);
      svg += '<line x1="' + t.x1.toFixed(1) + '" y1="' + t.y1.toFixed(1) + '" x2="' + t.x2.toFixed(1) + '" y2="' + t.y2.toFixed(1) +
        '" class="edge-gen t-el-' + MR.ELEMENT_COLOR[el] + '" stroke-width="' + (1.2 + Math.min(ratio[el], 40) / 18).toFixed(1) + '" marker-end="url(#arw-' + MR.ELEMENT_COLOR[el] + ')"><title>' + el + ' → ' + next + ' 상생</title></line>';
    });
    /* 상극: 별 모양(점선) */
    var ctl = { 목: '토', 토: '수', 수: '화', 화: '금', 금: '목' };
    ELS.forEach(function (el) {
      var to = ctl[el];
      var t = trim(pos[el], pos[to], 27, 29);
      svg += '<line x1="' + t.x1.toFixed(1) + '" y1="' + t.y1.toFixed(1) + '" x2="' + t.x2.toFixed(1) + '" y2="' + t.y2.toFixed(1) +
        '" class="edge-ctl t-el-' + MR.ELEMENT_COLOR[el] + '" stroke-width="1" marker-end="url(#arw-' + MR.ELEMENT_COLOR[el] + ')"><title>' + el + ' → ' + to + ' 상극</title></line>';
    });
    /* 노드 */
    ELS.forEach(function (el) {
      var p = pos[el];
      var r = 21 + Math.min(ratio[el], 40) / 8;
      svg += '<circle cx="' + p.x.toFixed(1) + '" cy="' + p.y.toFixed(1) + '" r="' + r.toFixed(1) + '" class="node node-' + MR.ELEMENT_COLOR[el] + '"/>';
      svg += '<text x="' + p.x.toFixed(1) + '" y="' + (p.y - 1).toFixed(1) + '" class="node-hanja t-' + MR.ELEMENT_COLOR[el] + '">' + EL_HANJA[el] + '</text>';
      svg += '<text x="' + p.x.toFixed(1) + '" y="' + (p.y + 12).toFixed(1) + '" class="node-sub">' + el + ' ' + pct1(ratio[el]) + '</text>';
    });
    svg += '</svg>';

    var html = '<div class="card">';
    html += '<div class="card-title"><h2>오행 상생 · 상극 관계도</h2><span class="hint">원 크기 = 실제 세력</span></div>';
    html += '<div class="diagram-wrap">' + svg + '</div>';
    html += '<div class="legend">' +
      '<span><i class="lg-line"></i>상생(실선)</span>' +
      '<span><i class="lg-line dashed"></i>상극(점선)</span>' +
      '<span>화살표 방향으로 기운이 흐름</span></div>';
    html += '<p class="notice">' + esc(a.saenggeuk.notes[0]) + '. 상생·상극의 세기는 실제 세력 비중을 반영합니다.</p>';
    html += '</div>';
    return html;
  }

  /* 합충형파해 관계도 */
  function relationVisualCard(a) {
    var pillars = a.pillars;
    var n = pillars.length;
    var W = 380, top = 62, bottom = 158, boxW = 54, boxH = 38;
    var margin = 30;
    var step = n > 1 ? (W - margin * 2 - boxW) / (n - 1) : 0;
    var xs = [];
    for (var i = 0; i < n; i++) xs.push(margin + boxW / 2 + i * step);

    var rel = a.relations;
    var edges = [];
    rel.stemHap.forEach(function (h) {
      edges.push({ row: 'stem', a: h.positions[0], b: h.positions[1], type: '합', cls: 'hap', label: '합' });
    });
    function branchEdge(h, label) {
      var ps = h.positions.slice().sort(function (x, y) { return x - y; });
      edges.push({ row: 'branch', a: ps[0], b: ps[ps.length - 1], type: h.type, cls: REL_STYLE[h.type].key, label: label });
    }
    rel.samhap.forEach(function (h) { branchEdge(h, h.type); });
    rel.banghap.forEach(function (h) { branchEdge(h, '방합'); });
    rel.yukhap.forEach(function (h) { branchEdge(h, '육합'); });
    rel.chung.forEach(function (h) { branchEdge(h, '충'); });
    rel.hyeong.forEach(function (h) { branchEdge(h, '형'); });
    rel.pa.forEach(function (h) { branchEdge(h, '파'); });
    rel.hae.forEach(function (h) { branchEdge(h, '해'); });

    var svg = '<svg viewBox="0 0 380 250" class="rel-svg" role="img" aria-label="천간·지지 합충형파해 관계도">';
    /* 행 라벨 */
    svg += '<text x="10" y="' + (top + 4) + '" class="row-lab">천간</text>';
    svg += '<text x="10" y="' + (bottom + 4) + '" class="row-lab">지지</text>';

    /* 엣지 */
    var bulgeSeen = {};
    edges.forEach(function (e, idx) {
      var y0 = e.row === 'stem' ? top - boxH / 2 - 2 : bottom + boxH / 2 + 2;
      var x1 = xs[e.a], x2 = xs[e.b];
      var key = e.row + ':' + e.a + ':' + e.b;
      bulgeSeen[key] = (bulgeSeen[key] || 0) + 1;
      var bulge = (e.row === 'stem' ? -1 : 1) * (16 + bulgeSeen[key] * 10 + Math.abs(x2 - x1) * 0.06);
      var cx = (x1 + x2) / 2;
      var cy = y0 + bulge;
      var path = 'M ' + x1.toFixed(1) + ' ' + y0.toFixed(1) + ' Q ' + cx.toFixed(1) + ' ' + cy.toFixed(1) + ' ' + x2.toFixed(1) + ' ' + y0.toFixed(1);
      svg += '<path d="' + path + '" class="rel-edge edge-' + e.cls + '" fill="none"><title>' + esc(e.label) + '</title></path>';
      svg += '<text x="' + cx.toFixed(1) + '" y="' + (cy + (e.row === 'stem' ? -2 : 10)).toFixed(1) + '" class="rel-lab t-' + e.cls + '">' + esc(e.label) + '</text>';
    });

    /* 박스 */
    pillars.forEach(function (p, idx) {
      var x = xs[idx];
      function box(y, ch, ko, el) {
        return '<g><rect x="' + (x - boxW / 2).toFixed(1) + '" y="' + (y - boxH / 2).toFixed(1) + '" width="' + boxW + '" height="' + boxH + '" rx="8" class="rel-box box-' + MR.ELEMENT_COLOR[el] + '"/>' +
          '<text x="' + x.toFixed(1) + '" y="' + (y - 2).toFixed(1) + '" class="rel-hanja t-' + MR.ELEMENT_COLOR[el] + '">' + ch + '</text>' +
          '<text x="' + x.toFixed(1) + '" y="' + (y + 13).toFixed(1) + '" class="rel-ko">' + ko + '</text></g>';
      }
      svg += box(top, p.stemHanja, p.stemKo, p.stemEl);
      svg += box(bottom, p.branchHanja, p.branchKo, p.branchEl);
      svg += '<text x="' + x.toFixed(1) + '" y="' + (top - boxH / 2 - 8).toFixed(1) + '" class="col-lab">' + p.pos + '</text>';
    });
    svg += '</svg>';

    var counts = {};
    ['stemHap', 'samhap', 'banghap', 'yukhap', 'chung', 'hyeong', 'pa', 'hae'].forEach(function (k) {
      var arr = rel[k] || [];
      arr.forEach(function (x) { counts[x.type] = (counts[x.type] || 0) + 1; });
    });
    var summary = Object.keys(counts).map(function (k) { return k + ' ' + counts[k]; }).join(' · ');

    var html = '<div class="card">';
    html += '<div class="card-title"><h2>합 · 충 · 형 · 파 · 해 관계도</h2><span class="hint">' + (edges.length ? esc(summary) : '탐지된 관계 없음') + '</span></div>';
    if (!edges.length) {
      html += '<p class="notice">천간합·지지합·충·형·파·해가 탐지되지 않았습니다. 관계가 없다는 것 자체가 구조의 특징입니다.</p>';
    } else {
      html += '<div class="diagram-wrap">' + svg + '</div>';
      html += '<div class="legend">' +
        '<span><i class="lg-dot hap"></i>합</span><span><i class="lg-dot chung"></i>충</span><span><i class="lg-dot hyeong"></i>형</span>' +
        '<span><i class="lg-dot pa"></i>파</span><span><i class="lg-dot hae"></i>해</span></div>';
    }
    html += '</div>';
    return html;
  }

  /* 득령·득지·득세 */
  function deukCard(a) {
    var st = a.strength;
    function tile(d, max, name) {
      return '<div class="deuk ' + (d.ok ? 'on' : 'off') + '">' +
        '<div class="deuk-head"><span class="deuk-name">' + name + '</span><span class="deuk-flag">' + esc(d.label) + '</span></div>' +
        '<div class="deuk-score">' + d.score + '<small>/' + max + '</small></div>' +
        '<div class="deuk-reason">' + esc(d.reason) + '</div></div>';
    }
    var html = '<div class="card">';
    html += '<div class="card-title"><h2>득령 · 득지 · 득세</h2><span class="hint">정통 3요소 판정</span></div>';
    html += '<div class="deuk-grid">';
    html += tile(st.deukryeong, 40, '득령 (월령)');
    html += tile(st.deukji, 25, '득지 (일지 통근)');
    html += tile(st.deukse, 35, '득세 (비겁·인성)');
    html += '</div>';
    html += '<p class="notice">득령 40 + 득지 25 + 득세 35 = 100점 만점. 60점 이상 신강, 45~59 중화, 44 이하 신약으로 봅니다(이 앱 기준).</p>';
    html += '</div>';
    return html;
  }

  /* 신강·신약 */
  function strengthCard(a) {
    var st = a.strength;
    var g = st.groups;
    var html = '<div class="card">';
    html += '<div class="card-title"><h2>신강 · 신약 판정</h2><span class="hint">두 방식 비교</span></div>';

    /* 미터 */
    html += '<div class="meter">';
    html += '<div class="meter-track">' +
      '<span class="mz z-taeyak" style="width:28%">태약</span>' +
      '<span class="mz z-yak" style="width:17%">신약</span>' +
      '<span class="mz z-junghwa" style="width:15%">중화</span>' +
      '<span class="mz z-gang" style="width:18%">신강</span>' +
      '<span class="mz z-taewang" style="width:22%">태왕</span></div>';
    html += '<div class="pin pin-trad" style="left:' + st.traditional.score + '%"><span>정통 ' + st.traditional.score + '</span></div>';
    html += '<div class="pin pin-modern" style="left:' + st.modern.ratio + '%"><span>현대 ' + pct1(st.modern.ratio) + '</span></div>';
    html += '</div>';

    html += '<div class="table-wrap"><table class="data fit"><thead><tr><th>판정 방식</th><th>값</th><th>결론</th></tr></thead><tbody>';
    html += '<tr class="is-current"><td>정통 3요소 (득령·득지·득세)</td><td class="num">' + st.traditional.score + ' / 100</td><td><b>' + esc(st.traditional.label) + '</b></td></tr>';
    html += '<tr><td>현대 세력 비례 (비겁+인성)</td><td class="num">' + pct1(st.modern.ratio) + '</td><td><b>' + esc(st.modern.label) + '</b></td></tr>';
    html += '</tbody></table></div>';
    html += '<p class="notice">' + (st.agree
      ? '두 방식이 같은 결론(' + esc(st.traditional.label) + ')을 냈습니다.'
      : '두 방식이 갈립니다(정통 ' + esc(st.traditional.label) + ' / 현대 ' + esc(st.modern.label) + '). 정통 판정을 기준으로 용신을 제시하되, 현대 기준의 대안도 함께 표시합니다.') + '</p>';

    /* 십성 그룹 세력 */
    var groups = [
      ['비겁', g.biGyeop], ['인성', g.inSeong], ['식상', g.sikSang], ['재성', g.jaeSeong], ['관성', g.gwanSeong]
    ];
    html += '<div class="sep-title">십성 그룹별 실제 세력</div>';
    html += '<div class="group-bars">';
    groups.forEach(function (row) {
      html += '<div class="group-row"><span class="gk">' + row[0] + '</span>' +
        '<span class="pbar bar-' + MR.ELEMENT_COLOR[row[1].element] + '"><span style="width:' + Math.min(row[1].ratio, 100) + '%"></span></span>' +
        '<span class="pval">' + row[1].element + ' ' + pct1(row[1].ratio) + '</span></div>';
    });
    html += '</div>';

    if (a.jonggyeok && a.jonggyeok.candidate) {
      html += '<div class="callout">';
      html += '<div class="callout-title">종격 후보 · ' + esc(a.jonggyeok.type) + ' ' + gradeBadge(a.jonggyeok.strength) + '</div>';
      html += '<ul class="plain">' + a.jonggyeok.conditions.map(function (c) { return '<li>' + esc(c) + '</li>'; }).join('') + '</ul>';
      html += '<ul class="plain dim">' + a.jonggyeok.caveats.map(function (c) { return '<li>' + esc(c) + '</li>'; }).join('') + '</ul>';
      html += '</div>';
    } else {
      html += '<p class="notice">종격(從格) 성립 조건(일간 무근 + 세력이 한쪽으로 쏠림)에 해당하지 않아 정격(正格)으로 봅니다.</p>';
    }
    html += '<p class="notice">신강·신약은 학파마다 기준이 다릅니다. 이 앱은 두 방식을 함께 보여 주고, 어느 쪽도 확정값으로 제시하지 않습니다.</p>';
    html += '</div>';
    return html;
  }

  /* 격국 */
  function gyeokCard(a) {
    var g = a.gyeokguk;
    var html = '<div class="card">';
    html += '<div class="card-title"><h2>격국</h2><span class="hint">자평진전식 · 월지 본기·투간</span></div>';
    html += '<div class="gyeok-head"><div class="gyeok-name">' + esc(g.name) + ' <small>' + esc(g.hanja) + '</small></div>' + gradeBadge(g.strength) + '</div>';
    html += '<p class="gyeok-basis">' + esc(g.basis) + '</p>';
    html += '<div class="kv compact">';
    html += '<div class="row"><span class="k">월지</span><span class="v">' + esc(g.monthBranch) + ' (' + esc(g.monthHanja) + ') · 본기 ' + esc(g.mainStem) + ' · ' + esc(g.mainRole) + '</span></div>';
    html += '<div class="row"><span class="k">본기 십성</span><span class="v">' + esc(g.mainTenGod) + '</span></div>';
    html += '</div>';
    if (g.detail.length) html += '<ul class="plain">' + g.detail.map(function (d) { return '<li>' + esc(d) + '</li>'; }).join('') + '</ul>';

    html += '<div class="two-col">';
    html += '<div class="col-box"><div class="col-title good">성격(成格) 요인</div><ul class="plain">' + g.support.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ul></div>';
    html += '<div class="col-box"><div class="col-title bad">파격(破格) 요인</div><ul class="plain">' + (g.breaks.length ? g.breaks.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') : '<li>규칙 기준으로 뚜렷한 파격 요인 없음</li>') + '</ul></div>';
    html += '</div>';

    if (g.alternatives.length) {
      html += '<div class="sep-title">다른 학파·다른 해석의 격 후보</div>';
      html += '<div class="alt-list">';
      g.alternatives.forEach(function (alt) {
        html += '<div class="alt"><div class="alt-name">' + esc(alt.name) + ' ' + gradeBadge(alt.strength) + '</div><div class="alt-reason">' + esc(alt.reason) + '</div></div>';
      });
      html += '</div>';
    }
    if (g.special && g.special.length) {
      html += '<div class="callout"><div class="callout-title">특격 · 외격 후보</div><ul class="plain">' + g.special.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ul></div>';
    }
    html += '<ul class="plain dim">' + (g.caveats || []).map(function (c) { return '<li>' + esc(c) + '</li>'; }).join('') + '</ul>';
    html += '</div>';
    return html;
  }

  /* 용신 후보 */
  function yongsinBlock(kind, title, desc, y, extra) {
    if (!y) return '';
    var html = '<div class="yong-block">';
    html += '<div class="yong-head"><div class="yong-title">' + title + '</div>' + gradeBadge(y.strength) + '</div>';
    html += '<div class="yong-main">' + elementChip(y.element, EL_HANJA[y.element] + ' ' + y.element) +
      ' <span class="yong-god">' + esc(y.tenGod) + '</span>' + (extra || '') + '</div>';
    html += '<div class="yong-desc">' + esc(desc) + '</div>';
    if (y.reasons && y.reasons.length) html += '<ul class="plain">' + y.reasons.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>';
    if (y.alternatives && y.alternatives.length) {
      html += '<div class="alt-inline">대안: ' + y.alternatives.map(function (al) {
        return elementChip(al.element, EL_HANJA[al.element] + ' ' + al.element) + '<span class="dim"> ' + esc(al.reason) + '</span>';
      }).join(' / ') + '</div>';
    }
    if (y.helpers) {
      html += '<div class="helper-row">';
      html += '<span class="helper"><b>희신</b> ' + elementChip(y.helpers.hee.element, EL_HANJA[y.helpers.hee.element] + ' ' + y.helpers.hee.element) + '</span>';
      html += '<span class="helper"><b>기신</b> ' + elementChip(y.helpers.gi.element, EL_HANJA[y.helpers.gi.element] + ' ' + y.helpers.gi.element) + '</span>';
      html += '<span class="helper"><b>구신</b> ' + elementChip(y.helpers.gu.element, EL_HANJA[y.helpers.gu.element] + ' ' + y.helpers.gu.element) + '</span>';
      html += '<span class="helper"><b>한신</b> ' + y.helpers.han.map(function (h) { return elementChip(h.element, EL_HANJA[h.element]); }).join('') + '</span>';
      html += '</div>';
    }
    if (y.redTeam && y.redTeam.length) {
      html += '<div class="redteam"><div class="rt-title">반대 가능성 (Red Team)</div><ul class="plain">' + y.redTeam.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>';
    }
    html += '</div>';
    return html;
  }

  function yongsinCard(a) {
    var y = a.yongsin;
    var html = '<div class="card">';
    html += '<div class="card-title"><h2>용신 · 희신 · 기신 후보</h2><span class="hint">세 관점 + 반대 가능성</span></div>';
    html += '<div class="consensus ' + (y.consensus.same ? 'same' : 'diff') + '">' + esc(y.consensus.note) + '</div>';
    html += yongsinBlock('eokbu', '억부용신 (抑扶)', '일간의 강약을 기준으로 필요를 정하는 방식 — 자평진전 계열의 중심 논리.', y.eokbu);
    html += yongsinBlock('johu', '조후용신 (調候)', '계절의 한난조습을 기준으로 정하는 방식 — 궁통보감 계열. 현재 월령: ' +
      esc(y.johu.condition.season) + ' · ' + esc(y.johu.condition.temp) + ' · ' + esc(y.johu.condition.hum) +
      (y.johu.secondary ? ' · 보조 ' + EL_HANJA[y.johu.secondary.element] : ''), y.johu);
    if (y.tonggwan.element) {
      html += yongsinBlock('tonggwan', '통관용신 (通關)', '강하게 맞서는 두 오행 사이를 生으로 이어 주는 방식.', y.tonggwan);
    } else {
      html += '<div class="yong-block"><div class="yong-head"><div class="yong-title">통관용신 (通關)</div>' + gradeBadge('낮음') + '</div>' +
        '<div class="yong-desc">통관이 필요할 만큼 강한 상극이 뚜렷하지 않습니다.</div>' +
        '<ul class="plain">' + y.tonggwan.reasons.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' +
        '<div class="redteam"><div class="rt-title">반대 가능성 (Red Team)</div><ul class="plain">' + y.tonggwan.redTeam.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div></div>';
    }
    html += '<p class="notice">근거 강도는 명리학 체계 안에서 해석이 얼마나 일관되는지를 뜻합니다. 과학적 정확도나 실제 발생 확률이 아닙니다.</p>';
    html += '</div>';
    return html;
  }

  /* 통근·투간 */
  function rootCard(a) {
    var html = '<div class="card">';
    html += '<div class="card-title"><h2>통근 · 투간</h2><span class="hint">천간이 지지에 뿌리내린 정도 / 지장간이 천간에 드러난 정도</span></div>';
    html += '<div class="table-wrap"><table class="data"><thead><tr><th>위치</th><th>천간</th><th>오행</th><th>통근 깊이</th><th>통근한 지지</th></tr></thead><tbody>';
    a.stems.forEach(function (s) {
      var depthTxt = s.rootDepth === '무근' ? '<span class="dim">무근</span>' : s.rootDepth;
      var rootTxt = s.roots.length ? s.roots.map(function (r) {
        return r.branchKo + ' ' + r.role + '(' + r.stemKo + ')';
      }).join(', ') : '<span class="dim">없음</span>';
      html += '<tr' + (s.pos === '일' ? ' class="is-current"' : '') + '><td>' + s.pos + '주</td>' +
        '<td class="hanja ' + tc(s.element) + '">' + s.stemHanja + ' <small>' + s.stemKo + '</small></td>' +
        '<td>' + esc(s.element) + '</td><td>' + depthTxt + '</td><td>' + rootTxt + '</td></tr>';
    });
    html += '</tbody></table></div>';
    html += '<p class="notice table-hint">표가 화면보다 넓으면 좌우로 밀어서 볼 수 있습니다.</p>';
    html += '<div class="sep-title">지장간 → 천간 투출</div>';
    if (a.transparency.length) {
      html += '<div class="trans-list">';
      a.transparency.forEach(function (t) {
        html += '<div class="trans"><span class="t-from">' + t.branchPos + '주 ' + t.branchKo + ' ' + t.role + ' ' + t.stemKo + '</span>' +
          '<span class="t-arrow">→</span><span class="t-to">' + t.stemPos + '주 ' + t.stemKo + '</span></div>';
      });
      html += '</div>';
    } else {
      html += '<p class="notice">천간에 드러난 지장간이 없습니다. 월지의 기운이 천간으로 나오지 않아 격을 잡을 때 본기 십성에 의존합니다.</p>';
    }
    html += '<p class="notice">통근은 같은 오행의 지장간이 지지에 있는지를 봅니다(동일 천간만 인정하는 학파도 있음). 깊이는 정기 &gt; 중기 &gt; 여기 순입니다.</p>';
    html += '</div>';
    return html;
  }

  /* 관계 상세 */
  function relationDetailCard(a) {
    var rel = a.relations;
    var rows = [];
    rel.stemHap.forEach(function (h) {
      rows.push({ type: '천간합', name: h.name, pos: h.posText, detail: '화 ' + EL_HANJA[h.to] + '(' + h.to + ') · ' + h.jahwa, why: h.reasons.join(' · ') });
    });
    rel.samhap.concat(rel.banghap, rel.yukhap).forEach(function (h) {
      rows.push({ type: h.type, name: h.name.replace(/^(삼합|반합|방합) /, ''), pos: h.posText, detail: '화 ' + EL_HANJA[h.to] + '(' + h.to + ') · ' + h.jahwa, why: h.reasons.join(' · ') });
    });
    rel.chung.forEach(function (h) { rows.push({ type: '충', name: h.name, pos: h.posText, detail: '충돌·이동', why: '서로 정면으로 부딪혀 한쪽이 상한다고 봄' }); });
    rel.hyeong.forEach(function (h) { rows.push({ type: '형', name: h.name, detail: h.samhyeong ? '삼형 완성' : '형', pos: h.posText, why: '관계의 마찰·수술·법적 분쟁 등으로 해석' }); });
    rel.pa.forEach(function (h) { rows.push({ type: '파', name: h.name, pos: h.posText, detail: '파(破)', why: '합을 깨거나 관계를 어긋나게 함' }); });
    rel.hae.forEach(function (h) { rows.push({ type: '해', name: h.name, pos: h.posText, detail: '해(害)', why: '은근한 방해·배신으로 해석' }); });

    var html = '<div class="card">';
    html += '<div class="card-title"><h2>합 · 충 · 형 · 파 · 해 상세</h2><span class="hint">위치와 작용</span></div>';
    if (!rows.length) {
      html += '<p class="notice">탐지된 관계가 없습니다.</p>';
    } else {
      html += '<div class="table-wrap"><table class="data"><thead><tr><th>종류</th><th>관계</th><th>위치</th><th>성립</th><th>작용</th></tr></thead><tbody>';
      rows.forEach(function (r) {
        html += '<tr><td>' + relBadge(r.type) + '</td><td>' + esc(r.name) + '</td><td>' + esc(r.pos) + '</td>' +
          '<td>' + esc(r.detail) + '</td><td class="wrap">' + esc(r.why) + '</td></tr>';
      });
      html += '</tbody></table></div>';
      html += '<p class="notice table-hint">표가 화면보다 넓으면 좌우로 밀어서 볼 수 있습니다.</p>';
    }
    if (rel.overlaps.length) {
      html += '<div class="callout"><div class="callout-title">겹치는 관계</div><ul class="plain">' + rel.overlaps.map(function (o) { return '<li>' + esc(o) + '</li>'; }).join('') + '</ul></div>';
    }
    html += '<p class="notice">합화 성립은 인접 여부와 월령의 지원을 기준으로 판정했습니다. 합이 성립하면 충·형보다 우선한다고 보는 학파와, 충이 합을 깬다고 보는 학파가 있습니다.</p>';
    html += '</div>';
    return html;
  }

  /* 생극제화 */
  function saenggeukCard(a) {
    var sg = a.saenggeuk;
    var html = '<div class="card">';
    html += '<div class="card-title"><h2>생극제화 흐름</h2><span class="hint">실제 세력 기준</span></div>';
    html += '<div class="flow-list">';
    sg.flows.forEach(function (f) {
      html += '<div class="flow"><span class="ftag gen">생</span><span class="ftext">' + esc(f.text) + '</span></div>';
    });
    sg.geuk.forEach(function (f) {
      html += '<div class="flow"><span class="ftag ctl">극</span><span class="ftext">' + esc(f.text) + '</span></div>';
    });
    html += '</div>';
    html += '<ul class="plain">' + sg.notes.map(function (n) { return '<li>' + esc(n) + '</li>'; }).join('') + '</ul>';
    html += '<p class="notice">제화(制化)는 극하는 오행이 또 다른 오행에 제어되어 극의 작용이 완화되는 것을 뜻합니다.</p>';
    html += '</div>';
    return html;
  }

  /* 출생시간 미상 */
  function unknownCard(a) {
    if (!a.threePillar) return '';
    var u = a.unknownTime;
    var html = '<div class="card" id="threePillarCard">';
    html += '<div class="card-title"><h2>출생시간 미상 · 삼주 분석</h2><span class="badge soon">시주 없음</span></div>';
    html += '<p class="notice" style="margin-top:0">시주 없이 년·월·일 세 기둥만으로 계산했습니다. 아래는 시주 12가지를 각각 가정했을 때 판정이 어떻게 달라지는지 보여 주는 민감도입니다.</p>';
    html += '<div class="consensus ' + (u.consistent ? 'same' : 'diff') + '">' + esc(u.note) + '</div>';
    html += '<div class="dist">';
    u.verdictList.forEach(function (v) {
      html += '<span class="dist-item"><b>' + esc(v.verdict) + '</b> ' + v.count + '개 시주</span>';
    });
    html += '</div>';
    html += '<details class="basis"><summary>시주 12가지 가정별 판정 보기</summary><div class="basis-body">';
    html += '<div class="table-wrap"><table class="data"><thead><tr><th>시주</th><th>신강·신약</th><th>비겁+인성</th><th>억부용신</th></tr></thead><tbody>';
    u.rows.forEach(function (r) {
      html += '<tr><td class="hanja">' + r.stemHanja + r.branchHanja + ' <small>' + r.pillar + '</small></td>' +
        '<td>' + esc(r.verdict) + '</td><td class="num">' + pct1(r.allyRatio) + '</td><td>' + esc(r.yongsin) + '</td></tr>';
    });
    html += '</tbody></table></div>';
    html += '<p class="notice">시주가 바뀌면 시지와의 합·충·형·파·해도 새로 생기거나 사라집니다. 위 판정에는 그 변화도 반영되어 있습니다.</p>';
    html += '</div></details>';
    html += '<p class="notice">시주를 모르는 상태에서는 신강·신약과 용신을 확정하지 말고, 위 분포를 참고해 후보로만 보세요.</p>';
    html += '</div>';
    return html;
  }

  /* 십성 구성표 */
  function tenGodCard(r) {
    var html = '<div class="card" id="card-tengods">';
    html += '<div class="card-title"><h2>십성 구성표</h2><span class="hint">일간 ' + esc(r.dayMaster.stemHanja) + ' 기준</span></div>';
    html += '<div class="table-wrap"><table class="data"><thead><tr><th>구분</th><th>천간</th><th>천간 십성</th><th>지지</th><th>지지 십성</th></tr></thead><tbody>';
    r.tenGods.forEach(function (t) {
      var st = MR.STEMS[t.stem];
      var br = MR.BRANCHES[t.branch];
      html += '<tr' + (t.pos === '일' ? ' class="is-current"' : '') + '><td>' + t.pos + '주</td>' +
        '<td class="hanja ' + tc(st.el) + '">' + st.hanja + ' <small>' + st.ko + '</small></td>' +
        '<td>' + esc(t.stemGod) + '</td>' +
        '<td class="hanja ' + tc(br.el) + '">' + br.hanja + ' <small>' + br.ko + '</small></td>' +
        '<td>' + esc(t.branchGod) + '</td></tr>';
    });
    html += '</tbody></table></div>';
    html += '<p class="notice table-hint">표가 화면보다 넓으면 좌우로 밀어서 볼 수 있습니다.</p>';
    html += '<p class="notice">지지 십성은 지장간의 정기(正氣)를 기준으로 표시했습니다.</p>';
    html += '</div>';
    return html;
  }

  /* 지장간 */
  function hiddenCard(r) {
    var html = '<div class="card">';
    html += '<div class="card-title"><h2>지장간 상세표</h2><span class="hint">' + esc(r.basis.hiddenNote) + '</span></div>';
    html += '<div class="table-wrap"><table class="data"><thead><tr><th>구분</th><th>지지</th><th>지장간</th><th>역할</th><th>일수</th><th>십성</th></tr></thead><tbody>';
    r.hiddenStems.forEach(function (h) {
      h.items.forEach(function (it, idx) {
        html += '<tr><td>' + (idx === 0 ? h.pos + '주' : '') + '</td>' +
          '<td>' + (idx === 0 ? h.branchHanja + ' ' + h.branchKo : '') + '</td>' +
          '<td class="hanja ' + tc(it.element) + '">' + it.stemHanja + ' <small>' + it.stemKo + '</small></td>' +
          '<td>' + esc(it.role) + '</td><td class="num">' + it.days + '일</td><td>' + esc(it.tenGod) + '</td></tr>';
      });
    });
    html += '</tbody></table></div>';
    html += '<p class="notice table-hint">표가 화면보다 넓으면 좌우로 밀어서 볼 수 있습니다.</p>';
    html += '</div>';
    return html;
  }

  /* 십이운성·신살 */
  function stageSinsalCard(r) {
    var html = '<div class="card">';
    html += '<div class="card-title"><h2>십이운성 · 십이신살</h2></div>';
    html += '<div class="table-wrap"><table class="data"><thead><tr><th>구분</th><th>지지</th><th>십이운성</th><th>십이신살<small style="color:var(--muted)"> 년지/일지 기준</small></th></tr></thead><tbody>';
    r.stages.forEach(function (s, i) {
      var sn = r.sinsal.rows[i];
      html += '<tr><td>' + s.pos + '주</td><td class="hanja">' + s.branchHanja + ' <small>' + s.branchKo + '</small></td>' +
        '<td>' + s.stage + ' <small style="color:var(--muted)">' + s.stageHanja + '</small></td>' +
        '<td>' + esc(sn.byYear.ko) + ' <small style="color:var(--muted)">' + sn.byYear.hanja + '</small><br>' +
        '<small style="color:var(--muted)">' + esc(sn.byDay.ko) + ' ' + sn.byDay.hanja + '</small></td></tr>';
    });
    html += '</tbody></table></div>';
    html += '<p class="notice">' + esc(r.basis.sinsalNote) + ' · 신살은 해석의 근거 강도가 낮은 편이라 참고로만 봅니다.</p>';
    html += '</div>';
    return html;
  }

  /* 대운 */
  function daeunCard(r) {
    var html = '<div class="card">';
    html += '<div class="card-title"><h2>대운</h2><span class="hint">' + esc(r.basis.daeunDirection) + ' · 대운수 ' + r.daeun.years + '</span></div>';
    html += '<div class="kv" style="margin-bottom:14px">';
    html += '<div class="row"><span class="k">순행·역행</span><span class="v"><b>' + esc(r.basis.daeunDirection) + '</b> — ' + esc(r.basis.daeunDirectionNote) + '</span></div>';
    html += '<div class="row"><span class="k">대운 기산</span><span class="v">출생 후 <b>' + esc(r.basis.daeunYears) + '</b> · 대운수 <b>' + r.daeun.years + '</b></span></div>';
    html += '<div class="row"><span class="k">기준 절입</span><span class="v">' + esc(r.basis.daeunAnchor || '-') + ' (' + esc(r.basis.daeunStartDiff) + ')</span></div>';
    html += '</div>';
    html += '<div class="daeun-strip">';
    r.daeun.list.forEach(function (d) {
      html += '<div class="daeun-item"><div class="age">' + d.age + '세~</div>' +
        '<div class="gz">' + d.hanja + '<small>' + d.ko + '</small></div>' +
        '<div class="god">' + esc(d.stemGod) + '</div>' +
        '<div class="age">' + d.startYear + '년</div></div>';
    });
    html += '</div>';
    html += '<p class="notice">' + esc(r.basis.daeunRule) + ' · 대운 간지는 월주에서 순행/역행으로 이어 붙였습니다.</p>';
    html += '</div>';
    return html;
  }

  /* 세운·월운·일진 */
  function fortuneCard(r) {
    var html = '<div class="card" id="fortuneTable">';
    html += '<div class="card-title"><h2>세운 · 월운 · 일진</h2><span class="hint">기준 ' + r.input.refDate.year + '-' + pad2(r.input.refDate.month) + '-' + pad2(r.input.refDate.day) + '</span></div>';
    html += '<div class="tabs" role="tablist">';
    html += '<button class="tab active" data-tab="seun" type="button">세운</button>';
    html += '<button class="tab" data-tab="wolun" type="button">월운</button>';
    html += '<button class="tab" data-tab="iljin" type="button">일진</button>';
    html += '</div>';

    html += '<div id="tab-seun">';
    html += '<div class="table-wrap"><table class="data"><thead><tr><th>연도</th><th>나이</th><th>세운</th><th>천간 십성</th><th>지지 십성</th><th>입춘</th></tr></thead><tbody>';
    r.seun.forEach(function (s) {
      html += '<tr' + (s.current ? ' class="is-current"' : '') + '><td>' + s.year + (s.current ? ' <span class="badge">올해</span>' : '') + '</td>' +
        '<td class="num">' + s.age + '</td><td class="hanja">' + s.hanja + ' <small>' + s.ko + '</small></td>' +
        '<td>' + esc(s.stemGod) + '</td><td>' + esc(s.branchGod) + '</td><td class="num">' + esc(s.ipchun) + '</td></tr>';
    });
    html += '</tbody></table></div><p class="notice table-hint">표가 화면보다 넓으면 좌우로 밀어서 볼 수 있습니다.</p><p class="notice">세운은 입춘을 기준으로 바뀝니다. 나이는 출생 연도 기준 근사값입니다.</p></div>';

    html += '<div id="tab-wolun" hidden>';
    html += '<div class="table-wrap"><table class="data"><thead><tr><th>절기</th><th>절입 시각</th><th>월운</th><th>천간 십성</th><th>지지 십성</th></tr></thead><tbody>';
    r.wolun.forEach(function (w) {
      html += '<tr><td>' + esc(w.name) + ' <small style="color:var(--muted)">' + w.hanja + '</small></td>' +
        '<td class="num">' + esc(w.start) + '</td><td class="hanja">' + w.hanjaGanzi + ' <small>' + w.ko + '</small></td>' +
        '<td>' + esc(w.stemGod) + '</td><td>' + esc(w.branchGod) + '</td></tr>';
    });
    html += '</tbody></table></div><p class="notice">월운은 12절 절입 시각에 바뀝니다. 표시된 시각은 한국 표준시입니다.</p></div>';

    html += '<div id="tab-iljin" hidden>';
    html += '<div class="table-wrap"><table class="data"><thead><tr><th>날짜</th><th>요일</th><th>일진</th><th>천간 십성</th></tr></thead><tbody>';
    r.iljin.forEach(function (d) {
      html += '<tr' + (d.current ? ' class="is-current"' : '') + '><td class="num">' + d.date + '</td><td>' + d.weekday + '</td>' +
        '<td class="hanja">' + d.hanja + ' <small>' + d.ko + '</small></td><td>' + esc(d.stemGod) + '</td></tr>';
    });
    html += '</tbody></table></div><p class="notice">기준일부터 7일간의 일진입니다. 일진은 자정(또는 조자시 기준 23시)에 바뀝니다.</p></div>';
    html += '</div>';
    return html;
  }

  /* 계산 근거 */
  function basisCard(r, a) {
    var b = r.basis;
    var html = '<div class="card" id="basisCard">';
    html += '<div class="card-title"><h2>계산 근거</h2><span class="hint">이 결과가 어떻게 나왔는지</span></div>';
    html += '<details class="basis" id="calcBasis" open><summary>적용한 기준과 보정값 전체 보기</summary><div class="basis-body"><div class="kv">';
    var kv = [
      ['엔진', b.engine],
      ['구조 분석', a ? a.basis.engine : '계산하지 못함'],
      ['양력 환산', b.solarDate],
      ['음력', b.lunarDate || '해당 없음'],
      ['적용 표준시', b.timezoneLabel + ' (' + b.appliedOffset + ')'],
      ['서머타임', b.dstApplied ? '적용 (+1시간) · ' + (b.dstNote || '') : '적용 안 함'],
      ['입력 시각', b.wallClock],
      ['세계표준시(UTC)', b.utc],
      ['진태양시 보정', b.tstCorrectionMinutes == null ? '계산 안 함' : b.tstCorrectionMinutes + '분 (경도 ' + b.tstLongitudeCorrection + '분 + 균시차 ' + b.tstEquationOfTime + '분)'],
      ['진태양시', b.tstTime || '-'],
      ['시주·일주 기준 시각', b.effectiveTime + (b.tstApplied ? ' (진태양시 적용)' : ' (표준시)')],
      ['자시 처리', b.jaSiMode],
      ['사주 년도', b.sajuYear + '년 · ' + b.ipchunNote],
      ['입춘 절입', b.ipchun],
      ['월 기준 절입', b.monthTerm + ' ' + b.monthTermTime + ' · ' + b.monthTermNote],
      ['일주 기준', '율리우스일 ' + b.dayJdn],
      ['대운 방향', b.daeunDirection + ' (' + b.daeunDirectionNote + ')'],
      ['대운 기산 차이', b.daeunStartDiff + ' → ' + b.daeunYears + ' (대운수 ' + r.daeun.years + ')'],
      ['대운 기준 절입', b.daeunAnchor || '-'],
      ['ΔT', b.deltatSeconds + '초'],
      ['절기 계산', b.termsSource],
      ['음양력 데이터', b.lunarSource],
      ['지장간', b.hiddenNote],
      ['십이운성', b.stageNote],
      ['십이신살', b.sinsalNote]
    ];
    if (a) {
      kv.push(['세력 모델', a.basis.powerModel]);
      kv.push(['신강·신약 모델', a.basis.strengthModel]);
      kv.push(['격국 기준', a.basis.gyeokgukRule]);
      kv.push(['조후 기준', a.basis.johuRule]);
      kv.push(['월령 조건', a.basis.johuCondition]);
    }
    kv.forEach(function (row) {
      html += '<div class="row"><span class="k">' + esc(row[0]) + '</span><span class="v">' + esc(row[1]) + '</span></div>';
    });
    html += '</div>';
    if (a) {
      html += '<ul class="plain dim" style="margin-top:12px">' + a.basis.notes.map(function (n) { return '<li>' + esc(n) + '</li>'; }).join('') + '</ul>';
    }
    html += '</div></details>';
    html += '</div>';
    return html;
  }

  /* 다음 단계 */
  function nextCard() {
    var html = '<div class="card">';
    html += '<div class="card-title"><h2>이어서 해볼 것</h2><span class="badge done">저장 · 공유 가능</span></div>';
    html += '<p style="font-size:.88rem;color:var(--text-dim)">위의 <b>이 분석 저장</b> 카드에서 결과를 이 기기에 저장하고, 텍스트 복사·PDF·공유 카드로 남길 수 있습니다. <b>운세</b> 탭에서는 큰 흐름과 오늘의 운세를, 홈에서는 궁합 분석과 블라인드 검증을 볼 수 있습니다.</p>';
    html += '<div class="hero-actions"><button class="btn primary" id="againBtn" type="button">다른 사주 계산</button>';
    html += '<button class="btn ghost" id="basisJump" type="button">계산 근거 보기</button></div>';
    html += '</div>';
    return html;
  }

  /* ---------- PHASE 3: 브리핑 · 상세 해석 · HARD ROAST · AI 연결 ---------- */
  var PANELS = ['summary', 'won', 'detail', 'roast', 'fortune'];
  var CAT_INTRO = {
    personality: '원국의 십성 배치부터 봅니다. 타고난 결은 바꾸기 어렵지만, 어디서 힘이 새는지는 알 수 있습니다.',
    strengths: '강점과 약점은 같은 뿌리에서 나옵니다. 무엇을 살리고 무엇을 막을지 정하는 것이 이 장의 목적입니다.',
    love: '배우자궁(일지)과 배우자성을 봅니다. 누구와 맞는지보다, 어떻게 부딪히는지를 먼저 보십시오.',
    relation: '사람 사이의 거리는 십성의 배치로 드러납니다. 가까운 사이일수록 구조가 그대로 나옵니다.',
    wealth: '재성은 돈의 크기가 아니라 돈을 다루는 방식입니다. 버는 힘과 지키는 힘을 나누어 보겠습니다.',
    career: '격국과 관성·식상의 배치로 일의 그릇을 봅니다. 조직과 독립은 우열이 아니라 재량의 문제입니다.'
  };

  function briefPoseFor() {
    if (currentPanel === 'roast') return CH.poseFor('roast', currentRoast);
    if (currentPanel === 'detail') return CH.poseFor(currentCat);
    return 'analyze';
  }

  function briefingCard(r, interp) {
    var persona = lastPersona;
    var meta = CH.meta(persona);
    var pose = briefPoseFor();
    var line = interp ? interp.briefing.line : '해석을 만들지 못했습니다. 원국 계산 결과만 표시합니다.';
    var base = interp && interp.briefing.baseLine
      ? '<details class="brief-more"><summary>명리 근거 보기</summary><p>' + esc(interp.briefing.baseLine) + '</p></details>'
      : '';
    return '<div class="brief-card" id="briefCard" data-persona="' + persona + '" data-pose="' + pose + '">' +
      '<div class="brief-portrait">' +
      '<img id="briefPortrait" src="' + CH.src(persona, pose) + '" alt="' + esc(meta.alt) + ' · 한줄평" width="600" height="900">' +
      '</div>' +
      '<div class="brief-bubble" role="note">' +
      '<div class="brief-who"><b>' + esc(meta.name) + '</b><span>' + esc(meta.title) + '</span></div>' +
      '<p class="brief-line" id="briefLine">' + esc(line) + '</p>' +
      base +
      '<div class="brief-sign"><span class="seal-mini" aria-hidden="true">命</span><span id="briefSign">' + esc(meta.signature) + '</span></div>' +
      '</div></div>';
  }

  /* ---------- 쉬운 성질 분석 카드 ---------- */
  function easyElementBars(block) {
    if (!block.elements) return '';
    return '<div class="easy-elements">' + block.elements.map(function (e) {
      return '<div class="easy-el-row"><div class="el-top"><span class="el-name"><i class="' + tc(e.element) + '">' + esc(e.hanja) + '</i>' + esc(e.plain) + '</span>' +
        '<span class="el-val">' + pct1(e.ratio) + '</span></div>' +
        '<span class="pbar bar-' + MR.ELEMENT_COLOR[e.element] + '"><span style="width:' + Math.min(e.ratio, 100) + '%"></span></span></div>';
    }).join('') + '</div>';
  }

  function easyProfileCard(interp, opts) {
    var d = interp && interp.easy;
    if (!d) return '';
    opts = opts || {};
    var compact = !!opts.compact;
    var html = '<div class="card easy-card" id="' + (compact ? 'easyProfileCompact' : 'easyProfile') + '">';
    html += '<div class="easy-head"><div><div class="easy-kicker">쉬운 설명 · 성질 분석</div>' +
      '<h2>내 사주로 보는 성질</h2></div><span class="badge done">쉬운 말</span></div>';
    html += '<div class="easy-nick"><span class="easy-nick-label">한 줄 별명</span><b>' + esc(d.nickname) + '</b></div>';
    html += '<p class="easy-oneliner">' + esc(d.oneLiner) + '</p>';
    html += '<div class="easy-tags">' + (d.tags || []).map(function (t) {
      return '<span class="easy-tag">#' + esc(t) + '</span>';
    }).join('') + '</div>';
    d.blocks.forEach(function (b, i) {
      html += '<article class="easy-block" data-block="' + esc(b.key) + '">';
      html += '<h3><span class="easy-no">' + (i + 1) + '</span>' + esc(b.title) + '</h3>';
      html += '<p class="easy-lead">' + esc(b.lead) + '</p>';
      if (!compact) {
        if (b.elements) html += easyElementBars(b);
        html += '<ul class="easy-points">' + b.points.map(function (p) {
          var tg = V12 ? V12.evidence.pointTag(p.k, lastResult, lastAnalysis) : '';
          return '<li><b>' + esc(p.k) + '</b>' + esc(p.t) + (tg ? V12.evidence.html([tg], 'ev-point') : '') + '</li>';
        }).join('') + '</ul>';
        html += '<div class="easy-tip"><b>오늘 해볼 것</b><span>' + esc(b.tip) + '</span></div>';
        html += '<details class="easy-basis"><summary>명리 용어·근거 보기</summary><ul>' +
          b.basis.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></details>';
      } else {
        html += '<details class="easy-basis"><summary>자세히 보기 · 예시와 팁</summary><ul class="easy-points">' +
          b.points.map(function (p) { return '<li><b>' + esc(p.k) + '</b>' + esc(p.t) + '</li>'; }).join('') +
          '</ul><div class="easy-tip"><b>오늘 해볼 것</b><span>' + esc(b.tip) + '</span></div>' +
          '<ul>' + b.basis.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></details>';
      }
      html += '</article>';
    });
    html += '<p class="notice" style="margin:12px 0 0">이 설명은 위 계산값(일간·월지·기운의 세기·비율)만으로 만든 참고 자료입니다. 사주명리학은 과학적으로 검증된 진단 수단이 아닙니다.</p>';
    html += '</div>';
    return html;
  }

  function renderIntItem(it) {
    var ez = it.easy || {};
    var label = ez.label || it.label;
    return '<article class="int-item">' +
      '<div class="int-head"><h4>' + esc(label) + '</h4></div>' +
      '<p class="int-plain">' + esc(ez.line || it.modern) + '</p>' +
      (V12 ? V12.evidence.html(V12.evidence.itemTags(it, lastResult, lastAnalysis, 2)) : '') +
      '<div class="int-tip"><b>오늘 해볼 것</b><span>' + esc(ez.tip || it.action) + '</span></div>' +
      '<details class="easy-basis"><summary>명리 용어·근거 보기</summary>' +
      '<div class="int-head" style="margin:2px 0 6px"><h4 style="font-size:.86rem;color:var(--muted)">' + esc(it.label) + '</h4>' + gradeBadge(it.strength) + '</div>' +
      '<div class="int-evidence"><span class="int-tag">명리학적 근거</span>' + esc(it.evidence) + '</div>' +
      '<dl class="int-chain">' +
      '<div class="int-row"><dt>전통적 해석</dt><dd>' + esc(it.traditional) + '</dd></div>' +
      '<div class="int-row"><dt>현대적 행동 가설</dt><dd>' + esc(it.modern) + '</dd></div>' +
      '<div class="int-row counter"><dt>반대 가능성</dt><dd>' + esc(it.counter) + '</dd></div>' +
      '<div class="int-row action"><dt>현실적인 대응</dt><dd>' + esc(it.action) + '</dd></div>' +
      '</dl>' +
      '<p style="margin:8px 0 0;font-size:.74rem;color:var(--muted)">명리 표기: ' + esc(it.label) + ' · 근거 강도 ' + esc(it.strength) + '</p>' +
      '</details></article>';
  }

  function renderCategoryPanel(cat, active) {
    var html = '<section class="icat-panel' + (active ? ' active' : '') + '" id="icat-' + cat.key + '" role="tabpanel"' + (active ? '' : ' hidden') + '>';
    html += '<div class="icat-head"><div><div class="section-label">' + esc(cat.hanja) + ' · ' + esc(cat.title) + '</div>' +
      '<h3>' + esc(cat.title) + '</h3></div><span class="icat-count">' + cat.items.length + '개 항목</span></div>';
    html += '<p class="icat-intro">' + esc(cat.easyIntro || CAT_INTRO[cat.key] || '') + '</p>';
    /* v2.9 — 재물·경제 장 맨 위에 「내 돈그릇 한눈에」 요약 카드(기존 해석 문장 그대로) */
    if (cat.key === 'wealth') html += moneyPotCardHTML();
    if (cat.lists) {
      html += '<div class="int-lists two-col">' +
        '<div class="col-box"><div class="col-title good">강점</div><ul class="plain">' + cat.lists.strengths.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ul></div>' +
        '<div class="col-box"><div class="col-title bad">약점</div><ul class="plain">' + cat.lists.weaknesses.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ul></div>' +
        '</div>';
    }
    html += cat.items.map(renderIntItem).join('');
    if (cat.checklist) {
      html += '<div class="card checklist" id="checklist"><div class="card-title"><h3>개선 전략 체크리스트</h3><span class="hint">' + cat.checklist.length + '개 · 저장되지 않음</span></div>' +
        cat.checklist.map(function (c, i) {
          return '<label class="check-item"><input type="checkbox" data-check="' + i + '"><span>' + esc(c.text) + '</span></label>';
        }).join('') + '</div>';
    }
    html += '</section>';
    return html;
  }

  function aiPanel() {
    return '<div class="card ai-card" id="aiCard">' +
      '<div class="card-title"><h2>선택적 AI 연결</h2><span class="badge">기본은 규칙 기반 · 무료</span></div>' +
      '<p class="notice" style="margin-top:0">기본 해석은 위에 이미 100% 규칙 기반으로 만들어졌습니다. AI 연결은 <b>더 긴 문장을 원할 때만</b> 쓰는 선택 기능입니다. 키를 넣지 않으면 외부 호출을 하지 않습니다.</p>' +
      '<div class="field-grid cols-2">' +
      '<div class="field"><label for="aiProvider">제공자</label><select id="aiProvider"><option value="openai">OpenAI</option><option value="gemini">Google Gemini</option></select></div>' +
      '<div class="field"><label for="aiModel">모델</label><input type="text" id="aiModel" placeholder="gpt-4o-mini" autocomplete="off" spellcheck="false"></div>' +
      '</div>' +
      '<div class="field" style="margin-top:10px"><label for="aiKey">API 키 (이 브라우저에만 저장)</label>' +
      '<input type="password" id="aiKey" placeholder="sk-..." autocomplete="off" spellcheck="false">' +
      '<span class="desc" id="aiState">저장된 키 없음 — 키 없이도 모든 해석 기능이 동작합니다.</span></div>' +
      '<div class="ai-actions">' +
      '<button class="btn small" id="aiSave" type="button">키 저장</button>' +
      '<button class="btn ghost small" id="aiClear" type="button">키 삭제</button>' +
      '<button class="btn small" id="aiCopy" type="button">프롬프트 복사</button>' +
      '<button class="btn primary small" id="aiRun" type="button">AI로 해석 요청</button>' +
      '</div>' +
      '<div class="inline-error" id="aiError" role="alert"></div>' +
      '<div class="ai-reply" id="aiReply" hidden><div class="ai-reply-head"><span class="badge soon">외부 AI 생성 · 검증되지 않음</span><span id="aiReplyMeta"></span></div><div class="ai-reply-body" id="aiReplyBody"></div></div>' +
      '<details class="basis ai-prompt-wrap"><summary>분석 프롬프트 보기 · 복사</summary><div class="basis-body">' +
      '<p class="notice">아래 프롬프트에는 확정된 원국과 규칙이 들어 있습니다. 외부 AI에 붙여넣으면 같은 원국으로 해석을 받을 수 있습니다.</p>' +
      '<textarea id="aiPrompt" class="ai-prompt" readonly rows="8" aria-label="분석 프롬프트"></textarea></div></details>' +
      '<div class="field" style="margin-top:14px"><label for="aiImportText">외부 AI 결과 붙여넣기</label>' +
      '<textarea id="aiImportText" class="ai-prompt" rows="4" placeholder="외부 AI가 만든 해석을 여기에 붙여넣으세요. 이 기기 밖으로 나가지 않습니다."></textarea></div>' +
      '<div class="ai-actions"><button class="btn small" id="aiImportBtn" type="button">가져오기</button>' +
      '<button class="btn ghost small" id="aiImportClear" type="button">지우기</button></div>' +
      '<div class="ai-import-box" id="aiImportBox" hidden><div class="ai-reply-head"><span class="badge soon">붙여넣은 외부 문장 · 검증되지 않음</span></div><div class="ai-import-body" id="aiImportBody"></div></div>' +
      '<p class="notice ai-warn">AI 연결을 켜고 요청하면 <b>사주 원국·이름(입력한 경우)·해석 요약이 선택한 제공자(OpenAI / Google)로 전송</b>됩니다. 전송을 원하지 않으면 키를 넣지 마세요. 요금은 제공자 정책을 따릅니다.</p>' +
      '</div>';
  }

  function interpretationPanel(interp) {
    if (!interp) {
      return '<div class="rpanel" id="panel-detail" hidden><div class="card"><div class="inline-error show">상세 해석을 만들지 못했습니다.</div></div></div>';
    }
    var nav = interp.categories.map(function (c, i) {
      return '<button class="icat-btn' + (i === 0 ? ' active' : '') + '" data-cat="' + c.key + '" type="button" role="tab" aria-selected="' + (i === 0) + '">' +
        '<span class="icat-hanja">' + esc(c.hanja) + '</span>' + esc(c.title) + '</button>';
    }).join('');
    var panels = interp.categories.map(function (c, i) { return renderCategoryPanel(c, i === 0); }).join('');
    var chips = [
      '나의 기운 ' + interp.facts.dayHanja + ' ' + interp.facts.dayKo,
      '힘의 세기 ' + interp.facts.strength,
      '성격 유형 ' + interp.facts.gyeok,
      '잘 맞는 기운 ' + interp.facts.eokbu,
      '계절 보정 ' + interp.facts.johu
    ].map(function (t) { return '<span class="chip">' + esc(t) + '</span>'; }).join('');
    return '<div class="rpanel" id="panel-detail" hidden>' +
      '<div class="card interp-head" id="interpHead"><div class="card-title"><h2>상세 해석</h2>' +
      '<span class="badge done">규칙 기반</span>' +
      (interp.facts.threePillar ? '<span class="badge soon">시주 미상 · 삼주 해석</span>' : '') + '</div>' +
      '<p class="notice" style="margin-top:0">먼저 <b>쉬운 말</b>로 읽고, 항목마다 <b>[명리 용어·근거 보기]</b>를 펼치면 <b>명리학적 근거 → 전통적 해석 → 현대적 행동 가설 → 반대 가능성 → 근거 강도 → 현실적인 대응</b> 6단이 나옵니다.</p>' +
      '<details class="easy-basis"><summary>명리 표기 보기</summary><div class="chip-row" style="margin:8px 0 4px">' + chips + '</div></details>' +
      '<p class="icat-tone" id="icatTone"><span>말투</span><b>' + esc(toneLine(interp.tone.level)) + '</b></p>' +
      '</div>' +
      easyProfileCard(interp, { compact: true }) +
      '<div class="icat-nav" role="tablist" aria-label="상세 해석 영역">' + nav + '</div>' +
      panels + aiPanel() +
      '<div class="card"><p class="notice" style="margin-top:0">' + esc(interp.meta.evidenceNote) + '</p>' +
      '<details class="basis"><summary>해석 기준과 한계 보기</summary><div class="basis-body"><ul class="plain dim">' +
      interp.meta.caveats.map(function (c) { return '<li>' + esc(c) + '</li>'; }).join('') +
      '</ul><p class="notice">' + esc(interp.meta.engine) + ' · ' + esc(interp.meta.mode) + '</p></div></details></div>' +
      '</div>';
  }

  function roastTailAt(roast, i) {
    var tails = roast.voice.tails && roast.voice.tails.length ? roast.voice.tails : [roast.voice.tail];
    return tails[i % tails.length];
  }

  function roastTopHTML(roast) {
    var v = roast.voice;
    return roast.core.top.map(function (t, i) {
      return '<li class="roast-item">' +
        '<div class="roast-item-head"><span class="roast-rank">' + t.rank + '</span><h4>' + esc(t.easyTitle || t.title) + '</h4></div>' +
        '<p class="roast-easy">' + esc(v.lead + (t.easyCore || t.core) + roastTailAt(roast, i)) + '</p>' +
        '<details class="easy-basis"><summary>명리 근거·전문 표현 보기</summary>' +
        '<p>' + esc(t.title + ' — ' + t.core) + '</p>' +
        '<div class="roast-basis">' + t.basis.map(function (b) { return '<span>' + esc(b) + '</span>'; }).join('') + '</div></details>' +
        '<div class="roast-action"><b>대응</b> ' + esc(t.action) + '</div>' +
        '</li>';
    }).join('');
  }

  function roastSectionsHTML(roast) {
    var v = roast.voice;
    var secs = [roast.core.habits, roast.core.patterns, roast.core.flip, roast.core.stubborn, roast.core.relations];
    var html = secs.map(function (s, i) {
      return '<div class="roast-section"><h4>' + esc(s.title) + '</h4>' +
        '<p class="roast-easy">' + esc(v.lead + (s.easy || s.core) + roastTailAt(roast, i + roast.core.top.length)) + '</p>' +
        '<details class="easy-basis"><summary>명리 근거·전문 표현 보기</summary>' +
        '<p class="roast-pro">' + esc(s.core) + '</p>' +
        '<div class="roast-basis">' + s.basis.map(function (b) { return '<span>' + esc(b) + '</span>'; }).join('') + '</div></details>' +
        '<div class="roast-action"><b>대응</b> ' + esc(s.action) + '</div></div>';
    }).join('');
    html += '<div class="roast-section strategy"><h4>' + esc(roast.core.strategy.title) + '</h4><ol>' +
      roast.core.strategy.items.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ol></div>';
    return html;
  }

  function roastPanel(interp) {
    if (!interp) return '<div class="rpanel" id="panel-roast" hidden></div>';
    var tone = interp.tone;
    var meta = CH.meta(lastPersona);
    var pose = CH.poseFor('roast', tone.level);
    var presets = [0, 3, 5, 8, 10].map(function (lv) {
      return '<button type="button" class="roast-preset' + (lv === tone.level ? ' active' : '') + '" data-level="' + lv + '">' + lv +
        '<small>' + esc(SI.TONES[lv].label) + '</small></button>';
    }).join('');
    return '<div class="rpanel" id="panel-roast" hidden>' +
      '<div class="roast-card" id="roastCard" data-level="' + tone.level + '" style="--roast:' + tone.accent + '">' +
      '<div class="roast-head">' +
      '<div><div class="roast-kicker">' +
      '<svg class="roast-flame" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2c1.6 3.4-.7 5.3-2.2 6.8C8.3 10.3 7 11.9 7 14a5 5 0 0 0 10 0c0-2.3-1.3-3.7-2.6-5.2C13.1 7.4 12.6 4.9 12 2z"/></svg>' +
      ' HARD ROAST</div><h2>가차 없는 구조 점검</h2>' +
      '<p class="roast-level" id="roastLabel">' + tone.level + ' · ' + esc(tone.label) + '</p>' +
      (V13 ? '<p class="v13-roast-line">' + esc(V13.speaker.CONFIG.roast.line) + '</p>' : '') + '</div>' +
      '<div class="roast-portrait" id="roastPortrait" data-pose="' + pose + '">' +
      '<img id="roastPortraitImg" src="' + CH.src(lastPersona, pose) + '" alt="' + esc(meta.alt) + ' HARD ROAST 포즈" width="600" height="900">' +
      '<span>' + esc(meta.name) + '</span></div></div>' +
      '<div class="roast-controls">' +
      '<div class="roast-range-row"><label for="roastRange">강도</label>' +
      '<input type="range" id="roastRange" min="0" max="10" step="1" value="' + tone.level + '" aria-label="HARD ROAST 강도">' +
      '<output id="roastOut" for="roastRange">' + tone.level + '</output></div>' +
      '<div class="roast-presets" id="roastPresets" role="group" aria-label="강도 프리셋">' + presets + '</div>' +
      '</div>' +
      '<p class="roast-intro" id="roastIntro">' + esc(interp.roast.voice.open) + '</p>' +
      '<ol class="roast-top" id="roastTop">' + roastTopHTML(interp.roast) + '</ol>' +
      '<div id="roastSections">' + roastSectionsHTML(interp.roast) + '</div>' +
      '<div class="roast-final"><div class="roast-final-label">최종 팩트폭격</div>' +
      '<p id="roastFinal">' + esc(interp.roast.finalLine) + '</p>' +
      '<p class="roast-final-base" id="roastBase">' + esc(interp.roast.core.easyFinalBase || interp.roast.finalBase) + '</p>' +
      '<details class="easy-basis"><summary>명리 표기 보기</summary><p>' + esc(interp.roast.finalBase) + '</p></details></div>' +
      '<p class="notice">' + esc(interp.roast.disclaimer) + '</p>' +
      (V12 ? '<p class="notice v12-principle">' + esc(V12.notice.dontScare) + '</p>' : '') +
      '<p class="notice">사주명리학은 과학적으로 검증된 진단·예측 수단이 아닙니다. 강도를 올려도 새로운 단점을 만들지 않습니다.</p>' +
      '</div></div>';
  }

  /* ---------- AI 연결 UI ---------- */
  function aiReadConfig(provSel, modelInput, keyInput) {
    var prov = $(provSel) ? $(provSel).value : 'openai';
    var p = AIBridge.findProvider(prov);
    var model = ($(modelInput) && $(modelInput).value.trim()) || p.defaultModel;
    var key = $(keyInput) ? $(keyInput).value.trim() : '';
    var old = AIBridge.loadConfig();
    if (!key && old.key) key = old.key;
    return { provider: prov, model: model, key: key };
  }

  function syncAIUI() {
    var cfg = AIBridge.loadConfig();
    var p = AIBridge.findProvider(cfg.provider);
    [['#aiProvider', '#aiModel', '#aiKey', '#aiState'], ['#setAiProvider', '#setAiModel', '#setAiKey', '#setAiState']].forEach(function (ids) {
      var prov = $(ids[0]), model = $(ids[1]), key = $(ids[2]), st = $(ids[3]);
      if (prov) prov.value = cfg.provider;
      if (model) { model.value = cfg.model || p.defaultModel; model.placeholder = p.defaultModel; }
      if (key) { key.value = ''; key.placeholder = cfg.key ? AIBridge.maskKey(cfg.key) : p.keyHint; }
      if (st) {
        st.textContent = cfg.key
          ? '저장된 키: ' + AIBridge.maskKey(cfg.key) + ' — 이 브라우저에만 저장됨 (' + p.name + ')'
          : '저장된 키 없음 — 키 없이도 모든 해석 기능이 동작합니다.';
        st.classList.toggle('is-set', !!cfg.key);
      }
    });
  }

  function showAIError(msg) {
    var box = $('#aiError');
    if (!box) return;
    box.innerHTML = '<b>AI 연결 안내</b><br>' + esc(msg) + '<br>규칙 기반 해석은 위 ‘상세 해석’과 ‘HARD ROAST’ 탭에 그대로 남아 있습니다.';
    box.classList.add('show');
  }

  function clearAIError() {
    var box = $('#aiError');
    if (box) { box.classList.remove('show'); box.innerHTML = ''; }
  }

  function copyPrompt() {
    if (!lastResult || !lastAnalysis || !lastInterp) { toast('먼저 사주를 계산해 주세요.'); return; }
    var prompt = AIBridge.buildPrompt(lastResult, lastAnalysis, lastInterp, { intensity: currentRoast });
    var ta = $('#aiPrompt');
    var wrap = document.querySelector('.ai-prompt-wrap');
    if (wrap) wrap.open = true;
    if (ta) { ta.value = prompt; }
    var byApi = function () { toast('분석 프롬프트를 복사했습니다. 외부 AI에 붙여넣으세요.'); };
    var fallback = function () {
      var copied = false;
      if (ta) { ta.focus(); ta.select(); }
      try { copied = document.execCommand('copy'); } catch (e) { copied = false; }
      toast(copied ? '분석 프롬프트를 복사했습니다. 외부 AI에 붙여넣으세요.'
        : '프롬프트를 생성했습니다. 열린 칸에서 직접 복사(Ctrl+C)해 주세요.');
    };
    if (global.navigator && navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(prompt).then(byApi, fallback);
    } else {
      fallback();
    }
  }

  function runAI() {
    if (!lastResult || !lastAnalysis || !lastInterp) { toast('먼저 사주를 계산해 주세요.'); return; }
    var cfg = AIBridge.loadConfig();
    clearAIError();
    if (!AIBridge.hasKey(cfg)) {
      showAIError(AIBridge.fallbackNote({ code: 'NO_KEY' }));
      return;
    }
    var prompt = AIBridge.buildPrompt(lastResult, lastAnalysis, lastInterp, { intensity: currentRoast });
    var ta = $('#aiPrompt');
    if (ta) ta.value = prompt;
    var btn = $('#aiRun');
    var oldTxt = btn ? btn.textContent : '';
    if (btn) { btn.disabled = true; btn.textContent = '요청 중…'; }
    AIBridge.request(cfg, prompt).then(function (res) {
      var box = $('#aiReply'), body = $('#aiReplyBody'), meta = $('#aiReplyMeta');
      if (box) box.hidden = false;
      if (body) body.textContent = res.text;
      if (meta) meta.textContent = (AIBridge.findProvider(res.provider).name + ' · ' + res.model);
      toast('외부 AI 해석을 가져왔습니다. 규칙 기반 해석과 함께 비교해 보세요.');
    }).catch(function (err) {
      showAIError(AIBridge.fallbackNote(err));
    }).then(function () {
      if (btn) { btn.disabled = false; btn.textContent = oldTxt || 'AI로 해석 요청'; }
    });
  }

  function bindAIPanel() {
    if (!$('#aiCard')) return;
    syncAIUI();
    var onSave = function () {
      var cfg = aiReadConfig('#aiProvider', '#aiModel', '#aiKey');
      if (!cfg.key) { toast('API 키를 입력해 주세요. 키 없이도 규칙 기반 해석은 그대로 동작합니다.'); return; }
      if (AIBridge.saveConfig(cfg)) { syncAIUI(); clearAIError(); toast('API 키를 이 브라우저에만 저장했습니다.'); }
      else toast('저장할 수 없습니다. 브라우저 저장소 설정을 확인해 주세요.');
    };
    var onClear = function () {
      AIBridge.clearConfig(); syncAIUI(); clearAIError();
      var rep = $('#aiReply'); if (rep) rep.hidden = true;
      toast('저장된 AI 키를 삭제했습니다.');
    };
    if ($('#aiSave')) $('#aiSave').addEventListener('click', onSave);
    if ($('#aiClear')) $('#aiClear').addEventListener('click', onClear);
    if ($('#aiCopy')) $('#aiCopy').addEventListener('click', copyPrompt);
    if ($('#aiRun')) $('#aiRun').addEventListener('click', runAI);
    if ($('#aiProvider')) $('#aiProvider').addEventListener('change', function () {
      var p = AIBridge.findProvider($('#aiProvider').value);
      $('#aiModel').value = p.defaultModel;
      $('#aiKey').placeholder = AIBridge.loadConfig().key ? AIBridge.maskKey(AIBridge.loadConfig().key) : p.keyHint;
    });
    if ($('#aiImportBtn')) $('#aiImportBtn').addEventListener('click', function () {
      var txt = ($('#aiImportText').value || '').trim();
      if (!txt) { toast('붙여넣은 내용이 없습니다.'); return; }
      var box = $('#aiImportBox'), body = $('#aiImportBody');
      if (box) box.hidden = false;
      if (body) body.textContent = txt;
      toast('외부 AI 결과를 가져왔습니다. 검증되지 않은 문장임을 기억하세요.');
    });
    if ($('#aiImportClear')) $('#aiImportClear').addEventListener('click', function () {
      var ta = $('#aiImportText'); if (ta) ta.value = '';
      var box = $('#aiImportBox'); if (box) box.hidden = true;
      var body = $('#aiImportBody'); if (body) body.textContent = '';
    });
  }

  /* ---------- HARD ROAST 강도 ---------- */
  function refreshRoastUI() {
    if (!lastInterp || !lastInterp.roast) return;
    var roast = lastInterp.roast;
    var card = $('#roastCard');
    if (card) {
      card.setAttribute('data-level', roast.level);
      card.style.setProperty('--roast', roast.accent);
    }
    if ($('#roastLabel')) $('#roastLabel').textContent = roast.level + ' · ' + roast.label;
    if ($('#roastIntro')) $('#roastIntro').textContent = roast.voice.open;
    if ($('#roastTop')) $('#roastTop').innerHTML = roastTopHTML(roast);
    if ($('#roastSections')) $('#roastSections').innerHTML = roastSectionsHTML(roast);
    if ($('#roastFinal')) $('#roastFinal').textContent = roast.finalLine;
    if ($('#roastBase')) $('#roastBase').textContent = roast.core.easyFinalBase || roast.finalBase;
    if ($('#roastRange')) $('#roastRange').value = roast.level;
    if ($('#roastOut')) $('#roastOut').textContent = roast.level;
    $$('#roastPresets .roast-preset').forEach(function (b) {
      b.classList.toggle('active', parseInt(b.getAttribute('data-level'), 10) === roast.level);
    });
  }

  function paintRoast(level) {
    if (!lastInterp || !lastInterp.roast) return;
    try {
      lastInterp = SI.withIntensity(lastResult, lastAnalysis, level, {});
    } catch (e) { return; }
    currentRoast = lastInterp.roast.level;
    currentTone = lastInterp.tone ? lastInterp.tone.level : currentRoast;
    refreshRoastUI();
    updateToneUI();
    updatePoseImages();
  }

  function updatePoseImages() {
    var pose = briefPoseFor();
    var card = $('#briefCard');
    if (card) card.setAttribute('data-pose', pose);
    var bp = $('#briefPortrait');
    if (bp) bp.src = CH.src(lastPersona, pose);
    if (lastInterp && lastInterp.briefing) {
      var line = lastInterp.briefing.line;
      if (currentPanel === 'roast' && lastInterp.roast) {
        line = lastInterp.briefing.core + ({ 0: '. 차분히 짚어 보겠습니다.', 3: '. 장점과 같은 뿌리입니다.', 5: '. 그래서 반복됩니다.', 8: '. 변명할 수 없는 구조입니다.', 10: '. 포장하지 않겠습니다.' }[lastInterp.roast.level] || '.');
      }
      if ($('#briefLine')) {
        $('#briefLine').textContent = line;
        /* v1.8: 말투가 바뀌어도 「굵은 결론 한 줄 + 문단」 모양을 유지한다. */
        if (V18) V18.briefLine($('#briefLine'), line);
      }
    }
    var rp = $('#roastPortrait');
    if (rp) {
      var rpose = CH.poseFor('roast', currentRoast);
      rp.setAttribute('data-pose', rpose);
      if ($('#roastPortraitImg')) $('#roastPortraitImg').src = CH.src(lastPersona, rpose);
    }
    document.body.setAttribute('data-roast-level', String(currentRoast));
  }

  function bindRoastPanel() {
    if (!$('#roastCard')) return;
    var range = $('#roastRange');
    if (range) {
      range.addEventListener('input', function () { paintRoast(parseInt(range.value, 10)); });
      range.addEventListener('change', function () { paintRoast(parseInt(range.value, 10)); });
    }
    $$('#roastPresets .roast-preset').forEach(function (b) {
      b.addEventListener('click', function () { paintRoast(parseInt(b.getAttribute('data-level'), 10)); });
    });
  }

  /* ---------- 상세 해석 탭 ---------- */
  function activateCategory(key) {
    currentCat = key;
    $$('.icat-btn').forEach(function (b) {
      var on = b.getAttribute('data-cat') === key;
      b.classList.toggle('active', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    $$('.icat-panel').forEach(function (p) {
      var on = p.id === 'icat-' + key;
      p.classList.toggle('active', on);
      p.hidden = !on;
    });
    if (V14) V14.unlock.apply($('#view-result'));
    updatePoseImages();
  }

  function bindDetailPanel() {
    $$('.icat-btn').forEach(function (b) {
      b.addEventListener('click', function () { activateCategory(b.getAttribute('data-cat')); });
    });
    bindAIPanel();
  }

  function activatePanel(name) {
    currentPanel = name;
    $$('.rtab').forEach(function (t) {
      var on = t.getAttribute('data-panel') === name;
      t.classList.toggle('active', on);
      t.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    PANELS.forEach(function (k) {
      var node = $('#panel-' + k);
      if (node) node.hidden = k !== name;
    });
    if (V14) V14.unlock.apply($('#view-result'));
    updatePoseImages();
  }

  /* opts.keepView — 같은 사주를 다시 그릴 때(캐릭터·설정 변경) v1.9 보던 장·보기 모드를 유지 */
  function renderResult(r, opts) {
    var view = $('#view-result');
    var a = lastAnalysis;
    if (!a && SA) {
      try { a = SA.analyze(r); lastAnalysis = a; } catch (e) { a = null; }
    }

    lastPersona = personaFor(r);
    var interp = null;
    if (a && SI) {
      try { interp = SI.build(r, a, { intensity: settings.roastIntensity }); } catch (e) { interp = null; }
    }
    lastInterp = interp;
    lastTimeline = null;
    if (a && TL) {
      try { lastTimeline = TL.build(r, a, { date: todayParts() }); } catch (e) { lastTimeline = null; }
    }
    currentRoast = settings.roastIntensity;
    currentTone = toneStepOf(currentRoast).level;
    currentPanel = 'summary';
    currentCat = 'personality';

    var html = '';
    html += summaryCard(r);
    if (V14) html += V14.unknownTimeHTML(r, a);
    html += tocCard();
    html += toneCardHTML();
    if (V14) html += nextChapterHTML();
    html += newYearEntryCard();
    html += briefingCard(r, interp);
    html += easyProfileCard(interp);
    html += exportCard(r);
    if (V13) {
      html += seriesCardHTML();
    }
    if (V15) html += prepareV15();
    if (V13) html += aiPromptCardHTML(r);
    if (!a) {
      html += '<div class="card"><div class="inline-error show">구조 분석을 계산하지 못했습니다. 계산 엔진 결과만 표시합니다.</div></div>';
    } else if (!interp) {
      html += '<div class="card"><div class="inline-error show">상세 해석을 만들지 못했습니다. 계산 엔진 결과만 표시합니다.</div></div>';
    }
    html += resultTabs();
    html += '<div class="rpanel" id="panel-summary">';
    html += pillarCard(r, a);
    if (a) {
      html += '<details class="easy-fold" id="structureFold"><summary><b>명리 구조 자세히 보기</b><span>구조 요약 · 기운 비율 · 관계도</span></summary><div class="easy-fold-body">';
      html += structureSummaryCard(a);
      html += elementCard(r, a);
      html += ohaengDiagram(a);
      html += relationVisualCard(a);
      html += '</div></details>';
    }
    html += nextCard();
    html += '</div>';

    html += '<div class="rpanel" id="panel-won" hidden>';
    if (a) {
      html += deukCard(a);
      html += strengthCard(a);
      html += gyeokCard(a);
      html += yongsinCard(a);
      html += rootCard(a);
      html += relationDetailCard(a);
      html += saenggeukCard(a);
      html += unknownCard(a);
    }
    html += tenGodCard(r);
    html += hiddenCard(r);
    html += stageSinsalCard(r);
    html += '</div>';

    html += interpretationPanel(interp);
    html += roastPanel(interp);

    html += '<div class="rpanel" id="panel-fortune" hidden>';
    if (lastTimeline) {
      html += timelineTodayCard(lastTimeline);
      html += timelineDaeunCard(lastTimeline);
      html += timelineSeunCard(lastTimeline);
      html += timelineWolunCard(lastTimeline);
      html += '<div class="card"><p class="notice" style="margin:0">' + esc(lastTimeline.basis.note) + '</p>' +
        (V12 ? '<p class="notice" style="margin:8px 0 0">' + esc(V12.notice.dontScare) + '</p>' : '') + '</div>';
    } else {
      html += '<div class="card"><div class="inline-error show">인생 흐름 타임라인을 계산하지 못했습니다. 아래 계산표만 표시합니다.</div></div>';
    }
    html += daeunCard(r);
    html += fortuneCard(r);
    html += '</div>';

    if (V12) html += V12.question.cardHTML();
    html += basisCard(r, a);

    view.innerHTML = html;

    /* 결과 탭 (종합 · 원국 구조 · 상세 해석 · HARD ROAST · 운세) */
    $$('.rtab', view).forEach(function (tab) {
      tab.addEventListener('click', function () { activatePanel(tab.getAttribute('data-panel')); });
    });

    /* 운세 표 탭 */
    $$('.tab', view).forEach(function (tab) {
      tab.addEventListener('click', function () {
        $$('.tab', view).forEach(function (t) { t.classList.remove('active'); });
        tab.classList.add('active');
        ['seun', 'wolun', 'iljin'].forEach(function (k) {
          var node = $('#tab-' + k, view);
          if (node) node.hidden = k !== tab.getAttribute('data-tab');
        });
      });
    });
    $('#againBtn').addEventListener('click', function () { setView('form'); });
    $('#basisJump').addEventListener('click', function () {
      var d = document.querySelector('#view-result details.basis');
      if (d) { d.open = true; d.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
    });

    bindDetailPanel();
    bindRoastPanel();
    bindTimeline(lastTimeline);
    bindExportPanel();
    if (V13) {
      bindSeriesCard();
      bindAiPromptCard();
    }
    if (V15) bindV15Buttons();
    renderTocAndHeads(interp);
    /* v1.8: 결론 한 줄·문단·태그·색선 + 「핵심만 보기 / 14장 전체」 (목차를 만든 뒤) */
    if (V18) V18.enhance(view, interp);
    /* v1.9: 「한 장씩 넘겨 보기」 기본 보기 + 목차 시트 + 한 장씩/전체 펼치기 (v1.8 뒤) */
    if (V19) V19.enhance(view, opts && opts.keepView ? { keep: true } : null);
    /* v2.0: 3장 원국 구조 토글 · 12장 세운·월운 타임라인 · 대운/세운 선택 강조 (v1.9 뒤) */
    if (V20) V20.enhance(view);
    /* v2.1: 원국 구조 세부 카드 아코디언 (v2.0 뒤) */
    if (V21) V21.enhance(view);
    /* v2.2: 내 사주 한눈에 공유 카드 패널 · 프로필 빠른 전환 칩 (v2.1 뒤) */
    if (V22) V22.enhance(view);
    /* v3.2: 한눈에 보기 히어로 + 내 사주 이야기 + 용어 풀이 · 쉬운 말만 보기 (v2.2 뒤) */
    var v32Story = null;
    if (V32) v32Story = V32.enhance(view, r, a, interp, lastTimeline);
    /* v3.3: 14장 「이 장 한눈에」 + 14장 본문 용어 풀이 알약 + 쉬운 말만 보기 보완 (v3.2 뒤) */
    if (V33) V33.enhance(view, r, a, interp, lastTimeline, v32Story);
    /* v3.10: 결과 상단 「분석 저장」 바로가기 — 한 장씩 보기에서도 보이게 (v3.3 뒤) */
    if (V310) {
      var savedNow = findSavedForCurrent();
      V310.enhance(view, { saved: savedNow ? { name: recordDisplayName(savedNow) } : null });
    }
    bindToneToggle();
    updateToneUI();
    if (V12) bindQuestion(r, a, interp);
    if (V14) {
      bindUnknownTimeCard();
      bindNextChapter();
      V14.unlock.apply(view);
    }
    var nyFrom = $('#nyFromResult');
    if (nyFrom) nyFrom.addEventListener('click', function () { setView('newyear'); });
    updatePoseImages();
    renderHomeCharacter();
    renderSpeakers();
  }

  /* ================================================================
   * PHASE 4 (인생 흐름 · 오늘의 운세) + PHASE 5 (블라인드 · 궁합)
   * ================================================================ */

  /* ---------- 공통: 사람 입력 폼 (오늘·블라인드·궁합 공용) ---------- */
  function radioValue(name) {
    var el = document.querySelector('input[name="' + name + '"]:checked');
    return el ? el.value : null;
  }

  function segHTML(name, options, selected) {
    return '<div class="seg" role="group">' + options.map(function (o) {
      return '<label><input type="radio" name="' + name + '" value="' + o.v + '"' +
        (o.v === selected ? ' checked' : '') + '><span>' + esc(o.t) + '</span></label>';
    }).join('') + '</div>';
  }

  function personFormHTML(prefix, d) {
    d = d || {};
    var p = esc(prefix);
    var year = d.year != null ? d.year : 1992;
    var month = d.month != null ? d.month : 4;
    var day = d.day != null ? d.day : 5;
    var hour = d.hour != null ? d.hour : 12;
    var minute = d.minute != null ? d.minute : 0;
    var html = '<div class="person-form" data-prefix="' + p + '">';
    html += '<div class="p-grid">';
    html += '<div class="field"><label for="' + p + '_name">이름·별명 (선택)</label>' +
      '<input type="text" id="' + p + '_name" maxlength="24" autocomplete="off" placeholder="예: 기헌" value="' + esc(d.name || '') + '"></div>';
    html += '<div class="field"><span class="field-label">성별</span>' +
      segHTML(p + '_gender', [{ v: 'male', t: '남성' }, { v: 'female', t: '여성' }], d.gender || 'male') + '</div>';
    html += '</div>';
    html += '<div class="p-legend">생년월일</div>';
    html += '<div class="p-inline" style="margin-bottom:8px">' +
      segHTML(p + '_calendar', [{ v: 'solar', t: '양력' }, { v: 'lunar', t: '음력' }], d.calendar || 'solar') +
      '<label class="p-check"><input type="checkbox" id="' + p + '_leap"' + (d.leap ? ' checked' : '') + '><span>윤달</span></label></div>';
    html += '<div class="p-grid cols-3">';
    html += '<div class="field"><label for="' + p + '_year">연도</label><input type="number" id="' + p + '_year" min="1900" max="2050" inputmode="numeric" value="' + year + '"></div>';
    html += '<div class="field"><label for="' + p + '_month">월</label><input type="number" id="' + p + '_month" min="1" max="12" inputmode="numeric" value="' + month + '"></div>';
    html += '<div class="field"><label for="' + p + '_day">일</label><input type="number" id="' + p + '_day" min="1" max="31" inputmode="numeric" value="' + day + '"></div>';
    html += '</div>';
    html += '<div class="p-legend">출생시간</div>';
    html += '<div class="p-inline" style="margin-bottom:6px">';
    html += '<div class="field"><label for="' + p + '_hour">시 (0~23)</label><input type="number" id="' + p + '_hour" min="0" max="23" inputmode="numeric" value="' + hour + '"></div>';
    html += '<div class="field"><label for="' + p + '_minute">분 (0~59)</label><input type="number" id="' + p + '_minute" min="0" max="59" inputmode="numeric" value="' + minute + '"></div>';
    html += '<label class="p-check"><input type="checkbox" id="' + p + '_unknown"' + (d.unknownTime ? ' checked' : '') + '><span>출생시간 모름</span></label>';
    html += '</div>';
    html += '<div class="p-legend">출생지역 · 기준</div>';
    html += '<div class="p-grid">';
    html += '<div class="field"><label for="' + p + '_country">국가</label><select id="' + p + '_country"></select></div>';
    html += '<div class="field"><label for="' + p + '_city">지역·도시</label><select id="' + p + '_city"></select></div>';
    html += '</div>';
    html += '<div class="p-inline" style="margin-top:8px">' +
      '<label class="p-check"><input type="checkbox" id="' + p + '_tst"' + (d.applyTST ? ' checked' : '') + '><span>진태양시 적용</span></label>' +
      '<label class="p-check"><input type="checkbox" id="' + p + '_dst"' + (d.useDst ? ' checked' : '') + '><span>서머타임 (+1시간)</span></label>' +
      '</div>';
    html += '<p class="notice" style="margin:8px 0 0">한국 출생은 서머타임을 자동 판정합니다. 해외 출생은 직접 확인해 주세요.</p>';
    html += '</div>';
    return html;
  }

  function fillRegionFor(prefix) {
    var countrySel = $('#' + prefix + '_country');
    var citySel = $('#' + prefix + '_city');
    if (!countrySel || !citySel) return;
    fillSelect(countrySel, Timezone.COUNTRIES.map(function (c) { return { v: c.id, t: c.name }; }), 'KR');
    refreshCitiesFor(prefix, 'KR');
  }

  function refreshCitiesFor(prefix, countryId, selectedCity) {
    var c = Timezone.findCountry(countryId);
    var citySel = $('#' + prefix + '_city');
    if (!c || !citySel) return;
    fillSelect(citySel, c.cities.map(function (x) { return { v: x.id, t: x.name }; }), selectedCity || c.cities[0].id);
  }

  function setupPersonForm(hostId, prefix, defaults) {
    var host = $('#' + hostId);
    if (!host) return;
    host.innerHTML = personFormHTML(prefix, defaults);
    fillRegionFor(prefix);
    var country = $('#' + prefix + '_country');
    if (country) country.addEventListener('change', function () { refreshCitiesFor(prefix, country.value, null); });
    var unknown = $('#' + prefix + '_unknown');
    if (unknown) unknown.addEventListener('change', function () {
      var disabled = unknown.checked;
      ['hour', 'minute'].forEach(function (k) {
        var el = $('#' + prefix + '_' + k);
        if (el) el.disabled = disabled;
      });
    });
  }

  function numVal(id) {
    var el = $('#' + id);
    if (!el || el.value === '') return null;
    var n = parseInt(el.value, 10);
    return isNaN(n) ? null : n;
  }

  function readPersonForm(prefix) {
    var unknown = $('#' + prefix + '_unknown').checked;
    var cal = radioValue(prefix + '_calendar') || 'solar';
    return {
      name: $('#' + prefix + '_name').value,
      gender: radioValue(prefix + '_gender') || 'male',
      calendar: cal,
      leap: cal === 'lunar' && $('#' + prefix + '_leap').checked,
      year: numVal(prefix + '_year'),
      month: numVal(prefix + '_month'),
      day: numVal(prefix + '_day'),
      hour: unknown ? null : numVal(prefix + '_hour'),
      minute: unknown ? null : numVal(prefix + '_minute'),
      unknownTime: unknown,
      regionId: $('#' + prefix + '_country').value || 'KR',
      cityId: $('#' + prefix + '_city').value || 'seoul',
      applyTST: $('#' + prefix + '_tst').checked,
      useDst: $('#' + prefix + '_dst') ? $('#' + prefix + '_dst').checked : false,
      jaSiMode: settings.defaultJaSi === 'ya' ? 'ya' : 'jo',
      refDate: todayParts()
    };
  }

  function setInlineError(sel, msgs) {
    var box = $(sel);
    if (!box) return;
    if (!msgs || !msgs.length) {
      box.classList.remove('show');
      box.innerHTML = '';
      return;
    }
    box.innerHTML = '<ul>' + msgs.map(function (m) { return '<li>' + esc(m) + '</li>'; }).join('') + '</ul>';
    box.classList.add('show');
    box.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  function computePersonForm(prefix, errorSel) {
    var input = readPersonForm(prefix);
    var r = MR.compute(input);
    if (!r.ok) {
      setInlineError(errorSel, r.errors || ['계산할 수 없습니다.']);
      return null;
    }
    setInlineError(errorSel, []);
    var a = null;
    try { a = SA.analyze(r); } catch (e) { a = null; }
    return { result: r, analysis: a };
  }

  function todayParts() {
    var d = new Date();
    return { year: d.getFullYear(), month: d.getMonth() + 1, day: d.getDate() };
  }

  function shortHash(obj) {
    var s;
    try { s = JSON.stringify(obj); } catch (e) { s = String(obj); }
    var h = 5381;
    for (var i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0;
    return h.toString(16).toUpperCase();
  }

  function chartChipsHTML(r) {
    var pills = [];
    ['year', 'month', 'day', 'hour'].forEach(function (k) {
      var p = r.pillars[k];
      if (p) pills.push('<span class="chip">' + p.hanja + ' <small>' + p.ko + '</small></span>');
    });
    var chips = [
      '<span class="chip">일간 ' + r.dayMaster.stemHanja + ' ' + r.dayMaster.stemKo + '</span>',
      '<span class="chip">' + r.solar.year + '-' + pad2(r.solar.month) + '-' + pad2(r.solar.day) +
        (r.input.unknownTime ? ' · 시간 모름' : ' ' + pad2(r.input.hour) + ':' + pad2(r.input.minute)) + '</span>',
      '<span class="chip">' + esc(r.timezone.countryName + ' ' + r.timezone.cityName) + '</span>'
    ];
    return pills.join('') + chips.join('');
  }

  function fitClass(v) {
    return { '부합': 'favor', '부분 부합': 'favor', '혼재': 'mixed', '어긋남': 'against', '견제': 'mixed', '중립': '' }[v] || '';
  }
  function tlRelClass(type) {
    if (['천간합', '육합', '삼합', '반합', '방합', '가합'].indexOf(type) >= 0) return 'hap';
    if (type === '충' || type === '천간극') return 'chung';
    if (type === '형') return 'hyeong';
    if (type === '파') return 'pa';
    return 'hae';
  }
  function relPills(rel) {
    if (!rel || !rel.items.length) return '<span class="tl-rel">뚜렷한 합·충 관계 없음</span>';
    return rel.items.map(function (it) {
      return '<span class="tl-rel ' + tlRelClass(it.type) + '">' + esc(it.type + ' ' + it.name) +
        (it.with ? ' · ' + esc(it.with) : '') + '</span>';
    }).join('');
  }

  /* ---------- 인생 흐름 카드 (결과 · 운세 탭) ---------- */
  function EZ() { return global.NOAH.SajuEasy || null; }
  function godEasy(g) {
    var E = EZ();
    if (!g) return '';
    return E ? E.godEasy(g) : g;
  }
  function groupEasy(g) {
    var E = EZ();
    return E ? E.groupEasy(g) : g;
  }
  function fitEasy(v) {
    var E = EZ();
    return E ? E.fitEasy(v) : v;
  }
  function themeEasy(it) {
    var E = EZ();
    return E && it ? E.themeEasy(it) : '';
  }

  function timelineTodayCard(tl) {
    var day = tl.today.day;
    var html = '<div class="card" id="tlToday">';
    html += '<div class="card-title"><h2>오늘의 운세</h2><span class="hint">' + esc(day.date) + '</span></div>';
    html += '<div class="chip-row" style="margin:0 0 8px">' +
      '<span class="chip easy-chip">오늘의 기운 ' + esc(godEasy(day.stemGod)) + (godEasy(day.branchGod) !== godEasy(day.stemGod) ? ' · ' + esc(godEasy(day.branchGod)) : '') + '</span>' +
      '<span class="chip easy-chip">내게 ' + esc(fitEasy(day.fit.verdict)) + '</span></div>';
    html += '<p class="tl-easy">' + esc(tl.today.line) + '</p>';
    if (day.evidence) html += '<p class="tl-evidence" style="margin:0 0 8px;font-size:.78rem;color:var(--muted);line-height:1.55">' + esc(day.evidence) + '</p>';
    html += tlLayerLinkHTML(tl.today);
    html += '<div class="today-do">';
    html += '<div class="box good"><b>하면 좋은 일</b><ul>' + day.do.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>';
    html += '<div class="box bad"><b>피하면 좋은 일</b><ul>' + day.avoid.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>';
    html += '<div class="box check"><b>점검</b><ul>' + (day.checks.length ? day.checks : ['특이 점검 없음']).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>';
    html += '</div>';
    html += '<p class="notice" style="margin-top:10px">' + esc(tl.today.note) + '</p>';
    html += '</div>';
    return html;
  }

  function timelineDaeunCard(tl) {
    var cur = tl.daeun.current;
    var html = '<div class="card" id="tlDaeunCard">';
    html += '<div class="card-title"><h2>평생 대운 타임라인</h2><span class="hint">현재 대운 자동 표시 · 카드를 누르면 상세</span></div>';
    html += '<p class="notice" style="margin-top:0">' + esc(tl.daeun.note) + ' · ' + esc(tl.basis.daeunRule) + '</p>';
    /* v2.5 — 부합도 고지문은 카드마다 반복하지 않고 이 장에 한 번만 분명히 보여 준다. */
    html += '<p class="notice tl-fitnote" style="margin-top:0">' + esc(tl.basis.fitNote || (TL && TL.FIT_NOTE) || '') + '</p>';
    html += '<div class="tl-track">';
    tl.daeun.items.forEach(function (it, i) {
      html += '<button type="button" class="tl-item' + (it.current ? ' current' : '') + '" data-kind="daeun" data-idx="' + i + '">' +
        '<span class="tl-age">' + it.ageRange + '</span>' +
        '<span class="tl-gz">' + esc(it.hanja) + '<small>' + esc(it.ko) + '</small></span>' +
        '<span class="tl-god">' + esc(it.theme.title) + '</span>' +
        '<span class="tl-flag fit-' + fitClass(it.fit.verdict) + '">' + esc(fitEasy(it.fit.verdict)) + '</span>' +
        '</button>';
    });
    html += '</div>';
    html += '<div class="tl-detail" id="tlDaeunDetail"></div>';
    html += '</div>';
    return html;
  }

  function timelineSeunCard(tl) {
    var html = '<div class="card" id="tlSeunCard">';
    html += '<div class="card-title"><h2>올해 · 향후 10년 세운</h2><span class="hint">' + tl.seun.startYear + '~' + tl.seun.endYear + '년 · 카드를 누르면 상세</span></div>';
    html += '<div class="tl-track">';
    tl.seun.items.forEach(function (it, i) {
      html += '<button type="button" class="tl-item' + (it.current ? ' current' : '') + '" data-kind="seun" data-idx="' + i + '">' +
        '<span class="tl-age">' + it.year + '년 · ' + it.age + '세</span>' +
        '<span class="tl-gz">' + esc(it.hanja) + '<small>' + esc(it.ko) + '</small></span>' +
        '<span class="tl-god">' + esc(it.theme.title) + '</span>' +
        '<span class="tl-flag fit-' + fitClass(it.fit.verdict) + '">' + esc(fitEasy(it.fit.verdict)) + '</span>' +
        '</button>';
    });
    html += '</div>';
    html += '<div class="tl-detail" id="tlSeunDetail"></div>';
    html += '<p class="notice">' + esc(tl.seun.note) + '</p>';
    html += '</div>';
    return html;
  }

  function timelineWolunCard(tl) {
    var html = '<div class="card" id="tlWolunCard">';
    html += '<div class="card-title"><h2>월별 운세 (12개월)</h2><span class="hint">기준 연도 ' + tl.refYear + ' · 카드를 누르면 상세</span></div>';
    html += '<div class="tl-track">';
    tl.wolun.forEach(function (it, i) {
      html += '<button type="button" class="tl-item" data-kind="wolun" data-idx="' + i + '">' +
        '<span class="tl-age">' + esc(it.name) + '</span>' +
        '<span class="tl-gz">' + esc(it.hanjaGanzi) + '<small>' + esc(it.ko) + '</small></span>' +
        '<span class="tl-god">' + esc(it.theme.title) + '</span>' +
        '<span class="tl-flag fit-' + fitClass(it.fit.verdict) + '">' + esc(fitEasy(it.fit.verdict)) + '</span>' +
        '</button>';
    });
    html += '</div>';
    html += '<div class="tl-detail" id="tlWolunDetail"></div>';
    html += '<p class="notice">월운은 12절 절입 시각에 바뀝니다. 표시 시각은 한국 표준시입니다.</p>';
    html += '</div>';
    return html;
  }

  /* v2.5 — 카드 맨 앞의 한 줄 결론(headline)과 눈에 보이는 근거 한 줄(evidence). */
  function tlVerdictHead(it) {
    var html = '';
    if (it && it.headline) html += '<p class="tl-headline" style="margin:6px 0 4px;font-weight:700;font-size:.95rem;color:var(--text);line-height:1.5">' + esc(it.headline) + '</p>';
    if (it && it.evidence) html += '<p class="tl-evidence" style="margin:0 0 4px;font-size:.78rem;color:var(--muted);line-height:1.55">' + esc(it.evidence) + '</p>';
    return html;
  }
  /* v2.6 — 대운→세운→월운→오늘을 잇는 3층 연결 문단. */
  function tlLayerLinkHTML(it) {
    if (!it || !it.layerLink) return '';
    return '<p class="tl-layerlink" style="margin:8px 0 6px;padding:8px 10px;border-left:3px solid var(--gold);background:rgba(217,182,101,.08);border-radius:6px;font-size:.86rem;line-height:1.6;color:var(--text-dim)">' + esc(it.layerLink) + '</p>';
  }

  function daeunDetailHTML(it, r) {    var html = '<h4>' + it.order + '번째 대운 · ' + esc(it.ko) + ' <small>(' + esc(it.hanja) + ')</small>' + (it.current ? ' <span class="badge">현재</span>' : '') + '</h4>';
    html += '<div class="tl-sub">' + it.ageRange + ' · ' + it.startYear + '~' + (it.endYear - 1) + '년</div>';
    html += tlVerdictHead(it);
    html += '<p class="tl-easy">' + esc(themeEasy(it)) + ' ' + esc(it.fit.easyLine || it.fit.line) + '</p>';
    html += '<div class="chip-row"><span class="chip easy-chip">분위기 ' + esc(it.theme.title) + '</span>' +
      '<span class="chip easy-chip">내게 ' + esc(fitEasy(it.fit.verdict)) + '</span></div>';
    html += '<div class="tl-sec"><b>이 시기의 분위기</b><p style="margin:0;font-size:.88rem;color:var(--text-dim)">' + esc(it.theme.text) + '</p></div>';
    html += '<div class="tl-sec"><b>이 시기에 챙길 일</b><ul class="tl-list">' + it.checks.map(function (c) { return '<li>' + esc(c) + '</li>'; }).join('') + '</ul></div>';
    html += '<div class="tl-sec"><b>내 사주와 부딪히는 지점</b><div class="tl-rel-list">' + relPills(it.relations) + '</div></div>';
    html += '<div class="tl-sec"><b>포함된 해</b><div class="tl-years">' + it.years.map(function (y) {
      return '<span class="y' + (y.current ? ' current' : '') + '">' + y.year + ' ' + esc(y.ko) + '</span>';
    }).join('') + '</div></div>';
    html += '<details class="easy-basis"><summary>명리 용어·근거 보기</summary>' +
      '<p>천간 ' + esc(it.stemGod) + ' · 지지 ' + esc(it.branchGod) + ' · 용신·기신 ' + esc(it.fit.verdict) + ' · 핵심 테마 ' + esc(it.theme.title) + '</p>' +
      '<ul>' + it.fit.parts.map(function (p) { return '<li>' + esc(p.text) + '</li>'; }).join('') + '</ul></details>';
    return html;
  }

  function seunDetailHTML(it) {
    var html = '<h4>' + it.year + '년 · ' + esc(it.ko) + ' <small>(' + esc(it.hanja) + ')</small>' + (it.current ? ' <span class="badge">올해</span>' : '') + '</h4>';
    html += '<div class="tl-sub">' + it.age + '세</div>';
    html += tlVerdictHead(it);
    html += tlLayerLinkHTML(it);
    html += '<p class="tl-easy">' + esc(themeEasy(it)) + ' ' + esc(it.fit.easyLine || it.fit.line) + '</p>';
    html += '<div class="chip-row"><span class="chip easy-chip">이 해의 기운 ' + esc(godEasy(it.stemGod)) + '</span>' +
      '<span class="chip easy-chip">내게 ' + esc(fitEasy(it.fit.verdict)) + '</span></div>';
    html += '<div class="tl-sec"><b>이 해의 분위기</b><p style="margin:0;font-size:.88rem;color:var(--text-dim)">' + esc(it.flow.text) + '</p></div>';
    html += '<div class="tl-sec"><b>내 사주와 부딪히는 지점</b><div class="tl-rel-list">' + relPills(it.relations) + '</div></div>';
    if (it.daeun) {
      html += '<div class="tl-sec"><b>지금 큰 흐름과의 관계</b><p style="margin:0;font-size:.86rem;color:var(--text-dim)">' +
        it.daeun.order + '번째 큰 흐름(' + it.daeun.ageRange + ') ' + esc(it.daeun.ko) + (it.daeun.summary ? ' — ' + esc(it.daeun.summary) : ' — 뚜렷한 부딪힘 없음') + '</p></div>';
    }
    html += '<div class="tl-sec"><b>주의 · 활용 포인트</b><ul class="tl-list">' +
      it.cautions.map(function (c) { return '<li>' + esc(c) + '</li>'; }).join('') +
      it.do.map(function (c) { return '<li>활용: ' + esc(c) + '</li>'; }).join('') + '</ul></div>';
    html += '<details class="easy-basis"><summary>명리 용어·근거 보기</summary>' +
      '<p>십성 흐름 — 천간 ' + esc(it.stemGod) + ' · 지지 ' + esc(it.branchGod) + ' · 용신·기신 ' + esc(it.fit.verdict) + '</p>' +
      '<ul>' + it.fit.parts.map(function (p) { return '<li>' + esc(p.text) + '</li>'; }).join('') + '</ul></details>';
    return html;
  }

  function wolunDetailHTML(it) {
    var html = '<h4>' + esc(it.name) + ' 월 · ' + esc(it.ko) + ' <small>(' + esc(it.hanjaGanzi) + ')</small></h4>';
    html += '<div class="tl-sub">이 달의 시작 ' + esc(it.start) + '</div>';
    html += tlVerdictHead(it);
    html += tlLayerLinkHTML(it);
    html += '<p class="tl-easy">' + esc(themeEasy(it)) + ' ' + esc(it.fit.easyLine || it.fit.line) + '</p>';
    html += '<div class="chip-row"><span class="chip easy-chip">이 달의 기운 ' + esc(godEasy(it.stemGod)) + '</span>' +
      '<span class="chip easy-chip">내게 ' + esc(fitEasy(it.fit.verdict)) + '</span></div>';
    html += '<div class="tl-sec"><b>이 달의 분위기</b><p style="margin:0;font-size:.88rem;color:var(--text-dim)">' + esc(it.flow.text) + '</p></div>';
    html += '<div class="tl-sec"><b>내 사주와 부딪히는 지점</b><div class="tl-rel-list">' + relPills(it.relations) + '</div></div>';
    html += '<div class="tl-sec"><b>이번 달 행동 가이드</b><ul class="tl-list">' +
      it.do.map(function (c) { return '<li>하면 좋은 일: ' + esc(c) + '</li>'; }).join('') +
      it.avoid.map(function (c) { return '<li>피하면 좋은 일: ' + esc(c) + '</li>'; }).join('') +
      it.checks.map(function (c) { return '<li>점검: ' + esc(c) + '</li>'; }).join('') + '</ul></div>';
    html += '<details class="easy-basis"><summary>명리 용어·근거 보기</summary>' +
      '<p>십성 흐름 — 천간 ' + esc(it.stemGod) + ' · 지지 ' + esc(it.branchGod) + ' · 용신·기신 ' + esc(it.fit.verdict) + '</p>' +
      '<ul>' + it.fit.parts.map(function (p) { return '<li>' + esc(p.text) + '</li>'; }).join('') + '</ul></details>';
    return html;
  }

  function bindTimeline(tl) {
    if (!tl) return;
    var day = tl.today.day;
    var dIdx = 0;
    tl.daeun.items.forEach(function (it, i) { if (it.current) dIdx = i; });
    var detail = $('#tlDaeunDetail');
    if (detail) detail.innerHTML = daeunDetailHTML(tl.daeun.items[dIdx], null);
    $$('.tl-item[data-kind="daeun"]').forEach(function (b) {
      b.addEventListener('click', function () {
        var i = parseInt(b.getAttribute('data-idx'), 10);
        if (detail) detail.innerHTML = daeunDetailHTML(tl.daeun.items[i], null);
        $$('.tl-item[data-kind="daeun"]').forEach(function (x) { x.classList.remove('active'); });
        b.classList.add('active');
      });
    });
    if (tl.daeun.items[dIdx]) {
      var curBtn = document.querySelector('.tl-item[data-kind="daeun"][data-idx="' + dIdx + '"]');
      if (curBtn) curBtn.classList.add('active');
    }

    var sDetail = $('#tlSeunDetail');
    if (sDetail) sDetail.innerHTML = seunDetailHTML(tl.seun.items[0]);
    $$('.tl-item[data-kind="seun"]').forEach(function (b) {
      b.addEventListener('click', function () {
        var i = parseInt(b.getAttribute('data-idx'), 10);
        if (sDetail) sDetail.innerHTML = seunDetailHTML(tl.seun.items[i]);
        $$('.tl-item[data-kind="seun"]').forEach(function (x) { x.classList.remove('active'); });
        b.classList.add('active');
      });
    });
    if (tl.seun.items[0]) {
      var sBtn = document.querySelector('.tl-item[data-kind="seun"][data-idx="0"]');
      if (sBtn) sBtn.classList.add('active');
    }

    var wDetail = $('#tlWolunDetail');
    var wIdx = -1;
    tl.wolun.forEach(function (w, i) {
      if (wIdx >= 0) return;
      if (w.start && w.start <= (day.date.slice(0, 10) + ' 23:59')) wIdx = i;
    });
    if (wIdx < 0) wIdx = 0;
    if (wDetail && tl.wolun[wIdx]) wDetail.innerHTML = wolunDetailHTML(tl.wolun[wIdx]);
    $$('.tl-item[data-kind="wolun"]').forEach(function (b) {
      b.addEventListener('click', function () {
        var i = parseInt(b.getAttribute('data-idx'), 10);
        if (wDetail && tl.wolun[i]) wDetail.innerHTML = wolunDetailHTML(tl.wolun[i]);
        $$('.tl-item[data-kind="wolun"]').forEach(function (x) { x.classList.remove('active'); });
        b.classList.add('active');
      });
    });
    if (tl.wolun[wIdx]) {
      var wBtn = document.querySelector('.tl-item[data-kind="wolun"][data-idx="' + wIdx + '"]');
      if (wBtn) wBtn.classList.add('active');
    }
  }

  /* ---------- 오늘의 운세 ---------- */
  function ensureTimeline(result, analysis, date) {
    if (!TL) return null;
    try { return TL.build(result, analysis, { date: date || todayParts() }); } catch (e) { return null; }
  }

  function todayContextHTML(tl) {
    var html = '<div class="today-grid">';
    var d = tl.daeun.current;
    html += '<div class="today-ctx"><div class="tc-k">지금 지나가는 큰 흐름</div>' +
      (d ? '<div class="tc-v">' + esc(d.ko) + ' <small>' + esc(d.ageRange) + '</small></div>' +
        '<div class="tc-s">' + esc(d.theme.title) + ' — ' + esc(godEasy(d.stemGod)) + '</div>' +
        '<div class="tc-fit">내게 ' + esc(fitEasy(d.fit.verdict)) + ' · ' + esc(d.fit.easyLine || d.fit.line) + '</div>'
        : '<div class="tc-v">아직 시작 전</div><div class="tc-s">큰 흐름이 시작되기 전이라 한 해 흐름만으로 봐요.</div>') +
      '</div>';
    var y = tl.today.year;
    html += '<div class="today-ctx"><div class="tc-k">올해의 기운</div>' +
      (y ? '<div class="tc-v">' + y.year + '년 ' + esc(y.ko) + '</div>' +
        '<div class="tc-s">' + esc(y.flow) + '</div>' +
        '<div class="tc-fit">내게 ' + esc(fitEasy(y.fit)) + '</div>'
        : '<div class="tc-v">계산 없음</div>') + '</div>';
    var m = tl.today.month;
    html += '<div class="today-ctx"><div class="tc-k">이번 달의 기운</div>' +
      (m ? '<div class="tc-v">' + esc(m.name) + ' · ' + esc(m.ko) + '</div>' +
        '<div class="tc-s">' + esc(godEasy(m.stemGod)) + (m.branchGod && m.branchGod !== m.stemGod ? ' · ' + esc(godEasy(m.branchGod)) : '') + '</div>'
        : '<div class="tc-v">범위 밖</div><div class="tc-s">기준 연도의 12개월 범위를 벗어난 날짜예요.</div>') + '</div>';
    html += '</div>';
    return html;
  }

  function weekStripHTML(week) {
    var html = '<div class="week-strip">';
    week.forEach(function (d) {
      var tag = d.relations.chung.length ? '부딪힘' : (d.relations.hap.length ? '묶임' : (d.relations.hyeong.length ? '답답' : '무난'));
      var cls = d.relations.chung.length ? 'chung' : (d.relations.hap.length ? 'hap' : '');
      html += '<div class="wd' + (d.current ? ' current' : '') + '">' +
        '<span>' + d.date.slice(5) + '</span><b>' + esc(d.ko) + '</b>' +
        '<span class="wtag ' + cls + '">' + esc(tag) + '</span></div>';
    });
    html += '</div>';
    return html;
  }

  /* v3.13: 「오늘의 운세」 화면 위 7일 빠른 이동 스트립 (고른 날 앞뒤 3일 = 7칸) */
  function clearTodayStrip() {
    var box = $('#todayWeekStrip');
    if (box) { box.hidden = true; box.innerHTML = ''; }
    clearTodayFlow();
    todayBodyState = null;
  }

  /* v3.15: 「7일 흐름」 이야기형 풀이 카드 — 스트립 모델을 그대로 받아 3문단을 그린다
     v3.16: 같은 카드에 「앞 7일과 비교 한 줄」(SajuV316)과 「보고 있는 날 미니 눈금」을 끼운다
     v3.17: 카드 머리에 「짧게 보기 / 전체 보기」 토글(SajuV317). 상태는 화면 메모리에만 둔다(저장 안 함)
     v3.18: 카드 아래에 「하루씩 보기」 토글·하루 한 줄 목록 7개(SajuV318). 펼침 상태는 화면 메모리에만 둔다(기본 접힘)
     v3.19: 7줄 각각을 그 날의 일진 간지·십성과 기존 엔진의 날별 행동 조언으로 날별 고유 한 줄로 바꾼다(SajuV319.enhance)
     v3.20: 그 7줄의 요일 어긋난 접두를 벗기고 「쉬운 말만 보기」면 십성 원어를 쉬운 말로 바꾼다(SajuV320.enhance)
     v3.21: 그 7줄 머리에 엔진 fit 값이 있으면 내게 부합 배지를 붙인다(SajuV321.enhanceFlow) */
  var todayFlowCtx = null;
  var todayFlowShort = false;
  var todayFlowDayOpen = false;
  /* v3.17: 날짜 바뀜 대비 — 마지막으로 그린 오늘의 운세(오늘 날짜가 바뀌면 화면으로 돌아왔을 때 다시 그린다) */
  var todayBodyState = null;
  var refDefaultDate = null;

  function dateKeyOf(parts) {
    var t = parts || todayParts();
    return t.year + '-' + pad2(t.month) + '-' + pad2(t.day);
  }

  /* v3.17: 앱을 켜 둔 채 날짜가 바뀐 뒤 화면으로 돌아오면(visibilitychange·pageshow) —
     · 오늘의 운세를 보고 있었으면 새 오늘 기준으로 다시 그리고(다른 날을 골라 보고 있었으면 그 날은 그대로,
       오늘 배지·눈금의 오늘 표시만 새 날짜로),
     · 사용자가 바꾸지 않은 분석 기준 날짜(#refDate 기본값)도 새 오늘로 옮긴다. */
  function refreshTodayForNewDay() {
    var nowKey = dateKeyOf(todayParts());
    var refEl = $('#refDate');
    if (refEl && refDefaultDate && refEl.value === refDefaultDate && refDefaultDate !== nowKey) {
      refEl.value = nowKey;
      refDefaultDate = nowKey;
    }
    if (currentView !== 'today' || !todayBodyState || !todayBodyState.result) return;
    if (todayBodyState.todayKey === nowKey) return;
    var st = todayBodyState;
    renderTodayBody(st.result, st.analysis, st.date || undefined);
  }

  function clearTodayFlow() {
    var box = $('#todayWeekFlow');
    if (box) { box.hidden = true; box.innerHTML = ''; }
    todayFlowCtx = null;
  }

  function renderTodayFlow(model) {
    var box = $('#todayWeekFlow');
    if (!box) return;
    if (!V315 || !model) { clearTodayFlow(); return; }
    var flow = null;
    try { flow = V315.buildWeekFlow(model); } catch (e) { flow = null; }
    if (!flow) { clearTodayFlow(); return; }
    var flowHtml = V315.flowHTML(flow);
    if (V316 && V316.enhanceFlowHTML) {
      var cmp = null;
      if (V316.compareWithPrev && todayFlowCtx) {
        try { cmp = V316.compareWithPrev(model, todayFlowCtx.result, todayFlowCtx.analysis); } catch (e) { cmp = null; }
      }
      try { flowHtml = V316.enhanceFlowHTML(flowHtml, model, cmp); } catch (e) { /* 비교 줄·눈금 없이 v3.15 카드 그대로 */ }
    }
    box.innerHTML = flowHtml;
    if (V317 && V317.mount) {
      try {
        V317.mount(box, {
          short: todayFlowShort,
          onToggle: function (next) { todayFlowShort = !!next; }
        });
      } catch (e) { /* 토글 없이 v3.16 카드 그대로 */ }
    }
    if (V318 && V318.mount) {
      try {
        V318.mount(box, {
          model: model,
          open: todayFlowDayOpen,
          onToggle: function (next) { todayFlowDayOpen = !!next; },
          onPick: function (dateStr) {
            if (!V313 || !V313.parseDate || !todayFlowCtx) return;
            var picked = V313.parseDate(dateStr);
            if (picked) renderTodayBody(todayFlowCtx.result, todayFlowCtx.analysis, picked);
          }
        });
      } catch (e) { /* 하루씩 보기 없이 v3.17 카드 그대로 */ }
    }
    if (V319 && V319.enhance) {
      try {
        V319.enhance(box, {
          model: model,
          result: todayFlowCtx ? todayFlowCtx.result : null,
          analysis: todayFlowCtx ? todayFlowCtx.analysis : null
        });
      } catch (e) { /* 날별 고유 한 줄 없이 v3.18 목록 그대로 */ }
    }
    /* v3.20: 같은 7줄 글자에 요일 접두 보정 · 「쉬운 말만 보기」 연동( SajuV320.enhance ) */
    if (V320 && V320.enhance) {
      try {
        V320.enhance(box, {
          model: model,
          result: todayFlowCtx ? todayFlowCtx.result : null,
          analysis: todayFlowCtx ? todayFlowCtx.analysis : null
        });
      } catch (e) { /* 요일 보정·쉬운 말 연동 없이 v3.19 한 줄 그대로 */ }
    }
    /* v3.21: 7줄 머리에 엔진 fit 값(dayFortune().fit.verdict)이 있는 줄만 부합 배지( SajuV321.enhanceFlow ) */
    if (V321 && V321.enhanceFlow) {
      try { V321.enhanceFlow(box); } catch (e) { /* 배지 없이 v3.20 7줄 그대로 */ }
    }
    /* v3.22: 줄 aria-label 에도 같은 부합 배지 값을 넣는다( SajuV322.enhanceFlow ) */
    if (V322 && V322.enhanceFlow) {
      try { V322.enhanceFlow(box); } catch (e) { /* aria 없이 v3.21 배지 그대로 */ }
    }
    box.setAttribute('aria-label', '7일 흐름 · ' + flow.rangeLabel);
    box.hidden = false;
  }

  function renderTodayStrip(result, analysis, centerDate) {
    var box = $('#todayWeekStrip');
    if (!box) return null;
    if (!V313 || !result || !analysis) { clearTodayStrip(); return null; }
    var center = centerDate && centerDate.year ? centerDate : todayParts();
    var model = null;
    /* v3.14: 스트립 모델·HTML은 SajuV314(이전 주·다음 주 버튼 포함)를 먼저 쓴다. 없으면 v3.13 그대로 */
    var stripMod = (V314 && V314.buildWeekStrip && V314.stripHTML) ? V314 : V313;
    try { model = stripMod.buildWeekStrip(result, analysis, center, todayParts()); } catch (e) { model = null; }
    if (!model || !model.days || !model.days.length) { clearTodayStrip(); return null; }
    box.innerHTML = stripMod.stripHTML(model);
    box.hidden = false;
    $$('.v313-day', box).forEach(function (b) {
      b.addEventListener('click', function () {
        var p = V313.parseDate(b.getAttribute('data-v313-date'));
        if (!p) return;
        if (V313.dateKey(p) === V313.dateKey(center)) return;
        renderTodayBody(result, analysis, p);
      });
    });
    /* v3.14: ‹ 이전 주 / 다음 주 › — 고른 날을 ±7일 옮겨 스트립을 다시 그 날 앞뒤 3일로 채운다 */
    $$('.v314-week-btn', box).forEach(function (b) {
      b.addEventListener('click', function () {
        var delta = parseInt(b.getAttribute('data-v314-week'), 10) || 0;
        if (!delta) return;
        var shifted = (V314 && V314.weekShift) ? V314.weekShift(center, delta) : V313.shiftParts(center, delta);
        renderTodayBody(result, analysis, shifted);
      });
    });
    var todayBtn = $('.v313-week-today-btn', box);
    if (todayBtn) todayBtn.addEventListener('click', function () {
      renderTodayBody(result, analysis, todayParts());
    });
    /* 고른 날짜가 스트립 가운데로 오게 가로 스크롤만 맞춘다(세로 스크롤은 건드리지 않음) */
    var track = $('.v313-week-track', box);
    var sel = $('.v313-day.is-selected', box);
    if (track && sel) {
      var target = sel.offsetLeft - (track.clientWidth - sel.offsetWidth) / 2;
      var max = track.scrollWidth - track.clientWidth;
      track.scrollLeft = Math.max(0, Math.min(max, target));
    }
    return model;
  }

  function renderTodayBody(result, analysis, date) {
    if (!result) return;
    var todayViewDate = date || todayParts();
    var tl = ensureTimeline(result, analysis, todayViewDate);
    if (!tl) {
      clearTodayStrip();
      $('#todayBody').innerHTML = '<div class="card"><div class="inline-error show">오늘의 운세를 계산하지 못했습니다.</div></div>';
      return;
    }
    lastTimeline = tl;
    var persona = settings.persona === 'auto' ? CH.resolve('auto', result.input.gender) : settings.persona;
    var meta = CH.meta(persona);
    var t = tl.today;
    var html = '';
    html += '<div class="brief-card today-brief" data-persona="' + persona + '" data-pose="advice">' +
      '<div class="brief-portrait"><img src="' + CH.src(persona, 'advice') + '" alt="' + esc(meta.alt) + ' · 오늘의 운세" width="600" height="900"></div>' +
      '<div class="brief-bubble" role="note"><div class="brief-who"><b>' + esc(meta.name) + '</b><span>오늘의 운세</span></div>' +
      '<p class="brief-line">' + esc(t.line) + '</p>' +
      '<div class="brief-sign"><span class="seal-mini" aria-hidden="true">命</span><span>' + esc(meta.signature) + '</span></div></div></div>';

    html += '<div class="card">';
    html += '<div class="card-title"><h2>' + esc(t.date) + '</h2>' +
      '<span class="hint">' + esc(godEasy(t.day.stemGod)) + '</span></div>';
    html += '<div class="today-date-row"><label for="todayDate">다른 날짜 보기</label>' +
      '<input type="date" id="todayDate" min="1900-01-01" max="2050-12-31" value="' +
      todayViewDate.year + '-' + pad2(todayViewDate.month) + '-' + pad2(todayViewDate.day) + '">' +
      '<button class="btn ghost small" id="todayDateBtn" type="button">그날의 운세</button></div>';
    html += '<div class="chip-row" style="margin-bottom:6px">' + chartChipsHTML(result) + '</div>';
    html += '<div class="tl-rel-list" style="margin-bottom:10px">' + relPills(t.day.relations) + '</div>';
    html += '<p class="notice" style="margin-top:0">' + esc(t.day.theme.title) + ' — ' + esc(t.day.theme.text) + '</p>';
    if (t.day.evidence) html += '<p class="tl-evidence" style="margin:0 0 8px;font-size:.78rem;color:var(--muted);line-height:1.55">' + esc(t.day.evidence) + '</p>';
    html += tlLayerLinkHTML(t);
    html += todayContextHTML(tl);
    html += '<div class="today-do" id="todayDo">';
    html += '<div class="box good"><b>하면 좋은 일</b><ul>' + t.day.do.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>';
    html += '<div class="box bad"><b>피하면 좋은 일</b><ul>' + t.day.avoid.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>';
    html += '<div class="box check"><b>점검</b><ul>' + (t.checklist.length ? t.checklist : ['특이 점검 없음']).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>';
    html += '</div>';
    html += '<div class="sep-title">앞으로 7일</div>' + weekStripHTML(t.week);
    html += '<p class="notice" style="margin-top:10px">' + esc(t.note) + '</p>';
    html += '<div class="today-actions">' +
      '<button class="btn primary small" id="todayOpenFull" type="button">이 사주 전체 분석 · 인생 흐름 보기</button>' +
      '<button class="btn ghost small" id="todayChange" type="button">다른 생년월일로 보기</button></div>';
    html += '</div>';
    html += '<div class="card"><p class="notice" style="margin:0">사주명리학은 과학적으로 검증된 미래 예측 수단이 아닙니다. 오늘의 운세는 원국과 그날 간지의 관계를 규칙으로 풀어 쓴 참고 자료이며, 특정 사건을 예고하지 않습니다.</p></div>';
    $('#todayBody').innerHTML = html;
    var todayStory = null;
    if (V37 && V37.enhanceToday) { try { todayStory = V37.enhanceToday(tl, result, analysis); } catch (e) { } }
    /* v3.21: 오늘의 운세 본문 「하면 좋은 일 / 피하면 좋은 일 / 점검」 목록과 오늘 이야기 인용의
       요일 어긋난 접두를 표시에서만 벗긴다( SajuV321.enhanceTodayBody — 실제 선택 날짜 기준, 원문은 data-v321-raw) */
    if (V321 && V321.enhanceTodayBody) {
      try { V321.enhanceTodayBody(todayViewDate, { story: todayStory, tl: tl }); } catch (e) { /* 보정 없이 엔진 원문 그대로 */ }
    }
    todayFlowCtx = { result: result, analysis: analysis };
    var flowTodayKey = dateKeyOf(todayParts());
    var flowShownKey = date ? dateKeyOf(date) : null;
    todayBodyState = {
      result: result,
      analysis: analysis,
      /* v3.17: 오늘(또는 「오늘로」·오늘 날짜 칸)을 보고 있으면 date 를 null 로 두어 날짜가 바뀌면 새 오늘로 따라간다.
         다른 날을 골라 보고 있을 때만 그 날짜를 지킨다. */
      date: (flowShownKey && flowShownKey !== flowTodayKey) ? { year: date.year, month: date.month, day: date.day } : null,
      todayKey: flowTodayKey
    };
    var weekModel = renderTodayStrip(result, analysis, todayViewDate);
    renderTodayFlow(weekModel);

    var open = $('#todayOpenFull');
    if (open) open.addEventListener('click', function () {
      lastResult = result;
      lastAnalysis = analysis;
      lastTimeline = tl;
      renderResult(result);
      setView('result');
      activatePanel('fortune');
      /* v1.9: 「인생 흐름」을 보러 왔으니 그 장으로 바로 넘긴다 */
      if (V19) {
        var chs = V19.chapters();
        for (var ci = 0; ci < chs.length; ci++) { if (chs[ci].target === 'tlDaeunCard') { V19.goTo(ci); break; } }
      }
    });
    var dateBtn = $('#todayDateBtn');
    if (dateBtn) dateBtn.addEventListener('click', function () {
      var raw = $('#todayDate').value;
      var parts = (raw || '').split('-').map(function (x) { return parseInt(x, 10); });
      if (parts.length !== 3 || !parts[0] || isNaN(parts[0])) { toast('날짜를 선택해 주세요.'); return; }
      var picked = { year: parts[0], month: parts[1], day: parts[2] };
      if (picked.year < 1900 || picked.year > 2050) { toast('1900~2050년 사이만 지원합니다.'); return; }
      renderTodayBody(result, analysis, picked);
    });
    var change = $('#todayChange');
    if (change) change.addEventListener('click', function () {
      clearTodaySource();
      clearTodayStrip();
      $('#todayFormWrap').hidden = false;
      $('#todayHaveResult').hidden = true;
      $('#todayExampleNote').hidden = false;
      $('#todayBody').innerHTML = '';
      var y = $('#todayQuickForm');
      if (y) y.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
  }

  /* v3.12: 기록 카드 「오늘 운세」 → 그 사람의 생년월일시로 오늘의 운세 화면을 바로 연다 */
  function clearTodaySource() {
    todaySource = null;
    var note = $('#todayRecordNote');
    if (note) { note.textContent = ''; note.hidden = true; }
    var useBtn = $('#todayUseResult');
    if (useBtn) useBtn.textContent = '이 사주로 오늘의 운세 보기';
  }

  /* v3.14: 받침에 맞춰 '로/으로' — 이름 뒤 조사(기록 「민지」로 · 기록 「기헌」으로) */
  function josaRo(word) {
    if (V314 && V314.roFor) return V314.roFor(word);
    var s = String(word == null ? '' : word);
    if (!s) return '로';
    var c = s.charCodeAt(s.length - 1);
    if (c < 0xAC00 || c > 0xD7A3) return '로';
    var j = (c - 0xAC00) % 28;
    return (j === 0 || j === 8) ? '로' : '으로';
  }

  function recordNoteText(kind, name) {
    if (V314 && V314.recordNote) return V314.recordNote(kind, name);
    return '기록 「' + name + '」' + josaRo(name) + (kind === 'newyear' ? ' 2027 신년운세를 보고 있습니다.' : ' 오늘의 운세를 보고 있습니다.');
  }

  function showTodaySourceNote(src) {
    var note = $('#todayRecordNote');
    if (!note) return;
    if (src && src.name) {
      note.textContent = recordNoteText('today', src.name);
      note.hidden = false;
    } else {
      note.textContent = '';
      note.hidden = true;
    }
  }

  function openTodayForRecord(rec) {
    if (!rec || !rec.input) return false;
    var r;
    try { r = MR.compute(rec.input); } catch (e) { r = null; }
    if (!r || !r.ok) {
      toast('이 기록으로 오늘의 운세를 계산하지 못했습니다. 저장된 출생 정보를 확인해 주세요.');
      return false;
    }
    var an = null;
    if (SA) { try { an = SA.analyze(r); } catch (e) { an = null; } }
    if (!an) {
      toast('구조 분석을 계산하지 못했습니다.');
      return false;
    }
    var name = recordDisplayName(rec);
    setView('today', { record: { id: rec.id || '', name: name, result: r, analysis: an } });
    toast('「' + name + '」 기록으로 오늘의 운세를 열었습니다.');
    return true;
  }

  function openTodayView(src) {
    var haveBox = $('#todayHaveResult');
    var formWrap = $('#todayFormWrap');
    var exNote = $('#todayExampleNote');
    var useBtn = $('#todayUseResult');
    if (src && src.result && src.analysis) {
      /* v3.12: 기록에서 넘어온 경우 — 그 기록의 생년월일시로 오늘의 운세를 그린다 */
      todaySource = src;
      todayResult = src.result;
      todayAnalysis = src.analysis;
      if (haveBox) haveBox.hidden = false;
      if (formWrap) formWrap.hidden = true;
      if (exNote) exNote.hidden = true;
      if (useBtn) useBtn.textContent = '이 기록으로 오늘의 운세 다시 보기';
      var srcChips = $('#todayChartChips');
      if (srcChips) srcChips.innerHTML = chartChipsHTML(src.result);
      showTodaySourceNote(src);
      renderTodayBody(src.result, src.analysis);
      return;
    }
    clearTodaySource();
    var have = !!lastResult;
    if (haveBox) haveBox.hidden = !have;
    if (formWrap) formWrap.hidden = have;
    if (!have && exNote) exNote.hidden = false;
    if (have) {
      var chips = $('#todayChartChips');
      if (chips) chips.innerHTML = chartChipsHTML(lastResult);
      if (!lastAnalysis) {
        try { lastAnalysis = SA.analyze(lastResult); } catch (e) { lastAnalysis = null; }
      }
      if (lastAnalysis) renderTodayBody(lastResult, lastAnalysis);
    } else if (todayResult && todayAnalysis) {
      if (haveBox) haveBox.hidden = true;
      if (formWrap) formWrap.hidden = true;
      renderTodayBody(todayResult, todayAnalysis);
    } else {
      clearTodayStrip();
      $('#todayBody').innerHTML = '';
    }
  }

  function bindTodayView() {
    setupPersonForm('todayQuickForm', 'tq', { year: 1992, month: 4, day: 5, hour: 12, minute: 0 });
    var useBtn = $('#todayUseResult');
    if (useBtn) useBtn.addEventListener('click', function () {
      if (todaySource) {
        renderTodayBody(todaySource.result, todaySource.analysis);
        $('#todayFormWrap').hidden = true;
        return;
      }
      if (!lastResult) return;
      renderTodayBody(lastResult, lastAnalysis || SA.analyze(lastResult));
      $('#todayFormWrap').hidden = true;
    });
    var otherBtn = $('#todayOtherBtn');
    if (otherBtn) otherBtn.addEventListener('click', function () {
      clearTodaySource();
      clearTodayStrip();
      $('#todayHaveResult').hidden = true;
      $('#todayFormWrap').hidden = false;
      $('#todayExampleNote').hidden = false;
      $('#todayBody').innerHTML = '';
    });
    var submit = $('#todaySubmit');
    if (submit) submit.addEventListener('click', function () {
      var got = computePersonForm('tq', '#todayError');
      if (!got || !got.analysis) {
        if (!got) return;
        setInlineError('#todayError', ['구조 분석을 계산하지 못했습니다.']);
        return;
      }
      clearTodaySource();
      todayResult = got.result;
      todayAnalysis = got.analysis;
      $('#todayFormWrap').hidden = true;
      $('#todayExampleNote').hidden = true;
      $('#todayHaveResult').hidden = true;
      renderTodayBody(got.result, got.analysis);
      var body = $('#todayBody');
      if (body) body.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }

  /* ---------- 신년운세 ---------- */
  function nyAvailable() { return !!(NY && NY.isActive()); }

  function renderNewYearBanner() {
    var box = $('#homeNewYearBanner');
    var on = nyAvailable();
    if (box) box.hidden = !on;
    if (!on) return;
    var gz = NY.yearGanji(NY.NEW_YEAR);
    var kicker = $('#homeNewYearKicker');
    if (kicker) kicker.textContent = gz.year + ' · ' + gz.ko + '년';
    var title = $('#homeNewYearTitle');
    if (title) title.textContent = NY.yearTitle(NY.NEW_YEAR) + ' — 나의 한 해 미리 보기';
    var nyKicker = $('#nyYearKicker');
    if (nyKicker) nyKicker.textContent = gz.year + ' ' + gz.ko + '년';
    var nyTitle = $('#newYearTitle');
    if (nyTitle) nyTitle.textContent = NY.yearTitle(NY.NEW_YEAR);
  }

  function newYearEntryCard() {
    if (!nyAvailable()) return '';
    var gz = NY.yearGanji(NY.NEW_YEAR);
    return '<div class="card ny-banner" style="margin:0 0 14px">' +
      '<div class="ny-banner-body">' +
      '<span class="ny-banner-kicker">' + esc(gz.year + ' · ' + gz.ko + '년') + '</span>' +
      '<b>' + esc(NY.yearTitle(NY.NEW_YEAR)) + '</b>' +
      '<span class="ny-banner-desc">이 사주로 ' + esc(gz.year + '년') + ' 한 해를 일·돈·사랑·건강 네 가지로 미리 봅니다.</span>' +
      '</div>' +
      '<button class="btn primary" type="button" id="nyFromResult">신년운세 보기</button></div>';
  }

  function nyPointHTML(p) {
    var mark = { '일': '業', '돈': '財', '사랑': '緣', '건강': '健' }[p.key] || p.key.charAt(0);
    var html = '<div class="ny-point" data-point="' + esc(p.key) + '">';
    html += '<h3><span class="ny-ico" aria-hidden="true">' + esc(mark) + '</span>' + esc(p.label) + '</h3>';
    html += '<p>' + esc(p.text) + '</p>';
    if (p.evidence) html += '<span class="ny-evidence" style="display:block;margin:2px 0 6px;font-size:.78rem;color:var(--muted);line-height:1.55">' + esc(p.evidence) + '</span>';
    if (p.note) html += '<span class="ny-note">' + esc(p.note) + '</span>';
    html += '<details class="easy-basis ny-basis"><summary>명리 용어·근거 보기</summary><ul>' +
      (p.basis || []).map(function (b) { return '<li>' + esc(b) + '</li>'; }).join('') + '</ul></details>';
    html += '</div>';
    return html;
  }

  function nyMonthListHTML(list, tone, title) {
    var html = '<div class="ny-month ' + (tone === 'good' ? 'good' : 'caution') + '">';
    html += '<span class="ny-month-k">' + esc(title) + '</span><ul>';
    list.forEach(function (m) {
      html += '<li data-month="' + m.month + '">' +
        '<div class="ny-m-head"><span class="ny-m-num">' + m.label + '</span>' +
        '<span class="ny-m-jeol">' + esc(m.jeol) + '월 · ' + esc(m.ko) + '</span></div>' +
        '<span class="ny-m-why">' + esc(m.why) + '</span>' +
        (m.scene ? '<span class="ny-m-scene"><b>이 달에 해볼 것</b> ' + esc(m.scene) + '</span>' : '') +
        '<details class="easy-basis ny-basis"><summary>명리 용어·근거 보기</summary><ul>' +
        '<li>' + esc(m.month + '월 ' + m.jeol + '월 ' + m.ko + '(' + m.hanja + ') — 천간 ' + m.stemGod + ' · 지지 ' + m.branchGod) + '</li>' +
        '<li>' + esc('내게 ' + m.fit.verdict + ' — ' + m.fit.parts.map(function (x) { return x.text; }).join(' / ')) + '</li>' +
        '<li>' + esc('원국 관계: ' + (m.relations.summary || '뚜렷한 합·충 없음')) + '</li>' +
        '</ul></details></li>';
    });
    html += '</ul></div>';
    return html;
  }

  function nyCalCellHTML(m) {
    return '<button type="button" class="ny-cal-cell ' + esc(m.grade) + '" data-month="' + m.month + '" aria-pressed="false" aria-controls="nyCalDetail" aria-label="' +
      esc(m.label + ' ' + m.jeol + '월 ' + m.ko + ' · ' + m.gradeWord) + '">' +
      '<span class="ny-cal-m">' + esc(m.label) + '</span>' +
      '<span class="ny-cal-j">' + esc(m.jeol) + ' · ' + esc(m.ko) + '</span>' +
      '<span class="ny-cal-g">' + esc(m.gradeWord) + '</span></button>';
  }

  /* 달을 누르면 그 달의 기존 문구만 펼친다(새 문장 생성 없음). */
  function nyCalDetailHTML(m) {
    if (!m) return '<p class="ny-cd-empty">달을 누르면 그 달의 흐름이 여기에 펼쳐집니다.</p>';
    var g = m.guide || {};
    var html = '<div class="ny-cd-head"><span class="ny-cd-no">' + m.month + '월</span>' +
      '<span class="ny-cd-gz">' + esc(m.jeol) + '월 · ' + esc(m.ko) + ' ' + esc(m.hanja) + '</span>' +
      '<span class="ny-cd-grade ' + esc(m.grade) + '">' + esc(m.gradeWord) + '</span></div>';
    /* v2.8 — 그 달 간지·십성·관계·계절에 맞는 「이 달에 해볼 것」 실천 한 줄 */
    if (m.scene) html += '<div class="ny-cd-scene"><span class="ny-cd-scene-k">이 달의 실천 한 줄</span><p>' + esc(m.scene) + '</p></div>';
    html += '<p class="ny-cd-theme"><b>' + esc(m.theme.title) + '</b> ' + esc(m.theme.text) + '</p>';
    html += '<p class="ny-cd-fit">이 달의 기운 <b>' + esc(m.fit.verdict) + '</b> — ' + esc(m.fit.easyLine || m.fit.line) + '</p>';
    var doList = (g.do || []).slice(0, 3);
    var avoidList = (g.avoid || []).slice(0, 2);
    html += '<div class="today-do ny-cd-do">';
    if (doList.length) html += '<div class="box good"><b>이 달에 해볼 것</b><ul>' + doList.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>';
    if (avoidList.length) html += '<div class="box bad"><b>피하면 좋은 것</b><ul>' + avoidList.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>';
    html += '</div>';
    html += '<details class="easy-basis ny-basis"><summary>명리 용어·근거 보기</summary><ul>' +
      '<li>' + esc(m.month + '월 ' + m.jeol + '월 ' + m.ko + '(' + m.hanja + ') — 천간 ' + m.stemGod + ' · 지지 본기 ' + m.branchGod) + '</li>' +
      (m.scene ? '<li>' + esc('실천 장면 기준: 천간 ' + m.stemGod + ' 묶음의 계절 행동 + ' + (m.relations && m.relations.hasAny ? '원국 관계(' + m.relations.summary + ') · ' : '') + '내게 ' + m.fit.verdict + ' 판정의 결') + '</li>' : '') +
      '<li>' + esc('내게 ' + m.fit.verdict + ' — ' + m.fit.parts.map(function (x) { return x.text; }).join(' / ')) + '</li>' +
      '<li>' + esc('원국 관계: ' + (m.relations.summary || '뚜렷한 합·충 없음')) + '</li>' +
      '<li>' + esc('절입 ' + m.start) + '</li>' +
      '</ul></details>';
    return html;
  }

  function bindNewYearCalendar(data) {
    var cal = $('#nyCal');
    var box = $('#nyCalDetail');
    if (!cal || !box) return;
    var byMonth = {};
    (data.months || []).forEach(function (m) { byMonth[m.month] = m; });
    box.innerHTML = nyCalDetailHTML(null);
    $$('.ny-cal-cell', cal).forEach(function (cell) {
      cell.addEventListener('click', function () {
        var mm = parseInt(cell.getAttribute('data-month'), 10);
        var m = byMonth[mm];
        if (!m) return;
        var wasOn = cell.getAttribute('aria-pressed') === 'true';
        $$('.ny-cal-cell', cal).forEach(function (c) {
          c.classList.remove('selected');
          c.setAttribute('aria-pressed', 'false');
        });
        if (wasOn) {
          box.innerHTML = nyCalDetailHTML(null);
          return;
        }
        cell.classList.add('selected');
        cell.setAttribute('aria-pressed', 'true');
        box.innerHTML = nyCalDetailHTML(m);
      });
    });
  }

  function renderNewYearBody(result, analysis) {
    if (!result || !NY) return;
    var body = $('#newYearBody');
    if (!body) return;
    var data = null;
    try { data = NY.build(result, analysis); } catch (e) { data = null; }
    if (!data) {
      body.innerHTML = '<div class="card"><div class="inline-error show">신년운세를 계산하지 못했습니다. 생년월일을 다시 확인해 주세요.</div></div>';
      return;
    }
    nyData = data;
    nyResult = result;
    nyAnalysis = analysis;
    var persona = settings.persona === 'auto' ? CH.resolve('auto', result.input.gender) : settings.persona;
    var meta = CH.meta(persona);

    var html = '';
    html += '<div class="card ny-hero">';
    html += '<span class="ny-ribbon">' + esc(data.kicker) + '</span>';
    html += '<h2 class="ny-title" id="nyTitle">' + esc(data.title) + '</h2>';
    html += '<p class="ny-sub">' + (data.name ? esc(data.name) + ' 님 · ' : '') + '세운과 12개월 월운을 기존 계산 그대로 쉬운 말로 풀었습니다.</p>';
    html += '<span class="ny-nick"><span>올해의 별명</span><b>' + esc(data.nickname) + '</b></span>';
    html += '<p class="ny-summary">' + esc(data.summary) + '</p>';
    html += '<div class="chip-row" style="margin-top:10px">' +
      '<span class="chip easy-chip">세운 ' + esc(data.seun.ko) + ' ' + esc(data.seun.hanja) + '</span>' +
      '<span class="chip easy-chip">내게 ' + esc(fitEasy(data.seun.fit.verdict)) + '</span>' +
      '<span class="chip easy-chip">' + esc(data.seun.theme.title) + '</span></div>';
    html += '<details class="easy-basis ny-basis"><summary>명리 용어·근거 보기</summary><ul>' +
      '<li>' + esc(data.basis.seunRule) + '</li>' +
      '<li>' + esc('세운 천간 ' + data.seun.ko.charAt(0) + ' = 일간 ' + result.dayMaster.stemKo + ' 기준 ' + data.seun.stemGod + ' · 지지 ' + data.seun.ko.charAt(1) + ' 본기 기운 = ' + data.seun.branchGod) + '</li>' +
      '<li>' + esc('내 사주와의 관계: ' + (data.seun.relations.summary || '뚜렷한 합·충 없음')) + '</li>' +
      (data.seun.daeun ? '<li>' + esc('지금 큰 흐름(' + data.seun.daeun.ageRange + ') ' + data.seun.daeun.ko + (data.seun.daeun.summary ? ' — ' + data.seun.daeun.summary : ' — 뚜렷한 부딪힘 없음')) + '</li>' : '') +
      '</ul><p>' + esc(data.basis.note) + '</p></details>';
    /* v2.5 — 부합도 고지문은 화면에 한 번만 분명히 보여 준다(카드·달마다 반복하지 않음). */
    html += '<p class="notice ny-fitnote" style="margin-top:0">' + esc(data.basis.fitNote || (NY && NY._internal && NY._internal.FIT_NOTE) || '') + '</p>';
    html += '</div>';

    html += '<div class="brief-card today-brief" data-persona="' + persona + '" data-pose="advice">' +
      '<div class="brief-portrait"><img src="' + CH.src(persona, 'advice') + '" alt="' + esc(meta.alt) + ' · 신년운세" width="600" height="900"></div>' +
      '<div class="brief-bubble" role="note"><div class="brief-who"><b>' + esc(meta.name) + '</b><span>신년운세</span></div>' +
      '<p class="brief-line" id="nyBriefLine">' + esc(data.personaLine) + '</p>' +
      '<div class="brief-sign"><span class="seal-mini" aria-hidden="true">命</span><span>' + esc(meta.signature) + '</span></div></div></div>';

    html += '<div class="card">';
    html += '<div class="card-title"><h2>상반기 · 하반기 흐름</h2><span class="hint">1~6월 / 7~12월</span></div>';
    html += '<div class="ny-halves">';
    data.halves.forEach(function (h) {
      html += '<div class="ny-half" data-half="' + esc(h.key) + '">' +
        '<h3><span class="ny-half-no">' + esc(h.months[0] + '~' + h.months[h.months.length - 1]) + '</span>' + esc(h.key) + '</h3>' +
        '<p>' + esc(h.text) + '</p>' +
        '<details class="easy-basis ny-basis"><summary>명리 용어·근거 보기</summary><ul>' +
        h.basis.map(function (b) { return '<li>' + esc(b) + '</li>'; }).join('') + '</ul></details></div>';
    });
    html += '</div></div>';

    html += '<div class="card">';
    html += '<div class="card-title"><h2>일 · 돈 · 사랑 · 건강</h2><span class="hint">한 해의 네 가지</span></div>';
    html += '<div class="ny-points">' + data.points.map(nyPointHTML).join('') + '</div></div>';

    html += '<div class="card">';
    html += '<div class="card-title"><h2>좋은 달 · 조심할 달</h2><span class="hint">기존 월운 12개월에서</span></div>';
    html += '<div class="ny-months">' +
      nyMonthListHTML(data.goodMonths, 'good', '좋은 달') +
      nyMonthListHTML(data.badMonths, 'caution', '조심할 달') + '</div>';
    html += '<p class="notice" style="margin-top:10px">' + esc(data.basis.pickRule) + '</p>' +
      (data.basis.sceneRule ? '<p class="notice ny-scene-rule" style="margin-top:6px">' + esc(data.basis.sceneRule) + '</p>' : '') + '</div>';

    html += '<div class="card" id="nyCalendarCard">';
    html += '<div class="card-title"><h2>12달 캘린더</h2><span class="hint">' + esc(data.year) + '년 · 달을 누르면 펼쳐져요</span></div>';
    html += '<div class="ny-cal-legend"><span class="lg good"><i></i>좋음</span><span class="lg mid"><i></i>보통</span><span class="lg care"><i></i>조심</span></div>';
    html += '<div class="ny-cal" id="nyCal" role="group" aria-label="' + esc(data.year) + '년 12달 운세 달력">' +
      data.months.map(nyCalCellHTML).join('') + '</div>';
    html += '<div class="ny-cal-detail" id="nyCalDetail" aria-live="polite"></div>';
    html += '<p class="notice ny-cal-rule">' + esc(data.basis.calRule) + '</p>';
    if (data.basis.sceneRule) html += '<p class="notice ny-scene-rule">' + esc(data.basis.sceneRule) + '</p>';
    html += '<details class="easy-basis ny-basis"><summary>월별 명리 근거 보기</summary><ul>' +
      data.months.map(function (m) {
        return '<li>' + esc(m.month + '월 ' + m.jeol + '월 ' + m.ko + '(' + m.hanja + ') — 천간 ' + m.stemGod + ' · 지지 ' + m.branchGod + ' · 내게 ' + m.fit.verdict + (m.relations.summary ? ' · 원국 ' + m.relations.summary : '')) + '</li>';
      }).join('') + '</ul></details></div>';

    html += '<div class="card">';
    html += '<div class="card-title"><h2>올해의 한마디</h2><span class="hint">행동 제안 3가지</span></div>';
    html += '<div class="ny-word"><span>' + esc(data.year + '년 한마디') + '</span><b>' + esc(data.word.line) + '</b></div>';
    html += '<ol class="ny-actions">' + data.word.actions.map(function (a) { return '<li>' + esc(a) + '</li>'; }).join('') + '</ol>';
    if (data.word.avoid.length) {
      html += '<p class="ny-avoid">피하면 좋은 일: ' + data.word.avoid.map(esc).join(' · ') + '</p>';
    }
    html += '</div>';

    html += '<div class="card" id="nyShareCard">';
    html += '<div class="card-title"><h2>신년운세 카드</h2><span class="hint">1080×1440 PNG</span></div>';
    html += '<p class="notice" style="margin-top:0">제목·별명·상하반기·네 가지 포인트·12달 스트립·좋은 달/조심할 달을 한 장으로 만듭니다. 이미지는 이 브라우저에서만 그려지고 서버로 보내지지 않습니다.</p>';
    html += '<div class="ny-share-actions"><button class="btn primary small" id="nyCardBtn" type="button">신년운세 카드 만들기</button>' +
      '<button class="btn ghost small" id="nyCloseBtn" type="button" hidden>미리보기 닫기</button></div>';
    html += '<div class="inline-error" id="nyCardError" role="alert"></div>';
    html += '<div class="ny-share-preview" id="nyPreview" hidden><img id="nyPreviewImg" alt="신년운세 공유 카드 미리보기" width="1080" height="1440">' +
      '<div class="ny-share-actions"><button class="btn primary small" id="nyDownloadBtn" type="button">PNG 다운로드</button></div>' +
      '<p class="ny-card-note" id="nyCardNote"></p></div></div>';

    html += '<div class="card"><p class="notice" style="margin:0">' + esc(data.disclaimer) + '</p></div>';

    body.innerHTML = html;
    bindNewYearCalendar(data);
    /* v3.4 — 신년운세 맨 위에 「2027 내 이야기」 이야기형 풀이 주입(기존 본문·점수·문장은 그대로) */
    if (V34 && V34.enhanceNewYear) { try { V34.enhanceNewYear(body, result, analysis, data); } catch (e) { } }

    var cardBtn = $('#nyCardBtn');
    if (cardBtn) cardBtn.addEventListener('click', function () { buildNewYearCard(persona); });
    var dl = $('#nyDownloadBtn');
    if (dl) dl.addEventListener('click', function () {
      if (!nyShare || !EX) return;
      EX.downloadDataUrl(nyShare.dataUrl, nyShare.filename);
      toast('신년운세 카드 PNG를 내려받았습니다.');
    });
    var close = $('#nyCloseBtn');
    if (close) close.addEventListener('click', function () {
      $('#nyPreview').hidden = true;
      close.hidden = true;
    });
  }

  function buildNewYearCard(persona) {
    if (!nyData || !nyResult || !NY || !EX || nyBusy) return;
    var errBox = $('#nyCardError');
    if (errBox) { errBox.innerHTML = ''; errBox.classList.remove('show'); }
    nyBusy = true;
    var btn = $('#nyCardBtn');
    if (btn) { btn.disabled = true; btn.textContent = '카드 그리는 중…'; }
    var nm = (nyResult.input.name || '사주').trim() || '사주';
    NY.renderCard(nyResult, nyAnalysis, nyData, {}).then(function (res) {
      nyBusy = false;
      if (btn) { btn.disabled = false; btn.textContent = '신년운세 카드 다시 만들기'; }
      if (!res || !res.dataUrl) throw new Error('카드를 만들지 못했습니다.');
      nyShare = {
        dataUrl: res.dataUrl,
        filename: 'noah-saju-2027-' + EX.sanitizeFilename(nm) + '-' + pad2(new Date().getMonth() + 1) + pad2(new Date().getDate()) + '.png'
      };
      $('#nyPreviewImg').src = res.dataUrl;
      $('#nyPreview').hidden = false;
      $('#nyCloseBtn').hidden = false;
      $('#nyCardNote').textContent = 'PNG ' + res.width + '×' + res.height + ' · 제목·올해의 별명·상하반기 흐름·4포인트·12달 스트립(좋음/보통/조심 상대 순서)·좋은 달/조심할 달·낙관 인장 포함';
      toast('신년운세 카드를 만들었습니다. PNG로 내려받을 수 있습니다.');
    }).catch(function (e) {
      nyBusy = false;
      if (btn) { btn.disabled = false; btn.textContent = '신년운세 카드 만들기'; }
      if (errBox) {
        errBox.innerHTML = '<ul><li>' + esc('카드를 만들지 못했습니다: ' + (e && e.message ? e.message : e)) + '</li></ul>';
        errBox.classList.add('show');
      } else {
        toast('카드를 만들지 못했습니다.');
      }
    });
  }

  /* v3.13: 기록 카드 「신년 운세」 → 그 사람의 생년월일시로 2027 신년운세 화면을 바로 연다 */
  function clearNewYearSource() {
    nySource = null;
    var note = $('#newyearRecordNote');
    if (note) { note.textContent = ''; note.hidden = true; }
    var useBtn = $('#nyUseResult');
    if (useBtn) useBtn.textContent = '이 사주로 신년운세 보기';
  }

  function showNewYearSourceNote(src) {
    var note = $('#newyearRecordNote');
    if (!note) return;
    if (src && src.name) {
      note.textContent = recordNoteText('newyear', src.name);
      note.hidden = false;
    } else {
      note.textContent = '';
      note.hidden = true;
    }
  }

  function openNewYearForRecord(rec) {
    if (!rec || !rec.input) return false;
    var r;
    try { r = MR.compute(rec.input); } catch (e) { r = null; }
    if (!r || !r.ok) {
      toast('이 기록으로 신년운세를 계산하지 못했습니다. 저장된 출생 정보를 확인해 주세요.');
      return false;
    }
    var an = null;
    if (SA) { try { an = SA.analyze(r); } catch (e) { an = null; } }
    if (!an) {
      toast('구조 분석을 계산하지 못했습니다.');
      return false;
    }
    var name = recordDisplayName(rec);
    setView('newyear', { record: { id: rec.id || '', name: name, result: r, analysis: an } });
    toast('「' + name + '」 기록으로 2027 신년운세를 열었습니다.');
    return true;
  }

  function openNewYearView(src) {
    var haveBox = $('#nyHaveResult');
    var formWrap = $('#nyFormWrap');
    var exNote = $('#nyExampleNote');
    var useBtn = $('#nyUseResult');
    if (src && src.result && src.analysis) {
      /* v3.13: 기록에서 넘어온 경우 — 그 기록의 생년월일시로 2027 신년운세를 그린다 */
      nySource = src;
      nyResult = src.result;
      nyAnalysis = src.analysis;
      if (haveBox) haveBox.hidden = false;
      if (formWrap) formWrap.hidden = true;
      if (exNote) exNote.hidden = true;
      if (useBtn) useBtn.textContent = '이 기록으로 신년운세 다시 보기';
      var srcChips = $('#nyChartChips');
      if (srcChips) srcChips.innerHTML = chartChipsHTML(src.result);
      showNewYearSourceNote(src);
      renderNewYearBody(src.result, src.analysis);
      return;
    }
    clearNewYearSource();
    var have = !!lastResult;
    if (haveBox) haveBox.hidden = !have;
    if (formWrap) formWrap.hidden = have;
    if (!have && exNote) exNote.hidden = false;
    if (have) {
      var chips = $('#nyChartChips');
      if (chips) chips.innerHTML = chartChipsHTML(lastResult);
      if (!lastAnalysis) {
        try { lastAnalysis = SA.analyze(lastResult); } catch (e) { lastAnalysis = null; }
      }
      if (lastAnalysis) renderNewYearBody(lastResult, lastAnalysis);
    } else if (nyResult && nyAnalysis) {
      if (haveBox) haveBox.hidden = true;
      if (formWrap) formWrap.hidden = true;
      renderNewYearBody(nyResult, nyAnalysis);
    } else {
      var body = $('#newYearBody');
      if (body) body.innerHTML = '';
    }
  }

  function bindNewYearView() {
    if (!NY) return;
    setupPersonForm('nyQuickForm', 'ny', { year: 1992, month: 4, day: 5, hour: 12, minute: 0 });
    var useBtn = $('#nyUseResult');
    if (useBtn) useBtn.addEventListener('click', function () {
      if (nySource) {
        renderNewYearBody(nySource.result, nySource.analysis);
        $('#nyFormWrap').hidden = true;
        return;
      }
      if (!lastResult) return;
      renderNewYearBody(lastResult, lastAnalysis || SA.analyze(lastResult));
      $('#nyFormWrap').hidden = true;
    });
    var otherBtn = $('#nyOtherBtn');
    if (otherBtn) otherBtn.addEventListener('click', function () {
      clearNewYearSource();
      $('#nyHaveResult').hidden = true;
      $('#nyFormWrap').hidden = false;
      $('#nyExampleNote').hidden = false;
      $('#newYearBody').innerHTML = '';
    });
    var submit = $('#nySubmit');
    if (submit) submit.addEventListener('click', function () {
      var got = computePersonForm('ny', '#nyError');
      if (!got || !got.analysis) {
        if (!got) return;
        setInlineError('#nyError', ['구조 분석을 계산하지 못했습니다.']);
        return;
      }
      clearNewYearSource();
      nyResult = got.result;
      nyAnalysis = got.analysis;
      $('#nyFormWrap').hidden = true;
      $('#nyExampleNote').hidden = true;
      $('#nyHaveResult').hidden = true;
      renderNewYearBody(got.result, got.analysis);
      var body = $('#newYearBody');
      if (body) body.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }

  /* ---------- 블라인드 검증 ---------- */
  function renderIsolationBox() {
    var box = $('#isolationBox');
    if (!box || !BL) return;
    var a = BL.auditIsolation();
    var items = [
      { ok: a.aArity === 1, k: 'A 함수 인자', v: a.aArity + '개 (원국만)' },
      { ok: a.bArity === 1, k: 'B 함수 인자', v: a.bArity + '개 (성향만)' },
      { ok: !a.aMentionsSelfReport, k: 'A → 성향 참조', v: a.aMentionsSelfReport ? '참조 발견' : '없음' },
      { ok: !a.bMentionsNatal, k: 'B → 원국 참조', v: a.bMentionsNatal ? '참조 발견' : '없음' },
      { ok: !!a.frozenResult, k: 'A 결과 봉인', v: a.frozenResult ? '동결됨' : '동결 안 됨' }
    ];
    box.innerHTML = items.map(function (it) {
      return '<div class="ix' + (it.ok ? '' : ' bad') + '"><b>' + esc(it.v) + '</b>' + esc(it.k) + '</div>';
    }).join('');
  }

  function renderBlindQuestions() {
    var host = $('#blindQuestions');
    if (!host || !BL) return;
    host.innerHTML = BL.DIMENSIONS.map(function (d) {
      return '<div class="q-block" data-dim="' + d.key + '"><div class="q-title">' + esc(d.question) + '</div>' +
        '<div class="q-opts">' + d.options.map(function (o) {
          return '<label><input type="radio" name="bl_' + d.key + '" value="' + o.key + '"><span>' + esc(o.label) + '</span></label>';
        }).join('') + '</div></div>';
    }).join('');
  }

  function blindSteps() {
    var s = blindSession.status();
    var steps = $('#blindSteps');
    if (!steps) return;
    var stage = s.ready ? 'C' : (s.hasB ? 'C' : (s.hasA ? 'B' : 'A'));
    $$('li', steps).forEach(function (li) {
      var k = li.getAttribute('data-step');
      li.classList.toggle('done', (k === 'A' && s.hasA) || (k === 'B' && s.hasB) || (k === 'C' && blindComparison));
      li.classList.toggle('active', k === stage && !(k === 'A' && s.hasA));
    });
    if ($('#badgeA')) { $('#badgeA').textContent = s.hasA ? 'A 봉인 완료' : '대기'; $('#badgeA').className = 'badge ' + (s.hasA ? 'done' : ''); }
    if ($('#badgeB')) { $('#badgeB').textContent = s.hasB ? 'B 봉인 완료' : '대기'; $('#badgeB').className = 'badge ' + (s.hasB ? 'done' : ''); }
  }

  function initBlindView() {
    if (!blindSession) blindSession = BL.createSession();
    renderIsolationBox();
    if (!blindQuestionsReady) { renderBlindQuestions(); blindQuestionsReady = true; }
    var have = !!lastResult && !blindPure;
    if ($('#blindAHave')) $('#blindAHave').hidden = !have;
    if ($('#blindAFormWrap')) $('#blindAFormWrap').hidden = have || !!blindPure;
    if (have) {
      var chips = $('#blindAChips');
      if (chips) chips.innerHTML = chartChipsHTML(lastResult);
    }
    blindSteps();
    renderBlindReady();
    if (V38 && V38.refreshBlind) { try { V38.refreshBlind(); } catch (e) { } }
  }

  function renderBlindReady() {
    var s = blindSession.status();
    var box = $('#blindCompare');
    if (!box) return;
    if (!s.ready) {
      box.innerHTML = '';
      return;
    }
    if (!blindComparison) {
      box.innerHTML = '<div class="card"><div class="card-title"><h3>C. 비교 검증</h3><span class="badge done">준비됨</span></div>' +
        '<p class="notice" style="margin-top:0">A와 B가 각각 봉인되었습니다. 이제 두 결과만 맞춰 비교합니다. 비교는 미래 예측이 아니라 검증 가능한 행동 가설을 남기는 단계입니다.</p>' +
        '<button class="btn primary" id="blindRunCompare" type="button">C. 비교 검증 실행</button></div>';
      var btn = $('#blindRunCompare');
      if (btn) btn.addEventListener('click', function () {
        try {
          blindComparison = blindSession.compare();
        } catch (e) {
          toast('비교하지 못했습니다: ' + (e && e.message ? e.message : e));
          return;
        }
        renderBlindCompare(blindComparison);
        blindSteps();
      });
    }
  }

  function dimCardHTML(d, mode) {
    var html = '<article class="dim-card">';
    html += '<h4>' + esc(d.label) + (mode === 'A' ? ' <span class="grade ' + (d.strength === '높음' ? 'high' : d.strength === '보통' ? 'mid' : 'low') + '">근거 ' + esc(d.strength) + '</span>' : '') + '</h4>';
    html += '<div class="dim-value">' + esc(mode === 'A' ? d.primaryLabel : d.valueLabel) + '</div>';
    if (mode === 'A') {
      /* v3.9: 행 라벨(행동 가설·반대)과 엔진 문장 앞의 같은 접두어가 겹쳐 보이지 않게
         표시할 때만 접두어를 떼어 낸다(js/saju-blind.js 출력은 그대로). */
      var modernText = V39 && V39.cleanBlindText ? V39.cleanBlindText('modern', d.modern) : d.modern;
      var counterText = V39 && V39.cleanBlindText ? V39.cleanBlindText('counter', d.counter) : d.counter;
      html += '<div class="dim-meta">대안: ' + (d.alternatives.length ? d.alternatives.map(function (a) { return esc(a.label); }).join(' / ') : '없음') + '</div>';
      html += '<div class="dim-row"><b>근거</b> ' + esc(d.evidence) + '</div>';
      html += '<div class="dim-row"><b>전통</b> ' + esc(d.traditional) + '</div>';
      html += '<div class="dim-row"><b>행동 가설</b> ' + esc(modernText) + '</div>';
      html += '<div class="dim-row"><b>반대</b> ' + esc(counterText) + '</div>';
      if (d.generic) html += '<div class="dim-note">바넘 위험: 구조적 근거가 약해 누구에게나 해당할 수 있는 설명으로 표시했습니다. 비교에서 판단 보류로 셉니다.</div>';
    } else {
      html += '<div class="dim-meta">' + esc(d.question) + '</div>';
      if (!d.answered) html += '<div class="dim-note">응답하지 않았습니다. 비교에서 확인 불가로 셉니다.</div>';
    }
    html += '</article>';
    return html;
  }

  function blindPureHTML(pure) {
    var html = '<div class="card"><div class="card-title"><h3>A. 순수 사주 분석 결과</h3><span class="badge done">봉인 ' + esc(shortHash(pure)) + '</span></div>';
    html += '<div class="chip-row" style="margin-bottom:10px"><span class="chip">' + esc(pure.facts.day) + '</span>' +
      '<span class="chip">' + esc(pure.facts.strength) + '</span><span class="chip">' + esc(pure.facts.gyeok) + '</span>' +
      '<span class="chip">' + (pure.facts.threePillar ? '삼주' : '사주') + '</span></div>';
    html += '<div class="dim-grid">' + pure.dimensions.map(function (d) { return dimCardHTML(d, 'A'); }).join('') + '</div>';
    html += '<details class="basis" style="margin-top:12px"><summary>A 분석의 한계 보기</summary><div class="basis-body"><ul class="plain dim">' +
      pure.limits.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div></details>';
    html += '<p class="notice">' + esc(pure.disclaimer) + '</p></div>';
    return html;
  }

  function blindActualHTML(actual) {
    var html = '<div class="card"><div class="card-title"><h3>B. 실제 성향 분석 결과</h3><span class="badge done">봉인 ' + esc(shortHash(actual)) + '</span></div>';
    html += '<div class="dim-grid">' + actual.dimensions.map(function (d) { return dimCardHTML(d, 'B'); }).join('') + '</div>';
    if (actual.memo.length) {
      html += '<div class="tl-sec" style="margin-top:12px"><b>메모 분석</b><p style="margin:0;font-size:.84rem;color:var(--text-dim)">' +
        esc(actual.memo.note) + '</p>' +
        (actual.memo.genericPhrases.length ? '<p class="notice">일반적 표현: ' + esc(actual.memo.genericPhrases.join(', ')) + '</p>' : '') +
        (actual.memo.concreteSignals.length ? '<p class="notice">구체적 신호: ' + esc(actual.memo.concreteSignals.join(', ')) + '</p>' : '') + '</div>';
    }
    if (actual.hypotheses.length) {
      html += '<div class="tl-sec"><b>여기서 나온 행동 가설</b><ul class="tl-list">' +
        actual.hypotheses.map(function (h) { return '<li>' + esc(h.label) + ' — ' + esc(h.text) + '</li>'; }).join('') + '</ul></div>';
    }
    html += '<p class="notice">' + esc(actual.limits[1]) + '</p></div>';
    return html;
  }

  function statusClass(s) {
    return { '일치': 'match', '부분 일치': 'partial', '불일치': 'differ', '판단 보류': 'hold', '확인 불가': 'unknown' }[s] || 'unknown';
  }

  function renderBlindCompare(cmp) {
    var box = $('#blindCompare');
    if (!box) return;
    var html = '<div class="card">';
    html += '<div class="card-title"><h3>C. 비교 검증 분석</h3><span class="badge done">A·B 독립 결과만 비교</span></div>';
    html += '<div class="cmp-summary">' +
      '<div class="cs match">일치<b>' + cmp.counts['일치'] + '</b></div>' +
      '<div class="cs">부분 일치<b>' + cmp.counts['부분 일치'] + '</b></div>' +
      '<div class="cs differ">불일치<b>' + cmp.counts['불일치'] + '</b></div>' +
      '<div class="cs">판단 보류<b>' + cmp.counts['판단 보류'] + '</b></div>' +
      '<div class="cs">확인 불가<b>' + cmp.counts['확인 불가'] + '</b></div></div>';
    html += '<p class="notice" style="margin-top:0">' + esc(cmp.summary) + '</p>';
    html += '<div class="table-wrap"><table class="data fit"><thead><tr><th>축</th><th>A 가설</th><th>B 자기 보고</th><th>판정</th></tr></thead><tbody>';
    cmp.items.forEach(function (it) {
      html += '<tr><td>' + esc(it.label) + '</td><td>' + esc(it.pure.label) + '<br><small style="color:var(--muted)">근거 ' + esc(it.pure.strength) + (it.pure.generic ? ' · 바넘 위험' : '') + '</small></td>' +
        '<td>' + esc(it.actual.label) + '</td><td><span class="status-badge ' + statusClass(it.status) + '">' + esc(it.status) + '</span>' +
        '<br><small style="color:var(--muted)">' + esc(it.note) + '</small></td></tr>';
    });
    html += '</tbody></table></div>';
    if (cmp.common.length) {
      html += '<div class="tl-sec"><b>공통점</b><ul class="tl-list">' + cmp.common.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>';
    }
    if (cmp.differences.length) {
      html += '<div class="tl-sec"><b>차이점 · 일치하지 않는 해석</b><ul class="tl-list">' + cmp.differences.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>';
    }
    if (cmp.barnumWarnings.length) {
      html += '<div class="callout"><div class="callout-title">지나치게 일반적인 설명(바넘 효과) 경고</div><ul class="plain">' +
        cmp.barnumWarnings.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>';
    }
    html += '<div class="callout"><div class="callout-title">확증 편향 가능성</div><ul class="plain">' +
      cmp.confirmationBias.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>';
    if (cmp.hypotheses.length) {
      html += '<div class="tl-sec"><b>실제로 검증할 수 있는 행동 가설</b><ul class="tl-list">' +
        cmp.hypotheses.map(function (h) { return '<li><b>' + esc(h.from) + '</b> — ' + esc(h.text) + ' <span class="dim">(' + esc(h.period) + ')</span></li>'; }).join('') + '</ul></div>';
    }
    html += '<details class="basis"><summary>비교의 한계와 면책</summary><div class="basis-body"><ul class="plain dim">' +
      cmp.limits.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul><p class="notice">' + esc(cmp.disclaimer) + '</p></div></details>';
    html += '<div class="hero-actions" style="margin-top:12px"><button class="btn ghost small" id="blindReset" type="button">처음부터 다시</button></div>';
    html += '</div>';
    box.innerHTML = html;
    if (V38 && V38.decorate) { try { V38.decorate(box); } catch (e) { } }
    var reset = $('#blindReset');
    if (reset) reset.addEventListener('click', function () {
      blindSession.reset();
      blindPure = null; blindActual = null; blindComparison = null;
      if (V38 && V38.clearBlindFacts) { try { V38.clearBlindFacts(); } catch (e) { } }
      $('#blindBody').innerHTML = '';
      $('#blindSealedA').innerHTML = '';
      $('#blindCompare').innerHTML = '';
      $('#blindAHave').hidden = !lastResult;
      $('#blindAFormWrap').hidden = !!lastResult;
      blindSteps();
      toast('블라인드 검증을 초기화했습니다.');
    });
  }

  function bindBlindView() {
    setupPersonForm('blindQuickForm', 'bq', { year: 1992, month: 4, day: 5, hour: 12, minute: 0 });
    renderBlindQuestions();
    renderIsolationBox();

    var useBtn = $('#blindUseResult');
    if (useBtn) useBtn.addEventListener('click', function () {
      if (!lastResult) return;
      runBlindA(lastResult, lastAnalysis || SA.analyze(lastResult));
    });
    var submitA = $('#blindSubmitA');
    if (submitA) submitA.addEventListener('click', function () {
      var got = computePersonForm('bq', '#blindAError');
      if (!got || !got.analysis) {
        if (!got) return;
        setInlineError('#blindAError', ['구조 분석을 계산하지 못했습니다.']);
        return;
      }
      runBlindA(got.result, got.analysis);
    });
    var submitB = $('#blindSubmitB');
    if (submitB) submitB.addEventListener('click', function () {
      if (!blindSession) blindSession = BL.createSession();
      var answers = {};
      BL.DIMENSIONS.forEach(function (d) {
        var v = radioValue('bl_' + d.key);
        if (v) answers[d.key] = v;
      });
      if (!Object.keys(answers).length) {
        setInlineError('#blindBError', ['성향 문항에 하나 이상 답해 주세요.']);
        return;
      }
      setInlineError('#blindBError', []);
      try {
        blindActual = blindSession.analyzeB({ answers: answers, memo: $('#blindMemo').value || '' });
      } catch (e) {
        setInlineError('#blindBError', ['성향 분석에 실패했습니다: ' + (e && e.message ? e.message : e)]);
        return;
      }
      blindComparison = null;
      var body = $('#blindBody');
      body.innerHTML = (blindPure ? '' : '') + blindActualHTML(blindActual);
      if (V38 && V38.decorate) { try { V38.decorate(body); } catch (e) { } }
      $('#badgeB').textContent = 'B 봉인 완료';
      $('#badgeB').className = 'badge done';
      if ($('#blindSubmitB')) $('#blindSubmitB').textContent = 'B 다시 분석하기';
      blindSteps();
      renderBlindReady();
      toast('B 성향을 봉인했습니다. 이제 C 비교 검증을 실행할 수 있습니다.');
    });
  }

  function runBlindA(result, analysis) {
    if (!blindSession) blindSession = BL.createSession();
    if (!analysis) {
      setInlineError('#blindAError', ['구조 분석이 없어 A를 실행할 수 없습니다.']);
      return;
    }
    var natal;
    try { natal = BL.extractNatal(result, analysis); } catch (e) {
      setInlineError('#blindAError', ['원국 화이트리스트를 만들지 못했습니다: ' + (e && e.message ? e.message : e)]);
      return;
    }
    try { blindPure = blindSession.analyzeA(natal); } catch (e) {
      setInlineError('#blindAError', ['A 분석에 실패했습니다: ' + (e && e.message ? e.message : e)]);
      return;
    }
    setInlineError('#blindAError', []);
    if (V38 && V38.setBlindFacts) { try { V38.setBlindFacts(result, analysis); } catch (e) { } }
    blindComparison = null;
    $('#blindAFormWrap').hidden = true;
    $('#blindAHave').hidden = true;
    $('#blindSealedA').innerHTML = '<div class="chip-row">' +
      '<span class="chip">A 봉인 완료 ' + esc(shortHash(blindPure)) + '</span>' +
      '<span class="chip">인자: 원국 화이트리스트 1개</span>' +
      '<span class="chip">' + (blindPure.facts.threePillar ? '삼주' : '사주') + '</span></div>' +
      '<p class="notice" style="margin-bottom:0">A 결과는 동결(freeze)되어 이후 단계에서 수정할 수 없습니다. B를 답하기 전에 A를 읽으면 답변이 끌릴 수 있어 아래에 접어 두었습니다.</p>' +
      '<details class="basis"><summary>A 결과 펼쳐 보기 (B 답변 후 권장)</summary><div class="basis-body">' + blindPureHTML(blindPure) + '</div></details>';
    if (V38 && V38.decorate) { try { V38.decorate($('#blindSealedA')); } catch (e) { } }
    $('#badgeA').textContent = 'A 봉인 완료';
    $('#badgeA').className = 'badge done';
    blindSteps();
    renderBlindReady();
    toast('A 원국 분석을 봉인했습니다. 이제 B 성향을 입력하세요.');
  }

  /* ---------- 궁합 ---------- */
  var compatInvite = null;
  var compatInviteError = null;

  function inviteDefaults(person, nickname) {
    return {
      name: nickname || '',
      calendar: person.calendar,
      leap: person.leap,
      year: person.year, month: person.month, day: person.day,
      hour: person.unknownTime ? 12 : person.hour,
      minute: person.unknownTime ? 0 : person.minute,
      unknownTime: person.unknownTime,
      gender: person.gender,
      applyTST: person.applyTST,
      useDst: person.useDst
    };
  }

  function applyInviteToFormA() {
    if (!compatInvite || !compatInvite.ok) return;
    var pr = compatInvite.person;
    var country = $('#ca_country');
    if (country) {
      try { country.value = pr.regionId; } catch (e) { }
      refreshCitiesFor('ca', pr.regionId, pr.cityId);
    }
    var tst = $('#ca_tst');
    if (tst) tst.checked = !!pr.applyTST;
    var dst = $('#ca_dst');
    if (dst) dst.checked = !!pr.useDst;
    var unk = $('#ca_unknown');
    if (unk) {
      unk.checked = !!pr.unknownTime;
      ['hour', 'minute'].forEach(function (k) {
        var el = $('#ca_' + k);
        if (el) el.disabled = !!pr.unknownTime;
      });
    }
  }

  function renderCompatInviteSlot() {
    var slot = $('#compatInviteSlot');
    if (!slot || !V12) return;
    if (compatInviteError) { slot.innerHTML = V12.invite.errorHTML(compatInviteError); return; }
    if (!compatInvite || !compatInvite.ok) { slot.innerHTML = ''; return; }
    slot.innerHTML = V12.invite.bannerHTML(compatInvite);
    var btn = $('#inviteEditToggle');
    var formA = $('#compatFormA');
    var wrap = formA ? formA.closest('.compat-person') : null;
    if (btn && wrap) btn.addEventListener('click', function () {
      wrap.hidden = !wrap.hidden;
      btn.textContent = wrap.hidden ? '초대 정보 고치기' : '초대 정보 접기';
      if (!wrap.hidden) scrollBelowHeader(wrap);
    });
  }

  function initCompatView() {
    if (!compatReady) {
      var aDef = { year: 1992, month: 4, day: 5, hour: 12, minute: 0, gender: 'male' };
      if (compatInvite && compatInvite.ok) aDef = inviteDefaults(compatInvite.person, compatInvite.nickname);
      setupPersonForm('compatFormA', 'ca', aDef);
      setupPersonForm('compatFormB', 'cb', { year: 1995, month: 7, day: 20, hour: 9, minute: 30, gender: 'female' });
      if (compatInvite && compatInvite.ok) applyInviteToFormA();
      compatReady = true;
    }
    renderCompatInviteSlot();
    if (compatInvite && compatInvite.ok) {
      var formA = $('#compatFormA');
      var wrap = formA ? formA.closest('.compat-person') : null;
      if (wrap) wrap.hidden = true;
    }
  }

  function compatChartHTML(c) {
    var html = '<div class="compat-chart">';
    html += '<h4>' + esc(c.label) + (c.name ? ' · ' + esc(c.name) : '') + '</h4>';
    html += '<div class="cc-meta">' + esc(c.solar) + (c.unknownTime ? ' · 시간 모름' : '') + ' · ' + (c.gender === 'female' ? '여성' : '남성') + '</div>';
    html += '<div class="cc-pillars">' +
      '<span>' + esc(c.pillars.year) + '</span><span>' + esc(c.pillars.month) + '</span>' +
      '<span>' + esc(c.pillars.day) + '</span><span>' + esc(c.pillars.hour || '?') + '</span></div>';
    html += '<div class="cc-meta">' + esc(c.dayKo) + ' 기운 · 힘은 ' + esc(EZ() ? EZ().strengthShort(c.strength) : c.strength) + ' · ' + esc(c.gyeok) + '</div>';
    html += '<div class="cc-meta">제일 센 성질 ' + esc(groupEasy(c.topGroup)) + ' ' + pct1(c.topGroupRatio) + '</div>';
    html += '<details class="easy-basis"><summary>명리 표기 보기</summary><p>일간 ' + esc(c.dayHanja + ' ' + c.dayKo) +
      ' · 신강·신약 ' + esc(c.strength) + ' · 격국 ' + esc(c.gyeok) + ' · 최강 십성 ' + esc(c.topGroup) + '</p></details>';
    html += '</div>';
    return html;
  }

  function compatCardHTML(card) {
    var html = '<div class="compat-card">';
    html += '<div class="cc-head"><h4>' + esc(card.easyTitle || card.title) + '</h4>' + gradeBadge(card.strength) + '</div>';
    if (card.easy) {
      html += '<div class="cc-easy">' + esc(card.easy) + '</div>';
    } else {
      html += '<div class="cc-text">' + esc(card.text) + '</div>';
    }
    if (card.points) {
      html += '<ul class="cc-points">' + card.points.map(function (p) {
        return '<li class="p-' + (p.strength === '높음' ? 'high' : p.strength === '보통' ? 'mid' : 'low') + '">' + esc(p.text) + '</li>';
      }).join('') + '</ul>';
    }
    if (card.items) {
      html += '<ul class="cc-list">' + card.items.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>';
    }
    if (card.advice) html += '<div class="cc-text" style="margin-top:6px"><b>제안</b> ' + esc(card.advice) + '</div>';
    /* v2.7 — 9항목 실전 대화·상황 장면 한 줄 */
    if (card.scene) html += '<div class="cc-scene"><b>실전 한 마디</b> ' + esc(card.scene) + '</div>';
    if (card.relations && card.relations.length) {
      html += '<div class="tl-rel-list" style="margin-top:6px">' + card.relations.map(function (r) {
        return '<span class="tl-rel ' + tlRelClass(r.type) + '">' + esc(r.type + ' ' + r.name) + '</span>';
      }).join('') + '</div>';
    }
    if (card.counter) html += '<div class="cc-counter">반대 해석: ' + esc(card.counter) + '</div>';
    html += '<details class="easy-basis"><summary>명리 용어·근거 보기</summary><p>' + esc(card.basis) + '</p>' + (card.text && card.easy ? '<p>' + esc(card.text) + '</p>' : '') + '</details>';
    html += '</div>';
    return html;
  }

  /* v1.1 — 궁합 100점 환산 + 항목 막대 */
  function compatScoreHTML(score) {
    if (!score || score.total == null) return '';
    var html = '<div class="card cm-score" id="compatScore">';
    html += '<div class="card-title"><h2>궁합 100점 환산</h2><span class="hint">숫자를 매긴 ' + score.scoredCount + '개 항목의 평균</span></div>';
    html += '<div class="cm-total"><b id="cmTotal">' + score.total + '</b><span>/ 100</span></div>';
    html += '<p class="cm-legend">막대가 길수록 두 원국이 그 항목에서 순하게 맞물린다는 뜻이에요. <b>갈등 가능성</b>은 충돌점이 적을수록 높은 점수가 나옵니다.</p>';
    html += '<div class="cm-bars" id="cmBars">';
    score.items.forEach(function (it) {
      html += '<div class="cm-row' + (it.score == null ? ' is-na' : '') + '" data-item="' + esc(it.key) + '">';
      html += '<div class="cm-row-head"><span class="cm-name">' + esc(it.easyTitle) + '</span>' +
        (it.score == null ? '<span class="cm-na">해석 항목 · 점수 없음</span>' : '<span class="cm-val">' + it.score + '</span>') + '</div>';
      if (it.score != null) {
        html += '<span class="cm-track"><span class="cm-fill" data-item="' + esc(it.key) + '" style="width:' + it.score + '%"></span></span>';
      }
      if (it.reason) html += '<span class="cm-why">' + esc(it.reason) + '</span>';
      html += '</div>';
    });
    html += '</div>';
    if (score.high && score.low) {
      html += '<p class="cm-extremes" id="cmExtremes"><b>가장 높은 점수</b> ' + esc(score.high.easyTitle) + ' ' + score.high.score +
        '점 · <b>가장 낮은 점수</b> ' + esc(score.low.easyTitle) + ' ' + score.low.score + '점</p>';
    }
    html += '<p class="cm-note">' + esc(score.note) + '</p>';
    html += '<details class="easy-basis"><summary>점수 산출식 보기</summary><p>' + esc(score.rule) + '</p></details>';
    html += '</div>';
    return html;
  }

  /* v2.9/v3.0/v3.1 — 궁합 「앞으로 12개월 관계 달력」(2027 정미년)
   * 달력 색·판정·근거는 SajuV29(기존 값 조합) 그대로 두고,
   * v3.1부터 관계 유형 8종(썸·연인·배우자·친구·직장 + 부모·자녀·형제자매·사업 파트너)에 맞는
   * 「관계 한 줄 조언」을 SajuV31이 고른다. */
  function compatTypeLabel(key) {
    var E = compatEngine();
    var k = (E && E.normalizeType) ? E.normalizeType(key) : 'couple';
    var labels = { some: '썸', couple: '연인', spouse: '배우자', friend: '친구', work: '직장', family: '부모·자녀', sibling: '형제자매', partner: '사업 파트너' };
    return labels[k] || '연인';
  }

  function compatTypeChipHTML(t) {
    var on = t.key === compatType;
    return '<button type="button" class="rt-chip' + (on ? ' is-on' : '') + '" data-type="' + esc(t.key) + '" aria-pressed="' +
      (on ? 'true' : 'false') + '" title="' + esc(t.desc || t.label) + '">' + esc(t.label) + '</button>';
  }

  function compatTypeCardHTML(res) {
    var E = compatEngine();
    if (!E || !E.headline) return '';
    var hl = null, list = [];
    try { hl = E.headline(res, compatType); list = E.types(); } catch (e) { hl = null; }
    if (!hl || !hl.ok) return '';
    lastCompatHeadline = hl;
    var html = '<div class="card rt-card" id="compatTypeCard">';
    html += '<div class="card-title"><h2>우리 관계, 어떤 사이인가요?</h2><span class="hint">유형을 고르면 조언이 그 관점으로 바뀌어요</span></div>';
    html += '<div class="rt-chips" id="rtChips" role="group" aria-label="관계 유형 선택">' + list.map(compatTypeChipHTML).join('') + '</div>';
    html += '<div class="rt-headline-box"><span class="rt-k">우리 관계 한 줄 <b id="rtTypeLabel">' + esc(hl.type.label) + ' 기준</b></span>' +
      '<p class="rt-headline" id="compatHeadline" aria-live="polite">' + esc(hl.text) + '</p>';
    html += '<details class="easy-basis rt-basis"><summary>이 한 줄의 근거 보기</summary><p id="compatHeadlineBasis">' + esc(hl.basis) + '</p><p>' + esc(hl.rule) + '</p></details></div>';
    html += '<p class="rt-note">관계 유형은 말투와 장면만 바꿉니다 — 궁합 100점·달력 색·판정은 그대로예요.</p>';
    html += '</div>';
    return html;
  }

  function compatCalCellHTML(m) {
    return '<button type="button" class="rc-cell ' + esc(m.tone) + '" data-month="' + m.month + '" aria-pressed="false" aria-controls="rcDetail" aria-label="' +
      esc(m.label + ' ' + m.ko + ' · ' + m.toneWord) + '">' +
      '<span class="rc-m">' + esc(m.label) + '</span>' +
      '<span class="rc-j">' + esc(m.ko) + '</span>' +
      '<span class="rc-g">' + esc(m.toneWord) + '</span></button>';
  }

  function compatCalDetailHTML(m) {
    var tLabel = (lastCompatCal && lastCompatCal.typeLabel) || compatTypeLabel(compatType);
    if (!m) return '<p class="rc-empty">달을 누르면 ' + esc(tLabel) + ' 기준 관계 한 줄 조언이 여기에 펼쳐집니다.</p>';
    var html = '<div class="rc-d-head"><span class="rc-d-no">' + esc(m.label) + '</span>' +
      '<span class="rc-d-gz">' + esc(m.jeol + '월 · ' + m.ko + '(' + m.hanja + ')') + '</span>' +
      '<span class="rc-d-type">' + esc(tLabel) + ' 기준</span>' +
      '<span class="rc-d-tone ' + esc(m.tone) + '">' + esc(m.toneWord) + '</span></div>';
    html += '<div class="rc-d-advice"><span class="rc-d-k">관계 한 줄 조언</span><p>' + esc(m.advice) + '</p></div>';
    html += '<div class="rc-d-people">' +
      '<span class="rc-pill">' + esc(m.a.name) + ' 님 <b>' + esc(m.a.gradeWord) + '</b> · ' + esc(m.a.verdict) + '</span>' +
      '<span class="rc-pill">' + esc(m.b.name) + ' 님 <b>' + esc(m.b.gradeWord) + '</b> · ' + esc(m.b.verdict) + '</span></div>';
    html += '<details class="easy-basis rc-basis"><summary>근거 보기</summary><p class="rc-basis-main">' + esc(m.basis) + '</p>' +
      '<p class="rc-type-basis">관계 유형: ' + esc(tLabel) + ' 기준 — 색·판정은 기존 값 그대로이고, 장면과 문장만 선택한 유형에 맞췄습니다.</p></details>';
    return html;
  }

  function compatSeunChip(p) {
    var v = p.verdict || '-';
    var cls = (v === '부합' || v === '부분 부합') ? ' favor' : (v === '어긋남' || v === '견제') ? ' caution' : '';
    return '<span class="rc-chip' + cls + '">' + esc(p.name) + ' 님 세운 <b>' + esc(v) + '</b></span>';
  }

  function currentCompatCalendar(res) {
    var cal = null;
    var E = compatEngine();
    if (E && E.compatCalendar) { try { cal = E.compatCalendar(res, compatType); } catch (e) { cal = null; } }
    if ((!cal || !cal.ok) && V30 && V30.compatCalendar && E !== V30) { try { cal = V30.compatCalendar(res, compatType); } catch (e) { cal = null; } }
    if ((!cal || !cal.ok) && V29 && V29.compatCalendar) { try { cal = V29.compatCalendar(res); } catch (e) { cal = null; } }
    return cal;
  }

  function compatCalendarHTML(res) {
    var cal = currentCompatCalendar(res);
    lastCompatCal = (cal && cal.ok) ? cal : null;
    if (!cal || !cal.ok) return '';
    var tLabel = cal.typeLabel || compatTypeLabel(compatType);
    var html = '<div class="card rc-card" id="compatCalendar">';
    html += '<div class="card-title"><h2>앞으로 12개월 관계 달력</h2><span class="hint" id="rcCalHint">' +
      esc(cal.ganji.label + ' · ' + tLabel + ' 기준 · 달을 누르면 펼쳐져요') + '</span></div>';
    html += '<div class="rc-chips">' + compatSeunChip(cal.seun.a) + compatSeunChip(cal.seun.b) +
      '<span class="rc-chip">두 사람 <b>' + esc(cal.pair.summary) + '</b></span></div>';
    if (cal.samePerson) html += '<p class="notice rc-same">같은 사람의 출생 정보를 양쪽에 입력했습니다. 관계 달력은 참고용으로만 보세요.</p>';
    html += '<div class="rc-legend"><span class="lg good"><i></i>좋음</span><span class="lg mid"><i></i>보통</span><span class="lg care"><i></i>조심</span></div>';
    html += '<div class="rc-cal" id="rcCal" role="group" aria-label="' + esc(cal.ganji.label + ' 12달 관계 달력') + '">' +
      cal.months.map(compatCalCellHTML).join('') + '</div>';
    html += '<div class="rc-detail" id="rcDetail" aria-live="polite">' + compatCalDetailHTML(null) + '</div>';
    html += '<p class="notice rc-rule">' + esc(cal.rule) + '</p>';
    if (cal.typeRule) html += '<p class="rc-type-rule">' + esc(cal.typeRule) + '</p>';
    html += '<p class="rc-note">' + esc(cal.note) + '</p>';
    html += '</div>';
    return html;
  }

  function bindCompatCalendar() {
    var cal = lastCompatCal;
    var wrap = $('#rcCal'), box = $('#rcDetail');
    if (!cal || !wrap || !box) return;
    compatCalSelected = null;
    box.innerHTML = compatCalDetailHTML(null);
    $$('.rc-cell', wrap).forEach(function (cell) {
      cell.addEventListener('click', function () {
        var mm = parseInt(cell.getAttribute('data-month'), 10);
        var m = null;
        (lastCompatCal && lastCompatCal.months || []).forEach(function (x) { if (x.month === mm) m = x; });
        if (!m) return;
        var wasOn = cell.getAttribute('aria-pressed') === 'true';
        $$('.rc-cell', wrap).forEach(function (c) {
          c.classList.remove('selected');
          c.setAttribute('aria-pressed', 'false');
        });
        if (wasOn) {
          compatCalSelected = null;
          box.innerHTML = compatCalDetailHTML(null);
          return;
        }
        compatCalSelected = mm;
        cell.classList.add('selected');
        cell.setAttribute('aria-pressed', 'true');
        box.innerHTML = compatCalDetailHTML(m);
      });
    });
  }

  function refreshCompatCalendar() {
    var cal = lastCompatCal;
    var wrap = $('#rcCal'), box = $('#rcDetail');
    if (!cal || !wrap || !box) return;
    var hint = $('#rcCalHint');
    if (hint) hint.textContent = cal.ganji.label + ' · ' + cal.typeLabel + ' 기준 · 달을 누르면 펼쳐져요';
    var m = null;
    if (compatCalSelected != null) (cal.months || []).forEach(function (x) { if (x.month === compatCalSelected) m = x; });
    $$('.rc-cell', wrap).forEach(function (c) {
      var on = m && parseInt(c.getAttribute('data-month'), 10) === m.month;
      c.classList.toggle('selected', !!on);
      c.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    box.innerHTML = compatCalDetailHTML(m || null);
  }

  /* v2.9 — 재물·경제 장 맨 위 「내 돈그릇 한눈에」 요약 카드 */
  function moneyPotCardHTML() {
    if (!V29 || !V29.moneyPot || !lastInterp) return '';
    var mp = null;
    try { mp = V29.moneyPot(lastInterp, lastResult, lastAnalysis); } catch (e) { mp = null; }
    if (!mp || !mp.ok) return '';
    var html = '<div class="card mp-card" id="moneyPotCard">';
    html += '<div class="card-title"><h2>' + esc(mp.title) + '</h2><span class="hint">기존 해석 요약</span></div>';
    html += '<div class="mp-row is-size" data-row="size"><span class="mp-k">' + esc(mp.size.label) + '</span>' +
      '<div class="mp-size-line"><b class="mp-word" id="mpWord">' + esc(mp.size.word) + '</b>' +
      '<span class="mp-ratio">재성 ' + esc(mp.size.ratioText) + '</span>' +
      (mp.size.counts && mp.size.counts.jung != null ? '<span class="mp-counts">정재 ' + mp.size.counts.jung + ' · 편재 ' + mp.size.counts.pyeon + '</span>' : '') + '</div>' +
      '<span class="mp-bar"><span class="mp-fill" style="width:' + Math.max(0, Math.min(100, mp.size.ratio)) + '%"></span></span>' +
      (mp.size.line ? '<p class="mp-text">' + esc(mp.size.line) + '</p>' : '') +
      '<p class="mp-note">' + esc(mp.size.note) + '</p></div>';
    html += '<div class="mp-row" data-row="strength"><span class="mp-k">' + esc(mp.strength.label) + '</span><p class="mp-text">' + esc(mp.strength.text) + '</p></div>';
    html += '<div class="mp-row" data-row="caution"><span class="mp-k">' + esc(mp.caution.label) + '</span><p class="mp-text">' + esc(mp.caution.text) + '</p></div>';
    if (mp.flow) {
      html += '<div class="mp-row" data-row="flow"><span class="mp-k">' + esc(mp.flow.label) + '</span><p class="mp-text">' + esc(mp.flow.text) + '</p>' +
        (mp.flow.short ? '<span class="mp-chip">' + esc(mp.flow.year + '년 행동: ' + mp.flow.short) + '</span>' : '') + '</div>';
    }
    html += '<details class="easy-basis"><summary>이 요약의 출처 보기</summary><ul>' +
      (mp.sources || []).map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ul><p>' + esc(mp.note) + '</p></details>';
    html += '</div>';
    return html;
  }

  /* v1.7 — 궁합 100점 공유 카드(1080×1440 PNG) */
  function compatCardPanelHTML() {
    return '<div class="card cm-card-panel" id="compatCardPanel">' +
      '<div class="card-title"><h2>궁합 카드 저장</h2><span class="hint">1080×1440 PNG</span></div>' +
      '<p class="notice" style="margin-top:0">두 사람의 이름과 100점 환산, 항목별 점수, 핵심 조언 한 줄을 한 장으로 담습니다. 카드는 이 브라우저 안에서만 그려지고, 생년월일은 서버로 가지 않습니다.</p>' +
      '<div class="export-actions">' +
      '<button class="btn primary small" id="compatCardBtn" type="button">궁합 카드 저장</button>' +
      '<button class="btn ghost small" id="compatCardDownloadBtn" type="button" hidden>PNG 다운로드</button>' +
      '</div>' +
      '<div class="inline-error" id="compatCardError" role="alert"></div>' +
      '<div class="share-preview" id="compatCardPreview" hidden>' +
      '<img id="compatCardImg" alt="궁합 공유 카드 미리보기" width="1080" height="1440">' +
      '<p class="note" id="compatCardNote"></p>' +
      '</div></div>';
  }

  function bindCompatCard() {
    var btn = $('#compatCardBtn');
    if (!btn || !CC) return;
    var err = $('#compatCardError');
    function showErr(msg) {
      if (!err) { toast(msg); return; }
      err.innerHTML = '<ul><li>' + esc(msg) + '</li></ul>';
      err.classList.add('show');
    }
    function clearErr() { if (err) { err.innerHTML = ''; err.classList.remove('show'); } }

    btn.addEventListener('click', function () {
      if (!lastCompat || compatBusy) return;
      clearErr();
      compatBusy = true;
      var oldLabel = btn.textContent;
      btn.disabled = true;
      btn.innerHTML = '<span class="canvas-busy"></span>카드 그리는 중…';
      CC.render(lastCompat).then(function (res) {
        compatBusy = false;
        btn.disabled = false;
        btn.textContent = '궁합 카드 다시 만들기';
        if (!res || !res.dataUrl) throw new Error('카드를 만들지 못했습니다.');
        compatShare = { dataUrl: res.dataUrl, filename: CC.filename(lastCompat) };
        var wrap = $('#compatCardPreview'), img = $('#compatCardImg'), note = $('#compatCardNote');
        var dl = $('#compatCardDownloadBtn');
        if (img) img.src = res.dataUrl;
        if (wrap) wrap.hidden = false;
        if (dl) dl.hidden = false;
        if (note) {
          note.textContent = 'PNG ' + res.width + '×' + res.height + ' · 두 사람 이름 · 일간/오행 요약 · 100점 배지 · 항목 막대 ' +
            res.data.scoredCount + '개 · 핵심 조언 · NOAH SAJU v1.8';
        }
        toast('궁합 카드를 만들었습니다. PNG로 저장할 수 있습니다.');
      }).catch(function (e) {
        compatBusy = false;
        btn.disabled = false;
        btn.textContent = oldLabel || '궁합 카드 저장';
        showErr('궁합 카드를 만들지 못했습니다: ' + (e && e.message ? e.message : e));
      });
    });

    var dl = $('#compatCardDownloadBtn');
    if (dl) {
      dl.addEventListener('click', function () {
        if (!compatShare) return;
        EX.downloadDataUrl(compatShare.dataUrl, compatShare.filename);
        toast('궁합 카드 PNG를 내려받았습니다.');
      });
    }
  }

  /* v3.0 — 「우리 돈그릇」: 두 사람의 기존 「내 돈그릇 한눈에」 나란히 + 함께 쓸 때 장면 */
  function compatPotMiniHTML(who, side) {
    var pot = side.pot, st = side.stats;
    var html = '<div class="mp2-person" data-who="' + who + '">';
    html += '<div class="mp2-name"><span class="mp2-badge">' + (who === 'a' ? 'A' : 'B') + '</span>' + esc(side.name) + ' 님</div>';
    html += '<div class="mp2-size-line"><b class="mp2-word">' + esc(pot.size.word) + '</b><span class="mp2-ratio">재성 ' + esc(pot.size.ratioText) + '</span></div>';
    if (pot.size.counts && pot.size.counts.jung != null) html += '<span class="mp2-counts">정재 ' + pot.size.counts.jung + ' · 편재 ' + pot.size.counts.pyeon + '</span>';
    html += '<span class="mp2-bar"><span class="mp2-fill" style="width:' + Math.max(0, Math.min(100, pot.size.ratio)) + '%"></span></span>';
    html += '<div class="mp2-row" data-row="strength"><span class="mp2-rk">강점</span><p>' + esc(pot.strength.text) + '</p></div>';
    html += '<div class="mp2-row" data-row="caution"><span class="mp2-rk">주의</span><p>' + esc(pot.caution.text) + '</p></div>';
    if (pot.flow) html += '<div class="mp2-row" data-row="flow"><span class="mp2-rk">2027 재물 흐름</span><p>' + esc(pot.flow.text) + '</p>' +
      (pot.flow.short ? '<span class="mp-chip">' + esc(pot.flow.year + '년 행동: ' + pot.flow.short) + '</span>' : '') + '</div>';
    html += '<details class="mp2-more"><summary>재성 구조 설명 보기</summary><p>' + esc(pot.size.line) + '</p><p class="mp2-more-note">' + esc(pot.size.note) + '</p></details>';
    html += '</div>';
    return html;
  }

  function moneyTogetherHTML(mp) {
    var tLabel = (mp.type && mp.type.label) || compatTypeLabel(compatType);
    var html = '<div class="mp2-t-head"><span class="mp2-k">함께 쓸 때 한 줄</span><span class="mp2-type">' + esc(tLabel) + ' 기준</span></div>';
    html += '<p class="mp2-lead" id="mp2Lead">' + esc(mp.lead) + '</p>';
    html += '<div class="mp2-scenes">' + (mp.together.scenes || []).map(function (s) {
      return '<div class="mp2-scene" data-scene="' + esc(s.key) + '"><span class="mp2-sk">' + esc(s.label) + '</span><p>' + esc(s.text) + '</p></div>';
    }).join('') + '</div>';
    return html;
  }

  function compatMoneyPairHTML(res) {
    var E = compatEngine();
    if (!E || !E.moneyPair) return '';
    var mp = null;
    try { mp = E.moneyPair(res, compatType); } catch (e) { mp = null; }
    lastCompatMoney = (mp && mp.ok) ? mp : null;
    if (!mp || !mp.ok) return '';
    var html = '<div class="card mp2-card" id="compatMoneyPair">';
    html += '<div class="card-title"><h2>우리 돈그릇</h2><span class="hint">두 사람의 「내 돈그릇 한눈에」 나란히 + 함께 쓸 때</span></div>';
    html += '<div class="mp2-grid">' + compatPotMiniHTML('a', mp.a) + compatPotMiniHTML('b', mp.b) + '</div>';
    html += '<div class="mp2-together" id="mp2Together">' + moneyTogetherHTML(mp) + '</div>';
    html += '<details class="easy-basis mp2-basis"><summary>이 조합의 출처 보기</summary><ul>' +
      (mp.sources || []).map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ul><p>' + esc(mp.rule) + '</p></details>';
    html += '<p class="mp2-note">' + esc(mp.note) + '</p>';
    html += '</div>';
    return html;
  }

  /* v3.0 — 「앞으로 3년 흐름」(2027~2029): 기존 세운 판정 조합 + 유형별 관계 한 줄 */
  function yearsRowHTML(y) {
    return '<div class="yf-row" data-year="' + y.year + '" data-tone="' + esc(y.tone) + '">' +
      '<div class="yf-head"><b class="yf-year">' + esc(y.label) + '</b><span class="yf-gz">' + esc(y.ko + '(' + y.hanja + ')') + '</span>' +
      '<span class="yf-tone ' + esc(y.tone) + '">' + esc(y.toneWord) + '</span></div>' +
      '<p class="yf-line">' + esc(y.line) + '</p>' +
      '<details class="easy-basis yf-basis"><summary>근거 보기</summary><p>' + esc(y.basis) + '</p></details></div>';
  }

  function compatYearsHTML(res) {
    var E = compatEngine();
    if (!E || !E.years) return '';
    var yf = null;
    try { yf = E.years(res, compatType); } catch (e) { yf = null; }
    lastCompatYears = (yf && yf.ok) ? yf : null;
    if (!yf || !yf.ok) return '';
    var tLabel = (yf.type && yf.type.label) || compatTypeLabel(compatType);
    var html = '<div class="card yf-card" id="compatYears">';
    html += '<div class="card-title"><h2>앞으로 3년 흐름</h2><span class="hint" id="yfHint">' + esc(yf.span + ' · ' + tLabel + ' 기준') + '</span></div>';
    html += '<div class="yf-list" id="yfList">' + (yf.years || []).map(yearsRowHTML).join('') + '</div>';
    html += '<p class="notice yf-rule">' + esc(yf.rule) + '</p>';
    html += '<p class="yf-note">' + esc(yf.note) + '</p>';
    html += '</div>';
    return html;
  }

  function refreshCompatYears() {
    if (!lastCompatYears || !lastCompatYears.ok) return;
    var hint = $('#yfHint'), list = $('#yfList');
    if (hint) hint.textContent = lastCompatYears.span + ' · ' + (lastCompatYears.type && lastCompatYears.type.label || compatTypeLabel(compatType)) + ' 기준';
    if (list) list.innerHTML = (lastCompatYears.years || []).map(yearsRowHTML).join('');
  }

  /* v3.1 — 「꺼내기 어려운 말, 이렇게 말해 보세요」 8장면 말하기 카드 */
  function talkCardItemHTML(c) {
    var no = (c.no < 10 ? '0' : '') + c.no;
    var html = '<article class="tk-item" data-scene="' + esc(c.key) + '">';
    html += '<div class="tk-head"><span class="tk-no">' + esc(no) + '</span><h3 class="tk-label">' + esc(c.label) + '</h3></div>';
    html += '<p class="tk-why"><span class="tk-k">왜 어려운가요</span>' + esc(c.why) + '</p>';
    html += '<div class="tk-say-box"><span class="tk-k">이렇게 말해 보세요</span><p class="tk-say">' + esc(c.say) + '</p></div>';
    html += '<p class="tk-sip"><span class="tk-k">강한 십성 <b>' + esc(c.sipGroup) + '</b> 기준 한 줄</span>' + esc(c.sip) + '</p>';
    html += '<p class="tk-avoid"><span class="tk-k tk-k-warn">피하면 좋은 말</span>' + esc(c.avoid) + '</p>';
    html += '<details class="easy-basis tk-basis"><summary>이 카드의 근거 보기</summary><p>' + esc(c.basis) + '</p></details>';
    html += '</article>';
    return html;
  }

  function talkListHTML(tc) {
    return (tc.cards || []).map(talkCardItemHTML).join('');
  }

  function compatTalkCardHTML(res) {
    var E = compatEngine();
    if (!E || !E.talkCards) return '';
    var tc = null;
    try { tc = E.talkCards(res, compatType); } catch (e) { tc = null; }
    lastCompatTalk = (tc && tc.ok) ? tc : null;
    if (!tc || !tc.ok) return '';
    var tLabel = tc.typeLabel || compatTypeLabel(compatType);
    var html = '<div class="card tk-card" id="compatTalkCard">';
    html += '<div class="card-title"><h2>' + esc(tc.title) + '</h2><span class="hint" id="tkHint">8장면 · ' + esc(tLabel) + ' 기준</span></div>';
    html += '<div class="tk-intro"><b>말을 꺼내는 연습 카드</b> · 미루고 싶은 장면 하나를 골라, 그대로 읽거나 내 말로 고쳐 써 보세요. 점수나 판정이 아니라 대화 예시예요.</div>';
    html += '<div class="tk-list" id="tkList">' + talkListHTML(tc) + '</div>';
    html += '<p class="tk-rule">' + esc(tc.rule) + '</p>';
    html += '<p class="tk-note">' + esc(tc.note) + '</p>';
    html += '<p class="tk-note">' + esc(tc.disclaimer) + '</p>';
    html += '</div>';
    return html;
  }

  function refreshCompatTalk() {
    if (!lastCompatTalk || !lastCompatTalk.ok) return;
    var hint = $('#tkHint'), list = $('#tkList');
    if (hint) hint.textContent = lastCompatTalk.count + '장면 · ' + ((lastCompatTalk.type && lastCompatTalk.type.label) || compatTypeLabel(compatType)) + ' 기준';
    if (list) list.innerHTML = talkListHTML(lastCompatTalk);
  }

  /* 관계 유형 칩 전환 — 전체를 다시 그리지 않고 한 줄·달력 상세·돈그릇·3년 흐름·말하기 카드만 제자리에서 바꾼다(스크롤·선택 유지) */
  function applyCompatType(typeKey) {
    var E = compatEngine();
    if (!E || !lastCompat) return;
    var next = E.normalizeType(typeKey);
    var y0 = (typeof global.scrollY === 'number') ? global.scrollY : 0;
    compatType = next;
    $$('#rtChips .rt-chip').forEach(function (btn) {
      var on = btn.getAttribute('data-type') === next;
      btn.classList.toggle('is-on', on);
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    var hl = null;
    try { hl = E.headline(lastCompat, next); } catch (e) { hl = null; }
    if (hl && hl.ok) {
      lastCompatHeadline = hl;
      var h = $('#compatHeadline'); if (h) h.textContent = hl.text;
      var b = $('#compatHeadlineBasis'); if (b) b.textContent = hl.basis;
      var tl = $('#rtTypeLabel'); if (tl) tl.textContent = hl.type.label + ' 기준';
    }
    var cal = currentCompatCalendar(lastCompat);
    if (cal && cal.ok) { lastCompatCal = cal; refreshCompatCalendar(); }
    var mp = null;
    try { mp = E.moneyPair(lastCompat, next); } catch (e) { mp = null; }
    if (mp && mp.ok) {
      lastCompatMoney = mp;
      var tog = $('#mp2Together'); if (tog) tog.innerHTML = moneyTogetherHTML(mp);
    }
    var yf = null;
    try { yf = E.years(lastCompat, next); } catch (e) { yf = null; }
    if (yf && yf.ok) { lastCompatYears = yf; refreshCompatYears(); }
    var tk = null;
    try { tk = E.talkCards ? E.talkCards(lastCompat, next) : null; } catch (e) { tk = null; }
    if (tk && tk.ok) { lastCompatTalk = tk; refreshCompatTalk(); }
    /* v3.4 — 궁합 이야기 「우리 사이 이야기」의 관계 문단을 선택한 유형에 맞게 다시 그린다(path) */
    if (V34 && V34.onCompatType) { try { V34.onCompatType(next); } catch (e) { } }
    if (typeof global.scrollY === 'number' && global.scrollY !== y0) global.scrollTo(0, y0);
  }

  function bindCompatType() {
    var wrap = $('#rtChips');
    if (!wrap || !compatEngine()) return;
    $$('.rt-chip', wrap).forEach(function (btn) {
      btn.addEventListener('click', function () {
        var t = btn.getAttribute('data-type');
        if (t && t !== compatType) applyCompatType(t);
      });
    });
  }

  function renderCompat(res) {
    var body = $('#compatBody');
    if (!body) return;
    lastCompat = res; compatShare = null;
    compatCalSelected = null; lastCompatCal = null; lastCompatHeadline = null; lastCompatMoney = null; lastCompatYears = null; lastCompatTalk = null;
    var ez = (EZ() && EZ().compatEasy) ? EZ().compatEasy(res) : null;
    var html = '';
    html += compatTypeCardHTML(res);
    html += '<div class="card"><div class="card-title"><h2>두 사람의 원국</h2><span class="hint">각각 만세력·구조 분석으로 계산</span></div>' +
      '<div class="compat-charts">' + compatChartHTML(res.a) + compatChartHTML(res.b) + '</div>' +
      (res.samePerson ? '<p class="notice">같은 사람의 출생 정보를 양쪽에 입력했습니다. 자기 자신과의 비교는 원래 용도가 아니므로 참고용으로만 보세요.</p>' : '') +
      '</div>';
    html += compatScoreHTML(res.score);
    html += compatCalendarHTML(res);
    html += compatMoneyPairHTML(res);
    html += compatYearsHTML(res);
    html += compatTalkCardHTML(res);
    html += compatCardPanelHTML();
    html += '<div class="card"><div class="card-title"><h2>관계 비교</h2><span class="hint">쉬운 말 우선</span></div>';
    if (ez) {
      html += '<div class="compat-easy"><h3>' + esc(res.a.label + ' · ' + res.b.label) + ' 궁합 한눈에</h3>' +
        '<p>' + esc(ez.lead) + '</p><p>' + esc(ez.branch) + '</p>' +
        '<p><b>오늘 해볼 것</b> ' + esc(ez.tip) + '</p></div>';
    }
    ['dayStem', 'dayBranch', 'hourBranch', 'elements', 'tenGods', 'personality', 'communication', 'conflict', 'strategy'].forEach(function (k) {
      if (res.cards[k]) html += compatCardHTML(res.cards[k]);
    });
    html += '</div>';
    if (res.notes.length) {
      html += '<div class="card"><div class="card-title"><h2>참고</h2></div><ul class="plain">' +
        res.notes.map(function (n) { return '<li>' + esc(n) + '</li>'; }).join('') + '</ul>' +
        '<p class="notice">' + esc(res.disclaimer) + '</p></div>';
    }
    html += '<div class="card"><p class="notice" style="margin:0">' + esc(res.basis.rule) + ' · ' + esc(res.basis.note) + '</p></div>';
    if (V12) {
      html += V12.invite.cardHTML({
        a: { label: res.a.name || 'A' },
        b: { label: res.b.name || 'B' }
      });
    }
    body.innerHTML = html;
    bindCompatType();
    bindCompatCard();
    bindCompatCalendar();
    if (V12) bindCompatInvite();
    /* v3.4 — 궁합 맨 위(관계 유형 칩 카드 바로 아래)에 「우리 사이 이야기」 주입 */
    if (V34 && V34.enhanceCompat) { try { V34.enhanceCompat(body, res); } catch (e) { } }
  }

  function bindCompatInvite() {
    var card = $('#compatInviteCard');
    if (!card || !V12) return;
    var err = $('#inviteError');
    function showErr(msg) {
      if (!err) { toast(msg); return; }
      err.innerHTML = '<ul><li>' + esc(msg) + '</li></ul>';
      err.classList.add('show');
    }
    function clearErr() {
      if (err) { err.innerHTML = ''; err.classList.remove('show'); }
    }
    $$('[data-invite-person]', card).forEach(function (btn) {
      btn.addEventListener('click', function () {
        clearErr();
        var prefix = btn.getAttribute('data-invite-person');
        var p = V12.invite.readPerson(prefix);
        if (!p || !p.year || !p.month || !p.day) {
          showErr('생년월일을 먼저 넣어 주세요. 링크에는 그 사람의 출생 정보가 담깁니다.');
          return;
        }
        var nickEl = $('#inviteNick');
        var nick = nickEl ? nickEl.value.trim() : '';
        if (!nick) {
          var nameEl = $('#' + prefix + '_name');
          if (nameEl) nick = (nameEl.value || '').trim();
        }
        var url = '';
        try { url = V12.invite.buildUrl(p, nick); } catch (e) { url = ''; }
        if (!url) { showErr('링크를 만들지 못했습니다. 브라우저 주소를 확인해 주세요.'); return; }
        /* 왕복 확인 — 만든 링크가 이 브라우저에서 바로 읽히는지 먼저 본다 */
        var round = V12.invite.decode(url.split('#invite=')[1]);
        if (!round.ok) { showErr('링크를 다시 읽는 데 실패했습니다: ' + round.error); return; }
        var out = $('#inviteOut');
        var input = $('#inviteUrl');
        var note = $('#inviteNote');
        if (input) input.value = url;
        if (out) out.hidden = false;
        if (note) note.textContent = '담긴 정보: ' + V12.invite.summary(p) +
          ' · 링크 ' + url.length + '자 · 이름·메모·질문은 담기지 않습니다.';
        toast('초대 링크를 만들었습니다. 복사해서 보내세요.');
      });
    });
    var copy = $('#inviteCopy');
    if (copy) copy.addEventListener('click', function () {
      var input = $('#inviteUrl');
      if (!input || !input.value) return;
      EX.copyText(input.value).then(function (r) {
        if (r && r.ok) toast('초대 링크를 복사했습니다.');
        else showErr('자동 복사가 막혔습니다. 링크 칸을 길게 눌러 직접 복사해 주세요.');
      });
    });
    var open = $('#inviteOpen');
    if (open) open.addEventListener('click', function () {
      var input = $('#inviteUrl');
      if (!input || !input.value) return;
      if (global.open) global.open(input.value, '_blank');
    });
  }

  function bindCompatView() {
    initCompatView();
    var submit = $('#compatSubmit');
    if (!submit) return;
    submit.addEventListener('click', function () {
      var a = readPersonForm('ca');
      var b = readPersonForm('cb');
      var res;
      try {
        res = CP.analyze(a, b);
      } catch (e) {
        setInlineError('#compatError', ['궁합 계산 중 오류가 발생했습니다: ' + (e && e.message ? e.message : e)]);
        return;
      }
      if (!res.ok) {
        setInlineError('#compatError', res.errors || ['궁합을 계산할 수 없습니다.']);
        $('#compatBody').innerHTML = '';
        return;
      }
      setInlineError('#compatError', []);
      renderCompat(res);
      var body = $('#compatBody');
      if (body) body.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }

  /* ================================================================
   * v1.3 (택일 · 시리즈 카드 · AI 프롬프트 · 메뉴별 화자)
   * ================================================================ */
  var taekilResult = null;
  var taekilAnalysis = null;
  var taekilYear = null;
  var taekilMonth = null;
  var taekilTopic = 'meeting';
  var taekilReady = false;

  function openTaekilView() {
    if (!V13) return;
    if (!taekilReady) {
      setupPersonForm('taekilQuickForm', 'tk', { year: 1992, month: 4, day: 5, hour: 12, minute: 0, gender: 'male' });
      taekilReady = true;
    }
    if (taekilYear == null) {
      var t = todayParts();
      taekilYear = t.year;
      taekilMonth = t.month;
    }
    if (!taekilResult && lastResult && lastAnalysis) {
      taekilResult = lastResult;
      taekilAnalysis = lastAnalysis;
    }
    syncTaekilHave();
    renderTaekil();
  }

  function syncTaekilHave() {
    var have = $('#taekilHaveResult');
    var wrap = $('#taekilFormWrap');
    if (!have || !wrap) return;
    if (taekilResult) {
      have.hidden = false;
      wrap.hidden = true;
      if ($('#taekilChartChips')) $('#taekilChartChips').innerHTML = chartChipsHTML(taekilResult);
    } else {
      have.hidden = true;
      wrap.hidden = false;
    }
  }

  function renderTaekil() {
    var body = $('#taekilBody');
    if (!body) return;
    if (!taekilResult || !taekilAnalysis || !V13) { body.innerHTML = ''; return; }
    var data = V13.taekil.build(taekilResult, taekilAnalysis, taekilYear, taekilMonth, taekilTopic);
    if (!data) {
      body.innerHTML = '<div class="card"><div class="inline-error show">이 달의 택일을 계산하지 못했습니다.</div></div>';
      return;
    }
    var html = '<div class="card tk-card" id="taekilCard">';
    html += '<div class="card-title"><h2>' + data.year + '년 ' + data.month + '월 택일</h2><span class="hint">일진 × 내 원국</span></div>';
    html += '<div class="tk-topics" role="group" aria-label="택일 주제">';
    V13.taekil.TOPICS.forEach(function (t) {
      html += '<button type="button" class="tk-topic" data-topic="' + t.key + '" aria-pressed="' + (t.key === taekilTopic) + '">' + esc(t.label) + '</button>';
    });
    html += '</div>';
    html += '<p class="tk-topic-note">' + esc(data.topic.desc) + ' — ' + esc(data.rule) + '</p>';
    html += '<div class="tk-month-nav">';
    html += '<button type="button" class="tk-nav-btn" id="tkPrev" aria-label="이전 달"' + (data.year <= 1900 && data.month === 1 ? ' disabled' : '') + '>‹</button>';
    html += '<span class="tk-month-label" id="tkMonthLabel">' + data.year + '년 ' + data.month + '월</span>';
    html += '<button type="button" class="tk-nav-btn" id="tkNext" aria-label="다음 달"' + (data.year >= 2050 && data.month === 12 ? ' disabled' : '') + '>›</button>';
    html += '</div>';
    html += V13.taekil.gridHTML(data);
    html += '<div class="tk-legend"><span><i></i>이 주제에 순한 날</span><span>칸 아래 간지는 그날 일진</span></div>';
    html += V13.taekil.listHTML(data);
    html += '<div id="tkDetailBox">' + V13.taekil.detailHTML(data, data.best ? data.best.day : 1) + '</div>';
    html += '<p class="notice" style="margin-top:12px">' + esc(data.basis) + '</p>';
    html += '</div>';
    body.innerHTML = html;
    bindTaekilBody(data);
  }

  function bindTaekilBody(data) {
    function pick(day) {
      $$('#taekilCard .tk-day').forEach(function (b) {
        b.setAttribute('aria-pressed', String(parseInt(b.getAttribute('data-day'), 10) === day));
      });
      var box = $('#tkDetailBox');
      if (box) {
        box.innerHTML = V13.taekil.detailHTML(data, day);
        if (V37 && V37.enhanceTaekil) { try { V37.enhanceTaekil(data, day, taekilResult, taekilAnalysis); } catch (e) { } }
      }
    }
    $$('#taekilCard .tk-day').forEach(function (b) {
      b.addEventListener('click', function () { pick(parseInt(b.getAttribute('data-day'), 10)); });
    });
    $$('#taekilCard .tk-good-btn').forEach(function (b) {
      b.addEventListener('click', function () {
        var day = parseInt(b.getAttribute('data-day'), 10);
        pick(day);
        var box = $('#tkDetailBox');
        if (box) scrollBelowHeader(box);
      });
    });
    $$('#taekilCard .tk-topic').forEach(function (b) {
      b.addEventListener('click', function () {
        taekilTopic = b.getAttribute('data-topic');
        renderTaekil();
      });
    });
    var prev = $('#tkPrev');
    if (prev) prev.addEventListener('click', function () {
      taekilMonth--;
      if (taekilMonth < 1) { taekilMonth = 12; taekilYear--; }
      renderTaekil();
    });
    var next = $('#tkNext');
    if (next) next.addEventListener('click', function () {
      taekilMonth++;
      if (taekilMonth > 12) { taekilMonth = 1; taekilYear++; }
      renderTaekil();
    });
    var best = data.best;
    if (best) pick(best.day);
  }

  function bindTaekilView() {
    var use = $('#taekilUseResult');
    if (use) use.addEventListener('click', function () {
      if (!lastResult) return;
      taekilResult = lastResult;
      taekilAnalysis = lastAnalysis;
      syncTaekilHave();
      renderTaekil();
      toast('지금 분석한 사주로 택일을 계산했습니다.');
    });
    var other = $('#taekilOtherBtn');
    if (other) other.addEventListener('click', function () {
      taekilResult = null;
      taekilAnalysis = null;
      syncTaekilHave();
      var body = $('#taekilBody');
      if (body) body.innerHTML = '';
    });
    var submit = $('#taekilSubmit');
    if (submit) submit.addEventListener('click', function () {
      var got = computePersonForm('tk', '#taekilError');
      if (!got) return;
      taekilResult = got.result;
      taekilAnalysis = got.analysis;
      syncTaekilHave();
      renderTaekil();
    });
  }

  /* ---------- 시리즈 카드 (오행 5종 · 일간 10종) ---------- */
  function seriesCardHTML() {
    return '<div class="card v13-series" id="seriesCard">' +
      '<div class="card-title"><h2>시리즈 카드</h2><span class="hint">1080×1440 PNG</span></div>' +
      '<p class="notice" style="margin-top:0">검은 배경 · 큰 글씨 2~3줄 · 작은 캡션 · ' + esc(personaNameOf(lastPersona)) + ' 얼굴로 만든 카드입니다. <b>오행 5종</b>은 내 사주 비율을, <b>일간 10종</b>은 내 일간을 표시합니다.</p>' +
      '<div class="v13-series-actions">' +
      '<button class="btn small" type="button" id="seriesElBtn">오행 5종 카드</button>' +
      '<button class="btn ghost small" type="button" id="seriesStemBtn">일간 10종 카드</button>' +
      '</div>' +
      '<div class="v13-series-panel" id="seriesPanel" hidden></div>' +
      '</div>';
  }

  function buildSeries(kind) {
    if (!V13 || !lastResult || !lastAnalysis) return;
    var panel = $('#seriesPanel');
    if (!panel) return;
    var list = V13.cards.data(kind, lastResult, lastAnalysis, lastInterp);
    panel.hidden = false;
    panel.innerHTML = '<p class="note">카드 ' + list.length + '장을 그리는 중…</p>';
    EX.loadImage(CH.src(lastPersona, 'base')).catch(function () { return null; }).then(function (img) {
      var html = '<div class="v13-series-grid">' + list.map(function (d, i) {
        return '<div class="v13-series-item"><img id="seriesImg' + i + '" alt="' + esc(d.header + ' ' + d.big + ' 카드') + '" width="1080" height="1440">' +
          '<button class="btn small" type="button" data-series-dl="' + i + '">PNG 저장</button></div>';
      }).join('') + '</div>';
      panel.innerHTML = html;
      var urls = [];
      list.forEach(function (d, i) {
        var c = document.createElement('canvas');
        V13.cards.draw(c, d, { image: img, personaName: personaNameOf(lastPersona) });
        var url = '';
        try { url = c.toDataURL('image/png'); } catch (e) {
          V13.cards.draw(c, d, { image: null, personaName: personaNameOf(lastPersona) });
          try { url = c.toDataURL('image/png'); } catch (e2) { url = ''; }
        }
        urls[i] = url;
        var im = $('#seriesImg' + i);
        if (im && url) im.src = url;
      });
      $$('[data-series-dl]', panel).forEach(function (b) {
        var i = parseInt(b.getAttribute('data-series-dl'), 10);
        b.addEventListener('click', function () {
          if (!urls[i]) { toast('카드를 저장할 수 없습니다.'); return; }
          var d = list[i];
          EX.downloadDataUrl(urls[i], 'noah-saju-' + (kind === 'element' ? 'ohaeng' : 'ilgan') + '-' +
            EX.sanitizeFilename(String(d.index) + '-' + d.key) + '.png');
          toast(d.header + ' ' + d.big + ' 카드를 저장했습니다.');
        });
      });
    });
  }

  function bindSeriesCard() {
    var el = $('#seriesElBtn');
    if (el) el.addEventListener('click', function () { buildSeries('element'); });
    var st = $('#seriesStemBtn');
    if (st) st.addEventListener('click', function () { buildSeries('stem'); });
  }

  /* ---------- AI 프롬프트 복사 ---------- */
  function aiPromptCardHTML() {
    return '<div class="card v13-prompt" id="aiPromptCard">' +
      '<div class="card-title"><h2>계산은 여기서, 더 깊은 해석은 AI로</h2><span class="badge">선택</span></div>' +
      '<p class="notice" style="margin-top:0">아래 프롬프트에는 <b>이름·생년월일·출생지가 들어가지 않습니다.</b> 계산된 여덟 글자·오행 비율·격국·용신·2027 세운만 담았습니다. 복사해 쓰는 AI에 붙여넣으면 같은 사주로 더 긴 해석을 받을 수 있습니다.</p>' +
      '<textarea class="v13-prompt-box" id="aiPromptText" readonly rows="8" aria-label="AI용 사주 요약 프롬프트"></textarea>' +
      '<div class="v13-prompt-actions">' +
      '<button class="btn primary small" type="button" id="aiPromptCopy">프롬프트 복사</button>' +
      '<span class="hint">붙여넣기 전에 내용을 직접 확인하세요.</span>' +
      '</div>' +
      '<div class="inline-error" id="aiPromptError" role="alert"></div>' +
      '</div>';
  }

  function bindAiPromptCard() {
    var ta = $('#aiPromptText');
    if (!ta || !V13) return;
    var ny = null;
    try { ny = NY && lastResult && lastAnalysis ? NY.build(lastResult, lastAnalysis) : null; } catch (e) { ny = null; }
    try { ta.value = V13.prompt(lastResult, lastAnalysis, lastInterp, ny); } catch (e) { ta.value = ''; }
    var btn = $('#aiPromptCopy');
    if (!btn) return;
    btn.addEventListener('click', function () {
      var box = $('#aiPromptError');
      if (box) { box.innerHTML = ''; box.classList.remove('show'); }
      EX.copyText(ta.value).then(function (r) {
        if (r && r.ok) toast('AI 프롬프트를 복사했습니다. 개인정보는 들어 있지 않습니다.');
        else if (box) {
          box.innerHTML = '<ul><li>자동 복사가 막혔습니다. 프롬프트 칸을 길게 눌러 직접 복사해 주세요.</li></ul>';
          box.classList.add('show');
        }
      });
    });
  }

  /* ---------- 메뉴별 화자 ---------- */
  function speakerPersona() {
    if (settings.persona === 'assi' || settings.persona === 'doryeong') return settings.persona;
    if (lastResult && lastResult.input) return CH.resolve('auto', lastResult.input.gender);
    return 'assi';
  }

  function renderSpeakers() {
    if (!V13) return;
    var id = speakerPersona();
    var slots = {
      speakerFormSlot: 'form', speakerNewyearSlot: 'newyear',
      speakerCompatSlot: 'compat', speakerTaekilSlot: 'taekil', speakerTopicsSlot: 'topics'
    };
    Object.keys(slots).forEach(function (slotId) {
      var slot = document.getElementById(slotId);
      if (!slot) return;
      slot.innerHTML = V13.speaker.html(slots[slotId], id);
    });
  }

  /* ================================================================
   * v1.4 (주제별 리포트 · 시간 모름 · 잠금 해제 · 다음 장)
   * ================================================================ */
  var topicsResult = null;
  var topicsAnalysis = null;
  var topicsInterp = null;
  var topicsTimeline = null;
  var topicsGroup = 'love';
  var topicsKey = null;
  var topicsReady = false;

  function setTopicsChart(r, a) {
    topicsResult = r;
    topicsAnalysis = a;
    topicsInterp = null;
    topicsTimeline = null;
    topicsKey = null;
    if (a && SI) { try { topicsInterp = SI.build(r, a, { intensity: settings.roastIntensity }); } catch (e) { topicsInterp = null; } }
    if (a && TL) { try { topicsTimeline = TL.build(r, a, { date: todayParts() }); } catch (e) { topicsTimeline = null; } }
  }

  function openTopicsView() {
    if (!V14) return;
    if (!topicsReady) {
      setupPersonForm('topicsQuickForm', 'tp', { year: 1992, month: 4, day: 5, hour: 12, minute: 0, gender: 'male' });
      topicsReady = true;
    }
    if (!topicsResult && lastResult && lastAnalysis) setTopicsChart(lastResult, lastAnalysis);
    syncTopicsHave();
    renderTopicMenu();
    if (topicsKey && topicsResult) renderTopicReport(topicsKey);
  }

  function syncTopicsHave() {
    var have = $('#topicsHaveResult');
    var wrap = $('#topicsFormWrap');
    if (!have || !wrap) return;
    if (topicsResult) {
      have.hidden = false;
      wrap.hidden = true;
      if ($('#topicsChartChips')) $('#topicsChartChips').innerHTML = chartChipsHTML(topicsResult);
    } else {
      have.hidden = true;
      wrap.hidden = false;
    }
  }

  function renderTopicMenu() {
    var groups = $('#topicsGroups');
    var list = $('#topicsList');
    if (!groups || !list || !V14) return;
    groups.innerHTML = V14.GROUPS.map(function (g) {
      return '<button type="button" class="v14-group" role="tab" data-group="' + g.key + '" aria-selected="' + (g.key === topicsGroup) + '">' + esc(g.label) + '</button>';
    }).join('');
    $$('.v14-group', groups).forEach(function (b) {
      b.addEventListener('click', function () {
        topicsGroup = b.getAttribute('data-group');
        renderTopicMenu();
      });
    });
    var items = V14.topicsByGroup(topicsGroup);
    list.innerHTML = items.map(function (t) {
      return '<button type="button" class="v14-topic" data-topic="' + t.key + '">' +
        '<b>' + esc(t.title) + '</b><small>' + esc(t.promise) + '</small></button>';
    }).join('');
    $$('.v14-topic', list).forEach(function (b) {
      b.addEventListener('click', function () {
        if (!topicsResult) {
          var err = $('#topicsError');
          if (err) {
            err.innerHTML = '<ul><li>먼저 생년월일을 넣어 사주를 계산해 주세요.</li></ul>';
            err.classList.add('show');
            err.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
          }
          return;
        }
        renderTopicReport(b.getAttribute('data-topic'));
      });
    });
  }

  function renderTopicReport(key) {
    var body = $('#topicsBody');
    if (!body || !V14 || !topicsResult) return;
    var rep = null;
    try { rep = V14.build(topicsResult, topicsAnalysis, topicsInterp, topicsTimeline, key); } catch (e) { rep = null; }
    if (!rep) {
      body.innerHTML = '<div class="card"><div class="inline-error show">리포트를 만들지 못했습니다. 다른 주제를 골라 보세요.</div></div>';
      return;
    }
    topicsKey = key;
    var html = '<div class="card v14-report" id="topicReport" data-topic="' + esc(rep.key) + '">';
    html += '<div class="v14-report-head"><div class="v14-report-kicker">주제별 리포트 · ' + esc(V14.topicOf(rep.key).group === 'love' ? '연애·인연' : V14.topicOf(rep.key).group === 'work' ? '일·돈' : V14.topicOf(rep.key).group === 'relation' ? '인간관계' : V14.topicOf(rep.key).group === 'family' ? '가족' : '시기·생활') + '</div>';
    html += '<h2>' + esc(rep.title) + '</h2><p class="v14-promise">' + esc(rep.promise) + '</p></div>';
    html += '<div class="v14-learn"><b>이 리포트에서 알 수 있는 것</b><ul>' + rep.learn.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>';
    rep.paragraphs.forEach(function (p) {
      html += '<div class="v14-para"><h3>' + esc(p.title) + '</h3><p>' + esc(p.text) + '</p>' +
        (p.tags && p.tags.length ? V12.evidence.html(p.tags) : '') + '</div>';
    });
    html += '<div class="v14-report-actions">' +
      '<button class="btn small" type="button" id="topicCopyBtn">리포트 텍스트 복사</button>' +
      '<button class="btn ghost small" type="button" id="topicPrintBtn">PDF·인쇄</button>' +
      '</div>';
    html += '<p class="v14-note">' + esc(rep.note) + '</p>';
    html += '<p class="v14-note v14-basis">' + esc(rep.basis) + '</p>';
    html += '</div>';
    body.innerHTML = html;
    V14.unlock.apply(body);
    /* v3.5 — 주제별 리포트 첫머리 「이 리포트 한눈에」 · 문단 용어 알약 · 쉬운 말만 보기 보완 */
    if (V35 && V35.enhanceTopics) { try { V35.enhanceTopics(body, rep, topicsResult, topicsAnalysis, topicsInterp, topicsTimeline); } catch (e) { } }
    var copy = $('#topicCopyBtn');
    if (copy) copy.addEventListener('click', function () {
      var name = (topicsResult.input.name || '').trim();
      var text = 'NOAH SAJU — ' + rep.title + '\n' + (name ? name + ' 님\n' : '') + '\n' +
        rep.paragraphs.map(function (p) { return '[' + p.title + ']\n' + p.text; }).join('\n\n') +
        '\n\n' + rep.note + '\n' + rep.basis;
      EX.copyText(text).then(function (r) {
        if (r && r.ok) toast('리포트 텍스트를 복사했습니다.');
        else toast('자동 복사가 막혔습니다. 화면에서 직접 선택해 주세요.');
      });
    });
    var pr = $('#topicPrintBtn');
    if (pr) pr.addEventListener('click', function () { EX.printReport(); });
    scrollBelowHeader(body.firstChild);
  }

  function bindTopicsView() {
    var submit = $('#topicsSubmit');
    if (submit) submit.addEventListener('click', function () {
      var got = computePersonForm('tp', '#topicsError');
      if (!got) return;
      setTopicsChart(got.result, got.analysis);
      syncTopicsHave();
      renderTopicMenu();
      toast('이 사주로 리포트를 열었습니다. 주제를 골라 주세요.');
    });
    var other = $('#topicsOtherBtn');
    if (other) other.addEventListener('click', function () {
      if (V35 && V35.stopSpeak) { try { V35.stopSpeak(); } catch (e) { } }
      setTopicsChart(null, null);
      syncTopicsHave();
      var body = $('#topicsBody');
      if (body) body.innerHTML = '';
    });
  }

  /* ---------- 다음 장 ---------- */
  function nextChapterHTML() {
    if (!V14) return '';
    var links = [
      { panel: 'detail', cat: 'wealth', label: '재물·경제' },
      { panel: 'detail', cat: 'love', label: '연애·결혼' },
      { panel: 'roast', label: 'HARD ROAST' },
      { view: 'newyear', label: '2027 신년운세' }
    ];
    return '<div class="card v14-next-card" id="nextChapterCard">' +
      '<div class="card-title"><h2>많이 보는 다음 장</h2><span class="hint">이어서 보기</span></div>' +
      '<div class="v14-next">' + links.map(function (l, i) {
        return '<button type="button" class="v14-next-btn" data-next="' + i + '">' + esc(l.label) + '</button>';
      }).join('') + '</div></div>';
  }

  function bindNextChapter() {
    var card = $('#nextChapterCard');
    if (!card) return;
    var links = [
      { panel: 'detail', cat: 'wealth' },
      { panel: 'detail', cat: 'love' },
      { panel: 'roast' },
      { view: 'newyear' }
    ];
    $$('.v14-next-btn', card).forEach(function (b) {
      b.addEventListener('click', function () {
        var l = links[parseInt(b.getAttribute('data-next'), 10)];
        if (!l) return;
        if (l.view) { setView(l.view); return; }
        activatePanel(l.panel);
        if (l.cat) activateCategory(l.cat);
        var node = l.cat ? document.getElementById('icat-' + l.cat) : document.getElementById('roastCard');
        if (node) scrollBelowHeader(node);
      });
    });
  }

  function bindUnknownTimeCard() {
    var btn = $('#unknownSensitivityBtn');
    if (!btn) return;
    btn.addEventListener('click', function () {
      activatePanel('won');
      var node = $('#threePillarCard');
      if (node) scrollBelowHeader(node);
    });
  }

  /* ================================================================
   * v1.5 (오늘의 한마디 · 스레드 분할 글 · 숏폼 카드)
   * ================================================================ */
  var v15Data = { daily: null, thread: null, shorts: null };

  function prepareV15() {
    if (!V15 || !lastResult || !lastAnalysis || !lastTimeline) return '';
    var ny = null;
    try { ny = NY ? NY.build(lastResult, lastAnalysis) : null; } catch (e) { ny = null; }
    v15Data.daily = V15.daily(lastResult, lastAnalysis, lastTimeline);
    v15Data.thread = V15.thread(lastResult, lastAnalysis, lastInterp, lastTimeline, { count: 3 });
    v15Data.shorts = V15.shorts(lastResult, lastAnalysis, lastInterp, ny);
    var html = '<div class="card v15-card" id="v15Card">' +
      '<div class="card-title"><h2>오늘의 한마디 · 스레드 · 숏폼</h2><span class="hint">바로 저장·복사</span></div>' +
      '<div class="v15-sec" id="dailyWrap">' + V15.dailyHTML(v15Data.daily) + '</div>' +
      '<div class="v15-sec" id="threadWrap">' + V15.threadHTML(v15Data.thread) + '</div>' +
      '<div class="v15-sec" id="shortsWrap">' + V15.shortsHTML(v15Data.shorts) + '</div>' +
      '</div>';
    return html;
  }

  function v15PersonaImage() {
    var persona = V15.personaFor(lastResult.input.gender);
    return { persona: persona, src: CH.src(persona, 'base') };
  }

  function saveV15Canvas(kind) {
    if (!V15 || !v15Data[kind]) return;
    var info = v15PersonaImage();
    var d = v15Data[kind];
    EX.loadImage(info.src).catch(function () { return null; }).then(function (img) {
      var c = document.createElement('canvas');
      if (kind === 'daily') V15.drawDaily(c, d, { image: img });
      else V15.drawShorts(c, d, { image: img });
      var url = '';
      try { url = c.toDataURL('image/png'); } catch (e) {
        if (kind === 'daily') V15.drawDaily(c, d, { image: null });
        else V15.drawShorts(c, d, { image: null });
        try { url = c.toDataURL('image/png'); } catch (e2) { url = ''; }
      }
      if (!url) { toast('카드를 저장할 수 없습니다.'); return; }
      var nm = (lastResult.input.name || '사주').trim() || '사주';
      var stamp = todayStr().replace(/-/g, '');
      EX.downloadDataUrl(url, 'noah-saju-' + (kind === 'daily' ? 'today' : 'shorts') + '-' +
        EX.sanitizeFilename(nm) + '-' + stamp + '.png');
      toast(kind === 'daily' ? '오늘의 한마디 카드를 저장했습니다.' : '숏폼 카드를 저장했습니다.');
    });
  }

  function bindV15Buttons() {
    var threadBox = $('#threadWrap');
    if (threadBox) {
      $$('.v15-seg-btn', threadBox).forEach(function (b) {
        b.addEventListener('click', function () {
          if (!V15 || !lastResult) return;
          var count = parseInt(b.getAttribute('data-count'), 10) === 5 ? 5 : 3;
          v15Data.thread = V15.thread(lastResult, lastAnalysis, lastInterp, lastTimeline, { count: count });
          threadBox.innerHTML = V15.threadHTML(v15Data.thread);
          bindV15Buttons();
        });
      });
      $$('.v15-copy', threadBox).forEach(function (b) {
        b.addEventListener('click', function () {
          var no = parseInt(b.getAttribute('data-copy'), 10);
          var part = null;
          (v15Data.thread ? v15Data.thread.parts : []).forEach(function (p) { if (p.no === no) part = p; });
          if (!part) return;
          EX.copyText(part.full).then(function (r) {
            if (r && r.ok) toast(part.no + '번 글을 복사했습니다.');
            else toast('자동 복사가 막혔습니다. 글을 직접 선택해 주세요.');
          });
        });
      });
      var all = $('#threadCopyAll');
      if (all) all.addEventListener('click', function () {
        if (!v15Data.thread) return;
        var text = v15Data.thread.parts.map(function (p) { return p.full; }).join('\n\n');
        EX.copyText(text).then(function (r) {
          if (r && r.ok) toast('스레드 글 ' + v15Data.thread.parts.length + '개를 복사했습니다.');
          else toast('자동 복사가 막혔습니다. 글을 직접 선택해 주세요.');
        });
      });
    }
    var daily = $('#dailySaveBtn');
    if (daily) daily.addEventListener('click', function () { saveV15Canvas('daily'); });
    var shorts = $('#shortsSaveBtn');
    if (shorts) shorts.addEventListener('click', function () { saveV15Canvas('shorts'); });
  }

  /* ================================================================
   * PHASE 6 (분석 기록 · 저장/공유 · 백업/복원 · 인쇄)
   * ================================================================ */
  var ST = global.NOAH.SajuStorage;
  var EX = global.NOAH.SajuExport;
  var recordQuery = '';
  var recordSortMode = 'recent';
  var recordFilter = 'all';
  var recordComposing = false;
  var lastShare = null;
  var shareBusy = false;

  function fmtStamp(iso) {
    if (!iso) return '';
    var d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()) +
      ' ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes());
  }

  function personaNameOf(id) { return CH && CH.meta ? CH.meta(id).name : ''; }

  function saveOpts() {
    return {
      name: lastResult && lastResult.input ? (lastResult.input.name || '') : '',
      persona: lastPersona, personaName: personaNameOf(lastPersona), roast: currentRoast
    };
  }

  function recordDisplayName(rec) {
    var n = (rec.name || (rec.input && rec.input.name) || '').trim();
    return n || '이름 없음';
  }

  function recordOptionLabel(rec) {
    return recordDisplayName(rec) + ' · ' + ((rec.display && rec.display.birth) || '') +
      ((rec.display && rec.display.time) ? ' ' + rec.display.time : '');
  }

  /* ---------- 저장 ---------- */
  function saveCurrentResult(silent) {
    if (!lastResult || !ST) {
      if (!silent) toast('먼저 사주를 계산해 주세요.');
      return { ok: false };
    }
    var res = ST.add(lastResult, lastAnalysis, lastInterp, saveOpts());
    if (!res.ok) {
      if (!silent) toast('저장할 수 없습니다. 브라우저 저장소(용량·시크릿 모드)를 확인해 주세요.');
      return res;
    }
    if (!silent) {
      toast(res.replaced
        ? '같은 출생 정보의 기록을 갱신했습니다. (기록 ' + res.count + '건)'
        : '이 분석을 이 기기에 저장했습니다. (기록 ' + res.count + '건)');
    }
    updateSaveState(res.record);
    return res;
  }

  function updateSaveState(rec) {
    var state = $('#exportState');
    if (state) {
      if (rec) {
        state.className = 'export-state saved';
        state.textContent = '이 기기에 저장됨 · ' + recordDisplayName(rec);
      } else {
        state.className = 'export-state';
        state.textContent = '아직 저장하지 않음';
      }
    }
    /* v3.10: 결과 상단 「분석 저장」 바로가기의 상태 표시도 함께 맞춘다 */
    if (V310) V310.setSavedState(rec || null, rec ? recordDisplayName(rec) : '');
  }

  function findSavedForCurrent() {
    if (!lastResult || !ST) return null;
    var sig = ST.signature({ gender: lastResult.input.gender, calendar: lastResult.input.calendar, leap: lastResult.input.leap, year: lastResult.input.year, month: lastResult.input.month, day: lastResult.input.day, unknownTime: lastResult.input.unknownTime, hour: lastResult.input.hour, minute: lastResult.input.minute, regionId: lastResult.input.regionId, cityId: lastResult.input.cityId, manualOffset: lastResult.input.manualOffset, manualLon: lastResult.input.manualLon, useDst: lastResult.input.useDst, applyTST: lastResult.input.applyTST, jaSiMode: lastResult.input.jaSiMode });
    var found = null;
    ST.list().forEach(function (r) { if (!found && ST.signature(r.input) === sig) found = r; });
    return found;
  }

  /* ---------- 결과 화면: 저장·공유 카드 ---------- */
  function exportCard(r) {
    return '<div class="card export-card" id="exportCard">' +
      '<div class="card-title"><h2>저장 · 공유</h2><span class="badge done">이 기기에만</span></div>' +
      '<p class="notice" style="margin-top:0">기록은 <b>이 기기의 localStorage</b>에만 저장됩니다. 텍스트·이미지는 직접 복사하거나 내려받아 공유하세요.</p>' +
      '<div class="export-actions">' +
      '<button class="btn primary small" id="saveRecordBtn" type="button">이 분석 저장</button>' +
      '<button class="btn small" id="copySummaryBtn" type="button">텍스트 복사</button>' +
      '<button class="btn ghost small" id="printBtn" type="button">PDF · 인쇄</button>' +
      '<button class="btn ghost small" id="shareCardBtn" type="button">공유 카드 만들기</button>' +
      '<span class="export-state" id="exportState">아직 저장하지 않음</span>' +
      '</div>' +
      '<div class="inline-error" id="exportError" role="alert"></div>' +
      '<div class="share-preview" id="sharePreview" hidden>' +
      '<img id="sharePreviewImg" alt="공유용 요약 카드 미리보기" width="1080" height="1440">' +
      '<div class="row"><button class="btn primary small" id="downloadShareBtn" type="button">PNG 다운로드</button>' +
      '<button class="btn ghost small" id="closeShareBtn" type="button">닫기</button></div>' +
      '<p class="note" id="shareNote"></p>' +
      '</div></div>';
  }

  function showExportError(msg) {
    var box = $('#exportError');
    if (!box) { toast(msg); return; }
    box.innerHTML = '<ul><li>' + esc(msg) + '</li></ul>';
    box.classList.add('show');
  }
  function clearExportError() {
    var box = $('#exportError');
    if (box) { box.innerHTML = ''; box.classList.remove('show'); }
  }

  function shareFilename() {
    var nm = (lastResult && lastResult.input.name ? lastResult.input.name : '사주').trim() || '사주';
    var d = new Date();
    return 'noah-saju-card-' + EX.sanitizeFilename(nm) + '-' + d.getFullYear() + pad2(d.getMonth() + 1) + pad2(d.getDate()) + '.png';
  }

  function buildShareCard() {
    if (!lastResult || !EX || shareBusy) return;
    clearExportError();
    shareBusy = true;
    var btn = $('#shareCardBtn');
    var oldLabel = btn ? btn.textContent : '';
    if (btn) { btn.disabled = true; btn.innerHTML = '<span class="canvas-busy"></span>카드 그리는 중…'; }
    var src = CH.src(lastPersona, 'analyze');
    EX.renderShareCard(lastResult, lastAnalysis, lastInterp, {
      name: lastResult.input.name || '',
      persona: lastPersona, personaName: personaNameOf(lastPersona),
      characterSrc: src
    }).then(function (res) {
      shareBusy = false;
      if (btn) { btn.disabled = false; btn.textContent = '공유 카드 다시 만들기'; }
      if (!res || !res.dataUrl) throw new Error('카드를 만들지 못했습니다.');
      lastShare = { dataUrl: res.dataUrl, filename: shareFilename(), usedPhoto: res.usedPhoto };
      var wrap = $('#sharePreview'), img = $('#sharePreviewImg'), note = $('#shareNote');
      img.src = res.dataUrl;
      wrap.hidden = false;
      note.textContent = 'PNG ' + res.width + '×' + res.height + ' · 사주팔자 4기둥 · 오행 세력 · 핵심 한줄평 · ' +
        (res.usedPhoto ? personaNameOf(lastPersona) + ' 초상 배지' : '낙관 인장 배지') + ' 포함';
      toast('공유 카드를 만들었습니다. PNG로 내려받을 수 있습니다.');
    }).catch(function (e) {
      shareBusy = false;
      if (btn) { btn.disabled = false; btn.textContent = oldLabel || '공유 카드 만들기'; }
      showExportError('공유 카드를 만들지 못했습니다: ' + (e && e.message ? e.message : e));
    });
  }

  function bindExportPanel() {
    var saveBtn = $('#saveRecordBtn');
    if (!saveBtn) return;
    if (settings.autoSave) {
      var existing = findSavedForCurrent();
      if (existing) updateSaveState(existing);
    } else {
      var saved = findSavedForCurrent();
      if (saved) updateSaveState(saved);
    }
    saveBtn.addEventListener('click', function () { saveCurrentResult(false); });

    $('#copySummaryBtn').addEventListener('click', function () {
      clearExportError();
      if (!EX) return;
      var text = EX.summaryText(lastResult, lastAnalysis, lastInterp, { name: lastResult.input.name || '', qna: lastQna });
      EX.copyText(text).then(function (res) {
        if (res && res.ok) toast('사주 요약을 복사했습니다. (' + (res.method === 'clipboard' ? 'Clipboard API' : 'execCommand 폴백') + ')');
        else showExportError('자동 복사가 차단되었습니다. 텍스트를 직접 선택해 복사해 주세요.');
      });
    });

    $('#printBtn').addEventListener('click', function () {
      var meta = $('#printDocMeta');
      if (meta && lastResult) {
        var n = (lastResult.input.name || '').trim();
        meta.textContent = (n ? n + ' 님 · ' : '') + '양력 ' + lastResult.solar.year + '-' + pad2(lastResult.solar.month) + '-' + pad2(lastResult.solar.day) + ' · ' + todayStr();
      }
      EX.printReport();
    });

    $('#shareCardBtn').addEventListener('click', buildShareCard);
    $('#downloadShareBtn').addEventListener('click', function () {
      if (!lastShare) return;
      EX.downloadDataUrl(lastShare.dataUrl, lastShare.filename);
      toast('공유 카드 PNG를 내려받았습니다.');
    });
    $('#closeShareBtn').addEventListener('click', function () {
      $('#sharePreview').hidden = true;
    });
  }

  /* ---------- 기록 목록 ---------- */
  function allRecords() {
    if (!ST) return [];
    var arr = ST.search(recordQuery);
    if (recordFilter === 'male' || recordFilter === 'female') {
      arr = arr.filter(function (r) { return r.input && r.input.gender === recordFilter; });
    }
    if (recordSortMode === 'name') {
      arr.sort(function (a, b) { return recordDisplayName(a).localeCompare(recordDisplayName(b), 'ko'); });
    } else if (recordSortMode === 'birth') {
      arr.sort(function (a, b) { return String((a.display && a.display.birth) || '').localeCompare(String((b.display && b.display.birth) || '')); });
    } else {
      arr.sort(function (a, b) { return String(b.updatedAt || '').localeCompare(String(a.updatedAt || '')); });
    }
    return arr;
  }

  function recPillarHTML(p) {
    var el1 = MR.ELEMENT_COLOR ? (p.stemElement || '') : (p.stemElement || '');
    return '<span class="rec-pillar"><span>' + esc(p.pos) + '</span>' +
      '<b class="t-el-' + esc(MR.ELEMENT_COLOR[p.stemElement] || 'geum') + '">' + esc(p.stemHanja || '') + '</b>' +
      '<b class="t-el-' + esc(MR.ELEMENT_COLOR[p.branchElement] || 'geum') + '">' + esc(p.branchHanja || '') + '</b></span>';
  }

  function recordItemHTML(rec) {
    var d = rec.display || {};
    var a = rec.analysis || {};
    var chips = [];
    chips.push('<span class="rec-chip">양력 ' + esc(d.birth || '') + '</span>');
    chips.push('<span class="rec-chip">' + esc(d.time || '시간 모름') + '</span>');
    chips.push('<span class="rec-chip">' + esc(d.genderKo || '') + '</span>');
    if (d.place) chips.push('<span class="rec-chip">' + esc(d.place) + '</span>');
    if (a.strength && a.strength.traditional) chips.push('<span class="rec-chip gold">' + esc(a.strength.traditional.label) + ' ' + a.strength.traditional.score + '</span>');
    if (a.gyeokguk && a.gyeokguk.name) chips.push('<span class="rec-chip">' + esc(a.gyeokguk.name) + '</span>');
    var pillars = (d.pillars || []).map(recPillarHTML).join('');
    return '<article class="rec-item" data-id="' + esc(rec.id) + '">' +
      '<div class="rec-main">' +
      '<div class="rec-name-row"><h3 class="rec-name">' + esc(recordDisplayName(rec)) + '</h3>' +
      '<span class="rec-when">저장 ' + esc(fmtStamp(rec.updatedAt || rec.createdAt)) + '</span></div>' +
      '<div class="rec-chips">' + chips.join('') + '</div>' +
      (pillars ? '<div class="rec-pillars">' + pillars + '</div>' : '') +
      (d.briefing ? '<p class="rec-brief">' + esc(d.briefing) + '</p>' : '') +
      (rec.memo ? '<p class="v39-rec-memo"><span>메모</span> ' + esc(rec.memo) + '</p>' : '') +
      '<div class="v39-memo-edit" hidden><input type="text" maxlength="80" aria-label="기록 메모" placeholder="예: 친구, 상담용, 엄마 사주" value="' + esc(rec.memo || '') + '">' +
      '<button class="btn primary small" data-act="memo-save" type="button">저장</button>' +
      '<button class="btn ghost small" data-act="memo-cancel" type="button">취소</button></div>' +
      '<div class="rec-rename" hidden><input type="text" maxlength="40" aria-label="새 이름" value="' + esc(rec.name || '') + '">' +
      '<button class="btn primary small" data-act="rename-save" type="button">저장</button>' +
      '<button class="btn ghost small" data-act="rename-cancel" type="button">취소</button></div>' +
      '<div class="rec-confirm" hidden>이 기록을 삭제할까요? 삭제하면 되돌릴 수 없습니다.' +
      '<div class="row"><button class="btn danger small" data-act="delete-yes" type="button">삭제</button>' +
      '<button class="btn ghost small" data-act="delete-cancel" type="button">취소</button></div></div>' +
      '</div>' +
      '<div class="rec-actions">' +
      '<button class="btn primary small" data-act="view" type="button">다시 보기</button>' +
      '<button class="btn ghost small v312-rec-today" data-act="today" type="button" aria-label="' + esc(recordDisplayName(rec)) + ' 오늘의 운세 보기">오늘 운세</button>' +
      '<button class="btn ghost small v313-rec-newyear" data-act="newyear" type="button" aria-label="' + esc(recordDisplayName(rec)) + ' 2027 신년운세 보기">신년 운세</button>' +
      '<button class="btn ghost small" data-act="rename" type="button">이름 수정</button>' +
      '<button class="btn ghost small" data-act="memo" type="button">메모 수정</button>' +
      '<button class="btn ghost small danger" data-act="delete" type="button">삭제</button>' +
      '</div></article>';
  }

  function renderRecordStats(all, shown) {
    var box = $('#recordStats');
    if (!box) return;
    var stats = ST ? ST.stats() : { count: 0 };
    var bytes = 0;
    if (ST) { try { bytes = JSON.stringify(ST.list()).length; } catch (e) { bytes = 0; } }
    var kb = bytes ? (Math.round(bytes / 102.4) / 10) + 'KB' : '0KB';
    var msg = [
      '<span>기록 <b>' + stats.count + '</b>건</span>',
      '<span>사용 용량 약 <b>' + kb + '</b></span>',
      '<span>최대 ' + (ST ? ST.MAX_RECORDS : 0) + '건</span>',
      '<span>이 기기에만 저장</span>'
    ].filter(Boolean).join(' · ');
    if (stats.error === 'NO_STORAGE') msg += ' · <b>저장소를 쓸 수 없음</b>(시크릿 모드?)';
    else if (stats.error === 'CORRUPT') msg += ' · <b>저장 데이터 손상</b> — 백업으로 복원하세요';
    box.innerHTML = msg;
  }

  function recordFilterLabel() {
    return recordFilter === 'male' ? '남성' : recordFilter === 'female' ? '여성' : '';
  }

  function renderRecordCount(shown, total) {
    var box = $('#v39RecordCount');
    if (!box) return;
    var q = recordQuery.trim();
    var fl = recordFilterLabel();
    var msg;
    if (!total) msg = '저장된 기록이 없습니다.';
    else if (q && fl) msg = '검색어 ‘' + esc(q) + '’ · ' + fl + ' 결과 <b>' + shown + '</b>건 <small>/ 전체 ' + total + '건</small>';
    else if (q) msg = '검색어 ‘' + esc(q) + '’ 결과 <b>' + shown + '</b>건 <small>/ 전체 ' + total + '건</small>';
    else if (fl) msg = fl + ' 기록 <b>' + shown + '</b>건 <small>/ 전체 ' + total + '건</small>';
    else msg = '전체 기록 <b>' + total + '</b>건';
    box.innerHTML = msg;
  }

  function syncRecordSearchUI() {
    var input = $('#recordSearch');
    var clear = $('#recordSearchClear');
    if (input && !recordComposing && input.value !== recordQuery) input.value = recordQuery;
    if (clear) clear.hidden = !(input && input.value);
  }

  function syncRecordFilterChips() {
    $$('.v39-filter-chip').forEach(function (b) {
      var on = b.getAttribute('data-rec-filter') === recordFilter;
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      b.classList.toggle('is-on', on);
    });
  }

  function renderRecordSelects(arr) {
    var a = $('#compareA'), b = $('#compareB');
    if (!a || !b) return;
    if (!arr.length) {
      a.innerHTML = '<option value="">기록 없음</option>';
      b.innerHTML = '<option value="">기록 없음</option>';
      return;
    }
    var html = arr.map(function (r) {
      return '<option value="' + esc(r.id) + '">' + esc(recordOptionLabel(r)) + '</option>';
    }).join('');
    var prevA = a.value, prevB = b.value;
    a.innerHTML = html;
    b.innerHTML = html;
    var ids = arr.map(function (r) { return r.id; });
    a.value = ids.indexOf(prevA) >= 0 ? prevA : ids[0];
    b.value = ids.indexOf(prevB) >= 0 && prevB !== a.value ? prevB : (ids.length > 1 ? ids[1] : ids[0]);
  }

  function recordEmptyHTML(total) {
    if (!total) {
      return '<div class="rec-empty">' +
        '아직 저장된 분석이 없습니다.<br>사주를 계산한 뒤 결과 화면의 <b>이 분석 저장</b>을 누르거나, 설정에서 자동 저장을 켜세요.' +
        '</div>';
    }
    var q = recordQuery.trim();
    var fl = recordFilterLabel();
    var title, sub, acts = [];
    if (q && fl) {
      title = '검색어 ‘' + esc(q) + '’과 ' + fl + ' 필터에 맞는 기록이 없습니다.';
      sub = '다른 검색어를 쓰거나 검색어를 지우고, 필터를 ‘전체’로 바꿔 보세요.';
      acts.push('<button class="btn primary small v39-empty-btn" type="button" data-empty-act="clear-query">검색어 지우기</button>');
      acts.push('<button class="btn ghost small v39-empty-btn" type="button" data-empty-act="clear-filter">전체 보기</button>');
    } else if (q) {
      title = '검색어 ‘' + esc(q) + '’과 맞는 기록이 없습니다.';
      sub = '이름·생년월일·메모·한 줄평에 있는 말로 다시 찾아보세요.';
      acts.push('<button class="btn primary small v39-empty-btn" type="button" data-empty-act="clear-query">검색어 지우기</button>');
    } else {
      title = fl + ' 필터에 맞는 기록이 없습니다.';
      sub = '필터를 ‘전체’로 바꾸면 저장된 기록 ' + total + '건을 모두 볼 수 있어요.';
      acts.push('<button class="btn primary small v39-empty-btn" type="button" data-empty-act="clear-filter">전체 보기</button>');
    }
    return '<div class="rec-empty v39-empty">' +
      '<p class="v39-empty-title">' + title + '</p>' +
      '<p class="v39-empty-sub">' + sub + '</p>' +
      '<div class="v39-empty-actions">' + acts.join('') + '</div>' +
      '</div>';
  }

  function renderRecords() {
    if (!ST) { toast('기록 모듈을 불러오지 못했습니다.'); return; }
    var all = allRecords();
    var total = ST.list().length;
    renderRecordStats(total, all.length);
    renderRecordCount(all.length, total);
    syncRecordSearchUI();
    syncRecordFilterChips();
    var list = $('#recordList');
    if (!list) return;
    if (!all.length) {
      list.innerHTML = recordEmptyHTML(total);
    } else {
      list.innerHTML = '<div class="rec-list">' + all.map(recordItemHTML).join('') + '</div>';
    }
    var sortBtn = $('#recordSort');
    if (sortBtn) sortBtn.textContent = recordSortMode === 'recent' ? '최신순' : recordSortMode === 'name' ? '이름순' : '생년월일순';
    var curBtn = $('#recordSaveCurrent');
    if (curBtn) {
      curBtn.disabled = !lastResult;
      curBtn.textContent = lastResult ? '현재 결과 저장' : '현재 결과 없음';
    }
    renderRecordSelects(all);
    if (ST) refreshDataNote('rec');
    var errorBox = $('#recordError');
    if (errorBox) { errorBox.innerHTML = ''; errorBox.classList.remove('show'); }
  }

  function recordError(msg) {
    var box = $('#recordError');
    if (!box) { toast(msg); return; }
    box.innerHTML = '<ul><li>' + esc(msg) + '</li></ul>';
    box.classList.add('show');
  }

  function openRecord(rec) {
    if (!rec) return;
    var r;
    try {
      r = MR.compute(rec.input);
    } catch (e) {
      recordError('기록을 다시 계산할 수 없습니다: ' + (e && e.message ? e.message : e));
      return;
    }
    if (!r || !r.ok) {
      recordError('기록을 다시 계산할 수 없습니다. 저장된 출생 정보를 확인해 주세요.');
      return;
    }
    lastResult = r;
    lastAnalysis = null;
    if (SA) { try { lastAnalysis = SA.analyze(r); } catch (e) { lastAnalysis = null; } }
    renderResult(r);
    setView('result');
    toast(recordDisplayName(rec) + ' 기록을 불러왔습니다.');
  }

  function bindRecordList() {
    var list = $('#recordList');
    if (!list) return;
    list.addEventListener('click', function (ev) {
      var eact = ev.target.closest ? ev.target.closest('[data-empty-act]') : null;
      if (eact) {
        var eactName = eact.getAttribute('data-empty-act');
        if (eactName === 'clear-query') {
          recordQuery = '';
          var si = $('#recordSearch');
          if (si) { si.value = ''; si.focus(); }
        } else if (eactName === 'clear-filter') {
          recordFilter = 'all';
        }
        renderRecords();
        return;
      }
      var btn = ev.target.closest ? ev.target.closest('[data-act]') : null;
      if (!btn) return;
      var item = btn.closest('.rec-item');
      if (!item) return;
      var id = item.getAttribute('data-id');
      var rec = ST.get(id);
      var act = btn.getAttribute('data-act');
      if (!rec) return;
      if (act === 'view') { openRecord(rec); return; }
      if (act === 'today') { openTodayForRecord(rec); return; }
      if (act === 'newyear') { openNewYearForRecord(rec); return; }
      if (act === 'rename') {
        var mp0 = item.querySelector('.v39-memo-edit'); if (mp0) mp0.hidden = true;
        item.querySelector('.rec-rename').hidden = false;
        var inp = item.querySelector('.rec-rename input');
        if (inp) { inp.focus(); inp.select(); }
        return;
      }
      if (act === 'rename-cancel') { item.querySelector('.rec-rename').hidden = true; return; }
      if (act === 'rename-save') {
        var input = item.querySelector('.rec-rename input');
        var name = input ? input.value.trim() : '';
        if (name.length > 40) name = name.slice(0, 40);
        var res = ST.update(id, { name: name });
        if (!res.ok) { recordError('이름을 저장하지 못했습니다.'); return; }
        renderRecords();
        toast('이름을 ' + (name ? '"' + name + '"(으)로' : '비움') + ' 바꿨습니다.');
        return;
      }
      if (act === 'memo') {
        var rn0 = item.querySelector('.rec-rename'); if (rn0) rn0.hidden = true;
        var mp = item.querySelector('.v39-memo-edit');
        if (mp) {
          mp.hidden = false;
          var mi = mp.querySelector('input');
          if (mi) { mi.focus(); mi.select(); }
        }
        return;
      }
      if (act === 'memo-cancel') { var mpc = item.querySelector('.v39-memo-edit'); if (mpc) mpc.hidden = true; return; }
      if (act === 'memo-save') {
        var mpSave = item.querySelector('.v39-memo-edit');
        var minp = mpSave ? mpSave.querySelector('input') : null;
        var memo = minp ? minp.value.trim() : '';
        if (memo.length > 80) memo = memo.slice(0, 80);
        var mres = ST.update(id, { memo: memo });
        if (!mres.ok) { recordError('메모를 저장하지 못했습니다.'); return; }
        renderRecords();
        toast(memo ? '메모를 저장했습니다.' : '메모를 지웠습니다.');
        return;
      }
      if (act === 'delete') {
        var mp1 = item.querySelector('.v39-memo-edit'); if (mp1) mp1.hidden = true;
        var rn1 = item.querySelector('.rec-rename'); if (rn1) rn1.hidden = true;
        item.querySelector('.rec-confirm').hidden = false;
        return;
      }
      if (act === 'delete-cancel') { item.querySelector('.rec-confirm').hidden = true; return; }
      if (act === 'delete-yes') {
        var del = ST.remove(id);
        if (!del.ok) { recordError('삭제하지 못했습니다.'); return; }
        renderRecords();
        toast('기록을 삭제했습니다. (남은 기록 ' + del.count + '건)');
      }
    });
  }

  function renderCompare() {
    var body = $('#recordCompareBody');
    var errBox = $('#compareError');
    if (!body) return;
    if (errBox) { errBox.innerHTML = ''; errBox.classList.remove('show'); }
    var a = ST.get($('#compareA').value), b = ST.get($('#compareB').value);
    if (!a || !b) {
      if (errBox) { errBox.innerHTML = '<ul><li>비교할 기록 2개를 선택해 주세요.</li></ul>'; errBox.classList.add('show'); }
      body.innerHTML = '';
      return;
    }
    var cmp = ST.compare(a, b);
    if (!cmp.ok) {
      if (errBox) {
        errBox.innerHTML = '<ul><li>' + esc(cmp.error === 'SAME_RECORD' ? '서로 다른 기록 2개를 선택해 주세요.' : '비교할 수 없습니다.') + '</li></ul>';
        errBox.classList.add('show');
      }
      body.innerHTML = '';
      return;
    }
    var rows = cmp.rows.map(function (row) {
      return '<tr class="' + (row.same ? 'is-same' : 'is-diff') + '"><th scope="row">' + esc(row.label) + '</th>' +
        '<td data-label="A">' + esc(row.a) + '</td><td data-label="B">' + esc(row.b) + '</td>' +
        '<td class="same-flag"><span class="flag' + (row.same ? '' : ' diff') + '">' + (row.same ? '같음' : '다름') + '</span></td></tr>';
    }).join('');
    if (V20 && V20.compareCard) {
      /* v2.0: 일간·오행 막대·신강/신약·격국/용신·합충을 A/B 두 칸으로 대조하는 비교 카드 */
      body.innerHTML = V20.compareCard(cmp);
      /* v2.1: 카드 위에 궁합 한 줄 요약 + 「자세히 궁합 보기」 (기존 궁합 엔진 재사용) */
      if (V21 && V21.compareEnhance) V21.compareEnhance(cmp);
    } else {
      body.innerHTML = '<div class="card" id="compareCard">' +
        '<div class="card-title"><h2>비교 결과</h2><span class="hint">' + esc(recordDisplayName(a)) + ' ↔ ' + esc(recordDisplayName(b)) + '</span></div>' +
        '<div class="compare-head"><span class="chip gold">' + esc(recordDisplayName(a)) + '</span><span class="chip">A</span>' +
        '<span class="chip gold">' + esc(recordDisplayName(b)) + '</span><span class="chip">B</span>' +
        '<button class="btn ghost small no-print" id="comparePrintBtn" type="button">비교표 인쇄</button></div>' +
        '<div class="compare-wrap"><table class="compare-table"><thead><tr><th scope="col">항목</th>' +
        '<th scope="col">' + esc(recordDisplayName(a)) + ' (A)</th><th scope="col">' + esc(recordDisplayName(b)) + ' (B)</th>' +
        '<th scope="col">비교</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
        '<p class="compare-summary">같은 항목 ' + cmp.same + '개 · 다른 항목 ' + cmp.diff + '개. 우열이나 점수를 매기지 않습니다. 두 사주는 서로 다른 구조일 뿐입니다.</p>' +
        '<p class="notice">오행 세력은 이 앱이 정의한 상대 지수이며, 운세 점수나 확률이 아닙니다.</p></div>';
    }
    var pb = $('#comparePrintBtn');
    if (pb) pb.addEventListener('click', function () {
      var meta = $('#printDocMeta');
      if (meta) meta.textContent = '분석 기록 비교 · ' + todayStr();
      EX.printReport();
    });
    body.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  /* ---------- 백업 · 복원 · 전체 삭제 UI (설정 · 기록 공용) ---------- */
  function dataControlsHTML(prefix) {
    var p = esc(prefix);
    return '<div class="data-actions">' +
      '<button class="btn small" id="' + p + 'Backup" type="button">JSON 백업 내려받기</button>' +
      '<button class="btn ghost small" id="' + p + 'Restore" type="button">JSON 복원</button>' +
      '<input type="file" id="' + p + 'File" accept="application/json,.json" hidden>' +
      '</div>' +
      '<p class="v311-backup-meta" id="' + p + 'BackupMeta" aria-live="polite">아직 백업 전</p>' +
      '<p class="data-note" id="' + p + 'Note"></p>' +
      '<div class="inline-error" id="' + p + 'RestoreBox" role="alert"></div>' +
      '<div class="data-danger">' +
      '<h4>전체 데이터 삭제</h4>' +
      '<p>저장된 분석 기록 전체와 화면 설정·AI 키를 이 기기에서 지웁니다. 되돌릴 수 없으므로 먼저 백업하세요.</p>' +
      '<div class="confirm-row"><input type="text" id="' + p + 'Confirm" placeholder="삭제하려면 ‘삭제’ 입력" aria-label="전체 삭제 확인 문구">' +
      '<button class="btn danger small" id="' + p + 'Clear" type="button" disabled>전체 데이터 삭제</button></div>' +
      '</div>';
  }

  function refreshDataNote(prefix) {
    if (V311) V311.refreshMeta(prefix);
    var box = $('#' + prefix + 'Note');
    if (!box || !ST) return;
    var s = ST.stats();
    var kb = 0;
    try { kb = Math.round(JSON.stringify(ST.list()).length / 102.4) / 10; } catch (e) { kb = 0; }
    box.innerHTML = '현재 기록 <b>' + s.count + '</b>건 · 약 <b>' + kb + 'KB</b>. 백업 파일에는 기록과 화면 설정이 담기며, AI 키는 담지 않습니다.';
  }

  function bindDataControls(prefix) {
    var backup = $('#' + prefix + 'Backup');
    if (!backup || !ST) return;
    refreshDataNote(prefix);

    backup.addEventListener('click', function () {
      var json = ST.exportBackup({ settings: settings });
      var d = new Date();
      var name = 'noah-saju-backup-' + d.getFullYear() + pad2(d.getMonth() + 1) + pad2(d.getDate()) + '-' + pad2(d.getHours()) + pad2(d.getMinutes()) + '.json';
      if (EX.downloadText(json, name, 'application/json;charset=utf-8')) {
        /* v3.11: 내보내기에 성공하면 별도 메타 키에 마지막 백업 시각을 기록하고 버튼 옆에 보여 준다 */
        if (V311) { V311.markBackup(); V311.refreshMeta(prefix); }
        toast('백업 파일을 내려받았습니다. (' + ST.list().length + '건)');
      } else {
        toast('백업 파일을 만들지 못했습니다.');
      }
    });

    var fileInput = $('#' + prefix + 'File');
    var box = $('#' + prefix + 'RestoreBox');
    function boxError(msg) {
      if (!box) return;
      box.innerHTML = '<ul><li>' + esc(msg) + '</li></ul>';
      box.classList.add('show');
    }
    function boxClear() { if (box) { box.innerHTML = ''; box.classList.remove('show'); } }

    $('#' + prefix + 'Restore').addEventListener('click', function () {
      boxClear();
      if (fileInput) fileInput.click();
    });

    if (fileInput) fileInput.addEventListener('change', function () {
      var f = fileInput.files && fileInput.files[0];
      if (!f) return;
      boxClear();
      var reader = new global.FileReader();
      reader.onload = function () {
        var text = String(reader.result || '');
        var v = ST.validateBackup(text);
        if (!v.ok) {
          /* v3.11: 깨진 파일·다른 앱 백업은 미리보기 시트를 열지 않고 친절한 안내로 차단한다 */
          boxError('복원할 수 없습니다. 이 파일이 NOAH SAJU에서 내려받은 JSON 백업 파일인지 확인해 주세요. (' + v.errors.join(' ') + ')');
          fileInput.value = '';
          return;
        }
        function doImport(mode) {
          var res = ST.importBackup(text, mode);
          fileInput.value = '';
          if (V311) V311.closeSheet();
          if (!res.ok) { boxError('복원하지 못했습니다: ' + res.errors.join(' ')); return; }
          boxClear();
          renderRecords();
          refreshDataNote(prefix);
          toast('복원 완료 — 추가 ' + res.added + '건 · 갱신 ' + res.updated + '건 · 현재 ' + res.count + '건');
        }
        function doCancel() { fileInput.value = ''; boxClear(); }
        if (V311 && V311.openSheet) {
          /* v3.11: 바로 덮어쓰지 않고 미리보기 확인 시트에서 기록·메모·시각·버전을 보여 준 뒤 고르게 한다 */
          V311.openSheet({
            prefix: prefix, validation: v, text: text, currentCount: ST.list().length,
            onMerge: function () { doImport('merge'); },
            onReplace: function () { doImport('replace'); },
            onCancel: doCancel
          });
          return;
        }
        box.innerHTML = '<div class="rec-confirm" style="display:block">' +
          '백업 파일 확인 완료 — 기록 ' + v.data.records.length + '건 ' + (v.data.exportedAt ? '(' + esc(fmtStamp(v.data.exportedAt)) + ' 백업)' : '') +
          '<div class="row"><button class="btn primary small" id="' + prefix + 'Merge" type="button">기존 기록에 병합</button>' +
          '<button class="btn danger small" id="' + prefix + 'Replace" type="button">전부 교체</button>' +
          '<button class="btn ghost small" id="' + prefix + 'Cancel" type="button">취소</button></div></div>';
        box.classList.add('show');
        $('#' + prefix + 'Merge').addEventListener('click', function () { doImport('merge'); });
        $('#' + prefix + 'Replace').addEventListener('click', function () { doImport('replace'); });
        $('#' + prefix + 'Cancel').addEventListener('click', doCancel);
      };
      reader.onerror = function () { boxError('파일을 읽지 못했습니다.'); fileInput.value = ''; };
      reader.readAsText(f);
    });

    var confirmInput = $('#' + prefix + 'Confirm');
    var clearBtn = $('#' + prefix + 'Clear');
    if (confirmInput && clearBtn) {
      confirmInput.addEventListener('input', function () {
        clearBtn.disabled = confirmInput.value.trim() !== '삭제';
      });
      clearBtn.addEventListener('click', function () {
        if (confirmInput.value.trim() !== '삭제') return;
        ST.clear();
        try {
          global.localStorage.removeItem(STORE_KEY);
          global.localStorage.removeItem(LEGACY_KEY);
        } catch (e) { }
        if (AIBridge) AIBridge.clearConfig();
        /* v3.12: v3.11의 마지막 백업 시각 메타 키도 함께 지워 「아직 백업 전」으로 돌아간다 */
        if (V312 && V312.clearBackupMeta) V312.clearBackupMeta();
        else if (V311) { V311.refreshMeta('rec'); V311.refreshMeta('set'); }
        /* v3.13: 저장해 둔 카드 스타일 선택도 함께 지워 기본 말랑 라이트로 돌아간다 */
        if (V313 && V313.clearLocalPrefs) V313.clearLocalPrefs();
        else if (V22 && V22.resetStyle) V22.resetStyle();
        settings = { theme: 'light', font: 'normal', defaultTST: false, defaultJaSi: 'jo', persona: 'auto', roastIntensity: 5, autoSave: false };
        applyTheme(); applyFont(); syncSettingsUI(); applyDefaultsToForm(); renderHomeCharacter();
        confirmInput.value = '';
        clearBtn.disabled = true;
        lastShare = null;
        var prev = $('#sharePreview');
        if (prev) prev.hidden = true;
        renderRecords();
        refreshDataNote(prefix);
        toast('이 기기의 분석 기록·설정·AI 키·마지막 백업 표시·카드 스타일을 모두 삭제했습니다.');
      });
    }
  }

  /* ---------- 제출 ---------- */
  function onSubmit(ev) {
    ev.preventDefault();
    var collected = collectInput();
    showErrors(collected.errors);
    if (collected.errors.length) return;

    var btn = $('#submitBtn');
    btn.disabled = true;
    btn.textContent = '계산 중…';
    setTimeout(function () {
      try {
        var r = MR.compute(collected.input);
        if (!r.ok) {
          showErrors(r.errors || ['계산할 수 없습니다.']);
          btn.disabled = false;
          btn.textContent = '사주 계산하기';
          return;
        }
        lastResult = r;
        lastAnalysis = null;
        if (SA) {
          try { lastAnalysis = SA.analyze(r); } catch (e) { lastAnalysis = null; }
        }
        renderResult(r);
        setView('result');
        if (settings.autoSave) {
          try { saveCurrentResult(true); } catch (e) { }
        }
      } catch (e) {
        showErrors(['계산 중 오류가 발생했습니다: ' + (e && e.message ? e.message : e)]);
      } finally {
        btn.disabled = false;
        btn.textContent = '사주 계산하기';
      }
    }, 30);
  }

  /* ---------- 이벤트 연결 ---------- */
  function bindEvents() {
    $('#themeToggle').addEventListener('click', function () {
      settings.theme = settings.theme === 'dark' ? 'light' : 'dark';
      applyTheme(); saveSettings();
    });

    if ($('#backToResult')) {
      $('#backToResult').addEventListener('click', function () { setView('result'); });
    }

    $$('.nav-btn, [data-view]').forEach(function (b) {
      if (!b.classList.contains('nav-btn') && b.tagName !== 'BUTTON') return;
      b.addEventListener('click', function (ev) {
        var v = b.getAttribute('data-view');
        if (!v) return;
        if (v === 'soon') {
          ev.preventDefault();
          var f = b.getAttribute('data-feature') || '이 기능';
          toast(f + '은(는) 아직 준비 중입니다.');
          return;
        }
        ev.preventDefault();
        setView(v);
      });
    });

    $$('input[name="calendar"]').forEach(function (r) {
      r.addEventListener('change', function () { syncFormMode(); refreshDayOptions(); });
    });
    $('#leap').addEventListener('change', function () { refreshDayOptions(); });
    $('#birthYear').addEventListener('input', function () { refreshDayOptions(); });
    $('#birthMonth').addEventListener('change', function () { refreshDayOptions(); });
    $('#unknownTime').addEventListener('change', syncFormMode);
    $('#country').addEventListener('change', function () {
      refreshCities($('#country').value, null);
    });
    $('#sajuForm').addEventListener('submit', onSubmit);

    // 설정 — 글자 크기 (v3.10)
    $$('input[name="fontChoice"]').forEach(function (r) {
      r.addEventListener('change', function () {
        settings.font = r.value === 'large' ? 'large' : 'normal';
        saveSettings();
        applyFont();
        syncSettingsUI();
        toast(settings.font === 'large'
          ? '글자 크기를 크게 설정했습니다. 본문과 풀이가 한 단계 커집니다.'
          : '글자 크기를 보통으로 되돌렸습니다.');
      });
    });

    // 설정 — 캐릭터
    $$('input[name="personaChoice"]').forEach(function (r) {
      r.addEventListener('change', function () {
        settings.persona = r.value;
        saveSettings();
        syncSettingsUI();
        renderHomeCharacter();
        renderSpeakers();
        if (lastResult) {
          var p = currentPanel, c = currentCat;
          renderResult(lastResult, { keepView: true });
          if (p === 'detail') { activatePanel('detail'); activateCategory(c); } else { activatePanel(p); }
        }
        toast(settings.persona === 'auto'
          ? '해설자를 자동으로 설정했습니다. (남성 → 아씨 · 여성 → 도령)'
          : '해설자를 ' + CH.meta(settings.persona).name + josaRo(CH.meta(settings.persona).name) + ' 고정했습니다.');
      });
    });

    // 설정 — HARD ROAST 기본 강도
    $$('input[name="roastChoice"]').forEach(function (r) {
      r.addEventListener('change', function () {
        settings.roastIntensity = parseInt(r.value, 10);
        saveSettings(); syncSettingsUI();
      });
    });

    // 설정 — AI 키
    if ($('#setAiSave')) $('#setAiSave').addEventListener('click', function () {
      var cfg = aiReadConfig('#setAiProvider', '#setAiModel', '#setAiKey');
      if (!cfg.key) { toast('API 키를 입력해 주세요. 키 없이도 규칙 기반 해석은 그대로 동작합니다.'); return; }
      if (AIBridge.saveConfig(cfg)) { syncAIUI(); toast('API 키를 이 브라우저에만 저장했습니다.'); }
      else toast('저장할 수 없습니다. 브라우저 저장소 설정을 확인해 주세요.');
    });
    if ($('#setAiClear')) $('#setAiClear').addEventListener('click', function () {
      AIBridge.clearConfig(); syncAIUI(); toast('저장된 AI 키를 삭제했습니다.');
    });
    if ($('#setAiProvider')) $('#setAiProvider').addEventListener('change', function () {
      var p = AIBridge.findProvider($('#setAiProvider').value);
      $('#setAiModel').value = p.defaultModel;
      var old = AIBridge.loadConfig();
      $('#setAiKey').placeholder = old.key ? AIBridge.maskKey(old.key) : p.keyHint;
    });

    // 설정 — 자동 저장
    if ($('#autoSaveRecords')) $('#autoSaveRecords').addEventListener('change', function () {
      settings.autoSave = $('#autoSaveRecords').checked;
      saveSettings();
      syncSettingsUI();
      toast(settings.autoSave
        ? '이제 분석할 때마다 이 기기의 기록에 자동 저장합니다.'
        : '자동 저장을 껐습니다. 결과 화면의 저장 버튼으로 직접 저장할 수 있습니다.');
    });

    $('#clearSettings').addEventListener('click', function () {
      try { global.localStorage.removeItem(STORE_KEY); global.localStorage.removeItem(LEGACY_KEY); } catch (e) { }
      if (AIBridge) AIBridge.clearConfig();
      settings = { theme: 'light', font: 'normal', defaultTST: false, defaultJaSi: 'jo', persona: 'auto', roastIntensity: 5, autoSave: false };
      applyTheme(); applyFont(); syncSettingsUI(); applyDefaultsToForm(); renderHomeCharacter();
      if (lastResult) renderResult(lastResult, { keepView: true });
      if ($('#view-records')) renderRecords();
      toast('저장된 설정과 AI 키를 초기화했습니다. 분석 기록은 그대로 남아 있습니다.');
    });

    global.addEventListener('hashchange', function () {
      var h = (global.location.hash || '#home').replace('#', '');
      if (h === 'result' && !lastResult) h = 'form';
      if (['home', 'form', 'result', 'settings', 'today', 'newyear', 'blind', 'compat', 'records', 'taekil', 'topics'].indexOf(h) >= 0 && h !== currentView) setView(h, { noScroll: true });
    });
  }

  function syncSettingsUI() {
    $('#defaultTST').checked = settings.defaultTST;
    $$('input[name="defaultJaSi"]').forEach(function (r) { r.checked = r.value === settings.defaultJaSi; });
    $$('input[name="themeChoice"]').forEach(function (r) { r.checked = r.value === settings.theme; });
    $$('input[name="fontChoice"]').forEach(function (r) { r.checked = r.value === (settings.font === 'large' ? 'large' : 'normal'); });
    $$('input[name="personaChoice"]').forEach(function (r) { r.checked = r.value === settings.persona; });
    $$('input[name="roastChoice"]').forEach(function (r) { r.checked = parseInt(r.value, 10) === settings.roastIntensity; });
    var hint = $('#roastChoiceHint');
    if (hint && SI) {
      hint.textContent = settings.roastIntensity + ' · ' + SI.TONES[settings.roastIntensity].label +
        ' — 새 분석을 시작할 때 이 강도를 기본으로 씁니다. 결과 화면에서 언제든 바꿀 수 있습니다.';
    }
    renderPersonaPreview();
    if ($('#autoSaveRecords')) $('#autoSaveRecords').checked = !!settings.autoSave;
    var ah = $('#autoSaveHint');
    if (ah) ah.innerHTML = settings.autoSave
      ? '자동 저장이 켜져 있습니다. 결과를 계산하면 이 기기의 기록에 바로 남습니다.'
      : '자동 저장을 켜지 않아도 결과 화면의 <b>이 분석 저장</b> 버튼으로 직접 저장할 수 있습니다.';
    if (ST) { refreshDataNote('rec'); refreshDataNote('set'); }
    if (AIBridge) syncAIUI();
  }

  function applyDefaultsToForm() {
    $('#applyTST').checked = !!settings.defaultTST;
    $$('input[name="jaSiMode"]').forEach(function (r) { r.checked = r.value === settings.defaultJaSi; });
  }

  /* ---------- 시작 ---------- */
  function clearRecordSearch() {
    recordQuery = '';
    var si = $('#recordSearch');
    if (si) si.value = '';
    renderRecords();
    if (si) si.focus();
  }

  function bindRecordsView() {
    var search = $('#recordSearch');
    if (search) {
      search.addEventListener('compositionstart', function () { recordComposing = true; });
      search.addEventListener('compositionend', function () {
        recordComposing = false;
        recordQuery = search.value;
        renderRecords();
      });
      search.addEventListener('input', function (ev) {
        /* 한글 IME 조합 중에는 목록을 다시 그리지 않고, 조합이 끝난 뒤에 거른다.
           입력칸 자체는 다시 만들지 않으므로 조합·포커스가 유지된다. */
        if (recordComposing || (ev && ev.isComposing)) { syncRecordSearchUI(); return; }
        recordQuery = search.value;
        renderRecords();
      });
      search.addEventListener('keydown', function (ev) {
        if (ev.key === 'Escape' && search.value) { ev.preventDefault(); clearRecordSearch(); }
      });
    }
    var clearBtn = $('#recordSearchClear');
    if (clearBtn) clearBtn.addEventListener('click', clearRecordSearch);
    $$('.v39-filter-chip').forEach(function (chip) {
      chip.addEventListener('click', function () {
        var f = chip.getAttribute('data-rec-filter');
        recordFilter = (f === 'male' || f === 'female') ? f : 'all';
        renderRecords();
      });
    });
    var sortBtn = $('#recordSort');
    if (sortBtn) sortBtn.addEventListener('click', function () {
      recordSortMode = recordSortMode === 'recent' ? 'name' : recordSortMode === 'name' ? 'birth' : 'recent';
      renderRecords();
    });
    var saveCur = $('#recordSaveCurrent');
    if (saveCur) saveCur.addEventListener('click', function () { saveCurrentResult(false); renderRecords(); });
    var cmp = $('#compareBtn');
    if (cmp) cmp.addEventListener('click', renderCompare);
    var qc = $('#quickCompatBtn');
    if (qc) qc.addEventListener('click', function () {
      var errBox = $('#compareError');
      function showErr(m) {
        if (errBox) { errBox.innerHTML = '<ul><li>' + esc(m) + '</li></ul>'; errBox.classList.add('show'); }
        else toast(m);
      }
      if (errBox) { errBox.innerHTML = ''; errBox.classList.remove('show'); }
      var a = ST ? ST.get($('#compareA').value) : null;
      var b = ST ? ST.get($('#compareB').value) : null;
      if (!a || !b) { showErr('궁합을 볼 기록 2개를 선택해 주세요.'); return; }
      if (a.id === b.id) { showErr('서로 다른 기록 2개를 선택해 주세요.'); return; }
      if (!V39 || !V39.quickCompat) { showErr('궁합 연결 모듈을 불러오지 못했습니다.'); return; }
      var res = V39.quickCompat(a, b);
      if (!res || !res.ok) { showErr((res && res.error) || '궁합 화면으로 넘기지 못했습니다.'); return; }
      toast(recordDisplayName(a) + ' ↔ ' + recordDisplayName(b) + ' 궁합을 불러왔습니다.');
    });
    bindRecordList();
    var panel = $('#recordDataPanel');
    if (panel) {
      panel.innerHTML = '<div class="card"><div class="card-title"><h2>백업 · 복원 · 전체 삭제</h2><span class="hint">JSON 파일</span></div>' + dataControlsHTML('rec') + '</div>';
      bindDataControls('rec');
    }
    var sp = $('#settingsDataPanel');
    if (sp) {
      sp.innerHTML = dataControlsHTML('set');
      bindDataControls('set');
    }
  }

  /* ---------- v1.2: 첫 화면 12띠 맛보기 ---------- */
  function renderZodiacHome() {
    var grid = $('#zodiacGrid');
    if (!grid || !V12) return;
    grid.innerHTML = V12.zodiac.LIST.map(function (z) {
      return '<button type="button" class="v12-zodiac-btn" data-branch="' + z.b + '" aria-pressed="false">' +
        '<span>' + esc(z.name) + '</span><small>' + esc(MR.BRANCHES[z.b].hanja + ' ' + MR.BRANCHES[z.b].ko) + '</small></button>';
    }).join('');
    $$('.v12-zodiac-btn', grid).forEach(function (b) {
      b.addEventListener('click', function () {
        var br = parseInt(b.getAttribute('data-branch'), 10);
        $$('.v12-zodiac-btn', grid).forEach(function (x) {
          x.setAttribute('aria-pressed', String(x === b));
        });
        var body = $('#zodiacBody');
        if (body) body.innerHTML = V12.zodiac.body(br);
      });
    });
  }

  function loadInviteFromHash() {
    if (!V12) return false;
    var inv = V12.invite.readHash();
    if (!inv) return false;
    if (inv.ok) { compatInvite = inv; compatInviteError = null; }
    else { compatInvite = null; compatInviteError = inv.error; }
    compatReady = false;
    return true;
  }

  function init() {
    loadSettings();
    applyTheme();
    applyFont();
    buildStaticSelects();
    refreshDayOptions(5);
    $('#refDate').value = todayStr();
    refDefaultDate = $('#refDate').value;
    $('#refDate').max = '2050-12-31';
    $('#refDate').min = '1900-01-01';
    syncFormMode();
    syncSettingsUI();
    applyDefaultsToForm();
    renderHomeCharacter();
    renderNewYearBanner();
    bindPrintDetails();
    currentRoast = settings.roastIntensity;
    bindEvents();
    bindAdvancedFields();
    bindFloatNav();
    bindTodayView();
    bindNewYearView();
    bindBlindView();
    bindCompatView();
    bindTaekilView();
    bindTopicsView();
    bindRecordsView();
    renderZodiacHome();
    renderSpeakers();
    var inviteOpened = loadInviteFromHash();
    var h = (global.location.hash || '#home').replace('#', '');
    if (inviteOpened) setView('compat', { noScroll: true });
    else if (['home', 'form', 'settings', 'today', 'newyear', 'blind', 'compat', 'records', 'taekil', 'topics'].indexOf(h) >= 0) setView(h, { noScroll: true });
    else setView('home', { noScroll: true });
  }

  /* 인쇄(PDF)할 때는 접힌 근거까지 모두 펼쳐서 출력하고, 끝나면 다시 접는다. */
  function bindPrintDetails() {
    if (!global.addEventListener) return;
    global.addEventListener('beforeprint', function () {
      $$('details').forEach(function (d) {
        if (!d.open) { d.open = true; d.setAttribute('data-print-open', '1'); }
      });
    });
    global.addEventListener('afterprint', function () {
      $$('details[data-print-open]').forEach(function (d) {
        d.open = false;
        d.removeAttribute('data-print-open');
      });
    });
    /* v3.17: 앱을 켜 둔 채 날짜가 바뀐 뒤 돌아오면 오늘 기준을 새 날짜로 맞춘다 */
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'hidden') return;
      refreshTodayForNewDay();
    });
    global.addEventListener('pageshow', function () { refreshTodayForNewDay(); });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  global.NOAH.App = {
    setView: setView,
    openAllDetails: function () {
      $$('details').forEach(function (d) { d.open = true; });
    },
    renderResult: renderResult,
    renderRecords: renderRecords,
    openRecord: openRecord,
    openTodayForRecord: openTodayForRecord,
    openNewYearForRecord: openNewYearForRecord,
    saveCurrentResult: saveCurrentResult,
    storage: ST,
    exporter: EX,
    getLastResult: function () { return lastResult; },
    getAnalysis: function () { return lastAnalysis; },
    getInterpretation: function () { return lastInterp; },
    getCompat: function () { return lastCompat; },
    getPersona: function () { return lastPersona; },
    getSettings: function () { return settings; },
    setRoast: function (v) { paintRoast(v); return currentRoast; },
    setTone: function (v) { applyTone(v); return currentTone; },
    activatePanel: activatePanel,
    activateCategory: activateCategory,
    getChapters: function () { return buildChapters(lastInterp); },
    getAllChapters: function () { return buildChapters(lastInterp, { includeHidden: true }); },
    renderToc: function () { renderTocAndHeads(lastInterp); }
  };
})(typeof window !== 'undefined' ? window : globalThis);
