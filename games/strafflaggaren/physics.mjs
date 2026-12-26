import {assets} from './blender-assets.mjs?v=nord-review-20261226-1';
export const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const R=.11, HALF=3.66, HEIGHT=2.44;
export function winner(a,b){
 const x=a.filter(Boolean).length,y=b.filter(Boolean).length;
 if(a.length<=5&&b.length<=5){if(x>y+Math.max(0,5-b.length))return 0;if(y>x+Math.max(0,5-a.length))return 1;}
 if(a.length>=5&&a.length===b.length&&x!==y)return x>y?0:1;
 return null;
}
export function launch(x,y,speed=22,spin=0){
 // Linear drag has an analytic flight time. Compensate the launch vector so the
 // cursor still predicts the crossing point, regardless of charge or spin.
 const drag=.09, t=-Math.log(1-drag*11/speed)/drag;
 const response=(1-Math.exp(-drag*t))/drag, correction=(t-response)/drag;
 const ax=spin*5;
 return {x:0,y:R,z:11,vx:(x-ax*correction)/response,vy:(y-R+9.81*correction)/response,vz:-speed,ax,age:0,goal:false,hit:null,saved:false,net:false,done:false};
}
// A single deterministic motion drives the render rig and collision volumes.
const ease=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
const mix=(a,b,t)=>a+(b-a)*t;
// The actual exported shoe silhouette, plus the six studs used by the rig.
// Project it onto the pitch normal rather than estimating with two centre points.
const shoePoints=[...Object.values({boot:assets.boot,sole:assets.sole}).flatMap(a=>{
 const pts=[];for(let i=0;i<a.p.length;i+=3)pts.push(a.p.slice(i,i+3));return pts;
})];
const studCentres=[-.042,.042].flatMap(x=>[-.13,-.067,.035].map(z=>[x,-.074,z]));

