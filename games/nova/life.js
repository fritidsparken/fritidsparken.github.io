'use strict';
function soundStudio(){
 let ctx,music,fx,out,surf,breeze,delay,buff,next=0,tick=0,chirp=0;
 const themes=[[62,69,74,78],[59,66,74,78],[55,62,69,71],[57,64,69,73],[62,69,76,78],[54,61,69,73],[55,62,71,74],[57,64,68,76]];
 const motif=[0,2,1,3,2,0,1,2,3,2,1,0,2,1,3,1];
 function gain(dest,val){let b=ctx.createGain();b.gain.value=val;b.connect(dest);return b}
 function fade(node,val,t=.16){node.gain.setTargetAtTime(val,ctx.currentTime,t)}
 function levels(){
   if(!ctx)return;
   fade(out,cfg.mute?0:.65);fade(music,cfg.music*.0045);fade(fx,cfg.sfx*.0064)
 }
 function noise(node,cut,loop=false){
   let src=ctx.createBufferSource(),f=ctx.createBiquadFilter();src.buffer=buff;src.loop=loop;f.type='lowpass';f.frequency.value=cut;src.connect(f);f.connect(node);src.start();return src
 }
 function init(){
  if(!ctx){
   let AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
   ctx=new AC();let comp=ctx.createDynamicsCompressor();comp.connect(ctx.destination);
   out=gain(comp,.001);music=gain(out,0);fx=gain(out,0);
   buff=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate);
   let a=buff.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1;
   let d=ctx.createDelay(1);d.delayTime.value=.321;delay=gain(d,.22);d.connect(delay);d.connect(music);
   surf=gain(fx,.05);noise(surf,980,true);breeze=gain(fx,.095);noise(breeze,265,true);
   levels()
  }
  ctx.resume().catch(()=>{})
 }
 function tone(f,l,v=.3,type='sine',at=0,end=f,bus=fx,attack=.011,pan=0){
  if(!ctx||ctx.state!=='running')return;
  let o=ctx.createOscillator(),t=ctx.currentTime+at;
  let env=gain(bus,0);
  if(pan&&ctx.createStereoPanner){
   let p=ctx.createStereoPanner();p.pan.value=clamp(pan,-1,1);env.disconnect();env.connect(p);p.connect(bus)
  }
  if(bus===music)env.connect(delay);
  o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(end,t+l);
  o.connect(env);env.gain.setValueAtTime(.0001,t);env.gain.linearRampToValueAtTime(v,t+attack);env.gain.exponentialRampToValueAtTime(.0001,t+l);
  o.start(t);o.stop(t+l+.01)
 }
 function puff(l,f,v){let a=gain(fx,v);noise(a,f).stop(ctx.currentTime+l);a.gain.exponentialRampToValueAtTime(.0001,ctx.currentTime+l)}
 function notes(freq,vol=.26,pace=.095,pan=0){freq.forEach((f,i)=>{tone(f,.45,vol,'sine',i*pace,f,fx,.009,pan);tone(f*2,.23,vol*.18,'triangle',i*pace,f*2,fx,.004,pan)})}
 function play(k,e){
  if(!ctx||cfg.mute||ctx.state!=='running')return;
  const pan=e?.p?((e.p.x+e.x)-player.x)/6:0;
  switch(k){
    case 'jump':tone(305,.235,.24,'sine',0,812);puff(.109,1180,.17);break;
    case 'double':case 'bounce':tone(427,.32,.25,'triangle',0,1232);tone(641,.29,.12,'sine',.04,1660);break;
    case 'grab':case 'land':puff(.177,680,.4);tone(142,.169,.16,'sine',0,62);break;
    case 'step':{
     let metal=player.ground?.machine||player.ground?.q||player.ground?.zone>=3;
     puff(.108,player.wet?4500:metal?1205:player.ground?.has?.('sand')?3240:1641,.117);
     tone(metal?310:134,.076,.067,'sine',0,metal?184:76);break}
    case 'splash':puff(.58,3720,.31);tone(292,.18,.124,'sine',0,704);break;
    case 'spin':puff(.32,2100,.34);tone(340,.283,.13,'triangle',0,71);break;
    case 'coin':notes([784,1175],.207,.062,pan);break;
    case 'foe':case 'box':puff(.295,2366,.33);notes([294,440,588],.21,.062,pan);break;
    case 'bud':case 'pad':notes([587,741,880,1175],.26,.097,pan);break;
    case 'locked':tone(256,.238,.137,'triangle',0,190);break;
    case 'open':puff(.97,810,.35);notes([294,370,440,587,880]);break;
    case 'fall':case 'ouch':tone(352,.42,.177,'triangle',0,92);break;
    case 'save':if(e?.has('friend'))notes([440,587,740],.146);break;
    case 'win':notes([294,370,440,587,554,587,740,880,1175],.33,.16);break;
    case 'reset':notes([587,880],.14);break;
    default:notes([660,880],.131,.047)
  }
 }
 function update(zone,t){
   if(!ctx||ctx.state!=='running'||cfg.mute)return;
   let now=ctx.currentTime,cav=zone===2,water=zone===1||player.wet;
   fade(surf,(water?.155:cav?.016:.046)*(.94+.26*sin(t*1.35)),.45);
   fade(breeze,cav?.064:.093+.026*sin(t*.71),.58);
   if(now>chirp&&!cav){
    chirp=now+5+Math.random()*8;
    for(let i=0;i<3;i++)tone(2040+i*108,.104,.047,'sine',i*.123,3100-i*127,fx,.025,sin(t))
   }
   if(next<now)next=now+.04;
   while(next<now+.18){
    let bar=Math.floor(tick/8)%8,sub=tick%8,chord=themes[bar],step=cav?.36:zone===4?.227:.257;
    let hz=n=>440*2**((n-69+(cav?-5:zone===3?2:0))/12),offset=next-now;
    if(!sub){
     chord.forEach((n,j)=>tone(hz(n-12),step*12,.09,'sine',offset,hz(n-12)+.36,music,.22));
    }
    if(sub===0||sub===4||(!cav&&sub===6))tone(hz(chord[sub===4?1:0]-24),step*3,.296,'triangle',offset,hz(chord[sub===4?1:0]-24),music,.025);
    if((!cav||sub%2===0)&&sub!==7){
     let f=hz(chord[motif[(tick+Math.floor(tick/16)*3)%16]]+(tick%32===22?12:0));
     tone(f,step*2.7,.177,'sine',offset,f,music,.009,sin(tick)*.33);
     tone(f*2.003,step*1.37,.057,'triangle',offset,f*2,music,.005);
     if(!cav&&sub%4===0)tone(108,.135,.186,'sine',offset,46,music)
    }
    tick++;next+=step
   }
 }
 return {init,levels,play,update,stop:()=>ctx?.suspend().catch(()=>{}),close:()=>ctx?.close(),state:()=>ctx?.state}
}
const musicBox=soundStudio();
// Recycled confetti, grit, energy sparks and droplets.
const sparks=[],rings=[],birds=[],flies=[],ships=[];
let bank,spinHalo,dust,footmark,glimmer;
function effects(){
 let b=new Batch();b.egg(0,0,0,.063,.112,.049,ivory,5,3,0);
 bank=new T.InstancedMesh(b.surface(),landMat,192);bank.frustumCulled=false;scene.add(bank);
 for(let i=0;i<192;i++)sparks.push({life:0});
 for(let i=0;i<9;i++){
  let o=mesh(plane,new T.MeshBasicMaterial({map:circle,transparent:true,color:0xbbfffb,depthWrite:false,opacity:.65}));o.visible=false;rings.push(o)
 }
 b=new Batch();
 for(let d of [0,PI])b.hoop(0,0,0,1.58,.075,d?0xffcd38:skyLED,3,'xz',.05+d,2.52+d,22);
 spinHalo=b.build(scene,0,0,0,false);footmark=shadeBlob(scene,0,0,0,1.67);
 const pos=[];for(let i=0;i<570;i++)pos.push(rnd(-13,13),rnd(-3,10),rnd(-15,15));
 glimmer=new T.Points(geo({position:[pos,3]}),shader(`uniform float time,cave;varying float a;
 void main(){vec3 p=position;p.y+=.36*sin(time+position.x);p.x+=.51*sin(time*.8+p.z);vec4 w=modelViewMatrix*vec4(p,1.);
 a=(.43+.4*sin(time*1.69+p.y*5.))*smoothstep(1.,3.,-w.z);
 gl_PointSize=clamp((39.+cave*36.)/max(1.,-w.z),1.,12.);gl_Position=projectionMatrix*w;}`,
 `uniform float cave;varying float a;void main(){float v=length(gl_PointCoord-.5);gl_FragColor=vec4(mix(vec3(1.,.92,.31),vec3(.39,.855,1.),cave),(1.-smoothstep(.0,.48,v))*a);}`,
 {transparent:true,blending:T.AdditiveBlending,depthWrite:false}));scene.add(glimmer);
 for(let i=0;i<8;i++){
   let f=group(),b=new Batch(),butter=i>3;
   leaf(b,0,0,0,0,butter?.174:.76,butter?.06:.11,butter?.118:.133,butter?pick([0xff522d,0xffad00,0x04fbff]):0xffffff,.083,5,.05);
   const v=b.surface();for(let d of [-1,1]){let w=mesh(v,landMat,f);w.scale.x=d}
   ;(butter?flies:birds).push(f)
 }
 for(let i=0;i<2;i++){
  let b=new Batch();b.egg(0,0,0,2.97,.851,1.17,ivory,13,2,0);b.egg(.55,.35,0,1.74,.81,.92,lagoon,13,2,0);
  for(let d of [-1,1]){b.egg(-.53,0,d*1.37,1.96,.43,.63,copper,11,2,0);b.egg(-2.16,0,d*1.37,.43,.276,.496,skyLED,9,3,0)}
  ships.push(b.build(scene,0,0,0,false))
 }
}
let tail=0,ringPtr=0;
function burst(p,n,col,speed=1,dy=.53){
 for(let i=0;i<n;i++){
  let s=sparks[tail++%sparks.length],a=rnd(0,TAU),v=rnd(.8,2.78)*speed;
  Object.assign(s,{x:p.x,y:p.y+dy,z:p.z,vx:cos(a)*v,vy:rnd(1,5)*speed,vz:sin(a)*v,life:rnd(.39,.72)*speed,tint:pick(col),size:rnd(.52,1.33)*speed,bottom:p.y})
 }
}
function ripple(p){let o=rings[ringPtr++%rings.length];o.visible=true;o.position.set(p.x,p.y+.098,p.z);o.userData.time=.57}
const tr=new T.Object3D();
function fxFrame(t,dt,s,quality,menu){
 let j=0;
 for(let a of sparks)if(a.life>0){
  a.life-=dt;a.vy-=dt*12;a.x+=dt*a.vx;a.y+=dt*a.vy;a.z+=dt*a.vz;
  if(a.y<a.bottom){a.y=a.bottom;a.vy=abs(a.vy)*.39}
  tr.position.set(a.x,a.y,a.z);tr.rotation.set(t*9+j,t*4+j,t*7);tr.scale.setScalar(a.size*clamp(a.life*6));tr.updateMatrix();
  bank.setMatrixAt(j,tr.matrix);bank.setColorAt(j++,shade(a.tint))
 }
 bank.count=j;bank.instanceMatrix.needsUpdate=true;if(bank.instanceColor)bank.instanceColor.needsUpdate=true;
 for(let o of rings)if(o.visible){o.userData.time-=dt;o.visible=o.userData.time>0;o.material.opacity=clamp(o.userData.time*1.4);o.scale.setScalar(2.84-o.userData.time*4.3)}
 spinHalo.visible=s.spin>0&&!menu;spinHalo.position.set(s.x,s.y+.77,s.z);spinHalo.rotation.set(.19,t*17,.22);
 let p=support(s,s.y+.29);footmark.visible=!!p;
 if(p){let d=clamp((s.y-p.y)*.19);footmark.position.set(s.x,p.y+(nearPond(s)?.091:.027),s.z);footmark.material.opacity=.95-d*.51;footmark.scale.set(1.63-d,.9,1.33-d*.62)}
 glimmer.visible=!cfg.reduce;glimmer.geometry.setDrawRange(0,[96,180,302,490][quality]);glimmer.position.set(Math.round(s.x*.167)*6,Math.round(s.y*.25)*4,Math.round(s.z*.125)*8);
 const cave=U.cave.value>.29;
 for(let [i,f] of birds.entries()){
  let a=t*.22+i*.107;f.visible=!cave;f.position.set(17*sin(a),s.y+5+i*1.07+cos(a*3),s.z-20-9*cos(a)+i);
  f.rotation.y=1.57-a;f.children.forEach((w,j)=>w.rotation.z=(j?1:-1)*(.33+.56*sin(t*5.6+i)))
 }
 for(let [i,f] of flies.entries()){
  let a=t*.76+2.42*i;f.visible=!cave&&!cfg.reduce;
  let p=road[s.loc];f.position.set(p.x+2.37*cos(a),p.y+1.06+.41*sin(3*a),p.z-1.6+1.714*sin(a));
  f.rotation.y=-a;f.children.forEach((w,j)=>w.rotation.z=(j?1:-1)*(.33+.86*sin(t*16+i)))
 }
 for(let [i,f] of ships.entries()){
  let a=t*.084+3.46*i-1.38;
  f.visible=!cave;f.position.set(50*sin(a),12+6*i+s.y+sin(a*3.1),s.z-39*cos(a));f.rotation.set(.061,-a,.094*sin(t*.36))
 }
}
