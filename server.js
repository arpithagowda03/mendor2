'use strict';
// HTTP server with no third-party packages: serves the dashboard and a small JSON API.
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { scenarios, findScenario } = require('./scenarios');
const { proposeFixes, canAutoHeal } = require('./healer');
const { parseBody, parseScenarioId, parseThreshold, ValidationError } = require('./validate');
const { addEntry, listEntries } = require('./store');

const PUBLIC_DIR = path.join(__dirname, '..', 'public');
const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript' };
const MAX_BODY = 10 * 1024;

// Send a JSON reply with basic security headers.
function sendJson(res, status, data) {
  res.writeHead(status, {
    'Content-Type': 'application/json',
    'X-Content-Type-Options': 'nosniff',
  });
  res.end(JSON.stringify(data));
}

// Read the request body, stopping early if it is larger than allowed.
function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY) {
        reject(new ValidationError('body too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

// Handle POST /api/heal: validate input, run the healer, store the result.
async function handleHeal(req, res) {
  const body = parseBody(await readBody(req));
  const scenario = findScenario(parseScenarioId(body.scenarioId));
  const threshold = parseThreshold(body.threshold);
  if (!scenario) return sendJson(res, 404, { error: 'unknown scenario' });
  const fixes = proposeFixes(scenario.oldRes, scenario.newRes).map((fix) => ({
    ...fix,
    auto: canAutoHeal(fix, threshold),
  }));
  addEntry({ endpoint: scenario.endpoint, fixes });
  return sendJson(res, 200, { scenario, fixes });
}

// Serve a file from the public folder. Path traversal is blocked by resolving and checking the prefix.
function serveStatic(req, res) {
  const name = req.url === '/' ? '/index.html' : req.url.split('?')[0];
  const file = path.normalize(path.join(PUBLIC_DIR, name));
  const type = TYPES[path.extname(file)];
  if (!file.startsWith(PUBLIC_DIR) || !type) return sendJson(res, 404, { error: 'not found' });
  fs.readFile(file, (err, data) => {
    if (err) return sendJson(res, 404, { error: 'not found' });
    res.writeHead(200, { 'Content-Type': type, 'X-Content-Type-Options': 'nosniff' });
    return res.end(data);
  });
}

// Route each request and turn any thrown error into a clean JSON reply.
async function route(req, res) {
  try {
    if (req.method === 'GET' && req.url === '/api/scenarios') return sendJson(res, 200, scenarios);
    if (req.method === 'GET' && req.url === '/api/history') return sendJson(res, 200, listEntries());
    if (req.method === 'POST' && req.url === '/api/heal') return await handleHeal(req, res);
    if (req.method === 'GET') return serveStatic(req, res);
    return sendJson(res, 405, { error: 'method not allowed' });
  } catch (err) {
    const status = err instanceof ValidationError ? 400 : 500;
    process.stderr.write(`request failed: ${err.message}\n`);
    return sendJson(res, status, { error: status === 400 ? err.message : 'server error' });
  }
}

const server = http.createServer(route);
const port = Number(process.env.PORT) || 3000;
if (require.main === module) {
  server.listen(port, () => process.stdout.write(`Mender running on port ${port}\n`));
}

module.exports = { server };
