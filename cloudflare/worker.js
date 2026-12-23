// Kraphs Pond on Cloudflare's FREE plan: a plain Worker, no Containers, no Docker.
//
// Pages, the hub, Cinema and the browser UI are static assets: Cloudflare serves them
// itself, free and unlimited, without waking this Worker. Only /p/<http|https>/<host>/<path>
// (and a few tiny /__halo/ pings) run here. Pages stream through HTMLRewriter, which runs
// natively, so the 10 ms CPU limit of the free plan is not a problem. JavaScript is never
// rewritten; /__halo/_v*/client.js (a static asset) hooks fetch/XHR/WebSocket in the page.

import music from '../proxy/music.js';

const PREFIX = 'halo~';
const SKIP = /^(?:javascript|data|blob|about|mailto|tel|sms|intent|chrome|file):/i;
// Never proxy to the machine's own network: localhost, private/internal names, and any numeric
// address in any spelling (dotted, decimal 2130706433, hex 0x7f000001, octal, IPv6).
const BLOCKED_HOST = /^(?:localhost|.*\.(?:local|localhost|internal|lan|home|corp|home\.arpa|intranet)|metadata\.google\.internal|\[.*\]|(?:0x[0-9a-f]+|\d+)(?:\.(?:0x[0-9a-f]+|\d+))*)$/i;
const ALLOWED_PORTS = new Set(['', '80', '443', '8080', '8443']);
const ALLOWED_METHODS = new Set(['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS']);
const MAX_BODY = 25 * 1024 * 1024;

export function hostAllowed(hostWithPort) {
  const raw = String(hostWithPort || '');
  if (!raw || /[@\\%\s]/.test(raw)) return false;
  const i = raw.lastIndexOf(':');
  const hasPort = i > -1 && !raw.endsWith(']');
  const host = (hasPort ? raw.slice(0, i) : raw).replace(/\.$/, '').toLowerCase();
  const port = hasPort ? raw.slice(i + 1) : '';
  if (!host || !ALLOWED_PORTS.has(port)) return false;
  return !BLOCKED_HOST.test(host);
}

