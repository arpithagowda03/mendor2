'use strict';
// Tests for input validation and the HTTP API.
const test = require('node:test');
const assert = require('node:assert/strict');
const { parseThreshold, parseScenarioId, parseBody, ValidationError } = require('../src/validate');
const { server } = require('../src/server');

let base = '';
test.before(() => new Promise((resolve) => {
  server.listen(0, '127.0.0.1', () => {
    base = `http://127.0.0.1:${server.address().port}`;
    resolve();
  });
}));
test.after(() => server.close());

// Send a POST to the heal endpoint and return status plus parsed body.
async function heal(payload) {
  const res = await fetch(`${base}/api/heal`, { method: 'POST', body: payload });
  return { status: res.status, data: await res.json() };
}

test('parseThreshold accepts 80', () => assert.equal(parseThreshold('80'), 80));
test('parseThreshold rejects 10', () => assert.throws(() => parseThreshold(10), ValidationError));
test('parseScenarioId rejects script text', () => {
  assert.throws(() => parseScenarioId('<script>'), ValidationError);
});
test('parseBody rejects arrays', () => assert.throws(() => parseBody('[1]'), ValidationError));

test('GET /api/scenarios lists four scenarios', async () => {
  const res = await fetch(`${base}/api/scenarios`);
  assert.equal((await res.json()).length, 4);
});

test('POST /api/heal heals a renamed field automatically', async () => {
  const { status, data } = await heal(JSON.stringify({ scenarioId: 'renamed', threshold: 80 }));
  assert.equal(status, 200);
  assert.equal(data.fixes[0].auto, true);
});

test('POST /api/heal rejects bad JSON with 400', async () => {
  assert.equal((await heal('not json')).status, 400);
});

test('POST /api/heal returns 404 for unknown scenario', async () => {
  const { status } = await heal(JSON.stringify({ scenarioId: 'nope', threshold: 80 }));
  assert.equal(status, 404);
});
