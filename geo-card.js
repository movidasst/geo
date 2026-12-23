// Tarjeta compartida por iniciativa del titular de la ficha.
async function geoCard(slug,status){
 try{
 const person=await Geo.rpc('geo_ficha',{p_slug:slug});
 if(!person)throw Error();
 const url='https://directorio.movidasst.com/?p='+encodeURIComponent(slug);
 const name=toTitleCase([person.nombres,person.apellidos].filter(Boolean).join(' '));
 const canvas=document.createElement('canvas');canvas.width=1200;canvas.height=720;
 const ctx=canvas.getContext('2d');ctx.fillStyle='#f3faf9';ctx.fillRect(0,0,1200,720);
 ctx.fillStyle='#007B85';ctx.fillRect(0,0,18,720);
 const draw=(text,y,size,color='#00205b')=>{ctx.fillStyle=color;ctx.font='bold '+size+'px Arial';ctx.fillText(text,74,y,774)};
 const img=async src=>{const i=new Image();i.crossOrigin='anonymous';i.src=src;await i.decode();return i};
 try{const logo=await img('https://www.movidasst.com/logo-horizontal-movida-sst-plus.webp');ctx.drawImage(logo,74,44,310,310*logo.height/logo.width)}catch{draw('La Movida de SST+',102,40,'#007b85')}
 draw('DIRECTORIO PROFESIONAL',213,26,'#007b85');draw(name,296,55);
 draw(person.titulo_principal||person.extra?.titular||person.carrera||'Profesional de SST',365,34);
 draw([person.estado,person.pais_nombre].filter(Boolean).join(', '),418,29,'#376577');
 const qr=MovidaCredentialQR.makeImage(url);await qr.decode();ctx.drawImage(qr,888,150,260,260);
 draw('Consulta mi perfil y mis servicios',527,32,'#007b85');draw('directorio.movidasst.com',590,33);
 draw('De la Reacción a la Prevención   ·   www.movidasst.com',667,23,'#376577');
 const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
 Geo.download('Perfil-SST.png',blob,'image/png');status.textContent='Tarjeta lista para compartir con el enlace de tu perfil.'
 }catch{status.textContent='No se pudo generar la tarjeta. Comprueba que tu ficha esté publicada.'}
}