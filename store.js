'use strict';
// Tiny in-memory repair history. It keeps only the latest entries so memory stays small.

const MAX_ENTRIES = 50;
const entries = [];

// Add a repair record to the front of the history.
function addEntry(entry) {
  entries.unshift({ ...entry, at: new Date().toISOString() });
  if (entries.length > MAX_ENTRIES) entries.pop();
}

// Return a copy so callers cannot change the stored list.
function listEntries() {
  return entries.map((e) => ({ ...e }));
}

// Remove all records (used by tests).
function clearEntries() {
  entries.length = 0;
}

module.exports = { addEntry, listEntries, clearEntries };
