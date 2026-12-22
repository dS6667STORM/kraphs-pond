# Phase 6 (partial). Not production-ready.

## Fixed (per-site game hosts, `SITE_ISOLATION=games`)
- Jar cookies on site hosts are named `__Host-halo~...`, so the browser refuses a `Domain=` on them and the server and `document.cookie` hook ignore unprefixed ones.
- A site's own cookies did not stick inside a game frame when the Pond and engine are different sites. They are now `Secure; SameSite=None; Partitioned`. A site's own SameSite setting is replaced; cross-origin requests are still stripped by the server.

Existing site-host cookies are no longer read, so people sign in again.

## Results
- `node --test`: 46 passed, 0 failed.
- `test/browser-sites.py`: 11 passed, over HTTPS with a self-signed certificate on `pond.test` / `engine.test` mapped to this machine. Chromium accepted the unprefixed planted cookie, refused the `__Host-` one, and the other site read neither.
- `test/browser-isolation.py`: 14 passed (HTTP, localhost).
- Not tested: public domains and certificates, other browsers.

## Public Suffix List
Not needed for the jar cookies now. Still worth considering for the engine domain: without it a site host can plant the engine's own setting cookies (`__halo_dns`, `__halo_profile`, `__halo_ckrules` and others) on the engine host, which could change DNS provider or cookie rules. This is open.

## Critical issues still open
- Halo browser tabs share one origin (no `__Host-` protection either).
- LuminSDK has full Pond access.
- The Worker has no isolation.
- Setting cookies can be planted, as above.

## Not done
Tab messaging and tab isolation, LuminSDK isolation, Worker and Wrangler, navigation, full audit.
