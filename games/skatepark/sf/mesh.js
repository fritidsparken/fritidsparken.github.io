// Geometry helpers. Rigid details are batched by surface, with paint stored in linear vertex colours.
const T=window.THREE;
export const V=(...a)=>new T.Vector3(...a), PI=Math.PI, TAU=2*PI;
export function group(g,x=0,y=0,z=0){const o=new T.Group();g?.add(o);o.position.set(x,y,z);return o}
const cache=new Map();
export function mat(c,roughness=.74,metalness=0,params=null){
 if(c?.isMaterial)return c;
 const id=[c,roughness,metalness].join('/');
 if(!params&&cache.has(id))return cache.get(id);
 const m=new T.MeshStandardMaterial({color:c,roughness,metalness,...params});
 if(!params)cache.set(id,m);return m
}
const boxGeo=new T.BoxGeometry(),sphereGeo=new T.SphereGeometry(1,16,12),poleGeo=new T.CylinderGeometry(1,1,1,10);
export function put(g,geo,m,x=0,y=0,z=0){
 const o=new T.Mesh(geo,mat(m));o.position.set(x,y,z);g.add(o);return o
}
export function box(g,c,x,y,z,w,h,d){
 const o=put(g,boxGeo,c,x,y,z);o.scale.set(w,h,d);return o;
}
export function oval(g,c,x,y,z,w,h,d){
 const o=put(g,sphereGeo,c,x,y,z);o.scale.set(w,h,d);return o
}
export function rod(g,c,a,b,r,r2=r,n=10){
 const v=b.clone().sub(a),diff=r!==r2||n!==10;
 const o=put(g,diff?new T.CylinderGeometry(r2,r,1,n):poleGeo,c);
 o.position.lerpVectors(a,b,.5);o.scale.set(diff?1:r,v.length(),diff?1:r);
 o.quaternion.setFromUnitVectors(V(0,1,0),v.normalize());return o
}
export function line(g,c,pts,r,n=5){
 const path=new T.CatmullRomCurve3(pts);
 return put(g,new T.TubeGeometry(path,Math.max(4,pts.length*2),r,n,false),c);
}
export function geo(pos,idx,uv,col){
 const q=new T.BufferGeometry();q.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 if(idx)q.setIndex(idx);
 if(uv)q.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 if(col)q.setAttribute('color',new T.Float32BufferAttribute(col,3));q.computeVertexNormals();return q;
}
// Smooth loft through horizontal or longitudinal profiles. UV seam shares its normal.
export function loft(g,c,rows,n,point,invert=false){
 const pos=[],idx=[],uv=[],col=[];
 for(let j=0;j<rows.length;j++)for(let i=0;i<=n;i++){
  const u=i/n,v=j/(rows.length-1),k=j*(n+1)+i;
  const [x,y,z,shade=1,s=u,t=v]=point(rows[j],u*TAU,j,u,v);
  pos.push(x,y,z);uv.push(s,t);col.push(shade,shade,shade);
  if(i<n&&j<rows.length-1){
   const b=k+n+1;
   if(invert)idx.push(k,b,k+1,k+1,b,b+1);else idx.push(k,k+1,b,k+1,b+1,b)
  }
 }
 const q=geo(pos,idx,uv,col),N=q.attributes.normal;
 for(let j=0;j<rows.length;j++){
  const k=j*(n+1),v=V().fromBufferAttribute(N,k).add(V().fromBufferAttribute(N,k+n)).normalize();
  N.setXYZ(k,...v);N.setXYZ(k+n,...v)
 }
 return put(g,q,c)
}
export function paint(g,c,shadow=true){
 g.traverse(o=>{if(o.isMesh){o.castShadow=shadow;o.receiveShadow=true;if(c)o.material=c}});return g
}
export function batch(root,cheap=false){
 root.updateWorldMatrix(true,true);
 const inv=root.matrixWorld.clone().invert(),tr=new T.Matrix4(),normal=new T.Matrix3(),v=V();
 const batches=new Map();
 root.traverse(o=>{
  if(!o.isMesh||o.material.isShaderMaterial)return;
  const m=o.material,a=o.geometry.attributes,idx=o.geometry.index;
  const id=m.map||m.transparent||m.isMeshBasicMaterial||m.side===T.DoubleSide?m.uuid:cheap?'solid':m.roughness+'_'+m.metalness;
  if(!batches.has(id)){
   const out=cheap&&id==='solid'?new T.MeshLambertMaterial():m.clone();
   out.color.set(0xffffff);out.vertexColors=true;
   batches.set(id,{m:out,pos:[],norm:[],col:[],idx:[],uv:[]})
  }
  const b=batches.get(id),k=b.pos.length/3,base=m.color;
  tr.multiplyMatrices(inv,o.matrixWorld);normal.getNormalMatrix(tr);
  for(let i=0;i<a.position.count;i++){
   v.fromBufferAttribute(a.position,i).applyMatrix4(tr);b.pos.push(v.x,v.y,v.z);
   v.fromBufferAttribute(a.normal,i).applyNormalMatrix(normal);b.norm.push(v.x,v.y,v.z);
   if(a.color)v.fromBufferAttribute(a.color,i);else v.setScalar(1);
   b.col.push(v.x*base.r,v.y*base.g,v.z*base.b);
   if(b.m.map)b.uv.push(a.uv?.getX(i)??0,a.uv?.getY(i)??0);
  }
  if(idx)for(let i=0;i<idx.count;i++)b.idx.push(k+idx.getX(i));
  else for(let i=0;i<a.position.count;i++)b.idx.push(k+i);
 });
 root.clear();
 for(const b of batches.values()){
  const q=new T.BufferGeometry();
  for(const [name,arr,size] of [['position',b.pos,3],['normal',b.norm,3],['color',b.col,3],['uv',b.uv,2]])
    if(arr.length)q.setAttribute(name,new T.Float32BufferAttribute(arr,size));
  q.setIndex(b.idx);const o=put(root,q,b.m);o.castShadow=!b.m.transparent;o.receiveShadow=true;
 }
 return root
}
export function canvas(w,h,draw){
 const c=document.createElement('canvas');c.width=w;c.height=h;
 draw(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t
}
export function tile(img,x,y,w,h,size=512){
 const t=canvas(size,size,(c,W,H)=>c.drawImage(img,img.width*x,img.height*y,img.width*w,img.height*h,0,0,W,H));
 t.wrapS=t.wrapT=T.RepeatWrapping;return t;
}
export async function textures(renderer,nyc=false,sthlm=false){
 const loader=new T.TextureLoader(),set={};
 const maps=['asphalt','surfaces','wave','flowers',...(sthlm?['skargard','korsbar','stenstad','strand','nordiska','lawns','gustav','tivoli','bodar']:['shops']),...(sthlm?[]:nyc?['skyline','maples','lofts','led','lawns']:['facades','bay','trees'])];
 await Promise.all(maps.map(async name=>{
   const t=await loader.loadAsync(new URL(name+'.webp',import.meta.url).href);
   t.colorSpace=T.SRGBColorSpace;t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
   if(name==='asphalt')t.wrapT=t.wrapS=T.RepeatWrapping;
   set[name]=t;
 }));
 if(sthlm){set.bay=set.skargard;set.facades=set.stenstad;set.trees=set.korsbar;set.shops=set.strand}
 if(nyc){set.bay=set.skyline;set.facades=set.lofts;set.trees=set.maples}
 const a=set.surfaces.image;
 ['wood','jeans','brick','paving'].forEach((n,i)=>set[n]=tile(a,i%2*.5+.004,Math.floor(i/2)*.5+.004,.492,.492,640));
 set.soft=canvas(128,128,c=>{
  const g=c.createRadialGradient(64,64,0,64,64,64);
  g.addColorStop(0,'rgba(15,9,15,.88)');g.addColorStop(.4,'rgba(14,9,18,.64)');g.addColorStop(1,'rgba(20,15,20,0)');
  c.fillStyle=g;c.fillRect(0,0,128,128)
 });
 return set
}
export function shadow(g,t,w,d,opacity=.72){
 const m=new T.MeshBasicMaterial({map:t.soft,transparent:true,opacity,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
 const o=put(g,new T.PlaneGeometry(w,d),m,0,.022,0);o.rotation.x=-PI/2;return o;
}
