'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { execFileSync } = require('child_process');

const PLUGIN_PATH = path.join(__dirname, 'lampa-splash.js');
const CODE = fs.readFileSync(PLUGIN_PATH, 'utf8');

let passed = 0;
let failed = 0;

function check(name, cond, detail) {
  if (cond) {
    passed++;
    console.log('  [PASS] ' + name + (detail ? ' — ' + detail : ''));
  } else {
    failed++;
    console.log('  [FAIL] ' + name + (detail ? ' — ' + detail : ''));
  }
}

console.log('=== 1. SYNTAX & SIZE ===');
const sizeBytes = Buffer.byteLength(CODE, 'utf8');
check('File size < 145 KB', sizeBytes < 145 * 1024, `${sizeBytes} B (${(sizeBytes / 1024).toFixed(1)} KB)`);
try {
  execFileSync(process.execPath, ['--check', PLUGIN_PATH], { stdio: 'pipe' });
  check('node --check', true);
} catch (e) {
  check('node --check', false, e.message);
}

console.log('\n=== 2. STATIC ES5 & LEGACY-CSS LINT ===');
const forbidden = [
  ['ES6 let', /\blet\s+[A-Za-z_$]/],
  ['ES6 const', /\bconst\s+[A-Za-z_$]/],
  ['Arrow function =>', /=>/],
  ['Template literal backtick', /`/],
  ['Optional chaining ?.', /\?\./],
  ['Nullish coalescing ??', /\?\?/],
  ['CSS inset:', /inset\s*:/],
  ['CSS min()', /:\s*min\(/],
  ['CSS max()', /:\s*max\(/],
  ['CSS clamp()', /clamp\(/],
  ['CSS backdrop-filter', /backdrop-filter/],
  ['CSS custom properties var(--', /var\(--/],
  ['Google Fonts external URL', /fonts\.googleapis/],
];
for (const [label, re] of forbidden) {
  // Strip JS comments only for ES6 checks
  const target = label.startsWith('ES6') || label.includes('Arrow') || label.includes('backtick') || label.includes('chaining') || label.includes('Nullish')
    ? CODE.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1')
    : CODE;
  check('No ' + label, !re.test(target));
}

// ---------------- MOCK ENV BUILDER ----------------
function createEnv(opts) {
  const timers = new Map();
  const intervals = new Map();
  const rafs = new Map();
  const byId = {};
  const docListeners = {};
  const winListeners = {};
  const storage = Object.assign({}, opts.storage || {});
  const appListeners = [];
  const components = [];
  const params = [];
  const errors = [];
  let nextId = 1;
  let nowMs = 1000;
  let obsDisconnected = 0;

  function makeEl(tag, id, cls) {
    const kids = [];
    const elListeners = {};
    const el = {
      tagName: (tag || 'DIV').toUpperCase(),
      id: id || '',
      className: cls || '',
      nodeType: 1,
      style: {},
      textContent: '',
      _innerHTML: '',
      parentNode: null,
      width: 1280,
      height: 720,
      children: kids,
      childNodes: kids,
      get innerHTML() { return el._innerHTML; },
      set innerHTML(html) {
        el._innerHTML = String(html || '');
        kids.length = 0;
        // Minimal parser for id="..." so getElementById finds splash nodes
        const idMatches = el._innerHTML.match(/id="([^"]+)"/g) || [];
        const rootMatch = el._innerHTML.match(/^<([a-z]+)\s+[^>]*id="([^"]+)"/i);
        if (rootMatch) {
          const rootEl = makeEl(rootMatch[1], rootMatch[2], '');
          rootEl.parentNode = el;
          kids.push(rootEl);
          byId[rootMatch[2]] = rootEl;
        }
        for (const m of idMatches) {
          const mid = m.slice(4, -1);
          if (!byId[mid]) {
            const sub = makeEl(mid.endsWith('_cv') ? 'canvas' : 'div', mid, '');
            byId[mid] = sub;
          }
        }
      },
      get firstElementChild() { return kids[0] || null; },
      get firstChild() { return kids[0] || null; },
      appendChild(c) {
        if (!c) return c;
        c.parentNode = el;
        kids.push(c);
        if (c.id) byId[c.id] = c;
        return c;
      },
      removeChild(c) {
        const i = kids.indexOf(c);
        if (i >= 0) kids.splice(i, 1);
        if (c) {
          c.parentNode = null;
          if (c.id && byId[c.id] === c) delete byId[c.id];
        }
        return c;
      },
      addEventListener(ev, fn) { (elListeners[ev] = elListeners[ev] || []).push(fn); },
      removeEventListener(ev, fn) { if (elListeners[ev]) elListeners[ev] = elListeners[ev].filter(f => f !== fn); },
      _emit(ev, p) { (elListeners[ev] || []).slice().forEach(f => f(p || {})); },
      getContext(type) {
        if (opts.noCanvas2D || type !== '2d') return null;
        return {
          save() {}, restore() {}, clearRect() {}, fillRect() {}, strokeRect() {},
          beginPath() {}, closePath() {}, moveTo() {}, lineTo() {}, arc() {},
          fill() {}, stroke() {}, fillText() {}, setTransform() {}, rotate() {}, translate() {},
          fillStyle: '', strokeStyle: '', lineWidth: 1, font: ''
        };
      }
    };
    return el;
  }

  const head = opts.nullHead ? null : makeEl('head');
  const body = makeEl('body');
  const welcome = makeEl('div', '', 'welcome');
  if (opts.hasWelcome !== false) body.appendChild(welcome);

  const doc = {
    readyState: opts.readyState || 'loading',
    hidden: false,
    head,
    body,
    documentElement: makeEl('html'),
    createElement(tag) { return makeEl(tag); },
    createTextNode(t) { return { nodeType: 3, textContent: t }; },
    getElementById(id) { return byId[id] || null; },
    getElementsByTagName(tag) { return tag === 'head' && head ? [head] : []; },
    querySelector(sel) {
      if (sel === '.welcome') return body.children.includes(welcome) ? welcome : null;
      return null;
    },
    addEventListener(ev, fn) { (docListeners[ev] = docListeners[ev] || []).push(fn); },
    removeEventListener(ev, fn) { if (docListeners[ev]) docListeners[ev] = docListeners[ev].filter(f => f !== fn); },
    _emit(ev, p) { (docListeners[ev] || []).slice().forEach(f => f(p || {})); },
  };

  let fadeOutOriginalCalls = 0;
  const jq = function (sel) {
    return {
      hasClass(c) { return sel === '.welcome' && c === 'welcome'; },
      fadeOut() { return jq.fn.fadeOut.apply(this, arguments); }
    };
  };
  jq.fn = { fadeOut() { fadeOutOriginalCalls++; return this; } };
  const initialFadeOut = jq.fn.fadeOut;

  const lp = { stepCalls: [], destroyCalls: 0 };
  let storageSetCalls = 0;
  let keypadEnabled = 0;
  let screensaverEnabled = 0;
  function buildLampa() {
    const obj = {
      Storage: {
        get(k, d) { return Object.prototype.hasOwnProperty.call(storage, k) ? storage[k] : d; },
        set(k, v) { storageSetCalls++; storage[k] = v; },
      },
      Listener: {
        follow(n, fn) { if (n === 'app') appListeners.push(fn); },
        send(n, p) { if (n === 'app') appListeners.slice().forEach(f => f(p)); },
      },
      Keypad: { enable() { keypadEnabled++; } },
      Screensaver: { enable() { screensaverEnabled++; } },
      LoadingProgress: {
        step(p) { lp.stepCalls.push(p); },
        destroy() { lp.destroyCalls++; },
      },
    };
    if (opts.settingsMode !== 'none') {
      if (opts.settingsMode === 'partial') {
        obj.SettingsApi = { addParam(p) { params.push(p); } };
      } else {
        obj.SettingsApi = {
          addComponent(c) {
            if (opts.throwDup && components.some(x => x.component === c.component)) {
              throw new Error('Duplicate component ' + c.component);
            }
            components.push(c);
          },
          addParam(p) { params.push(p); },
        };
      }
    }
    return obj;
  }

  const localStorage = opts.throwStorage ? {
    getItem() { throw new Error('SecurityError'); },
    setItem() { throw new Error('SecurityError'); },
    removeItem() { throw new Error('SecurityError'); },
  } : {
    getItem(k) { return Object.prototype.hasOwnProperty.call(storage, k) ? storage[k] : null; },
    setItem(k, v) { storage[k] = String(v); },
    removeItem(k) { delete storage[k]; },
  };

  const win = {
    document: doc,
    localStorage,
    navigator: {
      userAgent: opts.ua || 'Mozilla/5.0 (Windows NT 10.0) Chrome/124.0',
      hardwareConcurrency: opts.cores || 8,
      deviceMemory: opts.mem || 8,
    },
    location: { search: opts.search || '' },
    innerWidth: 1280,
    innerHeight: 720,
    devicePixelRatio: opts.dpr || 2,
    show_app: opts.showApp,
    appready: opts.appReady,
    console: { log() {}, warn() {}, error(...a) { errors.push(a.join(' ')); } },
    setTimeout(fn, ms) { const id = nextId++; timers.set(id, { fn, ms }); return id; },
    clearTimeout(id) { timers.delete(id); },
    setInterval(fn, ms) { const id = nextId++; intervals.set(id, { fn, ms }); return id; },
    clearInterval(id) { intervals.delete(id); },
    addEventListener(ev, fn) { (winListeners[ev] = winListeners[ev] || []).push(fn); },
    removeEventListener(ev, fn) { if (winListeners[ev]) winListeners[ev] = winListeners[ev].filter(f => f !== fn); },
    Math, Date, Object, Array, String, Number, Boolean, RegExp, JSON, Error, parseInt, parseFloat, isNaN, isFinite,
  };
  win.window = win;
  if (!opts.noRAF) {
    win.requestAnimationFrame = (fn) => { const id = nextId++; rafs.set(id, fn); return id; };
    win.cancelAnimationFrame = (id) => { rafs.delete(id); };
  }
  if (!opts.noPerfNow) {
    win.performance = { now() { return nowMs; } };
  }
  if (!opts.noMutationObserver) {
    win.MutationObserver = function () {
      this.observe = () => {};
      this.disconnect = () => { obsDisconnected++; };
    };
  }
  if (!opts.noJQuery) {
    win.$ = jq;
    win.jQuery = jq;
  }
  if (opts.lampaImmediate) win.Lampa = buildLampa();

  const ctx = vm.createContext(win);
  function runScript() {
    vm.runInContext(CODE, ctx, { filename: 'lampa-splash.js', timeout: 3000 });
  }
  function flushTimers(msLimit) {
    for (const [id, t] of Array.from(timers.entries())) {
      if (t.ms <= msLimit) {
        timers.delete(id);
        t.fn();
      }
    }
  }
  function runRafTick(delta) {
    nowMs += delta || 16;
    const entries = Array.from(rafs.entries());
    for (const [id, fn] of entries) {
      rafs.delete(id);
      fn(nowMs);
    }
  }
  function injectLampa() {
    win.Lampa = buildLampa();
    for (const [, iv] of Array.from(intervals.entries())) iv.fn();
  }

  return {
    win, doc, byId, timers, intervals, rafs, components, params, errors, lp, storage,
    get obsDisconnected() { return obsDisconnected; },
    get storageSetCalls() { return storageSetCalls; },
    get keypadEnabled() { return keypadEnabled; },
    get screensaverEnabled() { return screensaverEnabled; },
    get fadeOutRestored() { return opts.noJQuery ? true : win.$.fn.fadeOut === initialFadeOut; },
    get fadeOutOriginalCalls() { return fadeOutOriginalCalls; },
    runScript, flushTimers, runRafTick, injectLampa,
  };
}

console.log('\n=== 3. RUNTIME MATRIX: ALL 7 THEMES x 3 TIERS ===');
const themes = ['matrix', 'fire', 'biolab', 'cosmos', 'ocean', 'retro', 'aquarium'];
const tiers = ['lite', 'balanced', 'ultra'];
for (const th of themes) {
  for (const q of tiers) {
    const e = createEnv({
      readyState: 'loading',
      storage: { lampa_splash_theme: th, lampa_splash_quality: q, lampa_splash_duration: '1.5' },
    });
    e.runScript();
    e.doc.readyState = 'interactive';
    e.doc._emit('DOMContentLoaded');
    e.injectLampa();
    for (let s = 0; s <= 5; s++) e.win.Lampa.LoadingProgress.step(s);
    if (q !== 'lite') {
      e.runRafTick(16);
      e.runRafTick(36);
    }
    e.win.Lampa.Listener.send('app', { type: 'ready' });
    e.flushTimers(2000); // finishTimer + fadeOut DOM cleanup
    e.flushTimers(1000);
    const ok = e.errors.length === 0 && e.win.show_app === true && e.fadeOutRestored && e.rafs.size === 0 && e.intervals.size === 0 && e.components.length === 1 && e.params.length === 5;
    check(`${th}/${q}`, ok, ok ? '' : `err=${e.errors.length} show_app=${e.win.show_app} fade=${e.fadeOutRestored} raf=${e.rafs.size} iv=${e.intervals.size} comp=${e.components.length}`);
  }
}

console.log('\n=== 4. EDGE CASES & ADAPTIVE PERF GUARD ===');
{
  // Dynamic plugin install (appready = true) + double load + dup throw check
  const e = createEnv({ readyState: 'complete', appReady: true, lampaImmediate: true, throwDup: true });
  e.runScript();
  e.runScript(); // second load must be no-op
  check('Dynamic install & double-load idempotent', e.components.length === 1 && e.params.length === 5 && !e.byId.__lampa_splash_root__, `comps=${e.components.length} params=${e.params.length}`);
}
{
  // Partial SettingsApi
  const e = createEnv({ readyState: 'complete', appReady: true, lampaImmediate: true, settingsMode: 'partial' });
  e.runScript();
  check('Partial SettingsApi safe (no crash)', e.errors.length === 0 && e.components.length === 0);
}
{
  // Old Tizen / NetCast TV (no RAF, no MutationObserver, no jQuery, no perf.now, null head)
  const e = createEnv({
    readyState: 'loading',
    ua: 'Mozilla/5.0 (SMART-TV; Linux; Tizen 2.4) AppleWebKit/538.1',
    noRAF: true, noMutationObserver: true, noJQuery: true, noPerfNow: true, nullHead: true, throwStorage: true,
  });
  e.runScript();
  e.doc.readyState = 'interactive';
  e.doc._emit('DOMContentLoaded');
  const tier = e.win.LampaSplash.getTier('auto');
  e.injectLampa();
  e.win.LampaSplash.hide(true);
  check('Legacy Tizen/no-RAF/no-jQuery/null-head/blocked-storage', tier === 'lite' && e.win.show_app === true && e.intervals.size === 0, `tier=${tier}`);
}
{
  // Auto tier detection: mid-range WebOS -> balanced, modern desktop -> ultra
  const eWebOS = createEnv({ readyState: 'complete', appReady: true, ua: 'Mozilla/5.0 (Web0S; Linux/SmartTV) Chrome/87.0', cores: 4, mem: 2 });
  eWebOS.runScript();
  const eDesk = createEnv({ readyState: 'complete', appReady: true, ua: 'Mozilla/5.0 (Windows NT 10.0) Chrome/126.0', cores: 8, mem: 16 });
  eDesk.runScript();
  check('Auto tier WebOS->balanced & Desktop->ultra', eWebOS.win.LampaSplash.getTier('auto') === 'balanced' && eDesk.win.LampaSplash.getTier('auto') === 'ultra');
}
{
  // Live FPS governor downgrade: 2 -> 1 -> 0
  const e = createEnv({
    readyState: 'loading',
    ua: 'Mozilla/5.0 (Windows NT 10.0) Chrome/126.0',
    cores: 8, mem: 16,
    storage: { lampa_splash_quality: 'auto', lampa_splash_theme: 'cosmos' },
  });
  e.runScript();
  e.doc.readyState = 'interactive';
  e.doc._emit('DOMContentLoaded');
  const sess = e.win.LampaSplash.show('cosmos', 'auto');
  for (let i = 0; i < 8; i++) e.runRafTick(60); // 60ms/frame (~16 FPS) -> downgrade 2->1
  const midTier = sess.tier;
  for (let i = 0; i < 8; i++) e.runRafTick(70); // 70ms/frame (~14 FPS) -> downgrade 1->0
  const finalTier = sess.tier;
  sess.destroy(true);
  check('Live FPS governor downgrades 2->1->0', midTier === 1 && finalTier === 0, `mid=${midTier} final=${finalTier}`);
}
{
  // Preview mode must NOT touch window.show_app or fadeOut
  const e = createEnv({ readyState: 'complete', appReady: true, lampaImmediate: true, showApp: false });
  e.runScript();
  const p = e.win.LampaSplash.preview('retro', 'balanced', 3000);
  const exists = !!e.byId.__lampa_splash_preview__;
  p.destroy(true);
  check('Preview mode isolated (does not set show_app)', exists && e.win.show_app === false && !e.byId.__lampa_splash_preview__);
}
{
  // Hard fail-safe timeout closes splash even without app:ready
  const e = createEnv({ readyState: 'loading', storage: { lampa_splash_duration: '3' } });
  e.runScript();
  e.doc.readyState = 'interactive';
  e.doc._emit('DOMContentLoaded');
  e.flushTimers(15000);
  check('Hard fail-safe timeout closes hung splash', e.win.show_app === true && e.rafs.size === 0 && e.intervals.size === 0);
}
{
  // Random theme selection
  const e = createEnv({ readyState: 'complete', appReady: true, storage: { lampa_splash_theme: 'random' } });
  e.runScript();
  const p = e.win.LampaSplash.preview('random', 'lite', 2000);
  const valid = e.win.LampaSplash.getThemes().includes(p.theme.id);
  p.destroy(true);
  check('Random theme resolves to valid theme', valid, p.theme.id);
}
{
  // Hold mode (durationMs = 0) + manual setProgress across 0%, 50%, 100% on all 6 ultra themes
  let allOk = true;
  let bad = '';
  for (const th of themes) {
    const e = createEnv({ readyState: 'complete', appReady: true, ua: 'Mozilla/5.0 Chrome/126.0', cores: 8, mem: 16 });
    e.runScript();
    const p = e.win.LampaSplash.preview(th, 'ultra', 0);
    for (const pct of [0, 50, 95, 100]) {
      p.setProgress(pct);
      for (let f = 0; f < 3; f++) e.runRafTick(16);
    }
    e.flushTimers(60000); // must NOT auto-close in hold mode!
    if (p.destroyed || e.errors.length > 0) {
      allOk = false;
      bad = `${th}: destroyed=${p.destroyed} err=${e.errors.length}`;
    }
    p.destroy(true);
  }
  check('Hold mode & multi-progress (0/50/95/100%) all 7 ultra themes', allOk, bad);
}

console.log('\n=== 5. I18N (ru | ua | be | bg | en) ===');
{
  const cases = [
    ['ru', 'ru', 'Экран загрузки', 'ИНИЦИАЛИЗАЦИЯ БИОЯДРА'],
    ['ua', 'ua', 'Екран завантаження', 'ІНІЦІАЛІЗАЦІЯ БІОЯДРА'],
    ['"ua"', 'ua', 'Екран завантаження', 'ІНІЦІАЛІЗАЦІЯ БІОЯДРА'],
    ['uk', 'ua', 'Екран завантаження', 'ІНІЦІАЛІЗАЦІЯ БІОЯДРА'],
    ['be', 'be', 'Экран загрузкі', 'ІНІЦЫЯЛІЗАЦЫЯ БІЯЯДРА'],
    ['by', 'be', 'Экран загрузкі', 'ІНІЦЫЯЛІЗАЦЫЯ БІЯЯДРА'],
    ['bg', 'bg', 'Екран за зареждане', 'ИНИЦИАЛИЗАЦИЯ НА БИОЯДРО'],
    ['en', 'en', 'Loading Screen', 'BIO-CORE INITIALIZATION'],
    ['de', 'en', 'Loading Screen', 'BIO-CORE INITIALIZATION'],
  ];
  for (const [raw, expectedLang, expectedComp, expectedSub] of cases) {
    const e = createEnv({
      readyState: 'complete',
      appReady: true,
      lampaImmediate: true,
      storage: { language: raw }
    });
    e.runScript();
    const gotLang = e.win.LampaSplash.getLang();
    const gotComp = e.components[0] && e.components[0].name;
    const p = e.win.LampaSplash.preview('biolab', 'lite', 2000);
    const gotSub = p.theme.subtitle;
    p.destroy(true);
    check(
      `i18n ${raw} -> ${expectedLang}`,
      gotLang === expectedLang && gotComp === expectedComp && gotSub === expectedSub,
      `lang=${gotLang} comp="${gotComp}" sub="${gotSub}"`
    );
  }
}

console.log('\n=== 6. CRASH-FIX & UNBRICKABLE REGRESSION (v1.3.0) ===');
{
  // 6.1 .welcome removed, intercepted fadeOut callback called, Keypad/Screensaver enabled, boot lock cleared
  const e = createEnv({
    readyState: 'loading',
    storage: { lampa_splash_theme: 'biolab', lampa_splash_duration: '1.5' }
  });
  e.runScript();
  e.doc.readyState = 'interactive';
  e.doc._emit('DOMContentLoaded');
  e.injectLampa();
  let cbCalled = 0;
  e.win.$('.welcome').fadeOut(400, function () { cbCalled++; });
  e.flushTimers(2000);
  e.flushTimers(1000);
  check(
    'Boot finish removes .welcome, calls fadeOut cb, enables Keypad/Screensaver, clears lock',
    !e.doc.querySelector('.welcome') && cbCalled === 1 && e.keypadEnabled === 1 && e.screensaverEnabled === 1 && !e.storage.lampa_splash_boot_lock,
    `welcome=${!!e.doc.querySelector('.welcome')} cb=${cbCalled} kp=${e.keypadEnabled} ss=${e.screensaverEnabled} lock=${e.storage.lampa_splash_boot_lock}`
  );
}
{
  // 6.2 Circuit breaker skips splash when recent boot lock exists
  const e = createEnv({
    readyState: 'loading',
    storage: { lampa_splash_boot_lock: String(Date.now() - 5000), lampa_splash_duration: '3' }
  });
  e.runScript();
  e.doc.readyState = 'interactive';
  e.doc._emit('DOMContentLoaded');
  e.injectLampa();
  check(
    'Circuit breaker skips splash on recent crash lock & clears lock',
    !e.byId.__lampa_splash_root__ && !!e.doc.querySelector('.welcome') && !e.storage.lampa_splash_boot_lock && e.components.length === 1,
    `root=${!!e.byId.__lampa_splash_root__} welcome=${!!e.doc.querySelector('.welcome')} lock=${e.storage.lampa_splash_boot_lock}`
  );
}
{
  // 6.3 SettingsApi onChange must NOT call Lampa.Storage.set (zero recursion)
  const e = createEnv({ readyState: 'complete', appReady: true, lampaImmediate: true });
  e.runScript();
  const themeParam = e.params.find(p => p.param.name === 'lampa_splash_theme');
  themeParam.onChange('cosmos');
  check('SettingsApi onChange does not call Lampa.Storage.set()', e.storageSetCalls === 0 && e.storage.lampa_splash_theme === 'cosmos', `setCalls=${e.storageSetCalls}`);
}
{
  // 6.4 Android TV / WebView defaults to balanced (NOT ultra)
  const e = createEnv({
    readyState: 'complete', appReady: true,
    ua: 'Mozilla/5.0 (Linux; Android 12; AFTKRT Build/RS8131; wv) AppleWebKit/537.36 Chrome/110.0 Safari/537.36',
    cores: 4, mem: 4
  });
  e.runScript();
  check('Android WebView auto-tier -> balanced (anti-OOM)', e.win.LampaSplash.getTier('auto') === 'balanced', e.win.LampaSplash.getTier('auto'));
}
{
  // 6.5 Aquarium theme localized subtitle + organic fish drift + ships + submarine + seabed fauna check
  const eRu = createEnv({ readyState: 'complete', appReady: true, storage: { language: 'ru' } });
  eRu.runScript();
  const pRu = eRu.win.LampaSplash.preview('aquarium', 'ultra', 1000);
  const yBefore = pRu.themeData.items.map(f => f.y);
  const sbBefore = pRu.themeData.seabed.map(s => s.x);
  for (let t = 0; t < 15; t++) eRu.runRafTick(33);
  const yAfter = pRu.themeData.items.map(f => f.y);
  const sbAfter = pRu.themeData.seabed.map(s => s.x);
  const movedVert = yBefore.filter((y, idx) => Math.abs(y - yAfter[idx]) > 1).length;
  const sbMoved = sbBefore.filter((x, idx) => Math.abs(x - sbAfter[idx]) > 0.2).length;
  const subRu = pRu.theme.subtitle;
  const hasShipsAndSub = Array.isArray(pRu.themeData.ships) && pRu.themeData.ships.length === 2 && !!pRu.themeData.sub && pRu.themeData.species.length === 8;
  const sbUltra = pRu.themeData.seabed || [];
  const cnt = k => sbUltra.filter(s => s.kind === k).length;
  const ultraFaunaOk = sbUltra.length === 10 && cnt('crab') === 3 && cnt('lobster') === 2 && cnt('rapana') === 5 && sbMoved >= 4;
  pRu.destroy(true);

  const eBal = createEnv({ readyState: 'complete', appReady: true, storage: { language: 'ru' } });
  eBal.runScript();
  const pBal = eBal.win.LampaSplash.preview('aquarium', 'balanced', 1000);
  const sbBal = pBal.themeData.seabed || [];
  const balCnt = k => sbBal.filter(s => s.kind === k).length;
  const balFaunaOk = sbBal.length === 4 && balCnt('crab') === 1 && balCnt('lobster') === 1 && balCnt('rapana') === 2;
  for (let t = 0; t < 5; t++) eBal.runRafTick(33);
  const balNoErr = eBal.errors.length === 0;
  pBal.destroy(true);

  const eEn = createEnv({ readyState: 'complete', appReady: true, storage: { language: 'en' } });
  eEn.runScript();
  const pEn = eEn.win.LampaSplash.preview('aquarium', 'ultra', 1000);
  const subEn = pEn.theme.subtitle;
  pEn.destroy(true);
  check(
    'Aquarium v1.5.1 (8 species, 2 ships, submarine, seabed crabs/lobsters/rapanas, ru/en)',
    subRu === 'ПОДВОДНЫЙ МИР' && subEn === 'UNDERWATER WORLD' && hasShipsAndSub && movedVert >= 10 && ultraFaunaOk && balFaunaOk && balNoErr && eRu.errors.length === 0,
    `movedVert=${movedVert} sbMoved=${sbMoved} ultra=${sbUltra.length}(${cnt('crab')}/${cnt('lobster')}/${cnt('rapana')}) bal=${sbBal.length}`
  );
}

console.log(`\n=== SUMMARY: ${passed} passed, ${failed} failed ===`);
process.exit(failed === 0 ? 0 : 1);
