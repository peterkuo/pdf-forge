'use strict';

// Local PDF Forge — 100% client-side PDF workbench powered by pdf-lib & PDF.js.
// Zero network uploads; all files stay strictly in browser memory.

const STORAGE_LANG_KEY = 'pdf-forge.language';
const STORAGE_PREFS_KEY = 'pdf-forge.prefs';
const PREFS_SCHEMA_VERSION = 1;
const VALID_PAGE_NUM_FORMATS = ['slash', 'dash', 'page'];
const VALID_PAGE_NUM_POS = ['center', 'right'];
const PUBLIC_SHARE_URL = 'https://peterkuo.github.io/pdf-forge/';
const TOAST_SHORT_MS = 1800;
const TOAST_UNDO_MS = 4200;
const SOURCE_PALETTE = ['#E11D48', '#2563EB', '#D97706', '#7C3AED', '#059669', '#0284C7'];
const A4_W = 595.28;
const A4_H = 841.89;
const MAX_HISTORY = 20;
const THUMB_MAX_WIDTH = 360;
const PREVIEW_MAX_WIDTH = 900;

// Defensive persistence helpers: only UI preferences are stored (never files or watermark text).
function loadPrefs() {
  try {
    const raw = localStorage.getItem(STORAGE_PREFS_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || parsed.schemaVersion !== PREFS_SCHEMA_VERSION) return null;
    return {
      schemaVersion: PREFS_SCHEMA_VERSION,
      lang: parsed.lang === 'auto' ? 'auto' : (matchLanguage(parsed.lang) || null),
      pageNumEnabled: typeof parsed.pageNumEnabled === 'boolean' ? parsed.pageNumEnabled : false,
      pageNumFormat: VALID_PAGE_NUM_FORMATS.includes(parsed.pageNumFormat) ? parsed.pageNumFormat : 'slash',
      pageNumPos: VALID_PAGE_NUM_POS.includes(parsed.pageNumPos) ? parsed.pageNumPos : 'center'
    };
  } catch {
    return null;
  }
}

function savePrefs(langChoice) {
  let lang = langChoice;
  if (!lang) {
    try { lang = el.language?.value || 'auto'; } catch { lang = 'auto'; }
  }
  const payload = {
    schemaVersion: PREFS_SCHEMA_VERSION,
    lang: lang === 'auto' ? 'auto' : (matchLanguage(lang) || 'auto'),
    pageNumEnabled: Boolean(state.pageNumEnabled),
    pageNumFormat: VALID_PAGE_NUM_FORMATS.includes(state.pageNumFormat) ? state.pageNumFormat : 'slash',
    pageNumPos: VALID_PAGE_NUM_POS.includes(state.pageNumPos) ? state.pageNumPos : 'center'
  };
  try { localStorage.setItem(STORAGE_PREFS_KEY, JSON.stringify(payload)); } catch {}
}

// Global error escape hatch (keeps screen responsive instead of failing silently).
function showFatalFallback() {
  const box = document.getElementById('fatalFallback');
  if (!box) return;
  const dict = (typeof messages !== 'undefined' && messages[document.documentElement.lang]) ||
    (typeof messages !== 'undefined' ? messages.en : null);
  if (dict) {
    const titleNode = document.getElementById('fatalTitle');
    const bodyNode = document.getElementById('fatalBody');
    if (titleNode && dict.fatalTitle) titleNode.textContent = dict.fatalTitle;
    if (bodyNode && dict.fatalBody) bodyNode.textContent = dict.fatalBody;
  }
  box.hidden = false;
}

window.addEventListener('error', event => {
  if (event && event.target && event.target !== window) return;
  showFatalFallback();
});

window.addEventListener('unhandledrejection', () => {
  showFatalFallback();
});

// Global reference used by site.js to avoid auto-reloading over imported files.
function hasImportedFiles() {
  return state.pages.some(p => !p.isDemo);
}

// Configure PDF.js worker cleanly:
// - Hosted app: lazy external worker script (./vendor/pdf.worker.min.js)
// - Offline single-file HTML: window.pdfjsWorker is already inlined, so zero workerSrc fetch!
if (typeof pdfjsLib !== 'undefined' && typeof window !== 'undefined' && !window.pdfjsWorker) {
  pdfjsLib.GlobalWorkerOptions.workerSrc = './vendor/pdf.worker.min.js';
}

