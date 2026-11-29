// Magic Survival — Fusion Codex (v0.9941): Slot rules, pinned build persistence, rule combinations (DEM), conflicts, class & subject matching.

import { APP_SHELL_ASSET_COUNT, BASE_SLOT_LEVELS, CATEGORY_LABELS, DOP_BONUS_SLOTS, GOC_BONUS_SLOTS, GOC_ID, SHIELD_ID, STORAGE_KEYS, escapeHtml, showToast, state } from './state.js';
import { renderCombinations, updateDock } from './combinator.js';
import { renderPlanner } from './planner.js';
// --- Slot, Category & Recipe Helpers ---
// Bonus slots after Lv.25/50/75, in order: 2 from Gate of Creation, then 1 from Domain of Power.
function getBonusSlotKinds(pinned = state.pinned, dop = state.domainOfPower) {
  const kinds = [];
  if (pinned.includes(GOC_ID)) {
    for (let i = 0; i < GOC_BONUS_SLOTS; i++) kinds.push('goc');
  }
  if (dop) {
    for (let i = 0; i < DOP_BONUS_SLOTS; i++) kinds.push('dop');
  }
  return kinds;
}

function getMaxSlots(pinned = state.pinned, dop = state.domainOfPower) {
  const total = BASE_SLOT_LEVELS.length + getBonusSlotKinds(pinned, dop).length;
  // A rule combination (Deus Ex Machina) ends Magic Combination: no slot after it stays open.
  const ruleIdx = pinned.findIndex(id => isRuleCombo(state.comboMap.get(id)));
  return ruleIdx === -1 ? total : Math.min(total, ruleIdx + 1);
}

function isBonusSlot(index) {
  return index >= BASE_SLOT_LEVELS.length;
}

function getSlotLabel(index) {
  if (!isBonusSlot(index)) return `Lv.${BASE_SLOT_LEVELS[index]}`;
  return getBonusSlotKinds()[index - BASE_SLOT_LEVELS.length] === 'dop' ? 'DoP Bonus' : 'GoC Bonus';
}

// Short labels for the narrow dock: GoC 1, GoC 2, DoP.
function getShortSlotLabel(index) {
  if (!isBonusSlot(index)) return getSlotLabel(index);
  const kinds = getBonusSlotKinds();
  const pos = index - BASE_SLOT_LEVELS.length;
  if (kinds[pos] === 'dop') return 'DoP';
  return `GoC ${kinds.slice(0, pos + 1).filter(k => k === 'goc').length}`;
}

function getArtifactName(id) {
  return state.artifactMap.get(id)?.name || id;
}

// Artifacts whose in-game text names this magic (its Mastery synergy set first).
function getMagicArtifacts(magicId) {
  const ids = state.artifactsData?.magic_artifacts?.[magicId] || [];
  return ids.map(id => state.artifactMap.get(id)).filter(Boolean);
}

function getMasterySynergy(magicId) {
  if (!state.artifactsData) return null;
  return state.artifactsData.synergies.find(s => s.mastery_magic_id === magicId) || null;
}

function getRarityClass(rarity) {
  return `rarity-${String(rarity || '').toLowerCase()}`;
}

function getMagicName(magicId) {
  return state.magicMap.get(magicId)?.name || state.specialRecipe[magicId]?.name || magicId;
}

// Deus Ex Machina: needs a combination (Overmind) and a fixed slot instead of two magics
function isRuleCombo(combo) {
  return Boolean(combo && combo.recipe);
}

function ordinal(n) {
  return `${n}${n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th'}`;
}

// Small in-game icon from the generated sprite sheets (assets/icons/icons.css): kind = magic|artifact|synergy|class|subject
function getUltimate(comboId) {
  return (state.magicsData?.ultimates || []).find(u => u.combination_id === comboId) || null;
}

