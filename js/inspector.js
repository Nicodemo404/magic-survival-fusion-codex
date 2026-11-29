// Magic Survival — Fusion Codex (v0.9941): Combination sheet (inspector modal) and its damage numbers.

import { ICONS, escapeHtml, highlightMechanicText, showToast, state } from './state.js';
import { formatNumber, getCategoryLabel, getComboNotes, getMagicArtifacts, getMagicName, getSlotLabel, getUltimate, iconHtml, isMaterialKept, isPassiveMain, isRuleCombo, ordinal, subjectIconId, togglePin } from './build.js';
import { renderCombinations, switchTab } from './combinator.js';
import { detailBackHtml, detailLink } from './details.js';
import { renderSupportCalcHtml, wireSupportCalc } from './calc.js';
// --- Detail Inspector Modal ---
function openInspectorModal(comboId) {
  const combo = state.comboMap.get(comboId);
  if (!combo) return;

  state.activeModalCombo = combo;
  state.currentView = { spec: `combo:${combo.id}`, trait: '' };
  const modal = document.getElementById('detail-modal');
  const content = document.getElementById('modal-content');
  if (!modal || !content) return;

  const mainMagic = state.magicMap.get(combo.main.magic_id);
  const matMagic = state.magicMap.get(combo.material.magic_id);
  const mainName = mainMagic ? mainMagic.name : getMagicName(combo.main.magic_id);
  const matName = matMagic ? matMagic.name : getMagicName(combo.material.magic_id);

  const isPinned = state.pinned.includes(combo.id);
  const kept = isMaterialKept(combo);
  const passiveMain = isPassiveMain(combo);
  const matFate = kept ? 'is kept as a passive (not consumed)' : 'is consumed';
  const mainArtifacts = passiveMain ? [] : getMagicArtifacts(combo.main.magic_id);
  const mainArtifactsText = mainArtifacts.length > 0
    ? `: ${mainArtifacts.map(a => escapeHtml(a.name)).join(', ')}`
    : '';
  const artifactNoteHtml = isRuleCombo(combo)
    ? `<strong>Artifacts:</strong> No Main Magic: ${escapeHtml(combo.name)} scales with your Active Magic levels, not with spell-specific artifacts.`
    : passiveMain
    ? `<strong>Artifacts:</strong> Build-wide support fusion — <em>${escapeHtml(mainName)}</em> is a passive with no spell-specific artifacts, so this fusion doesn't scale with single-magic artifacts. <em>${escapeHtml(matName)}</em> ${matFate}.`
    : `<strong>Artifacts:</strong> Only <em>${escapeHtml(mainName)}</em> artifacts boost this fusion${mainArtifactsText}. <em>${escapeHtml(matName)}</em> ${matFate}.`;
  const comboNotes = getComboNotes(combo);
  const comboNotesHtml = comboNotes.length > 0
    ? `<div class="modal-notes-box">${comboNotes.map(n => `<div class="modal-note-item">${n}</div>`).join('')}</div>`
    : '';

  const taxTags = (state.taxonomy && state.taxonomy.combination_tags) ? (state.taxonomy.combination_tags[combo.id] || {}) : {};
  const comboElements = (taxTags.elements || []).map(eid => {
    const el = state.elementMap.get(eid);
    return { id: eid, label: el ? el.label.split('/')[0].trim() : eid };
  });
  const comboScalings = (taxTags.functional || [])
    .filter(fid => fid.endsWith('_scaling'))
    .map(fid => {
      const fObj = (state.taxonomy.functional_filters || []).find(item => item.id === fid);
      return { id: fid, label: fObj ? fObj.label : fid };
    });

  const tagsPillsHtml = [
    ...comboElements.map(el => `<span class="modal-tag-pill element">${escapeHtml(el.label)}</span>`),
    ...comboScalings.map(sc => `<span class="modal-tag-pill scaling">${escapeHtml(sc.label)}</span>`)
  ].join('');

  content.innerHTML = `
    <div class="modal-hero cat-${escapeHtml(combo.category.toLowerCase())}">
      <img class="modal-hero-img" src="./assets/thumbs/${escapeHtml(combo.id)}.webp" alt="" draggable="false" />
      <div class="modal-hero-info">
        <div class="modal-badges-row">
          <span class="cat-tag ${combo.category.toLowerCase()}">${escapeHtml(getCategoryLabel(combo.category))}</span>
          ${isPinned ? `<span class="modal-pinned-tag">${ICONS.pin}<span>${escapeHtml(getSlotLabel(state.pinned.indexOf(combo.id)))}</span></span>` : ''}
        </div>
        <div class="modal-title">${escapeHtml(combo.name)}</div>
        ${tagsPillsHtml ? `<div class="modal-tags-row">${tagsPillsHtml}</div>` : ''}
      </div>
    </div>

    <button type="button" class="btn-view-card" id="btn-open-lightbox">
      ${ICONS.zoom} <span>View In-Game Card</span>
    </button>

    ${isRuleCombo(combo) ? renderRuleRecipeHtml(combo) : ''}
    <div class="modal-recipe-box${isRuleCombo(combo) ? ' hidden' : ''}">
      <div class="modal-recipe-block main">
        <div class="modal-recipe-tag">${passiveMain ? 'MAIN · PASSIVE (BUILD-WIDE)' : 'MAIN · ARTIFACT SCALED'}</div>
        <div class="modal-recipe-val">${detailLink(`magic:${combo.main.magic_id}`, `${iconHtml('magic', combo.main.magic_id, 'ico-lg')}<span>${escapeHtml(mainName)} — ${escapeHtml(combo.main.attribute)} (Lv.${combo.main.level})</span>`, '', combo.main.attribute)}</div>
      </div>
      <div class="modal-recipe-block ${kept ? 'main kept' : 'material'}">
        <div class="modal-recipe-tag">${kept ? 'SECOND MAGIC (PASSIVE · KEPT)' : 'MATERIAL · CONSUMED'}</div>
        <div class="modal-recipe-val">${detailLink(`magic:${combo.material.magic_id}`, `${iconHtml('magic', combo.material.magic_id, 'ico-lg')}<span>${escapeHtml(matName)} — ${escapeHtml(combo.material.attribute)} (Lv.${combo.material.level})</span>`, '', combo.material.attribute)}</div>
      </div>
    </div>

    ${renderComboNumbersHtml(combo)}

    <div class="modal-mechanics-box">
      <div class="modal-mechanics-title">In-Game Mechanics</div>
      ${(combo.mechanics || []).map(m => `<div class="mechanics-text">• ${highlightMechanicText(m)}</div>`).join('')}
    </div>

    ${renderHowItWorksHtml(combo)}
    ${renderSupportCalcHtml(combo)}

    ${combo.buffs && combo.buffs.length > 0 ? `
      <div class="modal-buffs-box">
        <div class="modal-section-tag buff">BUFF STATS:</div>
        ${combo.buffs.map(b => `<div class="modal-buff-item">▲ ${escapeHtml(b)}</div>`).join('')}
      </div>
    ` : ''}

    ${combo.penalties && combo.penalties.length > 0 ? `
      <div class="modal-penalties-box">
        <div class="modal-section-tag penalty">PENALTY STATS:</div>
        ${combo.penalties.map(p => `<div class="modal-penalty-item">▼ ${escapeHtml(p)}</div>`).join('')}
      </div>
    ` : ''}

    <div class="modal-scaling-note">
      ${artifactNoteHtml}
    </div>

    ${comboNotesHtml}

    <div class="modal-actions-grid">
      <button type="button" class="btn-action" id="btn-modal-partner">
        ${ICONS.heptagram} <span>Find Compatible</span>
      </button>
      <button type="button" class="btn-action ${isPinned ? 'primary' : ''}" id="btn-modal-pin">
        ${ICONS.pin} <span>${isPinned ? 'Unpin Fusion' : 'Pin Fusion'}</span>
      </button>
    </div>
  `;
  if (state.detailHistory.length) content.insertAdjacentHTML('afterbegin', detailBackHtml());
  applyBarWidths(content);
  wireSupportCalc(content);

  modal.classList.add('open');
  content.scrollTop = 0;
  modal.querySelector('.modal-dialog')?.scrollTo?.(0, 0);

  document.getElementById('btn-open-lightbox')?.addEventListener('click', () => {
    openLightbox(`./assets/cards/${combo.id}.webp`);
  });

  document.getElementById('btn-modal-partner')?.addEventListener('click', () => {
    state.filters.partnerFor = combo.id;
    closeInspectorModal();
    switchTab('combinator');
    renderCombinations();
    showToast(`Showing partners with zero shared magics for ${combo.name}.`, 'info');
  });

  document.getElementById('btn-modal-pin')?.addEventListener('click', () => {
    togglePin(combo.id);
    openInspectorModal(combo.id);
  });
}

