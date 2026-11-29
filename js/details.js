// Magic Survival — Fusion Codex (v0.9941): Detail sheets for artifacts, synergies, magics, classes and test subjects, with a Back stack.

import { escapeHtml, state } from './state.js';
import { formatNumber, getMagicArtifacts, getMagicName, getMasterySynergy, getRarityClass, getSubjectSummary, iconHtml, subjectIconId } from './build.js';
import { openInspectorModal } from './inspector.js';
import { normName, renderLevelUpsHtml, resolveSource } from './codex.js';
// --- Detail sheets: every artifact, synergy, magic, class and test subject opens its own box ---
// Clickable elements carry data-detail="<kind>:<id>" (+ data-trait for a magic's trait); one delegated
// listener opens them in the shared bottom-sheet modal, with a Back stack for in-sheet navigation.
function detailLink(spec, inner, cls = '', trait = '') {
  return `<button type="button" class="detail-link ${cls}" data-detail="${escapeHtml(spec)}"${trait ? ` data-trait="${escapeHtml(trait)}"` : ''}>${inner}</button>`;
}

function artifactChipHtml(a, extraClass = '') {
  return `<button type="button" class="artifact-chip ${getRarityClass(a.rarity)}${extraClass}" data-detail="artifact:${escapeHtml(a.id)}">${iconHtml('artifact', a.id, 'ico-chip')}${escapeHtml(a.name)}</button>`;
}

function entityChipHtml(kind, id, name) {
  const iconId = kind === 'subject' ? id.replace(/^subject_/, '') : id;
  return `<button type="button" class="artifact-chip entity-chip" data-detail="${kind}:${escapeHtml(id)}">${iconHtml(kind, iconId, 'ico-chip')}${escapeHtml(name)}</button>`;
}

function comboTileHtml(c, sub = '') {
  return `<button type="button" class="detail-combo" data-detail="combo:${escapeHtml(c.id)}"><img src="./assets/thumbs/${escapeHtml(c.id)}.webp" alt="" loading="lazy" draggable="false" /><span>${escapeHtml(c.name)}</span>${sub ? `<span class="detail-combo-sub">${escapeHtml(sub)}</span>` : ''}</button>`;
}

function detailSection(title, body) {
  return body ? `<div class="detail-section"><div class="modal-mechanics-title">${title}</div>${body}</div>` : '';
}

function detailHeadHtml(kind, iconId, kindLabel, title) {
  return `<div class="detail-head">${iconHtml(kind, iconId, 'ico-xl')}<div class="detail-head-text"><div class="detail-kind">${kindLabel}</div><div class="modal-title">${escapeHtml(title)}</div></div></div>`;
}

function textLines(lines, cls = '') {
  return (lines || []).map(t => `<div class="detail-text ${cls}">${cls === 'penalty' ? '▼' : '▲'} ${escapeHtml(t)}</div>`).join('');
}

function statSourcesFor(kind, id) {
  if (!state.statsData) return [];
  return state.statsData.stats.flatMap(st => st.sources
    .filter(x => {
      const r = resolveSource(x.source);
      return r && r.kind === kind && r.id === id;
    })
    .map(x => ({ stat: st.name, source: x.source, value: x.value, unit: st.unit, flag: x.flag })));
}

// "+20%", "+0.3% Max HP"; no "+" on negative values
function formatStatValue(value, unit) {
  const suffix = !unit ? '' : unit.startsWith('%') ? unit : ` ${unit}`;
  return `${value >= 0 ? '+' : ''}${formatNumber(value)}${suffix}`;
}

function statSourcesSectionHtml(kind, id, entityName) {
  const rows = statSourcesFor(kind, id);
  return detailSection('Stat sources (community sheet)', rows.map(x => `
    <div class="num-row">
      <span class="num-label">${escapeHtml(x.stat)}${normName(x.source) !== normName(entityName) ? `<span class="stat-flag">${escapeHtml(x.source)}</span>` : ''}${x.flag ? `<span class="stat-flag">${escapeHtml(x.flag)}</span>` : ''}</span>
      <span class="num-value">${formatStatValue(x.value, x.unit)}</span>
    </div>`).join(''));
}

