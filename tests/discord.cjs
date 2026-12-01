'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=fs.readFileSync('js/discord/claim.js','utf8').replace(/const CONFIG=Object\.freeze\([^;]*\);/,'const CONFIG=Object.freeze(__DISCORD_CONFIG__);');
class Element{
 constructor(){this.events=new Map();this.hidden=false;this.disabled=false;this.dataset={};this.textContent='';this.value='';this.validity='';this.reported=0;}
 addEventListener(k,fn){this.events.set(k,fn);}removeEventListener(k){this.events.delete(k);}
 setCustomValidity(v){this.validity=v;}reportValidity(){this.reported++;}
}
function client(endpoint,fetcher){
 const timers=new Map();let next=0;const root={};
 vm.runInNewContext(source.replace('__DISCORD_CONFIG__',JSON.stringify({endpoint,timeoutMs:12000})),{window:root,URL,AbortController,setTimeout:(fn)=>{const id=++next;timers.set(id,fn);return id;},clearTimeout:id=>timers.delete(id)});
 const nodes=Object.fromEntries(['section','form','input','submit','status','help'].map(k=>[k,new Element()]));
 const confirmations=[];const api=root.NavidadDiscord.create({...nodes,fetcher,onConfirmed:data=>confirmations.push(data)});
 return {...nodes,api,timers,confirmations,send:()=>nodes.form.events.get('submit')({preventDefault(){}})};
}
const ok=(data={ok:true})=>({ok:true,status:200,json:async()=>data});
const flush=()=>new Promise(resolve=>setImmediate(resolve));
async function testClient(){
 let calls=0;const off=client('',async()=>{calls++;return ok();});off.api.setPrize(true);off.input.value='8'.repeat(18);await off.send();assert.equal(calls,0);assert(off.input.disabled&&off.submit.disabled);assert.equal(off.status.dataset.state,'unavailable');assert(!off.form.hidden);off.api.setPrize(false);assert(off.section.hidden);
 for(const endpoint of ['http://example.invalid/api/reclamar','https://user:secret@example.invalid/api/reclamar','https://example.invalid/api/reclamar?token=secret']){const c=client(endpoint,async()=>{throw Error('Network must stay disabled');});c.api.setPrize(true);assert(c.submit.disabled);}
 let resolve,options;const c=client('https://example.invalid/api/reclamar',(_url,o)=>{calls++;options=o;return new Promise(r=>resolve=r);});c.api.setPrize(true);
 c.input.value='a'.repeat(18);await c.send();assert(c.input.validity);assert.equal(calls,0);
 c.input.value='9'.repeat(20);const first=c.send();await c.send();assert.equal(calls,1);assert(c.submit.disabled);assert.equal(JSON.parse(options.body).userId,'9'.repeat(20));assert.deepEqual(Object.keys(JSON.parse(options.body)),['userId']);assert.equal(options.method,'POST');assert.equal(options.credentials,'omit');assert.equal(options.redirect,'error');
 resolve(ok());await first;assert.equal(c.status.dataset.state,'success');assert(c.form.hidden);assert.equal(c.input.value,'');assert.equal(c.timers.size,0);assert.equal(c.confirmations.length,1);await c.send();assert.equal(c.confirmations.length,1,'Celebration follows confirmed delivery exactly once');
 for(const response of [{ok:true,status:200,json:async()=>({ok:false,error:'<script>bad</script>'})},{ok:true,status:204,json:async()=>{throw Error('Empty');}},{ok:false,status:404,json:async()=>({error:'private details'})}]){const e=client('https://example.invalid/api/reclamar',async()=>response);e.api.setPrize(true);e.input.value='4'.repeat(18);await e.send();assert.equal(e.status.dataset.state,'error');assert(!e.form.hidden&&!e.submit.disabled);assert(!e.status.textContent.includes('private')&&!e.status.textContent.includes('<script>'));assert.equal(e.timers.size,0);assert.equal(e.confirmations.length,0,'A failed claim never celebrates');}
 const already=client('https://example.invalid/api/reclamar',async()=>ok({ok:true,yaLoTenia:true}));already.api.setPrize(true);already.input.value='5'.repeat(18);await already.send();assert(already.status.textContent.startsWith('Ya tenés'));
 const timeout=client('https://example.invalid/api/reclamar',(_u,o)=>new Promise((_r,reject)=>o.signal.addEventListener('abort',()=>reject(Error('Aborted')))));timeout.api.setPrize(true);timeout.input.value='6'.repeat(18);const wait=timeout.send();[...timeout.timers.values()][0]();await wait;assert.equal(timeout.status.dataset.state,'error');assert(!timeout.submit.disabled);assert.equal(timeout.timers.size,0);
 let late;const cancelled=client('https://example.invalid/api/reclamar',()=>new Promise(r=>late=r));cancelled.api.setPrize(true);cancelled.input.value='7'.repeat(18);const pending=cancelled.send();cancelled.api.setPrize(false);late(ok());await pending;assert(cancelled.section.hidden);assert.notEqual(cancelled.status.dataset.state,'success');assert.equal(cancelled.timers.size,0);cancelled.api.destroy();assert.equal(cancelled.form.events.size,0);
 assert(!/localStorage|sessionStorage|innerHTML|DISCORD_TOKEN|GUILD_ID|ROLE_ID/.test(source));
}
async function testServer(){
 const handler=require('../api/reclamar.js'),names=['DISCORD_TOKEN','GUILD_ID','ROLE_ID','DISCORD_CLAIMS_ENABLED','ALLOWED_ORIGINS'];
 const saved=Object.fromEntries(names.map(k=>[k,process.env[k]])),oldFetch=global.fetch,oldNow=Date.now,oldLog=console.log,oldError=console.error;
 let calls=[],memberHasRole=false;
 const request=(body={userId:'3'.repeat(18)},method='POST',origin='null')=>({method,headers:{origin,'content-type':'application/json'},body});
 async function invoke(req){const out={headers:{},code:0,body:null};const res={setHeader(k,v){out.headers[k]=v;},status(n){out.code=n;return this;},json(v){out.body=v;return this;},end(){return this;}};await handler(req,res);return out;}
 try{
  console.log=()=>{};console.error=()=>{};process.env.DISCORD_TOKEN='TEST_ONLY_NOT_A_CREDENTIAL';process.env.GUILD_ID='1'.repeat(18);process.env.ROLE_ID='2'.repeat(18);process.env.ALLOWED_ORIGINS='null';process.env.DISCORD_CLAIMS_ENABLED='false';
  global.fetch=async(url,o)=>{calls.push({url,o});assert.equal(o.headers.Authorization,'Bot TEST_ONLY_NOT_A_CREDENTIAL');if(o.method==='PUT'){memberHasRole=true;return {status:204,ok:true};}return {ok:true,status:200,json:async()=>({roles:memberHasRole?[process.env.ROLE_ID]:[]})};};
  Date.now=()=>Date.parse('2026-11-27T15:00:00Z');
  assert.equal((await invoke(request({},'OPTIONS'))).code,204);assert.equal(calls.length,0);
  process.env.ALLOWED_ORIGINS='null,https://navidad2026-tau.vercel.app';const preflight=await invoke(request({},'OPTIONS','https://navidad2026-tau.vercel.app'));assert.equal(preflight.code,204);assert.equal(preflight.headers['Access-Control-Allow-Origin'],'https://navidad2026-tau.vercel.app');assert.equal(calls.length,0);process.env.ALLOWED_ORIGINS='null';
  assert.equal((await invoke(request())).code,503);process.env.DISCORD_CLAIMS_ENABLED='true';
  assert.equal((await invoke(request(undefined,'GET'))).code,405);
  const forbidden=await invoke(request(undefined,'POST','https://untrusted.invalid'));assert.equal(forbidden.code,403);assert(!forbidden.headers['Access-Control-Allow-Origin']);
  const token=process.env.DISCORD_TOKEN;delete process.env.DISCORD_TOKEN;assert.equal((await invoke(request())).code,503);assert.equal(calls.length,0);process.env.DISCORD_TOKEN=token;
  assert.equal((await invoke(request())).code,403);assert.equal(calls.length,0,'Before December 24 no Discord call is made');
  Date.now=()=>Date.parse('2026-12-24T02:59:59.999Z');assert.equal((await invoke(request())).code,403);assert.equal(calls.length,0);
  Date.now=()=>Date.parse('2026-12-24T03:00:00Z');
  for(const body of [{userId:123},{userId:'x'.repeat(18)},{userId:'3'.repeat(18),roleId:'4'.repeat(18)},['3'.repeat(18)],'bad json'])assert.equal((await invoke(request(body))).code,400);
  assert.equal(calls.length,0);const done=await invoke(request());assert.equal(done.code,200);assert.equal(done.body.ok,true);assert.equal(done.headers['Access-Control-Allow-Origin'],'null');assert.equal(calls.length,2);
  assert(calls[1].url.endsWith('/members/'+('3'.repeat(18))+'/roles/'+process.env.ROLE_ID));
  Date.now=()=>Date.parse('2026-12-24T03:00:00Z');
  const duplicate=await invoke(request());assert.equal(duplicate.body.yaLoTenia,true);assert.equal(calls.length,3);
  assert(!JSON.stringify(done.body).includes(process.env.DISCORD_TOKEN));assert(!JSON.stringify(done.body).includes(process.env.GUILD_ID));assert(!JSON.stringify(done.body).includes(process.env.ROLE_ID));
 }finally{global.fetch=oldFetch;Date.now=oldNow;console.log=oldLog;console.error=oldError;for(const key of names){if(saved[key]===undefined)delete process.env[key];else process.env[key]=saved[key];}}
}
module.exports=(async()=>{await testClient();await testServer();await flush();console.log('PASS: disabled setup sends nothing; exact ID strings; validation; duplicate clicks; confirmed JSON success only; safe errors; timeout and cancellation; no client secrets/storage; server activation, CORS and configuration; role date locked until December 24 Argentine midnight; fixed role and idempotent assignment. All Discord calls mocked.');})();
