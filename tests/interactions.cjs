'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
class Clock{
 constructor(){this.now=0;this.next=0;this.jobs=new Map();this.frames=0;}
 set(fn,ms=0,interval=0){const id=++this.next;this.jobs.set(id,{fn,at:this.now+ms,interval});return id;}
 clear=id=>this.jobs.delete(id);
 advance(ms){const end=this.now+ms;for(let n=0;n<50000;n++){const next=[...this.jobs].filter(([,j])=>j.at<=end).sort((a,b)=>a[1].at-b[1].at)[0];if(!next)break;const [id,j]=next;this.now=j.at;if(j.interval)j.at+=j.interval;else this.jobs.delete(id);j.fn(this.now);}this.now=end;}
 raf=fn=>{this.frames++;return this.set(fn,16);};
}
class Events{
 constructor(){this.events=new Map();}
 addEventListener(k,fn){if(!this.events.has(k))this.events.set(k,new Set());this.events.get(k).add(fn);}
 removeEventListener(k,fn){this.events.get(k)?.delete(fn);}
 fire(k,data={}){const e={button:0,isPrimary:true,cancelable:true,preventDefault(){},...data};for(const fn of [...(this.events.get(k)||[])])fn(e);}
}
function runtime(){
 const clock=new Clock(),root=new Events(),doc=new Events();let geometryReads=0;
 class Element extends Events{
  constructor(tag='div'){super();this.tagName=tag;this.children=[];this.dataset={};this.attributes={};this.disabled=false;this._classes=new Set();this.isConnected=false;this.textContent='';this.animationFrames=[];
   this.style={setProperty(k,v){this[k]=v;},removeProperty(k){delete this[k];}};
   this.classList={add:(...s)=>s.forEach(x=>this._classes.add(x)),remove:(...s)=>s.forEach(x=>this._classes.delete(x)),contains:s=>this._classes.has(s),toggle:(s,on)=>{on=on??!this._classes.has(s);on?this._classes.add(s):this._classes.delete(s);}};
  }
  set className(v){this._classes=new Set(v.split(/\s+/).filter(Boolean));}get className(){return [...this._classes].join(' ');}
  get clientWidth(){geometryReads++;return 400;}get clientHeight(){geometryReads++;return 260;}
  get firstElementChild(){return this.children[0];}
  append(...nodes){for(const n of nodes){n.parent=this;this.children.push(n);}}
  replaceChildren(...nodes){this.children=[];this.append(...nodes);}
  remove(){if(this.parent)this.parent.children=this.parent.children.filter(n=>n!==this);}
  setAttribute(k,v){this.attributes[k]=v;}getAttribute(k){return this.attributes[k]??null;}removeAttribute(k){delete this.attributes[k];}
  focus(){}
  querySelectorAll(selector){const list=[];for(const n of this.children){if(selector==='button'?n.tagName==='button':selector.startsWith('.')&&n.classList.contains(selector.slice(1)))list.push(n);list.push(...n.querySelectorAll(selector));}return list;}
  getBoundingClientRect(){geometryReads++;return {width:400,height:260,left:0,top:0};}
  getContext(){return this.ctx??=new Proxy({ball:null,rects:[],clearRect(){this.rects=[];},arc(x,y,r){this.ball={x,y,r};},fillRect(x,y,w,h){this.rects.push({x,y,w,h,color:this.fillStyle});}}, {get(o,k){return k in o?o[k]:(()=>{});}});}
  animate(frames,options){this.animationFrames.push(frames);let done;const finished=new Promise(r=>done=r);const id=clock.set(done,options.duration+(options.delay||0));return {finished,cancel(){clock.clear(id);done();}};}
 }
 doc.hidden=false;doc.createElement=tag=>new Element(tag);
 const ctx=vm.createContext({window:root,document:doc,performance:{now:()=>clock.now},setTimeout:(fn,ms)=>clock.set(fn,ms),clearTimeout:clock.clear,setInterval:(fn,ms)=>clock.set(fn,ms,ms),clearInterval:clock.clear,requestAnimationFrame:clock.raf,cancelAnimationFrame:clock.clear,crypto:require('node:crypto').webcrypto,Uint32Array,matchMedia:()=>({matches:false})});
 return {clock,root,doc,ctx,Element,get geometryReads(){return geometryReads;}};
}
function game(mode,motion=true){const r=runtime(),results=[],container=new r.Element();vm.runInContext(fs.readFileSync('js/games/arcade.js','utf8'),r.ctx);vm.runInContext(fs.readFileSync('js/games/minigames.js','utf8'),r.ctx);const controller=r.root.NavidadGames.run(mode,{container,assets:{gifts:['a','b','c','d','e','f']},motion,onFinish:x=>results.push(x)});return {...r,get geometryReads(){return r.geometryReads;},container,controller,results,find:cls=>container.querySelectorAll('.'+cls)};}
function pointer(button){button.fire('pointerdown');button.fire('click');}
function winCatch(r){
 for(let step=0;step<400&&!r.results.length;step++){
  for(const target of r.find('n4g-target')){
   const y=Number(target.style.transform?.match(/,([-\d.]+)px/)[1]);
   if(y>=0&&y<230)pointer(target);
  }
  r.clock.advance(40);
 }
}
function testsGames(){
 const catchGame=game(0),targets=catchGame.find('n4g-target'),reads=catchGame.geometryReads;
 pointer(targets[0]);assert.equal(catchGame.find('n4g')[0].dataset.score,'1','Pointerdown plus click counts once');
 pointer(targets[0]);assert.equal(catchGame.find('n4g')[0].dataset.score,'1','An offscreen respawn cannot be caught by repeatedly tapping its old position');
 catchGame.clock.advance(100);assert.equal(catchGame.geometryReads,reads,'Animation frames cannot read layout geometry');
 winCatch(catchGame);assert.equal(catchGame.results.length,1);assert(catchGame.results[0].won);assert.equal(catchGame.results[0].score,14);catchGame.clock.advance(1000);assert.equal(catchGame.results.length,1);assert.equal(catchGame.clock.jobs.size,0);
 const memory=game(1),cards=memory.find('n4g-card'),groups={};assert.equal(cards.length,12);
 for(const c of cards)(groups[c.dataset.pair]??=[]).push(c);
 const pairs=Object.values(groups),[a,b]=pairs;pointer(a[0]);pointer(b[0]);pointer(a[1]);pointer(a[0]);
 assert.equal(memory.find('n4g')[0].dataset.score,'1','A third rapid touch must resolve a mismatch without locking the board');
 memory.clock.advance(400);assert(a[0].disabled&&a[1].disabled);for(const pair of pairs.slice(1))pair.forEach(pointer);
 memory.clock.advance(90);assert.equal(memory.results.length,1);assert.equal(memory.results[0].score,6);assert.equal(memory.clock.jobs.size,0);assert.equal(memory.clock.frames,0);
 const lights=game(2);assert.equal(lights.clock.frames,0,'Stationary light targets need no RAF loop');
 pointer(lights.find('n4g-target').find(x=>x.classList.contains('is-lit')));
 pointer(lights.find('n4g-target').find(x=>!x.classList.contains('is-lit')));assert.equal(lights.find('n4g')[0].dataset.score,'0','Wrong lights cost one hit');
 const firstLit=lights.find('n4g-target').find(x=>x.classList.contains('is-lit'));lights.clock.advance(1000);assert(!firstLit.classList.contains('is-lit'),'A neglected light moves without waiting for input');
 for(let i=0;i<16;i++)pointer(lights.find('n4g-target').find(x=>x.classList.contains('is-lit')));
 lights.clock.advance(90);assert.equal(lights.results[0].score,16);assert.equal(lights.results.length,1);assert.equal(lights.clock.jobs.size,0);
 const missed=game(0);missed.clock.advance(16090);assert.equal(missed.results.length,1);assert(!missed.results[0].won);assert.equal(missed.clock.jobs.size,0);
 const missedLights=game(2);missedLights.clock.advance(5100);assert.equal(missedLights.results.length,1);assert(!missedLights.results[0].won);assert.equal(missedLights.clock.jobs.size,0);
 // Retry with the same host after a loss: fresh score and full, functional board.
 const retryResults=[];missed.controller.stop();const retry=missed.root.NavidadGames.run(1,{container:missed.container,assets:{gifts:['a','b','c','d','e','f']},onFinish:x=>retryResults.push(x)});
 assert.equal(missed.find('n4g')[0].dataset.score,'0');const retryPairs={};for(const c of missed.find('n4g-card'))(retryPairs[c.dataset.pair]??=[]).push(c);
 Object.values(retryPairs).forEach(pair=>pair.forEach(pointer));missed.clock.advance(90);assert(retryResults[0].won);assert.equal(retryResults.length,1);assert.equal(missed.clock.jobs.size,0);retry.stop();
 const closed=game(2);for(let i=0;i<16;i++)pointer(closed.find('n4g-target').find(x=>x.classList.contains('is-lit')));closed.controller.stop();closed.clock.advance(1000);assert.equal(closed.results.length,0,'Closing a completed game must cancel a pending prize callback');assert.equal(closed.clock.jobs.size,0);
 const mismatch=game(1),m=mismatch.find('n4g-card');pointer(m[0]);pointer(m.find(x=>x.dataset.pair!==m[0].dataset.pair));mismatch.controller.stop();mismatch.clock.advance(30000);assert.equal(mismatch.results.length,0);assert.equal(mismatch.clock.jobs.size,0);
 const paused=game(1);paused.clock.advance(1000);paused.doc.hidden=true;paused.doc.fire('visibilitychange');assert.equal(paused.clock.jobs.size,0);paused.clock.advance(30000);assert.equal(paused.results.length,0);paused.doc.hidden=false;paused.doc.fire('visibilitychange');paused.clock.advance(24900);assert.equal(paused.results.length,0);paused.clock.advance(200);assert.equal(paused.results.length,1);assert.equal(paused.results[0].won,false);
 const pausedLights=game(2);const lit=pausedLights.find('n4g-target').find(x=>x.classList.contains('is-lit'));pausedLights.clock.advance(500);pausedLights.doc.hidden=true;pausedLights.doc.fire('visibilitychange');pausedLights.clock.advance(10000);pausedLights.doc.hidden=false;pausedLights.doc.fire('visibilitychange');assert(lit.classList.contains('is-lit'));pausedLights.clock.advance(500);assert(!lit.classList.contains('is-lit'));pausedLights.controller.stop();assert.equal(pausedLights.clock.jobs.size,0);
 const still=game(0,false);assert.equal(still.clock.frames,0);still.controller.stop();assert.equal(still.clock.jobs.size,0);
}

