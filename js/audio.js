/* One embedded recording per scene. No synthesized music or random selection. */
(function(root){
'use strict';
const KEY='navidad4-audio-v3';
let initialized=false,tracks=[],selected=-1,player=null,callback=null,muted=false,volume=35,epoch=0,blocked=false,failed=false;
function read(){try{return JSON.parse(localStorage.getItem(KEY)||'null');}catch{return null;}}
function persist(){try{localStorage.setItem(KEY,JSON.stringify({muted,volume}));}catch{}}
function wantsSound(){return !muted&&!document.hidden;}
function status(){return {scene:selected,title:tracks[selected]?.title||'Exterior · Main',muted,volume,
 playing:!!player&&!player.paused&&!player.ended&&wantsSound(),blocked:blocked&&wantsSound(),error:failed};}
function notify(){if(callback){try{callback(status());}catch{}}}
function sync(){
 if(!player)return;player.muted=muted;player.volume=volume/100;player.autoplay=wantsSound();
 if(!wantsSound())player.pause();
}
function attemptStart(){
 if(!initialized||selected<0||!wantsSound()){notify();return;}
 const generation=epoch;let result;
 try{result=player.play();}catch{blocked=true;notify();return;}
 Promise.resolve(result).then(()=>{
  if(generation!==epoch)return;blocked=false;if(!wantsSound())player.pause();notify();
 }).catch(error=>{
  if(generation!==epoch)return;
  if(error?.name!=='AbortError'){blocked=true;notify();}
 });
 notify();
}
function setScene(scene){
 if(!Number.isInteger(scene)||scene<0||scene>=tracks.length)throw new RangeError('Escenario de música inválido');
 if(scene===selected){if(player.paused&&wantsSound())attemptStart();return status();}
 ++epoch;selected=scene;blocked=false;failed=false;
 player.pause();player.loop=true;sync();
 player.dataset.scene=String(scene);player.dataset.source=tracks[scene].source;
 player.src=tracks[scene].src;player.load();
 try{player.currentTime=0;}catch{}
 attemptStart();return status();
}
function init(recordings,onStatus){
 callback=typeof onStatus==='function'?onStatus:callback;
 if(initialized){notify();return status();}
 if(!Array.isArray(recordings)||recordings.length!==6||recordings.some((t,i)=>t.scene!==i||typeof t.src!=='string'||!(t.src.startsWith('data:audio/')||/^assets\/audio\/[a-z0-9-]+\.m4a$/.test(t.src))))throw new Error('Faltan las seis canciones del escenario');
 tracks=recordings.map(t=>Object.freeze({...t}));
 const saved=read();if(saved&&typeof saved.muted==='boolean')muted=saved.muted;
 if(saved&&Number.isFinite(saved.volume))volume=Math.min(100,Math.max(0,saved.volume));
 player=document.createElement('audio');player.id='sceneAudio';player.hidden=true;player.loop=true;player.preload='auto';
 player.setAttribute('playsinline','');player.setAttribute('aria-hidden','true');document.body.append(player);
 for(const event of ['play','pause','loadedmetadata','loadeddata','waiting'])player.addEventListener(event,notify);
 player.addEventListener('playing',()=>{blocked=false;failed=false;if(!wantsSound())player.pause();notify();});
 player.addEventListener('error',()=>{failed=true;notify();});
 for(const event of ['pointerdown','touchend','keydown'])document.addEventListener(event,()=>{
  // Every trusted gesture can retry a previously blocked autoplay request.
  if(wantsSound()&&player.paused)attemptStart();
 },{capture:true,passive:true});
 document.addEventListener('visibilitychange',()=>{++epoch;sync();if(wantsSound())attemptStart();else notify();});
 root.addEventListener('pagehide',()=>{++epoch;player.pause();});
 root.addEventListener('pageshow',()=>{sync();if(wantsSound())attemptStart();});
 initialized=true;setScene(0);return status();
}
function toggleMute(){muted=!muted;++epoch;persist();sync();if(!muted)attemptStart();else notify();return status();}
function setVolume(value){const next=Number(value);if(!Number.isFinite(next))return;volume=Math.max(0,Math.min(100,next));persist();sync();notify();}
root.HolidayAudio=Object.freeze({init,setScene,toggleMute,setVolume});
})(window);
