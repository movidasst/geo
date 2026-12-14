/* Draft UI. Do not publish before the CV API passes integration tests. */
(() => {
  "use strict";
  const endpoint="https://lfdmbkzghnwvsapxypvt.supabase.co/functions/v1/drive-curriculum-api";
  const max=3*1024*1024;
  const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  function formHTML(){
    return '<div class="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 text-sm text-slate-700"><h3 class="font-bold text-base text-slate-800"><i class="fa-solid fa-file-pdf" aria-hidden="true"></i> Currículum profesional <small>(opcional)</small></h3><p>Comparte tu experiencia con quienes consultan el Directorio. Puedes retirar tu CV en cualquier momento.</p><label class="block">¿Cómo deseas incorporarlo?<select data-cv-mode class="block w-full rounded-xl border border-slate-300 bg-white p-3 mt-1"><option value="">Más adelante</option><option value="pdf">Subir PDF (hasta 3 MB)</option><option value="link">Compartir enlace de Drive o OneDrive</option></select></label><label data-cv-pdf hidden>Archivo PDF<input data-cv-file type="file" accept="application/pdf,.pdf" class="block w-full p-2 mt-1"></label><label data-cv-link hidden>Enlace al currículum<input data-cv-url type="url" maxlength="1500" placeholder="https://…" class="block w-full rounded-xl border border-slate-300 p-3 mt-1"><small>Comprueba que otras personas puedan abrir el documento.</small></label><div data-cv-consent hidden><p class="text-xs text-slate-600">Evita incluir cédula, dirección de residencia, firma o información sensible. Si autorizas la publicación, cualquier visitante podrá consultar y conservar una copia de tu CV.</p><label class="flex items-start gap-2 mt-2"><input type="checkbox" data-cv-publish><span>Autorizo expresamente mostrar mi currículum en el Directorio público.</span></label><p class="text-xs">Sin autorización, el documento queda privado.</p></div><p data-cv-status role="status" aria-live="polite"></p></div>';
  }
  function bind(root){
    const mode=root.querySelector("[data-cv-mode]"),pdf=root.querySelector("[data-cv-pdf]"),link=root.querySelector("[data-cv-link]"),consent=root.querySelector("[data-cv-consent]");
    const file=root.querySelector("[data-cv-file]"),url=root.querySelector("[data-cv-url]"),publish=root.querySelector("[data-cv-publish]");
    function sync(){pdf.hidden=mode.value!=="pdf";link.hidden=mode.value!=="link";consent.hidden=!mode.value;file.disabled=pdf.hidden;url.disabled=link.hidden;publish.disabled=consent.hidden;}
    mode.addEventListener("change",()=>{publish.checked=false;sync()});sync();
    const status=(msg,error=false)=>{const el=root.querySelector("[data-cv-status]");el.textContent=msg;el.classList.toggle("text-red-700",error);};
    async function payload(){
      if(!mode.value)return null;
      if(mode.value==="pdf"){
        const f=file.files[0];if(!f||f.size>max||!f.name.toLowerCase().endsWith(".pdf"))throw Error("Selecciona un archivo PDF de hasta 3 MB.");
        if(await f.slice(0,5).text()!=="%PDF-")throw Error("El archivo no es un PDF válido.");
        const pdf64=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result).split(",")[1]);reader.onerror=reject;reader.readAsDataURL(f);});
        return {source:"pdf",pdf:pdf64,publish:publish.checked};
      }
      const value=url.value.trim();let u;try{u=new URL(value);}catch{throw Error("Introduce un enlace HTTPS válido.");}
      if(u.protocol!=="https:"||u.username||u.password||!["drive.google.com","docs.google.com","onedrive.live.com","1drv.ms"].includes(u.hostname))throw Error("Utiliza un enlace de Google Drive o OneDrive.");
      return {source:"link",url:u.href,publish:publish.checked};
    }
    return {payload,status,mode,publish};
  }
  async function request(identity,action,extra={}){
    const r=await fetch(endpoint,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({...identity,action,...extra}),signal:AbortSignal.timeout(45000)});
    const result=await r.json().catch(()=>({}));
    if(!r.ok||result.state!=="ok")throw Error(result.error||"No se pudo confirmar el currículum. Inténtalo nuevamente.");
    return result;
  }
  function createEditor({mount,identity,onSaved}){
    if(!mount)return {load(){},reset(){}};
    let generation=0;
    function reset(){generation++;mount.replaceChildren();}
    async function load(){
      const g=++generation;mount.innerHTML='<p role="status">Consultando tu currículum…</p>';
      try{
        const credentials=identity(),state=await request(credentials,"read");
        if(g!==generation)return;
        mount.innerHTML='<details class="sst-services-panel"><summary class="font-bold cursor-pointer">Mi currículum profesional</summary><p class="mt-3 text-sm" data-current></p>'+formHTML()+'<div class="flex flex-wrap gap-2 mt-3"><button type="button" data-cv-save class="sst-services-save">Guardar nuevo CV</button><button type="button" data-cv-toggle class="border rounded-xl p-2"></button><button type="button" data-cv-delete class="border rounded-xl p-2 text-red-700">Retirar y eliminar CV</button></div><label class="block text-sm mt-3" data-cv-show-consent hidden><input type="checkbox" data-cv-show> Autorizo publicar nuevamente mi CV.</label></details>';
        const f=bind(mount),buttons=[...mount.querySelectorAll("button")],save=mount.querySelector("[data-cv-save]"),toggle=mount.querySelector("[data-cv-toggle]"),remove=mount.querySelector("[data-cv-delete]"),show=mount.querySelector("[data-cv-show]");
        mount.querySelector("[data-current]").textContent=state.source?(state.source==="pdf"?"PDF guardado":"Enlace guardado")+" · "+(state.published?"Publicado":"Privado"):"Aún no has incorporado un currículum.";
        toggle.hidden=!state.source;remove.hidden=!state.source;toggle.textContent=state.published?"Ocultar del Directorio":"Publicar CV";
        mount.querySelector("[data-cv-show-consent]").hidden=!state.source||state.published;
        async function perform(action,extra={}){
          buttons.forEach(b=>b.disabled=true);f.status("Guardando cambios…");
          try{await request(identity(),action,{version:Number(state.version),...extra});if(g!==generation)return;await load();try{await onSaved?.();}catch{}}
          catch(e){if(g===generation)f.status(e.message,true);}
          finally{if(g===generation)buttons.forEach(b=>b.disabled=false);}
        }
        save.onclick=async()=>{try{const p=await f.payload();if(!p)throw Error("Elige un PDF o un enlace.");await perform("save",p);}catch(e){f.status(e.message,true);}};
        toggle.onclick=()=>{if(!state.published&&!show.checked){f.status("Confirma la autorización de publicación.",true);return;}void perform(state.published?"hide":"show",{publish:!state.published});};
        remove.onclick=()=>{if(window.confirm("¿Retirar tu currículum del Directorio y solicitar su eliminación?"))void perform("delete");};
      }catch(e){if(g!==generation)return;mount.innerHTML='<p role="alert">No se pudo consultar el currículum.</p><button type="button" class="sst-services-save">Reintentar</button>';mount.querySelector("button").onclick=load;}
    }
    return {load,reset};
  }
  function profileHTML(item){
    const c=item?.curriculum;if(!c||!uuid.test(String(c.token||"")))return "";
    const url="https://directorio.movidasst.com/cv/?id="+encodeURIComponent(c.token);
    const label=c.source==="pdf"?"PDF":"Enlace externo";
    let date="";try{date=new Intl.DateTimeFormat("es",{month:"long",year:"numeric"}).format(new Date(c.updated_at));}catch{}
    return '<section class="sst-services-panel"><span class="sst-services-eyebrow">TRAYECTORIA PROFESIONAL</span><h3>Currículum profesional</h3><p class="sst-services-muted">'+esc(label)+(date?' · Actualizado en '+esc(date):'')+'</p><a href="'+esc(url)+'" target="_blank" rel="noopener noreferrer" class="sst-services-save inline-flex items-center gap-2"><i class="fa-solid fa-file-pdf" aria-hidden="true"></i> Visualizar currículum</a></section>';
  }
  async function register(root,identity){
    if(!root)return;const f=root._movidaCV;if(!f)return;const payload=await f.payload();if(!payload)return;
    const current=await request(identity,"read");await request(identity,"save",{version:Number(current.version),...payload});
  }
  function mountRegistration(root){if(!root)return;root.innerHTML=formHTML();root._movidaCV=bind(root);}
  window.MovidaCV=Object.freeze({createEditor,profileHTML,mountRegistration,register});
})();