'use strict';
// DOM helpers. Text is always set with textContent, never as raw HTML.

// Create an element with a class name and text.
function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

const LABELS = { pass: 'passing', fail: 'failing', healing: 'healing', review: 'needs review' };

// Redraw the endpoint list from the state array.
function renderEndpoints(state) {
  const list = document.getElementById('eps');
  list.replaceChildren(...state.map((s) => {
    const li = el('li', `ep ${s.status}`);
    li.append(el('span', 'p', s.endpoint), el('span', 'tag', LABELS[s.status]));
    return li;
  }));
}

// Update the three counters at the top.
function renderStats(state, heals) {
  const passing = state.filter((s) => s.status === 'pass').length;
  document.getElementById('pass').textContent = `${passing}/${state.length}`;
  document.getElementById('heals').textContent = String(heals);
  document.getElementById('rev').textContent = String(state.filter((s) => s.status === 'review').length);
}

// Add a line to the top of the repair log.
function addLog(text) {
  const li = el('li', '', `${new Date().toLocaleTimeString()}  ${text}`);
  document.getElementById('log').prepend(li);
}

// Show a fix as a before/after pair of assertions.
function showDiff(fix, scenario) {
  const from = fix.from || fix.to;
  document.getElementById('diff').hidden = false;
  document.getElementById('oldc').textContent = `expect(res.${from}).toBeDefined()`;
  document.getElementById('newc').textContent = fix.to
    ? `expect(res.${fix.to}).toBeDefined()  // ${scenario.name}`
    : '// no safe replacement found';
}
