import {readFile,readdir} from 'node:fs/promises';
import {createHash,webcrypto} from 'node:crypto';
import vm from 'node:vm';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {createServer,ROOT} from './serve.mjs';
import {ensureCookieMedia} from './cookie-media.mjs';
import {ensureWishMedia} from './wish-media.mjs';

await ensureCookieMedia();
await ensureWishMedia();

const read=rel=>readFile(path.join(ROOT,rel),'utf8');
const html=await read('index.html'),audit=JSON.parse(await read('docs/importacion.json'));
const assetsText=await read('js/assets.js');const start=assetsText.indexOf('const ASSETS=')+'const ASSETS='.length;
const assets=JSON.parse(assetsText.slice(start).trim().replace(/;$/,''));
assert(!/data:(?:image|audio)\//.test(html+assetsText));
assert(!/__[A-Z_]+__/.test(html+assetsText));
assert(!/file:\/\/\/|\b[A-Z]:[\\/]/i.test(html+assetsText));
assert.equal(assets.rooms.length,5);assert.equal(assets.cards.cards.length,133);assert.equal(assets.audio.length,6);assert.deepEqual(assets.giftArt.map(a=>a.length),[5,5,5,5,4]);
for(const card of assets.cards.cards)assert((await readFile(path.join(ROOT,card.src))).length>0,card.id);
for(const match of html.matchAll(/<(?:script|link)\b[^>]*(?:src|href)="([^"]+)"/g))assert((await readFile(path.join(ROOT,match[1]))).length>0);
for(const item of audit.assets){const raw=await readFile(path.join(ROOT,item.file));assert.equal(raw.length,item.bytes,item.file);assert.equal(createHash('sha256').update(raw).digest('hex'),item.sha256,item.file);}
async function syntax(folder){for(const item of await readdir(path.join(ROOT,folder),{withFileTypes:true})){const rel=folder+'/'+item.name;if(item.isDirectory())await syntax(rel);else if(rel.endsWith('.js'))new vm.Script(await read(rel),{filename:rel});}}
await syntax('js');
const context=vm.createContext({window:{},crypto:webcrypto,Intl,Date,Uint32Array});vm.runInContext(await read('js/core.js'),context);const core=context.window.Navidad4Core;
assert.equal(core.TOTAL_GIFTS,25);assert.equal(core.MINIGAME_BOXES.length,15);assert.equal(new Set(core.MINIGAME_BOXES.map(core.minigameFor)).size,11);assert.equal(core.CONFIG.modoPrueba,false);assert.equal(core.CONFIG.especialDisponibleEnPrueba,false);assert.equal(core.gate(core.empty(),25,new Date('2026-12-24T02:59:59.999Z'),true),'specialLocked');
assert(!html.includes('id="restartPageBtn"'));assert(!html.includes('id="settingsBtn"'));assert(!html.includes('id="calendarToggle"'));assert(html.includes('id="navToggle"'));assert(html.includes('id="wishActions"'));
assert(html.includes('connect-src https://navidad2026-tau.vercel.app/api/reclamar;'));assert(!/DISCORD_TOKEN|GUILD_ID|ROLE_ID|process\.env/.test(await read('js/discord/claim.js')));
assert((await read('js/discord/claim.js')).includes('"endpoint": "https://navidad2026-tau.vercel.app/api/reclamar"'));
const server=createServer();await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const base='http://127.0.0.1:'+server.address().port;
try{
 const home=await fetch(base+'/');assert.equal(home.status,200);assert((await home.text()).includes('Sara_Lynx Navidad 2026'));
 for(const rel of ['server/discord/.env.example','server/discord/api/reclamar.js','tools/serve.mjs','.env','docs/importacion.json','assets/../server/discord/package.json'])assert.equal((await fetch(base+'/'+rel)).status,404,rel);
 const music=await fetch(base+'/'+assets.audio[0].src,{headers:{Range:'bytes=0-99'}});assert.equal(music.status,206);assert.equal((await music.arrayBuffer()).byteLength,100);assert.equal(music.headers.get('content-type'),'audio/mp4');
}finally{server.closeAllConnections();await new Promise(resolve=>server.close(resolve));}
process.chdir(ROOT);const require=createRequire(import.meta.url);
for(const test of ['core','navigation','icebreaker','interactions','game-progress','celebration','cards','cards-aristocats','bakery-brave','card-rewards','cookies','cookie-export','wishes','audio','discord','reset'])await require(path.join(ROOT,'tests',test+'.cjs'));
console.log(`PASS: ${audit.uniqueAssets} archivos multimedia originales íntegros; referencias locales; 25 premios; 133 tarjetas; 11 retos; servidor con audio por rangos y carpetas privadas excluidas.`);
