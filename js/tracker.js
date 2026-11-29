// Magic Survival — Fusion Codex (v0.9941): in-run tracker — tick the artifacts you hold, see which synergies are
// active and which are one artifact away.

import { escapeHtml, showToast, state } from './state.js';
import { getRarityClass, iconHtml } from './build.js';
import { detailLink } from './details.js';

const RUN_KEY = 'ms_codex_v1_run_artifacts';
const MAGNUM_OPUS_ID = 'magnum_opus'; // in-game: "All Synergy Requirements are 1 Met."
let owned = [];

function loadRun() {
  try {
    const raw = JSON.parse(localStorage.getItem(RUN_KEY) || '[]');
    owned = Array.isArray(raw) ? raw.filter(id => state.artifactMap.has(id)) : [];
  } catch (e) {
    owned = [];
  }
}

function saveRun() {
  try {
    localStorage.setItem(RUN_KEY, JSON.stringify(owned));
  } catch (e) {
    console.warn('LocalStorage run save failed', e);
  }
}

// How many listed artifacts a synergy needs: all of them, or one fewer while Magnum Opus is active.
function synergyStatus() {
  const have = new Set(owned);
  const count = (s) => s.requires.filter(id => have.has(id)).length;
  const opus = state.synergyMap.get(MAGNUM_OPUS_ID);
  const opusActive = Boolean(opus && count(opus) >= opus.requires.length);
  const rows = state.artifactsData.synergies.map(s => {
    const need = opusActive && s.id !== MAGNUM_OPUS_ID ? s.requires.length - 1 : s.requires.length;
    const got = count(s);
    return { s, need, got, missing: s.requires.filter(id => !have.has(id)) };
  });
  return {
    opusActive,
    active: rows.filter(r => r.got >= r.need),
    oneAway: rows.filter(r => r.got > 0 && r.need - r.got === 1),
  };
}

function suggestionsHtml(query) {
  const q = query.trim().toLowerCase();
  if (!q) return '';
  const hits = state.artifactsData.artifacts
    .filter(a => !owned.includes(a.id) && a.name.toLowerCase().includes(q))
    .sort((a, b) => (a.name.toLowerCase().startsWith(q) ? 0 : 1) - (b.name.toLowerCase().startsWith(q) ? 0 : 1) || a.name.localeCompare(b.name))
    .slice(0, 8);
  if (hits.length === 0) return '<span class="placeholder-dim-text">No artifact with that name.</span>';
  return hits.map(a => `<button type="button" class="artifact-chip ${getRarityClass(a.rarity)}" data-track-add="${escapeHtml(a.id)}">${iconHtml('artifact', a.id, 'ico-chip')}${escapeHtml(a.name)}</button>`).join('');
}

function synergyRowHtml(r, oneAway) {
  const missingHtml = oneAway
    ? `<span class="tracker-need">needs ${r.missing.map(id => {
      const a = state.artifactMap.get(id);
      return `<button type="button" class="tracker-add-missing" data-track-add="${escapeHtml(id)}" title="Add ${escapeHtml(a ? a.name : id)} to this run">+ ${escapeHtml(a ? a.name : id)}</button>`;
    }).join(' or ')}</span>`
    : '';
  return `
    <div class="tracker-syn">
      <div class="tracker-syn-head">${detailLink(`synergy:${r.s.id}`, `${iconHtml('synergy', r.s.id, 'ico-sm')}<strong>${escapeHtml(r.s.name)}</strong>`)}<span class="tracker-count">${Math.min(r.got, r.need)}/${r.need}</span></div>
      ${missingHtml}
      ${oneAway ? '' : (r.s.effects || []).map(e => `<div class="tracker-effect">${escapeHtml(e)}</div>`).join('')}
    </div>`;
}

function renderRunTracker() {
  const root = document.getElementById('run-tracker');
  if (!root || !state.artifactsData) return;
  const ownedEl = root.querySelector('#tracker-owned');
  const resultsEl = root.querySelector('#tracker-results');
  const countEl = root.querySelector('#tracker-count');
  if (countEl) countEl.textContent = owned.length ? `${owned.length} artifact${owned.length === 1 ? '' : 's'}` : '';
  ownedEl.innerHTML = owned.length
    ? owned.map(id => {
      const a = state.artifactMap.get(id);
      return `<span class="tracker-owned-chip artifact-chip ${getRarityClass(a?.rarity)}">${detailLink(`artifact:${id}`, `${iconHtml('artifact', id, 'ico-chip')}${escapeHtml(a ? a.name : id)}`, 'tracker-owned-link')}<button type="button" class="tracker-remove" data-track-remove="${escapeHtml(id)}" aria-label="Remove ${escapeHtml(a ? a.name : id)}">×</button></span>`;
    }).join('')
    : '<span class="placeholder-dim-text">No artifacts yet. Add the ones you pick up during the run.</span>';

  if (owned.length === 0) {
    resultsEl.innerHTML = '';
    return;
  }
  const st = synergyStatus();
  resultsEl.innerHTML = `
    ${st.opusActive ? '<div class="tracker-note"><strong>Magnum Opus is active:</strong> every synergy needs one artifact fewer (in-game text: "All Synergy Requirements are 1 Met").</div>' : ''}
    <div class="tracker-group">
      <div class="modal-mechanics-title">Active synergies (${st.active.length})</div>
      ${st.active.length ? st.active.map(r => synergyRowHtml(r, false)).join('') : '<span class="placeholder-dim-text">None yet.</span>'}
    </div>
    <div class="tracker-group">
      <div class="modal-mechanics-title">One artifact away (${st.oneAway.length})</div>
      ${st.oneAway.length ? st.oneAway.map(r => synergyRowHtml(r, true)).join('') : '<span class="placeholder-dim-text">None.</span>'}
    </div>`;
}

function addArtifact(id) {
  if (!state.artifactMap.has(id) || owned.includes(id)) return;
  owned.push(id);
  saveRun();
  const input = document.getElementById('tracker-input');
  const sug = document.getElementById('tracker-suggest');
  if (input) input.value = '';
  if (sug) sug.innerHTML = '';
  renderRunTracker();
}

function initRunTracker() {
  const root = document.getElementById('run-tracker');
  if (!root) return;
  loadRun();
  const input = root.querySelector('#tracker-input');
  const sug = root.querySelector('#tracker-suggest');
  input.addEventListener('input', () => { sug.innerHTML = suggestionsHtml(input.value); });
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') sug.querySelector('[data-track-add]')?.click();
  });
  root.addEventListener('click', (e) => {
    const add = e.target.closest('[data-track-add]');
    if (add) {
      addArtifact(add.dataset.trackAdd);
      return;
    }
    const rm = e.target.closest('[data-track-remove]');
    if (rm) {
      owned = owned.filter(id => id !== rm.dataset.trackRemove);
      saveRun();
      renderRunTracker();
    }
  });
  root.querySelector('#btn-tracker-clear')?.addEventListener('click', () => {
    if (owned.length === 0) return;
    owned = [];
    saveRun();
    renderRunTracker();
    showToast('Run tracker cleared.', 'info');
  });
  renderRunTracker();
}

export {
  initRunTracker,
  renderRunTracker,
  synergyStatus,
};
