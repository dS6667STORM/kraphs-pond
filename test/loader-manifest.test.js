const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { sources, stamp } = require('../proxy/loader-manifest');

test('only https loader sources are accepted', () => {
  assert.deepStrictEqual(sources(' https://a.example/l.js, '), ['https://a.example/l.js']);
  for (const bad of ['http://a.example/l.js', 'javascript:alert(1)', '/l.js', 'https://u:p@a.example/l.js']) {
    assert.throws(() => sources(bad), undefined, bad);
  }
});

test('the hub page is stamped with the version and hash of loader.js', () => {
  const loader = fs.readFileSync(path.join(__dirname, '../hub/loader.js'));
  const version = /halo-loader (\S+)/.exec(loader)[1];
  const html = stamp('<head><title>x</title></head>', loader, '');
  assert.ok(html.includes(`content="${version}"`));
  assert.ok(html.includes(crypto.createHash('sha256').update(loader).digest('hex')));
  assert.ok(loader.includes(`const VERSION = '${version}'`), 'the two version numbers must match');
  assert.throws(() => stamp('<head>', Buffer.from('alert(1)'), ''));
});
