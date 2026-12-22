# Loader sources, checks and engine recovery, in real Chromium. Run: python3 test/browser-bootstrap.py
import os, subprocess, time, urllib.request
from playwright.sync_api import sync_playwright
fails=0
def ok(name,v,extra=''):
    global fails; fails+=not v; print(('PASS ' if v else 'FAIL ')+name+('' if v else f' {extra}'))
CODE=open('hub/loader.js','rb').read()
A,B='https://a.test/loader.js','https://b.test/loader.js'
CORS={'access-control-allow-origin':'*'}
def good(r): r.fulfill(body=CODE,content_type='application/javascript',headers=CORS)
BAD={'server error':dict(status=503,content_type='application/javascript',body='x'),
     'HTML answer':dict(status=200,content_type='text/html',body=CODE),
     'version mismatch':dict(status=200,content_type='text/javascript',body=CODE.replace(b'halo-loader 1.0.0',b'halo-loader 0.9.0')),
     'integrity mismatch':dict(status=200,content_type='text/javascript',body=CODE+b'\nwindow.__evil=1;'),
     'invalid JavaScript':dict(status=200,content_type='text/javascript',body=b'/* halo-loader 1.0.0 */\n}{')}
def run(split,P):
    POND=f'http://localhost:{P}'; ENG=f'http://127.0.0.1:{P}'; mode='two-host' if split else 'single-host'
    env={**os.environ,'PORT':str(P),'SHARDS':'0','VAULT_PORT':'0','LOADER_SOURCES':f'{A},{B}'}
    if split: env.update(POND_ORIGIN=POND,ENGINE_ORIGIN=ENG)
    srv=subprocess.Popen(['node','server.js'],env=env,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    try:
        for _ in range(50):
            try: urllib.request.urlopen(POND+'/healthz'); break
            except Exception: time.sleep(.2)
        with sync_playwright() as p:
            b=p.chromium.launch()
            def page(primary,a,bb,init=None):
                ctx=b.new_context(service_workers='block'); pg=ctx.new_page()
                if init: pg.add_init_script(init)
                ctx.route(lambda u:u.startswith(POND+'/hub/loader.js'),primary)
                ctx.route(A,a); ctx.route(B,bb)
                pg.goto(POND+'/',wait_until='domcontentloaded'); return ctx,pg
            def state(pg): return pg.evaluate('__haloBootstrap')
            def wait(pg,cond,s=30):
                end=time.time()+s
                while time.time()<end:
                    try:
                        if cond(): return True
                    except Exception: pass
                    pg.wait_for_timeout(300)
                return False
            def engine(pg):
                for f in pg.frames:
                    if f.url.endswith('/halo') and f.evaluate('typeof window.__haloOpenTab')=='function': return f
            down=lambda r:r.abort()
            if not split:
                for name,answer in BAD.items():
                    bad=(lambda x:lambda r:r.fulfill(headers=CORS,**x))(answer)
                    ctx,pg=page(bad,bad,good)
                    wait(pg,lambda:state(pg)['state']=='ready'); s=state(pg)
                    ok(f'{name} is rejected, next valid source wins',s['source']==B and not pg.evaluate('window.__evil'),s)
                    ctx.close()
                hung=[]
                spy="""window.__signals=[];const f=window.fetch;window.fetch=(u,o)=>{if(String(u).includes('loader.js'))__signals.push(o.signal);return f(u,o)}"""
                ctx,pg=page(lambda r:hung.append(r),good,lambda r:hung.append(r),spy)
                wait(pg,lambda:state(pg)['state']=='ready'); s=state(pg)
                ok('all sources are asked at once and the first valid one wins',len(hung)==2 and s['source']==A,(len(hung),s))
                ok('the other requests are cancelled',pg.evaluate('__signals.length===3&&__signals.every(s=>s.aborted)'))
                ok('winner is remembered and there is one loader',pg.evaluate("sessionStorage.getItem('halo-loader-source')")==A and pg.evaluate("document.querySelectorAll('#kl').length")==1)
                pg.add_script_tag(url='/hub/bootstrap.js')
                ok('running the bootstrap again adds nothing',pg.evaluate("document.querySelectorAll('#kl').length")==1)
                ctx.close()
                ctx,pg=page(good,down,down,"Object.defineProperty(Crypto.prototype,'subtle',{get:()=>undefined})")
                ok('hash check works without crypto.subtle (plain HTTP)',wait(pg,lambda:state(pg)['state']=='ready'),state(pg))
                ctx.close()
                broken=[1]
                flaky=lambda r: r.abort() if broken else good(r)
                ctx,pg=page(flaky,down,down)
                ok('stops after bounded retries',wait(pg,lambda:state(pg)['state']=='failed',40) and len(state(pg)['errors'])==12,len(state(pg)['errors']))
                pg.evaluate("KrapsLoader.browse('https://example.com/')"); broken.clear()
                pg.evaluate("dispatchEvent(new Event('online'))")
                ok('network restoration loads the loader and engine',wait(pg,lambda:engine(pg)),state(pg))
                ctx.close()
            ctx,pg=page(good,down,down)
            t0=time.time(); up=wait(pg,lambda:engine(pg),90)
            ok(f'{mode}: engine starts by itself',up); print(f'  took {time.time()-t0:.1f}s')
            pg.wait_for_timeout(1500)
            pg.evaluate("document.querySelector('#haloFrame').contentWindow.location.replace('about:blank')" if not split
                        else "document.querySelector('#haloFrame').src='about:blank#dead'")
            ok(f'{mode}: a dead engine frame is detected and restarted',wait(pg,lambda:engine(pg),60))
            first=engine(pg); first.evaluate('window.__same=1'); pg.wait_for_timeout(45000)
            ok(f'{mode}: a healthy engine is left alone',engine(pg).evaluate('window.__same')==1)
            ctx.close(); b.close()
    finally: srv.kill()
import sys
for split in [int(a) for a in sys.argv[1:]] or [0,1]: run(bool(split),18291+split)
raise SystemExit(fails)
