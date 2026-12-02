// Magic Survival — Fusion Codex (v0.9941): Event wiring and app bootstrap (entry point).

import { STORAGE_KEYS, shouldShowInstallBanner, showToast, state } from './state.js';
import { isRuleCombo, loadPersistedState, setDomainOfPower } from './build.js';
import { observePinnedStrip, populateMagicDropdowns, renderAttributeChips, renderCombinations, renderFiltersDrawer, resetAllFilters, switchTab, updateDock } from './combinator.js';
import { copyShareUrl, exportRedditMarkdown, initPlannerTabs, renderPlanner, resetChecklist } from './planner.js';
import { closeInspectorModal, closeLightbox } from './inspector.js';
import { goBackDetail, openDetail } from './details.js';
import { initGlobalSearch } from './search.js';
import { initRunTracker } from './tracker.js';
import { initSavedBuilds } from './builds.js';
import { checkCacheStatus, downloadDatabaseJson, refreshOfflineCache, renderArtifactIndex, renderClassesDirectory, renderMagicIndex, renderStatSources, updateCodexInstallCard, updateOnlineIndicator } from './codex.js';
// --- Setup Event Listeners ---
function setupEventListeners() {
  // Navigation Tabs
  document.querySelectorAll('.nav-tab').forEach(tab => {
    tab.addEventListener('click', () => switchTab(tab.dataset.tab));
  });

  // Dual-Slot Selects
  const s1 = document.getElementById('select-magic-1');
  const s2 = document.getElementById('select-magic-2');

  if (s1) {
    s1.addEventListener('change', () => {
      state.filters.slot1 = s1.value;
      state.filters.slot1Attr = '';
      renderAttributeChips();
      renderCombinations();
    });
  }

  if (s2) {
    s2.addEventListener('change', () => {
      state.filters.slot2 = s2.value;
      state.filters.slot2Attr = '';
      renderAttributeChips();
      renderCombinations();
    });
  }

  // Heptagram Swap Button
  document.getElementById('btn-swap-slots')?.addEventListener('click', () => {
    const tempMagic = state.filters.slot1;
    const tempAttr = state.filters.slot1Attr;

    state.filters.slot1 = state.filters.slot2;
    state.filters.slot1Attr = state.filters.slot2Attr;

    state.filters.slot2 = tempMagic;
    state.filters.slot2Attr = tempAttr;

    if (s1) s1.value = state.filters.slot1;
    if (s2) s2.value = state.filters.slot2;

    renderAttributeChips();
    renderCombinations();
  });

  // Reset Buttons
  document.getElementById('btn-reset-combinator')?.addEventListener('click', resetAllFilters);
  document.getElementById('btn-clear-active-filters')?.addEventListener('click', resetAllFilters);

  // Filters Drawer Toggle
  const toggleBtn = document.getElementById('btn-filters-toggle');
  const drawer = document.getElementById('filters-drawer');
  const chevron = document.getElementById('filters-chevron');

  if (toggleBtn && drawer) {
    toggleBtn.addEventListener('click', () => {
      state.filtersDrawerOpen = !state.filtersDrawerOpen;
      drawer.classList.toggle('hidden', !state.filtersDrawerOpen);
      toggleBtn.setAttribute('aria-expanded', String(state.filtersDrawerOpen));
      if (chevron) {
        chevron.classList.toggle('open', state.filtersDrawerOpen);
      }
    });
  }

  // Search Input (Deep Search)
  document.getElementById('search-input')?.addEventListener('input', (e) => {
    state.filters.search = e.target.value;
    renderCombinations();
  });

  // Category Segmented Control
  document.querySelectorAll('.cat-pill').forEach(pill => {
    pill.addEventListener('click', () => {
      document.querySelectorAll('.cat-pill').forEach(p => p.classList.remove('active'));
      pill.classList.add('active');
      state.filters.category = pill.dataset.cat;
      renderCombinations();
    });
  });

  // Conflict Toggle
  document.getElementById('toggle-conflicts')?.addEventListener('change', (e) => {
    state.filters.hideConflicts = e.target.checked;
    renderFiltersDrawer();
    renderCombinations();
  });

  // Domain of Power toggle (+1 combination slot)
  document.getElementById('toggle-domain-of-power')?.addEventListener('change', (e) => {
    setDomainOfPower(e.target.checked);
  });

  // Artifact & Synergy Index search
  document.getElementById('artifact-search-input')?.addEventListener('input', (e) => {
    state.artifactIndex.query = e.target.value;
    renderArtifactIndex();
  });

  // Build Planner Actions
  document.getElementById('btn-copy-reddit')?.addEventListener('click', exportRedditMarkdown);
  document.getElementById('btn-share-url')?.addEventListener('click', copyShareUrl);
  document.getElementById('btn-reset-checklist')?.addEventListener('click', resetChecklist);
  initPlannerTabs();

  // Codex Tab Actions
  document.getElementById('btn-refresh-cache')?.addEventListener('click', refreshOfflineCache);
  document.getElementById('btn-download-json')?.addEventListener('click', downloadDatabaseJson);

  // Modals Close
  document.getElementById('modal-close-btn')?.addEventListener('click', closeInspectorModal);
  document.getElementById('detail-modal')?.addEventListener('click', (e) => {
    if (e.target.id === 'detail-modal') closeInspectorModal();
  });

  document.getElementById('lightbox-close-btn')?.addEventListener('click', closeLightbox);
  document.getElementById('lightbox-modal')?.addEventListener('click', (e) => {
    if (e.target.id === 'lightbox-modal') closeLightbox();
  });

  // Detail sheets: any [data-detail] element opens its own box (capture phase, before card handlers).
  document.addEventListener('click', (e) => {
    const back = e.target.closest('[data-detail-back]');
    if (back) {
      e.preventDefault();
      e.stopPropagation();
      goBackDetail();
      return;
    }
    const el = e.target.closest('[data-detail]');
    if (!el) return;
    e.preventDefault();
    e.stopPropagation();
    openDetail(el.dataset.detail, el.dataset.trait || '');
  }, true);

  // App-like feel: no long-press copy / save-image menu outside form fields.
  document.addEventListener('contextmenu', (e) => {
    if (!e.target.closest('input, textarea')) e.preventDefault();
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeLightbox();
      closeInspectorModal();
    }
  });

  // Online / Offline Listeners
  window.addEventListener('online', updateOnlineIndicator);
  window.addEventListener('offline', updateOnlineIndicator);

  // PWA Install Handling
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    state.deferredInstallPrompt = e;
    const banner = document.getElementById('install-banner');
    if (banner && shouldShowInstallBanner()) {
      banner.classList.remove('hidden');
    }
  });

  window.addEventListener('appinstalled', () => {
    try {
      localStorage.setItem(STORAGE_KEYS.INSTALLED, '1');
    } catch (err) {}
    const banner = document.getElementById('install-banner');
    if (banner) banner.classList.add('hidden');
    updateCodexInstallCard();
    showToast('Fusion Codex successfully installed!', 'success');
  });

  document.getElementById('btn-install-banner')?.addEventListener('click', async () => {
    if (state.deferredInstallPrompt) {
      state.deferredInstallPrompt.prompt();
      const choice = await state.deferredInstallPrompt.userChoice;
      if (choice.outcome === 'accepted') {
        try {
          localStorage.setItem(STORAGE_KEYS.INSTALLED, '1');
        } catch (err) {}
        showToast('Thank you for installing Fusion Codex!', 'success');
      }
      state.deferredInstallPrompt = null;
      const banner = document.getElementById('install-banner');
      if (banner) banner.classList.add('hidden');
      updateCodexInstallCard();
    } else {
      showToast('To install, open browser menu and select "Add to Home screen"', 'info');
    }
  });

  document.getElementById('btn-dismiss-install')?.addEventListener('click', () => {
    const banner = document.getElementById('install-banner');
    if (banner) banner.classList.add('hidden');
    try {
      localStorage.setItem(STORAGE_KEYS.INSTALL_DISMISSED, '1');
    } catch (err) {}
  });
}

