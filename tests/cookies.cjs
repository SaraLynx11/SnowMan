'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const scope=vm.createContext({});vm.runInContext(fs.readFileSync('js/cookies/core.js','utf8'),scope);const c=scope.NavidadCookieCore,plain=v=>JSON.parse(JSON.stringify(v));
assert.equal(c.BASES.length,7);assert.equal(c.FRIENDS.length,5);assert.equal(c.ORNAMENTS.length,7);
assert.equal(c.COLORS.length,7);for(const color of ['#38a9ff','#ff65b6','#a97aff'])assert.equal(c.design({strokes:[{color,width:12,points:[[100,100],[150,150]]}]}).strokes[0].color,color);
for(const def of [...c.BASES,...c.FRIENDS,...c.ORNAMENTS].filter(d=>d.image)){
 const image=fs.readFileSync(c.SOURCES[def.image]);assert.equal(image.toString('ascii',1,4),'PNG');const width=image.readUInt32BE(16),height=image.readUInt32BE(20),[x,y,w,h]=def.rect;assert(x>=0&&y>=0&&w>0&&h>0&&x+w<=width&&y+h<=height,def.id);
}
assert(fs.existsSync('assets/images/cookies/forest.png'));assert(fs.existsSync(c.SOURCES.sign));
let s=c.empty();s.draft.base='star';s.draft.message='Para vos, feliz Navidad';s.draft.sign=true;s.draft.friend={id:'bear',x:190,y:740,size:220,angle:0};s.draft.objects.push({id:'d1',kind:'gift',x:450,y:400,size:100,angle:0});s.draft.strokes=[{color:c.COLORS[0],width:12,points:[[300,400],[320,410],[340,420]]}];
const before=JSON.stringify(s),saved=c.save(s,'cookie-test-one');assert.equal(JSON.stringify(s),before,'Saving must not mutate previous gallery state');assert.equal(saved.items.length,1);assert.equal(saved.editing,'cookie-test-one');assert.equal(saved.items[0].design.base,'star');assert.equal(saved.items[0].design.friend.id,'bear');
saved.draft.message='Otro mensaje';const edited=c.save(saved,'cookie-test-one');assert.equal(edited.items.length,1);assert.equal(edited.items[0].design.message,'Otro mensaje');assert.equal(saved.items[0].design.message,'Para vos, feliz Navidad');
assert.deepEqual(plain(c.validate(JSON.parse(JSON.stringify(edited)))),plain(edited));
let position=c.update(s.draft,'d1',{x:600,y:500,size:140,angle:60});assert.equal(s.draft.objects[0].x,450);assert.equal(position.objects[0].x,600);assert.equal(position.objects[0].angle,60);assert.equal(c.hit(position,600,500),'d1');assert.equal(c.hit(position,950,30),null);
position=c.update(position,'sign',{x:-50,y:2000,size:900,angle:1000});assert.equal(position.signX,70);assert.equal(position.signY,900);assert.equal(position.signSize,420);assert.equal(position.signAngle,180);
assert.equal(c.remove(position,'d1').objects.length,0);assert.equal(c.remove(position,'friend').friend,null);assert.equal(c.remove(position,'sign').sign,false);
const bad=c.design({base:'remote.png',message:'  Hola\n mundo\u0000 '+ 'a'.repeat(90),sign:'true',friend:{id:'unknown'},objects:[{id:'d1',kind:'gift',x:Infinity,y:-500,size:10000,angle:NaN},{id:'d1',kind:'snow'},{id:'d2',kind:'url(https://x)'},{id:'<img>',kind:'gift'}],strokes:[{color:'url(https://x)',points:[[1,2]]},{color:c.COLORS[0],width:999,points:[[NaN,0],[30,40],[Infinity,0]]}]});
assert.equal(bad.base,'tree');assert.equal(bad.message.length,60);assert(!/\n|\u0000/.test(bad.message));assert.equal(bad.sign,false);assert.equal(bad.friend,null);assert.equal(bad.objects.length,1);assert.equal(bad.objects[0].x,500);assert.equal(bad.objects[0].y,30);assert.equal(bad.objects[0].size,420);assert.equal(bad.strokes.length,1);assert.equal(bad.strokes[0].width,35);assert.deepEqual(plain(bad.strokes[0].points),[[30,40]]);
let full=c.empty();for(let i=0;i<c.LIMIT;i++)full=c.save(full,'cookie-limit-'+i);assert.equal(full.items.length,30);assert.throws(()=>c.save(full,'cookie-over-limit'));assert.equal(c.save(full,'cookie-limit-0').items.length,30);
assert.throws(()=>c.save(s,'../../secrets'));assert.equal(c.validate({version:2,items:[]}).items.length,0);assert.equal(c.validate({version:1,items:[...saved.items,...saved.items],editing:'missing'}).items.length,1);
assert.equal(c.validate({version:1,items:[],editing:'missing'}).editing,null);
const ui=fs.readFileSync('js/cookies/workshop.js','utf8');assert(!/fetch\s*\(|innerHTML|eval\s*\(|XMLHttpRequest/.test(ui));assert(ui.includes('exporter.save(output)'));assert(ui.includes("mode==='icing'"));assert(ui.includes('core.update(state.draft,drag.key'));assert(ui.includes("core.KEY,JSON.stringify(state)"));
console.log('PASS: seven original cookie shapes, five friends, local transparent assets, saved gallery and draft, edit-without-duplication, movement/rotation hit detection, bounds, text limits, safe validation and storage limits.');
