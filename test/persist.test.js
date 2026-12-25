'use strict';
const test = require('node:test'), assert = require('node:assert'), http = require('node:http'), os = require('node:os'), path = require('node:path');
const { createChat } = require('../proxy/chat');
test('messages and bios survive a restart', async () => {
  const file = path.join(os.tmpdir(), `chat-${process.pid}.json`);
  const run = async (fn) => {
    const s = http.createServer(createChat({ file, keyOf: () => 'k', userOf: () => 'ann', isBad: () => false }));
    await new Promise((r) => s.listen(0, '127.0.0.1', r));
    const call = (body) => fetch(`http://127.0.0.1:${s.address().port}/hub/chat`, { method: body ? 'POST' : 'GET', headers: { 'x-pond-chat': '1' }, body: body && JSON.stringify(body) }).then((r) => r.json());
    try { return await fn(call); } finally { s.close(); s.closeAllConnections(); }
  };
  await run(async (call) => { await call({ text: 'hello' }); await call({ bio: 'frog fan' }); });
  const data = await run((call) => call());
  require('node:fs').rmSync(file);
  assert.equal(data.messages[0].text, 'hello');
  assert.equal(data.bios.ann, 'frog fan');
});
