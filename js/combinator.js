// Magic Survival — Fusion Codex (v0.9941): Dock, tabs, Smart Combinator controls, filters, search, combination cards, Your Build strip.

import { BASE_SLOT_LEVELS, ICONS, escapeHtml, showToast, state } from './state.js';
import { comboMagicIds, doesComboConflictWithPinned, getCategoryLabel, getConflictsInPinned, getMagicName, getMaxSlots, getShortSlotLabel, getUltimate, iconHtml, isBonusSlot, isMaterialKept, isPassiveMain, isRequiredPair, isRuleCombo, ordinal, togglePin } from './build.js';
import { renderPlanner } from './planner.js';
import { openInspectorModal } from './inspector.js';
import { checkCacheStatus, updateCodexInstallCard } from './codex.js';
// --- Rendering UI: Bottom Navigation Badge & Slim Floating Dock ---
function updateDock() {
  const dockEl = document.getElementById('floating-dock');
  const slotsContainer = document.getElementById('dock-slots');
  const badge = document.getElementById('dock-count-badge');
  const navBadge = document.getElementById('nav-planner-badge');

  const pinnedCount = state.pinned.length;
  const maxSlots = getMaxSlots();

  // 1. Update Planner Nav Pill Badge (0/3 to 3/3, or x/5 with Gate of Creation)
  if (navBadge) {
    navBadge.textContent = `${pinnedCount}/${maxSlots}`;
    navBadge.classList.toggle('hidden', pinnedCount === 0);
  }

  // 2. Floating Dock: a compact reminder of the build while browsing the Combinator list,
  //    shown only once the "Your Build" strip has scrolled out of view.
  if (!dockEl || !slotsContainer) return;

  const showDock = pinnedCount > 0 && state.activeTab === 'combinator' && !state.pinnedStripInView;
  dockEl.classList.toggle('hidden', !showDock);
  if (pinnedCount === 0) {
    slotsContainer.innerHTML = '';
    return;
  }
  if (badge) badge.textContent = `${pinnedCount}/${maxSlots}`;

  const conflicts = getConflictsInPinned();
  const hasConflict = conflicts.length > 0;

  // 4+ slots are too narrow for names on 360px screens: show slot labels only (name stays in the title).
  const compact = maxSlots > BASE_SLOT_LEVELS.length;
  slotsContainer.innerHTML = Array.from({ length: maxSlots }, (_, i) => {
    const cid = state.pinned[i];
    const shortLabel = getShortSlotLabel(i);
    if (cid) {
      const c = state.comboMap.get(cid);
      const name = c ? c.name : cid;
      const text = compact ? shortLabel : `${shortLabel}: ${escapeHtml(name)}`;
      return `<div class="dock-slot filled ${hasConflict ? 'has-conflict' : ''}" data-slot="${i}" title="${escapeHtml(name)}">${text}</div>`;
    } else {
      return `<div class="dock-slot empty" data-slot="${i}">${compact ? shortLabel : `Slot ${i + 1}`}</div>`;
    }
  }).join('');

  // Clicking dock slot opens Build Planner tab
  slotsContainer.querySelectorAll('.dock-slot').forEach(el => {
    el.addEventListener('click', () => switchTab('planner'));
  });
}

// --- Tab Switching ---
function switchTab(tabId) {
  state.activeTab = tabId;
  document.querySelectorAll('.tab-pane').forEach(el => el.classList.remove('active'));
  document.querySelectorAll('.nav-tab').forEach(el => el.classList.remove('active'));

  const targetPane = document.getElementById(`tab-${tabId}`);
  const targetNav = document.getElementById(`nav-${tabId}`);
  if (targetPane) targetPane.classList.add('active');
  if (targetNav) targetNav.classList.add('active');

  window.scrollTo({ top: 0, behavior: 'smooth' });
  updateDock();

  if (tabId === 'planner') {
    renderPlanner();
  } else if (tabId === 'codex') {
    checkCacheStatus();
    updateCodexInstallCard();
  }
}

// Shows the dock only after the "Your Build" strip scrolls away (no duplicate build display on screen).
function observePinnedStrip() {
  const strip = document.getElementById('pinned-strip');
  if (!strip || !('IntersectionObserver' in window)) return;
  const observer = new IntersectionObserver((entries) => {
    const entry = entries[entries.length - 1];
    const inView = entry.isIntersecting;
    if (inView !== state.pinnedStripInView) {
      state.pinnedStripInView = inView;
      updateDock();
    }
  });
  observer.observe(strip);
}

