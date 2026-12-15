// Sin caché de perfiles, credenciales, CV, consultas ni imágenes.
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url);
 if(e.request.mode==='navigate'&&u.origin===self.location.origin&&u.pathname==='/'){
 e.respondWith(fetch(e.request).catch(()=>new Response('<!doctype html><html lang="es"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Directorio SST</title><body style="margin:12vh auto;max-width:500px;padding:18px;color:#15455a;font:18px system-ui"><h1>Directorio de SST</h1><p>Necesitas conexión para consultar perfiles y datos actualizados.</p><a href="/">Reintentar</a></body></html>',{headers:{'content-type':'text/html;charset=utf-8','cache-control':'no-store'}})))
 }
});