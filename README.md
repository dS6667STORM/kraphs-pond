# Halo Engine

A fast, private web browser that runs in a browser tab: tabs, an address bar, settings,
history, bookmarks, profiles, a password manager and Chrome Web Store extensions. Sites
load through this folder's own server.

No other proxies, no VPN, no AI and no accounts. The Pond page has a small chat (turn it off with CHAT=0).

## Games hub
Open `/` (or `/games`) for **Karph's Pond**, a games and apps library that runs through the engine:
its game lists, artwork and games all load through the proxy, and the Halo browser is built in as a
page of the Pond (also at `/halo`, full screen). Its search box opens websites in that browser. See [DEPLOY.md](DEPLOY.md).

## Run it
```
node server.js
```
Then open http://localhost:8080. Needs Node 18 or newer, and no `npm install` (there are no
dependencies). To use another port: `PORT=8180 node server.js`
(PowerShell: `$env:PORT=8180; node server.js`)

To put it online (Render, Fly.io, Railway, Heroku, a VPS), see [DEPLOY.md](DEPLOY.md).

With Docker:
```
docker build -t halo-engine .
docker run -p 8080:8080 -p 8180:8180 halo-engine
```

### Cloudflare
The free version is a Worker with static assets (`cloudflare/`, see its README): `cd cloudflare && npm install && npm run deploy`. No Docker or paid plan. Cinema (`/cinema`) loads players directly, with `?proxy=1` to route them through `/p/`.

## Settings (environment variables)
See `.env.example` for all of them with comments.

| Variable | What it does |
| --- | --- |
| `PORT` | Port to listen on (default `8080`) |
| `SHARDS` | Extra ports for faster loading on localhost (`0` turns it off) |
| `CACHE_MB` | Shared cache size for static files (default 256) |
| `PREFETCH_MB` | Memory all pre-fetched files may use while they wait for the browser (default 128) |
| `UPSTREAM_H2` | `0` turns off HTTP/2 to sites |
| `TLS_CERT`, `TLS_KEY` | Serve over HTTPS (and HTTP/2) |
| `VAULT_PORT` | Password manager port (default main port + 100; `0` turns it off) |
| `PUBLIC_HUB` | `0` turns the public games hub off (everything then needs the password) |
| `ACCESS_PASSWORD` | Password for the browser and proxy. On anything reachable from the internet, set it unless you mean to run an open proxy (`ALLOW_OPEN_ACCESS=1`, as `render.yaml` does). On a detected hosting platform the engine won't start with neither |
| `ALLOW_OPEN_ACCESS` | `1` to start on a hosting platform without a password (an open proxy: not advised) |
| `RATE_LIMIT`, `RATE_BURST` | Requests per second one visitor may make through `/p/`, and the burst size. `0` = no limit (default). Over the limit: `429` with `Retry-After` |
| `TRUST_PROXY` | How many reverse proxies you control sit in front (`0` = none, `1` = one). The visitor's address is then read from the right-hand end of `X-Forwarded-For`, which they cannot fake |
| `METRICS_TOKEN` | Lets another machine read `/metrics` with `Authorization: Bearer <token>` |
| `LOG_FORMAT` | `text` (default) or `json` |
| `ACCESS_LOG` | `1` logs one line per request |
| `SHUTDOWN_GRACE_MS` | How long a shutdown waits for open requests (default 10000) |
| `ALLOW_PRIVATE_HOSTS` | `1` lets the engine open private/internal addresses. For local development and private networks only; **never on a public server** |

## What it has
- Streams and rewrites only HTML and CSS; JavaScript is never rewritten.
- Malware and phishing warnings. No ad blocking: pages load as the sites send them.
- Sites never see your real IP (host headers removed, WebRTC through relays only).
- Chrome Web Store extensions, added by hand from the store (none come installed).
- Encrypted password manager that the server can't read (`vault/`).
- Local profiles, tabs, tab groups, history, bookmarks, keyboard shortcuts, layouts, local files.
- Built-in pages live at `browser://settings`, `browser://history`, `browser://extensions` and `browser://passwords`.

### Running it for real (new in Halo Engine 2.0)
- **Health checks**: `GET /healthz` (process is up) and `GET /readyz` (ready for traffic; `503` while shutting down).
- **Metrics**: `GET /metrics` in Prometheus format (requests by status, latency histogram, active requests, cache hits/misses/evictions, memory). Open to this machine only, or with `METRICS_TOKEN`. The same numbers as JSON are at `/__halo/stats`.
- **Rate limiting** per visitor (`RATE_LIMIT`), memory-bounded.
- **Clean shutdown**: on `SIGINT`/`SIGTERM` it stops taking connections, lets requests in progress finish, then exits. A second signal quits at once.
- **Structured logs** (`LOG_FORMAT=json`) and optional access log.
- **Checked settings**: a bad value is reported and replaced by the default instead of causing odd behavior.
- **Cache statistics**: hits, stale hits, misses, evictions and hit rate.
- **Faster link rewriting**: common links skip the URL parser (2.7x faster per link, verified identical to the parser on 300,000 random links).
- **Tests**: `npm test` runs unit tests and an end-to-end test (a real engine in front of a real site).
- **Benchmark**: `npm run bench` measures throughput and latency on your machine.

## Files
- `server.js`: HTTP server, proxy, cookies, WebSockets
- `proxy/`: rewriting, networking, ad blocking, cache, extensions, safety, plus `config.js`, `log.js`, `metrics.js`, `ratelimit.js`
- `public/`: the browser UI
- `hub/`: the public games hub (a static page plus its media)
- `vault/`: the password manager
- `data/`: filter lists, safety lists and extensions
- `test/`, `bench/`: tests and benchmark

Internal names that start with `__halo` (cookies, URL prefixes, the page script) are kept from
the original so existing saved profiles and extensions keep working.

## License
Halo Engine's own code is in the public domain, released under the [Unlicense](LICENSE). Copy it,
change it, sell it, or use it for anything, with no permission and no credit needed.

The browser extensions and filter lists in `data/` were written by other people and keep their own
licenses. See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
