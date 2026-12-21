/* Speed: lazy-load and async-decode every image, even ones a script adds later. */
(function () {
  function fix(i) { if (!i.loading) i.loading = 'lazy'; if (!i.decoding) i.decoding = 'async'; }
  document.querySelectorAll('img').forEach(fix);
  new MutationObserver(function (l) {
    l.forEach(function (m) { m.addedNodes.forEach(function (n) {
      if (n.nodeType !== 1) return;
      if (n.tagName === 'IMG') fix(n); else if (n.querySelectorAll) n.querySelectorAll('img').forEach(fix);
    }); });
  }).observe(document.documentElement, { childList: true, subtree: true });
})();
