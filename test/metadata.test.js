'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const path = require('node:path');

test('metadata addresses stay blocked with ALLOW_PRIVATE_HOSTS=1', () => {
  const code = `const { isBlockedHost } = require('./proxy/net');
    const bad = ['169.254.169.254','169.254.170.2','metadata.google.internal','metadata.google.internal.','100.100.100.200',
      '168.63.129.16','[::ffff:a9fe:a9fe]','fd00:ec2::254','fe80::1'];
    const fine = ['127.0.0.1','10.0.0.1','localhost','example.com'];
    console.log(JSON.stringify([bad.filter((h) => !isBlockedHost(h)), fine.filter(isBlockedHost)]));`;
  const out = execFileSync(process.execPath, ['-e', code], { cwd: path.join(__dirname, '..'), env: { ...process.env, ALLOW_PRIVATE_HOSTS: '1' } });
  assert.deepEqual(JSON.parse(out), [[], []]);
});
