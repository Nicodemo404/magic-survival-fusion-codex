// Magic Survival — Fusion Codex (v0.9941): Codex tab: cache status, classes & subjects, artifact & synergy index, magic index, stat sources.

import { CACHE_PREFIX, CURRENT_CACHE_NAME, ICONS, RARITY_ORDER, escapeHtml, isStandaloneApp, showToast, state } from './state.js';
import { formatNumber, getArtifactName, getExpectedAssetCount, getMagicName, getSubjectSummary, iconHtml, subjectIconId } from './build.js';
import { renderAttributeChips, renderCombinations, resetAllFilters, switchTab } from './combinator.js';
import { renderArtifactEffectsList } from './planner.js';
import { applyBarWidths } from './inspector.js';
import { detailLink } from './details.js';
// --- Codex Tab: Cache & Network Status ---
async function checkCacheStatus() {
  const cacheStatusEl = document.getElementById('offline-cache-status');
  const cacheCountEl = document.getElementById('cached-count-val');
  if (!cacheStatusEl) return;

  if (!('caches' in window)) {
    cacheStatusEl.textContent = 'Not Supported';
    if (cacheCountEl) cacheCountEl.textContent = 'N/A';
    return;
  }

  try {
    const keys = await caches.keys();
    const codexKeys = keys.filter(k => k.startsWith(CACHE_PREFIX) || k.startsWith('fusion-codex-'));

    if (codexKeys.length === 0) {
      cacheStatusEl.textContent = 'Not Cached';
      if (cacheCountEl) cacheCountEl.textContent = `0 / ${getExpectedAssetCount()}`;
      return;
    }

    const activeKey = codexKeys.includes(CURRENT_CACHE_NAME) ? CURRENT_CACHE_NAME : codexKeys[0];
    const cache = await caches.open(activeKey);
    const items = await cache.keys();
    const expected = getExpectedAssetCount();

    // On first visit the cache exists but stays empty until the Service Worker finishes precaching.
    if (items.length < expected) {
      cacheStatusEl.textContent = 'Caching for Offline...';
      if (cacheCountEl) cacheCountEl.textContent = `${items.length} / ${expected}`;
      return;
    }

    cacheStatusEl.textContent = '100% Offline Ready';
    if (cacheCountEl) cacheCountEl.textContent = `${items.length} Assets Cached`;
  } catch (e) {
    console.warn('Cache check failed', e);
    cacheStatusEl.textContent = 'Error checking';
  }
}

function updateOnlineIndicator() {
  const dot = document.getElementById('online-dot');
  const text = document.getElementById('online-text');
  if (!dot || !text) return;

  if (navigator.onLine) {
    dot.classList.remove('offline');
    text.textContent = 'Online';
  } else {
    dot.classList.add('offline');
    text.textContent = 'Offline';
  }
}

function updateCodexInstallCard() {
  const panel = document.getElementById('install-guide-panel');
  if (!panel) return;

  if (isStandaloneApp()) {
    panel.innerHTML = `
      <div class="installed-badge-card">
        ${ICONS.appBadge}
        <span>Installed · Running in App Mode</span>
      </div>
    `;
  }
}

async function refreshOfflineCache() {
  if (!('caches' in window)) {
    showToast('Cache API not supported in this browser.', 'error');
    return;
  }

  showToast('Refreshing cache with latest assets...', 'info');

  try {
    const keys = await caches.keys();
    for (const k of keys) {
      if (k.startsWith(CACHE_PREFIX) || k.startsWith('fusion-codex-')) {
        await caches.delete(k);
      }
    }

    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg) await reg.update();
    }

    showToast('Cache refreshed! Reloading...', 'success');
    setTimeout(() => window.location.reload(), 600);
  } catch (e) {
    showToast('Failed to refresh cache: ' + e.message, 'error');
  }
}

