/* Small decoded-image caches. Only the active background is attached to the page. */
(function(root){
'use strict';
function create(limit=3){
 const cache=new Map();let current=null,version=0;
 function trim(){
  if(cache.size<=limit)return;
  for(const [src,item] of cache){if(cache.size<=limit)break;if(item.done&&item.image!==current&&!item.image.isConnected)cache.delete(src);}
 }
 function warm(src){
  if(!src)return Promise.resolve(null);
  let item=cache.get(src);
  if(item){cache.delete(src);cache.set(src,item);return item.ready;}
  const image=new Image();image.decoding='async';image.draggable=false;
  item={image,done:false,ready:null};cache.set(src,item);
  let resolveLoad;const loaded=new Promise(resolve=>{resolveLoad=resolve;});
  image.onload=()=>resolveLoad(image);image.onerror=()=>resolveLoad(image);image.src=src;
  const ready=typeof image.decode==='function'?image.decode().catch(()=>loaded):loaded;
  item.ready=Promise.resolve(ready).then(()=>{item.done=true;trim();return image;});
  return item.ready;
 }
 async function mount(src,alt){
  const request=++version,image=await warm(src);if(!image||request!==version)return false;
  image.id='sceneBg';image.alt=alt;const previous=document.querySelector('#sceneBg');
  current=image;if(previous!==image){if(previous)previous.replaceWith(image);}
  trim();return true;
 }
 return Object.freeze({warm,mount});
}
root.Navidad4Media=Object.freeze({create});
})(window);
