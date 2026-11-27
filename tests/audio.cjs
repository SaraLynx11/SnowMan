'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=fs.readFileSync('js/audio.js','utf8');
function harness(){
 const nodes=[],events=new Map(),storage=new Map();let allow=false;const deferred=[];
 class Player{
  constructor(){this.paused=true;this.ended=false;this.currentTime=0;this.loop=false;this.dataset={};this.listeners=new Map();this.loads=0;this.delay=false;}
  setAttribute(k,v){this[k]=v;}
  addEventListener(k,v){this.listeners.set(k,[...(this.listeners.get(k)||[]),v]);}
  emit(k){for(const f of this.listeners.get(k)||[])f();}
  pause(){this.paused=true;this.emit('pause');}
  load(){this.loads++;this.currentTime=0;}
  play(){
   if(!allow)return Promise.reject(Object.assign(new Error('Autoplay blocked'),{name:'NotAllowedError'}));
   this.paused=false;this.emit('play');
   if(this.delay)return new Promise((resolve,reject)=>deferred.push({resolve,reject}));
   this.emit('playing');return Promise.resolve();
  }
 }
 const document={hidden:false,body:{append:n=>nodes.push(n)},createElement:tag=>{assert.equal(tag,'audio');return new Player();},addEventListener:(k,v)=>events.set(k,[...(events.get(k)||[]),v])};
 const window={addEventListener:(k,v)=>events.set(k,[...(events.get(k)||[]),v])};
 const ctx=vm.createContext({window,document,localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)},Promise});
 vm.runInContext(source,ctx);
 return {api:window.HolidayAudio,nodes,document,deferred,allow:()=>{allow=true;},fire:k=>{for(const f of events.get(k)||[])f();}};
}
const tracks=Array.from({length:6},(_,scene)=>({scene,source:scene?scene+'.mp4':'main.mp4',title:'Scene '+scene,src:'data:audio/mp4;base64,'+Buffer.from(String(scene)).toString('base64')}));
const tick=()=>new Promise(resolve=>setImmediate(resolve));
module.exports=(async()=>{
 const local=harness();local.api.init(tracks.map((t,i)=>({...t,src:'assets/audio/'+(i?'casa-'+i:'main')+'.m4a'})));await tick();assert.equal(local.nodes[0].src,'assets/audio/main.m4a');assert.throws(()=>harness().api.init(tracks.map(t=>({...t,src:'https://example.invalid/audio.m4a'}))),/seis canciones/);
 const h=harness(),updates=[];
 assert.throws(()=>h.api.init(tracks.slice(1)),/seis canciones/);
 h.api.init(tracks,s=>updates.push(s));await tick();const player=h.nodes[0];
 assert.equal(h.nodes.length,1);assert.equal(player.dataset.source,'main.mp4');assert(player.loop);assert.equal(updates.at(-1).blocked,true);
 h.allow();h.fire('pointerdown');await tick();assert.equal(player.paused,false);assert.equal(updates.at(-1).playing,true);
 for(let scene=1;scene<=5;scene++){h.api.setScene(scene);await tick();assert.equal(player.dataset.scene,String(scene));assert.equal(player.dataset.source,scene+'.mp4');assert.equal(player.src,tracks[scene].src);assert(player.loop);assert.equal(player.currentTime,0);}
 const loads=player.loads;player.currentTime=23;h.api.setScene(5);assert.equal(player.loads,loads);assert.equal(player.currentTime,23,'Re-rendering the current scene must not restart its music');
 h.api.setVolume(72);assert.equal(player.volume,.72);h.api.setVolume(500);assert.equal(player.volume,1);h.api.setVolume(-5);assert.equal(player.volume,0);h.api.setVolume(35);
 h.api.toggleMute();assert(player.paused);assert(player.muted);h.api.setScene(1);await tick();assert(player.paused);assert(player.loop);
 h.api.toggleMute();await tick();assert(!player.paused);assert(!player.muted);
 h.document.hidden=true;h.fire('visibilitychange');assert(player.paused);h.document.hidden=false;h.fire('visibilitychange');await tick();assert(!player.paused);
 player.delay=true;h.api.setScene(3);h.api.setScene(4);assert.equal(h.deferred.length,2);h.deferred[0].resolve();await tick();assert.equal(updates.at(-1).scene,4);
 h.api.toggleMute();h.deferred[1].resolve();await tick();assert(player.paused,'A late play promise cannot undo mute');
 player.delay=false;h.api.toggleMute();await tick();h.api.setScene(0);await tick();assert.equal(player.dataset.source,'main.mp4');assert.equal(player.src,tracks[0].src);assert(player.loop);
 h.api.init(tracks,()=>{});assert.equal(h.nodes.length,1,'There can only be one music element');
 assert.throws(()=>h.api.setScene(6));assert.throws(()=>h.api.setScene(-1));assert.equal(h.api.next,undefined);assert.equal(h.api.chime,undefined);
 h.fire('pagehide');assert(player.paused);
 assert(!/createOscillator|AudioContext|Math\.random|notes:/.test(source));
 console.log('PASS: six deterministic recordings; one player; native loop on every scene; old track replaced; gesture retry after blocked autoplay; mute/volume; hidden-tab pause; stale play promises; no synthesized music.');
})();