function downloadDatabaseJson() {
  if (!state.db) return;
  const blob = new Blob([JSON.stringify(state.db, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'combinations_v09941.json';
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  showToast('combinations_v09941.json downloaded.', 'success');
}

// --- Codex Tab: Classes & Test Subjects Directory (verified v0.9941) ---
let selectedClassFilter = 'all';

function renderSubjectLine(subject) {
  if (!subject) return '';
  return `
    <div class="class-bonus-section">
      <span class="class-bonus-label">Test Subject</span>
      <div class="class-bonus-line">${iconHtml('subject', subjectIconId(subject), 'ico-sm')}${escapeHtml(getSubjectSummary(subject))}</div>
    </div>
  `;
}

function renderClassesDirectory() {
  const filterRow = document.getElementById('classes-element-filters');
  const listGrid = document.getElementById('classes-list-grid');
  if (!filterRow || !listGrid || !state.classesData) return;

  const classes = state.classesData.classes || [];
  const usedElements = new Set(classes.flatMap(c => c.elements || []));
  const filters = [
    { id: 'all', label: 'All', icon: ICONS.all },
    { id: 'specialist', label: 'Specialist', icon: ICONS.all },
    { id: 'universal', label: 'Universal', icon: ICONS.all },
    ...((state.taxonomy && state.taxonomy.elements) || [])
      .filter(el => usedElements.has(el.id))
      .map(el => ({ id: el.id, label: el.label.split('/')[0].trim(), icon: ICONS[el.icon] || ICONS[el.id] || ICONS.all }))
  ];

  filterRow.innerHTML = filters.map(f => `
    <button type="button" class="filter-chip ${selectedClassFilter === f.id ? 'active' : ''}" data-class-el="${escapeHtml(f.id)}">
      ${f.icon}
      <span>${escapeHtml(f.label)}</span>
    </button>
  `).join('');

  filterRow.querySelectorAll('.filter-chip').forEach(btn => {
    btn.addEventListener('click', () => {
      selectedClassFilter = btn.dataset.classEl;
      renderClassesDirectory();
    });
  });

  const filtered = classes.filter(c => {
    if (selectedClassFilter === 'all') return true;
    if (selectedClassFilter === 'specialist' || selectedClassFilter === 'universal') return c.archetype === selectedClassFilter;
    return (c.elements || []).includes(selectedClassFilter);
  });

  const classCards = filtered.map(c => `
    <div class="class-card">
      <div class="class-card-top">
        <span class="class-name">${detailLink(`class:${c.id}`, `${iconHtml('class', c.id, 'ico-lg')}${escapeHtml(c.name)}`)}</span>
        <div class="class-card-actions">
          <span class="rec-badge">${c.magic_id ? escapeHtml(getMagicName(c.magic_id).toUpperCase()) : 'UNIVERSAL'}</span>
          ${c.magic_id ? `
            <button type="button" class="btn-view-fusions" data-magic="${escapeHtml(c.magic_id)}">
              View Fusions
            </button>
          ` : ''}
        </div>
      </div>
      <div class="class-bonuses">
        <div class="class-bonus-section">
          <span class="class-bonus-label">Base Bonuses</span>
          ${(c.base_bonuses || []).map(b => `<div class="class-bonus-line">• ${escapeHtml(b)}</div>`).join('')}
          ${(c.penalties || []).map(p => `<div class="class-bonus-line penalty">▼ ${escapeHtml(p)}</div>`).join('')}
        </div>
        <div class="class-bonus-section">
          <span class="class-bonus-label">Mastery Bonuses</span>
          ${(c.mastery_bonuses || []).map(b => `<div class="class-bonus-line">• ${escapeHtml(b)}</div>`).join('')}
        </div>
        ${renderSubjectLine(c.subject_id ? state.subjectMap.get(c.subject_id) : null)}
      </div>
    </div>
  `).join('');

  // Test subjects without a class of the same name (Jack o' Lantern)
  const showStandalone = selectedClassFilter === 'all' || selectedClassFilter === 'universal';
  const standaloneCards = showStandalone ? (state.classesData.subjects || []).filter(s => !s.class_id).map(s => `
    <div class="class-card">
      <div class="class-card-top">
        <span class="class-name">${detailLink(`subject:${s.id}`, `${iconHtml('subject', subjectIconId(s), 'ico-lg')}${escapeHtml(s.name)}`)}</span>
        <div class="class-card-actions"><span class="rec-badge">TEST SUBJECT ONLY</span></div>
      </div>
      <div class="class-bonuses">${renderSubjectLine(s)}</div>
    </div>
  `).join('') : '';

  listGrid.innerHTML = classCards + standaloneCards;

  listGrid.querySelectorAll('.btn-view-fusions').forEach(btn => {
    btn.addEventListener('click', () => {
      const mid = btn.dataset.magic;
      resetAllFilters(true);
      state.filters.slot1 = mid;
      const s1 = document.getElementById('select-magic-1');
      if (s1) s1.value = mid;
      switchTab('combinator');
      renderAttributeChips();
      renderCombinations();
    });
  });
}

// --- Codex Tab: Artifact & Synergy Index (verified Encyclopedia text) ---
function renderArtifactIndex() {
  const filterRow = document.getElementById('artifact-rarity-filters');
  const list = document.getElementById('artifact-index-list');
  const countEl = document.getElementById('artifact-index-count');
  if (!filterRow || !list || !state.artifactsData) return;

  const { rarity } = state.artifactIndex;
  const options = [{ id: 'all', label: 'All' }, ...RARITY_ORDER.map(r => ({ id: r, label: r })), { id: 'synergy', label: 'Synergies' }];
  filterRow.innerHTML = options.map(o => `
    <button type="button" class="filter-chip ${rarity === o.id ? 'active' : ''}" data-rarity="${escapeHtml(o.id)}">
      <span>${escapeHtml(o.label)}</span>
    </button>
  `).join('');
  filterRow.querySelectorAll('.filter-chip').forEach(btn => {
    btn.addEventListener('click', () => {
      state.artifactIndex.rarity = btn.dataset.rarity;
      renderArtifactIndex();
    });
  });

  const q = state.artifactIndex.query.trim().toLowerCase();
  const matches = parts => !q || parts.join(' ').toLowerCase().includes(q);
  let html = '';
  let count = 0;

  if (rarity !== 'synergy') {
    const arts = state.artifactsData.artifacts.filter(a =>
      (rarity === 'all' || a.rarity === rarity) &&
      matches([a.name, a.rarity, ...(a.effects || []), ...(a.penalties || [])])
    );
    count += arts.length;
    if (arts.length > 0) html += renderArtifactEffectsList(arts);
  }

  if (rarity === 'all' || rarity === 'synergy') {
    const syns = state.artifactsData.synergies.filter(s =>
      matches([s.name, ...(s.effects || []), ...s.requires.map(getArtifactName)])
    );
    count += syns.length;
    if (syns.length > 0) {
      html += `
        <div class="artifact-index-subhead">Synergies</div>
        <ul class="artifact-effect-list">${syns.map(s => `
          <li class="artifact-effect-item">
            <div class="artifact-effect-head">
              ${detailLink(`synergy:${s.id}`, `${iconHtml('synergy', s.id, 'ico-md')}<span class="artifact-effect-name synergy">${escapeHtml(s.name)}</span>`, 'effect-link')}
              <span class="artifact-effect-rarity">Synergy</span>
            </div>
            ${(s.effects || []).map(e => `<div class="artifact-effect-text">${escapeHtml(e)}</div>`).join('')}
            <div class="artifact-effect-req">Requires: ${s.requires.map(id => escapeHtml(getArtifactName(id))).join(', ')}</div>
          </li>`).join('')}
        </ul>
      `;
    }
  }

  list.innerHTML = html || '<span class="placeholder-dim-text">No matching artifacts or synergies.</span>';
  if (countEl) countEl.textContent = `${count} result${count === 1 ? '' : 's'}`;
}

// --- Codex Tab: Magic Index (in-game Encyclopedia: base stats, traits, passives) ---
let selectedMagicKind = 'active';

function viewFusionsFor(magicId) {
  resetAllFilters(true);
  state.filters.slot1 = magicId;
  const s1 = document.getElementById('select-magic-1');
  if (s1) s1.value = magicId;
  switchTab('combinator');
  renderAttributeChips();
  renderCombinations();
}

// Per-level stat gains and the Enchant bonus of an active magic (community data-mine of the game files).
function renderLevelUpsHtml(m) {
  const byLevel = new Map();
  for (const u of m.level_ups || []) {
    if (!byLevel.has(u.level)) byLevel.set(u.level, []);
    byLevel.get(u.level).push(u.text);
  }
  if (byLevel.size === 0 && !(m.enchant || []).length) return '';
  return `
    <div class="magic-levelups">
      <div class="magic-sub-title">Level-ups</div>
      ${[...byLevel].map(([lv, texts]) => `<div class="magic-lv-row"><span class="trait-lv">Lv.${lv}</span><span>${texts.map(escapeHtml).join(' · ')}</span></div>`).join('')}
      ${(m.enchant || []).length ? `<div class="magic-lv-row"><span class="trait-lv">Enchant</span><span>${m.enchant.map(escapeHtml).join(' · ')}</span></div>` : ''}
    </div>`;
}

function renderMagicIndex() {
  const filterRow = document.getElementById('magic-kind-filters');
  const list = document.getElementById('magic-index-list');
  if (!filterRow || !list || !state.magicsData) return;
  const magics = state.magicsData.magics;
  const kinds = [
    { id: 'active', label: 'Active' },
    { id: 'passive', label: 'Passive' },
    { id: 'special', label: 'Special Passive' },
    { id: 'talent', label: 'Talents' }
  ];
  filterRow.innerHTML = kinds.map(k => `
    <button type="button" class="filter-chip ${selectedMagicKind === k.id ? 'active' : ''}" data-magic-kind="${k.id}">
      <span>${k.label} (${k.id === 'talent' ? (state.magicsData.research_talents || []).length : magics.filter(m => m.kind === k.id).length})</span>
    </button>
  `).join('');
  filterRow.querySelectorAll('.filter-chip').forEach(btn => {
    btn.addEventListener('click', () => {
      selectedMagicKind = btn.dataset.magicKind;
      renderMagicIndex();
    });
  });

  if (selectedMagicKind === 'talent') {
    list.innerHTML = (state.magicsData.research_talents || []).map(t => `
      <div class="magic-entry talent">
        <div class="magic-entry-head">
          <div class="magic-entry-title">
            <span class="magic-entry-name">${escapeHtml(t.name)}</span>
            <span class="magic-entry-sub">Max Lv.${t.max_level}${t.note ? ` · ${escapeHtml(t.note)}` : ''}</span>
          </div>
        </div>
        <div class="magic-effect">Per level: ${escapeHtml(t.per_level)}</div>
      </div>`).join('') + '<div class="num-source">Talent (Research) values per level, from the community data-mine of the game files.</div>';
    return;
  }

  const inCombos = new Set(state.db.combinations.flatMap(c => [c.main.magic_id, c.material.magic_id]));
  const items = magics.filter(m => m.kind === selectedMagicKind);

  list.innerHTML = items.map(m => {
    const fusionsBtn = inCombos.has(m.id)
      ? `<button type="button" class="btn-view-fusions" data-magic="${escapeHtml(m.id)}">View Fusions</button>`
      : '';
    if (m.kind !== 'active') {
      return `
        <div class="magic-entry passive">
          <div class="magic-entry-head">
            ${detailLink(`magic:${m.id}`, iconHtml('magic', m.id, 'ico-lg'), 'magic-entry-icon')}
            <div class="magic-entry-title">
              ${detailLink(`magic:${m.id}`, escapeHtml(m.name), 'magic-entry-name')}
              <span class="magic-entry-sub">${m.max_level ? `Max Lv.${m.max_level}` : 'Special'}</span>
            </div>
            ${fusionsBtn}
          </div>
          ${(m.effects || []).map(e => `<div class="magic-effect">${escapeHtml(e)}</div>`).join('')}
          ${(m.penalties || []).map(p => `<div class="magic-effect penalty">▼ ${escapeHtml(p)}</div>`).join('')}
        </div>`;
    }
    const stats = m.stats || {};
    const quick = ['Damage', 'Cooldown'].filter(k => stats[k]).map(k => `${k === 'Cooldown' ? 'CD' : 'DMG'} ${escapeHtml(stats[k])}`).join(' · ');
    return `
      <details class="magic-entry">
        <summary class="magic-entry-head">
          ${iconHtml('magic', m.id, 'ico-lg')}
          <div class="magic-entry-title">
            ${detailLink(`magic:${m.id}`, escapeHtml(m.name), 'magic-entry-name')}
            <span class="magic-entry-sub">${quick || escapeHtml(m.description || '')}</span>
          </div>
        </summary>
        <div class="magic-entry-body">
          ${m.description ? `<div class="magic-desc">${escapeHtml(m.description)}</div>` : ''}
          <div class="magic-stat-grid">${Object.entries(stats).map(([k, v]) => `<div class="magic-stat"><span>${escapeHtml(k)}</span><strong>${escapeHtml(v)}</strong></div>`).join('')}</div>
          ${renderLevelUpsHtml(m)}
          ${(m.traits || []).map(t => `
            <div class="magic-trait">
              <div class="magic-trait-head"><span class="trait-lv">Lv.${t.level}</span><strong>${escapeHtml(t.name)}</strong></div>
              ${t.text ? `<div class="magic-trait-text">${escapeHtml(t.text)}</div>` : ''}
              ${(t.buffs || []).map(b => `<div class="modal-buff-item">▲ ${escapeHtml(b)}</div>`).join('')}
              ${(t.penalties || []).map(p => `<div class="modal-penalty-item">▼ ${escapeHtml(p)}</div>`).join('')}
            </div>`).join('')}
          ${fusionsBtn}
        </div>
      </details>`;
  }).join('');

  list.querySelectorAll('.btn-view-fusions').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      viewFusionsFor(btn.dataset.magic);
    });
  });
}

