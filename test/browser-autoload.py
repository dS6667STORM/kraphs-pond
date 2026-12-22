# Automatic engine start and recovery, in real Chromium. Run: python3 test/browser-autoload.py
import os, subprocess, time, urllib.request
from playwright.sync_api import sync_playwright
fails=0
def ok(name,v):
    global fails; fails+=not v; print(('PASS ' if v else 'FAIL ')+name)
def run(split,P):
    POND=f'http://localhost:{P}'; ENG=f'http://127.0.0.1:{P}'; mode='two-host' if split else 'single-host'
    env={**os.environ,'PORT':str(P),'SHARDS':'0','VAULT_PORT':'0'}
    if split: env.update(POND_ORIGIN=POND,ENGINE_ORIGIN=ENG)
    srv=subprocess.Popen(['node','server.js'],env=env,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    try:
        for _ in range(50):
            try: urllib.request.urlopen(POND+'/healthz'); break
            except Exception: time.sleep(.2)
        with sync_playwright() as p:
            b=p.chromium.launch()
            for bad in (0,2,99):
                ctx=b.new_context(service_workers='block'); pg=ctx.new_page(); hits=[]
                def route(r):
                    hits.append(1)
                    if len(hits)<=bad: r.fulfill(status=503,content_type='text/html',body='down')
                    else: r.continue_()
                ctx.route(lambda u: u.split('?')[0].endswith('/halo'),route)
                pg.goto(POND+'/',wait_until='domcontentloaded')
                if not bad: pg.evaluate("()=>{KrapsLoader.start();KrapsLoader.start()}")
                label=lambda: pg.text_content('#page-browser .browser-bar span')
                def up():
                    try: return any(f.url.endswith('/halo') and f.evaluate('typeof window.__haloOpenTab')=='function' for f in pg.frames)
                    except Exception: return False  # the frame navigated while being asked
                end=time.time()+90
                while time.time()<end:
                    pg.wait_for_timeout(500)
                    if (bad<99 and up()) or "Couldn't start" in label(): break
                pg.wait_for_timeout(4000)
                if bad<99: ok(f'{mode}: ready by itself after {bad} failed starts ({len(hits)} requests)',up() and len(hits)==bad+1)
                else: ok(f'{mode}: stops after 4 attempts ({len(hits)}) and says so',len(hits)==4 and "Couldn't start" in label())
                if bad==99:
                    bad_now=len(hits); ctx.unroute_all()
                    pg.evaluate("()=>KrapsLoader.browse('https://example.com/')")
                    end=time.time()+15
                    while time.time()<end and not up(): pg.wait_for_timeout(500)
                    ok(f'{mode}: opening a site retries and recovers',up())
                ctx.close()
            b.close()
    finally: srv.kill()
run(False,18281); run(True,18282)
raise SystemExit(fails)
