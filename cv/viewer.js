const $=id=>document.getElementById(id);
const token=new URLSearchParams(location.search).get("id")||"";
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const endpoint="https://lfdmbkzghnwvsapxypvt.supabase.co/functions/v1/drive-curriculum-api";
const lib="https://cdn.jsdelivr.net/npm/pdfjs-dist@5.4.624/";
const url=endpoint+"?cv="+encodeURIComponent(token);
const shareUrl=location.origin+location.pathname+"?id="+encodeURIComponent(token);
let pdf=null,raw=null,pageNo=1,zoom=1,task=null,renderId=0,personName="curriculum",resizeTimer;
function setText(id,value){$(id).textContent=value||"";}
function fail(message){$("unavailable").hidden=false;$("reader").hidden=true;$("profile").hidden=true;$("share").disabled=true;$("download").hidden=true;$("external").hidden=true;$("externalNote").hidden=true;setText("errorMessage",message);}
function safePhoto(raw){try{const u=new URL(raw);if(u.protocol!=="https:"||u.username||u.password||u.port)return null;if(u.hostname==="lh3.googleusercontent.com"&&/^\/d\/[A-Za-z0-9_-]+\/?$/.test(u.pathname))return u.href;if(u.hostname==="drive.google.com"){const id=u.pathname.match(/\/file\/d\/([A-Za-z0-9_-]+)/)?.[1]||u.searchParams.get("id");if(id&&/^[A-Za-z0-9_-]{10,200}$/.test(id))return "https://lh3.googleusercontent.com/d/"+id;}return null;}catch{return null;}}
async function getResponse(address){const r=await fetch(address,{cache:"no-store",credentials:"omit",referrerPolicy:"no-referrer",redirect:"error",signal:AbortSignal.timeout(25000)});if(!r.ok){const e=new Error("http");e.status=r.status;throw e;}return r;}
function showRenderFailure(){setText("renderStatus","");$("toolbar").hidden=true;$("fallback").hidden=false;$("native").href=url;$("canvas").hidden=true;}
function controls(){const total=pdf?.numPages||1;setText("page",pageNo+" / "+total);$("prev").disabled=pageNo<=1;$("next").disabled=pageNo>=total;$("minus").disabled=zoom<=.8;$("plus").disabled=zoom>=2.8;}
async function render(){
 if(!pdf)return;
 const id=++renderId;if(task){try{task.cancel();await task.promise;}catch{}task=null;}
 if(id!==renderId)return;
 controls();
 try{
  const page=await pdf.getPage(pageNo);if(id!==renderId)return;
  const one=page.getViewport({scale:1});
  const available=Math.max(160,$("stage").clientWidth-34);
  const scale=Math.min(available/one.width,1.65)*zoom;
  const viewport=page.getViewport({scale});
  const ratio=Math.min(window.devicePixelRatio||1,2,Math.sqrt(12000000/Math.max(1,viewport.width*viewport.height)));
  const canvas=$("canvas");canvas.width=Math.max(1,Math.floor(viewport.width*ratio));canvas.height=Math.max(1,Math.floor(viewport.height*ratio));canvas.style.width=Math.round(viewport.width)+"px";canvas.style.height=Math.round(viewport.height)+"px";canvas.hidden=false;
  const context=canvas.getContext("2d",{alpha:false});
  if(!context)throw Error("canvas");
  task=page.render({canvas,canvasContext:context,viewport,transform:ratio===1?null:[ratio,0,0,ratio,0,0],annotationMode:0});
  await task.promise;
  if(id===renderId){setText("renderStatus","");$("fallback").hidden=true;controls();}
 }catch(e){if(id===renderId&&e?.name!=="RenderingCancelledException")showRenderFailure();}
}
function changePage(n){if(!pdf||n<1||n>pdf.numPages)return;pageNo=n;$("stage").scrollTop=0;void render();}
function changeZoom(n){zoom=Math.min(2.8,Math.max(.8,n));void render();}
$("prev").onclick=()=>changePage(pageNo-1);$("next").onclick=()=>changePage(pageNo+1);
$("minus").onclick=()=>changeZoom(zoom-.25);$("plus").onclick=()=>changeZoom(zoom+.25);$("fit").onclick=()=>changeZoom(1);
$("full").onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await $("reader").requestFullscreen();}catch{setText("feedback","La pantalla completa no está disponible en este navegador.");}};
document.addEventListener("fullscreenchange",()=>{setText("full",document.fullscreenElement?"Salir de pantalla completa":"Pantalla completa");void render();});
window.addEventListener("resize",()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(()=>void render(),160);});
$("retry").onclick=()=>location.reload();
$("share").onclick=async()=>{try{if(navigator.share){await navigator.share({title:"Currículum profesional | La Movida de SST+",url:shareUrl});return;}if(navigator.clipboard){await navigator.clipboard.writeText(shareUrl);setText("feedback","Enlace copiado. Puedes compartirlo por WhatsApp o correo.");return;}window.prompt("Copia este enlace:",shareUrl);}catch(e){if(e?.name!=="AbortError")window.prompt("Copia este enlace:",shareUrl);}};
$("download").onclick=()=>{if(!raw)return;const blob=new Blob([raw],{type:"application/pdf"});const href=URL.createObjectURL(blob);const a=document.createElement("a");a.href=href;a.download="CV-"+personName+".pdf";document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(href),30000);};
async function init(){
 if(!uuid.test(token)){fail("El enlace no es válido.");return;}
 setText("feedback","Consultando el currículum…");
 try{
  const response=await getResponse(url+"&meta=1");
  const data=await response.json();
  if(!["pdf","link"].includes(data.source))throw Error("type");
  const name=String(data.name||"Profesional de SST").trim();
  setText("name",name);setText("profession",data.profession||"Profesional de SST");
  document.title=name+" · Currículum profesional | La Movida de SST+";
  personName=name.normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-zA-Z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,100)||"curriculum";
  setText("avatar",name.split(/\s+/).slice(0,2).map(s=>s[0]||"").join("").toUpperCase());
  const photo=safePhoto(data.photo);
  if(photo){const img=new Image();img.alt="";img.referrerPolicy="no-referrer";img.onload=()=>$("avatar").replaceChildren(img);img.src=photo;}
  if(data.updated_at){const date=new Date(data.updated_at);if(!Number.isNaN(+date))setText("updated","Actualizado el "+new Intl.DateTimeFormat("es",{dateStyle:"medium"}).format(date));}
  const slug=String(data.profile_slug||"");$("download").addEventListener("click",()=>window.MovidaVisibility?.event(slug,"descarga"),{once:true});
  $("profile").href=slug.length<=134&&/^[a-z0-9]+(-[a-z0-9]+)*(--[a-z0-9]+)?$/.test(slug)?"../?p="+encodeURIComponent(slug):"../?cvperfil="+encodeURIComponent(token);$("profile").hidden=false;$("share").disabled=false;setText("feedback","");
  if(data.source==="link"){$("external").addEventListener("click",()=>window.MovidaVisibility?.event(slug,"cv"),{once:true});$("external").href=url;$("external").hidden=false;$("externalNote").hidden=false;return;}
  $("reader").hidden=false;$("native").href=url;$("native").addEventListener("click",()=>window.MovidaVisibility?.event(slug,"cv"),{once:true});
  try{
   const result=await getResponse(url);
   const bytes=new Uint8Array(await result.arrayBuffer());
   if(bytes.byteLength>3145728||new TextDecoder().decode(bytes.slice(0,5))!=="%PDF-")throw Error("invalid_pdf");
   raw=bytes;window.MovidaVisibility?.event(slug,"cv");$("download").hidden=false;$("download").disabled=false;
  }catch(e){if(e.status===404){fail("El titular retiró o actualizó este currículum.");return;}showRenderFailure();return;}
  try{
   const pdfjs=await import(lib+"legacy/build/pdf.min.mjs");
   pdfjs.GlobalWorkerOptions.workerSrc=lib+"legacy/build/pdf.worker.min.mjs";
   pdf=await pdfjs.getDocument({data:raw.slice(),isEvalSupported:false,useWasm:false,disableFontFace:true,enableXfa:false,stopAtErrors:false,cMapUrl:lib+"cmaps/",cMapPacked:true,standardFontDataUrl:lib+"standard_fonts/"}).promise;
   $("toolbar").hidden=false;$("full").hidden=!document.fullscreenEnabled;await render();
  }catch(e){console.warn("Visor PDF: no se pudo inicializar el lector",e?.name||"Error");showRenderFailure();}
 }catch(e){fail(e.status===404?"El titular retiró o actualizó este currículum.":e.status===429?"Se alcanzó el límite temporal de consultas. Inténtalo en un minuto.":"No pudimos consultar el documento. Comprueba tu conexión y vuelve a intentarlo.");setText("feedback","");}
}
void init();
