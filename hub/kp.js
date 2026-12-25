(()=>{'use strict';
const get=k=>{try{return localStorage.getItem(k)}catch{return null}},set=(k,v)=>{try{localStorage.setItem(k,v)}catch{}};
const walls=['moon','dawn','noon','dusk'];
const svg=(b,h=2)=>`url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" stroke="#0b1f14" stroke-width="2">${b}</svg>`)}") ${h} ${h}, auto`;
const arrow=c=>`<path fill="${c}" d="M2 2l9 25 4-10 11-3z"/>`;
const curs={System:'',Lily:svg(arrow('#9bdc4a')),Lotus:svg(arrow('#f4a9c4')),Moon:svg(arrow('#f1f7dc')),
Tadpole:svg('<path fill="#6fcf78" d="M3 3q14-4 14 9 0 4 5 7t8 11q-9-2-13-9-15 2-14-18z"/>',4),
Firefly:svg('<circle cx="16" cy="16" r="11" fill="#f2e24c" opacity=".45" stroke="none"/><circle cx="16" cy="16" r="5" fill="#f2c94c"/>',16),
Froggy:svg('<ellipse cx="16" cy="20" rx="13" ry="10" fill="#6fcf78"/><circle cx="9" cy="9" r="6" fill="#fff"/><circle cx="23" cy="9" r="6" fill="#fff"/><circle cx="9" cy="9" r="2"/><circle cx="23" cy="9" r="2"/>',9),
Reed:svg('<path d="M3 3l24 26" stroke="#6fcf78" stroke-width="3"/><path d="M3 3l11 7-3 4z" fill="#8a5a34"/>')};
const st=document.head.appendChild(document.createElement('style'));
function paint(){
 const w=walls.includes(get('kp-wall'))?get('kp-wall'):'',c=curs[get('kp-cur')];
 const u=`url(/hub/media/walls/${w||'moon'}.jpg) center/cover fixed`;
 st.textContent=`#ntp{background:${u}!important}`+(w?`html body{background:${u}!important}#pondVideoBackground,#pond-scene,#pondAtmos{display:none!important}`:'')+(c?`html,html *{cursor:${c}!important}`:'');}
