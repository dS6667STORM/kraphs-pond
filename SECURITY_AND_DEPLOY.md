# Two-hostname isolation

## Deploy
1. Point two hostnames at the same server with HTTPS. Best is two different domains (`pond.example`, `engine-example.net`); two subdomains isolate script access but can still share parent-domain cookies.
2. Add DNS records (CNAME or A) for both, and add both as custom domains at your host.
3. Set `POND_ORIGIN=https://pond.example` and `ENGINE_ORIGIN=https://engine-example.net`.

With either variable missing, the server refuses to start. With both missing, it runs as before, **without isolation**.
The host must pass the real `Host` header through.

## What it does
- Any host other than the engine serves only the hub, health check and non-document files. Document requests are redirected to the engine.
- The Pond sends only `pond:open` (http/https). It accepts only `pond:ready` and `pond:error`, from the exact engine origin and frame.
- Popups stay sandboxed.

## Remaining risks and limits
- Proxied sites still share the engine origin, so they can reach each other's storage and script-readable cookies, and the Halo UI. Don't sign in to important accounts.
- Scripts the Pond itself loads through `/p/` (LuminSDK) still run with full Pond access.
- With `ACCESS_PASSWORD`, the Pond host's `/p/` files need a sign-in cookie it can't get there. This combination is not supported or tested.
- Needs browsers that send `Sec-Fetch-Dest` (HTTPS); others get redirects for hub images and data.
- The Cloudflare Worker has no two-hostname mode.

## Tests run
- `node --test`: 44 passed, 0 failed.
- `test/browser-isolation.py` (Chromium, `localhost` vs `127.0.0.1`): 7 of 7 passed. Not tested on real domains over HTTPS.
- Not tested: forged postMessages from a wrong origin, Back/Forward/Stop, timeouts, HTML-as-text recovery, Wrangler, live websites.

## Benchmark (`node bench/bench.js`, this sandbox, existing script, no optimization made)
```

32 connections, 4s per test, 1 CPUs, Node v22.24.0

test                                              req/s   p50 ms   p99 ms  errors
direct to site: 40 KB script                      11072     2.21    16.13       0
Halo Engine: cached 40 KB script                   7375     4.26     8.66       0
Halo Engine: uncached 40 KB script                 1855    13.99    51.28       0
Halo Engine: HTML page, 600 links rewritten         501    61.19    96.86       0
```
