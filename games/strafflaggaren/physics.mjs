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
export function keeperMotion(k){
 const time=Math.max(0,k.time||0),start=k.startX??0,dx=k.tx-start,dir=Math.sign(dx)||1;
 const travel=ease((time-.045)/.375), push=Math.sin(Math.PI*clamp(time/.13,0,1));
 const reach=ease((time-.07)/.25),down=ease((time-.43)/.48),rest=ease((time-1.6)/.72);
 const lateral=clamp(Math.abs(dx)/1.45,0,1),high=clamp((k.ty-.75)/1.3,0,1);
 const idle=(1-reach)*Math.sin((k.idleClock||0)*3),shuffle=(1-reach)*Math.sin((k.idleClock||0)*6);
 const x=mix(start,k.tx,travel),base=.94-.11*push+.014*idle;
 const angle=-dir*lateral*reach*(1.15+.22*down)*(1-rest);
 const lowCentre=(1-lateral)*clamp((.85-k.ty)/.5,0,1)*reach;
 const y=mix(mix(base,Math.max(k.ty,.68*(1-lateral)),travel)+.13*Math.sin(Math.PI*travel)*high,mix(.30,.60,1-lateral),down);
 const airborne=reach*(1-down),sweep=reach*(1-rest);
 const limbs=[-1,1].map(s=>{
   // Keeper faces +Z; local right and world right are opposite.
   const leading=(-s===dir),arm=leading?1:0;
   return {
     upper:[mix(.18,-.08,airborne)+.04*idle,0,s*(.78+(leading?.70:.33)*sweep-.23*push+.10*high*sweep-.43*lowCentre+.025*shuffle)],
     elbow:[mix(.38,leading?.10:.27,sweep)+.28*down*(1-rest),0,0],
     hand:[-.10*sweep,0,s*.07],
     thigh:[.23-.12*airborne+.35*down*(1-rest)+.35*lowCentre+.035*s*shuffle,0,s*(.16+.10*airborne+.08*down)],
     knee:[-.42+.30*airborne-(leading?.40:.72)*down*(1-rest)-.67*lowCentre-.035*s*shuffle,0,0],
     ankle:[.18-.13*airborne+.15*down*(1-rest),0,0]
   };
 });
 return {x,y:mix(y,.94,rest),angle,spine:-.10-.16*push+.13*down*(1-rest),head:.035-.11*airborne,limbs};
}
// Three Euler XYZ: vector is rotated around Z, Y, then X.
function rotate(v,r){let [x,y,z]=v;const [a,b,c]=r;let co=Math.cos(c),si=Math.sin(c);[x,y]=[x*co-y*si,x*si+y*co];co=Math.cos(b);si=Math.sin(b);[x,z]=[x*co+z*si,-x*si+z*co];co=Math.cos(a);si=Math.sin(a);[y,z]=[y*co-z*si,y*si+z*co];return [x,y,z];}
const add=(a,b)=>a.map((v,i)=>v+b[i]);
export function keeperPose(k){
 const m=keeperMotion(k),parts=[];
 const world=(v,r)=>{const a=rotate([-v[0],v[1],-v[2]],[0,0,m.angle]);return {x:a[0]+m.x,y:a[1]+m.y,z:a[2]+.48,r};};
 const torso=v=>add([0,.12,0],rotate(v,[m.spine,0,0]));
 for(const [v,r] of [[[0,.04,0],.25],[[0,.27,0],.26],[[0,.52,0],.145],[[0,.64,0],.125]])parts.push(world(torso(v),r));
 for(let i=0;i<2;i++){
   const s=i?1:-1,a=m.limbs[i];
   const arm=v=>torso(add([s*.202,.279,0],rotate(v,a.upper)));
   const fore=v=>arm(add([0,-.275,0],rotate(v,a.elbow)));
   const glove=v=>fore(add([0,-.245,.008],rotate(v,a.hand)));
   parts.push(world(arm([0,-.13,0]),.11),world(fore([0,-.1,0]),.09),world(glove([0,-.09,0]),.12));
   const leg=v=>add([s*.104,-.018,0],rotate(v,a.thigh));
   const shin=v=>leg(add([0,-.424,0],rotate(v,a.knee)));
   parts.push(world(leg([0,-.20,0]),.12),world(shin([0,-.16,0]),.09),world(shin([0,-.39,0]),.085));
 }
 return {x:m.x,y:m.y,angle:m.angle,parts};
}
function reflect(b,nx,ny,nz,restitution){const dot=b.vx*nx+b.vy*ny+b.vz*nz;if(dot<0){b.vx-=(1+restitution)*dot*nx;b.vy-=(1+restitution)*dot*ny;b.vz-=(1+restitution)*dot*nz;}}
export function step(b,dt,parts=[]){
 if(b.done)return;const prevZ=b.z,prevX=b.x,prevY=b.y;b.age+=dt;b.vx+=(b.ax-.09*b.vx)*dt;b.vy-=(9.81+.09*b.vy)*dt;b.vz-=.09*b.vz*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt;
 if(b.y<R){b.y=R;if(b.vy<-.4){b.bounce=(b.bounce||0)+1;b.vy=-b.vy*.53;}else b.vy=0;b.vx*=Math.pow(.45,dt);b.vz*=Math.pow(.6,dt);}
 for(const side of [-1,1])if(b.y<HEIGHT+.06){const dx=b.x-side*HALF,dz=b.z,d=Math.hypot(dx,dz),r=R+.065;if(d<r&&d>0){reflect(b,dx/d,0,dz/d,.76);b.x=side*HALF+dx/d*r;b.z=dz/d*r;b.hit='post';b.ax=0;}}
 if(Math.abs(b.x)<HALF+.06){const dy=b.y-HEIGHT,dz=b.z,d=Math.hypot(dy,dz),r=R+.065;if(d<r&&d>0){reflect(b,0,dy/d,dz/d,.73);b.y=HEIGHT+dy/d*r;b.z=dz/d*r;b.hit='bar';b.ax=0;}}
 if(!b.saved&&!b.goal)for(const p of parts){const dx=b.x-p.x,dy=b.y-p.y,dz=b.z-p.z,d=Math.hypot(dx,dy,dz);if(d<p.r+R&&d>0){b.saved=true;b.ax=0;reflect(b,dx/d,dy/d,dz/d,.64);b.z=p.z+dz/d*(p.r+R);b.x=p.x+dx/d*(p.r+R);b.y=p.y+dy/d*(p.r+R);break;}}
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