function iconHtml(kind, id, extraClass = '') {
  if (!id) return '';
  if (kind === 'magic' && state.specialRecipe[id]) {
    const sp = state.specialRecipe[id];
    return sp.comboId ? `<img class="ico ico-combo${extraClass ? ' ' + extraClass : ''}" src="./assets/thumbs/${escapeHtml(sp.comboId)}.webp" alt="" draggable="false" />` : '';
  }
  return `<span class="ico ico-${kind} ico-${kind}-${escapeHtml(String(id))}${extraClass ? ' ' + extraClass : ''}" aria-hidden="true"></span>`;
}

function subjectIconId(subject) {
  return subject ? subject.id.replace(/^subject_/, '') : '';
}

function formatNumber(n) {
  if (n === null || n === undefined) return '—';
  return Number.isInteger(n) ? String(n) : String(Math.round(n * 100) / 100);
}

function getCategoryLabel(category) {
  return CATEGORY_LABELS[category] || category;
}

// Perpetual Engine keeps its second magic (Intelligence) as a passive instead of consuming it.
function isMaterialKept(combo) {
  return combo.material_consumed === false;
}

// Passive Main Magics (e.g. Intelligence) have no spell-specific artifacts: these fusions buff the whole build.
function isPassiveMain(combo) {
  return state.magicMap.get(combo.main.magic_id)?.type === 'passive';
}

function getExpectedAssetCount() {
  const comboCount = state.db ? state.db.combinations.length : 0;
  return APP_SHELL_ASSET_COUNT + comboCount * 2;
}

// Dedupe, drop unknown ids, keep Gate of Creation inside a base slot, and cap to the slots it allows.
function normalizePinned(ids, dop = state.domainOfPower) {
  const unique = [...new Set(ids)].filter(id => state.comboMap.has(id));
  const gocIdx = unique.indexOf(GOC_ID);
  if (gocIdx >= BASE_SLOT_LEVELS.length) {
    unique.splice(gocIdx, 1);
    unique.splice(BASE_SLOT_LEVELS.length - 1, 0, GOC_ID);
  }
  const valid = dropInvalidRuleCombos(unique).ids;
  return valid.slice(0, getMaxSlots(valid, dop));
}

// A rule combination must sit in its slot with its required combination before it; nothing may follow it.
function dropInvalidRuleCombos(ids) {
  const removed = [];
  let list = ids.slice();
  let changed = true;
  while (changed) {
    changed = false;
    for (let i = 0; i < list.length; i++) {
      const c = state.comboMap.get(list[i]);
      if (!isRuleCombo(c)) continue;
      const ok = i === c.recipe.slot - 1 && list.slice(0, i).includes(c.recipe.requires_combination_id) && i === list.length - 1;
      if (!ok) {
        removed.push(c.name);
        list.splice(i, 1);
        changed = true;
        break;
      }
    }
  }
  return { ids: list, removed };
}

// --- Pinned State & Persistence ---
function loadPersistedState() {
  try {
    state.domainOfPower = localStorage.getItem(STORAGE_KEYS.DOMAIN_OF_POWER) === '1';
  } catch (e) {
    state.domainOfPower = false;
  }

  try {
    const stored = localStorage.getItem(STORAGE_KEYS.PINNED);
    if (stored) {
      const parsed = JSON.parse(stored);
      if (Array.isArray(parsed)) {
        state.pinned = normalizePinned(parsed);
      }
    }
  } catch (e) {
    console.warn('Failed to parse stored pinned builds', e);
  }

  try {
    const storedCheck = localStorage.getItem(STORAGE_KEYS.CHECKLIST);
    if (storedCheck) {
      state.checklist = JSON.parse(storedCheck) || {};
    }
  } catch (e) {
    console.warn('Failed to parse checklist', e);
  }

  // URL Hash override: #build=id1,id2,id3[,...][&dop=1] takes precedence on load
  const hash = window.location.hash;
  if (hash && hash.startsWith('#build=')) {
    const [idsPart, ...params] = hash.replace('#build=', '').split('&');
    const dop = params.includes('dop=1');
    const ids = idsPart.split(',').map(s => s.trim());
    const validIds = normalizePinned(ids, dop);
    if (validIds.length > 0) {
      state.domainOfPower = dop;
      state.pinned = validIds;
      savePinnedState();
    }
  }
}

