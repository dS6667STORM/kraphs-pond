'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const { spawn } = require('node:child_process');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const base = { ...process.env, SHARDS: '0', VAULT_PORT: '0', LOG_FORMAT: 'text' };
for (const k of ['RENDER', 'RAILWAY_ENVIRONMENT', 'RAILWAY_PROJECT_ID', 'FLY_APP_NAME', 'DYNO', 'K_SERVICE', 'VERCEL', 'KOYEB_APP_NAME', 'WEBSITE_SITE_NAME', 'CF_PAGES', 'NETLIFY']) delete base[k];

function request(port, { method = 'GET', url = '/', headers = {}, body } = {}) {
  return new Promise((resolve, reject) => {
    const req = http.request({ host: '127.0.0.1', port, method, path: url, headers }, (res) => {
      const chunks = []; res.on('data', (c) => chunks.push(c));
      res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: Buffer.concat(chunks) }));
    });
    req.on('error', reject); if (body) req.write(body); req.end();
  });
}
async function start(t, port, env) {
  const child = spawn(process.execPath, ['server.js'], { cwd: ROOT, env: { ...base, PORT: String(port), ...env }, stdio: 'ignore' });
  t.after(() => child.kill());
  for (let i = 0; i < 60; i++) { try { await request(port, { url: '/healthz' }); return; } catch { await new Promise((r) => setTimeout(r, 200)); } }
  throw new Error('server did not start');
}

test('hub stays open while the browser is behind the password', async (t) => {
  const port = 18231;
  await start(t, port, { ACCESS_PASSWORD: 'hunter2hunter2' });

  // Signed out: / is the games hub, not the sign-in page.
  const home = await request(port, { url: '/', headers: { accept: 'text/html' } });
  assert.equal(home.status, 200);
  assert.match(home.body.toString(), /id="page-games"/);
  assert.equal(home.headers['x-content-type-options'], 'nosniff');

  // gzip is used when asked for.
  const gz = await request(port, { url: '/games', headers: { 'accept-encoding': 'gzip' } });
  assert.equal(gz.status, 200); assert.equal(gz.headers['content-encoding'], 'gzip');

  // The proxy and the browser UI are still closed.
  const proxied = await request(port, { url: '/p/aHR0cHM6Ly9leGFtcGxlLmNvbQ', headers: { accept: 'text/html' } });
  assert.equal(proxied.status, 401);
  const ui = await request(port, { url: '/__halo/ui/script.js' });
  assert.equal(ui.status, 401);

  // /halo asks for the password, and signing in lands on the browser.
  const halo = await request(port, { url: '/halo', headers: { accept: 'text/html' } });
  assert.equal(halo.status, 401); assert.match(halo.body.toString(), /Sign in/);
  const login = await request(port, { method: 'POST', url: '/__halo/login', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: 'password=hunter2hunter2' });
  assert.equal(login.status, 303);
  const cookie = login.headers['set-cookie'][0].split(';')[0];
  const back = await request(port, { url: '/halo', headers: { cookie } });
  assert.equal(back.status, 200); assert.doesNotMatch(back.body.toString(), /id="page-games"/);
  const browser = await request(port, { url: '/', headers: { cookie, accept: 'text/html' } });
  assert.equal(browser.status, 200); assert.doesNotMatch(browser.body.toString(), /id="page-games"/);
});

