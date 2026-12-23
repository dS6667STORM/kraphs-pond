// Builds ./dist (the static assets) and stamps the client script version into worker.js's copy.
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto';
const root = path.resolve(import.meta.dirname, '..'), dist = path.join(import.meta.dirname, 'dist');
fs.rmSync(dist, { recursive: true, force: true });
const put = (from, to) => { fs.mkdirSync(path.dirname(path.join(dist, to)), { recursive: true }); fs.copyFileSync(path.join(root, from), path.join(dist, to)); };
const walk = (dir, fn) => fs.readdirSync(dir, { withFileTypes: true }).forEach((e) => e.isDirectory() ? walk(path.join(dir, e.name), fn) : fn(path.join(dir, e.name)));

walk(path.join(root, 'hub'), (f) => { const r = path.relative(root, f); put(r, r); });          // /hub/...
put('hub/index.html', 'index.html'); put('hub/index.html', 'games/index.html');              // / and /games
put('hub/music.html', 'music/index.html'); put('hub/cinema/index.html', 'cinema/index.html'); put('public/index.html', 'halo/index.html'); // /cinema, /halo
walk(path.join(root, 'public'), (f) => { const r = path.relative(path.join(root, 'public'), f); if (r !== 'index.html') put('public/' + r, '__halo/ui/' + r); });

// The hub page carries the loader's version and hash (hub/bootstrap.js checks them).
const { default: manifest } = await import('../proxy/loader-manifest.js');
for (const f of ['index.html', 'games/index.html', 'hub/index.html']) {
  const file = path.join(dist, f);
  fs.writeFileSync(file, manifest.stamp(fs.readFileSync(file, 'utf8'), fs.readFileSync(path.join(root, 'hub/loader.js')), process.env.LOADER_SOURCES));
}

// ---- Cloudflare-only tweaks (the Node server keeps its own behavior) ----
const ov = (f) => path.join(import.meta.dirname, 'overlay', f);
fs.copyFileSync(ov('cinema-proxy.js'), path.join(dist, 'hub/cinema/js/proxy.js'));
fs.copyFileSync(ov('speed.js'), path.join(dist, 'hub/pond-speed.js'));
fs.copyFileSync(ov('polish.css'), path.join(dist, 'hub/pond-polish.css'));
const extra = '<link rel="preload" href="/hub/games-extra.json" as="fetch" crossorigin="anonymous"><link rel="preconnect" href="https://cdn.jsdelivr.net" crossorigin><link rel="preconnect" href="https://img.gamemonetize.com"><link rel="preconnect" href="https://image.tmdb.org" crossorigin><link rel="stylesheet" href="/hub/pond-polish.css"><script src="/hub/pond-speed.js" defer></script>';
for (const f of ['index.html', 'games/index.html', 'halo/index.html', 'cinema/index.html']) {
  const file = path.join(dist, f);
  let h = fs.readFileSync(file, 'utf8');
  // A free Worker allows 100k requests/day: game lists, art and fonts load direct by default.
  h = h.replace('useEngine:true', 'useEngine:false').replaceAll('/p/https/fonts.googleapis.com/', 'https://fonts.googleapis.com/');
  h = h.replace('</head>', extra + '</head>');
  fs.writeFileSync(file, h);
}

const hooks = fs.readFileSync(path.join(root, 'proxy/worker-hooks.js'), 'utf8').split('\n')
  .filter((l) => l.trim() && !/^\s*\/\//.test(l)).map((l) => l.trim()).join(' ');
const client = fs.readFileSync(path.join(root, 'proxy/client.js'), 'utf8').replace('"__HALO_WORKER_HOOKS__"', () => JSON.stringify(hooks));
const ver = crypto.createHash('sha1').update(client).digest('hex').slice(0, 10);
fs.mkdirSync(path.join(dist, '__halo', '_v' + ver), { recursive: true });
fs.writeFileSync(path.join(dist, '__halo', '_v' + ver, 'client.js'), client);

fs.writeFileSync(path.join(dist, '_headers'), `/hub/media/*\n  Cache-Control: public, max-age=31536000, immutable\n/__halo/_v*\n  Cache-Control: public, max-age=31536000, immutable\n/hub/games-extra.json\n  Cache-Control: public, max-age=86400, stale-while-revalidate=604800\n/hub/*\n  Cache-Control: public, max-age=3600\n/__halo/ui/*\n  Cache-Control: public, max-age=3600\n/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n`);
fs.writeFileSync(path.join(dist, 'robots.txt'), 'User-agent: *\nDisallow: /\n');
const w = path.join(import.meta.dirname, 'worker.js');
fs.writeFileSync(w, fs.readFileSync(w, 'utf8').replace(/const CLIENT_VER = '[^']*';/, `const CLIENT_VER = '${ver}';`));
console.log('dist ready, client', ver);
