import {createDrive} from "./drive.ts";
// Uses the existing server-side Google OAuth integration.
const origins=new Set(["https://directorio.movidasst.com","https://registro.movidasst.com","https://movidasst.github.io"]);
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const fileId=/^[A-Za-z0-9_-]{10,200}$/;
const baseHeaders={"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff","X-Robots-Tag":"noindex, nofollow, noarchive","Referrer-Policy":"no-referrer"};
async function rpc(name:string,args:object) {
 const base=Deno.env.get("SUPABASE_URL"),key=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
 if(!base||!key)throw Error("configuration");
 const r=await fetch(base+"/rest/v1/rpc/"+name,{method:"POST",headers:{apikey:key,Authorization:"Bearer "+key,"Content-Type":"application/json"},body:JSON.stringify(args),signal:AbortSignal.timeout(10000)});
 if(!r.ok)throw Error("database");
 return r.json();
}
async function authorizeDrive(){
 // Same server-side authorization as drive-profile-photo-api; no credentials returned to clients.
 const client="517783961162-41hmah6jncbm718ad8nl9288rl3rk2t9.apps.googleusercontent.com";
 const secret=Deno.env.get("DRIVE_PHOTO_CLIENT_SECRET");
 const refresh=await rpc("drive_photo_refresh_v1",{});
 if(!secret||typeof refresh!=="string"||!refresh)throw Error("oauth_not_configured");
 const r=await fetch("https://oauth2.googleapis.com/token",{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},body:new URLSearchParams({client_id:client,client_secret:secret,refresh_token:refresh,grant_type:"refresh_token"}),signal:AbortSignal.timeout(10000)});
 if(!r.ok){const info=await r.json().catch(()=>({}));const allowed=["invalid_grant","invalid_client","unauthorized_client","invalid_scope","access_denied","temporarily_unavailable"];throw Error(allowed.includes(info.error)?"oauth_"+info.error:"oauth_failed");}
 const result=await r.json();
 if(typeof result.access_token!=="string")throw Error("oauth_failed");
 return {Authorization:"Bearer "+result.access_token};
}
const drive=createDrive(rpc,authorizeDrive);
function safeUrl(raw:unknown) {
 if(typeof raw!=="string"||raw.length>1500)return null;
 try{const u=new URL(raw.trim());if(u.protocol!=="https:"||u.username||u.password||u.port)return null;
 if(u.hostname==="drive.google.com"&&(/^\/file\/d\/[A-Za-z0-9_-]+\/(?:view|preview)\/?$/.test(u.pathname)||u.pathname==="/open"&&fileId.test(u.searchParams.get("id")||"")))return u.href;
 if(u.hostname==="docs.google.com"&&/^\/document\/d\/[A-Za-z0-9_-]+\/(?:edit|view|preview)\/?$/.test(u.pathname))return u.href;
 if(u.hostname==="1drv.ms"&&u.pathname!=="/")return u.href;
 if(u.hostname==="onedrive.live.com"&&u.pathname==="/")return u.searchParams.has("resid")?u.href:null;
 return null;}catch{return null;}
}
function validPdf(s:unknown) {
 if(typeof s!=="string"||s.length>4194304||!/^[A-Za-z0-9+/]+={0,2}$/.test(s))throw Error("pdf");
 const decoded=atob(s);
 if(decoded.length<16||decoded.length>3145728||!decoded.startsWith("%PDF-")||!decoded.slice(-2048).includes("%%EOF"))throw Error("pdf");
 return Uint8Array.from(decoded,c=>c.charCodeAt(0));
}
async function boundedJson(req:Request) {
 const limit=4500000;if(!req.body||Number(req.headers.get("content-length")||0)>limit)throw Error("size");
 const reader=req.body.getReader();let length=0;const chunks:Uint8Array[]=[];
 try{while(true){const {done,value}=await reader.read();if(done)break;length+=value.length;if(length>limit){await reader.cancel();throw Error("size");}chunks.push(value);}}
 finally{reader.releaseLock();}
 const all=new Uint8Array(length);let pos=0;for(const c of chunks){all.set(c,pos);pos+=c.length;}return JSON.parse(new TextDecoder().decode(all));
}
async function cleanup(id:unknown) {
 if(typeof id!=="string"||!fileId.test(id))return;
 try{await drive("trash",{id});await rpc("directory_cv_retired_done_v1",{p_drive_id:id});}catch{/* Keep the retired file record for administrator cleanup. */}
}
Deno.serve(async(req:Request)=>{
 const origin=req.headers.get("origin")||"",headers:Record<string,string>={...baseHeaders,Vary:"Origin"};
 if(origins.has(origin)){headers["Access-Control-Allow-Origin"]=origin;headers["Access-Control-Allow-Methods"]="GET, POST, OPTIONS";headers["Access-Control-Allow-Headers"]="content-type";}
 const reply=(data:unknown,status=200)=>Response.json(data,{status,headers});
 if(req.method==="GET"){
  const token=new URL(req.url).searchParams.get("cv")||"";
  if(!uuid.test(token))return reply({error:"Documento no disponible."},404);
  try{
   const item=await rpc("directory_cv_open_v1",{p_token:token});
   if(item?.limited)return reply({error:"Límite temporal de consultas. Inténtalo de nuevo en un minuto."},429);
   if(!item)return reply({error:"Documento no disponible."},404);
   if(new URL(req.url).searchParams.get("meta")==="1"){
    const data=await rpc("directory_cv_metadata_v1",{p_token:token});
    if(!data)return reply({error:"Documento no disponible."},404);
    return reply(data);
   }
   if(item.source==="link"){
    const url=safeUrl(item.external_url);if(!url)return reply({error:"Enlace no disponible."},404);
    return new Response(null,{status:303,headers:{...baseHeaders,Location:url}});
   }
   if(item.source!=="pdf"||!fileId.test(item.drive_id))return reply({error:"Documento no disponible."},404);
   const result=await drive("read",{id:item.drive_id});
   const bytes=validPdf(result.pdf);
   const again=await rpc("directory_cv_view_v1",{p_token:token});
   if(!again||again.drive_id!==item.drive_id)return reply({error:"Documento no disponible."},404);
   return new Response(bytes,{headers:{...baseHeaders,"Content-Type":"application/pdf","Content-Disposition":'inline; filename="curriculum.pdf"',"Content-Security-Policy":"sandbox; default-src 'none'; frame-ancestors 'none'"}});
  }catch{return reply({error:"Documento temporalmente no disponible."},503);}
 }
 // One-time setup, authorized by an expiring database-generated challenge.
 if(req.method==="POST"&&new URL(req.url).searchParams.get("setup")==="1"){
  try{
   const d=await boundedJson(req);
   if(typeof d?.nonce!=="string"||!uuid.test(d.nonce)||await rpc("directory_cv_setup_claim_v1",{p_nonce:d.nonce})!==true)return reply({error:"No autorizado."},403);
   const result=await drive("setup");return reply(result);
  }catch(e){const known=["oauth_not_configured","oauth_failed","oauth_invalid_grant","oauth_invalid_client","oauth_unauthorized_client","oauth_invalid_scope","oauth_access_denied","oauth_temporarily_unavailable","folder_not_private","ambiguous_folder","folder_conflict","test_mismatch","test_not_removed","file_not_private"];const message=e instanceof Error?e.message:"";return reply({error:known.includes(message)||/^drive_http_[0-9]{3}$/.test(message)?message:"setup_failed"},503);}
 }
 if(!origins.has(origin))return reply({error:"Origen no autorizado."},403);
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers});
 if(req.method!=="POST"||!req.headers.get("content-type")?.startsWith("application/json"))return reply({error:"Solicitud no válida."},400);
 let d:any;try{d=await boundedJson(req);}catch{return reply({error:"Solicitud no válida o demasiado grande."},400);}
 if(!d||typeof d!=="object")return reply({error:"Datos no válidos."},400);
 const country=String(d.country||"").trim().toUpperCase(),doc=String(d.document||"").trim().toUpperCase(),code=String(d.code||"").trim().toUpperCase(),action=String(d.action||"");
 if(!/^[A-Z]{2}$/.test(country)||!doc||doc.length>100||!/^[A-Z0-9]{5}$/.test(code)||!["read","save","hide","delete","show"].includes(action)||(action!=="read"&&(!Number.isSafeInteger(d.version)||d.version<0)))return reply({error:"Datos no válidos."},400);
 let url:string|null=null;
 if(action==="save"){
  if(typeof d.publish!=="boolean"||!["pdf","link"].includes(d.source))return reply({error:"Selecciona tipo y visibilidad."},400);
  if(d.source==="pdf"){try{validPdf(d.pdf);}catch{return reply({error:"Selecciona un PDF válido de hasta 3 MB."},400);}}
  else{url=safeUrl(d.url);if(!url)return reply({error:"Utiliza un enlace válido de Drive o OneDrive."},400);}
 }
 if(action==="show"&&d.publish!==true)return reply({error:"Se requiere autorización expresa."},400);
 let lease:any=null,uploaded:string|null=null;
 try{
  const claim=await rpc("directory_cv_claim_v1",{p_country:country,p_document:doc,p_code:code,p_action:action,p_version:action==="read"?null:d.version});
  if(claim.state==="denied")return reply({error:"No se pudo verificar tu acceso."},403);
  if(action==="read"&&claim.state==="ok")return reply(claim);
  if(claim.state!=="claimed")return reply({error:claim.state==="limited"?"Límite temporal de cambios.":"Actualiza tu perfil e inténtalo de nuevo."},claim.state==="limited"?429:409);
  lease={p_member:claim.member_id,p_lease:claim.lease};
  let source=claim.source,id=claim.drive_id,external=claim.external_url,published=action==="show";
  if(action==="save"){
   source=d.source;published=d.publish;id=null;external=null;
   if(source==="pdf"){const result=await drive("upload",{pdf:d.pdf});if(!fileId.test(result.id))throw Error("drive");uploaded=result.id;id=uploaded;}else external=url;
  }else if(action==="delete"){source=null;id=null;external=null;published=false;}
  else if(!source){await rpc("directory_cv_release_v1",lease);lease=null;return reply({error:"No tienes un CV guardado."},400);}
  const saved=await rpc("directory_cv_finish_v1",{...lease,p_code:code,p_source:source,p_drive_id:id,p_external_url:external,p_published:published});
  if(!saved||saved.state!=="ok"){if(uploaded)await cleanup(uploaded);await rpc("directory_cv_release_v1",lease);return reply({error:"No se confirmó el cambio. Recarga tu perfil."},409);}
  lease=null;uploaded=null;
  await cleanup(saved.retired);
  delete saved.retired;
  return reply(saved);
 }catch{
  // An ambiguous response can mean the database committed; do not trash that file blindly.
  if(lease)try{await rpc("directory_cv_release_v1",lease);}catch{}
  return reply({error:"No se confirmó el cambio. El registro y tu CV anterior se conservan. Inténtalo de nuevo."},503);
 }
});
