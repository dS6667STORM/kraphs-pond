# Karph's Pond on Cloudflare (free plan)

A plain Worker plus static assets. No Docker, no Containers, no paid plan.

```
cd cloudflare
npm install
npx wrangler login
npm run deploy
```
You get `https://karphs-pond.<you>.workers.dev`. Test locally first with `npm run dev`.

## How it stays free and fast
- The hub (`/`), Cinema (`/cinema`), the browser UI (`/halo`) and all images/videos are **static assets**:
  Cloudflare serves them from its edge, free, unlimited, and without running any code.
- Only `/p/...` (websites opened in the browser) runs the Worker. Pages stream through Cloudflare's native
  `HTMLRewriter`, JavaScript is never rewritten, and static files are cached at the edge.
- Game lists, art and fonts load **direct** by default so they don't use your Worker's 100,000 requests/day.

## Games
- Every game opens through `/p/` (Settings, "games via proxy"). Each game page and its files are Worker requests, so
  a heavy day of playing counts against the 100,000/day limit. CDN files (jsDelivr, GitHub, GameMonetize...) are cached
  at the edge, so the same game opened again is cheap.
- The big library is `hub/games-extra.json` (77k games). To rebuild it from a new CSV:
  `python3 tools/build_extra_games.py all_games.csv hub/games-extra.json`, then `npm run deploy`.
- CDNs that label HTML/JS as `text/plain` are handled: the Worker uses the file's extension to pick the type.

## YouTube and "verify you are human"
- The Worker sends the real page's Origin/Referer, the Google consent cookies and prunes YouTube ad data.
  YouTube still decides per request whether to serve data-centre addresses (Cloudflare's); if it shows
  "sign in to confirm you're not a bot", that is YouTube refusing the Worker's address, not a bug here.
- reCAPTCHA / Turnstile / hCaptcha tie their answer to the site's real hostname, and a proxy has a different one,
  so those checks can fail inside any proxy. When a site's Cloudflare check blocks the Worker, you get a page with a
  link to open the site in a normal tab to pass it there.

## Cinema
Players and posters load directly, which is what works reliably on a free Worker. If a network blocks the
player sites, open `/cinema?proxy=1` once to send player pages through `/p/` (`?proxy=0` turns it off).

## Limits of the free plan
- 100,000 Worker requests per day (only `/p/` counts). Heavy browsing or proxied video can use that up.
- No extensions store, no password-manager vault, no server-side cache or per-visitor rate limit
  (those need a long-running server). Use Cloudflare's dashboard rate limiting if you need it.
- Cloudflare's terms apply to what you run. Public proxies and video proxying can get a Worker suspended.
  Keep the link to people you trust.
- Sites that sit behind Cloudflare's own bot challenge may refuse a Worker.

## Protection (optional, free)
- **Access key.** Run `npx wrangler secret put ACCESS_KEY` and type a passphrase. Websites opened through `/p/` then need it
  once per device (`/__halo/unlock`, remembered 30 days). The hub itself stays public; only the proxy is locked. Remove the
  secret to open it again.
- **Rate limits.** `wrangler.jsonc` has per-visitor limits (600 proxied requests/min, 5 key attempts/min). Edit the numbers if needed.
- **Hardening.** Private/internal addresses in any spelling (decimal, hex, IPv6), odd ports, and user@host tricks are refused;
  uploads over 25 MB and unusual methods are refused; proxied pages and `robots.txt` tell search engines not to index.
