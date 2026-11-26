import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Window} from 'happy-dom';

const app=readFileSync('app.html','utf8');
const window=new Window();
window.document.body.innerHTML=app.match(/<body[^>]*>([\s\S]*?)<script>/)[1];
const document=window.document;
window.eval(readFileSync('professional-services.js','utf8'));
function source(name){const start=app.indexOf('        function '+name+'(');assert.ok(start>=0,name);const end=app.indexOf('\n        function ',start+1);return app.slice(start,end);}
const fixtures=[
 {_nombre_completo:'Ana Pérez',pais_iso2:'VE',estado:'Miranda',municipio:'Sucre',_nivel_acad:'Profesional',_laboral_clean:'Independiente',genero:'Femenino',servicios_profesionales:{categorias:[{codigo:'capacitacion'}]}},
 {_nombre_completo:'Bruno Díaz',pais_iso2:'CO',estado:'',municipio:'',_nivel_acad:'Profesional',_laboral_clean:'Dependiente',genero:'Masculino',servicios_profesionales:{categorias:[{codigo:'capacitacion'}]}},
 {_nombre_completo:'Carla Pérez',pais_iso2:'VE',estado:'Lara',municipio:'Iribarren',_nivel_acad:'Postgrado',_laboral_clean:'Dependiente',genero:'Femenino',servicios_profesionales:{categorias:[{codigo:'ergonomia'}]}}
];
window.eval(`var filtroDirectorioActivo='servicios';var stateFiltros={servicio:'todos',pais:'todos',continente:'todos',academico:'todos',estado:'todos',municipio:'todos',laboral:'todos',genero:'todos',nombreBusqueda:'',modoHeatmap:false};var globalData=${JSON.stringify(fixtures)};var map=null;var markersCluster=null;
function normalizarTextoMetrica(v){return String(v||'').trim().toLowerCase().normalize('NFD').replace(/[\\u0300-\\u036f]/g,'');}
function claveTerritorial(v){return normalizarTextoMetrica(v);}
function perteneceARegion(){return true;}
function selectChip(key,value){stateFiltros[key]=value;}
function actualizarMunicipios(){document.getElementById('filtro-municipio').value='todos';stateFiltros.municipio='todos';}
function actualizarVisibilidadFiltrosTerritoriales(){}
function chipActividadHTML(){return '';}
function ubicacionIntegrante(v){return v.pais_iso2;}
function escapeHTML(v){return String(v).replace(/</g,'&lt;');}
`+['esRegistroBaseValido','leerFiltrosDirectorio','actualizarResumenFiltrosDirectorio','abrirFiltroDirectorio','limpiarFiltroDirectorioActivo','abrirFiltrosAvanzados','cerrarTodosLosPaneles','cumpleFiltrosDirectorio','aplicarFiltrosGlobales','buscarNombreLive'].map(source).join('\n'));
document.getElementById('filtro-servicio').innerHTML='<option value="todos">Todos los profesionales</option><option value="__ofrece">Con servicios publicados</option><option value="capacitacion">Capacitación en SST</option><option value="ergonomia">Ergonomía</option>';
document.getElementById('filtro-pais').innerHTML='<option value="todos">Todos los países</option><option value="VE">Venezuela</option><option value="CO">Colombia</option>';
const select=(id,value)=>{document.getElementById(id).value=value;};
const count=()=>Number(document.getElementById('map-visible-count').innerText);
assert.equal(document.querySelectorAll('#directory-filter-bar button').length,3);
assert.equal(document.getElementById('map-region-bar'),null);
window.abrirFiltroDirectorio('servicios');
assert.equal(document.querySelector('[data-directory-filter="servicios"]').hidden,false);
assert.equal(document.querySelector('[data-directory-filter="pais"]').hidden,true);
assert.equal(document.querySelector('[data-directory-filter="personas"]').hidden,true);
select('filtro-servicio','capacitacion');select('filtro-pais','VE');window.aplicarFiltrosGlobales();
assert.equal(count(),1,'Combina servicio y país.');
assert.match(document.querySelector('#directory-filter-servicios .directory-filter-value').textContent,/Capacitación/);
window.abrirFiltroDirectorio('pais');
assert.equal(document.querySelector('[data-directory-filter="pais"]').hidden,false);
assert.equal(document.getElementById('filtro-servicio').value,'capacitacion');
window.limpiarFiltroDirectorioActivo();
assert.equal(document.getElementById('filtro-servicio').value,'capacitacion','Limpiar país conserva servicio.');
assert.equal(count(),2);
window.abrirFiltroDirectorio('personas');select('filtro-nombre','ANA');window.aplicarFiltrosGlobales();assert.equal(count(),1);
window.limpiarFiltroDirectorioActivo();assert.equal(count(),2);assert.equal(document.getElementById('filtro-servicio').value,'capacitacion');
select('filtro-pais','CO');window.aplicarFiltrosGlobales();window.buscarNombreLive('Bruno');assert.match(document.getElementById('resultados-nombre').textContent,/Bruno/);
window.buscarNombreLive('Ana');assert.doesNotMatch(document.getElementById('resultados-nombre').textContent,/Ana Pérez/,'Sugerencias respetan país y servicio.');
window.abrirFiltroDirectorio('servicios');window.limpiarFiltroDirectorioActivo();assert.equal(document.getElementById('filtro-pais').value,'CO');assert.equal(count(),1);
select('filtro-pais','VE');select('filtro-estado','Miranda');window.aplicarFiltrosGlobales();assert.equal(count(),1,'Estado sigue funcionando dentro de País.');
assert.equal(document.querySelector('.directory-person-more').open,false);
window.cerrarTodosLosPaneles();assert.ok([...document.querySelectorAll('.directory-filter-button')].every(b=>b.getAttribute('aria-expanded')==='false'));
await window.happyDOM.abort();
console.log('Directorio: tres controles; paneles enfocados; servicio + país + persona; limpieza independiente; estado y sugerencias verificados.');
