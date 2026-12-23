/* La sugerencia orienta al integrante y nunca se envía sin su intervención. */
(() => {
'use strict';
const tipos=["TSU","Ingeniería","Licenciatura","Medicina","Derecho","Arquitectura","Psicología","Enfermería","Técnico medio","Bachiller","Otro título","Sin título profesional"];
const niveles=["Especialización","Maestría","Doctorado","Postdoctorado","Otro postgrado"];
const sin=tipos.at(-1), $=id=>document.getElementById(id);
function sugerir(grado,carrera){
 const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
 const g=norm(grado), c=norm(carrera);
 if(/estud|cursando|en curso|semestre|trimestre|aspiran|pendiente|en proceso|incomplet|sin culminar|no culmin|por terminar|pasante/.test(c))return '';
 const reglas=[/\b(t[. ]*s[. ]*u|tecnic[oa] superior)\b/,/\b(ingenieria|ingenier[oa]|ing)\b/,/\b(licenciatura|licenciad[oa]|lic|lcd[oa]|licd[oa])\b/,/\bmedic[oa]\b/,/\babogad[oa]\b/,/\barquitect[oa]\b/,/\bpsicolog[oa]\b/];
 const hits=reglas.map((r,i)=>r.test(g+' '+c)?tipos[i]:'').filter(Boolean);
 if(hits.length!==1||/bachiller|primaria/.test(g)||(g==='universitario'&&hits[0]==='TSU'))return '';
 return hits[0];
}
function iniciar(d={}){
 const root=$('formacion-v2'), geo=!!$('member-degree');
 const grado=$(geo?'member-degree':'grado'), carrera=$(geo?'member-career':'carrera_select'), otra=$(geo?'member-career-other':'carrera_otra');
 const pg=$(geo?'member-postgraduate':'postgrado'), doc=$(geo?'member-doctorate':'doctorado');
 const confirm=geo?$('academic-confirmed'):document.querySelector('[name="academico_confirmado"]');
 const form=confirm.form, area=geo?$('academic-area_desempeno'):form.querySelector('[name="area_desempeno"]');
 if(!root||!form)return;
 root.innerHTML='<style>#formacion-v2{min-width:0;color:#00205b;font-size:14px;line-height:1.45;grid-column:1/-1}#formacion-v2 fieldset{min-width:0;border:1px solid #bddbdc;border-radius:16px;padding:14px;margin:10px 0;background:#f6fbfb}#formacion-v2 legend{color:#006973;font-weight:800}#formacion-v2 label{display:block;margin:8px 0;font-weight:600}#formacion-v2 :is(input:not([type=checkbox]),select){box-sizing:border-box;display:block;width:100%;min-height:44px;border:1px solid #94b5bd;border-radius:10px;padding:9px;background:white;color:#00205b;font-size:16px}#formacion-v2 input[type=checkbox]{width:18px;height:18px;vertical-align:middle;margin-right:8px}#formacion-v2 button,#revisar-formacion{background:#006d76;color:white;padding:10px 14px;margin:4px 6px 4px 0;border-radius:12px;font-weight:bold;min-height:44px}#formacion-v2 button[data-remove]{background:#fff;color:#963229;border:1px solid #963229}#formacion-v2 [hidden]{display:none!important}#formacion-v2 p{margin:6px 0;color:#405668}#formacion-v2 :focus-visible{outline:3px solid #007b85;outline-offset:2px}</style><p role="status" id="sugerencia"></p><div id="titulos-lista"></div><button type="button" id="agregar-titulo">+ Agregar otro título</button><fieldset id="postgrados-lista"><legend>Postgrados culminados</legend>Marca todos los que correspondan. Se incluyen también los niveles declarados arriba.</fieldset><p>El primer título aparecerá en tu credencial. Los títulos y postgrados se muestran en tu perfil público. La institución y el año quedan en tu cuenta.</p>';
 const lista=$('titulos-lista'), add=$('agregar-titulo'), checks=$('postgrados-lista');
 let dirty=!geo, loading=true;
 confirm.checked=false;confirm.required=!geo;
 function cambiar(){if(loading)return;dirty=true;confirm.checked=false;confirm.required=true}
 function ajustar(){if(!geo)requestAnimationFrame(()=>{if(typeof updateHeight==='function'&&typeof currentStep==='number')updateHeight(currentStep)})}
 function ordenar(){
  const rows=[...lista.children];
  rows.forEach((r,i)=>{
   r.querySelector('legend').textContent=i?'Título adicional '+i:'Título principal de tu credencial';
   r.querySelector('[data-main]').hidden=!i;r.querySelector('[data-remove]').hidden=rows.length===1;
   const sel=r.querySelector('select'), none=sel.value===sin;
   sel.lastElementChild.disabled=rows.length>1;
   r.querySelector('section').hidden=none;
   for(const inp of r.querySelectorAll('input'))inp.disabled=none;
  });
  add.hidden=rows.length>=10||rows[0].querySelector('select').value===sin;ajustar();
 }
 function fila(t={}){
  const r=document.createElement('fieldset');
  r.innerHTML='<legend></legend><label>Tipo de título<select required><option value="">Selecciona una opción</option></select></label><section><label>Denominación exacta del título<input required minlength="2" maxlength="160" placeholder="Ej. Ingeniera en Higiene y Seguridad Laboral"></label><label>Institución (opcional)<input maxlength="160"></label><label>Año de egreso (opcional)<input inputmode="numeric" maxlength="4" pattern="[0-9]{4}" placeholder="AAAA"></label></section><button type="button" data-main>Usar en mi credencial</button><button type="button" data-remove>Quitar título</button>';
  const sel=r.querySelector('select'),[nombre,inst,anio]=r.querySelectorAll('input');
  for(const v of tipos)sel.add(new Option(v,v));
  sel.value=t.tipo||'';nombre.value=t.nombre||'';inst.value=t.institucion||'';anio.value=t.anio||'';
  sel.onchange=ordenar;
  nombre.oninput=()=>nombre.setCustomValidity(nombre.value.trim().length<2?'Escribe el título completo.':'');
  anio.oninput=()=>anio.setCustomValidity(anio.value&&(+anio.value<1900||+anio.value>new Date().getFullYear())?'Revisa el año de egreso.':'');
  r.querySelector('[data-main]').onclick=()=>{lista.prepend(r);cambiar();ordenar();sel.focus()};
  r.querySelector('[data-remove]').onclick=()=>{r.remove();cambiar();ordenar();add.focus()};
  lista.append(r);ordenar();return sel;
 }
 const datos=d.formacion_v2;
 for(const t of datos?.titulos||[{nombre:d.titulo_obtenido}])fila(t);
 add.onclick=()=>{cambiar();fila().focus()};
 for(const v of niveles){
  const l=document.createElement('label'), c=document.createElement('input');c.type='checkbox';c.value=v;c.checked=!!datos?.postgrados.includes(v);l.append(c,v);checks.append(l)
 }
 function sugerencia(){
  const s=sugerir(grado.value,carrera.value==='Otra'?otra.value:carrera.value);
  $('sugerencia').textContent=datos&&d.academico_confirmado?'Tu declaración está guardada. Confirma nuevamente si cambias tu formación.':s?'Posible tipo de título según tu registro · '+s+'. Selecciónalo solo si ya lo obtuviste.':'Revisa tus estudios culminados. Si aún estudias, indica tus estudios en curso por separado.';
  ajustar()
 }
 const tracked=[grado,carrera,otra,pg,doc,area,form.querySelector('[name="estudios_en_curso"]'),form.querySelector('[name="formacion_complementaria"]')].filter(Boolean);
 for(const el of tracked)el.oninput=()=>{cambiar();sugerencia()};
 // Un único valor por nivel aunque el usuario lo seleccione en ambos controles.
 function sync(){
  for(const c of checks.querySelectorAll('input')){
   const fromOld=c.value===pg.value||(c.value==='Maestría'&&['Master','Magíster'].includes(pg.value))||
    (c.value==='Doctorado'&&/^doctorado$/i.test(doc?.value.trim()))||(c.value==='Postdoctorado'&&/^post ?doctorado$/i.test(doc?.value.trim()));
   if(fromOld)c.checked=true;else if(c.disabled)c.checked=false;
   c.disabled=fromOld;
  }
 }
 for(const el of [pg,doc].filter(Boolean))el.oninput=()=>{cambiar();sync()};
 sync();
 root.oninput=cambiar;
 root.onchange=cambiar;confirm.onchange=()=>{dirty=true;confirm.required=true};
 if(area){
  area.setAttribute('list','areas-sst');
  const dl=document.createElement('datalist');dl.id='areas-sst';for(const v of ['Seguridad y Salud en el Trabajo','Higiene Ocupacional','Ergonomía','Medicina Ocupacional','Seguridad de Procesos','Psicosociología','Formación y capacitación','Gestión de SST'])dl.append(new Option(v,v));root.append(dl)
 }
 if(geo){
  const btn=$('revisar-formacion');btn.hidden=!!datos&&d.academico_confirmado===true;
  btn.onclick=()=>{window.GeoDesign?.showMemberTab('datos');root.scrollIntoView({block:'center'});lista.querySelector('select').focus({preventScroll:true})};
 }
 loading=false;sugerencia();
 function leer(){
  if(!dirty)return {};
  if(!confirm.checked){confirm.required=true;confirm.reportValidity();return null}
  for(const el of [...lista.querySelectorAll('select,input'),confirm])if(!el.reportValidity())return null;
  const titulos=[...lista.children].map(r=>{
   const tipo=r.querySelector('select').value,[nombre,institucion,anio]=[...r.querySelectorAll('input')].map(x=>x.disabled?'':x.value.trim());
   return {tipo,nombre,institucion,anio}
  });
  const post=new Set([...checks.querySelectorAll(':checked')].map(c=>c.value));
  if(['Master','Magíster','Maestría'].includes(pg.value))post.add('Maestría');
  if(pg.value==='Especialización')post.add(pg.value);
  if(/^(post ?doctorado|doctorado)$/i.test(doc?.value.trim()))post.add(/^post/i.test(doc.value.trim())?'Postdoctorado':'Doctorado');
  return {formacion_v2:{titulos,postgrados:[...post]},titulo_obtenido:titulos[0].nombre||null,academico_confirmado:true};
 }
 window.Formacion.leer=leer;
}
window.Formacion={iniciar,sugerir,tipos,niveles};
})();
