/* Local arcade points. These are separate from Kick prizes and Discord. */
(function(root){
'use strict';
const KEY='navidad4-minigames-v1',COUNT=11;
function empty(){return {version:1,unlocked:[],total:0,stats:{}};}
const integer=(n,max=1e12)=>Number.isSafeInteger(n)&&n>=0&&n<=max?n:0;
function validate(raw){
 const out=empty();if(!raw||typeof raw!=='object')return out;
 out.unlocked=[...new Set(Array.isArray(raw.unlocked)?raw.unlocked.filter(n=>Number.isInteger(n)&&n>=0&&n<COUNT):[])].sort((a,b)=>a-b);out.total=integer(raw.total);
 for(let id=0;id<COUNT;id++){const row=raw.stats?.[id];if(row&&typeof row==='object')out.stats[id]={best:integer(row.best,1400),plays:integer(row.plays,1e7),wins:integer(row.wins,1e7)};}
 return out;
}
function unlock(raw,type){const state=validate(raw);if(Number.isInteger(type)&&type>=0&&type<COUNT&&!state.unlocked.includes(type))state.unlocked.push(type);return validate(state);}
function points(result){const score=Number(result?.score),goal=Number(result?.goal);if(!Number.isFinite(score)||!Number.isFinite(goal)||goal<=0)return 0;return Math.floor(Math.max(0,Math.min(1,score/goal))*600)+(result.won===true?400:0)+Math.min(400,integer(Math.floor(Number(result.bonus)||0),1e9));}
function record(raw,type,result){
 const state=validate(raw);if(!state.unlocked.includes(type))throw Error('Minijuego bloqueado');
 const earned=points(result),old=state.stats[type]||{best:0,plays:0,wins:0};state.total=Math.min(1e12,state.total+earned);state.stats[type]={best:Math.max(old.best,earned),plays:old.plays+1,wins:old.wins+(result?.won===true?1:0)};
 return {state:validate(state),earned,record:earned>old.best&&earned>0};
}
root.NavidadGameProgress=Object.freeze({KEY,COUNT,empty,validate,unlock,points,record});
})(window);
