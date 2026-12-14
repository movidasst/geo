/* QR de membresía: matriz local, PNG con zona de silencio de cuatro módulos. */
(() => {
  "use strict";
  const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  const slugPattern=/^[a-z0-9]+(-[a-z0-9]+)*(--[a-z0-9]+)?$/;
  const origin="https://directorio.movidasst.com/";
  function urlFor(data){
    const slug=String(data?.profile_slug||"").trim();
    if(slug.length<=134&&slugPattern.test(slug))return origin+"?p="+encodeURIComponent(slug);
    const id=String(data?.public_id||"").trim();
    if(uuid.test(id))return origin+"?id="+encodeURIComponent(id);
    return "";
  }
  function matrix(text){
    if(!text||typeof window.qrcode!=="function")throw Error("No se pudo iniciar el generador QR local.");
    const qr=window.qrcode(0,"M");
    qr.addData(text,"Byte");qr.make();
    return Array.from({length:qr.getModuleCount()},(_,r)=>Array.from({length:qr.getModuleCount()},(_,c)=>qr.isDark(r,c)));
  }
  function makeImage(url){
    const cells=matrix(url),n=cells.length,quiet=4,scale=8;
    const canvas=document.createElement("canvas");
    canvas.width=canvas.height=(n+2*quiet)*scale;
    const ctx=canvas.getContext("2d");
    if(!ctx)throw Error("El navegador no permite generar la imagen QR.");
    ctx.fillStyle="#ffffff";ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.fillStyle="#00205b";
    for(let r=0;r<n;r++)for(let c=0;c<n;c++)if(cells[r][c])ctx.fillRect((c+quiet)*scale,(r+quiet)*scale,scale,scale);
    const image=document.createElement("img");
    image.alt="QR de acceso al perfil profesional";
    image.style.cssText="display:block;width:100%;height:100%;object-fit:contain;image-rendering:pixelated";
    image.dataset.credentialQr="local";
    image.src=canvas.toDataURL("image/png");return image;
  }
  window.MovidaCredentialQR=Object.freeze({urlFor,matrix,makeImage});
})();