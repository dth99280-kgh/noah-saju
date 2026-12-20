/* NOAH SAJU — PHASE 6 저장소 모듈 (분석 기록 · 백업 · 복원)
 * ------------------------------------------------------------------
 * 모든 기록은 사용자 기기의 localStorage에만 저장한다. 서버 전송·외부 저장은 없다.
 *
 *   NOAH.SajuStorage
 *     list() / get(id) / add(result, analysis, interp, opts) / update(id, patch)
 *     remove(id) / clear() / search(q) / stats()
 *     compare(a, b)                      두 기록의 원국·오행·신강신약·격국·용신 비교
 *     exportBackup(opts)                 JSON 문자열
 *     validateBackup(text)               형식·필드 검증 (읽기 전용)
 *     importBackup(text, mode)           'merge' | 'replace'
 *
 * 기록 하나의 구조
 *   { id, schema, name, memo, createdAt, updatedAt,
 *     input,      // 재계산용 출생 정보 (MR.compute 입력과 같은 모양)
 *     display,    // 목록·공유 카드용 요약 스냅샷
 *     analysis,   // 오행 세력·신강신약·격국·용신 스냅샷
 *     meta }      // 해설자·HARD ROAST 강도·엔진 버전
 *
 * v3.9 — 기록마다 짧은 메모(최대 80자)를 둘 수 있고, search()는 기록 화면에 보이는
 *        정보(이름·메모·생년월일·시간·성별·출생지·한 줄평·사주 글자·양력/음력 등)를 모두 찾는다.
 *        여러 낱말은 모두 들어 있는 기록만 찾고, 날짜는 구분 기호를 빼고도 비교한다.
 */
