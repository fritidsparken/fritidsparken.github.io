'use strict';
const scenery=[],flocks=[],critters=[],spinners=[];
function skyIsle(x,y,z,r,kind=0){
 let p=group(scene,x,y,z),b=new Batch(),d=r*rnd(1.05,2.52);
 bluff(b,0,0,0,r,d,true);
 for(let i=0;i<7;i++){
  let a=i*2.39,w=r*rnd(.2,.52),dx=cos(a)*r*.79,dz=sin(a)*r*.52;
  b.egg(dx,w*.17,dz,w,w*rnd(.31,.67),w*.74,pick([0x45b335,0x197c51,0x6daa2f]),8,0,.18);
  if(i%2===0)palm(b,dx,.1,dz,r*rnd(.47,.91),a,false)
 }
 if(kind===1||kind===4){
  solar(b,0,r*.59,0,r*.65,false);
  for(let i of [-1,1])spire(b,i*r*.628,.08,.28*r,.106*r,r*(i<0?1.13:.77))
 }
 if(kind===2)for(let i=0;i<6;i++)spire(b,rnd(-.6,.6)*r,0,rnd(-.4,.4)*r,r*rnd(.097,.181),r*rnd(.63,2.17));
 if(kind===3)gemstones(b,0,.0,0,r*1.1,0x36dafc);
 if(kind!==3){
  let h=max(d*1.489,y+21);
  cascade(p,0,.02,r*.996,r*.52,h,0,r>6);
  if(r>5)cascade(p,-r*.417,0,.899*r,r*.135,h*.89,-.39,false);
  pool(p,0,.025,r*.49,r*.32,r*.535)
 }
 if(kind===4)b.hoop(0,-r*.6,0,r*1.18,r*.045,brass,2,'xz');
 b.build(p,0,0,0,false);scenery.push(p);return p
}
function peaks(x,z,r,h){
 let p=group(scene,x,-22,z),b=new Batch();
 for(let i=0;i<7;i++){
  let w=r*rnd(.38,1.1),f=h*rnd(.52,1.13),delta=rnd(-.24,.24)*w;
  b.lathe(rnd(-1.5,1.5)*r,0,rnd(-.7,.7)*r,[[0,w,.57],[f*.31,w*.84,.63],[f*.83,w*.49,.82,w*.41,delta],[f*.953,w*.32,1,w*.26,delta],[f,w*.176,1.26,w*.126,delta]],pick([0x317a91,0x398290,0x47918b]),10,0,.22)
 }
 b.build(p,0,0,0,false);scenery.push(p)
}
function vistas(){
 skyIsle(-12.2,1.4,-23,5.3,4);skyIsle(14,6,-29,7.21,2);skyIsle(6.7,9.5,-39,2.27,0);
 skyIsle(24,1.1,-13,4.55,0);skyIsle(-22,-1.7,-9,4.45,3);
 skyIsle(11,2,24,7,1);skyIsle(-16,4,36,9,2);
 for(let i=0;i<22;i++){let a=TAU*i/22;peaks(151*cos(a),149*sin(a),rnd(14,24),rnd(22,51))}
}
function updateHorizon(eye){
 for(let p of scenery){let d=abs(p.position.z-eye.z);p.visible=d<251}
}

