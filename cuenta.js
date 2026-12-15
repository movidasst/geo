const GeoAccount=(()=>{
 const {rpc,e,btn,download,printDoc}=Geo,root=document.getElementById('geo-cuenta');
 let session=0,auth,data,state,adminMode=false;
 const fields={titular:'Titular profesional',bio:'Acerca de mí',especialidad:'Especialidades técnicas',sector:'Sectores industriales',idioma:'Idiomas',anos:'Años de experiencia',experiencia:'Trayectoria · cargo, organización, fechas y funciones'};
 const checks={acepta_contactos:'Recibir solicitudes privadas de otros integrantes',empleo:'Busco empleo',proyectos:'Disponible para proyectos',viajes:'Disponibilidad para viajar',cursos:'Publicar mis cursos aprobados en Moodle',sin_correo:'Ocultar correo en las fichas de GEO',sin_foto:'Ocultar fotografía en GEO',sin_actividad:'Ocultar actividad en GEO',pausa:'Pausar mi ficha en las búsquedas y enlaces de GEO'};
 const actions={vista_busqueda:'Apariciones en resultados',whatsapp:'Clics en WhatsApp',correo:'Clics en correo',guardar:'Acciones de guardar',copiar:'Copias de enlace',compartir:'Acciones de compartir',descarga:'Descargas de PDF'};
 const examples=['Higiene ocupacional','Ergonomía','Seguridad ocupacional','Seguridad de procesos','Gestión de SST','Salud ocupacional','Emergencias','Riesgos psicosociales','Seguridad vial','Protección radiológica','Investigación de accidentes','Formación'];
 const call=(accion,d={})=>rpc('geo_cuenta',{...auth(),accion,d});
 const rows=(o)=>Object.entries(o).filter(([k,v])=>v!==null&&v!==undefined&&v!=='').map(([k,v])=>'<section><h3>'+e(k)+'</h3><p>'+e(v)+'</p></section>').join('');
 const name=()=>toTitleCase([data.nombres,data.apellidos].filter(Boolean).join(' '));
 function cv(){
 const d=state.datos;printDoc(name(),rows({'Profesión':data.titulo_obtenido||data.carrera,'Ubicación':[data.estado,data.pais_nombre].filter(Boolean).join(', '),'Correo':d.sin_correo?'':data.correo,...Object.fromEntries(Object.entries(fields).map(([k,label])=>[label,d[k]])),'Formación': [data.grado,data.postgrado,data.doctorado,data.formacion_complementaria].filter(Boolean).join(' · ')}))
 }
 function render(){
 const d=state.datos,adm=state.admin,parts=[data.foto_url,data.carrera||data.titulo_obtenido,data.grado,d.titular,d.bio,d.especialidad,d.experiencia,d.sector,d.idioma,data.correo||data.wasap],percent=parts.filter(Boolean).length*10;
 root.innerHTML=`<section class="g-box"><h2>Mi espacio profesional</h2><label>Datos profesionales completos · ${percent}%<progress max="100" value="${percent}"></progress></label>
 <p>${!state.version||Date.now()-Date.parse(state.version)>31536000000?'Revisa tu presentación, servicios y medios de contacto.':'Ficha ampliada el '+new Date(state.version).toLocaleDateString('es')}${d.pausa?' · Ficha pausada':''}</p>
 <div class="g-row">${btn('preview','Vista pública')}${btn('card','Tarjeta para compartir')}${btn('cv','Mi CV en PDF')}${btn('cred','Credencial en PDF')}${btn('export','Descargar mis datos')}</div>
 <details><summary>Trayectoria, disponibilidad y privacidad</summary>
 <form id="geo-editor"><p>Los datos de trayectoria y disponibilidad se publican al guardar. Evita incluir información personal sensible.</p>
 ${Object.entries(fields).map(([k,v])=>'<label>'+v+(['bio','experiencia'].includes(k)?'<textarea name="'+k+'" rows="4" maxlength="'+(k==='bio'?600:2000)+'">'+e(d[k])+'</textarea>':'<input name="'+k+'" '+(k==='anos'?'type="number" min="0" max="80"':k==='especialidad'?'list="g-spec"':'')+' maxlength="180" value="'+e(d[k])+'">')+'</label>').join('')}
 <datalist id="g-spec">${examples.map(v=>'<option>'+e(v)+'</option>').join('')}</datalist>
 ${data.pais_iso2!=='VE'?'<label>Región, provincia o estado<input name="region" maxlength="80" value="'+e(d.region)+'"></label><label>Ciudad o comuna<input name="ciudad" maxlength="80" value="'+e(d.ciudad)+'"></label><p>La ubicación se usa en el listado y las búsquedas. El mapa conserva la referencia del país.</p>':''}
 <label>Ubicación visible en GEO<select name="ubicacion">${Object.entries({municipio:'Municipio',estado:'Estado o región',pais:'País'}).map(([k,v])=>'<option value="'+k+'" '+(d.ubicacion===k?'selected':'')+'>'+v+'</option>').join('')}</select></label>
 ${Object.entries(checks).map(([k,v])=>'<label class="g-check"><input type="checkbox" name="'+k+'" '+(d[k]?'checked':'')+'>'+v+'</label>').join('')}
 <p>Estas opciones afectan al Directorio actual. Administra tu CV y WhatsApp en sus secciones. Los enlaces externos, otros sistemas y copias compartidas se gestionan por separado.</p>
 <button class="primary">Guardar ficha</button></form></details>
 <details><summary>Interacciones de los últimos 30 días</summary><p>Conteo de acciones. Una persona puede realizar varias.</p>${Object.entries(actions).map(([k,v])=>'<p>'+v+' · '+(state.estadisticas?.[k]||0)+'</p>').join('')}<a href="https://www.movidasst.com/mi-movida/#/visibilidad">Visitas, CV y Me gusta en Mi Movida</a></details>
 <details><summary>Solicitudes de contacto (${state.contactos?.length||0})</summary>${(state.contactos||[]).map(r=>'<section class="g-box"><b>'+e(r.nombre)+'</b><p>'+e(r.detalle)+'</p><div data-id="'+e(r.id)+'">'+btn('sender','Ver remitente','data-slug="'+e(r.slug)+'"')+btn('cerrar','Archivar')+'</div></section>').join('')||'Sin solicitudes pendientes.'}</details>
 <details><summary>Publicar o enviar una solicitud</summary><form id="g-post"><label>Tipo<select name="tipo">${['Oportunidad','Empresa','Reporte','Rectificación','Retiro'].map(t=>'<option>'+t+'</option>').join('')}</select></label><label>Título<input name="titulo" required maxlength="120"></label><label>Descripción<textarea name="detalle" required maxlength="700"></textarea></label><p>Empresas y oportunidades quedan vinculadas a tu perfil hasta 90 días tras el envío si se aprueban. Los reportes y solicitudes son privados.</p><button class="primary">Enviar a revisión</button></form>${(state.mis_avisos||[]).map(v=>'<p>'+e(v.titulo)+' · '+e(v.estado)+(v.estado==='archivado'?'':' <span data-id="'+e(v.id)+'">'+btn('cerrar','Retirar')+'</span>')+'</p>').join('')}</details>
 ${adm?`<details><summary>Administración del Directorio</summary><p>Formación sin confirmar · ${adm.revision}</p><p>Correos repetidos para revisar · ${adm.duplicados}</p><p>Solicitudes de contacto en 30 días · ${adm.contactos30}</p><h3>Búsquedas de los últimos 30 días</h3>${(adm.demanda||[]).map(t=>'<p>'+e(t.categoria)+' · '+t.total+' consultas, '+t.vacias+' sin resultados</p>').join('')}<h3>Publicaciones y solicitudes</h3>${(adm.avisos||[]).map(a=>'<section class="g-box"><b>'+e(a.tipo)+' · '+e(a.titulo)+'</b><p>'+e(a.detalle)+'</p><p>'+e(a.profile_slug)+' · '+e(a.estado)+'</p><div data-id="'+e(a.id)+'">'+(['Empresa','Oportunidad'].includes(a.tipo)&&a.estado==='pendiente'?btn('publicado','Publicar'):'')+btn('archivado','Archivar')+'</div></section>').join('')}<h3>Revisión de datos · últimos 25 pendientes</h3>${(adm.pendientes||[]).map(r=>'<p>'+btn('sender',e(r.nombre),'data-slug="'+e(r.profile_slug)+'"')+' '+[r.sin_carrera&&'Carrera',r.sin_foto&&'Foto',r.pendiente&&'Formación'].filter(Boolean).join(' · ')+'</p>').join('')}<h3>Últimos cambios</h3>${(adm.historial||[]).map(i=>'<p>'+e(i.accion)+' · '+new Date(i.fecha).toLocaleString('es')+'</p>').join('')}</details>`:''}
 <section id="geo-panel-extra" aria-label="Empleo y trayectoria"></section><details class="g-box"><summary>Vacantes disponibles</summary><div id="geo-member-jobs"></div></details><p role="status"></p></section>`;
 root.querySelector('#geo-editor').onsubmit=ev=>{ev.preventDefault();const f=ev.target,v=Object.fromEntries(new FormData(f));for(const k in checks)v[k]=f.elements[k].checked;update('guardar',{...v,indexar:false,version:state.version})};
 root.querySelector('#g-post').onsubmit=ev=>{ev.preventDefault();update('enviar',Object.fromEntries(new FormData(ev.target)))};
 loadPanel();
 const jobs=root.querySelector('#geo-member-jobs');if(jobs)publicJobs(jobs);
 window.GeoDesign?.account(root);
 }
 async function update(action,d){
 const id=session;root.inert=true;
 try{const res=await call(action,d);if(session!==id)return;state=res;render();root.querySelector('[role=status]').textContent=action==='enviar'?'Solicitud recibida.':'Cambios guardados.';Geo.refresh().catch(()=>{});Geo.search();if(globalData.length)fetchYProcesarDatos()}
 catch(err){if(id===session)root.querySelector('[role=status]').textContent=err.message?.startsWith('Recarga')?err.message:'No se pudo guardar. Comprueba tus datos e inténtalo de nuevo.'}
 finally{if(id===session)root.inert=false}
 }
 root.onclick=ev=>{
 const b=ev.target.closest('[data-act]');if(!b)return;const a=b.dataset.act;
 if(a==='sender')Geo.open(b.dataset.slug);
 if(a==='cerrar'&&confirm('¿Retirar o archivar esta solicitud?'))update('cerrar',{id:b.parentElement.dataset.id});
 if(a==='card')geoCard(data.profile_slug,root.querySelector('[role=status]'));if(a==='cv')cv();if(a==='preview')Geo.open(data.profile_slug);
 if(a==='cred'){window.GeoDesign?.showMemberTab('credencial');requestAnimationFrame(()=>document.dispatchEvent(new Event('geo-print-credential')));}
 if(a==='export')download('mis-datos.json',JSON.stringify({nombre:name(),correo:data.correo,grado:data.grado,carrera:data.carrera,perfil:state.datos,interacciones:state.estadisticas},null,2),'application/json');
 if(['publicado','archivado'].includes(a)&&confirm(a==='publicado'?'¿Publicar este aviso en el Directorio?':'¿Archivar esta solicitud?'))update('moderar',{id:b.parentElement.dataset.id,estado:a})
 };
 async function login(person,getAuth,redraw){
 const id=++session;state=null;auth=getAuth;data=person;root.inert=false;root.textContent='Cargando tu espacio…';
 rpc('geo_ficha',{p_slug:person.profile_slug}).then(r=>{if(r&&id===session){for(const k of ['puntos','nivel','nivel_icono','posicion_actividad','estudios_participados'])if(k in r)person[k]=r[k];redraw()}}).catch(()=>{});
 try{const res=await call('leer');if(id!==session)return;state=res;render();Geo.loginFav(res.datos.favoritos||[])}
 catch{if(id===session){root.innerHTML=btn('reload','Reintentar carga de mi espacio');root.firstChild.onclick=()=>login(person,getAuth,redraw)}}
 }
 function logout(){session++;adminMode=false;root.replaceChildren();auth=data=state=null;Geo.loginFav(null)}
 async function contact(slug,status){
 if(!auth){status.textContent='Ingresa en Mi perfil y vuelve a esta ficha para solicitar contacto.';return}
 const detalle=prompt('Escribe tu solicitud (hasta 500 caracteres). El destinatario verá tu perfil y podrá contactarte por los medios que hayas publicado.');
 if(!detalle?.trim())return;
 if(detalle.length>500){status.textContent='Máximo 500 caracteres.';return}
 try{await call('contactar',{slug,detalle});status.textContent='Solicitud enviada al buzón del integrante.'}catch{status.textContent='No se pudo enviar. Revisa tu perfil y el límite diario de cinco solicitudes.'}
 }

 const panelCall=(op,d={})=>adminMode?rpc('geo_admin_panel',{op,d}):rpc('geo_panel',{...auth(),op,d});
 const jobFields={cargo:'Cargo',empresa:'Empresa',pais:'País',region:'Estado o región',ciudad:'Ciudad',modalidad:'Modalidad',contrato:'Tipo de contrato',experiencia:'Experiencia requerida',formacion:'Formación requerida',sector:'Sector industrial',salario:'Remuneración (opcional)',descripcion:'Descripción',cierre:'Fecha de cierre'};
 const mandatory=new Set(['cargo','empresa','pais','modalidad','contrato','experiencia','formacion','descripcion','cierre']);
 function jobInfo(j){const d=j.datos||{};return '<h3>'+e(d.cargo)+'</h3><p><b>'+e(d.empresa)+'</b> · '+e([d.ciudad,d.region,d.pais].filter(Boolean).join(', '))+'</p><p>'+e([d.modalidad,d.contrato,d.salario].filter(Boolean).join(' · '))+'</p><p style="white-space:pre-wrap">'+e(d.descripcion)+'</p><p>Formación: '+e(d.formacion)+' · Experiencia: '+e(d.experiencia)+'</p><p>Cierre: '+e(j.vence||d.cierre)+'</p>';}
 function publicJobs(board){
  const section=document.createElement('section');section.className='g-box';section.innerHTML='<h2>Bolsa de empleo SST</h2><p role="status">Consultando vacantes vigentes…</p>';board.prepend(section);
  const status=section.querySelector('[role=status]');
  rpc('geo_ofertas').then(jobs=>{
   if(!section.isConnected)return;
   status.textContent=jobs.length?'Vacantes vigentes: '+jobs.length:'No hay vacantes vigentes. Puedes publicar una desde Mi perfil.';
   for(const j of jobs){const item=document.createElement('article');item.className='g-box';item.innerHTML=jobInfo(j)+'<button type="button">Postular</button><div></div>';section.append(item);
    item.querySelector('button').onclick=()=>{
     const mount=item.lastElementChild;
     if(!auth){mount.textContent='Ingresa en Mi perfil para postular.';return;}
     mount.innerHTML='<form><label>Mensaje (opcional)<textarea name="mensaje" maxlength="1200"></textarea></label><label class="g-check"><input name="acepto" type="checkbox" required> Autorizo compartir mi perfil con quien publicó esta vacante.</label><label class="g-check"><input name="cv" type="checkbox"> Adjuntar mi CV publicado (opcional).</label><button class="primary">Enviar postulación</button><p role="status"></p></form>';
     const form=mount.querySelector('form'),id=session;form.onsubmit=async ev=>{ev.preventDefault();const button=form.querySelector('button'),msg=form.querySelector('[role=status]');button.disabled=true;try{await panelCall('postular',{id:j.id,mensaje:form.elements.mensaje.value,acepto:form.elements.acepto.checked,cv:form.elements.cv.checked});if(id===session){mount.textContent='Postulación enviada. Consulta su estado en Mi perfil.';loadPanel()}}catch(err){if(id===session)msg.textContent=err.message||'No se pudo enviar la postulación.'}finally{button.disabled=false}};
    };
   }
  }).catch(()=>{if(section.isConnected)status.textContent='No se pudieron consultar las vacantes. Vuelve a abrir la búsqueda.'});
 }
 async function loadPanel(){
  const mount=root.querySelector('#geo-panel-extra');if(!mount||(!auth&&!adminMode))return;
  const id=session;mount.textContent='Cargando bolsa de empleo y trayectoria…';
  try{const p=await panelCall('inicio');if(id!==session||!mount.isConnected)return;if(adminMode&&!['general','moderador','editor','consulta'].includes(p.rol)){logout();throw Error('Acceso restringido');}renderPanel(mount,p,id);}
  catch(err){if(id===session&&mount.isConnected){mount.textContent='No se pudo cargar la bolsa de empleo y trayectoria. ';const retry=document.createElement('button');retry.type='button';retry.textContent='Reintentar';retry.onclick=loadPanel;mount.append(retry)}}
 }
 function renderPanel(mount,p,id){
  const tr=p.trayectoria||{},prefs=p.preferencias||{};
  const jobForm=(j={})=>'<form class="geo-job-form"><div class="g-grid">'+Object.entries(jobFields).map(([k,label])=>'<label>'+label+(k==='descripcion'?'<textarea name="'+k+'" required maxlength="3500">'+e(j[k])+'</textarea>':'<input name="'+k+'" '+(k==='cierre'?'type="date"':'maxlength="300"')+(mandatory.has(k)?' required':'')+' value="'+e(j[k])+'">')+'</label>').join('')+'</div><button class="primary">Enviar a revisión</button></form>';
  const groups={puestos:['cargo','organizacion','inicio','fin','funciones'],estudios:['titulo','institucion','fecha'],proyectos:['nombre','organizacion','fecha','descripcion']};
  const groupNames={puestos:'Experiencia laboral',estudios:'Formación',proyectos:'Proyectos'};
  const fieldNames={cargo:'Cargo',organizacion:'Organización',inicio:'Inicio (año o fecha)',fin:'Fin (o actual)',funciones:'Funciones',titulo:'Título',institucion:'Institución',fecha:'Fecha',nombre:'Proyecto',descripcion:'Descripción'};
  const row=(g,v={})=>'<fieldset data-group="'+g+'" class="g-box">'+groups[g].map(k=>'<label>'+fieldNames[k]+'<input data-field="'+k+'" maxlength="300" value="'+e(v[k])+'"></label>').join('')+'<button type="button" data-panel="remove-row">Retirar fila</button></fieldset>';
  mount.innerHTML='<details class="g-box"><summary>Bolsa de empleo · publicar y gestionar</summary><p>Las vacantes se publican después de una revisión.</p><div id="geo-create-job">'+jobForm()+'</div><h3>Mis vacantes</h3><div id="geo-my-jobs"></div><h3>Mis postulaciones</h3><div id="geo-my-apps"></div></details>'+
  '<details class="g-box"><summary>Trayectoria profesional estructurada</summary><form id="geo-structured">'+Object.keys(groups).map(g=>'<h3>'+groupNames[g]+'</h3><div data-rows="'+g+'">'+(Array.isArray(tr[g])?tr[g]:[]).map(v=>row(g,v)).join('')+'</div><button type="button" data-panel="add-row" data-group="'+g+'">Añadir '+groupNames[g].toLowerCase()+'</button>').join('')+
  '<label>Competencias (una por línea)<textarea name="competencias" maxlength="4000">'+e((tr.competencias||[]).join('\n'))+'</textarea></label><label>Especialidades (una por línea)<textarea name="especialidades" maxlength="4000">'+e((tr.especialidades||[]).join('\n'))+'</textarea></label><label class="g-check"><input type="checkbox" name="acepto" required> Autorizo publicar esta trayectoria en mi ficha profesional.</label><button class="primary">Guardar trayectoria</button></form></details>'+
  (p.rol!=='integrante'?'<details class="g-box" id="geo-admin-panel"><summary>Panel de administración GEO</summary><div>Cargando datos administrativos…</div></details>':'')+'<p id="geo-panel-status" role="status"></p>';
  if(adminMode){const admin=mount.querySelector('#geo-admin-panel');if(admin){mount.prepend(admin);admin.open=true;}} 
  const msg=mount.querySelector('#geo-panel-status');
  async function action(op,d,button){if(button)button.disabled=true;try{await panelCall(op,d);if(id===session){msg.textContent='Cambios guardados.';await loadPanel();Geo.refresh().catch(()=>{})}}catch(err){if(id===session)msg.textContent=err.message||'No se pudo completar la operación.'}finally{if(button)button.disabled=false}}
  function bindForm(form,op,jobId){form.onsubmit=ev=>{ev.preventDefault();action(op,{...Object.fromEntries(new FormData(form)),...(jobId?{id:jobId}:{})},form.querySelector('button.primary'))}}
  bindForm(mount.querySelector('.geo-job-form'),'crear');
  const my=mount.querySelector('#geo-my-jobs');
  for(const j of p.mias||[]){const item=document.createElement('article');item.className='g-box';item.innerHTML=jobInfo(j)+'<p>Estado: '+e(j.estado)+' · Candidaturas: '+e(j.total)+'</p>'+(j.motivo?'<p>'+e(j.motivo)+'</p>':'')+'<button type="button" data-panel="candidates">Ver candidaturas</button> '+(j.estado==='cerrada'?'':'<button type="button" data-panel="edit">Editar</button> <button type="button" data-panel="close">Cerrar vacante</button>')+'<div></div>';my.append(item);const box=item.lastElementChild;
   item.querySelector('[data-panel=candidates]').onclick=async()=>{box.textContent='Cargando…';try{const list=await panelCall('candidatos',{id:j.id});box.replaceChildren();if(!list.length)box.textContent='Sin candidaturas.';for(const c of list){const el=document.createElement('section');el.className='g-box';el.innerHTML='<h4>'+e(c.nombre)+'</h4><p>'+e(c.estado)+'</p><p>'+e(c.mensaje)+'</p><button type="button" data-panel="profile">Ver perfil</button>'+ (c.cv?'<a href="/cv/?id='+encodeURIComponent(c.cv)+'" target="_blank" rel="noopener">Consultar CV autorizado</a>':'')+'<select aria-label="Estado de candidatura">'+['En revisión','Entrevista','Proceso finalizado'].map(v=>'<option>'+v+'</option>').join('')+'</select><button type="button" data-panel="state">Guardar estado</button>';box.append(el);el.querySelector('[data-panel=profile]').onclick=()=>Geo.open(c.slug);el.querySelector('[data-panel=state]').onclick=ev=>action('estado',{id:j.id,slug:c.slug,estado:el.querySelector('select').value},ev.target)}}catch(err){box.textContent=err.message||'No se pudieron cargar las candidaturas.'}};
   const edit=item.querySelector('[data-panel=edit]');if(edit)edit.onclick=()=>{box.innerHTML=jobForm(j.datos);bindForm(box.querySelector('form'),'editar',j.id)};
   const close=item.querySelector('[data-panel=close]');if(close)close.onclick=()=>{if(confirm('¿Cerrar esta vacante?'))action('cerrar',{id:j.id},close)};
  }
  if(!my.children.length)my.textContent='Todavía no has publicado vacantes.';
  const apps=mount.querySelector('#geo-my-apps');for(const j of p.enviadas||[]){const item=document.createElement('article');item.className='g-box';item.innerHTML='<h3>'+e(j.cargo)+'</h3><p>'+e(j.empresa)+' · '+e(j.estado)+'</p>';if(j.estado!=='Retirada'){const button=document.createElement('button');button.type='button';button.textContent='Retirar postulación';button.onclick=()=>{if(confirm('¿Retirar la postulación?'))action('retirar',{id:j.vacante},button)};item.append(button)}apps.append(item)}if(!apps.children.length)apps.textContent='No tienes postulaciones.';
  const tf=mount.querySelector('#geo-structured');tf.onclick=ev=>{const b=ev.target.closest('[data-panel]');if(!b)return;if(b.dataset.panel==='remove-row')b.closest('fieldset').remove();if(b.dataset.panel==='add-row'){const g=b.dataset.group,rows=tf.querySelector('[data-rows='+g+']');if(rows.children.length<60)rows.insertAdjacentHTML('beforeend',row(g))}};
  tf.onsubmit=ev=>{ev.preventDefault();const trayectoria={};for(const g in groups)trayectoria[g]=[...tf.querySelectorAll('fieldset[data-group='+g+']')].map(el=>Object.fromEntries([...el.querySelectorAll('[data-field]')].map(input=>[input.dataset.field,input.value.trim()]))).filter(v=>Object.values(v).some(Boolean));for(const g of ['competencias','especialidades'])trayectoria[g]=tf.elements[g].value.split('\n').map(s=>s.trim()).filter(Boolean).slice(0,60);action('trayectoria',{acepto:tf.elements.acepto.checked,trayectoria},tf.querySelector('button.primary'))};
  const preferences=document.createElement('details');preferences.className='g-box';preferences.innerHTML='<summary>Preferencias de empleo</summary><form><label>Áreas de interés<textarea name="empleos" maxlength="1000">'+e(Array.isArray(prefs.empleos)?prefs.empleos.join(', '):'')+'</textarea></label><label class="g-check"><input type="checkbox" name="alertas" '+(prefs.alertas===true?'checked':'')+'> Guardar preferencia de recibir avisos de empleo</label><p>La preferencia queda guardada; el envío automático de avisos aún no está habilitado.</p><button class="primary">Guardar preferencias</button></form>';mount.insertBefore(preferences,msg);
  const pf=preferences.querySelector('form');pf.onsubmit=ev=>{ev.preventDefault();action('preferencias',{empleos:pf.elements.empleos.value.split(',').map(v=>v.trim()).filter(Boolean),alertas:pf.elements.alertas.checked},pf.querySelector('button'))};
  const admin=mount.querySelector('#geo-admin-panel');if(admin)panelCall('admin').then(a=>{if(id!==session||!admin.isConnected)return;const box=admin.querySelector('div');box.innerHTML='<div class="geo-admin-kpis"><div><span>Integrantes</span><strong>'+e(a.folios)+'</strong></div><div><span>Suspendidos</span><strong>'+e(a.suspendidos)+'</strong></div><div><span>Rol</span><strong>'+e(a.rol)+'</strong></div><div style="grid-column:1/-1"><span>Última copia GEO</span><p>'+e(a.copia||'Sin copia registrada')+'</p></div></div><section class="geo-admin-vacancies"><h3>Moderación de vacantes</h3></section>';const vacancies=box.querySelector('.geo-admin-vacancies');const filter=document.createElement('div');filter.className='geo-vacancy-filter';filter.innerHTML='<label>Estado de las ofertas<select aria-label="Estado de las ofertas"><option value="">Todas</option><option value="pendiente">Pendientes</option><option value="publicada">Publicadas</option><option value="rechazada">Rechazadas</option><option value="cerrada">Cerradas</option></select></label><p role="status"></p>';vacancies.append(filter);
 const applyFilter=()=>{const value=filter.querySelector('select').value;let count=0;for(const item of vacancies.querySelectorAll('article[data-job-state]')){item.hidden=!!value&&item.dataset.jobState!==value;if(!item.hidden)count++;}filter.querySelector('[role=status]').textContent=count?count+' ofertas':'No hay ofertas en este estado.';};
 filter.querySelector('select').onchange=applyFilter;
   for(const j of a.ofertas||[]){const item=document.createElement('article');item.className='g-box';item.dataset.jobState=j.estado;item.innerHTML=jobInfo(j)+'<p>'+e(j.estado)+'</p>';if(['general','moderador'].includes(a.rol)){for(const estado of (j.estado==='pendiente'?['publicada','rechazada']:['cerrada'])){const button=document.createElement('button');button.type='button';button.textContent={publicada:'Aprobar',rechazada:'Rechazar',cerrada:'Cerrar'}[estado];button.onclick=()=>{const motivo=estado==='rechazada'?prompt('Motivo del rechazo'):'';if(estado==='rechazada'&&!motivo?.trim())return;if(confirm('¿Confirmar '+estado+'?'))action('moderar',{id:j.id,estado,motivo},button)};item.append(button)}}vacancies.append(item)}
   applyFilter();
   if(['general','consulta','editor'].includes(a.rol)){
    const people=document.createElement('details');people.className='g-box';people.innerHTML='<summary>Gestión de integrantes</summary><form><label>Buscar por nombre, país o profesión<input name="q" maxlength="100"></label><label>Filtrar<select name="grupo"><option value="">Todos</option><option value="revisar">Formación por revisar</option><option value="duplicados">Correos duplicados</option><option value="foto">Sin foto</option><option value="cv">Con CV</option><option value="suspendidos">Suspendidos</option><option value="antiguos">Sin actualización reciente</option><option value="roles">Con rol GEO</option></select></label><button class="primary">Buscar</button></form><div></div>';box.append(people);
    const search=people.querySelector('form'),results=people.lastElementChild;let page=0,request=0;
    async function list(n){const seq=++request;results.textContent='Consultando…';try{const rows=await panelCall('personas',{...Object.fromEntries(new FormData(search)),pagina:n});if(id!==session||seq!==request)return;page=n;results.replaceChildren();if(!rows.length)results.textContent='Sin resultados.';
     for(const v of rows){const card=document.createElement('article');card.className='g-box';card.innerHTML='<h4>'+e(v.nombre)+'</h4><p>'+e([v.pais,v.estado,v.carrera].filter(Boolean).join(' · '))+'</p><p>'+e(v.grado)+' · '+(v.confirmado?'Formación confirmada':'Formación por revisar')+'</p><p>'+(v.suspendido?'Ficha suspendida':'Ficha activa')+'</p><button type="button">Ver ficha</button>';card.querySelector('button').onclick=()=>Geo.open(v.slug);
 if(['general','editor'].includes(a.rol)){
 const edit=document.createElement('details');edit.innerHTML='<summary>Corregir formación declarada</summary><form>'+Object.entries({carrera:'Carrera',grado:'Grado',titulo_obtenido:'Título obtenido',postgrado:'Postgrado',doctorado:'Doctorado'}).map(([k,label])=>'<label>'+label+'<input name="'+k+'" maxlength="180" value="'+e(v[k])+'"></label>').join('')+'<label>Motivo de la corrección<textarea name="motivo" required maxlength="500"></textarea></label><p>La corrección deja la formación pendiente de confirmación.</p><button class="primary">Guardar corrección</button></form>';card.append(edit);
 const form=edit.querySelector('form');form.onsubmit=ev=>{ev.preventDefault();if(confirm('¿Guardar la corrección de formación de este integrante?'))action('corregir',{...Object.fromEntries(new FormData(form)),slug:v.slug,version:v.version},form.querySelector('button'))};
 const control=document.createElement('details');control.innerHTML='<summary>Controles de visibilidad</summary><form><label>Campo<select name="campo">'+(a.rol==='general'?'<option value="suspendido">Suspender ficha</option>':'')+'<option value="sin_foto">Ocultar foto</option><option value="sin_cv">Ocultar CV</option></select></label><label>Acción<select name="valor"><option value="true">Activar restricción</option><option value="false">Retirar restricción</option></select></label><label>Motivo<textarea name="motivo" required maxlength="500"></textarea></label><button class="primary">Aplicar control</button></form>';card.append(control);const cf=control.querySelector('form');cf.onsubmit=ev=>{ev.preventDefault();if(!confirm('¿Aplicar este control a la ficha?'))return;action('control',{slug:v.slug,campo:cf.elements.campo.value,valor:cf.elements.valor.value==='true',motivo:cf.elements.motivo.value},cf.querySelector('button'))};
 }results.append(card)}
     for(const [label,offset] of [['Anterior',-1],['Siguiente',1]]){if(offset===-1&&page===0||offset===1&&rows.length<40)continue;const button=document.createElement('button');button.type='button';button.textContent=label;button.onclick=()=>list(page+offset);results.append(button)}
    }catch(err){results.textContent=err.message||'No se pudo consultar.'}}
    search.onsubmit=ev=>{ev.preventDefault();list(0)};
   }
   const history=document.createElement('details');history.innerHTML='<summary>Bitácora de cambios</summary>'+(a.cambios||[]).map(v=>'<p>'+e(v.fecha)+' · '+e(v.accion)+'</p>').join('');box.append(history);
   if(adminMode)window.GeoDesign?.admin(mount,box,{rpc,backup:a.copia,role:a.rol});
  }).catch(()=>{admin.querySelector('div').textContent='No se pudieron cargar los datos administrativos.'});
 }

 async function loginAdmin(){
 const id=++session;adminMode=true;auth=null;root.replaceChildren();
 try{
 const p=await panelCall('inicio');
 if(id!==session)return false;
 if(!['general','moderador','editor','consulta'].includes(p.rol))throw Error('Acceso no autorizado.');
 const h=document.createElement('h2');h.textContent='Administración · '+(p.nombre||'Administrador');root.append(h);
 const mount=document.createElement('section');mount.id='geo-panel-extra';root.append(mount);
 renderPanel(mount,p,id);return true;
 }catch(err){if(id===session){auth=null;adminMode=false;root.replaceChildren()}throw err}
 }
 return {login,loginAdmin,logout,contact,publicJobs,saveFav:favoritos=>call('favoritos',{favoritos})}
})();
