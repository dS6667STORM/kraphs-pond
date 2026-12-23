/* Extras: cursors, AI split screen, screen share and images. */
(() => {
  'use strict';
  const arrow = (fill) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='32' height='32'><path d='M4 2v24l7-6 4 10 5-2-4-9h10z' fill='${fill}' stroke='#000' stroke-width='1.5'/></svg>`)}") 4 2, auto`;
  const list = { Frog: '', White: arrow('#fff'), Gold: arrow('#ffcc33'), Neon: arrow('#39ff88'), Pink: arrow('#ff6fb5') };
  const style = document.head.appendChild(document.createElement('style'));
  const use = (n) => {
    style.textContent = list[n] ? `html,body,body *{cursor:${list[n]}!important}` : '';
    try { localStorage.setItem('pond-cursor', n); } catch {}
  };
  try { use(localStorage.getItem('pond-cursor') || 'Frog'); } catch {}
  const button = (text, run) => Object.assign(document.createElement('button'), { type: 'button', textContent: text, onclick: run });
  const box = document.querySelector('#pond-themes div');
  if (box) {
    box.append(Object.assign(document.createElement('h3'), { textContent: 'Cursors' }));
    for (const n in list) box.append(button(n, () => use(n)));
  }
  const panel = document.getElementById('ai');
  if (!panel) return;
  const header = panel.querySelector('header'), input = panel.querySelector('textarea'), pick = document.getElementById('ai-pick');
  header.append(
    button('🎨 Make image', async (e) => {
      const b = e.currentTarget, prompt = input.value.trim();
      if (!prompt) { input.placeholder = 'Describe the picture, then press Make image'; return input.focus(); }
      b.disabled = true; b.textContent = 'Drawing…';
      try {
        const r = await fetch('/hub/ai', { method: 'POST', headers: { 'content-type': 'application/json', 'x-pond-chat': '1' }, body: JSON.stringify({ image: prompt }) });
        const data = await r.json();
        if (!r.ok) throw Error(data.error);
        const img = Object.assign(new Image(), { src: 'data:image/jpeg;base64,' + data.image, alt: prompt });
        img.style.cssText = 'display:block;max-width:min(100%,520px);margin:0 auto 24px;border-radius:14px';
        document.getElementById('ai-log').append(img); img.scrollIntoView();
      } catch (err) { alert(err.message); }
      b.disabled = false; b.textContent = '🎨 Make image';
    }));
})();
// Super AI is the only choice, so there is no model menu.
document.getElementById('ai-model')?.style.setProperty('display', 'none');
document.head.appendChild(document.createElement('style')).textContent = '#pond-themes button:not([data-theme]){background:#1d3b2a}';
