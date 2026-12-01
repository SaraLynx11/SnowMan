(function(root){
'use strict';
function create({readStore,writeStore,blocked=()=>false,motion=()=>true,onOpen=()=>{},onClose=()=>{},getVolume=()=>35,setVolume=()=>{}}){
 const core=NavidadCookieCore,$=s=>document.querySelector(s),panel=$('#cookieWorkshop'),canvas=$('#cookieCanvas'),ctx=canvas.getContext('2d');
 const images={},cutouts=new Map(),undo=[],redo=[];let state=load(),selected=null,mode='move',color=core.COLORS[0],drag=null,frame=0,timer=0,loaded=false;
 function load(){try{return core.validate(JSON.parse(readStore(core.KEY)||'null'));}catch{return core.empty();}}
 function el(tag,cls,text){const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;}
 function status(text){$('#cookieStatus').textContent=text;}
 function persist(){clearTimeout(timer);timer=0;const ok=writeStore(core.KEY,JSON.stringify(state))!==false;if(!ok)status('No se pudo guardar en este navegador. Descargá tu galletita para conservarla.');return ok;}
 function scheduleSave(){clearTimeout(timer);timer=setTimeout(persist,200);}
 function snapshot(){undo.push(JSON.stringify(state.draft));if(undo.length>40)undo.shift();redo.length=0;}
 function change(fn){snapshot();fn();state.draft=core.design(state.draft);refresh();scheduleSave();}
 async function sources(){
  const urls={...core.SOURCES,atlas:'assets/images/arcade/christmas-atlas.png'};
  if(root.location.protocol!=='file:')return urls;
  if(!root.NavidadCookieLocalMedia)await new Promise((resolve,reject)=>{const script=document.createElement('script');script.src='js/cookies/media-local.js';script.onload=resolve;script.onerror=()=>reject(Error('Faltan los recursos locales'));document.head.append(script);});
  if(!root.NavidadCookieLocalMedia)throw Error('Faltan los recursos locales');return root.NavidadCookieLocalMedia;
 }
 const exporter=NavidadCookieDownload.create({status});
 const ready=sources().then(urls=>Promise.all(Object.entries(urls).map(async([key,src])=>{const image=new Image();image.decoding='async';image.src=src;images[key]=image;await image.decode();}))).then(()=>{loaded=true;refresh();}).catch(()=>status('No se pudieron cargar las imágenes. Recargá el taller y comprobá que copiaste la carpeta completa.'));
 // Pixel isolation always uses origin-clean images, including direct file opens.
 function part(definition){
  const key=definition.image+':'+definition.rect.join(',');if(cutouts.has(key))return cutouts.get(key);
  const image=images[definition.image];if(!image?.naturalWidth)return null;
  const [sx,sy,w,h]=definition.rect,output=document.createElement('canvas');output.width=w;output.height=h;const p=output.getContext('2d',{willReadFrequently:true});p.drawImage(image,sx,sy,w,h,0,0,w,h);
  try{const pixels=p.getImageData(0,0,w,h);NavidadCookiePixels.isolate(pixels.data,w,h);p.putImageData(pixels,0,0);}
  catch{status('No se pudo preparar un recorte. Recargá el taller para cargar los recursos nuevos.');return null;}
  cutouts.set(key,output);return output;
 }
 function imagePart(context,definition,x,y,w,h,angle=0){
  context.save();context.translate(x,y);context.rotate(angle*Math.PI/180);
  if(definition.sprite){const image=images.atlas,index=NavidadGameArt.names.indexOf(definition.sprite);if(image?.naturalWidth&&index>=0){const cw=image.naturalWidth/4,ch=image.naturalHeight/2;context.imageSmoothingEnabled=false;context.drawImage(image,index%4*cw,Math.floor(index/4)*ch,cw,ch,-w/2,-h/2,w,h);}}
  else{const image=part(definition);if(image)context.drawImage(image,-w/2,-h/2,w,h);}
  context.restore();
 }
 function dimensions(def,size){const ratio=def.rect?def.rect[2]/def.rect[3]:1;return [size,size/ratio];}
 function fit(def,size){const ratio=def.rect[2]/def.rect[3];return ratio>1?[size,size/ratio]:[size*ratio,size];}
 function drawDesign(context,d,selection=null){
  context.clearRect(0,0,1000,1000);context.imageSmoothingEnabled=true;context.imageSmoothingQuality='high';
  const base=core.BASES.find(b=>b.id===d.base),[bw,bh]=fit(base,690);context.save();context.shadowColor='#50250d30';context.shadowBlur=15;context.shadowOffsetY=12;imagePart(context,base,475,425,bw,bh);context.restore();
  context.lineCap='round';context.lineJoin='round';
  for(const stroke of d.strokes){
   context.save();context.beginPath();context.strokeStyle=stroke.color;context.lineWidth=stroke.width;context.shadowColor=stroke.color;context.shadowBlur=3;context.shadowOffsetY=1.5;
   stroke.points.forEach(([x,y],i)=>i?context.lineTo(x,y):context.moveTo(x,y));if(stroke.points.length===1)context.lineTo(stroke.points[0][0]+.1,stroke.points[0][1]);context.stroke();
   context.beginPath();context.lineWidth=Math.max(1,stroke.width*.24);context.strokeStyle='#ffffffa8';context.shadowBlur=0;context.shadowOffsetY=0;
   stroke.points.forEach(([x,y],i)=>i?context.lineTo(x-stroke.width*.12,y-stroke.width*.14):context.moveTo(x-stroke.width*.12,y-stroke.width*.14));if(stroke.points.length===1)context.lineTo(stroke.points[0][0]-stroke.width*.12+.1,stroke.points[0][1]-stroke.width*.14);context.stroke();context.restore();
  }
  for(const item of d.objects){const def=core.ORNAMENTS.find(a=>a.id===item.kind);imagePart(context,def,item.x,item.y,...dimensions(def,item.size),item.angle);}
  if(d.friend){const def=core.FRIENDS.find(f=>f.id===d.friend.id);imagePart(context,def,d.friend.x,d.friend.y,...dimensions(def,d.friend.size),d.friend.angle);}
  if(d.sign){
   const def={image:'sign',rect:[55,90,950,1240]},[w,h]=dimensions(def,d.signSize);imagePart(context,def,d.signX,d.signY,w,h,d.signAngle);
   context.save();context.translate(d.signX,d.signY);context.rotate((d.signAngle-9)*Math.PI/180);context.translate(0,-h*.21);
   context.fillStyle='#fff5df';context.textAlign='center';context.textBaseline='middle';context.shadowColor='#5a2819';context.shadowBlur=2;
   const font=Math.max(13,d.signSize*.076);context.font='600 '+font+'px Georgia';const max=w*.77,words=d.message.split(' '),lines=[];let line='';
   for(const word of words){const test=line?line+' '+word:word;if(context.measureText(test).width>max&&line){lines.push(line);line=word;}else line=test;}if(line)lines.push(line);
   lines.slice(0,3).forEach((text,i)=>context.fillText(text,0,(i-(Math.min(3,lines.length)-1)/2)*font*1.18,max));context.restore();
  }
  if(selection){const o=core.target(d,selection);if(o){let def=selection==='sign'?{rect:[0,0,950,1240]}:selection==='friend'?core.FRIENDS.find(f=>f.id===o.id):core.ORNAMENTS.find(a=>a.id===o.kind),[w,h]=dimensions(def,o.size);context.save();context.translate(o.x,o.y);context.rotate(o.angle*Math.PI/180);context.strokeStyle='#b66737';context.lineWidth=2;context.setLineDash([8,7]);context.strokeRect(-w/2-8,-h/2-8,w+16,h+16);context.restore();}}
 }
 function requestDraw(){if(frame||panel.hidden)return;frame=requestAnimationFrame(()=>{frame=0;const size=Math.max(1,Math.round(canvas.clientWidth*Math.min(2,devicePixelRatio||1)));if(canvas.width!==size||canvas.height!==size){canvas.width=size;canvas.height=size;}ctx.setTransform(size/1000,0,0,size/1000,0,0);drawDesign(ctx,state.draft,selected);});}
 function preview(def,size=68){const c=el('canvas');c.width=c.height=size*2;c.setAttribute('aria-hidden','true');c.className='cookie-choice-art';ready.then(()=>{const p=c.getContext('2d');p.scale(2,2);const [w,h]=def.rect?fit(def,size-8):[size-8,size-8];imagePart(p,def,size/2,size/2,w,h);});return c;}
 function choices(){
  for(const base of core.BASES){const b=el('button','cookie-choice');b.type='button';b.dataset.base=base.id;b.setAttribute('aria-label','Galletita '+base.name);b.append(preview(base),el('span','',base.name));b.onclick=()=>change(()=>state.draft.base=base.id);$('#cookieBases').append(b);}
  for(const a of core.ORNAMENTS){const b=el('button','cookie-choice');b.type='button';b.setAttribute('aria-label','Agregar '+a.name);b.append(preview(a,54),el('span','',a.name));b.onclick=()=>{if(state.draft.objects.length>=30){status('Esta galletita ya tiene 30 adornos. Podés quitar alguno.');return;}change(()=>{const n=Math.max(0,...state.draft.objects.map(o=>Number(o.id.slice(1))))+1;selected='d'+n;state.draft.objects.push({id:selected,kind:a.id,x:415+(n%3)*45,y:365+(n%4)*35,size:a.id==='candy'?75:105,angle:0});mode='move';});};$('#cookieOrnaments').append(b);}
  const none=el('button','cookie-choice cookie-friend-none','Sin muñeco');none.type='button';none.dataset.friend='';none.onclick=()=>change(()=>{state.draft.friend=null;if(selected==='friend')selected=null;});$('#cookieFriends').append(none);
  for(const friend of core.FRIENDS){const b=el('button','cookie-choice');b.type='button';b.dataset.friend=friend.id;b.setAttribute('aria-label','Elegir '+friend.name);b.append(preview(friend),el('span','',friend.name));b.onclick=()=>change(()=>{state.draft.friend={id:friend.id,x:190,y:740,size:220,angle:0,...(state.draft.friend||{}),id:friend.id};selected='friend';mode='move';});$('#cookieFriends').append(b);}
  for(const value of core.COLORS){const b=el('button','cookie-icing-color');b.type='button';b.style.setProperty('--icing-color',value);b.setAttribute('aria-label','Glasé '+({'#fff4de':'blanco','#d84945':'rojo','#3a805c':'verde','#e7b34d':'dorado','#38a9ff':'azul','#ff65b6':'rosa','#a97aff':'violeta'}[value]));b.dataset.color=value;b.onclick=()=>{color=value;mode='icing';refresh();};$('#cookieColors').append(b);}
 }
 function refresh(){
  if(!loaded)return;const d=state.draft;
  for(const b of $('#cookieBases').children)b.setAttribute('aria-pressed',String(b.dataset.base===d.base));
  for(const b of $('#cookieFriends').children)b.setAttribute('aria-pressed',String((b.dataset.friend||null)===(d.friend?.id||null)));
  for(const b of $('#cookieColors').children)b.setAttribute('aria-pressed',String(mode==='icing'&&b.dataset.color===color));
  $('#cookieMove').setAttribute('aria-pressed',String(mode==='move'));canvas.dataset.tool=mode;
  $('#cookieSign').checked=d.sign;if(document.activeElement!==$('#cookieMessage'))$('#cookieMessage').value=d.message;
  $('#cookieMessageCount').textContent=$('#cookieMessage').value.length+' / 60';
  $('#cookieUndo').disabled=!undo.length;$('#cookieRedo').disabled=!redo.length;$('#cookieSavedCount').textContent=state.items.length;
  $('#cookieSave').textContent=state.editing?'Guardar cambios':'Guardar galletita';
  const select=$('#cookieSelection');select.replaceChildren();const placeholder=el('option','','Elegí un adorno');placeholder.value='';select.append(placeholder);
  for(const item of d.objects){const option=el('option','',core.ORNAMENTS.find(a=>a.id===item.kind).name+' '+item.id.slice(1));option.value=item.id;select.append(option);}
  if(d.friend){const option=el('option','','Muñequito');option.value='friend';select.append(option);}if(d.sign){const option=el('option','','Cartel');option.value='sign';select.append(option);}
  if(!core.target(d,selected))selected=null;select.value=selected||'';const target=core.target(d,selected);$('#cookieTransform').hidden=!target;
  if(target){$('#cookieSize').min=selected==='sign'?180:35;$('#cookieSize').value=target.size;$('#cookieAngle').value=target.angle;}
  $('#cookieHint').textContent=mode==='icing'?'Dibujá el glasé con el dedo o el mouse.':'Arrastrá los adornos, el cartel o el muñequito para acomodarlos.';requestDraw();
 }
 function point(e){const r=drag?.rect||canvas.getBoundingClientRect();return {x:Math.max(0,Math.min(1000,(e.clientX-r.left)/r.width*1000)),y:Math.max(0,Math.min(1000,(e.clientY-r.top)/r.height*1000))};}
 function endDrag(){if(!drag)return;const id=drag.id;drag=null;try{canvas.releasePointerCapture(id);}catch{}state.draft=core.design(state.draft);refresh();scheduleSave();}
 canvas.addEventListener('pointerdown',e=>{
  if(e.button!==0||e.isPrimary===false||!loaded)return;e.preventDefault();canvas.focus({preventScroll:true});const p=point(e),rect=canvas.getBoundingClientRect();
  if(mode==='icing'){
   if(state.draft.strokes.length>=40){status('Ya hay 40 trazos de glasé. Deshacé alguno para seguir dibujando.');return;}snapshot();const stroke={color,width:Number($('#cookieBrushSize').value),points:[[p.x,p.y]]};state.draft.strokes.push(stroke);selected=null;drag={id:e.pointerId,rect,stroke};
  }else{selected=core.hit(state.draft,p.x,p.y);if(selected){snapshot();const t=core.target(state.draft,selected);drag={id:e.pointerId,rect,key:selected,dx:p.x-t.x,dy:p.y-t.y};}}
  if(drag)canvas.setPointerCapture(e.pointerId);refresh();
 });
 canvas.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId)return;e.preventDefault();const p=point(e);if(drag.stroke){const points=drag.stroke.points,last=points.at(-1);if(Math.hypot(p.x-last[0],p.y-last[1])>3&&points.length<160)points.push([p.x,p.y]);}else state.draft=core.update(state.draft,drag.key,{x:p.x-drag.dx,y:p.y-drag.dy});requestDraw();});
 for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,endDrag);
 canvas.addEventListener('keydown',e=>{if(['INPUT','SELECT','TEXTAREA'].includes(e.target.tagName))return;if(e.key==='Escape'){selected=null;refresh();return;}if(!selected)return;if(e.key==='Delete'||e.key==='Backspace'){e.preventDefault();change(()=>{state.draft=core.remove(state.draft,selected);selected=null;});return;}const moves={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};if(moves[e.key]){e.preventDefault();const [x,y]=moves[e.key],t=core.target(state.draft,selected),step=e.shiftKey?15:5;change(()=>state.draft=core.update(state.draft,selected,{x:t.x+x*step,y:t.y+y*step}));}});
 $('#cookieSelection').onchange=e=>{selected=e.target.value||null;mode='move';refresh();};
 for(const [id,field] of [['cookieSize','size'],['cookieAngle','angle']])$('#'+id).oninput=e=>{if(selected)change(()=>state.draft=core.update(state.draft,selected,{[field]:Number(e.target.value)}));};
 $('#cookieRemove').onclick=()=>change(()=>{state.draft=core.remove(state.draft,selected);selected=null;});
 $('#cookieMove').onclick=()=>{mode='move';refresh();};
 $('#cookieSign').onchange=e=>change(()=>{state.draft.sign=e.target.checked;selected=e.target.checked?'sign':null;mode='move';});
 $('#cookieMessage').oninput=e=>{snapshot();state.draft.message=core.text(e.target.value);$('#cookieMessageCount').textContent=e.target.value.length+' / 60';refresh();scheduleSave();};
 $('#cookieUndo').onclick=()=>{if(!undo.length)return;redo.push(JSON.stringify(state.draft));state.draft=core.design(JSON.parse(undo.pop()));refresh();scheduleSave();};
 $('#cookieRedo').onclick=()=>{if(!redo.length)return;undo.push(JSON.stringify(state.draft));state.draft=core.design(JSON.parse(redo.pop()));refresh();scheduleSave();};
 function save(){try{const next=core.save({...state,draft:core.design(state.draft)},state.editing||'cookie-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,7));const old=state;state=next;if(persist()){status('Galletita guardada en Mis galletitas.');refresh();}else state=old;}catch(error){status(error.message);}}
 function download(d=state.draft){
  if(!loaded){status('Esperá a que terminen de cargar las imágenes del taller y volvé a tocar Descargar PNG.');return;}
  try{const output=document.createElement('canvas');output.width=output.height=1600;const p=output.getContext('2d');p.scale(1.6,1.6);drawDesign(p,core.design(d));exporter.save(output);}
  catch{status('No se pudo preparar la galletita. Recargá el taller y volvé a intentarlo.');}
 }

 function gallery(){
  endDrag();$('#cookieGallery').hidden=false;$('#cookieEditor').hidden=true;$('#cookieGalleryCount').textContent=state.items.length+' / '+core.LIMIT;const list=$('#cookieGalleryItems');list.replaceChildren();
  if(!state.items.length)list.append(el('p','cookie-gallery-empty','Tu primera galletita te espera. Elegí una forma y decorala a tu gusto.'));
  for(const item of [...state.items].reverse()){
   const card=el('article','saved-cookie'),thumb=el('canvas');thumb.width=thumb.height=320;thumb.setAttribute('aria-hidden','true');ready.then(()=>{const c=thumb.getContext('2d');c.scale(.32,.32);drawDesign(c,item.design);});
   const title=el('h3','',item.design.message||'Galletita de '+core.BASES.find(b=>b.id===item.design.base).name),edit=el('button','cookie-small-button','Editar'),dl=el('button','cookie-small-button','Descargar'),remove=el('button','cookie-delete','Eliminar');
   edit.onclick=()=>{state.draft=core.design(item.design);state.editing=item.id;selected=null;undo.length=redo.length=0;editor();refresh();scheduleSave();};dl.onclick=()=>download(item.design);
   remove.onclick=()=>{if(remove.dataset.confirm!=='yes'){remove.dataset.confirm='yes';remove.textContent='Confirmar eliminación';return;}state.items=state.items.filter(c=>c.id!==item.id);if(state.editing===item.id)state.editing=null;persist();gallery();refresh();};
   const actions=el('div','saved-cookie-actions');actions.append(edit,dl,remove);card.append(thumb,title,actions);list.append(card);
  }
 }
 function editor(){$('#cookieGallery').hidden=true;$('#cookieEditor').hidden=false;requestDraw();}
 $('#cookieNew').onclick=()=>{endDrag();state.draft=core.emptyDesign();state.editing=null;selected=null;undo.length=redo.length=0;editor();refresh();scheduleSave();status('Una nueva galletita, lista para decorar.');};
 $('#cookieSave').onclick=save;$('#cookieDownload').onclick=()=>download();$('#cookieGalleryBtn').onclick=gallery;$('#cookieBackToEditor').onclick=editor;
 $('#cookieVolume').oninput=e=>setVolume(Number(e.target.value));
 function open(){if(blocked()||!panel.hidden)return;state=load();panel.hidden=false;const forest=$('.cookie-forest');if(!forest.getAttribute('src'))forest.src=forest.dataset.src;document.body.classList.add('cookie-workshop-open');panel.classList.toggle('is-still',!motion());$('#cookieVolume').value=getVolume();editor();onOpen();$('#cookieClose').focus({preventScroll:true});ready.then(refresh);}
 function close(){endDrag();persist();panel.hidden=true;exporter.clear();document.body.classList.remove('cookie-workshop-open');cancelAnimationFrame(frame);frame=0;onClose();$('#cookiesBtn').focus({preventScroll:true});}
 $('#cookiesBtn').onclick=open;$('#cookieClose').onclick=close;
 panel.addEventListener('keydown',e=>{if(e.key==='Escape'&&e.target===canvas)return;if(e.key==='Escape'){e.preventDefault();close();}});
 for(let i=0;i<34;i++){const flake=el('i');flake.style.cssText=`--snow-x:${(i*37)%100}%;--snow-time:${9+i%8}s;--snow-delay:${-i*.9}s;--snow-drift:${-35+i%7*12}px;--snow-size:${2+i%4}px;`;$('#cookieSnow').append(flake);}
 new ResizeObserver(requestDraw).observe(canvas);document.addEventListener('visibilitychange',()=>{panel.classList.toggle('is-paused',document.hidden);});
 addEventListener('pagehide',()=>{if(timer)persist();cancelAnimationFrame(frame);exporter.clear();});choices();
 return Object.freeze({open,close,isOpen:()=>!panel.hidden});
}
root.NavidadCookies=Object.freeze({create});
})(window);
