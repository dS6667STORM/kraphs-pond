const test = require('node:test');
const assert = require('node:assert');
const http = require('http');
const { createChat } = require('../proxy/chat');

test('chat posts, lists, limits, blocks links and clears', async (t) => {
  const server = http.createServer(createChat({ adminKey: 'secret', keyOf: () => 'one', userOf: () => 'a', isBad: require('../proxy/wordfilter').createFilter() }));
  await new Promise((r) => server.listen(0, r));
  t.after(() => server.close());
  const call = (method, body, headers = {}) => fetch(`http://localhost:${server.address().port}/hub/chat`,
    { method, body: body && JSON.stringify(body), headers: { 'x-pond-chat': '1', ...headers } });
  assert.strictEqual((await fetch(`http://localhost:${server.address().port}/hub/chat`)).status, 403);
  assert.strictEqual((await call('POST', { text: 'see evil.com' })).status, 400);
  assert.strictEqual((await call('POST', { text: ' ' })).status, 400);
  assert.strictEqual((await call('POST', { text: 'x'.repeat(5000) })).status, 413);
  for (let i = 0; i < 4; i++) assert.strictEqual((await call('POST', { name: 'a', text: '<b>hi</b>' })).status, 200);
  assert.strictEqual((await call('POST', { text: 'again' })).status, 429);
  assert.strictEqual((await (await call('GET')).json()).messages.length, 4);
  assert.strictEqual((await call('DELETE')).status, 403);
  assert.strictEqual((await call('DELETE', null, { 'x-chat-admin': 'secret' })).status, 200);
  assert.strictEqual((await (await call('GET')).json()).messages.length, 0);
});