function savePinnedState() {
  try {
    localStorage.setItem(STORAGE_KEYS.PINNED, JSON.stringify(state.pinned));
    localStorage.setItem(STORAGE_KEYS.DOMAIN_OF_POWER, state.domainOfPower ? '1' : '0');
  } catch (e) {
    console.warn('LocalStorage save failed', e);
  }
  syncHash();
  updateDock();
}

// Domain of Power (Special artifact) opens 1 extra combination slot for the run.
function setDomainOfPower(enabled) {
  state.domainOfPower = Boolean(enabled);
  const maxSlots = getMaxSlots();
  const dropped = state.pinned.length > maxSlots ? state.pinned.splice(maxSlots) : [];
  if (dropped.length > 0) {
    const names = dropped.map(id => state.comboMap.get(id)?.name || id).join(', ');
    showToast(`Domain of Power slot closed. Also removed: ${names}.`, 'warning');
  } else {
    const ruleCombo = state.pinned.map(id => state.comboMap.get(id)).find(isRuleCombo);
    showToast(state.domainOfPower
      ? (ruleCombo
        ? `Domain of Power saved, but its extra slot stays closed while ${ruleCombo.name} is in your build.`
        : 'Domain of Power: 1 extra combination slot unlocked.')
      : 'Domain of Power slot removed.', 'info');
  }
  savePinnedState();
  renderCombinations();
  renderPlanner();
}

function saveChecklistState() {
  try {
    localStorage.setItem(STORAGE_KEYS.CHECKLIST, JSON.stringify(state.checklist));
  } catch (e) {
    console.warn('LocalStorage checklist save failed', e);
  }
}

// Whether a swap keeps every slot rule (rule combination fixed and last, Gate of Creation in a base slot)
function canMoveSlot(index, dir) {
  const target = index + dir;
  if (target < 0 || target >= state.pinned.length) return false;
  const next = state.pinned.slice();
  [next[index], next[target]] = [next[target], next[index]];
  if ([next[index], next[target]].some(id => isRuleCombo(state.comboMap.get(id)))) return false;
  return dropInvalidRuleCombos(next).removed.length === 0 && next.indexOf(GOC_ID) < BASE_SLOT_LEVELS.length;
}

// Planner reorder: swap a slot with its neighbour when every slot rule still holds afterwards
function moveSlot(index, dir) {
  const target = index + dir;
  if (!Number.isInteger(target) || target < 0 || target >= state.pinned.length) return;
  const next = state.pinned.slice();
  [next[index], next[target]] = [next[target], next[index]];
  const rule = [state.comboMap.get(next[index]), state.comboMap.get(next[target])].find(isRuleCombo);
  if (rule) {
    showToast(`${rule.name} has a fixed slot: it must stay the ${ordinal(rule.recipe.slot)} combination.`, 'warning');
    return;
  }
  const broken = dropInvalidRuleCombos(next).removed;
  if (broken.length > 0) {
    showToast(`${broken.join(', ')} needs its required combination in an earlier slot.`, 'warning');
    return;
  }
  if (next.indexOf(GOC_ID) >= BASE_SLOT_LEVELS.length) {
    showToast('Gate of Creation must stay in a base slot (Lv.25 / Lv.50 / Lv.75): its bonus slots come after it.', 'warning');
    return;
  }
  state.pinned = next;
  savePinnedState();
  renderCombinations();
  renderPlanner();
}

function syncHash() {
  if (state.pinned.length > 0) {
    const hashVal = '#build=' + state.pinned.join(',') + (state.domainOfPower ? '&dop=1' : '');
    if (window.location.hash !== hashVal) {
      history.replaceState(null, '', hashVal);
    }
  } else {
    if (window.location.hash && window.location.hash.startsWith('#build=')) {
      history.replaceState(null, '', window.location.pathname + window.location.search);
    }
  }
}

