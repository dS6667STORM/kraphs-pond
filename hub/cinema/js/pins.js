/* Kraphs Pond Cinema pins: pin any title with the pushpin on its card; pinned titles collect in a shelf on the home page. */
(function () {
  var KEY = 'pond_cinema_pins';
  function load() { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { return []; } }
  function save(a) { try { localStorage.setItem(KEY, JSON.stringify(a)); } catch (e) {} }
  var pins = load();
  function idOf(it) { return String(it.tmdbId || it.id || it.title); }
  function isPinned(it) { return pins.some(function (p) { return idOf(p.item) === idOf(it); }); }
  var PIN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 17v5M9 3h6l-1 6 3 3v2H7v-2l3-3z"/></svg>';

  function decorate(card, item, type) {
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'pin-btn' + (isPinned(item) ? ' on' : '');
    b.title = isPinned(item) ? 'Unpin' : 'Pin to home'; b.setAttribute('aria-label', b.title); b.innerHTML = PIN;
    b.addEventListener('click', function (e) { e.stopPropagation(); e.preventDefault(); toggle(item, type); });
    card.appendChild(b);
  }
  function toggle(item, type) {
    var id = idOf(item), i = pins.findIndex(function (p) { return idOf(p.item) === id; });
    if (i > -1) pins.splice(i, 1); else pins.unshift({ item: item, type: type });
    save(pins); refresh();
  }
  function refresh() {
    document.querySelectorAll('.card').forEach(function (c) {
      var b = c.querySelector('.pin-btn'), it = c._pondItem;
      if (!b || !it) return;
      var on = isPinned(it); b.classList.toggle('on', on); b.title = on ? 'Unpin' : 'Pin to home';
    });
    shelf();
  }
  function shelf() {
    var host = document.querySelector('.content-wrapper'), sec = document.getElementById('pondPins');
    if (!host) return;
    if (!pins.length) { if (sec) sec.remove(); return; }
    if (!sec) {
      sec = document.createElement('section'); sec.id = 'pondPins';
      sec.innerHTML = '<h3 class="section-title">Pinned to the Pad</h3><div class="slider-container"><div class="slider" id="pondPinsSlider"></div></div>';
      host.insertBefore(sec, host.firstChild);
    }
    var sl = sec.querySelector('#pondPinsSlider'); sl.innerHTML = '';
    pins.forEach(function (p) { sl.appendChild(window.createCard(p.item, p.type)); });
  }

  function init() {
    if (typeof window.createCard !== 'function') return;
    var orig = window.createCard;
    window.createCard = function (item, type) {
      var c = orig.apply(this, arguments);
      try { c._pondItem = item; decorate(c, item, c.dataset.type || type); } catch (e) {}
      return c;
    };
    shelf();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
