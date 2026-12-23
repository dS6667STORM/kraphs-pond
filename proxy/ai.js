'use strict';
// Frog AI: signed-in users only. The Gemini key stays on the server.
const { createLimiter } = require('./ratelimit');
const API = 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions';

function createAI({ key, model = 'gemini-3.8-flash', keyOf, userOf }) {
  const limiter = createLimiter({ perSecond: 0.1, burst: 5 });
  return function handle(req, res) {
    const fail = (status, error) => { res.writeHead(status, { 'content-type': 'application/json', 'cache-control': 'no-store' }); res.end(JSON.stringify({ error })); };
    if (req.headers['x-pond-chat'] !== '1' || req.method !== 'POST') return fail(403, 'Not allowed.');
    const user = userOf(req);
    if (!user) return fail(401, 'Sign in to the Pond chat first.');
    if (!key) return fail(503, 'AI is not set up yet.');
    let body = '';
    req.setEncoding('utf8');
    req.on('data', (c) => { if (body.length <= 24000) body += c; });
    req.on('end', async () => {
      if (body.length > 24000) return fail(413, 'That chat is too long. Start a new one.');
      let messages;
      try {
        messages = JSON.parse(body).messages.slice(-10).map((m) => ({ role: m.role === 'assistant' ? 'assistant' : 'user', content: String(m.content) }));
      } catch { return fail(400, 'Bad request.'); }
      if (!limiter.take(keyOf(req)).ok) return fail(429, 'Slow down a little.');
      const stop = new AbortController();
      res.on('close', () => stop.abort());
      try {
        const r = await fetch(API, { method: 'POST', signal: AbortSignal.any([stop.signal, AbortSignal.timeout(60000)]),
          headers: { 'content-type': 'application/json', authorization: 'Bearer ' + key },
          body: JSON.stringify({ model, stream: true, messages: [{ role: 'system', content: 'You are Frog AI in Kraphs Pond. Be helpful, friendly and suitable for all ages.' }, ...messages] }) });
        if (!r.ok) return fail(502, 'AI error ' + r.status);
        res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-store' });
        for await (const part of r.body) res.write(part);
        res.end();
      } catch { res.headersSent ? res.end() : fail(502, 'AI did not answer.'); }
    });
  };
}
module.exports = { createAI };
