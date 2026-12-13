'use strict';
// Each section is height, width radius, depth radius, forward offset and lateral offset.
function loft(parent,m,sections,fold=0,n=40){
 let pos=[],uv=[],idx=[],h=sections.length;
 for(let j=0;j<h;j++){
 let [y,w,d,z=0,x=0]=sections[j];
 for(let i=0;i<=n;i++){
 let u=i/n,v=j/(h-1),a=(u-.5)*PI*2;
 let r=1+fold*(.46*cos(15*a+v*3)+.3*cos(24*a-v*4)+.34*sin(9*a-v*6));
 pos.push(x+w*r*sin(a),y+fold*.065*sin(5*a+v),z+d*r*cos(a));uv.push(u,v);
 if(j&&i){let k=j*(n+1)+i;idx.push(k-n-2,k-n-1,k,k-n-2,k,k-1)}
 }}
 let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();
 return make(parent,g,m)
}
const weave=noiseNormal(512,36), pores=noiseNormal(256,23);
const skin=mat(0xf5e2e0,{map:fiber,normalMap:pores,roughness:.49}),lip=mat(0x6a362d),black=mat(0x171318),hair=mat(0x1c1513,{normalMap:leather}),cream=mat(0xfaf4e9,{normalMap:weave}),navy=mat(0x101c32,{normalMap:weave}),coral=mat(0xff5426),gold=mat(0xe4b374,{roughness:.26,metalness:.41});
function textile(short=false){
 let map=paint(1024,1024,(c,w,h)=>{
 c.fillStyle='#233359';c.fillRect(0,0,w,h);
 for(let i=0;i<w;i+=3){c.fillStyle='rgba(0,0,9,'+(.055+.05*cos(i*.0834)+.05*sin(i*.157))+')';c.fillRect(i,0,3,h)}
 for(let i=0;i<32;i++){c.fillStyle='#91b6ff22';c.fillRect(i*32,0,1.3,h)}
 // Mesh knit, side piping and stitched edges.
 for(let y=0;y<1024;y+=6){
 c.fillStyle='#02061b60';
 for(let x=(y%12);x<1024;x+=12)c.fillRect(x,y,3,3)
 }
 for(let x of short?[512]:[256,768]){
 c.fillStyle='#070f21';c.fillRect(x-44,0,88,h);
 c.fillStyle='#fb5224';c.fillRect(x-35,0,70,h);c.fillStyle='#ffe2ad';c.fillRect(x-24,0,6,h);c.fillRect(x+18,0,6,h)
 }
 if(short){c.fillStyle='#ff5a2a';c.fillRect(0,928,w,66);c.fillStyle='#fff5de';c.fillRect(0,912,w,10);c.fillRect(0,968,w,9);return}
 for(let x of [0,512,1024]){
 c.textAlign='center';c.fillStyle='#fffcf0';c.font='bold 67px Barlow';c.fillText(x===512?'LEGENDS':'PARKEN',x,314,317);
 c.font='bold 422px Barlow';c.lineWidth=18;c.strokeStyle='#ff572c';c.strokeText('23',x,708,292);c.lineWidth=11;c.strokeStyle='#131b2b';c.strokeText('23',x,708,292);c.fillText('23',x,708,292);
 for(let y=335;y<720;y+=6){
 c.fillStyle='#17233d26';
 for(let j=x-146+(y%12);j<x+146;j+=12)c.fillRect(j,y,3,3)
 }
 c.fillStyle='#e36032';c.fillRect(x-13,158,26,52);c.fillStyle='#fff';c.fillRect(x,158,13,52)
 }
 });
 map.wrapS=T.RepeatWrapping;return mat(0xffffff,{map,normalMap:weave,roughness:.86,side:T.DoubleSide})
}
// Two grazing highlights model warm bounce from the court and cool arena lights.
// The weights follow the view angle and the deformed normal, including fabric folds.
const edgeCool={value:new T.Color()},edgeWarm={value:new T.Color()};
function setRimColor(id){
 edgeCool.value.set(id===6?0x49a8ff:id===7?0xc395ff:0x98ceff).multiplyScalar(id===6?.46:.23);
 edgeWarm.value.set(id===6?0xff6142:id>=4?0xffb769:0xffe6bd).multiplyScalar(id===6?.66:.31)
}
function shapeLight(m){
 m.onBeforeCompile=shader=>{
 Object.assign(shader.uniforms,{edgeCool,edgeWarm});
 shader.fragmentShader='uniform vec3 edgeCool,edgeWarm;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
  vec3 direction=normalize(vViewPosition);
  float grazing=1.-clamp(dot(normal,direction),0.,1.);
  float fresnel=grazing*grazing;
  vec3 lightEdge=mix(edgeCool,edgeWarm,smoothstep(-.47,.54,normal.x));
  float skyward=smoothstep(-.69,.55,normal.y);
  outgoingLight+=lightEdge*(fresnel*(.32+.67*skyward)+grazing*.069*skyward);
  #include <opaque_fragment>`)
 };
 return m
}
const kit=textile(),pants=textile(true);
for(let m of [kit,pants,skin,navy,cream,coral,gold,steel,dark,...balls])shapeLight(m);
const skinBase=skin.onBeforeCompile;
function skinDetail(shader){
 skinBase(shader);
 shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
 vec2 st=vec2(.51,.012)+vMapUv*vec2(.48,.975);
 diffuseColor.rgb*=texture2D(map,st).rgb;
 `)
}
skin.onBeforeCompile=skinDetail;
for(let m of [kit,pants]){
 const hook=m.onBeforeCompile;
 m.onBeforeCompile=s=>{
 hook(s);s.uniforms.clothMap={value:fiber};
 s.fragmentShader='uniform sampler2D clothMap;\n'+s.fragmentShader.replace('#include <map_fragment>',`
 #include <map_fragment>
 vec2 coords=vec2(.006+.488*fract(vMapUv.x*2.+.5),.01+.98*vMapUv.y);
 vec3 cot=texture2D(clothMap,coords).rgb;
 float ink=smoothstep(.03,.13,diffuseColor.r);
 diffuseColor.rgb=mix(cot*1.07+diffuseColor.rgb*.24,diffuseColor.rgb*(.85+1.24*cot.b),ink);
 `)
 }
}

// Wrap the head, jaw, neck and trapezius with one continuous surface.
// The pivot is inside the upper cervical spine. Blend rotations across the neck.
function head(parent){
 const g=group(parent,0,.681,-.018);
 const headSkin=skin.clone();headSkin.onBeforeCompile=skinDetail;
 const hook=headSkin.onBeforeCompile;
 headSkin.customProgramCacheKey=()=> 'portrait';
 headSkin.onBeforeCompile=s=>{
 hook(s);s.uniforms.portrait={value:scan};
 s.vertexShader='attribute vec4 portraitUv; varying vec4 faceUV;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nfaceUV=portraitUv;');
 s.fragmentShader='uniform sampler2D portrait; varying vec4 faceUV;\n'+s.fragmentShader.replace('#include <color_fragment>',`
 #include <color_fragment>
 vec3 skinSample=texture2D(portrait,faceUV.xy).rgb*vec3(.78,.69,.66);
 diffuseColor.rgb=mix(diffuseColor.rgb,skinSample,faceUV.z);
 float grain=texture2D(map,st).r;
 diffuseColor.rgb*=mix(vec3(1.),vec3(.029,.04,.064)+grain*.071,clamp(faceUV.w,0.,1.));
 `)
 };
 // y at centre of back, half width, back depth, front depth and chin height.
 const sections=[[.238,.146,.095,.1],[.369,.184,.108,.122],[.48,.174,.104,.119],[.505,.16,.1,.11,.499],[.536,.142,.094,.1,.521],
 [.553,.116,.087,.09,.538],[.572,.083,.077,.083,.552],[.594,.069,.069,.08,.566],[.617,.064,.065,.09,.58],
 [.639,.064,.066,.12,.593],[.654,.071,.071,.135,.602],[.671,.08,.08,.14,.622],
 [.688,.085,.089,.139,.651],[.709,.089,.095,.135,.684],[.732,.092,.098,.132,.717],
 [.755,.091,.099,.133,.75],[.79,.084,.093,.119],[.822,.062,.07,.092],[.842,.025,.025,.05],[.845,.001,-.014,.016]];
 
 const n=96,rows=76,pts=[],tex=[],project=[],index=[],weight=[];
 const bell=(a,b)=>Math.exp(-a*a-b*b);
 function curve(i,t){
 const a=sections[max(0,i-1)],b=sections[i],c=sections[min(i+1,sections.length-1)],d=sections[min(i+2,sections.length-1)];
 return [0,1,2,3,4].map(k=>{
 const A=a[k]??a[0],B=b[k]??b[0],C=c[k]??c[0],D=d[k]??d[0];
 return B+.5*t*(C-A+t*(2*A-5*B+4*C-D+t*(3*(B-C)+D-A)))
 })
 }
 for(let j=0;j<=rows;j++){
 let t=j/rows*(sections.length-1),[y0,w,b,f,chin]=curve(Math.floor(t),t%1);
 for(let i=0;i<=n;i++){
 let a=i/n*2*PI,s=sin(a),h=cos(a),front=ramp(-.45,1,h);
 let y=mix(y0,chin,front),x=s*w,z=(b-f)*.5-h*(b+f)*.5;
 const X=abs(x),mask=ramp(.03,.65,h);
 if(y>.582){
 let nose=.028*bell(x/.014,(y-.683)/.016)+.012*bell(x/.012,(y-.703)/.033)+.009*bell((X-.015)/.009,(y-.679)/.008);
 let orbit=-.006*bell((X-.034)/.019,(y-.715)/.012)+.005*bell((X-.036)/.028,(y-.734)/.01);
 let lips=.005*bell(x/.028,(y-.647)/.009)+.004*bell(x/.028,(y-.638)/.006);
 let cheek=.009*bell((X-.05)/.024,(y-.692)/.025);
 z-=mask*(nose+orbit+lips+cheek)
 }
 // Tendons track the neck, with a soft groove down the nape.
 let tendon=bell((X-.034-.15*(y-.58))/.014,(y-.595)/.066);
 z-=h*(.0055*tendon-.003*bell(x/.013,(y-.577)/.07));
 let u=.505-x*4.61,v=(y-.596)*4.91;
 let blend=ramp(.24,.68,h)*ramp(.582,.619,y)*(1-ramp(.78,.80,y))*(1-ramp(.053,.081,X));
 let fade=ramp(.66+.055*front,.741+.022*front,y)*(1-ramp(.12,.7,h));
 pts.push(x,y,z);tex.push(i/n,j/rows);
 project.push(clamp(u,.14,.86),clamp(v,.012,.98),blend,fade);
 weight.push(ramp(5.35,11.48,t));
 if(i*j){let k=j*(n+1)+i;index.push(k-n-2,k,k-n-1,k-n-2,k-1,k)}
 }}
 const geo=new T.BufferGeometry(),pos=new T.Float32BufferAttribute(pts,3);
 geo.setAttribute('position',pos);geo.setIndex(index);geo.setAttribute('uv',new T.Float32BufferAttribute(tex,2));geo.setAttribute('portraitUv',new T.Float32BufferAttribute(project,4));
 make(parent,geo,headSkin);
 const tmp=V();
 g.userData.bend=()=>{
 for(let k=0;k<weight.length;k++){
 let w=weight[k];if(w===0)continue;
 tmp.fromArray(pts,k*3).sub(g.position).applyQuaternion(g.quaternion).add(g.position);
 pos.setXYZ(k,mix(pts[k*3],tmp.x,w),mix(pts[k*3+1],tmp.y,w),mix(pts[k*3+2],tmp.z,w))
 }
 pos.needsUpdate=true;smoothRings(geo,n)
 };
 for(let s of [-1,1]){
 const ear=group(g,s*.087,.012,-.007);ear.rotation.z=-s*.12;ear.rotation.y=s*.23;
 egg(ear,skin,0,0,0,.015,.033,.02);
 egg(ear,lip,.011*s,.002,.001,.005,.021,.013);
 line(ear,skin,[V(.01*s,-.022,0),V(.015*s,.002,.014),V(.014*s,.027,.009),V(.011*s,.026,-.011),V(.01*s,.01,-.015)],.004);
 egg(ear,skin,s*.015,-.004,-.009,.004,.008,.006);
 egg(ear,gold,s*.012,-.024,-.004,.0036,.0036,.0036)
 }
 loft(g,hair,[[.084,.089,.111],[.112,.097,.117],[.145,.093,.108],[.168,.072,.089],[.183,.043,.058],[.19,.001,.001]],.025,60);
 const curls=new T.InstancedMesh(new T.IcosahedronGeometry(1,1),hair,1050);
 for(let i=0;i<curls.count;i++){
 let a=i*2.39996,u=i/curls.count,r=.092*sqrt(1-u*u),size=.004+rand()*.006;
 curls.setMatrixAt(i,new T.Matrix4().makeScale(size,size*1.14,size).setPosition(sin(a)*r,.11+.076*u,cos(a)*r*1.2));
 curls.setColorAt(i,new T.Color().setScalar(.42+rand()*.81))
 }g.add(curls);
 loft(g,cream,[[.071,.095,.117],[.074,.098,.12],[.08,.099,.12],[.093,.1,.121],[.101,.099,.122],[.104,.097,.12]],.006,64);
 loft(g,coral,[[.078,.1,.121],[.081,.1,.122]],.004,64);
 batch(g);return g
}
function smoothRings(geo,n){
 geo.computeVertexNormals();
 let a=geo.attributes.normal;
 for(let k=0;k<a.count;k+=n+1){
 const j=k+n,x=(a.getX(k)+a.getX(j))*.5,y=(a.getY(k)+a.getY(j))*.5,z=(a.getZ(k)+a.getZ(j))*.5;
 a.setXYZ(k,x,y,z);a.setXYZ(j,x,y,z)
 }
}
function sneaker(parent,s){
 let g=group(parent);
 loft(g,cream,[[.002,.049,.142,-.047],[.023,.069,.165,-.056],[.048,.068,.168,-.054],[.068,.068,.155,-.047],[.086,.059,.145,-.042],[.1,.059,.1,-.002],[.133,.059,.089,.009],[.153,.056,.076,.01],[.155,.044,.055,.01]]);
 loft(g,navy,[[.003,.05,.143,-.052],[.01,.066,.164,-.055],[.019,.069,.166,-.055]]);
 loft(g,coral,[[.037,.069,.166,-.056],[.045,.07,.168,-.056]]);
 egg(g,navy,0,.092,.077,.061,.066,.034);
 for(let k of [-1,1]){
 line(g,coral,[V(k*.047,.136,.047),V(k*.069,.076,-.024),V(k*.055,.07,-.139)],.009);
 line(g,navy,[V(k*.052,.13,.062),V(k*.066,.091,-.021),V(k*.062,.086,-.072)],.006)
 }
 for(let i=0;i<6;i++)rod(g,navy,V(-.031,.094+i*.009,-.14+i*.017),V(.031,.094+i*.009,-.129+i*.017),.0035);
 batch(g);return g
}
// A continuously deformed surface across each two-bone chain. IK pole vectors set the bending plane.
function limb(parent,m,radii){
 const g=new T.BufferGeometry(),n=20,idx=[],uv=[],pos=new T.BufferAttribute(new Float32Array((n+1)*radii.length*3),3);
 for(let j=0;j<radii.length;j++)for(let i=0;i<=n;i++){
 uv.push(i/n,j/(radii.length-1));if(i*j){let k=j*(n+1)+i;idx.push(k-n-2,k-n-1,k,k-n-2,k,k-1)}
 }
 g.setAttribute('position',pos);g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);
 const mesh=make(parent,g,m);mesh.frustumCulled=false;
 return (a,b,c)=>{
 let u=b.clone().sub(a).normalize(),v=c.clone().sub(b).normalize(),side=V().crossVectors(u,v).normalize();
 if(side.lengthSq()<.5)side.set(1,0,0);
 let k=0;
 for(let [t,r,f=1] of radii){
 let center=t<1?a.clone().lerp(b,t):b.clone().lerp(c,t-1);
 let tangent=u.clone().lerp(v,ramp(.73,1.27,t)).normalize(),front=V().crossVectors(side,tangent);
 for(let i=0;i<=n;i++){
 let ang=i*2*PI/n,dx=sin(ang)*r,dz=cos(ang)*r*f;
 pos.setXYZ(k++,center.x+side.x*dx+front.x*dz,center.y+side.y*dx+front.y*dz,center.z+side.z*dx+front.z*dz)
 }}
 pos.needsUpdate=true;g.computeVertexNormals()
 }
}
function joint(a,b,pole,l1,l2){
 let d=b.clone().sub(a),len=max(.01,d.length());d.normalize();
 let side=pole.addScaledVector(d,-d.dot(pole)).normalize(),u=(len*len+l1*l1-l2*l2)/(2*len);
 return a.clone().addScaledVector(d,u).addScaledVector(side,sqrt(max(.0002,l1*l1-u*u)))
}
function hand(p,s){
 let g=group(p);
 loft(g,skin,[[-.063,.028,.021],[-.038,.033,.021],[-.015,.038,.023],[.013,.044,.02],[.037,.041,.016],[.048,.033,.011]],0,24);
 egg(g,skin,-s*.026,-.009,-.008,.022,.043,.018);
 for(let i=0;i<4;i++){
 let x=(i-1.5)*.0195*s,l=[.078,.087,.081,.066][i];
 const finger=loft(g,skin,[[-.024,.012,.014],[.004,.011,.012],[l*.29,.0095,.01,-.002],[l*.46,.01,.011,-.005],[l*.54,.009,.009,-.007],[l*.74,.009,.01,-.013],[l*.91,.008,.009,-.021],[l,.006,.007,-.025],[l+.004,.001,.002,-.027]],0,12);
 finger.position.set(x,.04,0);finger.rotation.z=-x*5.2
 }
 const thumb=loft(g,skin,[[-.018,.013,.012],[.004,.015,.014],[.025,.012,.012,-.003],[.034,.012,.013,-.006],[.057,.011,.011,-.013],[.064,.008,.008,-.017],[.069,.002,.003,-.02]],0,12);
 thumb.position.set(-s*.026,-.012,0);thumb.rotation.z=s*.64;batch(g);return g
}
const player=group(S),spine=group(player),hip=group(player);
// Front and back patterns share shoulder straps. The inner edge curves around the
// neck and the outer edge opens below the deltoid. Both hems are part of the cloth.
function singlet(){
 const n=80,rows=100,pts=[],uv=[],indices=[],edge=[],flex=[];
 for(let side of [1,-1]){
 for(let j=0;j<=rows;j++){
 const t=j/rows,opening=ramp(.562,.774,t),strap=ramp(.774,1,t);
 const w=.19-.018*sin(t*PI*1.73)+.01*ramp(.28,.65,t);
 let depth=.152-.026*sin(PI*t*1.63)-.018*opening;
 for(let i=0;i<=n;i++){
 let u=i/n*2-1,a=u*PI/2;
 let x=mix(w*sin(a),.154*u,strap),r=abs(u),neck=sqrt(max(0,1-(u/.525)**2));
 let high=.598-.039*r*r-(side===1?.079:.112)*neck;
 let y=mix(-.045,.569,t);
 let z=side*mix(depth*cos(a),.157-.052*r*r,opening);
 x=mix(x,.206*sin(.842*u),ramp(.4,.802,t));
 
 if(t>=.774){
 const q=(t-.774)/.226,span=cos(q*PI*.5);
 x=mix(.206*sin(.842*u),.148*u,q);
 const zTop=neck*(side===1?.111:.127);
 const shoulderDepth=.157-.052*r*r;
 y=mix(.430,high,sin(q*PI/2));
 z=side*mix(zTop,shoulderDepth,span)
 }
 let wrinkle=.003*sin(22*a+3*sin(t*5)+side)+.0015*sin(37*a-t*8)+.002*sin(14*a+sin(t*16));
 wrinkle*=.41+.6*ramp(.28,.91,r)+.5*(1-ramp(.02,.35,t));
 let crease=.008*sin(3*a+51*t)*Math.exp(-((t-.146)**2)/.012);
 x+=(wrinkle+crease)*sin(a)*(1-strap)*(1-ramp(.69,1,r));
 z+=side*(wrinkle+crease)*cos(a)*(1-strap);
 let collar=Math.hypot((1-t)*.48,max(0,r-.525)*.148);
 let hem=min((1-r)*.18+max(0,.56-t)*.57,collar);
 
 let trim=.0014*(1-ramp(.006,.016,hem));
 z+=side*trim*(1-strap)*ramp(.56,.63,t);y+=trim*strap;
 pts.push(x,y,z);
 const mapped=mix(u,clamp(x/.286,-.92,.92),.82*ramp(.48,.7,t)*(1-ramp(.77,.94,t))*(1-ramp(.5,1,r)));
 uv.push(side===1?.5+.25*mapped:1-.25*mapped,t);
 edge.push(hem);flex.push(ramp(.46,.93,t)*ramp(.1,.94,r));
 if(i*j){let k=pts.length/3-1;
 if(side===1)indices.push(k-n-2,k-n-1,k,k-n-2,k,k-1);
 else indices.push(k-n-2,k,k-n-1,k-n-2,k-1,k)
 }
 }}
 }
 const geo=new T.BufferGeometry(),pos=new T.Float32BufferAttribute(pts,3);
 geo.setIndex(indices);geo.setAttribute('position',pos);geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 geo.setAttribute('hem',new T.Float32BufferAttribute(edge,1));
 const baseHook=kit.onBeforeCompile;
 kit.customProgramCacheKey=()=> 'singlet';
 kit.onBeforeCompile=s=>{
 baseHook(s);
 s.vertexShader='attribute float hem; varying float binding;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nbinding=hem;');
 s.fragmentShader='varying float binding;\n'+s.fragmentShader.replace('#include <map_fragment>',`
 #include <map_fragment>
 if(!gl_FrontFacing)diffuseColor.rgb=vec3(.003,.005,.012);
 vec3 tape=mix(vec3(.92,.094,.014),vec3(.95,.88,.72),smoothstep(.007,.0076,binding));
 tape*=.84+.16*cos(binding*3900.);
 diffuseColor.rgb=mix(tape,diffuseColor.rgb,smoothstep(.011,.012,binding));
 `)
 };
 const o=make(spine,geo,kit);
 let priorLift,priorTwist;
 o.userData.lift=(armLift,twist)=>{
 if(armLift===priorLift&&twist===priorTwist)return;
 priorLift=armLift;priorTwist=twist;
 for(let i=0;i<flex.length;i++){
 const w=flex[i];if(!w)continue;
 pos.setY(i,pts[i*3+1]+w*(armLift+.006*twist*Math.sign(pts[i*3])));
 pos.setZ(i,pts[i*3+2]-armLift*w*.49)
 }
 pos.needsUpdate=true;geo.computeVertexNormals()
 };
 return o
}
// Sweep from underneath the shoulder strap across the deltoid, then through the
// two-bone chain. Interpolated frames keep volume as the arm rotates overhead.
function shootingArm(s){
 const radii=[[0,.082],[.09,.077],[.19,.074],[.29,.066],[.4,.061],[.5,.062],[.61,.058],[.72,.054],[.84,.048],[.94,.044],[1,.045],[1.08,.048],[1.17,.052],[1.26,.051],[1.37,.048],[1.5,.042],[1.65,.037],[1.71,.036],[1.87,.031],[1.92,.03],[2.04,.029]];
 const n=32,bend=8,h=bend+radii.length,idx=[],uv=[],pos=new T.BufferAttribute(new Float32Array((n+1)*h*3),3);
 const g=new T.BufferGeometry();
 for(let j=0;j<h;j++)for(let i=0;i<=n;i++){
 uv.push(i/n,j/(h-1));
 if(j*i){const k=j*(n+1)+i;idx.push(k-n-2,k-n-1,k,k-n-2,k,k-1)}
 }
 g.setIndex(idx);g.setAttribute('position',pos);g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 let sleeve=s<0?navy:cream;
 const mesh=new T.Mesh(g,[skin,sleeve]);player.add(mesh);mesh.frustumCulled=false;
 const start=bend+(s<0?4:16),finish=bend+19;
 g.addGroup(0,start*n*6,0);g.addGroup(start*n*6,(finish-start)*n*6,1);g.addGroup(finish*n*6,(h-1-finish)*n*6,0);
 return (a,b,c,lift)=>{
 const u=b.clone().sub(a).normalize(),v=c.clone().sub(b).normalize(),out=V(s,0,0).applyEuler(spine.rotation);
 let fwd=V(0,0,1).applyEuler(spine.rotation);
 let side=V().crossVectors(out,fwd).normalize(),axis=out.clone(),back=fwd.clone();
 let k=0;
 const turn=new T.Quaternion(),tmp=V();
 function section(center,tangent,r,d,muscle=0){
 turn.setFromUnitVectors(axis,tangent);
 side.applyQuaternion(turn);back.applyQuaternion(turn);axis.copy(tangent);
 for(let i=0;i<=n;i++){
 let ang=i*2*PI/n,dx=sin(ang),dz=cos(ang);
 let width=r*(1+muscle*(.057*cos(3*ang+.7)+.035*sin(4*ang+.3)));
 tmp.copy(center).addScaledVector(side,dx*width).addScaledVector(back,dz*d);
 pos.setXYZ(k++,tmp.x,tmp.y,tmp.z)
 }
 }
 let start=V(s*.083,.46+lift*.23,.002).applyEuler(spine.rotation).add(spine.position);
 let control=a.clone().addScaledVector(out,-.021);
 let arcEnd=a.clone().addScaledVector(u,.047);
 for(let j=0;j<=bend;j++){
 let t=j/bend;
 const center=start.clone().lerp(control,t).lerp(control.clone().lerp(arcEnd,t),t);
 const axis=out.clone().lerp(u,ramp(.33,1,t)).normalize();
 section(center,axis,.097-.024*t+.004*sin(PI*t),.084-.011*t,.48*t)
 }
 for(let [t,r] of radii.slice(1)){
 let center=t<1?arcEnd.clone().lerp(b,t):b.clone().lerp(c,t-1);
 let tangent=u.clone().lerp(v,ramp(.74,1.26,t)).normalize();
 let muscle=ramp(.12,.42,t)*(1-ramp(.58,.93,t));
 section(center,tangent,r,r*(1+.11*muscle+.065*sin(t*PI)),muscle)
 }
 pos.needsUpdate=true;smoothRings(g,n)
 }
}
const torso=singlet();
loft(hip,navy,[[-.162,.159,.137],[-.091,.194,.154],[-.03,.19,.148],[.019,.177,.14]],.036);
const skull=head(spine),legs=[],arms=[];
for(let s of [-1,1]){
 let foot=sneaker(player,s),thigh=group(player),shadow=contact(player,.67,.79);
 let shorts=loft(thigh,pants,[[-.405,.126,.133],[-.383,.129,.135],[-.36,.129,.134],[-.318,.124,.136],[-.261,.119,.133],[-.198,.115,.134],[-.127,.111,.135],[-.06,.104,.141],[.019,.089,.125]],.055);
 shorts.rotation.y=s*PI/2;
 let leg=limb(player,skin,[[.47,.09],[.75,.081],[.91,.068],[1,.062,1.17],[1.13,.061],[1.29,.069,1.14],[1.42,.066,1.06],[1.58,.052],[1.82,.037],[2,.036]]);
 let sock=limb(player,cream,[[1.5,.063],[1.54,.063],[1.67,.05],[1.82,.042],[2.03,.041]]);
 let stripe=limb(player,navy,[[1.547,.063],[1.58,.061],[1.61,.059]]);
 legs.push({foot,thigh,shadow,leg,sock,stripe,s});
 arms.push({s,arm:shootingArm(s),palm:hand(player,s)})

}
player.traverse(o=>{if(o.isMesh&&!o.material.transparent)o.castShadow=true});
const held=V(),rotationY=V(0,1,0);
function pose(clock,load,raise,reach,jump,follow,down,stride,run,dribble,reaction){
 let breath=.012*sin(clock*2.8),lift=.035*sin(PI*stride)**2*run;
 let y=1.054+breath-.198*load+jump+lift+.027*raise-.087*run;
 let lean=.091+.29*load-.091*raise+.17*run,offset=.032+.112*load;
 spine.position.set(-reach*.154,y,offset);spine.rotation.set(-lean,.23*reach+.07*sin(stride*PI)*run+.041*sin(clock*1.76)*(1-raise)+.116*raise,.23*reach+.019*cos(clock*2.28)*(1-raise)-.035*raise);
 torso.scale.set(1+.005*sin(clock*2.8),1,1+.016*sin(clock*2.8));
 hip.position.set(-reach*.095,y,offset);
 skull.rotation.x=lean+.146+.07*raise+.18*reaction-.25*reach;
 skull.rotation.y=reach*.68+.055*sin(clock);
 for(let {s,foot,leg,sock,stripe,shadow,thigh} of legs){
 let cycle=((stride+(s<0?1:0))%2+2)%2,air=cycle>1?sin((cycle-1)*PI):0;
 let runZ=cycle<=1?cycle-.5:.5*cos((cycle-1)*PI);
 let ankle=V(s*mix(.176,.115,run),.125+jump+.21*run*air,.018-.061*s+runZ*.86*run);
 let upper=V(s*.097+hip.position.x,y-.012,offset),knee=joint(upper,ankle,V(.19*s,0,-1),.491,.493);
 leg(upper,knee,ankle);sock(upper,knee,ankle);stripe(upper,knee,ankle);
 thigh.position.copy(upper);thigh.quaternion.setFromUnitVectors(V(0,-1,0),knee.clone().sub(upper).normalize());
 foot.position.copy(ankle);foot.position.y-=.125;foot.rotation.set(-jump*1.14-air*.72*run,-s*.114,0);
 shadow.position.set(ankle.x,.008,ankle.z-.05);shadow.material.opacity=.79-jump*1.4-air*.36*run
 }
 // Ball path from the rack through the set point to the fingertips.
 held.set(.196-.075*load,1.326+breath-load*.247,-.401).lerp(V(.14,1.954+jump,-.354),ramp(0,.68,raise));
 held.lerp(V(.163,2.184+jump,-.51),ramp(.68,1,raise));
 held.lerp(V(-.68,1.121,.05),reach);held.y+=.136*sin(reach*PI);
 if(dribble>=0){
 let f=sin(PI*dribble);held.x+=.148*f;held.y-=(1.206+breath)*(1-(abs(2*dribble-1))**2);held.z+=.11*f
 }
 const shoulderLift=.051*raise+.009*load;
 torso.userData.lift(shoulderLift,reach);
 skull.userData.bend();
 for(let {s,palm,arm} of arms){
 let shoulder=V(s*(.203-.022*raise),.478+shoulderLift,-.023*raise).applyEuler(spine.rotation).add(spine.position);
 let point=held.clone().add(V(s*.13,-.018,.059));
 let cock=ramp(.1,.89,raise);
 if(s===1)point.lerp(held.clone().add(V(.011,-.096,.117)),cock);
 if(reach>0&&s===1)point.lerp(V(.157,1.13,-.29),reach);
 if(s===-1)point.lerp(held.clone().add(V(.102,.07,.06)),reach);
 if(dribble>=0)point.lerp(s===1?V(.339,1.19-.24*sin(PI*dribble),-.32):V(-.29,1.18,-.265),sin(PI*dribble));
 point.lerp(V(s*.29,y+.1,-.117),down);
 let swing=-s*cos(stride*PI);
 point.lerp(V(s*.264,y+.31+.14*swing,-.172-.345*swing),run);
 if(s===1)point.add(V(0,.031,-.099).multiplyScalar(follow*(1-down)));
 palm.position.copy(point);
 palm.rotation.set(mix(-.43,-1.67,down)+cock*(s===1?.93:.13)-follow*1.98*(s===1?1:.27),s*1.07*(1-cock)*(1-down),s*.17,'YXZ');
 if(s===1&&dribble>=0)palm.rotation.x-=1.1*sin(PI*dribble);
 let wrist=V(0,-.042,0).applyEuler(palm.rotation).add(point);
 let elbow=joint(shoulder,wrist,V(s*.36,-1,mix(.68,-.55,cock)),.345,.305);
 arm(shoulder,elbow,wrist,shoulderLift)
 }
 return player.localToWorld(held.clone())
}
