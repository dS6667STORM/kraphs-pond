# Changelog


## Unreleased
- **Games through the proxy**: games now always launch through `/p/`, also on the Cloudflare build (new "games via proxy" setting; game lists and artwork still load direct there to save Worker requests).
- **77,178 more CDN/HTML games**: `hub/games-extra.json` (built from `all_games.csv` by `tools/build_extra_games.py`) is merged into the library after the first render, de-duplicated by address against the other collections. Search and sorting were sped up for a library this size.
- **CDN files that run**: a file served as `text/plain` or `application/octet-stream` (jsDelivr HTML, raw.githubusercontent.com scripts) is given the type its address says, in both the Node server (`proxy/mime.js`) and the Worker. Before, such games showed as source code or never started.
- **Worker: closer to a real browser**: sends the real page's Origin/Referer (video and CDN hosts check it), a default Accept-Language, and the cookie-consent cookies for YouTube/Google; YouTube ad pruning is on; the hooks are injected even into pages with no `<head>`; CDN files are cached at the edge; and a site's Cloudflare "verify you are human" check now gives a clear page with an "open in a normal tab" link instead of a blank screen.

## Unreleased: Cinema UI, no Cloud gaming, Cloudflare
- Cinema now uses the original Kraphs Pond Cinema UI (from kraphs-pond-cinema.zip) with player frames sent through the engine (`/p/`) instead of Scramjet and a Wisp server. Fixed a JavaScript syntax error in `hub/cinema/js/kraphs.js` (`'KARPH'S POND'`) that stopped the splash and menu label from loading.
- Removed Cloud gaming (the page, nav and dock buttons, Pond Cloud player, styles and README section) and the GeForce Now shortcut in the browser's default favorites.
- Hub background: the frog terrarium video, with a still frame (`hub/media/pond-bg.jpg`) shown if the video cannot load.
- Cloudflare: the Worker passes the visitor's address and protocol to the engine; `wrangler.jsonc` ships open access with rate limiting.

## Unreleased: frog cursor and polish
- New frog cursor on the hub, Cinema and the Halo browser (`hub/frog-cursor.css`): a frog whose tongue tip is the click point, and a happy frog that has caught a fly over links and buttons. Text fields keep the text cursor. Touch screens keep their normal pointer. This replaces the old white-arrow cursor script in the hub.
- New polish layer for the hub (`hub/frog-polish.css`, `hub/frog-polish.js`): frosted green glass navigation, a seafoam gradient title with a frog that sits on it and hops with a "ribbit" bubble when clicked, a glowing search pill, lily-pad cards that lift and glow on hover, pill buttons, green scrollbars, selection colour and focus rings.
- Water ripples on every click and a light bubble trail behind the mouse (`hub/frog-fx.css`), skipped when the system asks for reduced motion.

## Unreleased: Cinema app
- New app: Kraphs Pond Cinema at `/cinema` (files in `hub/cinema/`), a Cinema button beside the Halo Browser button in the top bar and dock. Player frames now load through the engine (`/p/`), so the separate Scramjet and Wisp setup is no longer needed.
- Cinema restyled as a frog-pond place: seafoam on deep blue-teal, a frog logo, lily-pad row titles, serif headings, glass nav and modals. New pins: pin any title with the pushpin on its card and it appears in a Pinned shelf on the Cinema home page.