function closeInspectorModal() {
  const modal = document.getElementById('detail-modal');
  if (modal) modal.classList.remove('open');
  state.activeModalCombo = null;
  state.detailHistory = [];
  state.currentView = null;
}

function openLightbox(imgSrc) {
  const lb = document.getElementById('lightbox-modal');
  const img = document.getElementById('lightbox-image');
  if (lb && img) {
    img.src = imgSrc;
    lb.classList.add('open');
  }
}

function closeLightbox() {
  const lb = document.getElementById('lightbox-modal');
  if (lb) lb.classList.remove('open');
}

// --- Combination numbers: in-game Encyclopedia base stats x the card's "Increase <Main> Damage by NX" ---
// Objective arithmetic only (community method, verified against the published ultimate values). Not a DPS ranking.
function applyBarWidths(root) {
  root.querySelectorAll('[data-pct]').forEach(el => { el.style.width = `${el.dataset.pct}%`; });
}

function getComboNumbers(comboId) {
  return state.magicsData?.combination_numbers?.[comboId] || null;
}

const HOW_SOURCE_LABELS = { card: 'In-game card', game_files: 'Game files', community: 'Community', unconfirmed: 'Not confirmed' };

// Plain-language explanation of the support combinations, each line tagged with where it comes from
function renderHowItWorksHtml(combo) {
  const items = combo.how_it_works || [];
  if (items.length === 0) return '';
  return `
    <div class="modal-how-box">
      <div class="modal-mechanics-title">How it works</div>
      ${items.map(x => `
        <div class="how-item${x.source === 'unconfirmed' ? ' unconfirmed' : ''}">
          <span class="how-src how-src-${escapeHtml(x.source)}">${escapeHtml(HOW_SOURCE_LABELS[x.source] || x.source)}</span>
          <span class="how-text">${escapeHtml(x.text)}${x.ref ? ` <span class="note-source">(${escapeHtml(x.ref)})</span>` : ''}</span>
        </div>`).join('')}
    </div>`;
}

