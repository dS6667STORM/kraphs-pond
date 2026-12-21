/* Kraphs Pond Cinema: sends external player frames through Kraphs Pond (/p/), the same
   path the rest of the Pond uses, so no separate proxy or Wisp server is needed. */
(function () {
  function enginePath(raw) {
    try {
      var u = new URL(raw, location.href);
      if (u.protocol !== 'http:' && u.protocol !== 'https:') return '';
      if (u.origin === location.origin) return '';
      return '/p/' + u.protocol.slice(0, -1) + '/' + u.host + u.pathname + u.search + u.hash;
    } catch (e) { return ''; }
  }
  function proxied(frame) {
    var src = frame.getAttribute('src');
    if (!src || frame.dataset.pondProxied === src) return;
    var out = enginePath(src);
    if (!out) return;
    frame.dataset.pondProxied = out;
    frame.setAttribute('src', out);
  }
  // Posters and backdrops from TMDB also go through the engine, so they load on filtered networks.
  function proxiedImg(img) {
    var src = img.getAttribute('src');
    if (!src || img.dataset.pondProxied === src || src.indexOf('https://image.tmdb.org/') !== 0) return;
    var out = enginePath(src);
    if (!out) return;
    img.dataset.pondProxied = out;
    img.setAttribute('src', out);
  }
  function scan(root) {
    (root || document).querySelectorAll('iframe').forEach(proxied);
    (root || document).querySelectorAll('img[src^="https://image.tmdb.org/"]').forEach(proxiedImg);
  }
  window.pondProxyUrl = function (u) { return enginePath(u) || u; };
  new MutationObserver(function (list) {
    list.forEach(function (m) {
      if (m.type === 'attributes' && m.target.tagName === 'IFRAME') proxied(m.target);
      if (m.type === 'attributes' && m.target.tagName === 'IMG') proxiedImg(m.target);
      if (m.addedNodes) m.addedNodes.forEach(function (n) {
        if (n.nodeType === 1) {
          if (n.tagName === 'IFRAME') proxied(n);
          else if (n.tagName === 'IMG') proxiedImg(n);
          else scan(n);
        }
      });
    });
  }).observe(document.documentElement, { subtree: true, childList: true, attributes: true, attributeFilter: ['src'] });
  document.addEventListener('DOMContentLoaded', function () { scan(); });
})();
