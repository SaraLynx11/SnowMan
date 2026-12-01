(function(root){
'use strict';
function create({readStore,writeStore,openDialog,closeDialog,closeGifts,blocked=()=>false}){
 const core=NavidadWishCore,$=s=>document.querySelector(s),holder=$('#wishLayer'),actions=$('#wishActions'),dialog=$('#wishDialog'),tiles=new Map();
 let state=load(),scene=0,editing=null,viewing=null,chosen=0,ready=null,atlas=null;
 function load(){try{return core.validate(JSON.parse(readStore(core.KEY)||'null'));}catch{return core.empty();}}
 function el(tag,cls,text){const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;}
 function status(text){$('#wishStatus').textContent=text;}
 function prepare(){
  if(ready)return ready;
  ready=(async()=>{
   let src='assets/images/wishes/ornaments-v2.png';
   if(root.location.protocol==='file:'){
    if(!root.NavidadWishAtlas)await new Promise((resolve,reject)=>{const script=el('script');script.src='js/wishes/media.js';script.onload=resolve;script.onerror=reject;document.head.append(script);});src=root.NavidadWishAtlas;
   }
   atlas=new Image();atlas.src=src;await atlas.decode();
  })().catch(()=>{status('No se pudieron cargar los adornos. Recargá la página con la carpeta completa.');});return ready;
 }
 function tile(index){
  if(tiles.has(index))return tiles.get(index);if(!atlas?.naturalWidth)return null;
  const [x,y,w,h]=core.rect(index,atlas.naturalWidth,atlas.naturalHeight);
  const c=el('canvas');c.width=w;c.height=h;const p=c.getContext('2d',{willReadFrequently:true});p.drawImage(atlas,x,y,w,h,0,0,w,h);
  const data=p.getImageData(0,0,w,h);NavidadCookiePixels.isolate(data.data,w,h);p.putImageData(data,0,0);tiles.set(index,c);return c;
 }
 function icon(index,cls=''){
  const c=el('canvas','wish-art '+cls);c.width=c.height=160;c.setAttribute('aria-hidden','true');
  prepare().then(()=>{try{const part=tile(index);if(part){const scale=Math.min(160/part.width,160/part.height),w=part.width*scale,h=part.height*scale;c.getContext('2d').drawImage(part,(160-w)/2,(160-h)/2,w,h);}}catch{status('No se pudo preparar un adorno. Volvé a abrir la carta.');}});return c;
 }
 function border(){const frame=$('#wishBorder');for(let i=0;i<10;i++){const art=icon([3,2,8,11,12,5,13,10,3,2][i],'wish-border-art');art.style.cssText=`--edge:${i%2?'100%':'0%'};--edge-y:${5+Math.floor(i/2)*21}%;--tilt:${i%2?12:-12}deg`;frame.append(art);}}
 let bordered=false;
 function open(){if(blocked())return;closeGifts();palette();if(!bordered){border();bordered=true;}openDialog('#wishDialog');}
 function select(index){chosen=index;for(const b of $('#wishPalette').children)b.setAttribute('aria-pressed',String(Number(b.dataset.ornament)===index));$('#wishSelected').replaceChildren(icon(index));}
 function compose(item=null){
  editing=item?.id||null;viewing=null;$('#wishCompose').hidden=false;$('#wishRead').hidden=true;$('#wishTitle').textContent=item?'Un deseo, con tus palabras':'Un deseo para esta Navidad';
  $('#wishText').value=item?.message||'';$('#wishTextCount').textContent=$('#wishText').value.length+' / 800';$('#wishSave').textContent=item?'Guardar mi deseo':'Colgar en el árbol';status('');select(item?.ornament||0);open();
 }
 function read(item){
  viewing=item.id;editing=null;$('#wishCompose').hidden=true;$('#wishRead').hidden=false;$('#wishTitle').textContent='Un deseo que guarda el árbol';$('#wishMessage').textContent=item.message;$('#wishReadArt').replaceChildren(icon(item.ornament));
  $('#wishRemove').dataset.confirm='';$('#wishRemove').textContent='Quitar del árbol';status('');open();
 }
 function renderScene(which){
  scene=which;holder.replaceChildren();actions.replaceChildren();holder.hidden=actions.hidden=which!==0;if(which!==0)return;
  for(const wish of state.items){const [x,y]=core.SLOTS[wish.slot],b=el('button','wish-ornament');b.type='button';b.dataset.wish=wish.id;b.style.cssText=`--wish-x:${x}%;--wish-y:${y}%;--sway-delay:${-wish.slot*.3}s`;b.setAttribute('aria-label','Leer deseo '+(wish.slot+1)+' · '+core.ORNAMENTS[wish.ornament]);b.append(icon(wish.ornament));b.onclick=()=>read(wish);holder.append(b);}
  const add=el('button','wish-tree-action');add.type='button';add.append(el('span','','Árbol de deseos'),el('small','',state.items.length?state.items.length+(state.items.length===1?' deseo':' deseos')+' · Colgar otro':'Colgá tu primer deseo'));add.setAttribute('aria-label','Colgar un deseo en el árbol');add.onclick=()=>{if(state.items.length>=core.SLOTS.length){read(state.items[0]);status('El árbol ya tiene 24 deseos. Podés editar o quitar alguno.');return;}compose();};actions.replaceChildren(add);
 }
 for(let i=0;i<core.ORNAMENTS.length;i++){const b=el('button','wish-choice');b.type='button';b.dataset.ornament=String(i);b.setAttribute('aria-label','Adorno '+core.ORNAMENTS[i]);b.append(el('span','wish-choice-placeholder'),el('span','',core.ORNAMENTS[i]));b.onclick=()=>select(i);$('#wishPalette').append(b);}
 let paletteReady=false;
 function palette(){if(paletteReady)return;paletteReady=true;for(const b of $('#wishPalette').children)b.replaceChild(icon(Number(b.dataset.ornament)),b.firstChild);}
 $('#wishForm').addEventListener('submit',e=>{
  e.preventDefault();try{
   const id=editing||'wish-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,7),next=core.save(load(),{id,ornament:chosen,message:$('#wishText').value});
   if(writeStore(core.KEY,JSON.stringify(next))===false){status('El navegador no pudo guardar tu deseo. Volvé a intentarlo.');return;}state=next;renderScene(scene);read(state.items.find(w=>w.id===id));status('Tu deseo quedó guardado en el árbol. Tocá su adorno para volver a leerlo.');
  }catch(error){status(error.message);}
 });
 $('#wishText').addEventListener('input',()=>$('#wishTextCount').textContent=$('#wishText').value.length+' / 800');
 $('#wishEdit').onclick=()=>{const item=state.items.find(w=>w.id===viewing);if(item)compose(item);};
 $('#wishAnother').onclick=()=>{if(state.items.length>=core.SLOTS.length){status('El árbol ya tiene 24 deseos. Podés editar alguno.');return;}compose();};
 $('#wishRemove').onclick=()=>{
  if($('#wishRemove').dataset.confirm!=='yes'){$('#wishRemove').dataset.confirm='yes';$('#wishRemove').textContent='Confirmar que lo quitás';return;}
  const next=core.remove(load(),viewing);if(writeStore(core.KEY,JSON.stringify(next))===false){status('No se pudo quitar el deseo.');return;}state=next;renderScene(scene);closeDialog(dialog);
 };
 dialog.addEventListener('close',()=>{editing=null;viewing=null;});
 addEventListener('storage',e=>{if(e.key===core.KEY){state=load();renderScene(scene);}});
 return Object.freeze({renderScene});
}
root.NavidadWishes=Object.freeze({create});
})(window);
