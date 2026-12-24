'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const ROOT = path.resolve(__dirname, '..');
const TARGET_ID = '7c53e099-4b0a-4e85-be20-7e51a6200e77';
const TARGET_ORIGIN = 'https://kidscade.revernus.workers.dev';

function verifyConfig(config) {
  const db = config.d1_databases;
  if (config.name !== 'kidscade' || config.vars?.KIDSCADE_GOOGLE_ORIGIN !== TARGET_ORIGIN ||
      !Array.isArray(db) || db.length !== 1 || db[0].binding !== 'DB' ||
      db[0].database_name !== 'kidscade-stats' || db[0].database_id !== TARGET_ID ||
      db[0].migrations_dir !== 'migrations' || (db[0].migrations_table || 'd1_migrations') !== 'd1_migrations') {
    throw new Error('Unexpected revernus deployment configuration');
  }
}

function queryRows(output) {
  const response = JSON.parse(output);
  if (!Array.isArray(response) || response.length !== 1 || response[0].success !== true ||
      !Array.isArray(response[0].results)) throw new Error('Invalid D1 query result');
  return response[0].results;
}

function verifyLedger(output, expected) {
  const rows = queryRows(output);
  const actual = new Set(rows.map(row => row.name));
  if (!expected.length || actual.size !== rows.length || actual.size !== expected.length ||
      !expected.every(name => actual.has(name))) {
    throw new Error('D1 migration ledger differs from this release');
  }
}

function check({ config, expected, targetOnly = false, query }) {
  verifyConfig(config);
  const result = query('SELECT 1 AS ready');
  const rows = queryRows(result);
  if (rows.length !== 1 || rows[0].ready !== 1) throw new Error('D1 connection probe failed');
  if (!targetOnly) verifyLedger(query('SELECT name FROM d1_migrations ORDER BY name'), expected);
}

function run() {
  if (!process.env.CLOUDFLARE_ACCOUNT_ID || !process.env.CLOUDFLARE_API_TOKEN)
    throw new Error('Missing approved deployment credentials');
  const config = JSON.parse(fs.readFileSync(path.join(ROOT, 'wrangler.jsonc'), 'utf8'));
  const expected = fs.readdirSync(path.join(ROOT, 'migrations'), { withFileTypes: true })
    .filter(entry => entry.isFile() && entry.name.endsWith('.sql')).map(entry => entry.name);
  const targetOnly = process.argv.includes('--target-only');
  const query = sql => {
    // Explicit remote binding; only fixed read-only queries. Never log raw
    // stdout/stderr or credentials. Missing access, table or invalid JSON fails closed.
    const result = spawnSync('npx', ['--no-install', 'wrangler', 'd1', 'execute', 'DB',
      '--remote', '--command', sql, '--json'], {
      cwd: ROOT, encoding: 'utf8', timeout: 45000, stdio: ['ignore', 'pipe', 'pipe']
    });
    if (result.status !== 0) throw new Error('D1 query failed');
    return result.stdout;
  };
  check({ config, expected, targetOnly, query });
  console.log(targetOnly ? 'Revernus D1 connection verified.' :
    'Revernus D1 migration ledger verified (' + expected.length + ' files).');
}

if (require.main === module) {
  try { run(); }
  catch {
    console.error('Revernus D1 preflight failed. Confirm account, binding and approved migrations; no publication attempted.');
    process.exitCode = 1;
  }
}

module.exports = { check, verifyLedger, verifyConfig };
