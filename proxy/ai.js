'use strict';
// Frog AI: signed-in users only. API keys stay on the server.
const { createLimiter } = require('./ratelimit');
// Every provider speaks the OpenAI format. Keys come only from the environment (.env), never from code.
const compat = 'https://generativelanguage.googleapis.com/v1beta/openai';
function providers(env) {
  const cf = env.CF_ACCOUNT_ID;
  return [
    { id: 'gemini', key: env.GEMINI_KEY, base: compat, want: /^(gemini|gemma)-/, first: 'gemini-3.8-flash' },
    { id: 'groq', key: env.GROQ_KEY, base: 'https://api.groq.com/openai/v1', first: 'llama-3.3-70b-versatile' },
    { id: 'mistral', key: env.MISTRAL_KEY, base: 'https://api.mistral.ai/v1', first: 'mistral-small-latest' },
    { id: 'openrouter', key: env.OPENROUTER_KEY, base: 'https://openrouter.ai/api/v1', want: /:free$/ }, // free models only
    { id: 'nvidia', key: env.NVIDIA_KEY, base: 'https://integrate.api.nvidia.com/v1', first: 'meta/llama-3.3-70b-instruct' },
    { id: 'zhipu', key: env.ZHIPU_KEY, base: env.ZHIPU_BASE || 'https://open.bigmodel.cn/api/paas/v4', first: 'glm-4-flash', fixed: ['glm-4-flash'] },
    { id: 'huggingface', key: env.HF_KEY, base: 'https://router.huggingface.co/v1', first: 'meta-llama/Llama-3.3-70B-Instruct' },
    { id: 'navy', key: env.NAVY_KEY, base: 'https://api.navy/v1' },
    { id: 'cloudflare', key: cf && env.CF_KEY, base: `https://api.cloudflare.com/client/v4/accounts/${cf}/ai/v1`, first: '@cf/meta/llama-3.3-70b-instruct-fp8-fast',
      fixed: ['@cf/meta/llama-3.3-70b-instruct-fp8-fast', '@cf/meta/llama-3.1-8b-instruct-fast'] },
  ].filter((p) => p.key).sort((a, b) => (b.id === 'groq') - (a.id === 'groq')); // Groq answers fastest
}
const NOT_CHAT = /embed|image|tts|audio|live|whisper|rerank|guard|moderation|safety|ocr|transcri|speech|video|dall|flux|diffusion|sora|veo/i;

const SYSTEM = `You are Frog AI in Kraphs Pond. Be friendly and suitable for all ages.
Answer the question first, then add only what helps. Match the length to the question.
Think about what the person really needs and give concrete, expert detail. For maths, logic and code, work carefully and check the result before answering. Give complete, runnable code in fenced blocks.
If a request is unclear, state your assumption or ask one short question. Say when you are not sure; never invent facts, links or quotes.
You cannot browse the web. Use Markdown headings and lists only when they make the answer easier to read.`;

