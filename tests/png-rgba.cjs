/* Read 8-bit RGBA PNGs for pixel assertions without a browser or new packages. */
const fs=require('node:fs'),zlib=require('node:zlib'),assert=require('node:assert/strict');
module.exports=function readPNG(file){
 const png=fs.readFileSync(file);assert.equal(png.toString('ascii',1,4),'PNG');const w=png.readUInt32BE(16),h=png.readUInt32BE(20);assert.equal(png[24],8);assert.equal(png[25],6);assert.equal(png[28],0);
 const chunks=[];for(let at=8;at<png.length;){const n=png.readUInt32BE(at),type=png.toString('ascii',at+4,at+8);if(type==='IDAT')chunks.push(png.subarray(at+8,at+8+n));at+=n+12;}
 const raw=zlib.inflateSync(Buffer.concat(chunks)),stride=w*4,rgba=new Uint8ClampedArray(w*h*4);
 const paeth=(a,b,c)=>{const p=a+b-c,pa=Math.abs(p-a),pb=Math.abs(p-b),pc=Math.abs(p-c);return pa<=pb&&pa<=pc?a:pb<=pc?b:c;};
 for(let y=0;y<h;y++){const filter=raw[y*(stride+1)],start=y*stride;assert(filter<=4);for(let x=0;x<stride;x++){const left=x>=4?rgba[start+x-4]:0,up=y?rgba[start-stride+x]:0,corner=y&&x>=4?rgba[start-stride+x-4]:0;const predict=filter===0?0:filter===1?left:filter===2?up:filter===3?Math.floor((left+up)/2):paeth(left,up,corner);rgba[start+x]=(raw[y*(stride+1)+1+x]+predict)&255;}}
 return {w,h,rgba};
};
