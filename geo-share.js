/* Compartir fichas públicas. Nunca utiliza la cédula, el código ni el identificador de credencial. */
(() => {
"use strict";
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function mount(root,person){
 if(!root)return;root.replaceChildren();
 const id=String(person?.profile_share_id||"");
 if(!uuid.test(id))return;
 const name=String(person._nombre_completo||[person.nombres,person.apellidos].filter(Boolean).join(" ")||"Profesional de SST").trim();
 const profession=String(person._profesion_clean||person.carrera||"Profesional de SST").trim();
 const slug=String(person?.profile_slug||"");
 const validSlug=slug.length<=134&&/^[a-z0-9]+(-[a-z0-9]+)*(--[a-z0-9]+)?$/.test(slug);
 const url=validSlug?"https://directorio.movidasst.com/?p="+encodeURIComponent(slug):"https://directorio.movidasst.com/?profesional="+encodeURIComponent(id);
 const card=document.createElement("section");card.className="rounded-2xl border border-teal-100 bg-teal-50/70 p-3 mb-4";
 const label=document.createElement("h3");label.className="font-bold text-sm text-movida-teal";label.textContent="Compartir perfil profesional";card.append(label);
 const hint=document.createElement("p");hint.className="text-xs mt-1 mb-2 text-slate-600";hint.textContent="Tu dirección profesional permanente en el Directorio. Compártela con colegas y empresas.";card.append(hint);
 const row=document.createElement("div");row.className="flex flex-wrap gap-2";card.append(row);
 function button(label,icon,primary=false){const b=document.createElement("button");b.type="button";b.className="inline-flex items-center justify-center gap-2 rounded-xl px-3 py-2 min-h-[44px] text-xs font-bold "+(primary?"bg-movida-teal text-white":"bg-white border border-teal-200 text-movida-teal");const i=document.createElement("i");i.className="fa-solid "+icon;i.setAttribute("aria-hidden","true");b.append(i,document.createTextNode(label));row.append(b);return b;}
 const share=button("Compartir","fa-share-nodes",true),copy=button("Copiar enlace","fa-link");
 const wa=document.createElement("a");wa.className="inline-flex items-center justify-center gap-2 rounded-xl px-3 py-2 min-h-[44px] text-xs font-bold bg-white border border-teal-200 text-movida-teal";wa.target="_blank";wa.rel="noopener noreferrer";const icon=document.createElement("i");icon.className="fa-brands fa-whatsapp";icon.setAttribute("aria-hidden","true");wa.append(icon,document.createTextNode("WhatsApp"));const message=name+" · "+profession+"\nPerfil profesional en La Movida de SST+";wa.href="https://wa.me/?text="+encodeURIComponent(message+"\n"+url);row.append(wa);
 const status=document.createElement("p");status.className="text-xs mt-2";status.setAttribute("role","status");card.append(status);
 const input=document.createElement("input");input.type="url";input.readOnly=true;input.value=url;input.hidden=false;input.className="w-full mt-2 rounded-lg border border-teal-200 p-2 text-xs";input.setAttribute("aria-label","Enlace público del perfil");card.append(input);
 async function copyLink(){try{await navigator.clipboard.writeText(url);status.textContent="Enlace copiado.";Geo.event('copiar',[slug]);window.MovidaVisibility?.event(slug,'share');}catch{input.hidden=false;input.focus();input.select();status.textContent="Copia el enlace seleccionado.";}}
 copy.onclick=copyLink;
 share.onclick=async()=>{try{if(navigator.share){await navigator.share({title:name+" | La Movida de SST+",text:message,url});Geo.event('compartir',[slug]);window.MovidaVisibility?.event(slug,'share');}else await copyLink();}catch(e){if(e?.name!=="AbortError")await copyLink();}};
 wa.addEventListener('click',()=>{Geo.event('compartir',[slug]);window.MovidaVisibility?.event(slug,'share')});root.append(card);window.MovidaVisibility?.mount(root,person,root.id==='own-profile-share');
}
window.MovidaProfileShare=Object.freeze({mount});
})();