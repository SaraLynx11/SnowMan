(function(root){
'use strict';
function create({data,openDialog,closeDialog,closeGifts,readStore,writeStore,motion,blocked,chime=()=>{},onComplete=()=>{}}){
 const $=s=>document.querySelector(s),core=Navidad4CardsCore.create(data),KEY='navidad4-cards-v3';
 let state=core.empty(),pending=null,gesture=null,animation=null,clickBlockUntil=0;
 const album=$('#albumDialog'),spread=$('#albumSpread'),cardDialog=$('#cardDialog');
 function load(){try{const raw=readStore(KEY);return raw?core.validate(JSON.parse(raw)):core.empty();}catch{return core.empty();}}
 state=load();
 function save(){writeStore(KEY,JSON.stringify(state));}
 function el(tag,cls,text){const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;}
 function owned(id){return state.owned.includes(id);}
 function group(card){return core.groups.find(g=>g.id===card.category);}
 function number(card){return String(card.number).padStart(2,'0');}
 function counters(){
  $('#cardsCount').textContent=state.owned.length+'/'+core.catalog.length;
  $('#albumTotal').textContent=state.owned.length+' / '+core.catalog.length;
  for(const b of document.querySelectorAll('.card-secret'))b.dataset.collected=String(owned(b.dataset.card));
 }
 function showCard(card,{reward=false}={}){
  if(blocked())return;pending=card;
  $('#cardNumber').textContent=(reward?'TARJETA GANADA · ':'TARJETA ')+number(card);$('#cardCategory').textContent=group(card).name;
  $('#cardImage').src=card.src;$('#cardImage').alt=card.title;cardDialog.dataset.category=card.category;
  $('#collectCardBtn').textContent=owned(card.id)?(reward?'Continuar':album.open?'Volver al álbum':'Volver'):'Coleccionar tarjeta';
  openDialog('#cardDialog');
 }
 function collect(){
  if(!pending)return;const card=pending;
  if(!owned(card.id)){
   const latest=load(),before=core.validate({...state,owned:[...state.owned,...latest.owned],celebrated:[...state.celebrated,...latest.celebrated]});state=core.collect(before,card.id);save();counters();
   if(album.open)renderAlbum();
   const btn=$('#cardsBtn');if(motion()&&typeof btn.animate==='function')btn.animate([{transform:'scale(1)'},{transform:'scale(1.035)'},{transform:'scale(1)'}],{duration:220,easing:'ease-out'});
   $('#announcement').textContent=group(card).name+', tarjeta '+number(card)+' coleccionada.';chime();
   const completed=state.celebrated.filter(id=>!before.celebrated.includes(id));
   closeDialog(cardDialog);for(const id of completed)onComplete(core.groups.find(g=>g.id===id));return;
  }
  closeDialog(cardDialog);
 }
 function awardForWin(){
  const latest=load();state=core.validate({...state,owned:[...state.owned,...latest.owned],celebrated:[...state.celebrated,...latest.celebrated]});
  const random=new Uint32Array(1);if(root.crypto?.getRandomValues)root.crypto.getRandomValues(random);
  const result=core.reward(state,random[0]);state=result.state;save();counters();if(album.open)renderAlbum();
  return result.card?{card:result.card,completed:result.completed}:null;
 }
 function showReward(receipt){
  if(!receipt)return;showCard(receipt.card,{reward:true});
  $('#announcement').textContent='Ganaste una tarjeta de '+group(receipt.card).name+'. Ya está guardada en tu álbum.';
  for(const id of receipt.completed)onComplete(core.groups.find(g=>g.id===id));
 }
 function slot(card){
  const found=owned(card.id),s=el(found?'button':'div','album-slot '+(found?'is-collected':'is-locked'));
  const art=el('div','album-art');s.style.setProperty('--card-ratio',card.width>0&&card.height>0?String(card.width/card.height):'0.75');
  s.style.setProperty('--card-shine-delay',-(card.number%8)+'s');
  s.dataset.cardId=card.id;s.setAttribute('aria-label',found?card.title:'Tarjeta '+number(card)+', por descubrir');
  if(found){const im=el('img');im.src=card.src;im.alt='';im.draggable=false;im.loading='lazy';art.append(im);s.onclick=()=>showCard(card);}
  else{art.append(el('span','album-question','?'));}
  s.append(art,el('span','album-card-number',number(card)));return s;
 }
 function renderAlbum(){
  const g=core.groups[state.page],cards=core.forCategory(g.id),mid=Math.ceil(cards.length/2);
  album.dataset.category=g.id;$('#albumCategory').textContent=g.name;
  const count=cards.filter(c=>owned(c.id)).length;$('#albumCategoryCount').textContent=count===cards.length?'Completa · '+count+' / '+cards.length:count+' / '+cards.length;
  $('#albumPage').textContent=(state.page+1)+' / '+core.groups.length;
  spread.setAttribute('aria-label',g.name);spread.setAttribute('aria-labelledby','album-tab-'+g.id);
  const holder=$('#albumLeaves');holder.replaceChildren();
  for(const half of [cards.slice(0,mid),cards.slice(mid)]){const leaf=el('div','album-leaf');half.forEach(c=>leaf.append(slot(c)));holder.append(leaf);}
  $('#albumPrev').disabled=state.page===0;$('#albumNext').disabled=state.page===core.groups.length-1;
  for(const tab of document.querySelectorAll('.album-tab')){const selected=tab.dataset.category===g.id;tab.setAttribute('aria-selected',String(selected));tab.tabIndex=selected?0:-1;tab.dataset.complete=String(core.complete(state.owned).includes(tab.dataset.category));}
  counters();
 }
 function cancelGesture(){
  if(gesture){const id=gesture.id;gesture=null;try{if(spread.hasPointerCapture(id))spread.releasePointerCapture(id);}catch{}}
  spread.classList.remove('is-dragging');spread.style.removeProperty('--drag-x');spread.style.removeProperty('--drag-angle');
 }
 function turnTo(index){
  cancelGesture();if(!Number.isInteger(index)||index<0||index>=core.groups.length||index===state.page)return false;
  const direction=index>state.page?1:-1;state={...state,page:index};save();if(animation)animation.cancel();renderAlbum();
  album.scrollTop=0;$('#album-tab-'+core.groups[state.page].id).scrollIntoView({block:'nearest',inline:'center',behavior:motion()?'smooth':'auto'});
  if(motion()&&typeof spread.animate==='function'){
   animation=spread.animate([{opacity:.65,transform:`translateX(${direction*10}px) rotateY(${direction*-4}deg)`},{opacity:1,transform:'translateX(0) rotateY(0)'}],{duration:210,easing:'cubic-bezier(.2,.7,.2,1)'});
   animation.finished.catch(()=>{});
  }
  return true;
 }
 function openAlbum(){if(blocked())return;closeGifts();renderAlbum();openDialog('#albumDialog');}
 function renderScene(scene){
  const holder=$('#secrets');holder.replaceChildren();
  for(const card of core.forScene(scene)){
   const [x,y,w,h]=card.location.at,b=el('button','card-secret');b.type='button';b.dataset.card=card.id;
   b.dataset.collected=String(owned(card.id));b.setAttribute('aria-label','Descubrir tarjeta oculta');
   b.style.cssText=`--x:${x}%;--y:${y}%;--w:${w}%;--h:${h}%;--glint-offset:${-(card.number%8)}s;`;
   b.innerHTML='<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M20 3 23 16 36 20 23 24 20 37 17 24 4 20 17 16Z"/><path class="tiny-glint" d="m32 4 1 4 4 1-4 1-1 4-1-4-4-1 4-1Z"/></svg>';
   b.onclick=()=>showCard(card);holder.append(b);
  }
 }
 for(const [index,g] of core.groups.entries()){
  const tab=el('button','album-tab',g.name);tab.id='album-tab-'+g.id;tab.dataset.category=g.id;
  tab.setAttribute('role','tab');tab.setAttribute('aria-controls','albumSpread');tab.onclick=()=>turnTo(index);$('#albumTabs').append(tab);
 }
 $('#cardsBtn').onclick=openAlbum;$('#collectCardBtn').onclick=collect;
 $('#albumPrev').onclick=()=>turnTo(state.page-1);$('#albumNext').onclick=()=>turnTo(state.page+1);
 album.addEventListener('keydown',e=>{
  let target=null;if(e.key==='ArrowLeft')target=state.page-1;if(e.key==='ArrowRight')target=state.page+1;
  if(e.key==='Home')target=0;if(e.key==='End')target=core.groups.length-1;
  if(target!==null){e.preventDefault();const tab=e.target.getAttribute('role')==='tab';turnTo(target);if(tab)$('#album-tab-'+core.groups[state.page].id).focus();}
 });
 spread.addEventListener('pointerdown',e=>{
  if(e.button!==0||e.isPrimary===false)return;if(animation)animation.cancel();
  gesture={id:e.pointerId,x:e.clientX,y:e.clientY,dragging:false};
 });
 spread.addEventListener('pointermove',e=>{
  if(!gesture||e.pointerId!==gesture.id)return;const dx=e.clientX-gesture.x,dy=e.clientY-gesture.y;
  if(!gesture.dragging&&Math.abs(dx)>12&&Math.abs(dx)>Math.abs(dy)*1.25){gesture.dragging=true;try{spread.setPointerCapture(e.pointerId);}catch{}}
  if(!gesture.dragging)return;if(e.cancelable)e.preventDefault();
  spread.classList.add('is-dragging');const drag=Math.max(-85,Math.min(85,dx));
  spread.style.setProperty('--drag-x',drag*.25+'px');spread.style.setProperty('--drag-angle',-drag*.05+'deg');
 });
 spread.addEventListener('pointerup',e=>{
  if(!gesture||e.pointerId!==gesture.id)return;const g=gesture;
  const delta=Navidad4CardsCore.swipeDelta(e.clientX-g.x,e.clientY-g.y,spread.clientWidth);cancelGesture();
  if(g.dragging){clickBlockUntil=performance.now()+400;if(e.cancelable)e.preventDefault();if(delta)turnTo(state.page+delta);}
 });
 spread.addEventListener('pointercancel',cancelGesture);
 spread.addEventListener('click',e=>{if(performance.now()<clickBlockUntil){e.preventDefault();e.stopImmediatePropagation();}},true);
 album.addEventListener('close',()=>{cancelGesture();if(animation)animation.cancel();});
 cardDialog.addEventListener('close',()=>{pending=null;$('#cardImage').removeAttribute('src');});
 addEventListener('pagehide',cancelGesture);
 addEventListener('storage',e=>{
  if(e.key!==KEY)return;const latest=load();state=core.validate({...latest,owned:[...latest.owned,...state.owned],celebrated:[...latest.celebrated,...state.celebrated],page:album.open?state.page:latest.page});
  counters();if(album.open)renderAlbum();
 });
 counters();return Object.freeze({renderScene,cancelGesture,awardForWin,showReward});
}
root.Navidad4Cards=Object.freeze({create});
})(window);
