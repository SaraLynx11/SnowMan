'use strict';
const fs = require('node:fs'), vm = require('node:vm'), assert = require('node:assert/strict');
const source = fs.readFileSync('js/core.js','utf8');
new vm.Script(source,{filename:'navidad4-core.js'});
const context = vm.createContext({window:{}, crypto:require('node:crypto').webcrypto, Intl, Date, Uint32Array});
// Exercise inventory permutations in an isolated test-only edition.
const trialSource=source.replace('modoPrueba: false','modoPrueba: true').replace('especialDisponibleEnPrueba: false','especialDisponibleEnPrueba: true');
vm.runInContext(trialSource,context);
const r = context.window.Navidad4Core, at = value => new Date(value);
const boundary = at('2026-12-24T03:00:00.000Z'), firstDay = at('2026-12-01T03:00:00.000Z');
assert.equal(r.CONFIG.modoPrueba,true);
assert.equal(r.CONFIG.aperturaEspecial,'2026-12-24T00:00:00-03:00');
assert.equal(r.pool.length,24);
assert.equal(r.TOTAL_GIFTS,25);
assert.equal(r.SPECIAL_BOX,25);
assert.equal(r.catalog.length,11);
assert.equal(r.MINIGAME_BOXES.length,15);
assert.equal(new Set(r.MINIGAME_BOXES).size,15);
assert.equal(r.minigameFor(25),null);
assert.equal(new Set(commonGames()).size,11);
for(let kind=0;kind<11;kind++)assert.equal(commonGames().filter(x=>x===kind).length,kind<4?2:1);
function commonGames(){return Array.from({length:24},(_,i)=>r.minigameFor(i+1)).filter(x=>x!==null);}
assert.equal(commonGames().length,15);
assert.equal(r.normalizeName('  Luz   del Mar  '),'Luz del Mar');
assert.equal(r.normalizeName('   '),'');
assert.equal(r.normalizeName('x'.repeat(33)),'');
assert.equal(r.normalizeName('a'.repeat(32)),'a'.repeat(32));
assert.equal(r.normalizeName('Lu\u202ez'),'Luz');
for(const award of r.catalog){const message=r.prizeMessage('Prueba',{kind:award.id});assert(message.startsWith('Prueba, ganaste '));assert(!message.includes('ganaste Ganaste'));}
assert.equal(r.prizeMessage('Prueba',{kind:'points5000'}),'Prueba, ganaste 5.000 puntos de Kick');
assert.throws(()=>r.prizeMessage('',{kind:'coal'}));
assert.equal(r.open(r.empty(),25,new Date('2026-12-24T02:59:59.999Z'),true).record.kind,'special');

assert.equal(r.pool.filter(ticket => ticket.kind === 'coal').length,5);
for (const points of [2000,5000,10000,50000,100000]) assert.equal(r.pool.filter(ticket => ticket.kind === 'points'+points).length,3);
for (const kind of ['screen','vip','song','role']) assert.equal(r.pool.filter(ticket => ticket.kind === kind).length,1);
assert.deepEqual([1,2,3,4,5].map(house => r.giftsForHouse(house).length),[5,5,5,5,4]);
assert.deepEqual([...r.giftsForHouse(0)],[25]);
assert.deepEqual([...r.giftsForHouse('village')],[25]);
const common = [1,2,3,4,5].flatMap(house => [...r.giftsForHouse(house)]);
assert.deepEqual(common,Array.from({length:24},(_,i) => i+1));
for (let box = 1; box <= 24; box++) assert(r.giftsForHouse(r.houseFor(box)).includes(box));
assert.equal(r.houseFor(25),0);
for (const invalid of [0,26,-1,1.5,NaN,'1',null]) assert.equal(r.houseFor(invalid),null);
assert.deepEqual([...r.giftsForHouse(9)],[]);

for (let iteration = 0; iteration < 100; iteration++) {
  let state = r.empty();
  const order = Array.from({length:25},(_,i) => i+1);
  for (let i=order.length-1;i>0;i--) { const j = r.randomIndex(i+1); [order[i],order[j]]=[order[j],order[i]]; }
  for (const box of order) {
    const previous = JSON.stringify(state);
    const result = r.open(state,box,boundary,true);
    assert.equal(JSON.stringify(state),previous,'Opening does not mutate the previous state');
    state = result.state;
    r.validate(state);
  }
  assert.equal(state.records.length,25);
  assert.equal(new Set(state.records.map(row => row.box)).size,25);
  assert.equal(new Set(state.records.map(row => row.prize)).size,25);
  assert.equal(r.remaining(state).length,0);
  assert.equal(new Set(state.records.filter(row => row.kind === 'coal').map(row => row.meme)).size,5);
  for (const kind of r.kinds) assert.equal(state.records.filter(row => row.kind === kind.id).length,kind.count);
  assert.throws(()=>r.open(state,order[0],boundary,true),/opened/);
}

