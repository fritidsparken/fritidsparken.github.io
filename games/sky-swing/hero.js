const suits=[
 ['Kite','#22224a','#ffb20a','#27fffa'],['Polarsken','#effaff','#3241d8','#00ffdc'],
 ['Vulkan','#33173d','#ff355d','#ffce46'],['Skogsvind','#08424a','#bdf450','#96fff1'],['Supernova','#532487','#ff83ec','#fdff90']
];
async function createHero(){
 const data=await (await fetch('kite.bin')).arrayBuffer(), count=new Uint32Array(data,0,1)[0],
 pos=Float32Array.from(new Int16Array(data,4,count*3),x=>x/16000), idx=new Uint16Array(data,4+count*6);
 const geo=new T.BufferGeometry(), bones=[], limbs=[];
 geo.setIndex(new T.BufferAttribute(idx,1));geo.setAttribute('position',new T.BufferAttribute(pos,3));geo.computeVertexNormals();
 function bone(parent,x,y,z=0){
  let b=new T.Bone();b.idInRig=bones.length;bones.push(b);b.position.set(x,y,z);
  if(parent){b.position.sub(parent.rest);parent.add(b)}
  b.rest=V(x,y,z);return b
 }
 const root=bone(null,0,.97),spine=bone(root,0,1.10),head=bone(spine,0,1.56,-.02);
 for(const s of [-1,1]){
  const thigh=bone(root,s*.096,.947,.014),knee=bone(thigh,s*.12,.52,-.015),foot=bone(knee,s*.15,.12,.008),
  arm=bone(spine,.21*s,1.413),elbow=bone(arm,.45*s,1.237),hand=bone(elbow,.66*s,1.079,-.006);
  limbs.push({s,thigh,knee,foot,arm,elbow,hand})
 }
 let weights=[],ids=[];
 for(let i=0;i<pos.length;i+=3){
  let x=Math.abs(pos[i]),y=pos[i+1], l=limbs[+(pos[i]>0)], t=(x-.215)*.8+(1.413-y)*.6;
  let a=root,b=spine,r=smooth(1,1.28,y);
  if(y>1.515){a=spine;b=head;r=smooth(1.515,1.635,y)}
  else if(x>.193&&y>1.096||x>.39&&y>.85){
   a=spine;b=l.arm;r=smooth(.178,.274,x);
   if(t>.21){a=l.arm;b=l.elbow;r=smooth(.225,.37,t)}
   if(t>.48){a=l.elbow;b=l.hand;r=smooth(.51,.605,t)}
  }else if(y<1.01){
   b=l.thigh;r=1-smooth(.83,1.01,y);
   if(y<.64){a=l.thigh;b=l.knee;r=1-smooth(.44,.60,y)}
   if(y<.21){a=l.knee;b=l.foot;r=1-smooth(.07,.18,y)}
  }
  weights.push(1-r,r,0,0);ids.push(a.idInRig,b.idInRig,0,0)
 }
 geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(ids,4));geo.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4));
 const colors={base:{value:new T.Color()},gold:{value:new T.Color()},light:{value:new T.Color()}};
 const vert=`
 #include <common>
 #include <skinning_pars_vertex>
 varying vec3 p,n,eye;
 void main(){
 p=position;
 #include <skinbase_vertex>
 #include <beginnormal_vertex>
 #include <skinnormal_vertex>
 #include <begin_vertex>
 #include <skinning_vertex>
 vec4 m=modelViewMatrix*vec4(transformed,1.);
 n=normalMatrix*objectNormal;eye=-m.xyz;
 gl_Position=projectionMatrix*m;
 }`;
 const mat=new T.ShaderMaterial({uniforms:colors,vertexShader:vert,fragmentShader:`
 uniform vec3 base,gold,light;
 varying vec3 p,n,eye;
 float band(float a,float b){return 1.-smoothstep(b,b+.0016,abs(a));}
 void main(){
 float x=abs(p.x),y=p.y,z=p.z;
 vec3 N=normalize(n),E=normalize(eye);
 float u=(x-.215)*.8+(1.413-y)*.6;
 float v=y-1.265-.79*min(x,.225);
 float mark=band(v,.036)*step(1.16,y)*step(x,.292);
 float glow=0.,seam=0.;
 if(y>1.565){
  float k=(x-.051)*21.;
  float lens=y-1.697-.48*(x-.05)-.011*k*k;
  float mask=step(z,-.067)*max(0.,1.-k*k);
  if(mask>.0){
    glow=band(lens,.016*mask);
    seam=band(lens,.025*mask);
  }
  seam+=band(x-.032-(y-1.71)*.13,.0015);
 }else if(x>.223&&y>.86){
  mark=max(mark,band(u-.077,.026));
  glow=band(u-.508,.014)+band(u-.542,.005)+band(u-.675,.006);
  seam=band(u-.138,.003)+band(u-.327,.002)+band(u-.483,.003);
 }else{
  seam=band(v+.055,.003)+band(x-.077-.12*(y-1.),.0017)*step(1.,y)+band(y-1.029,.009);
  glow=band(v+.084,.006)*step(1.08,y)+band(y-.218-1.2*(x-.15),.012)*step(y,.38);
  if(y<.105)mark=step(y,.041)+band(y+.15*z-.065,.009);
  if(y<.9&&x>.163)seam+=band(z+.025,.003);
  if(y<.88&&y>.55&&x>.17)mark+=band(z-.035+.42*(y-.74),.014);
 }
 vec3 c=mix(base,gold,clamp(mark,0.,1.))*(1.-.6*clamp(seam,0.,1.));
 float lum=dot(N,normalize(vec3(-.6,.7,.3)));
 float fres=1.-abs(dot(N,E));
 float cloth=sin(p.x*950.+y*611.)*sin(y*1000.-z*480.);
 vec3 col=c*(.48+.38*smoothstep(-.2,.0,lum)+.5*smoothstep(.35,.38,lum)+.05*cloth);
 col+=vec3(.11,.12,.23)*pow(max(0.,lum),6.);
 col+=mix(vec3(.18,.58,1.),vec3(1.,.51,.22),smoothstep(-.2,.24,N.x))*smoothstep(.42,.93,fres)*1.4;
 col=mix(col,light*1.35,clamp(glow,0.,1.));
 if(fres>.91)col*=.24;
 gl_FragColor=vec4(col,1.);
 }`});
 const pivot=new T.Group(),body=new T.SkinnedMesh(geo,mat);body.add(root);body.bind(new T.Skeleton(bones));body.frustumCulled=false;
 pivot.add(body);scene.add(pivot);body.position.y=-.97;
 const castMat=new T.ShaderMaterial({uniforms:{sun:U.ray,level:{value:0}},transparent:true,side:T.DoubleSide,depthWrite:false,
 vertexShader:`
 #include <common>
 #include <skinning_pars_vertex>
 uniform vec3 sun;uniform float level;
 void main(){
 #include <skinbase_vertex>
 #include <begin_vertex>
 #include <skinning_vertex>
 vec4 w=modelMatrix*vec4(transformed,1.);
 w.xz-=(w.y-level)*sun.xz*.83;w.y=level;
 gl_Position=projectionMatrix*viewMatrix*w;
 }`,fragmentShader:'void main(){gl_FragColor=vec4(.02,.012,.09,.38);}'});
 const cast=new T.SkinnedMesh(geo,castMat);cast.bind(body.skeleton,body.bindMatrix);cast.frustumCulled=false;body.add(cast);

 const cloth=new T.MeshStandardMaterial({side:T.DoubleSide,emissive:0x432000});
 let tails=[];
 for(let j=0;j<2;j++){
  const collar=new T.Mesh(new T.TorusGeometry(.105+j*.006,.032,12,48),cloth);
  collar.position.set(0,.40+j*.042,-.01);collar.rotation.set(Math.PI/2+.24,j*.1,j*.11);spine.add(collar);
  const g=new T.PlaneGeometry(1,1,4,22),mesh=new T.Mesh(g,cloth);mesh.frustumCulled=false;spine.add(mesh);tails.push(g)
 }
 function dress(i){let [,a,b,c]=suits[i];for(let [k,v] of Object.entries({base:a,gold:b,light:c}))colors[k].value.set(v).convertLinearToSRGB();cloth.color.set(b).convertLinearToSRGB();cloth.emissive.copy(cloth.color).multiplyScalar(.49)}
 dress(settings.suit);
 let stride=0,look=0,sitWeight=0;
 function pose(dt,h,menu){
  cast.visible=h.ground||menu;castMat.uniforms.level.value=h.p.y+(h.p.y===142?.085:h.p.y===0?.178:.033);
  const {p,v,ground,wall,rope,land,spin,style,dive,sit}=h,
    speed=Math.hypot(v.x,v.z),run=ground?clamp(speed/4,0,1):0, fall=!ground&&!rope&&!wall,
    crouch=Math.min(1,land*4),damp=menu?1:1-Math.exp(-dt*17),angle=h.face;
  const swing=rope&&rope.at.clone().sub(p).normalize(), tension=rope?clamp(rope.force/28,0,1):0;
  let tuck=spin>0?Math.sin(spin*Math.PI):0;
  stride+=dt*(wall?11:Math.min(17,4+speed*1.5));
  let roll=rope?-swing.x*Math.cos(angle)+swing.z*Math.sin(angle):0;
  look=lerp(look,dive?-2.36:wall?-.2:rope?.25-.49*swing.dot(forward(angle)):fall?-.51+clamp(v.y*.024,-.7,.45):0,damp);
  sitWeight=lerp(sitWeight,+!!sit,damp);pivot.position.copy(p);pivot.position.y+=.97-.32*crouch-sitWeight*.84+run*Math.abs(Math.sin(stride))*.037;
  pivot.rotation.set(look-(spin&&style!==1?Math.PI*2*(1-spin):0),angle+(spin&&style?Math.PI*2*(1-spin):0),roll*.42,'YXZ');
  function turn(b,x=0,y=0,z=0){b.quaternion.slerp(new T.Quaternion().setFromEuler(new T.Euler(x,y,z,'YXZ')),damp)}
  turn(spine,-.027-.32*run-.52*crouch-.27*tuck+.019*Math.cos(time*2.7),.17*run*Math.sin(stride)+(menu?.24:0),-.04);
  turn(head,menu?.04:fall?.49:.16,menu?.03+.13*Math.sin(time*.66):-.17*run*Math.sin(stride),.03);
  pivot.updateMatrixWorld(true);
  for(const l of limbs){
   const {s,thigh,knee,arm,elbow,hand,foot}=l,cycle=Math.sin(stride)*s,raised=cycle>0?cycle:0;
   let a=run*(cycle*.91+.23),k=run*(.12+Math.max(0,Math.cos(stride)*s)*1.14),spread=.035;
   if(wall){a=.76+cycle*.67;k=.86+cycle*.52}
   else if(rope){a=(s===rope.side?.23:1.04)+.24*Math.sin(time*5);k=.69+.56*(s!==rope.side);spread=.26}
   else if(fall){a=dive?.06:s>0?1.06:-.19;k=dive?.19:s>0?1.28:.51;spread=dive?.13:.43}
   if(sitWeight>.01){a=lerp(a,1.48,sitWeight);k=lerp(k,1.49,sitWeight)}
   if(menu){a=s>0?.14:-.09;k=.06;spread=.133}
   a+=crouch*1.01;k+=crouch*1.76;
   turn(thigh,lerp(a,1.62,tuck),s*.09,s*spread);turn(knee,-lerp(k,1.94,tuck));turn(foot,ground?.49*k-a*.33:-.49);
   const grip=rope&&(s===rope.side||rope.pull||tension>.84);
   let ax=.08-run*cycle*1.08,az=-.78,ex=.18+run*.99;
   if(wall){az=.48-cycle*.99;ax=1.08;ex=.74}
   else if(fall){az=dive?-.69:.56+.18*s;ax=dive?-.5:.15;ex=.28}
   else if(rope){az=.12;ax=-.71;ex=.28}
   if(grip){
    let shoulder=arm.getWorldPosition(V()),aim=rope.at.clone().sub(shoulder).normalize();
    if(rope.pull||tension>.84){
     const center=spine.localToWorld(V(0,.313,0));
     const gripPoint=rope.at.clone().sub(center).setLength(.57).add(center);
     aim=gripPoint.sub(shoulder).normalize();
    }
    const dir=aim.applyQuaternion(spine.getWorldQuaternion(new T.Quaternion()).invert());
    arm.quaternion.slerp(new T.Quaternion().setFromUnitVectors(V(.8*s,-.6,0),dir),damp);ex=.08;
   }else{
    const q=new T.Quaternion().setFromAxisAngle(V(1,0,0),ax).multiply(new T.Quaternion().setFromAxisAngle(V(0,0,1),s*(az+.47*crouch+.48*tuck)));
    arm.quaternion.slerp(q,damp)
   }
   turn(elbow,ex+tuck*.86,0,0);turn(hand,grip?.4:-.06,0,s*.035)
  }
  tails.forEach((g,j)=>{
   const a=g.attributes.position;
   for(let i=0;i<a.count;i++){
    let t=Math.floor(i/5)/22,u=(i%5-2)/4,w=t*(j?.84:1.18),wave=time*(5+speed*.052)-w*8+j*1.8;
    a.setXYZ(i,.046+(menu?.67:.25)*w+Math.sin(wave)*w*.15+u*.125,.444+(.09*j-.06)*t+.126*w*Math.cos(wave)+u*.056*Math.sin(wave*1.5),.09+w*(menu?.56:.91)+.027*Math.cos(u*6+wave));
   }a.needsUpdate=true;g.computeVertexNormals()
  });
  pivot.updateMatrixWorld(true);
  return limbs[+(rope?.side===1)].hand.localToWorld(V(.05*(rope?.side||-1),-.045,.0))
 }
 return {pose,dress,pivot}
}
