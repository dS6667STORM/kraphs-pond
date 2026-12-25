(() => {
  'use strict';
  const el = (t, p) => Object.assign(document.createElement(t), p);
  // A broken logo is removed, so the lettered cover shows instead.
  addEventListener('error', (e) => { const i = e.target; if (i?.classList?.contains('catalog-thumb')) { i.closest('.game-card')?.classList.remove('has-thumb'); i.remove(); } }, true);

  let room = null, mic = null, peers = new Map(), rooms = {}, error = '', timer;
  const btn = el('button', { id: 'v3-btn', type: 'button', textContent: 'Voice' });
  const box = el('div', { id: 'v3-voice', hidden: true });
  const walls = el('button', { id: 'v3-walls', type: 'button', textContent: 'Wallpapers', onclick: () => { const t = document.getElementById('pond-themes'); if (t) t.hidden = false; } });
  document.body.append(walls);
  const side = document.querySelector('#pc nav');
  box.hidden = false;
  if (side) side.insertBefore(box, side.querySelector('.me'));
  const pill = el('button', { id: 'v3-pill', type: 'button', hidden: true });
  document.body.append(pill);
  const chatOpen = () => !!document.querySelector('#pc:not([hidden])');
  const api = async (body) => {
    const r = await fetch('/hub/voice', { method: 'POST', headers: { 'x-pond-chat': '1' }, body: JSON.stringify(body) });
    const d = await r.json(); if (!r.ok) throw new Error(d.error || 'Voice is unavailable.');
    rooms = d.rooms; return d;
  };
  const drop = (n) => { const p = peers.get(n); if (p) { p.pc.close(); p.audio.remove(); peers.delete(n); } };
  const signal = (to, data) => api({ op: 'signal', room, to, data }).catch(() => {});
  function peer(name) {
    drop(name);
    const pc = new RTCPeerConnection({ iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] });
    const audio = el('audio', { autoplay: true }); document.body.append(audio);
    pc.ontrack = (e) => { audio.srcObject = new MediaStream([e.track]); audio.play().catch(() => {}); };
    pc.onicecandidate = (e) => e.candidate && signal(name, { ice: e.candidate });
    const p = { pc, audio, ice: [] }; peers.set(name, p); return p;
  }
  async function receive({ from, data }) {
    const p = data.sdp?.type === 'offer' ? peer(from) : peers.get(from) || peer(from);
    if (data.ice) { if (p.pc.remoteDescription) await p.pc.addIceCandidate(data.ice); else p.ice.push(data.ice); return; }
    await p.pc.setRemoteDescription(data.sdp);
    for (const c of p.ice.splice(0)) await p.pc.addIceCandidate(c);
    if (data.sdp.type !== 'offer') return;
    const t = p.pc.getTransceivers()[0];
    if (mic && t) { await t.sender.replaceTrack(mic.getAudioTracks()[0]); t.direction = 'sendrecv'; }
    await p.pc.setLocalDescription(); signal(from, { sdp: p.pc.localDescription });
  }
  async function join(name) {
    await leave(); room = name;
    const d = await api({ op: 'join', room, mic: !!mic });
    for (const n of d.joined) {
      const p = peer(n), track = mic?.getAudioTracks()[0];
      p.pc.addTransceiver(track || 'audio', { direction: track ? 'sendrecv' : 'recvonly' });
      await p.pc.setLocalDescription(); signal(n, { sdp: p.pc.localDescription });
    }
  }
  async function leave() { for (const n of [...peers.keys()]) drop(n); if (room) await api({ op: 'leave', room }).catch(() => {}); room = null; }
  async function toggleMic() {
    if (mic) { mic.getTracks().forEach((t) => t.stop()); mic = null; }
    else mic = await navigator.mediaDevices.getUserMedia({ audio: true });
    if (room) await join(room);
  }
  const run = (f) => async () => { error = ''; try { await f(); } catch (e) { error = e.message; } draw(); };
  function draw() {
    pill.hidden = !room || chatOpen();
    pill.textContent = 'Voice: ' + room + ' (tap to leave)';
    box.replaceChildren(el('h4', { textContent: 'VOICE CHANNELS' }));
    for (const r of ['lounge', 'gaming', 'chill']) {
      box.append(el('button', { type: 'button', className: r === room ? 'on' : '', textContent: '🔊 ' + r, onclick: run(() => join(r)) }));
      for (const u of rooms[r] || []) box.append(el('p', { textContent: u.n + (u.mic ? '' : ' (listening)') }));
    }
    box.append(el('button', { type: 'button', textContent: mic ? 'Turn mic off' : 'Turn mic on (optional)', onclick: run(toggleMic) }));
    if (room) box.append(el('button', { type: 'button', textContent: 'Leave room', onclick: run(leave) }));
    if (error) box.append(el('small', { textContent: error }));
  }
  async function tick() {
    clearTimeout(timer);
    if (room || (side && chatOpen())) try {
      const d = await api({ op: 'poll', room });
      if (error.startsWith('Sign in')) error = '';
      for (const m of d.inbox) await receive(m).catch(() => {});
      for (const n of [...peers.keys()]) if (!rooms[room]?.some((u) => u.n === n)) drop(n);
      draw();
    } catch (e) { error = e.message; draw(); }
    timer = setTimeout(tick, room ? 1000 : 3000);
  }
  pill.onclick = run(leave);
  draw(); tick();
  // Home shortcuts.
  const hero = document.querySelector('#page-home .hero');
  if (hero) {
    const tiles = el('div', { id: 'v3-tiles' });
    for (const [icon, name, note, act] of [['🎮', 'Games', 'Play something', () => document.querySelector('.topbar [data-page="games"]')?.click()], ['💬', 'Chat', 'Text and voice', () => { location.href = '/?chat'; }], ['🎵', 'Music', 'Find a song', () => { location.href = '/music'; }], ['🖼️', 'Wallpapers', 'Change the look', () => walls.click()]]) {
      const b = el('button', { type: 'button', onclick: act });
      b.append(el('i', { textContent: icon }), el('b', { textContent: name }), el('span', { textContent: note }));
      tiles.append(b);
    }
    hero.append(tiles);
  }

  // Sites open over the Pond; closing one puts you back where you were.
  let site = null;
  const shut = () => {
    const old = site; site = null; if (!old) return;
    old.removeAttribute('id'); old.style.cssText = 'position:fixed;inset:0;z-index:2147483000;display:flex;flex-direction:column;background:#080b0f';
    old.classList.add('v3-out'); setTimeout(() => old.remove(), 200);
  };
  window.v3Open = (path) => {
    shut();
    const frame = el('iframe', { src: path, title: 'Website', allow: 'fullscreen; autoplay; gamepad; clipboard-write; encrypted-media' });
    frame.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-forms allow-popups allow-modals allow-downloads allow-pointer-lock allow-presentation');
    const x = el('button', { type: 'button', textContent: '✕ Close', onclick: () => { shut(); if (history.state?.v3) history.back(); } });
    site = el('div', { id: 'v3-site' }); site.append(x, frame); document.body.append(site);
    if (!history.state?.v3) history.pushState({ v3: 1 }, '');
  };
  addEventListener('popstate', shut);
  // One tap game categories.
  const find = document.getElementById('gameSearch'), bar = document.querySelector('.catalog-toolbar');
  if (find && bar) {
    const chips = el('div', { id: 'v3-chips' });
    for (const [label, q] of [['All', ''], ['Racing', 'race'], ['Shooter', 'shoot'], ['Sports', 'ball'], ['Horror', 'horror'], ['Mario', 'mario'], ['2 player', '2 player'], ['Clicker', 'clicker']]) {
      chips.append(el('button', { type: 'button', textContent: label, onclick: (e) => {
        for (const b of chips.children) b.classList.toggle('on', b === e.currentTarget);
        find.value = q; find.dispatchEvent(new Event('input'));
      } }));
    }
    chips.firstChild.className = 'on';
    bar.after(chips);
  }

  // Cards and tiles arrive one after another.
  const stagger = (list) => [...list].forEach((n, i) => n.style.setProperty('--i', i % 16));
  const grid = document.getElementById('gameGrid');
  if (grid) new MutationObserver(() => stagger(grid.children)).observe(grid, { childList: true });
  for (const list of ['#v3-chips', '#pond-themes > div']) stagger(document.querySelector(list)?.children || []);
  // Covers lean toward the pointer.
  if (matchMedia('(hover: hover) and (prefers-reduced-motion: no-preference)').matches) {
    let card = null;
    const flat = () => { card?.style.removeProperty('--rx'); card?.style.removeProperty('--ry'); };
    addEventListener('pointermove', (e) => {
      const c = e.target.closest?.('.game-card');
      if (c !== card) { flat(); card = c; }
      if (!c) return;
      const r = c.getBoundingClientRect();
      c.style.setProperty('--ry', ((e.clientX - r.left) / r.width - .5) * 12 + 'deg');
      c.style.setProperty('--rx', (.5 - (e.clientY - r.top) / r.height) * 12 + 'deg');
    }, { passive: true });
  }
})();
