/* Silent auto loader: fetches hub/loader.js from every configured source at once, runs the first
   copy whose version and SHA-256 match what this page was served with, then hands it any calls
   the page made in the meantime. Adds nothing to the screen. */
(() => {
  'use strict';
  if (window.__haloBootstrap) return;
  // Loaded from <head>, before the page reroutes fetch through the engine: sources must be
  // reached directly, since the engine is what they are needed to start.
  const nativeFetch = window.fetch.bind(window);
  const parsed = new Promise((done) => {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', done, { once: true });
    else done();
  });
  const meta = (name) => document.querySelector(`meta[name="${name}"]`)?.content || '';
  const VERSION = meta('halo-loader-version'), HASH = meta('halo-loader-sha256');
  const TIMEOUT_MS = 10000, BACKOFF = [1000, 3000, 8000], MAX_BYTES = 256 * 1024;
  // This deployment first; other locations only if the server was configured with them.
  const primary = new URL('/hub/loader.js?v=' + HASH.slice(0, 12), location.href).href;
  const extra = meta('halo-loader-sources').split(' ').filter((s) => {
    try { const u = new URL(s); return u.protocol === 'https:' && !u.username && !u.password; } catch { return false; }
  });
  const sources = [...new Set([primary, ...extra])];
  const info = window.__haloBootstrap = { state: 'loading', source: '', version: VERSION, errors: [] };

  // ---- Calls made before the loader arrives ----
  let init = null, game = null, wantStart = false;
  const links = [];
  const stub = {
    stub: true,
    init(show) { init = show; },
    open(title, resolve) { game = [title, resolve]; again(); },
    browse(url) { if (!links.includes(url)) links.push(url); again(); },
    start() { wantStart = true; again(); },
    close() { game = null; },
  };
  window.KrapsLoader = stub;

  // SHA-256. crypto.subtle only exists on HTTPS and localhost, so plain-HTTP hosts use the fallback.
  async function sha256(bytes) {
    if (crypto.subtle) return hex(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)));
    const K = [], H = [], frac = (x) => ((x - Math.floor(x)) * 4294967296) | 0;
    for (let n = 2; K.length < 64; n++) {
      let prime = true;
      for (let d = 2; d * d <= n; d++) if (n % d === 0) { prime = false; break; }
      if (!prime) continue;
      if (H.length < 8) H.push(frac(Math.sqrt(n)));
      K.push(frac(Math.cbrt(n)));
    }
    const size = ((bytes.length + 72) >> 6) << 6, data = new Uint8Array(size), view = new DataView(data.buffer);
    data.set(bytes); data[bytes.length] = 128; view.setUint32(size - 4, bytes.length * 8);
    const w = new Int32Array(64), rot = (x, n) => (x >>> n) | (x << (32 - n));
    for (let off = 0; off < size; off += 64) {
      for (let i = 0; i < 64; i++) {
        w[i] = i < 16 ? view.getInt32(off + i * 4) : (w[i - 16] + w[i - 7] +
          (rot(w[i - 15], 7) ^ rot(w[i - 15], 18) ^ (w[i - 15] >>> 3)) +
          (rot(w[i - 2], 17) ^ rot(w[i - 2], 19) ^ (w[i - 2] >>> 10))) | 0;
      }
      let [a, b, c, d, e, f, g, h] = H;
      for (let i = 0; i < 64; i++) {
        const t1 = (h + (rot(e, 6) ^ rot(e, 11) ^ rot(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + w[i]) | 0;
        const t2 = ((rot(a, 2) ^ rot(a, 13) ^ rot(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) | 0;
        h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
      }
      [a, b, c, d, e, f, g, h].forEach((x, i) => { H[i] = (H[i] + x) | 0; });
    }
    const out = new Uint8Array(32), o = new DataView(out.buffer);
    H.forEach((x, i) => o.setInt32(i * 4, x));
    return hex(out);
  }
  const hex = (a) => Array.from(a, (b) => b.toString(16).padStart(2, '0')).join('');

  // One source: resolves with its code, or throws with the reason it was rejected.
  async function get(url, signal) {
    const res = await nativeFetch(url, { signal, redirect: 'error', referrerPolicy: 'no-referrer',
      credentials: new URL(url).origin === location.origin ? 'same-origin' : 'omit' });
    if (res.status !== 200) throw new Error('status ' + res.status);
    if (!/^(application|text)\/(x-)?javascript\b/i.test(res.headers.get('content-type') || '')) throw new Error('not JavaScript');
    const bytes = new Uint8Array(await res.arrayBuffer());
    if (!bytes.length || bytes.length > MAX_BYTES) throw new Error('bad size');
    const code = new TextDecoder().decode(bytes);
    if (!code.startsWith(`/* halo-loader ${VERSION} */`)) throw new Error('version mismatch');
    if (await sha256(bytes) !== HASH) throw new Error('integrity mismatch');
    return { url, code };
  }

  async function race() {
    const aborts = sources.map(() => new AbortController());
    const timer = setTimeout(() => aborts.forEach((a) => a.abort()), TIMEOUT_MS);
    try {
      return await Promise.any(sources.map((url, i) => get(url, aborts[i].signal).catch((error) => {
        if (info.state === 'loading') info.errors = info.errors.slice(-19).concat(`${url}: ${error.message}`);
        throw error;
      })));
    } finally { clearTimeout(timer); aborts.forEach((a) => a.abort()); }
  }

  function run({ url, code }) {
    const script = document.createElement('script');
    script.textContent = code; // the verified bytes themselves, never a second download
    document.head.append(script);
    const loader = window.KrapsLoader;
    if (loader === stub || loader.version !== VERSION || !['init', 'open', 'browse', 'start'].every((k) => typeof loader[k] === 'function')) {
      // Every accepted copy is byte-identical, so running another one would not help.
      window.KrapsLoader = stub;
      info.state = 'broken';
      console.error('Halo bootstrap: the loader did not initialize.');
      return;
    }
    info.state = 'ready'; info.source = url;
    try { sessionStorage.setItem('halo-loader-source', url); } catch {}
    if (init) loader.init(init);
    if (wantStart) loader.start();
    links.splice(0).forEach((link) => loader.browse(link));
    if (game) loader.open(...game);
  }

  let attempt = 0, busy = false, timer = 0;
  async function load() {
    clearTimeout(timer);
    if (busy || info.state === 'ready' || info.state === 'broken') return;
    busy = true; info.state = 'loading';
    try {
      const winner = await race();
      await parsed; // the loader needs the page's elements
      run(winner);
    } catch {
      if (attempt < BACKOFF.length) timer = setTimeout(load, BACKOFF[attempt++]);
      else { info.state = 'failed'; console.error('Halo bootstrap: no valid loader source.', info.errors); }
    } finally { busy = false; }
  }
  // A fresh set of attempts, once the last set has given up.
  function again() { if (info.state === 'failed') { attempt = 0; load(); } }
  addEventListener('online', () => { if (info.state !== 'ready') { attempt = 0; load(); } });

  if (!/^https?:$/.test(location.protocol)) return;
  if (!VERSION || !/^[0-9a-f]{64}$/.test(HASH)) {
    info.state = 'broken';
    console.error('Halo bootstrap: this page was served without the loader version and hash.');
    return;
  }
  load();
})();
