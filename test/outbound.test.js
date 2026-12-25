'use strict';
const test = require('node:test'), assert = require('node:assert'), http = require('node:http'), https = require('node:https');
const { createOutbound } = require('../proxy/outbound');
test('only listed sites use the outbound proxy', () => {
  const o = createOutbound({ OUTBOUND_PROXY: 'http://127.0.0.1:1' });
  assert.ok(o.agentFor('www.youtube.com'));
  assert.equal(o.agentFor('example.com'), null);
  assert.equal(o.agentFor('notyoutube.com'), null);
  assert.equal(createOutbound({}).agentFor('youtube.com'), null);
});
test('asks the proxy to CONNECT with the sign-in, and reports a refusal', async () => {
  let seen;
  const proxy = http.createServer();
  proxy.on('connect', (req, socket) => { seen = [req.url, req.headers['proxy-authorization']]; socket.end('HTTP/1.1 407 No\r\n\r\n'); });
  await new Promise((r) => proxy.listen(0, '127.0.0.1', r));
  const agent = createOutbound({ OUTBOUND_PROXY: `http://u:p@127.0.0.1:${proxy.address().port}` }).agentFor('youtube.com');
  const err = await new Promise((r) => https.get({ host: 'youtube.com', agent }).on('error', r));
  proxy.close();
  assert.match(err.message, /407/);
  assert.deepEqual(seen, ['youtube.com:443', 'Basic ' + Buffer.from('u:p').toString('base64')]);
});