// --- Combinator Controls & Attribute Chips ---
function populateMagicDropdowns() {
  const sel1 = document.getElementById('select-magic-1');
  const sel2 = document.getElementById('select-magic-2');
  if (!sel1 || !sel2 || !state.db) return;

  const baseMagics = [...state.db.base_magics].sort((a, b) => a.name.localeCompare(b.name));

  const options = [
    '<option value="">Any Magic</option>',
    ...baseMagics.map(m => `<option value="${escapeHtml(m.id)}">${escapeHtml(m.name)}</option>`)
  ].join('');

  sel1.innerHTML = options;
  sel2.innerHTML = options;

  sel1.value = state.filters.slot1;
  sel2.value = state.filters.slot2;

  renderAttributeChips();
}

function renderAttributeChips() {
  const container = document.getElementById('attributes-container');
  if (!container) return;

  const m1 = state.magicMap.get(state.filters.slot1);
  const m2 = state.magicMap.get(state.filters.slot2);

  container.classList.toggle('hidden', !m1 && !m2);
  if (!m1 && !m2) {
    container.innerHTML = '';
    return;
  }
  let html = '';

  if (m1) html += renderMagicAttrRows(m1, 1, state.filters.slot1Attr);
  if (m2) html += renderMagicAttrRows(m2, 2, state.filters.slot2Attr);

  container.innerHTML = html;

  container.querySelectorAll('.attr-chip').forEach(btn => {
    btn.addEventListener('click', () => {
      const slot = parseInt(btn.dataset.slot, 10);
      const attrVal = btn.dataset.attr;
      if (slot === 1) {
        state.filters.slot1Attr = (state.filters.slot1Attr === attrVal) ? '' : attrVal;
      } else if (slot === 2) {
        state.filters.slot2Attr = (state.filters.slot2Attr === attrVal) ? '' : attrVal;
      }
      renderAttributeChips();
      renderCombinations();
    });
  });
}

function renderMagicAttrRows(magic, slotNum, selectedAttr) {
  let out = `<div class="attr-tier-row">`;
  out += `<div class="attr-tier-label">${escapeHtml(magic.name)} (Slot ${slotNum}):</div>`;

  if (magic.id === 'magic_bolt') {
    // Magic Bolt: ONE 'Any' chip at top, followed by Lv.4 and Lv.7 rows
    out += `<div class="attr-chips-list attr-chips-spaced">`;
    out += `<button type="button" class="attr-chip ${selectedAttr === '' ? 'active' : ''}" data-slot="${slotNum}" data-attr="">Any Trait</button>`;
    out += `</div>`;

    const lv4Tier = magic.attribute_tiers.find(t => t.level === 4);
    if (lv4Tier) {
      out += `<div class="attr-tier-label attr-tier-sublabel">Lv.4 Trait:</div>`;
      out += `<div class="attr-chips-list attr-chips-spaced">`;
      for (const attr of lv4Tier.attributes) {
        const isActive = selectedAttr === attr;
        out += `<button type="button" class="attr-chip ${isActive ? 'active' : ''}" data-slot="${slotNum}" data-attr="${escapeHtml(attr)}">${escapeHtml(attr)}</button>`;
      }
      out += `</div>`;
    }

    const lv7Tier = magic.attribute_tiers.find(t => t.level === 7);
    if (lv7Tier) {
      out += `<div class="attr-tier-label attr-tier-sublabel">Lv.7 Trait:</div>`;
      out += `<div class="attr-chips-list">`;
      for (const attr of lv7Tier.attributes) {
        const isActive = selectedAttr === attr;
        out += `<button type="button" class="attr-chip ${isActive ? 'active' : ''}" data-slot="${slotNum}" data-attr="${escapeHtml(attr)}">${escapeHtml(attr)}</button>`;
      }
      out += `</div>`;
    }
  } else if (magic.attribute_tiers && magic.attribute_tiers.length > 0) {
    out += `<div class="attr-chips-list">`;
    out += `<button type="button" class="attr-chip ${selectedAttr === '' ? 'active' : ''}" data-slot="${slotNum}" data-attr="">Any Trait</button>`;
    for (const tier of magic.attribute_tiers) {
      for (const attr of tier.attributes) {
        const isActive = selectedAttr === attr;
        out += `<button type="button" class="attr-chip ${isActive ? 'active' : ''}" data-slot="${slotNum}" data-attr="${escapeHtml(attr)}">${escapeHtml(attr)}</button>`;
      }
    }
    out += `</div>`;
  } else {
    out += `<div class="attr-passive-note">Passive Magic (Max Lv.${magic.max_level})</div>`;
  }

  out += `</div>`;
  return out;
}

