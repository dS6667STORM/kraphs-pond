# Real-browser check of two-hostname mode. Run: python3 test/browser-isolation.py  (needs Playwright + Chromium)
import os, subprocess, threading, time, urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from playwright.sync_api import sync_playwright

EVIL = b"""<!doctype html><title>evil</title><p id=r></p><script>
const t=n=>{try{return String(n())}catch(e){return 'blocked'}};
let w=window; while(w.parent!==w && w.parent.parent!==w.parent) w=w.parent;
r.textContent=[t(()=>w.parent.document.title),t(()=>w.parent.localStorage.getItem('secret'))].join(',');
try{window.top.location='about:blank'}catch(e){}
</script>"""
class H(BaseHTTPRequestHandler):
    def do_GET(s):
        s.send_response(200); s.send_header('content-type','text/html'); s.end_headers(); s.wfile.write(EVIL)
    def log_message(s,*a): pass
o=ThreadingHTTPServer(('127.0.0.1',0),H); threading.Thread(target=o.serve_forever,daemon=True).start()
P=18251; POND=f'http://localhost:{P}'; ENG=f'http://127.0.0.1:{P}'
srv=subprocess.Popen(['node','server.js'],env={**os.environ,'PORT':str(P),'SHARDS':'0','VAULT_PORT':'0','ALLOW_PRIVATE_HOSTS':'1','POND_ORIGIN':POND,'ENGINE_ORIGIN':ENG},stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
ok=lambda name,v: print(('PASS ' if v else 'FAIL ')+name)
try:
    for _ in range(50):
        try: urllib.request.urlopen(POND+'/healthz'); break
        except Exception: time.sleep(.2)
    with sync_playwright() as p:
        b=p.chromium.launch(); pg=b.new_page()
        pg.goto(POND+'/',wait_until='domcontentloaded'); pg.evaluate("localStorage.setItem('secret','s3cret')")
        def wait(fn,sec=20):
            end=time.time()+sec
            while time.time()<end:
                v=fn()
                if v: return v
                pg.wait_for_timeout(200)
        halo=wait(lambda: next((f for f in pg.frames if f.url.startswith(ENG+'/halo')),None))
        ok('Halo loads from the engine origin',halo)
        url=f'http://127.0.0.1:{o.server_port}/'
        pg.evaluate("u=>KrapsLoader.browse(u)",url)
        def result():
            for f in pg.frames:
                try:
                    if f.evaluate("document.title")=='evil': return f.evaluate("r.textContent")
                except Exception: pass
        got=wait(result)
        ok(f'URL opens through postMessage; page cannot read the Pond ({got})',got=='blocked,blocked')
        pg.wait_for_timeout(1000); ok('proxied page cannot navigate the Pond away',pg.url.startswith(POND))
        pg.evaluate("u=>KrapsLoader.open('evil',()=>'/p/http/'+u.slice(7))",url)
        g=wait(lambda: next((f for f in pg.frames if f.parent_frame==pg.main_frame and '__halo_html' in f.url),None))
        ok('game frame loads from the engine origin',g and g.url.startswith(ENG))
        ok('game cannot read the Pond',g and wait(lambda: g.evaluate("window.r && r.textContent"))=='blocked,blocked')
        pg.evaluate("()=>KrapsLoader.open('bad',()=>'/p/http/169.254.169.254/')")
        ok('engine error reaches the loader',wait(lambda: 'Address blocked' in pg.inner_text('#kl .msg')))
        pg.evaluate("()=>KrapsLoader.open('ok',()=>'/p/http/127.0.0.1:%d/')"%o.server_port)
        ok('loader recovers with the next game',wait(lambda: pg.is_hidden('#kl .cover')))
        # Forged messages: wrong origin or wrong source must do nothing.
        pg.evaluate("()=>KrapsLoader.close()"); pg.wait_for_timeout(500)
        tabs=lambda: len(halo.child_frames)
        pg.wait_for_timeout(1000); n=tabs()
        halo.evaluate("()=>window.postMessage({type:'pond:open',url:'https://forged.invalid/'},'*')")
        pg.wait_for_timeout(1000); ok('Halo ignores pond:open from the engine origin',tabs()==n and not any('forged' in f.url for f in pg.frames))
        for bad in ["null","{type:'pond:open'}","{type:'pond:open',url:'javascript:alert(1)'}","{type:'pond:open',url:7}","{type:'eval',url:'https://forged.invalid/'}"]:
            pg.evaluate("e=>document.querySelector('#haloFrame').contentWindow.postMessage(eval('('+%r+')'),e)"%bad,ENG)
        pg.wait_for_timeout(1000); ok('Halo ignores malformed commands from the Pond',tabs()==n)
        pg.evaluate("u=>KrapsLoader.open('ok',()=>'/p/http/'+u.slice(7))",url)
        wait(lambda: pg.is_hidden('#kl .cover'))
        pg.evaluate("()=>window.postMessage({type:'pond:error',title:'FORGED'},'*')")
        halo.evaluate("p=>parent.postMessage({type:'pond:error',title:'FORGED'},p)",POND)
        pg.wait_for_timeout(1000); ok('Pond ignores pond:error from a wrong origin or frame',pg.is_hidden('#kl .cover'))
        # Loader controls
        msg=lambda: pg.inner_text('#kl .msg')
        pg.click('#kl .bar [data-do=stop]'); ok('Stop shows the stopped state',msg()=='Stopped.')
        pg.click('#kl .row [data-do=reload]'); ok('Try again reloads',wait(lambda: pg.is_hidden('#kl .cover')))
        pg.click('#kl .bar [data-do=reload]'); ok('Reload completes',wait(lambda: pg.is_hidden('#kl .cover')))
        pg.go_back(); ok('browser Back closes the game, Pond stays',wait(lambda: pg.is_hidden('#kl')) and pg.url.startswith(POND))
        b.close()
finally: srv.kill(); o.shutdown()
