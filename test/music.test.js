const test = require('node:test');
const assert = require('node:assert');
const music = require('../proxy/music');
const call = (p, env = {}) => music.handle(new URL(p, 'http://pond'), env, 'kp-12345678');

test('Epidemic Sound is offered only when its key is set', async () => {
  assert.deepStrictEqual((await call('/api/music/sources')).body.sources, ['audius']);
  assert.deepStrictEqual((await call('/api/music/sources', { EPIDEMIC_API_KEY: 'x' })).body.sources, ['audius', 'epidemic']);
  assert.strictEqual((await call('/api/music/epidemic')).status, 404);
});

test('bad names and ids are refused', async () => {
  assert.strictEqual((await call('/api/music/constructor')).status, 404);
  assert.strictEqual((await call('/api/music/audius/a%2f..')).status, 400);
});
