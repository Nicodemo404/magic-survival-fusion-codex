// Magic Survival — Fusion Codex (v0.9941): named saved builds and the ultimate checklist for the pinned build.

import { escapeHtml, showToast, state } from './state.js';
import { getMaxSlots, iconHtml, normalizePinned, savePinnedState, subjectIconId } from './build.js';
import { renderCombinations } from './combinator.js';
import { detailLink } from './details.js';
import { renderPlanner } from './planner.js';

const BUILDS_KEY = 'ms_codex_v1_saved_builds';
const RUN_SETUP_KEY = 'ms_codex_v1_run_setup';
const MAX_BUILDS = 30;

function readJson(key, fallback) {
  try {
    const v = JSON.parse(localStorage.getItem(key) || 'null');
    return v == null ? fallback : v;
  } catch (e) {
    return fallback;
  }
}

function writeJson(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (e) {
    console.warn('LocalStorage save failed', e);
    return false;
  }
}

function savedBuilds() {
  const list = readJson(BUILDS_KEY, []);
  return Array.isArray(list) ? list.filter(b => b && typeof b.name === 'string' && Array.isArray(b.pinned)) : [];
}

// --- Saved builds ---
function renderSavedBuilds() {
  const listEl = document.getElementById('saved-builds-list');
  if (!listEl) return;
  const builds = savedBuilds();
  listEl.innerHTML = builds.length
    ? builds.map((b, i) => {
      const combos = b.pinned.map(id => state.comboMap.get(id)).filter(Boolean);
      const runBits = [state.classMap.get(b.classId)?.name, state.subjectMap.get(b.subjectId) ? `${state.subjectMap.get(b.subjectId).name} subject` : '']
        .filter(Boolean).join(' · ');
      return `
        <div class="saved-build">
          <div class="saved-build-info">
            <span class="saved-build-name">${escapeHtml(b.name)}</span>
            <span class="saved-build-sub">${combos.length} combination${combos.length === 1 ? '' : 's'}${b.dop ? ' · Domain of Power' : ''}${runBits ? ` · ${escapeHtml(runBits)}` : ''}</span>
            <span class="saved-build-thumbs">${combos.map(c => `<img class="ico ico-sm ico-combo" src="./assets/thumbs/${escapeHtml(c.id)}.webp" alt="" title="${escapeHtml(c.name)}" draggable="false" />`).join('')}</span>
          </div>
          <div class="saved-build-actions">
            <button type="button" class="btn-action primary" data-build-load="${i}">Load</button>
            <button type="button" class="btn-action" data-build-delete="${i}" aria-label="Delete ${escapeHtml(b.name)}">Delete</button>
          </div>
        </div>`;
    }).join('')
    : '<span class="placeholder-dim-text">No saved builds yet. Pin combinations, name the build and save it.</span>';
}

function saveCurrentBuild() {
  const input = document.getElementById('build-name-input');
  if (state.pinned.length === 0) {
    showToast('Pin at least one combination before saving a build.', 'warning');
    return;
  }
  const builds = savedBuilds();
  const name = (input?.value || '').trim().slice(0, 40) || `Build ${builds.length + 1}`;
  const setup = runSetup(); // the Ultimate Checklist's class and test subject travel with the build
  const entry = { name, pinned: state.pinned.slice(), dop: state.domainOfPower, classId: setup.classId, subjectId: setup.subjectId, saved_at: new Date().toISOString() };
  const idx = builds.findIndex(b => b.name.toLowerCase() === name.toLowerCase());
  if (idx !== -1) builds[idx] = entry;
  else if (builds.length >= MAX_BUILDS) {
    showToast(`You can keep up to ${MAX_BUILDS} builds. Delete one first.`, 'warning');
    return;
  } else builds.unshift(entry);
  if (!writeJson(BUILDS_KEY, builds)) {
    showToast('Could not save: browser storage is not available.', 'error');
    return;
  }
  if (input) input.value = '';
  renderSavedBuilds();
  showToast(idx !== -1 ? `Updated "${name}".` : `Saved "${name}".`, 'success');
}

function loadBuild(i) {
  const b = savedBuilds()[i];
  if (!b) return;
  state.domainOfPower = Boolean(b.dop);
  state.pinned = normalizePinned(b.pinned, state.domainOfPower);
  if (typeof b.classId === 'string' || typeof b.subjectId === 'string') {
    writeJson(RUN_SETUP_KEY, { classId: b.classId || '', subjectId: b.subjectId || '' });
  }
  savePinnedState();
  renderCombinations();
  renderPlanner();
  const dropped = b.pinned.length - state.pinned.length;
  showToast(`Loaded "${b.name}" (${state.pinned.length}/${getMaxSlots()} slots)${dropped > 0 ? `; ${dropped} combination(s) no longer valid were left out` : ''}.`, 'success');
}

function deleteBuild(i) {
  const builds = savedBuilds();
  const [gone] = builds.splice(i, 1);
  if (!gone) return;
  writeJson(BUILDS_KEY, builds);
  renderSavedBuilds();
  showToast(`Deleted "${gone.name}".`, 'info');
}

// --- Ultimate checklist: run class + test subject against each pinned combination's ultimate ---
function runSetup() {
  const s = readJson(RUN_SETUP_KEY, {});
  return { classId: typeof s.classId === 'string' ? s.classId : '', subjectId: typeof s.subjectId === 'string' ? s.subjectId : '' };
}

