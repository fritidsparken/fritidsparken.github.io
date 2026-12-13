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
const skin=mat(0x975338,{normalMap:pores,roughness:.48}),lip=mat(0x6a362d),black=mat(0x171318),hair=mat(0x1c1513,{normalMap:leather}),cream=mat(0xfaf4e9,{normalMap:weave}),navy=mat(0x101c32,{normalMap:weave}),coral=mat(0xff5426),gold=mat(0xe4b374,{roughness:.26,metalness:.41});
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
 return mat(0xffffff,{map,normalMap:weave,roughness:.86,side:T.DoubleSide})
}
// Two grazing highlights model warm bounce from the court and cool arena lights.
// The weights follow the view angle and the deformed normal, including fabric folds.
const edgeCool={value:new T.Color()},edgeWarm={value:new T.Color()};
function setRimColor(id){
 edgeCool.value.set(id===6?0x49a8ff:id===7?0xc395ff:0x98ceff).multiplyScalar(id===6?.87:.42);
 edgeWarm.value.set(id===6?0xff6142:id>=4?0xffb769:0xffe6bd).multiplyScalar(id===6?1.26:.58)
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
function head(parent){
 const g=group(parent,0,.681,-.018);
 loft(g,skin,[[-.073,.028,.049,-.058],[-.057,.06,.073,-.03],[-.024,.082,.093,-.012],[.035,.093,.109,-.004],[.084,.092,.11,.001],[.127,.084,.093,.009],[.16,.06,.06,.008],[.177,.015,.025]]);
 for(let s of [-1,1]){
 egg(g,skin,s*.091,.025,.005,.019,.036,.023);
 egg(g,lip,s*.105,.028,.006,.006,.023,.012);
 egg(g,skin,s*.066,.017,-.073,.022,.021,.014);
 egg(g,cream,s*.039,.043,-.102,.021,.006,.003);
 egg(g,black,s*.038,.044,-.105,.007,.0065,.0025);
 line(g,hair,[V(s*.012,.057,-.111),V(s*.043,.061,-.106),V(s*.066,.057,-.089)],.005);
 egg(g,hair,s*.085,.054,-.032,.009,.034,.027);
 egg(g,gold,s*.104,.004,-.003,.005,.005,.005)
 }
 loft(g,skin,[[.001,.018,.012,-.11],[.012,.015,.022,-.114],[.067,.008,.008,-.104]],0,18);
 egg(g,lip,0,-.024,-.107,.032,.006,.006);
 line(g,black,[V(-.031,-.023,-.106),V(0,-.022,-.114),V(.031,-.023,-.106)],.0016);
 loft(g,hair,[[.005,.074,.084,.032],[.038,.092,.096,.018],[.076,.097,.113,.005],[.104,.103,.119],[.143,.106,.12],[.177,.085,.098],[.194,.01,.012]]);
 const curls=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),hair,310);
 for(let i=0;i<310;i++){
 let a=i*2.39996,u=i/310,r=.104*sqrt(1-u*u),size=.009+rand()*.009;
 curls.setMatrixAt(i,new T.Matrix4().makeScale(size,size*1.1,size).setPosition(sin(a)*r,.114+.081*u,cos(a)*r*1.14));
 curls.setColorAt(i,new T.Color().setScalar(.42+rand()*.72))
 }g.add(curls);
 loft(g,cream,[[.064,.098,.117,.003],[.066,.101,.121,.003],[.099,.104,.123,.002],[.101,.102,.122,.003]]);
 loft(g,coral,[[.073,.102,.122,.003],[.078,.103,.123,.003]]);
 batch(g);return g
}
function boot(parent,s){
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
 egg(g,skin,0,0,0,.044,.063,.021);
 egg(g,skin,-s*.026,-.009,-.008,.022,.043,.018);
 for(let i=0;i<4;i++){
 let x=(i-1.5)*.021*s,l=[.08,.091,.083,.066][i];
 let a=V(x,.034,0),b=V(x*1.24,.037+l*.52,-.008),d=V(x*1.46,.036+l,-.032);
 rod(g,skin,a,b,.0102);egg(g,skin,...b.toArray(),.0103,.011,.0103);rod(g,skin,b,d,.009);egg(g,skin,...d.toArray(),.009,.01,.009)
 }
 rod(g,skin,V(-.027*s,-.013,0),V(-.068*s,.037,-.023),.013);
 egg(g,skin,-.068*s,.037,-.023,.012,.014,.012);batch(g);return g
}
const player=group(S),spine=group(player),hip=group(player);
const torso=loft(spine,kit,[[-.041,.203,.169],[.005,.199,.161],[.052,.178,.14],[.091,.164,.125],[.136,.16,.12],[.18,.165,.117],[.22,.172,.12],[.27,.184,.128],[.326,.202,.135],[.375,.211,.14],[.419,.215,.132],[.466,.209,.118],[.513,.202,.105],[.547,.171,.089],[.564,.084,.077],[.566,.076,.073]],.041,72);
loft(spine,skin,[[.496,.153,.083],[.557,.085,.075],[.588,.068,.069],[.69,.062,.072,-.011]]);
loft(spine,coral,[[.55,.127,.088],[.562,.1,.082],[.57,.087,.078]]);
loft(spine,cream,[[.559,.112,.087],[.564,.105,.083]]);
loft(hip,navy,[[-.162,.159,.137],[-.091,.194,.154],[-.03,.19,.148],[.019,.177,.14]],.036);
// Edge binding follows the shoulder openings rather than a straight stripe.
for(let side of [-1,1]){
 const seam=[V(.185,.326,.033),V(.162,.419,.09),V(.15,.487,.078),V(.144,.54,.054),V(.154,.554,0),V(.151,.536,-.052),V(.16,.42,-.09),V(.185,.326,-.033)];
 for(let pt of seam)pt.x*=side;
 line(spine,coral,seam,.009);
 line(spine,cream,seam.map(v=>v.clone().add(V(-.011*side,0,.002))),.004)
}
loft(hip,navy,[[-.063,.192,.155],[-.012,.195,.155],[.018,.183,.143]],.026);

