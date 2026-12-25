// Optional: send chosen sites through another HTTP proxy (OUTBOUND_PROXY=http://user:pass@host:port),
// for sites that refuse cloud-server addresses. Everything else still connects directly.
'use strict';
const http = require('http'), https = require('https'), tls = require('tls');
const DEFAULT = 'youtube.com,youtu.be,youtube-nocookie.com,googlevideo.com,ytimg.com,ggpht.com,youtubei.googleapis.com,tiktok.com,tiktokv.com,tiktokv.us,tiktokcdn.com,tiktokcdn-us.com,instagram.com,cdninstagram.com';

function createOutbound(env = process.env) {
  const none = { agentFor: () => null };
  if (!env.OUTBOUND_PROXY) return none;
  let proxy;
  try { proxy = new URL(env.OUTBOUND_PROXY); } catch {}
  if (!proxy || proxy.protocol !== 'http:') { console.warn('OUTBOUND_PROXY ignored: use http://user:pass@host:port'); return none; }
  const hosts = (env.OUTBOUND_HOSTS || DEFAULT).split(',').map((h) => h.trim().toLowerCase()).filter(Boolean);
  const auth = proxy.username && 'Basic ' + Buffer.from(`${decodeURIComponent(proxy.username)}:${decodeURIComponent(proxy.password)}`).toString('base64');

  class Tunnel extends https.Agent {
    createConnection(opts, done) {
      const to = `${opts.host || opts.hostname}:${opts.port || 443}`;
      const req = http.request({ host: proxy.hostname, port: proxy.port || 80, method: 'CONNECT', path: to,
        headers: { host: to, ...(auth && { 'proxy-authorization': auth }) }, timeout: 10000 });
      req.once('connect', (res, socket) => {
        if (res.statusCode !== 200) { socket.destroy(); return done(new Error('outbound proxy answered ' + res.statusCode)); }
        socket.setTimeout(0);
        done(null, tls.connect({ socket, servername: opts.servername, ALPNProtocols: ['http/1.1'] }));
      });
      req.once('timeout', () => req.destroy(new Error('outbound proxy timeout')));
      req.once('error', (e) => done(e));
      req.end();
    }
  }
  const agent = new Tunnel({ keepAlive: true, maxSockets: 64 });
  const agentFor = (host) => hosts.some((h) => host === h || host.endsWith('.' + h)) ? agent : null;
  return { agentFor };
}
module.exports = { createOutbound, ...createOutbound() };