function renderRuleRecipeHtml(combo) {
  const req = state.comboMap.get(combo.recipe.requires_combination_id);
  return `
    <div class="modal-recipe-box">
      <div class="modal-recipe-block main">
        <div class="modal-recipe-tag">REQUIRES COMBINATION</div>
        <div class="modal-recipe-val">${req ? detailLink(`combo:${req.id}`, `<img class="ico ico-lg ico-combo" src="./assets/thumbs/${escapeHtml(req.id)}.webp" alt="" draggable="false" /><span>${escapeHtml(req.name)} — in your build</span>`) : escapeHtml(combo.recipe.requires_combination_id)}</div>
      </div>
      <div class="modal-recipe-block material">
        <div class="modal-recipe-tag">SLOT RULE</div>
        <div class="modal-recipe-val"><span>Available only in the ${ordinal(combo.recipe.slot)} combination. No Magic Combination is possible after it.</span></div>
      </div>
    </div>`;
}

function renderComboNumbersHtml(combo) {
  if (isRuleCombo(combo)) return '';
  const nums = getComboNumbers(combo.id);
  if (!nums) return '';
  const mainId = combo.main.magic_id;
  const mainName = getMagicName(mainId);
  const row = (label, value, cls = '') => `<div class="num-row ${cls}"><span class="num-label">${label}</span><span class="num-value">${value}</span></div>`;
  const rows = [];

  if (nums.main_base_damage === null || nums.main_base_damage === undefined) {
    rows.push(`<div class="num-note">${escapeHtml(mainName)} has no Damage stat in the Encyclopedia, so no base damage can be derived.</div>`);
  } else {
    rows.push(row(`${iconHtml('magic', mainId, 'ico-sm')}${escapeHtml(mainName)} base damage`, formatNumber(nums.main_base_damage)));
    if (nums.main_cooldown) rows.push(row(`${escapeHtml(mainName)} cooldown`, escapeHtml(nums.main_cooldown)));
    if (nums.fusion_multiplier) {
      rows.push(row('Fusion multiplier (card text)', `×${formatNumber(nums.fusion_multiplier)}`));
      rows.push(row('Fusion base damage', formatNumber(nums.fusion_base_damage), 'num-key'));
    } else {
      rows.push(`<div class="num-note">The card has no “Increase ${escapeHtml(mainName)} Damage by NX” line, so the fusion base damage is not derivable from in-game text.</div>`);
    }
    if (nums.trait_multiplier && nums.with_trait_multiplier) {
      rows.push(row(`With ${escapeHtml(combo.main.attribute)} trait ×${formatNumber(nums.trait_multiplier)} (separate tag)`, formatNumber(nums.with_trait_multiplier)));
    }
  }

  const ult = getUltimate(combo.id);
  if (ult) {
    const multText = ult.multiplier ? ` ×${formatNumber(ult.multiplier)}${ult.multiplier_max ? `–${formatNumber(ult.multiplier_max)}` : ''}` : '';
    const hasComputed = ult.computed_base_damage !== null && ult.computed_base_damage !== undefined;
    rows.push(row(`Ultimate ${escapeHtml(ult.ultimate)}${multText}`, hasComputed ? formatNumber(ult.computed_base_damage) : '—', 'num-key'));
    const reqCls = ult.required_class_id ? state.classMap.get(ult.required_class_id) : null;
    const reqSub = ult.required_subject_id ? state.subjectMap.get(ult.required_subject_id) : null;
    if (reqCls) rows.push(row('Ultimate needs class', detailLink(`class:${reqCls.id}`, `${iconHtml('class', reqCls.id, 'ico-sm')}${escapeHtml(reqCls.name)}`)));
    if (reqSub) rows.push(row('Ultimate needs test subject', detailLink(`subject:${reqSub.id}`, `${iconHtml('subject', subjectIconId(reqSub), 'ico-sm')}${escapeHtml(reqSub.name)}`)));
    if (ult.description) rows.push(`<div class="num-note num-ult-desc">${escapeHtml(ult.description)}</div>`);
    const pub = Array.isArray(ult.published_base_damage) ? ult.published_base_damage.map(formatNumber).join('–') : formatNumber(ult.published_base_damage);
    const notes = [];
    if (ult.published_base_damage !== null && ult.published_base_damage !== undefined) {
      notes.push(hasComputed ? `${ult.match ? 'Matches' : 'Differs from'} the community-reported base damage (${pub}).` : `Community-reported base damage: ${pub}.`);
    }
    if (ult.note) notes.push(escapeHtml(ult.note));
    if (ult.older_multiplier) notes.push(`Earlier community value: ×${formatNumber(ult.older_multiplier)}.`);
    notes.push(`Source: ${escapeHtml(ult.source)}.`);
    rows.push(`<div class="num-note">${notes.join(' ')}</div>`);
  }

  // Same Main Magic: fusion base damage side by side (before traits, artifacts, class and ultimates)
  let compareHtml = '';
  const siblings = state.db.combinations
    .filter(c => c.main.magic_id === mainId && getComboNumbers(c.id)?.fusion_base_damage)
    .map(c => ({ c, dmg: getComboNumbers(c.id).fusion_base_damage }))
    .sort((a, b) => b.dmg - a.dmg || a.c.name.localeCompare(b.c.name));
  const currentHasDmg = siblings.some(s => s.c.id === combo.id);
  if (siblings.length > 1 || (siblings.length > 0 && !currentHasDmg)) {
    const max = Math.max(...siblings.map(s => s.dmg));
    compareHtml = `
      <div class="num-compare">
        <div class="num-compare-title">Same Main Magic · fusion base damage</div>
        ${siblings.map(s => `
          <div class="num-bar-row ${s.c.id === combo.id ? 'current' : ''}">
            <span class="num-bar-name">${s.c.id === combo.id ? escapeHtml(s.c.name) : detailLink(`combo:${s.c.id}`, escapeHtml(s.c.name))}</span>
            <span class="num-bar-track"><span class="num-bar-fill" data-pct="${Math.max(4, Math.round(s.dmg / max * 100))}"></span></span>
            <span class="num-bar-val">${formatNumber(s.dmg)}</span>
          </div>`).join('')}
        ${currentHasDmg ? '' : `
          <div class="num-bar-row current">
            <span class="num-bar-name">${escapeHtml(combo.name)}</span>
            <span class="num-bar-track"></span>
            <span class="num-bar-val">—</span>
          </div>`}
        <div class="num-note">${currentHasDmg ? '' : `${escapeHtml(combo.name)} has no fusion damage multiplier on its card, so only the other ${escapeHtml(mainName)} combinations have a number. `}Base damage per hit only. Cooldown, hit count, area and traits differ, so this is not a DPS comparison.</div>
      </div>`;
  }

  return `
    <div class="modal-numbers-box">
      <div class="modal-mechanics-title">Damage Numbers</div>
      ${rows.join('')}
      ${compareHtml}
      <div class="num-source">Encyclopedia base stats × card text (community method). Traits, artifacts, class and talents multiply on top.</div>
    </div>
  `;
}

export {
  applyBarWidths,
  closeInspectorModal,
  closeLightbox,
  openInspectorModal,
};
