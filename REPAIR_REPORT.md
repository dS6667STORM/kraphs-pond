# Repair report

## Changed
- `proxy/net.js`: cloud metadata and link-local addresses are blocked even with `ALLOW_PRIVATE_HOSTS=1`, both as typed and after DNS lookup. Cause of the 403/502 failure: that setting turned off every block, so the server tried to connect.
- `server.js`, `hub/loader.js`: a game page shown as source text is reloaded once as HTML (raw.githubusercontent.com, gist, jsDelivr only).
- `hub/loader.js`: a failed or slow engine start can now be retried without reloading the Pond; queued addresses are not duplicated.
- Tests: new `test/metadata.test.js`; the hub test now checks the refusal is the engine's own.

## Tests
- `node --test`: 43 passed, 0 failed.
- Metadata request with `ALLOW_PRIVATE_HOSTS=1`: 403 "Address blocked".
- Worker `hostAllowed`: refuses the metadata, loopback and numeric addresses tried. Worker unchanged.

## Not verified
- The HTML-as-text reload and the loader retry were not run in a browser.
- Google, TikTok, GeForce NOW, Xbox Cloud Gaming and games were not tried against the live sites.
- The Worker was not run under Wrangler.

## Known limitations
- **Security, not fixed:** proxied pages share the Pond's origin, and the frames use `allow-scripts allow-same-origin`. A proxied page can reach the parent page, its storage and script-readable cookies of other proxied sites. The fix is to serve `/halo` and `/p/` from a second hostname and talk to the Pond by `postMessage`. Until then, don't sign in to important accounts through it.
- GeForce NOW and Xbox Cloud Gaming stream over WebRTC, which this HTTP/WebSocket proxy does not relay. Expect streaming not to work.

## Not done
Full security audit, navigation/history rework, performance work and benchmarks, broader Node/Worker alignment.
