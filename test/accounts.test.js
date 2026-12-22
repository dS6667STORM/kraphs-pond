const test = require('node:test');
const assert = require('node:assert');
const http = require('http'), fs = require('fs'), os = require('os'), path = require('path');
const { createAccounts } = require('../proxy/accounts');
const { createFilter } = require('../proxy/wordfilter');

test('word filter', () => {
  const bad = createFilter('pineapple');
  for (const w of ['fuck', 'Sh1t', 'f u c k', 'fuuuck', 'PINEAPPLE']) assert.ok(bad(w), w);
  for (const w of ['class', 'as usual', 'Scunthorpe', 'Essex', 'see you at 5']) assert.ok(!bad(w), w);
});

test('sign up, sign in, sign out', async (t) => {
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'pond-')), 'users.json');
  const a = createAccounts({ file, keyOf: () => 'one', isBad: createFilter() });
  const server = http.createServer(a.handle);
  await new Promise((r) => server.listen(0, r));
  t.after(() => server.close());
  const call = (body, cookie = '') => fetch(`http://localhost:${server.address().port}/`,
    { method: body ? 'POST' : 'GET', body: body && JSON.stringify(body), headers: { 'x-pond-chat': '1', cookie } });
  const made = await call({ action: 'signup', name: 'Froggy', password: 'longpassword' });
  const cookie = made.headers.get('set-cookie').split(';')[0];
  assert.strictEqual(made.status, 200);
  assert.ok(!fs.readFileSync(file, 'utf8').includes('longpassword'));
  assert.strictEqual((await call({ action: 'signup', name: 'froggy', password: 'longpassword' })).status, 409);
  assert.strictEqual((await call({ action: 'login', name: 'Froggy', password: 'wrongpassword' })).status, 401);
  assert.strictEqual((await (await call(null, cookie)).json()).user, 'Froggy');
  await call({ action: 'logout' }, cookie);
  assert.strictEqual((await (await call(null, cookie)).json()).user, '');
});
