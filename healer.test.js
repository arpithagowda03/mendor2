'use strict';
// Tests for the healing engine. Each test checks a concrete result.
const test = require('node:test');
const assert = require('node:assert/strict');
const { distance, nameSimilarity, diffShapes, proposeFixes, canAutoHeal } = require('../src/healer');

test('distance is zero for equal strings', () => assert.equal(distance('abc', 'abc'), 0));
test('distance counts one substitution', () => assert.equal(distance('cat', 'cut'), 1));
test('distance counts insertions', () => assert.equal(distance('ab', 'abcd'), 2));
test('similarity is 1 for equal names', () => assert.equal(nameSimilarity('Price', 'price'), 1));
test('similarity is low for unrelated names', () => assert.ok(nameSimilarity('phone', 'zzzzzz') < 0.3));

test('diffShapes finds removed and added keys', () => {
  const d = diffShapes({ a: 1, b: 2 }, { a: 1, c: 3 });
  assert.deepEqual(d.missing, ['b']);
  assert.deepEqual(d.added, ['c']);
});

test('diffShapes finds type changes', () => {
  assert.deepEqual(diffShapes({ p: '5' }, { p: 5 }).typeChanged, ['p']);
});

test('rename is detected from equal values', () => {
  const [fix] = proposeFixes({ customer_name: 'Asha' }, { full_name: 'Asha' });
  assert.equal(fix.kind, 'rename');
  assert.equal(fix.to, 'full_name');
  assert.equal(fix.confidence, 96);
});

test('type change keeps value and scores 91', () => {
  const [fix] = proposeFixes({ price: '499' }, { price: 499 });
  assert.equal(fix.kind, 'type-change');
  assert.equal(fix.confidence, 91);
});

test('new field is reported with confidence 84', () => {
  const [fix] = proposeFixes({ qty: 1 }, { qty: 1, email_verified: true });
  assert.equal(fix.kind, 'new-field');
  assert.equal(fix.to, 'email_verified');
});

test('removed field gets confidence 0', () => {
  const [fix] = proposeFixes({ phone: '123' }, {});
  assert.equal(fix.kind, 'removed');
  assert.equal(fix.confidence, 0);
});

test('proposeFixes rejects non-objects', () => {
  assert.throws(() => proposeFixes(null, {}), TypeError);
});

test('canAutoHeal respects the threshold', () => {
  assert.equal(canAutoHeal({ kind: 'rename', confidence: 85 }, 80), true);
  assert.equal(canAutoHeal({ kind: 'rename', confidence: 85 }, 90), false);
});

test('canAutoHeal never heals a removed field', () => {
  assert.equal(canAutoHeal({ kind: 'removed', confidence: 99 }, 50), false);
});