// --- Codex Tab: Stat Sources & Stacking (community sheet "MS Stat Breakdown" by DolgerMS) ---
let selectedStat = 'atk';
let sourceIconIndex = null;
const normName = s => String(s).toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

// Stat-sheet source name -> { kind, id } of an artifact / synergy / magic / class / subject / combination
function resolveSource(name) {
  if (!sourceIconIndex) {
    sourceIconIndex = new Map();
    const add = (n, kind, id) => { const k = normName(n); if (!sourceIconIndex.has(k)) sourceIconIndex.set(k, [kind, id]); };
    state.artifactsData.artifacts.forEach(a => add(a.name, 'artifact', a.id));
    state.artifactsData.synergies.forEach(s => add(s.name, 'synergy', s.id));
    state.magicsData.magics.forEach(m => add(m.name, 'magic', m.id));
    state.classesData.classes.forEach(c => add(c.name, 'class', c.id));
  }
  let m = name.match(/^(?:Active )?Class \((.+)\)$/);
  if (m) {
    const c = state.classesData.classes.find(x => normName(x.name) === normName(m[1]));
    return c ? { kind: 'class', id: c.id } : null;
  }
  m = name.match(/^Subject \((.+)\)$/);
  if (m) {
    const s = state.classesData.subjects.find(x => normName(x.name) === normName(m[1]));
    return s ? { kind: 'subject', id: s.id } : null;
  }
  if (/^(Research|Base|Green Passive|Yellow Passive)\b/.test(name)) return null;
  const combo = state.db.combinations.find(c => normName(c.name) === normName(name) || (c.aliases || []).some(a => normName(a) === normName(name)));
  if (combo) return { kind: 'combo', id: combo.id };
  const inner = (name.match(/\((.+)\)/) || [])[1];
  const hit = sourceIconIndex.get(normName(name.replace(/\s*\(.*\)\s*$/, ''))) || (inner && sourceIconIndex.get(normName(inner)));
  return hit ? { kind: hit[0], id: hit[1] } : null;
}

