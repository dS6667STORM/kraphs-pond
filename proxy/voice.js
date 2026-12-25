'use strict';
// Voice room signaling. Audio goes peer to peer; this only passes connection messages.
const ROOMS = ['lounge', 'gaming', 'chill'];
function createVoice({ userOf }) {
  const rooms = Object.fromEntries(ROOMS.map((r) => [r, new Map()]));
  const prune = () => { const old = Date.now() - 8000; for (const m of Object.values(rooms)) for (const [n, p] of m) if (p.at < old) m.delete(n); };
  const send = (res, code, data) => { res.writeHead(code, { 'content-type': 'application/json', 'cache-control': 'no-store' }); res.end(JSON.stringify(data)); };
  return (req, res) => {
    const name = req.headers['x-pond-chat'] === '1' && userOf(req);
    if (!name) return send(res, 401, { error: 'Sign in to chat first, then join voice.' });
    if (req.method !== 'POST') return send(res, 405, {});
    let body = '';
    req.on('data', (c) => { body += c; if (body.length > 65536) req.destroy(); });
    req.on('end', () => {
      let d; try { d = JSON.parse(body); } catch { return send(res, 400, {}); }
      prune();
      const room = ROOMS.includes(d?.room) ? rooms[d.room] : null;
      let inbox = [], joined = null;
      if (room && d.op === 'join') { joined = [...room.keys()].filter((n) => n !== name); room.set(name, { at: Date.now(), inbox: [], mic: !!d.mic }); }
      else if (room && d.op === 'leave') room.delete(name);
      else if (room?.has(name)) {
        const me = room.get(name); me.at = Date.now();
        const to = room.get(d.to);
        if (d.op === 'signal' && to && to.inbox.length < 100) to.inbox.push({ from: name, data: d.data });
        if (d.op === 'poll') inbox = me.inbox.splice(0);
      }
      send(res, 200, { me: name, joined, inbox, rooms: Object.fromEntries(ROOMS.map((r) => [r, [...rooms[r]].map(([n, p]) => ({ n, mic: p.mic }))])) });
    });
  };
}
module.exports = { createVoice };