// ---------- SVG Demo Page Templates ----------
const SVG_TEMPLATES = {
  cover: `<svg viewBox="0 0 210 297" xmlns="http://www.w3.org/2000/svg">
    <rect width="210" height="297" fill="#FFFFFF"/>
    <rect x="0" y="0" width="210" height="86" fill="#0F172A"/>
    <rect x="22" y="26" width="38" height="6" rx="3" fill="#E11D48"/>
    <rect x="22" y="42" width="128" height="12" rx="3" fill="#FFFFFF"/>
    <rect x="22" y="60" width="90" height="7" rx="3" fill="#94A3B8"/>
    <circle cx="176" cy="48" r="18" fill="#E11D48"/>
    <text x="176" y="53" text-anchor="middle" fill="#FFFFFF" font-size="13" font-weight="800" font-family="sans-serif">Q1</text>
    <rect x="22" y="114" width="76" height="8" rx="3" fill="#FFE4E6"/>
    <rect x="22" y="134" width="166" height="9" rx="3" fill="#1E293B"/>
    <rect x="22" y="150" width="144" height="7" rx="3" fill="#CBD5E1"/>
    <rect x="22" y="164" width="154" height="7" rx="3" fill="#CBD5E1"/>
    <rect x="22" y="192" width="76" height="58" rx="8" fill="#F8FAFC" stroke="#E2E8F0" stroke-width="1.5"/>
    <rect x="34" y="206" width="34" height="6" rx="2" fill="#94A3B8"/>
    <rect x="34" y="220" width="48" height="14" rx="3" fill="#E11D48"/>
    <rect x="112" y="192" width="76" height="58" rx="8" fill="#F8FAFC" stroke="#E2E8F0" stroke-width="1.5"/>
    <rect x="124" y="206" width="38" height="6" rx="2" fill="#94A3B8"/>
    <rect x="124" y="220" width="48" height="14" rx="3" fill="#0F172A"/>
  </svg>`,
  kpi: `<svg viewBox="0 0 210 297" xmlns="http://www.w3.org/2000/svg">
    <rect width="210" height="297" fill="#FFFFFF"/>
    <rect x="20" y="24" width="90" height="9" rx="3" fill="#0F172A"/>
    <rect x="20" y="38" width="140" height="5" rx="2" fill="#CBD5E1"/>
    <rect x="20" y="56" width="52" height="44" rx="6" fill="#FFF1F2" stroke="#FECDD3"/>
    <rect x="79" y="56" width="52" height="44" rx="6" fill="#F8FAFC" stroke="#E2E8F0"/>
    <rect x="138" y="56" width="52" height="44" rx="6" fill="#F8FAFC" stroke="#E2E8F0"/>
    <rect x="28" y="68" width="24" height="5" rx="2" fill="#E11D48"/>
    <rect x="28" y="79" width="36" height="10" rx="2" fill="#BE123C"/>
    <rect x="87" y="68" width="26" height="5" rx="2" fill="#64748B"/>
    <rect x="87" y="79" width="34" height="10" rx="2" fill="#0F172A"/>
    <rect x="146" y="68" width="24" height="5" rx="2" fill="#64748B"/>
    <rect x="146" y="79" width="34" height="10" rx="2" fill="#059669"/>
    <rect x="20" y="116" width="170" height="98" rx="8" fill="#F8FAFC" stroke="#E2E8F0"/>
    <rect x="38" y="172" width="18" height="30" rx="3" fill="#CBD5E1"/>
    <rect x="66" y="156" width="18" height="46" rx="3" fill="#94A3B8"/>
    <rect x="94" y="144" width="18" height="58" rx="3" fill="#64748B"/>
    <rect x="122" y="132" width="18" height="70" rx="3" fill="#FB7185"/>
    <rect x="150" y="124" width="18" height="78" rx="3" fill="#E11D48"/>
    <rect x="20" y="230" width="170" height="6" rx="2" fill="#CBD5E1"/>
    <rect x="20" y="242" width="146" height="6" rx="2" fill="#E2E8F0"/>
    <rect x="20" y="254" width="122" height="6" rx="2" fill="#E2E8F0"/>
  </svg>`,
  roadmap: `<svg viewBox="0 0 210 297" xmlns="http://www.w3.org/2000/svg">
    <rect width="210" height="297" fill="#FFFFFF"/>
    <rect x="20" y="24" width="106" height="9" rx="3" fill="#0F172A"/>
    <line x1="36" y1="62" x2="36" y2="245" stroke="#E2E8F0" stroke-width="3"/>
    <circle cx="36" cy="70" r="7" fill="#E11D48"/>
    <rect x="54" y="58" width="134" height="36" rx="7" fill="#FFF1F2" stroke="#FECDD3"/>
    <rect x="64" y="67" width="60" height="6" rx="2" fill="#BE123C"/>
    <rect x="64" y="79" width="106" height="5" rx="2" fill="#FDA4AF"/>
    <circle cx="36" cy="130" r="7" fill="#0F172A"/>
    <rect x="54" y="118" width="134" height="36" rx="7" fill="#F8FAFC" stroke="#E2E8F0"/>
    <rect x="64" y="127" width="74" height="6" rx="2" fill="#1E293B"/>
    <rect x="64" y="139" width="102" height="5" rx="2" fill="#CBD5E1"/>
    <circle cx="36" cy="190" r="7" fill="#2563EB"/>
    <rect x="54" y="178" width="134" height="36" rx="7" fill="#EFF6FF" stroke="#BFDBFE"/>
    <rect x="64" y="187" width="68" height="6" rx="2" fill="#1D4ED8"/>
    <rect x="64" y="199" width="96" height="5" rx="2" fill="#93C5FD"/>
    <circle cx="36" cy="242" r="6" fill="#059669"/>
    <rect x="54" y="234" width="100" height="16" rx="5" fill="#ECFDF5" stroke="#A7F3D0"/>
  </svg>`,
  quote: `<svg viewBox="0 0 210 297" xmlns="http://www.w3.org/2000/svg">
    <rect width="210" height="297" fill="#FFFFFF"/>
    <rect x="20" y="22" width="170" height="28" rx="5" fill="#EFF6FF"/>
    <rect x="28" y="32" width="72" height="8" rx="2" fill="#2563EB"/>
    <rect x="142" y="32" width="38" height="8" rx="2" fill="#93C5FD"/>
    <rect x="20" y="64" width="170" height="16" rx="3" fill="#1E293B"/>
    <rect x="20" y="86" width="170" height="22" rx="2" fill="#F8FAFC" stroke="#E2E8F0"/>
    <rect x="20" y="112" width="170" height="22" rx="2" fill="#FFFFFF" stroke="#E2E8F0"/>
    <rect x="20" y="138" width="170" height="22" rx="2" fill="#F8FAFC" stroke="#E2E8F0"/>
    <rect x="20" y="164" width="170" height="22" rx="2" fill="#FFFFFF" stroke="#E2E8F0"/>
    <rect x="28" y="94" width="78" height="6" rx="2" fill="#475569"/>
    <rect x="148" y="94" width="32" height="6" rx="2" fill="#0F172A"/>
    <rect x="28" y="120" width="66" height="6" rx="2" fill="#475569"/>
    <rect x="148" y="120" width="32" height="6" rx="2" fill="#0F172A"/>
    <rect x="28" y="146" width="84" height="6" rx="2" fill="#475569"/>
    <rect x="148" y="146" width="32" height="6" rx="2" fill="#0F172A"/>
    <rect x="28" y="172" width="58" height="6" rx="2" fill="#475569"/>
    <rect x="148" y="172" width="32" height="6" rx="2" fill="#0F172A"/>
    <rect x="106" y="204" width="84" height="36" rx="6" fill="#EFF6FF" stroke="#BFDBFE"/>
    <rect x="116" y="213" width="34" height="5" rx="2" fill="#64748B"/>
    <rect x="116" y="223" width="62" height="10" rx="2" fill="#2563EB"/>
  </svg>`,
  terms: `<svg viewBox="0 0 210 297" xmlns="http://www.w3.org/2000/svg">
    <rect width="210" height="297" fill="#FFFFFF"/>
    <rect x="20" y="24" width="82" height="8" rx="2" fill="#2563EB"/>
    <rect x="20" y="46" width="170" height="5" rx="2" fill="#CBD5E1"/>
    <rect x="20" y="57" width="158" height="5" rx="2" fill="#CBD5E1"/>
    <rect x="20" y="68" width="164" height="5" rx="2" fill="#CBD5E1"/>
    <rect x="20" y="88" width="64" height="7" rx="2" fill="#0F172A"/>
    <rect x="20" y="103" width="170" height="5" rx="2" fill="#CBD5E1"/>
    <rect x="20" y="114" width="162" height="5" rx="2" fill="#CBD5E1"/>
    <rect x="20" y="125" width="144" height="5" rx="2" fill="#CBD5E1"/>
    <rect x="20" y="146" width="170" height="54" rx="7" fill="#F8FAFC" stroke="#E2E8F0"/>
    <rect x="30" y="158" width="90" height="6" rx="2" fill="#334155"/>
    <rect x="30" y="170" width="146" height="5" rx="2" fill="#94A3B8"/>
    <rect x="30" y="182" width="132" height="5" rx="2" fill="#94A3B8"/>
    <rect x="20" y="216" width="166" height="5" rx="2" fill="#CBD5E1"/>
    <rect x="20" y="228" width="140" height="5" rx="2" fill="#CBD5E1"/>
  </svg>`,
  sign: `<svg viewBox="0 0 210 297" xmlns="http://www.w3.org/2000/svg">
    <rect width="210" height="297" fill="#FFFFFF"/>
    <rect x="20" y="24" width="96" height="8" rx="2" fill="#0F172A"/>
    <rect x="20" y="42" width="166" height="5" rx="2" fill="#CBD5E1"/>
    <rect x="20" y="53" width="150" height="5" rx="2" fill="#CBD5E1"/>
    <rect x="20" y="76" width="170" height="74" rx="8" fill="#F8FAFC" stroke="#E2E8F0"/>
    <rect x="30" y="88" width="44" height="5" rx="2" fill="#64748B"/>
    <path d="M36 126 C50 104, 62 138, 82 114 C94 102, 108 130, 128 118" fill="none" stroke="#1E293B" stroke-width="2.6" stroke-linecap="round"/>
    <circle cx="156" cy="116" r="18" fill="none" stroke="#E11D48" stroke-width="2.2" stroke-dasharray="3 2"/>
    <text x="156" y="120" text-anchor="middle" fill="#E11D48" font-size="9" font-weight="800" font-family="sans-serif">SEAL</text>
    <rect x="20" y="168" width="170" height="74" rx="8" fill="#F8FAFC" stroke="#E2E8F0"/>
    <rect x="30" y="180" width="52" height="5" rx="2" fill="#64748B"/>
    <line x1="30" y1="224" x2="120" y2="224" stroke="#94A3B8" stroke-width="1.5" stroke-dasharray="4 3"/>
  </svg>`,
  scan: `<svg viewBox="0 0 210 297" xmlns="http://www.w3.org/2000/svg">
    <rect width="210" height="297" fill="#FFFBEB"/>
    <rect x="18" y="18" width="174" height="261" rx="6" fill="#FFFFFF" stroke="#FDE68A" stroke-width="1.5"/>
    <rect x="32" y="34" width="76" height="8" rx="2" fill="#D97706"/>
    <rect x="32" y="54" width="144" height="74" rx="6" fill="#FEF3C7"/>
    <circle cx="104" cy="91" r="20" fill="#F59E0B" opacity="0.5"/>
    <rect x="32" y="144" width="144" height="6" rx="2" fill="#CBD5E1"/>
    <rect x="32" y="158" width="128" height="6" rx="2" fill="#CBD5E1"/>
    <rect x="32" y="172" width="136" height="6" rx="2" fill="#CBD5E1"/>
    <rect x="32" y="196" width="84" height="24" rx="5" fill="#FEF3C7" stroke="#FCD34D"/>
  </svg>`
};

// ---------- Initial Demo Data ----------
function getInitialPages() {
  return [
    { id: 'demo_1', isDemo: true, sourceId: 'docA', color: '#E11D48', origPage: 1, origRotation: 0, rotation: 0, selected: false, svgType: 'cover' },
    { id: 'demo_2', isDemo: true, sourceId: 'docA', color: '#E11D48', origPage: 2, origRotation: 0, rotation: 0, selected: false, svgType: 'kpi' },
    { id: 'demo_3', isDemo: true, sourceId: 'docA', color: '#E11D48', origPage: 3, origRotation: 0, rotation: 0, selected: false, svgType: 'roadmap' },
    { id: 'demo_4', isDemo: true, sourceId: 'docB', color: '#2563EB', origPage: 1, origRotation: 0, rotation: 0, selected: true, svgType: 'quote' },
    { id: 'demo_5', isDemo: true, sourceId: 'docB', color: '#2563EB', origPage: 2, origRotation: 0, rotation: 0, selected: true, svgType: 'terms' },
    { id: 'demo_6', isDemo: true, sourceId: 'docB', color: '#2563EB', origPage: 3, origRotation: 0, rotation: 0, selected: false, svgType: 'sign' }
  ];
}

// Holds real imported PDF/image payloads separately from history snapshots.
// sourceId -> { kind: 'pdf'|'image', name, color, bytes?, pdfJsDoc?, imgBytes?, imgMime?, imgUrl?, width?, height?, thumbUrls? }
const sourceStore = new Map();

// ---------- App State ----------
const state = {
  lang: 'en',
  pages: getInitialPages(),
  history: [],
  nextUid: 100,
  colorCursor: 2,
  dragIndex: null,
  previewPageId: null,
  lastExportBlobUrl: null,
  lastExportFilename: '',
  pageNumEnabled: false,
  pageNumFormat: 'slash',
  pageNumPos: 'center',
  watermarkEnabled: false,
  watermarkText: messages.en.wmDefault,
  watermarkOpacity: 24,
  outputNameTouched: false
};

