// Magic Survival — Fusion Codex (v0.9941): Artifact helpers, Build Planner tab (Build / Run / Gear), Reddit export, share URL.

import { BASE_SLOT_LEVELS, ICONS, OVERMIND_ID, SHIELD_ID, STORAGE_KEYS, escapeHtml, showToast, state } from './state.js';
import { canMoveSlot, getArtifactName, getBonusSlotKinds, getClassSubjectMatches, getConflictsInPinned, getMagicArtifacts, getMagicName, getMasterySynergy, getMaxSlots, getRarityClass, getSlotLabel, getSubjectSummary, iconHtml, isBonusSlot, isMaterialKept, isPassiveMain, isRuleCombo, moveSlot, ordinal, saveChecklistState, subjectIconId, syncHash, togglePin } from './build.js';
import { switchTab } from './combinator.js';
import { artifactChipHtml, detailLink } from './details.js';
import { renderUltimateChecklist } from './builds.js';
// --- Artifact Rendering Helpers (verified Encyclopedia text) ---
function renderArtifactEffectsList(artifacts) {
  return `<ul class="artifact-effect-list">${artifacts.map(a => `
    <li class="artifact-effect-item">
      <div class="artifact-effect-head">
        ${detailLink(`artifact:${a.id}`, `${iconHtml('artifact', a.id, 'ico-md')}<span class="artifact-effect-name ${getRarityClass(a.rarity)}">${escapeHtml(a.name)}</span>`, 'effect-link')}
        <span class="artifact-effect-rarity">${escapeHtml(a.rarity)}</span>
      </div>
      ${(a.effects || []).map(e => `<div class="artifact-effect-text">${escapeHtml(e)}</div>`).join('')}
      ${(a.penalties || []).map(p => `<div class="artifact-effect-text penalty">${escapeHtml(p)}</div>`).join('')}
    </li>`).join('')}</ul>`;
}

function renderArtifactGroupHtml(magicId) {
  const name = getMagicName(magicId);
  const arts = getMagicArtifacts(magicId);
  if (arts.length === 0) {
    return `<div class="artifact-magic-group"><div class="artifact-magic-head">${detailLink(`magic:${magicId}`, `${iconHtml('magic', magicId, 'ico-md')}<span>${escapeHtml(name)}</span>`)}</div><div class="artifact-empty-note">No artifact text mentions ${escapeHtml(name)}.</div></div>`;
  }
  const mastery = getMasterySynergy(magicId);
  const masterySet = new Set(mastery ? mastery.requires : []);
  const masteryHtml = mastery
    ? `<div class="artifact-mastery-line">${detailLink(`synergy:${mastery.id}`, `${iconHtml('synergy', mastery.id, 'ico-sm')}<strong>${escapeHtml(mastery.name)}</strong>`)} synergy (${mastery.requires.map(id => escapeHtml(getArtifactName(id))).join(' + ')}): ${mastery.effects.map(escapeHtml).join('; ')}</div>`
    : '';
  const chips = arts.map(a => artifactChipHtml(a, masterySet.has(a.id) ? ' mastery' : '')).join('');
  return `
    <div class="artifact-magic-group">
      <div class="artifact-magic-head">${detailLink(`magic:${magicId}`, `${iconHtml('magic', magicId, 'ico-md')}<span>${escapeHtml(name)}</span>`)}<span class="artifact-count">${arts.length} artifacts</span></div>
      <div class="artifact-chip-row">${chips}</div>
      ${masteryHtml}
      <details class="artifact-effects"><summary>Show effects</summary>${renderArtifactEffectsList(arts)}</details>
    </div>
  `;
}

