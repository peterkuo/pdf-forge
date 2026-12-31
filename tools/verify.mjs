import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { runInNewContext } from 'node:vm';
import { fixedHTML, stripVendors } from './history.mjs';
import { offlineHTML } from './offline.mjs';
import { isAllowedPreviewFile } from './preview.mjs';
import { validateDirectoryNames } from './directory-names.mjs';

const { messages, detectLanguage, resolveUiLanguage, UI_LANGS } = createRequire(import.meta.url)('../locales.js');
const read = file => readFileSync(file, 'utf8').replaceAll('\r\n', '\n');

test('manual update instructions require a visible update control', () => {
  const page = read('index.html');
  assert.match(page, /id="update"[^>]*hidden[^>]*>[^<]*<\/button>\s*<p data-text="browserUpdates"/);
  assert.match(read('style.css'), /#update\[hidden\]\s*\{\s*display:\s*none/);
  assert.match(page, /id="offline"[\s\S]*?<\/a>\s*<p data-text="downloadHelp"/);
  assert.doesNotMatch(read('offline.html'), /data-text="(?:updates|browserUpdates|downloadHelp)"/);
});

test('Beta UI locales (en, zh-TW) are complete and fallback works cleanly', () => {
  assert.equal(Object.keys(messages).length, 18);
  assert.deepEqual(UI_LANGS, ['en', 'zh-TW']);
  for (const lang of UI_LANGS) {
    const t = messages[lang];
    for (const field of Object.keys(messages.en)) {
      const val = t[field];
      assert.ok(Array.isArray(val) ? val.length > 0 : Boolean(val?.trim()), lang + ' ' + field);
    }
    for (const [, field] of read('index.html').matchAll(/data-text="([^"]+)"/g)) {
      assert.ok(t[field], lang + ' missing ' + field);
    }
  }
  assert.equal(detectLanguage(['pl-PL', 'pt-BR']), 'en');
  assert.equal(detectLanguage(['zh-Hant-CN']), 'zh-TW');
  assert.equal(detectLanguage(['zh-Hans-HK']), 'zh-CN');
  assert.equal(resolveUiLanguage('zh-TW'), 'zh-TW');
  assert.equal(resolveUiLanguage('zh-CN'), 'en');
  assert.equal(resolveUiLanguage('ja'), 'en');
});

test('one portable offline file with same version, vendor engines and full licenses', () => {
  const html = read('offline.html');
  assert.equal(html, offlineHTML(), 'Rebuild with node tools/offline.mjs');
  assert.ok(html.includes(read('LICENSE').trimEnd()));
  assert.ok(html.includes('data-vendor="vendor/pdf-lib.min.js"'));
  assert.ok(html.includes('data-vendor="vendor/pdf.min.js"'));
  assert.ok(html.includes('data-vendor="vendor/pdf.worker.min.js"'));
  assert.match(read('version.js').trim(), /^const RELEASE = 'v(?:\d{3}|[1-9]\d{3,})';$/);
  assert.ok(html.includes(read('version.js').trim()));

  const appOnly = stripVendors(html).replace(/href="https:\/\/peterkuo\.github\.io\/webApps\/"/g, '').replace(/href="https:\/\/peterkuo\.github\.io\/webApps\/feedback\/[^"]*"/g, '');
  const markupOnly = appOnly.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '')
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, '');
  assert.doesNotMatch(markupOnly, /\b(?:href|src)\s*=/i);
  assert.doesNotMatch(appOnly, /goatcounter|google-site-verification|serviceWorker|location\.reload|id="offline"|id="update"|\bfetch\(/i);
  assert.doesNotMatch(read('style.css'), /@import\b|url\(/i);
  assert.match(read('index.html'), /href="\.\/offline\.html" download="pdf-forge\.html"/);
});

test('keyboard shortcuts trigger the download link', () => {
  let keydown, calls = 0;
  runInNewContext(read('download.js'), {
    document: {
      addEventListener(type, fn) { if (type === 'keydown') keydown = fn; },
      getElementById(id) { assert.equal(id, 'offline'); return { click() { calls++; } }; }
    }
  });
  for (const [ctrlKey, metaKey] of [[false, true], [true, false], [false, false]]) {
    keydown({ ctrlKey, metaKey, key: 's', cancelable: true, preventDefault() {} });
  }
  assert.equal(calls, 2);
});

