/* Immediate pointer/keyboard input; one clock, bounded animation work and full cleanup. */
(function(root){
'use strict';
const titles=Object.freeze(['Atrapá los paquetes','Memoria navideña','Encendé las luces','Seguí la secuencia','Ordená los paquetes','El adorno diferente','Rompehielos navideño','Defendé la Navidad','Cartas bajo la nieve','El regalo en la oscuridad','Duelo de nieve']);
const GOALS=Object.freeze([[14,20,26],[6,8,10],[16,24,32],[4,5,6],[12,16,20],[10,14,18]]);
function runRound(type,{container,assets={},onFinish,motion=true,level=0}={}){
 if(!container||typeof container.replaceChildren!=='function')throw new TypeError('Falta el contenedor del juego');
 const mode=((Number(type)||0)%11+11)%11;
 if(mode===6)return root.NavidadIcebreaker.run({container,onFinish,motion});
 if(mode===7)return root.NavidadArcade.run(mode,{container,onFinish,motion,level});
 if(mode>=8)return root.NavidadWinter.run(mode,{container,onFinish,motion});
 level=Math.max(0,Math.min(2,level|0));
 const gifts=assets.gifts||[],goal=GOALS[mode][level],duration=[[16000,26000,32000],[26000,42000,55000],[14000,26000,32000],[38000,65000,95000],[18000,30000,36000],[16000,28000,34000]][mode][level];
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
 function picture(i){if(root.NavidadGameArt){const kinds=['tree','snowman','hat','candy','gift','snow'];return root.NavidadGameArt.sprite(kinds[i%kinds.length]);}const image=el('img');image.alt='';image.draggable=false;image.decoding='async';if(gifts.length)image.src=gifts[i%gifts.length];return image;}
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
 function label(){scoreText.textContent='Nivel '+(level+1)+'/3 · '+score+' / '+goal+[' paquetes',' pares',' luces',' rondas',' paquetes',' aciertos'][mode];game.dataset.score=String(score);game.dataset.level=String(level+1);}
function finish(won,reason=''){
  if(!live||ended)return;ended=true;release();game.dataset.ended='true';game.classList.add(won?'is-won':'is-finished');
  feedback.textContent=won?'¡Reto superado!':reason||'Podés volver a intentarlo ahora.';game.querySelectorAll('button').forEach(b=>b.disabled=true);
  const bonus=won?Math.max(0,Math.min(130,Math.round((deadline-performance.now())/1000)*2)):0;
  later(()=>{if(delivered)return;delivered=true;onFinish?.({won,score,goal,type:mode,bonus,reason});},90);
 }
 function tick(){
  if(!live||ended)return false;if(pausedAt!==null)return true;
  const left=Math.max(0,deadline-performance.now()),second=Math.ceil(left/1000);
  if(second!==lastSecond){timeText.textContent=second+' s';lastSecond=second;}
  fill.style.transform='scaleX('+(left/duration)+')';if(left===0){finish(false,'Se terminó el tiempo. Podés volver a intentarlo.');return false;}timedStep();return !ended;
 }
 function point(image){if(!live||ended||!tick())return false;score++;label();pop(image);if(score>=goal)finish(true);return true;}
 if(mode===1){
  instruction.textContent='Encontrá los '+goal+' pares antes de que termine el tiempo.';const board=el('div','n4g-memory'),pairs=Array.from({length:goal},(_,i)=>[i,i]).flat();board.style.setProperty('--memory-cols',level===2?'5':'4');board.style.setProperty('--memory-rows',level===0?'3':'4');
  for(let i=pairs.length-1;i>0;i--){const j=random(i+1);[pairs[i],pairs[j]]=[pairs[j],pairs[i]];}
  let first=null,second=null,mismatch=0;
  function fold(){cancelLater(mismatch);mismatch=0;for(const b of [first,second])if(b){b.classList.remove('is-flipped');b.setAttribute('aria-label','Dar vuelta carta '+b.dataset.card);}first=null;second=null;}
  pairs.forEach((pair,index)=>{
   const b=el('button','n4g-card'),image=picture(pair);b.type='button';b.dataset.card=String(index+1);b.dataset.pair=String(pair);
   if(pair>=6)image.style.filter='hue-rotate('+((pair-5)*48)+'deg)';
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
  instruction.textContent='Observá y repetí los adornos. Superá '+goal+' rondas; cada secuencia es más larga.';
  const board=el('div','n4g-sequence'),buttons=[],sequence=Array.from({length:3+level},()=>random(4));let phase='waiting',at=performance.now()+450,cursor=0,answer=0,errors=0;
  function clearLights(){buttons.forEach(b=>b.classList.remove('is-lit'));}
  function replay(){clearLights();cursor=0;answer=0;phase='waiting';at=performance.now()+450;buttons.forEach(b=>b.disabled=true);feedback.textContent='Observá los adornos…';}
  for(let i=0;i<4;i++){
   const b=el('button','n4g-sequence-pad'),im=picture(i);b.type='button';b.setAttribute('aria-label',['Árbol','Muñeco de nieve','Gorro','Bastón de caramelo'][i]);b.append(im,el('span','',String(i+1)));buttons.push(b);board.append(b);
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
   clearLights();buttons[sequence[cursor]].classList.add('is-lit');feedback.textContent='Observá el adorno '+(sequence[cursor]+1);phase='lit';at=performance.now()+380-level*45;
  };
  shiftPause=ms=>{at+=ms;};game.append(board);replay();
 }else if(mode===4){
  instruction.textContent='Tocá del 1 al '+goal+' en orden. Se mezclan con cada acierto; un error resta dos segundos.';
  const board=el('div','n4g-number-grid'),buttons=[];board.style.setProperty('--number-cols',level===2?'5':'4');
  function shuffle(){for(let i=buttons.length-1;i>0;i--){const j=random(i+1);[buttons[i],buttons[j]]=[buttons[j],buttons[i]];}board.replaceChildren(...buttons);}
  for(let number=1;number<=goal;number++){
   const b=el('button','n4g-number'),im=picture(number-1);b.type='button';b.dataset.number=String(number);b.setAttribute('aria-label','Paquete número '+number);b.append(im,el('span','',String(number)));buttons.push(b);
   activate(b,()=>{if(!live||ended||!tick())return;if(number!==score+1){deadline-=2000;feedback.textContent='Dos segundos menos. Buscá el '+(score+1)+'.';tick();return;}b.disabled=true;b.classList.add('is-matched');if(point(im)&&!ended){shuffle();feedback.textContent='Ahora buscá el '+(score+1)+'.';}});
  }shuffle();game.append(board);
 }else if(mode===5){
  instruction.textContent='Encontrá el adorno diferente '+goal+' veces. Tres errores terminan el reto.';
  const board=el('div','n4g-odd-grid'),buttons=[];let odd=0,errors=0;const cells=[9,12,16][level];board.style.setProperty('--odd-cols',level?'4':'3');
  function next(){const count=root.NavidadGameArt?6:Math.max(2,gifts.length),base=random(count),other=(base+1+random(count-1))%count;odd=random(cells);buttons.forEach((b,i)=>{const model=i===odd?other:base;b.dataset.model=String(model);if(root.NavidadGameArt)b.replaceChildren(picture(model));else b.firstElementChild.src=gifts[model%gifts.length]||'';b.setAttribute('aria-label','Comparar adorno '+(i+1));});}
  for(let i=0;i<cells;i++){
   const b=el('button','n4g-odd'),im=picture(0);b.type='button';b.dataset.cell=String(i);b.append(im);board.append(b);buttons.push(b);
   activate(b,()=>{if(!live||ended||!tick())return;if(i===odd){if(point(im)&&!ended){next();feedback.textContent='¡Otro más!';}}else{errors++;feedback.textContent='Ese era igual. Te quedan '+(3-errors)+' oportunidades.';if(errors>=3)finish(false);}});
  }next();game.append(board);
 }else{
  const allowedMisses=10;
  instruction.textContent=mode===0?'Atrapá '+goal+' adornos desde arriba. Podés dejar escapar hasta '+allowedMisses+'.':'Tocá la luz que brilla. Si se apaga, no perdés. Una luz incorrecta resta 1 segundo.';
  const arena=el('div','n4g-arena');arena.setAttribute('aria-label',mode===0?'Paquetes en movimiento':'Guirnalda de luces');game.append(arena);
  let width=arena.clientWidth||400,height=arena.clientHeight||260,size=width<340?56:64,last=performance.now();
  const count=mode===2?6:width<340?4:5,targets=[];let active=random(count),previousActive=-1,graceUntil=0,misses=0,nextLight=performance.now()+950;
  function drop(t,initial=false){t.y=initial?(motion?8-t.index*size*.8:8+Math.min(t.index*size*.45,height*.35)):-size-random(40);t.readyAt=performance.now()+(initial?0:280);t.speed=112+level*22+random(45)+score*4;if(root.NavidadGameArt)t.button.replaceChildren(picture(random(6)));else t.button.firstElementChild.src=gifts.length?gifts[random(gifts.length)]:'';}
  function highlight(){targets.forEach((t,i)=>{t.button.classList.toggle('is-lit',i===active);t.button.setAttribute('aria-label','Encender luz '+(i+1)+(i===active?', iluminada':''));});}
  function changeLight(automatic=false){previousActive=automatic?active:-1;graceUntil=automatic?performance.now()+180:0;active=(active+1+random(count-1))%count;nextLight=performance.now()+950-level*150;highlight();}
  if(mode===2){timedStep=()=>{if(performance.now()>=nextLight)changeLight(true);};shiftPause=ms=>{nextLight+=ms;graceUntil+=ms;};}
  function burst(t){if(!motion)return;const mark=el('span','n4g-burst','+1');mark.style.left=(t.px+size/2)+'px';mark.style.top=(Math.max(8,t.y)+size/3)+'px';arena.append(mark);later(()=>mark.remove(),360);}
  for(let i=0;i<count;i++){
   const b=el('button','n4g-target'),image=picture(i);b.type='button';b.setAttribute('aria-label',(mode===0?'Atrapar paquete ':'Encender luz ')+(i+1));b.append(image);arena.append(b);
   const t={button:b,index:i,y:0,px:0,speed:65};targets.push(t);if(mode===0)drop(t,true);
   activate(b,()=>{
    if(!live||ended||!tick())return;
    if(mode===0){if(performance.now()<t.readyAt||t.y<-size*.6||t.y>height-8)return;burst(t);if(point(image)&&!ended){feedback.textContent='¡A salvo! Escapados: '+misses+' de '+allowedMisses+'.';drop(t,!motion);paint(0);}}
    else if(active===i||(previousActive===i&&performance.now()<=graceUntil)){if(point(image)&&!ended){changeLight();feedback.textContent='¡Bien! Buscá la siguiente luz.';}}
    else{deadline-=1000;feedback.textContent='Esa luz no brillaba: un segundo menos.';tick();}
   });
  }
  paint=dt=>{
   targets.forEach((t,i)=>{
    const x=mode===0?(i+.5)*width/count-size/2:(i%3+.5)*width/3-size/2;
    if(ended)return;
    if(mode===0&&motion){t.y+=t.speed*dt;if(t.y>height){misses++;game.dataset.misses=String(misses);if(misses>allowedMisses){finish(false,'Se escaparon '+misses+' adornos; el límite era '+allowedMisses+'. Podés reintentar.');return;}feedback.textContent='Escapados: '+misses+' de '+allowedMisses+'.';drop(t);}}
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
 game.append(feedback);feedback.textContent=mode===0?'Escapados: 0 de 10.':mode===2?'Solo perdés si se termina el tiempo.':'';label();tick();ticker=setInterval(tick,100);
 listen(document,'visibilitychange',()=>{
  if(document.hidden){if(pausedAt===null)pausedAt=performance.now();cancelAnimationFrame(raf);raf=0;clearInterval(ticker);ticker=0;}
  else if(pausedAt!==null){const elapsed=performance.now()-pausedAt;deadline+=elapsed;shiftPause(elapsed);pausedAt=null;lastSecond=-1;tick();if(!ended)ticker=setInterval(tick,100);resumeFrames();}
 });
 return Object.freeze({stop(){if(!live)return;live=false;ended=true;release();game.querySelectorAll('button').forEach(b=>b.disabled=true);}});
}
function run(type,options={}){
 const mode=((Number(type)||0)%11+11)%11;if(mode===6||mode>=8)return runRound(mode,options);
 const {container,onFinish}=options;let live=true,current=null,stage=0,score=0,bonus=0,settled=false;
 const goals=mode===7?[12,20,24]:GOALS[mode],goal=goals.reduce((a,b)=>a+b,0);
 function begin(){if(!live)return;current?.stop();let delivered=false;current=runRound(mode,{...options,level:stage,onFinish(result){
  if(!live||delivered||settled)return;delivered=true;score+=Math.min(goals[stage],Math.max(0,result.score));bonus+=result.bonus||0;
  if(!result.won||stage===2){settled=true;onFinish?.({...result,score,goal,bonus:result.won?Math.min(400,bonus):0});return;}
  stage++;const panel=document.createElement('div');panel.className='game-level-clear';const h=document.createElement('h3');h.textContent='¡Nivel '+stage+' superado!';const p=document.createElement('p');p.textContent='El nivel '+(stage+1)+' tiene más objetivos y mayor dificultad.';const b=document.createElement('button');b.type='button';b.className='primary';b.textContent='Empezar nivel '+(stage+1);b.onclick=()=>{b.disabled=true;begin();};panel.append(root.NavidadGameArt?root.NavidadGameArt.sprite(['tree','snowman','hat'][stage-1]):document.createElement('span'),h,p,b);container.replaceChildren(panel);b.focus?.({preventScroll:true});
 }});}
 begin();return Object.freeze({stop(){if(!live)return;live=false;current?.stop();}});
}
root.NavidadGames=Object.freeze({run,runRound,titles});
})(window);
