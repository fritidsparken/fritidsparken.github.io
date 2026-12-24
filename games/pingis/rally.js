// Coordinates in metres, time in seconds. The human plays on the positive z side.
class Rally {
 constructor(level,practice,emit,random=Math.random){
  Object.assign(this,{level,practice,emit,random,speed:[.78,.93,1.08][level],score:[0,0],best:0,user:0,aim:0,bot:.12})
  this.ready()
 }
 ready(){
  const n=this.score[0]+this.score[1];
  this.server=this.practice||((n>=20?n:Math.floor(n/2))%2===0)?1:-1;
  this.phase='ready';this.time=this.hits=this.streak=this.power=this.motion=this.spin=0;this.swings=[0,0];this.contact=[null,null];
  this.ball={x:this.server>0?this.user:this.bot,y:.21,z:1.41*this.server};
  this.direction=0;this.target=null;this.emit('ready')
 }
 serve(){if(this.phase==='ready'){this.phase='toss';this.time=0}}
 smash(){if(this.phase==='play'&&this.direction===1)this.power=.32}
 move(x){this.aim=Math.max(-.84,Math.min(.84,x))}
 // Each flight segment includes horizontal drag, gravity and spin.
 leg(z,x,d,g=9.81,side=0){
  const b=this.ball;
  this.t=0;this.flight={...b,ex:x,ez:z,d,g,side,vy:(.02-b.y)/d+g*d/2}
 }
 hit(side,serve=false){
  const me=side>0,b=this.ball,L=this.level,r=this.random;
  const smash=!serve&&me&&this.power>0;
  this.direction=-side;this.phase='play';this.power=0;
  this.swings[me?0:1]=.29;
  this.contact[me?0:1]={x:b.x,y:b.y};
  const span=this.practice?.49:[.43,.57,.67][L];
  let spin=me?Math.max(-1,Math.min(1,this.motion*.36)):r()-.5;
  let x=me?-.36*b.x+(b.x-this.user)*2.9+spin*.48+(serve?this.user*.85:0):(r()*2-1)*span;
  if(!me&&!serve&&L>0&&r()<.3)x=(this.user>0?-1:1)*span*.91;
  x=Math.max(-.665,Math.min(.665,x));
  if(!serve){this.hits++;if(me){this.streak++;this.best=Math.max(this.best,this.streak);this.emit('return')}}
  this.emit(smash?'smash':'hit');
  const depth=serve?.78:.76+r()*.23;
  const land=x+(b.x-x)*(1.41-depth)/2.82;
  this.target=x;this.spin=spin;this.serving=serve;
  this.delay=this.practice?0:[.29,.19,.12][L]+r()*.06;
  const pressure=Math.abs(this.bot-x)*.35+Math.min(.61,this.hits*.04)+(smash?.48:0);
  const error=this.practice?0:[.086,.067,.053][L]*(1+pressure*2);
  this.botAim=Math.max(-.84,Math.min(.84,x+(r()*2-1)*error));
  this.botSpeed=this.practice?4:[1.32,1.83,2.38][L]*(smash?.78:1);
  this.stage=serve?'own':'other';
  if(serve){
   this.serviceX=land;this.leg(side*.87,b.x+(x-b.x)*.19,.166);
  }else{
   const dur=(smash?.326:Math.max(.384,.482-this.hits*.006))*(.99+.02*r());
   const u=1.41/(1.41+depth);
   const g=Math.max(smash?16.8:11.4,2*(.227-b.y*(1-u)-.02*u)/(u*(1-u)*dur*dur));
   this.leg(-side*depth,land,dur,g,spin*.036)
  }
 }
 point(who){
  this.phase='point';this.time=0;this.winner=who;
  if(!this.practice)this.score[who>0?0:1]++;
  const [a,b]=this.score;
  this.over=Math.max(a,b)>=11&&Math.abs(a-b)>=2;
  this.emit('point')
 }
 tick(dt){
  this.time+=dt;
  const limit=(v,m)=>Math.max(-m,Math.min(m,v));
  const shift=limit((this.aim-this.user)*(1-Math.exp(-dt*32)),dt*5.6);
  this.user+=shift;this.motion+=(shift/dt-this.motion)*(1-Math.exp(-dt*12));
  this.power=Math.max(0,this.power-dt);
  for(let i=0;i<2;i++)this.swings[i]=Math.max(0,this.swings[i]-dt);
  const b=this.ball;
  if(this.phase==='point'){
   b.z+=this.direction*dt*3.4;b.y=Math.max(-.8,b.y+dt*(.25-this.time*9.81));
   if(this.time>1.18){if(this.over){this.phase='done';this.emit('done')}else this.ready()}return
  }
  if(this.phase==='ready'){
   b.x=this.server>0?this.user:this.bot;
   if(this.server<0&&this.time>1.08)this.serve();return
  }
  if(this.phase==='toss'){
   let u=Math.min(1,this.time/.36);b.y=.21+.66*u*(1-u);b.x=this.server>0?this.user:this.bot;
   if(u===1)this.hit(this.server,true);return
  }
  if(this.phase!=='play')return;
  this.delay-=dt;
  if(this.direction<0&&this.delay<0)this.bot+=limit(this.botAim-this.bot,this.botSpeed*dt);
  if(this.direction>0)this.bot*=Math.exp(-dt*2);
  let f=this.flight;this.t+=dt;
  const u=Math.min(1,this.t/f.d),t=u*f.d,k=.49;
  let v=Math.expm1(-k*t)/Math.expm1(-k*f.d);
  const oldZ=b.z;
  b.x=f.x+(f.ex-f.x)*v+4*f.side*v*(1-v);b.z=f.z+(f.ez-f.z)*v;b.y=f.y+f.vy*t-f.g*t*t*.5;
  if(b.z*oldZ<=0&&b.y<.1725){this.emit('net');this.point(this.direction);return}
  if(u<1)return;
  if(this.stage==='own'){
   this.emit('bounce');this.stage='other';this.leg(.78*this.direction,this.serviceX,.399,10.4);return
  }
  if(this.stage==='other'){
   this.emit('bounce');this.stage='receive';
   const air=Math.abs(1.41-Math.abs(b.z))/(Math.abs(f.ez-f.z)/f.d*.88);
   const vy=(f.d*f.g-f.vy)*.84;
   this.leg(1.41*this.direction,this.target,air,9.81,this.spin*.004);this.flight.vy=vy;return
  }
  const human=this.direction>0;
  const reach=human?[.212,.163,.123][this.level]:.115;
  const diff=b.x-(human?this.user:this.bot);
  if(Math.abs(diff)<=reach)this.hit(this.direction);
  else this.point(-this.direction)
 }
}