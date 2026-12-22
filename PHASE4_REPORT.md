# Phase 4 (partial)

## Changed
- Per-site origins for Pond **game frames** (`SITE_ISOLATION=games`): each scheme+host+port gets `s-<hash>.<engine host>`.
- With `NODE_ENV=production`, the server refuses to start without `POND_ORIGIN` and `ENGINE_ORIGIN`, unless `ALLOW_SINGLE_ORIGIN=1`.

**Breaking:** your Dockerfile sets `NODE_ENV=production`, so set those variables before redeploying.

## Deploying per-site origins
DNS records for the engine host and `*.<engine host>`, a wildcard TLS certificate (usually DNS-01 validation), and both added at your host. Use an engine domain used for nothing else.

## Tests
- `node --test`: 45 passed, 0 failed.
- `test/browser-isolation.py`: 14 passed. `test/browser-sites.py`: 7 passed. Both Chromium on localhost names, not real HTTPS.

## Open security issues
- **Halo browser tabs still share one origin.** The toolbar reads tab frames directly; isolating them means moving URL, title and history to postMessage first.
- A proxied page can write a parent-domain cookie that other site hosts receive (it cannot read theirs). Listing the engine domain on the Public Suffix List would block this.
- Site hosts are same-site with each other, so cross-site request forgery between them is not prevented.
- Cookies are no longer shared between subdomains of one site in game frames.
- LuminSDK still has full Pond access. The Worker has no isolation.

## Not done
LuminSDK isolation, Worker and Wrangler, navigation work, full security audit, performance changes (so no new benchmarks), live website testing, real HTTPS deployment.
