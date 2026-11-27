/* Immediate pointer/keyboard input; one clock, bounded animation work and full cleanup. */
(function(root){
'use strict';
const titles=Object.freeze(['Atrapá los paquetes','Memoria navideña','Encendé las luces','Seguí la secuencia','Ordená los paquetes','El regalo diferente','Rompehielos navideño','Defendé la Navidad']);
function run(type,{container,assets={},onFinish,motion=true}={}){
 if(!container||typeof container.replaceChildren!=='function')throw new TypeError('Falta el contenedor del juego');
 const mode=((Number(type)||0)%8+8)%8;
 if(mode===6)return root.NavidadIcebreaker.run({container,onFinish,motion});
 if(mode===7)return root.NavidadArcade.run(mode,{container,onFinish,motion});
 const gifts=assets.gifts||[],goal=[14,6,16,4,12,10][mode],duration=[16000,26000,14000,38000,18000,16000][mode];
 let live=true,ended=false,delivered=false,score=0,raf=0,ticker=0,pausedAt=null,lastSecond=-1;
 let deadline=performance.now()+duration,paint=()=>{},resumeFrames=()=>{},timedStep=()=>{},shiftPause=()=>{};
 const timers=new Set(),disposers=[],animations=new Set();
 const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
 const game=el('div','n4g n4g-mode-'+mode),status=el('div','n4g-status'),scoreText=el('span','n4g-score'),timeText=el('span','n4g-time');
 const track=el('div','n4g-time-track'),fill=el('div','n4g-time-fill'),instruction=el('p','n4g-instruction'),feedback=el('p','n4g-feedback');
 game.dataset.mode=String(mode);feedback.setAttribute('aria-live','polite');scoreText.setAttribute('aria-live','polite');
 status.append(scoreText,timeText);track.append(fill);game.append(status,track,instruction);container.replaceChildren(game);
 function random(n){if(globalThis.crypto?.getRandomValues){const a=new Uint32Array(1);crypto.getRandomValues(a);return a[0]%n;}return Math.floor(Math.random()*n);}
 function listen(target,event,fn,options){target.addEventListener(event,fn,options);disposers.push(()=>target.removeEventListener(event,fn,options));}
 function later(fn,ms){const id=setTimeout(()=>{timers.delete(id);if(live)fn();},ms);timers.add(id);return id;}
 function cancelLater(id){if(id){clearTimeout(id);timers.delete(id);}}
 function picture(i){const image=el('img');image.alt='';image.draggable=false;image.decoding='async';if(gifts.length)image.src=gifts[i%gifts.length];return image;}
 function pop(image){
  if(!motion||typeof image.animate!=='function')return;
  const a=image.animate([{transform:'scale(1)'},{transform:'scale(1.13)'},{transform:'scale(1)'}],{duration:140,easing:'ease-out'});
  animations.add(a);a.finished.then(()=>animations.delete(a),()=>animations.delete(a));
 }
 function activate(button,fn){
  let skipClickUntil=0;
  listen(button,'pointerdown',e=>{if(e.button!==0||e.isPrimary===false||button.disabled)return;if(e.cancelable)e.preventDefault();skipClickUntil=performance.now()+400;button.focus?.({preventScroll:true});fn();});
  listen(button,'keydown',e=>{if((e.key==='Enter'||e.key===' ')&&!e.repeat&&!button.disabled){e.preventDefault();skipClickUntil=performance.now()+400;fn();}});
  listen(button,'click',()=>{if(performance.now()>=skipClickUntil&&!button.disabled)fn();});
 }
 function release(){cancelAnimationFrame(raf);raf=0;clearInterval(ticker);ticker=0;for(const t of timers)clearTimeout(t);timers.clear();for(const off of disposers.splice(0))off();for(const a of animations){try{a.cancel();}catch{}}animations.clear();}
 function label(){scoreText.textContent=score+' / '+goal+[' paquetes',' pares',' luces',' rondas',' paquetes',' aciertos'][mode];game.dataset.score=String(score);}
 function finish(won){
  if(!live||ended)return;ended=true;release();game.dataset.ended='true';game.classList.add(won?'is-won':'is-finished');
  feedback.textContent=won?'¡Reto superado!':'Podés volver a intentarlo ahora.';game.querySelectorAll('button').forEach(b=>b.disabled=true);
  later(()=>{if(delivered)return;delivered=true;onFinish?.({won,score,goal,type:mode});},90);
 }
 function tick(){
  if(!live||ended)return false;if(pausedAt!==null)return true;
  const left=Math.max(0,deadline-performance.now()),second=Math.ceil(left/1000);
  if(second!==lastSecond){timeText.textContent=second+' s';lastSecond=second;}
  fill.style.transform='scaleX('+(left/duration)+')';if(left===0){finish(false);return false;}timedStep();return !ended;
 }
 function point(image){if(!live||ended||!tick())return false;score++;label();pop(image);if(score>=goal)finish(true);return true;}
 if(mode===1){
  instruction.textContent='Encontrá los seis pares antes de que termine el tiempo.';const board=el('div','n4g-memory'),pairs=[0,0,1,1,2,2,3,3,4,4,5,5];
  for(let i=pairs.length-1;i>0;i--){const j=random(i+1);[pairs[i],pairs[j]]=[pairs[j],pairs[i]];}
  let first=null,second=null,mismatch=0;
  function fold(){cancelLater(mismatch);mismatch=0;for(const b of [first,second])if(b){b.classList.remove('is-flipped');b.setAttribute('aria-label','Dar vuelta carta '+b.dataset.card);}first=null;second=null;}
  pairs.forEach((pair,index)=>{
   const b=el('button','n4g-card'),image=picture(pair);b.type='button';b.dataset.card=String(index+1);b.dataset.pair=String(pair);
   b.setAttribute('aria-label','Dar vuelta carta '+(index+1));b.append(el('span','n4g-card-back',String(index+1)),image);board.append(b);
   activate(b,()=>{
    if(!live||ended||b.disabled||b===first||b===second||!tick())return;
    if(second)fold();b.classList.add('is-flipped');b.setAttribute('aria-label','Carta '+(index+1)+' descubierta');
    if(!first){first=b;return;}second=b;
    if(first.dataset.pair===second.dataset.pair){
     first.classList.add('is-matched');second.classList.add('is-matched');first.disabled=true;second.disabled=true;
     first.setAttribute('aria-label','Par encontrado');second.setAttribute('aria-label','Par encontrado');first=null;second=null;feedback.textContent='¡Un par más!';point(image);
    }else{feedback.textContent='Probá otro par.';mismatch=later(fold,320);}
   });
  });game.append(board);
 }else if(mode===3){
  instruction.textContent='Observá la secuencia y repetila. Superá cuatro rondas; tenés dos errores de margen.';
  const board=el('div','n4g-sequence'),buttons=[],sequence=Array.from({length:3},()=>random(4));let phase='waiting',at=performance.now()+450,cursor=0,answer=0,errors=0;
  function clearLights(){buttons.forEach(b=>b.classList.remove('is-lit'));}
  function replay(){clearLights();cursor=0;answer=0;phase='waiting';at=performance.now()+450;buttons.forEach(b=>b.disabled=true);feedback.textContent='Observá los regalos…';}
  for(let i=0;i<4;i++){
   const b=el('button','n4g-sequence-pad'),im=picture(i);b.type='button';b.setAttribute('aria-label','Paquete '+(i+1));b.append(im,el('span','',String(i+1)));buttons.push(b);board.append(b);
   activate(b,()=>{
    if(!live||ended||phase!=='answer'||!tick())return;
    if(sequence[answer]!==i){errors++;if(errors>=3){finish(false);return;}replay();feedback.textContent='La repetimos. Te quedan '+(3-errors)+' oportunidades.';return;}
    b.classList.add('is-lit');later(()=>b.classList.remove('is-lit'),130);answer++;
    if(answer===sequence.length){if(point(im)&&!ended){sequence.push(random(4));replay();}}
   });
  }
  timedStep=()=>{
   if(phase==='answer'||performance.now()<at)return;
   if(phase==='lit'){clearLights();cursor++;phase='dark';at=performance.now()+180;return;}
   if(cursor>=sequence.length){phase='answer';buttons.forEach(b=>b.disabled=false);feedback.textContent='Tu turno: repetí los '+sequence.length+' pasos.';return;}
   clearLights();buttons[sequence[cursor]].classList.add('is-lit');feedback.textContent='Observá: paquete '+(sequence[cursor]+1);phase='lit';at=performance.now()+380;
  };
  shiftPause=ms=>{at+=ms;};game.append(board);replay();
 }else if(mode===4){
  instruction.textContent='Tocá del 1 al 12 en orden. Se mezclan después de cada acierto; equivocarte resta dos segundos.';
  const board=el('div','n4g-number-grid'),buttons=[];
  function shuffle(){for(let i=buttons.length-1;i>0;i--){const j=random(i+1);[buttons[i],buttons[j]]=[buttons[j],buttons[i]];}board.replaceChildren(...buttons);}
  for(let number=1;number<=12;number++){
   const b=el('button','n4g-number'),im=picture(number-1);b.type='button';b.dataset.number=String(number);b.setAttribute('aria-label','Paquete número '+number);b.append(im,el('span','',String(number)));buttons.push(b);
   activate(b,()=>{if(!live||ended||!tick())return;if(number!==score+1){deadline-=2000;feedback.textContent='Dos segundos menos. Buscá el '+(score+1)+'.';tick();return;}b.disabled=true;b.classList.add('is-matched');if(point(im)&&!ended){shuffle();feedback.textContent='Ahora buscá el '+(score+1)+'.';}});
  }shuffle();game.append(board);
 }else if(mode===5){
  instruction.textContent='Encontrá el paquete diferente diez veces. Tres errores terminan el reto.';
  const board=el('div','n4g-odd-grid'),buttons=[];let odd=0,errors=0;
  function next(){const base=random(Math.max(2,gifts.length)),other=(base+1+random(Math.max(1,gifts.length-1)))%Math.max(2,gifts.length);odd=random(9);buttons.forEach((b,i)=>{const model=i===odd?other:base;b.dataset.model=String(model);b.firstElementChild.src=gifts[model%gifts.length]||'';b.setAttribute('aria-label','Comparar paquete '+(i+1)+', modelo '+(model+1));});}
  for(let i=0;i<9;i++){
   const b=el('button','n4g-odd'),im=picture(0);b.type='button';b.dataset.cell=String(i);b.append(im);board.append(b);buttons.push(b);
   activate(b,()=>{if(!live||ended||!tick())return;if(i===odd){if(point(im)&&!ended){next();feedback.textContent='¡Otro más!';}}else{errors++;feedback.textContent='Ese era igual. Te quedan '+(3-errors)+' oportunidades.';if(errors>=3)finish(false);}});
  }next();game.append(board);
 }else{
  instruction.textContent=mode===0?'Atrapá 14 paquetes. Podés dejar escapar hasta 5.':'Encendé 16 luces. El brillo cambia rápido; tenés 4 oportunidades de dejarlo pasar.';
  const arena=el('div','n4g-arena');arena.setAttribute('aria-label',mode===0?'Paquetes en movimiento':'Guirnalda de luces');game.append(arena);
  let width=arena.clientWidth||400,height=arena.clientHeight||260,size=width<340?56:64,last=performance.now();
  const count=mode===2?6:width<340?4:5,targets=[];let active=random(count),misses=0,nextLight=performance.now()+950;
  function drop(t,initial=false){t.y=initial?(t.index+.5)/count*(height-size):-size-random(16);t.readyAt=performance.now()+(initial?0:280);t.speed=112+random(45)+score*4;t.button.firstElementChild.src=gifts.length?gifts[random(gifts.length)]:'';}
  function highlight(){targets.forEach((t,i)=>{t.button.classList.toggle('is-lit',i===active);t.button.setAttribute('aria-label','Encender luz '+(i+1)+(i===active?', iluminada':''));});}
  function changeLight(){active=(active+1+random(count-1))%count;nextLight=performance.now()+950;highlight();}
  if(mode===2){timedStep=()=>{if(performance.now()<nextLight)return;misses++;if(misses>=5){finish(false);return;}feedback.textContent='Se apagó una luz. Te quedan '+(5-misses)+' oportunidades.';changeLight();};shiftPause=ms=>{nextLight+=ms;};}
  function burst(t){if(!motion)return;const mark=el('span','n4g-burst','+1');mark.style.left=(t.px+size/2)+'px';mark.style.top=(Math.max(8,t.y)+size/3)+'px';arena.append(mark);later(()=>mark.remove(),360);}
  for(let i=0;i<count;i++){
   const b=el('button','n4g-target'),image=picture(i);b.type='button';b.setAttribute('aria-label',(mode===0?'Atrapar paquete ':'Encender luz ')+(i+1));b.append(image);arena.append(b);
   const t={button:b,index:i,y:0,px:0,speed:65};targets.push(t);if(mode===0)drop(t,true);
   activate(b,()=>{
    if(!live||ended||!tick())return;
    if(mode===0){if(performance.now()<t.readyAt||t.y<0||t.y>height-size*.4)return;burst(t);if(point(image)&&!ended){feedback.textContent='¡A salvo!';drop(t,!motion);paint(0);}}
    else if(active===i){if(point(image)&&!ended){changeLight();feedback.textContent='¡Seguí así!';}}
    else{score=Math.max(0,score-1);label();feedback.textContent='Esa no brillaba: perdés un acierto.';}
   });
  }
  paint=dt=>{
   targets.forEach((t,i)=>{
    const x=mode===0?(i+.5)*width/count-size/2:(i%3+.5)*width/3-size/2;
    if(ended)return;
    if(mode===0&&motion){t.y+=t.speed*dt;if(t.y>height){misses++;if(misses>=6){finish(false);return;}feedback.textContent='Se escapó un paquete. Te quedan '+(6-misses)+' oportunidades.';drop(t);}}
    if(mode===2)t.y=Math.floor(i/3)*(height*.46)+height*.08;
    t.px=Math.max(0,Math.min(width-size,x));t.button.style.transform=`translate3d(${t.px}px,${Math.max(-size,t.y)}px,0)`;
   });
  };
  function measure(){width=arena.clientWidth||width;height=arena.clientHeight||height;size=width<340?56:64;for(const t of targets){t.button.style.width=size+'px';t.button.style.height=size+'px';}paint(0);}
  function frame(now){if(!live||ended||pausedAt!==null)return;const dt=Math.max(0,Math.min(.04,(now-last)/1000));last=now;paint(dt);if(!ended)raf=requestAnimationFrame(frame);}
  resumeFrames=()=>{if(mode===0&&motion&&live&&!ended){last=performance.now();cancelAnimationFrame(raf);raf=requestAnimationFrame(frame);}};
  if(typeof ResizeObserver==='function'){const ro=new ResizeObserver(measure);ro.observe(arena);disposers.push(()=>ro.disconnect());}else listen(root,'resize',measure);
  measure();if(mode===2)highlight();resumeFrames();
 }
 game.append(feedback);feedback.textContent='';label();tick();ticker=setInterval(tick,100);
 listen(document,'visibilitychange',()=>{
  if(document.hidden){if(pausedAt===null)pausedAt=performance.now();cancelAnimationFrame(raf);raf=0;clearInterval(ticker);ticker=0;}
  else if(pausedAt!==null){const elapsed=performance.now()-pausedAt;deadline+=elapsed;shiftPause(elapsed);pausedAt=null;lastSecond=-1;tick();if(!ended)ticker=setInterval(tick,100);resumeFrames();}
 });
 return Object.freeze({stop(){if(!live)return;live=false;ended=true;release();game.querySelectorAll('button').forEach(b=>b.disabled=true);}});
}
root.NavidadGames=Object.freeze({run,titles});
})(window);
