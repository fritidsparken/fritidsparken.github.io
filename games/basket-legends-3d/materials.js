'use strict';
// Local material atlases. Individual swatches are sampled inside a small safe margin.
const assets=new T.LoadingManager(),surfaceLoader=new T.TextureLoader(assets);
const artReady=new Promise(r=>assets.onLoad=r);
function atlas(name){
 const t=surfaceLoader.load(name+'.webp');t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;
 return t
}
const fiber=atlas('fiber'),scan=atlas('scan'),surfaces=atlas('surfaces'),leaves=atlas('leaves');
function swatch(t,x,y,w=.5,h=.5){
 const n=t.image.width,m=t.image.height;
 return paint(n*w,m*h,(c,W,H)=>c.drawImage(t.image,n*x+3,m*y+3,n*w-6,m*h-6,0,0,W,H))
}
