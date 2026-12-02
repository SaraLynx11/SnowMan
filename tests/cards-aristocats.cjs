'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const before=JSON.parse(fs.readFileSync('tests/fixtures/album-before-aristocats.json','utf8'));
const raw=fs.readFileSync('js/assets.js','utf8'),data=JSON.parse(raw.split('const ASSETS=')[1].trim().replace(/;$/,'')).cards;
assert.equal(before.cards.length,123);assert.deepEqual(data.cards.slice(0,123),before.cards,'All existing IDs, numbers, dimensions and image paths stay intact');
assert.deepEqual(data.categories.slice(0,before.categories.length),before.categories,'Existing category order stays intact');
const root={};vm.runInNewContext(fs.readFileSync('js/cards/core.js','utf8'),{window:root});const core=root.Navidad4CardsCore.create(data),plain=v=>JSON.parse(JSON.stringify(v));
const added=core.forCategory('aristocats');assert.equal(added.length,10);assert.equal(core.groups.at(-1).name,'Los aristogatos');
assert.deepEqual(plain(added.map(c=>c.number)),[1,2,3,4,5,6,7,8,9,10]);
for(const card of added){assert.equal(card.source,'minigame');assert.equal(card.location,null);assert(card.width>0&&card.height>0);assert(fs.statSync(card.src).size>0);}
const owned=core.catalog.filter(c=>c.category!=='aristocats').map(c=>c.id),completed=core.groups.slice(0,-1).map(g=>g.id);
const old={version:1,owned:plain(owned),page:10,celebrated:plain(completed)},saved=JSON.stringify(old);
let state=core.validate(JSON.parse(saved));assert.deepEqual(plain(state),old,'An old complete album remains complete on all eleven original pages');
assert.deepEqual(plain(core.validate({version:1,owned:old.owned,page:10}).celebrated),old.celebrated,'Older saves without celebration bookkeeping also migrate');
for(let n=0;n<10;n++){
 const result=core.reward(state,37*n);assert.equal(result.card.category,'aristocats');assert(!state.owned.includes(result.card.id));
 assert.deepEqual(plain(result.completed),n===9?['aristocats']:[],'Only the newly completed page celebrates');
 state=result.state;assert.deepEqual(plain(state.owned.slice(0,123)),old.owned);assert.deepEqual(plain(state.celebrated.slice(0,11)),old.celebrated);
}
assert.equal(state.owned.length,133);assert.equal(state.celebrated.length,12);assert.equal(core.reward(state).card,null);assert.equal(JSON.stringify(old),saved);
const some={version:1,owned:old.owned.filter((_,n)=>n%3===0),page:5,celebrated:[]};assert.deepEqual(plain(core.validate(some)),some,'Partial collections also keep every earned card and page');
assert(fs.readFileSync('js/cards/album.js','utf8').includes("KEY='navidad4-cards-v3'"),'Use the same production album storage key');
console.log('PASS: ten game-only Aristocats cards; all 123 original card records unchanged; complete and partial albums preserved; eleven completed pages retained; new page celebrates exactly once.');