// Artifacts & synergies whose text boosts every Combination Magic (Domain of Power, Dragontongue, Dominus).
function renderComboBoostersHtml() {
  const boosters = state.artifactsData?.combination_boosters;
  if (!boosters) return '';
  const arts = boosters.artifacts.map(id => state.artifactMap.get(id)).filter(Boolean);
  const syns = boosters.synergies.map(id => state.synergyMap.get(id)).filter(Boolean);
  if (arts.length === 0 && syns.length === 0) return '';
  const synHtml = syns.map(s => `<div class="artifact-mastery-line">${detailLink(`synergy:${s.id}`, `${iconHtml('synergy', s.id, 'ico-sm')}<strong>${escapeHtml(s.name)}</strong>`)} synergy (${s.requires.map(id => escapeHtml(getArtifactName(id))).join(' + ')}): ${s.effects.map(escapeHtml).join('; ')}</div>`).join('');
  return `
    <div class="artifact-magic-group boosters">
      <div class="artifact-magic-head">${ICONS.heptagram}<span>Every Combination</span></div>
      <div class="artifact-chip-row">${arts.map(a => artifactChipHtml(a)).join('')}</div>
      ${synHtml}
      <details class="artifact-effects"><summary>Show effects</summary>${renderArtifactEffectsList(arts)}</details>
    </div>
  `;
}

