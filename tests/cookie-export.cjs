'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),readPNG=require('./png-rgba.cjs');
const scope=vm.createContext({});vm.runInContext(fs.readFileSync('js/cookies/core.js','utf8'),scope);vm.runInContext(fs.readFileSync('js/cookies/pixels.js','utf8'),scope);
const core=scope.NavidadCookieCore,pixels=scope.NavidadCookiePixels,source=readPNG(core.SOURCES.bases);
function crop(def){const [x,y,w,h]=def.rect,out=new Uint8ClampedArray(w*h*4);for(let row=0;row<h;row++)out.set(source.rgba.subarray(((y+row)*source.w+x)*4,((y+row)*source.w+x+w)*4),row*w*4);return out;}
let trimmed=0;
for(const def of core.BASES.filter(b=>b.image==='bases')){
 const raw=crop(def),clean=new Uint8ClampedArray(raw),[, ,w,h]=def.rect;pixels.isolate(clean,w,h);let kept=0,removed=0;
 for(let i=0;i<clean.length;i+=4){assert.equal(clean[i],raw[i]);assert.equal(clean[i+1],raw[i+1]);assert.equal(clean[i+2],raw[i+2]);if(clean[i+3]){assert.equal(clean[i+3],raw[i+3]);kept++;}if(raw[i+3]>=24&&clean[i+3]===0)removed++;}
 assert(kept>w*h*.25,def.id+' main silhouette retained');if(removed>500)trimmed++;
 const again=new Uint8ClampedArray(clean);pixels.isolate(again,w,h);assert.deepEqual(again,clean,'Isolation is stable across redraws');
}
assert(trimmed>=4,'The real sheet contains fragments in at least four rectangular selections');
const local={};vm.runInNewContext(fs.readFileSync('js/cookies/media-local.js','utf8'),{window:local});
for(const [key,src] of Object.entries(local.NavidadCookieLocalMedia)){assert(src.startsWith('data:image/png;base64,'));const file=key==='atlas'?'assets/images/arcade/christmas-atlas.png':core.SOURCES[key];assert.deepEqual(Buffer.from(src.split(',')[1],'base64'),fs.readFileSync(file),'Local fallback preserves exact original image bytes: '+key);}
const nodes={links:[],clicks:0},messages=[],tasks=new Map(),revoked=[],blobs=[];let sequence=0;
const root={clearTimeout:id=>tasks.delete(id)};vm.runInNewContext(fs.readFileSync('js/cookies/download.js','utf8'),{window:root,Uint8Array});
const doc={createElement:()=>{const link={attached:false,hidden:false,click(){assert(this.attached);assert(this.hidden);assert(this.href.startsWith('blob:'));assert.equal(this.download,'mi-galletita-navidad.png');nodes.clicks++;},remove(){this.attached=false;}};nodes.links.push(link);return link;},body:{append:n=>n.attached=true}};
const exporter=root.NavidadCookieDownload.create({document:doc,url:{createObjectURL:b=>{blobs.push(b);return 'blob:test-'+blobs.length;},revokeObjectURL:s=>revoked.push(s)},Blob:Blob,decode:s=>Buffer.from(s,'base64').toString('binary'),later:(fn,time)=>{assert(time>=60000);const id=++sequence;tasks.set(id,fn);return id;},status:s=>messages.push(s)});
const png=fs.readFileSync(core.SOURCES.candy),canvas={toDataURL:type=>{assert.equal(type,'image/png');return 'data:image/png;base64,'+png.toString('base64');}};
assert.equal(exporter.save(canvas),true);assert.equal(nodes.clicks,1,'Download starts before the click handler returns');assert.equal(nodes.links.at(-1).hidden,true);assert.equal(messages.at(-1),'');assert.equal(tasks.size,1);
assert.equal(exporter.save(canvas),true);assert.equal(nodes.clicks,2);assert.deepEqual(revoked,['blob:test-1']);assert.equal(tasks.size,1);assert.equal(blobs[0].type,'image/png');
assert.equal(exporter.save({toDataURL(){throw Object.assign(Error('Tainted'),{name:'SecurityError'});}}),false);assert(messages.at(-1).includes('Recargá'));assert.equal(nodes.clicks,2);
assert.equal(exporter.save({toDataURL:()=> 'data:,'}),false);assert.equal(nodes.clicks,2);exporter.clear();assert(nodes.links.every(n=>!n.attached));assert.equal(tasks.size,0);assert(revoked.includes('blob:test-2'));
module.exports=(async()=>{
 assert.deepEqual(Buffer.from(await blobs[0].arrayBuffer()),png);
 const workshop=fs.readFileSync('js/cookies/workshop.js','utf8'),loader=workshop.slice(workshop.indexOf(' async function sources(){'),workshop.indexOf(' const exporter='));
 for(const protocol of ['http:','https:','file:']){
  let scripts=0;const root={location:{protocol}},context=vm.createContext({root,core,document:{createElement:()=>({}),head:{append:script=>{scripts++;assert.equal(script.src,'js/cookies/media-local.js');root.NavidadCookieLocalMedia=local.NavidadCookieLocalMedia;script.onload();}}}});
  const result=await vm.runInContext(loader+'\nsources();',context);assert.equal(scripts,protocol==='file:'?1:0);assert.equal(result.bases.startsWith('data:'),protocol==='file:');assert.equal(result.atlas.startsWith('data:'),protocol==='file:');
  if(protocol==='file:'){await vm.runInContext('sources()',context);assert.equal(scripts,1,'Already loaded local media is reused');}
 }
 console.log('PASS: real cookie-sheet fragments removed with original colors retained; file/http/https media loading; synchronous attached PNG download link, valid PNG bytes, no download banner, safe errors and delayed URL cleanup.');
})();