// ---------- DOM Refs ----------
const el = {
  version: document.getElementById('version'),
  brandTitle: document.getElementById('brandTitle'),
  language: document.getElementById('language'),
  help: document.getElementById('help'),
  helpDialog: document.getElementById('helpDialog'),
  shareToolBtn: document.getElementById('shareToolBtn'),
  shareStatus: document.getElementById('shareStatus'),
  shareToast: document.getElementById('shareToast'),
  shareFallbackDialog: document.getElementById('shareFallbackDialog'),
  shareFallbackUrl: document.getElementById('shareFallbackUrl'),
  shareFallbackDone: document.getElementById('shareFallbackDone'),
  fatalFallback: document.getElementById('fatalFallback'),
  fatalReloadBtn: document.getElementById('fatalReloadBtn'),
  fatalResetBtn: document.getElementById('fatalResetBtn'),
  fatalDismissBtn: document.getElementById('fatalDismissBtn'),
  pageGrid: document.getElementById('pageGrid'),
  fileList: document.getElementById('fileList'),
  sourceCountBadge: document.getElementById('sourceCountBadge'),
  workspace: document.getElementById('workspace'),
  inspector: document.getElementById('inspector'),
  inspectorBackdrop: document.getElementById('inspectorBackdrop'),
  closeMobileInspector: document.getElementById('closeMobileInspector'),
  statusBanner: document.getElementById('statusBanner'),
  btnSelectAll: document.getElementById('btnSelectAll'),
  btnClearSel: document.getElementById('btnClearSel'),
  btnRotateSel: document.getElementById('btnRotateSel'),
  btnDeleteSel: document.getElementById('btnDeleteSel'),
  btnUndo: document.getElementById('btnUndo'),
  btnMobileInspector: document.getElementById('btnMobileInspector'),
  btnUploadReal: document.getElementById('btnUploadReal'),
  btnResetDemo: document.getElementById('btnResetDemo'),
  fileInput: document.getElementById('fileInput'),
  miniDropzone: document.getElementById('miniDropzone'),
  togglePageNum: document.getElementById('togglePageNum'),
  pageNumBox: document.getElementById('pageNumBox'),
  toggleWatermark: document.getElementById('toggleWatermark'),
  watermarkBox: document.getElementById('watermarkBox'),
  watermarkInput: document.getElementById('watermarkInput'),
  wmOpacityRange: document.getElementById('wmOpacityRange'),
  wmOpacityVal: document.getElementById('wmOpacityVal'),
  outputNameInput: document.getElementById('outputNameInput'),
  barStatusMain: document.getElementById('barStatusMain'),
  barStatusSub: document.getElementById('barStatusSub'),
  btnExportSelected: document.getElementById('btnExportSelected'),
  btnExportAll: document.getElementById('btnExportAll'),
  trustBtn: document.getElementById('trustBtn'),
  toast: document.getElementById('toast'),
  toastMsg: document.getElementById('toastMsg'),
  toastUndoBtn: document.getElementById('toastUndoBtn'),
  exportModal: document.getElementById('exportModal'),
  exportModalTitle: document.getElementById('exportModalTitle'),
  exportProgressArea: document.getElementById('exportProgressArea'),
  exportStageText: document.getElementById('exportStageText'),
  exportPctText: document.getElementById('exportPctText'),
  exportProgressFill: document.getElementById('exportProgressFill'),
  exportDoneArea: document.getElementById('exportDoneArea'),
  sumPagesVal: document.getElementById('sumPagesVal'),
  sumTimeVal: document.getElementById('sumTimeVal'),
  sumSizeVal: document.getElementById('sumSizeVal'),
  sumFileName: document.getElementById('sumFileName'),
  downloadNote: document.getElementById('downloadNote'),
  closeExportModal: document.getElementById('closeExportModal'),
  btnCloseDone: document.getElementById('btnCloseDone'),
  btnTriggerDownload: document.getElementById('btnTriggerDownload'),
  previewModal: document.getElementById('previewModal'),
  previewTitle: document.getElementById('previewTitle'),
  previewSub: document.getElementById('previewSub'),
  previewStage: document.getElementById('previewStage'),
  closePreviewModal: document.getElementById('closePreviewModal'),
  previewPrevBtn: document.getElementById('previewPrevBtn'),
  previewNextBtn: document.getElementById('previewNextBtn'),
  previewRotateBtn: document.getElementById('previewRotateBtn'),
  previewDeleteBtn: document.getElementById('previewDeleteBtn'),
  trustModal: document.getElementById('trustModal'),
  closeTrustModal: document.getElementById('closeTrustModal'),
  okTrustModal: document.getElementById('okTrustModal')
};

// ---------- Localization Helpers ----------
function t() {
  return messages[state.lang] || messages.en;
}

function fmt(template, vars) {
  let s = String(template ?? '');
  for (const [k, v] of Object.entries(vars || {})) {
    s = s.replaceAll('{' + k + '}', String(v));
  }
  return s;
}

function getInitialLangChoice() {
  const param = matchLanguage(new URLSearchParams(location.search).get('lang'));
  if (param) return param;
  const prefs = loadPrefs();
  if (prefs?.lang) return prefs.lang;
  let stored = null;
  try { stored = matchLanguage(localStorage.getItem(STORAGE_LANG_KEY)); } catch {}
  return stored || 'auto';
}

function hydratePrefs() {
  const prefs = loadPrefs();
  if (!prefs) return;
  state.pageNumEnabled = prefs.pageNumEnabled;
  state.pageNumFormat = prefs.pageNumFormat;
  state.pageNumPos = prefs.pageNumPos;
  el.togglePageNum.checked = state.pageNumEnabled;
  el.pageNumBox.classList.toggle('hidden', !state.pageNumEnabled);
  document.querySelectorAll('#pageNumFormats .chip').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.fmt === state.pageNumFormat);
  });
  document.querySelectorAll('#pageNumPos .chip').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.pos === state.pageNumPos);
  });
}

function applyLanguageSelection(choice) {
  const raw = choice === 'auto'
    ? detectLanguage(navigator.languages, navigator.language)
    : (matchLanguage(choice) || 'en');
  const next = resolveUiLanguage(raw);
  const prevDefaultWm = t().wmDefault;
  const prevDefaultOut = t().demoOutputName;

  state.lang = next;
  const dict = t();
  document.documentElement.lang = next;
  document.documentElement.dir = 'ltr';
  document.title = dict.appName;
  el.brandTitle.textContent = dict.appName;

  const appMeta = document.querySelector('meta[name="application-name"]');
  const appleMeta = document.querySelector('meta[name="apple-mobile-web-app-title"]');
  if (appMeta) appMeta.content = dict.appName;
  if (appleMeta) appleMeta.content = dict.appName;

  // Update default watermark / output filename only if user hasn't customized them.
  if (state.watermarkText === prevDefaultWm) {
    state.watermarkText = dict.wmDefault;
    el.watermarkInput.value = dict.wmDefault;
  }
  if (!state.outputNameTouched && el.outputNameInput.value === prevDefaultOut) {
    el.outputNameInput.value = dict.demoOutputName;
  }

  // Update language selector labels (keep Auto / English / 繁體中文 concise & clear).
  if (el.language.options[0]) el.language.options[0].textContent = dict.auto;
  el.language.setAttribute('aria-label', dict.language);
  el.help.setAttribute('aria-label', dict.help);
  el.trustBtn.setAttribute('aria-label', dict.trustAria);
  el.workspace.setAttribute('data-drop-hint', dict.dropOverlay);
  el.previewPrevBtn.setAttribute('aria-label', dict.previewPrev);
  el.previewNextBtn.setAttribute('aria-label', dict.previewNext);
  el.previewPrevBtn.textContent = '‹ ' + dict.previewPrev;
  el.previewNextBtn.textContent = dict.previewNext + ' ›';

  document.querySelectorAll('[data-text]').forEach(node => {
    const key = node.getAttribute('data-text');
    if (key === 'updates' || key === 'browserUpdates') {
      const actualKey = (typeof installedMode !== 'undefined' && installedMode && document.getElementById('update'))
        ? 'updates' : key;
      if (dict[actualKey] !== undefined) node.textContent = dict[actualKey];
      return;
    }
    if (dict[key] !== undefined) node.textContent = dict[key];
  });

  const moreApps = document.querySelector('footer .more-apps');
  if (moreApps && dict.otherAppsAria) moreApps.setAttribute('aria-label', dict.otherAppsAria);

  document.querySelectorAll('#wmPresets .chip').forEach(btn => {
    const idx = Number(btn.dataset.preset);
    if (dict.wmPresetShort?.[idx]) btn.textContent = dict.wmPresetShort[idx];
  });

  renderAll();
}

function setupLanguageDropdown() {
  const initialChoice = getInitialLangChoice();
  el.language.add(new Option(messages.en.auto, 'auto'));
  for (const code of UI_LANGS) {
    el.language.add(new Option(messages[code].name, code));
  }
  el.language.value = (initialChoice === 'auto' || UI_LANGS.includes(initialChoice))
    ? initialChoice
    : resolveUiLanguage(initialChoice);

  el.language.addEventListener('change', () => {
    const val = el.language.value;
    try {
      if (val === 'auto') localStorage.removeItem(STORAGE_LANG_KEY);
      else localStorage.setItem(STORAGE_LANG_KEY, val);
    } catch {}
    savePrefs(val);
    applyLanguageSelection(val);
  });

  hydratePrefs();
  applyLanguageSelection(initialChoice);
}

// ---------- Utility Helpers ----------
function getSourceName(page) {
  if (page.isDemo) {
    if (page.sourceId === 'docA') return t().demoDocA;
    if (page.sourceId === 'docB') return t().demoDocB;
    return t().demoScan;
  }
  return sourceStore.get(page.sourceId)?.name || 'file.pdf';
}

