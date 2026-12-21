# Hosting Halo Engine

It is one Node process with no dependencies, so it runs anywhere that runs Node 18+ or
Docker. Four things matter when it is public:

1. **Decide who can use the proxy.** `render.yaml` ships with `ALLOW_OPEN_ACCESS=1`, so every
   visitor can use the proxy (the hub's games and its address box). An open proxy gets abused
   fast and your host may suspend you for it, so keep `RATE_LIMIT` on (the blueprint sets it)
   and watch `/metrics`. To lock the browser and proxy instead, remove `ALLOW_OPEN_ACCESS`
   and set `ACCESS_PASSWORD` to a long random password: visitors then see a sign-in page once
   and a 30-day cookie lets them in. (Without either, the engine refuses to start on Render,
   Railway, Fly.io, Heroku, Cloud Run, Koyeb, Azure App Service, Vercel and Netlify.)
2. **Set `TRUST_PROXY=1`** when the host puts one proxy in front (all of the above do). Use `2`
   if you also use Cloudflare. Too low and everyone shares one rate-limit bucket; too high and a
   visitor can pick their own address by faking `X-Forwarded-For`.
3. **Run one instance.** Encrypted addresses, the cache and rate-limit counters live in
   memory, so a second copy would not share them.
4. **Give it memory.** It no longer loads ad-block lists, so it starts small, but pages
   and the cache still need room, so a 512 MB plan is tight. On Render that means the `standard` plan (1 CPU, 2 GB). `CACHE_MB` and `PREFETCH_MB` cap the rest.

## The games hub
`hub/` is Karph's Pond, a games and apps library that runs **through the Halo Engine**:

- Its game lists and the games themselves load through `/p/`, so they work on networks that
  block the game sites or the CDNs. A visitor can switch this off in the hub's settings
  (Halo Engine > load direct).
- The home search box takes a website address (`example.com`) and opens it in the Halo browser;
  text that matches no game or app becomes a web search.
- `/` shows the hub, `/games` always shows the hub, and `/halo` is the browser itself. With
  `ACCESS_PASSWORD` set, `/` becomes the browser once someone has signed in, and the proxy and
  `/halo` need the password. The hub page itself stays public.
- `PUBLIC_HUB=0` turns the hub off.

The game list is loaded live from the collections named at the top of `hub/index.html`
(search for `UGS`, `GN`, `KJ`, `GODLY_CATALOGS`). Nothing is stored on Render's disk. Because
games and lists pass through your server, they use its bandwidth, so watch your Render plan's
bandwidth allowance.

## What is different when hosted
- The host gives you one public port, so the separate-port password manager (`VAULT_PORT`) and
  the localhost-only fast mode (`SHARDS`) are off. The password manager lives on its own port
  on purpose: browsed sites share the engine's address and could read anything stored on it.
  Serving it from the same port would remove that protection, so it is not offered. Run it
  locally, or on a VPS where you can open a second port, if you want the vault.
- Disks are temporary on most hosts. Extensions you add from the Chrome Web Store are saved
  to `data/` and disappear on redeploy; none ship by default. Profiles,
  bookmarks, history and saved settings live in each visitor's own browser, so they are fine.
- HTTPS comes from the host. The engine reads `X-Forwarded-Proto` for it.

## Render
1. Push this folder to a Git repo.
2. Render dashboard: **New > Blueprint**, choose the repo (it reads `render.yaml`).
3. Type a value for `ACCESS_PASSWORD` when asked. Deploy.

## Fly.io
```
fly launch --no-deploy --copy-config
fly secrets set ACCESS_PASSWORD='a long random password'
fly deploy
```

## Railway
New project > Deploy from repo. It uses `railway.json` and the Dockerfile. In Variables add
`ACCESS_PASSWORD`, `TRUST_PROXY=1`, `RATE_LIMIT=20`, `RATE_BURST=80`.

## Heroku, or any buildpack host
`Procfile` is included. Set the same variables (`heroku config:set ACCESS_PASSWORD=... TRUST_PROXY=1`).

## A VPS (or anything with Docker)
```
docker build -t halo-engine .
docker run -d --restart unless-stopped -p 8080:8080 \
  -e ACCESS_PASSWORD='a long random password' -e TRUST_PROXY=1 halo-engine
```
Put Caddy or nginx in front for HTTPS. If you want the password manager, run it with
`-e VAULT_PORT=8180 -p 8180:8180` and put TLS on both ports.

## Checking it works
`https://your-app/healthz` answers `{"status":"ok"}` without a password (it is for the host's
health checks). Everything else shows the sign-in page.
