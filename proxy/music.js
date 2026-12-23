'use strict';
// Music search and playback for the Pond. Used by server.js and cloudflare/worker.js.
// Keys come from the environment and are never sent to the page.
const EPI = 'https://api.epidemicsound.com/v0';
const AUD = 'https://api.audius.co/v1';

async function getJson(url, headers) {
  const res = await fetch(url, { headers, signal: AbortSignal.timeout(10000) });
  if (!res.ok) throw new Error(`Music service answered ${res.status}`);
  return res.json();
}

function audius(env, route, params = {}) {
  const url = new URL(AUD + route);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
  url.searchParams.set('app_name', 'KarphsPond');
  if (env.AUDIUS_API_KEY) url.searchParams.set('api_key', env.AUDIUS_API_KEY);
  return url;
}

const epi = (env, user) => ({ authorization: `Bearer ${env.EPIDEMIC_API_KEY}`, ...(user ? { 'x-partner-user-id': user } : {}) });

const sources = {
  audius: {
    ready: () => true,
    async list(env, q) {
      const data = await getJson(audius(env, q ? '/tracks/search' : '/tracks/trending', q ? { query: q } : {}));
      return (data.data || []).filter((t) => t.is_streamable !== false).slice(0, 30).map((t) => ({
        id: t.id, title: t.title, artist: t.user?.name, art: t.artwork?.['150x150'], duration: t.duration,
        link: t.permalink ? `https://audius.co${t.permalink}` : 'https://audius.co',
      }));
    },
    async stream(env, id) {
      const res = await fetch(audius(env, `/tracks/${id}/stream`), { redirect: 'manual', signal: AbortSignal.timeout(10000) });
      const url = res.headers.get('location');
      res.body?.cancel();
      if (!url) throw new Error(`Audius would not play this track (${res.status})`);
      return { url };
    },
  },
  epidemic: {
    ready: (env) => !!env.EPIDEMIC_API_KEY,
    async list(env, q, user) {
      const url = new URL(EPI + (q ? '/tracks/search' : '/tracks'));
      url.searchParams.set('limit', '30');
      if (q) url.searchParams.set('term', q);
      const data = await getJson(url, epi(env, user));
      return (data.tracks || []).map((t) => ({
        id: t.id, title: t.title,
        artist: (t.mainArtists || []).map((a) => a.name || a).join(', '),
        art: Object.values(t.images || {}).find((v) => typeof v === 'string'),
        duration: t.length, link: 'https://www.epidemicsound.com',
      }));
    },
    async stream(env, id, user) {
      const data = await getJson(`${EPI}/tracks/${id}/stream`, epi(env, user));
      return { url: data.url, hls: true };
    },
  },
};

// url: a URL object for /api/music/...; returns { status, body }
async function handle(url, env, listener) {
  const user = /^[a-z0-9-]{8,40}$/i.test(listener || '') ? listener : '';
  const [, , , name, id, extra] = url.pathname.split('/');
  if (name === 'sources' && !id) return { status: 200, body: { sources: Object.keys(sources).filter((s) => sources[s].ready(env)) } };
  if (extra !== undefined || !Object.hasOwn(sources, name) || !sources[name].ready(env)) return { status: 404, body: { error: 'Unknown source' } };
  if (id && !/^[A-Za-z0-9-]{1,64}$/.test(id)) return { status: 400, body: { error: 'Bad track id' } };
  try {
    if (id) return { status: 200, body: await sources[name].stream(env, id, user) };
    const q = (url.searchParams.get('q') || '').trim().slice(0, 100);
    return { status: 200, body: { tracks: await sources[name].list(env, q, user) } };
  } catch (err) {
    console.error('[music]', err.message);
    return { status: 502, body: { error: 'The music service did not answer properly.' } };
  }
}

module.exports = { handle };
