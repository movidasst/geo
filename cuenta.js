const GeoAccount=(()=>{
 const {rpc,e,btn,download,printDoc}=Geo,root=document.getElementById('geo-cuenta');
 let session=0,auth,data,state;
 const fields={titular:'Titular profesional',bio:'Acerca de mí',especialidad:'Especialidades técnicas',sector:'Sectores industriales',idioma:'Idiomas',anos:'Años de experiencia',experiencia:'Trayectoria · cargo, organización, fechas y funciones'};
 const checks={acepta_contactos:'Recibir solicitudes privadas de otros integrantes',empleo:'Busco empleo',proyectos:'Disponible para proyectos',viajes:'Disponibilidad para viajar',cursos:'Publicar mis cursos aprobados en Moodle',sin_correo:'Ocultar correo en las fichas de GEO',sin_foto:'Ocultar fotografía en GEO',sin_actividad:'Ocultar actividad en GEO',pausa:'Pausar mi ficha en las búsquedas y enlaces de GEO',indexar:'Permitir que buscadores indexen mi ficha pública'};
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
 <p role="status"></p></section>`;
 root.querySelector('#geo-editor').onsubmit=ev=>{ev.preventDefault();const f=ev.target,v=Object.fromEntries(new FormData(f));for(const k in checks)v[k]=f.elements[k].checked;update('guardar',{...v,version:state.version})};
 root.querySelector('#g-post').onsubmit=ev=>{ev.preventDefault();update('enviar',Object.fromEntries(new FormData(ev.target)))}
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
 if(a==='cred')document.dispatchEvent(new Event('geo-print-credential'));
 if(a==='export')download('mis-datos.json',JSON.stringify({nombre:name(),correo:data.correo,grado:data.grado,carrera:data.carrera,perfil:state.datos,interacciones:state.estadisticas},null,2),'application/json');
 if(['publicado','archivado'].includes(a)&&confirm(a==='publicado'?'¿Publicar este aviso en el Directorio?':'¿Archivar esta solicitud?'))update('moderar',{id:b.parentElement.dataset.id,estado:a})
 };
 async function login(person,getAuth,redraw){
 const id=++session;state=null;auth=getAuth;data=person;root.inert=false;root.textContent='Cargando tu espacio…';
 rpc('geo_ficha',{p_slug:person.profile_slug}).then(r=>{if(r&&id===session){for(const k of ['puntos','nivel','nivel_icono','posicion_actividad','estudios_participados'])if(k in r)person[k]=r[k];redraw()}}).catch(()=>{});
 try{const res=await call('leer');if(id!==session)return;state=res;render();Geo.loginFav(res.datos.favoritos||[])}
 catch{if(id===session){root.innerHTML=btn('reload','Reintentar carga de mi espacio');root.firstChild.onclick=()=>login(person,getAuth,redraw)}}
 }
 function logout(){session++;root.replaceChildren();auth=data=state=null;Geo.loginFav(null)}
 async function contact(slug,status){
 if(!auth){status.textContent='Ingresa en Mi perfil y vuelve a esta ficha para solicitar contacto.';return}
 const detalle=prompt('Escribe tu solicitud (hasta 500 caracteres). El destinatario verá tu perfil y podrá contactarte por los medios que hayas publicado.');
 if(!detalle?.trim())return;
 if(detalle.length>500){status.textContent='Máximo 500 caracteres.';return}
 try{await call('contactar',{slug,detalle});status.textContent='Solicitud enviada al buzón del integrante.'}catch{status.textContent='No se pudo enviar. Revisa tu perfil y el límite diario de cinco solicitudes.'}
 }
 return {login,logout,contact,saveFav:favoritos=>call('favoritos',{favoritos})}
})();