// --- Collapsible 4-Section Filters Drawer ---
function renderFiltersDrawer() {
  const elemGrid = document.getElementById('drawer-elements-grid');
  const rolesGrid = document.getElementById('drawer-roles-grid');
  const scalingGrid = document.getElementById('drawer-scaling-grid');
  const badgeEl = document.getElementById('filter-count-badge');
  const toggleBtn = document.getElementById('btn-filters-toggle');
  if (!elemGrid || !rolesGrid || !scalingGrid || !state.taxonomy) return;

  // 1. Elements
  const elements = state.taxonomy.elements || [];
  let elemHtml = `
    <button type="button" class="filter-chip ${state.filters.element === 'all' ? 'active' : ''}" data-drawer-element="all">
      ${ICONS.all}
      <span>All</span>
    </button>
  `;
  for (const el of elements) {
    const iconSvg = ICONS[el.id] || ICONS.all;
    const isActive = state.filters.element === el.id;
    elemHtml += `
      <button type="button" class="filter-chip ${isActive ? 'active' : ''}" data-drawer-element="${escapeHtml(el.id)}">
        ${iconSvg}
        <span>${escapeHtml(el.label.split('/')[0].trim())}</span>
      </button>
    `;
  }
  elemGrid.innerHTML = elemHtml;

  elemGrid.querySelectorAll('[data-drawer-element]').forEach(btn => {
    btn.addEventListener('click', () => {
      state.filters.element = btn.dataset.drawerElement;
      renderFiltersDrawer();
      renderCombinations();
    });
  });

  // 2. Combat Roles & 3. Stat Scaling
  const allFuncs = state.taxonomy.functional_filters || [];
  const combatRoleIds = new Set(['crowd_clear', 'nuke_burst', 'cc_freeze_stun', 'orbital_aura', 'rapid_fire', 'explosion_aoe', 'beam_laser', 'pierce_slash', 'survival_utility']);
  const statScalingIds = new Set(['cdr_scaling', 'size_scaling', 'duration_scaling', 'count_scaling', 'crit_scaling']);

  let rolesHtml = '';
  let scalingHtml = '';

  for (const f of allFuncs) {
    const isActive = state.filters.functional.has(f.id);
    const chipHtml = `
      <button type="button" class="filter-chip ${isActive ? 'active' : ''}" data-drawer-func="${escapeHtml(f.id)}" title="${escapeHtml(f.description)}">
        <span>${escapeHtml(f.label)}</span>
      </button>
    `;
    if (combatRoleIds.has(f.id)) {
      rolesHtml += chipHtml;
    } else if (statScalingIds.has(f.id)) {
      scalingHtml += chipHtml;
    }
  }

  rolesGrid.innerHTML = rolesHtml;
  scalingGrid.innerHTML = scalingHtml;

  const handleFuncClick = (btn) => {
    const fid = btn.dataset.drawerFunc;
    if (state.filters.functional.has(fid)) {
      state.filters.functional.delete(fid);
    } else {
      state.filters.functional.add(fid);
    }
    renderFiltersDrawer();
    renderCombinations();
  };

  rolesGrid.querySelectorAll('[data-drawer-func]').forEach(btn => btn.addEventListener('click', () => handleFuncClick(btn)));
  scalingGrid.querySelectorAll('[data-drawer-func]').forEach(btn => btn.addEventListener('click', () => handleFuncClick(btn)));

  // Update active filters badge & styling on the toggle button
  let activeFilterCount = state.filters.functional.size;
  if (state.filters.element !== 'all') activeFilterCount += 1;
  if (state.filters.hideConflicts) activeFilterCount += 1;

  if (badgeEl) {
    badgeEl.textContent = activeFilterCount;
    badgeEl.classList.toggle('hidden', activeFilterCount === 0);
  }
  if (toggleBtn) {
    toggleBtn.classList.toggle('has-active', activeFilterCount > 0);
  }
}

