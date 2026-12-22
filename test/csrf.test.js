'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const http = require('node:http');
const path = require('node:path');
const { spawn } = require('node:child_process');

test('one site origin cannot send requests with another site\'s cookies', async (t) => {
  const origin = http.createServer((req, res) => { res.writeHead(200, { 'content-type': 'text/plain', 'cache-control': 'no-store' }); res.end(`got:${req.headers.cookie || ''}`); });
  await new Promise((r) => origin.listen(0, '127.0.0.1', r));
  t.after(() => origin.close());
  const PORT = 18271;
  const env = { ...process.env, PORT: String(PORT), SHARDS: '0', VAULT_PORT: '0', ALLOW_PRIVATE_HOSTS: '1', SITE_ISOLATION: 'games',
    POND_ORIGIN: 'https://pond.example', ENGINE_ORIGIN: 'https://engine.example' };
  const child = spawn(process.execPath, ['server.js'], { cwd: path.join(__dirname, '..'), env, stdio: 'ignore' });
  t.after(() => child.kill());
  const target = `http://127.0.0.1:${origin.address().port}`;
  const host = `s-${crypto.createHash('sha256').update(target).digest('hex').slice(0, 32)}.engine.example`;
  const send = (method, site) => new Promise((resolve, reject) => {
    const headers = { host, cookie: 'halo~127.0.0.1~session=planted; __Host-halo~127.0.0.1~session=secret', 'sec-fetch-site': site, 'sec-fetch-dest': 'empty' };
    http.request({ host: '127.0.0.1', port: PORT, method, path: `/p/http/127.0.0.1:${origin.address().port}/`, headers }, (res) => {
      let b = ''; res.on('data', (c) => { b += c; }); res.on('end', () => resolve(b));
    }).on('error', reject).end();
  });
  for (let i = 0; ; i++) { try { await send('GET', 'same-origin'); break; } catch (e) { if (i > 50) throw e; await new Promise((r) => setTimeout(r, 200)); } }
  for (const method of ['GET', 'POST']) {
    assert.equal(await send(method, 'same-origin'), 'got:session=secret');
    for (const site of ['same-site', 'cross-site']) assert.doesNotMatch(await send(method, site), /secret/, `${method} ${site}`);
  }
});