assert.equal(r.dayKey(at('2026-12-24T02:59:59.999Z')),'2026-12-23');
assert.equal(r.dayKey(boundary),'2026-12-24');
assert.equal(r.gate(r.empty(),25,at('2026-12-24T02:59:59.999Z'),false),'specialLocked');
assert.equal(r.gate(r.empty(),25,at('2026-12-23T15:00:00Z'),false),'specialLocked');
for (const date of [boundary,at('2026-12-24T03:00:00.001Z'),at('2026-12-31T15:00:00Z'),at('2027-02-01T15:00:00Z')]) assert.equal(r.gate(r.empty(),25,date,false),null);
assert.equal(r.gate(r.empty(),25,at('2026-11-25T15:00:00Z'),true),null);
const production=vm.createContext({window:{},crypto:require('node:crypto').webcrypto,Intl,Date});vm.runInContext(source,production);
assert.equal(production.window.Navidad4Core.gate(r.empty(),25,at('2026-11-25T15:00:00Z'),true),'specialLocked');
const release=production.window.Navidad4Core;assert.equal(release.CONFIG.modoPrueba,false);assert.equal(release.CONFIG.especialDisponibleEnPrueba,false);
assert.equal(release.gate(release.empty(),1,at('2026-12-01T02:59:59.999Z'),true),'notStarted','A test argument cannot bypass the published start date');
let live=release.open(release.empty(),1,firstDay,true).state;
assert.equal(release.gate(live,7,at('2026-12-02T02:59:59.999Z'),true),'dailyLocked','A saved test preference cannot bypass the daily quota');
assert.equal(release.gate(live,7,at('2026-12-02T03:00:00Z'),true),null);
live=release.open(release.empty(),1,boundary).state;live=release.open(live,25,boundary).state;
assert.equal(live.records.length,2);assert.equal(release.gate(live,2,boundary),'dailyLocked');
const specialFirst=release.open(release.empty(),25,boundary).state;assert.equal(release.gate(specialFirst,1,boundary),null);
const restricted=vm.createContext({window:{},Intl,Date});vm.runInContext(trialSource.replace('especialDisponibleEnPrueba: true','especialDisponibleEnPrueba: false'),restricted);
assert.equal(restricted.window.Navidad4Core.gate(r.empty(),25,at('2026-11-25T15:00:00Z'),true),'specialLocked');
assert.equal(r.gate(r.empty(),1,at('2026-12-01T02:59:59.999Z'),false),'notStarted');
assert.equal(r.gate(r.empty(),1,firstDay,false),null);
let state = r.open(r.empty(),1,at('2026-12-02T02:59:59.999Z'),false).state;
assert.equal(r.gate(state,7,at('2026-12-02T02:59:59.999Z'),false),'dailyLocked','Daily quota is shared across houses');
assert.equal(r.gate(state,7,at('2026-12-02T03:00:00Z'),false),null);
assert.equal(r.gate(state,7,at('2026-12-01T15:00:00Z'),false),'dailyLocked');
state = r.open(r.empty(),1,boundary,false).state;
assert.equal(r.gate(state,25,boundary,false),null);
state = r.open(state,25,boundary,false).state;
assert.equal(r.gate(state,7,boundary,false),'dailyLocked');
r.validate(state);
state = r.open(r.empty(),25,boundary,false).state;
assert.equal(state.lastDay,null,'Special gift does not consume a common opening');
assert.equal(r.gate(state,1,boundary,false),null);

state = r.open(r.empty(),1,at('2027-01-02T15:00:00Z'),false).state;
for (const date of ['2026-12-02T15:00:00Z','2027-01-01T15:00:00Z','2027-01-02T23:59:00Z']) assert.equal(r.gate(state,2,at(date),false),'dailyLocked');
assert.equal(r.gate(state,2,at('2027-01-03T03:00:00Z'),false),null);
state = r.open(state,2,at('2026-12-02T15:00:00Z'),true).state;
assert.equal(state.lastDay,'2027-01-02');r.validate(state);
assert.throws(()=>r.validate({...state,lastDay:'2026-12-02'}));
assert.throws(()=>r.validate({...state,records:[...state.records,state.records[0]]}));
assert.throws(()=>r.validate({version:1,records:[{box:1}],lastDay:null}));
const coal = r.open(r.empty(),1,boundary,true,()=>0).state;
assert.equal(coal.records[0].kind,'coal');
assert.throws(()=>r.validate({...coal,records:[{...coal.records[0],meme:9}]}));
assert.throws(()=>r.validate({...coal,records:[{...coal.records[0],box:25}]}));
assert.throws(()=>r.validate({...coal,records:[{...coal.records[0],day:'2026-12-30'}]}));
assert.equal(r.validate({...coal,privateField:'not retained'}).privateField,undefined);
assert.equal(r.gate(r.empty(),1,new Date('bad'),false),'invalidDate');
assert.throws(()=>r.dayKey(new Date('bad')));
assert.throws(()=>r.open(r.empty(),1,boundary,true,()=>24),/Selección/);
for (const invalid of [0,-1,1.5,Infinity,4294967297]) assert.throws(()=>r.randomIndex(invalid));
assert(Object.isFrozen(r.CONFIG));assert(Object.isFrozen(r.catalog));assert(Object.isFrozen(r.pool));
assert(!/\p{Extended_Pictographic}/u.test(source),'No emoji');
assert(!/\b(?:fetch|XMLHttpRequest|WebSocket|sendBeacon)\s*\(/.test(source),'No network calls');
assert(!/\b[A-Z]:[\\/]/i.test(source),'No local personal paths');
console.log('PASS: 100 complete random inventories; exact stock; unique coal memes; 5/5/5/5/4 distribution; special 24 Dec Argentine midnight; shared daily quota; rollback; special quota isolation; immutable state transitions; validated persistence; no network or personal paths.');
