/* Public client only. Bot credentials and fixed Discord IDs belong to the API. */
(function(root){
'use strict';
const CONFIG=Object.freeze({"endpoint": "https://navidad2026-tau.vercel.app/api/reclamar", "timeoutMs": 12000});
function create({section,form,input,submit,status,help,fetcher=root.fetch?.bind(root),onConfirmed=()=>{}}={}){
 if(!section||!form||!input||!submit||!status)throw new TypeError('Falta el formulario de Discord');
 const endpoint=CONFIG.endpoint,validEndpoint=(()=>{if(!endpoint)return false;try{const u=new URL(endpoint);return u.protocol==='https:'&&!u.username&&!u.password&&!u.search&&!u.hash;}catch{return false;}})();
 let active=false,pending=false,controller=null,request=0,confirmed='';
 function message(text,kind=''){status.textContent=text;status.dataset.state=kind;}
 function resetView(){
  input.disabled=!validEndpoint||pending;submit.disabled=!validEndpoint||pending;
  submit.textContent=pending?'Asignando el rol…':'Asignar mi rol';
  form.hidden=!!confirmed;if(help)help.hidden=!!confirmed;
  if(confirmed)message(confirmed,'success');
  else if(!validEndpoint)message('El canje automático de Discord todavía no está disponible. Tu regalo queda guardado.','unavailable');
  else if(!pending)message('');
 }
 function cancel(){request++;controller?.abort();controller=null;pending=false;}
 function setPrize(isSpecial){
  active=!!isSpecial;section.hidden=!active;
  if(!active){cancel();return;}
  resetView();
 }
 function onInput(){input.setCustomValidity('');}
 async function onSubmit(event){
  event.preventDefault();if(!active||pending||confirmed)return;
  if(!validEndpoint||typeof fetcher!=='function'){resetView();return;}
  const userId=input.value.trim();
  if(!/^\d{17,20}$/.test(userId)){input.setCustomValidity('Pegá tu ID numérico de Discord, de 17 a 20 dígitos.');input.reportValidity();return;}
  input.setCustomValidity('');pending=true;controller=new AbortController();const current=++request,aborter=controller;
  resetView();message('Enviando tu solicitud a Discord…','pending');
  const timeout=setTimeout(()=>aborter.abort(),CONFIG.timeoutMs);
  try{
   const response=await fetcher(endpoint,{method:'POST',mode:'cors',credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer',headers:{'Content-Type':'application/json'},body:JSON.stringify({userId}),signal:aborter.signal});
   if(current!==request||!active)return;
   let data;try{data=await response.json();}catch{data=null;}
   if(current!==request||!active)return;
   if(response.ok&&data&&data.ok===true){
    confirmed=data.yaLoTenia===true?'Ya tenés el rol navideño en el servidor.':'¡Listo! El rol navideño ya fue asignado en Discord.';
    input.value='';pending=false;resetView();try{onConfirmed({alreadyAssigned:data.yaLoTenia===true});}catch{}return;
   }
   if(!data||typeof data!=='object'||typeof data.ok!=='boolean'){pending=false;resetView();message('El servicio de Discord todavía no está disponible. Tu premio queda guardado.','error');return;}
   const messages={400:'Revisá tu ID numérico e intentá otra vez.',403:'El rol todavía no está disponible para reclamar.',404:'Revisá tu ID y que ya seas parte del servidor de Discord.',429:'Hay muchas solicitudes. Esperá un momento y volvé a intentar.',503:'El canje automático todavía no está disponible. Tu regalo queda guardado.'};
   pending=false;resetView();message(messages[response.status]||'No se pudo confirmar la entrega del rol. Podés volver a intentarlo.','error');
  }catch{
   if(current!==request||!active)return;
   pending=false;resetView();message(aborter.signal.aborted?'La conexión tardó demasiado. Podés volver a intentarlo.':'No se pudo conectar con Discord. Revisá tu conexión y volvé a intentar.','error');
  }finally{clearTimeout(timeout);if(current===request){controller=null;pending=false;}}
 }
 form.addEventListener('submit',onSubmit);input.addEventListener('input',onInput);
 resetView();section.hidden=true;
 return Object.freeze({setPrize,cancel,destroy(){active=false;cancel();form.removeEventListener('submit',onSubmit);input.removeEventListener('input',onInput);input.value='';}});
}
root.NavidadDiscord=Object.freeze({create});
})(window);
