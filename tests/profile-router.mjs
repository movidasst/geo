import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const code=readFileSync('hash-router.js','utf8');
function browser(hash,search='') {
 const calls=[],events=new Map(),replacements=[],pushes=[];
 const location={pathname:'/',search,hash};
 const applyUrl=url=>{const u=new URL(url,'https://directorio.movidasst.com');Object.assign(location,{pathname:u.pathname,search:u.search,hash:u.hash});};
 const window={location,history:{replaceState(state,title,url){replacements.push(url);applyUrl(url);},pushState(state,title,url){pushes.push(url);applyUrl(url);}},switchTab(tab){calls.push(tab);},addEventListener(name,fn){events.set(name,fn);}};
 vm.runInNewContext(code,{window,document:{readyState:'complete'},setTimeout:fn=>fn()});
 return {window,location,calls,events,replacements,pushes};
}
for(const route of ['#perfil','#/credencial','#credencial','#/perfil','#PERFIL']) {
 const b=browser(route,'?embed=mi-movida&id=11111111-1111-4111-8111-111111111111');
 assert.equal(b.location.hash,'#perfil');
 assert.equal(b.calls.at(-1),'credencial-view');
 assert.equal(b.location.search,'?embed=mi-movida&id=11111111-1111-4111-8111-111111111111');
}
const b=browser('#/mapa');
b.window.switchTab('credencial-view');
assert.equal(b.location.hash,'#perfil');assert.equal(b.calls.at(-1),'credencial-view');
b.location.hash='#/credencial';b.events.get('hashchange')();
assert.equal(b.location.hash,'#perfil','Normaliza el enlace antiguo incluso cuando el perfil ya está abierto.');
b.window.switchTab('dashboard-view');assert.equal(b.location.hash,'#/metricas');
b.location.hash='#perfil';b.events.get('popstate')();assert.equal(b.calls.at(-1),'credencial-view');
b.window.switchTab('info-view');assert.equal(b.location.hash,'#/informacion');
assert.equal(browser('#inexistente').location.hash,'#/mapa');
assert.ok(b.pushes.includes('/#perfil'));
console.log('Perfil: acceso directo, enlaces anteriores, query de QR/Mi Movida y navegación atrás/adelante verificados.');