const panel=document.querySelector('#pond-themes > div'),rail=document.querySelector('.topbar');
const btn=(to,html,fn)=>{const e=document.createElement('button');e.type='button';e.innerHTML=html;e.onclick=fn;to.append(e);return e};
if(panel&&rail){
 st.id='kp-style';
 document.head.appendChild(document.createElement('style')).textContent='#v3-walls{display:none!important}';
 panel.addEventListener('click',e=>{if(e.target.closest('[data-theme]')){set('kp-wall','');paint()}});
 const first=panel.querySelector("[data-theme]");for(const w of walls){const e=btn(panel,w[0].toUpperCase()+w.slice(1)+' 4K',()=>{set('kp-wall',w);paint()});e.style.background=`linear-gradient(#0005,#0005),url(/hub/media/walls/${w}-t.jpg) center/cover`;panel.insertBefore(e,first)}
 const h=panel.appendChild(document.createElement('h3'));h.textContent='Cursors';
 for(const n in curs)btn(panel,n,()=>{set('kp-cur',n);paint()});
 const chat=rail.querySelector('.nav-btn[data-go="chat"]'),side=chat.cloneNode(true);
 delete side.dataset.go;side.setAttribute('aria-label','Wallpapers');side.title='Wallpapers';
 side.querySelector('svg').innerHTML='<path fill="none" stroke="currentColor" stroke-width="2" d="M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4"/>';
 for(const n of side.childNodes)if(n.nodeName!=='svg'&&n.textContent.trim())n.textContent='Wallpapers';
 side.onclick=()=>{document.getElementById('pond-themes').hidden=false};
 chat.after(side);
}else if(window===top){
const box=document.createElement('div');
box.innerHTML=`<style>#kpb{position:fixed;right:14px;bottom:64px;z-index:99998;font:600 13px system-ui;color:#f1f7dc}#kpb button{font:inherit;color:inherit;background:#10251a;border:2px solid #3b6b48;border-radius:8px;padding:8px 12px}#kpb button:hover{border-color:#9bdc4a}#kpp{background:#0d2016;border:2px solid #3b6b48;border-radius:12px;padding:12px;margin-bottom:8px;width:320px;max-width:85vw}#kpp[hidden]{display:none}#kpp div{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0 12px}#kpp img{display:block;width:128px;border-radius:4px}</style><div id="kpb"><div id="kpp" hidden>Wallpaper, 4K<div id="kpw"></div>Cursor<div id="kpc"></div></div><button id="kpt" type="button">Change look</button></div>`;
document.body.append(box);
const add=(to,key,val,html)=>{const b=document.createElement('button');b.type='button';b.innerHTML=html;b.onclick=()=>{set(key,val);paint()};box.querySelector(to).append(b)};
for(const w of walls)add('#kpw','kp-wall',w,`<img src="/hub/media/walls/${w}-t.jpg" alt="${w}">`);
add('#kpw','kp-wall','','Theme default');
for(const n in curs)add('#kpc','kp-cur',n,n);
box.querySelector('#kpt').onclick=()=>box.querySelector('#kpp').hidden^=1;
}
addEventListener('storage',paint);
paint();})();(()=>{const c=document.querySelector('.topbar .nav-btn[data-go="cloud"]');if(c)c.onclick=()=>{location.href='/hub/cloud.html'};
// a game logo that fails to load gets a titled cover, so no card is left empty
const fix=i=>{const card=i.closest?.('.game-card');if(!card||i.dataset.kp)return;i.dataset.kp=1;const t=(card.innerText||'Game').replace(/[☆★]/g,'').trim().split('\n')[0].slice(0,22).replace(/[<&>]/g,'');
i.src='data:image/svg+xml,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 240"><rect width="320" height="240" fill="#1f4a32"/><circle cx="135" cy="70" r="20" fill="#9bdc4a"/><circle cx="185" cy="70" r="20" fill="#9bdc4a"/><ellipse cx="160" cy="105" rx="55" ry="35" fill="#9bdc4a"/><text x="160" y="185" fill="#eef6dc" font-family="sans-serif" font-weight="bold" font-size="22" text-anchor="middle">${t}</text></svg>`)};
document.addEventListener('error',e=>{if(e.target.tagName==='IMG')fix(e.target)},true);})();
(()=>{const hero=document.querySelector('#page-home .hero'),tiles=document.getElementById('v3-tiles'),rail=document.querySelector('.topbar');if(!hero||!tiles||!rail)return;
const icon=d=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
const icons={Games:'M7 8h10a4 4 0 014 4v2a3 3 0 01-5 2l-1-1H9l-1 1a3 3 0 01-5-2v-2a4 4 0 014-4zM8 10v4M6 12h4M16 11h.01M18 13h.01',Chat:'M4 5h16v11H9l-5 4z',Music:'M9 18V5l11-2v13M9 18a3 3 0 11-3-3 3 3 0 013 3zM20 16a3 3 0 11-3-3 3 3 0 013 3z',Wallpapers:'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4',Cloud:'M7 18a5 5 0 11.5-10A6 6 0 0119 10a4 4 0 01-1 8z'};
const cloud=document.createElement('button');cloud.type='button';cloud.innerHTML='<b>Cloud</b><span>Stream a game</span>';cloud.onclick=()=>{location.href='/hub/cloud.html'};tiles.children[0].after(cloud);
for(const t of tiles.children){const n=t.querySelector('b').textContent;t.insertAdjacentHTML('afterbegin',icon(icons[n]))}
const hi=document.createElement('p');hi.id='kp-hi';hero.prepend(hi);
const tick=()=>{const d=new Date(),h=d.getHours();hi.textContent=`${h<12?'Good morning':h<18?'Good afternoon':'Good evening'}. It’s ${d.toLocaleTimeString([],{hour:'numeric',minute:'2-digit'})}.`};tick();setInterval(tick,15000);})();
(()=>{const b=document.getElementById('homeSearchGo');if(!b)return;
// older theme rules win over stylesheets here, so the colours go on the button itself
for(const [k,v] of [['background','#9bdc4a'],['color','#0b1f14'],['border','0']])b.style.setProperty(k,v,'important');
for(const e of b.querySelectorAll('svg,svg *'))e.style.setProperty('stroke','#0b1f14','important');})();
