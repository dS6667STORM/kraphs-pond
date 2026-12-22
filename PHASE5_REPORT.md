# Phase 5 (partial). Not production-ready.

## Fixed
With `SITE_ISOLATION=games`, a request from a different origin that is merely "same-site" no longer carries proxied cookies. Before, a page on one site host could send another site's requests with that site's cookies.

Side effect: a redirect or link that crosses site hosts loads its first document without cookies, which can break some sign-in flows.

## Test results (local, not real HTTPS domains)
- `node --test`: 46 passed, 0 failed. The new `test/csrf.test.js` fails on the Phase 4 code.
- `test/browser-isolation.py`: 14 passed. `test/browser-sites.py`: 7 passed.

## Critical issues still open
- Halo browser tabs share one origin.
- LuminSDK has full Pond access.
- The Cloudflare Worker has no isolation.
- A proxied page can still plant a parent-domain cookie that another site host receives, which the server cannot tell apart from that site's own. Options: Public Suffix List entry for a dedicated engine domain, or `__Host-` cookie names (needs server and client changes, HTTPS only).

## Not done
Tab message protocol, per-site origins for tabs, LuminSDK isolation, Worker and Wrangler, navigation work, full audit, profiling and benchmarks, real domain testing.
