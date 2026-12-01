// Local visual QA only. This tool and its fixture never enter dist or the deployed page.
import http from 'node:http';
import {readFile} from 'node:fs/promises';
import {createServer,ROOT} from './serve.mjs';
import path from 'node:path';
const source=await readFile(path.join(ROOT,'index.html'),'utf8');
const head=source.match(/<head>[\s\S]*?<\/head>/)[0];
const dialog=source.match(/<dialog id="gameDialog">[\s\S]*?<\/dialog>/)[0];
const scripts=['assets','games/art','games/winter','games/icebreaker','games/arcade','games/minigames'].map(n=>`<script src="js/${n}.js"></script>`).join('');
const html=`<!doctype html><html lang="es">${head}<body><label>Vista local de juegos <select id="qaType" aria-label="Juego"></select></label><button id="qaOpen">Abrir juego</button>${dialog}${scripts}<script src="js/qa-preview.js"></script></body></html>`;
const fixture=`
const $=s=>document.querySelector(s),dialog=$('#gameDialog');let game,type=0;
NavidadGames.titles.forEach((name,n)=>{const o=document.createElement('option');o.value=n;o.textContent=name;$('#qaType').append(o);});
function start(){game?.stop();$('#gameTitle').textContent=NavidadGames.titles[type];$('#gameOutcome').hidden=true;$('#retryGame').hidden=true;game=NavidadGames.run(type,{container:$('#gameArea'),assets:{gifts:ASSETS.gameGifts},motion:true,onFinish:r=>{$('#gameOutcome').textContent=r.won?'Ganaste':'Podés reintentar';$('#gameOutcome').hidden=false;$('#retryGame').hidden=false;}});}
$('#qaOpen').onclick=()=>{type=Number($('#qaType').value);dialog.showModal();start();};
$('#retryGame').onclick=start;$('#leaveGame').onclick=()=>dialog.close();dialog.querySelector('.close-dialog').onclick=()=>dialog.close();dialog.addEventListener('close',()=>game?.stop());
`;
const files=createServer();
const server=http.createServer((req,res)=>{
 const resource=req.url==='/'?[html,'text/html; charset=utf-8']:req.url==='/js/qa-preview.js'?[fixture,'text/javascript; charset=utf-8']:null;
 if(resource){res.writeHead(200,{'Content-Type':resource[1],'Cache-Control':'no-store'});res.end(resource[0]);return;}
 files.emit('request',req,res);
});
server.listen(8879,'127.0.0.1',()=>console.log('Vista local de los once juegos: http://127.0.0.1:8879/ · Ctrl+C para detener.'));
