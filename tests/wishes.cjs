'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),png=require('./png-rgba.cjs');
const root={location:{protocol:'http:'}},scope=vm.createContext({window:root});
vm.runInContext(fs.readFileSync('js/wishes/core.js','utf8'),scope);vm.runInContext(fs.readFileSync('js/cookies/pixels.js','utf8'),scope);
const core=root.NavidadWishCore,pixels=root.NavidadCookiePixels,plain=o=>JSON.parse(JSON.stringify(o));
assert.equal(core.ORNAMENTS.length,16);assert.equal(core.SLOTS.length,24);assert.equal(new Set(core.SLOTS.map(p=>p.join(','))).size,24);assert(core.SLOTS.every(([x,y])=>x>50&&x<68&&y>10&&y<52));
let state=core.empty();const frozen=JSON.stringify(state);state=core.save(state,{id:'wish-test',ornament:3,message:'  Paz y alegría\npara todos.  '});assert.equal(JSON.stringify(core.empty()),frozen);assert.equal(state.items[0].message,'Paz y alegría\npara todos.');assert.equal(state.items[0].slot,0);
const edited=core.save(state,{id:'wish-test',ornament:5,message:'Otro deseo'});assert.equal(edited.items.length,1);assert.equal(edited.items[0].slot,0);assert.equal(state.items[0].message,'Paz y alegría\npara todos.');
for(let i=1;i<24;i++)state=core.save(state,{id:'wish-'+i,ornament:i%16,message:'Deseo '+i});assert.equal(state.items.length,24);assert.throws(()=>core.save(state,{id:'wish-extra',ornament:1,message:'Hola'}));
let removed=core.remove(state,'wish-5');removed=core.save(removed,{id:'wish-new',ornament:2,message:'Nuevo'});assert.equal(removed.items.at(-1).slot,5);assert.deepEqual(plain(core.validate(JSON.parse(JSON.stringify(removed)))),plain(removed));
for(const item of [{id:'wish-empty',ornament:1,message:'  '},{id:'wish-invalid',ornament:99,message:'Hola'},{id:'../path',ornament:1,message:'Hola'}])assert.throws(()=>core.save(core.empty(),item));
assert.equal(core.text('a'.repeat(1000)).length,800);assert(!core.text('Hola\u0000\r\nchao').includes('\u0000'));assert.equal(core.validate({version:2,items:[]}).items.length,0);
assert.equal(core.validate({version:1,items:[state.items[0],state.items[0],{...state.items[1],slot:0}]}).items.length,1);
const image=png('assets/images/wishes/ornaments-v2.png');
const localMedia={};vm.runInNewContext(fs.readFileSync('js/wishes/media.js','utf8'),{window:localMedia});assert.deepEqual(Buffer.from(localMedia.NavidadWishAtlas.split(',')[1],'base64'),fs.readFileSync('assets/images/wishes/ornaments-v2.png'),'Direct-file artwork preserves the complete original bytes');
for(let i=0;i<16;i++){
 const [x,y,w,h]=core.rect(i,image.w,image.h);assert(x>=0&&y>=0&&x+w<=image.w&&y+h<=image.h);const data=new Uint8ClampedArray(w*h*4);
 for(let row=0;row<h;row++)data.set(image.rgba.subarray(((y+row)*image.w+x)*4,((y+row)*image.w+x+w)*4),row*w*4);
 pixels.isolate(data,w,h);let minX=w,minY=h,maxX=0,maxY=0,count=0;
 for(let p=0;p<w*h;p++)if(data[p*4+3]>100){count++;minX=Math.min(minX,p%w);maxX=Math.max(maxX,p%w);minY=Math.min(minY,Math.floor(p/w));maxY=Math.max(maxY,Math.floor(p/w));}
 assert(count>w*h*.1,core.ORNAMENTS[i]+' complete silhouette');assert(minX>1&&minY>1&&maxX<w-2&&maxY<h-2,core.ORNAMENTS[i]+' does not touch source edges');
}
class Element{
 constructor(){this.children=[];this.dataset={};this.style={};this.events={};this.hidden=false;this.value='';this.textContent='';this.width=160;this.height=160;}
 append(...v){this.children.push(...v);}replaceChildren(...v){this.children=v;}replaceChild(a,b){this.children[this.children.indexOf(b)]=a;}get firstChild(){return this.children[0];}
 setAttribute(k,v){this[k]=v;}addEventListener(k,fn){this.events[k]=fn;}
 getContext(){return {drawImage(){},putImageData(){},getImageData:(x,y,w,h)=>{const data=new Uint8ClampedArray(w*h*4);data[3]=255;return {data};}};}
}
const nodes=new Map(),$=s=>{if(!nodes.has(s))nodes.set(s,new Element());return nodes.get(s);},storage=new Map(),opened=[];
const env=vm.createContext({window:root,NavidadWishCore:core,NavidadCookiePixels:pixels,Uint8ClampedArray,Image:class{constructor(){this.naturalWidth=1263;this.naturalHeight=1246;}async decode(){}},document:{querySelector:$,createElement:()=>new Element()},addEventListener(){}});
vm.runInContext(fs.readFileSync('js/wishes/tree.js','utf8'),env);
const app=root.NavidadWishes.create({readStore:k=>storage.get(k),writeStore:(k,v)=>{storage.set(k,v);return true;},openDialog:id=>{opened.push(id);$(id).open=true;},closeDialog:n=>{n.open=false;n.events.close?.();},closeGifts(){}});
app.renderScene(0);assert.equal($('#wishLayer').children.length,0);assert.equal($('#wishActions').children.length,1);$('#wishActions').children[0].onclick();assert.equal($('#wishPalette').children.length,16);$('#wishPalette').children[15].onclick();
$('#wishText').value='Que tengamos una hermosa Navidad. <img src=x onerror=alert(1)>';$('#wishForm').events.submit({preventDefault(){}});
assert.equal(JSON.parse(storage.get(core.KEY)).items.length,1);assert.equal($('#wishMessage').textContent,$('#wishText').value);assert.equal($('#wishRead').hidden,false);assert.equal($('#wishLayer').children.length,1);
$('#wishLayer').children[0].onclick();assert($('#wishTitle').textContent.includes('guarda'));$('#wishEdit').onclick();$('#wishText').value='Deseo editado';$('#wishForm').events.submit({preventDefault(){}});assert.equal(JSON.parse(storage.get(core.KEY)).items.length,1);assert.equal($('#wishMessage').textContent,'Deseo editado');
app.renderScene(1);assert.equal($('#wishActions').hidden,true);assert.equal($('#wishActions').children.length,0);assert.equal($('#wishLayer').hidden,true);assert.equal($('#wishLayer').children.length,0);app.renderScene(0);assert.equal($('#wishLayer').children.length,1);
$('#wishRemove').onclick();assert.equal(JSON.parse(storage.get(core.KEY)).items.length,1);$('#wishRemove').onclick();assert.equal(JSON.parse(storage.get(core.KEY)).items.length,0);
const html=fs.readFileSync('index.html','utf8');assert(!html.includes('cookieExportArea'));assert(html.includes('class="prize-panel"'));assert(!/innerHTML|fetch\s*\(/.test(fs.readFileSync('js/wishes/tree.js','utf8')));
module.exports=(async()=>{await Promise.resolve();await Promise.resolve();console.log('PASS: 16 clean ornament silhouettes with complete edges, 24 fixed tree positions, wish creation/reopening/editing/removal, persistence and limits, literal safe text, scene isolation, no download banner and external prize-panel wrapper.');})();
