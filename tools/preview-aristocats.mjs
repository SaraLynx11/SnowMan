// Local regression fixture only. Never copied into the public build.
import http from 'node:http';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import vm from 'node:vm';
import {createServer,ROOT} from './serve.mjs';
const before=JSON.parse(await readFile(path.join(ROOT,'tests/fixtures/album-before-aristocats.json'),'utf8'));
const ids=before.categories.flatMap(g=>before.cards.filter(c=>c.category===g.id).sort((a,b)=>a.number-b.number).map(c=>c.id));
const legacy={version:1,owned:ids,page:0,celebrated:before.categories.map(g=>g.id)};
const cookieScope={};vm.runInNewContext(await readFile(path.join(ROOT,'js/cookies/core.js'),'utf8'),cookieScope);
let cookies=cookieScope.NavidadCookieCore.empty();cookies.draft.base='star';cookies.draft.message='Galletita anterior';cookies.draft.sign=true;cookies=cookieScope.NavidadCookieCore.save(cookies,'cookie-existing-preview');
const seed=`if(!localStorage.getItem('qa-aristocats-v1')){
localStorage.setItem('navidad4-cards-v3',${JSON.stringify(JSON.stringify(legacy))});
localStorage.setItem('navidad4-cookies-v1',${JSON.stringify(JSON.stringify(cookies))});
localStorage.setItem('navidad4-minigames-v1',JSON.stringify({version:1,unlocked:[0,1,2,3,4,5,6,7,8,9,10],total:0,stats:{}}));
localStorage.setItem('qa-aristocats-v1','yes');}`;
const html=(await readFile(path.join(ROOT,'index.html'),'utf8')).replace('</head>','<link rel="stylesheet" href="css/qa-cookie-filter.css"></head>').replace('<script src="js/bootstrap.js">','<script src="js/qa-aristocats.js"></script><script src="js/bootstrap.js">');
const css='.cookie-stage,.cookie-choice,.cookie-hint,.cookie-counter,.cookie-status{display:none!important}';
const files=createServer();
const server=http.createServer((req,res)=>{
 const resource=req.url==='/'?[html,'text/html; charset=utf-8']:req.url==='/js/qa-aristocats.js'?[seed,'text/javascript; charset=utf-8']:req.url==='/css/qa-cookie-filter.css'?[css,'text/css; charset=utf-8']:null;
 if(resource){res.writeHead(200,{'Content-Type':resource[1],'Cache-Control':'no-store'});res.end(resource[0]);return;}
 files.emit('request',req,res);
});
server.listen(8882,'127.0.0.1',()=>console.log('Revisión local: http://127.0.0.1:8882/ · Álbum anterior completo, galletita guardada y filtros cosméticos de cookies.'));
