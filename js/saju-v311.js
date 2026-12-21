/* NOAH SAJU — v3.11 「백업 미리보기 · 마지막 백업 시각」
 * ------------------------------------------------------------------
 *   NOAH.SajuV311
 *     VERSION 3.11.0
 *     META_KEY                  'noah.saju.backup.meta.v1' (기록·설정과 분리된 별도 메타 키)
 *     stamp(date)               'YYYY-MM-DD HH:MM' (이 기기의 현지 시각)
 *     getLastBackup()           마지막 백업 시각 문자열 (없으면 '')
 *     markBackup(date)          마지막 백업 시각 저장 → 'YYYY-MM-DD HH:MM'
 *     display(s)                'YYYY.MM.DD HH:MM' 표시용
 *     metaText()                '마지막 백업 · 2026.12.21 09:30' | '아직 백업 전'
 *     refreshMeta(prefix)       #prefixBackupMeta 표시 갱신
 *     summarize(validation)     미리보기 요약 (기록·복원 가능/불가·메모·백업 시각·버전·파일 크기)
 *     openSheet(opts)           미리보기 확인 시트 열기
 *       opts = { prefix, validation, text, currentCount, onMerge, onReplace, onCancel }
 *     closeSheet() / isSheetOpen() / getSummary()
 *
 *  · 백업 JSON 형식(saju-storage.js exportBackup)은 하나도 바꾸지 않는다.
 *    미리보기는 이미 검증된(NOAH.SajuStorage.validateBackup) 파일 내용을 읽어서 요약만 보여 준다.
 *  · 실제 복원(덮어쓰기·합치기)은 기존 NOAH.SajuStorage.importBackup(text, mode)을 그대로 부른다.
 *  · 마지막 백업 시각은 기록·화면 설정과 다른 localStorage 키에 작은 문자열 하나만 둔다.
 *  · 계산 엔진·명리 규칙·점수는 건드리지 않는다.
 */
