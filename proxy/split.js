'use strict';
const crypto = require('crypto');
// Two-hostname mode: the Pond and the engine (Halo UI + /p/) live on different origins, so
// proxied pages can't reach the Pond. On when POND_ORIGIN and ENGINE_ORIGIN are both set.
const origin = (v) => { try { const u = new URL(v); return /^https?:$/.test(u.protocol) ? u : null; } catch { return null; } };
const pond = origin(process.env.POND_ORIGIN);
const engine = origin(process.env.ENGINE_ORIGIN);
if ((process.env.POND_ORIGIN || process.env.ENGINE_ORIGIN) && !(pond && engine && pond.host !== engine.host)) {
  throw new Error('POND_ORIGIN and ENGINE_ORIGIN must both be web origins with different hosts');
}
const on = !!pond;
if (!on && process.env.NODE_ENV === 'production' && process.env.ALLOW_SINGLE_ORIGIN !== '1') {
  throw new Error('Refusing to start without isolation: set POND_ORIGIN and ENGINE_ORIGIN (or ALLOW_SINGLE_ORIGIN=1 to accept the risk)');
}
// SITE_ISOLATION=games gives each site in a game frame its own origin (needs *.<engine> DNS and TLS).
const sites = on && process.env.SITE_ISOLATION === 'games';
const SITE_HOST = /^s-[0-9a-f]{32}\./;
const hostOf = (req) => String(req.headers.host || '').toLowerCase();
const isSiteHost = (host) => sites && SITE_HOST.test(host) && host.replace(SITE_HOST, '') === engine.host;
const siteHost = (target) => `s-${crypto.createHash('sha256').update(target.origin).digest('hex').slice(0, 32)}.${engine.host}`;

// Where a document request must go instead, or null. Only documents move: a page's own
// files stay on its origin. "wanted" marks a game frame arriving on the engine's main host.
function siteRedirect(req, target, wanted) {
  if (!sites || SUBRESOURCE.has(req.headers['sec-fetch-dest']) || /worker$/.test(req.headers['sec-fetch-dest'] || '')) return null;
  const host = hostOf(req);
  if (!wanted && !isSiteHost(host)) return null;
  const want = siteHost(target);
  return host === want ? null : `${engine.protocol}//${want}${req.url}`;
}
// Fetch destinations that can never become a document.
const SUBRESOURCE = new Set(['empty', 'script', 'style', 'image', 'font', 'audio', 'video', 'track', 'manifest']);
// Every host that isn't the engine gets the Pond's rules (a host's default domain included).
const isPondRequest = (req) => on && hostOf(req) !== engine.host && !isSiteHost(hostOf(req));

// 'next' (let the router handle it), 'hub', 'redirect' or 'none'.
function pondRule(req) {
  const url = req.url;
  const path = url.split('?')[0];
  if (path === '/healthz') return 'next';
  if (SUBRESOURCE.has(req.headers['sec-fetch-dest'])) {
    return /^\/(p\/|hub\/|__halo\/ui\/)/.test(url) ? 'next' : 'none';
  }
  return path === '/' || path === '/games' ? 'hub' : 'redirect';
}

const meta = (html, name, value) => html.replace(/<head[^>]*>/i, (h) => `${h}<meta name="${name}" content="${value}">`);

module.exports = {
  on, sites, isSiteHost, siteRedirect, isPondRequest, pondRule, meta,
  pondOrigin: pond && pond.origin,
  engineOrigin: engine && engine.origin,
};
