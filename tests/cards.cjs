const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=fs.readFileSync('js/cards/core.js','utf8');
const ctx=vm.createContext({});vm.runInContext(source,ctx);const api=ctx.Navidad4CardsCore;
const catalogSource=fs.readFileSync('js/assets.js','utf8');const data=JSON.parse(catalogSource.slice(catalogSource.indexOf('const ASSETS=')+'const ASSETS='.length).trim().replace(/;$/,'')).cards;
const core=api.create(data);const plain=x=>JSON.parse(JSON.stringify(x));
assert.equal(core.catalog.length,133);assert.equal(new Set(core.locations.map(c=>c.id)).size,75);
assert.deepEqual(plain(core.groups.map(g=>g.count)),[9,9,15,4,6,12,13,13,13,16,13,10]);
assert.deepEqual(plain([0,1,2,3,4,5].map(s=>core.forScene(s).length)),[14,13,13,13,12,10]);
for(const card of core.forScene(0)){
 const [x,y,w,h]=card.location.at;
 assert(!(x<75&&x+w>46&&y<62&&y+h>5),'Main-tree wish area must stay free of collectible glints: '+card.id);
}
assert.equal(core.catalog.filter(c=>!c.source&&c.location).length,43,'Original fixed discoveries remain available');
assert.deepEqual(plain(core.card('disney-02').location),{id:'disney-02',scene:2,at:[41,12,5,8]});
assert.deepEqual(plain(core.card('disney-09').location),{id:'disney-09',scene:1,at:[5,43,4.5,7]});
const before=JSON.stringify(core.locations);let state=core.empty();
for(const c of core.catalog){
 const old=plain(state);const next=core.collect(state,c.id);assert.deepEqual(plain(state),old);state=next;
 assert.equal(state.owned.filter(id=>id===c.id).length,1);state=core.collect(state,c.id);
 assert.equal(state.owned.filter(id=>id===c.id).length,1);
 if(c.location){const spot=core.forScene(c.location.scene).find(x=>x.id===c.id);assert(spot);assert.equal(spot.id,c.id);
 const [x,y,w,h]=c.location.at;assert(x>=0&&y>=0&&w>0&&h>0&&x+w<=100&&y+h<=100);}
 else assert.equal(c.source,'minigame');
}
assert.equal(state.owned.length,133);assert.equal(JSON.stringify(core.locations),before);assert.equal(state.celebrated.length,12);
assert.deepEqual(plain(core.validate(JSON.parse(JSON.stringify(state)))),plain(state));
assert.equal(core.validate({version:1,owned:['unknown',core.catalog[0].id,core.catalog[0].id],page:99}).owned.length,1);
assert.equal(core.validate({version:1,owned:[],page:99}).page,11);
assert.throws(()=>core.collect(core.empty(),'unknown'));
assert.throws(()=>api.create({...data,cards:data.cards.slice(1)}));
assert.throws(()=>api.create({...data,cards:[...data.cards,data.cards[0]]}));
for(const width of [320,390,1024]){assert.equal(api.swipeDelta(-100,5,width),1);assert.equal(api.swipeDelta(100,5,width),-1);assert.equal(api.swipeDelta(5,100,width),0);assert.equal(api.swipeDelta(20,5,width),0);}
assert(!/Math\.random|randomIndex|crypto/.test(source),'Card locations cannot be random');
let rewards=core.empty();const awarded=new Set();let completions=[];
for(let i=0;i<58;i++){const result=core.reward(rewards,i*37);assert(result.card);assert(!awarded.has(result.card.id));assert.equal(result.card.source,'minigame');assert(!result.card.location);awarded.add(result.card.id);rewards=result.state;completions.push(...result.completed);}
assert.equal(awarded.size,58);assert(!awarded.has('disney-09'));assert.equal(core.reward(rewards).card,null);assert.deepEqual([...core.reward(rewards).completed],[]);
assert.deepEqual(completions,['aristocats'],'Only the new category is earned entirely through games');
assert.equal(rewards.owned.filter(id=>core.card(id).location).length,0,'Rewards never consume fixed discoveries');
for(const card of core.catalog.filter(c=>c.location&&c.source==='minigame'))rewards=core.collect(rewards,card.id);
assert.equal(rewards.celebrated.length,6,'Five existing categories and Aristocats complete after game and scene cards');
const migrated=core.validate({version:1,owned:['disney-09','avatar-01','jack-09'],page:0,celebrated:[]});
assert.equal(migrated.owned.length,3,'Moving a card to scenery preserves old win ownership');
assert.equal(core.collect(migrated,'disney-09').owned.length,3,'Finding a previously won card never duplicates it');
const oldOwned=core.forCategory('grinch').map(c=>c.id);assert.deepEqual([...core.validate({version:1,owned:oldOwned,page:0}).celebrated],['grinch']);
console.log('PASS: 133 cards, 75 fixed locations including Disney 9, 58 unique win rewards, original discoveries and saved ownership preserved, category completion and mouse/touch navigation.');