// --- Combinations Filtering & Deep Search Engine ---
function getFilteredCombinations() {
  if (!state.db) return [];
  const combos = state.db.combinations || [];
  const taxonomyTags = state.taxonomy ? state.taxonomy.combination_tags || {} : {};

  return combos.filter(combo => {
    // 1. Partner filter mode
    if (state.filters.partnerFor) {
      const target = state.comboMap.get(state.filters.partnerFor);
      if (target) {
        if (combo.id === target.id) return false;
        const targetMagics = new Set(comboMagicIds(target));
        if (!isRequiredPair(combo, target) && comboMagicIds(combo).some(m => targetMagics.has(m))) {
          return false;
        }
      }
    }

    // 2. Hide build conflicts toggle
    if (state.filters.hideConflicts && doesComboConflictWithPinned(combo)) {
      return false;
    }

    // 3. Category filter
    if (state.filters.category !== 'all' && combo.category !== state.filters.category) {
      return false;
    }

    // 4. Dual-Slot Magic matching
    const s1 = state.filters.slot1;
    const s2 = state.filters.slot2;

    if (s1 && s2) {
      const matchForward = (combo.main.magic_id === s1 && combo.material.magic_id === s2);
      const matchReverse = (combo.main.magic_id === s2 && combo.material.magic_id === s1);
      if (!matchForward && !matchReverse) return false;

      if (matchForward) {
        if (state.filters.slot1Attr && combo.main.attribute !== state.filters.slot1Attr) return false;
        if (state.filters.slot2Attr && combo.material.attribute !== state.filters.slot2Attr) return false;
      } else if (matchReverse) {
        if (state.filters.slot1Attr && combo.material.attribute !== state.filters.slot1Attr) return false;
        if (state.filters.slot2Attr && combo.main.attribute !== state.filters.slot2Attr) return false;
      }
    } else if (s1) {
      const isMain = combo.main.magic_id === s1;
      const isMat = combo.material.magic_id === s1;
      if (!isMain && !isMat) return false;

      if (state.filters.slot1Attr) {
        if (isMain && combo.main.attribute !== state.filters.slot1Attr) return false;
        if (isMat && combo.material.attribute !== state.filters.slot1Attr) return false;
      }
    } else if (s2) {
      const isMain = combo.main.magic_id === s2;
      const isMat = combo.material.magic_id === s2;
      if (!isMain && !isMat) return false;

      if (state.filters.slot2Attr) {
        if (isMain && combo.main.attribute !== state.filters.slot2Attr) return false;
        if (isMat && combo.material.attribute !== state.filters.slot2Attr) return false;
      }
    }

    // 5. Elemental filter
    if (state.filters.element !== 'all') {
      const tags = taxonomyTags[combo.id];
      if (!tags || !tags.elements || !tags.elements.includes(state.filters.element)) {
        return false;
      }
    }

    // 6. Functional & Scaling filters
    if (state.filters.functional.size > 0) {
      const tags = taxonomyTags[combo.id];
      if (!tags || !tags.functional) return false;
      for (const reqFunc of state.filters.functional) {
        if (!tags.functional.includes(reqFunc)) return false;
      }
    }

    // 7. Deep Search: matches combination name, base magics, attributes, mechanics, buffs, penalties
    if (state.filters.search) {
      const q = state.filters.search.toLowerCase().trim();
      const mainName = getMagicName(combo.main.magic_id);
      const matName = getMagicName(combo.material.magic_id);

      const deepCorpus = [
        combo.name,
        ...(combo.aliases || []),
        combo.category,
        mainName,
        combo.main.attribute,
        matName,
        combo.material.attribute,
        ...(combo.mechanics || []),
        ...(combo.buffs || []),
        ...(combo.penalties || []),
        getUltimate(combo.id)?.ultimate || ''
      ].join(' ').toLowerCase();

      if (!deepCorpus.includes(q)) return false;
    }

    return true;
  });
}