test('hub files: ranges, caching, and no path escape', async (t) => {
  const port = 18232;
  await start(t, port, {});
  const mp4 = fs.readdirSync(path.join(ROOT, 'hub', 'media')).find((f) => f.endsWith('.mp4'));
  const size = fs.statSync(path.join(ROOT, 'hub', 'media', mp4)).size;

  const full = await request(port, { url: `/hub/media/${mp4}` });
  assert.equal(full.status, 200); assert.equal(full.body.length, size);
  assert.match(full.headers['cache-control'], /immutable/);
  assert.equal(full.headers['content-type'], 'video/mp4');

  const part = await request(port, { url: `/hub/media/${mp4}`, headers: { range: 'bytes=0-99' } });
  assert.equal(part.status, 206); assert.equal(part.body.length, 100);
  assert.equal(part.headers['content-range'], `bytes 0-99/${size}`);
  const tail = await request(port, { url: `/hub/media/${mp4}`, headers: { range: 'bytes=-10' } });
  assert.equal(tail.status, 206); assert.equal(tail.body.length, 10);
  const bad = await request(port, { url: `/hub/media/${mp4}`, headers: { range: `bytes=${size + 5}-` } });
  assert.equal(bad.status, 416);

  for (const evil of ['/hub/../server.js', '/hub/%2e%2e/server.js', '/hub/..%2f..%2fserver.js', '/hub/media/..%2f..%2fpackage.json', '/hub/index.html', '/hub/%00']) {
    const r = await request(port, { url: evil });
    assert.notEqual(r.status, 200, evil);
    assert.doesNotMatch(r.body.toString(), /require\('http'\)|"name": "halo-engine"/, evil);
  }
});

test('PUBLIC_HUB=0 restores the old behaviour', async (t) => {
  const port = 18233;
  await start(t, port, { ACCESS_PASSWORD: 'hunter2hunter2', PUBLIC_HUB: '0' });
  const home = await request(port, { url: '/', headers: { accept: 'text/html' } });
  assert.equal(home.status, 401); assert.match(home.body.toString(), /Sign in/);
  assert.equal((await request(port, { url: '/games', headers: { accept: 'text/html' } })).status, 401);
});

test('open mode: hub at /, browser at /halo, and games load through the proxy', async (t) => {
  const origin = http.createServer((req, res) => { res.writeHead(200, { 'content-type': 'text/html' }); res.end('<!doctype html><title>game</title><p>hello from the game</p>'); });
  await new Promise((r) => origin.listen(0, '127.0.0.1', r));
  t.after(() => origin.close());
  const port = 18234;
  await start(t, port, { ALLOW_PRIVATE_HOSTS: '1' });

  const home = await request(port, { url: '/', headers: { accept: 'text/html' } });
  assert.match(home.body.toString(), /id="page-games"/);
  const ui = await request(port, { url: '/halo', headers: { accept: 'text/html' } });
  assert.equal(ui.status, 200); assert.doesNotMatch(ui.body.toString(), /id="page-games"/);

  const proxied = await request(port, { url: `/p/http/127.0.0.1:${origin.address().port}/`, headers: { accept: 'text/html' } });
  assert.equal(proxied.status, 200); assert.match(proxied.body.toString(), /hello from the game/);
  // Cloud metadata addresses stay blocked even with ALLOW_PRIVATE_HOSTS.
  const blocked = await request(port, { url: '/p/http/169.254.169.254/latest/meta-data/' });
  assert.equal(blocked.status, 403);
  assert.match(blocked.body.toString(), /Address blocked/); // our refusal, not a network's 403
});

test('the hub sends nothing to other sites directly and has the browser built in', () => {
  const html = fs.readFileSync(path.join(ROOT, 'hub', 'index.html'), 'utf8');
  // No connections opened to third-party hosts from the page head.
  assert.doesNotMatch(html, /<link[^>]+rel="(?:preconnect|dns-prefetch)"[^>]+href="https?:/);
  // Fonts come through the engine.
  assert.match(html, /href="\/p\/https\/fonts\.googleapis\.com\//);
  assert.doesNotMatch(html, /<link[^>]+href="https?:\/\/fonts\./);
  // fetch and XHR are routed through /p/, and the SDK script and artwork use the same helper.
  assert.match(html, /window\.fetch=async function/);
  assert.match(html, /XMLHttpRequest\.prototype\.open=/);
  assert.match(html, /script\.src=viaEngine\(LUMIN\.script\)/);
  assert.match(html, /artLoad\(img,app\.thumb/);
  // Every picture loader (games, apps, tab icons) goes through viaEngine.
  assert.match(html, /img\.src=viaEngine\(list\[i\]\)/);
  assert.doesNotMatch(html, /img\.src=g\.art\b/);
  // The browser is a page of the hub.
  assert.match(html, /id="page-browser"/);
  assert.match(html, /data-page="browser"/);
});
