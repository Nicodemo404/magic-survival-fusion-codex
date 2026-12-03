// Magic Survival — Fusion Codex (v0.9941): Constants, icons, escaping, mechanic highlighting, PWA detection, shared state and toasts.
// --- Constants & Storage Keys ---
const STORAGE_KEYS = {
  PINNED: 'ms_codex_v1_pinned',
  CHECKLIST: 'ms_codex_v1_checklist',
  IOS_DISMISSED: 'ms_codex_v1_ios_dismissed',
  INSTALL_DISMISSED: 'ms_codex_v1_install_dismissed',
  INSTALLED: 'ms_codex_v1_installed',
  DOMAIN_OF_POWER: 'ms_codex_v1_domain_of_power',
  PLANNER_VIEW: 'ms_codex_v1_planner_view'
};

const CACHE_PREFIX = 'ms-codex-v'; // only this app's caches; the Persian copy on the same origin uses 'ms-codex-fa-'
const CURRENT_CACHE_NAME = 'ms-codex-v09941-v25';
// Must match the APP_SHELL list length in sw.js (each combination adds 1 thumb + 1 card on top).
const APP_SHELL_ASSET_COUNT = 38;

// --- Build Planner Slot Rules ---
const BASE_SLOT_LEVELS = [25, 50, 75];
const GOC_ID = 'gate_of_creation'; // "Gain 2 more Magic Combination chance."
const GOC_BONUS_SLOTS = 2;
const DOP_ARTIFACT_ID = 'domain_of_power'; // Special artifact: "Gain 1 more Magic Combination chance."
const DOP_BONUS_SLOTS = 1;
const OVERMIND_ID = 'overmind';
const SHIELD_ID = 'shield';
const CATEGORY_LABELS = { aoe: 'AoE', nuke: 'Nuke', support: 'Support' };
const RARITY_ORDER = ['Normal', 'Rare', 'Epic', 'Special', 'Legendary'];

// --- Minimalist Chalk-Ink SVG Icons with Explicit Dimensions (ZERO Emojis) ---
const ICONS = {
  star: '<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5l2.6 5.3 5.9.9-4.25 4.1 1 5.8L12 16.9l-5.25 2.7 1-5.8L3.5 9.7l5.9-.9z"/></svg>',
  arrowUp: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M5 12l7-7 7 7"/></svg>',
  arrowDown: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14M19 12l-7 7-7-7"/></svg>',
  heptagram: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10.5" stroke-width="1.2" opacity="0.6"/><path d="M 12 2.5 L 16.12 20.56 L 4.57 6.08 L 21.26 14.11 L 2.74 14.11 L 19.43 6.08 L 7.88 20.56 Z"/></svg>',
  all: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="4"/></svg>',
  lightning: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>',
  fire: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2c-1.5 3-4 5-4 9 0 3.3 2.7 6 6 6s6-2.7 6-6c0-2-1-4-2-5-.5 2-2 3-3 3-1 0-2-.5-2-1.5 0-1.5 1-3.5 2-4.5-1.5.5-2.5 1.5-3 3z"/></svg>',
  ice: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2v20M2 12h20M5 5l14 14M19 5L5 19"/></svg>',
  arcane: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2l2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5L12 2z"/></svg>',
  storm: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9.59 4.59A2 2 0 1 1 11 8H2m10.59 11.41A2 2 0 1 0 14 16H2m15.73-8.27A2.5 2.5 0 1 1 19.5 12H2"/></svg>',
  cosmic: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="5"/><path d="M3.5 15.5C5 18 8 20 12 20s8.5-3 8.5-8c0-3.5-2-6.5-5.5-8"/></svg>',
  void: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2L2 12l10 10 10-10L12 2z"/><circle cx="12" cy="12" r="3"/></svg>',
  pin: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/></svg>',
  check: '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>',
  copy: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>',
  share: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/></svg>',
  chevronLeft: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 6 9 12 15 18"/></svg>',
  chevronRight: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 6 15 12 9 18"/></svg>',
  chevronDown: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>',
  chevronUp: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="18 15 12 9 6 15"/></svg>',
  zoom: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/><line x1="11" y1="8" x2="11" y2="14"/><line x1="8" y1="11" x2="14" y2="11"/></svg>',
  warning: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>',
  close: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>',
  appBadge: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="2" width="14" height="20" rx="2" ry="2"/><line x1="12" y1="18" x2="12.01" y2="18"/></svg>'
};

