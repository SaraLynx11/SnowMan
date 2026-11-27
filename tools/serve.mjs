import http from 'node:http';
import {createReadStream} from 'node:fs';
import {stat,realpath} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

export const ROOT=path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const mime={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json; charset=utf-8','.jpg':'image/jpeg','.png':'image/png','.gif':'image/gif','.webp':'image/webp','.svg':'image/svg+xml','.m4a':'audio/mp4'};
const publicPath=p=>p==='/index.html'||['/css/','/js/','/assets/'].some(prefix=>p.startsWith(prefix));
export function createServer(root=ROOT){
 return http.createServer(async(req,res)=>{
  const fail=(code,message)=>{res.writeHead(code,{'Content-Type':'text/plain; charset=utf-8','Cache-Control':'no-store'});res.end(message);};
  if(!['GET','HEAD'].includes(req.method)){res.setHeader('Allow','GET, HEAD');fail(405,'Método no permitido');return;}
  try{
   let name=decodeURIComponent(new URL(req.url,'http://localhost').pathname);if(name==='/')name='/index.html';
   if(!publicPath(name)||name.includes('\\')||name.includes('\0')||name.split('/').some(part=>part.startsWith('.'))){fail(404,'Archivo no disponible');return;}
   const base=await realpath(root),target=await realpath(path.resolve(base,'.'+name)),relative=path.relative(base,target);
   if(relative.startsWith('..')||path.isAbsolute(relative)||!publicPath('/'+relative.split(path.sep).join('/'))){fail(404,'Archivo no disponible');return;}
   const info=await stat(target),type=mime[path.extname(target).toLowerCase()];if(!info.isFile()||!type){fail(404,'Archivo no disponible');return;}
   const headers={'Content-Type':type,'Accept-Ranges':'bytes','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'};
   let start=0,end=info.size-1,code=200;
   if(req.headers.range){
    const range=/^bytes=(\d*)-(\d*)$/.exec(req.headers.range);
    if(!range||(!range[1]&&!range[2])){res.setHeader('Content-Range','bytes */'+info.size);fail(416,'Rango no válido');return;}
    if(!range[1])start=Math.max(0,info.size-Number(range[2]));else{start=Number(range[1]);if(range[2])end=Math.min(end,Number(range[2]));}
    if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start<0||start>end||start>=info.size){res.setHeader('Content-Range','bytes */'+info.size);fail(416,'Rango no válido');return;}
    code=206;headers['Content-Range']=`bytes ${start}-${end}/${info.size}`;
   }
   headers['Content-Length']=end-start+1;res.writeHead(code,headers);
   if(req.method==='HEAD'){res.end();return;}
   const stream=createReadStream(target,{start,end});stream.on('error',()=>res.destroy());stream.pipe(res);
  }catch{fail(404,'Archivo no disponible');}
 });
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const i=process.argv.indexOf('--port'),port=Number(i>=0?process.argv[i+1]:process.env.PORT||8080);
 if(!Number.isInteger(port)||port<1||port>65535){console.error('Elegí un puerto válido con --port.');process.exit(1);}
 const server=createServer();server.on('error',error=>{console.error(error.code==='EADDRINUSE'?'Ese puerto está ocupado. Elegí otro con --port.':'No se pudo iniciar el servidor local.');process.exitCode=1;});
 server.listen(port,'127.0.0.1',()=>console.log(`Navidad 2026: http://127.0.0.1:${port}/\nDetener: Ctrl+C. El servidor publica solo index.html, css, js y assets.`));
}