// --- Rendering UI: Build Planner Tab ---
function renderPlanner() {
  const slotsGrid = document.getElementById('planner-slots-grid');
  const warningEl = document.getElementById('conflict-warning-container');
  const artPriorityList = document.getElementById('artifact-priority-list');
  const recContainer = document.getElementById('recommendation-container');
  const checklistContainer = document.getElementById('checklist-container');
  if (!slotsGrid) return;

  const maxSlots = getMaxSlots();

  // 0. Slot count beside the Build / Run / Gear tabs; an empty build shows one card instead of empty panels
  document.getElementById('tab-planner')?.classList.toggle('is-empty', state.pinned.length === 0);
  const countEl = document.getElementById('planner-slot-count');
  if (countEl) countEl.textContent = `${state.pinned.length} / ${maxSlots} slots`;
  const dopToggle = document.getElementById('toggle-domain-of-power');
  if (dopToggle) dopToggle.checked = state.domainOfPower;

  // 1. Slot cards in rows of 3 (Lv label, art, name, recipe; ✕ top-right, ‹ › at the bottom)
  slotsGrid.innerHTML = Array.from({ length: maxSlots }, (_, i) => {
    const cid = state.pinned[i];
    const slotLabel = getSlotLabel(i);
    const badgeClass = isBonusSlot(i) ? 'slot-level-badge bonus' : 'slot-level-badge';
    if (cid) {
      const c = state.comboMap.get(cid);
      const mainM = getMagicName(c.main.magic_id);
      const matM = getMagicName(c.material.magic_id);
      const recipe = isRuleCombo(c)
        ? `<span class="rc-rule">${escapeHtml(mainM)} + ${escapeHtml(ordinal(c.recipe.slot))} slot only</span>`
        : `<span class="rc-main">${escapeHtml(mainM)}</span> + <span class="${isMaterialKept(c) ? 'rc-main' : 'rc-mat'}">${escapeHtml(matM)}</span>`;
      return `
        <div class="planner-slot-card" data-slot-index="${i}">
          <span class="${badgeClass}">${slotLabel}</span>
          <button type="button" class="btn-remove-slot" data-unpin="${escapeHtml(c.id)}" title="Remove from build" aria-label="Remove ${escapeHtml(c.name)}">${ICONS.close}</button>
          ${detailLink(`combo:${c.id}`, `<img class="planner-slot-thumb" src="./assets/thumbs/${escapeHtml(c.id)}.webp" alt="" draggable="false" /><span class="planner-slot-name">${escapeHtml(c.name)}</span>`, 'planner-slot-open')}
          <span class="planner-slot-recipe">${recipe}</span>
          ${state.pinned.length > 1 ? `
          <div class="slot-moves">
            <button type="button" class="btn-move-slot" data-move="${i}" data-dir="-1" title="Move to the earlier slot" aria-label="Move ${escapeHtml(c.name)} to the earlier slot"${canMoveSlot(i, -1) ? '' : ' disabled'}>${ICONS.chevronLeft}</button>
            <button type="button" class="btn-move-slot" data-move="${i}" data-dir="1" title="Move to the later slot" aria-label="Move ${escapeHtml(c.name)} to the later slot"${canMoveSlot(i, 1) ? '' : ' disabled'}>${ICONS.chevronRight}</button>
          </div>` : ''}
        </div>
      `;
    }
    return `
      <button type="button" class="planner-slot-card empty" data-slot-index="${i}" aria-label="Slot ${i + 1}, ${slotLabel}: pick a combination">
        <span class="${badgeClass}">${slotLabel}</span>
        <span class="planner-empty-plus">+</span>
        <span class="planner-empty-text">Pick a combination</span>
      </button>
    `;
  }).join('');

  slotsGrid.querySelectorAll('.btn-remove-slot').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      togglePin(btn.dataset.unpin);
    });
  });

  slotsGrid.querySelectorAll('.btn-move-slot').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      moveSlot(Number(btn.dataset.move), Number(btn.dataset.dir));
    });
  });

  slotsGrid.querySelectorAll('.planner-slot-card.empty').forEach(card => {
    card.addEventListener('click', () => {
      switchTab('combinator');
      showToast('Select a fusion to pin to your build.', 'info');
    });
  });

  // 2. Conflict Warning Banner
  const conflicts = getConflictsInPinned();
  if (warningEl) {
    warningEl.classList.toggle('hidden', conflicts.length === 0);
    if (conflicts.length > 0) {
      warningEl.innerHTML = `
        <div class="conflict-warning-banner">
          ${ICONS.warning}
          <div>
            <strong>Build Conflict Detected:</strong>
            ${conflicts.map(c => `<div>${escapeHtml(c.magicName)} is required by both <em>${c.combos.map(escapeHtml).join('</em> and <em>')}</em>. In game, a magic cannot be consumed twice.</div>`).join('')}
          </div>
        </div>
      `;
    } else {
      warningEl.innerHTML = '';
    }
  }

  // 2b. Factual combo notes (Overmind restriction, Bishop keeps Shield)
  const notesEl = document.getElementById('planner-notes-container');
  if (notesEl) {
    const notes = [];
    if (state.pinned.includes(OVERMIND_ID)) {
      notes.push('<strong>Overmind active</strong> — only Combined Spells can be cast; extra Active Magic levels boost ATK, Size &amp; CDR.');
    }
    const ruleCombo = state.pinned.map(id => state.comboMap.get(id)).find(isRuleCombo);
    if (ruleCombo) {
      const openSlots = BASE_SLOT_LEVELS.length + getBonusSlotKinds().length;
      notes.push(`<strong>${escapeHtml(ruleCombo.name)} active</strong> — no Magic Combination is possible after it${openSlots > state.pinned.length ? '; the remaining slots are closed' : ''}.`);
    }
    const shieldCombos = state.pinned
      .map(id => state.comboMap.get(id))
      .filter(c => c && (c.main.magic_id === SHIELD_ID || c.material.magic_id === SHIELD_ID));
    if (shieldCombos.length > 0) {
      notes.push(`<strong>Bishop class</strong> — Shield remains active even when used in Combination Magic (${shieldCombos.map(c => escapeHtml(c.name)).join(', ')}).`);
    }
    notesEl.classList.toggle('hidden', notes.length === 0);
    notesEl.innerHTML = notes.map(n => `<div class="planner-note">${ICONS.heptagram}<span>${n}</span></div>`).join('');
  }

  // 3. Artifact Priority: real artifact names per Main Magic + boosters for every combination
  if (artPriorityList) {
    if (state.pinned.length === 0) {
      artPriorityList.innerHTML = '<span class="placeholder-dim-text">Pin fusions above to identify your Main Magic artifacts.</span>';
    } else {
      const uniqueMainMagics = new Set();
      const buildWideCombos = [];
      const ruleCombos = [];
      for (const cid of state.pinned) {
        const c = state.comboMap.get(cid);
        if (!c) continue;
        if (isRuleCombo(c)) ruleCombos.push(c.name);
        else if (isPassiveMain(c)) buildWideCombos.push(c.name);
        else uniqueMainMagics.add(c.main.magic_id);
      }

      const groupsHtml = Array.from(uniqueMainMagics).map(renderArtifactGroupHtml).join('');
      const buildWideHtml = buildWideCombos.length > 0
        ? `<div class="artifact-buildwide-note"><strong>${buildWideCombos.map(escapeHtml).join(' &amp; ')}:</strong> build-wide support with a passive Main Magic — no spell-specific artifacts to scale with.</div>`
        : '';
      const ruleHtml = ruleCombos.length > 0
        ? `<div class="artifact-buildwide-note"><strong>${ruleCombos.map(escapeHtml).join(' &amp; ')}:</strong> no Main Magic — it scales with your Active Magic levels, not with spell-specific artifacts.</div>`
        : '';
      artPriorityList.innerHTML = groupsHtml + buildWideHtml + ruleHtml + renderComboBoostersHtml();
    }
  }

  // 4. Class & Test Subject tied to each pinned Main Magic (verified in-game bonuses)
  if (recContainer) {
    const matches = getClassSubjectMatches();
    if (!matches) {
      recContainer.innerHTML = '<span class="placeholder-dim-text">Pin at least one fusion to see the class and test subject tied to each Main Magic.</span>';
    } else {
      const magicHtml = matches.byMagic.map((m, i) => {
        const head = `<div class="rec-magic-line">${iconHtml('magic', m.magicId, 'ico-sm')}Main Magic: <strong>${escapeHtml(m.magicName)}</strong></div>`;
        if (!m.cls) {
          return `<div class="rec-item ${i > 0 ? 'rec-item-bordered' : ''}">${head}<div class="rec-hint">No class or test subject is tied to ${escapeHtml(m.magicName)}.</div></div>`;
        }
        const clsBonuses = m.isSpecialist ? m.cls.base_bonuses : (m.cls.base_bonuses || []).concat(m.cls.mastery_bonuses || []).filter(b => b.includes(m.magicName));
        return `
          <div class="rec-item ${i > 0 ? 'rec-item-bordered' : ''}">
            ${head}
            <div class="rec-title-line">
              ${detailLink(`class:${m.cls.id}`, `${iconHtml('class', m.cls.id, 'ico-md')}<span class="rec-name">${escapeHtml(m.cls.name)}</span>`)}
              <span class="rec-badge">${m.isSpecialist ? 'Class' : 'Related class'}</span>
            </div>
            <div class="rec-reason">${clsBonuses.map(escapeHtml).join(' · ')}</div>
            ${m.subject ? `
              <div class="rec-title-line rec-subject-line">
                ${detailLink(`subject:${m.subject.id}`, `${iconHtml('subject', subjectIconId(m.subject), 'ico-md')}<span class="rec-name">${escapeHtml(m.subject.name)}</span>`)}
                <span class="rec-badge">Test subject</span>
              </div>
              <div class="rec-reason">${escapeHtml(getSubjectSummary(m.subject))}</div>
            ` : ''}
          </div>
        `;
      }).join('');

      const archmageHtml = matches.archmage ? `
        <div class="rec-item rec-item-bordered">
          <div class="rec-title-line">
            ${detailLink(`class:${matches.archmage.id}`, `${iconHtml('class', matches.archmage.id, 'ico-md')}<span class="rec-name">${escapeHtml(matches.archmage.name)}</span>`)}
            <span class="rec-badge">Combination class</span>
          </div>
          <div class="rec-reason">${matches.archmage.base_bonuses.concat(matches.archmage.mastery_bonuses).filter(b => b.includes('Combination')).map(escapeHtml).join(' · ')}</div>
        </div>
      ` : '';

      const ultimateNote = state.classesData.meta?.ultimate_requirement
        ? `<div class="rec-hint rec-footnote">${escapeHtml(state.classesData.meta.ultimate_requirement)}</div>`
        : '';

      recContainer.innerHTML = `<div class="recommendation-box">${magicHtml}${archmageHtml}${ultimateNote}</div>`;
    }
  }

  // 5. In-Run Leveling Checklist (Grouped by Base Magic with Conflict Indicators)
  if (checklistContainer) {
    if (state.pinned.length === 0) {
      checklistContainer.innerHTML = '<span class="placeholder-dim-text">No magics to track. Pin fusions above to generate your in-run checklist.</span>';
    } else {
      // Group requirements by magic_id
      const magicGroups = {};

      for (const cid of state.pinned) {
        const c = state.comboMap.get(cid);
        if (!c || isRuleCombo(c)) continue;

        // Main magic
        const mId = c.main.magic_id;
        if (!magicGroups[mId]) magicGroups[mId] = [];
        magicGroups[mId].push({
          comboName: c.name,
          role: 'Main',
          attr: c.main.attribute,
          level: c.main.level,
          key: `${mId}:${c.main.attribute}:${c.main.level}`
        });

        // Material magic (or a kept passive, e.g. Perpetual Engine's Intelligence)
        const matId = c.material.magic_id;
        if (!magicGroups[matId]) magicGroups[matId] = [];
        magicGroups[matId].push({
          comboName: c.name,
          role: isMaterialKept(c) ? 'Kept' : 'Material',
          attr: c.material.attribute,
          level: c.material.level,
          key: `${matId}:${c.material.attribute}:${c.material.level}`
        });
      }

      let groupsHtml = '';
      for (const mId in magicGroups) {
        const reqs = magicGroups[mId];
        const magicObj = state.magicMap.get(mId);
        const magicName = magicObj ? magicObj.name : mId;
        const isConflict = reqs.length > 1;

        groupsHtml += `
          <div class="magic-checklist-group ${isConflict ? 'has-conflict' : ''}">
            <div class="magic-group-header">
              <span class="magic-group-name">${detailLink(`magic:${mId}`, `${iconHtml('magic', mId, 'ico-sm')}${escapeHtml(magicName)}`)}</span>
              ${isConflict ? '<span class="conflict-badge">Conflict</span>' : ''}
            </div>
            <div class="group-checklist-items">
              ${reqs.map(req => {
                const isChecked = Boolean(state.checklist[req.key]);
                const roleClass = req.role === 'Material' ? 'material' : 'main';
                return `
                  <div class="checklist-item ${isChecked ? 'checked' : ''}" data-check-key="${escapeHtml(req.key)}">
                    <div class="check-box">${isChecked ? ICONS.check : ''}</div>
                    <div class="check-info">
                      <span class="check-attr-desc">${escapeHtml(req.attr)} (Lv.${req.level})</span>
                      <span class="check-role-pill ${roleClass}">${req.role} · ${escapeHtml(req.comboName)}</span>
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          </div>
        `;
      }

      checklistContainer.innerHTML = groupsHtml;

      checklistContainer.querySelectorAll('.checklist-item').forEach(el => {
        el.addEventListener('click', () => {
          const k = el.dataset.checkKey;
          state.checklist[k] = !state.checklist[k];
          saveChecklistState();
          renderPlanner();
        });
      });
    }
  }

  // 6. Disable Export/Share buttons when no pinned fusions
  const btnReddit = document.getElementById('btn-copy-reddit');
  const btnShare = document.getElementById('btn-share-url');
  const hasPinned = state.pinned.length > 0;
  if (btnReddit) {
    btnReddit.classList.toggle('disabled', !hasPinned);
    btnReddit.disabled = !hasPinned;
  }
  if (btnShare) {
    btnShare.classList.toggle('disabled', !hasPinned);
    btnShare.disabled = !hasPinned;
  }

  // 6. Ultimate checklist follows the pinned build
  renderUltimateChecklist();
}

// --- Rich Reddit Markdown Exporter ---
function exportRedditMarkdown() {
  if (state.pinned.length === 0) {
    showToast('Please pin at least one combination before exporting.', 'warning');
    return;
  }

  const matches = getClassSubjectMatches();

  const uniqueMainMagics = new Set();
  for (const cid of state.pinned) {
    const c = state.comboMap.get(cid);
    if (c && !isPassiveMain(c) && !isRuleCombo(c)) uniqueMainMagics.add(c.main.magic_id);
  }
  const artifactLines = Array.from(uniqueMainMagics).map(mid => {
    const names = getMagicArtifacts(mid).map(a => a.name);
    return `- **${getMagicName(mid)}:** ${names.length > 0 ? names.join(', ') : 'no magic-specific artifacts'}`;
  });

  const rows = state.pinned.map((id, i) => {
    const c = state.comboMap.get(id);
    if (isRuleCombo(c)) {
      return `| ${getSlotLabel(i)} | **${c.name}** | Requires ${getMagicName(c.main.magic_id)} (${c.main.attribute}) | ${c.material.attribute} |`;
    }
    const mainM = getMagicName(c.main.magic_id);
    const matM = getMagicName(c.material.magic_id);
    const mainNote = isPassiveMain(c) ? ' *(Passive · Build-wide, no spell artifacts)*' : '';
    const keptNote = isMaterialKept(c) ? ' *(Passive · Kept)*' : '';
    return `| ${getSlotLabel(i)} | **${c.name}** | ${mainM} — ${c.main.attribute} (Lv.${c.main.level})${mainNote} | ${matM} — ${c.material.attribute} (Lv.${c.material.level})${keptNote} |`;
  }).join('\n');

  let md = `### Magic Survival (v0.9941) Build\n\n`;
  if (state.domainOfPower) {
    md += `**Domain of Power:** owned (+1 combination slot)\n`;
  }
  if (matches) {
    const classLines = matches.byMagic
      .filter(m => m.cls)
      .map(m => `${m.magicName} → ${m.cls.name}${m.subject ? ` (Test Subject: ${m.subject.name})` : ''}`);
    if (classLines.length > 0) {
      md += `**Class / Test Subject per Main Magic:** ${classLines.join('; ')}\n`;
    }
  }
  md += `**Artifacts (Main Magics only scale combinations):**\n${artifactLines.length > 0 ? artifactLines.join('\n') : '- None'}\n\n`;
  md += `| Slot | Combination | Main Magic (Artifact Scaled) | Material Magic (Consumed) |\n`;
  md += `| :--- | :--- | :--- | :--- |\n`;
  md += `${rows}\n\n`;
  md += `*Created with Magic Survival Fusion Codex — r/magic_survival*`;

  navigator.clipboard.writeText(md)
    .then(() => showToast('Copied Reddit Markdown Table to clipboard!', 'success'))
    .catch(() => showToast('Clipboard write failed. Please check permissions.', 'error'));
}

// --- Share URL Link ---
function copyShareUrl() {
  syncHash();
  navigator.clipboard.writeText(window.location.href)
    .then(() => showToast('Copied shareable build URL to clipboard!', 'success'))
    .catch(() => showToast('Clipboard write failed. Please check permissions.', 'error'));
}

function resetChecklist() {
  state.checklist = {};
  saveChecklistState();
  renderPlanner();
  showToast('In-run leveling checklist reset.', 'info');
}

// --- Build / Run / Gear views (the last one used is remembered on this device) ---
const PLANNER_VIEWS = ['build', 'run', 'gear'];

function setPlannerView(view, remember = true) {
  const next = PLANNER_VIEWS.includes(view) ? view : 'build';
  for (const v of PLANNER_VIEWS) {
    const on = v === next;
    document.getElementById(`planner-view-${v}`)?.classList.toggle('hidden', !on);
    const tab = document.getElementById(`planner-tab-${v}`);
    if (!tab) continue;
    tab.classList.toggle('is-active', on);
    tab.setAttribute('aria-selected', String(on));
    tab.tabIndex = on ? 0 : -1;
  }
  if (remember) {
    try { localStorage.setItem(STORAGE_KEYS.PLANNER_VIEW, next); } catch { /* storage blocked: the view just is not remembered */ }
  }
}

function initPlannerTabs() {
  let saved = 'build';
  try { saved = localStorage.getItem(STORAGE_KEYS.PLANNER_VIEW) || 'build'; } catch { /* storage blocked */ }
  setPlannerView(saved, false);
  const tabs = document.querySelector('.planner-tabs');
  tabs?.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-planner-view]');
    if (btn) setPlannerView(btn.dataset.plannerView);
  });
  tabs?.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    const current = PLANNER_VIEWS.findIndex(v => document.getElementById(`planner-tab-${v}`)?.classList.contains('is-active'));
    const next = PLANNER_VIEWS[(current + (e.key === 'ArrowRight' ? 1 : PLANNER_VIEWS.length - 1)) % PLANNER_VIEWS.length];
    setPlannerView(next);
    document.getElementById(`planner-tab-${next}`)?.focus();
  });
  document.getElementById('btn-browse-combos')?.addEventListener('click', () => switchTab('combinator'));
  document.getElementById('planner-ult-row')?.addEventListener('click', () => {
    setPlannerView('run');
    document.getElementById('ultimate-check')?.scrollIntoView({ block: 'start' });
  });
}

export {
  initPlannerTabs,
  setPlannerView,
  copyShareUrl,
  exportRedditMarkdown,
  renderArtifactEffectsList,
  renderPlanner,
  resetChecklist,
};
