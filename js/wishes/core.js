(function(root){
'use strict';
const KEY='navidad4-wishes-v1';
const ORNAMENTS=Object.freeze(['Esfera roja','Estrella dorada','Moño rojo','Acebo','Campanita','Corona navideña','Vela','Esfera verde','Arbolito','Hilo rojo','Copo de nieve','Bastón de caramelo','Regalo verde','Media navideña','Estrella brillante','Esfera de acebo']);
const SLOTS=Object.freeze([[58.8,13],[58,17],[59.9,19],[56.7,23],[58,23],[60.5,22],[55.8,28],[57.6,29],[55.4,33],[58,33],[61,33],[63,34],[54.8,38],[58,38],[62,38],[53.8,43],[55.5,45],[62,43],[64.8,44],[53,48],[55.4,50],[60.8,49],[63.4,49],[66,48]].map(Object.freeze));
// Generous measured row bounds retain the candle base and hanging loops.
// Small overlaps are cleaned by the connected-silhouette mask.
function rect(index,width,height){const rows=[[0,326],[326,640],[628,923],[914,1246]],col=index%4,row=Math.floor(index/4),x=Math.round(col*width/4),y=Math.round(rows[row][0]/1246*height);return [x,y,Math.round((col+1)*width/4)-x,Math.round(rows[row][1]/1246*height)-y];}
function text(value){return typeof value==='string'?value.replace(/\r\n?/g,'\n').replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g,'').replace(/\n{4,}/g,'\n\n\n').trim().slice(0,800):'';}
function empty(){return {version:1,items:[]};}
function validate(raw){
 if(!raw||raw.version!==1||!Array.isArray(raw.items))return empty();const ids=new Set(),slots=new Set(),items=[];
 for(const item of raw.items){
  if(items.length>=SLOTS.length)break;
  if(!item||typeof item.id!=='string'||!/^wish-[a-z0-9-]{1,60}$/.test(item.id)||ids.has(item.id)||!Number.isInteger(item.slot)||item.slot<0||item.slot>=SLOTS.length||slots.has(item.slot)||!Number.isInteger(item.ornament)||!ORNAMENTS[item.ornament]||!text(item.message))continue;
  ids.add(item.id);slots.add(item.slot);items.push({id:item.id,slot:item.slot,ornament:item.ornament,message:text(item.message)});
 }
 return {version:1,items};
}
function save(raw,{id,ornament,message}){
 const state=validate(raw),existing=state.items.find(w=>w.id===id),content=text(message);
 if(!content)throw Error('Escribí tu deseo antes de colgarlo.');
 if(!Number.isInteger(ornament)||!ORNAMENTS[ornament])throw Error('Elegí una decoración.');
 if(typeof id!=='string'||!/^wish-[a-z0-9-]{1,60}$/.test(id))throw Error('Identificador inválido');
 const slot=existing?existing.slot:SLOTS.findIndex((_,i)=>!state.items.some(w=>w.slot===i));
 if(slot<0)throw Error('El árbol ya tiene 24 deseos. Podés editar alguno de los que colgaste.');
 const item={id,ornament,message:content,slot};state.items=existing?state.items.map(w=>w.id===id?item:w):[...state.items,item];return state;
}
function remove(raw,id){const state=validate(raw);return {...state,items:state.items.filter(w=>w.id!==id)};}
root.NavidadWishCore=Object.freeze({KEY,ORNAMENTS,SLOTS,rect,text,empty,validate,save,remove});
})(typeof window!=='undefined'?window:globalThis);