function sanitizeFilename(raw) {
  let name = String(raw || '').trim().replace(/[\\/:*?"<>|]/g, '_');
  if (!name) name = 'output.pdf';
  if (!name.toLowerCase().endsWith('.pdf')) name += '.pdf';
  return name;
}

function formatBytes(bytes) {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
  return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
}

function formatPageNum(idx, total) {
  if (state.pageNumFormat === 'slash') return idx + ' / ' + total;
  if (state.pageNumFormat === 'dash') return '- ' + idx + ' -';
  return 'Page ' + idx;
}

function tick() {
  return new Promise(resolve => setTimeout(resolve, 0));
}

let bannerTimer = null;
function showBanner(msg, isError) {
  el.statusBanner.textContent = msg;
  el.statusBanner.classList.toggle('error', Boolean(isError));
  el.statusBanner.hidden = false;
  clearTimeout(bannerTimer);
  bannerTimer = setTimeout(() => { el.statusBanner.hidden = true; }, 7000);
}

let toastTimer = null;
function showToast(message, showUndoBtn, durationMs) {
  el.toastMsg.textContent = message;
  el.toastUndoBtn.style.display = showUndoBtn ? 'inline-block' : 'none';
  el.toastUndoBtn.textContent = t().toastUndo;
  el.toast.classList.add('show');
  clearTimeout(toastTimer);
  const wait = typeof durationMs === 'number' ? durationMs : (showUndoBtn ? TOAST_UNDO_MS : 2600);
  toastTimer = setTimeout(hideToast, wait);
}

let shareToastTimer = null;
function showShareToast(message) {
  el.shareStatus.textContent = message;
  if (el.helpDialog.open && el.shareToast) {
    el.shareToast.textContent = message;
    el.shareToast.classList.add('show');
    clearTimeout(shareToastTimer);
    shareToastTimer = setTimeout(() => {
      el.shareToast.classList.remove('show');
    }, TOAST_SHORT_MS);
  } else {
    showToast(message, false, TOAST_SHORT_MS);
  }
}

function hideToast() {
  el.toast.classList.remove('show');
}

// ---------- Memory Management (RAM Guard) ----------
function pushHistory() {
  const snapshot = state.pages.map(p => ({ ...p }));
  state.history.push(snapshot);
  if (state.history.length > MAX_HISTORY) {
    state.history.shift();
    pruneUnusedSources();
  }
}

function pruneUnusedSources() {
  const alive = new Set();
  for (const p of state.pages) alive.add(p.sourceId);
  for (const snap of state.history) {
    for (const p of snap) alive.add(p.sourceId);
  }
  for (const [sid, src] of sourceStore.entries()) {
    if (!alive.has(sid)) {
      if (src.imgUrl) URL.revokeObjectURL(src.imgUrl);
      if (src.thumbUrls) {
        for (const u of src.thumbUrls.values()) {
          if (u && u.startsWith('blob:')) URL.revokeObjectURL(u);
        }
      }
      if (src.pdfJsDoc && typeof src.pdfJsDoc.destroy === 'function') {
        try { src.pdfJsDoc.destroy(); } catch {}
      }
      sourceStore.delete(sid);
    }
  }
}

function undo() {
  if (!state.history.length) return;
  state.pages = state.history.pop();
  hideToast();
  renderAll();
  pruneUnusedSources();
}

// ---------- Safe SVG DOM Builder ----------
const svgParser = new DOMParser();
function createSvgNode(svgType) {
  const markup = SVG_TEMPLATES[svgType] || SVG_TEMPLATES.scan;
  const doc = svgParser.parseFromString(markup, 'image/svg+xml');
  return document.importNode(doc.documentElement, true);
}

function buildSheetElement(page, idx, total, highResUrl) {
  const sheet = document.createElement('div');
  sheet.className = 'thumb-sheet' + (page.rotation ? ' rot-' + page.rotation : '');

  if (page.isDemo) {
    sheet.appendChild(createSvgNode(page.svgType));
  } else {
    const src = sourceStore.get(page.sourceId);
    const visualUrl = highResUrl || (src?.kind === 'image' ? src.imgUrl : src?.thumbUrls?.get(page.origPage));
    if (visualUrl) {
      const img = document.createElement('img');
      img.alt = getSourceName(page) + ' p.' + page.origPage;
      img.src = visualUrl;
      sheet.appendChild(img);
    } else {
      const ph = document.createElement('div');
      ph.className = 'thumb-placeholder';
      ph.textContent = 'p.' + page.origPage;
      sheet.appendChild(ph);
    }
  }

  if (state.watermarkEnabled && state.watermarkText.trim()) {
    const wmLayer = document.createElement('div');
    wmLayer.className = 'watermark-layer';
    const wmText = document.createElement('div');
    wmText.className = 'watermark-text';
    wmText.style.opacity = String(state.watermarkOpacity / 100);
    wmText.textContent = state.watermarkText.trim();
    wmLayer.appendChild(wmText);
    sheet.appendChild(wmLayer);
  }

  if (state.pageNumEnabled) {
    const pnLayer = document.createElement('div');
    pnLayer.className = 'pagenum-layer pos-' + state.pageNumPos;
    const span = document.createElement('span');
    span.textContent = formatPageNum(idx, total);
    pnLayer.appendChild(span);
    sheet.appendChild(pnLayer);
  }

  return sheet;
}

// ---------- Rendering ----------
function renderGrid() {
  const dict = t();
  const total = state.pages.length;
  el.pageGrid.replaceChildren();

  if (total === 0) {
    const empty = document.createElement('div');
    empty.className = 'empty-state';
    const icon = document.createElement('div');
    icon.className = 'empty-icon';
    icon.setAttribute('aria-hidden', 'true');
    const docSvg = svgParser.parseFromString(
      '<svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="9" y1="13" x2="15" y2="13"/><line x1="9" y1="17" x2="13" y2="17"/></svg>',
      'image/svg+xml'
    );
    icon.appendChild(document.importNode(docSvg.documentElement, true));
    const title = document.createElement('div');
    title.className = 'empty-title';
    title.textContent = dict.emptyTitle;
    const sub = document.createElement('div');
    sub.className = 'empty-sub';
    sub.textContent = dict.emptySub;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn btn-primary';
    btn.textContent = dict.emptyBtn;
    btn.addEventListener('click', resetDemo);
    empty.append(icon, title, sub, btn);
    el.pageGrid.appendChild(empty);
    return;
  }

  const frag = document.createDocumentFragment();
  state.pages.forEach((p, i) => {
    const card = document.createElement('article');
    card.className = 'page-card' + (p.selected ? ' selected' : '');
    card.draggable = true;
    card.dataset.id = p.id;
    card.dataset.index = String(i);

    // Header
    const head = document.createElement('div');
    head.className = 'card-head';

    const selectBtn = document.createElement('button');
    selectBtn.type = 'button';
    selectBtn.className = 'select-box';
    selectBtn.setAttribute('aria-pressed', p.selected ? 'true' : 'false');
    selectBtn.setAttribute('aria-label', '#' + (i + 1) + ' ' + getSourceName(p));
    selectBtn.addEventListener('click', e => {
      e.stopPropagation();
      p.selected = !p.selected;
      renderAll();
    });

    const checkUi = document.createElement('span');
    checkUi.className = 'checkbox-ui';
    checkUi.textContent = p.selected ? '✓' : '';

    const numPill = document.createElement('span');
    numPill.className = 'page-num-pill';
    numPill.textContent = '#' + String(i + 1).padStart(2, '0');

    selectBtn.append(checkUi, numPill);
    head.appendChild(selectBtn);

    if (p.rotation) {
      const rotBadge = document.createElement('span');
      rotBadge.className = 'rot-badge';
      rotBadge.textContent = p.rotation + '°';
      head.appendChild(rotBadge);
    }

    // Thumbnail stage
    const stage = document.createElement('div');
    stage.className = 'thumb-stage';
    stage.title = dict.previewTip;
    stage.appendChild(buildSheetElement(p, i + 1, total));
    stage.addEventListener('click', () => openPreview(p.id));

    const actions = document.createElement('div');
    actions.className = 'card-actions';

    const rotBtn = document.createElement('button');
    rotBtn.type = 'button';
    rotBtn.className = 'icon-btn';
    rotBtn.title = dict.rotateTip;
    rotBtn.setAttribute('aria-label', dict.rotateTip);
    rotBtn.textContent = '↻';
    rotBtn.addEventListener('click', e => {
      e.stopPropagation();
      rotatePage(p.id);
    });

    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'icon-btn danger';
    delBtn.title = dict.deleteTip;
    delBtn.setAttribute('aria-label', dict.deleteTip);
    delBtn.textContent = '×';
    delBtn.addEventListener('click', e => {
      e.stopPropagation();
      deletePage(p.id);
    });

    actions.append(rotBtn, delBtn);
    stage.appendChild(actions);

    // Footer
    const foot = document.createElement('div');
    foot.className = 'card-foot';

    const tag = document.createElement('div');
    tag.className = 'source-tag';
    tag.title = getSourceName(p) + ' (p.' + p.origPage + ')';

    const dot = document.createElement('span');
    dot.className = 'source-dot';
    dot.style.background = p.color;

    const sName = document.createElement('span');
    sName.className = 'source-name';
    sName.textContent = getSourceName(p);
    tag.append(dot, sName);

    const arrows = document.createElement('div');
    arrows.className = 'move-arrows';

    const leftBtn = document.createElement('button');
    leftBtn.type = 'button';
    leftBtn.className = 'arrow-mini';
    leftBtn.textContent = '‹';
    leftBtn.disabled = i === 0;
    leftBtn.setAttribute('aria-label', dict.moveLeftTip);
    leftBtn.addEventListener('click', e => {
      e.stopPropagation();
      movePage(i, i - 1);
    });

    const rightBtn = document.createElement('button');
    rightBtn.type = 'button';
    rightBtn.className = 'arrow-mini';
    rightBtn.textContent = '›';
    rightBtn.disabled = i === total - 1;
    rightBtn.setAttribute('aria-label', dict.moveRightTip);
    rightBtn.addEventListener('click', e => {
      e.stopPropagation();
      movePage(i, i + 1);
    });

    arrows.append(leftBtn, rightBtn);
    foot.append(tag, arrows);

    // Drag & Drop Reorder
    card.addEventListener('dragstart', e => {
      state.dragIndex = i;
      card.classList.add('dragging');
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/plain', String(i));
    });
    card.addEventListener('dragend', () => {
      card.classList.remove('dragging');
      state.dragIndex = null;
      el.pageGrid.querySelectorAll('.page-card').forEach(c => c.classList.remove('drag-over'));
    });
    card.addEventListener('dragover', e => {
      if (state.dragIndex === null) return;
      e.preventDefault();
      e.dataTransfer.dropEffect = 'move';
      if (i !== state.dragIndex) card.classList.add('drag-over');
    });
    card.addEventListener('dragleave', () => card.classList.remove('drag-over'));
    card.addEventListener('drop', e => {
      if (state.dragIndex === null) return;
      e.preventDefault();
      e.stopPropagation();
      card.classList.remove('drag-over');
      if (state.dragIndex !== i) movePage(state.dragIndex, i);
      state.dragIndex = null;
    });

    card.append(head, stage, foot);
    frag.appendChild(card);
  });

  // Trailing Add Card slot
  const addSlot = document.createElement('button');
  addSlot.type = 'button';
  addSlot.className = 'add-card';
  const addIcon = document.createElement('div');
  addIcon.className = 'add-card-icon';
  addIcon.textContent = '+';
  addIcon.style.fontSize = '24px';
  addIcon.style.fontWeight = '700';
  const addTitle = document.createElement('div');
  addTitle.className = 'add-card-title';
  addTitle.textContent = dict.addCardTitle;
  const addSub = document.createElement('div');
  addSub.className = 'add-card-sub';
  addSub.textContent = dict.addCardSub;
  addSlot.append(addIcon, addTitle, addSub);
  addSlot.addEventListener('click', () => el.fileInput.click());
  frag.appendChild(addSlot);

  el.pageGrid.appendChild(frag);
}

function renderSources() {
  const dict = t();
  const map = new Map();
  for (const p of state.pages) {
    if (!map.has(p.sourceId)) {
      map.set(p.sourceId, { id: p.sourceId, name: getSourceName(p), color: p.color, count: 0 });
    }
    map.get(p.sourceId).count++;
  }
  const list = Array.from(map.values());
  el.sourceCountBadge.textContent = list.length + ' ' + dict.filesUnit;
  el.fileList.replaceChildren();

  for (const f of list) {
    const pill = document.createElement('button');
    pill.type = 'button';
    pill.className = 'file-pill';

    const left = document.createElement('span');
    left.className = 'file-pill-left';
    const dot = document.createElement('span');
    dot.className = 'source-dot';
    dot.style.background = f.color;
    dot.style.width = '9px';
    dot.style.height = '9px';
    const name = document.createElement('span');
    name.className = 'file-pill-name';
    name.title = f.name;
    name.textContent = f.name;
    left.append(dot, name);

    const cnt = document.createElement('span');
    cnt.className = 'file-pill-count';
    cnt.textContent = f.count + ' ' + dict.pagesUnit;

    pill.append(left, cnt);
    pill.addEventListener('click', () => {
      const group = state.pages.filter(p => p.sourceId === f.id);
      const allSel = group.every(p => p.selected);
      for (const p of group) p.selected = !allSel;
      renderAll();
    });
    el.fileList.appendChild(pill);
  }
}

function renderBarAndToolbar() {
  const dict = t();
  const total = state.pages.length;
  const selCount = state.pages.filter(p => p.selected).length;

  el.btnUndo.disabled = state.history.length === 0;
  el.btnRotateSel.disabled = selCount === 0;
  el.btnDeleteSel.disabled = selCount === 0;
  el.btnClearSel.disabled = selCount === 0;

  el.barStatusMain.textContent = fmt(dict.barSummary, { total, sel: selCount });
  el.barStatusSub.textContent = fmt(dict.barSub, {
    pn: state.pageNumEnabled ? dict.onLabel : dict.offLabel,
    wm: state.watermarkEnabled ? dict.onLabel : dict.offLabel
  });
  el.btnExportSelected.textContent = selCount > 0
    ? fmt(dict.exportSelected, { n: selCount })
    : dict.exportSelectedEmpty;
  el.btnExportSelected.disabled = selCount === 0;

  el.btnExportAll.textContent = total > 0
    ? fmt(dict.exportAll, { n: total })
    : dict.exportAllEmpty;
  el.btnExportAll.disabled = total === 0;
}

function renderAll() {
  renderGrid();
  renderSources();
  renderBarAndToolbar();
}

// ---------- Page Mutations ----------
function rotatePage(id) {
  const p = state.pages.find(x => x.id === id);
  if (!p) return;
  pushHistory();
  p.rotation = (p.rotation + 90) % 360;
  renderAll();
  if (state.previewPageId === id) openPreview(id);
}

function deletePage(id) {
  const idx = state.pages.findIndex(x => x.id === id);
  if (idx === -1) return;
  pushHistory();
  state.pages.splice(idx, 1);
  if (state.previewPageId === id) closePreview();
  renderAll();
  showToast(fmt(t().toastDeleted, { idx: idx + 1 }), true);
}

function deleteSelectedPages() {
  const selCount = state.pages.filter(p => p.selected).length;
  if (!selCount) return;
  pushHistory();
  const previewRemoved = state.previewPageId && state.pages.some(p => p.id === state.previewPageId && p.selected);
  state.pages = state.pages.filter(p => !p.selected);
  if (previewRemoved) closePreview();
  renderAll();
  showToast(fmt(t().toastDeletedMulti, { n: selCount }), true);
}

function movePage(fromIdx, toIdx) {
  if (toIdx < 0 || toIdx >= state.pages.length || fromIdx === toIdx) return;
  pushHistory();
  const [moved] = state.pages.splice(fromIdx, 1);
  state.pages.splice(toIdx, 0, moved);
  renderAll();
}

function resetDemo() {
  pushHistory();
  state.pages = getInitialPages();
  state.outputNameTouched = false;
  el.outputNameInput.value = t().demoOutputName;
  renderAll();
  showToast(t().toastReset, false);
}

// ---------- Real Local File Import (PDF + Images) ----------
function isPdfBytes(bytes) {
  if (bytes.length < 5) return false;
  return bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46 && bytes[4] === 0x2D;
}

async function renderPdfPageDataUrl(pdfJsDoc, pageNum, maxWidth) {
  const page = await pdfJsDoc.getPage(pageNum);
  const baseViewport = page.getViewport({ scale: 1 });
  const scale = Math.min(2, maxWidth / Math.max(1, baseViewport.width));
  const viewport = page.getViewport({ scale });
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(viewport.width));
  canvas.height = Math.max(1, Math.round(viewport.height));
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  await page.render({ canvasContext: ctx, viewport }).promise;
  return canvas.toDataURL('image/jpeg', 0.86);
}

function loadImageDimensions(url) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve({ img, width: img.naturalWidth, height: img.naturalHeight });
    img.onerror = () => reject(new Error('Image decode failed'));
    img.src = url;
  });
}