// Island landmarks and scenery
const touches=[],rims=[];
function barrier(p,x,z,r,h){solids.push({x:p.bx+x,y:p.by,z:p.z+z,r,h})}
function arch(b,z,w,h,col=ivory){
 for(let s of [-1,1]){
  b.block(s*w,h*.5,z,1.08,h,1.23,col,2,0,.138);
  for(let y of [.12,.51,h-.38,h-.09])b.block(s*w,y,z,1.3,.226,1.446,y<.5||y>h-.1?lagoon:brass);
  b.block(s*w,h*.5,z+.631,.23,h*.65,.084,lagoon);
  b.block(s*w,h*.5,z+.684,.081,h*.58,.038,skyLED,3)
 }
 b.hoop(0,h,z,w,.506,col,2,'xy',0,PI,32,1.23);
 b.hoop(0,h,z,w-.47,.058,skyLED,3,'xy',0,PI,32);
 for(let i=1;i<6;i++)b.hoop(0,h,z,w,.546,i===3?lagoon:brass,2,'xy',PI*i/6-.077,PI*i/6+.077,4,1.31)
}
function temple(p,b){
 const o=p.node,r=p.r;
 for(let s of [-1,1]){
  for(let i=0;i<4;i++){
   let x=s*(4.95+.97*sin(i)),z=(i-1.6)*3.36;
   spire(b,x,0,z,1.02,6.42+(3-i)*1.32);barrier(p,x,z,1,7)
  }
  for(let i=0;i<3;i++){let x=s*(9.6+i*2.7),z=-4.5-i*3.1;spire(b,x,-9,z,1.74,24-i*2.86)}
  cascade(o,s*5.77,6,-6.8,3.54,34,0);
 }
 b.hoop(0,.026,0,r*.78,.12,brass,2,'xz');b.hoop(0,.039,0,r*.41,.09,jade,3,'xz');
 for(let i=0;i<12;i++){
  let a=i*PI/6;b.block(sin(a)*6.01,.028,cos(a)*6.01,.156,.06,3.49,brass,2,a)
 }
 solar(b,0,4.2,-6.7,5.62);solar(b,0,5.69,-10,8.4);
 b.pillar(0,0,-1.76,1.81,.32,lagoon,32);b.pillar(0,.304,-1.76,1.61,.12,brass,32);
 let sphere=new Batch();sphere.egg(0,0,0,1.04,1.18,1.04,0x3cfff5,16,7,0);
 for(let i=0;i<3;i++)sphere.hoop(0,0,0,1.68+.37*i,.076,i===1?skyLED:brass,i===1?3:2,i===1?'xz':'xy');
 let s=sphere.build(o,0,3,-1.76);spinners.push({s,core:true});glow(o,0,3,-1.76,8,0x2dffff);
}
function details(p){
 let {node:o,zone:k,r,i,has}=p,b=new Batch(),n=p.decor=group(o);
 const isRock=k===2,ruin=k>=3,first=i===0;
 if(first){tropic(o,r,true);for(let s of [-1,1])barrier(p,s*r*.676,-.46*r,.27,4);return}
 if(p.machine){
   runway(b,0,0,0,r,has('bounce'));
   if(has('bounce')){
    for(let i=0;i<3;i++)for(let d of [-1,1])b.block(d*.41,.043,.93-i*.78,.98,.088,.208,0xeb4c1b,2,-d*.61);
    b.hoop(0,.046,0,1.32,.08,0xff6823,2,'xz')
   }
 }else{
   let top=isRock?0x645697:ruin?0xeed4a5:has('sand')||has('pond')?0xffdc91:0x71bf3b;
   bluff(b,0,0,0,r,r*rnd(.86,1.63),false,top);
   if(ruin){
    b.hoop(0,-.52,0,r*1.012,.12,brass,2,'xz');b.hoop(0,-.74,0,r,.067,skyLED,3,'xz');
    b.hoop(0,.016,0,r*.811,.057,0x975e32,2,'xz');
    for(let j=0;j<12;j++){
     let a=j*PI/6;b.block(sin(a)*r*.885,.013,cos(a)*r*.885,.23,.033,.6,j%3?brass:lagoon,2,a)
    }
   }
   if(has('final'))temple(p,b);
   if(!p.side&&!has('final')){
    if(!isRock&&(!ruin||i%3===0))plant(n,r,false);
    if(isRock){
     b.hoop(0,.026,0,r*.91,.035,0x437fe8,3,'xz');
     for(let v=0;v<12;v++){
       let a=v*2.399,dx=r*.88*cos(a),dz=r*.88*sin(a);
       if(abs(dx)>r*.53)gemstones(b,dx,.05,dz,.37+.29*cos(a*7)**2,v%2?0x25a7ef:0xaf65fc)
     }
    }
    for(let d of [-1,1]){
     let x=d*r*(i===1?.59:.748),z=-.26*r;
     if(isRock){
      gemstones(b,x,0,z,rnd(1.63,3.7),d<0?0x1afbed:0xdd50fc);
      glow(n,x,1,z,4.72,d<0?0x09ecff:0xf333ff);barrier(p,x,z,.49,2.1)
     }else if(ruin){
      if(!p.bridge&&(i%2===0||d<0)){
       spire(b,x,0,z,r*.115,r*rnd(.57,1.12));barrier(p,x,z,r*.11,3.1)
      }else if(!has('pair'))gemstones(b,x,0,z,1.54,jade)
     }else if(r>4&&(!p.bridge||d<0)&&!has('pair')){
      palm(b,x,0,z,rnd(3.21,5.64),d<0?3.5:-.72,i%2===0||r>5);barrier(p,x,z,.232,3.8)
     }else if(!p.bridge&&r>3.5)gemstones(b,x,0,z,1.44,0x28cde9);
     if(!has('pair'))for(let j=0;j<5;j++){
      let k=rnd(.16,.613);b.egg(x+rnd(-.3,.3),k*.2,z+rnd(-.91,.73),k,k*.78,k*.85,isRock?0x45377b:ruin?0xb59683:0x8c7c63,7,0,.21)
     }
    }
   }
   if(has('gate')||k===4&&has('bridge')||has('friend')&&k===3){
    arch(b,-r*.625,2.46,3.98);
    for(let d of [-1,1])barrier(p,d*2.46,-r*.625,.53,5)
   }
   if(p.side){
    b.hoop(0,.017,0,r*.799,.086,brass,2,'xz');
    for(let s of [-1,1])gemstones(b,s*1.64,.02,-1.7,rnd(.93,1.86),k===2?0xa462ff:0x15dfcf);
   }
   if(has('pond')||has('pool')){
    const w=ponds.find(v=>v.p===p);pool(o,0,0,0,w.w,w.d);
    if(has('pond'))for(let d of [-1,1])cascade(o,d*r*.9,.078,0,2.38,18,d*PI/2,false)
   }
 }
 b.build(o);
 if(p.i>0&&!p.side&&!p.has('final')&&!p.machine){
  let a=new Batch(),dir=road[p.i+1],angle=atan2(dir.x-p.x,p.z-dir.z);
  for(let s of [-1,1])a.block(.245*s,.011,0,.68,.022,.15,k===2?skyLED:lagoon,k===2?3:2,-.67*s);
  let o2=a.build(o,sin(angle)*(r-.58),.02,-cos(angle)*(r-.58),false);o2.rotation.y=-angle
 }
}
function makeBridges(){
 for(let e of bridges){
  const b=new Batch(),l=e.len,g=e.node=group(scene,e.x,e.y,e.z+l/2);
  for(let i=0;i<12;i++){
   let z=-(i+.5)*l/12;
   b.block(0,-.21,z,3.22,.43,l/12-.014,ink);b.block(0,-.071,z,2.93,.155,l/12-.053,i%2?ivory:0xffe6bc);
   for(let s of [-1,1]){
    b.block(s*1.2,.018,z,.091,.045,l/12,jade,3);
    b.block(s*1.56,.024,z,.23,.128,l/12-.04,brass);
    if(i>0&&i<11&&i%2)b.pillar(s*1.54,0,z,.091,.68,lagoon,8)
   }
  }
  for(let d of [-1,1])b.rod(V(1.55*d,.64,-.91*l),V(1.55*d,.64,-.12*l),.033,skyLED,3);
  b.build(g)
 }
}
function critter(b,c,foe=false){
 b.egg(0,.63,0,.518,.449,.427,c,14,2,0);
 b.egg(0,.596,.215,.44,.308,.28,ink,12,2,0);
 for(let d of [-1,1]){
  b.egg(d*.169,.622,.466,.059,.096,.037,foe?0xff6123:skyLED,8,3,0);
  b.egg(d*.215,.107,.04,.16,.12,.199,foe?ink:brass,8,2,0);
  if(foe){
    b.block(d*.537,.51,0,.18,.44,.42,copper);
    b.rod(V(.07*d,.705,.465),V(.29*d,.84,.417),.044,copper)
  }else{
    leaf(b,0,.991,0,d<0?PI:0,.53,.13,.166,0x91e048,.2,6);
    b.egg(d*.48,.496,0,.177,.103,.119,ivory)
  }
 }
 if(foe)b.hoop(0,.777,0,.46,.066,brass,2,'xz')
}
function entities(){
 let crystal=new Batch();
 crystal.lathe(0,0,0,[[-.36,.018,.98],[-.008,.238],[.111,.204,1.16],[.317,.014,1.37]],0xffb512,6,7,0,.46);
 crystal.hoop(0,0,0,.318,.022,0xffef71,3,'xy',0,TAU,18);
 const token=crystal.surface();
 for(let e of loot){
  e.node=mesh(token,landMat,e.p.node);e.node.position.set(e.x,1,e.z)
 }
 for(let e of [...pads,...switches,...buds,...boxes,...foes]){
  let node=e.node=group(e.p.node,e.x,0,e.z),b=new Batch();
  if(pads.includes(e)){
   b.pillar(0,0,0,1.44,.14,lagoon,22);b.hoop(0,.148,0,1.2,.07,brass,2,'xz');
   e.disk=new Batch();e.disk.pillar(0,.15,0,1.05,.08,0xff782e,22,3);e.disk=e.disk.build(node)
  }else if(switches.includes(e)){
   if(e.type==='final')continue;
   for(let d of [-1,1]){
    b.pillar(d*1.54,0,0,.27,1.02,lagoon);b.pillar(d*1.54,.881,0,.29,.15,brass);
    b.egg(d*1.54,1.16,0,.19,.23,.19,skyLED,8,3,0)
   }
   b.pillar(0,0,0,1,.113,copper,24);b.pillar(0,.105,0,.91,.063,lagoon,24);
   b.hoop(0,.174,0,.748,.042,skyLED,3,'xz');
   const c=new Batch();c.hoop(0,0,0,.417,.093,brass);c.egg(0,0,0,.17,.264,.14,0xffea53,8,3,0);
   e.signal=c.build(node,0,1.36,0);glow(e.signal,0,0,0,2.4,0xffa524)
  }else if(boxes.includes(e)){
   b.block(0,.51,0,1.04,1.016,1.04,0xcf6727,2,0,.164);
   for(let s of [-1,1]){
    b.block(0,.52,s*.501,.8,.783,.08,0xffad45);
    b.block(s*.503,.53,0,.09,.75,.73,0xffae51);
    b.block(s*.356,.522,0,.094,1.072,1.095,brass)
   }
   b.hoop(0,.57,.566,.208,.06,ivory,2,'xy',0,TAU,12);
   Object.assign(e,{r:.48,h:1});solids.push({...pointOf(e),r:.48,h:1,get gone(){return e.on}})
  }else{critter(b,foes.includes(e)?0xff5929:0xffc333,foes.includes(e));shadeBlob(node,0,0,0);if(buds.includes(e))glow(node,0,.68,0,2.6,0xffd825,.33)}
  e.body=b.build(node)
 }
 for(let i of [1,...zones.slice(1)]){
  let b=new Batch();critter(b,0xffaf3c);let o=b.build(road[i].node,1.51,0,-.37);shadeBlob(road[i].node,1.51,0,-.37);critters.push(o)
 }
}
function caverns(){
 const base=group(scene,0,0,0),x=0;
 for(let z=startCave.z+4;z>lastCave.z-4;z-=11){
  let g=group(base,0,0,z),b=new Batch();
  for(let d of [-1,1]){
   let margin=abs(z-road[36].z)<18?7:0,w=rnd(5.5,8.3),x=d*(rnd(22,24)+margin);
   b.lathe(x,0,0,[[-12,w*1.6,.59,12],[2,w*1.23,.81,11],[11,w,.8,11],[19,w*1.14,.91,12],[27,w*1.7,.67,12]],0x473a73,10,0,.16);
   for(let i=0;i<4;i++)gemstones(b,d*(rnd(16.55,20)+margin),rnd(-3,6),rnd(-6,6),rnd(4.5,13),pick([0x16e9ee,0x9341f5,0xec32f4]));
   b.egg(d*9,26,0,13,rnd(4,7),12,0x332448,10,0,.16);
   for(let j=0;j<8;j++){
    let r=rnd(.65,2.3);b.lathe(d*rnd(.97,16.3),21,rnd(-5,5),[[-rnd(1.2,5.27),.02,.8],[0,r],[2,1.3*r]],0x49446e,7,0,.21)
   }
  }
  b.build(g);scenery.push(g);
  if(rnd()<.48)cascade(g,-14,18,0,3,20,1.17);
 }
 let o=pool(base,0,-1,(startCave.z+lastCave.z)/2,42,110);o.renderOrder=1;
}
function horizon(){
 vistas();
 for(let z=-49;z>=end.z-73;z-=rnd(15,24)){
  let q=road.reduce((a,b)=>abs(a.z-z)<abs(b.z-z)?a:b),k=q.zone;
  if(k===2&&q.i>28&&q.i<42)continue;
  for(let s of [-1,1]){
   let r=rnd(3,10),y=q.y+rnd(-5,12),x=s*(rnd(19,38)+r),v=skyIsle(x,y,z+rnd(-5,5),r,k===1?0:pick(k===3?[1,2,4,4]:[0,0,1,2,3,4]));
   v.rotation.y=-s*.69;
   if(k===1){
    let b=new Batch();b.lathe(0,-54,0,[[0,r*1.51],[30,r*1.32],[49,r*.848],[53.4,r*.96]],0x536465,11,0,.12);b.build(v,0,0,0,false);
    cascade(v,r*.39,0,r*.91,r*.22,48,.25,true)
   }
  }
 }
 for(let s of [-1,1])for(let i=0;i<21;i++){
  let z=-35-49*i;peaks(s*rnd(77,131),z,rnd(16,26),rnd(37,71)-z*.035)
 }
 for(let j=-3;j<=3;j++)peaks(j*38,end.z-114,rnd(17,30),rnd(63,92));
 // High acropolis and winding maintenance tunnels.
 for(let i of [14,20,44,50,60,67]){
  let p=road[i],g=group(scene,p.x,p.y-2.9,p.z),b=new Batch();
  for(let j of [-3.6,-1.8,0,1.8,3.6]){
    b.hoop(0,3.9,j,6.4,.405,i>28?ivory:lagoon,2,'xy',-.51,PI+.51,40,1.69);
    b.hoop(0,3.9,j+.38,6.07,.062,j===0?0xffca36:skyLED,3,'xy',-.47,PI+.47,36)
  }
  b.build(g);scenery.push(g) 
 }
 for(let j=0;j<19;j++){
  const p=road[59+j%13],d=j%2?1:-1,b=new Batch(),g=group(scene,p.x+d*rnd(17,22),p.y,p.z+rnd(-6,6));
  spire(b,0,-30,0,rnd(1.7,3.65),rnd(34,54));b.build(g,0,0,0,false);scenery.push(g)
 }
 caverns()
}
function buildWorld(){
 for(let p of lands){p.node=group(scene,p.x,p.y,p.z);details(p)}
 makeBridges();entities();horizon()
}
function showWorld(t,s,q,menu=false,wide=false){
 const eye=camera.position,far=[45,74,102,128][q],near=[11,17,25,31][q];
 for(let p of lands){
  let d=abs(p.z-eye.z);
  p.node.visible=wide||d<far;
  if(p.node.visible){p.decor.visible=!wide&&d<near;p.node.position.set(p.x,p.y,p.z)}
 }
 for(let e of loot){
  let o=e.node;o.visible=!menu&&!e.on&&abs(e.p.z-eye.z)<32&&!wide&&gapTo(eye,pointOf(e))>1.86;
  if(o.visible){o.position.y=1+.101*sin(3.14*t+e.id);o.rotation.y=t*1.87+e.id*.49}
 }
 for(let e of [...foes,...boxes,...buds]){
  e.node.visible=!e.on&&abs(e.p.z-eye.z)<38&&!wide;if(!e.node.visible)continue;
  e.node.position.x=e.x;e.node.position.z=e.z;
  if(e.body&&!boxes.includes(e)){
    e.body.position.y=.12+.098*sin(4*t+e.id);e.body.rotation.z=.1*sin(t*4.2+e.id);e.body.rotation.y=atan2(s.x-e.p.x-e.x,s.z-e.p.z-e.z)
  }
 }
 for(let e of pads){e.disk.visible=!e.on}
 for(let e of switches)if(e.signal){e.signal.visible=!e.on;e.signal.position.y=1.48+.165*sin(3*t);e.signal.rotation.y=.71*sin(t*2)}
 for(let b of bridges){
  b.node.visible=b.prog>.004&&abs(b.z-eye.z)<far;b.node.scale.z=max(.01,ease(b.prog));
  b.node.position.y=b.y-(b===s.ground?.041:0)
 }
 for(let e of spinners){e.s.rotation.set(.31+t*.25,t*(s.won?1.6:.49),sin(t)*.5); e.s.position.y=3+.27*sin(t*2)}
 for(let o of critters){o.position.y=.14+.127*sin(4*t);o.rotation.z=cos(t*3)*.075}
 for(let p of scenery){
  let d=abs(p.position.z-eye.z);p.visible=wide||d<(abs(p.position.x)>71?190:far+21);
  if(!wide && p.visible && q<2 && p.position.y!==-22 && abs(p.position.x)>13 && gapTo(p.position,eye)>[44,75][q])p.visible=false;
 }
}