// ---- Optional access key + rate limit (the Pond's own protection) ----
const enc = new TextEncoder();
async function sha256Hex(text) {
  const d = await crypto.subtle.digest('SHA-256', enc.encode(text));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
function safeEqual(a, b) {
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}
let keyHash = null, keyHashFor = null;
async function expectedHash(env) {
  if (keyHashFor !== env.ACCESS_KEY) { keyHash = await sha256Hex('pond:' + env.ACCESS_KEY); keyHashFor = env.ACCESS_KEY; }
  return keyHash;
}
async function hasAccess(request, env) {
  if (!env.ACCESS_KEY) return true; // no key set: open, as before
  const m = /(?:^|;\s*)pond_key=([a-f0-9]{64})/.exec(request.headers.get('cookie') || '');
  return !!m && safeEqual(m[1], await expectedHash(env));
}
async function limited(request, env, name) {
  const lim = env[name];
  if (!lim) return false;
  try { const { success } = await lim.limit({ key: request.headers.get('cf-connecting-ip') || 'anon' }); return !success; }
  catch { return false; }
}
async function unlock(request, env) {
  const page = (msg) => new Response(`<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><meta name=robots content="noindex"><title>Pond access</title><style>${PAGE_CSS}input{width:100%;padding:12px 14px;margin-bottom:14px;border-radius:12px;border:1px solid rgba(176,240,150,.3);background:rgba(6,24,15,.8);color:inherit;font:inherit;text-align:center}input:focus{outline:2px solid #8fe07a}</style>` +
    `<body><main><div class=f>\u{1F438}</div><h1>Enter the access key</h1><p>${msg || 'This Pond is private.'}</p>` +
    `<form method=post><input name=key type=password autocomplete=current-password placeholder="Access key" autofocus><div class=b><button class=p>Unlock</button></div></form></main>`,
    { status: msg ? 401 : 200, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex, nofollow' } });
  if (!env.ACCESS_KEY) return Response.redirect(new URL('/', request.url).href, 302);
  if (request.method !== 'POST') return page('');
  if (await limited(request, env, 'AUTH_LIMITER')) return new Response('Too many tries. Wait a minute.', { status: 429, headers: { 'retry-after': '60' } });
  const key = String((await request.formData().catch(() => new FormData())).get('key') || '');
  if (!safeEqual(await sha256Hex('pond:' + key), await expectedHash(env))) return page('That key is not right.');
  return new Response(null, { status: 303, headers: {
    location: '/',
    'set-cookie': `pond_key=${await expectedHash(env)}; Path=/; Max-Age=2592000; HttpOnly; Secure; SameSite=Lax`,
    'cache-control': 'no-store',
  } });
}
const STATIC = /\.(?:js|mjs|css|woff2?|ttf|otf|png|jpe?g|gif|webp|avif|svg|ico|mp4|webm|m4s|ts|mp3|ogg|wasm|data|unityweb|bin|pck|mem|atlas|fnt|mid|wav)(?:$|\?)/i;
const DROP_REQ = /^(?:host|cf-|x-forwarded|x-real-ip|true-client-ip|forwarded|via|sec-fetch-|content-length$|connection$|upgrade-insecure|cookie$|origin$|referer$)/i;
const DROP_RES = /^(?:content-security-policy|x-frame-options|strict-transport-security|cross-origin-|set-cookie|report-to|nel|alt-svc|clear-site-data|content-length|content-encoding)/i;

// CDNs (jsDelivr for HTML, raw.githubusercontent.com for everything) label a game's files
// "text/plain": a browser shows the page as source code and, with nosniff, never runs the
// scripts. When the type is generic but the address says what the file is, the address wins.
// (Same table as proxy/mime.js, which the Node server uses.)
const EXT_TYPES = {
  html: 'text/html; charset=utf-8', htm: 'text/html; charset=utf-8', xhtml: 'application/xhtml+xml; charset=utf-8',
  js: 'text/javascript; charset=utf-8', mjs: 'text/javascript; charset=utf-8', cjs: 'text/javascript; charset=utf-8',
  css: 'text/css; charset=utf-8', json: 'application/json; charset=utf-8', wasm: 'application/wasm',
  svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp',
  ico: 'image/x-icon', mp3: 'audio/mpeg', ogg: 'audio/ogg', wav: 'audio/wav', mp4: 'video/mp4', webm: 'video/webm',
  woff: 'font/woff', woff2: 'font/woff2', ttf: 'font/ttf', otf: 'font/otf', xml: 'application/xml',
};
const GENERIC_TYPE = /^(?:text\/plain|application\/octet-stream|binary\/octet-stream|application\/x-unknown|)(?:\s*;.*)?$/;
export function fixType(pathname, type) {
  const t = String(type || '').trim().toLowerCase();
  if (!GENERIC_TYPE.test(t)) return type || '';
  const m = /\.([a-z0-9]{1,6})$/i.exec(String(pathname || '').split(/[?#]/)[0]);
  return (m && EXT_TYPES[m[1].toLowerCase()]) || type || '';
}

// Hosts whose files (games, scripts, art) never change under one address: cached at Cloudflare's
// edge even when they are HTML, so a game that is opened again costs no trip to the CDN.
const CDN_HOST = /(?:^|\.)(?:jsdelivr\.net|githack\.com|githubusercontent\.com|github\.io|gitlab\.io|cloudfront\.net|b-cdn\.net|pages\.dev|netlify\.app|vercel\.app|gamemonetize\.(?:com|co)|htmlgames\.com|googleapis\.com|gstatic\.com|unpkg\.com|cdnjs\.cloudflare\.com)$/i;

// YouTube and Google show a cookie-consent wall (in the EU, and to many data-centre addresses)
// that blocks the page until it is answered. These are the cookies the "accept" button sets.
const GOOGLE_HOST = /(?:^|\.)(?:youtube\.com|youtube-nocookie\.com|google\.com|google\.[a-z]{2,3}|googlevideo\.com|ytimg\.com)$/i;
export function withConsent(host, cookies) {
  if (!GOOGLE_HOST.test(host)) return cookies;
  const have = (n) => new RegExp('(?:^|;\\s*)' + n + '=').test(cookies);
  const add = [];
  if (!have('SOCS')) add.push('SOCS=CAI');
  if (!have('CONSENT')) add.push('CONSENT=YES+cb');
  return add.length ? (cookies ? cookies + '; ' : '') + add.join('; ') : cookies;
}

// Replaced by build.mjs with the hash of client.js, so a new version is never served stale.
const CLIENT_VER = '14e69b8136';

export function toProxy(value, base) {
  const v = String(value || '').trim();
  if (!v || v[0] === '#' || SKIP.test(v)) return null;
  let u;
  try { u = new URL(v, base); } catch { return null; }
  if (u.protocol !== 'http:' && u.protocol !== 'https:') return null;
  return '/p/' + u.protocol.slice(0, -1) + '/' + u.host + u.pathname + u.search + u.hash;
}

export function rewriteCss(css, base) {
  const fix = (v) => toProxy(v, base) || v;
  return css
    .replace(/url\(\s*(['"]?)([^'")\s]+)\1\s*\)/gi, (m, q, v) => `url(${q}${fix(v)}${q})`)
    .replace(/@import\s+(['"])([^'"]+)\1/gi, (m, q, v) => `@import ${q}${fix(v)}${q}`);
}

function rewriteSrcset(v, base) {
  return v.split(',').map((part) => {
    const [url, ...rest] = part.trim().split(/\s+/);
    return [toProxy(url, base) || url, ...rest].join(' ');
  }).join(', ');
}

// Site cookies live on our origin as  halo~<domain>~<name>=<value>  (same scheme as client.js).
function cookieKeyMatches(key, host) {
  if (key[0] === '.') { const d = key.slice(1); return host === d || host.endsWith('.' + d); }
  return host === key;
}
function jarPrefix(cookie) {
  const m = /(?:^|;\s*)__halo_profile=([a-z0-9]{1,16})/.exec(cookie || '');
  return m && m[1] !== 'default' ? `halo.${m[1]}~` : PREFIX;
}
function forwardCookies(header, host, prefix) {
  const out = [];
  for (const c of (header || '').split(/;\s*/)) {
    if (!c.startsWith(prefix)) continue;
    const i = c.indexOf('~', prefix.length);
    if (i !== -1 && cookieKeyMatches(c.slice(prefix.length, i), host)) out.push(c.slice(i + 1));
  }
  return out.join('; ');
}
function rewriteSetCookie(str, host, prefix) {
  const parts = str.split(';');
  let key = host;
  const attrs = ['Path=/'];
  for (let i = 1; i < parts.length; i++) {
    const p = parts[i].trim();
    if (!p) continue;
    const k = p.split('=')[0].trim().toLowerCase();
    if (k === 'path') continue;
    if (k === 'domain') {
      const d = p.slice(p.indexOf('=') + 1).trim().replace(/^\./, '').toLowerCase();
      if (!d) continue;
      if (host !== d && !host.endsWith('.' + d)) return null;
      key = '.' + d;
      continue;
    }
    attrs.push(p);
  }
  return [`${prefix}${key}~${parts[0].trim()}`, ...attrs].join('; ');
}

const PAGE_CSS = 'html{color-scheme:dark}*{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;padding:24px;font:16px/1.5 Inter,ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif;color:#eef9f5;' +
  'background:radial-gradient(60% 50% at 20% 15%,rgba(143,224,122,.16),transparent 70%),radial-gradient(50% 45% at 85% 85%,rgba(255,155,178,.09),transparent 70%),#06150d}' +
  'main{width:min(440px,100%);padding:34px 30px;text-align:center;border:1px solid rgba(176,240,150,.22);border-radius:22px;background:linear-gradient(160deg,rgba(20,62,36,.62),rgba(6,24,15,.78));' +
  'box-shadow:0 24px 60px rgba(0,10,5,.55),inset 0 1px 0 rgba(255,255,255,.08);backdrop-filter:blur(18px);animation:in .45s cubic-bezier(.34,1.56,.64,1) both}' +
  '.f{font-size:44px;line-height:1;margin-bottom:10px;display:inline-block;animation:hop 2.6s ease-in-out infinite}.c{display:inline-block;margin-bottom:8px;padding:2px 10px;border-radius:99px;font-size:12px;letter-spacing:.08em;color:#8fe07a;background:rgba(143,224,122,.14)}' +
  'h1{margin:0 0 8px;font-size:22px;letter-spacing:-.3px}p{margin:0 0 20px;color:#a9c4b4}.b{display:flex;gap:10px;justify-content:center;flex-wrap:wrap}' +
  'a,button{font:inherit;font-weight:600;cursor:pointer;text-decoration:none;padding:10px 18px;border-radius:12px;border:1px solid rgba(176,240,150,.35);color:#eef9f5;background:rgba(143,224,122,.12);transition:transform .2s cubic-bezier(.34,1.56,.64,1),background .2s}' +
  'a:hover,button:hover{transform:translateY(-2px);background:rgba(143,224,122,.24)}a.p,button.p{background:#8fe07a;color:#06210f;border-color:transparent}' +
  '@keyframes in{from{opacity:0;transform:translateY(14px) scale(.96)}}@keyframes hop{50%{transform:translateY(-7px)}}@media(prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}';

function errorPage(status, title, text, extra) {
  const html = `<!doctype html><meta name="pond-error" content="1"><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><meta name=robots content="noindex"><title>${title}</title><style>${PAGE_CSS}</style>` +
    `<body><main><div class=f>\u{1F438}</div><br><span class=c>${status}</span><h1>${title}</h1><p>${text}</p>` +
    `<div class=b>${extra || ''}<a href="/"${extra ? '' : ' class=p'}>Back to the Pond</a></div></main>`;
  return new Response(html, { status, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex, nofollow' } });
}

function challengePage(target) {
  const href = target.href.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
  return errorPage(403, 'This site wants a human check',
    `${target.hostname} is asking for a \u201Cverify you are human\u201D check that can\u2019t run inside the proxy. Open it in a normal tab to pass the check there.`,
    `<a class=p href="${href}" target=_blank rel=noopener>Open in a new tab</a>`);
}

class Attr {
  constructor(attr, base) { this.attr = attr; this.base = base; }
  element(el) {
    const v = el.getAttribute(this.attr);
    if (v == null) return;
    if (this.attr === 'srcset') el.setAttribute('srcset', rewriteSrcset(v, this.base));
    else { const p = toProxy(v, this.base); if (p) el.setAttribute(this.attr, p); }
    if (el.hasAttribute('integrity')) el.removeAttribute('integrity');
  }
}
class StyleText {
  constructor(base) { this.base = base; this.buf = ''; }
  text(t) {
    this.buf += t.text;
    t.remove();
    if (t.lastInTextNode) { t.replace(rewriteCss(this.buf, this.base), { html: true }); this.buf = ''; }
  }
}
class Refresh {
  constructor(base) { this.base = base; }
  element(el) {
    if (!/^refresh$/i.test(el.getAttribute('http-equiv') || '')) return;
    const c = el.getAttribute('content') || '';
    el.setAttribute('content', c.replace(/(url\s*=\s*)(['"]?)([^'";]+)\2/i, (m, a, q, u) => a + (toProxy(u, this.base) || u)));
  }
}

function transformHtml(resp, target) {
  const base = target.href;
  const baseTag = '/p/' + target.protocol.slice(0, -1) + '/' + target.host + target.pathname + target.search;
  const inject = `<base id="__halo_base" href="${baseTag.replace(/&/g, '&amp;').replace(/"/g, '&quot;')}">` +
    `<script src="/__halo/_v${CLIENT_VER}/client.js"${/(?:^|\.)youtube\.com$/i.test(target.hostname) ? ' data-ab="1"' : ''}></script>`;
  // The hooks must come before any page script. Most pages have a <head>; single-file games
  // often have only <html> or neither, so try each in turn and fall back to the very start.
  let done = false;
  const put = (el) => { if (!done) { done = true; el.prepend(inject, { html: true }); } };
  const rw = new HTMLRewriter()
    .on('html', { element: put })
    .on('head', { element: put })
    .on('body', { element: put })
    .on('meta[http-equiv]', new Refresh(base))
    .on('meta[http-equiv="content-security-policy" i]', { element(el) { el.remove(); } })
    .on('style', new StyleText(base));
  const map = {
    href: 'a,area,link', src: 'script,img,iframe,frame,source,video,audio,embed,track,input',
    action: 'form', poster: 'video', data: 'object', srcset: 'img,source', formaction: 'button,input',
  };
  for (const [attr, sel] of Object.entries(map)) rw.on(sel, new Attr(attr, base));
  return rw.onDocument({ end(end) { if (!done) { done = true; end.append(inject, { html: true }); } } }).transform(resp);
}

// The real address of the proxied page that sent this request, read from its Referer.
function realPage(request) {
  try {
    const u = new URL(request.headers.get('referer') || '');
    const m = /^\/p\/(https?)\/([^\/?#]+)(\/[^?#]*)?/.exec(u.pathname);
    return m ? new URL(m[1] + '://' + m[2] + (m[3] || '/') + u.search) : null;
  } catch { return null; }
}

async function proxy(request, env, ctx) {
  const url0 = new URL(request.url);
  if (!ALLOWED_METHODS.has(request.method)) return errorPage(405, 'Not allowed', 'That kind of request is not supported.');
  if (!(await hasAccess(request, env))) return errorPage(401, 'Access key needed', 'This Pond is private. <a href="/__halo/unlock" style="color:#7dffa8">Enter the access key</a>.');
  if (!(request.method === 'GET' && STATIC.test(url0.pathname)) && await limited(request, env, 'LIMITER')) return new Response('Slow down a little, then try again.', { status: 429, headers: { 'retry-after': '30' } });
  if (Number(request.headers.get('content-length') || 0) > MAX_BODY) return errorPage(413, 'Too large', 'That upload is too big for the Pond.');
  const url = new URL(request.url);
  const m = /^\/p\/(https?)\/([^\/?#]+)(\/[^?#]*)?/.exec(url.pathname);
  if (!m) return errorPage(404, 'Not found', "This page doesn't exist.");
  const [, proto, host, path = '/'] = m;
  if (!hostAllowed(host) || host === url.host) return errorPage(403, 'Blocked', 'That address cannot be opened through the Pond.');
  let target;
  try { target = new URL(`${proto}://${host}${path}${url.search}`); } catch { return errorPage(400, 'Bad address', 'That address is not valid.'); }

  // Only the Pond's own pages may use the proxy (stops other sites hot-linking it).
  if (request.headers.get('sec-fetch-site') === 'cross-site' && request.headers.get('sec-fetch-dest') !== 'document') {
    return errorPage(403, 'Not allowed', 'Requests from other websites are not allowed.');
  }

  if (request.method === 'GET' && /\.css(?:$|\?)/i.test(target.pathname + target.search) && !/(?:^|;\s*)halo[.~]/.test(request.headers.get('cookie') || '')) {
    const hit = await caches.default.match(request);
    if (hit) return hit;
  }
  const cookieHeader = request.headers.get('cookie') || '';
  const prefix = jarPrefix(cookieHeader);
  const headers = new Headers();
  for (const [k, v] of request.headers) if (!DROP_REQ.test(k)) headers.set(k, v);
  // Say what a real browser would: the Origin/Referer of the page that made the request (the
  // browser told us its own address, /p/<site>/..., in Referer), not of the file being fetched.
  // Video servers (googlevideo.com) and CDNs with hot-link checks refuse anything else.
  const page = realPage(request);
  if (page && page.host !== target.host) { headers.set('origin', page.origin); headers.set('referer', page.origin + '/'); }
  else { headers.set('origin', target.origin); headers.set('referer', page ? page.href : target.origin + '/'); }
  const cookies = forwardCookies(cookieHeader, target.hostname, prefix);
  const sent = withConsent(target.hostname, cookies);
  if (sent) headers.set('cookie', sent);
  // A real browser always says what it accepts and speaks; some sites turn away requests without it.
  if (!headers.has('accept-language')) headers.set('accept-language', 'en-US,en;q=0.9');

  if ((request.headers.get('upgrade') || '').toLowerCase() === 'websocket') {
    headers.set('upgrade', 'websocket');
    return fetch(target.href, { headers, method: 'GET' });
  }

  const isStatic = request.method === 'GET' && !cookies && STATIC.test(target.pathname + target.search);
  const init = { method: request.method, headers, redirect: 'manual' };
  if (request.method !== 'GET' && request.method !== 'HEAD') init.body = request.body;
  const cdn = request.method === 'GET' && !cookies && !request.headers.has('range') && CDN_HOST.test(target.hostname);
  if (isStatic || cdn) init.cf = { cacheEverything: true, cacheTtlByStatus: { '200-299': 604800, 404: 30, '500-599': 0 } };

  let up;
  try { up = await fetch(target.href, init); } catch { return errorPage(502, "Couldn't load that site", 'The site did not answer. Check the address and try again.', '<button class=p onclick="location.reload()">Try again</button>'); }

  const out = new Headers();
  for (const [k, v] of up.headers) if (!DROP_RES.test(k)) out.set(k, v);
  const loc = up.headers.get('location');
  if (loc) out.set('location', toProxy(loc, target.href) || loc);
  for (const c of up.headers.getSetCookie ? up.headers.getSetCookie() : []) {
    const r = rewriteSetCookie(c, target.hostname, prefix);
    if (r) out.append('set-cookie', /;\s*secure/i.test(r) ? r : r + '; Secure');
  }
  out.set('x-content-type-options', 'nosniff');
  out.set('x-robots-tag', 'noindex, nofollow');
  out.set('permissions-policy', 'interest-cohort=()');
  if ((isStatic || cdn) && up.ok) out.set('cache-control', 'public, max-age=3600');

  const rawType = (up.headers.get('content-type') || '').toLowerCase();
  const type = fixType(target.pathname, rawType).toLowerCase();
  if (type !== rawType) out.set('content-type', type);
  const res = { status: up.status, statusText: up.statusText, headers: out };
  // Cloudflare's own bot check (a site behind it, fetched from a Worker): say so, with a way out.
  if ((up.headers.get('cf-mitigated') || '').toLowerCase() === 'challenge' && request.headers.get('sec-fetch-dest') !== 'script') {
    return challengePage(target);
  }
  if (up.status === 204 || up.status === 304 || request.method === 'HEAD') return new Response(null, res);
  if (type.includes('text/html')) {
    out.set('link', `</__halo/_v${CLIENT_VER}/client.js>; rel=preload; as=script`);
    out.set('cache-control', cdn && up.ok ? 'public, max-age=3600, stale-while-revalidate=86400' : 'no-store');
    return transformHtml(new Response(up.body, res), target);
  }
  if (type.includes('text/css')) {
    const css = new Response(rewriteCss(await up.text(), target.href), res);
    if (!cookies && request.method === 'GET' && up.ok) {
      css.headers.set('cache-control', 'public, max-age=3600');
      ctx && ctx.waitUntil(caches.default.put(request, css.clone()));
    }
    return css;
  }
  // Everything else (JS, images, video, HLS pieces) streams straight through untouched.
  return new Response(up.body, res);
}

export default {
  async fetch(request, env, ctx) {
    const { pathname } = new URL(request.url);
    if (pathname.startsWith('/p/')) return proxy(request, env, ctx);
    if (pathname.startsWith('/api/music/')) {
      if (request.method !== 'GET') return Response.json({ error: 'GET only' }, { status: 405 });
      if (await limited(request, env, 'LIMITER')) return Response.json({ error: 'Too many requests. Wait a minute.' }, { status: 429 });
      const r = await music.handle(new URL(request.url), env, request.headers.get('x-listener-id'));
      return Response.json(r.body, { status: r.status, headers: { 'cache-control': 'no-store' } });
    }
    if (pathname === '/__halo/unlock') return unlock(request, env);
    // Tiny pings the browser makes; answering them here avoids 404 noise.
    if (pathname === '/__halo/blocked') return Response.json([]);
    if (pathname === '/__halo/adblock') return Response.json({});
    if (pathname.startsWith('/__halo/')) return new Response(null, { status: 204 });
    return env.ASSETS.fetch(request);
  },
};