function watchSequence(r){
 const pads=r.find('n4g-sequence-pad'),seen=[];let previous=-1;
 for(let step=0;step<150;step++){
  if(pads.every(p=>!p.disabled))return seen;
  const lit=pads.findIndex(p=>p.classList.contains('is-lit'));if(lit>=0&&previous<0)seen.push(lit);previous=lit;r.clock.advance(100);
 }
 throw new Error('Sequence never accepted player input');
}
function testsNewGames(){
 const sequence=game(3);assert.equal(sequence.clock.frames,0);
 for(let round=0;round<4;round++){const seen=watchSequence(sequence);assert.equal(seen.length,round+3);for(const n of seen)pointer(sequence.find('n4g-sequence-pad')[n]);}
 sequence.clock.advance(100);assert(sequence.results[0].won);assert.equal(sequence.results[0].score,4);assert.equal(sequence.clock.jobs.size,0);
 const wrongSequence=game(3);for(let attempt=0;attempt<3;attempt++){const seen=watchSequence(wrongSequence);pointer(wrongSequence.find('n4g-sequence-pad')[(seen[0]+1)%4]);}wrongSequence.clock.advance(100);assert.equal(wrongSequence.results[0].won,false);assert.equal(wrongSequence.clock.jobs.size,0);
 const numbers=game(4),wrong=numbers.find('n4g-number').find(b=>b.dataset.number==='12');pointer(wrong);assert.equal(numbers.find('n4g')[0].dataset.score,'0');assert.equal(numbers.find('n4g-time')[0].textContent,'16 s');
 for(let n=1;n<=12;n++)pointer(numbers.find('n4g-number').find(b=>b.dataset.number===String(n)));
 numbers.clock.advance(100);assert(numbers.results[0].won);assert.equal(numbers.results[0].score,12);assert.equal(numbers.clock.jobs.size,0);
 const odd=game(5);for(let round=0;round<10;round++){const all=odd.find('n4g-odd'),counts=new Map();for(const b of all)counts.set(b.firstElementChild.src,(counts.get(b.firstElementChild.src)||0)+1);const different=all.find(b=>counts.get(b.firstElementChild.src)===1);assert(different);pointer(different);}
 odd.clock.advance(100);assert(odd.results[0].won);assert.equal(odd.results[0].score,10);assert.equal(odd.clock.jobs.size,0);
 const wrongOdd=game(5),all=wrongOdd.find('n4g-odd'),common=all.find(b=>all.filter(c=>c.firstElementChild.src===b.firstElementChild.src).length===8);for(let n=0;n<3;n++)pointer(common);wrongOdd.clock.advance(100);assert.equal(wrongOdd.results[0].won,false);
 const pong=game(6),pongArena=pong.find('n4a-arena')[0],canvas=pong.find('n4a-canvas')[0];assert.equal(pong.clock.jobs.size,0,'Arcade waits for the start button');pointer(pong.find('n4a-start')[0]);
 const beforeFrames=pong.geometryReads;pong.clock.advance(80);assert.equal(pong.geometryReads,beforeFrames,'Canvas frames cannot read DOM geometry');
 for(let i=0;i<1500&&!pong.results.length;i++){pongArena.fire('pointermove',{clientX:canvas.ctx.ball.x,pointerType:'mouse'});pong.clock.advance(16);}
 assert.equal(pong.results.length,1);assert(pong.results[0].won);assert.equal(pong.results[0].score,3);assert.equal(pong.clock.jobs.size,0);
 const missedPong=game(6);pointer(missedPong.find('n4a-start')[0]);missedPong.find('n4a-arena')[0].fire('pointermove',{clientX:0,pointerType:'mouse'});missedPong.clock.advance(32100);assert.equal(missedPong.results[0].won,false);assert.equal(missedPong.clock.jobs.size,0);
 const tap=game(7),tapArena=tap.find('n4a-arena')[0];pointer(tap.find('n4a-start')[0]);tapArena.fire('keydown',{key:' '});tap.doc.fire('keyup',{key:' '});tap.clock.advance(16);assert(tap.find('n4a-canvas')[0].ctx.rects.some(p=>p.color==='#fff0b5'&&p.w===4),'A quick space tap must fire even before the next frame');tap.controller.stop();assert.equal(tap.clock.jobs.size,0);
 const aliens=game(7),arena=aliens.find('n4a-arena')[0],space=aliens.find('n4a-canvas')[0];pointer(aliens.find('n4a-start')[0]);arena.fire('pointerdown',{clientX:200,pointerType:'mouse'});
 for(let i=0;i<1900&&!aliens.results.length;i++){
  const pixels=space.ctx.rects.filter(p=>p.w===2.7),target=['#8fc9dd','#abd8b0','#e2cf83'].map(color=>pixels.find(p=>p.color===color)).find(Boolean);
  if(target)arena.fire('pointermove',{clientX:target.x+5.4,pointerType:'mouse'});aliens.clock.advance(16);
 }
 assert.equal(aliens.results.length,1);assert(aliens.results[0].won);assert.equal(aliens.results[0].score,12);assert.equal(aliens.clock.jobs.size,0);
 for(const mode of [3,4,5,6,7]){const paused=game(mode);if(mode>=6)pointer(paused.find('n4a-start')[0]);paused.clock.advance(100);paused.doc.hidden=true;paused.doc.fire('visibilitychange');paused.clock.advance(60000);assert.equal(paused.results.length,0);paused.doc.hidden=false;paused.doc.fire('visibilitychange');paused.controller.stop();paused.clock.advance(60000);assert.equal(paused.results.length,0);assert.equal(paused.clock.jobs.size,0);}
}
const flush=()=>new Promise(resolve=>setImmediate(resolve));
async function testsTransitions(){
 const r=runtime();vm.runInContext(fs.readFileSync('js/transitions.js','utf8'),r.ctx);const world=new r.Element(),veil=new r.Element(),transition=r.root.Navidad4Transition.create({world,veil});let commits=0;
 let p=transition.go(()=>{commits++;});assert(transition.busy);assert.equal(transition.go(()=>{commits+=100;}),p);
 r.clock.advance(150);await flush();assert.equal(commits,1);r.clock.advance(180);await p;assert.equal(r.clock.now,330);assert(!transition.busy);assert.equal(veil.style.visibility,'hidden');assert.equal(r.clock.jobs.size,0);
 assert(world.animationFrames.every(frames=>frames.every(frame=>!('filter' in frame))),'No full-scene animated blur');
 p=transition.go(()=>{commits++;});r.clock.advance(40);transition.cancel();assert.equal(await p,false);assert.equal(commits,1);assert.equal(r.clock.jobs.size,0);
 let release;p=transition.go(()=>new Promise(resolve=>{release=resolve;}));r.clock.advance(150);await flush();transition.cancel();assert.equal(await p,false);release();await flush();assert.equal(veil.style.visibility,'hidden');assert.equal(r.clock.jobs.size,0);
 const before=r.clock.now;p=transition.go(()=>{commits++;},{motion:false});r.clock.advance(0);await flush();r.clock.advance(0);await p;assert.equal(r.clock.now,before);assert(!transition.busy);
 p=transition.go(()=>{throw new Error('test');});r.clock.advance(150);await assert.rejects(p,/test/);assert(!transition.busy);assert.equal(veil.style.visibility,'hidden');
}
async function testsMedia(){
 const root={},pending=new Map(),created=[];let mounted={replaceWith(image){mounted=image;image.isConnected=true;}};
 class Image{
  constructor(){this.isConnected=false;created.push(this);}
  set src(v){this.value=v;}get src(){return this.value;}
  decode(){return new Promise(resolve=>pending.set(this.value,()=>{this.onload?.();resolve();}));}
  replaceWith(image){this.isConnected=false;mounted=image;image.isConnected=true;}
 }
 const ctx=vm.createContext({window:root,Image,document:{querySelector:()=>mounted}});vm.runInContext(fs.readFileSync('js/media-cache.js','utf8'),ctx);
 const cache=root.Navidad4Media.create(2),same=cache.warm('a');assert.equal(cache.warm('a'),same);assert.equal(created.length,1);
 const old=cache.mount('a','A'),latest=cache.mount('b','B');pending.get('b')();await latest;pending.get('a')();assert.equal(await old,false,'A late image decode must not replace a newer scene');assert.equal(mounted.alt,'B');
 let next=cache.warm('c');pending.get('c')();await next;cache.warm('a');assert.equal(created.filter(x=>x.src==='a').length,2,'Detached old images leave the bounded cache');
 assert.equal(await cache.warm(null),null);
}
module.exports=(async()=>{testsGames();testsNewGames();await testsTransitions();await testsMedia();console.log('PASS: all eight game wins; penalties and failures; immediate retry; no double score; rapid memory input; canvas controls; no layout reads in frames; hidden-tab pause; full timer/RAF cleanup; cancelled prize callbacks; 330 ms transitions; bounded cache.');})();
