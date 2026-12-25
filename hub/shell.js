// App shell: docked sidebar extras, top address bar and icon shortcuts.
(() => {
  const rail = document.querySelector('.topbar'); if (!rail) return;
  const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
  const go = (address) => { document.getElementById('homeSearch').value = address; document.getElementById('homeSearchGo').click(); };
  const icon = (d) => { const s = el('span', { className: 'ic' }); s.innerHTML = `<svg viewBox="0 0 24 24"><path d="${d}"/></svg>`; return s; };

  const brand = el('div', { className: 'sh sh-brand' });
  brand.innerHTML = '<b>karph’s <i>pond</i></b>';
  const fold = el('button', { type: 'button', textContent: '‹', onclick: () => {
    const on = document.body.classList.toggle('sh-folded'); fold.textContent = on ? '›' : '‹'; fold.ariaExpanded = !on;
    try { localStorage.setItem('pond.folded', on ? '1' : ''); } catch {} } });
  fold.setAttribute('aria-label', 'Collapse sidebar'); brand.append(fold);

  const quick = el('div', { className: 'sh sh-quick' });
  for (const [id, name] of [['youtube','YouTube'],['tiktok','TikTok'],['discord','Discord'],['twitch','Twitch'],['kick','Kick'],['roblox','Roblox'],['snapchat','Snapchat'],['instagram','Instagram']]) {
    const b = el('button', { type: 'button', title: name, onclick: () => go(`https://${id === 'twitch' ? 'twitch.tv' : id === 'discord' ? 'discord.com/app' : id + '.com'}`) },
      el('img', { src: `/hub/logos/${id}.svg`, alt: name }));
    quick.append(b);
  }
  rail.prepend(brand, quick);

  const credits = el('button', { type: 'button', className: 'sh-credits', onclick: () => { document.getElementById('settingsBtn').click(); document.querySelector('[data-credit-sequence]')?.click(); } },
    icon('M12 21 4 13a5 5 0 0 1 8-6 5 5 0 0 1 8 6Z'));
  credits.setAttribute('aria-label', 'Credits');
  rail.append(credits, el('a', { className: 'sh sh-discord', href: 'https://discord.gg/efEBsMZ6nT', target: '_blank', rel: 'noopener', textContent: 'Discord' }));

  // Top bar. Back and forward move between Pond pages.
  const pages = ['home']; let at = 0, jumping = false;
  const current = () => document.querySelector('.page.active')?.id.slice(5);
  const show = (name) => rail.querySelector(`[data-page="${name}"]`)?.click();
  const btn = (label, text, run) => { const b = el('button', { type: 'button', textContent: text, onclick: run }); b.setAttribute('aria-label', label); return b; };
  const back = btn('Back', '‹', () => move(-1)), fwd = btn('Forward', '›', () => move(1));
  const url = el('input', { type: 'search', placeholder: 'Search or enter a URL', autocomplete: 'off' });
  url.setAttribute('aria-label', 'Search or enter a URL');
  url.onkeydown = (e) => { if (e.key === 'Enter' && url.value.trim()) go(url.value.trim()); };
  const full = btn('Fullscreen', '⛶', () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.());
  const paint = () => { back.disabled = at === 0; fwd.disabled = at === pages.length - 1; };
  const move = (step) => { jumping = true; at += step; show(pages[at]); paint(); };
  new MutationObserver(() => {
    const name = current();
    if (jumping) { jumping = false; return; }
    if (name && name !== pages[at]) { pages.splice(++at, pages.length, name); paint(); }
  }).observe(document.querySelector('main'), { subtree: true, attributeFilter: ['class'] });
  document.body.append(el('div', { id: 'sh-top' }, back, fwd, btn('Reload', '⟳', () => location.reload()), url, full));
  paint();

  // Home pills with the same icons as the sidebar.
  const pills = document.getElementById('pond-pills');
  if (pills) {
    pills.replaceChildren(...[['Games','[data-page=games]'],['Apps','[data-page=apps]'],['Music','[data-go="/music"]'],['Cloud','[data-go=cloud]'],['Browser','[data-page=browser]'],['AI chat','[data-go=ai]'],['Chat','[data-go=chat]'],['Settings','[data-go=settings]']].map(([text, sel]) => {
      const src = rail.querySelector(sel), b = el('button', { type: 'button', onclick: () => src?.click() });
      const svg = src?.querySelector('svg'); if (svg) b.append(svg.cloneNode(true)); b.append(text); return b;
    }));
  }
  rail.querySelector('[data-page=home]')?.classList.add('active');
  try { if (localStorage.getItem('pond.folded')) fold.click(); } catch {}
})();
// Real online count from the server. Stays hidden where the server has no counter.
(() => {
  const bar = document.getElementById('sh-top'); if (!bar) return;
  const box = document.createElement('span'); box.id = 'sh-online'; box.hidden = true; bar.lastElementChild.before(box);
  let id;
  try { id = localStorage.getItem('pond.visitor'); } catch {}
  if (!id) { id = Array.from(crypto.getRandomValues(new Uint32Array(3)), (n) => n.toString(36)).join(''); try { localStorage.setItem('pond.visitor', id); } catch {} }
  const beat = async () => {
    try {
      const r = await fetch('/__online?id=' + id, { cache: 'no-store' }), n = (await r.json()).online;
      if (!r.ok || !Number.isInteger(n)) throw 0;
      box.textContent = `● ${n.toLocaleString()} online`; box.hidden = false;
    } catch { box.hidden = true; }
  };
  beat(); setInterval(beat, 30000);
})();
// Bio for the signed-in chat name.
(() => {
  const rail = document.querySelector('.topbar'); if (!rail) return;
  const b = Object.assign(document.createElement('button'), { type: 'button', className: 'sh-credits' });
  b.setAttribute('aria-label', 'My profile');
  b.innerHTML = '<span class="ic"><svg viewBox="0 0 24 24"><path d="M12 3a4.5 4.5 0 1 1 0 9 4.5 4.5 0 0 1 0-9Zm-8 18c1-10 15-10 16 0Z"/></svg></span>';
  b.onclick = () => window.pondProfile?.();
  rail.querySelector('.sh-discord')?.before(b);
})();
