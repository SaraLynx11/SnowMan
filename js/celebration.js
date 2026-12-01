(function(root){
'use strict';
function create({holder,motion=()=>true}={}){
 let timer=0;
 function clear(){clearTimeout(timer);timer=0;holder.replaceChildren();holder.classList.remove('is-role-celebration');try{holder.hidePopover?.();}catch{}}
 function burst({role=false,category=''}={}){
  clear();if(!motion())return;holder.classList.toggle('is-role-celebration',role);try{holder.showPopover?.();}catch{}
  const kinds=['candy','tree','snowman','hat','gift','snow'],count=role||category?44:32;
  for(let i=0;i<count;i++){
   const piece=root.NavidadGameArt.sprite(kinds[i%kinds.length],'christmas-confetti');
   const x=(i+.3+Math.random()*.4)/count*100;
   piece.style.cssText+=`;--rain-x:${x}%;--drift:${(Math.random()-.5)*12}vw;--start-turn:${(Math.random()-.5)*65}deg;--turn:${(Math.random()-.5)*300}deg;--size:${24+Math.random()*28}px;--delay:${Math.random()*1.35}s;--flight:${5+Math.random()*1.7}s;`;
   holder.append(piece);
  }
  for(let i=0;i<(role||category?40:32);i++){
   const spark=document.createElement('span');spark.className='christmas-sparkle'+(i%5===0?' is-flare':'');
   spark.style.cssText=`--spark-x:${2+(i*37)%96}%;--spark-y:${5+(i*23)%88}%;--spark-size:${3+i%5}px;--spark-delay:${-(i%9)*.31}s;--spark-color:${['#fff0b1','#d0ecff','#ffe0c6'][i%3]};`;
   holder.append(spark);
  }
  if(role||category){const banner=document.createElement('div');banner.className='role-celebration-title';banner.textContent=category?'¡Completaste '+category+'!':'¡Tu rol navideño ya es tuyo!';holder.append(banner);}
  timer=setTimeout(clear,8800);
 }
 return Object.freeze({burst,clear});
}
root.NavidadCelebration=Object.freeze({create});
})(window);
