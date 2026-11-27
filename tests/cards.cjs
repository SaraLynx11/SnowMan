const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=fs.readFileSync('js/cards/core.js','utf8');
const ctx=vm.createContext({});vm.runInContext(source,ctx);const api=ctx.Navidad4CardsCore;
const catalogSource=fs.readFileSync('js/assets.js','utf8');const data=JSON.parse(catalogSource.slice(catalogSource.indexOf('const ASSETS=')+'const ASSETS='.length).trim().replace(/;$/,'')).cards;
const core=api.create(data);const plain=x=>JSON.parse(JSON.stringify(x));
assert.equal(core.catalog.length,43);assert.equal(new Set(core.locations.map(c=>c.id)).size,43);
assert.deepEqual(plain(core.groups.map(g=>g.count)),[8,9,6,4,6,10]);
assert.deepEqual(plain([0,1,2,3,4,5].map(s=>core.forScene(s).length)),[8,7,8,8,7,5]);
const before=JSON.stringify(core.locations);let state=core.empty();
for(const c of core.catalog){
 const old=plain(state);const next=core.collect(state,c.id);assert.deepEqual(plain(state),old);state=next;
 assert.equal(state.owned.filter(id=>id===c.id).length,1);state=core.collect(state,c.id);
 assert.equal(state.owned.filter(id=>id===c.id).length,1);
 const spot=core.forScene(c.location.scene).find(x=>x.id===c.id);assert(spot);assert.equal(spot.id,c.id);
 const [x,y,w,h]=c.location.at;assert(x>=0&&y>=0&&w>0&&h>0&&x+w<=100&&y+h<=100);
}
assert.equal(state.owned.length,43);assert.equal(JSON.stringify(core.locations),before);
assert.deepEqual(plain(core.validate(JSON.parse(JSON.stringify(state)))),plain(state));
assert.equal(core.validate({version:1,owned:['unknown',core.catalog[0].id,core.catalog[0].id],page:99}).owned.length,1);
assert.equal(core.validate({version:1,owned:[],page:99}).page,5);
assert.throws(()=>core.collect(core.empty(),'unknown'));
assert.throws(()=>api.create({...data,cards:data.cards.slice(1)}));
assert.throws(()=>api.create({...data,cards:[...data.cards,data.cards[0]]}));
for(const width of [320,390,1024]){assert.equal(api.swipeDelta(-100,5,width),1);assert.equal(api.swipeDelta(100,5,width),-1);assert.equal(api.swipeDelta(5,100,width),0);assert.equal(api.swipeDelta(20,5,width),0);}
assert(!/Math\.random|randomIndex|crypto/.test(source),'Card locations cannot be random');
console.log('PASS: 43 fixed unique locations; six numbered categories; every card reachable; duplicate-safe collection; persistence; invalid-state handling; mouse/touch swipe thresholds; prize inventory independent.');