(function (global) {
  'use strict';

  var NH = global.NOAH || (global.NOAH = {});
  var VERSION = '3.11.0';
  var META_KEY = 'noah.saju.backup.meta.v1';
  var SHEET_ID = 'v311ImportSheet';

  var sheet = null;
  var current = null;   /* { prefix, summary, onMerge, onReplace, onCancel } */
  var keyHandlerBound = false;

  function $(id, root) {
    if (typeof document === 'undefined') return null;
    if (root && root.getAttribute && root.tagName) {
      return root.querySelector ? root.querySelector('#' + id) : null;
    }
    return document.getElementById(id);
  }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function store() {
    try { return global.localStorage; } catch (e) { return null; }
  }

  /* ---------- 1. 마지막 백업 시각 (별도 메타 키) ---------- */
  function stamp(date) {
    var d = date instanceof Date ? date : new Date();
    if (isNaN(d.getTime())) d = new Date();
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()) +
      ' ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes());
  }

  function readMeta() {
    var ls = store();
    if (!ls) return {};
    try {
      var raw = ls.getItem(META_KEY);
      if (!raw) return {};
      var o = JSON.parse(raw);
      return (o && typeof o === 'object' && !Array.isArray(o)) ? o : {};
    } catch (e) { return {}; }
  }

  function normalizeStamp(s) {
    var m = String(s || '').match(/^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2})$/);
    return m ? s : '';
  }

  function getLastBackup() {
    return normalizeStamp(readMeta().lastBackupAt);
  }

  function markBackup(date) {
    var s = stamp(date);
    var ls = store();
    if (ls) {
      try { ls.setItem(META_KEY, JSON.stringify({ lastBackupAt: s })); } catch (e) { }
    }
    return s;
  }

  function display(s) {
    var m = String(s || '').match(/^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2})$/);
    if (!m) return '';
    return m[1] + '.' + m[2] + '.' + m[3] + ' ' + m[4] + ':' + m[5];
  }

  function metaText() {
    var d = display(getLastBackup());
    return d ? ('마지막 백업 · ' + d) : '아직 백업 전';
  }

  function refreshMeta(prefix) {
    var el = $(String(prefix || '') + 'BackupMeta');
    if (!el) return false;
    var has = !!getLastBackup();
    el.textContent = metaText();
    el.setAttribute('data-has', has ? '1' : '0');
    return true;
  }

  /* ---------- 2. 미리보기 요약 ---------- */
  function isoDisplay(iso) {
    if (!iso) return '';
    var d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    return d.getFullYear() + '.' + pad2(d.getMonth() + 1) + '.' + pad2(d.getDate()) +
      ' ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes());
  }

  function fileSizeText(text) {
    var bytes = 0;
    try {
      if (typeof global.Blob !== 'undefined' && typeof global.TextEncoder !== 'undefined') {
        bytes = new global.Blob([String(text || '')]).size;
      } else {
        bytes = String(text || '').length;
      }
    } catch (e) { bytes = String(text || '').length; }
    if (bytes < 1024) return bytes + 'B';
    return (Math.round(bytes / 102.4) / 10) + 'KB';
  }

  function summarize(validation) {
    var data = validation && validation.data ? validation.data : (validation || {});
    var recs = Array.isArray(data.records) ? data.records : [];
    var memos = 0;
    recs.forEach(function (r) {
      if (r && typeof r.memo === 'string' && r.memo.trim()) memos++;
    });
    var total = recs.length;
    var valid = (typeof data.__valid === 'number') ? data.__valid : total;
    var invalid = (typeof data.__invalid === 'number') ? data.__invalid : Math.max(0, total - valid);
    return {
      total: total,
      valid: valid,
      invalid: invalid,
      memos: memos,
      exportedAt: data.exportedAt || '',
      exportedAtText: isoDisplay(data.exportedAt),
      version: data.version == null ? '' : String(data.version),
      schema: data.schema || '',
      app: data.app || ''
    };
  }

  function versionText(sum) {
    var v = sum.version ? ('v' + sum.version) : '버전 표시 없음';
    return 'NOAH SAJU 백업 ' + v + (sum.schema ? ' (' + sum.schema + ')' : '');
  }

  /* ---------- 3. 미리보기 확인 시트 ---------- */
  function ensureSheet() {
    if (sheet && sheet.parentNode) return sheet;
    if (typeof document === 'undefined') return null;
    var d = document.createElement('div');
    d.className = 'v32-sheet v311-import-sheet';
    d.id = SHEET_ID;
    d.hidden = true;
    d.innerHTML = '<div class="v32-sheet-bg" data-close="1"></div>' +
      '<div class="v32-sheet-panel" role="dialog" aria-modal="true" aria-labelledby="v311ImportTitle">' +
      '<div class="v32-sheet-grip" aria-hidden="true"></div>' +
      '<div class="v32-sheet-head"><h2 id="v311ImportTitle">백업 파일 확인</h2>' +
      '<button type="button" class="v32-sheet-close" id="v311ImportClose" aria-label="닫기">✕</button></div>' +
      '<div id="v311ImportBody"></div>' +
      '</div>';
    document.body.appendChild(d);
    sheet = d;
    $('v311ImportClose', d).addEventListener('click', cancelSheet);
    var bg = d.querySelector('.v32-sheet-bg');
    if (bg) bg.addEventListener('click', cancelSheet);
    if (!keyHandlerBound) {
      keyHandlerBound = true;
      document.addEventListener('keydown', function (ev) {
        if (ev && ev.key === 'Escape' && sheet && !sheet.hidden) {
          ev.preventDefault();
          cancelSheet();
        }
      }, false);
    }
    return d;
  }

  function bodyHTML(prefix, sum, currentCount, text) {
    var p = esc(prefix);
    var recordLine = '<b>' + sum.total + '건</b>';
    if (sum.invalid > 0) {
      recordLine += ' — 복원 가능 ' + sum.valid + '건 · 복원 불가 ' + sum.invalid + '건';
    }
    var timeLine = sum.exportedAtText ? esc(sum.exportedAtText) : '시각 정보 없음';
    return '<p class="v311-import-lead"><b>백업 파일 확인 완료</b> — 아직 덮어쓰지 않았습니다. 아래 내용을 보고 복원 방법을 골라 주세요.</p>' +
      '<dl class="v311-import-summary" aria-label="백업 파일 요약">' +
      '<div class="v311-import-row"><dt>기록</dt><dd id="v311SumRecords">' + recordLine + '</dd></div>' +
      '<div class="v311-import-row"><dt>메모</dt><dd id="v311SumMemos">' + sum.memos + '건</dd></div>' +
      '<div class="v311-import-row"><dt>백업 시각</dt><dd id="v311SumTime">' + timeLine + '</dd></div>' +
      '<div class="v311-import-row"><dt>백업 버전</dt><dd id="v311SumVersion">' + esc(versionText(sum)) + '</dd></div>' +
      '<div class="v311-import-row"><dt>파일 크기</dt><dd id="v311SumSize">' + esc(fileSizeText(text)) + '</dd></div>' +
      '<div class="v311-import-row"><dt>이 기기 기록</dt><dd id="v311SumCurrent">현재 ' + (currentCount || 0) + '건</dd></div>' +
      '</dl>' +
      '<p class="v311-import-note">합치기는 같은 기록을 갱신하고 새 기록만 더합니다. 덮어쓰기는 이 기기의 기록을 모두 지우고 이 파일의 기록으로 바꿉니다. 되돌릴 수 없으니 필요하면 먼저 백업해 두세요.</p>' +
      '<div class="v311-import-actions">' +
      '<button type="button" class="btn primary" id="' + p + 'Merge">기존 기록에 합치기</button>' +
      '<button type="button" class="btn danger" id="' + p + 'Replace">전부 덮어쓰기</button>' +
      '<button type="button" class="btn ghost" id="' + p + 'Cancel">취소</button>' +
      '</div>';
  }

  function openSheet(opts) {
    opts = opts || {};
    var d = ensureSheet();
    if (!d) return false;
    var prefix = String(opts.prefix || 'rec');
    var sum = summarize(opts.validation);
    var currentCount = typeof opts.currentCount === 'number' ? opts.currentCount : 0;
    var body = $('v311ImportBody', d);
    if (!body) return false;
    body.innerHTML = bodyHTML(prefix, sum, currentCount, opts.text || '');

    current = {
      prefix: prefix,
      summary: sum,
      onMerge: typeof opts.onMerge === 'function' ? opts.onMerge : null,
      onReplace: typeof opts.onReplace === 'function' ? opts.onReplace : null,
      onCancel: typeof opts.onCancel === 'function' ? opts.onCancel : null
    };

    var m = $(prefix + 'Merge', d), r = $(prefix + 'Replace', d), c = $(prefix + 'Cancel', d);
    if (m) m.addEventListener('click', function () { if (current && current.onMerge) current.onMerge(); });
    if (r) r.addEventListener('click', function () { if (current && current.onReplace) current.onReplace(); });
    if (c) c.addEventListener('click', cancelSheet);

    d.hidden = false;
    /* 안전하게 「취소」에 먼저 초점 — Enter로 바로 덮어쓰지 않게 */
    if (c && typeof c.focus === 'function') {
      try { c.focus({ preventScroll: true }); } catch (e) { try { c.focus(); } catch (e2) { } }
    }
    return true;
  }

  function cancelSheet() {
    var cb = current && current.onCancel;
    current = null;
    if (sheet) {
      sheet.hidden = true;
      var body = $('v311ImportBody', sheet);
      if (body) body.innerHTML = '';
    }
    if (typeof cb === 'function') cb();
  }

  function closeSheet() {
    current = null;
    if (sheet) sheet.hidden = true;
    var body = sheet ? $('v311ImportBody', sheet) : null;
    if (body) body.innerHTML = '';
  }

  function isSheetOpen() {
    return !!(sheet && !sheet.hidden);
  }

  function getSummary() {
    return current ? current.summary : null;
  }

  NH.SajuV311 = {
    VERSION: VERSION,
    META_KEY: META_KEY,
    SHEET_ID: SHEET_ID,
    stamp: stamp,
    getLastBackup: getLastBackup,
    markBackup: markBackup,
    display: display,
    metaText: metaText,
    refreshMeta: refreshMeta,
    summarize: summarize,
    openSheet: openSheet,
    closeSheet: closeSheet,
    cancelSheet: cancelSheet,
    isSheetOpen: isSheetOpen,
    getSummary: getSummary
  };
})(typeof window !== 'undefined' ? window : globalThis);
