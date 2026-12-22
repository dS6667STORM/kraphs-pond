'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const http = require('node:http');
const path = require('node:path');
const { spawn } = require('node:child_process');

test('per-site mode: planted setting cookies are ignored', async (t) => {
  const origin = http.createServer((req, res) => { res.writeHead(200, { 'content-type': 'text/plain', 'cache-control': 'no-store' }); res.end(`gpc:${req.headers['sec-gpc'] || ''}`); });
  await new Promise((r) => origin.listen(0, '127.0.0.1', r));
  t.after(() => origin.close());
  const PORT = 18291;
  const env = { ...process.env, PORT: String(PORT), SHARDS: '0', VAULT_PORT: '0', ALLOW_PRIVATE_HOSTS: '1', SITE_ISOLATION: 'games',
    POND_ORIGIN: 'https://pond.example', ENGINE_ORIGIN: 'https://engine.example' };
  const child = spawn(process.execPath, ['server.js'], { cwd: path.join(__dirname, '..'), env, stdio: 'ignore' });
  t.after(() => child.kill());
  const target = `http://127.0.0.1:${origin.address().port}`;
  const site = `s-${crypto.createHash('sha256').update(target).digest('hex').slice(0, 32)}.engine.example`;
  const send = (host, cookie) => new Promise((resolve, reject) => {
    http.get({ host: '127.0.0.1', port: PORT, path: `/p/http/127.0.0.1:${origin.address().port}/`,
      headers: { host, cookie, 'sec-fetch-site': 'same-origin', 'sec-fetch-dest': 'empty' } }, (res) => {
      let b = ''; res.on('data', (c) => { b += c; }); res.on('end', () => resolve(b));
    }).on('error', reject);
  });
  for (let i = 0; ; i++) { try { await send('engine.example', ''); break; } catch (e) { if (i > 50) throw e; await new Promise((r) => setTimeout(r, 200)); } }
  assert.equal(await send('engine.example', '__halo_gpc=1'), 'gpc:');
  assert.equal(await send('engine.example', '__Host-__halo_gpc=1'), 'gpc:1');
  assert.equal(await send(site, '__halo_gpc=1; __Host-__halo_gpc=1'), 'gpc:');
});
