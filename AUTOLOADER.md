# Halo auto loader

Order: hub page → `hub/bootstrap.js` → `hub/loader.js` → `KrapsLoader.init()` → Halo Engine. Nothing to press, no new UI.

## What it does
- The server writes the loader's version and SHA-256 into the hub page.
- The bootstrap requests all sources at once. The first copy with status 200, a JavaScript content type, the right version and the right hash wins; the other requests are cancelled.
- A round has a 10s limit. Retries wait 1s, 3s and 8s, then stop until the network returns or the person opens a game or site.
- The engine keeps its own limits (4 attempts, 45s each). Once ready, it is checked every 10s; after 3 misses it restarts (open tabs close).
- Diagnostics: `__haloBootstrap` in the console (state, winning source, rejected sources).

## Deploy
Deploy as before (`node server.js`, see DEPLOY.md). No new setting is required.

Optional extra sources:

    LOADER_SOURCES=https://mirror.example/loader.js,https://other.example/loader.js

- Each must be your own copy, **byte-identical** to `hub/loader.js`, served as JavaScript with `Access-Control-Allow-Origin` set to your Pond's address. Redirects are rejected.
- After editing the loader, upload it to every mirror. Stale copies are rejected. Change the version in both of its first lines if you bump it.
- Cloudflare: set `LOADER_SOURCES` when running the build.

## Limits
- Mirrors only replace a failed `loader.js`. The hub page, bootstrap and engine still come from your deployment, so a mirror does not help if that is down.
- The hash comes from the hub page, so it does not protect against a compromised server.
- Compared with the supplied opium.html: same concurrent fetch, first valid copy, abort, inline injection. Added here: SHA-256, version check, retries, engine recovery. Not copied: its decoy tutoring page, obfuscation, loading text and third-party mirror list.