function sourceIconHtml(name) {
  const r = resolveSource(name);
  if (!r) return '';
  if (r.kind === 'combo') return `<img class="ico ico-sm ico-combo" src="./assets/thumbs/${escapeHtml(r.id)}.webp" alt="" draggable="false" />`;
  return iconHtml(r.kind, r.kind === 'subject' ? r.id.replace(/^subject_/, '') : r.id, 'ico-sm');
}

function renderStatSources() {
  const filterRow = document.getElementById('stat-filters');
  const detail = document.getElementById('stat-detail');
  if (!filterRow || !detail || !state.statsData) return;
  const stats = state.statsData.stats;
  filterRow.innerHTML = stats.map(s => `
    <button type="button" class="filter-chip ${selectedStat === s.id ? 'active' : ''}" data-stat="${escapeHtml(s.id)}">
      <span>${escapeHtml(s.name)}</span>
    </button>
  `).join('');
  filterRow.querySelectorAll('.filter-chip').forEach(btn => {
    btn.addEventListener('click', () => {
      selectedStat = btn.dataset.stat;
      renderStatSources();
    });
  });

  const s = stats.find(x => x.id === selectedStat) || stats[0];
  const max = Math.max(...s.sources.map(x => x.value));
  const unit = s.unit && s.unit.startsWith('%') ? '%' : '';
  detail.innerHTML = `
    <div class="stat-rule">
      <div class="num-row"><span class="num-label">Base</span><span class="num-value">${escapeHtml(s.base)}</span></div>
      <div class="stat-rule-text">${escapeHtml(s.rule)}</div>
      ${s.special.map(x => `<div class="stat-rule-special">${escapeHtml(x)}</div>`).join('')}
    </div>
    <div class="stat-source-list">${s.sources.map(x => `
      <div class="stat-source-row">
        <span class="stat-source-name">${(() => {
          const r = resolveSource(x.source);
          const inner = `${sourceIconHtml(x.source)}<span class="stat-source-text">${escapeHtml(x.source)}</span>`;
          return r ? detailLink(`${r.kind}:${r.id}`, inner) : inner;
        })()}${x.flag ? `<span class="stat-flag">${escapeHtml(x.flag)}</span>` : ''}</span>
        <span class="num-bar-track"><span class="num-bar-fill" data-pct="${Math.max(3, Math.round(x.value / max * 100))}"></span></span>
        <span class="num-bar-val">${formatNumber(x.value)}</span>
      </div>`).join('')}
    </div>
    <div class="num-row num-key"><span class="num-label">Sheet total (every source at once)</span><span class="num-value">${formatNumber(s.sheet_total)}${unit}</span></div>
    <div class="num-source">${escapeHtml(state.statsData.meta.note)}</div>
  `;
  applyBarWidths(detail);
}

export {
  checkCacheStatus,
  downloadDatabaseJson,
  normName,
  refreshOfflineCache,
  renderArtifactIndex,
  renderClassesDirectory,
  renderLevelUpsHtml,
  renderMagicIndex,
  renderStatSources,
  resolveSource,
  updateCodexInstallCard,
  updateOnlineIndicator,
};
