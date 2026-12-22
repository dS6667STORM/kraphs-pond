# Per-site origins for game frames, in real Chromium. Run: python3 test/browser-sites.py
import os, subprocess, threading, time, urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from playwright.sync_api import sync_playwright

class H(BaseHTTPRequestHandler):
    def do_GET(s):
        s.send_response(200); s.send_header('content-type','text/html'); s.end_headers(); s.wfile.write(b'<!doctype html><title>site</title><p>ok</p>')
    def log_message(s,*a): pass
def site():
    o=ThreadingHTTPServer(('127.0.0.1',0),H); threading.Thread(target=o.serve_forever,daemon=True).start(); return o
a,c=site(),site()
P=18261; POND=f'https://pond.test:{P}'; ENG=f'https://engine.test:{P}'
import ssl, tempfile
d=tempfile.mkdtemp(); CERT,KEY=d+'/c.pem',d+'/k.pem'
subprocess.run(['openssl','req','-x509','-newkey','rsa:2048','-nodes','-days','1','-subj','/CN=engine.test','-keyout',KEY,'-out',CERT],check=True,capture_output=True)
srv=subprocess.Popen(['node','server.js'],env={**os.environ,'TLS_CERT':CERT,'TLS_KEY':KEY,'PORT':str(P),'SHARDS':'0','VAULT_PORT':'0','ALLOW_PRIVATE_HOSTS':'1','POND_ORIGIN':POND,'ENGINE_ORIGIN':ENG,'SITE_ISOLATION':'games'},stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
fails=0
def ok(name,v):
    global fails; fails+=not v; print(('PASS ' if v else 'FAIL ')+name)
try:
    for _ in range(50):
        try: urllib.request.urlopen(f'https://127.0.0.1:{P}/healthz',context=ssl._create_unverified_context()); break
        except Exception: time.sleep(.2)
    with sync_playwright() as p:
        b=p.chromium.launch(args=['--host-resolver-rules=MAP *.test 127.0.0.1','--ignore-certificate-errors','--no-proxy-server']); pg=b.new_context(ignore_https_errors=True).new_page(); pg.goto(POND+'/',wait_until='domcontentloaded')
        def open_game(o):
            pg.evaluate("u=>KrapsLoader.open('g',()=>u)",f'/p/http/127.0.0.1:{o.server_port}/')
            for _ in range(100):
                pg.wait_for_timeout(200)
                for f in pg.frames:
                    try:
                        if f.parent_frame==pg.main_frame and '//s-' in f.url and f.evaluate('document.title')=='site' and pg.is_hidden('#kl .cover'): return f
                    except Exception: pass
        f=open_game(a); ok('game gets its own origin',f)
        one=f.evaluate('location.origin')
        f.evaluate("localStorage.setItem('k','A'); sessionStorage.setItem('k','A'); document.cookie='k=A'")
        f=open_game(c); two=f.evaluate('location.origin'); ok('second site gets another origin',one!=two)
        got=f.evaluate("[localStorage.getItem('k'),sessionStorage.getItem('k'),document.cookie.includes('k=A')]")
        ok(f'second site sees none of the first site\'s storage or cookie {got}',got==[None,None,False])
        ok('game cannot reach the Pond',f.evaluate("(()=>{try{return !parent.document}catch(e){return true}})()"))
        f=open_game(a); ok('first site keeps its storage',f.evaluate("localStorage.getItem('k')")=='A')
        f.evaluate("u=>location.href=u",f'/p/http/127.0.0.1:{c.server_port}/'); pg.wait_for_timeout(2000)
        ok('a link to another site moves to that site\'s origin',f.evaluate('location.origin')==two)
        # Cookie planting: the first site writes parent-domain cookies with the raw browser setter.
        RAW="v=>Object.getOwnPropertyDescriptor(Document.prototype,'cookie')"
        f=open_game(a)
        f.evaluate("""async()=>{for (const name of ['halo~127.0.0.1~sid','__Host-halo~127.0.0.1~sid'])
            try{await cookieStore.set({name,value:'planted',domain:'engine.test',path:'/',sameSite:'none',partitioned:true})}catch(e){}}""")
        f=open_game(c)
        got=f.evaluate('document.cookie'); ok(f'a planted parent-domain cookie is not accepted by another site [{got}]','planted' not in got)
        f.evaluate("document.cookie='sid=mine'"); ok('a site can still set and read its own cookie','sid=mine' in f.evaluate('document.cookie'))
        jar=[k['name'] for k in pg.context.cookies() if k['value']=='planted']
        print('  planted cookies the browser accepted:',jar)
        ok('control: the browser did accept the unprotected planted cookie',any(n.startswith('halo~') for n in jar))
        ok('the browser refused the __Host- cookie with a Domain',not any(n.startswith('__Host-') for n in jar))
        import http.client
        h=http.client.HTTPSConnection('127.0.0.1',P,context=ssl._create_unverified_context()); h.request('GET','/halo',headers={'Host':two.split('//')[1],'Sec-Fetch-Dest':'iframe'}); r=h.getresponse()
        ok('site host does not serve the Halo interface',r.status==307 and r.getheader('location')==ENG+'/halo')
        pg.evaluate("()=>KrapsLoader.start()"); names=[]
        for _ in range(60):
            names=[k['name'] for k in pg.context.cookies(ENG)]
            if '__Host-__halo_sid' in names: break
            pg.wait_for_timeout(500)
        ok('the Halo interface writes its own settings under __Host- names','__Host-__halo_sid' in names and '__halo_sid' not in names)
        b.close()
finally: srv.kill(); a.shutdown(); c.shutdown()
raise SystemExit(fails)
