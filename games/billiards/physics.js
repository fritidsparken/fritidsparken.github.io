'use strict';
// Metres, seconds. On the cloth (x,y) corresponds to world (x,z).
const X=1.27,Y=.635,R=.028575,D=2*R,H=1/360,pi=Math.PI,
 {hypot,sin,cos,sqrt,abs,min,max,atan2,exp}=Math, clamp=(x,l,h)=>max(l,min(h,x));
const holes=[],rails=[],walls=[];
for(let j of [-1,1]){
 for(let i of [-1,1]){
  holes.push([i*(X+.022),j*(Y+.022),.059]);
  rails.push([[i*.068,j*Y],[i*(X-.084),j*Y],[i*(X-.044),j*(Y+.046)],[i*.054,j*(Y+.046)]]);
 }
 holes.push([0,j*(Y+.042),.061]);
 rails.push([[j*X,.0-Y+.084],[j*X,Y-.084],[j*(X+.046),Y-.044],[j*(X+.046),-Y+.044]]);
}
for(let [a,b,c,d] of rails)for(let [u,v] of [[a,b],[b,c],[d,a]]){
 let dx=v[0]-u[0],dy=v[1]-u[1];
 walls.push({x:u[0],y:u[1],dx,dy,k:1/(dx*dx+dy*dy),lo:min(u[0],v[0])-R,hi:max(u[0],v[0])+R,top:min(u[1],v[1])-R,bt:max(u[1],v[1])+R})
}
function make(n,x,y){return {n,x,y,vx:0,vy:0,wx:0,wy:0,s:0,p:-1,fall:0,q:[0,0,0,1]}}
function rack(nine=false){
 let bs=[make(0,-X/2,0)],ids=nine?[1,4,7,5,9,2,8,6,3]:[1,9,3,14,8,6,4,10,7,11,12,2,15,13,5];
 for(let i=0;i<5;i++){
  let len=nine?3-abs(i-2):i+1;
  for(let j=0;j<len;j++)bs.push(make(ids.shift(),X/2+i*(D+.00004)*sqrt(.75),(j-(len-1)/2)*(D+.00004)))
 }
 return bs
}
function copy(bs){return bs.map(b=>({...b,q:b.q.slice()}))}
function strike(bs,a,p,sx=0,sy=0,fx=null){
 let c=bs[0],v=.18+p*3.1+8.1*p**4.5;
 c.vx=cos(a)*v;c.vy=sin(a)*v;c.wx=c.vx*sy*1.48;c.wy=c.vy*sy*1.48;c.s=sx*v*1.25;
 if(fx)fx(0,v,c);
 return {bs,first:-1,after:false,rails:new Set(),pots:[],bank:new Set(),t:0,fx}
}
function turnBall(b,dt){
 let ax=b.wy,ay=b.s,az=-b.wx,m=hypot(ax,ay,az);
 if(m<.0001)return;
 let f=m*dt/(2*R),k=sin(f)/m,w=cos(f),x=ax*k,y=ay*k,z=az*k,[u,v,r,t]=b.q;
 b.q=[w*u+x*t+y*r-z*v,w*v-x*r+y*t+z*u,w*r+x*v-y*u+z*t,w*t-x*u-y*v-z*r]
}
// For a dense rack resolve simultaneous contacts over a short compliance
// interval. Accumulate pair forces before integrating to avoid rack-order bias.
function step(g,dt=H,visual=true){
 if(!g.cluster&&g.first<0&&g.bs.length>=10&&g.t<2){
  let c=g.bs[0];
  if(g.bs.some(b=>b.n&&b.p<0&&(b.x-c.x)**2+(b.y-c.y)**2<(D+.019)**2))g.cluster=.013
 }
 if(g.cluster>0){
  let count=32;
  g.cluster-=dt;
  for(let i=0;i<count;i++)if(!integrate(g,dt/count,visual,true))return false;
  return true
 }
 return integrate(g,dt,visual,false)
}
function integrate(g,dt,visual,soft){
 let {bs,fx}=g,active=false;
 g.t+=dt;
 for(let b of bs){
  if(b.p>=0){
   if(b.fall<.27){b.fall+=dt;active=true}
   continue
  }
  b.x+=b.vx*dt;b.y+=b.vy*dt;
  if(visual)turnBall(b,dt);
  // Surface velocities of angular motion, measured at the radius.
  let u=b.vx-b.wx,v=b.vy-b.wy,slip=hypot(u,v);
  if(slip>.0001){
   let k=min(1/3.5,2.06*dt/slip);
   b.vx-=u*k;b.vy-=v*k;b.wx+=u*k*2.5;b.wy+=v*k*2.5
  }else{
   let m=hypot(b.vx,b.vy),k=m>0?max(0,1-(.182+.016*m*m)*dt/m):0;
   b.wx=b.vx*=k;b.wy=b.vy*=k
  }
  b.s=Math.sign(b.s)*max(0,abs(b.s)-dt*(.24+.32*abs(b.s)));
  if(abs(b.vx)+abs(b.vy)+abs(b.wx)+abs(b.wy)>.0001)active=true;
 }
 // Resolve pair impulses with tangential friction and throw. Substep travel < 0.56 radii at maximum break speed.
 for(let i=0;i<bs.length;i++){
  let a=bs[i];if(a.p>=0)continue;
  for(let j=i+1;j<bs.length;j++){
   let b=bs[j];if(b.p>=0)continue;
   let dx=b.x-a.x,dy=b.y-a.y,d=dx*dx+dy*dy;if(d>=D*D)continue;
   d=sqrt(d)||.00001;let x=dx/d,y=dy/d,k=(D-d)*.50001;
   if(!soft){a.x-=k*x;a.y-=k*y;b.x+=k*x;b.y+=k*y;}
   let u=a.vx-b.vx,v=a.vy-b.vy,m=u*x+v*y;if(!soft&&m<=0)continue;
   if(i===0&&g.first<0)g.first=b.n;
   if(soft){
    let imp=max(0,dt*((D-d)*7700000+m*58));
    a.vx-=imp*x;a.vy-=imp*y;b.vx+=imp*x;b.vy+=imp*y;
    if(fx&&m>.32&&i===0&&!g.clack){g.clack=true;fx(1,m,b)}
    continue
   }
   let f=clamp((-u*y+v*x-a.s-b.s)/7,-.033*m,.033*m);
   let ix=.978*m*x-f*y,iy=.978*m*y+f*x;
   a.vx-=ix;a.vy-=iy;b.vx+=ix;b.vy+=iy;
   a.s+=2.5*f;b.s+=2.5*f;
   if(fx&&m>.06)fx(1,m,b)
  }
 }
 for(let b of bs){
  if(b.p>=0||abs(b.x)<X-R&&abs(b.y)<Y-R)continue;
  for(let w of walls){
   if(b.x<w.lo||b.x>w.hi||b.y<w.top||b.y>w.bt)continue;
   let u=b.x-w.x,v=b.y-w.y,t=clamp((u*w.dx+v*w.dy)*w.k,0,1);
   u-=w.dx*t;v-=w.dy*t;let d=u*u+v*v;if(d>=R*R)continue;
   d=sqrt(d)||1e-6;u/=d;v/=d;b.x+=u*(R-d);b.y+=v*(R-d);
   let vn=b.vx*u+b.vy*v;if(vn>=0)continue;
   let s=clamp((-b.vx*v+b.vy*u+b.s)*.16,.19*vn,-.19*vn);
   b.vx+=-1.81*vn*u+v*s;b.vy+=-1.81*vn*v-u*s;b.s-=s*2.5;
   if(b.n)g.rails.add(b.n);
   if(g.first>=0){g.after=true;g.bank.add(b.n)}
   if(fx&&vn<-.07)fx(2,-vn,b)
  }
  for(let k=0;k<6;k++){
   let [x,y,r]=holes[k];
   if((x-b.x)**2+(y-b.y)**2<r*r){
    b.p=k;g.pots.push(b.n);if(fx)fx(3,1,b);active=true;break
   }
  }
  if(b.p<0&&(abs(b.x)>X+.048||abs(b.y)>Y+.048)){
   b.p=holes.reduce((k,[x,y],i)=>hypot(x-b.x,y-b.y)<hypot(holes[k][0]-b.x,holes[k][1]-b.y)?i:k,0);
   g.pots.push(b.n);if(fx)fx(3,1,b)
  }
 }
 if(!active||g.t>25){
  for(let b of bs)b.vx=b.vy=b.wx=b.wy=b.s=0;
  return false
 }
 return true
}
function simulate(g){while(step(g,H/2,false)){}return g}
function legalPos(bs,b,x,y){return abs(x)<=X-R&&abs(y)<=Y-R&&bs.every(a=>a===b||a.p>=0||hypot(a.x-x,a.y-y)>D+.00002)}
function place(bs,b,x,y){
 for(let i=0;i<1000;i++){
  let r=.012*sqrt(i),a=i*2.4,u=x+r*cos(a),v=y+r*sin(a);
  if(legalPos(bs,b,u,v)){b.x=u;b.y=v;b.p=-1;b.fall=0;return true}
 }
 return false
}
// Analytic ray intersections against expanded spheres and cushion noses.
function trace(bs,c,a,ignore=null){
 let x=cos(a),y=sin(a),rx=(Math.sign(x)*(X-R)-c.x)/x,ry=(Math.sign(y)*(Y-R)-c.y)/y;
 let d=min(rx>0?rx:10,ry>0?ry:10),obj=null;
 for(let b of bs){
  if(b===c||b===ignore||b.p>=0)continue;
  let u=b.x-c.x,v=b.y-c.y,p=x*u+y*v,l=D*D-(u*y-v*x)**2;
  if(l<0||p<=0)continue;
  let s=max(0,p-sqrt(l));if(s<d){d=s;obj=b}
 }
 return {x:c.x+x*d,y:c.y+y*d,d,obj,reflect:rx<ry?pi-a:-a}
}

// The room referee runs this same solver without rendering.
if(typeof window==='undefined')globalThis.billiardsSim={X,H,rack,copy,strike,step,legalPos,place};
