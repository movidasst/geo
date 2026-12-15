function geoBaseMap(m){
 const tiles=L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'}).addTo(m);
 let good=false,errors=0;
 tiles.on('tileload',()=>good=true);
 tiles.on('tileerror',()=>{if(!good&&++errors===5&&m===map)Geo.mapError()});
}
const Geo=(()=>{
'use strict';
const $=id=>document.getElementById(id),e=v=>escapeHTML(String(v??'')),root=$('geo-search');
let resolve,seq=0,page=0,results=[],summary={},current='',lastFocus,selected=new Map(),timer,bulk,failed=false,chartPromise,filters={},op=0,local=new Set(),account=null;
try{local=new Set(JSON.parse(localStorage.geoFav||'[]'))}catch{}
const saved=()=>account||local;
const ready=new Promise(r=>resolve=r);
async function rpc(name,args={}){
 const {data,error}=await conTimeout(supabaseClient.rpc(name,args),20000,'Tiempo agotado');
 if(error)throw error;return data
}
const event=(tipo_evento,slugs)=>rpc('geo_evento',{tipo_evento,slugs}).catch(()=>{});
function link(s){try{const url=new URL(s);if(url.protocol==='https:'&&!url.username&&!url.password)return url.href}catch{}return ''}
function initials(name){const words=String(name||'').trim().split(/\s+/);return ((words[0]?.[0]||'')+(words.length>1?words.at(-1)[0]:'')).toUpperCase()||'+'}
function photo(s,size=320){const url=link(s);if(!url)return '';const u=new URL(url);
if(['drive.google.com','lh3.googleusercontent.com'].includes(u.hostname)){const id=u.searchParams.get('id')||u.pathname.match(/\/d\/([\w-]+)/)?.[1];return id?'https://lh3.googleusercontent.com/d/'+encodeURIComponent(id)+'=s'+size:''}
return url}
const place=r=>[r.municipio,r.estado,r.pais_nombre||r.pais_iso2].filter(Boolean).join(', ');
const tags=r=>(r.servicios?.categorias||[]).map(c=>c.nombre);
const btn=(action,label,extra='')=>'<button type="button" data-act="'+action+'" '+extra+'>'+label+'</button>';
const labels={profesion:'Profesión',especialidad:'Especialidad técnica',zona:'Estado, municipio o zona de atención',sector:'Sector industrial',idioma:'Idioma',grado:'Grado académico',anos:'Años de experiencia mínimos'};
const checks={ofrece:'Ofrece servicios',cv:'Con CV',proyectos:'Disponible para proyectos',empleo:'Busca empleo',viajes:'Puede viajar',reciente:'Ficha ampliada en el último año',favoritos:'Mis favoritos'};
const modes={presencial:'Presencial',virtual:'A distancia',ambas:'Presencial y a distancia'};
const opts=o=>Object.entries(o).map(([k,v])=>'<option value="'+e(k)+'">'+e(v)+'</option>').join('');
const fmt=n=>Number(n||0).toLocaleString('es-VE');
const ping=t=>{$('geo-notice').textContent=t};
function layout(){
 root.innerHTML=`<section class="g-hero"><div class="g-kicker" id="g-net">LA MOVIDA DE SST+</div><h1>Encuentra profesionales y servicios de SST</h1>
 <form id="g-form"><div class="g-line"><input name="q" type="search" aria-label="Nombre, profesión, especialidad o servicio" maxlength="120" placeholder="Nombre, profesión o servicio"><select name="pais" aria-label="País"><option value="">Todos los países</option></select><button class="primary">Buscar</button></div>
 <div class="g-row"><button type="button" data-act="filters" aria-expanded="false" aria-controls="g-advanced">Filtros</button>${Object.entries(checks).filter(([k])=>['cv','ofrece','favoritos'].includes(k)).map(check).join('')}${btn('reset','Limpiar')}</div>
 <div id="g-advanced" hidden><div class="g-grid">${Object.entries(labels).map(([k,v])=>'<label>'+v+'<input maxlength="70" name="'+k+'" '+(k==='anos'?'type="number" min="0" max="80"':'')+'></label>').join('')}<label>Modalidad<select name="modalidad"><option value="">Todas</option>${opts(modes)}</select></label></div>
 <div class="g-row">${Object.entries(checks).filter(([k])=>!['cv','ofrece','favoritos'].includes(k)).map(check).join('')}</div>
 <label>Ordenar resultados<select name="orden"><option value="">Relevancia</option><option value="experiencia">Experiencia</option><option value="recientes">Actualización reciente</option><option value="nombre">Nombre</option></select></label><fieldset><legend>Servicios que debe ofrecer</legend><div id="g-services" class="g-row"></div></fieldset></div></form></section>
 <div class="g-row g-bar"><h2 id="g-total" role="status">Buscando…</h2>${btn('share','Compartir búsqueda')}${btn('compare','Comparar (0)')}${btn('map','Ver en mapa')}${btn('board','Empresas y oportunidades')}</div>
 <div id="geo-notice" role="status"></div><div id="g-board" hidden></div><div class="g-cards" id="g-results"></div><div class="g-row g-pages" id="g-pages"></div>
 <dialog id="g-dialog"><form method="dialog"><button>Cerrar</button></form><div id="g-compare"></div></dialog>`;
 const form=$('g-form');
 form.onsubmit=ev=>{ev.preventDefault();search()};
 form.oninput=()=>{clearTimeout(timer);timer=setTimeout(()=>search(),380)};
 function check([k,v]){return '<label class="g-check"><input type="checkbox" name="'+k+'">'+v+'</label>'}
}
function read(){
 const f={};for(let [k,v] of new FormData($('g-form'))){if(!v.trim())continue;if(k==='servicios')(f.servicios??=[]).push(v);else if(k==='favoritos')f.slugs=[...saved()];else f[k]=k in checks?true:v.trim()}
 return f
}
async function search(n=0){
 clearTimeout(timer);const id=++seq;filters=read();page=n;
 $('g-total').textContent='Buscando…';$('g-results').setAttribute('aria-busy','true');ping('');
 try{const r=await rpc('geo_buscar',{f:filters,pagina:n});if(id!==seq)return;
 results=r.items; $('g-total').textContent=fmt(r.total)+(r.total===1?' profesional':' profesionales');
 $('g-results').innerHTML=results.map(card).join('')||'<p class="g-box">'+(filters.slugs?'Guarda perfiles con el botón Favorito o revisa tus filtros.':'Prueba con otra especialidad o amplía la zona de búsqueda.')+'</p>';
 $('g-pages').innerHTML=r.total>24?(n?btn('prev','Anterior'):'')+' Página '+(n+1)+' de '+Math.ceil(r.total/24)+(24*(n+1)<r.total?btn('next','Siguiente'):''):'';
 if(n===0&&current==='search-view'&&Object.keys(filters).length&&!filters.slugs)rpc('geo_demanda',{codigos:filters.servicios||[],vacia:r.total===0}).catch(()=>{});
 if(results.length&&current==='search-view'&&!new URLSearchParams(location.search).has('p'))event('vista_busqueda',results.map(x=>x.slug));
 }catch{if(id===seq){$('g-total').textContent='No se pudieron cargar los resultados';$('g-results').innerHTML=btn('retry','Reintentar');$('g-pages').replaceChildren()}}
 finally{if(id===seq)$('g-results').removeAttribute('aria-busy')}
}
function card(r,i){
 const pic=photo(r.foto),x=r.extra||{},t=tags(r),fav=saved().has(r.slug);
 return `<article class="g-box" data-index="${i}"><div class="g-person"><div class="g-avatar">${pic?'<img alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" src="'+e(pic)+'">':''}<span>${e(initials(r.nombre))}</span></div><div><h3>${e(toTitleCase(r.nombre))}</h3><p>${e(x.titular||r.carrera||r.area_desempeno||'Profesional de SST')}</p></div></div>
 <p>${e(place(r))}</p><div class="g-row">${[...t.slice(0,3),t.length>3?'+'+(t.length-3):'',modes[r.servicios?.modalidad],x.anos?x.anos+' años':'',x.proyectos?'Disponible para proyectos':'',x.empleo?'Busca empleo':'',r.cv?'CV disponible':''].filter(Boolean).map(v=>'<span class="g-tag">'+e(v)+'</span>').join('')}</div>
 <div class="g-row g-actions">${btn('open','Ver perfil','class="primary"')}${btn('save',fav?'★ Favorito':'☆ Favorito','aria-pressed="'+fav+'"')}${btn('pick','Comparar','aria-pressed="'+selected.has(r.slug)+'"')}</div></article>`
}
function toggle(id){const o=$(id);o.hidden=!o.hidden;return !o.hidden}
async function act(b){
 const a=b.dataset.act,r=results[b.closest('article')?.dataset.index],form=$('g-form');
 if(a==='filters')b.setAttribute('aria-expanded',toggle('g-advanced'));
 if(a==='board')toggle('g-board');
 if(a==='open')open(r.slug);
 if(a==='board-open')open(b.dataset.slug);
 if(a==='reset'){form.reset();subset=null;selected.clear();root.querySelector('[data-act=compare]').textContent='Comparar (0)';history.replaceState({},'',location.pathname+'#/buscar');search()}
 if(a==='retry')search(page);
 if(a==='next'||a==='prev'){await search(page+(a==='next'?1:-1));$('g-total').scrollIntoView({block:'center'})}
 if(a==='save'){
 if(!r)return;const set=saved(),is=set.has(r.slug);if(!is&&set.size>=100)return ping('Máximo de 100 favoritos.');
 if(is)set.delete(r.slug);else set.add(r.slug);
 if(account){b.disabled=true;try{await GeoAccount.saveFav([...set])}catch{is?set.add(r.slug):set.delete(r.slug);return ping('No se guardó el cambio. Intenta nuevamente.')}finally{b.disabled=false}}
 else try{localStorage.geoFav=JSON.stringify([...set])}catch{ping('El favorito solo se conservará durante esta visita.')}
 if(!is)event('guardar',[r.slug]);b.textContent=is?'☆ Favorito':'★ Favorito';b.setAttribute('aria-pressed',!is);if(filters.slugs)search()
 }
 if(a==='pick'){if(selected.has(r.slug))selected.delete(r.slug);else if(selected.size<3)selected.set(r.slug,r);else return ping('Puedes comparar hasta tres perfiles.');
 b.setAttribute('aria-pressed',selected.has(r.slug));root.querySelector('[data-act=compare]').textContent='Comparar ('+selected.size+')'}
 if(a==='compare'){if(selected.size<2)return ping('Selecciona Comparar en dos o tres tarjetas.');
 $('g-compare').innerHTML='<h2>Comparación de servicios</h2><div class="g-grid">'+[...selected.values()].map(v=>'<section><h3>'+e(v.nombre)+'</h3>'+[place(v),tags(v).join(', ')||'Sin servicios publicados',v.servicios?.descripcion,modes[v.servicios?.modalidad],v.servicios?.zona_atencion,v.extra?.especialidad].filter(Boolean).map(w=>'<p>'+e(w)+'</p>').join('')+'</section>').join('')+'</div>';$('g-dialog').showModal()}
 if(a==='share'){if(form.elements.favoritos.checked)return ping('Los favoritos son privados. Desmarca esa opción para compartir filtros.');
 const url=new URL('/',location.origin);for(let [k,v] of new FormData(form))if(v)url.searchParams.append(k,v);url.hash='/buscar';
 try{await navigator.clipboard.writeText(url.href);ping('Enlace de búsqueda copiado.')}catch{ping(url.href)}}
 if(a==='map'){if(!results.length)return ping('Primero busca profesionales.');const key=seq;b.disabled=true;try{const values=read();const ids=Object.keys(values).length?await rpc('geo_resultados_mapa',{f:values}):null;if(seq!==key)return;subset=ids?new Set(ids):null;restablecerFiltrosAvanzados();switchTab('map-view')}catch{ping('No se pudo aplicar la búsqueda al mapa. Intenta nuevamente.')}finally{b.disabled=false}}
}
let subset=null;
root.addEventListener('click',ev=>{const b=ev.target.closest('button[data-act]');if(b)act(b)});
root.addEventListener('error',ev=>{if(ev.target.tagName==='IMG')ev.target.remove()},true);
async function open(slug){
 const token=++op;lastFocus=document.activeElement;
 try{const item=await rpc('geo_ficha',{p_slug:slug});if(token!==op)return;
 if(!item)throw Error();prepararPersona(item);item.__full=true;
 abrirPerfil(encodeURIComponent(JSON.stringify(item)));
 }catch(err){if(token===op)mostrarNotificacion('No se pudo abrir la ficha. Revisa el enlace o vuelve a intentarlo.','fa-info-circle')}
}
function detail(i){
 let x=i.extra||{},sheet=$('profile-sheet');sheet.inert=false;
 $('geo-detail').innerHTML=[['',x.titular],['Acerca de mí',x.bio],['Especialidades',x.especialidad],['Trayectoria',x.experiencia],['Experiencia',x.anos&&x.anos+' años'],['Sectores',x.sector],['Idiomas',x.idioma],['Disponibilidad',[x.proyectos&&'Proyectos',x.empleo&&'Empleo',x.viajes&&'Viajes'].filter(Boolean).join(' · ')],['Cursos aprobados en Moodle',i.cursos?.join(' · ')],['Ficha ampliada',i.actualizado&&new Date(i.actualizado).toLocaleDateString('es')]].filter(a=>a[1]).map(([k,v])=>'<h3>'+k+'</h3><p>'+e(v)+'</p>').join('')+btn('contact','Ver contacto','class="primary"')+' <a href="mailto:info@movidasst.com?subject=Revisar%20perfil%20'+encodeURIComponent(i.profile_slug)+'">Reportar perfil</a>';
 const structured=x.trayectoria||{};
 const groupLabels={puestos:'Experiencia laboral',estudios:'Formación',proyectos:'Proyectos',competencias:'Competencias',especialidades:'Especialidades'};
 const fieldLabels={cargo:'Cargo',organizacion:'Organización',inicio:'Inicio',fin:'Fin',funciones:'Funciones',titulo:'Título',institucion:'Institución',fecha:'Fecha',nombre:'Proyecto',descripcion:'Descripción'};
 for(const [key,label] of Object.entries(groupLabels)){
 const list=structured[key];if(!Array.isArray(list)||!list.length)continue;
 const block=document.createElement('section');block.className='g-box';
 block.innerHTML='<h3>'+label+'</h3>'+list.map(v=>typeof v==='string'?'<p>'+e(v)+'</p>':v&&typeof v==='object'?'<div>'+Object.entries(fieldLabels).filter(([k])=>v[k]).map(([k,l])=>'<p><b>'+l+':</b> '+e(v[k])+'</p>').join('')+'</div>':'').join('');
 $('geo-detail').append(block);
 }
 const contact=sheet.querySelector('.member-contact-panel');$('geo-detail').querySelector('button').onclick=()=>contact.scrollIntoView({block:'center'});
 contact.addEventListener('click',ev=>{let t=ev.target.closest('a,button');if(t?.href?.startsWith('mailto:'))event('correo',[i.profile_slug]);else if(t?.id==='profile-whatsapp-username'||t?.href?.startsWith('https://wa.me'))event('whatsapp',[i.profile_slug])});
 if(x.acepta_contactos){
 const block=document.createElement('div');block.innerHTML=btn('ask','Solicitar contacto')+'<p role="status"></p>';block.querySelector('button').onclick=()=>GeoAccount.contact(i.profile_slug,block.querySelector('p'));$('geo-detail').append(block)
 }
 const closeBtn=sheet.querySelector('button');closeBtn.setAttribute('aria-label','Cerrar perfil');closeBtn.focus({preventScroll:true});$('profile-sheet-content').scrollTop=0;sheet.scrollTop=0;
 if(new URLSearchParams(location.search).get('p')===i.profile_slug){
 document.title=i._nombre_completo+' | La Movida de SST+';
 document.querySelector('meta[name=robots]').content='noindex,follow';
 document.querySelector('link[rel=canonical]').href=location.origin+'/';
 document.getElementById('g-schema')?.remove();
 }
}
function close(){op++;clearTimeout(window.geoProfileTimer);let s=$('profile-sheet');if(!s.inert){s.inert=true;lastFocus?.focus({preventScroll:true});if(new URLSearchParams(location.search).has('p')){history.replaceState({},'',location.pathname+location.hash);document.title='Directorio de Profesionales y Servicios de SST | La Movida SST+';document.querySelector('link[rel=canonical]').href=location.origin+'/';document.querySelector('meta[name=robots]').content='index,follow,max-image-preview:large';document.getElementById('g-schema')?.remove()}}}
document.addEventListener('keydown',ev=>{if($('profile-sheet').inert)return;if(ev.key==='Escape')cerrarTodosLosPaneles();if(ev.key==='Tab'){const els=[...$('profile-sheet').querySelectorAll('button:not(:disabled),a[href],input')].filter(n=>n.getClientRects().length);if(document.activeElement===els[ev.shiftKey?0:els.length-1]){ev.preventDefault();els[ev.shiftKey?els.length-1:0]?.focus()}}});
function printDoc(title,html){
 const w=window.open('','_blank');if(!w)return alert('Permite abrir la ventana de impresión.');
 w.opener=null;w.document.title=title;w.document.body.innerHTML='<style>body{font:16px/1.5 Arial;color:#193550;max-width:800px;margin:4rem auto;padding:1rem}h1,h2,h3{color:#007b85}p{white-space:pre-wrap}img{max-width:100%}section{break-inside:avoid}</style><b>LA MOVIDA DE SST+ · www.movidasst.com</b><h1>'+e(title)+'</h1>'+html+'<footer>De la Reacción a la Prevención</footer>';w.onafterprint=()=>w.close();setTimeout(()=>w.print(),400)
}
function download(name,content,type='text/plain'){
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([content],{type}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
}
async function refresh(){
 const [s,distribution]=await Promise.all([rpc('geo_resumen'),rpc('geo_distribucion').catch(()=>({}))]);summary=s;
 $('g-net').textContent=fmt(s.perfiles)+' PROFESIONALES  ·  '+Object.keys(s.paises).length+' PAÍSES';
 const p=$('g-form').elements.pais,prev=p.value;p.innerHTML='<option value="">Todos los países</option>'+opts(Object.fromEntries(Object.entries(s.paises).sort((a,b)=>String(a[1]).localeCompare(b[1],'es'))));p.value=prev;
 $('g-board').innerHTML='<h2>Empresas y oportunidades</h2><p>Envía tu publicación desde Mi perfil. Cada aviso pasa por revisión.</p>'+s.tablero.map(r=>'<section class="g-box"><b>'+e(r.tipo)+' · '+e(r.titulo)+'</b><p>'+e(r.detalle)+'</p>'+btn('board-open',e(r.nombre),'data-slug="'+e(r.slug)+'"')+'</section>').join('');
 if(typeof GeoAccount!=='undefined')GeoAccount.publicJobs($('g-board'));
 const rows=[['Perfiles',s.perfiles],['Con fotografía',s.foto],['Con carrera',s.carrera],['Con currículum',s.cv],['Con servicios',s.servicios],['Disponibles para proyectos',s.proyectos],['Fichas ampliadas en 12 meses',s.actualizados],...Object.entries(distribution||{}),...Object.entries(s.altas||{}).sort().map(([k,n])=>['Altas '+k,n]),...Object.entries(s.oferta||{}).map(([k,n])=>['Servicio · '+k,n])];
 const html='<p>Red mundial · '+new Date().toLocaleDateString('es')+'</p>'+rows.map(([k,v])=>'<p>'+e(k)+' <b>'+(v<5?'Menos de 5':fmt(v))+'</b></p>').join('')+'<small>Se omiten meses y categorías con menos de cinco registros.</small>';
 $('geo-stats').innerHTML='<details class="g-box"><summary>Oferta, crecimiento y calidad de perfiles · Mundo</summary>'+html+'<div class="g-row">'+btn('csv','CSV para Excel')+btn('pdf','Imprimir / PDF')+'</div></details>';
 $('geo-stats').querySelector('[data-act=csv]').onclick=()=>download('directorio.csv','\uFEFFIndicador;Cantidad\r\n'+rows.filter(a=>a[1]>=5).map(([k,v])=>'"'+k.replaceAll('"','""')+'";'+v).join('\r\n'),'text/csv;charset=utf-8');
 $('geo-stats').querySelector('[data-act=pdf]').onclick=()=>printDoc('Indicadores del Directorio',html);
 const mount=document.createElement('details');mount.className='g-box';mount.innerHTML='<summary>Estadísticas por territorio, sector y especialidad</summary><p role="status">Abre para consultar.</p>'; $('geo-stats').append(mount);
 let loaded=false;mount.addEventListener('toggle',async()=>{if(!mount.open||loaded)return;loaded=true;const status=mount.querySelector('[role=status]');status.textContent='Consultando indicadores…';
 try{const report=await rpc('geo_informe');if(!mount.isConnected)return;const sections=[['Altas mensuales',report.altas,'mes','altas'],['Territorios',report.territorios,'region','n'],['Sectores',report.sectores,'sector','n'],['Especialidades',report.especialidades,'nombre','n'],['Demanda',report.demanda,'categoria','n']];
 status.textContent='Datos agregados. Las categorías pequeñas pueden estar excluidas por privacidad.';
 const rows=[];for(const [label,items,key,value] of sections){const section=document.createElement('section');section.innerHTML='<h3>'+label+'</h3>'+((items||[]).length?(items||[]).map(v=>{const name=[v.pais,v[key]].filter(Boolean).join(' · ');rows.push([label,name,v[value]]);return '<p>'+e(name)+' · '+fmt(v[value])+'</p>'}).join(''):'<p>Sin datos suficientes.</p>');mount.append(section)}
 if(report.retencion!=null){const p=document.createElement('p');p.textContent='Retención: '+report.retencion+' %';mount.append(p)}
 const exp=document.createElement('button');exp.type='button';exp.textContent='Descargar CSV de estadísticas';exp.onclick=()=>download('geo-estadisticas.csv','\uFEFFGrupo;Categoría;Cantidad\r\n'+rows.map(row=>row.map(v=>'"'+String(v??'').replaceAll('"','""')+'"').join(';')).join('\r\n'),'text/csv;charset=utf-8');mount.append(exp);
 }catch{loaded=false;status.textContent='No se pudieron consultar los indicadores. Cierra y vuelve a abrir esta sección.'}});

}
async function init(){
 layout();resolve();if('serviceWorker' in navigator&&location.pathname==='/'&&!window.__geoMiMovidaEmbedAllowed)navigator.serviceWorker.register('/geo-offline.js').catch(()=>{});
 const params=new URLSearchParams(location.search);
 await Promise.allSettled([refresh(),rpc('catalogo_servicios_sst').then(data=>{$('g-services').innerHTML=data.map(c=>'<label class="g-check"><input type="checkbox" name="servicios" value="'+e(c.codigo)+'">'+e(c.nombre)+'</label>').join('')})]);
 const form=$('g-form');
 rpc('geo_opciones').then(o=>{for(const [name,values] of [['especialidad',(o.especialidades||[]).map(v=>v.nombre)],['profesion',o.profesiones||[]],['zona',[...new Set((o.zonas||[]).flatMap(v=>[v.estado,v.municipio]).filter(Boolean))]]]){const el=form.elements[name];if(!el)continue;const list=document.createElement('datalist');list.id='geo-options-'+name;for(const v of values){const item=document.createElement('option');item.value=v;list.append(item)}el.setAttribute('list',list.id);form.append(list)}}).catch(()=>{});
 for(const el of $('g-form').elements){if(!el.name||!params.has(el.name))continue;if(el.type==='checkbox')el.checked=params.getAll(el.name).includes(el.value);else el.value=params.get(el.name);if(el.closest('#g-advanced')){$('g-advanced').hidden=false;root.querySelector('[data-act=filters]').setAttribute('aria-expanded','true')}}
 if((current==='search-view'||!current)&&!seq)search()
}
function ensureMapData(){return bulk??=fetchYProcesarDatos().finally(()=>{bulk=null})}
function mapError(){failed=true;if(current==='map-view'){switchTab('search-view');ping('El mapa no está disponible. Puedes consultar el listado.')}}
function library(src){return new Promise((ok,no)=>{let s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=no;document.head.append(s)})}
function tab(id){
 current=id;
 if(id==='search-view'&&seq===0&&$('g-form')&&summary.perfiles)search();
 if(id==='dashboard-view'||id==='map-view'){
 if(id==='map-view'&&failed){setTimeout(mapError);return}
 ready.then(()=>{if(!globalData.length)ensureMapData();else if(id==='map-view')aplicarFiltrosGlobales()});
 if(id==='dashboard-view')chartPromise??=library('https://cdn.jsdelivr.net/npm/chart.js@4.4.9/dist/chart.umd.min.js').then(()=>library('https://cdn.jsdelivr.net/npm/chartjs-plugin-datalabels@2.0.0')).then(()=>{if(globalGenData)dibujarGraficos(globalGenData,globalLabData,globalEdadData)}).catch(()=>{chartPromise=null});
 }
 if(id==='map-view')$('g-map-reset').textContent=subset?'Quitar filtros de búsqueda':'Vista mundial';
}
const side=document.createElement('aside');side.className='geo g-map-side';side.hidden=true;$('map-view').append(side);
function sideList(list){
 if(current!=='map-view'||innerWidth<1050){side.hidden=true;return}
 let n=0;side.hidden=false;
 function paint(){
 side.innerHTML='<div class="g-row"><h3>'+fmt(list.length)+' perfiles</h3>'+btn('hide','Ocultar')+'</div>'+list.slice(n,n+12).map((i,j)=>'<button data-act="profile" data-pos="'+(j+n)+'">'+e(i._nombre_completo)+'<small>'+e(i._profesion_clean)+' · '+e(place(i))+'</small></button>').join('')+'<div class="g-row">'+(n?btn('previous','Anterior'):'')+(n+12<list.length?btn('more','Siguiente'):'')+'</div>';
 side.scrollTop=0
 }
 side.onclick=ev=>{const b=ev.target.closest('button');if(!b)return;
 if(b.dataset.act==='profile')open(list[Number(b.dataset.pos)].profile_slug);
 if(b.dataset.act==='hide')side.hidden=true;
 if(['more','previous'].includes(b.dataset.act)){n+=b.dataset.act==='more'?12:-12;paint()}}
 paint()
}
const mapTools=document.createElement('div');mapTools.className='geo g-map-help';mapTools.innerHTML='<button id="g-map-reset">Vista mundial</button> Ubicaciones aproximadas';$('map-view').append(mapTools);
$('g-map-reset').onclick=()=>{subset=null;restablecerFiltrosAvanzados();aplicarFiltrosGlobales();map?.setView([12,-45],2);$('g-map-reset').textContent='Vista mundial'};
return {sideList,ready,init,tab,mapError,open,close,detail,photo,initials,link,ensureMapData,inMap:i=>!subset||subset.has(i.profile_slug),findName:q=>{$('g-form').elements.q.value=q;search()},rpc,event,e,btn,printDoc,download,refresh,search,loginFav:f=>{account=f?new Set(f):null;if($('g-form'))search()},summary:()=>summary}
})();