async function convertImageToEmbeddablePng(img, width, height) {
  const maxSide = 2400;
  const scale = Math.min(1, maxSide / Math.max(width, height, 1));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error('Canvas conversion failed');
  return new Uint8Array(await blob.arrayBuffer());
}

async function handleLocalFiles(fileList) {
  const files = Array.from(fileList || []);
  if (!files.length) return;
  const dict = t();
  let importedPagesTotal = 0;
  const wasDemoOnly = state.pages.length > 0 && !hasImportedFiles();
  let clearedDemo = false;

  // Snapshot once before importing batch so user can undo the entire import (and restore demo if desired).
  const prevHistoryLen = state.history.length;
  pushHistory();

  function retireDemoPagesIfNeeded(firstRealFilename) {
    if (!state.outputNameTouched && !hasImportedFiles()) {
      const base = firstRealFilename.replace(/\.(pdf|jpe?g|png|webp|gif|bmp)$/i, '');
      el.outputNameInput.value = base + '_merged.pdf';
    }
    if (wasDemoOnly && !clearedDemo) {
      state.pages = [];
      clearedDemo = true;
    }
  }

  for (const file of files) {
    const color = SOURCE_PALETTE[state.colorCursor++ % SOURCE_PALETTE.length];
    const sourceId = 'src_' + (++state.nextUid);
    const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    const isImg = file.type.startsWith('image/') || /\.(jpe?g|png|webp|gif|bmp)$/i.test(file.name);

    try {
      if (isPdf) {
        showToast(fmt(dict.toastLoading, { name: file.name }), false);
        const rawBuf = await file.arrayBuffer();
        const bytes = new Uint8Array(rawBuf);
        if (!isPdfBytes(bytes)) {
          showBanner(fmt(dict.toastInvalid, { name: file.name }), true);
          continue;
        }
        if (typeof PDFLib === 'undefined') throw new Error('pdf-lib unavailable');

        // Parse with pdf-lib first (detects encryption cleanly).
        let libDoc;
        try {
          libDoc = await PDFLib.PDFDocument.load(bytes.slice(), { ignoreEncryption: false });
        } catch (err) {
          if (err && (err.name === 'EncryptedPDFError' || /encrypt/i.test(err.message || ''))) {
            showBanner(fmt(dict.toastEncrypted, { name: file.name }), true);
            continue;
          }
          throw err;
        }

        const pageCount = libDoc.getPageCount();
        const srcEntry = {
          kind: 'pdf',
          name: file.name,
          color,
          bytes,
          pdfJsDoc: null,
          thumbUrls: new Map()
        };
        sourceStore.set(sourceId, srcEntry);

        // If workspace only holds demo pages, retire them automatically on first real import.
        retireDemoPagesIfNeeded(file.name);

        const newPages = [];
        for (let idx = 0; idx < pageCount; idx++) {
          const libPage = libDoc.getPage(idx);
          const origRot = ((libPage.getRotation()?.angle || 0) % 360 + 360) % 360;
          newPages.push({
            id: 'p_' + (++state.nextUid),
            isDemo: false,
            sourceId,
            color,
            origPage: idx + 1,
            origRotation: origRot,
            rotation: 0,
            selected: false,
            svgType: null
          });
        }
        state.pages.push(...newPages);
        importedPagesTotal += pageCount;
        renderAll();

        if (state.pages.length > 80 || bytes.length > 50 * 1024 * 1024) {
          showBanner(fmt(dict.toastRamWarn, { n: state.pages.length }), false);
        }

        // Render thumbnails progressively with PDF.js (always pass a copy so worker never detaches srcEntry.bytes!)
        if (typeof pdfjsLib !== 'undefined') {
          try {
            const loadingTask = pdfjsLib.getDocument({ data: bytes.slice() });
            const pdfJsDoc = await loadingTask.promise;
            srcEntry.pdfJsDoc = pdfJsDoc;
            for (let pNum = 1; pNum <= pdfJsDoc.numPages; pNum++) {
              if (!sourceStore.has(sourceId)) break;
              try {
                const url = await renderPdfPageDataUrl(pdfJsDoc, pNum, THUMB_MAX_WIDTH);
                srcEntry.thumbUrls.set(pNum, url);
                if (pNum % 4 === 0 || pNum === pdfJsDoc.numPages) renderGrid();
              } catch {}
            }
            renderGrid();
          } catch {}
        }
      } else if (isImg) {
        const rawBuf = await file.arrayBuffer();
        const rawBytes = new Uint8Array(rawBuf);
        const blob = new Blob([rawBytes], { type: file.type || 'image/png' });
        const imgUrl = URL.createObjectURL(blob);
        try {
          const { img, width, height } = await loadImageDimensions(imgUrl);
          const lower = file.name.toLowerCase();
          const mime = file.type.toLowerCase();
          let imgBytes = rawBytes;
          let imgMime = 'image/png';
          if (mime === 'image/jpeg' || mime === 'image/jpg' || /\.jpe?g$/.test(lower)) {
            imgMime = 'image/jpeg';
          } else if (mime === 'image/png' || /\.png$/.test(lower)) {
            imgMime = 'image/png';
          } else {
            imgBytes = await convertImageToEmbeddablePng(img, width, height);
            imgMime = 'image/png';
          }

          sourceStore.set(sourceId, {
            kind: 'image',
            name: file.name,
            color,
            imgBytes,
            imgMime,
            imgUrl,
            width,
            height
          });

          retireDemoPagesIfNeeded(file.name);

          state.pages.push({
            id: 'p_' + (++state.nextUid),
            isDemo: false,
            sourceId,
            color,
            origPage: 1,
            origRotation: 0,
            rotation: 0,
            selected: false,
            svgType: null
          });
          importedPagesTotal += 1;
          renderAll();
        } catch (err) {
          URL.revokeObjectURL(imgUrl);
          throw err;
        }
      } else {
        showBanner(fmt(dict.toastInvalid, { name: file.name }), true);
      }
    } catch {
      showBanner(fmt(dict.toastInvalid, { name: file.name }), true);
    }
  }

  if (importedPagesTotal > 0) {
    if (clearedDemo) {
      showToast(fmt(dict.toastAddedReplacedDemo, { n: importedPagesTotal }), true);
    } else {
      showToast(fmt(dict.toastAdded, { n: importedPagesTotal }), false);
    }
  } else if (state.history.length > prevHistoryLen) {
    state.history.pop();
    renderBarAndToolbar();
  }
}

