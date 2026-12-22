/* halo-loader 1.0.0 */
/* Kraphs Pond loader: games and web browsing inside the Pond, loaded through Halo Engine. */
(() => {
  'use strict';
  const VERSION = '1.0.0'; // change together with the first line
  if (window.KrapsLoader && !window.KrapsLoader.stub) return; // never set up twice
  const SLOW_MS = 8000, TIMEOUT_MS = 45000;
  // No allow-top-navigation: a game can't replace the Pond with another page.
  const SANDBOX = 'allow-scripts allow-same-origin allow-forms allow-pointer-lock allow-popups ' +
    'allow-popups-to-escape-sandbox allow-modals allow-downloads allow-orientation-lock allow-presentation';
  const ALLOW = 'fullscreen; autoplay; gamepad; clipboard-read; clipboard-write; accelerometer; gyroscope; ' +
    'magnetometer; screen-wake-lock; picture-in-picture; web-share; midi; xr-spatial-tracking';

  // Two-hostname mode: the engine is another origin, reached only by postMessage.
  const ENGINE = document.querySelector('meta[name="engine-origin"]')?.content || '';
  const SITES = document.querySelector('meta[name="site-isolation"]')?.content === '1';
  // The engine itself, or one of its per-site hosts.
  function fromEngine(origin) {
    if (origin === ENGINE) return true;
    const i = origin.indexOf('//s-');
    return SITES && i > 0 && /^[0-9a-f]{32}\./.test(origin.slice(i + 4)) && origin.slice(0, i + 2) + origin.slice(i + 37) === ENGINE;
  }
  // An escaped popup could navigate the Pond, so it is not allowed across origins.
  const sandbox = ENGINE ? SANDBOX.replace('allow-popups-to-escape-sandbox ', '') : SANDBOX;
  function onEngine(src) {
    const u = new URL(src, location.href);
    if (!ENGINE || u.origin !== location.origin || !u.pathname.startsWith('/p/')) return src;
    u.searchParams.set('__halo_html', '1');
    if (SITES) u.searchParams.set('__halo_site', '1');
    return ENGINE + u.pathname + u.search + u.hash;
  }

  const css = document.createElement('style');
  css.textContent = `
#kl{position:fixed;inset:0;z-index:2147483000;display:flex;flex-direction:column;background:#05090a;color:#e8f5ec;font:500 14px/1.4 Inter,system-ui,sans-serif}
#kl[hidden],#kl [hidden]{display:none!important}
#kl .bar{display:flex;align-items:center;gap:8px;padding:8px;padding-top:max(8px,env(safe-area-inset-top));border-bottom:1px solid rgba(125,255,168,.18)}
#kl .name{flex:1;min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
#kl button{font:inherit;color:inherit;background:rgba(125,255,168,.08);border:1px solid rgba(125,255,168,.25);border-radius:10px;padding:7px 11px;cursor:pointer}
#kl button:focus-visible{outline:2px solid #7dffa8}
#kl .stage{position:relative;flex:1;min-height:0}
#kl .mark{position:absolute;right:16px;bottom:13px;z-index:1;pointer-events:none;color:rgba(235,255,249,.055);font:800 22px/1 Inter,system-ui,sans-serif;letter-spacing:.18em}
#kl iframe{position:absolute;inset:0;width:100%;height:100%;border:0}
#kl .cover{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:24px;text-align:center;background:radial-gradient(circle at 50% 40%,#10281a,#05090a 70%)}
#kl .spin{width:46px;height:46px;border-radius:50%;border:4px solid rgba(125,255,168,.18);border-top-color:#7dffa8;animation:kl-spin .8s linear infinite}
#kl .row{display:flex;gap:8px;flex-wrap:wrap;justify-content:center}
@keyframes kl-spin{to{transform:rotate(360deg)}}
@media(prefers-reduced-motion:reduce){#kl .spin{animation-duration:3s}}`;
  document.head.append(css);

  const root = document.createElement('div');
  root.id = 'kl'; root.hidden = true;
  root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true');
  root.innerHTML = `<div class="bar"><button data-do="close">Back</button><span class="name"></span>
<button data-do="reload">Reload</button><button data-do="stop">Stop</button><button data-do="full">Fullscreen</button></div>
<div class="stage"><div class="mark" aria-hidden="true">KARPH</div><div class="cover" role="status"><div class="spin"></div><div class="msg"></div>
<div class="row"><button data-do="reload">Try again</button><button data-do="show">Show game</button></div></div></div>`;
  document.body.append(root);
  const $ = (s) => root.querySelector(s);
  const stage = $('.stage'), cover = $('.cover'), spin = $('.spin'), msg = $('.msg');
  const retry = $('.row [data-do="reload"]'), show = $('.row [data-do="show"]');

  let frame = null, job = null, run = 0, timers = [], opener = null;

  function clear() { timers.forEach(clearTimeout); timers = []; }
  function drop() { clear(); if (frame) frame.remove(); frame = null; }
  function status(text, { busy = false, canRetry = false, canShow = false } = {}) {
    cover.hidden = false; msg.textContent = text;
    spin.hidden = !busy; retry.hidden = !canRetry; show.hidden = !canShow;
  }

  // A game's HTML that arrived labelled as plain text shows as source code.
  function isSourceText(f) {
    try {
      const doc = f.contentDocument;
      return doc.contentType === 'text/plain' && /^\s*(<!--[\s\S]*?-->\s*)*<(!doctype html|html)/i.test(doc.body.textContent.slice(0, 2000));
    } catch { return false; }
  }

  // Why the loaded page is a failure, or '' when it is fine.
  function failure(f) {
    try {
      const doc = f.contentDocument, nav = f.contentWindow.performance.getEntriesByType('navigation')[0];
      const marker = doc.querySelector('meta[name="pond-error"]');
      if (marker) return doc.title || 'The game could not be opened.';
      if (nav && nav.responseStatus >= 400) return 'The game site answered with error ' + nav.responseStatus + '.';
      if (doc.contentType === 'text/plain' && /too many|not allowed|sign in/i.test(doc.body.textContent.slice(0, 200)))
        return doc.body.textContent.slice(0, 200).trim();
    } catch { /* the page left this origin; show what it has */ }
    return '';
  }

  async function load() {
    const id = ++run;
    drop();
    status('Loading ' + job.title + '…', { busy: true });
    timers.push(setTimeout(() => { if (id === run) msg.textContent = 'Still loading. Big games take a while.'; }, SLOW_MS));
    timers.push(setTimeout(() => {
      if (id !== run) return;
      clear(); // keep the frame: a very large game may still finish
      status(job.title + ' is taking too long.', { canRetry: true, canShow: !!frame });
    }, TIMEOUT_MS));
    try {
      const src = await job.resolve();
      if (id !== run) return;
      const f = document.createElement('iframe');
      f.title = job.title;
      f.setAttribute('sandbox', sandbox);
      f.setAttribute('allow', ALLOW);
      f.allowFullscreen = true;
      f.addEventListener('load', () => {
        if (id !== run) return;
        clear();
        if (!f.dataset.asHtml && isSourceText(f)) {
          f.dataset.asHtml = '1';
          const url = new URL(src, location.href);
          url.searchParams.set('__halo_html', '1');
          f.src = url.href;
          return;
        }
        const why = failure(f);
        if (why) { drop(); status(why, { canRetry: true }); return; }
        cover.hidden = true;
        f.focus();
      });
      f.src = onEngine(src);
      frame = f;
      stage.prepend(f);
      // Some games keep fetching for a long time and are playable before "load" fires.
      timers.push(setTimeout(() => {
        if (id !== run) return;
        status('Still loading. You can look at the game now.', { busy: true, canShow: true });
      }, SLOW_MS * 2));
    } catch (error) {
      if (id !== run) return;
      drop();
      console.error('Kraphs loader:', error);
      status(error.message || 'The game could not be started.', { canRetry: true });
    }
  }

  function hide() {
    if (root.hidden) return;
    run++; drop(); job = null; root.hidden = true;
    document.documentElement.style.overflow = '';
    if (opener && opener.isConnected) opener.focus();
  }
  function close() {
    if (history.state && history.state.klGame) history.back(); // popstate does the hiding
    else hide();
  }
  addEventListener('popstate', hide);

  root.addEventListener('click', (e) => {
    const what = e.target.closest('button')?.dataset.do;
    if (what === 'close') close();
    else if (what === 'reload') load();
    else if (what === 'stop') { run++; drop(); status('Stopped.', { canRetry: true }); }
    else if (what === 'show') { clear(); cover.hidden = true; }
    else if (what === 'full') {
      if (document.fullscreenElement) document.exitFullscreen();
      else stage.requestFullscreen?.().catch(() => {});
    }
  });

  window.KrapsLoader = {
    version: VERSION,
    // resolve() returns (or promises) the same-origin address to show.
    open(title, resolve) {
      job = { title, resolve };
      if (root.hidden) {
        opener = document.activeElement;
        root.hidden = false;
        document.documentElement.style.overflow = 'hidden';
        history.pushState({ klGame: true }, '');
      }
      $('.name').textContent = title;
      load();
    },
    close,
  };

  // ---- Whole-site browsing: the Halo browser starts with the Pond and takes every web link ----
  const halo = document.querySelector('#haloFrame');
  const label = document.querySelector('#page-browser .browser-bar span');
  const ready = () => { try { return halo.contentWindow.__haloOpenTab; } catch { return null; } };
  const waiting = [];
  let showBrowser = null, haloTimer = 0;
  const idleText = label.textContent;

  // Start-up: each attempt has a time limit; failures retry by themselves a few times.
  const ENGINE_TIMEOUT = TIMEOUT_MS, GRACE_MS = 3000, BACKOFF = [1000, 3000, 8000];
  let engineReady = false, attempts = 0, retryTimer = 0, graceTimer = 0, poll = 0;
  const clearEngine = () => { clearTimeout(haloTimer); clearTimeout(retryTimer); clearTimeout(graceTimer); clearInterval(poll); };

  // After start-up: restart an engine frame that stopped answering. Three misses in a row, so a
  // busy page is left alone, because a restart closes the open tabs.
  const BEAT_MS = 10000, MISSES = 3;
  let beat = 0, missed = 0, ponged = false;
  const ping = () => halo.contentWindow.postMessage({ type: 'pond:ping' }, ENGINE);
  function watch() {
    clearInterval(beat); missed = 0; ponged = false;
    if (ENGINE) ping();
    beat = setInterval(() => {
      if (document.hidden || navigator.onLine === false) return;
      if (ENGINE) {
        // An engine that has never answered a ping (an older copy) is not judged by it.
        if (ponged) missed++;
        ping();
      } else missed = ready() ? 0 : missed + 1;
      if (missed < MISSES) return;
      clearInterval(beat);
      engineReady = false;
      halo.removeAttribute('src');
      restart();
    }, BEAT_MS);
  }

  function succeed(open) {
    clearEngine();
    engineReady = true; attempts = 0;
    label.textContent = idleText;
    watch();
    waiting.splice(0).forEach(open);
  }
  function fail() {
    clearEngine();
    engineReady = false;
    halo.removeAttribute('src');
    if (attempts > BACKOFF.length) {
      label.textContent = "Couldn't start the engine. Check your connection, then open a site to try again.";
      return;
    }
    label.textContent = `Reconnecting to the engine (try ${attempts + 1} of ${BACKOFF.length + 1})…`;
    retryTimer = setTimeout(start, BACKOFF[attempts - 1]);
  }
  function start() {
    if (engineReady || halo.getAttribute('src')) return;
    clearEngine();
    attempts++;
    label.textContent = 'Starting the engine…';
    haloTimer = setTimeout(fail, ENGINE_TIMEOUT);
    if (ENGINE) halo.setAttribute('sandbox', sandbox);
    halo.src = ENGINE + '/halo';
    // Same origin: ready as soon as the engine's script is, however long its other files take.
    if (!ENGINE) poll = setInterval(() => { const open = ready(); if (open) succeed(open); }, 200);
  }
  // A fresh set of attempts: the person asked for a site, or the network came back.
  function restart() {
    if (engineReady || halo.getAttribute('src')) return;
    attempts = 0;
    start();
  }
  addEventListener('online', () => { if (showBrowser) restart(); });
  halo.addEventListener('load', () => {
    if (!halo.getAttribute('src') || (!ENGINE && engineReady)) return;
    if (ENGINE) { // across origins only 'pond:ready' counts; an error page never sends it
      if (!engineReady) graceTimer = setTimeout(fail, GRACE_MS);
      return;
    }
    if (engineReady) return;
    const open = ready();
    if (open) succeed(open); else fail();
  });

  // Proxied pages share the engine's origin, so nothing here is trusted beyond these two
  // messages, from exactly the frame expected.
  const send = (url) => halo.contentWindow.postMessage({ type: 'pond:open', url }, ENGINE);
  addEventListener('message', (e) => {
    if (!ENGINE || !fromEngine(e.origin) || !e.data) return;
    if (e.data.type === 'pond:ready' && e.origin === ENGINE && e.source === halo.contentWindow) {
      succeed(send);
    } else if (e.data.type === 'pond:pong' && e.origin === ENGINE && e.source === halo.contentWindow) {
      ponged = true; missed = 0;
    } else if (e.data.type === 'pond:error' && frame && e.source === frame.contentWindow && typeof e.data.title === 'string') {
      run++; drop();
      status(e.data.title.slice(0, 120) || 'The game could not be opened.', { canRetry: true });
    }
  });

  Object.assign(window.KrapsLoader, {
    start: restart,
    browse(url) {
      const open = ENGINE ? engineReady && send : ready();
      if (open) return open(url); // a new tab in the running browser; nothing reloads
      if (!waiting.includes(url)) waiting.push(url);
      restart();
    },
    init(show) {
      showBrowser = show;
      if (!/^https?:$/.test(location.protocol)) return;
      setTimeout(start, 800); // don't wait for 'load': slow game artwork can hold it back
    },
  });

  // Links to other sites open in the Pond's browser instead of a new tab.
  document.addEventListener('click', (e) => {
    const a = e.target.closest?.('a[href]');
    if (!a || !showBrowser || e.defaultPrevented || a.hasAttribute('download')) return;
    if (!/^https?:$/.test(a.protocol) || a.origin === location.origin) return;
    e.preventDefault();
    showBrowser(a.href);
  });
})();
