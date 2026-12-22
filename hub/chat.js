/* Pond chat: a button in the corner and a small panel. Checks for messages only while open. */
(() => {
  'use strict';
  if (!/^https?:$/.test(location.protocol)) return;
  const HEAD = { 'x-pond-chat': '1' };
  let boot = '', last = 0, timer = 0, busy = false;

  const style = document.createElement('style');
  style.textContent = `
#pc-btn,#pc{position:fixed;right:16px;z-index:9000;font:500 14px/1.45 Inter,system-ui,sans-serif;color:#eafff2}
#pc-btn{bottom:calc(16px + env(safe-area-inset-bottom));border:0;border-radius:999px;padding:12px 20px;font-weight:700;color:#04210f;background:linear-gradient(135deg,#a8ffc4,#3fd97f);box-shadow:0 8px 24px rgba(30,200,110,.35);cursor:pointer}
#pc{bottom:calc(72px + env(safe-area-inset-bottom));width:min(350px,calc(100vw - 32px));height:min(480px,64vh);border-radius:20px;display:flex;flex-direction:column;overflow:hidden;background:rgba(8,22,16,.9);backdrop-filter:blur(18px);border:1px solid rgba(160,255,196,.22);box-shadow:0 24px 60px rgba(0,0,0,.5)}
#pc[hidden],#pc [hidden]{display:none!important}
#pc header{display:flex;justify-content:space-between;align-items:center;padding:12px 14px;font-weight:700;border-bottom:1px solid rgba(160,255,196,.14)}
#pc ol{flex:1;overflow-y:auto;margin:0;padding:12px;list-style:none;overflow-wrap:anywhere;display:flex;flex-direction:column;gap:8px}
#pc li{align-self:flex-start;max-width:90%;padding:7px 11px;border-radius:14px 14px 14px 4px;background:rgba(160,255,196,.1)}
#pc li b{display:block;font-size:12px;color:#8dffb4}
#pc form{display:grid;gap:8px;padding:10px;border-top:1px solid rgba(160,255,196,.14)}
#pc input,#pc form button,#pc header button{font:inherit;color:inherit;background:rgba(160,255,196,.08);border:1px solid rgba(160,255,196,.22);border-radius:12px;padding:9px 12px;min-width:0;cursor:pointer}
#pc input{cursor:text}
#pc :focus-visible{outline:2px solid #8dffb4}
#pc small{min-height:1.4em;padding:0 14px 8px;color:#ffb4a8}
@media(max-width:760px){#pc-btn{bottom:calc(86px + env(safe-area-inset-bottom))}#pc{bottom:calc(142px + env(safe-area-inset-bottom))}}`;
  const button = document.createElement('button');
  button.id = 'pc-btn'; button.type = 'button'; button.textContent = 'Chat';
  button.setAttribute('aria-expanded', 'false');
  const panel = document.createElement('section');
  panel.id = 'pc'; panel.hidden = true; panel.setAttribute('aria-label', 'Pond chat');
  panel.innerHTML = `<header><span>Pond chat</span><button type="button" data-out hidden>Sign out</button></header><ol aria-live="polite"></ol>
<form data-auth><input name="name" maxlength="16" placeholder="Username (not your real name)" autocomplete="username" required>
<input name="password" type="password" minlength="8" maxlength="100" placeholder="Password (only for the Pond)" autocomplete="current-password" required>
<button value="login">Sign in</button><button value="signup">Create account</button></form>
<form data-say hidden><input name="text" maxlength="300" placeholder="Message" autocomplete="off" required><button>Send</button></form>
<small role="status"></small>`;
  const list = panel.querySelector('ol'), auth = panel.querySelector('[data-auth]'), form = panel.querySelector('[data-say]');
  const out = panel.querySelector('[data-out]'), note = panel.querySelector('small');
  const signed = (user) => { auth.hidden = !!user; form.hidden = out.hidden = !user; };
  async function account(body) {
    try {
      const res = await fetch('/hub/account', body ? { method: 'POST', headers: HEAD, body: JSON.stringify(body) } : { headers: HEAD, cache: 'no-store' });
      const data = await res.json();
      if (!res.ok) { note.textContent = data.error; return; }
      note.textContent = ''; auth.reset(); signed(data.user);
    } catch { note.textContent = 'Accounts are unavailable right now.'; }
  }
  auth.addEventListener('submit', (e) => {
    e.preventDefault();
    account({ action: e.submitter?.value || 'login', name: auth.elements.name.value, password: auth.elements.password.value });
  });
  out.addEventListener('click', () => account({ action: 'logout' }));

  async function refresh() {
    clearTimeout(timer);
    if (panel.hidden || busy) return;
    busy = true;
    try {
      const res = await fetch(`/hub/chat?boot=${boot}&after=${last}`, { headers: HEAD, cache: 'no-store' });
      if (!res.ok) throw new Error();
      const data = await res.json();
      if (data.boot !== boot) { boot = data.boot; last = 0; list.textContent = ''; }
      const bottom = list.scrollHeight - list.scrollTop - list.clientHeight < 40;
      for (const m of data.messages) {
        if (m.id <= last) continue;
        const li = document.createElement('li'), who = document.createElement('b');
        who.textContent = m.name;
        li.append(who, document.createTextNode(m.text)); // text only, never HTML
        list.append(li); last = m.id;
      }
      while (list.children.length > 100) list.firstChild.remove();
      if (bottom) list.scrollTop = list.scrollHeight;
    } catch { note.textContent = 'Chat is unavailable right now.'; }
    busy = false;
    if (!panel.hidden) timer = setTimeout(refresh, document.hidden ? 15000 : 3000);
  }

  button.addEventListener('click', () => {
    panel.hidden = !panel.hidden;
    button.setAttribute('aria-expanded', String(!panel.hidden));
    if (!panel.hidden) account();
    refresh();
  });
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const text = form.text.value.trim();
    if (!text) return;
    try {
      const res = await fetch('/hub/chat', { method: 'POST', headers: { ...HEAD, 'content-type': 'application/json' },
        body: JSON.stringify({ text }) });
      if (!res.ok) { note.textContent = (await res.json()).error; if (res.status === 401) signed(''); return; }
      note.textContent = '';
      form.text.value = '';
      refresh();
    } catch { note.textContent = 'Message not sent.'; }
  });
  document.head.append(style);
  document.body.append(panel, button);
})();
