// How many browsers have the Pond open right now. Memory only: a random id and a time, nothing else.
'use strict';
const TTL = 90000, MAX = 20000;
const seen = new Map();
function online(id, now = Date.now()) {
  for (const [k, t] of seen) { if (now - t <= TTL) break; seen.delete(k); } // oldest first
  if (/^[a-z0-9-]{8,40}$/i.test(id || '')) { seen.delete(id); if (seen.size < MAX) seen.set(id, now); }
  return seen.size;
}
module.exports = { online, TTL };
