// Magic Survival — Fusion Codex (v0.9941): global search over every entity; each result opens its own sheet.

import { escapeHtml, state } from './state.js';
import { getMagicName, iconHtml, subjectIconId } from './build.js';
import { openDetail, registerDetailKind } from './details.js';

const KIND_LABELS = {
  combo: 'Combination', ultimate: 'Ultimate', magic: 'Magic', trait: 'Trait', artifact: 'Artifact',
  synergy: 'Synergy', class: 'Class', subject: 'Test subject'
};
const KIND_ORDER = ['combo', 'ultimate', 'magic', 'trait', 'artifact', 'synergy', 'class', 'subject'];
const MAX_RESULTS = 60;
let searchIndex = null;

function comboThumb(id) {
  return `<img class="ico ico-md ico-combo" src="./assets/thumbs/${escapeHtml(id)}.webp" alt="" draggable="false" />`;
}

function buildSearchIndex() {
  const items = [];
  const add = (kind, spec, name, extra, icon, sub = '', aliases = [], trait = '') => items.push({
    kind, spec, name, sub, icon, trait, key: name.toLowerCase(), aliases: aliases.map(a => a.toLowerCase()),
    extra: String(extra || '').toLowerCase()
  });
  for (const c of state.db.combinations) {
    add('combo', `combo:${c.id}`, c.name,
      [...(c.aliases || []), getMagicName(c.main.magic_id), c.main.attribute, getMagicName(c.material.magic_id), c.material.attribute, ...(c.mechanics || [])].join(' '),
      comboThumb(c.id), `${getMagicName(c.main.magic_id)} + ${c.recipe ? c.material.attribute : getMagicName(c.material.magic_id)}`,
      c.aliases || []);
  }
  for (const u of state.magicsData?.ultimates || []) {
    const c = state.comboMap.get(u.combination_id);
    if (c) add('ultimate', `combo:${c.id}`, u.ultimate, `${c.name} ${u.description || ''}`, comboThumb(c.id), `Ultimate of ${c.name}`);
  }
  for (const m of state.magicsData?.magics || []) {
    const kindLabel = { active: 'Active', passive: 'Passive', special: 'Special passive' }[m.kind] || '';
    add('magic', `magic:${m.id}`, m.name, [m.description, ...(m.effects || [])].join(' '), iconHtml('magic', m.id, 'ico-md'), kindLabel);
    // Lv.4 / Lv.7 traits open their magic's sheet with the trait highlighted
    for (const t of m.traits || []) {
      add('trait', `magic:${m.id}`, t.name, [t.text, ...(t.buffs || [])].join(' '), iconHtml('magic', m.id, 'ico-md'),
        `${m.name} · Lv.${t.level} trait`, [], t.name);
    }
  }
  for (const a of state.artifactsData.artifacts) {
    add('artifact', `artifact:${a.id}`, a.name, (a.effects || []).join(' '), iconHtml('artifact', a.id, 'ico-md'), a.rarity);
  }
  for (const s of state.artifactsData.synergies) {
    add('synergy', `synergy:${s.id}`, s.name, (s.effects || []).join(' '), iconHtml('synergy', s.id, 'ico-md'));
  }
  for (const c of state.classesData.classes) {
    add('class', `class:${c.id}`, c.name, [...(c.base_bonuses || []), ...(c.mastery_bonuses || [])].join(' '), iconHtml('class', c.id, 'ico-md'));
  }
  for (const s of state.classesData.subjects) {
    add('subject', `subject:${s.id}`, s.name, s.bonus || '', iconHtml('subject', subjectIconId(s), 'ico-md'));
  }
  return items;
}

