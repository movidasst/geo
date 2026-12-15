import {writeFileSync as write,mkdirSync} from 'node:fs';
const catalog={"pais":{"AR":"Argentina","BO":"Bolivia","BR":"Brasil","CL":"Chile","CO":"Colombia","CR":"Costa Rica","CU":"Cuba","DO":"República Dominicana","EC":"Ecuador","ES":"España","GT":"Guatemala","HN":"Honduras","IT":"Italia","MX":"México","NI":"Nicaragua","PA":"Panamá","PE":"Perú","PY":"Paraguay","SV":"El Salvador","US":"Estados Unidos","UY":"Uruguay","VE":"Venezuela"},"servicios":{"psst":"Programas de Seguridad y Salud en el Trabajo","ergonomia":"Ergonomía","auditorias":"Auditorías de SST","emergencias":"Emergencias y protección contra incendios","gestion_sst":"Gestión de SST","capacitacion":"Capacitación en SST","contratistas":"Gestión de SST de contratistas","psicosociales":"Factores psicosociales","asesoria_tecnica":"Asesoría técnica en SST","evaluacion_riesgos":"Evaluación de riesgos laborales","higiene_ocupacional":"Higiene ocupacional","medicina_ocupacional":"Asesoría médica ocupacional","proteccion_radiologica":"Protección radiológica","investigacion_accidentes":"Investigación de accidentes"}};
const base='https://directorio.movidasst.com/';
const urls=[base];
const page=(title,path,html)=>`<!doctype html><html lang="es"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="canonical" href="${base+path}"><title>${title} | La Movida de SST+</title><meta name="description" content="Consulta ${title}. Explora perfiles de SST, áreas de atención, trayectoria y opciones de contacto."><meta property="og:title" content="${title}"><meta property="og:image" content="${base}og-directorio-servicios-20261126.jpg"><link href="/directorio.css" rel="stylesheet"><style>body{background:#f5f9fa;margin:4vh auto;padding:16px;max-width:880px}main{padding:32px}a{display:inline-block;padding:9px}p{padding:10px 0}</style></head><body><main class="geo g-box"><a href="/"><img width="180" src="https://www.movidasst.com/logo-horizontal-movida-sst-plus.webp" alt="La Movida de SST+"></a><h1>${title}</h1>${html}<footer><a href="/explorar/">Países y servicios</a> · <a href="/">Directorio</a> · <a href="https://www.movidasst.com/">La Movida de SST+</a></footer></main></body></html>`;
let body='';
for(const [group,values] of Object.entries(catalog)){
body+='<h2>'+(group==='pais'?'Países':'Servicios profesionales')+'</h2><div>';
for(const [code,label] of Object.entries(values)){
const slug=label.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-');
const path=group+'/'+slug+'/';
const target='/?'+group+'='+code+'#/buscar';
const title=group==='pais'?'Profesionales de SST en '+label:label;
const desc=group==='pais'?'Consulta los perfiles registrados en '+label+'. Para contratar un servicio, revisa la zona de atención y confirma si el profesional trabaja presencialmente o a distancia.':'Consulta quiénes ofrecen '+label+' en la red. Puedes combinar este servicio con otros y filtrar por país, experiencia o modalidad.';
mkdirSync(path,{recursive:true});write(path+'index.html',page(title,path,'<p>'+desc+'</p><a href="'+target+'">Buscar profesionales · '+label+' →</a><p>Las ubicaciones del mapa son aproximadas. Cada integrante decide qué servicios, formación y medios de contacto publica.</p>'));
urls.push(base+path);body+='<a href="/'+path+'">'+label+'</a>';
}body+='</div>'}
mkdirSync('explorar',{recursive:true});write('explorar/index.html',page('Directorio por país y servicio','explorar/',body));urls.push(base+'explorar/');
write('sitemap.xml','<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+urls.map(u=>'<url><loc>'+u+'</loc></url>').join('')+'</urlset>');
write('robots.txt','User-agent: *\nAllow: /\nSitemap: '+base+'sitemap.xml\n');