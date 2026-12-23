/* Frog AI: a ChatGPT-style panel in Pond green. */
(() => {
  'use strict';
  if (!/^https?:$/.test(location.protocol)) return;
  const style = document.createElement('style');
  style.textContent = `
#ai-btn{position:fixed;left:16px;bottom:calc(86px + env(safe-area-inset-bottom));z-index:9000;border:0;border-radius:18px;padding:13px 22px;font:700 15px system-ui;color:#04210f;background:#4ade80;cursor:pointer}
#ai{position:fixed;inset:0;z-index:9500;display:flex;flex-direction:column;background:#10261a;color:#ecf8f0;font:16px/1.65 system-ui,sans-serif}
#ai[hidden]{display:none}#ai *{box-sizing:border-box}#ai header{display:flex;justify-content:space-between;padding:10px 16px}
#ai button{font:inherit;cursor:pointer;border:0;border-radius:18px;padding:6px 14px;background:#1d3b2a;color:inherit}
#ai-log{flex:1;overflow:auto;padding:16px}#ai-log>*{max-width:760px;margin:0 auto 18px;white-space:pre-wrap;overflow-wrap:anywhere}
#ai-log .user{background:#1d3b2a;border-radius:20px;padding:10px 18px;width:fit-content;margin-right:max(0px,calc(50% - 380px))}
#ai-log .hi{text-align:center;font-size:28px;margin-top:20vh}
#ai form{display:flex;gap:8px;width:min(792px,100% - 24px);margin:0 auto calc(12px + env(safe-area-inset-bottom));padding:8px;border-radius:28px;background:#1d3b2a}
#ai input{flex:1;min-width:0;border:0;outline:0;background:none;color:inherit;font:inherit;padding:0 12px}#ai form button{background:#4ade80;color:#04210f}`;
  document.head.append(style);
  document.body.insertAdjacentHTML('beforeend', '<button id="ai-btn">🐸 Ask AI</button><div id="ai" hidden role="dialog" aria-label="Frog AI"><header><button id="ai-new">New chat</button><button id="ai-x">Close</button></header><div id="ai-log" aria-live="polite"></div><form><input placeholder="Ask anything" aria-label="Message" maxlength="2000"><button>Send</button></form></div>');
  const $ = (id) => document.getElementById(id), panel = $('ai'), log = $('ai-log'), form = panel.querySelector('form'), input = form.querySelector('input');
  let messages = [], busy = null;
  const add = (cls, text) => { const d = document.createElement('div'); d.className = cls; d.textContent = text; log.append(d); log.scrollTop = 1e9; return d; };
  const fresh = () => { busy?.abort(); busy = null; messages = []; log.replaceChildren(); add('hi', '🐸 What can I help with?'); };
  $('ai-btn').onclick = () => { panel.hidden = false; input.focus(); };
  $('ai-x').onclick = () => { panel.hidden = true; };
  $('ai-new').onclick = fresh;
  // Keep typing inside the panel from triggering the page's own shortcuts
  panel.onkeydown = (e) => { e.stopPropagation(); if (e.key === 'Escape') panel.hidden = true; };
  form.onsubmit = async (e) => {
    e.preventDefault();
    const text = input.value.trim();
    if (!text || busy) return;
    log.querySelector('.hi')?.remove();
    input.value = ''; add('user', text);
    const asked = [...messages.slice(-8), { role: 'user', content: text }], out = add('assistant', '🐸 …'), mine = busy = new AbortController();
    let answer = '', buf = '';
    try {
      const r = await fetch('/hub/ai', { method: 'POST', signal: mine.signal, headers: { 'content-type': 'application/json', 'x-pond-chat': '1' }, body: JSON.stringify({ messages: asked }) });
      if (!r.ok) throw Error((await r.json()).error);
      for await (const part of r.body.pipeThrough(new TextDecoderStream())) {
        buf += part;
        const lines = buf.split('\n'); buf = lines.pop();
        for (const l of lines) {
          if (!l.startsWith('data:') || l.includes('[DONE]')) continue;
          answer += JSON.parse(l.slice(5)).choices?.[0]?.delta?.content || '';
          out.textContent = answer; log.scrollTop = 1e9;
        }
      }
      if (!answer) throw Error('No answer came back.');
      messages = [...asked, { role: 'assistant', content: answer }];
    } catch (err) { out.textContent = answer + '\n' + err.message; }
    if (busy === mine) busy = null;
  };
  fresh();
})();