const skull=head(spine),legs=[],arms=[];
for(let s of [-1,1]){
 let foot=boot(player,s),thigh=group(player),shadow=contact(player,.67,.79);
 let shorts=loft(thigh,pants,[[-.405,.126,.133],[-.383,.129,.135],[-.36,.129,.134],[-.318,.124,.136],[-.261,.119,.133],[-.198,.115,.134],[-.127,.111,.135],[-.06,.104,.141],[.019,.089,.125]],.055);
 shorts.rotation.y=s*PI/2;
 let leg=limb(player,skin,[[.47,.09],[.75,.081],[.91,.068],[1,.062,1.17],[1.13,.061],[1.29,.069,1.14],[1.42,.066,1.06],[1.58,.052],[1.82,.037],[2,.036]]);
 let sock=limb(player,cream,[[1.5,.063],[1.54,.063],[1.67,.05],[1.82,.042],[2.03,.041]]);
 let stripe=limb(player,navy,[[1.547,.063],[1.58,.061],[1.61,.059]]);
 legs.push({foot,thigh,shadow,leg,sock,stripe,s});
 let arm=limb(player,skin,[[-.22,.012],[-.18,.042],[-.12,.066],[-.06,.08],[0,.087],[.11,.088],[.19,.084],[.27,.079],[.37,.071],[.48,.069,1.09],[.56,.066,1.13],[.66,.061,1.09],[.88,.047],[1,.045],[1.12,.052],[1.25,.056],[1.41,.051],[1.63,.042],[1.87,.033],[2.04,.031]]);
 let band=limb(player,s===1?cream:navy,s===1?[[1.67,.044],[1.71,.045],[1.88,.038],[1.91,.036]]:[[.4,.076],[.61,.068],[.88,.05],[1,.048],[1.24,.061],[1.39,.057],[1.67,.046],[1.89,.038]]);
 arms.push({s,arm,band,palm:hand(player,s)})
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
 for(let {s,palm,band,arm} of arms){
 let shoulder=V(s*.204,.482,0).applyEuler(spine.rotation).add(spine.position);
 let point=held.clone().add(V(s*.131,-.027,.058));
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
 arm(shoulder,elbow,wrist);band(shoulder,elbow,wrist)
 }
 return player.localToWorld(held.clone())
}