// Community FAQ: the class tied to the combination's main magic, that magic's test subject, character Lv.100,
// and the City map cleared. Teleport's ultimate asks for the Jack o' Lantern subject instead of a class.
function ultimateRequirements(ult, combo) {
  const cls = ult.required_class_id ? state.classMap.get(ult.required_class_id) : null;
  let subject = ult.required_subject_id ? state.subjectMap.get(ult.required_subject_id) : null;
  if (!subject && cls) {
    subject = state.classesData.subjects.find(s => s.class_id === cls.id)
      || state.classesData.subjects.find(s => s.magic_id === combo.main.magic_id) || null;
  }
  return { cls, subject };
}

function renderUltimateChecklist() {
  const root = document.getElementById('ultimate-check');
  if (!root || !state.magicsData) return;
  const classSel = root.querySelector('#run-class-select');
  const subjSel = root.querySelector('#run-subject-select');
  const listEl = root.querySelector('#ultimate-check-list');
  const setup = runSetup();
  if (classSel && !classSel.options.length) {
    classSel.innerHTML = '<option value="">Run class…</option>' + state.classesData.classes
      .slice().sort((a, b) => a.name.localeCompare(b.name))
      .map(c => `<option value="${escapeHtml(c.id)}">${escapeHtml(c.name)}</option>`).join('');
    subjSel.innerHTML = '<option value="">Test subject…</option>' + state.classesData.subjects
      .slice().sort((a, b) => a.name.localeCompare(b.name))
      .map(s => `<option value="${escapeHtml(s.id)}">${escapeHtml(s.name)}</option>`).join('');
  }
  if (classSel) classSel.value = setup.classId;
  if (subjSel) subjSel.value = setup.subjectId;

  const rows = state.pinned.map(id => state.comboMap.get(id)).filter(Boolean)
    .map(c => ({ c, u: (state.magicsData.ultimates || []).find(x => x.combination_id === c.id) }))
    .filter(r => r.u);
  const summaryEl = document.getElementById('planner-ult-summary');
  if (rows.length === 0) {
    listEl.innerHTML = `<span class="placeholder-dim-text">${state.pinned.length ? 'None of the pinned combinations has an ultimate.' : 'Pin combinations to see their ultimates.'}</span>`;
    if (summaryEl) summaryEl.textContent = 'None in this build';
    return;
  }
  const readyCount = rows.filter(({ c, u }) => {
    const { cls, subject } = ultimateRequirements(u, c);
    return (!cls || setup.classId === cls.id) && (!subject || setup.subjectId === subject.id);
  }).length;
  if (summaryEl) summaryEl.textContent = `${rows.length} in this build · ${readyCount} ready`;
  const mark = (ok, label, spec, iconKind, iconId) => `
    <span class="ult-req ${ok ? 'ok' : 'missing'}">
      <span class="ult-req-mark">${ok ? '✓' : '✗'}</span>
      ${detailLink(spec, `${iconHtml(iconKind, iconId, 'ico-sm')}${escapeHtml(label)}`)}
    </span>`;
  listEl.innerHTML = rows.map(({ c, u }) => {
    const { cls, subject } = ultimateRequirements(u, c);
    const clsOk = !cls || setup.classId === cls.id;
    const subOk = !subject || setup.subjectId === subject.id;
    const ready = clsOk && subOk;
    return `
      <div class="ult-check ${ready ? 'ready' : ''}">
        <div class="ult-check-head">
          ${detailLink(`combo:${c.id}`, `<img class="ico ico-sm ico-combo" src="./assets/thumbs/${escapeHtml(c.id)}.webp" alt="" draggable="false" /><strong>${escapeHtml(c.name)}</strong>`)}
          <span class="ult-tag">Ult · ${escapeHtml(u.ultimate)}</span>
        </div>
        <div class="ult-reqs">
          ${cls ? mark(clsOk, `Class: ${cls.name}`, `class:${cls.id}`, 'class', cls.id) : ''}
          ${subject ? mark(subOk, `Test subject: ${subject.name}`, `subject:${subject.id}`, 'subject', subjectIconId(subject)) : ''}
        </div>
      </div>`;
  }).join('') + '<div class="num-source">Also needed (community FAQ): character Lv.100 and the City map cleared. Class from the ultimate data; the test subject is the one tied to that class.</div>';
}

function initSavedBuilds() {
  document.getElementById('btn-save-build')?.addEventListener('click', saveCurrentBuild);
  document.getElementById('build-name-input')?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') saveCurrentBuild();
  });
  document.getElementById('saved-builds-list')?.addEventListener('click', (e) => {
    const load = e.target.closest('[data-build-load]');
    if (load) loadBuild(Number(load.dataset.buildLoad));
    const del = e.target.closest('[data-build-delete]');
    if (del) deleteBuild(Number(del.dataset.buildDelete));
  });
  const root = document.getElementById('ultimate-check');
  root?.addEventListener('change', (e) => {
    if (e.target.id !== 'run-class-select' && e.target.id !== 'run-subject-select') return;
    const setup = runSetup();
    if (e.target.id === 'run-class-select') setup.classId = e.target.value;
    else setup.subjectId = e.target.value;
    writeJson(RUN_SETUP_KEY, setup);
    renderUltimateChecklist();
  });
  renderSavedBuilds();
  renderUltimateChecklist();
}

export {
  initSavedBuilds,
  renderSavedBuilds,
  renderUltimateChecklist,
  ultimateRequirements,
};
