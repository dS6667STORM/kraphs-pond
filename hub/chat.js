/* Pond chat: channel-style panel with stickers, GIFs and a sign-in screen. */
(() => {
  'use strict';
  if (!/^https?:$/.test(location.protocol)) return;
  const HEAD = { 'x-pond-chat': '1' };
  const CH = ['general', 'games', 'movies', 'music', 'memes', 'help', 'random'];
  let ch = 0, all = [], key = '', boot = '', last = 0, timer = 0, busy = false, user = '', prev = null, mode = 'login';

  // Stickers are drawn here, so nothing is loaded from another site.
  const frog = (extra, eyes) => `<svg viewBox="0 0 100 100" aria-hidden="true"><ellipse cx="50" cy="62" rx="40" ry="30" fill="#6fcf78"/><circle cx="30" cy="36" r="15" fill="#6fcf78"/><circle cx="70" cy="36" r="15" fill="#6fcf78"/><ellipse cx="50" cy="75" rx="23" ry="15" fill="#e8f8c8"/>${eyes || '<circle cx="30" cy="36" r="9" fill="#fff"/><circle cx="70" cy="36" r="9" fill="#fff"/><circle cx="31" cy="37" r="5" fill="#14211a"/><circle cx="69" cy="37" r="5" fill="#14211a"/>'}<circle cx="19" cy="58" r="5" fill="#ffa0a0"/><circle cx="81" cy="58" r="5" fill="#ffa0a0"/>${extra}</svg>`;
  const smile = '<path d="M38 54q12 11 24 0" fill="none" stroke="#266e3e" stroke-width="4" stroke-linecap="round"/>';
  const STICKERS = {
    hi: frog(smile + '<circle cx="92" cy="40" r="8" fill="#6fcf78"/><path d="M84 20l6 8M96 22v9" stroke="#fff" stroke-width="3" stroke-linecap="round"/>'),
    love: frog(smile, '<path d="M30 46C10 34 20 20 30 30C40 20 50 34 30 46ZM70 46C50 34 60 20 70 30C80 20 90 34 70 46Z" fill="#ff5c8a"/>'),
    cool: frog(smile + '<path d="M14 30h72v6q-4 14-18 12t-16-14h-4q-2 12-16 14t-18-12z" fill="#101418"/>'),
    sad: frog('<path d="M39 62q11-10 22 0" fill="none" stroke="#266e3e" stroke-width="4" stroke-linecap="round"/><path d="M24 45q-8 14 0 16t0-16z" fill="#7cc8ff"/>'),
    wow: frog('<ellipse cx="50" cy="58" rx="8" ry="10" fill="#266e3e"/>'),
    gg: frog(smile + '<rect x="27" y="70" width="46" height="25" rx="8" fill="#ffd166"/><text x="50" y="89" font-size="20" font-weight="800" text-anchor="middle" fill="#3b2a00">GG</text>'),
  };
  const GIFS = ['hop', 'party', 'sleep', 'rain'];
  const EMOJI = ['😀', '😂', '😍', '😎', '😭', '😡', '👍', '👎', '🔥', '🎉', '🐸', '💚'];

  const style = document.createElement('style');
  style.textContent = `
#pc-btn,#pc{position:fixed;right:16px;z-index:9000;font:400 15px/1.4 Inter,system-ui,sans-serif;color:#dbe6df}
#pc-btn{bottom:calc(86px + env(safe-area-inset-bottom));border:0;border-radius:18px;padding:13px 22px;font-weight:700;color:#04210f;background:var(--accent,#4ade80);box-shadow:0 8px 24px #0006;cursor:pointer}
#pc{bottom:calc(142px + env(safe-area-inset-bottom));width:min(520px,calc(100vw - 32px));height:min(600px,calc(100vh - 170px));border-radius:12px;display:flex;overflow:hidden;background:#2b312e;box-shadow:0 24px 60px #000a;text-align:left}
#pc *{box-sizing:border-box}#pc[hidden],#pc [hidden]{display:none!important}
#pc button,#pc input{font:inherit;color:inherit;border:0;margin:0}#pc button{cursor:pointer;background:none}
#pc :focus-visible{outline:2px solid var(--accent,#4ade80)}
#pc nav button{font-size:13px;width:100%;text-align:left;padding:6px 8px;border-radius:6px;color:#8fa298}#pc nav button.on{background:#ffffff18;color:#fff}
#pc .tray.giphy{display:block;height:260px}#pc .tray .q{width:100%;background:#1a1f1c;border-radius:8px;padding:8px}#pc .tray .hits{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;padding:8px 0}
#pc nav{width:108px;padding-inline:6px!important;background:#1a1f1c;display:flex;flex-direction:column;align-items:center;padding:10px 0;gap:8px}
#pc nav div{width:44px;height:44px;border-radius:15px;background:#3f7d55;display:grid;place-items:center;font-size:24px}
#pc .main{flex:1;min-width:0;display:flex;flex-direction:column}
#pc header{display:flex;align-items:center;gap:8px;padding:11px 14px;font-weight:700;box-shadow:0 1px 3px #0007}
#pc header i{color:#80928a;font-style:normal;font-size:20px}#pc header span{flex:1}
#pc header button{color:#a9b9b0;font-size:13px}
#pc ol{flex:1;overflow-y:auto;margin:0;padding:8px 0;list-style:none;overflow-wrap:anywhere}
#pc li{display:grid;grid-template-columns:40px 1fr;column-gap:12px;padding:1px 14px}#pc li.first{margin-top:14px}#pc li:hover{background:#0002}
#pc li>div{grid-column:2}#pc .av{width:40px;height:40px;border-radius:50%;display:grid;place-items:center;font-weight:700;color:#fff;grid-column:1;grid-row:span 2}
#pc li b{font-weight:600;margin-right:8px}#pc time{font-size:11px;color:#80928a}
#pc li svg{width:110px;height:110px}#pc li img{width:220px;max-width:100%;border-radius:8px;display:block;margin-top:4px}
#pc .empty{padding:20px 16px;color:#a9b9b0}
#pc form[data-say]{margin:4px 12px 12px;display:flex;align-items:center;gap:4px;background:#384039;border-radius:10px;padding:4px 8px}
#pc form[data-say] input{flex:1;min-width:0;background:none;padding:9px 4px;outline:0}
#pc form[data-say] button{padding:5px 7px;border-radius:6px;font-weight:800;font-size:13px}#pc form[data-say] button:hover{background:#0003}
#pc .tray{margin:0 12px;background:#222724;border-radius:10px;padding:8px;display:grid;grid-template-columns:repeat(3,1fr);gap:6px;max-height:210px;overflow-y:auto}
#pc .tray button{padding:4px;border-radius:8px;font-size:28px}#pc .tray button:hover{background:#ffffff14}
#pc .tray svg{width:74px;height:74px}#pc .tray img{width:100%;border-radius:6px;display:block}
#pc small{padding:0 14px;color:#ffaca0;font-size:13px}#pc small:not(:empty){padding-bottom:8px}
#pc .auth>*{flex:none}#pc .auth{flex:1;overflow-y:auto;padding:12px 20px;display:flex;flex-direction:column;justify-content:safe center;gap:9px;background:radial-gradient(circle at 50% 0,#2f5c41,#2b312e 65%)}
#pc .auth svg{width:60px;height:60px;align-self:center;flex:none}
#pc h3{margin:0;text-align:center;font-size:22px;color:#fff}#pc p{margin:0;text-align:center;color:#a9b9b0;font-size:13px}
#pc .tabs{display:flex;background:#1a1f1c;border-radius:10px;padding:4px}
#pc .tabs button{flex:1;padding:8px;border-radius:7px;font-weight:600}#pc .tabs button[aria-pressed=true]{background:#3f7d55;color:#fff}
#pc label{display:grid;gap:5px;font-size:12px;font-weight:700;color:#b9c9c0;text-transform:uppercase}
#pc label input{background:#1a1f1c;border-radius:8px;padding:11px 12px;width:100%;text-transform:none;font-size:15px;font-weight:400}
#pc label.show{display:flex;align-items:center;gap:7px;text-transform:none;font-weight:400}#pc label.show input{width:auto}
#pc .go{background:var(--accent,#4ade80);color:#04210f;font-weight:700;padding:12px;border-radius:8px}
@media(max-width:520px){#pc nav{width:92px}}
@media(min-width:900px){body.pc-open #page-browser.active{padding-right:536px}body.pc-open:has(#page-browser.active) #pc{top:8px;bottom:8px;right:8px;height:auto}}
#pc-btn[hidden]{display:none}
body.pc-app #pc .auth>*{width:min(400px,100%);align-self:center}body.pc-app #pc{inset:0;width:100vw;height:100dvh;border-radius:0;z-index:9500}
#pc{background:linear-gradient(160deg,#10231b,#0c1813 60%,#0a1511);border:1px solid #7dffb022}
#pc nav{width:200px;background:#08120e;border-right:1px solid #7dffb018;align-items:stretch;gap:4px;padding:14px 10px!important}
#pc nav div{width:auto;height:auto;display:flex;align-items:center;justify-content:flex-start;gap:10px;background:none;padding:4px 8px 14px;border-bottom:1px solid #ffffff14;margin-bottom:8px}
#pc nav div::after{content:'Karph’s Pond';font:700 16px system-ui;color:#eafff2}
#pc nav button{font-size:15px;padding:9px 12px;border-radius:10px;transition:.15s}#pc nav button:hover{background:#7dffb012;color:#eafff2}
#pc nav button.on{background:linear-gradient(90deg,#4ade8038,#4ade8010);box-shadow:inset 3px 0 var(--accent,#4ade80);font-weight:700}
#pc header{padding:16px 22px;font-size:17px;box-shadow:none;border-bottom:1px solid #7dffb018;background:#0e1d17cc}
#pc header button{padding:6px 12px;border-radius:999px;background:#ffffff0d}
#pc ol{padding:16px 0}#pc li{padding:2px 22px}#pc li.first{margin-top:18px}#pc li:hover{background:#7dffb00a}
#pc .av{width:42px;height:42px;border-radius:14px;box-shadow:0 4px 12px #0007}
#pc li>div:not(.av){line-height:1.55}
#pc li img{width:280px;border-radius:14px;border:1px solid #7dffb022}
#pc form[data-say]{margin:6px 18px 18px;padding:7px 8px 7px 12px;border-radius:999px;background:#142a20;border:1px solid #7dffb030}
#pc form[data-say]:focus-within{border-color:var(--accent,#4ade80);box-shadow:0 0 0 3px #4ade8026}
#pc form[data-say] button{border-radius:999px;padding:8px 12px}
#pc form[data-say] button:last-child{background:var(--accent,#4ade80);color:#04210f;padding:9px 20px}
#pc .tray{background:#0f2018;border:1px solid #7dffb022;margin:0 18px;border-radius:18px}
@media(max-width:620px){#pc nav{width:104px}#pc nav div::after{content:none}}
#pc{background:#14241c;border:0}
#pc nav{width:232px;background:#0e1a14;border:0}
#pc nav h4{margin:10px 8px 2px;font:700 11px system-ui;letter-spacing:.08em;color:#7f968a}
#pc nav button{border-radius:5px;padding:7px 10px;color:#94ab9f}#pc nav button::before{content:'# ';color:#647a6f;font-size:19px}
#pc nav button.on{background:#ffffff1a;box-shadow:none}
#pc nav div::after{content:'Karph’s Pond'}#pc nav .me::after{content:none}
#pc nav .me{margin:auto -10px -14px;padding:10px 12px;background:#0a130f;display:flex;align-items:center;gap:9px;font-weight:700;color:#eafff2}
#pc .me i{flex:none;width:34px;height:34px;border-radius:50%;background:#3f9d63;display:grid;place-items:center;font-style:normal;position:relative}
#pc .me i::after{content:'';position:absolute;right:-1px;bottom:-1px;width:9px;height:9px;border-radius:50%;background:var(--accent,#4ade80);border:2px solid #0a130f}
#pc .me span{overflow:hidden;text-overflow:ellipsis}
#pc .main{background:#16271f}
#pc header{background:#16271f;border-bottom:1px solid #00000055;box-shadow:0 1px 4px #0005}
#pc .av{border-radius:50%}#pc li:hover{background:#00000026}
#pc li img{width:auto;max-width:min(380px,100%);max-height:280px;border-radius:8px;border:0}
#pc form[data-say]{border-radius:10px;background:#22382c;border-color:transparent;padding:8px 10px}
#pc form[data-say] button{border-radius:6px}
#pc .tray{margin:0 18px;border-radius:10px;background:#0e1a14;box-shadow:0 12px 32px #0009}
#pc .tray.giphy{display:flex;flex-direction:column;height:min(440px,52vh);max-height:none;overflow:hidden}
#pc .tray .q{flex:none}
#pc .tray .chips{display:flex;flex:none;gap:6px;overflow-x:auto;padding:8px 0}
#pc .tray .chips button{flex:none;font-size:13px;font-weight:600;padding:6px 12px;border-radius:999px;background:#ffffff14}
#pc .tray .hits{display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));grid-auto-rows:120px;align-content:start;gap:6px;flex:1;min-height:0;overflow-y:auto;padding:0}
#pc .tray .hits button{padding:0;height:120px;overflow:hidden}
#pc .tray .hits button>div{height:100%}#pc .tray .hits img{width:100%;height:100%;max-height:none;object-fit:cover;margin:0}
#pc .members{width:200px;flex:none;overflow-y:auto;padding:12px 10px;background:#0e1a14d9}
#pc .members h4{margin:4px 6px 8px;font:700 11px system-ui;letter-spacing:.08em;color:#7f968a}
#pc .members div{display:flex;align-items:center;gap:9px;padding:5px 6px;border-radius:6px;font-weight:600;overflow:hidden;white-space:nowrap}
#pc .members i{flex:none;width:30px;height:30px;border-radius:50%;display:grid;place-items:center;font-style:normal;color:#fff}
body:not(.pc-app) #pc .members{display:none}@media(max-width:899px){#pc .members{display:none}}
body.pc-app #pc{background:#07140f66}body.pc-app #pc nav{background:#08140ee0}body.pc-app #pc .main{background:#0c1a13b8}body.pc-app #pc header{background:#0c1a13cc}
#pc .tray p{flex:none;padding-top:4px}
body.pc-app #pc{background:#14241cd9}body.pc-app #pc .main{background:#16271fc4}#pc .auth{background:radial-gradient(circle at 50% 0,#2f5c4199,transparent 65%)}
@media(max-width:620px){#pc nav{width:104px;padding-inline:6px!important}#pc nav button{font-size:13px;padding:7px 4px;white-space:nowrap}#pc nav button::before{font-size:14px}#pc nav .me{margin-inline:-6px}#pc .me span,#pc nav h4{display:none}#pc nav div::after{content:none}
#pc form[data-say]{margin-inline:8px;gap:0;padding-inline:4px}#pc form[data-say] button{padding:7px 6px}#pc form[data-say] button:last-child{padding:8px 11px}#pc .tray{margin-inline:8px}}
#pc li.first{margin-top:20px}#pc li b{font-size:15.5px}#pc .av{box-shadow:0 0 0 2px #ffffff14}
#pc header{min-height:58px;font-size:17px}#pc header i{color:var(--accent,#4ade80)}
#pc nav button{transition:background .15s,transform .15s}#pc nav button:hover{transform:translateX(3px)}#pc nav button.on{background:color-mix(in srgb,var(--accent,#4ade80) 24%,transparent);color:#fff}
#pc form[data-say]{border:1px solid #ffffff1f;border-radius:16px;box-shadow:0 8px 24px #0006}#pc form[data-say]:focus-within{border-color:var(--accent,#4ade80)}
#pc ol::-webkit-scrollbar{width:8px}#pc ol::-webkit-scrollbar-thumb{background:#ffffff26;border-radius:8px}`;

  const button = document.createElement('button');
  button.id = 'pc-btn'; button.type = 'button'; button.textContent = 'Chat';
  button.setAttribute('aria-expanded', 'false');
  const panel = document.createElement('section');
  panel.id = 'pc'; panel.hidden = true; panel.setAttribute('aria-label', 'Pond chat');
  panel.innerHTML = `<nav aria-label="Channels"><div aria-hidden="true">🐸</div></nav><div class="main">
<header><i>#</i><span data-title>general</span><button type="button" data-out hidden>Sign out</button><button type="button" data-close aria-label="Close chat">✕</button></header>
<form class="auth" data-auth>${frog(smile)}<h3></h3><p>Chat with everyone at the Pond.</p>
<div class="tabs"><button type="button" data-mode="login">Log in</button><button type="button" data-mode="signup">Register</button></div>
<label>Username<input name="name" maxlength="16" pattern="\\w{3,16}" title="3 to 16 letters, numbers or _" placeholder="Not your real name" autocomplete="username" required></label>
<label>Password<input name="password" type="password" minlength="8" maxlength="100" placeholder="At least 8 characters" required></label>
<label class="show"><input type="checkbox" data-show> Show password</label>
<p data-warn>Use a password you don't use anywhere else.</p><button class="go"></button></form>
<ol aria-live="polite"></ol><div class="tray" hidden></div>
<form data-say><button type="button" data-tray="gif">GIF</button><button type="button" data-tray="sticker">Sticker</button><input name="text" maxlength="300" placeholder="Message #general" autocomplete="off" aria-label="Message"><button type="button" data-tray="emoji" aria-label="Emoji">🙂</button><button>Send</button></form>
<small role="status"></small></div><aside class="members" aria-label="Online"></aside>`;

  const $ = (q) => panel.querySelector(q);
  const list = $('ol'), auth = $('[data-auth]'), form = $('[data-say]'), tray = $('.tray'), note = $('small'), out = $('[data-out]');
  const paint = () => {
    prev = null; list.innerHTML = '';
    for (const m of all) if (m.c === ch) add(m);
    if (!list.children.length) list.innerHTML = `<li class="empty">Welcome to #${CH[ch]}. Say hi!</li>`;
    list.scrollTop = list.scrollHeight;
  };
  CH.forEach((n, i) => {
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = n; b.className = i ? '' : 'on';
    b.onclick = () => {
      ch = i; $('[data-title]').textContent = n; form.elements.text.placeholder = `Message #${n}`;
      for (const x of $('nav').querySelectorAll('button')) x.classList.toggle('on', x === b);
      paint();
    };
    $('nav').append(b);
  });
  const label = document.createElement('h4');
  label.textContent = 'TEXT CHANNELS'; $('nav div').after(label);
  const me = document.createElement('div');
  me.className = 'me'; me.hidden = true; me.append(document.createElement('i'), document.createElement('span'));
  me.style.cursor = 'pointer'; me.title = 'Your profile'; me.onclick = () => window.pondProfile?.();
  $('nav').append(me);
  const setMode = (m) => {
    mode = m; note.textContent = '';
    for (const b of panel.querySelectorAll('[data-mode]')) b.setAttribute('aria-pressed', String(b.dataset.mode === m));
    $('h3').textContent = m === 'login' ? 'Welcome back!' : 'Join the Pond';
    $('.go').textContent = m === 'login' ? 'Log in' : 'Create account';
    auth.elements.password.autocomplete = m === 'login' ? 'current-password' : 'new-password';
  };
  const signed = (name) => {
    $('.members').hidden = true;
    me.hidden = !name; me.firstChild.textContent = name ? name[0].toUpperCase() : ''; me.lastChild.textContent = name || '';
    user = name; auth.hidden = !!name; list.hidden = form.hidden = out.hidden = !name; tray.hidden = true;
    if (name) list.scrollTop = list.scrollHeight;
  };
  async function account(body) {
    try {
      const res = await fetch('/hub/account', body ? { method: 'POST', headers: HEAD, body: JSON.stringify(body) } : { headers: HEAD, cache: 'no-store' });
      const data = await res.json();
      if (!res.ok) { note.textContent = data.error; return; }
      note.textContent = ''; auth.reset(); auth.elements.password.type = 'password'; signed(data.user);
    } catch { note.textContent = 'Accounts are unavailable right now.'; }
  }

  // A sticker or GIF travels as a short code. Only known names turn into pictures.
  function content(text) {
    const box = document.createElement('div');
    const g = /^:giphy_([A-Za-z0-9]+):$/.exec(text);
    if (g) {
      const img = document.createElement('img');
      img.src = `https://media.giphy.com/media/${g[1]}/200w.gif`; img.alt = 'GIF'; img.loading = 'lazy';
      img.referrerPolicy = 'no-referrer'; box.append(img); return box;
    }
    const [, kind, name] = /^:(sticker|gif)_([a-z]+):$/.exec(text) || [];
    if (kind === 'sticker' && Object.hasOwn(STICKERS, name)) box.innerHTML = STICKERS[name];
    else if (kind === 'gif' && GIFS.includes(name)) {
      const img = document.createElement('img');
      img.src = `/hub/media/chat/${name}.gif`; img.alt = `${name} GIF`; img.width = 220; img.height = 165;
      box.append(img);
    } else box.textContent = text; // text only, never HTML
    return box;
  }
  function add(m) {
    const li = document.createElement('li');
    const at = new Date(m.at);
    if (!prev || prev.name !== m.name || m.at - prev.at > 300000) {
      li.className = 'first';
      const av = document.createElement('span'), head = document.createElement('div');
      const who = document.createElement('b'), when = document.createElement('time');
      const hue = [...m.name].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 360, 7);
      av.className = 'av'; av.style.background = `hsl(${hue} 45% 45%)`; av.textContent = m.name[0].toUpperCase();
      av.style.position = 'relative'; const d = window.pondDeco?.(window.pondDecos?.[m.name]); if (d) av.append(d);
      who.textContent = m.name; who.style.cursor = 'pointer'; who.onmouseenter = () => { who.title = window.pondBios?.[m.name] || 'No bio yet'; }; who.onclick = () => window.pondProfile?.(m.name); who.style.color = `hsl(${hue} 70% 72%)`;
      when.textContent = at.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
      head.append(who, when); li.append(av, head);
    }
    const day = new Date(m.at).toDateString();
    if (list.dataset.day !== day || !list.querySelector('.v3-day')) {
      list.dataset.day = day;
      list.append(Object.assign(document.createElement('li'), { className: 'v3-day', textContent: at.toLocaleDateString([], { month: 'long', day: 'numeric', year: 'numeric' }) }));
    }
    const reply = Object.assign(document.createElement('button'), { type: 'button', className: 'v3-reply', textContent: '↩ Reply' });
    reply.onclick = () => { const i = form.elements.text; i.value = `@${m.name} ${i.value}`.slice(0, 300); i.focus(); };
    if (Date.now() - m.at < 5000) li.classList.add('v3-new');
    li.append(content(m.text), reply); list.append(li); prev = m;
  }

  async function refresh() {
    clearTimeout(timer);
    if (panel.hidden || busy) return;
    busy = true;
    try {
      const res = await fetch(`/hub/chat?boot=${boot}&after=${last}`, { headers: HEAD, cache: 'no-store' });
      if (!res.ok) throw new Error();
      const data = await res.json();
      key = data.giphy || '';
      window.pondBios = data.bios || {}; window.pondDecos = data.decos;
      const members = $('.members'), names = user ? data.online || [] : [];
      members.hidden = !names.length;
      members.replaceChildren(Object.assign(document.createElement('h4'), { textContent: `ONLINE — ${names.length}` }), ...names.map((n) => {
        const row = document.createElement('div'), av = document.createElement('i');
        av.textContent = n[0].toUpperCase(); av.style.background = `hsl(${[...n].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 360, 7)} 45% 45%)`;
        row.append(av, n); row.style.cursor = 'pointer'; row.onclick = () => window.pondProfile?.(n); return row;
      }));
      const fresh = data.boot !== boot;
      if (fresh) { boot = data.boot; last = 0; all = []; }
      const bottom = list.scrollHeight - list.scrollTop - list.clientHeight < 60;
      for (const m of data.messages) {
        if (m.id <= last) continue;
        all.push(m); last = m.id;
        if (!fresh && m.c === ch) { list.querySelector('.empty')?.remove(); add(m); }
      }
      all = all.slice(-700);
      if (fresh) paint(); else if (bottom) list.scrollTop = list.scrollHeight;
    } catch { note.textContent = 'Chat is unavailable right now.'; }
    busy = false;
    if (!panel.hidden) timer = setTimeout(refresh, document.hidden ? 15000 : 3000);
  }
  async function say(text) {
    try {
      const res = await fetch('/hub/chat', { method: 'POST', headers: { ...HEAD, 'content-type': 'application/json' }, body: JSON.stringify({ text, c: ch }) });
      if (!res.ok) { note.textContent = (await res.json()).error; if (res.status === 401) signed(''); return false; }
      note.textContent = ''; tray.hidden = true; refresh(); return true;
    } catch { note.textContent = 'Message not sent.'; return false; }
  }
  function openTray(kind) {
    if (!tray.hidden && tray.dataset.kind === kind) { tray.hidden = true; return; }
    tray.dataset.kind = kind; tray.hidden = false; tray.textContent = '';
    tray.classList.toggle('giphy', kind === 'gif' && !!key);
    if (kind === 'gif' && key) return gifSearch();
    for (const item of kind === 'emoji' ? EMOJI : kind === 'gif' ? GIFS : Object.keys(STICKERS)) {
      const b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('aria-label', item);
      if (kind === 'emoji') { b.textContent = item; b.onclick = () => { form.elements.text.value += item; form.elements.text.focus(); }; }
      else { b.append(content(`:${kind}_${item}:`)); b.onclick = () => say(`:${kind}_${item}:`); }
      tray.append(b);
    }
  }
  // GIF picker: search or tap a topic, then keep scrolling to load more.
  let term = '', offset = 0, loading = false, ended = false, round = 0;
  async function more() {
    const grid = tray.querySelector('.hits');
    if (!grid || loading || ended) return;
    loading = true;
    const mine = round;
    try {
      const u = `https://api.giphy.com/v1/gifs/${term ? 'search' : 'trending'}?api_key=${encodeURIComponent(key)}&limit=30&offset=${offset}&rating=g&q=${encodeURIComponent(term)}`;
      const res = await fetch(u, { referrerPolicy: 'no-referrer' });
      if (!res.ok) throw new Error();
      const { data } = await res.json();
      if (mine !== round) return;
      offset += data.length; ended = data.length < 30;
      for (const d of data) {
        const b = document.createElement('button');
        b.type = 'button'; b.setAttribute('aria-label', d.title || 'GIF');
        b.append(content(`:giphy_${d.id}:`)); b.onclick = () => say(`:giphy_${d.id}:`);
        grid.append(b);
      }
    } catch { if (mine === round) note.textContent = 'GIF search is unavailable right now.'; }
    if (mine === round) loading = false;
  }
  function search(q) {
    const grid = tray.querySelector('.hits');
    if (!grid) return;
    term = q; offset = 0; loading = ended = false; round++; grid.textContent = ''; grid.scrollTop = 0;
    more();
  }
  function gifSearch() {
    const input = document.createElement('input'), chips = document.createElement('div'), grid = document.createElement('div'), by = document.createElement('p');
    input.placeholder = 'Search GIPHY'; input.className = 'q'; chips.className = 'chips'; grid.className = 'hits'; by.textContent = 'Powered by GIPHY';
    let wait;
    input.oninput = () => { clearTimeout(wait); wait = setTimeout(() => search(input.value.trim()), 500); };
    for (const word of ['trending', 'frog', 'lol', 'hi', 'gg', 'dance', 'cat', 'wow', 'sad', 'love', 'party', 'bye']) {
      const b = document.createElement('button');
      b.type = 'button'; b.textContent = word;
      b.onclick = () => { clearTimeout(wait); input.value = word === 'trending' ? '' : word; search(input.value); };
      chips.append(b);
    }
    grid.onscroll = () => { if (grid.scrollHeight - grid.scrollTop - grid.clientHeight < 300) more(); };
    tray.append(input, chips, grid, by); search('');
  }
  const toggle = (open) => {
    panel.hidden = !open; button.hidden = open;
    button.setAttribute('aria-expanded', String(open));
    document.body.classList.toggle('pc-open', open);
    if (open) account();
    refresh();
  };

  button.addEventListener('click', () => toggle(true));
  $('[data-close]').addEventListener('click', () => toggle(false));
  for (const b of panel.querySelectorAll('[data-mode]')) b.addEventListener('click', () => setMode(b.dataset.mode));
  for (const b of panel.querySelectorAll('[data-tray]')) b.addEventListener('click', () => openTray(b.dataset.tray));
  $('[data-show]').addEventListener('change', (e) => { auth.elements.password.type = e.target.checked ? 'text' : 'password'; });
  auth.addEventListener('submit', (e) => { e.preventDefault(); account({ action: mode, name: auth.elements.name.value, password: auth.elements.password.value }); });
  out.addEventListener('click', () => account({ action: 'logout' }));
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const text = form.elements.text.value.trim();
    if (text && await say(text)) form.elements.text.value = '';
  });
  const back = document.createElement('button');
  back.id = 'pond-back'; back.type = 'button'; back.textContent = '← Pond';
  back.onclick = () => document.querySelector('[data-page="home"]')?.click();
  document.body.append(back);
  try { const a = localStorage.getItem('pond-accent'); if (a) document.documentElement.style.setProperty('--accent', a); } catch {}
  setMode('login'); signed('');

  // Chat is its own app at /?chat. The rail's Chat button opens it.
  const inChat = new URLSearchParams(location.search).has('chat');
  document.head.append(style);
  document.body.append(panel, button);
  if (inChat) {
    document.title = 'Pond Chat';
    const link = document.querySelector('link[rel="manifest"]');
    if (link) link.href = '/hub/chat.webmanifest';
    document.body.classList.add('pc-app');
    toggle(true); button.hidden = true;
    $('[data-close]').onclick = () => { location.href = '/'; };
  } else {
    button.hidden = true;
  }
})();
