/* NOAH SAJU — 선택적 AI 연결 (PHASE 3)
 * ------------------------------------------------------------------
 * 기본 동작은 100% 규칙 기반 엔진(NOAH.SajuInterpretation)이다. 이 파일은
 *  ① 분석 프롬프트 자동 생성 + 원클릭 복사
 *  ② 사용자가 직접 넣은 API 키로 외부 AI 호출 (선택)
 *  ③ 외부 AI가 만든 결과 붙여넣기
 * 만 담당한다. 키가 없으면 외부 호출을 하지 않는다.
 *
 * 키는 이 브라우저의 localStorage에만 저장되고, 이 앱의 서버(없음)로 보내지 않는다.
 * 다만 사용자가 AI 연결을 켜고 요청하면, 사주 원국과 해석 요약이 선택한
 * 제공자(OpenAI / Google)로 전송된다. 이 사실을 화면에 명시한다.
 */
(function (global) {
  'use strict';

  var STORE_KEY = 'noah.saju.ai.v1';
  var VERSION = '1.0.0';

  var PROVIDERS = {
    openai: {
      id: 'openai', name: 'OpenAI', defaultModel: 'gpt-4o-mini',
      keyHint: 'sk-...', keyUrl: 'https://platform.openai.com/api-keys',
      note: '요청 1회당 제공자 요금이 발생할 수 있습니다(사용자 키).'
    },
    gemini: {
      id: 'gemini', name: 'Google Gemini', defaultModel: 'gemini-2.0-flash',
      keyHint: 'AIza...', keyUrl: 'https://aistudio.google.com/apikey',
      note: '무료 한도가 있으나 한도·정책은 제공자가 바꿀 수 있습니다.'
    }
  };

  function findProvider(id) { return PROVIDERS[id] || PROVIDERS.openai; }

  function emptyConfig() { return { provider: 'openai', model: PROVIDERS.openai.defaultModel, key: '' }; }

  function loadConfig() {
    var cfg = emptyConfig();
    try {
      var raw = global.localStorage.getItem(STORE_KEY);
      if (raw) {
        var o = JSON.parse(raw);
        if (o && typeof o === 'object') {
          if (PROVIDERS[o.provider]) cfg.provider = o.provider;
          if (typeof o.model === 'string' && o.model) cfg.model = o.model;
          if (typeof o.key === 'string') cfg.key = o.key;
        }
      }
    } catch (e) { /* 저장소를 못 쓰면 기본값 */ }
    return cfg;
  }

  function saveConfig(cfg) {
    try {
      global.localStorage.setItem(STORE_KEY, JSON.stringify({
        provider: cfg.provider, model: cfg.model, key: cfg.key || ''
      }));
      return true;
    } catch (e) { return false; }
  }

  function clearConfig() {
    try { global.localStorage.removeItem(STORE_KEY); return true; } catch (e) { return false; }
  }

  function hasKey(cfg) { return !!(cfg && typeof cfg.key === 'string' && cfg.key.trim().length >= 10); }

  function maskKey(key) {
    if (!key) return '';
    var k = String(key);
    if (k.length <= 8) return '••••';
    return k.slice(0, 3) + '••••••' + k.slice(-4);
  }

  /* ---------- 프롬프트 ---------- */
  function pillarLine(result) {
    var names = [['년', 'year'], ['월', 'month'], ['일', 'day'], ['시', 'hour']];
    return names.map(function (n) {
      var p = result.pillars[n[1]];
      return p ? (n[0] + '주 ' + p.hanja + '(' + p.ko + ')') : (n[0] + '주 미상');
    }).join(' · ');
  }

  function buildPrompt(result, analysis, interp, opts) {
    var o = opts || {};
    var a = analysis;
    var f = interp.facts;
    var lines = [];

    lines.push('당신은 한국어로 답하는 명리학 해설가입니다. 아래 "확정된 원국"은 계산 엔진이 산출한 값이며,');
    lines.push('당신은 이 값을 바꾸거나 새로 만들 수 없습니다. 원국에 없는 글자를 만들어내면 안 됩니다.');
    lines.push('');
    lines.push('[확정된 사주 원국 — 계산 엔진 산출값]');
    lines.push('- 사주팔자: ' + pillarLine(result));
    lines.push('- 일간: ' + result.dayMaster.stemHanja + ' ' + result.dayMaster.stemKo + ' (' + result.dayMaster.element + ' · ' + result.dayMaster.yinYang + ')');
    lines.push('- 월령: ' + a.season.branchKo + '월 · ' + a.season.label + ' (' + a.season.temp + '/' + a.season.hum + ')');
    lines.push('- 신강·신약: ' + a.strength.traditional.label + ' (정통 ' + a.strength.traditional.score + '/100) / 현대 세력 ' + a.strength.modern.ratio + '% → ' + a.strength.modern.label);
    lines.push('- 격국: ' + a.gyeokguk.name + ' — ' + a.gyeokguk.basis);
    lines.push('- 오행 세력: ' + a.elementPower.map(function (e) { return e.element + ' ' + e.ratio + '%'; }).join(' · '));
    lines.push('- 십성 세력: 비겁 ' + f.groups['비겁'] + '% · 인성 ' + f.groups['인성'] + '% · 식상 ' + f.groups['식상'] + '% · 재성 ' + f.groups['재성'] + '% · 관성 ' + f.groups['관성'] + '%');
    lines.push('- 억부용신 후보: ' + a.yongsin.eokbu.element + ' (' + a.yongsin.eokbu.tenGod + ', 근거 ' + a.yongsin.eokbu.strength + ')');
    lines.push('- 조후용신 후보: ' + a.yongsin.johu.element + ' (근거 ' + a.yongsin.johu.strength + ')');
    if (a.yongsin.tonggwan.element) lines.push('- 통관용신 후보: ' + a.yongsin.tonggwan.element);
    lines.push('- 관계(합·충·형·파·해): ' + (a.relations.all.length
      ? a.relations.all.map(function (h) { return h.type + ' ' + h.posText; }).join(' · ')
      : '탐지된 관계 없음'));
    lines.push('- 출생시간: ' + (result.pillars.hour ? '있음' : '모름(삼주로만 해석)'));
    if (result.input.name) lines.push('- 이름/별명: ' + result.input.name + ' (호칭에만 사용)');
    lines.push('');
    lines.push('[해석 요구사항]');
    lines.push('1. 다음 6개 카테고리를 모두 다룹니다: 기본 성향 / 장점과 약점 / 연애·결혼 / 인간관계 / 재물·경제 / 직업·사업.');
    lines.push('2. 각 카테고리의 모든 항목을 아래 6단 구조로 씁니다.');
    lines.push('   ① 명리학적 근거(원국의 어떤 글자·십성·관계 때문인지) ② 전통적 해석 ③ 현대적 행동 가설 ④ 반대 가능성 ⑤ 근거 강도(높음·보통·낮음) ⑥ 현실적인 대응');
    lines.push('3. 특정 사건(결혼·이혼·질병·사망·재산 증식·합격·당첨 등)을 확정적으로 예언하지 않습니다.');
    lines.push('4. 객관적 근거가 없는 운세 점수·성공 확률·백분율을 만들지 않습니다. 숫자는 위에 주어진 세력 %만 인용합니다.');
    lines.push('5. 사주명리학이 과학적으로 검증된 진단·예측 수단이 아님을 서두 또는 결론에 한 번 밝힙니다.');
    lines.push('6. 근거 강도는 명리학 체계 내부의 해석 일관성을 뜻하며 과학적 정확도가 아님을 밝힙니다.');
    lines.push('7. 없는 단점을 지어내거나 사람을 공격하지 않습니다.');
    lines.push('');
    lines.push('[HARD ROAST 모드]');
    lines.push('- 강도: ' + (o.intensity != null ? o.intensity : 5) + '/10 (' + (interp.tone.label) + ')');
    lines.push('- 같은 사실을 유지한 채 어조만 바꿉니다. 강도를 올린다고 새로운 단점을 추가하지 않습니다.');
    lines.push('- 포함: 가장 골치 아픈 구조 5가지, 자기파괴적 습관, 반복되는 실패 패턴, 장점이 단점으로 변하는 과정, 고집과 판단 오류, 인간관계 문제, 현실적 개선 전략, 최종 한 문장.');
    lines.push('');
    lines.push('[출력 형식]');
    lines.push('- 한국어 평문. 마크다운 표는 쓰지 않습니다.');
    lines.push('- 카테고리 제목 → 항목명 → ①~⑥ 순서로 읽기 쉽게 구분해 주세요.');
    lines.push('- 서론에서 원국을 다시 계산하지 말고, 위 값을 그대로 인용하세요.');
    lines.push('');
    lines.push('[금지]');
    lines.push('- 원국에 없는 글자·관계를 만들어내는 것.');
    lines.push('- 사건의 시기·확률을 단정하는 것.');
    lines.push('- 의료·법률·투자 자문으로 읽힐 수 있는 단정.');
    return lines.join('\n');
  }

  /* ---------- 외부 호출 ---------- */
  function endpointOf(cfg) {
    var p = findProvider(cfg.provider);
    if (p.id === 'gemini') {
      return 'https://generativelanguage.googleapis.com/v1beta/models/' +
        encodeURIComponent(cfg.model || p.defaultModel) + ':generateContent';
    }
    return 'https://api.openai.com/v1/chat/completions';
  }

  function errorOf(code, message) {
    var e = new Error(message || code);
    e.code = code;
    return e;
  }

  function request(cfg, prompt, options) {
    var opts = options || {};
    if (!hasKey(cfg)) return Promise.reject(errorOf('NO_KEY', 'API 키가 입력되지 않았습니다.'));
    var provider = findProvider(cfg.provider);
    var model = cfg.model || provider.defaultModel;
    var url = endpointOf({ provider: provider.id, model: model });
    var headers = { 'Content-Type': 'application/json' };
    var body;

    if (provider.id === 'gemini') {
      headers['x-goog-api-key'] = cfg.key.trim();
      body = {
        systemInstruction: { parts: [{ text: '당신은 한국어 명리학 해설가입니다. 주어진 원국 값을 바꾸지 않습니다.' }] },
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.7, maxOutputTokens: 4096 }
      };
    } else {
      headers.Authorization = 'Bearer ' + cfg.key.trim();
      body = {
        model: model,
        temperature: 0.7,
        messages: [
          { role: 'system', content: '당신은 한국어 명리학 해설가입니다. 주어진 원국 값을 바꾸지 않습니다.' },
          { role: 'user', content: prompt }
        ]
      };
    }

    var fetchFn = opts.fetch || global.fetch;
    if (typeof fetchFn !== 'function') return Promise.reject(errorOf('NO_FETCH', '이 브라우저에서는 외부 연결을 사용할 수 없습니다.'));

    var ctrl = null, timer = null;
    var init = { method: 'POST', headers: headers, body: JSON.stringify(body) };
    try {
      if (typeof global.AbortController === 'function') {
        ctrl = new global.AbortController();
        init.signal = ctrl.signal;
        timer = global.setTimeout(function () { ctrl.abort(); }, opts.timeout || 45000);
      }
    } catch (e) { ctrl = null; }

    function done() { if (timer) { try { global.clearTimeout(timer); } catch (e) { } } }

    return fetchFn(url, init).then(function (res) {
      done();
      if (!res.ok) {
        return res.text().then(function (t) {
          var msg = 'HTTP ' + res.status;
          try {
            var j = JSON.parse(t);
            if (j && j.error && j.error.message) msg += ' — ' + j.error.message;
          } catch (e) { }
          throw errorOf('HTTP_' + res.status, msg);
        }, function () { throw errorOf('HTTP_' + res.status, 'HTTP ' + res.status); });
      }
      return res.json();
    }).then(function (data) {
      var text = null;
      if (provider.id === 'gemini') {
        var c = data && data.candidates && data.candidates[0];
        if (c && c.content && c.content.parts) {
          text = c.content.parts.map(function (p) { return p.text || ''; }).join('').trim();
        }
      } else {
        text = data && data.choices && data.choices[0] && data.choices[0].message
          ? String(data.choices[0].message.content || '').trim() : null;
      }
      if (!text) throw errorOf('EMPTY', '응답이 비어 있습니다.');
      return { ok: true, text: text, provider: provider.id, model: model };
    }).catch(function (err) {
      done();
      if (err && err.code) throw err;
      if (err && err.name === 'AbortError') throw errorOf('TIMEOUT', '요청 시간이 초과되었습니다.');
      throw errorOf('NETWORK', (err && err.message) || '네트워크 연결에 실패했습니다.');
    });
  }

  /* 규칙 기반 폴백 안내 — 외부 연결이 실패해도 앱은 그대로 쓸 수 있다. */
  function fallbackNote(err) {
    var code = err && err.code ? err.code : 'UNKNOWN';
    var base = '외부 AI 연결을 사용하지 못했습니다. 아래에 규칙 기반 해석을 그대로 표시합니다.';
    var extra = {
      NO_KEY: '설정에서 API 키를 입력하지 않았습니다. 키 없이도 모든 해석 기능이 동작합니다.',
      NETWORK: '네트워크 또는 브라우저 정책(file:// 실행 시 CORS)으로 요청이 막혔습니다.',
      TIMEOUT: '응답 시간이 초과되었습니다. 잠시 후 다시 시도하거나 프롬프트를 복사해 직접 사용해 보세요.',
      EMPTY: '응답이 비어 있었습니다. 모델 이름을 확인해 보세요.',
      NO_FETCH: '이 브라우저에서는 외부 연결을 지원하지 않습니다.'
    }[code] || '';
    return base + (extra ? ' ' + extra : '') + ' (오류 코드: ' + code + ')';
  }

  global.NOAH = global.NOAH || {};
  global.NOAH.SajuAI = {
    VERSION: VERSION,
    PROVIDERS: PROVIDERS,
    STORE_KEY: STORE_KEY,
    findProvider: findProvider,
    loadConfig: loadConfig,
    saveConfig: saveConfig,
    clearConfig: clearConfig,
    hasKey: hasKey,
    maskKey: maskKey,
    buildPrompt: buildPrompt,
    request: request,
    fallbackNote: fallbackNote
  };
})(typeof window !== 'undefined' ? window : globalThis);