// --- Initial Data Loader & App Bootstrap ---
async function init() {
  try {
    const [dbRes, taxRes, classesRes, artifactsRes, magicsRes, statsRes] = await Promise.all([
      fetch('./data/combinations_v09941.json'),
      fetch('./data/filter_taxonomy_v09941.json'),
      fetch('./data/classes_subjects_v09941.json'),
      fetch('./data/artifacts_v09941.json'),
      fetch('./data/magics_v09941.json'),
      fetch('./data/stats_v09941.json')
    ]);

    state.db = await dbRes.json();
    state.taxonomy = await taxRes.json();
    state.classesData = await classesRes.json();
    state.artifactsData = await artifactsRes.json();
    state.magicsData = await magicsRes.json();
    state.statsData = await statsRes.json();

    for (const a of state.artifactsData.artifacts) state.artifactMap.set(a.id, a);
    for (const s of state.artifactsData.synergies) state.synergyMap.set(s.id, s);
    for (const c of state.classesData.classes) state.classMap.set(c.id, c);
    for (const s of state.classesData.subjects) state.subjectMap.set(s.id, s);

    // Fast Lookup Maps
    for (const c of state.db.combinations) {
      state.comboMap.set(c.id, c);
    }
    // Rule combinations (Deus Ex Machina) have no two-magic recipe: their main part is a required
    // combination and their second part is a slot rule.
    for (const c of state.db.combinations.filter(isRuleCombo)) {
      const req = state.comboMap.get(c.recipe.requires_combination_id);
      state.specialRecipe[c.main.magic_id] = { name: req ? req.name : c.recipe.requires_combination_id, spec: `combo:${c.recipe.requires_combination_id}`, comboId: c.recipe.requires_combination_id };
      state.specialRecipe[c.material.magic_id] = { name: 'Slot rule', spec: null };
    }
    for (const m of state.db.base_magics) {
      state.magicMap.set(m.id, m);
    }
    for (const el of state.taxonomy.elements) {
      state.elementMap.set(el.id, el);
    }

    const aboutCountEl = document.getElementById('about-combo-count');
    if (aboutCountEl) aboutCountEl.textContent = String(state.db.combinations.length);

    loadPersistedState();
    setupEventListeners();

    // Populate UI
    populateMagicDropdowns();
    renderFiltersDrawer();
    renderCombinations();
    updateDock();
    renderPlanner();
    renderClassesDirectory();
    renderArtifactIndex();
    renderMagicIndex();
    renderStatSources();
    initGlobalSearch();
    initRunTracker();
    initSavedBuilds();
    observePinnedStrip();
    checkCacheStatus();
    updateOnlineIndicator();
    updateCodexInstallCard();

    console.log('Magic Survival Fusion Codex v0.9941 initialized.');
  } catch (err) {
    console.error('Initialization error:', err);
    showToast('Error loading database files. Please refresh.', 'error');
  }
}

// Register Service Worker
if ('serviceWorker' in navigator) {
  // Fires when a newly installed worker (first visit, or a new cache version) takes control
  // after precaching, so the Codex counter updates without a manual refresh.
  navigator.serviceWorker.addEventListener('controllerchange', () => checkCacheStatus());

  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js', { scope: './' })
      .then(reg => {
        console.log('Service Worker registered with scope:', reg.scope);
        checkCacheStatus();
        // `ready` resolves once a Service Worker is active, i.e. after its install step finished precaching.
        navigator.serviceWorker.ready.then(() => checkCacheStatus());
      })
      .catch(err => {
        console.warn('Service Worker registration skipped:', err);
      });
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
