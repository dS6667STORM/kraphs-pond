'use strict';
// CDNs that serve a game's files as plain text (raw.githubusercontent.com, and jsDelivr for
// HTML) make a browser refuse to run them: a page shows as source code, and with "nosniff" a
// script labelled text/plain never runs. When a site calls a file "text/plain" or
// "application/octet-stream" but its address says what it really is, use the address.
// (The same function is copied into cloudflare/worker.js, which can't import from here.)

const EXT = {
  html: 'text/html; charset=utf-8', htm: 'text/html; charset=utf-8', xhtml: 'application/xhtml+xml; charset=utf-8',
  js: 'text/javascript; charset=utf-8', mjs: 'text/javascript; charset=utf-8', cjs: 'text/javascript; charset=utf-8',
  css: 'text/css; charset=utf-8', json: 'application/json; charset=utf-8', wasm: 'application/wasm',
  svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp',
  ico: 'image/x-icon', mp3: 'audio/mpeg', ogg: 'audio/ogg', wav: 'audio/wav', mp4: 'video/mp4', webm: 'video/webm',
  woff: 'font/woff', woff2: 'font/woff2', ttf: 'font/ttf', otf: 'font/otf', xml: 'application/xml',
};
const GENERIC = /^(?:text\/plain|application\/octet-stream|binary\/octet-stream|application\/x-unknown|)(?:\s*;.*)?$/;

function fixMime(pathname, type) {
  const t = String(type || '').trim().toLowerCase();
  if (!GENERIC.test(t)) return type || '';
  const m = /\.([a-z0-9]{1,6})$/i.exec(String(pathname || '').split(/[?#]/)[0]);
  const fixed = m && EXT[m[1].toLowerCase()];
  return fixed || type || '';
}

module.exports = { fixMime };
