'use strict';
// What the hub page tells hub/bootstrap.js: which loader is current, and where else to get it.
const crypto = require('crypto');

// Only plain HTTPS addresses, listed by whoever runs the server.
function sources(list) {
  return String(list || '').split(',').map((s) => s.trim()).filter(Boolean).map((s) => {
    let u = null;
    try { u = new URL(s); } catch {}
    if (!u || u.protocol !== 'https:' || u.username || u.password || /["<>&$]/.test(u.href)) {
      throw new Error('LOADER_SOURCES must be a comma-separated list of https:// addresses: ' + s);
    }
    return u.href;
  });
}

function stamp(html, loader, list) {
  const version = /^\/\* halo-loader ([\w.-]+) \*\//.exec(loader.toString('utf8', 0, 100))?.[1];
  if (!version) throw new Error('hub/loader.js must start with /* halo-loader <version> */');
  const tags = [['version', version], ['sha256', crypto.createHash('sha256').update(loader).digest('hex')],
    ['sources', sources(list).join(' ')]].map(([k, v]) => `<meta name="halo-loader-${k}" content="${v}">`).join('');
  return html.replace(/<head[^>]*>/i, (head) => head + tags);
}

module.exports = { sources, stamp };
