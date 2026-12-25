'use strict';
// A small shared chat for the Pond. Messages live in memory only and are gone after a restart.
const fs = require('fs'), path = require('path');
const crypto = require('crypto');
const { createLimiter } = require('./ratelimit');

const KEEP = 100, MAX_BODY = 2048;
const LINK = /(https?:\/\/|www\.|\b[a-z0-9-]+\.(com|net|org|gg|io|me|co|xyz|app|dev|ly)\b)/i;

function createChat({ adminKey = '', keyOf, userOf, sinceOf = () => 0, isBad, file = '' }) {
  const messages = [];
  const limiter = createLimiter({ perSecond: 0.5, burst: 4 });
  const boot = Date.now().toString(36);
  let next = 1;
  const bios = Object.create(null), effects = Object.create(null);
  const decos = Object.create(null), banners = Object.create(null);
  const PICKS = [[decos, 'deco', ['fire', 'dragon', 'headset', 'snow', 'santa']], [banners, 'banner', ['valley', 'leaves', 'rainycity', 'blackhole']]];
  const EFFECTS = ['splash', 'fireflies', 'petals', 'embers', 'hearts', 'storm', 'frogs', 'stars', 'dragon'];
  // Messages and bios survive restarts when a file is given.
  if (file) try {
    const old = JSON.parse(fs.readFileSync(file, 'utf8'));
    messages.push(...old.messages); Object.assign(bios, old.bios); Object.assign(effects, old.effects); Object.assign(decos, old.decos); Object.assign(banners, old.banners); next = (messages.at(-1)?.id || 0) + 1;
  } catch {}
  const save = () => {
    if (!file) return;
    try { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file + '.tmp', JSON.stringify({ messages, bios, effects, decos, banners })); fs.renameSync(file + '.tmp', file); }
    catch (e) { console.warn('chat not saved:', e.message); }
  };
  const seen = new Map(); // signed-in names with the chat open, and when last heard from
  const send = (res, status, data) => {
    res.writeHead(status, { 'content-type': 'application/json', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' });
    res.end(JSON.stringify(data));
  };
  const clean = (v, max) => String(typeof v === 'string' ? v : '').replace(/[\p{Cc}\p{Cf}]/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
  const sameKey = (given) => {
    const a = Buffer.from(String(given || '')), b = Buffer.from(adminKey);
    return !!adminKey && a.length === b.length && crypto.timingSafeEqual(a, b);
  };

  return function handle(req, res) {
    const url = new URL(req.url, 'http://x');
    // Only the Pond's own pages: other sites can't add this header without permission.
    if (req.headers['x-pond-chat'] !== '1') return send(res, 403, { error: 'Not allowed.' });
    if (req.method === 'GET') {
      const after = url.searchParams.get('boot') === boot ? Number(url.searchParams.get('after')) || 0 : 0;
      const now = Date.now(), who = userOf(req);
      if (who) seen.set(who, now);
      for (const [n, at] of seen) if (now - at > 40000) seen.delete(n);
      return send(res, 200, { online: who ? [...seen.keys()].sort() : [], boot, since: sinceOf(url.searchParams.get('who') || ''), bios, effects, decos, banners, messages: messages.filter((m) => m.id > after), giphy: process.env.GIPHY_KEY || '' });
    }
    if (req.method === 'DELETE') {
      if (!sameKey(req.headers['x-chat-admin'])) return send(res, 403, { error: 'Not allowed.' });
      messages.length = 0;
      for (const n in bios) delete bios[n];
      for (const n in effects) delete effects[n];
      for (const [map] of PICKS) for (const n in map) delete map[n];
      save();
      return send(res, 200, { ok: true });
    }
    if (req.method !== 'POST') return send(res, 405, { error: 'Not allowed.' });
    let body = '', done = false;
    req.setEncoding('utf8');
    req.on('data', (chunk) => {
      if (done) return;
      body += chunk;
      if (body.length > MAX_BODY) { done = true; send(res, 413, { error: 'Message is too long.' }); }
    });
    req.on('end', () => {
      if (done) return;
      let data;
      try { data = JSON.parse(body); } catch { data = null; }
      const name = userOf(req), text = clean(data?.text, 300);
      const c = Number.isInteger(data?.c) && data.c >= 0 && data.c < 7 ? data.c : 0;
      if (!name) return send(res, 401, { error: 'Sign in to chat.' });
      if (typeof data?.bio === 'string') {
        const bio = clean(data.bio, 120);
        if (bio && (isBad(bio) || LINK.test(bio))) return send(res, 400, { error: 'Keep it friendly, with no links.' });
        if (!limiter.take(keyOf(req)).ok) return send(res, 429, { error: 'Slow down a little.' });
        if (bio) bios[name] = bio; else delete bios[name];
        for (const [map, key, ids] of PICKS) { if (ids.includes(data[key])) map[name] = data[key]; else if (data[key] === 'none') delete map[name]; }
        if (EFFECTS.includes(data.fx)) effects[name] = data.fx; else if (data.fx === 'none') delete effects[name];
        save();
        return send(res, 200, { ok: true });
      }
      if (!text) return send(res, 400, { error: 'Write a message first.' });
      if (!/^:giphy_[A-Za-z0-9]+:$/.test(text) && isBad(text)) return send(res, 400, { error: 'Keep it friendly.' });
      if (LINK.test(text)) return send(res, 400, { error: 'Links are not allowed.' });
      if (!limiter.take(keyOf(req)).ok) return send(res, 429, { error: 'Slow down a little.' });
      messages.push({ id: next++, name, text, c, at: Date.now() });
      if (messages.filter((m) => m.c === c).length > KEEP) messages.splice(messages.findIndex((m) => m.c === c), 1);
      save();
      send(res, 200, { ok: true });
    });
  };
}
module.exports = { createChat };
