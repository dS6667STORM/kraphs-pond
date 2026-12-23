// Karph's Pond: left rail buttons, home shortcuts and the theme picker.
(() => {
  'use strict';
  document.querySelector('.bottom-bar')?.style.setProperty('display', 'none', 'important'); // the rail replaces it
  const rail = document.querySelector('.topbar');
  if (!rail) return;
  const el = (tag, props) => Object.assign(document.createElement(tag), props);
  const box = el('div', { id: 'pond-themes', hidden: true }), inner = el('div', {});
  inner.append(el('h3', { textContent: 'Themes' }));
  const THEMES = {w0: ["Ergo", 'themes/w0-t.webp'],w1: ["Re-l", 'themes/w1-t.webp'],w2: ["Paint flow", 'themes/w2-t.webp'],w3: ["Skyline swing", 'themes/w3-t.webp'],w4: ["Vice city", 'themes/w4-t.webp'],w5: ["Sunset laugh", 'themes/w5-t.webp'],w6: ["Pink glass", 'themes/w6-t.webp'],w7: ["Archer", 'themes/w7-t.webp'],w8: ["Anniversary", 'themes/w8-t.webp'],w9: ["Solo", 'themes/w9-t.webp'],w10: ["Void", 'themes/w10-t.webp'],w11: ["Gear eyes", 'themes/w11-t.webp'],w12: ["Hilltop", 'themes/w12-t.webp'],w13: ["Snooze", 'themes/w13-t.webp'],w14: ["Starters", 'themes/w14-t.webp'],w15: ["Striker", 'themes/w15-t.webp'],w16: ["Red seven", 'themes/w16-t.webp'],w17: ["Yamal", 'themes/w17-t.webp'],w18: ["Priceless", 'themes/w18-t.webp'], forest: ['Forest', 'themes/forest.jpg'], lake: ['Misty lake', 'themes/lake.jpg'], original: ['Original Pond', 'pond-bg.jpg'], frogs: ['Hopping frogs', '#061a22,#0f5a4c'],
    pikachu: ['Pikachu', 'themes/pikachu.jpg'], charizard: ['Charizard', 'themes/charizard.jpg'], spider: ['Spider', 'themes/spider.jpg'], dunes: ['Dunes', 'themes/dunes.jpg'], redsun: ['Red sun', 'themes/redsun.jpg'], chrome: ['Chrome', 'themes/chrome.jpg'], santa: ['Holiday chrome', 'themes/santa.jpg'], koi: ['Koi pond', 'themes/koi.jpg'], eyeflame: ['Demon eye', 'themes/eyeflame.jpg'], hunter: ['Shadow hunter', 'themes/hunter.jpg'], comet: ['Comet sky', 'themes/comet.jpg'], instinct: ['Ultra Instinct', 'themes/instinct.jpg'], island: ['Blue island', 'themes/island.jpg'], neongoku: ['Neon Goku', 'themes/neongoku.jpg'], bleach: ['Bleach', 'themes/bleach.jpg'], rooftop: ['Rooftop sunset', 'themes/rooftop.jpg'], flame: ['Flame blades', 'themes/flame.jpg'], sukuna: ['Sukuna', 'themes/sukuna.jpg'], kaneki: ['Kaneki', 'themes/kaneki.jpg'], tanjiro: ['Tanjiro', 'themes/tanjiro.jpg'], levi: ['Levi', 'themes/levi.jpg'], wall: ['Titan wall', 'themes/wall.jpg'], titan: ['Attack Titan', 'themes/titan.jpg'], scouts: ['Forest scouts', 'themes/scouts.jpg'], fireflies: ['Fireflies', 'themes/fireflies.jpg'], lilysunset: ['Lily sunset', 'themes/lilysunset.jpg'], moonpond: ['Moon pond', 'themes/moonpond.jpg'], rainforest: ['Rainy forest', 'themes/rainforest.jpg'], sunset: ['Sunset', '#3a1c46,#c9664a'], night: ['Midnight', '#04060f,#1c2a55'] };
  const mark = () => { for (const b of inner.querySelectorAll('button')) b.setAttribute('aria-pressed', String(b.dataset.theme === window.pondTheme.get())); };
  for (const [id, [name, colors]] of Object.entries(THEMES)) {
    if (/\.jpg$/.test(colors) && !['eyeflame', 'fireflies', 'lilysunset', 'moonpond', 'rainforest', 'rooftop', 'original'].includes(id)) continue; // hide low-resolution pictures
    const b = el('button', { type: 'button', textContent: name });
    b.dataset.theme = id; b.style.background = colors[0] === '#' ? `linear-gradient(135deg,${colors})` : `linear-gradient(#0005,#0005),url(/hub/media/${colors}) center/cover`;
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
