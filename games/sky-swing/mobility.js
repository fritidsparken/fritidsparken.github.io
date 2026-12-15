// Shared vehicle profiles. Local forward is +X.
function transport(kind){
 const g=new Profile(),bus=kind===1,truck=kind===2;
 function box(x,y,z,w,h,d,c,k=0){
  const ring=(y,a,b)=>[[x+a,y,z+b],[x+a,y,z-b],[x-a,y,z-b],[x-a,y,z+b]];
  g.skin(ring(y,w/2,d/2),ring(y+h,w/2,d/2),c,k);
  g.skin(ring(y+h,w/2,d/2),ring(y+h,0,0),c,k)
 }
 if(bus||truck){
  box(0,.35,0,9,.83,2.4,0xffffff,1);
  box(truck?3.4:0,1.18,0,truck?2.16:8.94,1.25,2.39,0x263344,2);
  box(truck?3.4:0,2.43,0,truck?2.2:9,.29,2.41,0xe4ddca);
  if(truck)box(-1.25,1.16,0,6.42,2.05,2.5,0xd1cdc3);
  else for(let j=-4;j<=4;j++)box(j,1.18,0,.088,1.26,2.42,0x242634);
  for(let s of [-1,1]){
   box(4.5,.67,s*.89,.06,.22,.35,0xffef9c,3);box(-4.5,.67,s*.89,.06,.22,.35,0xf73711,3);
   for(let x of [-3,3]){
    const wheel=(r,z)=>Array.from({length:10},(_,i)=>[x+r*Math.cos(i*.628),.45+r*Math.sin(i*.628),s*z]);
    g.skin(wheel(.44,1),wheel(.44,1.24),0x212128);g.skin(wheel(.44,1.24),wheel(.22,1.25),0x171719);g.skin(wheel(.22,1.25),wheel(0,1.25),0x999999)
   }
  }
 }else if(kind===3){
  for(let s of [-1,1]){
   const ring=r=>Array.from({length:16},(_,i)=>[s*.59+r*Math.cos(i*.3927),.33+r*Math.sin(i*.3927),0]);
   g.skin(ring(.34),ring(.285),0x24212a);
   box(s*.4,.47,0,.065,.66,.08,0x89332c)
  }
  box(0,.57,0,1.14,.074,.08,0xb93424);box(.42,.91,0,.11,.08,.54,0x373738);
  g.loft(0,0,[[.75,.14,.15],[1.04,.15,.18],[1.41,.14,.21,.16],[1.47,0,0,.17]],0xffffff,1);
  g.loft(.22,0,[[1.42,.09,.08],[1.61,.12,.12],[1.72,0,0]],0xb77b5d);
  for(let s of [-1,1]){
   g.loft(.06,s*.11,[[.42,.08,.07],[.67,.08,.09,.11],[.87,.13,.09]],0x262537,s*6);
   g.loft(.22,s*.19,[[.89,.058,.06,.19],[1.37,.09,.08]],0x694234)
  }
 }else if(kind>=10&&kind<15){
  const id=kind-10,len=[13,5,6,20,7][id],w=len*.26;
  g.loft(0,0,[[-1,len*.71,w*.71],[.38,len,w],[.52+len*.072,len,w],[.52+len*.072,0,0]],0xffffff,1,10);
  let y=.52+len*.072;
  box(0,y-.06,0,len*1.52,.11,w*1.46,0xb9a893);
  if(id===2){
   box(0,y,0,.12,8,.12,0xe5dcd5);
   g.skin([[0,y+.61,0],[4,y+.61,0]],[[0,y+8,0],[.1,y+7.86,0]],0xffe6bc);
   g.skin([[-4.7,y+.61,0],[-.5,y+.61,0]],[[-.3,y+6,0],[-.2,y+6,0]],0xf8f8f2)
  }else{
   const x=id===3?-11:0,l=len*(id===3?.24:1);
   for(let n=0;n<(id===0||id===3?2:1);n++){
    box(x,y,0,l,1,w*1.24,0xf8f1df);box(x,y+1,0,l,.85,w*1.22,0x193043,2);
    box(x,y+1.85,0,l+.3,.2,w*1.32,0xfffff2);
    for(let k=-2;k<=2;k++)box(x+k*l/5,y+1,0,.18,.88,w*1.24,0xdad7ce);
    y+=2.05
   }
   box(x-1,y,0,.87,1.4,.84,0xcb4d22);
   if(id===3)for(let k=-1;k<=2;k++)for(let j of [-1,1])box(k*5,2,j*2.1,4.7,2.6,3.8,[0x7d3527,0x49555d,0xc37824,0x4c6a69][k+1])
  }
 }else if(kind===15){
  for(let s of [-1,1])g.skin([[-1,.09,s],[-1,.09,s*1.4]],[[-21,.1,s*5.2],[-21,.1,s*6.4]],0xb2d4d7)
 }else if(kind===16||kind===17){
  const jet=kind===17;
  g.loft(0,0,[[-1,0,0],[-.45,3,1],[.55,3,1],[1,.9,.51],[1,0,0]],0xefe9de);
  g.loft(1.48,0,[[0,1.77,1.04],[.7,1.26,.9],[.9,0,0]],0x263c51,2);
  box(-4,0,0,5,.44,.49,0x9a4632);box(-6,.22,0,.78,1.1,.22,0xf27741);
  if(jet){box(-.38,.1,0,1.4,.15,12,0xece9df);box(-5,.41,0,1,.15,4,0xdedbc3)}
  else{box(0,1,0,.2,.6,.2,0x323234);for(let z of [-1,1])box(0,-1,z,4,.13,.14,0x393834)}
 }else if(kind===18)box(0,0,0,12,.072,.26,0x38373b);
 else if(kind===19)box(0,0,1,.06,.89,2,0xffffff,1);
 else g.loft(0,0,[[0,0,0],[.45,.49,.5],[1,0,0]],0xccd9e3);
 return g.mesh()
}
function seaAndAir(instances,place){
 const fleet=Array.from({length:11},(_,n)=>instances(transport(10+n),[14,26,21,10,12,64,3,3,6,80,900][n]));
 const white=rgb(0xfffcf4),paint=[0x23547a,0xedece2,0x87331b,0x39464d,0xde8e29].map(rgb);
 return p=>{
  for(let m of fleet)m.count=0;
  if(p.x<0)for(let z of [84,168,336,504,-504])for(let i of [-1,1]){
   const y=-2+.09*Math.sin(time*1.6+z+i);
   place(fleet[1],-1051,y,z+13*i,Math.PI,1,1,1,paint[Math.abs(z)%5]);
   place(fleet[2],-1032,y,z+12*i,0,1.1,1.08,1.1,white)
  }
  for(let i=0;i<40;i++){
   const k=i%5,s=i<20?-1:1,dir=k%2?1:-1,x=s*(811+37*k);
   const z=dir*((time*[7,11,4,5,6][k]+Math.floor(i%20/5)*550+k*146+752)%2200-1100);
   if((p.x-x)**2+(p.z-z)**2>1550**2)continue;
   const y=-2+.08*Math.sin(time*1.55+i),a=-dir*Math.PI/2;
   place(fleet[k],x,y,z,a,1,1,1,paint[(i+Math.floor(i/5))%5],Math.sin(time+i)*.023);
   place(fleet[5],x,-2,z-dir*[11,4,5,18,6][k],a,1.15+.13*Math.cos(i+time*3),1,1,white)
  }
  for(let k=-1;k<=1;k++){
   let t=time*.087+k,x=k*1290+390*Math.sin(t),z=480*Math.cos(t),y=225+k*33+12*Math.sin(t);
   place(fleet[6],x,y,z,t,1,1,1,white);
   for(let j of [0,1])place(fleet[8],x,y+1.58,z,time*31+j*1.57,1,1,1,white);
   place(fleet[7],(time*66+k*2110+6300)%6300-3150,930+k*65,k*904,0,3.6,3.6,3.6,white)
  }
  for(let [x,y,z] of flags)if(Math.abs(p.x-x)+Math.abs(p.z-z)<260)place(fleet[9],x,y,z,Math.sin(time*4+x)*.38,1,1,1,paint[4]);
  for(let [x,y,z] of sprays)if(Math.abs(p.x-x)+Math.abs(p.z-z)<250)for(let i=0;i<160;i++){
   let t=(time*.85+i*.1227)%1;
   place(fleet[10],x+t*6*Math.sin(i),y+t*(1-t)*13,z+t*6*Math.cos(i),0,.19,.28,.18,white)
  }
  for(let [x,y,z] of vents)if(Math.abs(p.x-x)+Math.abs(p.z-z)<200)for(let n=0;n<9;n++){
   const t=(time*.52+n/9)%1;
   place(fleet[10],x+2*t*t,y+t*3,z+Math.sin(10*t)*.2,0,.43*(1-t),.62,.31,white)
  }
  return fleet
 }
}
