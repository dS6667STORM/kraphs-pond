/* Cinema on Cloudflare (free plan). Player frames and TMDB posters load DIRECTLY by default:
   video traffic through a free Worker would hit its daily request limit within minutes and
   Cloudflare's terms discourage proxying video. If a network blocks the player sites, open
   Cinema once with ?proxy=1 to send only the player's page through /p/ (and ?proxy=0 to undo). */
(function () {
  var KEY = 'pondCinemaProxy';
  try {
    var q = /[?&]proxy=([01])/.exec(location.search);
    if (q) localStorage.setItem(KEY, q[1]);
  } catch (e) {}
  function on() { try { return localStorage.getItem(KEY) === '1'; } catch (e) { return false; } }
  function enginePath(raw) {
    try {
      var u = new URL(raw, location.href);
      if ((u.protocol !== 'http:' && u.protocol !== 'https:') || u.origin === location.origin) return '';
      return '/p/' + u.protocol.slice(0, -1) + '/' + u.host + u.pathname + u.search + u.hash;
    } catch (e) { return ''; }
  }
  window.pondProxyUrl = function (u) { return on() ? (enginePath(u) || u) : u; };
  window.pondCinemaProxyOn = on;
  if (!on()) return;
  function frame(f) {
    var s = f.getAttribute('src');
    if (!s || f.dataset.pondProxied === s) return;
    var out = enginePath(s);
    if (out) { f.dataset.pondProxied = out; f.setAttribute('src', out); }
  }
  function scan(r) { (r || document).querySelectorAll('iframe').forEach(frame); }
  new MutationObserver(function (list) {
    list.forEach(function (m) {
      if (m.target.tagName === 'IFRAME') frame(m.target);
      m.addedNodes && m.addedNodes.forEach(function (n) { if (n.nodeType === 1) (n.tagName === 'IFRAME' ? frame(n) : scan(n)); });
    });
  }).observe(document.documentElement, { subtree: true, childList: true, attributes: true, attributeFilter: ['src'] });
  document.addEventListener('DOMContentLoaded', function () { scan(); });
})();
