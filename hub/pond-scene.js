// Karph's Pond: the moving background. A picture or video, with ripples and fireflies on top.
(() => {
  'use strict';
  const cv = document.createElement('canvas'), c = cv.getContext('2d');
  cv.id = 'pond-scene'; cv.setAttribute('aria-hidden', 'true');
  document.body.prepend(cv);
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const rnd = (a, b) => a + Math.random() * (b - a);
  // id: [name, accent colour, is video]
  const WALLS = {"original":["Original Pond","#8fe07a",1],"leaves":["Green leaves","#88d3a0",1],"serpent":["Snake skeleton","#adadad",1],"eye":["The eye","#adadad",1],"fisher":["Misty fisher","#adadad",1],"crown":["Golden crown","#ef6e6c",0],"brothers":["Brothers","#d289a4",1],"racer":["F-1 Formula","#adadad",1],"clash":["Gojo vs Sukuna","#adadad",1],"skullhunt":["Hunt Showdown","#adadad",1],"blossom":["Blossom night","#81a8da",1],"cherry":["Cherry canal","#a7d289",1],"valley":["Block valley","#cbd289",1],"monkey":["Monkey","#adadad",1],"skello":["Skello","#adadad",1],"snowfox":["Snow fox","#89a6d2",1],"supra":["Supra drift","#d2ae89",0],"redhood":["Yuji","#ef6c7e",1],"sukunafire":["Sukuna fire","#dda27e",1],"cozyfox":["Cozy fox","#e49576",1],"rainycity":["Rainy city","#89d2c5",1],"gojo":["Gojo","#cc7ae0",1],"blackhole":["Black hole","#a989d2",1],"yuta":["Yuta","#d29e89",1],"lines":["Desktop lines","#ba89d2",1]};
  Object.assign(WALLS, { aurora: ['Aurora', '#4fe3b5', 0], sunset: ['Sunset', '#ff8a6b', 0], space: ['Deep space', '#8f8cff', 0], ocean: ['Ocean glow', '#4be1ff', 0], rose: ['Rose nebula', '#ff74ad', 0], ember: ['Ember peaks', '#ff9a4a', 0], forest: ['Emerald forest', '#6dff8f', 0], crimson: ['Crimson moon', '#ff5a6e', 0], candy: ['Cotton candy', '#ff9ee0', 0], gold: ['Golden dusk', '#ffcc33', 0], arctic: ['Arctic', '#9fdcff', 0] });
  window.pondWalls = WALLS;
  let theme = 'original', video = null;
  try { theme = localStorage.getItem('pond-theme') || theme; } catch {}
  if (!Object.hasOwn(WALLS, theme)) theme = 'original';
  function tint() {
    const a = WALLS[theme][1], r = document.documentElement.style;
    // Tint the whole interface to match the wallpaper.
    const rgb = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
    const mix = (k, o = 1) => `rgba(${rgb.map((v) => Math.round(v * k)).join(',')},${o})`;
    for (const [key, val] of [['--bg', mix(.08)], ['--panel', mix(.16, .86)], ['--panel-2', mix(.22, .76)], ['--line', mix(1, .26)], ['--accent-soft', mix(1, .16)]]) r.setProperty(key, val);
    for (const [key, k] of [['--c-main', .2], ['--c-side', .15], ['--c-deep', .1], ['--c-well', .06], ['--c-hi', .32], ['--c-input', .27]]) r.setProperty(key, mix(k));
    r.setProperty('--v3-glass', mix(.13, .8));
    r.setProperty('--accent', a); r.setProperty('--accent-soft', a + '26');
    try { localStorage.setItem('pond-accent', a); } catch {}
  }
  // The still picture shows at once; video wallpapers play on top of it.
  function wallpaper() {
    tint();
    const pic = `/hub/media/themes/${theme}.jpg`;
    cv.style.background = `url(${pic}) center/cover`;
    video?.remove(); video = null;
    if (!WALLS[theme][2] || still) return;
    video = Object.assign(document.createElement('video'), { muted: true, loop: true, autoplay: true, playsInline: true, poster: pic, src: `/hub/media/themes/${theme}.mp4` });
    video.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;object-fit:cover;z-index:0;pointer-events:none;filter:brightness(.9) saturate(1.15)';
    video.setAttribute('aria-hidden', 'true'); cv.before(video); video.play().catch(() => {});
    cv.style.background = '';
  }
  window.pondTheme = { get: () => theme, set: (t) => { if (!Object.hasOwn(WALLS, t)) return; theme = t; try { localStorage.setItem('pond-theme', t); } catch {} wallpaper(); } };
  let W = 0, H = 0, flies = [], rings = [], last = 0;

  function setup() {
    const d = Math.min(devicePixelRatio || 1, 1.5);
    W = innerWidth; H = innerHeight; cv.width = W * d; cv.height = H * d; c.setTransform(d, 0, 0, d, 0, 0);
    flies = Array.from({ length: 45 }, () => ({ x: Math.random() * W, y: Math.random() * H, p: Math.random() * 6.3, s: .5 + Math.random() * 1.1 }));
  }
  const oval = (x, y, rx, ry, fill) => { c.fillStyle = fill; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 7); c.fill(); };
  const ring = (x, y, max) => rings.push({ x, y, max, k: 0 });

  function draw(t, dt) {
    c.clearRect(0, 0, W, H);
    rings = rings.filter((r) => (r.k += dt / 2.2) < 1);
    c.lineWidth = 1.5;
    for (const r of rings) for (const s of [1, .65]) { c.strokeStyle = `rgba(190,255,230,${(1 - r.k) * .45})`; c.beginPath(); c.ellipse(r.x, r.y, r.max * r.k * s, r.max * r.k * s * .45, 0, 0, 7); c.stroke(); }
    for (const f of flies) {
      const x = f.x + Math.sin(t * .5 + f.p) * 34, y = f.y + Math.cos(t * .4 + f.p * 2) * 26, a = .35 + .65 * Math.max(0, Math.sin(t * 1.6 + f.p * 3));
      oval(x, y, f.s * 5, f.s * 5, `rgba(230,255,140,${a * .14})`); oval(x, y, f.s * 1.5, f.s * 1.5, `rgba(245,255,180,${a})`);
    }
  }
  function loop(now) {
    requestAnimationFrame(loop);
    const dt = (now - last) / 1000;
    if (dt < 1 / 31 || document.querySelector('#page-browser.active')) return;
    last = now; draw(now / 1000, Math.min(dt, .1));
  }
  setup(); wallpaper();
  addEventListener('resize', () => { setup(); if (still) draw(0, 0); });
  addEventListener('pointerdown', (e) => ring(e.clientX, e.clientY, 90), { passive: true });
  if (still) draw(0, 0); else requestAnimationFrame(loop);
})();
