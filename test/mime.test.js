'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const { fixMime } = require('../proxy/mime');

test('fixMime: generic types are replaced by what the address says', () => {
  assert.equal(fixMime('/gh/a/b@main/816.html', 'text/plain; charset=utf-8'), 'text/html; charset=utf-8');
  assert.equal(fixMime('/x/game.js', 'text/plain'), 'text/javascript; charset=utf-8');
  assert.equal(fixMime('/x/game.js', ''), 'text/javascript; charset=utf-8');
  assert.equal(fixMime('/x/a.css', 'application/octet-stream'), 'text/css; charset=utf-8');
  assert.equal(fixMime('/x/game.wasm', 'application/octet-stream'), 'application/wasm');
});

test('fixMime: real types and unknown extensions are left alone', () => {
  assert.equal(fixMime('/x/a.html', 'text/html'), 'text/html');
  assert.equal(fixMime('/x/a.js', 'application/json'), 'application/json');
  assert.equal(fixMime('/x/readme.txt', 'text/plain'), 'text/plain');
  assert.equal(fixMime('/x/noext', 'text/plain'), 'text/plain');
});

test('proxy: a game page a CDN labels text/plain is served as a page, through /p/', async (t) => {
  const { spawn } = require('node:child_process');
  const path = require('node:path');
  const upstream = http.createServer((req, res) => {
    res.writeHead(200, { 'content-type': 'text/plain; charset=utf-8', 'x-content-type-options': 'nosniff' });
    res.end('<!doctype html><html><head><title>g</title></head><body><script src="/game.js"></script><img src="https://other.example/x.png"></body></html>');
  });
  await new Promise((r) => upstream.listen(0, '127.0.0.1', r));
  const upPort = upstream.address().port;
  const probe = http.createServer(); await new Promise((r) => probe.listen(0, '127.0.0.1', r));
  const port = probe.address().port; await new Promise((r) => probe.close(r));
  const child = spawn(process.execPath, [path.join(__dirname, '..', 'server.js')], {
    env: { ...process.env, PORT: String(port), SHARDS: '0', VAULT_PORT: '0', ALLOW_PRIVATE_HOSTS: '1', ALLOW_OPEN_ACCESS: '1' }, stdio: 'ignore',
  });
  t.after(() => { child.kill(); upstream.close(); });
  let body, type;
  for (let i = 0; i < 50 && !body; i++) {
    await new Promise((r) => setTimeout(r, 150));
    try {
      const r = await fetch(`http://127.0.0.1:${port}/p/http/127.0.0.1:${upPort}/gh/x/816.html`, { headers: { 'sec-fetch-dest': 'iframe' } });
      type = r.headers.get('content-type'); body = await r.text();
    } catch {}
  }
  assert.match(type, /text\/html/);
  assert.match(body, /__halo_base/);
  assert.match(body, /\/p\/https\/other\.example\/x\.png/);
});
