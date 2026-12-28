// Two pinned edges per strip, integrated in the upper spine's frame.
// Distances across, along, diagonally and over two rows resist shear and folding.
function scarfSolver(geometry, strip, chest){
 const rows=22, width=.126, step=(strip?.88:1.24)/rows;
 const points=[], previous=[], links=[], a=geometry.attributes.position;
 const inv=new T.Quaternion(), velocity=V(), lastV=V(), acceleration=V(), down=V(), delta=V();
 let carry=0, owner=null;
 function link(i,j,rest,stiffness){links.push({i,j,rest,stiffness})}
 for(let r=0;r<=rows;r++){
  const i=2*r;
  for(let s=0;s<2;s++){
   points.push(V());previous.push(V());
   if(r)link(i+s,i+s-2,step,1);
   if(r>1)link(i+s,i+s-4,2*step,.34);
   if(r)link(i+s,i-1-s,Math.hypot(step,width),.47)
  }
  link(i,i+1,width,1)
 }
 function reset(h,menu){
  owner=h;lastV.copy(h.v);carry=0;
  points.forEach((p,i)=>{
   const t=(i>>1)*step,side=(i%2-.5)*width;
   p.set((strip?-.023:.023)+side+t*(menu?.83:strip?.48:.73),.437+side*.42-t*(strip?.34:.12),.108+t*(menu?.49:strip?.78:.66));
   previous[i].copy(p)
  })
 }
 return function update(dt,h,menu){
  if(owner!==h)reset(h,menu);
  chest.getWorldQuaternion(inv).invert();
  down.set(0,-9.8,0).applyQuaternion(inv);
  velocity.copy(h.v).applyQuaternion(inv);
  acceleration.subVectors(h.v,lastV).multiplyScalar(-.21/Math.max(.008,dt)).clampLength(0,20).applyQuaternion(inv);
  lastV.copy(h.v);
  const speed=h.v.length(),gust=time*(5+.06*speed)+strip*1.9;
  const wind=menu?22+4*Math.sin(time*1.72):15+Math.min(16,speed*.87)+Math.sin(2.1*time)*5;
  const tick=1/90;
  carry=Math.min(carry+dt,7*tick);
  while(carry>=tick){
   carry-=tick;
   for(let i=2;i<points.length;i++){
    const p=points[i],old=previous[i],t=(i>>1)/rows,phase=gust-t*5;
    delta.subVectors(p,old).multiplyScalar(.926);
    old.copy(p);p.add(delta).addScaledVector(down,tick*tick).addScaledVector(acceleration,tick*tick);
    p.x+=tick*tick*(wind*(strip?.72:1.13)-velocity.x*.51+6*t*Math.sin(phase));
    p.y+=tick*tick*(3-velocity.y*.48+Math.min(3,speed*.18)+19*Math.cos(phase+i%2*.81)+6*Math.sin(phase*1.7));
    p.z+=tick*tick*(10+speed*.52+3*Math.sin(phase))
   }
   for(let iter=0;iter<5;iter++){
    for(let k=0;k<links.length;k++){
     const {i,j,rest,stiffness}=links[iter%2?k:links.length-1-k];
     const p=points[i],q=points[j];
     delta.subVectors(q,p);
     const f=(1-rest/Math.max(1e-6,delta.length()))*stiffness;
     if(i>=2)p.addScaledVector(delta,j<2?f:f*.5);
     if(j>=2)q.addScaledVector(delta,i<2?-f:-f*.5)
    }
    // Keep the silk behind the collar and out of the shoulders.
    for(let i=2;i<points.length;i++){
     const p=points[i];p.z=Math.max(p.z,.102+.077*Math.min(1,(i>>1)/3)*(1-smooth(.16,.33,Math.abs(p.x))))
    }
   }
  }
  for(let r=0;r<=rows;r++){
   const left=points[r*2],right=points[r*2+1];
   for(let col=0;col<=4;col++){
    const u=col*.25;
    delta.lerpVectors(left,right,u);
    delta.y+=.009*Math.sin(Math.PI*u)*Math.cos(.32*r+gust);
    delta.z+=.009*Math.sin(Math.PI*u);
    a.setXYZ(5*r+col,delta.x,delta.y,delta.z)
   }
  }
  a.needsUpdate=true;geometry.computeVertexNormals()
 }
}