test('cache, vendor engines, preview server and manifest assets are local', () => {
  const files = new Set();
  const self = { registration: { scope: 'https://example.org/pdf-forge/' }, addEventListener() {} };
  runInNewContext(read('sw.js') + '\nfor (const f of files) seen.add(f);',
    { self, seen: files, importScripts() {}, RELEASE: 'test' });
  for (const f of files) {
    assert.ok(f.startsWith('./') && existsSync(f), 'Missing SW asset: ' + f);
    if (f !== './') assert.ok(isAllowedPreviewFile(f.slice(2)), 'preview.mjs must allow ' + f);
  }
  for (const [, url] of read('index.html').matchAll(/(?:href|src)="(\.\/[^"]+)"/g)) {
    assert.ok(files.has(url), 'SW missing referenced asset: ' + url);
  }
  const manifest = JSON.parse(read('manifest.webmanifest'));
  assert.equal(manifest.scope, './');
  assert.equal(manifest.start_url, './');
  for (const icon of manifest.icons) assert.ok(files.has(icon.src), icon.src);
});

test('unique HTML ids and R042 author/link compliance', () => {
  const html = read('index.html');
  const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(m => m[1]);
  assert.equal(ids.length, new Set(ids).size, 'Duplicate HTML ids found');
  assert.match(html, /<small class="release" dir="ltr"><span id="version">v\d{3,}<\/span> · Beta by TaiOne<\/small>/);
  assert.match(html, /href="https:\/\/peterkuo\.github\.io\/webApps\/"\s+target="_blank"\s+rel="noopener noreferrer"/);
  assert.doesNotMatch(html, /總覽看板/);
});

test('Help distinguishes browser and installed updates from fixed offline files', () => {
  const page = read('index.html');
  const file = read('offline.html');
  assert.match(page, /id="update".*data-text="checkUpdate"/);
  assert.match(page, /id="shareToolBtn"/);
  assert.match(file, /data-text="fixedVersion"/);
  for (const lang of UI_LANGS) {
    const t = messages[lang];
    assert.ok(t.updates.includes(t.checkUpdate) && t.downloadHelp.includes('HTML'));
    assert.ok(t.updates !== t.browserUpdates && t.fixedVersion.includes('HTML'));
  }
  assert.equal(messages['zh-TW'].checkUpdate, '檢查更新並安裝');
});

test('localized public directory names validate for all 18 locales', () => {
  const names = JSON.parse(read('tools/directory-names.json'));
  assert.deepEqual(Object.keys(names).sort(), Object.keys(messages).sort());
  validateDirectoryNames(names, 'pdf-forge');
});

test('one public GoatCounter visit on /pdf-forge/, isolated from private URLs and offline use', () => {
  const entry = 'https://peterkuo.github.io/pdf-forge/';
  const code = read('site.js').split('// Count public page visits only.')[1].split('// End page count.')[0];
  function simulate(url, online = true, frame = false) {
    const hits = [], handlers = new Set();
    const document = {
      visibilityState: 'hidden', title: 'private',
      addEventListener: (_, fn) => handlers.add(fn),
      removeEventListener: (_, fn) => handlers.delete(fn)
    };
    const self = {};
    runInNewContext(code.slice(code.indexOf('\n')), {
      location: new URL(url), navigator: { onLine: online }, window: { self, top: frame ? {} : self },
      document, fetch: (u, options) => { hits.push([new URL(u), options]); return Promise.reject(Error('blocked')); }
    });
    assert.equal(hits.length, 0);
    document.visibilityState = 'visible';
    for (let i = 0; i < 2; i++) for (const fn of handlers) fn();
    return hits;
  }
  for (const suffix of ['?lang=zh-TW#secret', 'index.html']) {
    const hits = simulate(entry + suffix);
    assert.equal(hits.length, 1);
    const [[u, options]] = hits;
    assert.equal(u.origin + u.pathname, 'https://taione.goatcounter.com/count');
    assert.deepEqual([...u.searchParams.keys()], ['p', 't', 'rnd']);
    assert.equal(u.searchParams.get('p'), '/pdf-forge/');
    assert.equal(u.searchParams.get('t'), 'pdf-forge');
    assert.equal(options.credentials, 'omit');
    assert.equal(options.referrerPolicy, 'origin');
  }
  for (const addr of ['file:///pdf-forge/index.html', 'http://localhost/pdf-forge/',
    'https://example.org/pdf-forge/', entry + 'offline.html']) {
    assert.equal(simulate(addr).length, 0);
  }
  assert.equal(simulate(entry, false).length, 0);
  assert.equal(simulate(entry, true, true).length, 0);
});

