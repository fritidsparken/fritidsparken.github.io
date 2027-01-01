// Coordinates in metres, time in seconds. The human plays on the positive z side.
class Rally {
 constructor(level,practice,emit,random=Math.random){
  Object.assign(this,{level,practice,emit,random,speed:[.78,.93,1.08][level],score:[0,0],best:0,user:0,aim:0,bot:.12})
  this.ready()
 }
 ready(){
  const n=this.score[0]+this.score[1];
  this.server=this.practice||((n>=20?n:Math.floor(n/2))%2===0)?1:-1;
  this.phase='ready';this.time=this.hits=this.streak=this.power=this.spin=0;this.swings=[0,0];this.contact=[null,null];
  this.ball={x:this.server>0?this.user:this.bot,y:.21,z:1.41*this.server};
  this.direction=0;this.target=null;this.resetStroke();this.rival?.resetStroke();this.emit('ready')
 }
 serve(){if(this.phase==='ready'){this.phase='toss';this.time=0}}
 smash(){if(this.phase==='play'&&this.direction===1)this.power=.32}
 resetStroke(){
  this.sweep=0;this.age=0;this.grip=false;this.lastInput=this.aim;
 }
 get reach(){return [.212,.163,.123][this.level]}
 move(x,fresh=false){
  const next=Math.max(-.91,Math.min(.91,x));
  const dx=next-this.lastInput;
  this.lastInput=next;this.aim=Math.max(-.84,Math.min(.84,next));
  // A new touch positions the racket. Only subsequent movement is a stroke.
  if(fresh){this.resetStroke();this.lastInput=next;return}
  if((this.phase==='play'&&this.direction===1&&this.ball.z>.12)||
     (this.phase==='toss'&&this.server===1)){
   if(Math.abs(dx)<.0003)return;
   if(this.age>.13||dx*this.sweep<0&&Math.abs(dx)>.001)this.sweep=0;
   this.sweep=Math.max(-.25,Math.min(.25,this.sweep+dx));this.age=0
  }
 }
 // The far ring and the rally solver share a landing point, in table coordinates.
 intent(lane){
  const amount=Math.max(0,Math.abs(this.sweep)-.008);
  const spin=Math.sign(this.sweep)*Math.min(1,amount/.156);
  const straight=Math.max(-.55,Math.min(.55,lane*.87));
  const weight=Math.abs(spin);
  const land=straight* (straight*spin>=0 ? 1-weight : (1-weight)**4)+.59*spin;
  return {spin,land}
 }
 // Preserve the incoming tangent at the end of a flight segment.
 tangent(){
  const f=this.flight;
  return f?(f.ex-f.x-4*f.side)/Math.abs(f.ez-f.z):0
 }
 // Each flight segment includes horizontal drag, gravity and spin.
 leg(z,x,d,g=9.81,side=0){
  const b=this.ball;
  this.t=0;this.flight={...b,ex:x,ez:z,d,g,side,vy:(.02-b.y)/d+g*d/2}
 }
 hit(side,serve=false){
  const me=side>0,b=this.ball,L=this.level,r=this.random;
  const player=me?this:this.rival;
  const smash=!serve&&!!player&&player.power>0;
  this.direction=-side;this.phase='play';this.power=0;
  this.swings[me?0:1]=.29;
  this.contact[me?0:1]={x:b.x,y:b.y};
  const span=this.practice?.49:[.43,.57,.67][L];
  const depth=serve?.78:player?.90:.76+r()*.23;
  const incoming=serve?0:this.tangent();
  let spin,land,x;
  if(player){
   ({spin,land}=player.intent(b.x));
   // Side force bends the last part of the flight towards the swipe.
   // Preserve the lateral speed through the bounce, with a small spin kick.
   const run=(1.41-depth)/(1.41+depth);
   x=land+(land-b.x+.24*spin)*run+.035*spin;
   x=Math.max(-.79,Math.min(.79,x))
  }else{
   spin=r()-.5;
   x=(r()*2-1)*span;
   if(!serve&&L>0&&r()<.3)x=(this.user>0?-1:1)*span*.91;
   land=x+(b.x-x)*(1.41-depth)/2.82
  }
  const curve=-spin*(serve?.028:.06);
  const outgoing=(land-b.x+4*curve)/(1.41+depth);
  const yaw=-side*(Math.atan(outgoing)-Math.atan(incoming))*.5;
  Object.assign(this.contact[me?0:1],{spin,yaw,smash,serve});
  if(!serve){this.hits++;if(me){this.streak++;this.best=Math.max(this.best,this.streak);this.emit('return')}}
  this.spin=spin;this.serving=serve;this.resetStroke();this.rival?.resetStroke();
  this.emit(smash?'smash':'hit');
  this.target=x;
  this.delay=this.practice?0:[.29,.19,.12][L]+r()*.06;
  const pressure=Math.abs(this.bot-x)*.35+Math.min(.61,this.hits*.04)+(smash?.48:0);
  const error=this.practice?0:[.086,.067,.053][L]*(1+pressure*2);
  this.botAim=Math.max(-.84,Math.min(.84,x+(r()*2-1)*error));
  this.botSpeed=this.practice?4:[1.32,1.83,2.38][L]*(smash?.78:1);
  this.stage=serve?'own':'other';
  if(serve){
   this.serviceX=land;
   const first=Math.max(-.738,Math.min(.738,b.x+(land-b.x)*.247-.032*spin));
   this.leg(side*.87,first,.166,9.81,-.004*spin);
  }else{
   const dur=(smash?.326:Math.max(.384,.482-this.hits*.006))*(.99+.02*r());
   const u=1.41/(1.41+depth);
   const g=Math.max(smash?16.8:11.4,2*(.227-b.y*(1-u)-.02*u)/(u*(1-u)*dur*dur));
   this.leg(-side*depth,land,dur,g,curve)
  }
 }
 point(who){
  this.phase='point';this.time=0;this.winner=who;
  if(!this.practice)this.score[who>0?0:1]++;
  const [a,b]=this.score;
  this.over=Math.max(a,b)>=11&&Math.abs(a-b)>=2;
  this.emit('point')
 }
 stepPaddle(dt){
  const limit=(v,m)=>Math.max(-m,Math.min(m,v));
  this.age+=dt;
  if(this.age>.13)this.sweep*=Math.exp(-dt*32);
  // When the racket is already in reach just before contact,
  // let the wrist turn instead of dragging the whole blade past the ball.
  if(this.phase==='play'&&this.direction===1&&this.ball.z>.54&&
     !this.grip&&Math.abs(this.target-this.user)<this.reach*.87){
   this.grip=true
  }
  const goal=!this.grip?this.aim:this.target+limit((this.aim-this.target)*.25,.075);
  const shift=limit((goal-this.user)*(1-Math.exp(-dt*32)),dt*5.6);
  this.user+=shift;
  this.power=Math.max(0,this.power-dt);
 }
 tick(dt){
  this.time+=dt;
  const limit=(v,m)=>Math.max(-m,Math.min(m,v));
  this.stepPaddle(dt);
  if(this.rival){
   const o=this.rival;
   o.phase=this.phase;o.direction=-this.direction;o.server=-this.server;
   o.ball.z=-this.ball.z;o.target=this.target;
   o.stepPaddle(dt);
   this.bot=o.user
  }
  for(let i=0;i<2;i++)this.swings[i]=Math.max(0,this.swings[i]-dt);
  const b=this.ball;
  if(this.phase==='point'){
   b.z+=this.direction*dt*3.4;b.y=Math.max(-.8,b.y+dt*(.25-this.time*9.81));
   if(this.time>1.18){if(this.over){this.phase='done';this.emit('done')}else this.ready()}return
  }
  if(this.phase==='ready'){
   b.x=this.server>0?this.user:this.bot;
   if(!this.rival&&this.server<0&&this.time>1.08)this.serve();return
  }
  if(this.phase==='toss'){
   let u=Math.min(1,this.time/.36);b.y=.21+.66*u*(1-u);b.x=this.server>0?this.user:this.bot;
   if(u===1)this.hit(this.server,true);return
  }
  if(this.phase!=='play')return;
  this.delay-=dt;
  if(!this.rival&&this.direction<0&&this.delay<0)this.bot+=limit(this.botAim-this.bot,this.botSpeed*dt);
  if(!this.rival&&this.direction>0)this.bot*=Math.exp(-dt*2);
  let f=this.flight;this.t+=dt;
  const u=Math.min(1,this.t/f.d),t=u*f.d,k=.49;
  let v=Math.expm1(-k*t)/Math.expm1(-k*f.d);
  const oldZ=b.z;
  b.x=f.x+(f.ex-f.x)*v+4*f.side*v*(1-v);b.z=f.z+(f.ez-f.z)*v;b.y=f.y+f.vy*t-f.g*t*t*.5;
  if(b.z*oldZ<=0&&b.y<.1725){this.emit('net');this.point(this.direction);return}
  if(u<1)return;
  if(this.stage==='own'){
   this.emit('bounce');this.stage='other';this.leg(.78*this.direction,this.serviceX,.399,10.4,-this.spin*.028);return
  }
  if(this.stage==='other'){
   this.emit('bounce');this.stage='receive';
   const air=Math.abs(1.41-Math.abs(b.z))/(Math.abs(f.ez-f.z)/f.d*.88);
   const vy=(f.d*f.g-f.vy)*.84;
   this.leg(1.41*this.direction,this.target,air,9.81,-this.spin*.006);this.flight.vy=vy;return
  }
  const human=this.direction>0;
  const reach=human||this.rival?this.reach:.115;
  const diff=b.x-(human?this.user:this.bot);
  if(Math.abs(diff)<=reach)this.hit(this.direction);
  else this.point(-this.direction)
 }
}
if(typeof window==='undefined')globalThis.PingisRally=Rally;
