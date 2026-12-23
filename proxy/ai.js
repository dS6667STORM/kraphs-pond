'use strict';
// Frog AI: signed-in users only. The Gemini key stays on the server.
const { createLimiter } = require('./ratelimit');
const API = 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions';

const SYSTEM = `You are Frog AI in Kraphs Pond. Be friendly and suitable for all ages.
Answer the question first, then add only what helps. Match the length to the question.
For maths, logic and code, work carefully and check the result before answering. Give complete, runnable code in fenced blocks.
If a request is unclear, state your assumption or ask one short question. Say when you are not sure; never invent facts, links or quotes.
You cannot browse the web. Use Markdown headings and lists only when they make the answer easier to read.`;

function createAI({ key, model = 'gemini-3.8-flash', keyOf, userOf }) {
  const limiter = createLimiter({ perSecond: 0.1, burst: 5 });
  const ok = (m) => /^(gemini|gemma)-[\w.-]+$/.test(m) && !/embed|image|tts|audio|live/.test(m);
  return async function handle(req, res) {
    const fail = (status, error) => { res.writeHead(status, { 'content-type': 'application/json', 'cache-control': 'no-store' }); res.end(JSON.stringify({ error })); };
    if (req.headers['x-pond-chat'] !== '1' || !['GET', 'POST'].includes(req.method)) return fail(403, 'Not allowed.');
    const user = userOf(req);
    if (!user) return fail(401, 'Sign in to the Pond chat first.');
    if (!key) return fail(503, 'AI is not set up yet.');
    if (req.method === 'GET') {
      let models = [model];
      try {
        const r = await fetch(API.replace('chat/completions', 'models'), { headers: { authorization: 'Bearer ' + key }, signal: AbortSignal.timeout(10000) });
        const found = (await r.json()).data.map((m) => m.id.replace('models/', '')).filter(ok);
        if (found.length) models = found;
      } catch {}
      res.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store' });
      return res.end(JSON.stringify({ models, model }));
    }
    let body = '';
    req.setEncoding('utf8');
    req.on('data', (c) => { if (body.length <= 4000000) body += c; });
    req.on('end', async () => {
      if (body.length > 4000000) return fail(413, 'That chat is too long. Start a new one.');
      let messages, pick = model, think = false;
      try {
        const data = JSON.parse(body);
        think = data.think === true;
        if (ok(String(data.model))) pick = data.model;
        messages = data.messages.slice(-30).map((m) => ({ role: m.role === 'assistant' ? 'assistant' : 'user', content: m.role === 'user' && Array.isArray(m.content)
          ? m.content.map((c) => c.type === 'image_url' && String(c.image_url?.url).startsWith('data:image/')
            ? { type: 'image_url', image_url: { url: c.image_url.url } } : { type: 'text', text: String(c.text || '') })
          : String(m.content) }));
      } catch { return fail(400, 'Bad request.'); }
      if (!limiter.take(keyOf(req)).ok) return fail(429, 'Slow down a little.');
      const stop = new AbortController();
      res.on('close', () => stop.abort());
      try {
        const ask = (effort) => fetch(API, { method: 'POST', signal: AbortSignal.any([stop.signal, AbortSignal.timeout(180000)]),
          headers: { 'content-type': 'application/json', authorization: 'Bearer ' + key },
          body: JSON.stringify({ model: pick, stream: true, reasoning_effort: effort, messages: [{ role: 'system', content: SYSTEM + ' Today is ' + new Date().toDateString() + '.' }, ...messages] }) });
        const effort = pick.startsWith('gemini') ? (think ? 'high' : 'low') : undefined;
        let r = await ask(effort);
        if (r.status === 400 && effort) r = await ask(undefined); // model without a thinking setting
        if (!r.ok) { // show Google's reason, so problems can be fixed
          const why = /"message":\s*"([^"]{0,200})/.exec(await r.text())?.[1] || '';
          return fail(502, `AI error ${r.status}. ${why}`);
        }
        res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-store' });
        for await (const part of r.body) res.write(part);
        res.end();
      } catch { res.headersSent ? res.end() : fail(502, 'AI did not answer.'); }
    });
  };
}
module.exports = { createAI };
