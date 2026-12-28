// RGB radiance atlas. Each room has a ceiling strip, a dim interior and unlit mullions.
// Keep its seed independent of the playable city.
function officeLights(){
 const side=256, pixels=new Uint8Array(side*side*4);
 for(let y=0;y<side;y++)for(let x=0;x<side;x++){
  const i=x>>4,j=y>>4,u=x%16,v=y%16;
  const r=detailSeed(i+8,j+51), tint=detailSeed(i>>2,j);
  const lit=r>.56||tint>.8;
  const bulb=tint>.71?[120,208,255]:r>.79?[255,168,90]:[255,226,183];
  const shade=v<2||v>14||u<1||u===8||u===15?0:v===13?1:v<5&&u%6<3?.16:.36+v*.028;
  const at=(y*side+x)*4;
  for(let k=0;k<3;k++)pixels[at+k]=lit?bulb[k]*shade:0;
  pixels[at+3]=255
 }
 const tex=new T.DataTexture(pixels,side,side);
 tex.wrapS=tex.wrapT=T.RepeatWrapping;
 tex.generateMipmaps=true;tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter;tex.needsUpdate=true;
 return tex
}

function createWeather(){
 const geom=new T.BufferGeometry(),seeds=[],coords=[],index=[];
 for(let i=0;i<5200;i++){
  const x=detailSeed(i,8),y=detailSeed(i,12),z=detailSeed(i,99);
  for(const [a,b] of [[-1,0],[1,0],[1,1],[-1,1]]){
   seeds.push(x,y,z);coords.push(a,b)
  }
  let v=i*4;index.push(v,v+1,v+2,v,v+2,v+3)
 }
 geom.setAttribute('position',new T.Float32BufferAttribute(seeds,3));
 geom.setAttribute('uv',new T.Float32BufferAttribute(coords,2));geom.setIndex(index);
 const rain=new T.Mesh(geom,new T.ShaderMaterial({
  uniforms:U,transparent:true,depthWrite:false,side:T.DoubleSide,
  vertexShader:`
   uniform float clock;uniform vec3 travel;
   varying float opacity;varying vec2 shape;
   void main(){
    vec3 speed=vec3(2.6,-14.-9.*position.z,1.3);
    vec3 p=mod(position*28.+speed*clock-cameraPosition+14.,28.)-14.;
    float d=length(p);
    opacity=(.15+.28*position.x)*smoothstep(.85,2.1,d)*(1.-smoothstep(8.,14.,d));
    vec3 view=mat3(viewMatrix)*p;
    vec3 trail=mat3(viewMatrix)*(speed-travel)*.019;
    vec2 side=normalize(vec2(-trail.y,trail.x)+vec2(.0001));
    view+=trail*(uv.y-.5);
    view.xy+=side*uv.x*(.004+.0016*d);
    shape=uv;gl_Position=projectionMatrix*vec4(view,1.);
   }`,
  fragmentShader:`
   varying float opacity;varying vec2 shape;
   void main(){gl_FragColor=vec4(.76,.89,1.,opacity*(1.-abs(shape.x))*(.2+.8*shape.y));}`
 }));
 rain.material.forceSinglePass=true;rain.frustumCulled=false;rain.renderOrder=12;scene.add(rain);

 // One receiver at a time. Use the actual reflected view for the launch deck,
 // sea or wet streets, and the district height field for secondary surfaces.
 const planeView=new T.Plane(),clip=new T.Vector4(),corner=new T.Vector4();
 const mirror=new T.PerspectiveCamera(),eye=V(),dir=V(),up=V();
 let buffer=null,stamp=-1,previousSky=-1;
 const lastEye=V(),lastLook=V();
 mirror.layers.set(2);
 scene.traverse(m=>{
  if(m===sky||(m.isSkinnedMesh&&!m.material.transparent)||(m.isInstancedMesh&&m.material!==depthMat)||
    (m.material===cityMat&&m.layers.isEnabled(1))||m.userData.ad)m.layers.enable(2)
 });
 function reflect(){
  const q=settings.quality,p=camera.position;
  U.mirrorOn.value=0;U.mirrorMap.value=null;
  if(!settings.reflect||q===0){
   if(buffer){buffer.dispose();buffer=null;stamp=-1}
   return
  }
  const bank=islandAt(p.x,p.z);
  const shore=!bank||Math.min(p.x-bank.lo,bank.hi-p.x,848-Math.abs(p.z))<140;
  const deck=settings.rain&&p.y>142.045&&p.y<165&&Math.abs(p.x)<11&&Math.abs(p.z-28)<13;
  const plane=deck?142.043:shore?-2:0;
  if(!deck&&!shore&&(!settings.rain||p.y>[0,23,48,75][q]))return;
  if(p.y<=plane||p.y>300)return;
  camera.getWorldDirection(dir);
  if(dir.y>Math.sin(camera.fov*Math.PI/360))return;
  // Reproject the last image with its own view matrix between updates.
  // Refresh immediately after a teleport, sharp turn or environment change.
  const key=settings.env+4*settings.rain+8*settings.mist+16*q;
  const period=q===3?0:q===1||avg>26?1/24:1/40;
  if(buffer&&time-stamp<period&&previousSky===key&&plane===U.planeY.value&&
     lastEye.distanceToSquared(p)<1.6&&lastLook.dot(dir)>.997){
   U.mirrorMap.value=buffer.texture;U.mirrorOn.value=1;return
  }
  stamp=time;previousSky=key;lastEye.copy(p);lastLook.copy(dir);
  const ratio=Math.min(1,[0,288,512,800][q]/Math.max(target.width,target.height));
  if(!buffer)buffer=new T.WebGLRenderTarget(1,1);
  buffer.setSize(Math.max(1,Math.round(target.width*ratio)),Math.max(1,Math.round(target.height*ratio)));
  eye.copy(p);eye.y=2*plane-p.y;
  dir.y*=-1;up.set(0,1,0).applyQuaternion(camera.quaternion);up.y*=-1;
  mirror.position.copy(eye);mirror.up.copy(up);mirror.lookAt(dir.add(eye));
  mirror.fov=camera.fov;mirror.aspect=camera.aspect;mirror.near=.12;
  mirror.far=shore?1250:550;mirror.updateProjectionMatrix();mirror.updateMatrixWorld();
  // Oblique near clipping keeps buildings below the receiving plane out of the
  // reflection without using discard in the main city shader (preserves early Z).
  planeView.normal.set(0,1,0);planeView.constant=-plane-.012;
  planeView.applyMatrix4(mirror.matrixWorldInverse);
  clip.set(planeView.normal.x,planeView.normal.y,planeView.normal.z,planeView.constant);
  const pm=mirror.projectionMatrix.elements;
  corner.set(Math.sign(clip.x)/pm[0],Math.sign(clip.y)/pm[5],-1,(1+pm[10])/pm[14]);
  clip.multiplyScalar(2/clip.dot(corner));
  pm[2]=clip.x;pm[6]=clip.y;pm[10]=clip.z+1;pm[14]=clip.w;
  U.mirrorVP.value.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse);
  U.planeY.value=plane;
  // Never sample the active render target.
  U.mirrorPass.value=1;
  const old=renderer.getRenderTarget();
  sky.position.copy(eye);sky.scale.setScalar(.1);
  try{
   renderer.setRenderTarget(buffer);renderer.render(scene,mirror)
  }finally{
   renderer.setRenderTarget(old);U.mirrorPass.value=0;
   sky.position.copy(camera.position);sky.scale.setScalar(1);
  }
  U.mirrorMap.value=buffer.texture;U.mirrorOn.value=1
 }
 return ()=>{
  rain.visible=settings.rain;
  if(rain.visible){
   geom.setDrawRange(0,[850,1900,3500,5200][settings.quality]*6);
   U.travel.value.copy(h.v).clampLength(0,38)
  }
  reflect()
 }
}
