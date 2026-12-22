# Phase 7 (partial). Not production-ready.

## Changed (setting cookies, `SITE_ISOLATION=games`)
- Settings count only under `__Host-` names and only on the main engine host; plain and site-host copies are ignored. `__halo_last` and the sign-in cookie are excluded.
- They are `Secure; SameSite=None; Partitioned`, so they now save when the Pond and engine are different sites (they did not before).
- Deleting `__Host-` cookies now sends `Secure`; Phase 6 omitted it, so browsers would have refused those deletions.
- Saved settings reset once after upgrading.

## Results (local; self-signed HTTPS for the site test)
- `node --test`: 47/47 on the final code.
- Chromium: sites 12/12, isolation 14/14, autoload 8/8. The autoload test now waits up to 90s: with a 40s window, two-host checks failed twice because the fourth attempt was still running.

## Still open
- Proxied Halo tabs share the main engine origin and can still write any setting cookie there.
- Halo tabs' site cookies may not persist when the engine is framed from another site (same browser rule; not tested).
- LuminSDK has full Pond access. The Worker has no isolation.

## Not done
Disconnect detection, loader integrity, tab isolation, LuminSDK, Worker/Wrangler, navigation, performance, live-site testing.