function togglePin(comboId) {
  const idx = state.pinned.indexOf(comboId);
  if (idx !== -1) {
    state.pinned.splice(idx, 1);
    const ruleCheck = dropInvalidRuleCombos(state.pinned);
    const ruleRemoved = ruleCheck.removed;
    if (ruleRemoved.length > 0) state.pinned = ruleCheck.ids;
    // Unpinning Gate of Creation closes its 2 bonus slots: trim back to the remaining slot count.
    const dropped = state.pinned.length > getMaxSlots() ? state.pinned.splice(getMaxSlots()) : [];
    if (dropped.length > 0) {
      const names = dropped.map(id => state.comboMap.get(id)?.name || id).join(', ');
      showToast(`GoC Bonus slots closed. Also removed: ${names}.`, 'warning');
    } else {
      showToast(ruleRemoved.length > 0
        ? `Removed. ${ruleRemoved.join(', ')} was removed too: it needs its required combination and its fixed slot.`
        : 'Removed combination from build planner.', ruleRemoved.length > 0 ? 'warning' : 'info');
    }
  } else {
    const ruleHolder = state.pinned.map(id => state.comboMap.get(id)).find(isRuleCombo);
    if (ruleHolder) {
      showToast(`Magic Combination is no longer possible after ${ruleHolder.name}.`, 'warning');
      return;
    }
    const maxSlots = getMaxSlots();
    if (state.pinned.length >= maxSlots) {
      const extras = [];
      if (state.pinned.includes(GOC_ID)) extras.push(`${GOC_BONUS_SLOTS} GoC Bonus`);
      if (state.domainOfPower) extras.push(`${DOP_BONUS_SLOTS} DoP Bonus`);
      const msg = extras.length > 0
        ? `All ${maxSlots} combination slots are full (Lv.25, Lv.50, Lv.75 + ${extras.join(' + ')}). Remove one first.`
        : 'All 3 fusion slots are full (Lv.25, Lv.50, Lv.75). Remove one first.';
      showToast(msg, 'warning');
      return;
    }
    const candidate = state.comboMap.get(comboId);
    if (isRuleCombo(candidate)) {
      const reqName = getMagicName(candidate.main.magic_id);
      if (!state.pinned.includes(candidate.recipe.requires_combination_id)) {
        showToast(`${candidate.name} needs ${reqName} in your build first.`, 'warning');
        return;
      }
      if (state.pinned.length !== candidate.recipe.slot - 1) {
        showToast(`${candidate.name} is available only as the ${ordinal(candidate.recipe.slot)} combination: pin it when ${candidate.recipe.slot - 1} combinations are in your build.`, 'warning');
        return;
      }
    }
    state.pinned.push(comboId);
    const combo = state.comboMap.get(comboId);
    if (comboId === GOC_ID) {
      showToast(`Pinned Gate of Creation to Slot ${state.pinned.length}. 2 GoC Bonus slots unlocked.`, 'success');
    } else {
      showToast(`Pinned ${combo ? combo.name : comboId} to Slot ${state.pinned.length}.`, 'success');
    }
  }
  savePinnedState();
  renderCombinations();
  renderPlanner();
}

// --- Conflict Detection Engine ---
// The real magics a combination ties up; a rule combination (Deus Ex Machina) ties up its required combination's.
function comboMagicIds(combo, depth = 0) {
  if (!combo || depth > 3) return [];
  if (isRuleCombo(combo)) return comboMagicIds(state.comboMap.get(combo.recipe.requires_combination_id), depth + 1);
  return [combo.main.magic_id, combo.material.magic_id];
}

// A rule combination and the combination it requires belong together, never in conflict.
function isRequiredPair(a, b) {
  return Boolean(a && b) && ((isRuleCombo(a) && a.recipe.requires_combination_id === b.id)
    || (isRuleCombo(b) && b.recipe.requires_combination_id === a.id));
}

function getPinnedBaseMagics() {
  const set = new Set();
  for (const cid of state.pinned) {
    const c = state.comboMap.get(cid);
    if (c && !isRuleCombo(c)) comboMagicIds(c).forEach(m => set.add(m));
  }
  return set;
}

