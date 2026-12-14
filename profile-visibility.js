/* Visibilidad profesional: datos agregados; no XP ni identidad pública de reacciones. */
(()=>{
"use strict";
const base="https://lfdmbkzghnwvsapxypvt.supabase.co",key="sb_publishable_bRnkA6PA8-v073nrw9zxiQ_8rVGiOn1";
const valid=s=>typeof s==="string"&&s.length<=134&&/^[a-z0-9]+(-[a-z0-9]+)*(--[a-z0-9]+)?$/.test(s);
let visitorMemory="";
function visitor(){
 const day=new Date().toISOString().slice(0,10);
 try{let v=JSON.parse(localStorage.getItem("movida_visibility_daily")||"null");if(v?.day===day&&/^[0-9a-f-]{36}$/.test(v.id))return v.id;v={day,id:crypto.randomUUID()};localStorage.setItem("movida_visibility_daily",JSON.stringify(v));return v.id;}catch{return visitorMemory||(visitorMemory=crypto.randomUUID());}
}
async function rpc(name,args){const r=await fetch(base+"/rest/v1/rpc/"+name,{method:"POST",headers:{apikey:key,authorization:"Bearer "+key,"content-type":"application/json"},body:JSON.stringify(args),credentials:"omit",cache:"no-store",referrerPolicy:"no-referrer",keepalive:true});if(!r.ok)throw Error("visibility unavailable");return r.json();}
function event(slug,kind){if(!valid(slug)||!["visit","cv","share"].includes(kind))return;try{void rpc("profile_visibility_event_v1",{p_slug:slug,p_kind:kind,p_visitor:visitor()}).catch(()=>{});}catch{}}
function mount(root,person,own=false){if(!root||!valid(person?.profile_slug))return;const slug=person.profile_slug;
 const section=document.createElement("section");section.className="rounded-2xl border border-teal-100 bg-white p-3 mb-4";
 const h=document.createElement("h3");h.className="text-sm font-bold text-movida-teal";h.textContent="Visibilidad profesional";section.append(h);
 const row=document.createElement("div");row.className="flex items-center flex-wrap gap-3 mt-2";section.append(row);
 const count=document.createElement("span");count.className="font-bold text-sm text-slate-700";count.textContent="Cargando Me gusta…";row.append(count);
 const a=document.createElement("a");a.className="inline-flex items-center gap-2 rounded-xl border border-teal-200 px-3 py-2 text-xs font-bold text-movida-teal min-h-[44px]";a.href=own?"https://www.movidasst.com/mi-movida/#/visibilidad":"https://www.movidasst.com/mi-movida/?reaccion="+encodeURIComponent(slug)+"#/visibilidad";a.target="_blank";a.rel="noopener noreferrer";a.textContent=own?"Ver mis estadísticas":"♡ Me gusta / retirar";row.append(a);
 const p=document.createElement("p");p.className="mt-2 text-[11px] text-slate-500";p.textContent=own?"Consulta visitas, aperturas de CV y acciones de compartir en Mi Movida.":"Accede con tu identidad de integrante para reaccionar. No es una evaluación profesional ni genera XP.";section.append(p);root.append(section);
 const refresh=()=>rpc("profile_likes_v1",{p_slug:slug}).then(d=>{if(section.isConnected)count.textContent=Number(d?.likes||0).toLocaleString("es")+" Me gusta";}).catch(()=>{if(section.isConnected)count.textContent="Me gusta no disponibles";});refresh();
 a.addEventListener("click",()=>{window.addEventListener("focus",()=>{if(section.isConnected)refresh();},{once:true});});
 if(!own)setTimeout(()=>{if(section.isConnected&&document.visibilityState==="visible"&&section.getClientRects().length)event(slug,"visit");},1200);
}
window.MovidaVisibility=Object.freeze({mount,event});
})();