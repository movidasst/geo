import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {runInNewContext} from 'node:vm';
const index=readFileSync('index.html','utf8');
const app=readFileSync('app.html','utf8');
const css=readFileSync('mi-movida-credential-embed.css','utf8');
assert.match(index,/get\('embed'\)\s*===\s*'mi-movida'/);
assert.match(index,/new URL\(document\.referrer\)\.origin\s*===\s*'https:\/\/www\.movidasst\.com'/);
assert.match(index,/parent\s*!==\s*window/);
assert.match(index,/window\.__geoMiMovidaEmbedAllowed\s*=\s*true/);
const member=readFileSync('geo-member.js','utf8');
for(const source of [app,member]) {
  assert.match(source,/window\.__geoMiMovidaEmbedAllowed === true && window\.parent !== window/);
  assert.match(source,/event\.origin !== mmHubOrigin \|\| event\.source !== window\.parent/);
  assert.match(source,/renderCredential\(d\)/);
  assert.match(source,/mmScaled\.appendChild\(document\.getElementById\('credential'\)\)/);
  assert.match(source,/mmActions\.appendChild\(portal\.btnDownload\)/);
  assert.match(source,/currentMemberCode = null/);
}
assert.match(css,/#mm-credential-scale/);
assert.match(css,/transform-origin:top left/);
assert.match(index,/geo-router\.js/);
assert.match(readFileSync('geo-router.js','utf8'),/\['#\/credencial', '#perfil'\]/);
// Ejecutar la condición real de entrada con orígenes confiables y no confiables.
const gate=[...index.matchAll(/<script(?: [^>]*)?>([\s\S]*?)<\/script>/g)].map(m=>m[1]).find(s=>s.includes("get('embed')")&&s.includes('__geoMiMovidaEmbedAllowed'));
assert.ok(gate,'Existe el inicializador embebido');
for(const [referrer,search,framed,allowed] of [
 ['https://www.movidasst.com/mi-movida','?embed=mi-movida',true,true],
 ['https://www.movidasst.com.evil.example/','?embed=mi-movida',true,false],
 ['https://www.movidasst.com/','?embed=mi-movida',false,false],
 ['https://www.movidasst.com/','',true,false],
 ['', '?embed=mi-movida',true,false]
]){
 const window={},styles=[];
 const document={referrer,querySelector(){return null},documentElement:{classList:{add(){}}},createElement(){return {}},head:{append(link){styles.push(link)}}};
 runInNewContext(gate,{window,parent:framed?{}:window,location:{search},document,URL,URLSearchParams});
 assert.equal(window.__geoMiMovidaEmbedAllowed===true,allowed,referrer+' '+search);
 assert.equal(styles.length,allowed?1:0);
}
// Analizar la sintaxis JS de los scripts incluidos sin ejecutarlos.
const inline=[...index.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
for(const source of inline)new Function(source);
const htmlScripts=[...app.matchAll(/<script(?: [^>]*)?>([\s\S]*?)<\/script>/g)].map(m=>m[1]).filter(Boolean);
for(const source of htmlScripts)new Function(source);
console.log('GEO: modo aislado, seguridad de orígenes, renderizador y descarga original verificados');
