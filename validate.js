'use strict';
// Input validation helpers. Every value from a client passes through here first.

// Thrown when a request is invalid, so the server can answer with HTTP 400.
class ValidationError extends Error {
  constructor(message) {
    super(message);
    this.name = 'ValidationError';
  }
}

// Check that the threshold is a whole number between 50 and 99.
function parseThreshold(value) {
  const n = Number(value);
  if (!Number.isInteger(n) || n < 50 || n > 99) {
    throw new ValidationError('threshold must be a whole number from 50 to 99');
  }
  return n;
}

// Check that a scenario id is short and made only of safe characters.
function parseScenarioId(value) {
  if (typeof value !== 'string' || !/^[a-z0-9-]{1,40}$/.test(value)) {
    throw new ValidationError('scenarioId must be 1-40 lowercase letters, digits or dashes');
  }
  return value;
}

// Parse a JSON request body, refusing anything that is not a plain object.
function parseBody(text) {
  let data;
  try {
    data = JSON.parse(text);
  } catch (err) {
    throw new ValidationError('body must be valid JSON');
  }
  if (data === null || typeof data !== 'object' || Array.isArray(data)) {
    throw new ValidationError('body must be a JSON object');
  }
  return data;
}

module.exports = { ValidationError, parseThreshold, parseScenarioId, parseBody };
