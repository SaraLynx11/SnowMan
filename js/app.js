(function(){
'use strict';
const $=s=>document.querySelector(s),core=Navidad4Core;
const discordClaim=NavidadDiscord.create({section:$('#discordClaim'),form:$('#discordClaimForm'),input:$('#discordUserId'),submit:$('#discordClaimSubmit'),status:$('#discordClaimStatus'),help:$('#discordClaimHelp')});
$('#prizeDialog').addEventListener('close',()=>discordClaim.cancel());
addEventListener('pagehide',()=>discordClaim.cancel());
const NAMES=['La aldea nevada','La casa de Donald','Una Navidad de cuento','El refugio de los deseos','La cabaña junto al fuego','Una fiesta entre amigos'];
const HOUSE_PATHS=[
 'M115 339 L126 326 L145 316 L170 312 L213 310 L239 306 Q247 305 254 313 L270 329 L283 341 L277 345 L274 338 L274 374 L257 378 L230 381 L192 380 L151 375 L151 343 L122 345 Z',
 'M344 361 L359 335 Q362 333 368 334 L387 335 L399 339 L413 339 L431 362 L426 366 L423 362 L423 377 L395 379 L351 377 L351 363 Z',
 'M438 363 L448 343 L449 334 L454 330 L460 333 L461 338 L480 337 L494 340 L507 363 L503 366 L502 377 L444 379 L444 363 Z',
 'M511 365 L529 348 L542 344 L551 350 L558 361 L557 375 L547 378 L515 377 L515 365 Z',
 'M865 335 L881 313 L896 302 L904 281 Q908 272 917 272 L940 274 L949 268 L971 266 L973 255 L985 251 L994 258 L993 265 L1023 259 L1035 255 L1053 274 L1063 291 L1087 293 L1089 281 L1106 280 L1109 291 L1137 291 Q1147 292 1154 304 L1173 326 L1167 332 L1162 326 L1161 364 L1146 368 L1108 370 L1070 370 L1032 368 L993 369 L965 372 L932 374 L903 375 L877 372 L876 341 L868 343 Z'];
const HOUSE_ORIGINS=[[17,53],[33,54],[40,54],[45,55],[86,49]];
function read(key){try{return localStorage.getItem(key);}catch{return null;}}
let storageWarned=false;
function write(key,value){try{localStorage.setItem(key,value);return true;}catch{if(!storageWarned){storageWarned=true;$('#announcement').textContent='Este navegador no permite guardar el progreso. Mantené la página abierta.';}return false;}}
let prefs={motion:!matchMedia('(prefers-reduced-motion: reduce)').matches,test:core.CONFIG.modoPrueba,volume:35};
try{const p=JSON.parse(read('navidad4-preferences-v3'));if(p){for(const k of ['motion','test'])if(typeof p[k]==='boolean')prefs[k]=p[k];if(Number.isFinite(p.volume))prefs.volume=Math.min(100,Math.max(0,p.volume));}}catch{}
// The release edition never inherits a saved test preference or exposes its switch.
if(!core.CONFIG.modoPrueba)prefs.test=false;
let state=core.empty(),scene=0,busy=false,game=null,pendingGame=null,snowFrame=0,snowTime=0;
let playerName='',profileReady=false,audioMuted=false;
try{playerName=core.normalizeName(JSON.parse(read('navidad4-player-v1'))?.name);}catch{}
const dialogFocus=new WeakMap();
// A fresh collection for this delivery; earlier editions keep their saved data.
const key=()=>`navidad4-2026-v5-${prefs.test?'test':'daily'}`;
function load(){try{const raw=read(key());state=raw?core.validate(JSON.parse(raw)):core.empty();if(core.gate(core.empty(),core.SPECIAL_BOX,new Date(),prefs.test)==='specialLocked'&&state.records.some(r=>r.box===core.SPECIAL_BOX)){state=core.validate({...state,records:state.records.filter(r=>r.box!==core.SPECIAL_BOX)});write(key(),JSON.stringify(state));}}catch{state=core.empty();$('#announcement').textContent='No se pudo leer la colección guardada.';}}
function savePrefs(){write('navidad4-preferences-v3',JSON.stringify(prefs));}
function save(){write(key(),JSON.stringify(state));}
load();
const transition=Navidad4Transition.create({world:$('#world'),veil:$('#veil')});
const backgrounds=Navidad4Media.create(2),pictures=Navidad4Media.create(24);
const idle=fn=>typeof requestIdleCallback==='function'?requestIdleCallback(fn,{timeout:900}):setTimeout(fn,24);
function backgroundSource(which){if(which){const room=ASSETS.rooms[which-1],paused=which===scene&&(busy||document.hidden||!!document.querySelector('dialog[open]'));return (prefs.motion&&!paused?room.animation:room.still)||room.animation;}return ASSETS.village[state.records.some(r=>r.box===core.SPECIAL_BOX)?'open':'closed'];}
function warmScene(which){return backgrounds.warm(backgroundSource(which));}
function warmScenePictures(which){
 if(which&&ASSETS.rooms[which-1].still)idle(()=>{if(which===scene)backgrounds.warm(ASSETS.rooms[which-1].still);});
 const sources=[...ASSETS.gameGifts];for(const box of core.giftsForHouse(which)){if(box===core.SPECIAL_BOX){sources.push(ASSETS.mainCard);continue;}const art=giftInfo(box);sources.push(art.open,art.closed);}
 let i=0;function step(){if(which!==scene||i>=sources.length)return;pictures.warm(sources[i++]);if(i<sources.length)idle(step);}idle(step);
}
function pulse(button){if(prefs.motion&&typeof button.animate==='function')button.animate([{transform:'scale(1)'},{transform:'scale(1.035)'},{transform:'scale(1)'}],{duration:220,easing:'ease-out'});}
function element(tag,className,text){const e=document.createElement(tag);if(className)e.className=className;if(text!==undefined)e.textContent=text;return e;}
function title(record){return core.catalog.find(p=>p.id===record.kind).title;}
function giftInfo(box){const h=core.houseFor(box);return h?ASSETS.giftArt[h-1][core.giftsForHouse(h).indexOf(box)]:null;}
function prizeImage(record){if(record.kind==='coal')return ASSETS.memes[record.meme];if(record.kind.startsWith('points'))return null;if(record.box===core.SPECIAL_BOX)return ASSETS.mainCard;return giftInfo(record.box).open;}
function openDialog(id){if(!profileReady&&id!=='#nameDialog')return;setAudioPanel(false);$('#tooltip').hidden=true;const dialog=$(id);if(!dialog.open){dialogFocus.set(dialog,document.activeElement);dialog.showModal();updateSnow();if(scene)setBackground();}}
function closeDialog(dialog){if(dialog.id==='nameDialog'&&!profileReady)return;if(dialog.open)dialog.close();}
document.querySelectorAll('.close-dialog').forEach(b=>b.onclick=()=>closeDialog(b.closest('dialog')));
document.querySelectorAll('dialog').forEach(dialog=>{
 dialog.addEventListener('click',e=>{if(e.target!==dialog||dialog.id==='nameDialog')return;const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeDialog(dialog);});
 dialog.addEventListener('close',()=>{if(dialog.id==='nameDialog'&&!profileReady){queueMicrotask(()=>dialog.showModal());return;}if(dialog.id==='gameDialog')cancelGame();const focus=dialogFocus.get(dialog);queueMicrotask(()=>{const top=[...document.querySelectorAll('dialog[open]')].at(-1);if(focus?.isConnected&&(!top||top.contains(focus)))focus.focus({preventScroll:true});updateSnow();if(scene)setBackground();});});
});
function tip(target,label){target.dataset.tip=label;target.addEventListener('pointerenter',e=>{if(transition.busy||busy)return;$('#tooltip').textContent=target.dataset.tip;$('#tooltip').hidden=false;positionTip(e);});target.addEventListener('pointermove',positionTip);target.addEventListener('pointerleave',()=>$('#tooltip').hidden=true);target.addEventListener('focus',()=>{$('#announcement').textContent=target.dataset.tip;});}
function positionTip(e){const t=$('#tooltip');t.style.left=Math.max(100,Math.min(innerWidth-100,e.clientX))+'px';t.style.top=Math.max(100,e.clientY-12)+'px';}
function renderGifts(){
 const layer=$('#giftLayer');layer.replaceChildren();
 for(const box of core.giftsForHouse(scene)){
  const record=state.records.find(r=>r.box===box),locked=box===core.SPECIAL_BOX&&core.gate(state,box,new Date(),prefs.test)==='specialLocked',b=element('button','gift'+(box===core.SPECIAL_BOX?' gift-main':'')+(record?' is-open':'')+(locked?' is-locked':''));
  if(locked)b.setAttribute('aria-disabled','true');
  b.dataset.box=String(box);b.dataset.open=String(!!record);b.setAttribute('aria-label',record?`Regalo ${box} abierto: ${title(record)}`:box===core.SPECIAL_BOX?(locked?'Regalo principal junto al árbol · 24 de diciembre':'Abrir el regalo principal junto al árbol'):`Abrir regalo ${box}`);
  if(box!==core.SPECIAL_BOX){const art=giftInfo(box),[x,base,w]=art.at;const width=w*(record?art.openScale:1);b.style.cssText=`--x:${x}%;--base:${base}%;--w:${width}%;--ratio:${record?art.openRatio:art.ratio};z-index:${Math.round(base*10)};`;const im=element('img');im.src=record?art.open:art.closed;im.alt='';im.draggable=false;b.append(im);}
  b.append(element('span','hint-number',box===core.SPECIAL_BOX?(record?'ABIERTO':locked?'24 DIC':'ABRIR'):String(box)));
  tip(b,record?title(record):box===core.SPECIAL_BOX?(locked?'El gran regalo · 24 de diciembre':'Abrir el gran regalo'):'Abrir este regalo');
  const prime=()=>{if(box===core.SPECIAL_BOX)warmScene(0);else pictures.warm(giftInfo(box).open);};b.addEventListener('pointerenter',prime,{passive:true});b.addEventListener('focus',prime);
  b.onclick=()=>openGift(box,b);layer.append(b);
 }
}
function renderHouses(){const svg=$('#houses');svg.replaceChildren();svg.setAttribute('aria-hidden',String(scene!==0));if(scene)return;for(let i=0;i<5;i++){const p=document.createElementNS('http://www.w3.org/2000/svg','path');p.setAttribute('d',HOUSE_PATHS[i]);p.setAttribute('class','house');p.setAttribute('tabindex','0');p.setAttribute('role','button');p.setAttribute('aria-label',`Entrar a ${NAMES[i+1]}`);p.dataset.house=String(i+1);for(const event of ['pointerenter','pointerdown','focus'])p.addEventListener(event,()=>warmScene(i+1),{passive:true});p.addEventListener('click',()=>navigate(i+1));p.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();navigate(i+1);}});tip(p,NAMES[i+1]);svg.append(p);}}
function renderSecrets(){cards.renderScene(scene);}
async function setBackground(){return backgrounds.mount(backgroundSource(scene),scene?NAMES[scene]:'Una aldea entre montañas nevadas, cinco casas iluminadas y un gran regalo junto al árbol');}
let cameraFraction=.69;
function centerScene(fraction=scene?.5:.69){const view=$('#viewport');cameraFraction=fraction;view.scrollTop=0;view.scrollLeft=matchMedia('(max-width:800px)').matches?Math.max(0,(view.scrollWidth-view.clientWidth)*fraction):0;}
$('#viewport').addEventListener('scroll',()=>{const view=$('#viewport'),range=view.scrollWidth-view.clientWidth;if(range>0)cameraFraction=view.scrollLeft/range;},{passive:true});
async function renderScene(){document.body.dataset.scene=String(scene);const room=ASSETS.rooms[scene-1];$('#world').style.setProperty('--scene-ratio',room?room.width/room.height:1182/665);HolidayAudio.setScene(scene);$('#eyebrow').textContent=scene?'UN REFUGIO LLENO DE SORPRESAS':'DICIEMBRE · 2026';$('#sceneTitle').textContent=scene?NAMES[scene]:'Sara_Lynx Navidad 2026';$('#backBtn').hidden=!scene;$('#exploreBtn').hidden=!!scene;renderGifts();renderHouses();renderSecrets();await setBackground();warmScenePictures(scene);updateSnow();}
async function navigate(next){if(!profileReady||transition.busy||busy||next===scene)return;const started=performance.now();warmScene(next);$('#tooltip').hidden=true;closeDialog($('#houseDialog'));closeCollection();const old=scene;$('#world').setAttribute('aria-busy','true');try{await transition.go(async()=>{scene=next;await renderScene();centerScene();},{origin:next?HOUSE_ORIGINS[next-1]:[50,50],outward:!next,motion:prefs.motion});$('#world').dataset.navigationMs=String(Math.round(performance.now()-started));$('#announcement').textContent=NAMES[next];if(next)$('#backBtn').focus({preventScroll:true});else document.querySelector(`[data-house="${old}"]`)?.focus({preventScroll:true});}catch{notice('Volvamos a intentarlo','No se pudo completar el cambio de escenario.');}finally{$('#world').removeAttribute('aria-busy');}}
function updateOpenedGift(record,button){
 button.dataset.open='true';button.removeAttribute('aria-disabled');button.classList.remove('opening','is-locked');button.classList.add('is-open');button.dataset.tip=title(record);button.setAttribute('aria-label',`Regalo ${record.box} abierto: ${title(record)}`);
 if(record.box===core.SPECIAL_BOX){button.querySelector('.hint-number').textContent='ABIERTO';setBackground();return;}
 const art=giftInfo(record.box),image=button.querySelector('img');button.style.setProperty('--w',art.at[2]*art.openScale+'%');button.style.setProperty('--ratio',String(art.openRatio));image.src=art.open;
 if(prefs.motion&&image.animate)image.animate([{opacity:.4},{opacity:1}],{duration:130,easing:'ease-out'});
}
function renderCollection(){
 const n=state.records.length;$('#count').textContent=n+'/'+core.TOTAL_GIFTS;const list=$('#collectionItems');list.replaceChildren();
 if(!n){list.append(element('p','empty-collection','Tus regalos van a aparecer acá. Entrá en una casa y elegí el primero.'));return;}
 for(const record of [...state.records].reverse()){const b=element('button','collection-card');const src=prizeImage(record);if(src){const im=element('img');im.src=src;im.alt='';im.loading='lazy';b.append(im);}b.append(element('span','',title(record)));b.onclick=()=>showPrize(record);list.append(b);}
}
function closeCollection(){$('#collection').hidden=true;$('#collectionBtn').setAttribute('aria-expanded','false');}
function notice(t,body){$('#noticeTitle').textContent=t;$('#noticeBody').textContent=body;openDialog('#noticeDialog');}
function deny(reason){const msgs={specialLocked:['La sorpresa del árbol te espera','Se abre el 24 de diciembre de 2026, a las 00:00 de Argentina.'],notStarted:['La magia empieza en diciembre','El primer regalo se puede abrir el 1 de diciembre de 2026.'],dailyLocked:['El regalo de hoy ya es tuyo','Mañana podés elegir otro, en cualquiera de las cinco casas.']};const m=msgs[reason]||['No se pudo abrir','Volvé a intentarlo.'];notice(...m);}
async function openGift(box,button){
 if(!profileReady||busy||transition.busy)return;if(box===core.SPECIAL_BOX){const locked=core.gate(state,box,new Date(),prefs.test);if(locked==='specialLocked'){deny(locked);return;}}const previous=state.records.find(r=>r.box===box);if(previous){showPrize(previous);return;}
 const reason=core.gate(state,box,new Date(),prefs.test);if(reason){deny(reason);return;}
 const gameType=core.minigameFor(box);
 if(gameType!==null){
  pendingGame={box,type:gameType};openDialog('#gameDialog');$('#gameTitle').textContent=NavidadGames.titles[gameType];startGame();return;
 }
 await awardGift(box,button);
}
async function awardGift(box,button){
 const started=performance.now();busy=true;if(scene)setBackground();$('#tooltip').hidden=true;button.classList.add('opening');
 try{
  const result=core.open(state,box,new Date(),prefs.test);state=result.state;save();renderCollection();
  pictures.warm(prizeImage(result.record));if(box===core.SPECIAL_BOX)warmScene(0);
  if(prefs.motion)await new Promise(r=>setTimeout(r,140));updateOpenedGift(result.record,button);pulse($('#collectionBtn'));
  showPrize(result.record);$('#prizeDialog').dataset.revealMs=String(Math.round(performance.now()-started));
 }catch(e){notice('No se pudo abrir el regalo','Volvé a intentarlo. Tu colección sigue guardada.');}
 finally{button.classList.remove('opening');busy=false;if(scene)setBackground();}
}
function cancelGame(){pendingGame=null;if(game){game.stop();game=null;}}
function startGame(){
 if(!pendingGame||!$('#gameDialog').open)return;if(game)game.stop();
 const attempt=pendingGame;$('#retryGame').hidden=true;$('#gameOutcome').hidden=true;
 game=NavidadGames.run(attempt.type,{container:$('#gameArea'),assets:{gifts:ASSETS.gameGifts},motion:prefs.motion,onFinish:async result=>{
  if(pendingGame!==attempt||!$('#gameDialog').open)return;
  if(!result.won){$('#gameOutcome').textContent='El regalo sigue cerrado. Volvé a intentar ahora, sin perderlo.';$('#gameOutcome').hidden=false;$('#retryGame').hidden=false;$('#retryGame').focus({preventScroll:true});return;}
  const box=attempt.box,button=document.querySelector(`[data-box="${box}"]`);cancelGame();closeDialog($('#gameDialog'));
  const previous=state.records.find(r=>r.box===box);if(previous){showPrize(previous);return;}
  const reason=core.gate(state,box,new Date(),prefs.test);if(reason){deny(reason);return;}if(button)await awardGift(box,button);
 }});
}
function showPrize(record){$('#prizeTitle').textContent=core.prizeMessage(playerName,record);const im=$('#prizeImage'),src=prizeImage(record);im.hidden=!src;if(src){im.src=src;im.alt=record.kind==='coal'?'Tarjeta de carbón con meme':title(record);}else im.removeAttribute('src');$('#prizeDialog').classList.toggle('special',record.box===core.SPECIAL_BOX);$('#collectBtn').textContent='Aceptar regalo';discordClaim.setPrize(record.box===core.SPECIAL_BOX);openDialog('#prizeDialog');if(record.box===core.SPECIAL_BOX)celebrate();}
function celebrate(){if(!prefs.motion)return;const holder=$('#celebration');holder.replaceChildren();for(let i=0;i<60;i++){const bit=element('i','confetti');bit.style.cssText=`--color:${['#f4d082','#f9f1d6','#abcbdd','#b74749'][i%4]};--left:${Math.random()*100}%;--angle:${Math.random()*360}deg;--duration:${2.1+Math.random()*2}s;animation-delay:${Math.random()*.35}s`;holder.append(bit);}setTimeout(()=>holder.replaceChildren(),4600);}
function buildHouseList(){const list=$('#houseList');list.replaceChildren();for(let i=1;i<=5;i++){const b=element('button','house-card'),im=element('img');im.src=ASSETS.rooms[i-1].thumbnail;im.alt='';const label=element('span','',NAMES[i]);label.append(element('small','',`${state.records.filter(r=>core.houseFor(r.box)===i).length} de ${core.giftsForHouse(i).length} regalos abiertos`));b.append(im,label);for(const event of ['pointerenter','focus'])b.addEventListener(event,()=>warmScene(i));b.onclick=()=>navigate(i);list.append(b);}}
function applyPrefs(){document.body.classList.toggle('no-motion',!prefs.motion);$('#motionToggle').checked=prefs.motion;$('#calendarToggle').checked=!prefs.test;$('#volume').value=prefs.volume;$('#settingsBtn').textContent=prefs.test?'Modo de prueba':'Calendario de diciembre';$('#resetBtn').hidden=!prefs.test;HolidayAudio.setVolume(prefs.volume);savePrefs();}
function updateRoomLife(){
 const life=$('#roomLife');life.hidden=scene!==3;
 life.classList.toggle('is-paused',!prefs.motion||document.hidden||!!document.querySelector('dialog[open]'));
}
// Small local effects only: no animated filtering or redraw of the whole room.
const bulbSpots=[[77,4,'#ffe0a3'],[80,9,'#9caeff'],[75,13,'#ffe8a6'],[82,16,'#b9ff94'],[79,21,'#ffb59d'],[73,25,'#a8c6ff'],[85,24,'#c9baff'],[78,29,'#ffe6a4'],[88,31,'#c3ddff'],[74,35,'#ffdaa0'],[83,37,'#9fc4ff'],[90,39,'#efc3ff'],[77,43,'#ffe4b0'],[85,45,'#b1ffb4'],[72,48,'#ffd49e'],[89,50,'#a6d3ff'],[79,53,'#ffdca7'],[86,57,'#ffa69e']];
bulbSpots.forEach(([x,y,color],i)=>{const b=element('i','room-bulb');b.style.cssText=`left:${x}%;top:${y}%;--bulb:${color};--period:${2.2+(i%6)*.43}s;--delay:${-i*.67}s`;$('#roomBulbs').append(b);});
function updateSnow(){updateRoomLife();cancelAnimationFrame(snowFrame);snowFrame=0;const canvas=$('#snow');canvas.hidden=!!scene||!prefs.motion||document.hidden||!!document.querySelector('dialog[open]');if(canvas.hidden)return;const w=canvas.width=1600,h=canvas.height=900,ctx=canvas.getContext('2d');const flakes=Array.from({length:85},()=>({x:Math.random()*w,y:Math.random()*h,r:.6+Math.random()*1.7,s:10+Math.random()*22,phase:Math.random()*6}));snowTime=0;function frame(t){const dt=Math.min(.05,snowTime?(t-snowTime)/1000:0);snowTime=t;ctx.clearRect(0,0,w,h);for(const f of flakes){f.y+=dt*f.s;f.x+=Math.sin(t/5000+f.phase)*dt*7;if(f.y>h){f.y=-5;f.x=Math.random()*w;}ctx.beginPath();ctx.arc(f.x,f.y,f.r,0,Math.PI*2);ctx.fillStyle='rgba(235,244,255,.65)';ctx.fill();}snowFrame=requestAnimationFrame(frame);}snowFrame=requestAnimationFrame(frame);}
$('#backBtn').onclick=()=>navigate(0);$('#exploreBtn').onclick=()=>{buildHouseList();openDialog('#houseDialog');};
$('#collectionBtn').onclick=()=>{const hidden=!$('#collection').hidden;$('#collection').hidden=hidden;$('#collectionBtn').setAttribute('aria-expanded',String(!hidden));};$('#closeCollection').onclick=closeCollection;
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeCollection();});
$('#collectBtn').onclick=()=>closeDialog($('#prizeDialog'));$('#retryGame').onclick=startGame;$('#leaveGame').onclick=()=>closeDialog($('#gameDialog'));$('.close-notice').onclick=()=>closeDialog($('#noticeDialog'));
$('#settingsBtn').onclick=()=>openDialog('#settingsDialog');
$('#restartPageBtn').onclick=()=>{try{if(!Navidad4Reset.clear(localStorage)){notice('No se pudo reiniciar','El navegador no permitió borrar el progreso. Volvé a intentarlo.');return;}}catch{notice('No se pudo reiniciar','El navegador no permitió borrar el progreso. Volvé a intentarlo.');return;}discordClaim.cancel();if(game)game.stop();transition.cancel();location.reload();};
$('#motionToggle').onchange=async e=>{prefs.motion=e.target.checked;applyPrefs();await setBackground();updateSnow();};
$('#calendarToggle').closest('label').hidden=!core.CONFIG.modoPrueba;
$('#calendarToggle').onchange=async e=>{if(!core.CONFIG.modoPrueba){e.target.checked=true;return;}prefs.test=!e.target.checked;load();applyPrefs();renderCollection();renderGifts();await setBackground();};
function setPageVolume(value){prefs.volume=Math.min(100,Math.max(0,Number(value)||0));HolidayAudio.setVolume(prefs.volume);if(audioMuted&&prefs.volume>0)HolidayAudio.toggleMute();savePrefs();}
$('#volume').oninput=e=>setPageVolume(e.target.value);$('#sceneVolume').oninput=e=>setPageVolume(e.target.value);
function setAudioPanel(expanded){$('.audio-controls').classList.toggle('is-expanded',expanded);$('#musicToggle').setAttribute('aria-expanded',String(expanded));$('#musicToggle').setAttribute('aria-label',expanded?'Cerrar controles de música':'Abrir controles de música');}
$('#musicToggle').onclick=()=>setAudioPanel($('#musicToggle').getAttribute('aria-expanded')!=='true');
document.addEventListener('pointerdown',e=>{if(!$('.audio-controls').contains(e.target))setAudioPanel(false);},{passive:true});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('#musicToggle').getAttribute('aria-expanded')==='true'){setAudioPanel(false);$('#musicToggle').focus({preventScroll:true});}});
$('#resetBtn').onclick=async()=>{if(!prefs.test)return;if($('#resetBtn').dataset.confirm!=='yes'){$('#resetBtn').dataset.confirm='yes';$('#resetBtn').textContent='Confirmar reinicio de la prueba';return;}state=core.empty();save();renderCollection();renderGifts();await setBackground();$('#resetBtn').dataset.confirm='';$('#resetBtn').textContent='Reiniciar esta colección de prueba';};
HolidayAudio.init(ASSETS.audio,s=>{audioMuted=s.muted;$('#trackTitle').textContent=s.title;$('#audioBtn').classList.toggle('audio-muted',s.muted);$('#audioBtn').setAttribute('aria-label',s.muted?'Activar música':'Silenciar música');$('#audioBtn').setAttribute('aria-pressed',String(s.muted));$('#volume').value=s.volume;$('#sceneVolume').value=s.volume;$('#sceneVolume').setAttribute('aria-valuetext',s.volume+'%');$('#sceneVolumeValue').textContent=s.volume+'%';});$('#audioBtn').onclick=()=>HolidayAudio.toggleMute();
const cards=Navidad4Cards.create({data:ASSETS.cards,openDialog,closeDialog,closeGifts:closeCollection,readStore:read,writeStore:write,motion:()=>prefs.motion,blocked:()=>!profileReady||busy||transition.busy});
// Another tab opening a gift must consume the same local daily allowance.
addEventListener('storage',async e=>{if(e.key!==key())return;load();renderCollection();renderGifts();await setBackground();});
addEventListener('pagehide',()=>{if(game)game.stop();transition.cancel();cancelAnimationFrame(snowFrame);});
document.addEventListener('visibilitychange',()=>{updateSnow();if(scene)setBackground();else if(profileReady)renderGifts();});addEventListener('pageshow',updateSnow);
addEventListener('resize',()=>{centerScene(cameraFraction);});
$('#playerName').value=playerName;
$('#playerName').addEventListener('input',()=>$('#playerName').setCustomValidity(''));
$('#nameForm').addEventListener('submit',e=>{e.preventDefault();const input=$('#playerName'),name=core.normalizeName(input.value);if(!name){input.setCustomValidity('Escribí un nombre o apodo de hasta 32 caracteres.');input.reportValidity();return;}input.setCustomValidity('');playerName=name;profileReady=true;write('navidad4-player-v1',JSON.stringify({name}));$('#experience').inert=false;closeDialog($('#nameDialog'));$('#announcement').textContent='Bienvenido a la aldea, '+name;$('#exploreBtn').focus({preventScroll:true});});
applyPrefs();renderCollection();renderScene().then(centerScene);openDialog('#nameDialog');
})();
