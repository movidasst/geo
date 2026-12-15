import assert from 'node:assert/strict';
import {spawn,execFileSync} from 'node:child_process';
import {mkdtempSync,readFileSync,rmSync,existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import http from 'node:http';
const chrome=['google-chrome','chromium','chromium-browser'].find(x=>{try{execFileSync('which',[x],{stdio:'ignore'});return true}catch{return false}});
if(!chrome)throw Error('Chromium no disponible');
const page=`<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/directorio.css"><link rel="stylesheet" href="/geo-design.css"><style>body{margin:0}#bottom-nav{position:fixed;bottom:0}main{padding:16px;margin:auto;max-width:1180px}header{display:flex;justify-content:space-between}.geo-fixture{padding:12px 0}body>*{box-sizing:border-box}</style></head><body class="geo-redesign"><main class="geo"><header><h1>Directorio GEO</h1><a class="geo-header-admin" href="/admin/">A</a></header><section class="g-hero"><h2>Busca profesionales</h2><div class="g-line"><input placeholder="Nombre"><select><option>Todos los países</option></select><button class="primary">Buscar</button></div></section><div class="g-cards geo-fixture">${[1,2,3].map(n=>'<article class="g-box"><div class="g-person"><div class="g-avatar">AB</div><div><h3>Profesional '+n+'</h3><p>Especialista en SST</p></div></div><p>País · región</p><div class="g-row g-tags"><span class="g-tag">Evaluación de riesgos laborales</span></div><div class="g-actions"><button class="primary">Ver perfil</button><button>☆</button></div></article>').join('')}</div><section id="fixture-admin"></section></main><nav id="bottom-nav">${['Buscar','Mapa','Métricas','Registro','Mi perfil'].map(t=>'<button class="nav-item"><span>'+t+'</span></button>').join('')}</nav><script src="/geo-design.js"></script><script>const host=document.getElementById('fixture-admin');const a=document.createElement('div'),b=document.createElement('form');a.textContent='Resumen';b.innerHTML='<input name="cargo" value="Especialista SST"><button type="button">Guardar</button>';GeoDesign.tabs(host,[{key:'resumen',title:'Resumen',nodes:[a]},{key:'empleo',title:'Bolsa de empleo',nodes:[b]}],{sidebar:true});</script></body></html>`;
// Actual document and all local styles. Remote services are not contacted.
const production=readFileSync('index.html','utf8')
 .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,'')
 .replace(/<link\b[^>]*href=["']https?:[^>]*>/gi,'')
 .replace('</head>',`<style>
 /* Essential utility fallback for the isolated offline test; original styles remain intact. */
 .hidden{display:none!important}.absolute{position:absolute}.fixed{position:fixed}.inset-0{inset:0}.flex{display:flex}.grid{display:grid}.items-center{align-items:center}.justify-between{justify-content:space-between}.flex-col{flex-direction:column}.shrink-0{flex-shrink:0}.truncate{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.w-full{width:100%}.overflow-y-auto{overflow-y:auto}.overflow-hidden{overflow:hidden}.mx-auto{margin-inline:auto}.max-w-5xl{max-width:64rem}.max-w-lg{max-width:32rem}.max-w-2xl{max-width:42rem}.space-y-5>*+*{margin-top:20px}.grid-cols-2{grid-template-columns:repeat(2,minmax(0,1fr))}.p-4{padding:16px}.p-5{padding:20px}.gap-2{gap:8px}.gap-4{gap:16px}.relative{position:relative}.top-0{top:0}.left-0{left:0}.right-0{right:0}.translate-y-full{transform:translateY(100%)}.z-20{z-index:20}#splash-screen{display:none!important}
 </style></head>`)
 .replace('</body>',`<script>
 const escapeHTML=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
 const toTitleCase=s=>s;
 const demo=[1,2,3,4,5,6].map(n=>({slug:'demo-'+n,nombre:n===2?'Nombre profesional muy extenso que debe ajustarse correctamente a la tarjeta':'Profesional '+n,carrera:'Especialista en seguridad y salud en el trabajo',pais_iso2:'VE',pais_nombre:'Venezuela',estado:'Distrito Capital',servicios:{categorias:[{nombre:'Evaluación de riesgos laborales'}]},extra:{},cv:true}));
 const supabaseClient={rpc:async(n)=>({data:n==='geo_resumen'?{perfiles:2191,paises:{VE:'Venezuela',CL:'Chile'}}:n==='geo_buscar'?{total:demo.length,items:demo}:n==='catalogo_servicios_sst'?[]:n==='geo_opciones'?{}:null,error:null})};
 const conTimeout=p=>p;
 </script><script src="/directorio.js"></script><script>Geo.init();</script></body>`);
const server=http.createServer((req,res)=>{const path=new URL(req.url,'http://localhost').pathname;
 if(path==='/real'){res.setHeader('Content-Type','text/html');res.end(production);return}
 if(path==='/'){res.setHeader('Content-Type','text/html');res.end(page);return}
 const file=path.slice(1);if(/^[a-zA-Z0-9_/-]+\\.(css|js)$/.test(file)&&existsSync(file)){res.setHeader('Content-Type',file.endsWith('.css')?'text/css':'text/javascript');res.end(readFileSync(file));return}res.statusCode=404;res.end();});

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
 // Test actual header, footer and dynamically rendered production search cards.
 for(const [width,height] of [[320,640],[360,720],[390,844],[640,720],[768,1024],[1024,768],[1280,720],[1440,900],[1920,1080]]){
  await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
  await send('Page.navigate',{url:'http://127.0.0.1:'+server.address().port+'/real'});
  let ready=false;for(let i=0;i<80;i++){try{ready=await evaluate("document.readyState==='complete'&&document.querySelectorAll('#g-results article').length===6");if(ready)break}catch{}await delay(100)}
  assert.ok(ready,'HTML real cargado '+width);
  const info=await evaluate(`(()=>{const rect=n=>{const r=n.getBoundingClientRect();return {left:r.left,right:r.right,top:r.top,bottom:r.bottom,w:r.width,h:r.height}};const nav=document.querySelector('#bottom-nav'),main=document.querySelector('#search-view'),header=document.querySelector('body>header');const controls=[...document.querySelectorAll('#g-form .g-line>*')];const cards=[...document.querySelectorAll('#g-results article')];return {width:innerWidth,height:innerHeight,scroll:main.scrollWidth,client:main.clientWidth,nav:rect(nav),buttons:[...nav.querySelectorAll('.nav-item')].map(rect),header:rect(header),admin:rect(header.querySelector('.geo-header-admin')),hero:rect(document.querySelector('.g-hero')),controls:controls.map(rect),cards:cards.map(rect),transform:getComputedStyle(nav).transform,comparison:!!document.querySelector('[data-act=compare],[data-act=pick],#g-dialog')}})()`);
  const bounds=r=>r.left>=-1&&r.right<=width+1;
  assert.equal(info.width,width);assert.equal(info.transform,'none');assert.ok(Math.abs(info.nav.left)<=1&&Math.abs(info.nav.right-width)<=1&&Math.abs(info.nav.bottom-height)<=1,JSON.stringify(info));
  assert.equal(info.buttons.length,5);assert.ok(info.buttons.every(bounds),JSON.stringify(info));assert.ok(Math.max(...info.buttons.map(b=>b.w))-Math.min(...info.buttons.map(b=>b.w))<1.1,JSON.stringify(info));
  assert.ok([info.header,info.admin,info.hero,...info.controls,...info.cards].every(bounds),JSON.stringify(info));assert.ok(info.scroll<=info.client+1,JSON.stringify(info));assert.equal(info.comparison,false);
  console.log('HTML real '+width+'x'+height+': barra completa, cinco opciones visibles, contenido dentro de ventana, sin comparación.');
 }

}finally{socket?.close();proc.kill();await new Promise(r=>server.close(r));await delay(300);rmSync(folder,{recursive:true,force:true,maxRetries:3,retryDelay:200})}
