// Karph's Pond: "max" layer. Small, dependency-free niceties.
(function () {
  var root = document.documentElement;
  // Fade images in when they load.
  function mark(i) { if (i.complete && i.naturalWidth) i.classList.add('pm-loaded'); else i.addEventListener('load', function () { i.classList.add('pm-loaded'); }, { once: true }); }
  document.querySelectorAll('img').forEach(mark);
  new MutationObserver(function (l) { l.forEach(function (m) { m.addedNodes.forEach(function (n) {
    if (n.nodeType !== 1) return; if (n.tagName === 'IMG') mark(n); else if (n.querySelectorAll) n.querySelectorAll('img').forEach(mark);
  }); }); }).observe(root, { childList: true, subtree: true });

  // Pause all animation while the tab is hidden (saves battery and CPU).
  document.addEventListener('visibilitychange', function () { root.classList.toggle('pm-hidden', document.hidden); });

  // "/" jumps to search, Esc leaves it.
  document.addEventListener('keydown', function (e) {
    var t = e.target, typing = t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable);
    if (e.key === '/' && !typing && !e.ctrlKey && !e.metaKey && !e.altKey) {
      var s = document.querySelector('.page.active .search-input') || document.querySelector('.search-input');
      if (s) { e.preventDefault(); s.focus(); s.select && s.select(); }
    } else if (e.key === 'Escape' && typing && t.classList.contains('search-input')) t.blur();
  });

  // Back to top.
  var b = document.createElement('button');
  b.id = 'pm-top'; b.type = 'button'; b.setAttribute('aria-label', 'Back to top'); b.textContent = '\u2191';
  b.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: 'smooth' }); });
  document.body.appendChild(b);
  var tick = false;
  window.addEventListener('scroll', function () {
    if (tick) return; tick = true;
    requestAnimationFrame(function () { b.classList.toggle('show', window.scrollY > 600); tick = false; });
  }, { passive: true });
})();