function renderArtifactDetail(id) {
  const a = state.artifactMap.get(id);
  if (!a) return '';
  const syns = state.artifactsData.synergies.filter(s => s.requires.includes(id));
  const magics = Object.entries(state.artifactsData.magic_artifacts || {}).filter(([, ids]) => ids.includes(id)).map(([mid]) => mid);
  const boostsAll = (state.artifactsData.combination_boosters?.artifacts || []).includes(id);
  const subjects = state.classesData.subjects.filter(s => s.starting_artifact_id === id);
  return `
    ${detailHeadHtml('artifact', a.id, `<span class="${getRarityClass(a.rarity)}">${escapeHtml(a.rarity)}</span> Artifact`, a.name)}
    ${detailSection('In-game effect', textLines(a.effects) + textLines(a.penalties, 'penalty'))}
    ${detailSection('Part of synergies', syns.map(s => `
      <div class="detail-syn">${detailLink(`synergy:${s.id}`, `${iconHtml('synergy', s.id, 'ico-md')}<strong>${escapeHtml(s.name)}</strong>`)}
        <div class="detail-syn-text">${s.effects.map(escapeHtml).join(' · ')}</div>
        <div class="detail-chip-row">${s.requires.map(r => state.artifactMap.get(r)).filter(Boolean).map(r => artifactChipHtml(r, r.id === id ? ' is-current' : '')).join('')}</div>
      </div>`).join(''))}
    ${detailSection('Boosts these magics', magics.length ? `<div class="detail-chip-row">${magics.map(mid => entityChipHtml('magic', mid, getMagicName(mid))).join('')}</div>` : '')}
    ${boostsAll ? detailSection('Boosts', '<div class="detail-text">▲ Every Combination Magic</div>') : ''}
    ${detailSection('Starting artifact of', subjects.length ? `<div class="detail-chip-row">${subjects.map(s => entityChipHtml('subject', s.id, s.name)).join('')}</div>` : '')}
    ${statSourcesSectionHtml('artifact', a.id, a.name)}
  `;
}

function renderSynergyDetail(id) {
  const s = state.synergyMap.get(id);
  if (!s) return '';
  const reqs = s.requires.map(r => state.artifactMap.get(r)).filter(Boolean);
  return `
    ${detailHeadHtml('synergy', s.id, s.mastery_magic_id ? 'Mastery Synergy' : 'Synergy', s.name)}
    ${detailSection('In-game effect', textLines(s.effects))}
    ${detailSection(`Needs these ${reqs.length} artifacts`, `<div class="detail-chip-row">${reqs.map(a => artifactChipHtml(a)).join('')}</div>`)}
    ${s.mastery_magic_id ? detailSection('Mastery of', `<div class="detail-chip-row">${entityChipHtml('magic', s.mastery_magic_id, getMagicName(s.mastery_magic_id))}</div>`) : ''}
    ${statSourcesSectionHtml('synergy', s.id, s.name)}
  `;
}

