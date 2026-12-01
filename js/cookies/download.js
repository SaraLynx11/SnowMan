(function(root){
'use strict';
function create({document:doc=root.document,url=root.URL,Blob:BlobType=root.Blob,decode=root.atob.bind(root),later=root.setTimeout.bind(root),status=()=>{}}={}){
 let previous=null,timer=0,link=null;
 function clear(){if(previous){url.revokeObjectURL(previous);previous=null;}if(timer){root.clearTimeout(timer);timer=0;}if(link){link.remove();link=null;}}
 // Export synchronously in the real click event. Awaiting image decoding or
 // toBlob here loses the user gesture on browsers that require it to download.
 function save(canvas){
  try{
   clear();
   const data=canvas.toDataURL('image/png');if(!data.startsWith('data:image/png;base64,'))throw Error('PNG inválido');
   const raw=decode(data.slice(data.indexOf(',')+1)),bytes=new Uint8Array(raw.length);for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
   previous=url.createObjectURL(new BlobType([bytes],{type:'image/png'}));
   link=doc.createElement('a');link.href=previous;link.download='mi-galletita-navidad.png';link.hidden=true;doc.body.append(link);
   link.click();status('');
   timer=later(clear,120000);return true;
  }catch(error){status(error?.name==='SecurityError'?'No se pudo preparar la imagen. Recargá la página para cargar los recursos nuevos del taller.':'No se pudo generar el PNG. Volvé a intentarlo.');return false;}
 }
 return Object.freeze({save,clear});
}
root.NavidadCookieDownload=Object.freeze({create});
})(typeof window!=='undefined'?window:globalThis);
