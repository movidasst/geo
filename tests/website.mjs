import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Window} from 'happy-dom';
const app=readFileSync('app.html','utf8');
const window=new Window({url:'https://directorio.movidasst.com/#perfil'});
const document=window.document;
document.body.innerHTML=app.match(/<body[^>]*>([\s\S]*?)<script>/)[1];
function source(name){const start=app.indexOf('        function '+name+'(');assert.ok(start>=0);return app.slice(start,app.indexOf('\n        function ',start+1));}
window.eval(source('escapeHTML')+source('normalizarSitioWeb'));
const normalize=window.normalizarSitioWeb;
for(const [input,expected] of [['',''],['  ',''],['www.ejemplo.com','https://www.ejemplo.com/'],['https://ejemplo.com/perfil?a=1&b=2','https://ejemplo.com/perfil?a=1&b=2'],['http://ejemplo.com','http://ejemplo.com/'],['https://diseño.com','https://xn--diseo-rta.com/']]) assert.equal(normalize(input),expected,input);
for(const input of ['javascript:alert(1)','data:text/html,test','file:///tmp/test','mailto:info@ejemplo.com','https://usuario:clave@ejemplo.com','https://localhost','https://ejemplo.com:99999','https://ejemplo.com/a b','https://ejemplo.com/a\nb','https://ejemplo.com/<script>','https://ejemplo.com/\\evil','https://ejemplo.com/'+ 'a'.repeat(500)]) assert.equal(normalize(input),null,input);
// Render the actual contact template with malicious and missing URLs.
const contactStart=app.indexOf('                            let phone = item.telefono_e164');
const contact=app.slice(contactStart,app.indexOf('                            return btns;',contactStart)+'                            return btns;'.length);
window.eval(`function renderContacts(item){const email='';${contact}}`);
const mount=document.createElement('div');document.body.append(mount);
mount.innerHTML=window.renderContacts({sitio_web:"https://ejemplo.com/?q='&b=2"});
const link=mount.querySelector('.profile-contact-website');
assert.equal(link.href,"https://ejemplo.com/?q=%27&b=2");assert.equal(link.target,'_blank');assert.ok(link.rel.includes('noopener'));
for(const sitio_web of ['',null,'javascript:alert(1)','https://evil.com/" onclick="alert(1)']){mount.innerHTML=window.renderContacts({sitio_web});assert.equal(mount.querySelector('.profile-contact-website'),null);}
// Exercise the real save handler: normalization, invalid input, removal, RPC errors.
const start=app.indexOf('            const guardarDatosPerfil = async (event) => {');
const save=app.slice(start,app.indexOf('\n            const cambiarCodigoIntegrante',start));
window.eval(`var editor={}; var sent=[],status='',failSave=false;
for(const [key,id] of Object.entries({age:'age',country:'country',state:'state',municipality:'municipality',employment:'employment',email:'email',whatsapp:'whatsapp',linkedin:'linkedin',website:'website',degree:'degree',career:'career',postgraduate:'postgraduate',doctorate:'doctorate',btnSave:'save-member-data'})) editor[key]=document.getElementById('member-'+id)||document.createElement('input');
var currentMemberDNI='TEST',currentMemberCode='TEST',currentMemberData={pais_iso2:'CL'};
var editorTelefonoIntl={getNumber:()=>'+56912345678',isValidNumber:()=>true,getSelectedCountryData:()=>({iso2:'cl'})};
var supabaseClient={rpc:async(name,args)=>{sent.push(args.p_datos);return failSave?{error:new Error('Error de prueba')}:{data:args.p_datos}}};
function setEditorStatus(text){status=text;} function nombrePais(){return 'Chile';} function normalizarLinkedIn(v){return v;}
function manageBtnState(){} function obtenerRegistroRpc(v){return v;} function sincronizarRegistroEnInterfaz(v){return v;}
function renderCredential(){} async function refrescarDirectorioPublico(){} function mostrarNotificacion(){}
${save}
window.saveProfile=guardarDatosPerfil;
editor.age.value='40';editor.country.value='CL';editor.employment.value='Independiente';editor.email.value='test@example.com';editor.degree.value='Universitario';editor.career.value='Seguridad y Salud en el Trabajo';
editor.website.addEventListener('input',()=>editor.website.setCustomValidity(''));
`);
const field=document.getElementById('member-website');
assert.equal(field.required,false);assert.equal(field.maxLength,500);
const submit=()=>window.saveProfile({preventDefault(){}});
field.value='www.ejemplo.com';await submit();assert.equal(window.sent.at(-1).sitio_web,'https://www.ejemplo.com/');
const count=window.sent.length;field.value='javascript:alert(1)';await submit();assert.equal(window.sent.length,count);assert.match(field.validationMessage,/página válida/);
field.value='https://ejemplo.com/nueva';field.dispatchEvent(new window.Event('input'));assert.equal(field.validationMessage,'');await submit();assert.equal(window.sent.at(-1).sitio_web,'https://ejemplo.com/nueva');
field.value='';await submit();assert.equal(window.sent.at(-1).sitio_web,null);
window.failSave=true;field.value='https://ejemplo.com/pendiente';await submit();assert.equal(field.value,'https://ejemplo.com/pendiente');assert.equal(window.status,'Error de prueba');
assert.match(app,/editor\.website\.value = \(data\.sitio_web/);
assert.match(app,/editor\.website\?\.addEventListener\('input'/);
await window.happyDOM.abort();
console.log('Sitio web: URL segura, dominio sin protocolo, contacto, guardado, borrado, validación y errores verificados.');
