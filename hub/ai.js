/* Frog AI: ChatGPT-style screen, opened by the sparkle button in the side rail. */
(() => {
  'use strict';
  if (!/^https?:$/.test(location.protocol)) return;
  const style = document.createElement('style');
  style.textContent = `
#ai{position:fixed;inset:0;z-index:9500;display:flex;background:#10261a;color:#ecf8f0;font:15px/1.65 system-ui,sans-serif}
#ai[hidden]{display:none}#ai *{box-sizing:border-box}
#ai button,#ai select{font:inherit;color:inherit;cursor:pointer;border:0;border-radius:10px;padding:8px 10px;background:none}#ai button:hover{background:#1d3b2a}#ai option{background:#10261a}
#ai aside{width:240px;flex:none;background:#0a1a11;padding:8px;overflow:auto}#ai aside button{display:block;width:100%;text-align:left;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#ai main{flex:1;min-width:0;display:flex;flex-direction:column}#ai header{display:flex;justify-content:space-between;padding:8px}
#ai-log{flex:1;overflow:auto;padding:16px}#ai-log>div{max-width:760px;margin:0 auto 24px;font-size:16px;line-height:1.75;overflow-wrap:anywhere}
#ai-log .user{width:fit-content;max-width:min(70%,760px);margin-right:max(0px,calc(50% - 380px));background:#1d3b2a;border-radius:22px;padding:10px 18px}
#ai-log pre{background:#06120c;border-radius:10px;padding:12px;overflow:auto;white-space:pre}
#ai main.new{justify-content:center}#ai .new #ai-log{flex:none;text-align:center;font-size:28px}#ai .new header{margin-bottom:auto}#ai .new form{margin-bottom:auto}
#ai form{display:flex;gap:8px;align-items:flex-end;width:min(792px,100% - 24px);margin:0 auto 14px;padding:8px;border-radius:28px;background:#1d3b2a}
#ai textarea{flex:1;min-width:0;border:0;outline:0;resize:none;background:none;color:inherit;font:16px/1.5 system-ui;padding:8px 12px;max-height:160px}
#ai-files{width:min(792px,100% - 24px);margin:0 auto}#ai form #ai-add{background:none;color:inherit;font-size:22px;padding:0}
#ai form button{width:40px;height:40px;border-radius:50%;background:#4ade80;color:#04210f}
#ai-log .p:empty{height:10px}#ai-log .h{font-weight:700;font-size:19px;margin:14px 0 6px}#ai-log .li{padding-left:28px;position:relative}#ai-log .li::before{content:attr(data-mark);position:absolute;left:6px}
#ai-log code{background:#1d3b2a;border-radius:5px;padding:1px 5px;font-size:14px}#ai-log pre{border:1px solid #2f5640;font:14px/1.6 ui-monospace,monospace;margin:4px 0 12px}
#ai button.copy{font-size:13px;opacity:.7;margin-right:6px}#ai form{border:1px solid #2f5640;box-shadow:0 10px 30px #0004}#ai form:focus-within{border-color:#4ade80}
#ai-ideas{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin-top:14px;font-size:14px}#ai #ai-ideas button{border:1px solid #2f5640;border-radius:20px}
@media(max-width:700px){#ai aside{display:none}#ai.side aside{display:block}}`;
  document.head.append(style);
  document.body.insertAdjacentHTML('beforeend', '<div id="ai" hidden role="dialog" aria-label="Frog AI"><aside><button id="ai-new">✎ New chat</button><div id="ai-list"></div></aside><main><header><span><button id="ai-side" aria-label="Chats">☰</button><select id="ai-model" aria-label="Model"></select><select id="ai-mode" aria-label="Speed"><option value="">⚡ Fast</option><option value="1">🧠 Thinking</option></select></span><button id="ai-x">✕ Close</button></header><div id="ai-log" aria-live="polite"></div><div id="ai-files"></div><form><button type="button" id="ai-add" aria-label="Attach">＋</button><input type="file" id="ai-pick" multiple hidden accept="image/*,text/*,.js,.json,.py,.md,.css,.html,.csv,.log"><textarea rows="1" placeholder="Ask anything" aria-label="Message" maxlength="4000"></textarea><button aria-label="Send">↑</button></form></main></div>');
  const $ = (id) => document.getElementById(id), panel = $('ai'), log = $('ai-log'), main = panel.querySelector('main');
  const form = panel.querySelector('form'), input = form.querySelector('textarea'), send = form.querySelector('[aria-label="Send"]'), pick = $('ai-model');
  const el = (tag, text = '', cls = '') => Object.assign(document.createElement(tag), { textContent: text, className: cls });
  let chats = [], cur = null, busy = null;
  try { chats = JSON.parse(localStorage.getItem('pond-ai') || '[]'); } catch {}
  const save = () => { try { localStorage.setItem('pond-ai', JSON.stringify(chats.slice(0, 30), (k, v) => (k === 'files' || k === 'parts' ? undefined : v))); } catch {} };
  // Small Markdown renderer. It only ever sets text, so a reply cannot inject HTML.
  const inline = (node, text) => text.split(/(`[^`\n]+`|\*\*[^*\n]+\*\*)/).forEach((t) => node.append(
    t.startsWith('`') && t.length > 1 ? el('code', t.slice(1, -1)) : t.startsWith('**') && t.length > 4 ? el('b', t.slice(2, -2)) : t));
  const copy = (label, text) => Object.assign(el('button', label, 'copy'), { type: 'button', onclick: (e) => { navigator.clipboard.writeText(text); e.target.textContent = 'Copied'; } });
  function show(node, text) {
    node.replaceChildren();
    text.split('```').forEach((block, i) => {
      if (i % 2) { const code = block.replace(/^[\w+-]*\n/, ''); node.append(copy('Copy code', code), el('pre', code)); return; }
      for (const line of block.trim().split('\n')) {
        const h = /^#{1,4} (.*)/.exec(line), li = /^\s*(?:[-*]|(\d+\.)) (.*)/.exec(line);
        const d = el('div', '', h ? 'h' : li ? 'li' : 'p');
        if (li) d.dataset.mark = li[1] || '•';
        inline(d, h ? h[1] : li ? li[2] : line); node.append(d);
      }
    });
  }
  const add = (role, text) => { const d = el('div', '', role); show(d, text); log.append(d); log.scrollTop = 1e9; return d; };
  function draw() {
    log.replaceChildren(); main.classList.toggle('new', !cur);
    if (cur) cur.messages.forEach((m, i) => {
      const d = add(m.role, m.content);
      if (m.role !== 'assistant') return;
      d.append(copy('Copy', m.content));
      if (i === cur.messages.length - 1) d.append(Object.assign(el('button', 'Regenerate', 'copy'), { onclick: () => { if (busy) return; cur.messages.pop(); const q = cur.messages.pop(); input.value = q.typed ?? q.content; files = q.files || []; chips(); form.requestSubmit(); } }));
    }); else {
      const ideas = el('div'); ideas.id = 'ai-ideas';
      for (const t of ['Explain something', 'Help me code', 'Write a story', 'Solve a problem']) ideas.append(Object.assign(el('button', t), { onclick: () => { input.value = t + ': '; input.focus(); } }));
      log.append(el('span', '🐸 What can I help with?'), ideas);
    }
    $('ai-list').replaceChildren(...chats.map((c) => Object.assign(el('button', c.title), { onclick: () => { if (busy) return; cur = c; panel.classList.remove('side'); draw(); } })));
  }
  // Attachments: pictures are shrunk before sending; other files are read as text
  let files = [];
  const chips = () => $('ai-files').replaceChildren(...files.map((x) => Object.assign(el('button', x.name + ' ✕'), { type: 'button', onclick: () => { files = files.filter((y) => y !== x); chips(); } })));
  async function attach(list) {
    for (const f of list) {
      try {
        if (files.length >= 4) break;
        if (f.type.startsWith('image/')) {
          const img = await createImageBitmap(f), k = Math.min(1, 1280 / Math.max(img.width, img.height));
          const c = Object.assign(document.createElement('canvas'), { width: Math.round(img.width * k), height: Math.round(img.height * k) });
          const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
          files.push({ name: f.name, url: c.toDataURL('image/jpeg', 0.8) });
        } else {
          const t = await f.text();
          if (t.length > 100000 || t.includes('\0')) alert(f.name + ': only images and smaller text files work.');
          else files.push({ name: f.name, text: t });
        }
      } catch { alert('Could not read ' + f.name); }
    }
    chips();
  }
  $('ai-add').onclick = () => $('ai-pick').click();
  $('ai-pick').onchange = (e) => { attach([...e.target.files]); e.target.value = ''; };
  input.onpaste = (e) => { if (e.clipboardData.files.length) { e.preventDefault(); attach([...e.clipboardData.files]); } };
  async function models() {
    const r = await fetch('/hub/ai', { headers: { 'x-pond-chat': '1' } }), data = await r.json();
    if (!r.ok) { if (!cur) log.textContent = data.error; return; }
    pick.replaceChildren(...data.models.map((m) => new Option(m, m)));
    pick.value = data.models.includes(localStorage.getItem('pond-ai-model')) ? localStorage.getItem('pond-ai-model') : data.model;
    if (!pick.value) pick.selectedIndex = 0;
  }
  window.pondAI = () => { panel.hidden = false; draw(); models().catch(() => {}); input.focus(); };
  pick.onchange = () => localStorage.setItem('pond-ai-model', pick.value);
  $('ai-x').onclick = () => { panel.hidden = true; };
  $('ai-side').onclick = () => panel.classList.toggle('side');
  $('ai-new').onclick = () => { if (busy) return; cur = null; panel.classList.remove('side'); draw(); };
  panel.onkeydown = (e) => { e.stopPropagation(); if (e.key === 'Escape') panel.hidden = true; };
  input.onkeydown = (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); form.requestSubmit(); } };
  form.onsubmit = async (e) => {
    e.preventDefault();
    if (busy) return busy.abort();
    const text = input.value.trim();
    if (!text && !files.length) return;
    if (!cur) { cur = { title: (text || files[0].name).slice(0, 40), messages: [] }; chats.unshift(cur); }
    const chat = cur;
    const shown = [text, ...files.map((x) => '📎 ' + x.name)].filter(Boolean).join('\n');
    const parts = [{ type: 'text', text: [text, ...files.filter((x) => x.text != null).map((x) => `File ${x.name}:\n${x.text}`)].join('\n\n') },
      ...files.filter((x) => x.url).map((x) => ({ type: 'image_url', image_url: { url: x.url } }))];
    const sent = files;
    chat.messages.push({ role: 'user', content: shown, typed: text, files: sent, parts: sent.length ? parts : undefined }); files = []; chips(); input.value = ''; draw();
    const out = add('assistant', '🐸 …'), stop = busy = new AbortController();
    send.textContent = '■';
    let answer = '', buf = '';
    try {
      const r = await fetch('/hub/ai', { method: 'POST', signal: stop.signal, headers: { 'content-type': 'application/json', 'x-pond-chat': '1' }, body: JSON.stringify({ model: pick.value, think: !!$('ai-mode').value, messages: chat.messages.slice(-21).map((m, i, all) => ({ role: m.role, content: m.parts && !all.slice(i + 1).some((x) => x.parts) ? m.parts : m.content })) }) });
      if (!r.ok) throw Error((await r.json()).error);
      for await (const part of r.body.pipeThrough(new TextDecoderStream())) {
        buf += part;
        const lines = buf.split('\n'); buf = lines.pop();
        for (const l of lines) {
          if (!l.startsWith('data:') || l.includes('[DONE]')) continue;
          answer += JSON.parse(l.slice(5)).choices?.[0]?.delta?.content || '';
          show(out, answer); log.scrollTop = 1e9;
        }
      }
      if (!answer) throw Error('No answer came back.');
    } catch (err) { show(out, answer + '\n' + (stop.signal.aborted ? 'Stopped.' : err.message)); }
    if (answer) chat.messages.push({ role: 'assistant', content: answer }); else chat.messages.pop();
    busy = null; send.textContent = '↑'; save(); if (cur === chat) draw();
    if (!answer) { input.value = text; files = sent; chips(); log.append(out); }
  };
})();
