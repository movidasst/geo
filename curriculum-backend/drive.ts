// Google Drive API adapter. Runs only in the Edge Function, never in a browser.
type Rpc=(name:string,args:object)=>Promise<any>;
const folderName="Currículums profesionales · La Movida de SST+";
const marker="movida_cv_v1";
const idPattern=/^[A-Za-z0-9_-]{10,200}$/;
const metadataFields="id,mimeType,parents,trashed,ownedByMe,permissions(type,role),appProperties,capabilities(canAddChildren)";
const driveBase="https://www.googleapis.com/drive/v3/files";
const privateOwned=(m:any)=>m?.ownedByMe===true&&!m.trashed&&Array.isArray(m.permissions)&&m.permissions.length===1&&m.permissions[0].type==="user"&&m.permissions[0].role==="owner";
export function createDrive(rpc:Rpc,authorize:()=>Promise<Record<string,string>>) {
 async function json(url:string,auth:Record<string,string>,init:RequestInit={}) {
  const r=await fetch(url,{...init,headers:{...auth,...init.headers},signal:AbortSignal.timeout(20000)});
  if(!r.ok)throw Error("drive_http_"+r.status);
  return r.json();
 }
 async function metadata(id:string,auth:Record<string,string>) {
  if(!idPattern.test(id))throw Error("invalid_id");
  return json(driveBase+"/"+encodeURIComponent(id)+"?fields="+encodeURIComponent(metadataFields),auth);
 }
 async function verifyFolder(id:string,auth:Record<string,string>){
  const m=await metadata(id,auth);
  if(!privateOwned(m)||m.mimeType!=="application/vnd.google-apps.folder"||!m.capabilities?.canAddChildren||m.appProperties?.movida!==marker)throw Error("folder_not_private");
  return id;
 }
 async function folder(auth:Record<string,string>){
  const id=await rpc("directory_cv_folder_v1",{});
  if(typeof id!=="string"||!idPattern.test(id))throw Error("folder_not_configured");
  return verifyFolder(id,auth);
 }
 async function provision(auth:Record<string,string>){
  const current=await rpc("directory_cv_folder_v1",{});
  if(typeof current==="string"&&idPattern.test(current))return verifyFolder(current,auth);
  const q="trashed = false and mimeType = 'application/vnd.google-apps.folder' and 'me' in owners and appProperties has { key='movida' and value='"+marker+"' }";
  const found=await json(driveBase+"?"+new URLSearchParams({q,spaces:"drive",fields:"nextPageToken,files(id)",pageSize:"100"}),auth);
  if(found.nextPageToken||found.files?.length>1)throw Error("ambiguous_folder");
  let id=found.files?.[0]?.id;
  if(!id){
   const created=await json(driveBase+"?fields=id",auth,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({name:folderName,mimeType:"application/vnd.google-apps.folder",appProperties:{movida:marker}})});
   id=created.id;
  }
  await verifyFolder(id,auth);
  const saved=await rpc("directory_cv_set_folder_v1",{p_id:id});
  if(saved!==id)throw Error("folder_conflict");
  return id;
 }
 async function verifyFile(id:string,auth:Record<string,string>,folderId:string){
  const m=await metadata(id,auth);
  if(!privateOwned(m)||m.mimeType!=="application/pdf"||!m.parents?.includes(folderId)||m.appProperties?.movida!==marker)throw Error("file_not_private");
 }
 async function upload(pdf:string,auth:Record<string,string>,folderId:string){
  const bytes=Uint8Array.from(atob(pdf),c=>c.charCodeAt(0));
  if(bytes.length>3145728||bytes.length<16)throw Error("invalid_pdf");
  const boundary="cv_"+crypto.randomUUID();
  const m={name:"CV-"+crypto.randomUUID()+".pdf",mimeType:"application/pdf",parents:[folderId],appProperties:{movida:marker}};
  const body=new Blob(["--"+boundary+"\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n"+JSON.stringify(m)+"\r\n--"+boundary+"\r\nContent-Type: application/pdf\r\n\r\n",bytes,"\r\n--"+boundary+"--\r\n"]);
  const created=await json("https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id",auth,{method:"POST",headers:{"Content-Type":"multipart/related; boundary="+boundary},body});
  await verifyFile(created.id,auth,folderId);
  return created.id as string;
 }
 async function read(id:string,auth:Record<string,string>,folderId:string){
  await verifyFile(id,auth,folderId);
  const r=await fetch(driveBase+"/"+encodeURIComponent(id)+"?alt=media",{headers:auth,signal:AbortSignal.timeout(20000)});
  if(!r.ok||!r.body)throw Error("drive_read");
  const reader=r.body.getReader();let size=0;const chunks:Uint8Array[]=[];
  try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>3145728){await reader.cancel();throw Error("size");}chunks.push(value);}}finally{reader.releaseLock();}
  let binary="";for(const chunk of chunks)for(let p=0;p<chunk.length;p+=8192)binary+=String.fromCharCode(...chunk.slice(p,p+8192));
  return btoa(binary);
 }
 async function trash(id:string,auth:Record<string,string>,folderId:string){
  await verifyFile(id,auth,folderId);
  await json(driveBase+"/"+encodeURIComponent(id)+"?fields=trashed",auth,{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({trashed:true})});
 }
 return async function drive(action:string,args:any={}){
  const auth=await authorize();
  if(action==="setup"){
   const id=await provision(auth);
   const stream="BT /F1 18 Tf 50 740 Td (Prueba tecnica - sin datos personales) Tj ET\n";
   const objects=["<< /Type /Catalog /Pages 2 0 R >>","<< /Type /Pages /Kids [3 0 R] /Count 1 >>","<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>","<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>","<< /Length "+stream.length+" >>\nstream\n"+stream+"endstream"];
   let pdf="%PDF-1.4\n";const offsets=[0];
   for(let i=0;i<objects.length;i++){offsets.push(pdf.length);pdf+=(i+1)+" 0 obj\n"+objects[i]+"\nendobj\n";}
   const xref=pdf.length;
   pdf+="xref\n0 "+offsets.length+"\n0000000000 65535 f \n"+offsets.slice(1).map(n=>String(n).padStart(10,"0")+" 00000 n \n").join("")+"trailer\n<< /Size "+offsets.length+" /Root 1 0 R >>\nstartxref\n"+xref+"\n%%EOF\n";
   const payload=btoa(pdf);
   let testId:string|undefined;
   try{testId=await upload(payload,auth,id);const retrieved=await read(testId,auth,id);if(retrieved!==payload)throw Error("test_mismatch");await trash(testId,auth,id);const state=await metadata(testId,auth);if(!state.trashed)throw Error("test_not_removed");return {ok:true,folder_id:id,private:true,upload:true,read:true,trash:true};}
   finally{if(testId)try{const state=await metadata(testId,auth);if(!state.trashed)await trash(testId,auth,id);}catch{/* private test document only */}}
  }
  const id=await folder(auth);
  if(action==="upload")return {ok:true,id:await upload(args.pdf,auth,id)};
  if(action==="read")return {ok:true,pdf:await read(args.id,auth,id)};
  if(action==="trash"){await trash(args.id,auth,id);return {ok:true};}
  throw Error("unknown_drive_action");
 };
}
