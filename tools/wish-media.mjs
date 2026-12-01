import {readFile,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.dirname(path.dirname(fileURLToPath(import.meta.url)));
export async function ensureWishMedia(){
 const data='data:image/png;base64,'+(await readFile(path.join(root,'assets/images/wishes/ornaments-v2.png'))).toString('base64');
 const source='/* Wish ornaments, embedded for clean alpha reads in local files. */\nwindow.NavidadWishAtlas='+JSON.stringify(data)+';\n',out=path.join(root,'js/wishes/media.js');
 let previous='';try{previous=await readFile(out,'utf8');}catch{}if(previous!==source)await writeFile(out,source);
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url))await ensureWishMedia();