(function (global) {
  'use strict';

  var KEY = 'noah.saju.records.v1';
  var SCHEMA = 1;
  var BACKUP_APP = 'NOAH SAJU';
  var BACKUP_SCHEMA = 'noah-saju-backup';
  var BACKUP_VERSION = 1;
  var MAX_RECORDS = 200;
  var MAX_BACKUP_CHARS = 5000000;

  var ELEMENTS = ['목', '화', '토', '금', '수'];
  var POS_ORDER = ['년', '월', '일', '시'];

  /* ---------- 기반 ---------- */
  function store() {
    try { return global.localStorage; } catch (e) { return null; }
  }
  function hasStore() { return !!store(); }

  function isoNow() { return new Date().toISOString(); }

  function uid() {
    var t = Date.now().toString(36);
    var r = Math.random().toString(36).slice(2, 8);
    return 'rec_' + t + '_' + r;
  }

  function pad2(n) { return (n < 10 ? '0' : '') + n; }

  function str(v, max) {
    var s = v == null ? '' : String(v);
    return max ? s.slice(0, max) : s;
  }
  function num(v) {
    var n = parseInt(v, 10);
    return isFinite(n) ? n : null;
  }

  function emptyList() { return []; }

  function sanitizeRecord(raw) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
    var inp = raw.input;
    if (!inp || typeof inp !== 'object') return null;
    var y = num(inp.year), m = num(inp.month), d = num(inp.day);
    if (!y || y < 1900 || y > 2050) return null;
    if (!m || m < 1 || m > 12) return null;
    if (!d || d < 1 || d > 31) return null;

    var rec = {
      id: typeof raw.id === 'string' && raw.id ? raw.id.slice(0, 64) : uid(),
      schema: SCHEMA,
      name: str(raw.name, 40),
      memo: str(raw.memo, 80).trim(),
      createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : isoNow(),
      updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : isoNow(),
      input: {
        name: str(inp.name, 40), gender: inp.gender === 'female' ? 'female' : 'male',
        calendar: inp.calendar === 'lunar' ? 'lunar' : 'solar', leap: !!inp.leap,
        year: y, month: m, day: d,
        hour: inp.unknownTime ? null : num(inp.hour),
        minute: inp.unknownTime ? null : num(inp.minute),
        unknownTime: !!inp.unknownTime,
        regionId: str(inp.regionId || 'KR', 20), cityId: str(inp.cityId || 'seoul', 40),
        manualOffset: inp.manualOffset == null ? null : num(inp.manualOffset),
        manualLon: inp.manualLon == null ? null : Number(inp.manualLon),
        useDst: !!inp.useDst, applyTST: !!inp.applyTST,
        jaSiMode: inp.jaSiMode === 'ya' ? 'ya' : 'jo',
        refDate: (inp.refDate && typeof inp.refDate === 'object')
          ? { year: num(inp.refDate.year) || 2026, month: num(inp.refDate.month) || 1, day: num(inp.refDate.day) || 1 }
          : null
      },
      display: (raw.display && typeof raw.display === 'object') ? raw.display : {},
      analysis: (raw.analysis && typeof raw.analysis === 'object') ? raw.analysis : {},
      meta: (raw.meta && typeof raw.meta === 'object') ? raw.meta : {}
    };
    if (!rec.name) rec.name = rec.input.name || '';
    return rec;
  }

  function read() {
    var s = store();
    if (!s) return { ok: false, records: emptyList(), dropped: 0, error: 'NO_STORAGE' };
    var raw;
    try { raw = s.getItem(KEY); } catch (e) { return { ok: false, records: emptyList(), dropped: 0, error: 'NO_STORAGE' }; }
    if (!raw) return { ok: true, records: emptyList(), dropped: 0 };
    var parsed;
    try { parsed = JSON.parse(raw); } catch (e) {
      return { ok: false, records: emptyList(), dropped: 0, error: 'CORRUPT' };
    }
    var arr = Array.isArray(parsed) ? parsed : (parsed && Array.isArray(parsed.records) ? parsed.records : null);
    if (!arr) return { ok: false, records: emptyList(), dropped: 0, error: 'CORRUPT' };
    var out = [], dropped = 0;
    arr.forEach(function (r) {
      var clean = sanitizeRecord(r);
      if (clean) out.push(clean); else dropped++;
    });
    return { ok: true, records: out, dropped: dropped };
  }

  function write(records) {
    var s = store();
    if (!s) return false;
    try {
      s.setItem(KEY, JSON.stringify({ schema: SCHEMA, records: records }));
      return true;
    } catch (e) { return false; }
  }

  function list() { return read().records; }

  function get(id) {
    var found = list().filter(function (r) { return r.id === id; });
    return found.length ? found[0] : null;
  }

  function signature(input) {
    if (!input) return '';
    return [
      input.gender || 'male', input.calendar || 'solar', input.leap ? 1 : 0,
      input.year, input.month, input.day,
      input.unknownTime ? 'T?' : (num(input.hour) + ':' + num(input.minute)),
      input.regionId || 'KR', input.cityId || 'seoul',
      input.manualOffset == null ? '' : input.manualOffset,
      input.manualLon == null ? '' : input.manualLon,
      input.useDst ? 1 : 0, input.applyTST ? 1 : 0, input.jaSiMode === 'ya' ? 'ya' : 'jo'
    ].join('|');
  }

  /* ---------- 결과 → 기록 스냅샷 ---------- */
  function pillarsOf(result) {
    var map = { 년: result.pillars.year, 월: result.pillars.month, 일: result.pillars.day, 시: result.pillars.hour };
    var out = [];
    POS_ORDER.forEach(function (pos) {
      var p = map[pos];
      if (!p) return;
      out.push({
        pos: pos, hanja: p.hanja, ko: p.ko,
        stemKo: p.stemKo, stemHanja: p.stemHanja, stemElement: p.stemElement,
        branchKo: p.branchKo, branchHanja: p.branchHanja, branchElement: p.branchElement
      });
    });
    return out;
  }

  function analysisSnapshot(analysis) {
    if (!analysis) return {};
    var out = {
      elementPower: (analysis.elementPower || []).map(function (e) {
        return { element: e.element, hanja: e.hanja, count: e.count, ratio: e.ratio, state: e.state };
      }),
      strength: {
        traditional: { label: analysis.strength.traditional.label, score: analysis.strength.traditional.score },
        modern: { label: analysis.strength.modern.label, ratio: Math.round(analysis.strength.modern.ratio * 10) / 10 },
        verdict: analysis.strength.verdict
      },
      gyeokguk: { name: analysis.gyeokguk.name, hanja: analysis.gyeokguk.hanja, basis: analysis.gyeokguk.basis },
      yongsin: {
        eokbu: { element: analysis.yongsin.eokbu.element, tenGod: analysis.yongsin.eokbu.tenGod, strength: analysis.yongsin.eokbu.strength },
        johu: { element: analysis.yongsin.johu.element, strength: analysis.yongsin.johu.strength },
        tonggwan: { element: analysis.yongsin.tonggwan.element, strength: analysis.yongsin.tonggwan.strength }
      }
    };
    return out;
  }

  function displaySnapshot(result, analysis, interp, opts) {
    var solar = result.solar;
    var birth = solar.year + '-' + pad2(solar.month) + '-' + pad2(solar.day);
    var time = result.input.unknownTime ? '모름' : pad2(result.input.hour) + ':' + pad2(result.input.minute);
    var brief = interp && interp.briefing ? interp.briefing.line : '';
    return {
      birth: birth, time: time,
      lunar: result.lunar ? (result.lunar.year + '-' + pad2(result.lunar.month) + '-' + pad2(result.lunar.day) + (result.lunar.leap ? ' (윤달)' : '')) : '',
      gender: result.input.gender, genderKo: result.input.gender === 'female' ? '여성' : '남성',
      calendar: result.input.calendar,
      place: result.timezone ? (result.timezone.countryName + ' ' + result.timezone.cityName) : '',
      dayMaster: {
        hanja: result.dayMaster.stemHanja, ko: result.dayMaster.stemKo,
        element: result.dayMaster.element, yinYang: result.dayMaster.yinYang
      },
      pillars: pillarsOf(result),
      counts: { elements: result.counts.elements, yinYang: result.counts.yinYang, total: result.counts.total },
      briefing: brief,
      persona: opts && opts.persona ? opts.persona : (opts && opts.personaName ? opts.personaName : ''),
      roast: opts && typeof opts.roast === 'number' ? opts.roast : null
    };
  }

  /* 결과·분석·해석으로 저장 레코드를 만든다 (저장은 하지 않음) */
  function makeRecord(result, analysis, interp, opts) {
    opts = opts || {};
    var rec = {
      id: opts.id || uid(),
      schema: SCHEMA,
      name: str((opts.name != null ? opts.name : (result.input.name || '')).trim(), 40),
      memo: str(opts.memo != null ? opts.memo : '', 80).trim(),
      createdAt: opts.createdAt || isoNow(),
      updatedAt: isoNow(),
      input: {
        name: str(result.input.name || '', 40),
        gender: result.input.gender, calendar: result.input.calendar, leap: !!result.input.leap,
        year: result.input.year, month: result.input.month, day: result.input.day,
        hour: result.input.unknownTime ? null : result.input.hour,
        minute: result.input.unknownTime ? null : result.input.minute,
        unknownTime: !!result.input.unknownTime,
        regionId: result.input.regionId, cityId: result.input.cityId,
        manualOffset: result.input.manualOffset == null ? null : result.input.manualOffset,
        manualLon: result.input.manualLon == null ? null : result.input.manualLon,
        useDst: !!result.input.useDst, applyTST: !!result.input.applyTST,
        jaSiMode: result.input.jaSiMode === 'ya' ? 'ya' : 'jo',
        refDate: result.input.refDate || null
      },
      display: displaySnapshot(result, analysis, interp, opts),
      analysis: analysisSnapshot(analysis),
      meta: {
        version: 1,
        persona: (opts.persona || opts.personaName || ''),
        roast: (typeof opts.roast === 'number' ? opts.roast : null),
        engine: 'NOAH PRECISION SAJU v1.0 / STRUCTURE ANALYSIS v2.0',
        briefSource: interp ? 'rule' : 'none'
      }
    };
    if (!rec.name) rec.name = '';
    return sanitizeRecord(rec);
  }

  /* 같은 출생 정보가 이미 있으면 그 기록을 갱신한다 */
  function add(result, analysis, interp, opts) {
    opts = opts || {};
    var records = list();
    var sig = signature(result.input);
    var existing = null;
    records.forEach(function (r) { if (!existing && signature(r.input) === sig) existing = r; });

    var rec;
    if (existing) {
      rec = makeRecord(result, analysis, interp, {
        id: existing.id, createdAt: existing.createdAt,
        name: opts.name != null ? opts.name : (existing.name || result.input.name || ''),
        memo: opts.memo != null ? opts.memo : (existing.memo || ''),
        persona: opts.persona, roast: opts.roast
      });
      records = records.map(function (r) { return r.id === existing.id ? rec : r; });
    } else {
      rec = makeRecord(result, analysis, interp, opts);
      records.unshift(rec);
      if (records.length > MAX_RECORDS) records = records.slice(0, MAX_RECORDS);
    }
    var saved = write(records);
    return { ok: saved, record: rec, replaced: !!existing, count: records.length };
  }

  function update(id, patch) {
    var records = list();
    var target = null;
    records = records.map(function (r) {
      if (r.id !== id) return r;
      target = sanitizeRecord(Object.assign({}, r, patch || {}, { id: r.id, createdAt: r.createdAt, updatedAt: isoNow() }));
      return target || r;
    });
    if (!target) return { ok: false, error: 'NOT_FOUND' };
    return { ok: write(records), record: target };
  }

  function remove(id) {
    var records = list();
    var next = records.filter(function (r) { return r.id !== id; });
    if (next.length === records.length) return { ok: false, error: 'NOT_FOUND', count: records.length };
    return { ok: write(next), count: next.length };
  }

  function clear() {
    var s = store();
    if (!s) return { ok: false };
    try { s.removeItem(KEY); return { ok: true, count: 0 }; } catch (e) { return { ok: false }; }
  }

  function compactText(s) {
    return String(s == null ? '' : s).toLowerCase().replace(/[\s\-./:()]+/g, '');
  }

  /* 기록 화면에 보이는 글자를 모두 모은다 — 이름·메모·생년월일·시간·성별·출생지·
     한 줄평·사주 글자·일간·신강/약·격국·용신. 숨은 값(생년월일 원 숫자 등)은 넣지 않는다. */
  function searchHay(rec) {
    var d = rec.display || {};
    var a = rec.analysis || {};
    var parts = [
      rec.name, rec.memo, rec.input && rec.input.name,
      d.birth, d.lunar, d.place, d.time, d.genderKo, d.briefing,
      d.dayMaster && d.dayMaster.ko, d.dayMaster && d.dayMaster.hanja,
      d.calendar === 'lunar' ? '음력' : '양력'
    ];
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(d.birth || ''));
    if (m) {
      var y = parseInt(m[1], 10), mo = parseInt(m[2], 10), da = parseInt(m[3], 10);
      parts.push(y + '년 ' + mo + '월 ' + da + '일', y + '년생');
    }
    (d.pillars || []).forEach(function (p) {
      if (!p) return;
      parts.push(p.ko, p.hanja, p.stemKo, p.branchKo);
    });
    if (a.strength && a.strength.traditional) parts.push(a.strength.traditional.label);
    if (a.gyeokguk) parts.push(a.gyeokguk.name);
    if (a.yongsin && a.yongsin.eokbu) parts.push(a.yongsin.eokbu.element, a.yongsin.eokbu.tenGod);
    return parts.filter(Boolean).join(' ');
  }

  function search(q) {
    var query = str(q).trim().toLowerCase();
    var records = list().slice().sort(function (a, b) { return (b.updatedAt || '').localeCompare(a.updatedAt || ''); });
    if (!query) return records;
    var tokens = query.split(/\s+/).filter(Boolean);
    return records.filter(function (r) {
      var hay = searchHay(r).toLowerCase();
      var chay = compactText(hay);
      return tokens.every(function (t) {
        if (hay.indexOf(t) >= 0) return true;
        var ct = compactText(t);
        return ct.length >= 2 && chay.indexOf(ct) >= 0;
      });
    });
  }

  function stats() {
    var r = read();
    var names = {};
    r.records.forEach(function (x) { if (x.name) names[x.name] = (names[x.name] || 0) + 1; });
    return { count: r.records.length, dropped: r.dropped, error: r.error || null, names: Object.keys(names).length, max: MAX_RECORDS };
  }

  /* ---------- 비교 ---------- */
  function elementRatioText(a, el) {
    var list = (a.analysis && a.analysis.elementPower) || [];
    for (var i = 0; i < list.length; i++) if (list[i].element === el) return list[i];
    return null;
  }
  function ratioStr(rec, el) {
    var e = elementRatioText(rec, el);
    if (!e) return '—';
    return (Math.round(e.ratio * 10) / 10) + '%';
  }
  function pillarsText(rec) {
    var ps = (rec.display && rec.display.pillars) || [];
    if (!ps.length) return '—';
    return ps.map(function (p) { return p.hanja; }).join(' ');
  }
  function pillarsKoText(rec) {
    var ps = (rec.display && rec.display.pillars) || [];
    if (!ps.length) return '—';
    return ps.map(function (p) { return p.ko; }).join(' ');
  }
  function strengthText(rec) {
    var s = rec.analysis && rec.analysis.strength;
    if (!s || !s.traditional) return '—';
    var t = s.traditional.label + ' (' + s.traditional.score + ')';
    var m = s.modern && s.modern.label ? s.modern.label + ' ' + (Math.round(s.modern.ratio * 10) / 10) + '%' : '';
    return m ? t + ' · 현대 ' + m : t;
  }
  function gyeokText(rec) {
    var g = rec.analysis && rec.analysis.gyeokguk;
    if (!g || !g.name) return '—';
    return g.name + (g.hanja ? ' ' + g.hanja : '');
  }
  function yongText(rec) {
    var y = rec.analysis && rec.analysis.yongsin;
    if (!y || !y.eokbu) return '—';
    var parts = ['억부 ' + (y.eokbu.element || '—') + ' ' + (y.eokbu.tenGod || '')];
    if (y.johu && y.johu.element) parts.push('조후 ' + y.johu.element);
    if (y.tonggwan && y.tonggwan.element) parts.push('통관 ' + y.tonggwan.element);
    return parts.join(' · ');
  }

  function compare(a, b) {
    if (!a || !b) return { ok: false, error: 'NEED_TWO' };
    if (a.id === b.id) return { ok: false, error: 'SAME_RECORD' };
    var rows = [];
    function row(label, va, vb) {
      rows.push({ label: label, a: va == null || va === '' ? '—' : String(va), b: vb == null || vb === '' ? '—' : String(vb), same: String(va) === String(vb) });
    }
    row('이름', a.name || '(이름 없음)', b.name || '(이름 없음)');
    row('생년월일', a.display.birth, b.display.birth);
    row('출생시간', a.display.time, b.display.time);
    row('성별', a.display.genderKo, b.display.genderKo);
    row('사주팔자(한자)', pillarsText(a), pillarsText(b));
    row('사주팔자(한글)', pillarsKoText(a), pillarsKoText(b));
    row('일간', (a.display.dayMaster ? a.display.dayMaster.hanja + ' ' + a.display.dayMaster.ko + ' · ' + a.display.dayMaster.element : ''), (b.display.dayMaster ? b.display.dayMaster.hanja + ' ' + b.display.dayMaster.ko + ' · ' + b.display.dayMaster.element : ''));
    ELEMENTS.forEach(function (el) { row('오행 세력 ' + el, ratioStr(a, el), ratioStr(b, el)); });
    row('신강 · 신약', strengthText(a), strengthText(b));
    row('격국', gyeokText(a), gyeokText(b));
    row('용신 후보', yongText(a), yongText(b));
    row('핵심 한줄평', (a.display && a.display.briefing) || '', (b.display && b.display.briefing) || '');

    var diff = rows.filter(function (r) { return !r.same; }).length;
    return { ok: true, a: a, b: b, rows: rows, same: rows.length - diff, diff: diff, elements: ELEMENTS };
  }

  /* ---------- 백업 / 복원 ---------- */
  function exportBackup(opts) {
    opts = opts || {};
    var records = list();
    var data = {
      app: BACKUP_APP,
      schema: BACKUP_SCHEMA,
      version: BACKUP_VERSION,
      exportedAt: isoNow(),
      count: records.length,
      settings: opts.settings || null,
      records: records
    };
    return JSON.stringify(data, null, 2);
  }

  function validateBackup(text) {
    var errors = [];
    if (typeof text !== 'string' || !text.trim()) return { ok: false, errors: ['백업 파일이 비어 있습니다.'], data: null };
    if (text.length > MAX_BACKUP_CHARS) return { ok: false, errors: ['백업 파일이 너무 큽니다(5MB 초과).'], data: null };
    var data;
    try { data = JSON.parse(text); } catch (e) {
      return { ok: false, errors: ['JSON 형식이 올바르지 않습니다.'], data: null };
    }
    if (!data || typeof data !== 'object' || Array.isArray(data)) {
      return { ok: false, errors: ['백업 데이터는 JSON 객체여야 합니다.'], data: null };
    }
    if (data.schema !== BACKUP_SCHEMA) errors.push('이 앱의 백업 파일이 아닙니다(schema 불일치).');
    if (data.app && data.app !== BACKUP_APP) errors.push('다른 앱의 백업 파일입니다(app 불일치).');
    if (!Array.isArray(data.records)) errors.push('records 배열이 없습니다.');
    if (!errors.length && data.records.length === 0) errors.push('복원할 기록이 없습니다.');
    if (!errors.length) {
      var valid = 0, invalid = 0;
      data.records.forEach(function (r) {
        if (sanitizeRecord(r)) valid++; else invalid++;
      });
      if (!valid) errors.push('복원할 수 있는 기록이 없습니다(필수 항목 누락).');
      data.__valid = valid;
      data.__invalid = invalid;
    }
    return { ok: errors.length === 0, errors: errors, data: errors.length ? null : data };
  }

  /* mode: 'merge' (기존 유지, 같은 id/같은 사주는 갱신) | 'replace' (전부 교체) */
  function importBackup(text, mode) {
    var v = validateBackup(text);
    if (!v.ok) return { ok: false, errors: v.errors, added: 0, updated: 0, skipped: 0, count: list().length };
    var incoming = v.data.records.map(sanitizeRecord).filter(Boolean);
    var current = mode === 'replace' ? [] : list();
    var added = 0, updated = 0, skipped = 0;

    incoming.forEach(function (rec) {
      var byId = -1, bySig = -1;
      current.forEach(function (r, i) {
        if (r.id === rec.id) byId = i;
        if (bySig < 0 && signature(r.input) === signature(rec.input)) bySig = i;
      });
      var idx = byId >= 0 ? byId : bySig;
      if (idx >= 0) {
        rec.createdAt = current[idx].createdAt || rec.createdAt;
        current[idx] = rec;
        updated++;
      } else {
        current.push(rec);
        added++;
      }
    });
    if (current.length > MAX_RECORDS) {
      var dropped = current.length - MAX_RECORDS;
      current = current.slice(dropped); // 오래된 기록부터 정리
      skipped += dropped;
    }
    var ok = write(current);
    return {
      ok: ok, errors: ok ? [] : ['브라우저 저장소에 쓸 수 없습니다(용량 초과 가능).'],
      added: added, updated: updated, skipped: skipped,
      invalid: v.data.__invalid || 0,
      count: current.length
    };
  }

  global.NOAH = global.NOAH || {};
  global.NOAH.SajuStorage = {
    KEY: KEY,
    SCHEMA: SCHEMA,
    BACKUP_SCHEMA: BACKUP_SCHEMA,
    MAX_RECORDS: MAX_RECORDS,
    ELEMENTS: ELEMENTS,
    hasStore: hasStore,
    list: list,
    get: get,
    add: add,
    makeRecord: makeRecord,
    update: update,
    remove: remove,
    clear: clear,
    search: search,
    stats: stats,
    signature: signature,
    compare: compare,
    exportBackup: exportBackup,
    validateBackup: validateBackup,
    importBackup: importBackup,
    _internal: { sanitizeRecord: sanitizeRecord, analysisSnapshot: analysisSnapshot, displaySnapshot: displaySnapshot, pillarsOf: pillarsOf }
  };
})(typeof window !== 'undefined' ? window : globalThis);
