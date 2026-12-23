// Karph's Pond: left rail buttons, home shortcuts and the theme picker.
(() => {
  'use strict';
  document.querySelector('.bottom-bar')?.style.setProperty('display', 'none', 'important'); // the rail replaces it
  const rail = document.querySelector('.topbar');
  if (!rail) return;
  const el = (tag, props) => Object.assign(document.createElement(tag), props);
  const box = el('div', { id: 'pond-themes', hidden: true }), inner = el('div', {});
  inner.append(el('h3', { textContent: 'Themes' }));
  const mark = () => { for (const b of inner.querySelectorAll('button')) b.setAttribute('aria-pressed', String(b.dataset.theme === window.pondTheme.get())); };
  for (const [id, [name]] of Object.entries(window.pondWalls)) {
    const b = el('button', { type: 'button', textContent: name });
    b.dataset.theme = id; b.style.background = `linear-gradient(#0005,#0005),url(/hub/media/themes/${id}-t.jpg) center/cover`;
    b.onclick = () => { window.pondTheme.set(id); mark(); };
    inner.append(b);
  }
  box.append(inner); document.body.append(box);
  const themes = () => { mark(); box.hidden = false; };
  box.onclick = (e) => { if (e.target === box) box.hidden = true; };
  addEventListener('keydown', (e) => { if (e.key === 'Escape') box.hidden = true; });

  const chat = () => { location.href = '/?chat'; };
  const settings = () => document.getElementById('settingsBtn')?.click();
  // Rail buttons that are not pages of the Pond. Web addresses open through the home search, in the engine.
  const open = (address) => {
    document.getElementById('homeSearch').value = address;
    document.getElementById('homeSearchGo').click();
  };
  const cloud = () => {
    rail.querySelector('[data-page="apps"]').click();
    const find = document.getElementById('appSearch');
    find.value = 'cloud'; find.dispatchEvent(new Event('input'));
  };
  const ai = () => window.pondAI?.();
  const actions = { cloud, chat, settings, ai };
  for (const b of rail.querySelectorAll('[data-go]')) b.onclick = () => (b.dataset.go === '/music' ? () => { location.href = '/music'; } : actions[b.dataset.go] || (() => open(b.dataset.go)))();

  const pills = el('div', { id: 'pond-pills' });
  const go = (page) => () => document.querySelector(`.topbar [data-page="${page}"]`)?.click();
  for (const [text, run] of [['🎮 games', go('games')], ['🧩 apps', go('apps')], ['💬 chat', chat], ['🎨 themes', themes], ['⚙️ settings', settings]]) {
    pills.append(el('button', { type: 'button', textContent: text, onclick: run }));
  }
  document.querySelector('#page-home .search-wrap')?.after(pills);
})();
