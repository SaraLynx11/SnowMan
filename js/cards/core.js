/* Fixed card locations and independent, local album progress. */
(function(root){
'use strict';
const GROUPS=Object.freeze([
 {id:'disney',name:'Disney',count:9},{id:'grinch',name:'El Grinch',count:9},
 {id:'jack',name:'El Extraño mundo de Jack',count:15},{id:'pooh',name:'Winnie Pooh',count:4},
 {id:'harry',name:'Harry Potter',count:6},{id:'special',name:'Especiales',count:12},
 {id:'avatar',name:'Avatar',count:13},{id:'dragonball',name:'Dragon Ball',count:13},
 {id:'onepiece',name:'One Piece',count:13},{id:'pokemon',name:'Pokémon',count:16},
 {id:'ghibli',name:'Studio Ghibli',count:13},
 {id:'aristocats',name:'Los aristogatos',count:10}
].map(Object.freeze));
// One object, one card, forever. Coordinates are percentages of the scene.
const LOCATIONS=Object.freeze([
 ['grinch-02',0,[25,38,3,5]],['grinch-07',0,[33,61,3.5,5]],['grinch-09',0,[4,55.5,3,3]],
 ['jack-06',0,[93.5,56.5,3.3,4]],['harry-01',0,[30,27,4,5]],['harry-06',0,[41.5,42,3,4]],
 ['special-03',0,[78,66,3,5]],['angelito-03',0,[20.5,63,4,4]],
 ['disney-01',1,[8,21,4,7]],['disney-03',1,[17,36,3.5,6]],['disney-05',1,[89,32,5,7]],
 ['disney-06',1,[49,31,5,7]],['disney-08',1,[78,27,4.5,7]],['special-04',1,[31,13,4,7]],['angelito-01',1,[18,8,3.5,7]],
 ['disney-02',2,[41,12,5,8]],['disney-04',2,[29,32,4,8]],['disney-07',2,[14,55,5,7]],
 ['grinch-01',2,[94,20,4,7]],['grinch-05',2,[88,63,4,9]],['jack-02',2,[29,3,3.8,7]],
 ['special-01',2,[10,30,4,6]],['angelito-02',2,[81,69,4,6]],
 ['pooh-02',3,[80,35,4,5]],['pooh-03',3,[9,46,4,5]],['pooh-04',3,[69,63,3,5]],
 ['harry-02',3,[15,15,4,5]],['harry-03',3,[46,48,3,4]],['harry-04',3,[21,75,4,5]],
 ['harry-05',3,[30,81,4,4]],['grinch-04',3,[88,14,4,5]],
 ['pooh-01',4,[6,23,4,7]],['grinch-03',4,[47,48,3.5,6]],['grinch-06',4,[44,84,3.8,6]],
 ['grinch-08',4,[86,39,4,7]],['angelito-04',4,[57,51,4,7]],['special-05',4,[66,79,3,5]],['special-02',4,[45,24,3.8,7]],
 ['jack-01',5,[35,4,4,7]],['jack-03',5,[62,3,4,6]],['jack-04',5,[81,14,4,7]],
 ['jack-05',5,[36,71,4,6]],['shrek-01',5,[33,35,3.5,6]],
 // New discoveries: each clue stays attached to this exact scene object.
 ['avatar-01',0,[13,30,4,6]],['dragonball-01',0,[10,44,4,6]],
 ['onepiece-01',0,[81,34,4,6]],['pokemon-01',0,[36,20,4,6]],
 ['ghibli-01',0,[8,69,4,6]],['jack-07',0,[87,24,4,6]],
 ['disney-09',1,[5,43,4.5,7]],['avatar-03',1,[61,37,4,7]],
 ['dragonball-03',1,[37,24,4,7]],['onepiece-03',1,[80,17,4,7]],
 ['pokemon-03',1,[69,61,4,7]],['ghibli-03',1,[94,45,4,7]],
 ['avatar-05',2,[54,34,4,7]],['dragonball-05',2,[51,3,4,7]],
 ['onepiece-05',2,[66,16,4,7]],['pokemon-05',2,[78,48,4,7]],
 ['ghibli-05',2,[91,53,4,7]],
 ['avatar-07',3,[2,32,4,6]],['dragonball-07',3,[45,37,4,6]],
 ['onepiece-07',3,[37,8,4,6]],['pokemon-07',3,[61,84,4,6]],
 ['ghibli-07',3,[52,13,4,6]],
 ['avatar-09',4,[13,58,4,7]],['dragonball-09',4,[35,74,4,7]],
 ['onepiece-09',4,[55,11,4,7]],['pokemon-09',4,[39,25,4,7]],
 ['ghibli-09',4,[83,5,4,7]],
 ['jack-09',5,[45,35,4,7]],['jack-11',5,[12,22,4,7]],
 ['jack-13',5,[75,24,4,7]],['jack-15',5,[85,8,4,7]],
 ['special-11',5,[57,62,4,7]]
].map(([id,scene,at])=>Object.freeze({id,scene,at:Object.freeze(at)})));
function swipeDelta(dx,dy,width){
 const threshold=Math.max(38,Math.min(75,width*.12));
 return Math.abs(dx)>=threshold&&Math.abs(dx)>Math.abs(dy)*1.25?(dx<0?1:-1):0;
}
function create(data){
 if(!data||!Array.isArray(data.cards))throw new TypeError('Falta el catálogo de tarjetas');
 const spots=new Map(LOCATIONS.map(s=>[s.id,s])),map=new Map();
 for(const item of data.cards){
  if((!spots.has(item.id)&&item.source!=='minigame')||map.has(item.id)||!GROUPS.some(g=>g.id===item.category)||!Number.isInteger(item.number)||item.number<1)throw new Error('Catálogo inválido');
  map.set(item.id,Object.freeze({...item,location:spots.get(item.id)||null}));
 }
 if(LOCATIONS.some(spot=>!map.has(spot.id)))throw new Error('Faltan tarjetas');
 const ordered=Object.freeze(GROUPS.flatMap(group=>{
  const cards=[...map.values()].filter(c=>c.category===group.id).sort((a,b)=>a.number-b.number);
  if(cards.length!==group.count||new Set(cards.map(c=>c.number)).size!==cards.length)throw new Error('Numeración inválida');
  return cards;
 }));
 function complete(owned){return GROUPS.filter(g=>ordered.filter(c=>c.category===g.id).every(c=>owned.includes(c.id))).map(g=>g.id);}
 function empty(){return {version:1,owned:[],page:0,celebrated:[]};}
 function validate(raw){
  if(!raw||raw.version!==1||!Array.isArray(raw.owned))throw new Error('Álbum inválido');
  const ids=new Set(raw.owned.filter(id=>typeof id==='string'&&map.has(id)));
  const owned=ordered.filter(c=>ids.has(c.id)).map(c=>c.id),full=complete(owned);
  const celebrated=Array.isArray(raw.celebrated)?full.filter(id=>raw.celebrated.includes(id)):full;
  return {version:1,owned,page:Number.isInteger(raw.page)?Math.max(0,Math.min(GROUPS.length-1,raw.page)):0,celebrated};
 }
 function collect(raw,id){if(!map.has(id))throw new Error('Tarjeta inexistente');const s=validate(raw),owned=[...new Set([...s.owned,id])];return validate({...s,owned,celebrated:complete(owned)});}
 function reward(raw,pick=0){
  const s=validate(raw),pool=ordered.filter(c=>c.source==='minigame'&&!c.location&&!s.owned.includes(c.id));
  if(!pool.length)return {state:s,card:null,completed:[]};
  const card=pool[(Number.isSafeInteger(pick)&&pick>=0?pick:0)%pool.length],state=collect(s,card.id);
  return {state,card,completed:state.celebrated.filter(id=>!s.celebrated.includes(id))};
 }
 return Object.freeze({groups:GROUPS,catalog:ordered,locations:LOCATIONS,empty,validate,collect,
  reward,complete,card:id=>map.get(id)||null,forScene:scene=>ordered.filter(c=>c.location?.scene===scene),
  forCategory:id=>ordered.filter(c=>c.category===id)});
}
root.Navidad4CardsCore=Object.freeze({GROUPS,LOCATIONS,create,swipeDelta});
})(typeof window!=='undefined'?window:globalThis);