// --- Rendering Combinations Cards ---
function renderCombinations() {
  const listEl = document.getElementById('combos-list');
  const countEl = document.getElementById('filtered-count');
  const partnerBar = document.getElementById('partner-filter-bar');
  const clearBtn = document.getElementById('btn-clear-active-filters');
  if (!listEl) return;

  // Check if any filter is active to show quick "Clear Filters"
  const hasActiveFilters = Boolean(
    state.filters.slot1 || state.filters.slot2 ||
    state.filters.element !== 'all' || state.filters.functional.size > 0 ||
    state.filters.category !== 'all' || state.filters.search ||
    state.filters.hideConflicts || state.filters.partnerFor
  );

  if (clearBtn) {
    clearBtn.classList.toggle('hidden', !hasActiveFilters);
  }

  // Partner mode bar
  if (partnerBar) {
    partnerBar.classList.toggle('hidden', !state.filters.partnerFor);
    if (state.filters.partnerFor) {
      const partnerCombo = state.comboMap.get(state.filters.partnerFor);
      partnerBar.innerHTML = `
        <span>Showing compatible partners for <strong>${partnerCombo ? escapeHtml(partnerCombo.name) : ''}</strong> (0 shared magics)</span>
        <button type="button" class="btn-close-sm" id="btn-clear-partner" title="Clear partner filter">${ICONS.close}</button>
      `;
      document.getElementById('btn-clear-partner')?.addEventListener('click', () => {
        state.filters.partnerFor = '';
        renderCombinations();
      });
    }
  }

  renderPinnedStrip();

  // Pinned fusions live in the "Your Build" strip above the list, so the list shows the rest.
  const allMatches = getFilteredCombinations();
  const filtered = allMatches.filter(c => !state.pinned.includes(c.id));
  if (countEl) {
    countEl.textContent = `${filtered.length} Combinations${state.pinned.length > 0 ? ` · ${state.pinned.length} pinned above` : ''}`;
  }

  if (filtered.length === 0) {
    // Every match is already pinned: point to the "Your Build" strip instead of a false "no match" message.
    if (allMatches.length > 0) {
      listEl.innerHTML = `
        <div class="empty-results">
          <p>${allMatches.length === 1 ? `<strong>${escapeHtml(allMatches[0].name)}</strong> matches these filters and is` : `All ${allMatches.length} matching combinations are`} pinned in <strong>Your Build</strong> above.</p>
          <button type="button" class="btn-action primary btn-centered" id="btn-empty-reset">Reset All Filters</button>
        </div>
      `;
      document.getElementById('btn-empty-reset')?.addEventListener('click', () => resetAllFilters());
      return;
    }
    if (state.filters.slot1 && state.filters.slot2) {
      const m1 = state.magicMap.get(state.filters.slot1);
      const m2 = state.magicMap.get(state.filters.slot2);
      const name1 = m1 ? m1.name : state.filters.slot1;
      const name2 = m2 ? m2.name : state.filters.slot2;

      listEl.innerHTML = `
        <div class="empty-results">
          <div class="empty-state-icon">${ICONS.warning}</div>
          <div class="empty-state-title"><strong>${escapeHtml(name1)}</strong> and <strong>${escapeHtml(name2)}</strong> don't combine in v0.9941</div>
          <div class="empty-state-desc">Neither magic serves as the primary or secondary component for the other in this patch.</div>
          <div class="empty-fallback-actions">
            <button type="button" class="btn-action" id="btn-show-m1">Show ${escapeHtml(name1)} Fusions</button>
            <button type="button" class="btn-action" id="btn-show-m2">Show ${escapeHtml(name2)} Fusions</button>
            <button type="button" class="btn-action primary btn-centered" id="btn-empty-reset">Reset All Filters</button>
          </div>
        </div>
      `;
      document.getElementById('btn-show-m1')?.addEventListener('click', () => {
        state.filters.slot2 = '';
        state.filters.slot2Attr = '';
        const s2 = document.getElementById('select-magic-2');
        if (s2) s2.value = '';
        renderAttributeChips();
        renderCombinations();
      });
      document.getElementById('btn-show-m2')?.addEventListener('click', () => {
        state.filters.slot1 = state.filters.slot2;
        state.filters.slot1Attr = state.filters.slot2Attr;
        state.filters.slot2 = '';
        state.filters.slot2Attr = '';
        const s1 = document.getElementById('select-magic-1');
        const s2 = document.getElementById('select-magic-2');
        if (s1) s1.value = state.filters.slot1;
        if (s2) s2.value = '';
        renderAttributeChips();
        renderCombinations();
      });
      document.getElementById('btn-empty-reset')?.addEventListener('click', () => resetAllFilters());
      return;
    }

    listEl.innerHTML = `
      <div class="empty-results">
        <p>No combinations match the current filters.</p>
        <button type="button" class="btn-action primary btn-centered" id="btn-empty-reset">
          Reset All Filters
        </button>
      </div>
    `;
    document.getElementById('btn-empty-reset')?.addEventListener('click', () => resetAllFilters());
    return;
  }

  listEl.innerHTML = filtered.map(combo => {
    const isPinned = state.pinned.includes(combo.id);
    const isConflict = doesComboConflictWithPinned(combo);
    const mainName = getMagicName(combo.main.magic_id);
    const matName = getMagicName(combo.material.magic_id);

    const catClass = combo.category.toLowerCase();
    const catLabel = getCategoryLabel(combo.category);
    const kept = isMaterialKept(combo);

    return `
      <div class="combo-card cat-${escapeHtml(catClass)} ${isPinned ? 'is-pinned' : ''} ${isConflict ? 'has-conflict' : ''}" data-id="${escapeHtml(combo.id)}">
        <div class="card-thumb-wrapper">
          <img class="card-thumb" src="./assets/thumbs/${escapeHtml(combo.id)}.webp" alt="" loading="lazy" draggable="false" />
        </div>
        <div class="card-content">
          <div class="card-header-line">
            <span class="card-title">${escapeHtml(combo.name)}</span>
            <button type="button" class="btn-pin ${isPinned ? 'pinned' : ''}" data-pin-id="${escapeHtml(combo.id)}" aria-label="${isPinned ? 'Unpin' : 'Pin'} ${escapeHtml(combo.name)}" title="${isPinned ? 'Unpin from build' : 'Pin to build'}">
              ${ICONS.pin}
            </button>
          </div>
          <div class="card-meta">
            <span class="cat-tag ${catClass}">${catLabel}</span>
            ${getUltimate(combo.id) ? `<span class="ult-tag" title="Ultimate">Ult · ${escapeHtml(getUltimate(combo.id).ultimate)}</span>` : ''}
            ${isConflict ? '<span class="conflict-tag">Shares a magic with your build</span>' : ''}
          </div>
          <div class="card-recipe">
            <div class="recipe-line main" title="${isRuleCombo(combo) ? 'Required combination (must already be in your build)' : isPassiveMain(combo) ? 'Main Magic (Passive · build-wide, no spell-specific artifacts)' : 'Main Magic (Scales with artifacts)'}">
              ${iconHtml('magic', combo.main.magic_id, 'ico-recipe')}
              <span class="recipe-magic">${escapeHtml(mainName)}</span>
              <span class="recipe-attr">${escapeHtml(combo.main.attribute)}</span>
            </div>
            ${isRuleCombo(combo) ? `
            <div class="recipe-line rule" title="Slot rule">
              <span class="recipe-plus">+</span>
              <span class="recipe-attr">${escapeHtml(combo.material.attribute)}</span>
            </div>` : `
            <div class="recipe-line ${kept ? 'main kept' : 'material'}" title="${kept ? 'Passive Magic (Kept, not consumed)' : 'Material Magic (Consumed)'}">
              <span class="recipe-plus">+</span>
              ${iconHtml('magic', combo.material.magic_id, 'ico-recipe')}
              <span class="recipe-magic">${escapeHtml(matName)}</span>
              <span class="recipe-attr">${escapeHtml(combo.material.attribute)}</span>
            </div>`}
          </div>
        </div>
      </div>
    `;
  }).join('');

  listEl.querySelectorAll('.combo-card').forEach(card => {
    card.addEventListener('click', (e) => {
      const pinBtn = e.target.closest('.btn-pin');
      if (pinBtn) {
        e.stopPropagation();
        togglePin(pinBtn.dataset.pinId);
        return;
      }
      openInspectorModal(card.dataset.id);
    });
  });
}

