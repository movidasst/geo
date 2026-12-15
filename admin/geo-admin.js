'use strict';
const form=document.getElementById('admin-login'),status=document.getElementById('admin-status'),exit=document.getElementById('admin-logout'),root=document.getElementById('geo-cuenta');
form.addEventListener('submit',async ev=>{
 ev.preventDefault();
 const identity=form.elements.identidad.value.trim(),code=form.elements.clave.value.trim().toUpperCase(),button=form.querySelector('button[type=submit]');
 button.disabled=true;status.textContent='Verificando acceso…';
 try{
  if(await GeoAccount.loginAdmin(identity,code)){
   form.reset();form.hidden=true;exit.hidden=false;status.textContent='';root.focus();
  }
 }catch(err){status.textContent=err.message||'No se pudo iniciar sesión.';form.elements.clave.value='';form.elements.clave.focus();}
 finally{button.disabled=false;}
});
exit.onclick=()=>{GeoAccount.logout();form.hidden=false;exit.hidden=true;status.textContent='Sesión cerrada.';form.reset();form.elements.identidad.focus();};
window.addEventListener('pagehide',()=>{GeoAccount.logout();form.reset();});
