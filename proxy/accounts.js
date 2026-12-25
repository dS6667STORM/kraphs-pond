'use strict';
// Pond accounts: a username and password. Passwords are stored only as salted scrypt hashes.
const crypto = require('crypto');
const fs = require('fs');
const { promisify } = require('util');
const { createLimiter } = require('./ratelimit');
const scrypt = promisify(crypto.scrypt);
const DAY = 86400000, MAX_USERS = 5000;

function createAccounts({ file, keyOf, isBad }) {
  let users = Object.create(null);
  try { Object.assign(users, JSON.parse(fs.readFileSync(file, 'utf8'))); }
  catch (e) { if (e.code !== 'ENOENT') throw e; } // never overwrite a file that can't be read
  const sessions = new Map();
  const limiter = createLimiter({ perSecond: 0.1, burst: 8 });
  const save = () => { fs.writeFileSync(file + '.tmp', JSON.stringify(users), { mode: 0o600 }); fs.renameSync(file + '.tmp', file); };
  const tokenOf = (req) => /(?:^|;\s*)pond_session=([\w-]+)/.exec(req.headers.cookie || '')?.[1];
  const userOf = (req) => { const s = sessions.get(tokenOf(req)); return s && s.until > Date.now() ? s.name : ''; };
  const send = (req, res, status, data, token) => {
    const h = { 'content-type': 'application/json', 'cache-control': 'no-store' };
    if (token !== undefined) {
      const secure = req.socket.encrypted || req.headers['x-forwarded-proto'] === 'https';
      h['set-cookie'] = `pond_session=${token}; Path=/hub; HttpOnly; SameSite=Strict; Max-Age=${token ? 604800 : 0}${secure ? '; Secure' : ''}`;
    }
    res.writeHead(status, h);
    res.end(JSON.stringify(data));
  };

  async function act(req, res, d) {
    if (d.action === 'logout') { sessions.delete(tokenOf(req)); return send(req, res, 200, { user: '' }, ''); }
    if (!limiter.take(keyOf(req)).ok) return send(req, res, 429, { error: 'Too many tries. Wait a minute.' });
    const name = String(d.name || ''), password = String(d.password || ''), id = name.toLowerCase();
    if (!/^\w{3,16}$/.test(name)) return send(req, res, 400, { error: 'Username: 3 to 16 letters, numbers or _.' });
    if (password.length < 8 || password.length > 100) return send(req, res, 400, { error: 'Password: 8 characters or more.' });
    if (d.action === 'signup') {
      if (users[id]) return send(req, res, 409, { error: 'That username is taken.' });
      if (isBad(name) || isBad(name.replace(/_/g, ' '))) return send(req, res, 400, { error: 'Pick another username.' });
      if (Object.keys(users).length >= MAX_USERS) return send(req, res, 503, { error: 'Sign-ups are closed.' });
      const salt = crypto.randomBytes(16).toString('hex');
      const hash = (await scrypt(password, salt, 32)).toString('hex');
      if (users[id]) return send(req, res, 409, { error: 'That username is taken.' });
      users[id] = { name, salt, hash, since: Date.now() };
      save();
    } else {
      const u = users[id];
      const hash = await scrypt(password, u ? u.salt : 'none', 32);
      if (!u || !crypto.timingSafeEqual(hash, Buffer.from(u.hash, 'hex'))) return send(req, res, 401, { error: 'Wrong username or password.' });
    }
    for (const [k, s] of sessions) if (s.until < Date.now()) sessions.delete(k);
    const token = crypto.randomBytes(24).toString('base64url');
    sessions.set(token, { name: users[id].name, until: Date.now() + 7 * DAY });
    send(req, res, 200, { user: users[id].name }, token);
  }

  function handle(req, res) {
    if (req.headers['x-pond-chat'] !== '1') return send(req, res, 403, { error: 'Not allowed.' });
    if (req.method === 'GET') return send(req, res, 200, { user: userOf(req) });
    if (req.method !== 'POST') return send(req, res, 405, { error: 'Not allowed.' });
    let body = '';
    req.on('data', (c) => { body += c; if (body.length > 1024) req.destroy(); });
    req.on('end', () => {
      let d;
      try { d = JSON.parse(body) || {}; } catch { d = {}; }
      act(req, res, d).catch((e) => { console.error('[accounts]', e.message); send(req, res, 500, { error: 'Something went wrong.' }); });
    });
  }
  const sinceOf = (name) => users[String(name).toLowerCase()]?.since || 0;
  return { handle, userOf, sinceOf };
}
module.exports = { createAccounts };