test('archive index is valid and fixedHTML supports bundled vendor engines', () => {
  const rows = JSON.parse(read('history/index.json'));
  const blocked = JSON.parse(read('tools/blocked-versions.json'));
  assert.ok(Array.isArray(rows) && Array.isArray(blocked));
  assert.deepEqual(readdirSync('history').sort(), ['index.json', ...rows.map(r => r.version + '.html')].sort());
  const html = read('offline.html'), license = read('LICENSE');
  const version = html.match(/const RELEASE = '(v\d+)';/)[1];
  assert.match(fixedHTML(html, version, license), /Content-Security-Policy/);
  assert.throws(() => fixedHTML(html + 'fetch(url)', version, license));
  assert.throws(() => fixedHTML(html, version, ''));
});

test('R2 baseline: OG tags, CSS design tokens, reduced-motion, defensive storage, error hatch & CI', () => {
  const html = read('index.html');
  assert.match(html, /property="og:type" content="website"/);
  assert.match(html, /property="og:title"/);
  assert.match(html, /property="og:description"/);
  assert.match(html, /id="fatalFallback"/);
  assert.match(html, /id="shareToast"/);

  const css = read('style.css');
  for (const token of ['--bg:', '--surface:', '--ink:', '--accent:', '--line:', '--radius:', '--tap-min:']) {
    assert.ok(css.includes(token), 'Missing CSS token ' + token);
  }
  assert.match(css, /@media\s*\(prefers-reduced-motion:\s*reduce\)/);

  const app = read('app.js');
  assert.match(app, /PREFS_SCHEMA_VERSION\s*=\s*1/);
  assert.match(app, /addEventListener\('unhandledrejection'/);
  assert.match(app, /TOAST_SHORT_MS\s*=\s*1800/);
  assert.match(app, /navigator\.share/);
  assert.match(app, /e\.key\s*===\s*'\?'/);

  assert.ok(existsSync('.github/workflows/verify.yml'), 'Missing GitHub Actions verify workflow');
  const ci = read('.github/workflows/verify.yml');
  assert.match(ci, /node --test tools\/verify\.mjs/);
  assert.match(ci, /node tools\/smoke\.mjs/);
  assert.ok(existsSync('tools/smoke.mjs'), 'Missing tools/smoke.mjs');
});

test('v003 review fixes: retire demo on import, delete selected, pageNum off by default, lightbox & clean UI', () => {
  const html = read('index.html');
  assert.doesNotMatch(html, /id="btnAddMock"/);
  assert.match(html, /id="btnDeleteSel"/);
  assert.match(html, /<input type="checkbox" id="togglePageNum">/);
  assert.match(html, /class="control-box hidden" id="pageNumBox"/);
  assert.doesNotMatch(html, /🛡️/);

  const css = read('style.css');
  assert.doesNotMatch(css, /pulse-green/);
  assert.doesNotMatch(css, /\.preview-stage\s*\{[^}]*max-width:\s*360px/);

  const app = read('app.js');
  assert.match(app, /retireDemoPagesIfNeeded/);
  assert.match(app, /function deleteSelectedPages/);
  assert.match(app, /el\.exportDoneArea\.hidden = false;\s*triggerDownload\(\);/);
  assert.doesNotMatch(app, /'📄'/);
});
