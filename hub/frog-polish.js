/* Karph's Pond: frog polish. Click ripples, a bubble trail behind the cursor, and a frog that sits on the
   title and hops (with a ribbit bubble) when clicked. Everything is skipped for reduced motion. */
(() => {
  'use strict';
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (reduce) return;

  // ---- click ripples (anywhere) ----
  window.addEventListener('pointerdown', e => {
    if (e.button > 0) return;
    for (const cls of ['', 'two']) {
      const r = document.createElement('span');
      r.className = 'pond-ripple ' + cls;
      r.style.left = e.clientX + 'px'; r.style.top = e.clientY + 'px';
      document.body.appendChild(r);
      r.addEventListener('animationend', () => r.remove(), { once: true });
    }
  }, { passive: true });

  // ---- bubble trail (mouse only, capped) ----
  if (fine) {
    let lx = -99, ly = -99, live = 0;
    window.addEventListener('pointermove', e => {
      if (e.pointerType && e.pointerType !== 'mouse') return;
      if (Math.hypot(e.clientX - lx, e.clientY - ly) < 34 || live > 10) return;
      lx = e.clientX; ly = e.clientY;
      const b = document.createElement('span'), s = 5 + Math.random() * 7;
      b.className = 'pond-bub';
      b.style.cssText = `left:${lx + (Math.random() * 14 - 7)}px;top:${ly + 8}px;width:${s}px;height:${s}px;--dx:${(Math.random() * 24 - 12).toFixed(1)}px`;
      document.body.appendChild(b); live++;
      b.addEventListener('animationend', () => { b.remove(); live--; }, { once: true });
    }, { passive: true });
  }

  // ---- title mascot ----
  const h1 = document.querySelector('.hero h1');
  if (h1 && !h1.querySelector('.pond-mascot')) {
    const frogs = window.__karphFrogImages || ['/hub/media/2f457e83e4.png'];
    const img = document.createElement('img');
    img.className = 'pond-mascot'; img.alt = ''; img.draggable = false; img.decoding = 'async';
    img.src = frogs[0];
    const bubble = document.createElement('span');
    bubble.className = 'pond-bubble'; bubble.setAttribute('aria-hidden', 'true');
    const words = ['ribbit!', 'croak~', 'hop hop!', 'ribbit ribbit', 'pond time!'];
    let timer = 0, n = 0;
    img.addEventListener('click', e => {
      e.stopPropagation();
      img.classList.remove('hop'); void img.offsetWidth; img.classList.add('hop');
      bubble.textContent = words[n++ % words.length];
      bubble.classList.add('show');
      clearTimeout(timer); timer = setTimeout(() => bubble.classList.remove('show'), 1300);
    });
    img.addEventListener('animationend', () => img.classList.remove('hop'));
    h1.append(bubble, img);
  }
})();
