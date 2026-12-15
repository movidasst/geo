import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Window} from 'happy-dom';
const window=new Window({url:'https://directorio.movidasst.com/'});
const document=window.document;
document.body.innerHTML='<main id="geo-cuenta"></main><aside id="board"></aside>';
const calls=[];
const job={id:'test-job',datos:{cargo:'Prevencionista <img src=x>',empresa:'Empresa de prueba',pais:'VE',descripcion:'Descripción de prueba',cierre:'2027-01-15'},vence:'2027-01-15',estado:'pendiente'};
window.mockCalls=calls;
window.mockJob=job;
window.mockRole='integrante';
window.eval(`
var globalData=[];
function toTitleCase(s){return s}
var Geo={
 rpc:async(name,args={})=>{
  mockCalls.push({name,args});
  if(name==='geo_ficha')return {};
  if(name==='geo_cuenta')return {datos:{favoritos:[]}};
  if(name==='geo_ofertas')return [mockJob];
  if(name==='geo_admin_acceso')return args.p_codigo==='TEST1'?{ok:true,documento:'SIMULADO',pais_iso2:'VE',nombre:'Administrador de prueba'}:{ok:false};
  if(name==='geo_panel'){
   if(args.op==='inicio')return {rol:mockRole,mias:[],enviadas:[],trayectoria:{},preferencias:{}};
   if(args.op==='admin')return {rol:mockRole,folios:100,suspendidos:0,ofertas:[mockJob],cambios:[]};
   if(args.op==='personas')return [{slug:'prueba',nombre:'Persona de prueba',pais:'VE',carrera:'SST',version:'v1'}];
   return {ok:true};
  }
 },
 e:v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;'),
 btn:(action,label,extra='')=>'<button type="button" data-act="'+action+'" '+extra+'>'+label+'</button>',
 download(){},printDoc(){},refresh:async()=>{},search(){},loginFav(){},open(){}
};
`+readFileSync('cuenta.js','utf8')+';window.account=GeoAccount;');
const flush=async()=>{for(let i=0;i<30;i++)await Promise.resolve()};
const submit=f=>f.dispatchEvent(new window.Event('submit',{cancelable:true,bubbles:true}));
const board=document.getElementById('board');
window.account.publicJobs(board);await flush();
assert.match(board.textContent,/Vacantes vigentes: 1/);
assert.equal(board.querySelector('img'),null);
board.querySelector('button').click();
assert.match(board.textContent,/Ingresa en Mi perfil/);
const login=()=>window.account.login({nombres:'Prueba',apellidos:'GEO',pais_iso2:'VE',profile_slug:'prueba'},()=>({p_pais_iso2:'VE',p_documento:'SIMULADO',p_codigo:'SIMULADO'}),()=>{});
await login();await flush();
assert.match(document.getElementById('geo-cuenta').textContent,/Trayectoria profesional estructurada/);
assert.equal(document.getElementById('geo-admin-panel'),null);
board.querySelector('button').click();
const apply=board.querySelector('form');
apply.elements.acepto.checked=true;submit(apply);await flush();
assert.ok(calls.some(x=>x.name==='geo_panel'&&x.args.op==='postular'&&x.args.d.acepto===true));
let form=document.getElementById('geo-structured');
form.querySelector('[data-panel=add-row][data-group=puestos]').click();
form.querySelector('[data-field=cargo]').value='Especialista SST';
form.elements.acepto.checked=true;submit(form);await flush();
assert.ok(calls.some(x=>x.args.op==='trayectoria'&&x.args.d.trayectoria.puestos[0].cargo==='Especialista SST'));
window.account.logout();assert.equal(document.getElementById('geo-cuenta').children.length,0);
window.mockRole='general';await login();await flush();
assert.match(document.getElementById('geo-admin-panel').textContent,/Moderación de vacantes/);
const search=document.querySelector('#geo-admin-panel form');submit(search);await flush();
assert.match(document.getElementById('geo-admin-panel').textContent,/Corregir formación declarada/);
assert.match(document.getElementById('geo-admin-panel').textContent,/Controles de visibilidad/);
window.account.logout();
await assert.rejects(()=>window.account.loginAdmin('prueba@example.invalid','ERROR'),/Credenciales/);
assert.equal(document.getElementById('geo-cuenta').children.length,0);
window.mockRole='integrante';await assert.rejects(()=>window.account.loginAdmin('prueba@example.invalid','TEST1'),/Acceso no autorizado/);
window.mockRole='general';assert.equal(await window.account.loginAdmin('prueba@example.invalid','TEST1'),true);await flush();
assert.equal(document.querySelector('#geo-admin-panel').open,true);
assert.ok(calls.some(x=>x.name==='geo_admin_acceso'&&x.args.p_identidad==='prueba@example.invalid'));
window.account.logout();assert.equal(document.getElementById('geo-cuenta').children.length,0);
const directory=readFileSync('directorio.js','utf8');assert.ok(directory.includes('href="/admin/"'));assert.ok(!directory.includes('Empresas y oportunidades'));
const adminPage=readFileSync('admin/index.html','utf8');assert.match(adminPage,/Cédula o correo registrado/);assert.match(adminPage,/name="clave" type="password"/);
await window.happyDOM.abort();
console.log('GEO: empleo, autorización de postulación, escape de texto, trayectoria y administración verificados con datos simulados.');
