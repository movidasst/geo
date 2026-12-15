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
const guestKey="movida_guest_reaction_v1";
const guestUuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function guest(create=false){
 try{let id=localStorage.getItem(guestKey);if(guestUuid.test(id||""))return id;if(!create)return null;
 id=crypto.randomUUID();localStorage.setItem(guestKey,id);return localStorage.getItem(guestKey)===id?id:null;}catch{return null;}
}
function mount(root,person,own=false){
 if(!root||!valid(person?.profile_slug))return;const slug=person.profile_slug;
 const section=document.createElement("section");section.className="rounded-2xl border border-teal-100 bg-white p-3 mb-4";
 const h=document.createElement("h3");h.className="text-sm font-bold text-movida-teal";h.textContent="Visibilidad profesional";section.append(h);
 const row=document.createElement("div");row.className="flex items-center flex-wrap gap-3 mt-2";section.append(row);
 const count=document.createElement("span");count.className="font-bold text-sm text-slate-700";count.setAttribute("aria-live","polite");count.textContent="Cargando Me gusta…";row.append(count);
 let liked=false,busy=false,ready=false;
 const btn=document.createElement("button");btn.type="button";btn.disabled=true;btn.className="inline-flex items-center gap-2 rounded-xl border border-teal-200 px-4 py-2 text-sm font-bold text-movida-teal min-h-[44px]";
 const status=document.createElement("p");status.className="mt-2 text-[11px] text-slate-600";status.setAttribute("role","status");
 function paint(){btn.textContent=liked?"♥ Me gusta":"♡ Me gusta";btn.setAttribute("aria-pressed",String(liked));btn.setAttribute("aria-label",liked?"Retirar Me gusta":"Dar Me gusta");btn.style.background=liked?"#fce8ed":"";btn.style.color=liked?"#b52d51":"";btn.style.borderColor=liked?"#f0a9bb":"";btn.disabled=busy||!ready;}
 function show(d){if(!d||typeof d.likes!=="number")throw Error("Perfil no disponible");if(typeof d.liked==="boolean")liked=d.liked;count.textContent=Number(d.likes).toLocaleString("es")+" Me gusta";}
 if(!own){row.append(btn);paint();}
 const a=document.createElement("a");a.className="inline-flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-bold text-movida-teal min-h-[44px]";a.href=own?"https://www.movidasst.com/mi-movida/#/visibilidad":"https://www.movidasst.com/mi-movida/?reaccion="+encodeURIComponent(slug)+"#/visibilidad";a.target="_blank";a.rel="noopener noreferrer";a.textContent=own?"Ver mis estadísticas":"Reconocer como integrante";row.append(a);
 const p=document.createElement("p");p.className="mt-2 text-[11px] text-slate-500";p.textContent=own?"Consulta el desglose de Me gusta, visitas, CV y compartidos.":"Puedes dar o retirar tu Me gusta sin registrarte. Se guarda un identificador aleatorio en tu navegador. No es una evaluación profesional ni genera XP.";section.append(p,status);root.append(section);
 async function refresh(){
 if(busy||!section.isConnected)return;
 busy=true;paint();
 try{const id=!own&&guest(false);const d=id?await rpc("profile_guest_reaction_v1",{p_slug:slug,p_browser:id,p_liked:null}):await rpc("profile_likes_v1",{p_slug:slug});show(d);ready=true;status.textContent="";}
 catch{count.textContent="Me gusta no disponibles";ready=false;status.textContent="No pudimos consultar las reacciones.";}
 finally{busy=false;paint();}
 }
 btn.addEventListener("click",async()=>{
 if(own||busy||!ready)return;
 const id=guest(true);if(!id){status.textContent="Habilita el almacenamiento del navegador para dar Me gusta.";return;}
 busy=true;paint();
 try{const d=await rpc("profile_guest_reaction_v1",{p_slug:slug,p_browser:id,p_liked:!liked});show(d);status.textContent=d.limited?"Se alcanzó el límite temporal de reacciones. Inténtalo otro día.":liked?"Gracias por tu reconocimiento.":"Me gusta retirado.";}
 catch{status.textContent="No pudimos guardar la reacción. Inténtalo de nuevo.";}
 finally{busy=false;paint();}
 });
 refresh();
 a.addEventListener("click",()=>{window.addEventListener("focus",()=>{if(section.isConnected)refresh();},{once:true});});
 if(!own)setTimeout(()=>{if(section.isConnected&&document.visibilityState==="visible"&&section.getClientRects().length)event(slug,"visit");},1200);
}
window.MovidaVisibility=Object.freeze({mount,event});
})();