// --- Strict HTML Escaping ---
function escapeHtml(str) {
  if (typeof str !== 'string') return '';
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// --- High-Value In-Game Mechanic Highlighting ---
function highlightMechanicText(rawText) {
  if (typeof rawText !== 'string' || !rawText) return '';
  // Matches multipliers/numbers (+50%, 1%, 12X, 0.15s, 24 times, 1-9X, 3~7 times, 7×)
  // and core game terms (Damage Multiplier, Cooldown, Duration, Size, Attack Count, etc.)
  // '%' and '×' are non-word chars, so they must not be followed by \b (that dropped the sign, e.g. "1%" -> "1").
  const pattern = /(\b\d+(?:\.\d+)?(?:[-~]\d+(?:\.\d+)?)?(?:[%×]|(?:s|X|x)?(?:\s*times)?\b)|\b[+-]?\d+(?:\.\d+)?%?\b|\b(?:Damage Multiplier|Attack Count|Rotation Speed|Critical Rate|Critical Strike|Knocked Back|Damage|Cooldown|Duration|Size|Freeze|Freezes|Stun|Stuns|Staggered|Revival|Pierce|Projectiles|Satellite|Spread)\b)/gi;

  let lastIndex = 0;
  let out = '';
  let match;

  while ((match = pattern.exec(rawText)) !== null) {
    const matchIndex = match.index;
    const matchText = match[0];

    if (matchIndex > lastIndex) {
      out += escapeHtml(rawText.slice(lastIndex, matchIndex));
    }

    // Don't wrap single isolated digits like "every 6th hit" or bare small numbers without context (< 10)
    if (/^\d+$/.test(matchText) && parseInt(matchText, 10) < 10) {
      out += escapeHtml(matchText);
    } else {
      out += `<span class="mech-hl">${escapeHtml(matchText)}</span>`;
    }

    lastIndex = pattern.lastIndex;
  }

  if (lastIndex < rawText.length) {
    out += escapeHtml(rawText.slice(lastIndex));
  }

  return out;
}

// --- Standalone / PWA Mode Detection (Comprehensive) ---
function isStandaloneApp() {
  return Boolean(
    (window.matchMedia && (
      window.matchMedia('(display-mode: standalone)').matches ||
      window.matchMedia('(display-mode: fullscreen)').matches ||
      window.matchMedia('(display-mode: minimal-ui)').matches
    )) ||
    window.navigator.standalone === true ||
    (document.referrer && document.referrer.startsWith('android-app://')) ||
    localStorage.getItem(STORAGE_KEYS.INSTALLED) === '1'
  );
}

function shouldShowInstallBanner() {
  if (isStandaloneApp()) return false;
  if (localStorage.getItem(STORAGE_KEYS.INSTALL_DISMISSED) === '1') return false;
  return true;
}

// --- Global Application State ---
const state = {
  db: null,
  taxonomy: null,
  classesData: null,
  artifactsData: null,
  magicsData: null,
  statsData: null,
  detailHistory: [], // Back stack for the detail sheets
  specialRecipe: {}, // pseudo recipe ids of rule combinations (Deus Ex Machina): name + where they link
  currentView: null,
  comboMap: new Map(),
  magicMap: new Map(),
  elementMap: new Map(),
  artifactMap: new Map(),
  synergyMap: new Map(),
  classMap: new Map(),
  subjectMap: new Map(),

  activeTab: 'combinator',
  filtersDrawerOpen: false,

  pinned: [], // combo IDs: 3 base slots, +2 with Gate of Creation, +1 with Domain of Power (max 6)
  domainOfPower: false, // Domain of Power artifact owned in the planned run
  pinnedStripInView: true, // the Combinator's "Your Build" strip is on screen (dock stays hidden)
  checklist: {}, // { "magicId:attribute": true }
  artifactIndex: { query: '', rarity: 'all' },

  filters: {
    slot1: '',
    slot1Attr: '',
    slot2: '',
    slot2Attr: '',
    element: 'all',
    functional: new Set(),
    category: 'all',
    search: '',
    hideConflicts: false,
    partnerFor: ''
  },

  activeModalCombo: null,
  deferredInstallPrompt: null
};

// --- Toast Notification System ---
function showToast(message, type = 'info') {
  const container = document.getElementById('toast-container');
  if (!container) return;

  const toast = document.createElement('div');
  toast.className = `toast ${type}`;

  let iconSvg = ICONS.heptagram;
  if (type === 'success') iconSvg = ICONS.check;
  else if (type === 'warning' || type === 'error') iconSvg = ICONS.warning;

  toast.innerHTML = `${iconSvg}<span>${escapeHtml(message)}</span>`;
  container.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(8px)';
    toast.style.transition = 'opacity 0.2s ease, transform 0.2s ease';
    setTimeout(() => {
      if (toast.parentNode) toast.parentNode.removeChild(toast);
    }, 200);
  }, 2800);
}

export {
  APP_SHELL_ASSET_COUNT,
  BASE_SLOT_LEVELS,
  CACHE_PREFIX,
  CATEGORY_LABELS,
  CURRENT_CACHE_NAME,
  DOP_BONUS_SLOTS,
  GOC_BONUS_SLOTS,
  GOC_ID,
  ICONS,
  OVERMIND_ID,
  RARITY_ORDER,
  SHIELD_ID,
  STORAGE_KEYS,
  escapeHtml,
  highlightMechanicText,
  isStandaloneApp,
  shouldShowInstallBanner,
  showToast,
  state,
};
