# Phase 3 (partial)

## Results
- `node --test`: 44 passed, 0 failed.
- `python3 test/browser-isolation.py` (Chromium, localhost vs 127.0.0.1): 14 of 14 passed, including forged postMessage, Stop, Try again, Reload and Back-closes-game.
- No server or app code changed in this phase; only tests were added.

## Performance
No change, so no "after" figures. Profiling: rewriting a 600-link page takes about 0.7 ms, roughly a third of server time per request at 501 req/s on 1 CPU (shared with the load generator and test site). URL fast paths already exist.

## Security findings still open
- All proxied sites share the engine origin: they can reach each other's storage, script-readable cookies and the Halo UI. A real fix needs a hostname per site (wildcard DNS and certificate, plus changes to URL rewriting, cookies and the service of the UI).
- LuminSDK runs with full Pond access.
- Without `POND_ORIGIN` and `ENGINE_ORIGIN` there is no isolation.
- The Cloudflare Worker has no isolation.

## Not done or not tested
Per-site isolation, sandbox permission reduction, LuminSDK isolation, real HTTPS domains, Worker two-hostname mode and Wrangler, Halo tab Back/Forward/history/redirect/URL sync, timeouts, optimization, live website compatibility, WebSocket testing. WebRTC (cloud gaming) is not supported.

Deployment steps are unchanged: see `SECURITY_AND_DEPLOY.md`.
