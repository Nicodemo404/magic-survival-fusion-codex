// Magic Survival — Fusion Codex (v0.9941): calculators for the support combinations (Overmind, Deus Ex Machina,
// Gate of Creation, Perpetual Engine), built only from the card numbers; unconfirmed rules show both readings.

import { escapeHtml } from './state.js';

const MAX_ACTIVE_LEVELS = 121; // community stat sheet: Max White Level Count
const SUPPORT_CALC_IDS = new Set(['overmind', 'deus_ex_machina', 'gate_of_creation', 'perpetual_engine']);

const fmt = (n, digits = 1) => {
  const r = Math.round(n * 10 ** digits) / 10 ** digits;
  return String(r);
};

function numberField(id, label, value, min, max, step = 1) {
  return `
    <label class="calc-field" for="${id}">
      <span class="calc-label">${escapeHtml(label)}</span>
      <input type="range" class="calc-range" id="${id}-range" data-calc-sync="${id}" min="${min}" max="${max}" step="${step}" value="${value}" />
      <input type="number" class="calc-number" id="${id}" min="${min}" max="${max}" step="${step}" value="${value}" inputmode="numeric" />
    </label>`;
}

function calcBodyHtml(comboId) {
  if (comboId === 'overmind' || comboId === 'deus_ex_machina') {
    return numberField('calc-levels', 'Active Magic levels you took', 75, 0, MAX_ACTIVE_LEVELS);
  }
  if (comboId === 'gate_of_creation') {
    return numberField('calc-combos', 'Other combinations active', 4, 0, 5);
  }
  return numberField('calc-duration', 'All Magic Duration %', 90, 0, 200) + numberField('calc-cdr', 'All Magic Cooldown reduction %', 45, 0, 90);
}

function readNum(root, id, min, max) {
  const v = Number(root.querySelector(`#${id}`)?.value);
  return Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : min;
}

function row(label, value, note = '') {
  return `<div class="num-row"><span class="num-label">${escapeHtml(label)}${note ? `<span class="stat-flag">${escapeHtml(note)}</span>` : ''}</span><span class="num-value">${escapeHtml(value)}</span></div>`;
}

function calcResultsHtml(comboId, root) {
  if (comboId === 'overmind' || comboId === 'deus_ex_machina') {
    const L = readNum(root, 'calc-levels', 0, MAX_ACTIVE_LEVELS);
    const omCdr = 0.3 * L;
    const demCdr = 0.1 * L;
    const both = (1 - (1 - omCdr / 100) * (1 - demCdr / 100)) * 100; // cooldown sources multiply (community sheet)
    let html = row('Overmind · Amplify ATK', `+${fmt(1.5 * L)}%`)
      + row('Overmind · All Magic Size', `+${fmt(0.5 * L)}%`)
      + row('Overmind · All Magic Cooldown', `−${fmt(omCdr)}%`);
    if (comboId === 'deus_ex_machina') {
      html += row('DEM · Damage multiplier', `×${fmt(1 + 0.01 * L, 2)}`, 'own tag')
        + row('DEM · All Magic Cooldown', `−${fmt(demCdr)}%`)
        + row('Overmind + DEM cooldown together', `−${fmt(both)}%`, 'sources multiply')
        + row('DEM · Max Level', '100 → 110');
    }
    return html;
  }
  if (comboId === 'gate_of_creation') {
    const n = readNum(root, 'calc-combos', 0, 5);
    return row(`Amplify ATK with ${n} other combination${n === 1 ? '' : 's'}`, `+${20 * n}%`)
      + row('If Gate of Creation counts itself', `+${20 * (n + 1)}%`, 'not confirmed')
      + row('Max Level', '100 → 105');
  }
  const d = readNum(root, 'calc-duration', 0, 200);
  const c = readNum(root, 'calc-cdr', 0, 90);
  const bonus = Math.floor(d / 3) + Math.floor(c / 3);
  return row('Magic Circle effect bonus', `+${bonus}%`, '1% per full 3%')
    + row('Circle Amplify (40% at Lv.5) if the bonus multiplies', `${fmt(40 * (1 + bonus / 100))}%`, 'not confirmed')
    + row('Circle Amplify if the bonus adds', `${40 + bonus}%`, 'not confirmed')
    + row('Unleash Mana cooldown while the circle is on', '−15%', 'always on, not on the stat screen');
}

function calcFooter(comboId) {
  if (comboId === 'overmind' || comboId === 'deus_ex_machina') {
    return `From the card numbers. Your real Active Magic level count depends on the run (the community sheet's maximum is ${MAX_ACTIVE_LEVELS}).`;
  }
  return 'From the card numbers. Lines marked "not confirmed" are open questions (see How it works).';
}

function renderSupportCalcHtml(combo) {
  if (!combo || !SUPPORT_CALC_IDS.has(combo.id)) return '';
  return `
    <div class="modal-calc-box" id="support-calc" data-calc-combo="${escapeHtml(combo.id)}">
      <div class="modal-mechanics-title">Calculator</div>
      <div class="calc-fields">${calcBodyHtml(combo.id)}</div>
      <div class="calc-results" id="calc-results"></div>
      <div class="num-source">${escapeHtml(calcFooter(combo.id))}</div>
    </div>`;
}

function wireSupportCalc(content) {
  const root = content.querySelector('#support-calc');
  if (!root) return;
  const comboId = root.dataset.calcCombo;
  const out = root.querySelector('#calc-results');
  const update = () => { out.innerHTML = calcResultsHtml(comboId, root); };
  root.addEventListener('input', (e) => {
    const t = e.target;
    if (t.dataset.calcSync) root.querySelector(`#${t.dataset.calcSync}`).value = t.value;
    else if (t.classList.contains('calc-number')) {
      const range = root.querySelector(`#${t.id}-range`);
      if (range) range.value = t.value;
    }
    update();
  });
  update();
}

export {
  renderSupportCalcHtml,
  wireSupportCalc,
};
