'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const root={};vm.runInNewContext(fs.readFileSync('js/games/icebreaker.js','utf8'),{window:root});
const {createEngine,levels}=root.NavidadIcebreaker;
const fresh=()=>createEngine({width:400,height:260});
function strike(e,b){const s=e.state;s.ball.x=b.x+b.w/2;s.ball.y=b.y+b.h+s.ball.r+1;s.ball.vx=0;s.ball.vy=-160;e.step(.016);}
// Advance through real collisions, including reinforced blocks; two clears
// alone must never finish the reward challenge.
const e=fresh(),s=e.state;assert.equal(s.blocks.length,10);assert.equal(s.phase,'ready');e.step(100);assert.equal(s.remaining,65000);
for(let level=0;level<3;level++){
 e.start();assert.equal(s.level,level);assert.equal(s.phase,'playing');
 const spec=levels[level];assert.equal(s.blocks.length,spec.cols*spec.rows);
 for(const b of s.blocks)while(b.hp){strike(e,b);assert.notEqual(s.phase,'lost');}
 assert.equal(s.phase,level===2?'won':'between');
 const saved=s.remaining;e.step(100);assert.equal(s.remaining,saved,'Level confirmation does not consume time');
}
assert.equal(s.totalBroken,49);assert.equal(s.lives,3);
assert(levels[1].speed>levels[0].speed&&levels[2].speed>levels[1].speed);
assert(levels[1].paddle<levels[0].paddle&&levels[2].paddle<levels[1].paddle);
const tough=fresh();tough.start();for(const b of tough.state.blocks)strike(tough,b);tough.start();const reinforced=tough.state.blocks.find(b=>b.hp===2);strike(tough,reinforced);assert.equal(reinforced.hp,1);assert.equal(tough.state.broken,0);
// Powers are selected by the broken block, not by a second random draw.
const items=fresh();items.start();const source=items.state.blocks.find(b=>b.drop==='snow');strike(items,source);assert.equal(items.state.drops[0].kind,'snow');assert.equal(items.state.drops[0].r*2,items.state.width*.48);
function catchDrop(engine,kind){const st=engine.state;st.ball.x=20;st.ball.y=st.height*.55;st.ball.vx=0;st.ball.vy=-20;st.drops=[{kind,x:st.player.x,y:st.player.y-2,r:kind==='snow'?st.width*.24:10,angle:0}];engine.step(.016);}
const powers=fresh();powers.start();const base=powers.state.paddle;catchDrop(powers,'wide');assert(powers.state.paddle>base);catchDrop(powers,'shrink');assert(powers.state.paddle<base);catchDrop(powers,'shield');assert(powers.state.shield);
catchDrop(powers,'snow');assert.equal(powers.state.lives,3);assert.equal(powers.state.shield,false);
powers.state.immuneUntil=0;catchDrop(powers,'snow');assert.equal(powers.state.lives,2);catchDrop(powers,'heart');assert.equal(powers.state.lives,3);
powers.state.lives=5;catchDrop(powers,'heart');assert.equal(powers.state.lives,5);powers.state.smallUntil=0;powers.state.wideUntil=0;powers.move(200);assert.equal(powers.state.paddle,base);
const miss=fresh();for(let i=0;i<3;i++){miss.start();miss.state.immuneUntil=0;miss.state.ball.y=miss.state.height+30;miss.state.ball.vy=100;miss.step(.016);assert.equal(miss.state.lives,2-i);assert.equal(miss.state.phase,i===2?'lost':'ready');}
const shielded=fresh();shielded.start();shielded.state.shield=true;shielded.state.ball.y=300;shielded.step(.016);assert.equal(shielded.state.lives,3);assert.equal(shielded.state.phase,'ready');
const expiry=fresh();expiry.start();expiry.state.remaining=1;expiry.step(.02);assert.equal(expiry.state.phase,'lost');
const scaled=fresh();scaled.start();scaled.resize(274,190);for(const b of scaled.state.blocks){assert(b.x>=0);assert(b.x+b.w<=274);assert(b.y+b.h<scaled.state.player.y);}assert(scaled.state.player.x>=scaled.state.paddle/2);
// High-speed balls cannot tunnel through a block between animation frames.
const fast=fresh();fast.start();const b=fast.state.blocks.at(-1);fast.state.ball.x=b.x+b.w/2;fast.state.ball.y=b.y+b.h+20;fast.state.ball.vx=0;fast.state.ball.vy=-900;fast.step(.034);assert.equal(b.hp,0);assert(fast.state.ball.vy>0);
// Complete a full game with paddle controls alone, without moving the ball or
// clearing blocks from the test. This catches unwinnable layouts and timers.
for(const width of [400,274]){
 const play=createEngine({width,height:258}),st=play.state;let frames=0;
 while(!['won','lost'].includes(st.phase)&&frames++<16000){
  if(st.phase==='ready'||st.phase==='between')play.start();
  const ball=st.ball;let aim=ball.x;
  if(ball.vy>0){
   const travel=Math.max(0,(st.player.y-ball.r-ball.y)/ball.vy),span=st.width-ball.r*2;let landing=(ball.x-ball.r+ball.vx*travel)%(span*2);if(landing<0)landing+=span*2;landing=(landing>span?span*2-landing:landing)+ball.r;
   const target=st.blocks.filter(b=>b.hp).sort((a,b)=>b.y-a.y||Math.abs(a.x-landing)-Math.abs(b.x-landing))[0];
   if(target){const angle=Math.atan2(target.x+target.w/2-landing,st.player.y-target.y);aim=landing-Math.max(-.85,Math.min(.85,angle/1.08))*st.paddle/2;}
  }else{
   const helpful=st.drops.find(d=>!['snow','shrink'].includes(d.kind)&&d.y>st.height*.45);if(helpful)aim=helpful.x;
   const danger=st.drops.find(d=>d.kind==='snow'&&d.y+d.r*.7>st.player.y-80);if(danger)aim=danger.x<st.width/2?st.width:st.paddle/2;
  }
  play.move(aim);play.step(.016);
 }
 assert.equal(st.phase,'won','A full game is achievable at width '+width);assert.equal(st.totalBroken,49);
}
module.exports=Promise.resolve();console.log('PASS: icebreaker has 3 progressive levels, 49 blocks, reinforced ice, fixed block drops, giant snowflake damage, shield, life and paddle powers, missed balls, timeout, resize, swept collisions, no early reward, and complete wins using only paddle controls at desktop and phone widths.');
