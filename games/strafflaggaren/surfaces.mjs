// The same colour atlas supplies both real-time rendering and the Canvas rasterizer.
const pool=new Map();
export function photo(T,name,rect=[0,0,1,1],draw){
 const c=document.createElement('canvas'),g=c.getContext('2d');
 c.width=name==='stands'?2172:draw?1280:640;c.height=name==='stands'?724:640;
 g.fillStyle=name==='stands'?'#243750':'#fff';g.fillRect(0,0,c.width,c.height);
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
 if(typeof Image!=='undefined'){
  let a=pool.get(name);
  if(!a){
   const img=new Image();a={img,jobs:[]};pool.set(name,a);
   img.onload=()=>{a.ready=true;a.jobs.forEach(f=>f());a.jobs.length=0;};
   img.src={face:'./face.webp',cloth:'./cloth.webp',stands:'./stands.webp'}[name];
  }
  const load=()=>{const {img}=a,[x,y,w,h]=rect;
    g.drawImage(img,x*img.width,y*img.height,w*img.width,h*img.height,0,0,draw?640:c.width,c.height);
    if(draw){g.drawImage(c,0,0,640,640,640,0,640,640);draw(g,640,c.height);}map.needsUpdate=true;
  };
  if(a.ready)load();else a.jobs.push(load);
 }
 return map;
}
