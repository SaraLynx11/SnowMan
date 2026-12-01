/* One local transparent atlas, shared by every arcade game and celebration. */
(function(root){
'use strict';
const names=Object.freeze(['ice','snow','hat','tree','snowman','candy','gift']);
let image=null,ready=Promise.resolve();
if(typeof Image==='function'){image=new Image();image.decoding='async';image.src='assets/images/arcade/christmas-atlas.png';ready=image.decode?image.decode().catch(()=>{}):Promise.resolve();}
function sprite(name,extra=''){
 const el=document.createElement('span');el.className='game-sprite '+extra;el.setAttribute('aria-hidden','true');
 const index=Math.max(0,names.indexOf(name));el.style.setProperty('--sprite-x',(index%4)*100/3+'%');el.style.setProperty('--sprite-y',index<4?'0%':'100%');el.dataset.sprite=name;return el;
}
function draw(ctx,name,x,y,w,h,angle=0){
 if(!image?.naturalWidth)return false;const index=names.indexOf(name);if(index<0)return false;
 const cw=image.naturalWidth/4,ch=image.naturalHeight/2;
 let sx=index%4*cw,sy=Math.floor(index/4)*ch,sw=cw,sh=ch;
 if(name==='ice'){sx+=cw*.025;sy+=ch*.27;sw=cw*.95;sh=ch*.47;}
 ctx.save();ctx.imageSmoothingEnabled=false;if(angle){ctx.translate(x+w/2,y+h/2);ctx.rotate(angle);x=-w/2;y=-h/2;}
 ctx.drawImage(image,sx,sy,sw,sh,x,y,w,h);ctx.restore();return true;
}
root.NavidadGameArt=Object.freeze({names,sprite,draw,ready:()=>ready});
})(window);
