/* Progressive enhancement: use the original DOM nodes and handlers, never duplicate IDs. */
(()=>{'use strict';
const $=id=>document.getElementById(id);
const icon=(name)=>{const i=document.createElement('i');i.className='fa-solid fa-'+name;i.setAttribute('aria-hidden','true');return i};
let counter=0;const controllers=new WeakMap();
function tabs(host,groups,{label='Secciones',initial,sidebar=false,profile=false,anchor=null}={}){
 if(!host)return;const existing=controllers.get(host);if(existing?.wrapper.parentElement===host)return existing;if(existing)controllers.delete(host);
 const valid=groups.filter(g=>g.nodes.some(Boolean));if(!valid.length)return;
 const wrapper=document.createElement('div');wrapper.className=sidebar?'geo-admin-layout':'geo-modules';
 const nav=document.createElement('div');nav.className='geo-module-nav';nav.setAttribute('role','tablist');nav.setAttribute('aria-label',label);
 const area=document.createElement('div');area.className='geo-module-area';wrapper.append(nav,area);
 if(anchor&&anchor.parentElement===host)host.insertBefore(wrapper,anchor);else host.append(wrapper);
 const id='geo-tabs-'+(++counter),items=[];
 for(const g of valid){
  const b=document.createElement('button');b.type='button';b.id=id+'-'+g.key+'-tab';b.setAttribute('role','tab');b.dataset.module=g.key;b.append(icon(g.icon||'circle'),document.createTextNode(g.title));
  const panel=document.createElement('section');panel.className=profile?'geo-profile-tabpanel':'geo-module-panel';panel.id=id+'-'+g.key;panel.setAttribute('role','tabpanel');panel.setAttribute('aria-labelledby',b.id);b.setAttribute('aria-controls',panel.id);panel.tabIndex=0;
  nav.append(b);area.append(panel);for(const node of g.nodes.filter(Boolean))panel.append(node);
  if(!panel.textContent.trim()&&!panel.querySelector('img,input,button,canvas')){const p=document.createElement('p');p.textContent='No hay información publicada en esta sección.';panel.append(p)}
  items.push({b,panel,key:g.key});
 }
 function select(key,focus=false){const selected=items.find(x=>x.key===key)||items[0];for(const x of items){const active=x===selected;x.b.setAttribute('aria-selected',String(active));x.b.tabIndex=active?0:-1;x.panel.hidden=!active}host.dataset.geoActive=selected.key;if(focus)selected.b.focus();return selected.panel;}
 for(const x of items)x.b.addEventListener('click',()=>select(x.key));
 nav.addEventListener('keydown',ev=>{const i=items.findIndex(x=>x.b===document.activeElement);if(i<0)return;let n=i;switch(ev.key){case'ArrowRight':case'ArrowDown':n=(i+1)%items.length;break;case'ArrowLeft':case'ArrowUp':n=(i+items.length-1)%items.length;break;case'Home':n=0;break;case'End':n=items.length-1;break;default:return;}ev.preventDefault();select(items[n].key,true)});
 const ctl={select,wrapper};controllers.set(host,ctl);select(initial||host.dataset.geoActive||items[0].key);return ctl;
}
let profileTabs;
function profile(){
 const host=document.querySelector('#profile-sheet-content .participant-profile'),detail=$('geo-detail');if(!host||!detail)return;
 const formation=host.querySelector('[data-geo-profile-section=formacion]'),services=host.querySelector('[data-geo-profile-section=servicios]'),cv=host.querySelector('[data-geo-profile-section=cv]'),contact=host.querySelector('.member-contact-panel'),activity=host.querySelector('.geo-activity'),share=$('public-profile-share');
 const wrap=(key)=>{const n=document.createElement('div');n.className='geo';n.dataset.geoProfileGroup=key;return n};
 const experience=wrap('experience'),skills=wrap('skills'),training=wrap('training');
 for(const node of [...detail.children]){
  if(node.tagName==='H3'){const name=node.textContent.trim();const target=/^(Trayectoria|Experiencia|Sectores|Idiomas)$/.test(name)?experience:/^Especialidades$/.test(name)?skills:/^Cursos aprobados/.test(name)?training:null;if(target){const next=node.nextElementSibling;target.append(node);if(next?.tagName==='P')target.append(next)}}
  else if(node.tagName==='SECTION'){const name=node.querySelector('h3')?.textContent||'';const target=/Formación/.test(name)?training:/Competencias|Especialidades/.test(name)?skills:experience;target.append(node)}
 }
 if(share&&detail.parentElement===host)host.insertBefore(share,detail);
 profileTabs=tabs(host,[
 {key:'info',title:'Información',icon:'user',nodes:[detail]},
 {key:'formacion',title:'Formación',icon:'graduation-cap',nodes:[formation,training]},
 {key:'experiencia',title:'Experiencia',icon:'briefcase',nodes:[experience]},
 {key:'servicios',title:'Servicios',icon:'list-check',nodes:[services,skills]},
 {key:'cv',title:'Currículum',icon:'file-lines',nodes:[cv]},
 {key:'contacto',title:'Contacto',icon:'comments',nodes:[contact]},
 {key:'actividad',title:'Actividad',icon:'chart-simple',nodes:activity&&!activity.hidden?[activity]:[]}
 ],{label:'Ficha profesional',profile:true,initial:'info',anchor:detail});
}
function showProfileTab(key){return profileTabs?.select(key)}
let memberTabs;
function member(){
 if(window.__geoMiMovidaEmbedAllowed)return;
 const host=$('view-portal-result')?.firstElementChild;if(!host||controllers.has(host))return;
 const account=$('geo-cuenta'),fit=$('credential-fit'),photo=$('photo-upload')?.closest('div.mt-8'),download=$('btn-download')?.parentElement;
 if(!account||!fit)return;
 const note=fit.nextElementSibling,fitHint=fit.previousElementSibling;
 memberTabs=tabs(host,[
 {key:'inicio',title:'Mi espacio',icon:'house-user',nodes:[account,$('own-profile-share')]},
 {key:'datos',title:'Mis datos',icon:'user-pen',nodes:[$('member-data-editor')]},
 {key:'foto',title:'Mi fotografía',icon:'camera',nodes:[photo]},
 {key:'cv',title:'Mi currículum',icon:'file-lines',nodes:[$('member-cv-editor')]},
 {key:'servicios',title:'Mis servicios',icon:'briefcase',nodes:[$('member-services-editor')]},
 {key:'credencial',title:'Mi credencial',icon:'id-card',nodes:[fitHint?.tagName==='P'?fitHint:null,fit,note,$('revisar-formacion'),download,$('portal-download-status')]},
 {key:'seguridad',title:'Acceso y clave',icon:'lock',nodes:[$('member-code-change')]}
 ],{label:'Mi perfil',initial:'inicio',anchor:account});
}
function account(root){
 const shell=root?.firstElementChild;if(!shell||controllers.has(shell))return;
 const ds=[...shell.children].filter(n=>n.tagName==='DETAILS');
 const pick=(prefix)=>ds.find(n=>n.querySelector('summary')?.textContent.trim().startsWith(prefix));
 const editor=pick('Trayectoria'),activity=pick('Interacciones'),requests=pick('Solicitudes'),report=pick('Publicar'),admin=pick('Administración'),jobs=pick('Vacantes');
 for(const d of [editor,activity,requests,report,admin,jobs])if(d)d.open=true;
 tabs(shell,[
 {key:'trayectoria',title:'Trayectoria y privacidad',icon:'user-pen',nodes:[editor]},
 {key:'empleo',title:'Empleo y postulaciones',icon:'briefcase',nodes:[$('geo-panel-extra'),jobs]},
 {key:'actividad',title:'Actividad',icon:'chart-simple',nodes:[activity]},
 {key:'solicitudes',title:'Solicitudes',icon:'envelope',nodes:[requests,report]},
 {key:'administracion',title:'Gestión anterior',icon:'gear',nodes:[admin]}
 ],{label:'Mi espacio profesional',initial:'trayectoria',anchor:editor});
}
function admin(mount,adminBox,options={}){
 if(!mount||!adminBox)return;const existing=controllers.get(mount);if(existing?.wrapper.parentElement===mount)return;if(existing)controllers.delete(mount);
 const main=mount.querySelector('#geo-admin-panel'),kids=[...adminBox.children];
 const kpis=adminBox.querySelector('.geo-admin-kpis'),jobs=adminBox.querySelector('.geo-admin-vacancies'),people=kids.find(n=>n.tagName==='DETAILS'&&n.textContent.includes('Gestión de integrantes')),history=kids.find(n=>n.tagName==='DETAILS'&&n.textContent.includes('Bitácora'));
 const own=mount.querySelector('#geo-create-job')?.closest('details'),others=[...mount.children].filter(n=>n.tagName==='DETAILS'&&n!==main&&n!==own);
 if(people)people.open=true;if(history)history.open=true;if(own)own.open=true;
 if(main)main.open=true;
 const makePanel=(title)=>{const p=document.createElement('section');p.className='g-box';const h=document.createElement('h3');h.textContent=title;p.append(h);return p};
 const backup=options.rpc?makePanel('Respaldo registrado'):null;if(backup){const p=document.createElement('p');p.textContent=options.backup?String(options.backup):'Sin copia registrada';backup.append(p);const note=document.createElement('p');note.textContent='Consulta de la última copia GEO. La restauración se realiza por separado en un entorno controlado.';backup.append(note)}
 const specialties=options.rpc?makePanel('Catálogo de servicios y especialidades'):null,stats=options.rpc?makePanel('Indicadores agregados'):null;
 const applications=own?.querySelector('#geo-my-apps'),appTitle=applications?.previousElementSibling;const applicationsGroup=applications?makePanel('Mis postulaciones'):null;if(applicationsGroup){if(appTitle?.tagName==='H3')appTitle.remove();applicationsGroup.append(applications);const note=document.createElement('p');note.textContent='Las candidaturas recibidas se consultan en las vacantes que gestionas.';applicationsGroup.append(note)}
 const ctl=tabs(mount,[
 {key:'resumen',title:'Resumen',icon:'chart-simple',nodes:[kpis]},
 {key:'vacantes',title:'Moderar vacantes',icon:'briefcase',nodes:[jobs]},
 {key:'publicar',title:'Publicar y gestionar',icon:'plus',nodes:[own]},
 {key:'postulaciones',title:'Postulaciones',icon:'clipboard-list',nodes:[applicationsGroup]},
 {key:'integrantes',title:'Integrantes',icon:'users',nodes:[people]},
 {key:'especialidades',title:'Especialidades',icon:'list-check',nodes:[specialties]},
 {key:'estadisticas',title:'Estadísticas',icon:'chart-column',nodes:[stats]},
 {key:'respaldos',title:'Respaldos',icon:'database',nodes:[backup]},
 {key:'bitacora',title:'Bitácora',icon:'clock-rotate-left',nodes:[history]},
 {key:'preferencias',title:'Mi trayectoria y preferencias',icon:'user-gear',nodes:others}
 ],{label:'Administración GEO',sidebar:true,initial:mount.dataset.geoActive||'resumen',anchor:main});
 if(ctl&&main){main.hidden=true;main.dataset.geoRetained='true'}
 function queryPanel(panel,buttonKey,request,render){if(!panel)return;const status=document.createElement('p');status.setAttribute('role','status');status.textContent='Abre el módulo para consultar.';panel.append(status);let loaded=false;const load=async()=>{if(loaded)return;loaded=true;status.textContent='Consultando…';try{const value=await request();if(!panel.isConnected)return;render(value,panel);status.textContent='';}catch{loaded=false;status.textContent='No se pudo consultar. Vuelve a seleccionar el módulo.'}};const tab=ctl?.wrapper.querySelector('[data-module='+buttonKey+']');tab?.addEventListener('click',load);if(tab?.getAttribute('aria-selected')==='true')load();}
 queryPanel(specialties,'especialidades',()=>options.rpc('geo_opciones'),(o,panel)=>{const list=document.createElement('ul');list.className='geo-admin-catalogue';const entries=o?.especialidades||[];for(const v of entries){const li=document.createElement('li');li.textContent=typeof v==='string'?v:String(v.nombre||'');list.append(li)}if(!entries.length){const li=document.createElement('li');li.textContent='No hay especialidades disponibles.';list.append(li)}panel.append(list)});
 queryPanel(stats,'estadisticas',()=>options.rpc('geo_informe'),(o,panel)=>{for(const [key,label,field,value] of [['territorios','Territorios','region','n'],['sectores','Sectores','sector','n'],['especialidades','Especialidades','nombre','n'],['altas','Altas mensuales','mes','altas']]){const h=document.createElement('h3');h.textContent=label;panel.append(h);const list=document.createElement('ul');list.className='geo-admin-catalogue';for(const row of (o?.[key]||[])){const li=document.createElement('li');li.textContent=[row.pais,row[field],row[value]].filter(v=>v!==null&&v!==undefined&&v!=='').join(' · ');list.append(li)}if(!list.children.length){const li=document.createElement('li');li.textContent='Sin datos suficientes.';list.append(li)}panel.append(list)}});
}
function init(){
 if(window.__geoMiMovidaEmbedAllowed)return;
 member();
 const login=$('member-access-form'),story=document.querySelector('.member-access-story');if(login&&story&&login.parentElement===story.parentElement&&window.matchMedia?.('(max-width: 760px)').matches){story.parentElement.insertBefore(login,story)}
 const dashboard=$('dashboard-view');if(dashboard){const duplicate=dashboard.querySelector('a[href*="registro.movidasst.com"]');if(duplicate)duplicate.hidden=true;const footer=[...dashboard.querySelectorAll('.glass-card')].find(n=>n.querySelector('a[href*="instagram.com"]'));if(footer)footer.hidden=true}
}
window.GeoDesign={tabs,profile,showProfileTab,member,account,admin,showMemberTab:key=>memberTabs?.select(key)};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
