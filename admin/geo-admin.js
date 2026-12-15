'use strict';
const form=document.getElementById('admin-login'),status=document.getElementById('admin-status'),exit=document.getElementById('admin-logout'),root=document.getElementById('geo-cuenta');
form.addEventListener('submit',async ev=>{
 ev.preventDefault();
 const button=form.querySelector('button[type=submit]');
 button.disabled=true;status.textContent='Verificando acceso…';
 try{
  const {error}=await client.auth.signInWithPassword({email:form.elements.identidad.value.trim(),password:form.elements.clave.value});
  if(error)throw Error('Correo o contraseña incorrectos.');
  if(await GeoAccount.loginAdmin()){form.reset();form.hidden=true;exit.hidden=false;status.textContent='';root.focus();}
 }catch(err){await client.auth.signOut({scope:'local'});GeoAccount.logout();status.textContent=err.message||'No se pudo iniciar sesión.';form.elements.clave.value='';form.elements.clave.focus();}
 finally{button.disabled=false;}
});
exit.onclick=async()=>{exit.disabled=true;try{await client.auth.signOut({scope:'local'});}finally{GeoAccount.logout();form.hidden=false;exit.hidden=true;exit.disabled=false;status.textContent='Sesión cerrada.';form.reset();form.elements.identidad.focus();}};
window.addEventListener('pagehide',()=>{GeoAccount.logout();form.reset();});