// --- "Your Build" strip: pinned fusions stay on top of the Combinator so they are easy to remove ---
function renderPinnedStrip() {
  const strip = document.getElementById('pinned-strip');
  if (!strip) return;
  const pinned = state.pinned.map(id => state.comboMap.get(id)).filter(Boolean);
  strip.classList.toggle('hidden', pinned.length === 0);
  if (pinned.length === 0) {
    strip.innerHTML = '';
    return;
  }
  const conflictMagics = new Set(getConflictsInPinned().map(c => c.magicId));

  strip.innerHTML = `
    <div class="pinned-strip-head">
      <span class="pinned-strip-title">${ICONS.pin}<span>Your Build</span></span>
      <span class="pinned-strip-count">${pinned.length}/${getMaxSlots()}</span>
      <button type="button" class="pinned-open-planner" id="btn-open-planner">Planner</button>
    </div>
    <div class="pinned-list">
      ${pinned.map((c, i) => {
        const conflict = conflictMagics.has(c.main.magic_id) || conflictMagics.has(c.material.magic_id);
        return `
          <div class="pinned-row ${conflict ? 'has-conflict' : ''}" data-id="${escapeHtml(c.id)}">
            <span class="pinned-slot ${isBonusSlot(i) ? 'bonus' : ''}">${escapeHtml(getShortSlotLabel(i))}</span>
            <img class="pinned-thumb" src="./assets/thumbs/${escapeHtml(c.id)}.webp" alt="" draggable="false" />
            <div class="pinned-info">
              <span class="pinned-name">${escapeHtml(c.name)}</span>
              <span class="pinned-recipe">${iconHtml('magic', c.main.magic_id, 'ico-sm')}<span class="recipe-text-main">${escapeHtml(getMagicName(c.main.magic_id))}</span> + ${isRuleCombo(c) ? `<span class="recipe-text-rule">${escapeHtml(ordinal(c.recipe.slot))} slot only</span>` : `${iconHtml('magic', c.material.magic_id, 'ico-sm')}<span class="${isMaterialKept(c) ? 'recipe-text-main' : 'recipe-text-mat'}">${escapeHtml(getMagicName(c.material.magic_id))}</span>`}</span>
            </div>
            <button type="button" class="btn-unpin" data-unpin-id="${escapeHtml(c.id)}" aria-label="Remove ${escapeHtml(c.name)}" title="Remove from build">${ICONS.close}</button>
          </div>
        `;
      }).join('')}
    </div>
  `;

  strip.querySelectorAll('.pinned-row').forEach(row => {
    row.addEventListener('click', (e) => {
      const unpin = e.target.closest('.btn-unpin');
      if (unpin) {
        e.stopPropagation();
        togglePin(unpin.dataset.unpinId);
        return;
      }
      openInspectorModal(row.dataset.id);
    });
  });
  document.getElementById('btn-open-planner')?.addEventListener('click', () => switchTab('planner'));
}

