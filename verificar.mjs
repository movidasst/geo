import {readFileSync as read,existsSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
import vm from 'node:vm';
const html=read('index.html','utf8'),files=[...html.matchAll(/<script[^>]*src="\.?\/([^"?]+\.js)/g)].map(m=>m[1]);
for(const p of files){execFileSync('node',['--check',p]);}
const ctx={window:{}};
vm.runInNewContext(read('credential-qr.js','utf8'),ctx);
const qr=ctx.window.MovidaCredentialQR;
assert.equal(qr.urlFor({profile_slug:'ana-prueba'}),'https://directorio.movidasst.com/?p=ana-prueba');
assert.equal(qr.urlFor({profile_slug:'../dato'}),'');
const id='abcd1234-1234-4123-a123-123456789012';
assert.equal(qr.urlFor({public_id:id}),'https://directorio.movidasst.com/?id='+id);
assert(!html.includes('document.write('));
for(const name of ['search','map','dashboard','info','credencial'])for(const prefix of ['','btn-'])assert.equal(html.split('id="'+prefix+name+'-view"').length,2);
for(const [,path] of read('sitemap.xml','utf8').matchAll(/<loc>https:\/\/directorio\.movidasst\.com\/([^<]*)<\/loc>/g))assert(existsSync(path+'index.html'),path);
assert(!read('geo-links.js','utf8').includes('typeof map'));
assert(!read('geo-start.js','utf8').includes('maplibreGL'));
console.log('Correctos',files.length,'scripts, QR, navegación, enlaces y mapa del sitio');