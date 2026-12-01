import {cp,mkdir,readdir,lstat,readFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {ensureCookieMedia} from './cookie-media.mjs';
import {ensureWishMedia} from './wish-media.mjs';

const root=path.dirname(path.dirname(fileURLToPath(import.meta.url))),out=path.join(root,'dist');
const allowed=['index.html','css','js','assets'];
await ensureCookieMedia();
await ensureWishMedia();
await mkdir(out,{recursive:true});
if((await lstat(out)).isSymbolicLink())throw Error('La salida pública no puede ser un enlace.');
for(const item of await readdir(out))if(!allowed.includes(item))throw Error('Hay archivos ajenos en dist. Revisá la carpeta antes de publicar.');
async function check(folder){for(const entry of await readdir(folder,{withFileTypes:true})){if(entry.name.startsWith('.')||entry.isSymbolicLink())throw Error('Archivo privado o enlace dentro de los recursos públicos.');if(entry.isDirectory())await check(path.join(folder,entry.name));}}
for(const dir of ['css','js','assets'])await check(path.join(root,dir));
const client=await readFile(path.join(root,'js/discord/claim.js'),'utf8');
if(/DISCORD_TOKEN|GUILD_ID|ROLE_ID|process\.env/.test(client))throw Error('La configuración privada no pertenece al cliente.');
for(const entry of allowed)await cp(path.join(root,entry),path.join(out,entry),{recursive:true});
console.log('Salida pública lista en dist. La API se despliega desde api/reclamar.js; no se copian servidor, credenciales ni pruebas a los archivos públicos.');