// --- Reset All Filters ---
function resetAllFilters(silent = false) {
  state.filters.slot1 = '';
  state.filters.slot1Attr = '';
  state.filters.slot2 = '';
  state.filters.slot2Attr = '';
  state.filters.element = 'all';
  state.filters.functional.clear();
  state.filters.category = 'all';
  state.filters.search = '';
  state.filters.partnerFor = '';
  state.filters.hideConflicts = false;

  const s1 = document.getElementById('select-magic-1');
  const s2 = document.getElementById('select-magic-2');
  const searchInput = document.getElementById('search-input');
  const conflictToggle = document.getElementById('toggle-conflicts');

  if (s1) s1.value = '';
  if (s2) s2.value = '';
  if (searchInput) searchInput.value = '';
  if (conflictToggle) conflictToggle.checked = false;

  document.querySelectorAll('.cat-pill').forEach(p => {
    p.classList.toggle('active', p.dataset.cat === 'all');
  });

  renderFiltersDrawer();
  renderAttributeChips();
  renderCombinations();

  if (!silent) showToast('All filters reset.', 'info');
}

export {
  observePinnedStrip,
  populateMagicDropdowns,
  renderAttributeChips,
  renderCombinations,
  renderFiltersDrawer,
  resetAllFilters,
  switchTab,
  updateDock,
};
