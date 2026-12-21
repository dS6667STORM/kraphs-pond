/* Karph's Pond start page: a living pond. A canvas paints the sky, moon, trees, mirrored water,
   ripples, mist and fireflies; SVG paints the lily pads, reeds and frogs that sway and breathe in front. */
(function () {
  'use strict';
  var host = document.getElementById('opScene');
  if (!host) return;
  var root = document.documentElement;
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var KEY = 'halo-pond';
  var cfg = { time: 'night', flies: true, mist: true, motion: !reduce };
  try { var saved = JSON.parse(localStorage.getItem(KEY) || '{}'); for (var k in saved) if (k in cfg) cfg[k] = saved[k]; } catch (e) {}
  var rnd = function (a, b) { return a + Math.random() * (b - a); };

  /* ---------- foreground: frogs, pads, flowers, reeds (SVG) ---------- */
  var frog =
    '<symbol id="op-frog" viewBox="0 0 120 92">' +
      '<ellipse cx="22" cy="76" rx="21" ry="11" fill="url(#op-leg)" transform="rotate(-18 22 76)"/>' +
      '<ellipse cx="98" cy="76" rx="21" ry="11" fill="url(#op-leg)" transform="rotate(18 98 76)"/>' +
      '<ellipse cx="60" cy="58" rx="42" ry="30" fill="url(#op-skin)"/>' +
      '<ellipse cx="60" cy="72" rx="28" ry="15" fill="url(#op-belly)"><animate attributeName="ry" values="15;16.6;15" dur="3.4s" repeatCount="indefinite"/></ellipse>' +
      '<g fill="#2a7a31" opacity=".55"><ellipse cx="38" cy="52" rx="6" ry="3.6"/><ellipse cx="82" cy="50" rx="5.5" ry="3.4"/><ellipse cx="60" cy="40" rx="4.5" ry="2.8"/><ellipse cx="48" cy="62" rx="3.4" ry="2.2"/><ellipse cx="74" cy="63" rx="3.6" ry="2.2"/></g>' +
      '<circle cx="40" cy="30" r="14" fill="url(#op-skin)"/><circle cx="80" cy="30" r="14" fill="url(#op-skin)"/>' +
      '<circle cx="40" cy="29" r="9.8" fill="#e8c24a"/><circle cx="80" cy="29" r="9.8" fill="#e8c24a"/>' +
      '<ellipse cx="41" cy="29.5" rx="6.4" ry="6.6" fill="#0d1c0c"/><ellipse cx="79" cy="29.5" rx="6.4" ry="6.6" fill="#0d1c0c"/>' +
      '<circle cx="43.2" cy="27" r="2" fill="#fff"/><circle cx="81.2" cy="27" r="2" fill="#fff"/><circle cx="38.6" cy="32" r="1" fill="#fff" opacity=".7"/>' +
      '<ellipse cx="40" cy="29" rx="10.4" ry="0" fill="#3d9f3a"><animate attributeName="ry" values="0;0;0;0;10.4;0;0;0;0;0" dur="6.5s" repeatCount="indefinite"/></ellipse>' +
      '<ellipse cx="80" cy="29" rx="10.4" ry="0" fill="#3d9f3a"><animate attributeName="ry" values="0;0;0;0;10.4;0;0;0;0;0" dur="6.5s" repeatCount="indefinite"/></ellipse>' +
      '<path d="M34 52 Q60 65 86 52" fill="none" stroke="#1f5e26" stroke-width="2.6" stroke-linecap="round"/>' +
      '<circle cx="52" cy="44" r="1.4" fill="#1f5e26"/><circle cx="68" cy="44" r="1.4" fill="#1f5e26"/>' +
      '<ellipse cx="46" cy="22" rx="10" ry="3.2" fill="#fff" opacity=".16" transform="rotate(-18 46 22)"/>' +
      '<ellipse cx="34" cy="87" rx="12" ry="5" fill="#2f8a35"/><ellipse cx="86" cy="87" rx="12" ry="5" fill="#2f8a35"/>' +
    '</symbol>';
  var gradients =
    '<radialGradient id="op-skin" cx=".42" cy=".28" r=".85"><stop offset="0" stop-color="#8fe56d"/><stop offset=".55" stop-color="#4fb347"/><stop offset="1" stop-color="#276f31"/></radialGradient>' +
    '<radialGradient id="op-leg" cx=".4" cy=".3" r=".9"><stop offset="0" stop-color="#58bd4d"/><stop offset="1" stop-color="#25682d"/></radialGradient>' +
    '<radialGradient id="op-belly" cx=".5" cy=".3" r=".8"><stop offset="0" stop-color="#f4ffc4"/><stop offset="1" stop-color="#b9dc86"/></radialGradient>' +
    '<radialGradient id="op-padg" cx=".42" cy=".38" r=".75"><stop offset="0" stop-color="#4bb667"/><stop offset=".7" stop-color="#26834a"/><stop offset="1" stop-color="#17583a"/></radialGradient>' +
    '<radialGradient id="op-shadow" cx=".5" cy=".5" r=".5"><stop offset=".55" stop-color="#021114" stop-opacity=".55"/><stop offset="1" stop-color="#021114" stop-opacity="0"/></radialGradient>' +
    '<linearGradient id="op-blade" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#0f4a2b"/><stop offset="1" stop-color="#3a9a56"/></linearGradient>' +
    '<linearGradient id="op-cat" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#4a2a17"/><stop offset=".45" stop-color="#8a5532"/><stop offset="1" stop-color="#3a2012"/></linearGradient>' +
    '<linearGradient id="op-petal" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#ffe0ea"/><stop offset="1" stop-color="#ff8fb5"/></linearGradient>';
  var pad = function (cx, cy, rx, ry, flower, bob) {
    var veins = '';
    for (var i = 0; i < 9; i++) { var a = (i / 9) * Math.PI * 2 + .35; veins += 'M0 0 L' + (Math.cos(a) * rx * .9).toFixed(1) + ' ' + (Math.sin(a) * ry * .9).toFixed(1); }
    return '<g transform="translate(' + cx + ' ' + cy + ')"><g class="op-bob" style="animation-delay:-' + bob + 's">' +
      '<ellipse cy="' + ry * .5 + '" rx="' + rx * 1.12 + '" ry="' + ry * 1.05 + '" fill="url(#op-shadow)"/>' +
      '<ellipse rx="' + rx + '" ry="' + ry + '" fill="url(#op-padg)"/>' +
      '<path d="' + veins + '" stroke="#bff0b8" stroke-opacity=".22" stroke-width="1" fill="none"/>' +
      '<path d="M0 0 L' + rx * 1.03 + ' ' + (-ry * .3) + ' L' + rx * 1.03 + ' ' + ry * .14 + 'Z" fill="#06242b"/>' +
      '<ellipse cx="' + -rx * .25 + '" cy="' + -ry * .38 + '" rx="' + rx * .5 + '" ry="' + ry * .2 + '" fill="#fff" opacity=".14"/>' +
      (flower ? lotus(-rx * .34, -ry * .1) : '') + '</g></g>';
  };
  var lotus = function (x, y) {
    var out = '<g transform="translate(' + x + ' ' + y + ')">';
    [-62, -34, 34, 62, -14, 14].forEach(function (r, i) {
      out += '<ellipse cx="0" cy="-8" rx="4.6" ry="10" fill="url(#op-petal)" opacity="' + (i < 4 ? .85 : 1) + '" transform="rotate(' + r + ' 0 0)"/>';
    });
    return out + '<circle cx="0" cy="-3" r="2.4" fill="#ffd36b"/></g>';
  };
  var blades = function (x, h, lean, delay) {
    var tip = x + lean;
    return '<g class="op-sway" style="animation-delay:-' + delay + 's">' +
      '<path d="M' + (x - 2.4) + ' 0 Q' + (x + lean * .25) + ' ' + (-h * .55) + ' ' + tip + ' ' + (-h) + ' Q' + (x + lean * .3 + 2.6) + ' ' + (-h * .5) + ' ' + (x + 2.4) + ' 0Z" fill="url(#op-blade)"/></g>';
  };
  var cattail = function (x, h, lean, delay) {
    var tip = x + lean;
    return '<g class="op-sway" style="animation-delay:-' + delay + 's">' +
      '<path d="M' + x + ' 0 Q' + (x + lean * .25) + ' ' + (-h * .5) + ' ' + tip + ' ' + (-h) + '" stroke="#1f6b3a" stroke-width="3.2" fill="none" stroke-linecap="round"/>' +
      '<rect x="' + (tip - 4.6) + '" y="' + (-h - 24) + '" width="9.2" height="28" rx="4.6" fill="url(#op-cat)" transform="rotate(' + (lean * .4) + ' ' + tip + ' ' + (-h) + ')"/>' +
      '<path d="M' + tip + ' ' + (-h - 24) + ' l0 -9" stroke="#8a5532" stroke-width="1.6" stroke-linecap="round" transform="rotate(' + (lean * .4) + ' ' + tip + ' ' + (-h) + ')"/></g>';
  };
  var fg = function (side) {
    var g = '', n = side === 'l' ? 9 : 11;
    for (var i = 0; i < n; i++) {
      var x = side === 'l' ? i * 22 + rnd(-6, 6) : 700 - i * 24 + rnd(-6, 6), h = rnd(90, 210), lean = rnd(-26, 26) * (side === 'l' ? 1 : -1) + (side === 'l' ? 10 : -10);
      g += '<path d="M' + (x - 5) + ' 0 Q' + (x + lean * .3) + ' ' + (-h * .55) + ' ' + (x + lean) + ' ' + (-h) + ' Q' + (x + lean * .3 + 6) + ' ' + (-h * .5) + ' ' + (x + 5) + ' 0Z" fill="#020b0c"/>';
    }
    return '<svg class="op-fore op-fore--' + side + '" viewBox="0 0 ' + (side === 'l' ? 220 : 700) + ' 230" aria-hidden="true"><g transform="translate(' + (side === 'l' ? 0 : 0) + ' 236)" class="op-sway" style="animation-duration:9s">' + g + '</g></svg>';
  };
  var dragon =
    '<svg class="op-dragon" viewBox="0 0 120 60" aria-hidden="true">' +
      '<g class="op-wings" fill="#bff1ff" opacity=".5" stroke="#e4fbff" stroke-width=".7">' +
        '<ellipse cx="46" cy="22" rx="22" ry="6.5" transform="rotate(-16 46 22)"/><ellipse cx="46" cy="38" rx="22" ry="6.5" transform="rotate(16 46 38)"/>' +
        '<ellipse cx="68" cy="23" rx="19" ry="5.5" transform="rotate(-8 68 23)"/><ellipse cx="68" cy="37" rx="19" ry="5.5" transform="rotate(8 68 37)"/>' +
      '</g>' +
      '<path d="M104 30 L22 30" stroke="#2fd3b2" stroke-width="4" stroke-linecap="round"/>' +
      '<path d="M96 30 L26 30" stroke="#0e7f73" stroke-width="1.6" stroke-dasharray="3 3"/>' +
      '<circle cx="106" cy="30" r="6" fill="#35e0be"/><circle cx="109" cy="28" r="2.4" fill="#06201f"/>' +
    '</svg>';
  var left =
    '<svg class="op-cluster op-cluster--left" viewBox="0 0 340 230" aria-hidden="true">' +
      '<g transform="translate(0 214)">' + blades(14, 96, 14, 1) + cattail(40, 150, -8, 3) + blades(58, 120, 10, 2) + cattail(70, 190, 6, 5) + blades(86, 100, -12, 4) + blades(96, 120, -10, 0) + cattail(122, 140, 10, 6) + blades(150, 92, 8, 2.5) + '</g>' +
      pad(236, 196, 62, 17, true, 1) + '<use href="#op-frog" x="196" y="140" width="84" height="64"/>' +
    '</svg>';
  var right =
    '<svg class="op-cluster op-cluster--right" viewBox="0 0 700 250" aria-hidden="true">' +
      pad(120, 214, 52, 14, false, 2) + pad(250, 226, 44, 12, true, 3) + pad(430, 206, 112, 28, true, 0) +
      '<use href="#op-frog" x="362" y="104" width="148" height="113"/>' + pad(612, 226, 38, 11, false, 4) +
      '<g transform="translate(668 234)">' + cattail(0, 170, -10, 1) + blades(-26, 130, 8, 3) + cattail(-48, 190, -14, 2) + blades(-70, 100, 10, 4) + blades(-92, 80, -8, 0) + '</g>' +
      '<use href="#op-frog" x="214" y="192" width="30" height="23"/>' +
    '</svg>';
  host.innerHTML =
    '<svg class="op-defs" width="0" height="0" aria-hidden="true"><defs>' + gradients + frog + '</defs></svg>' +
    '<canvas class="op-canvas" id="opCanvas"></canvas>' +
    '<div class="op-dragon-wrap">' + dragon + '</div>' + left + right + fg('l') + fg('r');

  /* ---------- sky, trees, water (canvas) ---------- */
  var cv = document.getElementById('opCanvas'), ctx = cv.getContext('2d');
  var W = 0, H = 0, HZ = 0, DPR = 1;
  var skyC = document.createElement('canvas'), skyX = skyC.getContext('2d');      // sky + moon + trees, mirrored into the water
  var spriteGlow = document.createElement('canvas'), spriteMist = document.createElement('canvas');
  var stars = [], flies = [], ripples = [], clouds = [], mists = [], glints = [], shooters = [], fish = [], bubbles = [], nextShoot = 6, nextFish = 4;
  var mouse = { x: 0, y: 0, sx: 0, sy: 0 };

  var PAL = {
    night: { top: '#030914', mid: '#0a2030', hor: '#1c4a52', water: '#04161c', water2: '#0a3a3c', moon: 1, stars: 1, glow: null, tree: ['#071a1d', '#0b2a27'], haze: 'rgba(120,200,190,.10)', fly: 1, mist: .5 },
    dusk:  { top: '#171a42', mid: '#5a3d6e', hor: '#f08a5a', water: '#120f2a', water2: '#6a3a5a', moon: .5, stars: .35, glow: ['255,150,90', .46], tree: ['#1a1230', '#25173a'], haze: 'rgba(255,170,130,.16)', fly: .8, mist: .6 },
    dawn:  { top: '#16294d', mid: '#4d7694', hor: '#f6c9a4', water: '#0d2433', water2: '#4a7787', moon: .3, stars: .15, glow: ['255,214,170', .52], tree: ['#18323a', '#27484a'], haze: 'rgba(255,240,220,.22)', fly: .35, mist: 1 }
  };
  var P = PAL[cfg.time] || PAL.night;

  function noise1(seed) { return function (x) { var s = Math.sin(x * 12.9898 + seed * 78.233) * 43758.5453; return s - Math.floor(s); }; }
  function ridge(ctx2, w, base, amp, step, seed, fill) {
    var n = noise1(seed), pts = [];
    for (var x = -step; x <= w + step; x += step) {
      var a = n(x / step), b = n(x / step * .37 + 9);
      pts.push([x, base - amp * (.35 + .65 * a) * (.5 + b)]);
    }
    ctx2.beginPath(); ctx2.moveTo(-step, base + 2);
    pts.forEach(function (p, i) {
      if (i % 2) { ctx2.lineTo(p[0] - step * .15, p[1] + amp * .08); ctx2.lineTo(p[0], p[1]); ctx2.lineTo(p[0] + step * .15, p[1] + amp * .08); }
      else ctx2.lineTo(p[0], p[1]);
    });
    ctx2.lineTo(w + step, base + 2); ctx2.closePath(); ctx2.fillStyle = fill; ctx2.fill();
  }
  function conifers(ctx2, w, base, hMin, hMax, seed, fill, gap) {
    var n = noise1(seed);
    for (var x = -10, i = 0; x < w + 10; x += gap * (.6 + n(i) * .8), i++) {
      var h = hMin + (hMax - hMin) * n(i + 3), tw = h * .24;
      ctx2.fillStyle = fill; ctx2.beginPath(); ctx2.moveTo(x, base);
      var levels = 6;
      for (var l = 0; l < levels; l++) {
        var y = base - h * (l / levels), nw = tw * (1 - l / levels * .85);
        ctx2.lineTo(x - nw, y); ctx2.lineTo(x - nw * .55, y - h / levels * .35);
      }
      ctx2.lineTo(x, base - h);
      for (var m = levels - 1; m >= 0; m--) {
        var y2 = base - h * (m / levels), nw2 = tw * (1 - m / levels * .85);
        ctx2.lineTo(x + nw2 * .55, y2 - h / levels * .35); ctx2.lineTo(x + nw2, y2);
      }
      ctx2.closePath(); ctx2.fill();
    }
  }

  function makeSprites() {
    var g = spriteGlow.getContext('2d'); spriteGlow.width = spriteGlow.height = 64;
    var rg = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    rg.addColorStop(0, 'rgba(255,255,210,1)'); rg.addColorStop(.18, 'rgba(225,255,120,.85)'); rg.addColorStop(.5, 'rgba(160,240,90,.22)'); rg.addColorStop(1, 'rgba(160,240,90,0)');
    g.fillStyle = rg; g.fillRect(0, 0, 64, 64);
    var m = spriteMist.getContext('2d'); spriteMist.width = 512; spriteMist.height = 128;
    var mg = m.createRadialGradient(256, 64, 0, 256, 64, 256);
    mg.addColorStop(0, 'rgba(255,255,255,.55)'); mg.addColorStop(.5, 'rgba(255,255,255,.18)'); mg.addColorStop(1, 'rgba(255,255,255,0)');
    m.save(); m.scale(1, .25); m.translate(0, 192); m.fillStyle = mg; m.fillRect(0, -192, 512, 512); m.restore();
  }

  function buildStatic() {
    P = PAL[cfg.time] || PAL.night;
    skyC.width = W; skyC.height = HZ + 4; var x = skyX;
    x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, W, HZ + 4);
    var g = x.createLinearGradient(0, 0, 0, HZ);
    g.addColorStop(0, P.top); g.addColorStop(.62, P.mid); g.addColorStop(1, P.hor);
    x.fillStyle = g; x.fillRect(0, 0, W, HZ + 4);
    if (P.glow) { // low sun glow
      var sg = x.createRadialGradient(W * .22, HZ, 0, W * .22, HZ, W * .55);
      sg.addColorStop(0, 'rgba(' + P.glow[0] + ',' + P.glow[1] + ')'); sg.addColorStop(1, 'rgba(' + P.glow[0] + ',0)');
      x.fillStyle = sg; x.fillRect(0, 0, W, HZ);
    }
    // faint Milky Way band
    if (P.stars > .5) {
      x.save(); x.translate(W * .35, HZ * .3); x.rotate(-.5);
      for (var i = 0; i < 26; i++) {
        var r = rnd(60, 190), bx = rnd(-W * .5, W * .5), by = rnd(-26, 26);
        var mg = x.createRadialGradient(bx, by, 0, bx, by, r);
        mg.addColorStop(0, 'rgba(170,200,230,.05)'); mg.addColorStop(1, 'rgba(170,200,230,0)');
        x.fillStyle = mg; x.fillRect(bx - r, by - r, r * 2, r * 2);
      }
      x.restore();
    }
    // moon with maria and a soft halo
    var mr = Math.max(46, Math.min(W * .055, 78)), mx = W * .84, my = HZ * .27;
    var alpha = P.moon;
    var halo = x.createRadialGradient(mx, my, mr * .8, mx, my, mr * 5);
    halo.addColorStop(0, 'rgba(190,235,225,' + .3 * alpha + ')'); halo.addColorStop(1, 'rgba(190,235,225,0)');
    x.fillStyle = halo; x.fillRect(mx - mr * 5, my - mr * 5, mr * 10, mr * 10);
    x.save(); x.globalAlpha = Math.min(1, .22 + alpha * .78); x.beginPath(); x.arc(mx, my, mr, 0, 7); x.clip();
    var mb = x.createRadialGradient(mx - mr * .3, my - mr * .3, mr * .1, mx, my, mr);
    mb.addColorStop(0, '#fbfffc'); mb.addColorStop(.7, '#dcefe8'); mb.addColorStop(1, '#a9c9c0');
    x.fillStyle = mb; x.fillRect(mx - mr, my - mr, mr * 2, mr * 2);
    [[-.3, -.25, .26], [.25, -.3, .18], [-.38, .22, .2], [.18, .12, .3], [.02, .46, .14], [-.05, -.02, .12]].forEach(function (c) {
      var cg = x.createRadialGradient(mx + c[0] * mr, my + c[1] * mr, 0, mx + c[0] * mr, my + c[1] * mr, c[2] * mr);
      cg.addColorStop(0, 'rgba(110,140,130,.5)'); cg.addColorStop(1, 'rgba(110,140,130,0)');
      x.fillStyle = cg; x.fillRect(mx - mr, my - mr, mr * 2, mr * 2);
    });
    var sh = x.createRadialGradient(mx + mr * .5, my + mr * .4, mr * .4, mx + mr * .5, my + mr * .4, mr * 1.3);
    sh.addColorStop(0, 'rgba(20,40,50,0)'); sh.addColorStop(1, 'rgba(20,40,50,.45)');
    x.fillStyle = sh; x.fillRect(mx - mr, my - mr, mr * 2, mr * 2);
    x.restore();
    P._moon = { x: mx, y: my, r: mr };
    // far hills, then two rows of conifers, then a shoreline bank
    ridge(x, W, HZ + 2, HZ * .17, 46, 3, P.tree[0]);
    var haze = x.createLinearGradient(0, HZ * .72, 0, HZ); haze.addColorStop(0, 'rgba(0,0,0,0)'); haze.addColorStop(1, P.haze);
    x.fillStyle = haze; x.fillRect(0, HZ * .72, W, HZ * .28);
    conifers(x, W, HZ + 2, HZ * .08, HZ * .2, 5, P.tree[0], 22);
    conifers(x, W, HZ + 2, HZ * .05, HZ * .12, 11, P.tree[1], 15);
    x.fillStyle = P.tree[1]; x.fillRect(0, HZ - 1, W, 5);

    stars = [];
    for (var s = 0; s < Math.round(W * HZ / 7000 * P.stars + 20 * P.stars); s++) stars.push({ x: rnd(0, W), y: rnd(0, HZ * .8), r: rnd(.4, 1.5), p: rnd(0, 6.28), sp: rnd(.6, 2.2), a: rnd(.35, 1) });
    clouds = [];
    for (var c = 0; c < 5; c++) clouds.push({ x: rnd(-200, W), y: rnd(HZ * .08, HZ * .5), w: rnd(240, 520), sp: rnd(2, 5), a: rnd(.05, .13) });
    mists = [];
    for (var q = 0; q < 7; q++) mists.push({ x: rnd(-300, W), y: HZ + rnd(-28, 38), w: rnd(420, 820), sp: rnd(4, 12) * (Math.random() < .5 ? 1 : -1), a: rnd(.5, 1) });
    flies = [];
    for (var f = 0; f < 38; f++) {
      var depth = Math.random();
      flies.push({ x: rnd(0, W), y: HZ * .62 + depth * (H - HZ * .62) * .95, ph: rnd(0, 100), sp: rnd(.5, 1.3), blink: rnd(.7, 1.9), off: rnd(0, 6.28), size: .5 + depth * .9 });
    }
    glints = [];
    for (var gI = 0; gI < 70; gI++) glints.push({ y: rnd(0, 1), dx: rnd(-1, 1), ph: rnd(0, 6.28), sp: rnd(.8, 2.4), w: rnd(.2, 1) });
  }

  function resize() {
    var r = host.getBoundingClientRect(); if (!r.width || !r.height) return false;
    DPR = Math.min(window.devicePixelRatio || 1, 1.5);
    W = Math.round(r.width); H = Math.round(r.height); HZ = Math.round(H * .7);
    cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
    host.style.setProperty('--op-hz', HZ + 'px');
    buildStatic();
    return true;
  }

  /* ---------- frame ---------- */
  var T0 = performance.now(), last = 0, nextRipple = 0;
  function draw(now) {
    var t = (now - T0) / 1000, c = ctx;
    c.setTransform(DPR, 0, 0, DPR, 0, 0);
    mouse.sx += (mouse.x - mouse.sx) * .05; mouse.sy += (mouse.y - mouse.sy) * .05;
    var moving = cfg.motion;
    // sky (slight parallax)
    c.drawImage(skyC, mouse.sx * -3, 0, W, HZ + 4, 0, 0, W, HZ + 4);
    // twinkling stars + drifting clouds
    c.fillStyle = '#eafff6';
    stars.forEach(function (s) {
      var a = s.a * P.stars * (.65 + .35 * Math.sin(t * s.sp + s.p)); if (a < .03) return;
      c.globalAlpha = a; c.fillRect(s.x + mouse.sx * -3, s.y, s.r * 1.4, s.r * 1.4);
    });
    c.globalAlpha = 1;
    clouds.forEach(function (cl) {
      var x = ((cl.x + (moving ? t * cl.sp : 0)) % (W + cl.w * 2)) - cl.w;
      var cg = c.createRadialGradient(x, cl.y, 0, x, cl.y, cl.w * .5);
      var tint = cfg.time === 'night' ? '150,185,205' : '255,220,200';
      cg.addColorStop(0, 'rgba(' + tint + ',' + cl.a * (cfg.time === 'night' ? 1 : 2.2) + ')'); cg.addColorStop(1, 'rgba(' + tint + ',0)');
      c.save(); c.translate(x, cl.y); c.scale(1, .22); c.translate(-x, -cl.y); c.fillStyle = cg; c.fillRect(x - cl.w * .5, cl.y - cl.w * .5, cl.w, cl.w); c.restore();
    });
    // water: mirrored sky in rippling strips, then a tint so it reads as dark water
    var wh = H - HZ, step = 2;
    for (var y = 0; y < wh; y += step) {
      var k = y / wh, srcY = Math.max(0, HZ - y * (.9 - k * .25) - 2);
      var amp = (moving ? 1.2 : .4) + k * 4.2;
      var dx = Math.sin(y * .09 + t * 1.3) * amp + Math.sin(y * .031 - t * .8) * amp * .8;
      c.drawImage(skyC, 0, srcY, W, 2, dx - 8, HZ + y, W + 16, step);
    }
    var wg = c.createLinearGradient(0, HZ, 0, H);
    wg.addColorStop(0, 'rgba(' + hex(P.water2) + ',.55)'); wg.addColorStop(.35, 'rgba(' + hex(P.water) + ',.72)'); wg.addColorStop(1, 'rgba(' + hex(P.water) + ',.94)');
    c.fillStyle = wg; c.fillRect(0, HZ, W, wh);
    // moon glitter column
    if (P.moon > .45 && P._moon) {
      c.save(); c.globalCompositeOperation = 'lighter';
      glints.forEach(function (g) {
        var k2 = g.y, y2 = HZ + 4 + k2 * wh * .95, spread = 14 + k2 * 130;
        var a = (.55 - k2 * .35) * Math.max(0, Math.sin(t * g.sp + g.ph)) * P.moon;
        if (a < .02) return;
        c.fillStyle = 'rgba(210,255,240,' + a + ')';
        var gw = (24 + g.w * 70) * (.5 + k2), gx = P._moon.x + g.dx * spread + mouse.sx * -3;
        c.fillRect(gx - gw / 2, y2, gw, 1.2 + k2 * 1.2);
      });
      c.restore();
    }
    // long soft wind streaks on the surface
    c.save(); c.globalCompositeOperation = 'lighter';
    for (var i = 0; i < 14; i++) {
      var yy = HZ + 8 + ((i * 53.7) % (wh - 14)), a2 = .05 + .05 * Math.sin(t * .6 + i * 1.7);
      var xx = ((i * 211 + (moving ? t * (6 + i % 4 * 3) : 0)) % (W + 260)) - 130;
      c.fillStyle = 'rgba(190,240,225,' + a2 + ')'; c.fillRect(xx, yy, 120 + (i % 5) * 40, 1);
    }
    c.restore();
    // ripples
    if (moving && t > nextRipple) { ripples.push({ x: rnd(W * .08, W * .92), y: rnd(HZ + 18, H - 18), r: 2, born: t, life: rnd(3.2, 5.2), max: rnd(60, 150) }); nextRipple = t + rnd(.7, 2.1); }
    ripples = ripples.filter(function (r) { return t - r.born < r.life; });
    ripples.forEach(function (r) {
      var k3 = (t - r.born) / r.life, rr = r.max * (1 - Math.pow(1 - k3, 2)), a3 = (1 - k3) * .5;
      var sq = .16 + (r.y - HZ) / wh * .12;
      for (var ring = 0; ring < 3; ring++) {
        var rr2 = rr - ring * 11; if (rr2 < 2) continue;
        c.strokeStyle = 'rgba(200,255,235,' + a3 * (1 - ring * .3) + ')'; c.lineWidth = 1.2;
        c.beginPath(); c.ellipse(r.x, r.y, rr2, rr2 * sq, 0, 0, 7); c.stroke();
      }
    });
    // shooting stars
    if (moving && P.stars > .5 && t > nextShoot) { shooters.push({ x: rnd(W * .1, W * .7), y: rnd(10, HZ * .35), b: t, vx: rnd(380, 560), vy: rnd(120, 220) }); nextShoot = t + rnd(9, 22); }
    shooters = shooters.filter(function (m) { return t - m.b < .8; });
    shooters.forEach(function (m) {
      var k = (t - m.b) / .8, x = m.x + m.vx * (t - m.b), y = m.y + m.vy * (t - m.b), l = 90;
      var g = c.createLinearGradient(x, y, x - m.vx / 6, y - m.vy / 6);
      g.addColorStop(0, 'rgba(255,255,255,' + (1 - k) + ')'); g.addColorStop(1, 'rgba(255,255,255,0)');
      c.strokeStyle = g; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x, y); c.lineTo(x - m.vx / 6, y - m.vy / 6); c.stroke();
    });
    // fish leap: arc, splash droplets, ripple rings where it lands
    if (moving && t > nextFish) { fish.push({ x: rnd(W * .15, W * .85), y: rnd(HZ + 40, H - 80), b: t, dir: Math.random() < .5 ? -1 : 1 }); nextFish = t + rnd(8, 18); }
    fish = fish.filter(function (f) { return t - f.b < 1.4; });
    fish.forEach(function (f) {
      var u = (t - f.b) / .7;
      if (u <= 1) {
        var fx = f.x + f.dir * u * 46, fy = f.y - Math.sin(u * Math.PI) * 54, ang = Math.atan2(-Math.cos(u * Math.PI) * 54 * Math.PI / .7 * .0, 1) + f.dir * (u - .5) * 1.6;
        c.save(); c.translate(fx, fy); c.rotate(ang + (f.dir < 0 ? Math.PI : 0) * 0); c.scale(f.dir, 1);
        c.fillStyle = 'rgba(190,215,205,.9)'; c.beginPath(); c.ellipse(0, 0, 15, 4.6, 0, 0, 7); c.fill();
        c.fillStyle = 'rgba(120,160,150,.9)'; c.beginPath(); c.moveTo(-13, 0); c.lineTo(-23, -6); c.lineTo(-23, 6); c.closePath(); c.fill();
        c.fillStyle = '#06141a'; c.beginPath(); c.arc(9, -1, 1, 0, 7); c.fill(); c.restore();
        if (u < .12 || u > .88) { c.fillStyle = 'rgba(220,255,245,.7)'; for (var d = 0; d < 6; d++) { var dd = (u < .5 ? u : 1 - u) * 8 + .1; c.fillRect(f.x + (u < .5 ? 0 : f.dir * 46) + (d - 3) * 5, f.y - dd * 14 * (d % 2 + 1) * .5, 1.6, 1.6); } }
      }
      if ((u > .95 && u < .97) || (u > 0 && u < .02)) ripples.push({ x: u < .5 ? f.x : f.x + f.dir * 46, y: f.y, r: 2, born: t, life: 2.6, max: 70 });
    });
    // rising bubbles
    if (moving && Math.random() < .03) bubbles.push({ x: rnd(W * .1, W * .9), y: rnd(H - 90, H - 10), b: t, s: rnd(1.2, 2.6) });
    bubbles = bubbles.filter(function (b) { return t - b.b < 2.4; });
    c.strokeStyle = 'rgba(210,255,240,.35)'; c.lineWidth = .8;
    bubbles.forEach(function (b) { var k = (t - b.b) / 2.4; c.globalAlpha = 1 - k; c.beginPath(); c.arc(b.x + Math.sin(k * 9) * 3, b.y - k * 38, b.s, 0, 7); c.stroke(); });
    c.globalAlpha = 1;
    // mist
    if (cfg.mist) {
      c.globalCompositeOperation = 'lighter';
      mists.forEach(function (m) {
        var x = ((m.x + (moving ? t * m.sp : 0)) % (W + m.w * 2) + (W + m.w * 2)) % (W + m.w * 2) - m.w;
        c.globalAlpha = m.a * P.mist * .55 * (cfg.time === 'dawn' ? 1.5 : 1) + mouse.sy * 0;
        c.drawImage(spriteMist, x + mouse.sx * -9, m.y - 40, m.w, m.w * .25);
      });
      c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    }
    // fireflies
    if (cfg.flies && P.fly > .2) {
      c.globalCompositeOperation = 'lighter';
      flies.forEach(function (f, idx) {
        if (idx > flies.length * P.fly) return;
        var tt = moving ? t * f.sp : f.off;
        var x = f.x + Math.sin(tt * .7 + f.ph) * 38 + Math.sin(tt * 1.9 + f.ph * 2) * 10 + mouse.sx * -14 * f.size;
        var y = f.y + Math.cos(tt * .5 + f.ph * 1.3) * 26 + Math.sin(tt * 1.3 + f.ph) * 8;
        var b = Math.pow(Math.max(0, Math.sin((moving ? t : f.off) * f.blink + f.ph)), 2.4);
        if (b < .03) return;
        var s = 26 * f.size; c.globalAlpha = Math.min(1, b);
        c.drawImage(spriteGlow, x - s / 2, y - s / 2, s, s);
        if (y < H - 6) { c.globalAlpha = Math.min(1, b) * .35 * (y > HZ ? 1 : 0); c.drawImage(spriteGlow, x - s / 2, y + (y - HZ) * .22 + 4, s, s * .6); }
      });
      c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    }
    // vignette
    var vg = c.createRadialGradient(W / 2, H * .55, Math.min(W, H) * .35, W / 2, H * .55, Math.max(W, H) * .8);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,6,10,.42)');
    c.fillStyle = vg; c.fillRect(0, 0, W, H);
  }
  function hex(h) { var n = parseInt(h.slice(1), 16); return (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255); }

  var running = false, raf = 0;
  function visible() { return root.classList.contains('on-ntp') && !document.hidden && host.offsetWidth > 0 && host.offsetParent !== null; }
  function frame(now) {
    raf = 0; if (!running) return;
    if (now - last >= 30) { last = now; draw(now); }
    raf = requestAnimationFrame(frame);
  }
  function sync() {
    var want = visible();
    if (want && !W) { makeSprites(); resize(); }
    if (want && cfg.motion) { if (!running) { running = true; raf = requestAnimationFrame(frame); } }
    else { running = false; if (raf) cancelAnimationFrame(raf); raf = 0; if (want && W) draw(performance.now()); }
    host.classList.toggle('op-still', !cfg.motion);
    host.dataset.time = cfg.time;
  }
  new MutationObserver(sync).observe(root, { attributes: true, attributeFilter: ['class'] });
  document.addEventListener('visibilitychange', sync);
  addEventListener('resize', function () { if (W && resize()) sync(); });
  addEventListener('pointermove', function (e) { mouse.x = (e.clientX / innerWidth - .5) * 2; mouse.y = (e.clientY / innerHeight - .5) * 2; }, { passive: true });

  /* ---------- settings (Appearance > The Pond) ---------- */
  function save() { try { localStorage.setItem(KEY, JSON.stringify(cfg)); } catch (e) {} }
  function apply(rebuild) { if (rebuild && W) buildStatic(); sync(); }
  var el = function (id) { return document.getElementById(id); };
  function bind() {
    var t = el('popTime'), f = el('popFlies'), m = el('popMist'), mo = el('popMotion');
    if (!t) return;
    var btns = document.querySelectorAll('#popTimes button');
    var mark = function () { btns.forEach(function (b) { b.setAttribute('aria-checked', String(b.dataset.time === cfg.time)); }); };
    btns.forEach(function (b) { b.addEventListener('click', function () { cfg.time = b.dataset.time; t.value = cfg.time; save(); apply(true); mark(); }); });
    mark();
    t.value = cfg.time; f.checked = cfg.flies; m.checked = cfg.mist; mo.checked = cfg.motion;
    t.addEventListener('change', function () { cfg.time = t.value; save(); apply(true); });
    f.addEventListener('change', function () { cfg.flies = f.checked; save(); apply(); });
    m.addEventListener('change', function () { cfg.mist = m.checked; save(); apply(); });
    mo.addEventListener('change', function () { cfg.motion = mo.checked; save(); apply(); });
  }
  bind();
  window.KarphPond = { get: function () { return Object.assign({}, cfg); }, set: function (o) { Object.assign(cfg, o); save(); apply(true); }, redraw: sync };
  sync();
  setTimeout(sync, 400);
})();
