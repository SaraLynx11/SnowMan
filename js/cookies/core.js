/* Cookie designs contain only local asset names and normalized coordinates. */
(function(root){
'use strict';
const KEY='navidad4-cookies-v1',LIMIT=30;
const BASES=Object.freeze([
 {id:'tree',name:'Árbol',image:'bases',rect:[60,130,400,500]},
 {id:'star',name:'Estrella',image:'bases',rect:[533,164,445,430]},
 {id:'mitten',name:'Guante',image:'bases',rect:[350,573,380,430]},
 {id:'snowflake',name:'Copo',image:'bases',rect:[40,876,415,480]},
 {id:'gingerbread',name:'Jengibre',image:'bases',rect:[562,895,415,512]},
 {id:'stocking',name:'Media',image:'stocking',rect:[80,170,960,980]},
 {id:'candy',name:'Bastón',image:'candy',rect:[10,5,950,1520]}
].map(Object.freeze));
const FRIENDS=Object.freeze([
 {id:'reindeer',name:'Reno',image:'friends',rect:[24,86,412,550]},
 {id:'snowman',name:'Muñeco de nieve',image:'friends',rect:[446,108,445,535]},
 {id:'ginger',name:'Muñequito de jengibre',image:'friends',rect:[900,88,417,550]},
 {id:'fir',name:'Arbolito',image:'friends',rect:[1325,94,407,540]},
 {id:'bear',name:'Osito',image:'friends',rect:[1740,110,430,530]}
].map(Object.freeze));
const ORNAMENTS=Object.freeze([
 {id:'candy',name:'Bastón de caramelo',image:'candy',rect:[10,5,950,1520]},
 {id:'snow',name:'Copo de nieve',sprite:'snow'}, {id:'hat',name:'Gorro navideño',sprite:'hat'},
 {id:'tree',name:'Arbolito brillante',sprite:'tree'}, {id:'snowman',name:'Muñeco de nieve',sprite:'snowman'},
 {id:'gift',name:'Regalito',sprite:'gift'}, {id:'bow',name:'Bastón con moño',sprite:'candy'}
].map(Object.freeze));
const COLORS=Object.freeze(['#fff4de','#d84945','#3a805c','#e7b34d','#38a9ff','#ff65b6','#a97aff']);
const SOURCES=Object.freeze(Object.fromEntries(['bases','candy','sign','stocking','friends'].map(n=>[n,'assets/images/cookies/'+n+'.png'])));
function clamp(n,lo,hi,fallback=lo){return Number.isFinite(n)?Math.max(lo,Math.min(hi,Math.round(n*10)/10)):fallback;}
function text(s){return typeof s==='string'?s.replace(/[\u0000-\u001f\u007f]/g,' ').replace(/\s+/g,' ').trim().slice(0,60):'';}
function emptyDesign(base='tree'){return {base:BASES.some(b=>b.id===base)?base:'tree',message:'Feliz Navidad',sign:false,signX:735,signY:745,signSize:300,signAngle:0,friend:null,objects:[],strokes:[]};}
function positioned(item,size=100){return {x:clamp(item?.x,30,970,500),y:clamp(item?.y,30,970,450),size:clamp(item?.size,35,420,size),angle:clamp(item?.angle,-180,180,0)};}
function design(raw){
 const d=emptyDesign();if(!raw||typeof raw!=='object')return d;
 if(BASES.some(b=>b.id===raw.base))d.base=raw.base;d.message=text(raw.message);d.sign=raw.sign===true;
 d.signX=clamp(raw.signX,70,930,735);d.signY=clamp(raw.signY,100,900,745);d.signSize=clamp(raw.signSize,180,420,300);d.signAngle=clamp(raw.signAngle,-180,180,0);
 if(FRIENDS.some(f=>f.id===raw.friend?.id))d.friend={id:raw.friend.id,...positioned(raw.friend,240)};
 const ids=new Set();for(const o of Array.isArray(raw.objects)?raw.objects.slice(0,30):[]){
  if(!ORNAMENTS.some(a=>a.id===o?.kind)||typeof o.id!=='string'||!/^d[0-9]{1,8}$/.test(o.id)||ids.has(o.id))continue;
  ids.add(o.id);d.objects.push({id:o.id,kind:o.kind,...positioned(o)});
 }
 for(const s of Array.isArray(raw.strokes)?raw.strokes.slice(0,40):[]){
  if(!COLORS.includes(s?.color)||!Array.isArray(s.points))continue;
  const points=s.points.slice(0,160).filter(p=>Array.isArray(p)&&Number.isFinite(p[0])&&Number.isFinite(p[1])).map(p=>[clamp(p[0],0,1000),clamp(p[1],0,1000)]);
  if(points.length)d.strokes.push({color:s.color,width:clamp(s.width,3,35,12),points});
 }
 return d;
}
function empty(){return {version:1,items:[],draft:emptyDesign(),editing:null};}
function validate(raw){
 if(!raw||raw.version!==1||!Array.isArray(raw.items))return empty();const seen=new Set(),items=[];
 for(const item of raw.items.slice(0,LIMIT)){if(!item||typeof item.id!=='string'||!/^cookie-[a-z0-9-]{1,60}$/.test(item.id)||seen.has(item.id))continue;seen.add(item.id);items.push({id:item.id,design:design(item.design)});}
 return {version:1,items,draft:design(raw.draft),editing:seen.has(raw.editing)?raw.editing:null};
}
function save(raw,id){
 const s=validate(raw);if(typeof id!=='string'||!/^cookie-[a-z0-9-]{1,60}$/.test(id))throw Error('Identificador inválido');
 const index=s.items.findIndex(c=>c.id===id),entry={id,design:design(s.draft)};
 if(index<0){if(s.items.length>=LIMIT)throw Error('Podés guardar hasta '+LIMIT+' galletitas. Editá una de las que ya tenés.');s.items.push(entry);}else s.items[index]=entry;
 s.editing=id;return s;
}
function target(d,key){if(key==='sign')return d.sign?{x:d.signX,y:d.signY,size:d.signSize,angle:d.signAngle}:null;if(key==='friend')return d.friend;return d.objects.find(o=>o.id===key)||null;}
function update(d,key,patch){
 const next=design(d),item=target(next,key);if(!item)return next;
 if(key==='sign'){for(const [k,v] of Object.entries(patch))if(['x','y','size','angle'].includes(k))next['sign'+k[0].toUpperCase()+k.slice(1)]=v;}
 else Object.assign(item,patch);return design(next);
}
function remove(d,key){const next=design(d);if(key==='sign')next.sign=false;else if(key==='friend')next.friend=null;else next.objects=next.objects.filter(o=>o.id!==key);return next;}
function hit(d,x,y){
 const entries=[...d.objects.map(o=>[o.id,o]),...(d.friend?[['friend',d.friend]]:[]),...(d.sign?[['sign',target(d,'sign')]]:[])];
 for(const [key,o] of entries.reverse()){
  const angle=-o.angle*Math.PI/180,dx=x-o.x,dy=y-o.y,px=dx*Math.cos(angle)-dy*Math.sin(angle),py=dx*Math.sin(angle)+dy*Math.cos(angle);
  const definition=key==='friend'?FRIENDS.find(f=>f.id===o.id):key==='sign'?{rect:[0,0,950,1240]}:ORNAMENTS.find(a=>a.id===o.kind);
  const ratio=definition?.rect?definition.rect[2]/definition.rect[3]:1,w=o.size,h=o.size/ratio;
  if(Math.abs(px)<=w/2+10&&Math.abs(py)<=h/2+10)return key;
 }
 return null;
}
root.NavidadCookieCore=Object.freeze({KEY,LIMIT,BASES,FRIENDS,ORNAMENTS,COLORS,SOURCES,empty,emptyDesign,design,validate,save,target,update,remove,hit,text});
})(typeof window!=='undefined'?window:globalThis);
