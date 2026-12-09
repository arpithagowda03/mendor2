'use strict';
// Core healing engine: compares an old API response with the new one and proposes a test fix.

// Return the edit distance between two strings (used to rate how similar two field names are).
function distance(a, b) {
  const row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i += 1) {
    let prev = row[0];
    row[0] = i;
    for (let j = 1; j <= b.length; j += 1) {
      const tmp = row[j];
      row[j] = Math.min(row[j] + 1, row[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = tmp;
    }
  }
  return row[b.length];
}

// Score from 0 to 1 for how alike two field names look.
function nameSimilarity(a, b) {
  const longest = Math.max(a.length, b.length) || 1;
  return 1 - distance(a.toLowerCase(), b.toLowerCase()) / longest;
}

// List keys that were removed, added, or changed type between two responses.
function diffShapes(oldRes, newRes) {
  const missing = Object.keys(oldRes).filter((k) => !(k in newRes));
  const added = Object.keys(newRes).filter((k) => !(k in oldRes));
  const typeChanged = Object.keys(oldRes).filter((k) => k in newRes && typeof oldRes[k] !== typeof newRes[k]);
  return { missing, added, typeChanged };
}

// Build a fix for a key whose type changed but whose value is still the same.
function fixTypeChange(key, oldRes, newRes) {
  const same = String(oldRes[key]) === String(newRes[key]);
  return { kind: 'type-change', from: key, to: key, confidence: same ? 91 : 55 };
}

// Build a fix for a missing key by looking for the best replacement among the added keys.
function fixMissing(key, oldRes, newRes, added) {
  let best = { key: null, score: 0 };
  for (const candidate of added) {
    const sameValue = String(newRes[candidate]) === String(oldRes[key]);
    const score = Math.max(nameSimilarity(key, candidate), sameValue ? 0.96 : 0);
    if (score > best.score) best = { key: candidate, score };
  }
  if (best.score < 0.5) return { kind: 'removed', from: key, to: null, confidence: 0 };
  return { kind: 'rename', from: key, to: best.key, confidence: Math.round(best.score * 100) };
}

// Main entry: return the list of proposed fixes for one endpoint.
function proposeFixes(oldRes, newRes) {
  if (typeof oldRes !== 'object' || typeof newRes !== 'object' || !oldRes || !newRes) {
    throw new TypeError('Both responses must be objects');
  }
  const { missing, added, typeChanged } = diffShapes(oldRes, newRes);
  const fixes = typeChanged.map((k) => fixTypeChange(k, oldRes, newRes));
  const unmatched = missing.map((k) => fixMissing(k, oldRes, newRes, added));
  fixes.push(...unmatched);
  const used = new Set(unmatched.map((f) => f.to));
  const extra = added.filter((k) => !used.has(k));
  extra.forEach((k) => fixes.push({ kind: 'new-field', from: null, to: k, confidence: 84 }));
  return fixes;
}

// Decide whether the system may apply a fix by itself, based on the user threshold.
function canAutoHeal(fix, threshold) {
  return fix.kind !== 'removed' && fix.confidence >= threshold;
}

module.exports = { distance, nameSimilarity, diffShapes, proposeFixes, canAutoHeal };