// ---------- Lightbox Preview ----------
async function openPreview(id) {
  const idx = state.pages.findIndex(p => p.id === id);
  if (idx === -1) return;
  const p = state.pages[idx];
  state.previewPageId = id;
  const dict = t();

  el.previewTitle.textContent = fmt(dict.previewHeader, { n: idx + 1 });
  el.previewSub.textContent = getSourceName(p) + ' · #' + p.origPage + (p.rotation ? ' (' + p.rotation + '°)' : '');
  el.previewPrevBtn.disabled = idx === 0;
  el.previewNextBtn.disabled = idx === state.pages.length - 1;
  el.previewStage.replaceChildren(buildSheetElement(p, idx + 1, state.pages.length));
  el.previewModal.classList.add('open');

  // Upgrade to higher-resolution render for real PDFs if PDF.js doc is ready.
  if (!p.isDemo) {
    const src = sourceStore.get(p.sourceId);
    if (src?.kind === 'pdf' && src.pdfJsDoc) {
      try {
        const hiUrl = await renderPdfPageDataUrl(src.pdfJsDoc, p.origPage, PREVIEW_MAX_WIDTH);
        if (state.previewPageId === id) {
          el.previewStage.replaceChildren(buildSheetElement(p, idx + 1, state.pages.length, hiUrl));
        }
      } catch {}
    }
  }
}

function closePreview() {
  state.previewPageId = null;
  el.previewModal.classList.remove('open');
}

// ---------- Real PDF Synthesis via pdf-lib ----------
async function rasterizeDemoSvgToPngBytes(svgType) {
  const svgStr = SVG_TEMPLATES[svgType] || SVG_TEMPLATES.scan;
  const dataUri = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgStr);
  const { img } = await loadImageDimensions(dataUri);
  const canvas = document.createElement('canvas');
  canvas.width = 840;
  canvas.height = 1188;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error('Demo SVG render failed');
  return new Uint8Array(await blob.arrayBuffer());
}

function isWinAnsi(text) {
  return /^[\x20-\x7E]+$/.test(text);
}

// Render any Unicode/CJK watermark cleanly to a transparent high-DPI PNG stamp (zero font bloat).
async function buildWatermarkPngStamp(text, opacity) {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  const fontSize = 54;
  ctx.font = '800 ' + fontSize + 'px system-ui, -apple-system, "Segoe UI", "Noto Sans TC", "PingFang TC", "Microsoft JhengHei", sans-serif';
  const metrics = ctx.measureText(text);
  const padX = 28;
  const padY = 18;
  const boxW = Math.ceil(metrics.width + padX * 2);
  const boxH = Math.ceil(fontSize + padY * 2);
  const diag = Math.ceil(Math.hypot(boxW, boxH) + 32);

  canvas.width = diag;
  canvas.height = diag;
  ctx.translate(diag / 2, diag / 2);
  ctx.rotate((-32 * Math.PI) / 180);
  ctx.globalAlpha = opacity;
  ctx.strokeStyle = '#E11D48';
  ctx.fillStyle = '#E11D48';
  ctx.lineWidth = 5;
  ctx.strokeRect(-boxW / 2, -boxH / 2, boxW, boxH);
  ctx.font = '800 ' + fontSize + 'px system-ui, -apple-system, "Segoe UI", "Noto Sans TC", "PingFang TC", "Microsoft JhengHei", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 0, 2);

  const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
  return {
    bytes: new Uint8Array(await blob.arrayBuffer()),
    width: diag,
    height: diag
  };
}

// Draw upright page number at visual bottom center/right accounting for PDF page /Rotate.
function drawRotatedPageNumber(pdfPage, label, font, fontSize, pos, totalRot) {
  const { width: w, height: h } = pdfPage.getSize();
  const rot = ((totalRot % 360) + 360) % 360;
  const textW = font.widthOfTextAtSize(label, fontSize);
  const pad = 20;
  const bgPadX = 6;
  const bgPadY = 3;
  const pillW = textW + bgPadX * 2;
  const pillH = fontSize + bgPadY * 2;
  const rgbInk = PDFLib.rgb(0.20, 0.25, 0.33);
  const rgbBg = PDFLib.rgb(1, 1, 1);

  if (rot === 0) {
    const x = pos === 'right' ? w - pad - textW : (w - textW) / 2;
    const y = pad;
    pdfPage.drawRectangle({ x: x - bgPadX, y: y - bgPadY, width: pillW, height: pillH, color: rgbBg, opacity: 0.85 });
    pdfPage.drawText(label, { x, y, size: fontSize, font, color: rgbInk });
  } else if (rot === 90) {
    // Visual width = h, visual bottom runs along unrotated +x edge (x = w - pad).
    const x = w - pad;
    const y = pos === 'right' ? pad + textW : (h + textW) / 2;
    pdfPage.drawRectangle({ x: x - bgPadY, y: y + bgPadX - pillW, width: pillH, height: pillW, color: rgbBg, opacity: 0.85 });
    pdfPage.drawText(label, { x, y, size: fontSize, font, color: rgbInk, rotate: PDFLib.degrees(-90) });
  } else if (rot === 180) {
    const x = pos === 'right' ? pad + textW : (w + textW) / 2;
    const y = h - pad;
    pdfPage.drawRectangle({ x: x + bgPadX - pillW, y: y + bgPadY - pillH, width: pillW, height: pillH, color: rgbBg, opacity: 0.85 });
    pdfPage.drawText(label, { x, y, size: fontSize, font, color: rgbInk, rotate: PDFLib.degrees(180) });
  } else if (rot === 270) {
    const x = pad;
    const y = pos === 'right' ? h - pad - textW : (h - textW) / 2;
    pdfPage.drawRectangle({ x: x + bgPadY - pillH, y: y - bgPadX, width: pillH, height: pillW, color: rgbBg, opacity: 0.85 });
    pdfPage.drawText(label, { x, y, size: fontSize, font, color: rgbInk, rotate: PDFLib.degrees(90) });
  }
}