export function keeperMotion(k){
 const t=Math.max(0,k.time||0),start=k.startX??0,dx=k.tx-start,dir=Math.sign(dx)||1;
 const ramp=(a,b)=>ease((t-a)/(b-a)),clock=k.idleClock||0;
 const wide=ease(Math.abs(dx)/1.44),high=clamp((k.ty-.35)/1.75,0,1);
 const set=ramp(0,.085)*(1-ramp(.085,.20)),go=ramp(.055,.4),extend=ramp(.06,.32);
 const fall=ramp(.42,.79),brace=ramp(.47,.78),rise=ramp(1.61,2.32),load=ramp(1.22,1.66)*(1-rise);
 const flight=extend*(1-brace),stretch=extend*(1-rise),side=wide*stretch;
 const idle=1-ramp(0,.11),sway=idle*Math.sin(clock*3.1),breath=idle*Math.sin(clock*5.2);
 const x=start+dx*ramp(.043,.42)+dir*wide*(.13*fall-.065*set)+.045*sway;
 const angle=-dir*wide*(go*(1.38-.50*high)+fall*(.15+.50*high)-.41*load)*(1-rise);
 const stand=.842+.012*breath+.098*rise;
 const apex=mix(.59+.56*high,.34+.98*high,wide);
 const y=mix(mix(stand-.123*set,apex,go)+.062*Math.sin(go*Math.PI)*high,mix(.59,.247,wide),fall);
 const limbs=[-1,1].map(s=>{
   const lead=-s===dir, bend=lead?.60:1.79, turn=dir*-s;
   const low=(1-high)*(1-wide),catchHigh=1.92+high*1.12;
   const arc=lead?2.84+.24*high:3.20+.13*high;
   const swing=mix(catchHigh,arc,wide);
   const shoulder=mix(.57+.05*breath-.14*set,swing,stretch)-low*1.35*stretch;
   const safeArm=mix(shoulder,mix(.39,lead?3.29:2.28,wide),brace*(1-rise));
   const fold=mix(.77+.06*sway+.29*set,lead?.32:.85,stretch)+.64*brace*(1-rise);
   const plant=.45+.027*sway*s+.39*set-.32*rise;
   const knee=.88+.05*sway*s+.74*set-.65*rise;
   const thigh=mix(plant,mix(.56+.29*low,lead?.08:1.27,wide),flight)+(.54+.24*turn)*brace*(1-rise)+.2*load;
   const joint=mix(knee,mix(1.03+.49*low,bend,wide),flight)+(.38+.28*turn)*brace*(1-rise)+.3*load;
   return {
    upper:[.24+.12*set+.16*flight-.47*brace*(1-rise),-s*.15, s*safeArm],
    elbow:[fold,0,s*(.13+.14*flight)],hand:[-.18,.13*s,s*.08],
    thigh:[thigh,-s*(.17+.12*set),s*(.29-.20*rise+turn*.09*set+(lead?-.48:.23)*side)],
    knee:[-joint,0,0],ankle:[joint-thigh-.06-.41*flight,0,-s*.13]
   }
 });
 const spine=-.32-.28*set+.24*flight-.18*load,head=.30-.2*flight;
 // Solve the root height from the lowest boot stud, wrist or fingertip.
 // The hip/saddle is a wide contact surface when the keeper rolls onto
 // the side; include its support in addition to the hand and boot.
 let floor=.078*Math.cos(angle)+Math.hypot(.205*Math.sin(angle),.105*Math.cos(angle));
 for(let i=0;i<2;i++){
   const a=limbs[i],s=i?1:-1;
   const check=(v,r)=>{floor=Math.max(floor,r+v[0]*Math.sin(angle)-v[1]*Math.cos(angle))};
   const leg=v=>add([s*.104,-.018,0],rotate(v,a.thigh));
   const shin=v=>leg(add([0,-.424,0],rotate(v,a.knee)));
   const ankle=v=>shin(add([0,-.408,0],rotate(v,a.ankle)));
   const base=ankle([0,0,0]),project=v=>v[0]*Math.sin(angle)-v[1]*Math.cos(angle);
   const zero=project(base),axis=[0,1,2].map(j=>project(ankle([0,1,2].map(i=>i===j?1:0)))-zero);
   const support=v=>zero+v[0]*axis[0]+v[1]*axis[1]+v[2]*axis[2];
   for(const v of shoePoints)floor=Math.max(floor,support(v));
   for(const v of studCentres)floor=Math.max(floor,support(v)+.017);

   check(shin([0,0,0]),.071);
   check(leg([0,-.17,0]),.108);
   const elbow=v=>add([s*.202,.279,0],rotate(add([0,-.275,0],rotate(v,a.elbow)),a.upper));
   const arm=v=>add([0,.12,0],rotate(elbow(v),[spine,0,0]));
   check(arm([0,0,0]),.062); check(arm([0,-.245,0]),.05);
   check(arm(add([0,-.245,.008],rotate([0,-.165,0],a.hand))),.043);
 }
 const height=mix(y+.12*load,stand,rise);
 // During the push-up, remove vertical drift but keep clearance for the
 // cloth and body. Airborne poses keep the original dive trajectory.
 const recovery=ramp(1.16,1.42)*(1-ramp(2.12,2.32));
 return {x,y:Math.max(mix(height,Math.min(height,Math.max(height-.045,floor+.021)),recovery),floor+.003),angle,spine,head,limbs};
}
// Three Euler XYZ: vector is rotated around Z, Y, then X.
function rotate(v,r){let [x,y,z]=v;const [a,b,c]=r;let co=Math.cos(c),si=Math.sin(c);[x,y]=[x*co-y*si,x*si+y*co];co=Math.cos(b);si=Math.sin(b);[x,z]=[x*co+z*si,-x*si+z*co];co=Math.cos(a);si=Math.sin(a);[y,z]=[y*co-z*si,y*si+z*co];return [x,y,z];}
const add=(a,b)=>a.map((v,i)=>v+b[i]);
export function keeperPose(k){
 const m=keeperMotion(k),parts=[];
 const world=(v,r)=>{const a=rotate([-v[0],v[1],-v[2]],[0,0,m.angle]);return {x:a[0]+m.x,y:a[1]+m.y,z:a[2]+.48,r};};
 const torso=v=>add([0,.12,0],rotate(v,[m.spine,0,0]));
 for(const [v,r] of [[[0,.04,0],.20],[[0,.27,0],.205],[[0,.48,0],.128],[[0,.59,0],.114]])parts.push(world(torso(v),r));
 for(let i=0;i<2;i++){
   const s=i?1:-1,a=m.limbs[i];
   const arm=v=>torso(add([s*.202,.279,0],rotate(v,a.upper)));
   const fore=v=>arm(add([0,-.275,0],rotate(v,a.elbow)));
   const glove=v=>fore(add([0,-.245,.008],rotate(v,a.hand)));
   // The old 12 cm sphere projected far beyond the palm. A capsule follows
   // the actual hand axis, so a ball cannot rebound in visibly empty air.
   const palm=world(glove([0,-.09,0]),.055);
   palm.a=world(glove([0,-.033,-.006]),0);
   palm.b=world(glove([0,-.148,-.013]),0);
   parts.push(world(arm([0,-.13,0]),.11),world(fore([0,-.1,0]),.09),palm);
   const leg=v=>add([s*.104,-.018,0],rotate(v,a.thigh));
   const shin=v=>leg(add([0,-.424,0],rotate(v,a.knee)));
   parts.push(world(leg([0,-.20,0]),.12),world(shin([0,-.16,0]),.09),world(shin([0,-.39,0]),.085));
 }
 return {x:m.x,y:m.y,angle:m.angle,parts};
}
export function closestKeeperPoint(p,x,y,z){
 if(!p.a||!p.b)return p;
 const a=p.a,b=p.b,dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z;
 const u=clamp(((x-a.x)*dx+(y-a.y)*dy+(z-a.z)*dz)/(dx*dx+dy*dy+dz*dz||1),0,1);
 return {x:a.x+dx*u,y:a.y+dy*u,z:a.z+dz*u};
}
function reflect(b,nx,ny,nz,restitution){const dot=b.vx*nx+b.vy*ny+b.vz*nz;if(dot<0){b.vx-=(1+restitution)*dot*nx;b.vy-=(1+restitution)*dot*ny;b.vz-=(1+restitution)*dot*nz;}}
export function step(b,dt,parts=[]){
 if(b.done)return;const prevZ=b.z,prevX=b.x,prevY=b.y;b.age+=dt;b.vx+=(b.ax-.09*b.vx)*dt;b.vy-=(9.81+.09*b.vy)*dt;b.vz-=.09*b.vz*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt;
 if(b.y<R){b.y=R;if(b.vy<-.4){b.bounce=(b.bounce||0)+1;b.vy=-b.vy*.53;}else b.vy=0;b.vx*=Math.pow(.45,dt);b.vz*=Math.pow(.6,dt);}
 for(const side of [-1,1])if(b.y<HEIGHT+.06){const dx=b.x-side*HALF,dz=b.z,d=Math.hypot(dx,dz),r=R+.065;if(d<r&&d>0){reflect(b,dx/d,0,dz/d,.76);b.x=side*HALF+dx/d*r;b.z=dz/d*r;b.hit='post';b.ax=0;}}
 if(Math.abs(b.x)<HALF+.06){const dy=b.y-HEIGHT,dz=b.z,d=Math.hypot(dy,dz),r=R+.065;if(d<r&&d>0){reflect(b,0,dy/d,dz/d,.73);b.y=HEIGHT+dy/d*r;b.z=dz/d*r;b.hit='bar';b.ax=0;}}
 if(!b.saved&&!b.goal)for(const p of parts){
   const c=closestKeeperPoint(p,b.x,b.y,b.z),dx=b.x-c.x,dy=b.y-c.y,dz=b.z-c.z,d=Math.hypot(dx,dy,dz);
   // Ignore a departing overlap rather than counting a save with no impulse.
   if(d<p.r+R&&d>0&&b.vx*dx+b.vy*dy+b.vz*dz<0){
     b.saved=true;b.ax=0;reflect(b,dx/d,dy/d,dz/d,.64);
     b.z=c.z+dz/d*(p.r+R);b.x=c.x+dx/d*(p.r+R);b.y=c.y+dy/d*(p.r+R);break;
   }
 }
 if(!b.goal&&prevZ>=-R&&b.z< -R){
   const u=(-R-prevZ)/(b.z-prevZ), x=prevX+(b.x-prevX)*u, y=prevY+(b.y-prevY)*u;
   if(Math.abs(x)<HALF-R&&y<HEIGHT-R){b.goal=true;b.crossing={x,y};}
 }
 if(b.goal){if(b.z< -1.55+R&&b.vz<0){b.z=-1.55+R;b.vz*=-.18;b.vx*=.4;b.ax=0;b.net=true;}if(Math.abs(b.x)>HALF-R){b.x=Math.sign(b.x)*(HALF-R);b.vx*=-.15;b.net=true;}if(b.y>HEIGHT-R){b.y=HEIGHT-R;b.vy=-Math.abs(b.vy)*.2;b.net=true;}}
 if(b.age>4||Math.abs(b.x)>18||b.z>16||b.z< -5)b.done=true;
}
export function swipe(points,aim){const first=points[0],last=points.at(-1),d=Math.hypot(last.x-first.x,last.y-first.y);if(d<16)return null;
 const duration=Math.max(80,last.t-first.t),speed=clamp(14+d/duration*8,14,29);
 let bend=0;for(const p of points){const u=clamp((p.y-first.y)/(last.y-first.y||1),0,1);bend+=p.x-(first.x+(last.x-first.x)*u);}bend/=points.length;
 return {x:clamp(aim.x,-4.8,4.8),y:clamp(aim.y,.14,3.5),speed,spin:clamp(bend/65,-1,1)};}

