import assert from 'node:assert/strict';
import {spawn,execFileSync} from 'node:child_process';
import {mkdtempSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import http from 'node:http';
const chrome=['google-chrome','chromium','chromium-browser'].find(x=>{try{execFileSync('which',[x],{stdio:'ignore'});return true}catch{return false}});
if(!chrome)throw Error('Chromium no disponible');
const page=`<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/directorio.css"><link rel="stylesheet" href="/geo-design.css"><style>body{margin:0}#bottom-nav{position:fixed;bottom:0}main{padding:16px;margin:auto;max-width:1180px}header{display:flex;justify-content:space-between}.geo-fixture{padding:12px 0}body>*{box-sizing:border-box}</style></head><body class="geo-redesign"><main class="geo"><header><h1>Directorio GEO</h1><a class="geo-header-admin" href="/admin/">A</a></header><section class="g-hero"><h2>Busca profesionales</h2><div class="g-line"><input placeholder="Nombre"><select><option>Todos los países</option></select><button class="primary">Buscar</button></div></section><div class="g-cards geo-fixture">${[1,2,3].map(n=>'<article class="g-box"><div class="g-person"><div class="g-avatar">AB</div><div><h3>Profesional '+n+'</h3><p>Especialista en SST</p></div></div><p>País · región</p><div class="g-row g-tags"><span class="g-tag">Evaluación de riesgos laborales</span></div><div class="g-actions"><button class="primary">Ver perfil</button><button>☆</button><button>Comparar</button></div></article>').join('')}</div><section id="fixture-admin"></section></main><nav id="bottom-nav">${['Buscar','Mapa','Métricas','Registro','Mi perfil'].map(t=>'<button class="nav-item"><span>'+t+'</span></button>').join('')}</nav><script src="/geo-design.js"></script><script>const host=document.getElementById('fixture-admin');const a=document.createElement('div'),b=document.createElement('form');a.textContent='Resumen';b.innerHTML='<input name="cargo" value="Especialista SST"><button type="button">Guardar</button>';GeoDesign.tabs(host,[{key:'resumen',title:'Resumen',nodes:[a]},{key:'empleo',title:'Bolsa de empleo',nodes:[b]}],{sidebar:true});</script></body></html>`;
const server=http.createServer((req,res)=>{const files={'/directorio.css':'directorio.css','/geo-design.css':'geo-design.css','/geo-design.js':'geo-design.js'};if(files[req.url]){res.setHeader('Content-Type',req.url.endsWith('.css')?'text/css':'text/javascript');res.end(readFileSync(files[req.url]));}else{res.setHeader('Content-Type','text/html');res.end(page)}});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const folder=mkdtempSync(join(tmpdir(),'geo-chrome-'));
const proc=spawn(chrome,['--headless','--no-sandbox','--disable-dev-shm-usage','--disable-gpu','--remote-debugging-port=9223','--user-data-dir='+folder,'about:blank'],{stdio:'ignore'});
const delay=ms=>new Promise(r=>setTimeout(r,ms));
let socket;
try{
 let target;for(let i=0;i<80;i++){try{const list=await(await fetch('http://127.0.0.1:9223/json/list')).json();target=list.find(x=>x.type==='page');if(target)break}catch{}await delay(150)}
 assert.ok(target,'Navegador disponible');
 socket=new WebSocket(target.webSocketDebuggerUrl);await new Promise((r,j)=>{socket.addEventListener('open',r,{once:true});socket.addEventListener('error',j,{once:true})});
 let id=0;const pending=new Map();
 socket.addEventListener('message',ev=>{const msg=JSON.parse(ev.data);const p=pending.get(msg.id);if(!p)return;pending.delete(msg.id);msg.error?p.reject(Error(msg.error.message)):p.resolve(msg.result)});
 const send=(method,params={})=>new Promise((resolve,reject)=>{const n=++id;pending.set(n,{resolve,reject});socket.send(JSON.stringify({id:n,method,params}))});
 await send('Page.enable');
 const evaluate=async expression=>(await send('Runtime.evaluate',{expression,returnByValue:true})).result.value;
 for(const width of [360,390,768,1280]){
  await send('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile:false});
  await send('Page.navigate',{url:'http://127.0.0.1:'+server.address().port+'/'});
  let ready=false;for(let i=0;i<60;i++){try{ready=await evaluate("document.readyState==='complete'&&!!document.querySelector('[data-module=empleo]')");if(ready)break}catch{}await delay(100)}
  assert.ok(ready,'Interfaz cargada '+width);
  const info=await evaluate(`(()=>{const nav=[...document.querySelectorAll('#bottom-nav button')].map(x=>x.getBoundingClientRect().width);const cards=[...document.querySelectorAll('.g-cards article')].map(x=>({w:x.clientWidth,h:x.getBoundingClientRect().height}));document.querySelector('[data-module=empleo]').click();return {width:innerWidth,scroll:document.documentElement.scrollWidth,nav,cards,selected:document.querySelector('[data-module=empleo]').getAttribute('aria-selected'),input:document.querySelector('[name=cargo]').value}})()`);
  assert.equal(info.width,width);assert.ok(info.scroll<=width+1,JSON.stringify(info));assert.ok(Math.max(...info.nav)-Math.min(...info.nav)<1.1,JSON.stringify(info));assert.equal(info.selected,'true');assert.equal(info.input,'Especialista SST');if(width===1280)assert.ok(Math.max(...info.cards.map(c=>c.h))-Math.min(...info.cards.map(c=>c.h))<1.1);
  console.log('Chrome '+width+'px: navegación simétrica, sin desplazamiento horizontal, módulos funcionales.');
 }
}finally{socket?.close();proc.kill();await new Promise(r=>server.close(r));await delay(300);rmSync(folder,{recursive:true,force:true,maxRetries:3,retryDelay:200})}
