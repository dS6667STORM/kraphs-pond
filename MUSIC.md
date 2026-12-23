# Pond Music (/music)

## Keys
Never put a key in a file you upload or share.

**Cloudflare** (run inside `cloudflare/`; each command asks you to paste the key):

    npm install
    npx wrangler login
    npx wrangler secret put AUDIUS_API_KEY
    npm run deploy

**Node on your computer:** add `AUDIUS_API_KEY=` and `EPIDEMIC_API_KEY=` to `.env`,
run `node server.js`, open http://localhost:8080/music

## Epidemic Sound
The tab appears only when `EPIDEMIC_API_KEY` is set. The free plan is for testing only,
so do not add that key to your public site unless you have a paid API plan.
Before going live it also expects play reporting, which is not built yet.

## Jamendo
Not included.