function getConflictsInPinned() {
  const magicCounts = {};
  const conflicts = [];
  for (const cid of state.pinned) {
    const c = state.comboMap.get(cid);
    if (!c || isRuleCombo(c)) continue;
    const magics = [c.main.magic_id, c.material.magic_id];
    for (const m of magics) {
      if (!magicCounts[m]) magicCounts[m] = [];
      magicCounts[m].push(c.name);
    }
  }
  for (const m in magicCounts) {
    if (magicCounts[m].length > 1) {
      const magicName = state.magicMap.get(m) ? state.magicMap.get(m).name : m;
      conflicts.push({
        magicId: m,
        magicName: magicName,
        combos: magicCounts[m]
      });
    }
  }
  return conflicts;
}

function doesComboConflictWithPinned(combo) {
  if (state.pinned.includes(combo.id)) return false;
  if (isRuleCombo(combo) && state.pinned.includes(combo.recipe.requires_combination_id)) return false;
  const pinnedMagics = getPinnedBaseMagics();
  return comboMagicIds(combo).some(m => pinnedMagics.has(m));
}

// --- Class & Test Subject Matching (verified v0.9941 data, no subjective ranking) ---
// For each pinned Main Magic: its specialist class (+3% damage every 5 levels) or, failing that,
// a class that levels that magic up (Bishop: Shield, Arcanist: Intelligence, Archmage: Magic Circle).
function getClassSubjectMatches() {
  if (!state.classesData || state.pinned.length === 0) return null;
  const classes = state.classesData.classes || [];

  const mainIds = [];
  for (const cid of state.pinned) {
    const c = state.comboMap.get(cid);
    if (c && !isRuleCombo(c) && !mainIds.includes(c.main.magic_id)) mainIds.push(c.main.magic_id);
  }

  const byMagic = mainIds.map(mid => {
    const specialist = classes.find(cl => cl.magic_id === mid) || null;
    const related = specialist ? null : (classes.find(cl => (cl.related_magic_ids || []).includes(mid)) || null);
    const cls = specialist || related;
    const subject = cls && cls.subject_id ? state.subjectMap.get(cls.subject_id) || null : null;
    return { magicId: mid, magicName: getMagicName(mid), cls, isSpecialist: Boolean(specialist), subject };
  });

  return { byMagic, archmage: state.classMap.get('archmage') || null };
}

function getSubjectSummary(subject) {
  if (!subject) return '';
  const start = subject.starting_artifact_id ? `Starts with ${getArtifactName(subject.starting_artifact_id)}` : 'Default subject (no starting artifact)';
  return `${start} · ${subject.bonus}`;
}

// Factual notes shown on a combination: unlock map (community FAQ) and Bishop's Shield rule (in-game class text).
function getComboNotes(combo) {
  const notes = [];
  if (combo.unlock && combo.unlock.map) {
    notes.push(`<strong>Unlock:</strong> clear the ${escapeHtml(combo.unlock.map)} map <span class="note-source">(${escapeHtml(combo.unlock.source || 'community')})</span>.`);
  }
  if (combo.main.magic_id === SHIELD_ID || combo.material.magic_id === SHIELD_ID) {
    notes.push('<strong>Bishop class:</strong> Shield remains active even when used in Combination Magic.');
  }
  return notes;
}

export {
  canMoveSlot,
  normalizePinned,
  savePinnedState,
  comboMagicIds,
  doesComboConflictWithPinned,
  formatNumber,
  getArtifactName,
  getBonusSlotKinds,
  getCategoryLabel,
  getClassSubjectMatches,
  getComboNotes,
  getConflictsInPinned,
  getExpectedAssetCount,
  getMagicArtifacts,
  getMagicName,
  getMasterySynergy,
  getMaxSlots,
  getRarityClass,
  getShortSlotLabel,
  getSlotLabel,
  getSubjectSummary,
  getUltimate,
  iconHtml,
  isBonusSlot,
  isMaterialKept,
  isPassiveMain,
  isRequiredPair,
  isRuleCombo,
  loadPersistedState,
  moveSlot,
  ordinal,
  saveChecklistState,
  setDomainOfPower,
  subjectIconId,
  syncHash,
  togglePin,
};
