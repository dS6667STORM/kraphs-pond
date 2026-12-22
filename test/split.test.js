'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const path = require('node:path');
const { spawn } = require('node:child_process');

const PORT = 18241;
const env = { ...process.env, PORT: String(PORT), SHARDS: '0', VAULT_PORT: '0', POND_ORIGIN: `http://localhost:${PORT}`, ENGINE_ORIGIN: `http://127.0.0.1:${PORT}` };
const get = (url, host, dest) => new Promise((resolve, reject) => {
  const headers = { host: `${host}:${PORT}`, ...(dest ? { 'sec-fetch-dest': dest } : {}) };
  http.get({ host: '127.0.0.1', port: PORT, path: url, headers }, (res) => {
    let body = ''; res.on('data', (c) => { body += c; }); res.on('end', () => resolve({ status: res.statusCode, location: res.headers.location, body }));
  }).on('error', reject);
});

test('two-hostname mode: the Pond host never serves a proxied document', async (t) => {
  const child = spawn(process.execPath, ['server.js'], { cwd: path.join(__dirname, '..'), env, stdio: 'ignore' });
  t.after(() => child.kill());
  for (let i = 0; ; i++) { try { await get('/healthz', 'localhost'); break; } catch (e) { if (i > 50) throw e; await new Promise((r) => setTimeout(r, 200)); } }
  for (const url of ['/halo', '/p/https/example.com/', '/anything', '//evil.example/x']) {
    for (const dest of ['document', 'iframe', 'object', 'worker', undefined]) {
      const r = await get(url, 'localhost', dest);
      assert.equal(r.location, env.ENGINE_ORIGIN + url, `${url} ${dest}`);
    }
  }
  assert.match((await get('/', 'localhost', 'document')).body, /name="engine-origin"/);
  assert.match((await get('/', 'other-name', 'document')).body, /name="engine-origin"/);
  assert.match((await get('/halo', '127.0.0.1', 'iframe')).body, /name="pond-origin"/);
  assert.equal((await get('/anything', 'localhost', 'script')).status, 404);
});

test('production refuses to start without isolation', () => {
  const run = (extra) => require('node:child_process').spawnSync(process.execPath, ['-e', "require('./proxy/split')"],
    { cwd: path.join(__dirname, '..'), env: { PATH: process.env.PATH, NODE_ENV: 'production', ...extra } }).status;
  assert.notEqual(run({}), 0);
  assert.equal(run({ ALLOW_SINGLE_ORIGIN: '1' }), 0);
});
