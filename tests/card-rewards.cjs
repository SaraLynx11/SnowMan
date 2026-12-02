'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const raw=fs.readFileSync('js/assets.js','utf8'),data=JSON.parse(raw.split('const ASSETS=')[1].trim().replace(/;$/,'')).cards;
class Node{
 constructor(){this.children=[];this.dataset={};this.style={setProperty(){},removeProperty(){}};this.classList={add(){},remove(){}};this.open=false;this.events={};this.textContent='';}
 append(...nodes){this.children.push(...nodes);} replaceChildren(...nodes){this.children=nodes;}
 setAttribute(k,v){this[k]=v;} getAttribute(k){return this[k];} removeAttribute(k){delete this[k];}
 addEventListener(k,fn){this.events[k]=fn;} scrollIntoView(){} focus(){} get clientWidth(){return 390;}
}
const nodes=new Map(),$=s=>{if(!nodes.has(s))nodes.set(s,new Node());return nodes.get(s);};
const storage=new Map(),completed=[],opened=[],root={crypto:{getRandomValues:a=>{a[0]=7;return a;}}};
const doc={querySelector:$,querySelectorAll:s=>s==='.album-tab'?$('#albumTabs').children:s==='.card-secret'?$('#secrets').children:[],createElement:()=>new Node()};
const context=vm.createContext({window:root,document:doc,addEventListener(){},performance:{now:()=>0},Uint32Array});
vm.runInContext(fs.readFileSync('js/cards/core.js','utf8'),context);context.Navidad4CardsCore=root.Navidad4CardsCore;
vm.runInContext(fs.readFileSync('js/cards/album.js','utf8'),context);
const core=root.Navidad4CardsCore.create(data),KEY='navidad4-cards-v3';
let initial=core.empty();for(const c of core.forCategory('grinch').slice(0,-1))initial=core.collect(initial,c.id);
storage.set(KEY,JSON.stringify(initial));
const ui=root.Navidad4Cards.create({data,openDialog:id=>{opened.push(id);$(id).open=true;},closeDialog:n=>{n.open=false;n.events.close?.();},closeGifts(){},readStore:k=>storage.get(k),writeStore:(k,v)=>storage.set(k,v),motion:()=>false,blocked:()=>false,onComplete:g=>completed.push(g.id)});
assert.equal($('#albumTabs').children.length,12);
ui.renderScene(0);const fixed=$('#secrets').children.find(b=>b.dataset.card==='grinch-09');assert(fixed);fixed.onclick();$('#collectCardBtn').onclick();
assert.deepEqual(completed,['grinch']);assert(JSON.parse(storage.get(KEY)).celebrated.includes('grinch'));
fixed.onclick();$('#collectCardBtn').onclick();assert.deepEqual(completed,['grinch'],'Reopening an owned card cannot repeat the completion celebration');
let receipt=ui.awardForWin();assert(receipt.card);assert(JSON.parse(storage.get(KEY)).owned.includes(receipt.card.id),'Win is saved before its popup opens');
ui.showReward(receipt);assert($('#cardNumber').textContent.startsWith('TARJETA GANADA'));assert.equal($('#collectCardBtn').textContent,'Continuar');assert.equal($('#cardImage').src,receipt.card.src);$('#collectCardBtn').onclick();
for(let i=1;i<58;i++){receipt=ui.awardForWin();assert(receipt.card);ui.showReward(receipt);$('#collectCardBtn').onclick();}
assert.equal(ui.awardForWin(),null);assert.deepEqual(completed,['grinch','aristocats']);
for(const card of core.catalog.filter(c=>c.location&&c.source==='minigame')){
 ui.renderScene(card.location.scene);const clue=$('#secrets').children.find(b=>b.dataset.card===card.id);assert(clue);clue.onclick();
 assert.equal($('#cardImage').src,card.src);assert.equal($('#collectCardBtn').textContent,'Coleccionar tarjeta');$('#collectCardBtn').onclick();
 assert.equal(clue.dataset.collected,'true');clue.onclick();assert.equal($('#collectCardBtn').textContent,'Volver');$('#collectCardBtn').onclick();
}
assert.equal(completed.length,7);assert.equal(new Set(completed).size,7);
const final=JSON.parse(storage.get(KEY));assert.equal(final.owned.length,99);assert.equal(new Set(final.owned).size,99);
// The real app callback must grant cards only for completed wins, once per run,
// and preserve the existing gift flow independently from practice rewards.
const app=fs.readFileSync('js/app.js','utf8'),start=app.slice(app.indexOf('function startGame(){'),app.indexOf('function showPrize('));
async function runAttempt(practice,won){
 const elements=new Map(),get=s=>{if(!elements.has(s))elements.set(s,{open:true,hidden:true,textContent:'',focus(){}});return elements.get(s);};
 let finish,awards=0,shows=0,gifts=0,records=0;
 const env={pendingGame:{type:0,box:1,practice},game:null,pendingWinCard:null,settled:false,$:get,prefs:{motion:false,test:true},ASSETS:{gameGifts:[]},
  NavidadGames:{run:(type,options)=>{finish=options.onFinish;return {stop(){}};}},
  arcadeCore:{record:s=>{records++;return {state:s,earned:100,record:false};},unlock:s=>s},readArcade:()=>({}),saveArcade(){},
  cards:{awardForWin:()=>{awards++;return {card:{id:'new-card'}};},showReward:()=>shows++},
  document:{querySelector:()=>({})},state:{records:[]},core:{gate:()=>null},Date,
  cancelGame(){},closeDialog:d=>{d.open=false;},showPrize(){},deny(){},awardGift:async()=>gifts++};
 const scope=vm.createContext(env);vm.runInContext(start+'\nstartGame();',scope);
 await finish({won});await finish({won});assert.equal(records,1,'Repeated completion callbacks cannot award twice');
 assert.equal(awards,won?1:0);assert.equal(shows,won&&practice?1:0);assert.equal(gifts,won&&!practice?1:0);
 assert.equal(Boolean(scope.pendingWinCard),won&&!practice);
}
module.exports=(async()=>{for(const practice of [false,true])for(const won of [false,true])await runAttempt(practice,won);console.log('PASS: automatic saved win cards, no duplicates, completion celebrated once, exhausted album, wins/losses/practice routing and duplicate callback protection.');})();
