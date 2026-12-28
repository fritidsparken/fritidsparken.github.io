const suits=[
 ['Kite','#22224a','#ffb20a','#27fffa'],['Polarsken','#effaff','#3241d8','#00ffdc'],
 ['Vulkan','#33173d','#ff355d','#ffce46'],['Skogsvind','#08424a','#bdf450','#96fff1'],['Supernova','#532487','#ff83ec','#fdff90']
];
async function createHero(){
 const data=await (await fetch('kite.bin')).arrayBuffer(), count=new Uint32Array(data,0,1)[0],
 pos=Float32Array.from(new Int16Array(data,4,count*3),x=>x/16000), idx=new Uint16Array(data,4+count*6);
 // Shape the mask and the fabric covering the breastbone in bind space.
 for(let i=0;i<pos.length;i+=3){
  let x=Math.abs(pos[i]),y=pos[i+1],z=pos[i+2];
  if(z>-.068)continue;
  const relief=(cx,cy,w,h)=>Math.exp(-(((x-cx)/w)**2+((y-cy)/h)**2));
  if(y>1.55){
   pos[i+2]+=.009*relief(.048,1.696,.043,.023)-.020*relief(0,1.661,.024,.044)
     -.007*relief(.053,1.727,.046,.026)-.005*relief(.049,1.654,.041,.018)
  }else if(y>1.05&&x<.214){
   pos[i+2]+=.007*relief(.0,1.36,.017,.089)-.012*relief(.089,1.37,.071,.049);
   for(let j=0;j<3;j++)pos[i+2]-=.005*relief(.04,1.256-j*.06,.044,.023)
  }
 }
 const geo=new T.BufferGeometry(), bones=[], limbs=[];
 geo.setIndex(new T.BufferAttribute(idx,1));geo.setAttribute('position',new T.BufferAttribute(pos,3));geo.computeVertexNormals();
 function bone(parent,x,y,z=0){
  let b=new T.Bone();b.idInRig=bones.length;bones.push(b);b.position.set(x,y,z);
  if(parent){b.position.sub(parent.rest);parent.add(b)}
  b.rest=V(x,y,z);return b
 }
 const root=bone(null,0,.97),spine=bone(root,0,1.10),chest=bone(spine,0,1.306),head=bone(chest,0,1.56,-.02);
 for(const s of [-1,1]){
  const thigh=bone(root,s*.096,.947,.014),knee=bone(thigh,s*.12,.52,-.015),foot=bone(knee,s*.15,.12,.008),
  arm=bone(chest,.21*s,1.413),elbow=bone(arm,.45*s,1.237),hand=bone(elbow,.66*s,1.079,-.006);
  limbs.push({s,thigh,knee,foot,arm,elbow,hand})
 }
 let weights=[],ids=[];
 for(let i=0;i<pos.length;i+=3){
  let x=Math.abs(pos[i]),y=pos[i+1], l=limbs[+(pos[i]>0)], t=(x-.215)*.8+(1.413-y)*.6;
  let a=root,b=spine,r=smooth(1,1.28,y);
  if(y>1.515){a=chest;b=head;r=smooth(1.515,1.635,y)}
  else if(x>.193&&y>1.096||x>.39&&y>.85){
   a=chest;b=l.arm;r=smooth(.178,.274,x);
   if(t>.21){a=l.arm;b=l.elbow;r=smooth(.225,.37,t)}
   if(t>.48){a=l.elbow;b=l.hand;r=smooth(.51,.605,t)}
  }else if(y>1.28){a=spine;b=chest;r=smooth(1.28,1.405,y)
  }else if(y<1.01){
   b=l.thigh;r=1-smooth(.83,1.01,y);
   if(y<.64){a=l.thigh;b=l.knee;r=1-smooth(.44,.60,y)}
   if(y<.21){a=l.knee;b=l.foot;r=1-smooth(.07,.18,y)}
  }
  weights.push(1-r,r,0,0);ids.push(a.idInRig,b.idInRig,0,0)
 }
 geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(ids,4));geo.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4));
 const colors={...U,base:{value:new T.Color()},gold:{value:new T.Color()},light:{value:new T.Color()}};
 const vert=`
 #include <common>
 #include <skinning_pars_vertex>
 varying vec3 p,n,eye,world;
 void main(){
 p=position;
 #include <skinbase_vertex>
 #include <beginnormal_vertex>
 #include <skinnormal_vertex>
 #include <begin_vertex>
 #include <skinning_vertex>
 vec4 m=modelViewMatrix*vec4(transformed,1.);
 n=mat3(modelMatrix)*objectNormal;world=(modelMatrix*vec4(transformed,1.)).xyz;eye=cameraPosition-world;
 gl_Position=projectionMatrix*m;
 }`;
 const mat=new T.ShaderMaterial({uniforms:colors,vertexShader:vert,fragmentShader:outdoor+`
 uniform vec3 base,gold,light;
 varying vec3 p,n,eye,world;
 float band(float a,float b){float feather=clamp(.65*fwidth(a),.001,.013);return 1.-smoothstep(b-feather,b+feather,abs(a));}
 void main(){
 float x=abs(p.x),y=p.y,z=p.z;
 vec3 N=normalize(n),E=normalize(eye);
 float u=(x-.215)*.8+(1.413-y)*.6;
 float v=y-1.265-.79*min(x,.225);
 float mark=band(v,.036)*step(1.16,y)*step(x,.292);
 float glow=0.,seam=0.,panel=0.,trim=0.,edgeLight=0.,armor=0.;
 float pixel=max(.0001,length(fwidth(p)));
 float fine=1.-smoothstep(.004,.012,pixel);
 if(y>1.565){
  float k=(x-.051)*21.;
  float lens=y-1.697-.48*(x-.05)-.011*k*k;
  float mask=step(z,-.067)*max(0.,1.-k*k);
  if(mask>.0){
    glow=band(lens,.016*mask)*(.65+.31*smoothstep(-.012,.013,lens));
    edgeLight=band(lens-.008,.003*mask)*fine;
    seam=band(lens,.025*mask);
  }
  seam+=band(x-.046-(y-1.71)*.23,.0016);
  panel=smoothstep(.04,.06,x)+smoothstep(.01,.026,z);
  float temple=y-1.621-.78*(x-.05)+z*.15;
  seam+=band(temple,.0021)+band(x+.19*(y-1.7)-.061,.0011);
  armor=step(temple,.0)*.62;
  if(z>.0)trim+=band(x-.019-.08*(1.8-y),.0014);
  trim=band(x-.057+.025*(y-1.7),.002)*smoothstep(.0,.04,z);
 }else if(x>.223&&y>.86){
  mark=max(mark,band(u-.077,.026));
  glow=band(u-.508,.014)+band(u-.542,.005)+band(u-.675,.006);
  seam=band(u-.138,.003)+band(u-.327,.002)+band(u-.483,.003);
  panel=smoothstep(.365,.396,u);
  armor=smoothstep(.336,.385,u)*(1.-smoothstep(.478,.51,u));
  seam+=band(z+.07*(u-.3),.0025)*step(.108,u)+.54*band(u-.421-.26*z,.002);
  trim=band(u-.472,.007)+band(u-.565,.004);
 }else{
  seam=band(v+.055,.003)+band(x-.077-.12*(y-1.),.0017)*step(1.,y)+band(y-1.029,.009);
  glow=band(v+.084,.006)*step(1.08,y)+band(y-.218-1.2*(x-.15),.012)*step(y,.38);
  if(y<.105)mark=band(y-.034,.006)+band(y+.15*z-.065,.009);
  float side=x-.12-.086*(y-1.04)+.02*sin(y*13.);
  panel=smoothstep(-.01,.003,side)+1.-smoothstep(.14,.20,y);
  seam+=band(side,.0027)*smoothstep(.84,1.,y)+band(y-.536-z*.25,.003);
  trim=band(v-.051,.003)*step(1.18,y)+band(y-.982,.004)+band(y-.187-1.2*(x-.15),.005);
  if(z>.065 && y>1.17 && y<1.46)mark=max(mark,step(x,.044)*band(abs(y-1.323)+x*1.72-.076,.012));
  if(y<.9&&x>.163)seam+=band(z+.025,.003);
  if(y<.99){
   float k=length(vec2(x-.119,(y-.52)*.72));
   armor=1.-smoothstep(.068,.078,k);
   seam+=band(k-.078,.0024)+band(.52-y-.08*z,.005)*step(0.,z);
   float leg=x-.168+.07*(y-.52);
   seam+=band(leg,.0029)+band(leg+.013,.0011);
   panel+=.42*step(0.,leg);
   armor+=step(y,.21);
  }else if(y<1.46){
   float rib=abs(z)-.024-.06*sin(8.*(y-1.18))+.05*(x-.15);
   seam+=band(rib,.0019)*step(.092,x)+.51*band(x,.0018);
   armor+=step(1.035,y)*step(y,1.255)*step(.108,x);
   seam+=step(.093,x)*.55*band(fract((y+.39*x)*21.)-.5,.05)*armor*fine;
   if(z<-.09)trim+=step(x,.029)*band(abs(y-1.348)+1.62*x-.054,.004);
  }
  if(y<.88&&y>.55&&x>.17)mark+=band(z-.035+.42*(y-.74),.014);
 }
 // The weave stays in bind space. Filter it as the character moves away.
 float threads=sin(p.x*735.+y*633.)*sin(y*777.-z*514.);
 float cloth=1.+.117*threads*(1.-smoothstep(.0012,.004,pixel));
 vec2 weave=vec2(p.x+z*.52,y)*vec2(71.,88.);
 weave.x+=.5*mod(floor(weave.y),2.);
 float mesh=1.-smoothstep(.18,.44,length(fract(weave)-.5));
 cloth*=1.-fine*mesh*(.09+.18*armor);
 // Collar occlusion, curved panel edges and more matte knee and forearm guards.
 cloth*=1.-.39*exp(-abs(y-1.501)*19.-x*5.7);
 cloth*=1.-.23*armor;
 float metal=sat(mark+trim);
 float padding=sat(panel);
 vec3 c=mix(base*vec3(1.,1.02,1.08)*(.91+.34*padding),gold,metal)*cloth;
 c*=1.-.56*sat(seam);
 if(y<.028)c=vec3(.065,.074,.09)*(.8+.55*step(.48,fract(45.*z+abs(x-.1)*18.)));
 float sun=max(0.,dot(N,ray))*shadowAt(world,N);

 float edge=pow(1.-sat(dot(N,E)),3.);
 float roughness=mix(.69,.31,metal)-.16*wet*(1.-metal)-.10*sat(armor);
 vec3 spec=ggx(N,E,ray,c,roughness,metal*.73);
 vec3 R=reflect(-E,N);
 vec3 studio=mix(shade*.38,horizon,smoothstep(-.4,.85,R.y));
 float kicker=pow(sat(dot(R,normalize(vec3(-.72,.38,-.54)))),8.);
 studio+=vec3(.29,.64,.94)*kicker*(.6+night);

 float cover=mix(.13,1.,sat(.32+world.y*.008));
 vec3 col=c*(lightAt(N,sun,cover)+.091+.18*night);
 col*=1.-metal*.20;
 col+=sqrt(min(vec3(1.),spec*sun*sunColor))*(.72-.4*night-.23*wet);
 col+=studio*mix(vec3(.086+.11*wet),c*.41,metal)*(.35+edge);
 col+=vec3(.08,.27,.54)*edge*(.5+night)+light*sat(glow)*.13;
 col+=vec3(1.,.57,.18)*metal*night*.21;
 col+=(haze*.18+sunColor*sun*.19+vec3(.26,.32,.44)*night)*edge;
 col+=shade*pow(max(0.,N.y),4.)*.093;
 col=mix(col,light*(1.+night*.3),sat(glow));
 col+=vec3(.69,.85,.96)*edgeLight;
 gl_FragColor=vec4(col,1.);
 }`});
 const pivot=new T.Group(),body=new T.SkinnedMesh(geo,mat);body.add(root);body.bind(new T.Skeleton(bones));body.frustumCulled=false;
 pivot.add(body);scene.add(pivot);body.position.y=-.97;
 const castMat=new T.ShaderMaterial({uniforms:{sun:U.ray,level:{value:0},wet:U.wet,night:U.night},transparent:true,side:T.FrontSide,depthWrite:false,
 vertexShader:`
 #include <common>
 #include <skinning_pars_vertex>
 uniform vec3 sun;uniform float level;
 void main(){
 #include <skinbase_vertex>
 #include <begin_vertex>
 #include <skinning_vertex>
 vec4 w=modelMatrix*vec4(transformed,1.);
 w.xz-=(w.y-level)*sun.xz/max(sun.y,.33);w.y=level;
 gl_Position=projectionMatrix*viewMatrix*w;
 }`,fragmentShader:'uniform float wet,night;void main(){gl_FragColor=vec4(.05,.07,.10,.41*(1.-wet*.76)*(1.-night*.7));}'});
 const cast=new T.SkinnedMesh(geo,castMat);cast.bind(body.skeleton,body.bindMatrix);cast.frustumCulled=false;body.add(cast);

 const cloth=new T.ShaderMaterial({side:T.DoubleSide,uniforms:colors,
 vertexShader:`
 varying vec3 normalW,world;varying vec2 v;
 void main(){
  normalW=mat3(modelMatrix)*normal;v=uv;
  world=(modelMatrix*vec4(position,1.)).xyz;
  gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
 }`,
 fragmentShader:outdoor+`
 varying vec3 normalW,world;varying vec2 v;uniform vec3 gold;
 void main(){
  vec3 n=normalize(normalW)*(gl_FrontFacing?1.:-1.);
  float key=shadowAt(world,n)*max(0.,dot(ray,n));
  float border=1.-smoothstep(.018,.066,min(v.x,1.-v.x));
  float rib=sin(v.x*25.+v.y*2.);
  float piping=1.-smoothstep(.02,.04,abs(v.y-.076));
  vec3 col=gold*(.17+.74*lightAt(n,key,.62)+.15*night)*(.96-.19*border+.045*cos(v.x*12.56));
  col*=.96+.054*rib-.31*piping;
  col+=gold*(.27*night+.19*border)+vec3(1.,.76,.36)*.32*piping;
  col+=.14*gold*pow(1.-abs(clamp(dot(n,normalize(cameraPosition-world)),-1.,1.)),3.);
  col+=sunColor*key*pow(max(0.,dot(n,normalize(ray+normalize(cameraPosition-world)))),20.)*.11;
  gl_FragColor=vec4(col,1.);
 }`});
 const tails=[];
 for(let j=0;j<2;j++){
  const collar=new T.Mesh(new T.TorusGeometry(.105+j*.006,.032,12,48),cloth);
  collar.position.set(0,.40+j*.042,-.01);collar.rotation.set(Math.PI/2+.24,j*.1,j*.11);collar.position.y-=.206;chest.add(collar);
  const g=new T.PlaneGeometry(1,1,4,22),mesh=new T.Mesh(g,cloth);mesh.frustumCulled=false;mesh.layers.enable(2);mesh.position.y=-.206;chest.add(mesh);tails.push(scarfSolver(g,j,chest))
 }
 function dress(i){let [,a,b,c]=suits[i];for(let [k,v] of Object.entries({base:a,gold:b,light:c}))colors[k].value.set(v).convertLinearToSRGB()}
 dress(settings.suit);
 let stride=0,look=0,sitWeight=0,bank=0;
 function pose(dt,h,menu){
  cast.visible=h.ground||menu;castMat.uniforms.level.value=h.p.y+(h.p.y===142?.085:h.p.y===0?.178:.033);
  const {p,v,ground,wall,rope,land,spin,style,dive,sit}=h,
    speed=Math.hypot(v.x,v.z),run=ground?clamp(speed/4,0,1):0, fall=!ground&&!rope&&!wall,
    crouch=Math.min(1,land*4),damp=menu?1:1-Math.exp(-dt*17),angle=h.face;
  const swing=rope&&rope.at.clone().sub(p).normalize(), tension=rope?clamp(rope.force/28,0,1):0;
  let tuck=spin>0?Math.sin(spin*Math.PI):0;
  stride+=dt*(wall?11:Math.min(17,4+speed*1.5));
  let roll=rope?-swing.x*Math.cos(angle)+swing.z*Math.sin(angle):0;
  const wind=clamp(speed/43,0,1);
  bank=lerp(bank,roll*.45+(fall?.20*wind*Math.sin(h.hang*3.1):0),damp);
  look=lerp(look,dive?-2.51:wall?-.25:rope?.15-.57*swing.dot(forward(angle)):fall?-.51+clamp(v.y*.026,-.78,.45):0,damp);
  sitWeight=lerp(sitWeight,+!!sit,damp);pivot.position.copy(p);pivot.position.y+=.97-.32*crouch-sitWeight*.84+run*Math.abs(Math.sin(stride))*.037;
  pivot.rotation.set(look-(spin&&style!==1?Math.PI*2*(1-spin):0),angle+(spin&&style?Math.PI*2*(1-spin):0),bank,'YXZ');
  function turn(b,x=0,y=0,z=0){b.quaternion.slerp(new T.Quaternion().setFromEuler(new T.Euler(x,y,z,'YXZ')),damp)}
  turn(spine,-.044-.32*run-.52*crouch-.27*tuck+.014*Math.cos(time*2.7),.17*run*Math.sin(stride)+(menu?.17:rope?.22*rope.side:fall?.25*wind:0),-.04+bank*.26);
  const reach=rope?rope.side*tension:0;
  turn(chest,-.10*crouch+.025*Math.sin(time*2.7),.12*reach-.09*bank+.08*run*Math.sin(stride),.12*reach-.16*bank);
  turn(head,menu?-.125+.038*Math.cos(time*.7):rope?.24+.38*swing.y:fall?.49:.16,menu?.16+.22*Math.sin(time*.66):-.17*run*Math.sin(stride)-.29*reach,.03-.13*bank);
  pivot.updateMatrixWorld(true);
  for(const l of limbs){
   const {s,thigh,knee,arm,elbow,hand,foot}=l,cycle=Math.sin(stride)*s,raised=cycle>0?cycle:0;
   let a=run*(cycle*.91+.23),k=run*(.12+Math.max(0,Math.cos(stride)*s)*1.14),spread=.035;
   if(wall){a=.76+cycle*.67;k=.86+cycle*.52}
   else if(rope){a=(s===rope.side?.23:1.04)+.24*Math.sin(time*5);k=.69+.56*(s!==rope.side);spread=.26}
   else if(fall){a=dive?.12+s*.12:s>0?.94+.27*Math.cos(h.hang*4.1):-.24;k=dive?.25+s*.12:s>0?1.33:.46+.18*Math.sin(h.hang*5.);spread=dive?.13:.32}
   if(sitWeight>.01){a=lerp(a,1.48,sitWeight);k=lerp(k,1.49,sitWeight)}
   if(menu){a=s>0?.34:-.14;k=s>0?.31:.05;spread=s>0?.193:.154}
   a+=crouch*1.01;k+=crouch*1.76;
   turn(thigh,lerp(a,1.62,tuck),s*.09,s*spread);turn(knee,-lerp(k,1.94,tuck));turn(foot,ground?.49*k-a*.33:-.49);
   const grip=rope&&(s===rope.side||rope.pull||tension>.84);
   let ax=(menu?.18:0)-run*cycle*1.08,az=-.79+.02*Math.cos(time*2.1),ex=(menu?.47:.21)+run*.99;
   if(menu){ax=s>0?-.41:-.27;az=s>0?-.71:-.61;ex=s>0?.51:.33}
   if(wall){az=.48-cycle*.99;ax=1.08;ex=.74}
   else if(fall){az=dive?-.72:.24+s*.34+.13*Math.cos(h.hang*3.+s);ax=dive?-.35:-.78-.38*s;ex=dive?.14:.55+.14*s}
   else if(rope){az=-.19-.24*tension;ax=-1.05;ex=.34+.24*tension}
   if(grip){
    let shoulder=arm.getWorldPosition(V()),aim=rope.at.clone().sub(shoulder).normalize();
    if(rope.pull||tension>.84){
     const center=chest.localToWorld(V(0,.107,0));
     const gripPoint=rope.at.clone().sub(center).setLength(.57).add(center);
     aim=gripPoint.sub(shoulder).normalize();
    }
    const dir=aim.applyQuaternion(chest.getWorldQuaternion(new T.Quaternion()).invert());
    arm.quaternion.slerp(new T.Quaternion().setFromUnitVectors(V(.8*s,-.6,0),dir),damp);ex=.08;
   }else{
    const q=new T.Quaternion().setFromAxisAngle(V(1,0,0),ax).multiply(new T.Quaternion().setFromAxisAngle(V(0,0,1),s*(az+.47*crouch+.48*tuck)));
    arm.quaternion.slerp(q,damp)
   }
   turn(elbow,ex+tuck*.86,0,0);turn(hand,grip?.4:-.06,0,s*.035)
  }
  pivot.updateMatrixWorld(true);
  for(const update of tails)update(dt,h,menu);
  return limbs[+(rope?.side===1)].hand.localToWorld(V(.05*(rope?.side||-1),-.045,.0))
 }
 return {pose,dress,pivot}
}
