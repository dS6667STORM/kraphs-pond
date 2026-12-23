// Karph's Pond: the moving background. Drawn here, so nothing is downloaded.
(() => {
  'use strict';
  const cv = document.createElement('canvas'), c = cv.getContext('2d');
  cv.id = 'pond-scene'; cv.setAttribute('aria-hidden', 'true');
  document.body.prepend(cv);
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const SKY = { frogs: ['#061a22', '#0a3a34', '#06241c'], sunset: ['#2b1846', '#8a3f5c', '#1c1426'], night: ['#03050d', '#0d1838', '#050914'] };
  const PICS = {w0:'themes/w0.webp',w1:'themes/w1.webp',w2:'themes/w2.webp',w3:'themes/w3.webp',w4:'themes/w4.webp',w5:'themes/w5.webp',w6:'themes/w6.webp',w7:'themes/w7.webp',w8:'themes/w8.webp',w9:'themes/w9.webp',w10:'themes/w10.webp',w11:'themes/w11.webp',w12:'themes/w12.webp',w13:'themes/w13.webp',w14:'themes/w14.webp',w15:'themes/w15.webp',w16:'themes/w16.webp',w17:'themes/w17.webp',w18:'themes/w18.webp', forest: 'themes/forest.jpg', lake: 'themes/lake.jpg', original: 'pond-bg.jpg', pikachu: 'themes/pikachu.jpg', charizard: 'themes/charizard.jpg', spider: 'themes/spider.jpg', dunes: 'themes/dunes.jpg', redsun: 'themes/redsun.jpg', chrome: 'themes/chrome.jpg', santa: 'themes/santa.jpg', koi: 'themes/koi.jpg', eyeflame: 'themes/eyeflame.jpg', hunter: 'themes/hunter.jpg', comet: 'themes/comet.jpg', instinct: 'themes/instinct.jpg', island: 'themes/island.jpg', neongoku: 'themes/neongoku.jpg', bleach: 'themes/bleach.jpg', rooftop: 'themes/rooftop.jpg', flame: 'themes/flame.jpg', sukuna: 'themes/sukuna.jpg', kaneki: 'themes/kaneki.jpg', tanjiro: 'themes/tanjiro.jpg', levi: 'themes/levi.jpg', wall: 'themes/wall.jpg', titan: 'themes/titan.jpg', scouts: 'themes/scouts.jpg', fireflies: 'themes/fireflies.jpg', lilysunset: 'themes/lilysunset.jpg', moonpond: 'themes/moonpond.jpg', rainforest: 'themes/rainforest.jpg' };
  let theme = 'forest', video = null;
  try { theme = localStorage.getItem('pond-theme') || theme; } catch {}
  if (theme === 'pond') theme = 'frogs';
  if (!SKY[theme] && !PICS[theme]) theme = 'forest';
  // A picture sits behind the canvas, darkened so text stays readable. The original Pond also has its video.
  const ACCENT = {"w0": "#ad88d2", "w1": "#775bff", "w2": "#80a1da", "w3": "#73c0e7", "w4": "#888ed2", "w5": "#f3ca66", "w6": "#fd5d8e", "w7": "#d2af88", "w8": "#5b5bff", "w9": "#8888d2", "w10": "#6d98ed", "w11": "#d29a88", "w12": "#e3d877", "w13": "#d2be88", "w14": "#e0937a", "w15": "#889ed2", "w16": "#eb6f71", "w17": "#88a5d2", "w18": "#88d2b3", "rooftop": "#78c1e2", "tanjiro": "#88bcd2", "kaneki": "#88a2d2", "fireflies": "#7ccede", "flame": "#e39b76", "redsun": "#e28378", "bleach": "#70b4ea", "lake": "#88bbd2", "forest": "#b5d288", "eyeflame": "#5ebffb", "moonpond": "#8092da", "dunes": "#5ba0ff", "lilysunset": "#e29778", "titan": "#88c7d2", "santa": "#ff5b5c", "levi": "#d2b388", "rainforest": "#85d5c6", "chrome": "#adadad", "scouts": "#d2b888", "island": "#688cf2", "hunter": "#88add2", "neongoku": "#d288d2", "sukuna": "#f06a6e", "charizard": "#d98481", "koi": "#d2bf88", "pikachu": "#fba95f", "comet": "#d49686", "instinct": "#7888e2", "wall": "#d288b2", "spider": "#da8088"};
  function tint() {
    const a = ACCENT[theme] || '#8fe07a', r = document.documentElement.style;
    // Tint the whole interface to match the wallpaper.
    const rgb = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
    const mix = (k, o = 1) => `rgba(${rgb.map((v) => Math.round(v * k)).join(',')},${o})`;
    for (const [key, val] of [['--bg', mix(.08)], ['--panel', mix(.16, .86)], ['--panel-2', mix(.22, .76)], ['--line', mix(1, .26)], ['--accent-soft', mix(1, .16)]]) r.setProperty(key, val);
    r.setProperty('--accent', a); r.setProperty('--accent-soft', a + '26');
    try { localStorage.setItem('pond-accent', a); } catch {}
  }
  function wallpaper() {
    tint();
    cv.style.background = PICS[theme] ? `url(/hub/media/${PICS[theme]}) center/contain no-repeat,linear-gradient(#0009,#0009),url(/hub/media/${PICS[theme]}) center/cover` : '';
    video?.remove(); video = null;
    if (theme !== 'original' || still) return;
    video = Object.assign(document.createElement('video'), { muted: true, loop: true, autoplay: true, playsInline: true, src: '/hub/media/ea400f8ae0.mp4' });
    video.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;object-fit:cover;z-index:0;pointer-events:none;filter:brightness(.65)';
    video.setAttribute('aria-hidden', 'true'); cv.before(video); video.play().catch(() => {});
    cv.style.background = '';
  }
  window.pondTheme = { get: () => theme, set: (t) => { theme = t; try { localStorage.setItem('pond-theme', t); } catch {} setup(); wallpaper(); if (still) draw(0, 0); } };
  let W = 0, H = 0, pads = [], frogs = [], fish = [], flies = [], rings = [], last = 0;

  function setup() {
    const d = Math.min(devicePixelRatio || 1, 1.5);
    W = innerWidth; H = innerHeight; cv.width = W * d; cv.height = H * d; c.setTransform(d, 0, 0, d, 0, 0);
    // Pads sit around the edges, so the middle of the page stays readable.
    pads = [[.09, .24], [.2, .72], [.06, .9], [.36, .9], [.64, .86], [.83, .7], [.93, .3], [.78, .14], [.94, .93]]
      .map(([x, y], i) => ({ x: x * W, y: y * H, r: Math.max(34, Math.min(W, H) * rnd(.065, .095)), a: rnd(0, 6.3), p: rnd(0, 6.3), flower: i % 3 === 1 }));
    frogs = [0, 3, 5, 7].map((i) => ({ at: i, from: i, t: 1, wait: rnd(1, 6) }));
    fish = Array.from({ length: 7 }, (_, i) => ({ x: rnd(0, W), y: rnd(H * .1, H), v: rnd(18, 42) * (i % 2 ? 1 : -1), s: rnd(.7, 1.3), o: i % 3 === 0 }));
    flies = Array.from({ length: 45 }, () => ({ x: rnd(0, W), y: rnd(0, H), p: rnd(0, 6.3), s: rnd(.5, 1.6) }));
  }
  const oval = (x, y, rx, ry, fill, a = 0) => { c.fillStyle = fill; c.beginPath(); c.ellipse(x, y, rx, ry, a, 0, 7); c.fill(); };
  const ring = (x, y, max) => rings.push({ x, y, max, k: 0 });
  const spot = (i, t) => { const p = pads[i]; return { x: p.x + Math.sin(t * .4 + p.p) * 8, y: p.y + Math.cos(t * .55 + p.p) * 6, r: p.r }; };

  function frog(x, y, s, t, air) {
    c.save(); c.translate(x, y); c.scale(s, s * (air ? 1.12 : 1 + Math.sin(t * 3 + x) * .025));
    const legs = air ? 26 : 10;
    oval(-24, legs, 9, air ? 20 : 11, '#4faa5c', .7); oval(24, legs, 9, air ? 20 : 11, '#4faa5c', -.7);
    oval(0, 0, 30, 24, '#72d17c'); oval(0, 9, 19, 12, '#e6f8c4');
    for (const e of [-15, 15]) {
      oval(e, -20, 12, 12, '#72d17c');
      if (Math.sin(t * .9 + x * .05 + y) > .985) { c.fillStyle = '#14301f'; c.fillRect(e - 6, -21, 12, 2); }
      else { oval(e, -21, 7.5, 7.5, '#fff'); oval(e + 1, -20, 4, 4, '#14211a'); oval(e + 2.5, -22, 1.4, 1.4, '#fff'); }
    }
    oval(-20, -3, 4.5, 3, '#ff9fae'); oval(20, -3, 4.5, 3, '#ff9fae');
    c.strokeStyle = '#24653a'; c.lineWidth = 2.2; c.lineCap = 'round'; c.beginPath(); c.arc(0, -7, 8, .5, 2.64); c.stroke();
    c.restore();
  }

  function draw(t, dt) {
    if (PICS[theme]) c.clearRect(0, 0, W, H);
    else {
      const g = c.createLinearGradient(0, 0, 0, H);
      SKY[theme].forEach((col, i) => g.addColorStop(i / 2, col));
      c.fillStyle = g; c.fillRect(0, 0, W, H);
      // moonlight
      const m = c.createRadialGradient(W * .75, H * .1, 0, W * .75, H * .1, H * .7);
      m.addColorStop(0, 'rgba(190,255,220,.22)'); m.addColorStop(1, 'rgba(190,255,220,0)');
      c.fillStyle = m; c.fillRect(0, 0, W, H);
    }
    if (!PICS[theme]) {
    c.strokeStyle = 'rgba(160,255,215,.07)'; c.lineWidth = 2;
    for (let i = 1; i < 14; i++) {
      c.beginPath();
      for (let x = 0; x <= W + 30; x += 30) c.lineTo(x, i * H / 14 + Math.sin(x * .012 + t * (i % 2 ? .8 : -.6) + i) * 9);
      c.stroke();
    }
    for (const f of fish) {
      f.x += f.v * dt; if (f.x > W + 60) f.x = -60; if (f.x < -60) f.x = W + 60;
      const d = Math.sign(f.v), y = f.y + Math.sin(t + f.s * 9) * 14, fill = f.o ? 'rgba(255,155,80,.45)' : 'rgba(2,20,18,.45)';
      oval(f.x, y, 22 * f.s, 8 * f.s, fill);
      c.beginPath(); c.moveTo(f.x - d * 18 * f.s, y); c.lineTo(f.x - d * 36 * f.s, y - 9 * f.s + Math.sin(t * 7 + f.s * 5) * 5); c.lineTo(f.x - d * 36 * f.s, y + 9 * f.s + Math.sin(t * 7 + f.s * 5) * 5); c.fill();
    }
    }
    if (!PICS[theme]) {
    pads.forEach((p, i) => {
      const s = spot(i, t), a = p.a + Math.sin(t * .2 + p.p) * .2;
      oval(s.x + 6, s.y + 10, s.r, s.r * .55, 'rgba(0,12,10,.4)');
      c.save(); c.translate(s.x, s.y); c.scale(1, .55); c.rotate(a);
      c.fillStyle = '#2f8a52'; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, s.r, .35, 6.05); c.fill();
      c.strokeStyle = 'rgba(190,255,190,.25)'; c.lineWidth = 2;
      for (let v = 1; v < 6; v++) { c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(v) * s.r * .85, Math.sin(v) * s.r * .85); c.stroke(); }
      c.restore();
      if (p.flower) for (let k = 0; k < 7; k++) oval(s.x + s.r * .5 + Math.cos(k * .9) * 9, s.y - s.r * .15 + Math.sin(k * .9) * 5, 8, 4, '#ff9ec4', k * .9);
      if (p.flower) oval(s.x + s.r * .5, s.y - s.r * .15, 5, 4, '#ffe27a');
    });
    for (const f of frogs) {
      if (f.t >= 1 && (f.wait -= dt) <= 0) {
        const free = pads.map((_, i) => i).filter((i) => !frogs.some((o) => o.at === i));
        const a = pads[f.at]; free.sort((x, y) => Math.hypot(pads[x].x - a.x, pads[x].y - a.y) - Math.hypot(pads[y].x - a.x, pads[y].y - a.y));
        f.from = f.at; f.at = free[Math.floor(rnd(0, Math.min(3, free.length)))]; f.t = 0; ring(a.x, a.y, a.r * 1.8);
      }
      const a = spot(f.from, t), b = spot(f.at, t);
      if (f.t < 1) { f.t = Math.min(1, f.t + dt / .9); if (f.t === 1) { f.wait = rnd(2, 8); ring(b.x, b.y, b.r * 2); } }
      const k = f.t, air = k < 1;
      frog(a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k - (air ? Math.sin(k * Math.PI) * 140 : 0) - 16, b.r / 62, t, air);
    }
    }
    if (!PICS[theme] && Math.random() < dt * 1.2) ring(rnd(0, W), rnd(H * .2, H), rnd(30, 80));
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
