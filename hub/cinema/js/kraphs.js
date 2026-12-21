/* Kraphs Pond Cinema UI layer: splash, desktop tab bar, scroll effects. Safe to remove. */
(function () {
  var d = document;
  // 1. Splash (once per session)
  try {
    if (!sessionStorage.getItem('kraphsSplash')) {
      var s = d.createElement('div');
      s.id = 'kraphsSplash';
      s.innerHTML = '<div class="kraphs-splash-logo"><span>KRAPHS POND</span><i></i></div>';
      d.body.appendChild(s);
      setTimeout(function () { s.classList.add('out'); }, 1500);
      setTimeout(function () { s.remove(); }, 2200);
      sessionStorage.setItem('kraphsSplash', '1');
    }
  } catch (e) {}

  // 2. Desktop tab bar mirrors the existing section links
  function buildTabs() {
    var menu = d.getElementById('navDropdownMenu'), left = d.querySelector('.nav-left');
    if (!menu || !left || d.getElementById('kraphsTabs')) return;
    var tabs = d.createElement('nav');
    tabs.id = 'kraphsTabs';
    tabs.setAttribute('aria-label', 'Sections');
    var main = ['home', 'tvshows', 'movies', 'anime', 'trending', 'mylist'];
    var more = [];
    menu.querySelectorAll('a[data-section]').forEach(function (a) {
      var b = d.createElement('a');
      b.href = '#';
      b.textContent = a.textContent.trim();
      b.dataset.target = a.dataset.section;
      b.addEventListener('click', function (e) { e.preventDefault(); a.click(); });
      (main.indexOf(a.dataset.section) > -1 ? tabs : null) && tabs.appendChild(b);
    });
    left.insertBefore(tabs, left.querySelector('.nav-dropdown'));
    var sync = function () {
      var act = menu.querySelector('.nav-link.active');
      tabs.querySelectorAll('a').forEach(function (b) {
        b.classList.toggle('on', !!act && act.dataset.section === b.dataset.target);
      });
    };
    new MutationObserver(sync).observe(menu, { subtree: true, attributes: true, attributeFilter: ['class'] });
    sync();
    var lbl = d.getElementById('navDropdownLabel');
    if (lbl) lbl.textContent = 'More';
  }
  buildTabs();

  // 3. Navbar solid on scroll, hero parallax
  var nav = d.querySelector('.navbar'), hero = d.getElementById('heroSection'), ticking = false;
  function onScroll() {
    if (ticking) return; ticking = true;
    requestAnimationFrame(function () {
      var y = window.scrollY || 0;
      if (nav) nav.classList.toggle('scrolled', y > 24);
      if (hero && y < 900) hero.style.backgroundPositionY = 'calc(20% + ' + Math.round(y * 0.18) + 'px)';
      ticking = false;
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
})();
