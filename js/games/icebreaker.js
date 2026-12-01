/* Ice physics and rendering stay local. No images, requests or extra libraries. */
(function(root){
'use strict';
const LEVELS=Object.freeze([
 Object.freeze({cols:5,rows:2,speed:1.05,paddle:.28,seconds:80}),
 Object.freeze({cols:6,rows:3,speed:1.35,paddle:.24,seconds:100}),
 Object.freeze({cols:7,rows:3,speed:1.65,paddle:.20,seconds:120})
]);
const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
function createEngine({width=400,height=260}={}){
 const s={width,height,level:0,lives:2,phase:'ready',remaining:80000,elapsed:0,broken:0,totalBroken:0,total:0,shield:false,wideUntil:0,smallUntil:0,immuneUntil:0,blocks:[],drops:[],events:[],ball:{x:0,y:0,vx:0,vy:0,r:5},player:{x:width/2,y:height-20},paddle:80};
 function sizes(){const spec=LEVELS[s.level];s.ball.r=clamp(s.width*.014,4,6);s.player.y=s.height-20;s.paddle=clamp(s.width*spec.paddle,54,108)*(s.elapsed<s.wideUntil?1.45:s.elapsed<s.smallUntil?.68:1);s.player.x=clamp(s.player.x,s.paddle/2,s.width-s.paddle/2);}
 function geometry(){const {cols}=LEVELS[s.level],gap=4,margin=12,w=(s.width-margin*2-gap*(cols-1))/cols,h=clamp(s.height*.075,12,22);for(const b of s.blocks){b.x=margin+b.col*(w+gap);b.y=23+b.row*(h+5);b.w=w;b.h=h;}}
 function serve(){sizes();s.phase='ready';s.ball.x=s.player.x;s.ball.y=s.player.y-s.ball.r-4;s.ball.vx=0;s.ball.vy=0;}
 function build(){
  const spec=LEVELS[s.level];s.broken=0;s.total=spec.cols*spec.rows;s.remaining=spec.seconds*1000;s.drops=[];s.wideUntil=0;s.smallUntil=0;s.blocks=[];
  const gifts=['wide',null,'shield',null,'snow',null,'heart',null,'shrink',null];
  for(let row=0;row<spec.rows;row++)for(let col=0;col<spec.cols;col++){
   const index=row*spec.cols+col,hp=s.level===0?1:s.level===1?(row===0?2:1):(row===0?3:2);
   s.blocks.push({row,col,hp,maxHp:hp,drop:gifts[(index+s.level*2)%gifts.length]});
  }
  geometry();serve();
 }
 function event(type,extra={}){s.events.push({type,...extra});}
 function speed(){return Math.max(160,s.height*.86)*LEVELS[s.level].speed*(1+s.broken*.006);}
 function start(){
  if(s.phase==='between'){s.level++;build();}
  if(s.phase!=='ready')return;
  sizes();s.phase='playing';const v=speed();s.ball.x=s.player.x;s.ball.y=s.player.y-s.ball.r-4;s.ball.vx=v*.34*(s.level%2?-1:1);s.ball.vy=-Math.sqrt(v*v-s.ball.vx*s.ball.vx);event('launch');
 }
 function damage(from){
  if(s.elapsed<s.immuneUntil)return;
  if(s.shield){s.shield=false;s.immuneUntil=s.elapsed+800;event('protected');return;}
  s.lives--;s.immuneUntil=s.elapsed+1300;event('damage',{from});if(s.lives<=0)s.phase='lost';
 }
 function missed(){damage('ball');s.drops=[];if(s.phase!=='lost')serve();}
 function spawn(block){
  if(!block.drop||s.drops.length>=4||(block.drop==='snow'&&s.drops.some(d=>d.kind==='snow')))return;
  const radius=block.drop==='snow'?s.width*.24:10;
  s.drops.push({kind:block.drop,x:clamp(block.x+block.w/2,radius,s.width-radius),y:block.y+block.h/2,r:radius,angle:0});
 }
 function hit(block){
  block.hp--;event('chip',{x:block.x+block.w/2,y:block.y+block.h/2,kind:block.drop});
  if(block.hp>0)return;
  s.broken++;s.totalBroken++;spawn(block);event('break',{kind:block.drop});
  if(s.broken===s.total){s.drops=[];s.phase=s.level===2?'won':'between';event(s.phase);}
 }
 function collect(drop){
  switch(drop.kind){
   case 'wide':s.wideUntil=s.elapsed+10000;s.smallUntil=0;break;
   case 'shield':s.shield=true;break;
   case 'heart':s.lives=Math.min(3,s.lives+1);break;
   case 'shrink':s.smallUntil=s.elapsed+8000;s.wideUntil=0;break;
   case 'snow':damage('snow');break;
  }
  event('drop',{kind:drop.kind});sizes();
 }
 function step(seconds){
  s.events=[];if(s.phase!=='playing')return;
  const elapsed=clamp(seconds,0,1);s.elapsed+=elapsed*1000;s.remaining=Math.max(0,s.remaining-elapsed*1000);sizes();
  if(s.remaining===0){s.phase='lost';event('timeout');return;}
  const ball=s.ball,travel=Math.hypot(ball.vx,ball.vy)*Math.min(elapsed,.06),steps=Math.max(1,Math.ceil(travel/(ball.r*.65))),dt=Math.min(elapsed,.06)/steps;
  for(let tick=0;tick<steps&&s.phase==='playing';tick++){
   const ox=ball.x,oy=ball.y;ball.x+=ball.vx*dt;ball.y+=ball.vy*dt;
   if(ball.x<ball.r){ball.x=ball.r;ball.vx=Math.abs(ball.vx);}else if(ball.x>s.width-ball.r){ball.x=s.width-ball.r;ball.vx=-Math.abs(ball.vx);}
   if(ball.y<ball.r){ball.y=ball.r;ball.vy=Math.abs(ball.vy);}
   for(const b of s.blocks){
    if(!b.hp)continue;const nx=clamp(ball.x,b.x,b.x+b.w),ny=clamp(ball.y,b.y,b.y+b.h);
    if((ball.x-nx)**2+(ball.y-ny)**2>ball.r**2)continue;
    if(ox+ball.r<=b.x||ox-ball.r>=b.x+b.w){ball.vx=-ball.vx;ball.x=ox;}else{ball.vy=-ball.vy;ball.y=oy;}
    hit(b);break;
   }
   if(s.phase!=='playing')break;
   if(ball.vy>0&&oy+ball.r<=s.player.y&&ball.y+ball.r>=s.player.y&&Math.abs(ball.x-s.player.x)<=s.paddle/2+ball.r){
    ball.y=s.player.y-ball.r;const offset=clamp((ball.x-s.player.x)/(s.paddle/2),-.9,.9),v=speed();ball.vx=Math.sin(offset*1.08)*v;
    if(Math.abs(ball.vx)<v*.18)ball.vx=v*.18*(ball.vx<0?-1:1);ball.vy=-Math.sqrt(Math.max(1,v*v-ball.vx*ball.vx));
   }
   if(ball.y-ball.r>s.height){missed();break;}
  }
  if(s.phase!=='playing')return;
  for(let i=s.drops.length-1;i>=0;i--){
   const d=s.drops[i],oldY=d.y;d.y+=(d.kind==='snow'?s.height*.43:76+s.level*17)*Math.min(elapsed,.06);d.angle+=Math.min(elapsed,.06)*.6;
   const contact=d.kind==='snow'?d.r*.7:d.r;
   if(oldY-contact<=s.player.y+8&&d.y+contact>=s.player.y&&Math.abs(d.x-s.player.x)<s.paddle/2+contact){s.drops.splice(i,1);collect(d);if(s.phase==='lost')break;}
   else if(d.y-d.r>s.height)s.drops.splice(i,1);
  }
 }
 function move(x){sizes();s.player.x=clamp(x,s.paddle/2,s.width-s.paddle/2);if(s.phase==='ready'){s.ball.x=s.player.x;s.ball.y=s.player.y-s.ball.r-4;}}
 function resize(w,h){const sx=w/s.width,sy=h/s.height;s.width=w;s.height=h;s.player.x*=sx;s.ball.x*=sx;s.ball.y*=sy;s.ball.vx*=sx;s.ball.vy*=sy;for(const d of s.drops){d.x*=sx;d.y*=sy;d.r=d.kind==='snow'?w*.24:10;}geometry();sizes();if(s.phase==='ready')serve();}
 build();return Object.freeze({state:s,start,step,move,resize});
}

function run({container,onFinish,motion=true}={}){
 const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
 const game=el('div','n4g n4a n4i n4g-mode-6'),status=el('div','n4g-status'),scoreText=el('span','n4g-score'),time=el('span','n4g-time'),track=el('div','n4g-time-track'),fill=el('div','n4g-time-fill');
 const instruction=el('p','n4g-instruction','Rompé el hielo en tres niveles. Verde ayuda; violeta perjudica. Esquivá el copo gigante: quita una vida.'),arena=el('div','n4a-arena n4i-arena'),canvas=el('canvas','n4a-canvas'),start=el('button','primary n4a-start','Empezar nivel 1'),feedback=el('p','n4a-caption','Mové la barra con el dedo, el mouse o las flechas.');
 game.dataset.mode='6';arena.tabIndex=0;arena.setAttribute('role','application');arena.setAttribute('aria-label','Rompehielos. Mové la barra con el dedo, el mouse o las flechas. Completá tres niveles y esquivá los copos gigantes.');scoreText.setAttribute('aria-live','polite');feedback.setAttribute('aria-live','polite');start.type='button';
 status.append(scoreText,time);track.append(fill);arena.append(canvas,start);game.append(status,track,instruction,arena,feedback);container.replaceChildren(game);
 const engine=createEngine(),s=engine.state,ctx=canvas.getContext('2d'),listeners=[],particles=[],trail=[];
 let live=true,ended=false,raf=0,callback=0,last=0,paused=false,left=false,right=false,dragging=false,shown='',renderedStatus='',shownSecond=-1;
 const listen=(target,event,fn,options)=>{target.addEventListener(event,fn,options);listeners.push(()=>target.removeEventListener(event,fn,options));};
 function clear(){cancelAnimationFrame(raf);raf=0;clearTimeout(callback);callback=0;listeners.splice(0).forEach(off=>off());}
 function finish(){if(ended||!live)return;ended=true;clear();start.hidden=true;game.dataset.ended='true';game.classList.add(s.phase==='won'?'is-won':'is-finished');feedback.textContent=s.phase==='won'?'¡Los tres niveles están completos!':s.remaining===0?'Se terminó el tiempo. Podés reintentar ahora.':'Te quedaste sin vidas. Podés reintentar ahora.';callback=setTimeout(()=>{callback=0;if(live)onFinish?.({won:s.phase==='won',score:s.totalBroken,goal:49,type:6});},90);}
 function update(){
  const text='Nivel '+(s.level+1)+'/3 · '+s.lives+(s.lives===1?' vida':' vidas')+' · '+s.broken+'/'+s.total;
  if(text!==renderedStatus){scoreText.textContent=text;renderedStatus=text;game.dataset.score=String(s.totalBroken);game.dataset.level=String(s.level+1);game.dataset.lives=String(s.lives);}
  const second=Math.ceil(s.remaining/1000);if(second!==shownSecond){shownSecond=second;time.textContent=second+' s';}fill.style.transform='scaleX('+(s.remaining/(LEVELS[s.level].seconds*1000))+')';
  if(s.phase!==shown){shown=s.phase;start.hidden=s.phase==='playing'||s.phase==='won'||s.phase==='lost';start.textContent=s.phase==='between'?'Empezar nivel '+(s.level+2):s.totalBroken?'Relanzar pelota':'Empezar nivel 1';
   if(s.phase==='between')feedback.textContent='¡Nivel '+(s.level+1)+' superado! El siguiente tiene hielo más resistente.';
   if(s.phase==='ready'&&s.totalBroken)feedback.textContent='Conservás los bloques rotos. Relanzá la pelota para seguir.';
  }
  for(const e of s.events){
   if(e.type==='chip'&&motion)for(let i=0;i<5&&particles.length<80;i++)particles.push({x:e.x,y:e.y,vx:(i-2)*28,vy:-35+(i%2)*50,life:.32});
   if(e.type==='damage')feedback.textContent=e.from==='snow'?'¡Te alcanzó el copo gigante! Perdiste una vida.':'Se cayó la pelota. Perdiste una vida.';
   if(e.type==='protected')feedback.textContent='¡El escudo absorbió el golpe!';
   if(e.type==='drop'&&e.kind!=='snow')feedback.textContent=({wide:'Barra ancha durante 10 segundos.',shield:'Escudo listo: protege de un golpe.',heart:'Recuperaste una vida.',shrink:'Barra pequeña durante 8 segundos.'})[e.kind];
  }
  s.events=[];
 }
 function roundRect(x,y,w,h,r){ctx.beginPath();ctx.roundRect(x,y,w,h,r);}
 function snowflake(x,y,r,angle=0){ctx.beginPath();for(let i=0;i<6;i++){const a=angle+i*Math.PI/3,c=Math.cos(a),sn=Math.sin(a);ctx.moveTo(x,y);ctx.lineTo(x+c*r,y+sn*r);for(const q of [-1,1]){const b=a+q*.65;ctx.moveTo(x+c*r*.62,y+sn*r*.62);ctx.lineTo(x+c*r*.62-Math.cos(b)*r*.28,y+sn*r*.62-Math.sin(b)*r*.28);}}ctx.stroke();}
 function icon(kind,x,y,r){
  ctx.strokeStyle='#edffff';ctx.lineWidth=1.7;ctx.fillStyle='#edffff';
  if(kind==='snow'){snowflake(x,y,r);return;}
  ctx.beginPath();if(kind==='shield'){ctx.moveTo(x-r*.6,y-r*.65);ctx.lineTo(x+r*.6,y-r*.65);ctx.lineTo(x+r*.5,y+r*.2);ctx.lineTo(x,y+r*.7);ctx.lineTo(x-r*.5,y+r*.2);ctx.closePath();ctx.stroke();}
  else if(kind==='heart'){ctx.moveTo(x,y+r*.7);ctx.bezierCurveTo(x-r*1.5,y-r*.3,x-r*.6,y-r*1.2,x,y-r*.4);ctx.bezierCurveTo(x+r*.6,y-r*1.2,x+r*1.5,y-r*.3,x,y+r*.7);ctx.fill();}
  else{ctx.moveTo(x-r*.6,y);ctx.lineTo(x+r*.6,y);if(kind==='wide'){ctx.moveTo(x,y-r*.6);ctx.lineTo(x,y+r*.6);}ctx.stroke();}
 }
 function draw(now){
  const w=s.width,h=s.height,bg=ctx.createLinearGradient(0,0,w,h);bg.addColorStop(0,'#0a263d');bg.addColorStop(.55,'#123f57');bg.addColorStop(1,'#10253d');ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);
  ctx.fillStyle='#b8edff40';for(let i=0;i<26;i++)ctx.fillRect((i*73+19)%w,(i*47+13)%(h-24),1.2,1.2);
  ctx.fillStyle='#8adfff0b';ctx.beginPath();ctx.moveTo(0,h);ctx.lineTo(0,h*.8);ctx.lineTo(w*.23,h*.52);ctx.lineTo(w*.43,h*.76);ctx.lineTo(w*.73,h*.47);ctx.lineTo(w,h*.72);ctx.lineTo(w,h);ctx.closePath();ctx.fill();
  for(const b of s.blocks){if(!b.hp)continue;const harmful=b.drop==='snow'||b.drop==='shrink',good=b.drop&&!harmful,gradient=ctx.createLinearGradient(b.x,b.y,b.x,b.y+b.h);gradient.addColorStop(0,harmful?'#bc9feb':good?'#a3eed8':'#c7efff');gradient.addColorStop(1,harmful?'#725bb1':good?'#348e8c':'#548faf');ctx.fillStyle=gradient;ctx.strokeStyle=harmful?'#d9afff':good?'#a6ffcf':'#e3faffaa';ctx.lineWidth=1;
   if(!root.NavidadGameArt?.draw(ctx,'ice',b.x,b.y,b.w,b.h)){roundRect(b.x,b.y,b.w,b.h,3);ctx.fill();ctx.stroke();}else{ctx.fillStyle=harmful?'#9862dc55':good?'#52dca455':'#ffffff00';ctx.fillRect(b.x,b.y,b.w,b.h);ctx.strokeRect(b.x,b.y,b.w,b.h);}
   ctx.fillStyle='#ffffff50';ctx.fillRect(b.x+4,b.y+3,Math.max(1,b.w-8),2);
   if(b.hp>1){ctx.fillStyle='#17445f';for(let i=0;i<b.hp;i++)ctx.fillRect(b.x+4+i*4,b.y+b.h-4,2,2);}
   if(b.hp<b.maxHp){ctx.strokeStyle='#e7fbffb0';ctx.beginPath();ctx.moveTo(b.x+b.w*.3,b.y);ctx.lineTo(b.x+b.w*.55,b.y+b.h*.5);ctx.lineTo(b.x+b.w*.4,b.y+b.h);ctx.stroke();}
   if(b.drop)icon(b.drop,b.x+b.w*.5,b.y+b.h*.55,Math.min(5,b.h*.28));
  }
  if(motion){for(let i=0;i<trail.length;i++){const p=trail[i];ctx.globalAlpha=(i+1)/trail.length*.22;ctx.beginPath();ctx.fillStyle='#bdf8ff';ctx.arc(p.x,p.y,s.ball.r*.75,0,Math.PI*2);ctx.fill();}ctx.globalAlpha=1;}
  for(const d of s.drops){
   const bad=d.kind==='snow'||d.kind==='shrink';if(d.kind==='snow'){ctx.strokeStyle='#d9eeff';ctx.lineWidth=3;ctx.shadowColor='#8b8dff';ctx.shadowBlur=motion?12:0;if(!root.NavidadGameArt?.draw(ctx,'snow',d.x-d.r,d.y-d.r,d.r*2,d.r*2,d.angle))snowflake(d.x,d.y,d.r,d.angle);ctx.shadowBlur=0;}
   else{ctx.fillStyle=bad?'#7954ab':'#307f7b';ctx.strokeStyle=bad?'#d7b4ff':'#b4ffdf';roundRect(d.x-12,d.y-12,24,24,6);ctx.fill();ctx.stroke();icon(d.kind,d.x,d.y,8);}
  }
  for(const p of particles){ctx.globalAlpha=Math.max(0,p.life/.32);ctx.fillStyle='#d5f8ff';ctx.fillRect(p.x,p.y,3,3);}ctx.globalAlpha=1;
  if(s.elapsed>=s.immuneUntil||Math.floor(now/90)%2===0){ctx.fillStyle=s.elapsed<s.smallUntil?'#b7a0ee':'#b5edff';ctx.shadowColor=s.shield?'#8affd8':'#99dcff';ctx.shadowBlur=motion?8:0;roundRect(s.player.x-s.paddle/2,s.player.y,s.paddle,8,4);ctx.fill();ctx.shadowBlur=0;ctx.fillStyle='#f0ffff';ctx.fillRect(s.player.x-s.paddle/2+5,s.player.y+1,s.paddle-10,2);}
  if(s.shield){ctx.strokeStyle='#a7ffe0';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(s.player.x,s.player.y+3,s.paddle/2+6,12,0,Math.PI,Math.PI*2);ctx.stroke();}
  ctx.shadowColor='#c3f6ff';ctx.shadowBlur=motion?10:0;ctx.beginPath();ctx.fillStyle='#f0feff';ctx.arc(s.ball.x,s.ball.y,s.ball.r,0,Math.PI*2);ctx.fill();ctx.shadowBlur=0;
 }
 function measure(){const width=arena.clientWidth||400,height=arena.clientHeight||260,dpr=Math.min(2,root.devicePixelRatio||1);canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);engine.resize(width,height);draw(performance.now());}
 function begin(){if(!live||ended||s.phase==='playing')return;engine.start();trail.length=0;last=performance.now();feedback.textContent='¡Rompé el hielo y cuidá tus vidas!';update();arena.focus({preventScroll:true});if(!raf&&!paused)raf=requestAnimationFrame(frame);}
 function move(e){const r=arena.getBoundingClientRect();engine.move((e.clientX-r.left)*s.width/r.width);if(s.phase!=='playing')draw(performance.now());}
 function frame(now){raf=0;if(!live||ended||paused)return;const dt=Math.max(0,(now-last)/1000);last=now;
  if(s.phase==='playing'){if(left||right)engine.move(s.player.x+((right?1:0)-(left?1:0))*s.width*1.1*Math.min(.05,dt));engine.step(dt);if(motion){trail.push({x:s.ball.x,y:s.ball.y});if(trail.length>7)trail.shift();}for(let i=particles.length-1;i>=0;i--){const p=particles[i];p.x+=p.vx*Math.min(.05,dt);p.y+=p.vy*Math.min(.05,dt);p.life-=dt;if(p.life<=0)particles.splice(i,1);}}
  update();draw(now);if(s.phase==='won'||s.phase==='lost'){finish();return;}if(s.phase==='playing')raf=requestAnimationFrame(frame);
 }
 listen(start,'click',begin);
 listen(arena,'pointerdown',e=>{if(e.target===start||e.button!==0||e.isPrimary===false||!live||ended)return;if(e.cancelable)e.preventDefault();dragging=true;move(e);arena.focus({preventScroll:true});try{arena.setPointerCapture?.(e.pointerId);}catch{}});
 listen(arena,'pointermove',e=>{if(e.pointerType!=='touch'||dragging)move(e);});
 for(const type of ['pointerup','pointercancel','lostpointercapture'])listen(arena,type,()=>dragging=false);
 listen(arena,'keydown',e=>{if(['ArrowLeft','ArrowRight','a','d',' ','Enter'].includes(e.key)){e.preventDefault();if(e.key===' '||e.key==='Enter')begin();else{left=e.key==='ArrowLeft'||e.key==='a';right=e.key==='ArrowRight'||e.key==='d';engine.move(s.player.x+(left?-6:6));}}});
 listen(document,'keyup',e=>{if(e.key==='ArrowLeft'||e.key==='a')left=false;if(e.key==='ArrowRight'||e.key==='d')right=false;});listen(arena,'blur',()=>{left=false;right=false;dragging=false;});
 listen(document,'visibilitychange',()=>{paused=!!document.hidden;cancelAnimationFrame(raf);raf=0;left=false;right=false;dragging=false;if(!paused&&live&&!ended&&s.phase==='playing'){last=performance.now();raf=requestAnimationFrame(frame);}});
 if(typeof ResizeObserver==='function'){const observer=new ResizeObserver(measure);observer.observe(arena);listeners.push(()=>observer.disconnect());}else listen(root,'resize',measure);
 measure();update();return Object.freeze({stop(){if(!live)return;live=false;ended=true;clear();}});
}
root.NavidadIcebreaker=Object.freeze({run,createEngine,levels:LEVELS});
})(window);