function renderMagicDetail(id, trait = '') {
  const m = (state.magicsData?.magics || []).find(x => x.id === id);
  const name = m ? m.name : getMagicName(id);
  const kindLabel = m ? ({ active: 'Active Magic', passive: 'Passive Magic', special: 'Special Passive' }[m.kind] || 'Magic') : 'Magic';
  const stats = m?.stats || {};
  const traits = (m?.traits || []).map(t => `
    <div class="magic-trait ${t.name === trait ? 'is-highlight' : ''}">
      <div class="magic-trait-head"><span class="trait-lv">Lv.${t.level}</span><strong>${escapeHtml(t.name)}</strong></div>
      ${t.text ? `<div class="magic-trait-text">${escapeHtml(t.text)}</div>` : ''}
      ${(t.buffs || []).map(b => `<div class="modal-buff-item">▲ ${escapeHtml(b)}</div>`).join('')}
      ${(t.penalties || []).map(p => `<div class="modal-penalty-item">▼ ${escapeHtml(p)}</div>`).join('')}
    </div>`).join('');
  const arts = getMagicArtifacts(id);
  const mastery = getMasterySynergy(id);
  const classes = state.classesData.classes.filter(c => c.magic_id === id);
  const relatedClasses = state.classesData.classes.filter(c => c.magic_id !== id && (c.related_magic_ids || []).includes(id));
  const subjects = state.classesData.subjects.filter(s => s.magic_id === id);
  const asMain = state.db.combinations.filter(c => c.main.magic_id === id);
  const asMat = state.db.combinations.filter(c => c.material.magic_id === id);
  return `
    ${detailHeadHtml('magic', id, kindLabel, name)}
    ${m?.description ? `<div class="magic-desc detail-section">${escapeHtml(m.description)}</div>` : ''}
    ${Object.keys(stats).length ? detailSection('Base stats', `<div class="magic-stat-grid">${Object.entries(stats).map(([k, v]) => `<div class="magic-stat"><span>${escapeHtml(k)}</span><strong>${escapeHtml(v)}</strong></div>`).join('')}</div>`) : ''}
    ${m && m.kind !== 'active' ? detailSection(m.max_level ? `Effect · Max Lv.${m.max_level}` : 'Effect', textLines(m.effects) + textLines(m.penalties, 'penalty')) : ''}
    ${detailSection('Traits', traits ? `<div class="detail-traits">${traits}</div>` : '')}
    ${m ? renderLevelUpsHtml(m) : ''}
    ${detailSection('Artifacts that boost it', arts.length ? `<div class="detail-chip-row">${arts.map(a => artifactChipHtml(a, mastery && mastery.requires.includes(a.id) ? ' mastery' : '')).join('')}</div>` : '')}
    ${mastery ? detailSection('Mastery synergy', `<div class="detail-chip-row">${entityChipHtml('synergy', mastery.id, mastery.name)}</div>`) : ''}
    ${detailSection('Class & test subject', classes.length + subjects.length + relatedClasses.length ? `<div class="detail-chip-row">${classes.map(c => entityChipHtml('class', c.id, c.name)).join('')}${subjects.map(s => entityChipHtml('subject', s.id, `${s.name} (subject)`)).join('')}${relatedClasses.map(c => entityChipHtml('class', c.id, `${c.name} (related)`)).join('')}</div>` : '')}
    ${statSourcesSectionHtml('magic', id, name)}
    ${detailSection(`Main Magic of ${asMain.length} combinations`, asMain.length ? `<div class="detail-combo-grid">${asMain.map(c => comboTileHtml(c, c.main.attribute)).join('')}</div>` : '')}
    ${detailSection(`Second magic in ${asMat.length} combinations`, asMat.length ? `<div class="detail-combo-grid">${asMat.map(c => comboTileHtml(c, c.material.attribute)).join('')}</div>` : '')}
  `;
}

function ultimateTilesFor(predicate) {
  return (state.magicsData?.ultimates || []).filter(predicate)
    .map(u => state.comboMap.get(u.combination_id) ? comboTileHtml(state.comboMap.get(u.combination_id), `Ult · ${u.ultimate}`) : '').join('');
}

function renderClassDetail(id) {
  const c = state.classMap.get(id);
  if (!c) return '';
  const subject = c.subject_id ? state.subjectMap.get(c.subject_id) : null;
  const ults = ultimateTilesFor(u => u.required_class_id === id);
  return `
    ${detailHeadHtml('class', c.id, c.magic_id ? 'Specialist Class' : 'Class', c.name)}
    ${c.magic_id ? detailSection('Class magic', `<div class="detail-chip-row">${entityChipHtml('magic', c.magic_id, getMagicName(c.magic_id))}</div>`) : ''}
    ${detailSection('Base bonuses', textLines(c.base_bonuses) + textLines(c.penalties, 'penalty'))}
    ${detailSection('Mastery bonuses', textLines(c.mastery_bonuses))}
    ${subject ? detailSection('Test subject', `<div class="detail-chip-row">${entityChipHtml('subject', subject.id, subject.name)}</div><div class="detail-text">${escapeHtml(getSubjectSummary(subject))}</div>`) : ''}
    ${detailSection('Ultimates that need this class', ults ? `<div class="detail-combo-grid">${ults}</div>` : '')}
    ${statSourcesSectionHtml('class', c.id, c.name)}
  `;
}