// Draw centered upright watermark stamp accounting for PDF page /Rotate.
function drawWatermarkOnPage(pdfPage, wmText, wmOpacity, wmFont, wmPngEmbed, totalRot) {
  const { width: w, height: h } = pdfPage.getSize();
  const rot = ((totalRot % 360) + 360) % 360;
  const visW = (rot === 90 || rot === 270) ? h : w;
  const visH = (rot === 90 || rot === 270) ? w : h;

  if (wmPngEmbed) {
    const maxStamp = Math.min(visW, visH) * 0.78;
    const scale = maxStamp / Math.max(wmPngEmbed.width, wmPngEmbed.height, 1);
    const drawW = wmPngEmbed.width * scale;
    const drawH = wmPngEmbed.height * scale;
    const cx = w / 2;
    const cy = h / 2;
    // Rotate image to stay upright relative to viewer rotation.
    const rad = (-rot * Math.PI) / 180;
    const dx = -drawW / 2;
    const dy = -drawH / 2;
    const rx = dx * Math.cos(rad) - dy * Math.sin(rad);
    const ry = dx * Math.sin(rad) + dy * Math.cos(rad);
    pdfPage.drawImage(wmPngEmbed, {
      x: cx + rx,
      y: cy + ry,
      width: drawW,
      height: drawH,
      rotate: PDFLib.degrees(-rot)
    });
    return;
  }

  // Vector ASCII watermark
  const baseSize = Math.max(18, Math.min(44, (visW * 0.65) / Math.max(wmText.length * 0.62, 1)));
  const tw = wmFont.widthOfTextAtSize(wmText, baseSize);
  const angleDeg = 32 - rot;
  const rad = (angleDeg * Math.PI) / 180;
  const color = PDFLib.rgb(0.88, 0.11, 0.28);
  const cx = w / 2;
  const cy = h / 2;
  const dx = -tw / 2;
  const dy = -baseSize * 0.32;
  const x = cx + dx * Math.cos(rad) - dy * Math.sin(rad);
  const y = cy + dx * Math.sin(rad) + dy * Math.cos(rad);
  pdfPage.drawText(wmText, {
    x, y, size: baseSize, font: wmFont, color, opacity: wmOpacity, rotate: PDFLib.degrees(angleDeg)
  });
}

async function runLocalExport(onlySelected) {
  const targetPages = onlySelected ? state.pages.filter(p => p.selected) : state.pages;
  if (!targetPages.length) return;
  if (typeof PDFLib === 'undefined') {
    showToast(fmt(t().toastExportFail, { msg: 'pdf-lib unavailable' }), false);
    return;
  }

  const dict = t();
  let rawName = sanitizeFilename(el.outputNameInput.value);
  if (onlySelected) rawName = rawName.replace(/\.pdf$/i, '_extract_' + targetPages.length + 'p.pdf');

  el.exportModalTitle.textContent = dict.modalSynthTitle;
  el.exportProgressArea.hidden = false;
  el.exportDoneArea.hidden = true;
  el.downloadNote.hidden = true;
  el.btnTriggerDownload.textContent = dict.downloadBtn;
  el.exportProgressFill.style.width = '5%';
  el.exportPctText.textContent = '5%';
  el.exportStageText.textContent = dict.stage1;
  el.exportModal.classList.add('open');

  const startTs = performance.now();
  try {
    await tick();
    const outDoc = await PDFLib.PDFDocument.create();
    outDoc.setCreator('Local PDF Forge');
    outDoc.setProducer('pdf-lib (100% client-side)');

    const helv = state.pageNumEnabled ? await outDoc.embedFont(PDFLib.StandardFonts.Helvetica) : null;
    const wmText = state.watermarkEnabled ? state.watermarkText.trim() : '';
    const wmOpacity = state.watermarkOpacity / 100;
    let wmFont = null;
    let wmPngEmbed = null;
    if (wmText) {
      if (isWinAnsi(wmText)) {
        wmFont = await outDoc.embedFont(PDFLib.StandardFonts.HelveticaBold);
      } else {
        const stamp = await buildWatermarkPngStamp(wmText, wmOpacity);
        wmPngEmbed = await outDoc.embedPng(stamp.bytes);
      }
    }

    // Cache loaded source pdf-lib docs & demo SVG PNGs within this single export run.
    const libDocCache = new Map();
    const demoPngCache = new Map();
    const total = targetPages.length;

    for (let i = 0; i < total; i++) {
      const p = targetPages[i];
      const pct = Math.min(92, Math.round(10 + ((i + 1) / total) * 80));
      el.exportProgressFill.style.width = pct + '%';
      el.exportPctText.textContent = pct + '%';
      el.exportStageText.textContent = fmt(dict.stage2, { i: i + 1, n: total });
      await tick();

      let outPage;
      let totalRot = 0;

      if (p.isDemo) {
        let embedded = demoPngCache.get(p.svgType);
        if (!embedded) {
          const pngBytes = await rasterizeDemoSvgToPngBytes(p.svgType);
          embedded = await outDoc.embedPng(pngBytes);
          demoPngCache.set(p.svgType, embedded);
        }
        outPage = outDoc.addPage([A4_W, A4_H]);
        outPage.drawImage(embedded, { x: 0, y: 0, width: A4_W, height: A4_H });
        totalRot = p.rotation;
        if (totalRot) outPage.setRotation(PDFLib.degrees(totalRot));
      } else {
        const src = sourceStore.get(p.sourceId);
        if (!src) continue;
        if (src.kind === 'pdf') {
          let srcLib = libDocCache.get(p.sourceId);
          if (!srcLib) {
            srcLib = await PDFLib.PDFDocument.load(src.bytes.slice());
            libDocCache.set(p.sourceId, srcLib);
          }
          const [copied] = await outDoc.copyPages(srcLib, [p.origPage - 1]);
          outPage = outDoc.addPage(copied);
          totalRot = ((p.origRotation + p.rotation) % 360 + 360) % 360;
          if (totalRot !== p.origRotation) outPage.setRotation(PDFLib.degrees(totalRot));
        } else {
          const embedded = src.imgMime === 'image/jpeg'
            ? await outDoc.embedJpg(src.imgBytes)
            : await outDoc.embedPng(src.imgBytes);
          const isLandscape = src.width > src.height;
          const pageW = isLandscape ? A4_H : A4_W;
          const pageH = isLandscape ? A4_W : A4_H;
          const margin = 20;
          const scale = Math.min((pageW - margin * 2) / src.width, (pageH - margin * 2) / src.height);
          const drawW = src.width * scale;
          const drawH = src.height * scale;
          outPage = outDoc.addPage([pageW, pageH]);
          outPage.drawImage(embedded, {
            x: (pageW - drawW) / 2,
            y: (pageH - drawH) / 2,
            width: drawW,
            height: drawH
          });
          totalRot = p.rotation;
          if (totalRot) outPage.setRotation(PDFLib.degrees(totalRot));
        }
      }

      if (wmText) {
        drawWatermarkOnPage(outPage, wmText, wmOpacity, wmFont, wmPngEmbed, totalRot);
      }
      if (state.pageNumEnabled && helv) {
        drawRotatedPageNumber(outPage, formatPageNum(i + 1, total), helv, 10, state.pageNumPos, totalRot);
      }
    }

    el.exportProgressFill.style.width = '96%';
    el.exportPctText.textContent = '96%';
    el.exportStageText.textContent = dict.stage3;
    await tick();

    const pdfBytes = await outDoc.save();
    const blob = new Blob([pdfBytes], { type: 'application/pdf' });
    if (state.lastExportBlobUrl) URL.revokeObjectURL(state.lastExportBlobUrl);
    state.lastExportBlobUrl = URL.createObjectURL(blob);
    state.lastExportFilename = rawName;

    const elapsedMs = Math.max(1, Math.round(performance.now() - startTs));
    el.exportProgressFill.style.width = '100%';
    el.exportPctText.textContent = '100%';
    el.exportModalTitle.textContent = dict.modalDoneTitle;
    el.sumPagesVal.textContent = total + ' ' + dict.pagesUnit;
    el.sumTimeVal.textContent = elapsedMs + ' ms';
    el.sumSizeVal.textContent = formatBytes(blob.size);
    el.sumFileName.textContent = rawName;

    el.exportProgressArea.hidden = true;
    el.exportDoneArea.hidden = false;
    triggerDownload();
  } catch (err) {
    el.exportModal.classList.remove('open');
    showBanner(fmt(dict.toastExportFail, { msg: err?.message || 'Error' }), true);
  }
}

function triggerDownload() {
  if (!state.lastExportBlobUrl) return;
  const a = document.createElement('a');
  a.href = state.lastExportBlobUrl;
  a.download = state.lastExportFilename || 'merged.pdf';
  document.body.appendChild(a);
  a.click();
  a.remove();
  el.downloadNote.hidden = false;
  el.btnTriggerDownload.textContent = t().downloadAgainBtn;
}

// ---------- R053 Share Link (Help Dialog) ----------
async function shareTool() {
  const dict = t();
  try {
    if (typeof navigator.share === 'function') {
      await navigator.share({ title: dict.shareTitle, text: dict.shareText, url: PUBLIC_SHARE_URL });
      return;
    }
  } catch (err) {
    if (err && err.name === 'AbortError') return;
  }
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(PUBLIC_SHARE_URL);
      showShareToast(dict.shareCopied);
      return;
    }
  } catch {}
  if (el.shareFallbackDialog && el.shareFallbackUrl) {
    el.shareFallbackUrl.value = PUBLIC_SHARE_URL;
    if (!el.shareFallbackDialog.open) el.shareFallbackDialog.showModal();
    el.shareFallbackUrl.focus();
    el.shareFallbackUrl.select();
  }
}

