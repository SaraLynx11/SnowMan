/* Three local winter challenges. A single pausable clock owns each session. */
(function(root){
'use strict';
const names=['tree','snowman','hat','candy','gift','snow','ice'];
const labels={tree:'árbol',snowman:'muñeco de nieve',hat:'gorro',gift:'regalo'};
function run(type,{container,onFinish,motion=true}={}){
 const shuffle=type===8,hunt=type===9,volley=type===10,goal=volley?35:5;
 const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
 const game=el('div','n4g n4a winter-game winter-mode-'+type),status=el('div','n4g-status'),scoreText=el('span','n4g-score'),timeText=el('span','n4g-time'),track=el('div','n4g-time-track'),fill=el('div','n4g-time-fill'),instruction=el('p','n4g-instruction');
 const arena=el('div','n4a-arena winter-arena'),canvas=el('canvas','n4a-canvas'),start=el('button','primary n4a-start','Empezar nivel 1'),feedback=el('p','n4a-caption'),targetPreview=el('div','winter-preview');
 status.append(scoreText,timeText);track.append(fill);arena.append(canvas,start);game.append(status,track,instruction,targetPreview,arena,feedback);container.replaceChildren(game);
 arena.tabIndex=0;arena.setAttribute('role','application');arena.setAttribute('aria-label',shuffle?'Cartas mezcladas. Seguí la carta indicada y elegila después de la mezcla.':hunt?'Linterna. Mové el dedo o el cursor para iluminar y tocá el regalo oculto. También podés usar flechas y Espacio.':'Duelo de nieve. Tocá directamente el copo cuando cruce a tu lado para devolverlo. Con teclado, presioná Espacio cuando llegue.');
 scoreText.setAttribute('aria-live','polite');feedback.setAttribute('aria-live','polite');start.type='button';game.dataset.mode=String(type);
 const ctx=canvas.getContext('2d'),listeners=[],cards=[],items=[],tasks=[];
 let live=true,ended=false,raf=0,callback=0,paused=false,last=0,clock=0,stage=0,score=0,lives=3,phase='ready',duration=0,deadline=0,bonus=0,shown='',shownSecond=-1;
 let width=400,height=260,deck=null,cardPhase='',shuffleAt=0,swapCount=0,target='tree',light={x:200,y:130},press=null,targetItem=null;
 let rally=0,flight='incoming',flightAt=0,targetX=336,targetY=100,ball={x:88,y:130},flightFrom={x:88,y:130};
 const random=n=>{const a=new Uint32Array(1);if(root.crypto?.getRandomValues){root.crypto.getRandomValues(a);return a[0]%n;}return Math.floor(Math.random()*n);};
 const listen=(node,event,fn,opts)=>{node.addEventListener(event,fn,opts);listeners.push(()=>node.removeEventListener(event,fn,opts));};
 function later(fn,ms){tasks.push({at:clock+ms,fn});}
 function release(){cancelAnimationFrame(raf);raf=0;clearTimeout(callback);callback=0;listeners.splice(0).forEach(off=>off());tasks.length=0;}
 function finish(won){if(!live||ended)return;ended=true;phase='ended';release();start.hidden=true;game.dataset.ended='true';game.classList.add(won?'is-won':'is-finished');feedback.textContent=won?'¡Los cinco niveles están completos!':'Podés volver a intentarlo ahora.';callback=setTimeout(()=>{callback=0;if(live)onFinish?.({won,score,goal,type,bonus:won?Math.min(400,bonus):0});},90);}
 function label(){const text='Nivel '+(stage+1)+'/5 · '+score+'/'+goal+(hunt?'':' · '+lives+(lives===1?' vida':' vidas'));if(text!==shown){shown=text;scoreText.textContent=text;}const sec=phase==='playing'?Math.ceil(Math.max(0,deadline-clock)/1000):Math.ceil(duration/1000);if(sec!==shownSecond){shownSecond=sec;timeText.textContent=sec+' s';}fill.style.transform='scaleX('+(phase==='playing'?Math.max(0,(deadline-clock)/duration):1)+')';game.dataset.score=String(score);game.dataset.level=String(stage+1);}
 function complete(){if(ended||phase!=='playing')return;if(!volley)score++;bonus+=Math.round(Math.max(0,deadline-clock)/1000);if(stage===4){label();finish(true);return;}stage++;phase='ready';tasks.length=0;start.hidden=false;start.textContent='Empezar nivel '+(stage+1);feedback.textContent='¡Nivel superado! El próximo es más difícil.';label();}
 function failLife(message){if(ended||phase!=='playing')return;lives--;feedback.textContent=message;if(lives<=0){label();finish(false);return;}if(shuffle){phase='ready';tasks.length=0;cardPhase='reveal';cards.forEach(c=>c.button.classList.remove('is-covered'));start.hidden=false;start.textContent='Volver a mezclar';}else nextFlight(message+' Te quedan '+lives+(lives===1?' vida.':' vidas.'));label();}
 function positionCards(){if(!deck)return;const step=deck.clientWidth/cards.length;for(const c of cards){c.button.style.width=Math.max(36,step-8)+'px';c.button.style.transform='translate3d('+(c.slot*step)+'px,0,0)';}}
 function buildCards(){
  if(deck)deck.remove();deck=el('div','shuffle-deck');arena.append(deck);cards.length=0;const count=stage<2?3:stage<4?4:5;target=['tree','snowman','hat','tree','snowman'][stage];
  targetPreview.replaceChildren(root.NavidadGameArt.sprite(target),el('span','', 'Encontrá el '+labels[target]));
  const pool=['tree','snowman','hat','candy','gift'];
  for(let i=0;i<count;i++){const button=el('button','shuffle-card'),kind=pool[i];button.type='button';button.append(root.NavidadGameArt.sprite(kind),el('span','shuffle-back','?'));button.setAttribute('aria-label','Elegir carta '+(i+1));deck.append(button);const card={kind,slot:i,button};cards.push(card);button.addEventListener('click',()=>chooseCard(card));}
  positionCards();cardPhase='show';shuffleAt=clock+1400;swapCount=0;feedback.textContent='Mirá bien dónde está el '+labels[target]+'.';
 }
 function chooseCard(card){if(phase!=='playing'||cardPhase!=='choose')return;cards.forEach(c=>c.button.classList.remove('is-covered'));cardPhase='reveal';if(card.kind===target){feedback.textContent='¡Lo encontraste!';complete();}else failLife('Esa no era. Mirá dónde estaba y volvé a mezclar.');}
 function tickCards(){
  if(cardPhase==='show'&&clock>=shuffleAt){cards.forEach(c=>c.button.classList.add('is-covered'));cardPhase='mix';shuffleAt=clock+500;return;}
  if(cardPhase!=='mix'||clock<shuffleAt)return;
  const swaps=4+stage*2;if(swapCount>=swaps){cardPhase='choose';feedback.textContent='Tu turno: ¿dónde quedó el '+labels[target]+'?';return;}
  const a=random(cards.length),b=(a+1+random(cards.length-1))%cards.length;[cards[a].slot,cards[b].slot]=[cards[b].slot,cards[a].slot];
  const speed=[620,500,390,300,230][stage];deck.style.setProperty('--shuffle-speed',(speed*.78)+'ms');positionCards();swapCount++;shuffleAt=clock+speed;
 }
 function buildHunt(){
  const cols=[7,8,9,10,11][stage],rows=[5,6,7,8,9][stage];items.length=0;const chosen=random(cols*rows);
  for(let i=0;i<cols*rows;i++){const row=Math.floor(i/cols),col=i%cols,cellW=width/cols,cellH=height/rows;
   const item={kind:i===chosen?'gift':names[random(4)],nx:(col+.5+(random(11)-5)*.018)/cols,ny:(row+.5+(random(11)-5)*.018)/rows,size:Math.max(20,Math.min(cellW,cellH)*.98),angle:(random(7)-3)*.1};items.push(item);if(i===chosen)targetItem=item;
  }
  light={x:width/2,y:height/2};targetPreview.replaceChildren(root.NavidadGameArt.sprite('gift'),el('span','','Buscá este regalo entre los adornos'));feedback.textContent='Mové la luz y tocá el regalo. Un error resta tres segundos.';
 }
 function inspect(){
  if(!hunt||phase!=='playing')return;const x=targetItem.nx*width,y=targetItem.ny*height;
  if(Math.hypot(light.x-x,light.y-y)<=Math.max(17,targetItem.size*.64)){feedback.textContent='¡Regalo encontrado!';complete();}
  else{deadline-=3000;feedback.textContent='Ahí no está. Tres segundos menos.';}
 }
 function nextFlight(message='Tocá el copo cuando cruce el bastón hacia tu lado.'){
  flight='incoming';flightAt=clock;targetX=width*(.70+random(17)/100);targetY=height*(.21+random(58)/100);flightFrom={x:width*.22,y:height*.5};ball={...flightFrom};feedback.textContent=message;
 }
 function receive(x,y){
  if(!volley||phase!=='playing'||flight==='return')return;
  if(ball.x<width*.52){feedback.textContent='Esperá a que el copo cruce a tu lado.';return;}
  const hitRadius=Math.max(28,Math.min(46,width*.12)-stage*1.5);
  if(Math.hypot(x-ball.x,y-ball.y)>hitRadius){feedback.textContent='Tocá directamente el copo para devolverlo.';return;}
  rally++;score++;flightFrom={...ball};flight='return';flightAt=clock;feedback.textContent='¡Bien! Devoluciones: '+rally+'/'+(5+stage);label();
 }
 function flightTime(){return Math.max(500,[1250,1100,960,840,740][stage]-rally*18);}
 function tickVolley(){
  const speed=flight==='return'?Math.max(330,flightTime()*.66):flightTime(),t=Math.min(1,(clock-flightAt)/speed);
  if(flight==='incoming'){ball={x:flightFrom.x+(targetX-flightFrom.x)*t,y:flightFrom.y+(targetY-flightFrom.y)*t-Math.sin(t*Math.PI)*height*.14};if(t>=1){flight='landing';flightAt=clock;}}
  else if(flight==='landing'){ball={x:targetX,y:targetY+(motion?Math.sin((clock-flightAt)/170)*2:0)};if(clock-flightAt>[1100,1000,900,820,740][stage])failLife('El copo cayó sin devolverlo.');}
  else{ball={x:flightFrom.x+(width*.22-flightFrom.x)*t,y:flightFrom.y+(height*.5-flightFrom.y)*t-Math.sin(t*Math.PI)*height*.12};if(t>=1){if(rally>=5+stage)complete();else nextFlight();}}
 }
 function begin(){
  if(!live||ended||phase==='playing')return;phase='playing';start.hidden=true;tasks.length=0;duration=(shuffle?[38,35,32,29,26][stage]:hunt?[40,36,33,30,27][stage]:[45,45,45,45,45][stage])*1000;deadline=clock+duration;
  if(shuffle){instruction.textContent='Seguí la carta indicada mientras se mezclan. Hay cinco niveles y tres vidas.';buildCards();}
  else if(hunt){instruction.textContent='Iluminá con el cursor o el dedo y tocá el regalo. La luz se achica en cada nivel.';buildHunt();}
  else{instruction.textContent='Tocá directamente el copo cuando llegue a tu lado para devolverlo. Los pases se aceleran en cada nivel.';targetPreview.replaceChildren();rally=0;nextFlight();}
  arena.focus({preventScroll:true});last=performance.now();label();if(!raf&&!paused)raf=requestAnimationFrame(frame);
 }
 function draw(){
  ctx.clearRect(0,0,width,height);const bg=ctx.createLinearGradient(0,0,width,height);bg.addColorStop(0,hunt?'#173d37':'#102d46');bg.addColorStop(1,hunt?'#071c23':'#112238');ctx.fillStyle=bg;ctx.fillRect(0,0,width,height);
  ctx.fillStyle='#e6f5ef1c';for(let i=0;i<40;i++)ctx.fillRect((i*73+17)%width,(i*41+7)%height,2,2);
  if(shuffle)return;
  if(hunt&&items.length){
   for(const item of items){const size=item.size;root.NavidadGameArt.draw(ctx,item.kind,item.nx*width-size/2,item.ny*height-size/2,size,size,item.angle);}
   const radius=Math.max(40,Math.min(width,height)*[.35,.31,.28,.25,.22][stage]),shade=ctx.createRadialGradient(light.x,light.y,radius*.15,light.x,light.y,radius);shade.addColorStop(0,'#00000000');shade.addColorStop(.62,'#02081220');shade.addColorStop(1,'#01050ff8');ctx.fillStyle=shade;ctx.fillRect(0,0,width,height);ctx.strokeStyle='#efdca36b';ctx.lineWidth=1;ctx.beginPath();ctx.arc(light.x,light.y,radius*.94,0,Math.PI*2);ctx.stroke();
  }
  if(volley){
   ctx.strokeStyle='#abdbdf38';ctx.setLineDash([3,6]);ctx.beginPath();ctx.moveTo(width*.5,0);ctx.lineTo(width*.5,height);ctx.stroke();ctx.setLineDash([]);
   const snowmanSize=Math.min(width*.30,height*.6),netSize=Math.min(height*.9,width*.4),snowSize=Math.max(34,Math.min(46,width*.11));
   const bob=motion&&phase==='playing'?Math.sin(clock/210)*1.5:0;
   root.NavidadGameArt.draw(ctx,'snowman',Math.round(width*.14-snowmanSize/2),Math.round(height*.5-snowmanSize/2+bob),snowmanSize,snowmanSize);
   root.NavidadGameArt.draw(ctx,'candy',Math.round(width*.5-netSize/2),Math.round((height-netSize)/2),netSize,netSize);
   if(!root.NavidadGameArt.draw(ctx,'snow',Math.round(ball.x-snowSize/2),Math.round(ball.y-snowSize/2),snowSize,snowSize)){ctx.fillStyle='#b1f9ff';ctx.beginPath();ctx.arc(ball.x,ball.y,12,0,Math.PI*2);ctx.fill();}
   ctx.fillStyle='#d8eaf2';ctx.font='11px system-ui';ctx.textAlign='center';ctx.fillText('TU LADO',width*.82,height-9);
  }
 }
 function measure(){const oldWidth=width,oldHeight=height;width=arena.clientWidth||400;height=arena.clientHeight||260;const dpr=Math.min(volley?3:2,root.devicePixelRatio||1);canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);ctx.imageSmoothingEnabled=false;if(volley){const sx=width/oldWidth,sy=height/oldHeight;ball={x:ball.x*sx,y:ball.y*sy};flightFrom={x:flightFrom.x*sx,y:flightFrom.y*sy};targetX*=sx;targetY*=sy;}positionCards();if(hunt&&items.length){const cell=Math.min(width/(7+stage),height/(5+stage));items.forEach(i=>i.size=Math.max(20,cell*.98));light.x=Math.min(width,light.x);light.y=Math.min(height,light.y);}draw();}
 function frame(now){raf=0;if(!live||ended||paused)return;const dt=Math.max(0,now-last);last=now;clock+=dt;
  for(let i=tasks.length-1;i>=0;i--)if(tasks[i].at<=clock){const task=tasks.splice(i,1)[0];task.fn();}
  if(phase==='playing'){if(clock>=deadline){finish(false);return;}if(shuffle)tickCards();if(volley)tickVolley();}
  label();draw();if(phase==='playing'&&!ended)raf=requestAnimationFrame(frame);
 }
 function pointer(e){const r=arena.getBoundingClientRect();return {x:(e.clientX-r.left)*width/r.width,y:(e.clientY-r.top)*height/r.height};}
 listen(start,'click',begin);
 listen(arena,'pointerdown',e=>{if(e.target===start||shuffle||phase!=='playing'||e.button!==0||e.isPrimary===false)return;const p=pointer(e);if(volley)receive(p.x,p.y);else{press={...p,id:e.pointerId};light=p;}if(e.cancelable)e.preventDefault();arena.focus({preventScroll:true});if(hunt)try{arena.setPointerCapture?.(e.pointerId);}catch{}});
 listen(arena,'pointermove',e=>{if(hunt&&phase==='playing'&&(e.pointerType!=='touch'||press))light=pointer(e);});
 listen(arena,'pointerup',e=>{if(!press||press.id!==e.pointerId)return;const p=pointer(e);if(hunt&&Math.hypot(p.x-press.x,p.y-press.y)<18){light=p;inspect();}press=null;});listen(arena,'pointercancel',()=>press=null);
 listen(arena,'keydown',e=>{if(shuffle)return;if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown',' ','Enter'].includes(e.key)){e.preventDefault();if(phase!=='playing'){if((e.key===' '||e.key==='Enter')&&!e.repeat)begin();return;}if(e.key===' '||e.key==='Enter'){if(e.repeat)return;if(hunt)inspect();else receive(ball.x,ball.y);}else{light.x=Math.max(0,Math.min(width,light.x+(e.key==='ArrowRight'?16:e.key==='ArrowLeft'?-16:0)));light.y=Math.max(0,Math.min(height,light.y+(e.key==='ArrowDown'?16:e.key==='ArrowUp'?-16:0)));}}});
 listen(document,'visibilitychange',()=>{paused=!!document.hidden;cancelAnimationFrame(raf);raf=0;press=null;if(!paused&&live&&!ended&&phase==='playing'){last=performance.now();raf=requestAnimationFrame(frame);}});
 if(typeof ResizeObserver==='function'){const observer=new ResizeObserver(measure);observer.observe(arena);listeners.push(()=>observer.disconnect());}else listen(root,'resize',measure);
 instruction.textContent=shuffle?'Recordá dónde está el árbol, el muñeco o el gorro y seguí la mezcla.':hunt?'Buscá el regalo con una linterna entre muchos adornos.':'Devolvé los copos al muñeco de nieve tocando a tiempo en tu lado.';feedback.textContent='Cinco niveles. Empezá cuando estés listo.';duration=40000;measure();label();
 return Object.freeze({stop(){if(!live)return;live=false;ended=true;release();}});
}
root.NavidadWinter=Object.freeze({run});
})(window);