// Name and short-name matches rank first (exact, prefix, word prefix, anywhere); effect text only from 3 letters on.
function searchEntities(query) {
  const q = String(query || '').trim().toLowerCase();
  if (!q) return [];
  if (!searchIndex) searchIndex = buildSearchIndex();
  const scored = [];
  for (const it of searchIndex) {
    let score = -1;
    if (it.key === q || it.aliases.includes(q)) score = 0;
    else if (it.key.startsWith(q) || it.aliases.some(a => a.startsWith(q))) score = 1;
    else if (it.key.split(/[\s'-]+/).some(w => w.startsWith(q))) score = 2;
    else if (it.key.includes(q)) score = 3;
    else if (q.length >= 3 && it.extra.includes(q)) score = 5;
    if (score >= 0) scored.push([score, KIND_ORDER.indexOf(it.kind), it]);
  }
  scored.sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2].name.localeCompare(b[2].name));
  return scored.slice(0, MAX_RESULTS).map(x => x[2]);
}

function searchResultsHtml(query) {
  if (!String(query || '').trim()) {
    const n = (arr) => (arr || []).length;
    const traits = (state.magicsData?.magics || []).reduce((s, m) => s + n(m.traits), 0);
    return `<div class="gsearch-hint">Type a name or an effect (for example <em>cooldown</em>, <em>DEM</em>, <em>Shaman</em>). Searches ${n(state.db.combinations)} combinations, ${n(state.magicsData?.ultimates)} ultimates, ${n(state.magicsData?.magics)} magics, ${traits} traits, ${n(state.artifactsData.artifacts)} artifacts, ${n(state.artifactsData.synergies)} synergies, ${n(state.classesData.classes)} classes and ${n(state.classesData.subjects)} test subjects.</div>`;
  }
  const hits = searchEntities(query);
  if (hits.length === 0) return '<div class="gsearch-hint">No match.</div>';
  return hits.map(it => `
    <button type="button" class="gsearch-row" data-detail="${escapeHtml(it.spec)}"${it.trait ? ` data-trait="${escapeHtml(it.trait)}"` : ''}>
      ${it.icon}
      <span class="gsearch-text"><span class="gsearch-name">${escapeHtml(it.name)}</span>${it.sub ? `<span class="gsearch-sub">${escapeHtml(it.sub)}</span>` : ''}</span>
      <span class="gsearch-kind">${KIND_LABELS[it.kind]}</span>
    </button>`).join('');
}

function renderSearchDetail(encoded) {
  const q = decodeURIComponent(encoded || '');
  return `
    <div class="detail-head gsearch-head"><div class="detail-head-text"><div class="detail-kind">Search everything</div></div></div>
    <input type="search" class="gsearch-input" id="gsearch-input" placeholder="Combination, magic, artifact, synergy, class…" value="${escapeHtml(q)}" autocomplete="off" spellcheck="false" aria-label="Search everything" />
    <div class="gsearch-results" id="gsearch-results">${searchResultsHtml(q)}</div>`;
}

function afterSearchRender(content) {
  const input = content.querySelector('#gsearch-input');
  const out = content.querySelector('#gsearch-results');
  if (!input || !out) return;
  input.addEventListener('input', () => {
    out.innerHTML = searchResultsHtml(input.value);
    // Back from a result returns to this search with what was typed
    state.currentView = { spec: `search:${encodeURIComponent(input.value)}`, trait: '' };
  });
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') out.querySelector('.gsearch-row')?.click();
  });
  requestAnimationFrame(() => input.focus({ preventScroll: true }));
}

function openGlobalSearch() {
  openDetail('search:');
}

function initGlobalSearch() {
  registerDetailKind('search', renderSearchDetail, afterSearchRender);
  document.getElementById('btn-global-search')?.addEventListener('click', openGlobalSearch);
  document.addEventListener('keydown', (e) => {
    const typing = e.target.closest?.('input, textarea, select, [contenteditable="true"]');
    if (e.key === '/' && !typing && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault();
      openGlobalSearch();
    }
  });
}

export {
  initGlobalSearch,
  openGlobalSearch,
  searchEntities,
};