// ---------- Wire Up Events ----------
el.version.textContent = typeof RELEASE === 'string' ? RELEASE : 'v002';
el.help.addEventListener('click', () => {
  if (!el.helpDialog.open) el.helpDialog.showModal();
});
el.helpDialog.addEventListener('close', () => {
  if (el.shareToast) el.shareToast.classList.remove('show');
});
el.shareToolBtn.addEventListener('click', shareTool);
if (el.shareFallbackDone && el.shareFallbackDialog) {
  el.shareFallbackDone.addEventListener('click', () => el.shareFallbackDialog.close());
}
if (el.shareFallbackDialog) {
  el.shareFallbackDialog.addEventListener('click', e => {
    if (e.target === el.shareFallbackDialog) el.shareFallbackDialog.close();
  });
}

if (el.fatalReloadBtn) {
  el.fatalReloadBtn.addEventListener('click', () => { history.go(0); });
}
if (el.fatalResetBtn) {
  el.fatalResetBtn.addEventListener('click', () => {
    try { localStorage.removeItem(STORAGE_PREFS_KEY); } catch {}
    try { localStorage.removeItem(STORAGE_LANG_KEY); } catch {}
    history.go(0);
  });
}
if (el.fatalDismissBtn) {
  el.fatalDismissBtn.addEventListener('click', () => { el.fatalFallback.hidden = true; });
}

el.btnSelectAll.addEventListener('click', () => {
  for (const p of state.pages) p.selected = true;
  renderAll();
});
el.btnClearSel.addEventListener('click', () => {
  for (const p of state.pages) p.selected = false;
  renderAll();
});
el.btnRotateSel.addEventListener('click', () => {
  const sel = state.pages.filter(p => p.selected);
  if (!sel.length) return;
  pushHistory();
  for (const p of sel) p.rotation = (p.rotation + 90) % 360;
  renderAll();
});
el.btnDeleteSel.addEventListener('click', deleteSelectedPages);
el.btnUndo.addEventListener('click', undo);
el.toastUndoBtn.addEventListener('click', undo);
el.btnResetDemo.addEventListener('click', resetDemo);
el.btnUploadReal.addEventListener('click', () => el.fileInput.click());
el.miniDropzone.addEventListener('click', () => el.fileInput.click());
el.fileInput.addEventListener('change', e => {
  handleLocalFiles(e.target.files);
  e.target.value = '';
});

// External File Drag & Drop onto workspace
let dragDepth = 0;
window.addEventListener('dragenter', e => {
  if (state.dragIndex !== null) return;
  if (e.dataTransfer && Array.from(e.dataTransfer.types).includes('Files')) {
    dragDepth++;
    el.workspace.classList.add('file-drag-over');
  }
});
window.addEventListener('dragleave', () => {
  if (dragDepth > 0) dragDepth--;
  if (dragDepth === 0) el.workspace.classList.remove('file-drag-over');
});
window.addEventListener('dragover', e => {
  if (state.dragIndex === null && e.dataTransfer && Array.from(e.dataTransfer.types).includes('Files')) {
    e.preventDefault();
  }
});
window.addEventListener('drop', e => {
  if (state.dragIndex !== null) return;
  if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length) {
    e.preventDefault();
    dragDepth = 0;
    el.workspace.classList.remove('file-drag-over');
    handleLocalFiles(e.dataTransfer.files);
  }
});

// Inspector controls
el.togglePageNum.addEventListener('change', e => {
  state.pageNumEnabled = e.target.checked;
  el.pageNumBox.classList.toggle('hidden', !state.pageNumEnabled);
  savePrefs();
  renderAll();
});

document.querySelectorAll('#pageNumFormats .chip').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('#pageNumFormats .chip').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    state.pageNumFormat = btn.dataset.fmt;
    savePrefs();
    renderAll();
  });
});

document.querySelectorAll('#pageNumPos .chip').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('#pageNumPos .chip').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    state.pageNumPos = btn.dataset.pos;
    savePrefs();
    renderAll();
  });
});

el.toggleWatermark.addEventListener('change', e => {
  state.watermarkEnabled = e.target.checked;
  el.watermarkBox.classList.toggle('hidden', !state.watermarkEnabled);
  renderAll();
});

el.watermarkInput.addEventListener('input', e => {
  state.watermarkText = e.target.value;
  renderGrid();
});

document.querySelectorAll('#wmPresets .chip').forEach(btn => {
  btn.addEventListener('click', () => {
    const idx = Number(btn.dataset.preset);
    const val = t().wmPresets?.[idx];
    if (!val) return;
    state.watermarkText = val;
    el.watermarkInput.value = val;
    if (!state.watermarkEnabled) {
      state.watermarkEnabled = true;
      el.toggleWatermark.checked = true;
      el.watermarkBox.classList.remove('hidden');
    }
    renderAll();
  });
});

el.wmOpacityRange.addEventListener('input', e => {
  state.watermarkOpacity = Number(e.target.value);
  el.wmOpacityVal.textContent = state.watermarkOpacity + '%';
  renderGrid();
});

el.outputNameInput.addEventListener('input', () => {
  state.outputNameTouched = true;
});

function setMobileInspectorOpen(open) {
  el.inspector.classList.toggle('mobile-open', open);
  if (el.inspectorBackdrop) el.inspectorBackdrop.hidden = !open;
  el.btnMobileInspector.setAttribute('aria-expanded', open ? 'true' : 'false');
}

el.btnMobileInspector.addEventListener('click', () => {
  setMobileInspectorOpen(!el.inspector.classList.contains('mobile-open'));
});
if (el.closeMobileInspector) {
  el.closeMobileInspector.addEventListener('click', () => setMobileInspectorOpen(false));
}
if (el.inspectorBackdrop) {
  el.inspectorBackdrop.addEventListener('click', () => setMobileInspectorOpen(false));
}

// Export buttons & modals
el.btnExportAll.addEventListener('click', () => runLocalExport(false));
el.btnExportSelected.addEventListener('click', () => runLocalExport(true));
el.closeExportModal.addEventListener('click', () => el.exportModal.classList.remove('open'));
el.btnCloseDone.addEventListener('click', () => el.exportModal.classList.remove('open'));
el.exportModal.addEventListener('click', e => {
  if (e.target === el.exportModal && !el.exportDoneArea.hidden) el.exportModal.classList.remove('open');
});
el.btnTriggerDownload.addEventListener('click', triggerDownload);

// Preview modal
el.closePreviewModal.addEventListener('click', closePreview);
el.previewModal.addEventListener('click', e => { if (e.target === el.previewModal) closePreview(); });
el.previewRotateBtn.addEventListener('click', () => { if (state.previewPageId) rotatePage(state.previewPageId); });
el.previewDeleteBtn.addEventListener('click', () => { if (state.previewPageId) deletePage(state.previewPageId); });
el.previewPrevBtn.addEventListener('click', () => {
  const idx = state.pages.findIndex(p => p.id === state.previewPageId);
  if (idx > 0) openPreview(state.pages[idx - 1].id);
});
el.previewNextBtn.addEventListener('click', () => {
  const idx = state.pages.findIndex(p => p.id === state.previewPageId);
  if (idx >= 0 && idx < state.pages.length - 1) openPreview(state.pages[idx + 1].id);
});

// Trust modal
el.trustBtn.addEventListener('click', () => el.trustModal.classList.add('open'));
el.closeTrustModal.addEventListener('click', () => el.trustModal.classList.remove('open'));
el.okTrustModal.addEventListener('click', () => el.trustModal.classList.remove('open'));
el.trustModal.addEventListener('click', e => { if (e.target === el.trustModal) el.trustModal.classList.remove('open'); });

// Keyboard shortcuts
window.addEventListener('keydown', e => {
  const active = document.activeElement;
  const tag = active?.tagName;
  const inField = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || Boolean(active?.isContentEditable);

  const modalOpen = el.helpDialog.open || el.previewModal.classList.contains('open') ||
    el.exportModal.classList.contains('open') || el.trustModal.classList.contains('open');

  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !inField) {
    e.preventDefault();
    undo();
    return;
  }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'a' && !inField && !modalOpen && state.pages.length > 0) {
    e.preventDefault();
    for (const p of state.pages) p.selected = true;
    renderAll();
    return;
  }
  if ((e.key === 'Delete' || e.key === 'Backspace') && !e.ctrlKey && !e.metaKey && !e.altKey && !inField && !modalOpen) {
    if (state.pages.some(p => p.selected)) {
      e.preventDefault();
      deleteSelectedPages();
    }
    return;
  }
  if (e.key === '?' && !e.ctrlKey && !e.metaKey && !e.altKey && !inField && !modalOpen) {
    e.preventDefault();
    el.helpDialog.showModal();
    return;
  }
  if (el.previewModal.classList.contains('open') && !inField) {
    if (e.key === 'ArrowLeft') {
      const idx = state.pages.findIndex(p => p.id === state.previewPageId);
      if (idx > 0) { e.preventDefault(); openPreview(state.pages[idx - 1].id); }
      return;
    }
    if (e.key === 'ArrowRight') {
      const idx = state.pages.findIndex(p => p.id === state.previewPageId);
      if (idx >= 0 && idx < state.pages.length - 1) { e.preventDefault(); openPreview(state.pages[idx + 1].id); }
      return;
    }
  }
  if (e.key === 'Escape') {
    closePreview();
    el.exportModal.classList.remove('open');
    el.trustModal.classList.remove('open');
    setMobileInspectorOpen(false);
  }
});

// Boot
setupLanguageDropdown();
