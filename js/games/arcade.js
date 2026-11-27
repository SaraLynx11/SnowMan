/* Two small canvas games. One animation clock, no layout reads in frames. */
(function(root){
'use strict';
function run(mode,{container,onFinish,motion=true}={}){
 const pong=mode===6,goal=pong?3:12,duration=pong?32000:30000;
 let live=true,ended=false,started=false,raf=0,callbackTimer=0,pausedAt=null,last=0,deadline=0,second=-1,score=0;
 let width=400,height=260,dpr=1,left=false,right=false,firing=false,lives=3,lastShot=-1000,nextEnemyShot=0,invulnerable=0,direction=1;
 const disposers=[],shots=[],enemyShots=[],enemies=[],sparks=[];
 const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
 const game=el('div','n4g n4a n4g-mode-'+mode),status=el('div','n4g-status'),scoreText=el('span','n4g-score'),time=el('span','n4g-time');
 const track=el('div','n4g-time-track'),fill=el('div','n4g-time-fill'),instruction=el('p','n4g-instruction'),arena=el('div','n4a-arena'),canvas=el('canvas','n4a-canvas'),start=el('button','primary n4a-start','Empezar reto'),feedback=el('p','n4a-caption');
 game.dataset.mode=String(mode);arena.tabIndex=0;arena.setAttribute('role','application');arena.setAttribute('aria-label',pong?'Barra y pelota. Mové con el dedo, el mouse o las flechas.':'Nave espacial. Mové con el dedo, el mouse o las flechas y dispará manteniendo pulsado o con Espacio.');
 scoreText.setAttribute('aria-live','polite');feedback.setAttribute('aria-live','polite');start.type='button';
 instruction.textContent=pong?'Devolvé la pelota tres veces después de que toque el borde superior. Mové la barra con el dedo, el mouse o las flechas; evitá que caiga por abajo.':'Eliminá los doce aliens. Mové la nave con el dedo, el mouse o las flechas. Mantené pulsado para disparar, o usá Espacio. Tenés tres vidas.';
 status.append(scoreText,time);track.append(fill);arena.append(canvas,start);game.append(status,track,instruction,arena,feedback);container.replaceChildren(game);
 const ctx=canvas.getContext('2d'),player={x:200,y:238},ball={x:200,y:130,vx:110,vy:-220,armed:false};
 const random=n=>{const a=new Uint32Array(1);if(root.crypto?.getRandomValues){root.crypto.getRandomValues(a);return a[0]%n;}return Math.floor(Math.random()*n);};
 function listen(target,event,fn,options){target.addEventListener(event,fn,options);disposers.push(()=>target.removeEventListener(event,fn,options));}
 function label(){scoreText.textContent=score+' / '+goal+(pong?' devoluciones':' aliens · '+lives+' vidas');game.dataset.score=String(score);}
 function release(){cancelAnimationFrame(raf);raf=0;clearTimeout(callbackTimer);callbackTimer=0;disposers.splice(0).forEach(off=>off());}
 function finish(won){if(!live||ended)return;ended=true;release();game.dataset.ended='true';game.classList.add(won?'is-won':'is-finished');feedback.textContent=won?'¡Reto superado!':'Podés volver a intentarlo ahora.';start.disabled=true;callbackTimer=setTimeout(()=>{callbackTimer=0;if(live)onFinish?.({won,score,goal,type:mode});},90);}
 function point(){score++;label();if(score>=goal)finish(true);}
 function measure(){
  const oldWidth=width,oldHeight=height;width=arena.clientWidth||400;height=arena.clientHeight||260;dpr=Math.min(2,root.devicePixelRatio||1);
  canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);
  player.x=player.x/oldWidth*width;player.y=height-22;ball.x=ball.x/oldWidth*width;ball.y=ball.y/oldHeight*height;
  for(const group of [enemies,shots,enemyShots,sparks])for(const o of group){o.x=o.x/oldWidth*width;o.y=o.y/oldHeight*height;}
  draw(performance.now());
 }
 function reset(){
  player.x=width/2;player.y=height-22;ball.x=width/2;ball.y=height*.55;ball.vx=(random(2)?1:-1)*width*.3;ball.vy=-height*.94;ball.armed=false;
  const spacing=Math.min(70,(width-48)/4),origin=(width-spacing*3)/2;for(let row=0;row<3;row++)for(let col=0;col<4;col++)enemies.push({x:origin+col*spacing,y:30+row*36,alive:true,row});
 }
 function movePointer(e){if(!started||ended||!live)return;const r=arena.getBoundingClientRect();player.x=Math.max(18,Math.min(width-18,(e.clientX-r.left)*width/r.width));}
 function fireShot(now){if(pong||!started||ended||now-lastShot<210||shots.length>=8)return;shots.push({x:player.x,y:player.y-14});lastShot=now;}
 listen(arena,'pointerdown',e=>{if(!started||ended||e.button!==0||e.isPrimary===false)return;if(e.cancelable)e.preventDefault();arena.focus({preventScroll:true});movePointer(e);firing=true;fireShot(performance.now());try{arena.setPointerCapture?.(e.pointerId);}catch{}});
 listen(arena,'pointermove',e=>{if(e.pointerType==='touch'&&!firing)return;movePointer(e);});
 for(const event of ['pointerup','pointercancel','lostpointercapture'])listen(arena,event,()=>{firing=false;});
 listen(arena,'keydown',e=>{if(!started||ended)return;if(e.key==='ArrowLeft'||e.key==='a'){left=true;player.x=Math.max(18,player.x-6);e.preventDefault();}if(e.key==='ArrowRight'||e.key==='d'){right=true;player.x=Math.min(width-18,player.x+6);e.preventDefault();}if(e.key===' '){firing=true;fireShot(performance.now());e.preventDefault();}});
 listen(document,'keyup',e=>{if(e.key==='ArrowLeft'||e.key==='a')left=false;if(e.key==='ArrowRight'||e.key==='d')right=false;if(e.key===' ')firing=false;});
 listen(arena,'blur',()=>{left=false;right=false;firing=false;});
 function advancePong(dt){
  const radius=7,paddle=Math.max(64,Math.min(94,width*.23)),previousY=ball.y;
  player.x=Math.max(paddle/2,Math.min(width-paddle/2,player.x));ball.x+=ball.vx*dt;ball.y+=ball.vy*dt;
  if(ball.x<radius){ball.x=radius;ball.vx=Math.abs(ball.vx);}else if(ball.x>width-radius){ball.x=width-radius;ball.vx=-Math.abs(ball.vx);}
  if(ball.y<radius){ball.y=radius;ball.vy=Math.abs(ball.vy);ball.armed=true;feedback.textContent='¡Volvé a atraparla con la barra!';}
  if(ball.vy>0&&previousY+radius<=player.y&&ball.y+radius>=player.y&&Math.abs(ball.x-player.x)<=paddle/2+radius){
   ball.y=player.y-radius;ball.vx=Math.max(-width*.75,Math.min(width*.75,(ball.x-player.x)/(paddle/2)*220));ball.vy=-Math.min(360,Math.max(180,Math.abs(ball.vy)*1.07));if(ball.armed){ball.armed=false;point();if(!ended)feedback.textContent='¡Bien! Devoluciones: '+score+' de tres.';}
  }
  if(ball.y>height+radius)finish(false);
 }
 function burst(x,y){if(!motion)return;for(let i=0;i<6;i++)sparks.push({x,y,vx:(i%3-1)*55,vy:-45+Math.floor(i/3)*80,life:.3});}
 function advanceAliens(dt,now){
  if(firing)fireShot(now);
  const alive=enemies.filter(e=>e.alive),speed=23+score*1.4;
  for(const e of alive)e.x+=direction*speed*dt;
  if(alive.some(e=>e.x<17||e.x>width-17)){direction*=-1;for(const e of alive){e.x=Math.max(17,Math.min(width-17,e.x));e.y+=9;}}
  if(now>=nextEnemyShot&&alive.length&&enemyShots.length<6){const e=alive[random(alive.length)];enemyShots.push({x:e.x,y:e.y+12});nextEnemyShot=now+850;}
  for(let i=shots.length-1;i>=0;i--){const b=shots[i];b.y-=365*dt;const target=alive.find(e=>e.alive&&Math.abs(e.x-b.x)<16&&Math.abs(e.y-b.y)<14);if(target){target.alive=false;shots.splice(i,1);burst(target.x,target.y);point();if(ended)return;}else if(b.y<-8)shots.splice(i,1);}
  for(let i=enemyShots.length-1;i>=0;i--){const b=enemyShots[i];b.y+=(125+score*2)*dt;if(Math.abs(b.x-player.x)<17&&Math.abs(b.y-player.y)<14){enemyShots.splice(i,1);if(now>=invulnerable){lives--;invulnerable=now+1200;label();feedback.textContent='Escudos restantes: '+lives;if(lives===0){finish(false);return;}}}else if(b.y>height+8)enemyShots.splice(i,1);}
  if(alive.some(e=>e.alive&&e.y>player.y-28))finish(false);
  for(let i=sparks.length-1;i>=0;i--){const p=sparks[i];p.x+=p.vx*dt;p.y+=p.vy*dt;p.life-=dt;if(p.life<=0)sparks.splice(i,1);}
 }
 const alienPixels=['001000100','000101000','001111100','011010110','111111111','101111101','101000101','000110000'];
 function draw(now){
  ctx.clearRect(0,0,width,height);ctx.fillStyle='#0d2033';ctx.fillRect(0,0,width,height);
  ctx.fillStyle='#d9d2aa66';for(let i=0;i<28;i++){const x=(i*73+19)%width,y=(i*47+13)%(height-30);ctx.fillRect(x,y,1.3,1.3);}
  if(pong){
   ctx.strokeStyle='#b7955755';ctx.setLineDash([4,7]);ctx.beginPath();ctx.moveTo(0,height/2);ctx.lineTo(width,height/2);ctx.stroke();ctx.setLineDash([]);
   ctx.fillStyle='#e8c380';const paddle=Math.max(64,Math.min(94,width*.23));ctx.fillRect(player.x-paddle/2,player.y,paddle,8);ctx.fillStyle='#ffefc9';ctx.fillRect(player.x-paddle/2+4,player.y,paddle-8,2);
   ctx.beginPath();ctx.fillStyle='#fff0bb';ctx.arc(ball.x,ball.y,7,0,Math.PI*2);ctx.fill();
  }else{
   for(const e of enemies)if(e.alive){ctx.fillStyle=['#e2cf83','#abd8b0','#8fc9dd'][e.row];for(let y=0;y<alienPixels.length;y++)for(let x=0;x<alienPixels[y].length;x++)if(alienPixels[y][x]==='1')ctx.fillRect(e.x+(x-4)*2.7,e.y+(y-4)*2.7,2.7,2.7);}
   if(now>=invulnerable||Math.floor(now/90)%2===0){ctx.fillStyle='#eac88c';ctx.beginPath();ctx.moveTo(player.x,player.y-13);ctx.lineTo(player.x+17,player.y+9);ctx.lineTo(player.x,player.y+3);ctx.lineTo(player.x-17,player.y+9);ctx.closePath();ctx.fill();ctx.fillStyle='#a9dbf1';ctx.fillRect(player.x-3,player.y-3,6,7);}
   ctx.fillStyle='#fff0b5';for(const b of shots)ctx.fillRect(b.x-2,b.y-6,4,10);ctx.fillStyle='#ed92af';for(const b of enemyShots)ctx.fillRect(b.x-2,b.y-4,4,9);
   for(const p of sparks){ctx.globalAlpha=Math.max(0,p.life/.3);ctx.fillStyle='#ffe1a0';ctx.fillRect(p.x,p.y,3,3);}ctx.globalAlpha=1;
  }
 }
 function frame(now){
  if(!live||ended||!started||pausedAt!==null)return;const dt=Math.min(.034,Math.max(0,(now-last)/1000));last=now;
  const remaining=Math.max(0,deadline-now),s=Math.ceil(remaining/1000);if(s!==second){second=s;time.textContent=s+' s';}fill.style.transform='scaleX('+(remaining/duration)+')';
  if(remaining===0){finish(false);return;}player.x=Math.max(18,Math.min(width-18,player.x+((right?1:0)-(left?1:0))*340*dt));
  if(pong)advancePong(dt);else advanceAliens(dt,now);draw(now);if(!ended)raf=requestAnimationFrame(frame);
 }
 listen(start,'click',()=>{if(!live||started)return;started=true;start.hidden=true;const now=performance.now();deadline=now+duration;nextEnemyShot=now+1000;last=now;feedback.textContent=pong?'La pelota ya está en juego.':'¡Defendé la Navidad!';arena.focus({preventScroll:true});raf=requestAnimationFrame(frame);});
 listen(document,'visibilitychange',()=>{if(!started||ended)return;if(document.hidden){pausedAt=performance.now();cancelAnimationFrame(raf);raf=0;left=false;right=false;firing=false;}else if(pausedAt!==null){const elapsed=performance.now()-pausedAt;deadline+=elapsed;lastShot+=elapsed;nextEnemyShot+=elapsed;invulnerable+=elapsed;pausedAt=null;last=performance.now();raf=requestAnimationFrame(frame);}});
 if(typeof ResizeObserver==='function'){const observer=new ResizeObserver(measure);observer.observe(arena);disposers.push(()=>observer.disconnect());}else listen(root,'resize',measure);
 measure();reset();draw(performance.now());label();time.textContent=Math.round(duration/1000)+' s';feedback.textContent='Cuando estés listo, empezá el reto.';
 return Object.freeze({stop(){if(!live)return;live=false;ended=true;release();}});
}
root.NavidadArcade=Object.freeze({run});
})(window);
