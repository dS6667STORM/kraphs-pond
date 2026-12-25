'use strict';
const test = require('node:test'), assert = require('node:assert');
const { online, TTL } = require('../proxy/online');
test('online counter counts each browser once and drops stale ones', () => {
  assert.equal(online('aaaaaaaa', 0), 1);
  assert.equal(online('aaaaaaaa', 1), 1);
  assert.equal(online('bbbbbbbb', 2), 2);
  assert.equal(online('bad id!', 3), 2);
  assert.equal(online('bbbbbbbb', TTL + 2), 1);
});