const SUPER = 'Super AI';
// Super AI: match the question to a specialist. Each entry is [provider, model name pattern], best first.
const SPECIALISTS = {
  vision: [['gemini', /flash|pro/]],
  code: [['openrouter', /coder|deepseek|qwen/i], ['nvidia', /coder|deepseek|qwen/i], ['gemini', /pro/], ['gemini', /flash/]],
  reason: [['openrouter', /deepseek-r|reason|think/i], ['nvidia', /deepseek|nemotron/i], ['gemini', /pro/], ['gemini', /flash/]],
  write: [['gemini', /flash|pro/], ['mistral', /./]],
  quick: [['groq', /./], ['cloudflare', /./], ['gemini', /flash/]],
};
function kindOf(content) {
  if (Array.isArray(content) && content.some((c) => c.type === 'image_url')) return 'vision';
  const t = Array.isArray(content) ? content.map((c) => c.text || '').join(' ') : String(content || '');
  if (/```|\b(code|bug|javascript|python|html|css|function|script|compile)\b/i.test(t)) return 'code';
  if (/\b(solve|prove|calculate|math|equation|algebra|physics|logic)\b|\d\s*[-+*\/^=]\s*\d/i.test(t)) return 'reason';
  if (/\b(write|essay|story|poem|email|rewrite|translate|summari[sz]e)\b/i.test(t)) return 'write';
  return 'quick';
}
function specialist(list, kind) {
  for (const [id, want] of SPECIALISTS[kind]) {
    const hit = list.find((x) => x.p.id === id && want.test(x.m));
    if (hit) return hit;
  }
  return list[0];
}

function createAI({ env = process.env, model, keyOf, userOf }) {
  const limiter = createLimiter({ perSecond: 0.1, burst: 5 });
  // Guests (not signed in) also get a daily cap per address, to protect the API key.
  const guests = createLimiter({ perSecond: 60 / 86400, burst: 60 });
  const all = providers(env);
  let cache = null, cachedAt = 0;
  // List each provider's chat models (refreshed hourly). Only listed models can be picked.
  async function load() {
    if (cache && Date.now() - cachedAt < 3600000) return cache;
    const lists = await Promise.all(all.map(async (p) => {
      let found = p.fixed || [];
      if (!p.fixed) try {
        const r = await fetch(p.base + '/models', { headers: { authorization: 'Bearer ' + p.key }, signal: AbortSignal.timeout(8000) });
        found = (await r.json()).data.map((m) => m.id.replace(/^models\//, ''));
      } catch {}
      found = found.filter((m) => !NOT_CHAT.test(m) && (!p.want || p.want.test(m)));
      if (!found.length && p.first) found = [p.first];
      const first = found.includes(p.first) ? p.first : found[0];
      return first ? [first, ...found.filter((m) => m !== first)].slice(0, 15).map((m) => ({ p, m, id: p.id + ':' + m })) : [];
    }));
    cachedAt = Date.now();
    return (cache = lists.flat());
  }
  return async function handle(req, res) {
    const fail = (status, error) => { res.writeHead(status, { 'content-type': 'application/json', 'cache-control': 'no-store' }); res.end(JSON.stringify({ error })); };
    if (req.headers['x-pond-chat'] !== '1' || !['GET', 'POST'].includes(req.method)) return fail(403, 'Not allowed.');
    const user = userOf(req);
    if (!user && env.AI_GUESTS === '0') return fail(401, 'Sign in to the Pond chat first.');
    if (!user && req.method === 'POST' && !guests.take(keyOf(req)).ok) return fail(429, 'Daily guest limit reached. Sign in to keep going.');
    if (!all.length) return fail(503, 'AI is not set up yet.');
    const wanted = model && !model.includes(':') ? 'gemini:' + model : model;
    if (req.method === 'GET') {
      const list = await load();
      if (!list.length) return fail(502, 'No AI models are available right now.');
      res.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store' });
      return res.end(JSON.stringify({ models: [SUPER], model: SUPER }));
    }
    let body = '';
    req.setEncoding('utf8');
    req.on('data', (c) => { if (body.length <= 4000000) body += c; });
    req.on('end', async () => {
      if (body.length > 4000000) return fail(413, 'That chat is too long. Start a new one.');
      let draw;
      try { draw = JSON.parse(body).image; } catch {}
      if (typeof draw === 'string') {
        if (!env.CF_ACCOUNT_ID || !env.CF_KEY) return fail(503, 'Images need CF_ACCOUNT_ID and CF_KEY in .env.');
        if (!limiter.take(keyOf(req)).ok) return fail(429, 'Slow down a little.');
        try {
          const r = await fetch(`https://api.cloudflare.com/client/v4/accounts/${env.CF_ACCOUNT_ID}/ai/run/@cf/black-forest-labs/flux-1-schnell`, {
            method: 'POST', signal: AbortSignal.timeout(60000), headers: { authorization: 'Bearer ' + env.CF_KEY, 'content-type': 'application/json' },
            body: JSON.stringify({ prompt: draw.slice(0, 2000) }) });
          const image = (await r.json()).result?.image;
          if (!r.ok || !image) return fail(502, 'Could not make that image.');
          res.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store' });
          return res.end(JSON.stringify({ image }));
        } catch { return fail(502, 'Could not make that image.'); }
      }
      let messages, asked, think = false;
      try {
        const data = JSON.parse(body);
        think = data.think === true;
        asked = String(data.model);
        messages = data.messages.slice(-30).map((m) => ({ role: m.role === 'assistant' ? 'assistant' : 'user', content: m.role === 'user' && Array.isArray(m.content)
          ? m.content.map((c) => c.type === 'image_url' && String(c.image_url?.url).startsWith('data:image/')
            ? { type: 'image_url', image_url: { url: c.image_url.url } } : { type: 'text', text: String(c.text || '') })
          : String(m.content) }));
      } catch { return fail(400, 'Bad request.'); }
      if (!limiter.take(keyOf(req)).ok) return fail(429, 'Slow down a little.');
      const stop = new AbortController();
      res.on('close', () => stop.abort());
      try {
        const list = await load();
        const kind = kindOf(messages.at(-1)?.content);
        if (kind === 'reason') think = true;
        const chosen = specialist(list, kind);
        // The chosen model first, then one backup from each other provider.
        const backups = all.filter((p) => p !== chosen?.p).map((p) => list.find((x) => x.p === p)).filter(Boolean);
        const system = { role: 'system', content: SYSTEM + ' Today is ' + new Date().toDateString() + '.' };
        let last = '';
        for (const { p, m, id } of [chosen, ...backups].filter(Boolean).slice(0, 5)) {
          if (stop.signal.aborted) return;
          const slow = new AbortController(), timer = setTimeout(() => slow.abort(), 10000); // time to start answering
          try {
            const ask = (effort) => fetch(p.base + '/chat/completions', { method: 'POST', signal: AbortSignal.any([stop.signal, slow.signal, AbortSignal.timeout(180000)]),
              headers: { 'content-type': 'application/json', authorization: 'Bearer ' + p.key },
              body: JSON.stringify({ model: m, stream: true, reasoning_effort: effort, messages: [system, ...messages] }) });
            const effort = p.id === 'gemini' && m.startsWith('gemini') ? (think ? 'high' : 'low') : undefined;
            let r = await ask(effort);
            if (r.status === 400 && effort) r = await ask(undefined); // model without a thinking setting
            clearTimeout(timer);
            if (!r.ok) { last = `${p.id} ${r.status}`; console.warn('AI failed:', id, r.status, (await r.text()).slice(0, 200)); continue; }
            res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-store', 'x-ai-model': encodeURIComponent(id) });
            for await (const part of r.body) res.write(part);
            return res.end();
          } catch (err) {
            if (res.headersSent) return res.end();
            last = `${p.id} did not answer`;
            console.warn('AI failed:', id, err.message);
          } finally { clearTimeout(timer); }
        }
        fail(502, `AI is busy, try again. (${last || 'no models'})`);
      } catch { res.headersSent ? res.end() : fail(502, 'AI did not answer.'); }
    });
  };
}
module.exports = { createAI, kindOf, specialist };
