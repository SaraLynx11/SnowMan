'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const root={},tasks=new Map();let seq=0;
const node=()=>({className:'',style:{cssText:''},textContent:'',children:[],shown:false,classList:{add(){},remove(){},toggle(){}},replaceChildren(){this.children=[];},append(n){this.children.push(n);},showPopover(){this.shown=true;},hidePopover(){this.shown=false;}});
root.NavidadGameArt={sprite:(_,cls)=>Object.assign(node(),{className:cls})};
vm.runInNewContext(fs.readFileSync('js/celebration.js','utf8'),{window:root,document:{createElement:node},setTimeout:(fn,ms)=>{const id=++seq;tasks.set(id,{fn,ms});return id;},clearTimeout:id=>tasks.delete(id)});
const holder=node();let motion=true;const fx=root.NavidadCelebration.create({holder,motion:()=>motion});
function checkRain(count,sparks){
 assert(holder.shown);assert.equal(tasks.size,1);
 const pieces=holder.children.filter(n=>n.className==='christmas-confetti'),stars=holder.children.filter(n=>n.className.startsWith('christmas-sparkle'));
 assert.equal(pieces.length,count);assert.equal(stars.length,sparks);
 const value=(n,key)=>Number(n.style.cssText.match(new RegExp('--'+key+':(-?[0-9.]+)'))[1]);
 const xs=pieces.map(n=>value(n,'rain-x'));assert(Math.min(...xs)<5&&Math.max(...xs)>95);
 for(const p of pieces){assert(!p.style.cssText.includes('--launch'));assert((value(p,'flight')+value(p,'delay'))*1000<tasks.values().next().value.ms);}
 for(let q=0;q<4;q++)assert(xs.some(x=>x>=q*25&&x<(q+1)*25));
 assert(stars.some(n=>value(n,'spark-y')<10));assert(stars.some(n=>value(n,'spark-y')>85));assert(stars.some(n=>n.className.includes('is-flare')));
}
fx.burst({role:true});checkRain(44,40);assert(holder.children.at(-1).textContent.includes('rol navideño'));
fx.burst();checkRain(32,32);assert.equal(holder.children.length,64);
fx.clear();assert.equal(holder.children.length,0);assert(!holder.shown);assert.equal(tasks.size,0);
motion=false;fx.burst({role:true});assert.equal(holder.children.length,0);assert.equal(tasks.size,0);
motion=true;fx.burst({category:'Pokémon'});checkRain(44,40);assert.equal(holder.children.at(-1).textContent,'¡Completaste Pokémon!');
tasks.values().next().value.fn();assert.equal(holder.children.length,0);assert.equal(tasks.size,0);
const css=fs.readFileSync('css/arcade.css','utf8');assert(css.includes('@keyframes christmasRain'));assert(css.includes('@keyframes christmasTwinkle'));assert(!css.includes('christmasFlight'));
module.exports=Promise.resolve();console.log('PASS: full-screen Christmas rain and sparkles, role/category banners, complete flight duration, replacement cleanup and reduced motion.');
