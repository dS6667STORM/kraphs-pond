// Profile cards with animated effects. window.pondProfile(name) views one; no name edits your own.
(() => {
  const FX = { none: ['None'], dragon: ['Dragon', '🐉', '#ff7a2f'], splash: ['Splash', '●', '#5fd4ff'], fireflies: ['Fireflies', '•', '#ffe27a'], petals: ['Petals', '✿', '#ffb3d1'],
    embers: ['Embers', '▲', '#ff8a3d'], hearts: ['Hearts', '♥', '#ff6fae'], storm: ['Storm', 'ϟ', '#b9a8ff'], frogs: ['Frog rain', '🐸', '#8fe07a'], stars: ['Stars', '✦', '#fff3b0'] };
  const HEAD = { 'x-pond-chat': '1', 'content-type': 'application/json' };
  const el = (tag, cls = '', text = '') => Object.assign(document.createElement(tag), { className: cls, textContent: text });
  // Canvas effects: a background glow, a signature moment (wave, bolt, shooting star) and particles.
  const STILL = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Shadow dragon: smoke rolls in, a huge head lunges down the card, a wing wipes it away. Then a rest.
  const DRAGON_EVERY = 9, DRAGON_FOR = 5.5;
  function dragon(g, w, h, t) {
    const T = t % DRAGON_EVERY;
    if (T > DRAGON_FOR) return;
    const ease = (v) => { v = Math.min(1, Math.max(0, v)); return v * v * (3 - 2 * v); };
    const fade = ease(T / .9) * ease((DRAGON_FOR - T) / .8), S = Math.min(w, h * .62);
    g.shadowBlur = 0;
    for (let i = 0; i < 14; i++) { // smoke
      const x = w * ((i * .618) % 1) + Math.sin(t * .7 + i) * 22, y = h * (.28 + ((i * .37) % 1) * .6) - T * 9, r = S * (.22 + (i % 4) * .07);
      const m = g.createRadialGradient(x, y, 0, x, y, r); m.addColorStop(0, 'rgba(120,135,165,.20)'); m.addColorStop(1, 'transparent');
      g.globalAlpha = fade; g.fillStyle = m; g.fillRect(x - r, y - r, r * 2, r * 2);
    }
    const shape = (d, fill) => { g.fillStyle = fill; g.fill(new Path2D(d)); };
    const lunge = ease((T - .5) / 3.2);
    const unfurl = ease((T - .3) / 2), beat = Math.sin(t * 2.2) * .07;
    for (const side of [-1, 1]) {
      g.save(); g.translate(w * .5, h * .34); g.scale(side * w / 310, w / 310); g.rotate(.55 - unfurl * .75 + beat);
      g.globalAlpha = fade * .75 * unfurl;
      const skin = g.createLinearGradient(0, -90, 150, 110); skin.addColorStop(0, '#0a0e18'); skin.addColorStop(1, '#3a4766');
      g.shadowColor = '#7f98d0'; g.shadowBlur = 14;
      shape('M0 0L62-92 184-128Q150-84 170-30Q134-48 122 6Q96-18 72 40Q52 8 22 62Q18 26 0 0Z', skin);
      g.shadowBlur = 0; g.strokeStyle = '#94a6cc88'; g.lineWidth = 2.5;
      g.stroke(new Path2D('M0 0L62-92 184-128M62-92L170-30M62-92L122 6M62-92L72 40M62-92L22 62'));
      g.restore();
    }
    g.save(); // neck and head, drawn in a 200 x 300 box with the snout pointing down
    g.translate(w * (.74 - lunge * .2), h * (-.3 + lunge * .42));
    g.rotate(.2 - lunge * .08 + Math.sin(t * 1.6) * .025);
    g.scale(S / 245, S / 245); g.translate(-100, -60); g.globalAlpha = fade * .92;
    g.shadowColor = '#8fa6d8'; g.shadowBlur = 16;
    const hide = g.createLinearGradient(40, 0, 170, 290); hide.addColorStop(0, '#05070d'); hide.addColorStop(.6, '#141a28'); hide.addColorStop(1, '#343f58');
    shape('M70-160C150-90 176-10 154 62L186 52 160 92 190 100 156 122C160 150 142 170 134 196L122 262 108 292 98 270 90 292 76 258 62 196C52 170 34 158 40 122L8 108 40 94 14 60 48 66C30 0 26-80 10-160Z', hide);
    g.shadowBlur = 0;
    g.save(); g.clip(new Path2D('M70-160C150-90 176-10 154 62L156 122C160 150 142 170 134 196L122 262 108 292 90 292 76 258 62 196C52 170 34 158 40 122L48 66C30 0 26-80 10-160Z'));
    g.strokeStyle = '#7e90ba3d'; g.lineWidth = 1.3;
    for (let row = 0; row < 26; row++) for (let col = 0; col < 12; col++) { g.beginPath(); g.arc(col * 18 + (row % 2) * 9, row * 13 - 130, 9, .25, 2.9); g.stroke(); }
    g.restore();
    shape('M56 96C20 60 6 14 12-34C28 8 52 40 82 70Z', '#1b2233'); // horns
    shape('M142 94C176 58 196 8 186-44C172 4 148 40 116 70Z', '#1b2233');
    shape('M60 118C40 98 22 92 4 94C24 104 38 122 54 140Z', '#10151f');
    shape('M140 118C160 98 178 92 196 94C176 104 162 122 146 140Z', '#10151f');
    g.strokeStyle = '#8b9abb66'; g.lineWidth = 2; g.lineCap = 'round';
    g.stroke(new Path2D('M100 62V176M62 118Q80 128 92 152M138 118Q120 128 108 152M78 196L90 250M122 196L110 250M70 30Q100 48 130 30M62-10Q100 10 136-10'));
    g.shadowColor = g.fillStyle = '#bfe3ff'; g.shadowBlur = 18; // eyes
    g.fill(new Path2D('M62 140Q76 138 90 158Q70 158 62 140ZM138 140Q124 138 110 158Q130 158 138 140Z'));
    shape('M88 254Q92 262 96 254ZM112 254Q108 262 104 254Z', '#05070d');
    for (let i = 0; i < 24; i++) { // breath from the nostrils
      const q = (t * .7 + i / 24) % 1, x = 100 + (i % 2 ? 9 : -9) * (1 + q * 4) + Math.sin(i + t * 3) * q * 14, y = 262 + q * 90, r = 6 + q * 22;
      const m = g.createRadialGradient(x, y, 0, x, y, r); m.addColorStop(0, 'rgba(185,200,234,.5)'); m.addColorStop(1, 'rgba(185,200,234,0)');
      g.globalAlpha = fade * (1 - q) * .45; g.fillStyle = m; g.fillRect(x - r, y - r, r * 2, r * 2);
    }
    g.restore();
    const wipe = (T - 3.9) / 1.3; // the wing that sweeps everything away
    if (wipe > 0 && wipe < 1) {
      g.save(); g.translate(w * (1.5 - wipe * 2.2), h * (.1 + wipe * .7)); g.rotate(-.65); g.scale(w / 200, w / 200);
      g.globalAlpha = Math.sin(wipe * Math.PI) * .8; g.shadowColor = '#8fa6d8'; g.shadowBlur = 24;
      shape('M-150-20Q-20-90 160-40Q120-20 130 10Q90 0 84 40Q50 14 24 52Q4 22-40 46Q-60 10-150-20Z', '#1d2434');
      g.restore();
    }
  }
  function effect(id, live = () => true) {
    const c = el('canvas', 'fx'); c.setAttribute('aria-hidden', 'true');
    const g = c.getContext('2d'), R = Array.from({ length: 70 }, () => [Math.random(), Math.random(), Math.random(), Math.random()]);
    let seen = false, start = 0;
    const dot = (x, y, r, color, a = 1) => { g.globalAlpha = a; g.fillStyle = g.shadowColor = color; g.shadowBlur = r * 3; g.beginPath(); g.arc(x, y, Math.max(r, .1), 0, 7); g.fill(); };
    const glyph = (s, x, y, size, color, turn, a = 1) => { g.save(); g.globalAlpha = a; g.translate(x, y); g.rotate(turn); g.font = `${size}px sans-serif`; g.textAlign = 'center'; g.fillStyle = g.shadowColor = color; g.shadowBlur = 12; g.fillText(s, 0, 0); g.restore(); };
    const wash = (w, h, y0, color) => { const l = g.createLinearGradient(0, y0 * h, 0, h); l.addColorStop(0, 'transparent'); l.addColorStop(1, color); g.fillStyle = l; g.fillRect(0, 0, w, h); };
    function draw(ms) {
      if (c.isConnected) seen = true; else if (seen) return;
      if (c.painted && !live()) return requestAnimationFrame(draw);
      const w = c.clientWidth, h = c.clientHeight, t = ms / 1000, k = Math.min(1, w / 320);
      if (w && h) {
        if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
        c.painted = true;
        g.clearRect(0, 0, w, h); g.globalAlpha = 1; g.shadowBlur = 0;
        const n = Math.ceil(R.length * Math.max(k, .2));
        if (id === 'dragon') {
          start ||= t;
          dragon(g, w, h, STILL || c.dataset.preview && !live() ? 2.6 : t - start);
        } else if (id === 'splash') {
          wash(w, h, .4, '#0a7dffaa');
          const sweep = (t % 4) / 4 * 9;
          for (let j = 0; j < 3; j++) { g.beginPath(); g.lineCap = 'round'; g.lineWidth = (26 - j * 9) * k; g.strokeStyle = g.shadowColor = ['#0b6cff', '#36c8ff', '#e8fbff'][j]; g.shadowBlur = 18; g.globalAlpha = .8; g.arc(w / 2, h / 2, w * (.48 - j * .025), sweep, sweep + 3.2 - j * .5); g.stroke(); }
          R.slice(0, n).forEach(([a, b, s, d]) => { const y = h - ((t * (.15 + s * .35) + b) % 1) * h * 1.1; dot(a * w + Math.sin(t * 2 + d * 9) * 8, y, (2 + s * s * 9) * k, d > .8 ? '#ffffff' : '#4fd0ff', .75); });
        } else if (id === 'fireflies') {
          wash(w, h, .3, '#3a5a1088');
          R.slice(0, n).forEach(([a, b, s, d]) => dot(a * w + Math.sin(t * (.3 + s) + d * 9) * 26, b * h + Math.cos(t * (.2 + d) + a * 9) * 22, (1.5 + s * 2.5) * k, '#ffe27a', .2 + .8 * Math.abs(Math.sin(t * (.6 + d) + s * 9))));
        } else if (id === 'embers') {
          wash(w, h, .45 + Math.sin(t * 7) * .03, '#ff4a00cc');
          g.globalCompositeOperation = 'lighter';
          for (let i = 0; i < 22; i++) {
            const x = (i % 11 + (i > 10 ? 1 : .5)) / 11 * w, tall = h * (.16 + .09 * Math.sin(t * 7 + i * 2.3)) * (i > 10 ? .6 : 1), wide = w / 13, lean = Math.sin(t * 4 + i) * wide * .6;
            g.globalAlpha = .55; g.fillStyle = g.shadowColor = i > 10 ? '#ffb020' : '#ff4a00'; g.shadowBlur = 14;
            g.beginPath(); g.moveTo(x - wide, h); g.quadraticCurveTo(x - wide * .6, h - tall * .5, x + lean, h - tall); g.quadraticCurveTo(x + wide * .6, h - tall * .4, x + wide, h); g.fill();
          }
          R.forEach(([a, b, s, d]) => { const up = (t * (.2 + s * .4) + b) % 1; dot(a * w + Math.sin(t * 3 + d * 9) * 14, h - up * h, (1 + s * 3) * k * (1 - up), up < .4 ? '#ffd45a' : '#ff5a1f', 1 - up); });
          g.globalCompositeOperation = 'source-over';
        } else if (id === 'storm') {
          wash(w, h, 0, '#3b1f9e88');
          g.strokeStyle = '#b9c8ff88'; g.lineWidth = 1; g.globalAlpha = .6; g.shadowBlur = 0;
          R.forEach(([a, b]) => { const y = ((t * 1.6 + b) % 1) * h; g.beginPath(); g.moveTo(a * w, y); g.lineTo(a * w - 4, y + 14 * k); g.stroke(); });
          const beat = Math.floor(t / 1.6), age = t % 1.6;
          if (age < .35) {
            g.globalAlpha = (.35 - age) * .9; g.fillStyle = '#cfc4ff'; g.fillRect(0, 0, w, h);
            let x = w * (.2 + (beat * .37) % .6), y = 0;
            g.globalAlpha = 1 - age * 2.5; g.strokeStyle = '#fff'; g.shadowColor = '#8f6bff'; g.shadowBlur = 22; g.lineWidth = 3 * k + 1; g.beginPath(); g.moveTo(x, y);
            for (let i = 0; y < h * .85; i++) { const [a, b] = R[(beat + i) % R.length]; x += (a - .5) * w * .22; y += h * (.07 + b * .08); g.lineTo(x, y); }
            g.stroke();
          }
        } else if (id === 'stars') {
          wash(w, h, 0, '#1b2a7a99');
          R.forEach(([a, b, s, d]) => glyph('✦', a * w, b * h, (5 + s * s * 16) * k + 3, d > .5 ? '#fff3b0' : '#bcd4ff', 0, .15 + .85 * Math.abs(Math.sin(t * (.5 + d * 2) + a * 9))));
          const p = (t % 2.8) / .8;
          if (p < 1) { const x = w * (1.1 - p * 1.3), y = h * (.05 + p * .6), l = g.createLinearGradient(x, y, x + w * .3, y - h * .14); l.addColorStop(0, '#fff'); l.addColorStop(1, 'transparent'); g.globalAlpha = 1; g.strokeStyle = l; g.lineWidth = 3; g.beginPath(); g.moveTo(x, y); g.lineTo(x + w * .3, y - h * .14); g.stroke(); dot(x, y, 3 * k, '#ffffff'); }
        } else {
          const look = { petals: ['✿', ['#ffb3d1', '#ff85b3', '#ffe0ec'], '#ff6fa855', 1], hearts: ['♥', ['#ff4f9a', '#ff9ac4', '#c56bff'], '#d1248a77', -1], frogs: ['🐸', ['#8fe07a'], '#2f9e5066', 1] }[id];
          if (look) {
            const [mark, colors, tint, dir] = look; wash(w, h, .35, tint);
            R.slice(0, id === 'frogs' ? n / 2 : n).forEach(([a, b, s, d]) => { const p = (t * (.08 + s * .2) + b) % 1; glyph(mark, a * w + Math.sin(t * 1.5 + d * 9) * 18, (dir > 0 ? p : 1 - p) * (h + 40) - 20, (9 + s * s * 24) * k + 3, colors[Math.floor(d * colors.length)], Math.sin(t + d * 9) * (id === 'petals' ? 2.5 : .4), Math.min(1, 4 * p, 4 * (1 - p))); });
          }
        }
      }
      if (!STILL || !w) requestAnimationFrame(draw);
    }
    requestAnimationFrame(draw);
    return c;
  }
  // Original frames drawn around the profile photo.
  const DECOS = { none: '', fire: ' ', dragon: '<path d="M14 62C4 30 30 6 56 10c20 3 34 18 33 36" fill="none" stroke="#c92b2f" stroke-width="8" stroke-linecap="round"/><path d="M28 17l1-13 10 9M50 10l8-10 4 12M72 20l13-6-5 13" fill="#ffb347"/><path d="M81 40l17 8-4 12-14 3z" fill="#e0442f"/><circle cx="87" cy="49" r="3" fill="#ffe94a"/>',
    headset: '<path d="M14 52C14 2 86 2 86 52" fill="none" stroke="#7dffb0" stroke-width="7"/><rect x="5" y="42" width="15" height="28" rx="7" fill="#4ade80"/><rect x="80" y="42" width="15" height="28" rx="7" fill="#4ade80"/>',
    snow: '<circle cx="50" cy="50" r="43" fill="none" stroke="#cfefff" stroke-width="3"/><path d="M14 76q36 26 72 0l-6 18H20z" fill="#8a5a2b"/><g fill="#fff"><circle cx="20" cy="30" r="3"/><circle cx="80" cy="24" r="4"/><circle cx="66" cy="8" r="2"/><circle cx="90" cy="60" r="2"/></g>',
    santa: '<path d="M18 26Q40-12 72 8l20 24-20-6 6 2z" fill="#d7263d"/><rect x="15" y="22" width="62" height="11" rx="5" fill="#fff"/><circle cx="92" cy="33" r="8" fill="#fff"/>' };
  const BANNERS = ['none', 'valley', 'leaves', 'rainycity', 'blackhole'];
  const SPRITES = ['255,236,160', '255,122,10', '170,20,0'].map((rgb) => {
    const c = el('canvas'); c.width = c.height = 32;
    const g = c.getContext('2d'), m = g.createRadialGradient(16, 16, 0, 16, 16, 16);
    m.addColorStop(0, `rgba(${rgb},1)`); m.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = m; g.fillRect(0, 0, 32, 32);
    return c;
  });
  function flames() {
    const c = el('canvas'), g = c.getContext('2d');
    c.width = c.height = 160; c.style.cssText = 'width:100%;height:100%';
    let seen = false, last = 0;
    function draw(ms) {
      if (c.isConnected) seen = true; else if (seen) return;
      if (!STILL || !seen) requestAnimationFrame(draw);
      if (ms - last < 40 && !STILL) return;
      last = ms;
      const t = ms / 1000;
      g.clearRect(0, 0, 160, 160); g.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 260; i++) {
        const seed = (i * .6180339) % 1, q = (t * (.9 + (i % 7) * .09) + i * .137) % 1, a = seed * 6.283 + Math.sin(t * 1.3 + i) * .12;
        const x = 80 + Math.cos(a) * (54 + q * 9) + Math.sin(t * 6 + i) * q * 5, y = 80 + Math.sin(a) * (54 + q * 9) - q * q * 22;
        g.globalAlpha = (1 - q) * .55; const r = 9 * (1 - q * .65);
        g.drawImage(SPRITES[q < .22 ? 0 : q < .55 ? 1 : 2], x - r, y - r, r * 2, r * 2);
      }
      for (let i = 0; i < 16; i++) { // sparks
        const q = (t * .55 + i * .29) % 1, a = i * 2.4;
        g.globalAlpha = 1 - q; g.fillStyle = '#ffd36b';
        g.fillRect(80 + Math.cos(a) * 58 + Math.sin(t * 4 + i) * 6, 80 + Math.sin(a) * 58 - q * 30, 2, 2);
      }
      g.globalAlpha = .9; g.strokeStyle = '#ffb02e'; g.lineWidth = 2.5; g.beginPath(); g.arc(80, 80, 53, 0, 7); g.stroke();
    }
    requestAnimationFrame(draw);
    return c;
  }
  function deco(id) {
    const s = document.createElement('span'); s.style.cssText = 'position:absolute;inset:-20%;pointer-events:none';
    if (id === 'fire') s.append(flames());
    else if (DECOS[id]) s.innerHTML = `<svg viewBox="0 0 100 100" width="100%" height="100%" aria-hidden="true">${DECOS[id]}</svg>`;
    return s;
  }
  window.pondDeco = deco;
  const CHANNELS = ['general', 'games', 'movies', 'music', 'memes', 'help', 'random'];
  const ICONS = ['💬', '🎮', '🎬', '🎵', '😂', '🛟', '🎲'];
  const day = (ms) => new Date(ms).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' });
  const ago = (ms) => { const m = Math.max(1, Math.round((Date.now() - ms) / 60000)); return m < 60 ? `${m}m ago` : m < 1440 ? `${Math.round(m / 60)}h ago` : `${Math.round(m / 1440)}d ago`; };
  const words = (text) => /^:(giphy|gif)_/.test(text) ? 'Sent a GIF' : /^:sticker_/.test(text) ? 'Sent a sticker' : text;
  let shut = () => {};
  async function open(name) {
    let data, me = '';
    try {
      me = (await (await fetch('/hub/account', { headers: HEAD, cache: 'no-store' })).json()).user || '';
      data = await (await fetch('/hub/chat?who=' + encodeURIComponent(name || me), { headers: HEAD, cache: 'no-store' })).json();
    } catch { return alert('Could not reach the server.'); }
    shut();
    const who = name || me, mine = !!me && who === me;
    let fx = data.effects?.[who] || 'none', dc = data.decos?.[who] || 'none', bn = data.banners?.[who] || 'none';
    const hue = [...who].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 360, 7);
    const back = el('div', 'pf-back'), box = el('div', 'pf-box'), card = el('div', 'pf-card'), body = el('div', 'pf-body'), side = el('div', 'pf-side');
    box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', `Profile of ${who || 'Guest'}`);
    card.style.setProperty('--hue', hue);

    const banner = el('div', 'pf-banner'), av = el('div', 'pf-av', (who || '?')[0].toUpperCase());
    av.style.background = `hsl(${hue} 45% 45%)`;
    let frame = deco(dc); av.append(frame);
    if (data.online?.includes(who) || mine) av.append(el('i', 'pf-dot'));
    const paint = () => {
      banner.replaceChildren();
      if (bn === 'none') return;
      banner.append(Object.assign(el('video'), { muted: true, loop: true, playsInline: true, autoplay: !STILL, poster: `/hub/media/themes/${bn}.jpg`, src: `/hub/media/themes/${bn}.mp4` }));
    }; paint();

    const posts = (data.messages || []).filter((m) => m.name === who).sort((a, b) => b.at - a.at);
    const badges = el('span', 'pf-badges');
    for (const c of [...new Set(posts.map((m) => m.c))].sort()) { const b = el('span', '', ICONS[c]); b.title = `Chats in #${CHANNELS[c]}`; badges.append(b); }
    const handle = el('div', 'pf-handle', who.toLowerCase()); handle.append(badges);
    const bioView = el('p', 'pf-bio', data.bios?.[who] || '');
    bioView.hidden = !bioView.textContent;

    const actions = el('div', 'pf-actions'), main = el('button', 'pf-main', mine ? 'Edit profile' : 'Mention');
    main.type = 'button';
    if (who) actions.append(main);
    const facts = el('div', 'pf-facts');
    const fact = (label, value) => facts.append(el('h4', '', label), el('div', '', value));
    if (data.since) fact('Member since', day(data.since));
    if (posts.length) fact('Last message', ago(posts[0].at));
    if (who && !mine) {
      const note = el('textarea'), key = 'pond-note:' + who.toLowerCase();
      note.placeholder = 'Click to add a note'; note.maxLength = 200; note.setAttribute('aria-label', 'Note, only visible to you');
      try { note.value = localStorage.getItem(key) || ''; } catch {}
      note.oninput = () => { try { note.value ? localStorage.setItem(key, note.value) : localStorage.removeItem(key); } catch {} };
      facts.append(el('h4', '', 'Note (only visible to you)'), note);
    }
    body.append(av, el('h3', '', who || 'Guest'), handle, bioView, actions, facts);
    let layer = effect(fx);
    card.append(banner, body, layer);

    const tabs = el('div', 'pf-tabs'), panes = el('div', 'pf-panes');
    const tab = (label, pane) => {
      const b = el('button', '', label); b.type = 'button';
      b.onclick = () => { for (const o of tabs.children) o.setAttribute('aria-pressed', String(o === b)); panes.replaceChildren(pane); };
      tabs.append(b); return b;
    };
    const activity = el('div');
    activity.append(el('h4', '', 'Recent activity'));
    for (const m of posts.slice(0, 6)) {
      const row = el('div', 'pf-row'), text = el('div');
      text.append(el('b', '', '#' + CHANNELS[m.c]), el('span', '', words(m.text)), el('small', '', ago(m.at)));
      row.append(el('i', '', ICONS[m.c]), text); activity.append(row);
    }
    if (!posts.length) activity.append(el('p', 'pf-empty', mine ? 'Send a message and it shows up here.' : 'No recent messages.'));
    tab('Activity', activity).click();

    if (mine) {
      const edit = el('div', 'pf-edit'), bio = el('textarea'), picks = el('div', 'pf-picks'), grid = el('div', 'pf-grid'), status = el('p', 'pf-empty');
      bio.value = data.bios?.[who] || ''; bio.maxLength = 120; bio.placeholder = 'Write your bio';
      bio.oninput = () => { bioView.textContent = bio.value; bioView.hidden = !bio.value; };
      const field = (label, node) => { const l = el('label', '', label); l.append(node); return l; };
      const choose = (label, ids, value, set) => { const s = el('select'); for (const id of ids) s.append(new Option(id, id)); s.value = value; s.onchange = () => set(s.value); picks.append(field(label, s)); };
      choose('Frame', Object.keys(DECOS), dc, (v) => { dc = v; const next = deco(v); frame.replaceWith(next); frame = next; });
      choose('Banner', BANNERS, bn, (v) => { bn = v; paint(); });
      for (const [id, [label]] of Object.entries(FX)) {
        const b = el('button', 'pf-tile'); b.type = 'button';
        const show = effect(id, () => b.matches(':hover,:focus-visible,[aria-pressed=true]')); show.dataset.preview = '1';
        b.append(show, el('span', '', label)); b.setAttribute('aria-pressed', String(id === fx));
        b.onclick = () => { fx = id; const next = effect(id); layer.replaceWith(next); layer = next; for (const o of grid.children) o.setAttribute('aria-pressed', String(o === b)); };
        grid.append(b);
      }
      const save = el('button', 'pf-save', 'Save profile'); save.type = 'button';
      save.onclick = async () => {
        const r = await fetch('/hub/chat', { method: 'POST', headers: HEAD, body: JSON.stringify({ bio: bio.value, fx, deco: dc, banner: bn }) }).catch(() => null);
        status.textContent = r?.ok ? 'Profile saved' : (await r?.json().catch(() => null))?.error || 'Could not save.';
      };
      edit.append(field('Bio', bio), picks, grid, save, status);
      const editTab = tab('Edit profile', edit);
      main.onclick = () => editTab.click();
    } else {
      main.onclick = () => {
        shut();
        const input = document.querySelector('#pc form[data-say] input');
        if (input) { input.value = `@${who} ${input.value}`.slice(0, 300); input.focus(); }
      };
    }

    const x = el('button', 'pf-x', '✕'); x.type = 'button'; x.setAttribute('aria-label', 'Close profile');
    side.append(tabs, panes); box.append(card, side, x); back.append(box);
    const esc = (e) => { if (e.key === 'Escape') shut(); };
    shut = () => { back.remove(); removeEventListener('keydown', esc); };
    x.onclick = () => shut(); back.onclick = (e) => { if (e.target === back) shut(); };
    addEventListener('keydown', esc); document.body.append(back); x.focus();
  }
  window.pondProfile = open;
  window.pondFx = effect;
})();
