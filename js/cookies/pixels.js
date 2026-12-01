(function(root){
'use strict';
function isolate(bytes,w,h){
 const total=w*h;if(!Number.isSafeInteger(total)||total<1||bytes.length!==total*4)throw Error('Imagen inválida');
 const visited=new Uint8Array(total),queue=new Int32Array(total);let best=new Int32Array(0);
 function visit(next,tail){if(!visited[next]&&bytes[next*4+3]>=24){visited[next]=1;queue[tail++]=next;}return tail;}
 for(let seed=0;seed<total;seed++){
  if(visited[seed]||bytes[seed*4+3]<24)continue;let head=0,tail=1;queue[0]=seed;visited[seed]=1;
  while(head<tail){const at=queue[head++],x=at%w;if(x)tail=visit(at-1,tail);if(x<w-1)tail=visit(at+1,tail);if(at>=w)tail=visit(at-w,tail);if(at<total-w)tail=visit(at+w,tail);}
  if(tail>best.length)best=queue.slice(0,tail);
 }
 if(!best.length)throw Error('No se encontró la galletita');
 const keep=new Uint8Array(total);
 for(const at of best){keep[at]=1;const x=at%w;if(x)keep[at-1]=1;if(x<w-1)keep[at+1]=1;if(at>=w)keep[at-w]=1;if(at<total-w)keep[at+w]=1;}
 for(let i=0;i<total;i++)if(!keep[i])bytes[i*4+3]=0;
 return bytes;
}
root.NavidadCookiePixels=Object.freeze({isolate});
})(typeof window!=='undefined'?window:globalThis);
