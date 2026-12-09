'use strict';
// Dashboard logic: talks to the API and drives the repair animation.
const state = [];
let heals = 0;
let busy = false;
let pending = null;
const threshold = () => Number(document.getElementById('th').value);
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Ask the server for a repair plan for one scenario.
async function requestHeal(id) {
  const res = await fetch('/api/heal', {
    method: 'POST',
    body: JSON.stringify({ scenarioId: id, threshold: threshold() }),
  });
  if (!res.ok) throw new Error((await res.json()).error);
  return res.json();
}

// Mark a state row and redraw everything that depends on it.
function setStatus(row, status) {
  row.status = status;
  renderEndpoints(state);
  renderStats(state, heals);
}

// Run one scenario from failure to fix (or to the review queue).
async function runScenario(scenario) {
  if (busy) return;
  busy = true;
  const row = state.find((s) => s.id === scenario.id);
  document.getElementById('approve').hidden = true;
  document.getElementById('stitch').classList.remove('go');
  document.getElementById('newc').classList.remove('show');
  setStatus(row, 'fail');
  addLog(`${scenario.endpoint} failed: ${scenario.name.toLowerCase()}`);
  await sleep(900);
  try {
    const { fixes } = await requestHeal(scenario.id);
    const fix = fixes.reduce((a, b) => (a.confidence <= b.confidence ? a : b));
    await applyFix(row, scenario, fix);
  } catch (err) {
    document.getElementById('diag').textContent = `Could not repair: ${err.message}`;
    setStatus(row, 'review');
  } finally {
    busy = false;
    drawChips();
  }
}

// Show the confidence, then either heal automatically or wait for approval.
async function applyFix(row, scenario, fix) {
  setStatus(row, 'healing');
  showDiff(fix, scenario);
  document.getElementById('conf').textContent = `${fix.confidence}%`;
  document.getElementById('bar').style.width = `${fix.confidence}%`;
  await sleep(1000);
  if (fix.auto) {
    document.getElementById('stitch').classList.add('go');
    document.getElementById('newc').classList.add('show');
    heals += 1;
    setStatus(row, 'pass');
    document.getElementById('diag').textContent = 'Fixed and verified. The test passes again.';
    addLog(`Auto-healed ${scenario.endpoint} (${fix.confidence}% confident)`);
    return;
  }
  pending = row;
  setStatus(row, 'review');
  document.getElementById('diag').textContent = 'A person must check this fix before it is applied.';
  addLog(`${scenario.endpoint} sent to review (${fix.confidence}% confident)`);
  document.getElementById('approve').hidden = fix.confidence === 0;
}

// Draw one button per scenario; passing endpoints only.
function drawChips() {
  const box = document.getElementById('chips');
  box.replaceChildren(...state.map((s) => {
    const btn = el('button', '', s.name);
    btn.append(el('small', '', s.sub));
    btn.disabled = busy || s.status !== 'pass';
    btn.addEventListener('click', () => runScenario(s));
    return btn;
  }));
}

// Start: load scenarios from the API and build the first view.
async function init() {
  try {
    const res = await fetch('/api/scenarios');
    const list = await res.json();
    list.forEach((s) => state.push({ ...s, status: 'pass' }));
    renderEndpoints(state);
    renderStats(state, heals);
    drawChips();
  } catch (err) {
    document.getElementById('diag').textContent = `Could not load scenarios: ${err.message}`;
  }
}

document.getElementById('th').addEventListener('input', () => {
  document.getElementById('thv').textContent = `${threshold()}%`;
});
document.getElementById('approve').addEventListener('click', () => {
  if (!pending) return;
  heals += 1;
  setStatus(pending, 'pass');
  addLog(`Fix approved for ${pending.endpoint}`);
  pending = null;
  document.getElementById('approve').hidden = true;
});
init();