function renderSubjectDetail(id) {
  const s = state.subjectMap.get(id);
  if (!s) return '';
  const start = s.starting_artifact_id ? state.artifactMap.get(s.starting_artifact_id) : null;
  const cls = s.class_id ? state.classMap.get(s.class_id) : null;
  const ults = ultimateTilesFor(u => u.required_subject_id === id);
  return `
    ${detailHeadHtml('subject', subjectIconId(s), 'Test Subject', s.name)}
    ${detailSection('Bonus', `<div class="detail-text">▲ ${escapeHtml(s.bonus || getSubjectSummary(s))}</div>`)}
    ${start ? detailSection('Starting artifact', `<div class="detail-chip-row">${artifactChipHtml(start)}</div>`) : ''}
    ${cls || s.magic_id ? detailSection('Related', `<div class="detail-chip-row">${cls ? entityChipHtml('class', cls.id, cls.name) : ''}${s.magic_id ? entityChipHtml('magic', s.magic_id, getMagicName(s.magic_id)) : ''}</div>`) : ''}
    ${detailSection('Ultimates that need this subject', ults ? `<div class="detail-combo-grid">${ults}</div>` : '')}
    ${statSourcesSectionHtml('subject', s.id, s.name)}
  `;
}

function detailBackHtml() {
  return state.detailHistory.length ? '<button type="button" class="detail-back" data-detail-back="1">← Back</button>' : '';
}

function pushDetailView() {
  const modal = document.getElementById('detail-modal');
  if (modal?.classList.contains('open') && state.currentView) state.detailHistory.push(state.currentView);
  else state.detailHistory = [];
}

// Extra sheet kinds registered by other modules (e.g. 'search'): render(id, trait) -> html, afterRender(content)
const extraDetailKinds = {};

function registerDetailKind(kind, render, afterRender) {
  extraDetailKinds[kind] = { render, afterRender };
}

function openDetail(spec, trait = '', push = true) {
  const modalOpen = document.getElementById('detail-modal')?.classList.contains('open');
  if (push && modalOpen && state.currentView && state.currentView.spec === spec && (state.currentView.trait || '') === (trait || '')) return;
  const [kind, id] = String(spec).split(':');
  if (kind === 'magic' && state.specialRecipe[id]) {
    if (state.specialRecipe[id].spec) openDetail(state.specialRecipe[id].spec, '', push);
    return;
  }
  if (kind === 'combo') {
    if (push) pushDetailView();
    openInspectorModal(id);
    return;
  }
  const renderers = { artifact: renderArtifactDetail, synergy: renderSynergyDetail, magic: renderMagicDetail, class: renderClassDetail, subject: renderSubjectDetail };
  const extra = extraDetailKinds[kind];
  const html = extra ? extra.render(id, trait) : renderers[kind] ? renderers[kind](id, trait) : '';
  if (!html) return;
  if (push) pushDetailView();
  const modal = document.getElementById('detail-modal');
  const content = document.getElementById('modal-content');
  if (!modal || !content) return;
  state.currentView = { spec, trait };
  state.activeModalCombo = null;
  content.innerHTML = detailBackHtml() + html;
  modal.classList.add('open');
  content.scrollTop = 0;
  modal.querySelector('.modal-dialog')?.scrollTo?.(0, 0);
  const hl = content.querySelector('.is-highlight');
  if (hl) requestAnimationFrame(() => hl.scrollIntoView({ block: 'center' }));
  if (extra && extra.afterRender) extra.afterRender(content);
}

function goBackDetail() {
  const view = state.detailHistory.pop();
  if (!view) return;
  if (view.spec.startsWith('combo:')) openInspectorModal(view.spec.slice(6));
  else openDetail(view.spec, view.trait, false);
}

export {
  artifactChipHtml,
  detailBackHtml,
  detailLink,
  goBackDetail,
  openDetail,
  registerDetailKind,
};