## 2.7.0: our own settings, no ad blocker, a living Pond
- Second pass: out-of-focus grass framing the corners, a mirrored title, shooting stars, leaping fish with splashes, rising bubbles, and a picture-based time-of-day picker in Settings.
- Removed ad and tracker blocking: the filter lists (`data/filters/`), uBlock Origin, Privacy Badger, the toolbar badge, the Protections Report on the New Tab page and every Enhanced Tracking Protection setting. Nothing is installed by default; Chrome Web Store extensions can still be added by hand from `browser://extensions`. The engine now starts without loading ad lists and needs far less memory.
- New Settings page, written for the Pond: a glass sidebar, serif headings and seafoam switches. The copied Security summary, Enhanced Tracking Protection and DNS over HTTPS sub-pages were replaced by three short Privacy sections (Your data, Connection, Safety) in plain language.
- New Appearance > The Pond: time of day (moonlit night, dusk, misty dawn), fireflies, drifting mist, and a switch that freezes the water to save battery.
- New Tab scene rebuilt: a canvas paints the sky, Milky Way, cratered moon, drifting clouds, two rows of pines and a lake that mirrors them in rippling strips, with a moon glitter path, wind streaks, expanding ripples, mist and fireflies. Lily pads, lotus, reeds, cattails and frogs are shaded and sway, bob, blink and breathe. The scene pauses when the tab is hidden or the page is not the New Tab page, and respects reduced motion.
- Pond hub: added drifting mist, light shafts, fireflies, water ripples and a gentle mouse parallax over the painted background (follows the hub's Particles setting).

## 2.6.0: interface changes after a design-similarity report
- Removed the flame "Burn" button from the top-right of the tab strip, its toolbar setting and its animation. The same action is now "Close all tabs and clear site data" in Settings > Privacy and in the command list (`/__halo/burn` is now `/__halo/clear-session`).
- Removed the floating pencil "Customize" button on the New Tab page. Customize is opened from Settings and is now a centred dialog instead of a side drawer.
- New colours: the browser now uses the Pond's own seafoam on deep blue-teal (from the Pond page) instead of the lime accent, and a new accent swatch set (Seafoam, Lagoon, Dusk, Orchid, Lily, Marigold, Moss, Clay).

## 2.5.0: naming cleanup
- Renamed the old internal prefixes to `halo`: routes and hooks (`/__pd/...` is now `/__halo/...`), cookies (`pd~` is now `halo~`), saved-data keys (`pd-*` is now `halo-*`), CSS classes, and the vault's `pk-ui` tag.
- Saved settings, bookmarks, history and profiles in the browser are copied across to the new keys automatically on first load. Two things start fresh once: sign-ins to sites (cookie prefix) and files opened from the computer (IndexedDB name).

## 2.4.0: the browser inside Karph's Pond, everything through the engine
- The Halo browser is now a page of the Pond (nav and dock "browser" buttons, and the "open Halo Browser" button). Typing a website in the home search opens it there; "full screen" opens `/halo` on its own.
- Everything the Pond asks of other sites now goes through `/p/`: `fetch` and `XMLHttpRequest` (so LuminSDK's own requests too), the LuminSDK script, game artwork, the web font, and games. With the engine on, a failed request is no longer retried direct (that exposed the visitor's address). If the engine is off in settings, or the page is opened as a plain file, requests go direct as before.
- Removed the preconnect/dns-prefetch hints to third-party hosts (they opened direct connections from the visitor's browser).
- The credits video loads metadata only until played.
- Added a test that the hub has no direct third-party connections and has the browser built in. The two hub tests now tell the hub from the browser by the hub's games page, since the browser's new-tab page is also themed "Karph's Pond".

## 2.3.0: games hub on the engine
- Added the games hub (`hub/`, Karph's Pond) at `/` and `/games`. The Halo browser is now also at `/halo`. `PUBLIC_HUB=0` turns the hub off. With `ACCESS_PASSWORD`, `/` is the browser once signed in.
- The hub now runs on the engine: game lists and games load through `/p/` (with a direct fallback and a setting to switch it off), and the home search opens website addresses in the Halo browser and searches the web when no game matches.
- `render.yaml` now ships open (`ALLOW_OPEN_ACCESS=1`, rate-limited) and uses the `standard` plan (2 GB; the old `starter` is only 512 MB, too small for the engine). Add `ACCESS_PASSWORD` to lock it.
- The hub page went from 13.7 MB to about 150 KB: images and videos are separate cached files, and the background video went from 9 MB to 250 KB.
- Hub files support range requests (video seeking, Safari), long-lived caching for hashed media, gzip, `nosniff` and path-traversal protection.
- Added 4 tests (38 total), including one that loads a page through `/p/`.

## 2.2.0: ready to host
- Added `ACCESS_PASSWORD`: a sign-in page and 30-day signed cookie in front of the whole engine, with wrong-guess throttling. The cookie is never passed on to browsed sites. `/healthz` and `/readyz` stay open for host health checks.
- On a detected hosting platform (Render, Railway, Fly.io, Heroku, Cloud Run, Koyeb, Azure, Vercel, Netlify) the engine refuses to start without a password, unless `ALLOW_OPEN_ACCESS=1`.
- Added `render.yaml`, `fly.toml`, `railway.json`, `Procfile` and `DEPLOY.md`.
- Dockerfile: follows the host's `PORT` (including in the health check), exposes one port, turns off the extra fast-mode and password-manager ports.
- Added 5 tests (34 total), including a real server started with a password.

## 2.1.0
- **License: the engine's own code is now public domain (Unlicense).** Third-party files in `data/` keep their own licenses; see `THIRD_PARTY_NOTICES.md`.
- Security: the rate limiter can no longer be dodged by typing a fake `X-Forwarded-For`. `TRUST_PROXY` is now the number of proxies in front (the visitor's address is read from the right-hand end of the header).
- Security: IPv6 visitors are rate-limited per /64, not per single address.
- Security: `/metrics` token is compared in constant time, and `/metrics` stays closed to the world when `TRUST_PROXY` is on and no token is set.
- Security: documentation and relay IPv4 ranges (TEST-NET-2/3, 192.88.99.0/24) are blocked as private.
- Security: every file the engine serves itself now carries `X-Content-Type-Options: nosniff`.
- Settings can now be put in a `.env` file next to `server.js` (real environment variables still win).
- Added `npm run check` and 8 new tests (29 total); CI runs the check too.

## 2.0.0: Halo Engine
- Renamed from "Engine" / ProxyKit Engine to Halo Engine (package `halo-engine`, headers `x-halo-cache` and `x-halo-history`).
- Added `/healthz`, `/readyz`, `/metrics` (Prometheus) and richer `/__pd/stats`.
- Added per-visitor rate limiting, `TRUST_PROXY`, checked configuration, JSON logs and an access log.
- Added clean shutdown on SIGINT/SIGTERM.
- Cache now counts hits, stale hits, misses and evictions.
- Link rewriting takes a fast path for ordinary links (identical output, verified by a 300,000-case differential test); repeated CDN hosts are no longer re-parsed.
- Added `ALLOW_PRIVATE_HOSTS` (off by default) for local development and tests.
- Added tests, a benchmark, a Dockerfile, an example env file and CI.

## Hub update (2026-12-24)
- Favorites, recently played (48 max, clearable), saved per device.
- New design layer (hub/premium.css); GameMonetize/GameDistribution games removed.
