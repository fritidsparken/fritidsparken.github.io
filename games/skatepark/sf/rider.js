import {V,PI,TAU,group,mat,put,box,oval,rod,line,loft,batch,canvas,paint} from './mesh.js?v=sto1';
import {clamp,ease,rng} from './course.js?v=sto1';
const T=window.THREE, {cos,sin,abs,pow}=Math;
const rubber=0x202126, shell=mat(0x28272a,.4,.15),steel=mat(0xbcbcc0,.34,.68);
const ring=([y,w,d,z=0],a)=>[w*sin(a),y,z+d*cos(a)];
function deck(parent,t){
 const g=group(parent),body=group(g);
 const wood=0xb87847,grip=mat(0x46484a,.9,0,{map:t.asphalt}),graphic=mat(0xff7642,.45,0,{map:t.wave});
 function skin(upper,c){
   const pos=[],uv=[],idx=[];
   for(let j=0;j<=60;j++){
     const z=.442*Math.sin(PI*(j/60-.5)),tip=Math.max(0,(abs(z)-.326)/.116);
     const width=.112*Math.sqrt(Math.max(.00001,1-tip*tip));
     for(let i=0;i<9;i++){
       const x=width*(i/4-1),k=pos.length/3;
       pos.push(x,.094+upper+.055*pow(Math.max(0,(abs(z)-.28)/.162),1.6)+.009*(x/.112)**2,z);
       uv.push(.5+x/.224,.5+z/.65);
       if(j<60&&i<8)idx.push(k,k+9,k+1,k+1,k+9,k+10)
     }
   }
   const q=new T.BufferGeometry();q.setAttribute('position',new T.Float32BufferAttribute(pos,3));
   q.setAttribute('uv',new T.Float32BufferAttribute(uv,2));q.setIndex(idx);q.computeVertexNormals();
   c.side=T.DoubleSide;put(body,q,c);
   if(upper)for(const edge of [0,8]){
    const pts=[];for(let j=0;j<=60;j++)pts.push(V().fromBufferAttribute(q.attributes.position,j*9+edge).add(V(0,-.007,0)));
    line(body,wood,pts,.009,6);
   }
 }
 skin(.012,grip);skin(0,graphic);
 for(const side of [-1,1]){
   const z=.257*side;
   box(body,shell,0,.088,z,.068,.011,.078);rod(body,steel,V(0,.086,z-.012*side),V(0,.042,z),.018,.012);
   rod(body,steel,V(-.111,.036,z),V(.111,.036,z),.009);
   for(const e of [-1,1]){
     for(const a of [-1,1])oval(body,steel,.033*e,.108,z+a*.026,.005,.002,.005);
     rod(body,0xe3cfa3,V(e*.075,.036,z),V(e*.11,.036,z),.036,.036,20);
     oval(body,0xe7dcb4,e*.094,.036,z,.019,.036,.036);
     oval(body,rubber,e*.113,.036,z,.003,.016,.016);oval(body,steel,e*.115,.036,z,.004,.008,.008);
   }
 }
 batch(body);
 return g
}
function shoe(parent){
 const g=group(parent);
 const cream=0xeee4cc;
 function profile(c,rows){return loft(g,c,rows,24,([y,w,d,z],a)=>{
  const f=t=>Math.sign(t)*pow(abs(t),.67);
  return [w*f(sin(a))*(1-.09*cos(a)),y,z+d*f(cos(a))];
 })}
 profile(0x80472f,[[0,.003,.003,0],[.001,.05,.139,-.043],[.009,.055,.15,-.044],[.015,.057,.151,-.044]]);
 profile(cream,[[.012,.057,.152,-.044],[.026,.058,.153,-.044],[.03,.057,.15,-.044],[.042,.057,.15,-.044],[.047,.048,.139,-.044]]);
 profile(0xb9a784,[[.043,.056,.146,-.044],[.067,.056,.142,-.043],[.076,.054,.134,-.039],[.092,.051,.098,-.01],[.119,.047,.075,.009],[.136,.045,.065,.01],[.136,0,0,.01]]);
 for(const s of [-1,1]){
  line(g,0x423e38,[V(s*.051,.074,.068),V(s*.055,.08,-.028),V(s*.055,.065,-.093)],.006);
  line(g,cream,[V(s*.051,.064,.068),V(s*.056,.071,-.028),V(s*.055,.056,-.093)],.004);
 }
 for(let j=0;j<5;j++)rod(g,cream,V(-.036,.083+j*.008,-.125+j*.019),V(.036,.086+j*.008,-.12+j*.019),.0042);
 return batch(g)
}
function head(parent,skin,alt){
 const g=group(parent,0,.686,-.035),hair=alt?0x34221c:0x37221c,R=rng(981);
 // Custom skull profile with a tapered jaw, chin, cheeks and brow.
 loft(g,skin,[[-.098,.023,.04,-.048],[-.086,.053,.066,-.03],[-.061,.072,.077,-.019],[-.029,.082,.09,-.01],[.007,.086,.093,-.009],[.055,.084,.093,-.008],[.088,.072,.075],[.118,.015,.018]],32,ring);
 for(const s of [-1,1]){
  oval(g,skin,s*.084,-.014,0,.015,.031,.018);
  oval(g,0x8c4b35,s*.093,-.013,.002,.007,.019,.012);
  oval(g,0x39211b,s*.036,.003,-.095,.018,.005,.004);
  oval(g,0x221b1b,s*.036,.001,-.097,.007,.0065,.004);
  line(g,hair,[V(s*.015,.017,-.101),V(s*.035,.021,-.098),V(s*.057,.018,-.084)],.004);
  line(g,rubber,[V(s*.094,.035,-.028),V(s*.082,-.037,-.039),V(s*.049,-.088,-.03),V(0,-.099,-.025)],.006);
  line(g,rubber,[V(s*.096,.03,.046),V(s*.084,-.04,.022),V(s*.069,-.066,-.033)],.005);
 }
 oval(g,skin,0,-.015,-.1,.014,.026,.016);
 oval(g,0x8d4939,0,-.055,-.096,.025,.0045,.004);
 oval(g,hair,0,.019,.038,.099,.108,.086);
 for(let i=0;i<60;i++){
  const a=(R()-.5)*3.58,h=R()*.07;
  oval(g,[hair,0x4c3021,0x251916,0x291e1a][i%4],.087*sin(a),h-.058,.095*cos(a)+.012,.014+R()*.012,.025+R()*.012,.023);
 }
 if(alt){
   for(let i=0;i<16;i++){
    const dx=(R()-.5)*.045,dy=R()*.035;
    line(g,i%3===0?0x583625:hair,[V(dx,-.01,.087),V(dx*1.6,-.035,.166),V(dx*2,-.12,.215),V(dx*1.4,-.23+dy,.25),V(dx,-.27+dy,.31)],.012,5)
   }
   oval(g,0xec6a38,0,-.026,.148,.037,.036,.02);
 }
 const helmet=mat(alt?0x08747a:0xeb411d,.31,.16);
 const rim=(row,a)=>{const [x,y,z]=ring(row,a);return [x,y+.016*Math.max(0,-cos(a)),z]};
 loft(g,rubber,[[-.004,.107,.126],[.007,.113,.132],[.018,.113,.131]],40,rim);
 loft(g,helmet,[[.003,.114,.132],[.014,.116,.135],[.05,.115,.134],[.08,.109,.126],[.108,.096,.112],[.128,.074,.089],[.14,.049,.063],[.146,.025,.033],[.148,.001,.001]],48,rim);
 for(let i=0;i<8;i++){
   const a=i*PI/4;
   const o=oval(g,0x271f1c,.098*sin(a),.101+.015*Math.max(0,-cos(a)),.115*cos(a),.011,.019,.004);
   o.rotation.order='YXZ';o.rotation.y=a;o.rotation.x=-.67;
   if(i%2)oval(g,steel,.082*sin(a)*1.4,.025,.095*cos(a)*1.4,.005,.005,.005);
 }
 for(const s of [-1,1])oval(g,rubber,s*.034,.143,.003,.01,.004,.024);
 box(g,0xf5ebd4,0,.036,.135,.056,.021,.002);box(g,0x163a43,0,.036,.137,.04,.008,.002);
 return batch(g)
}
function shirtMap(t){
 // Two-sided custom UV wrap with a single screen print on the back and a small chest insignia.
 return canvas(1536,768,(c,w,h)=>{
   c.fillStyle='#fffbef';c.fillRect(0,0,w,h);c.globalCompositeOperation='multiply';
   c.drawImage(t.wave.image,w*.355,139,w*.29,385);
   c.drawImage(t.wave.image,w*.86,191,85,81);
   c.globalCompositeOperation='source-over';const R=rng(247);
   for(let j=0;j<65000;j++){c.fillStyle=R()>.5?'#8356321a':'#ffffff21';c.fillRect(w*R(),h*R(),1.8,1)}
   c.fillStyle='#00000019';c.fillRect(0,h-19,w,2);c.fillRect(0,h-24,w,1);
 })
}
function segment(g,a,b){
 const axis=b.clone().sub(a);g.position.copy(a);g.scale.y=axis.length();g.quaternion.setFromUnitVectors(V(0,-1,0),axis.normalize());
}
function fabric(parent,m,profile,amount,seed=0,n=28){
 const g=group(parent);
 loft(g,m,profile,n,([v,r,d,ao=1],a)=>{
   const f=1+amount*(.044*sin(7*a+4*v+seed)+.035*sin(11*a-3*v)+.065*sin(a*3+29*v+sin(a*4))+ .03*cos(a*3+59*v));
   return [sin(a)*f*r,-v,cos(a)*d*f,ao*f,a/TAU,v];
 },true);
 return g
}
function hand(parent,skin){
 const g=group(parent);oval(g,rubber,0,-.04,0,.038,.062,.025);
 rod(g,shell,V(0,.024,0),V(0,-.018,0),.043,.039);
 for(let n=0;n<4;n++){
   const x=(n-1.5)*.017,d=n===3?.049:.067;
   rod(g,skin,V(x,-.074,0),V(x*1.16,-.075-d,.015),.009,.007);
   oval(g,skin,x*1.16,-.075-d,.015,.007,.009,.007);
 }
 rod(g,skin,V(.025,-.03,.01),V(.05,-.077,.026),.014,.009);
 return batch(g)
}
function bend(a,b,pole,len){
 const axis=b.clone().sub(a),d=axis.length();axis.normalize();
 pole.addScaledVector(axis,-pole.dot(axis)).normalize();
 return a.clone().lerp(b,.5).addScaledVector(pole,Math.sqrt(Math.max(.0001,len*len-d*d)));
}
// Body yaw, somersault, board roll and shove-it. The board travels with the feet in a somersault.
const rotation=[
 [0,0,0,0],[0,0,-1,0],[0,0,1,0],[1,0,0,0],[1,0,1,.5],
 [0,1,0,0],[0,-1,0,0],[0,0,-2,0],[2,0,0,0],[1,0,-1,0],
 [1,1,0,0],[0,1,-1,0],[0,2,0,0],[0,0,-1,1],[1,0,1,0],[0,-1,-1,0]
];
export function skater(parent,t,alt=false){
 const pose=group(parent),axis=group(pose,0,.766,0),fly=group(axis,0,-.766,0),torso=group(fly),body=group(torso);
 const deckPivot=group(fly,0,.106,0),board=deck(deckPivot,t);board.position.y=-.106;
 const skin=alt?0xb8754f:0xbd7656,tee=alt?0xf8af40:0xfff8e9;
 const knit=mat(tee,.94,0,{map:shirtMap(t),vertexColors:true});
 const pants=mat(alt?0xffdc90:0xf7f8ff,.92,0,{map:t.jeans,vertexColors:true});
 const sleeves=mat(tee,.94,0,{vertexColors:true});
 const trunk=[[-.11,.204,.155,.67],[-.098,.209,.154,.88],[-.075,.207,.158,.96],[-.03,.213,.162,.93],[.014,.219,.147,.74],[.045,.215,.15,.85],[.099,.202,.15],[.18,.19,.146],[.28,.206,.14],[.373,.218,.14],[.428,.235,.133],[.474,.237,.12],[.504,.185,.103],[.535,.092,.084,.8],[.54,.069,.067,.75]];
 const top=loft(torso,knit,trunk,56,([v,r,d,ao=1],ang,i,u)=>{
   const a=ang-PI,f=1+(.54-v)*(.071*cos(9*a-v*8)+.059*sin(6*a+v*5)+.058*cos(16*a+v*4))+.02*sin(6*a+27*v);
   return [r*sin(a)*f,v+.013*sin(5*a+v*6)*(.54-v),d*cos(a)*f-.015,ao*(1+(f-1)*1.55),u,(v+.11)/.65]
 });
 loft(body,tee,[[.518,.109,.091,-.012],[.542,.1,.09,-.012],[.548,.078,.073,-.012]],36,ring);
 rod(body,skin,V(0,.49,-.014),V(0,.656,-.042),.075,.067,20);
 batch(body);
 const shirt=top.geometry.attributes.position,rest=shirt.clone();
 const face=head(torso,skin,alt);
 const pelvis=group(fly);oval(pelvis,mat(alt?0xd4c181:0xeeeef1,.9,0,{map:t.jeans}),0,-.013,0,.164,.112,.12);
 const limbs=[];
 for(const s of [-1,1]){
   const thigh=fabric(fly,pants,[[0,.084,.092,.73],[.1,.105,.108,.75],[.21,.113,.111],[.32,.12,.119],[.48,.112,.117],[.62,.111,.117],[.72,.123,.119],[.78,.11,.103,.58],[.87,.114,.106],[.96,.104,.102],[1.08,.082,.085]],.9,s);
   const calf=fabric(fly,pants,[[-.07,.08,.08],[.03,.094,.1],[.18,.09,.092],[.27,.1,.1],[.39,.101,.1],[.57,.087,.09],[.69,.087,.088],[.78,.093,.092],[.84,.077,.081,.63],[.9,.09,.092],[.96,.09,.08],[1.012,.068,.075,.6]],1.15,s);
   const knee=group(fly);oval(knee,rubber,0,0,0,.11,.119,.105);oval(knee,shell,0,0,.073,.092,.105,.065);
   oval(knee,0x494a4d,0,0,.105,.069,.081,.036);batch(knee);
   const foot=shoe(fly);
   const arm=fabric(fly,sleeves,[[-.13,.027,.02],[-.06,.08,.078],[.09,.098,.097],[.3,.101,.094],[.59,.094,.095],[.76,.103,.099],[.79,.103,.101,.71],[.8,.07,.07,.56]],.57,s);
   rod(arm,skin,V(0,-.71,0),V(0,-1,0),.061,.052);
   const elbow=group(fly);oval(elbow,rubber,0,0,0,.076,.084,.072);
   oval(elbow,shell,s*.036,0,.03,.055,.073,.061);batch(elbow);
   const fore=group(fly);
   loft(fore,skin,[[0,.056,.054],[-.25,.057,.058],[-.58,.043,.045],[-1,.032,.033]],20,ring,true);
   rod(fore,rubber,V(0,-.03,0),V(0,-.21,0),.068,.064);rod(fore,shell,V(0,-.78,0),V(0,-.97,0),.044,.042);batch(fore);
   const glove=hand(fly,skin);limbs.push({s,thigh,calf,knee,foot,arm,elbow,fore,glove});
 }
 paint(pose);
 return {root:pose,update(p){
   const a=p.air,u=a?clamp(a.t/a.span):0,f=a?sin(PI*u):0,wall=p.wall?Math.sign(p.wall.x):0;
   const trick=a?.trick||0,progress=a?ease((a.t-(a.trickStart||0))/(a.span-(a.trickStart||0))):0;
   const now=rotation[trick],prev=a?.linked?rotation[a.previous]:now;
   const next=a?.linked?ease((a.t-a.changeAt)/(a.span-a.changeAt)):progress;
   const motion=i=>(prev[i]*progress+(now[i]-prev[i])*next)*TAU;
   const shift=sin(progress*PI),flip=!!now[2],sg=a?.angle||1;
   const inverted=!!now[1],trophy=ease((p.roll-.36)/.72),cork=trick===10?.64*shift*sg:0;
   axis.rotation.set(motion(1),motion(0)*sg,cork,'ZXY');
   const lean=p.lean,bank=wall*.57,settle=sin(PI*p.landing/.31),fall=sin(PI*p.fall/.54);
   const tuck=clamp(.38+clamp((p.v-10)/13)*.46+f*.56+settle*.61+fall*.74+(p.ramp?.big?.22:0)+abs(lean)*.1-.31*trophy);
   const idle=sin(p.clock*4)*.009+sin(p.ride*1.94)*.002;
   const hy=.976-.303*tuck+idle, hx=-.105-.138*tuck+.103*lean-.17*wall;
   fly.rotation.order='ZXY';fly.rotation.z=bank+.34*p.slamSide*fall-lean*.071;
   fly.rotation.y=0;
   // Pacific 540 combines a full body rotation and an extra half turn of the symmetric deck.
   deckPivot.rotation.order='YXZ';
   deckPivot.rotation.y=p.rail&&p.grinds%2===0?PI/2:motion(3)*sg;
   deckPivot.rotation.z=motion(2)+bank*.57-lean*.058;
   deckPivot.rotation.x=(a?.from?.big?.27:.19)*sin(TAU*u)-.015*settle;
   const liftBoard=inverted?.14*shift:0;
   deckPivot.position.y=.106+liftBoard;
   pelvis.position.set(hx,hy,.02);pelvis.rotation.y=-1.05;
   torso.position.set(hx,hy,.014);torso.rotation.order='YXZ';
   torso.rotation.set(-.26-.623*tuck+.15*f,-.61+.28*lean-.26*shift*sg,-.22*lean+.09*sin(p.clock*2)-.08*wall,'YXZ');
   face.rotation.set(.24+.577*tuck,.47-.12*lean,.09*lean,'YXZ');
   // Anchor the hem to the pelvis. Blend back to the shoulder frame above the waist.
   const inv=torso.quaternion.clone().invert(),q=V(),w=V();
   for(let j=0;j<10;j++){
     const v=trunk[j][0],weight=1-ease((v-.018)/.313);
     for(let i=0;i<=56;i++){
       const k=j*57+i,a=TAU*(i/56-.5);
       q.fromBufferAttribute(rest,k);
       const wrinkle=1+.026*sin(a*7-v*10)+.018*cos(a*9+v*20+p.clock*3);
       w.set(.269*sin(a)*wrinkle+.013,v*.86+.011*cos(6*a+v*22),.221*cos(a)*wrinkle+.002);
       w.applyAxisAngle(V(0,1,0),-.91).applyQuaternion(inv);
       q.lerp(w,weight);shirt.setXYZ(k,q.x,q.y,q.z);
     }
   }
   shirt.needsUpdate=true;top.geometry.computeVertexNormals();
   for(const {s,thigh,calf,knee,foot,arm,elbow,fore,glove} of limbs){
     const front=s<0;
     const hip=V(hx+s*.056,hy,.021+s*.093);
     const footRot=front?-.88:-1.31;
     const shoeLift=liftBoard+(flip?.147:trick===3?.092:.016)*shift+.055*f*(front?1:.6);
     const boardYaw=p.rail&&p.grinds%2===0?PI/2:0;
     const ankle=V(-.028,.202+shoeLift+.025*(front?-1:1)*sin(u*TAU),s*(.246+f*.022));
     if(boardYaw)ankle.x+=s*.175,ankle.z*=.13;
     const mid=bend(hip,ankle,V(.9,0,front?-.84:.56),.427);
     segment(thigh,hip,mid);segment(calf,mid,ankle);knee.position.copy(mid);
     knee.quaternion.setFromUnitVectors(V(0,0,1),mid.clone().sub(hip.clone().lerp(ankle,.5)).normalize());
     foot.position.copy(ankle);foot.position.y-=.088;foot.rotation.set(deckPivot.rotation.x*.42,footRot+boardYaw*.9,lean*-.04);
     const shoulder=V(s*.191,.431,-.006).applyQuaternion(torso.quaternion).add(torso.position);
     const spread=clamp(.073+f*.837+(p.rail?.62:0)+abs(lean)*.48+abs(wall)*.63+.2*fall);
     const sway=sin(p.clock*2.9+s)*.058;
     const grab=front?(inverted&&!flip?shift*.92:trick===4?f*.56:0):0;
     const wrist=V(s*(.224+spread*.295)+.03*lean,-.488+spread*.409+s*lean*.145+s*.081+sway,front?-.24:.085+spread*.08);
     wrist.applyAxisAngle(V(0,1,0),-.4).clampLength(.33,.615).add(shoulder);
     if(grab)wrist.lerp(V(-.105,.195+liftBoard,-.19),grab);
     if(inverted&&!front)wrist.lerp(V(.215,.47,.154),.87*shift);
     if(trophy){
       const armUp=front?V(-.19,.535+.067*sin(6*p.roll),-.14):V(.42,.12+.17*sin(5*p.roll),.04);
       wrist.lerp(armUp.add(shoulder),trophy);
     }
     const midArm=bend(shoulder,wrist,V(.69*s,.36,1),.333);
     segment(arm,shoulder,midArm);segment(fore,midArm,wrist);elbow.position.copy(midArm);
     glove.position.copy(wrist);glove.quaternion.copy(fore.quaternion);glove.rotateY(s*1.28);
   }
 }};
}
