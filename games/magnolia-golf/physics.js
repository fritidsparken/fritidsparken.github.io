/*
 * Deterministic SI ball model. x is right, d is down the hole and y is up.
 * A power setting represents a fraction of carry. The conversion to launch
 * speed is calibrated against the same drag and lift model used in flight.
 */
(() => {
  'use strict';
  const {min,max,sqrt,sin,cos,hypot,atan2,abs,PI}=Math;
  const clamp=(x,a,b)=>max(a,min(x,b));
  const radius=.021, gravity=9.81, drag=.00372, dt=1/60, greenBrake=.64;
  const clubs=[
    // name, family, metres, launch angle, effective lift, typical rollout
    ['Driver','driver',255,12,.00275,15],
    ['Trä 3','wood',222,14,.00290,13],
    ['Trä 5','wood',203,15,.00300,12],
    ['Järn 4','iron',186,17,.00311,10],
    ['Järn 5','iron',174,18,.00323,9],
    ['Järn 6','iron',163,20,.00328,8],
    ['Järn 7','iron',150,22,.00334,7],
    ['Järn 8','iron',138,24,.00348,6],
    ['Järn 9','iron',125,26,.00355,5],
    ['Pitcher','wedge',112,29,.00375,4],
    ['Sandwedge','wedge',83,35,.0039,2.7],
    ['Lobwedge','wedge',56,41,.004,1.8],
    ['Putter','putter',26,0,0,0]
  ].map(([name,type,carry,angle,lift,roll])=>({name,type,carry,angle:angle*PI/180,lift,roll}));
  const last=clubs.length-1;
  const brakes={tee:1.55,fairway:1.55,rough:3.85,sand:8.3,green:greenBrake};
  const scales={
    tee:[1,1,1,1],fairway:[.89,.987,1,1],rough:[.65,.76,.82,.9],
    sand:[.29,.43,.57,.79],green:[.83,.85,1,1]
  };
  const slot={driver:0,wood:1,iron:2,wedge:3,putter:4};
  function efficiency(c,lie){
    if(c.type==='putter')return greenBrake/(brakes[lie]||brakes.rough);
    return (scales[lie]||scales.rough)[slot[c.type]];
  }
  function range(h,b,idx,power=1){
    const c=clubs[idx],p=efficiency(c,h.lie(b.x,b.d))*clamp(power,0,1);
    // At low launch speeds the approach is flatter and the fraction of
    // distance covered after landing increases, particularly for woods.
    return (c.carry+c.roll)*p+.21*c.roll*c.roll*p*(1-p)/(1+2.4*p);
  }
  // Sample a monotone launch-speed curve once. Its domain uses sqrt(power)
  // to resolve short chips accurately, including from the edge of a bunker.
  const calibration=clubs.slice(0,last).map(c=>{
    const a=cos(c.angle),b=sin(c.angle),table=[0];
    for(let i=1;i<=24;i++){
      const target=c.carry*(i/24)**2;
      let low=table[i-1],high=low+9;
      for(let j=0;j<13;j++){
        const speed=(low+high)*.5;
        let x=0,y=0,u=speed*a,v=speed*b,spin=c.lift;
        while(y>=0&&x<400){
          const k=drag*sqrt(u*u+v*v);
          const du=-(k+spin*v)*u*dt,dv=(spin*u*u-gravity-k*v)*dt;
          x+=(u+du*.5)*dt;y+=(v+dv*.5)*dt;
          u+=du;v+=dv;spin*=.999267;
        }
        if(x-y*u/v<target)low=speed;else high=speed;
      }
      table.push((low+high)*.5);
    }
    return table;
  });
  function launch(idx,p){
    const table=calibration[idx],k=sqrt(p)*24,i=min(23,k|0);
    return table[i]+(k-i)*(table[i+1]-table[i]);
  }
  function grade(h,x,d){
    const step=.08;
    return [(h.height(x+step,d)-h.height(x-step,d))/(2*step),
      (h.height(x,d+step)-h.height(x,d-step))/(2*step)];
  }
  // Match the tapered solid trunks in the renderer. Cells include a margin
  // greater than one maximum flight step plus the trunk and ball radii.
  const trunkCache=new WeakMap();
  function trunkGrid(trees){
    if(!trees?.length)return null;
    if(trunkCache.has(trees))return trunkCache.get(trees);
    const grid=new Map();
    for(const tree of trees){
      if(tree.type>=2)continue;
      const {x,d}=tree;
      for(let i=Math.floor((x-2)/6);i<=Math.floor((x+2)/6);i++){
        for(let j=Math.floor((d-2)/6);j<=Math.floor((d+2)/6);j++){
          const key=i*4096+j;
          if(!grid.has(key))grid.set(key,[]);
          grid.get(key).push(tree);
        }
      }
    }
    trunkCache.set(trees,grid);
    return grid;
  }
  function trunkHit(grid,x,d,y,dx,dd,dy){
    const bucket=grid.get(Math.floor(x/6)*4096+Math.floor(d/6));
    if(!bucket)return null;
    let impact=null;
    const taper=.12*.037/.51,dr=-dy*taper,a=dx*dx+dd*dd-dr*dr;
    if(a<1e-12)return null;
    for(const tree of bucket){
      const base=y-tree.y;
      if(base+min(dy,0)>tree.ht*.51+radius)continue;
      const rx=x-tree.x,rd=d-tree.d,r=tree.ht*.037*.25+radius-base*taper;
      const b=rx*dx+rd*dd-r*dr;
      if(b>=0)continue;
      const disc=b*b-a*(rx*rx+rd*rd-r*r);
      if(disc<=0)continue;
      const f=(-b-sqrt(disc))/a;
      if(f<=0||f>1||(impact&&f>=impact.f))continue;
      const above=base+dy*f;
      if(above<0||above>tree.ht*.51+radius)continue;
      const size=r+dr*f;
      impact={f,nx:(rx+dx*f)/size,nd:(rd+dd*f)/size};
    }
    return impact;
  }
  // Water relief looks back along the shot to the last dry bank. A ball out
  // of bounds is replayed with stroke-and-distance, never dropped in a lake.
  function relief(h,b,x,d,hazard){
    const len=hypot(x-b.x,d-b.d);
    if(hazard==='water'&&len>2){
      let dry=0;
      for(let m=.35;m<len;m+=.35){
        const xx=x+(b.x-x)*m/len,dd=d+(b.d-d)*m/len;
        const lie=h.lie(xx,dd);
        dry=(lie==='fairway'||lie==='rough'||lie==='tee')?dry+.35:0;
        if(dry>2.8&&h.water(xx,dd)>1.65)return {x:xx,d:dd};
      }
    }
    return {x:b.x,d:b.d};
  }
  function shoot(h,ball,idx,angle,power,error=0){
    const c=clubs[idx],putt=idx===last,ox=ball.x,od=ball.d,px=h.center(h.length),pd=h.length;
    const initialLie=h.lie(ox,od),rough=initialLie==='rough',trap=initialLie==='sand';
    const err=clamp(error,-1,1),p=clamp(power,0,1)*(1-.078*err*err);
    const theta=angle+err*(putt?.126:trap?.129:rough?.107:.072);
    const speed=putt?sqrt(2*greenBrake*c.carry*p):launch(idx,p*efficiency(c,initialLie));
    const surface=(x,d)=>max(h.height(x,d),h.ponds?.[0]?.level??-Infinity)+radius;
    const sx=sin(theta),sd=cos(theta);
    let x=ox,d=od,y=surface(x,d),t=0,ux=speed*cos(c.angle)*sx,ud=speed*cos(c.angle)*sd,
      uy=speed*sin(c.angle),spin=c.lift,holed=false,hazard='',carry=0,bounceTime=0;
    const points=[{x,d,y,t}];
    function write(){
      const last=points[points.length-1];
      if(t>last.t+1e-8)points.push({x,d,y,t});
    }
    function result(){
      if(points.length===1){t+=.05;write();}
      const end=hazard?relief(h,ball,x,d,hazard):{x,d};
      return {points,end,holed,penalty:hazard?1:0,carry,total:hypot(x-ox,d-od),bounceTime,hazard};
    }
    function contact(){
      const lie=h.lie(x,d);
      if(lie==='water'||lie==='out')hazard=lie;
      return lie;
    }
    const trees=trunkGrid(h.trees);
    let deflections=0;
    function deflect(dx,dd,dy,rolling){
      if(!trees||deflections>=4)return false;
      const hit=trunkHit(trees,x,d,y,dx,dd,dy);
      if(!hit)return false;
      const {f,nx,nd}=hit,xx=x+f*dx+.001*nx,dd2=d+f*dd+.001*nd;
      const floor=surface(xx,dd2);
      if(!rolling&&y+f*dy<=floor)return false;
      x=xx;d=dd2;y=rolling?floor:y+f*dy;t+=dt*f;
      const dot=nx*ux+nd*ud;
      ux=.55*ux-.88*dot*nx;ud=.55*ud-.88*dot*nd;uy*=.58;
      spin=0;deflections++;write();return true;
    }
    // Integrate relative to the moving air. Supplied side spin decays with
    // flight time. Solve for impact within each step to avoid tunnelling.
    const [wx,wd]=h.wind;
    let hits=0;
    if(!putt&&speed>.02)while(t<13&&hits<4){
      const vx=ux-wx,vd=ud-wd,u2=vx*vx+vd*vd,k=drag*sqrt(u2+uy*uy);
      const side=hits||deflections?0:err*.00056*sqrt(u2);
      const ax=-(k+spin*uy)*vx+side*vd,ad=-(k+spin*uy)*vd-side*vx;
      const ay=spin*u2-gravity-k*uy;
      const xx=x+dt*(ux+.5*dt*ax),dd=d+dt*(ud+.5*dt*ad),yy=y+dt*(uy+.5*dt*ay);
      if(deflect(xx-x,dd-d,yy-y,false))continue;
      const ground=surface(xx,dd);
      if(yy>ground){
        x=xx;d=dd;y=yy;t+=dt;ux+=ax*dt;ud+=ad*dt;uy+=ay*dt;spin*=.999267;
        if(points.at(-1).t<t-.031)write();
        continue;
      }
      let lo=0,hi=dt;
      for(let j=0;j<9;j++){
        const u=(lo+hi)*.5;
        if(y+u*(uy+.5*u*ay)>surface(x+u*(ux+.5*u*ax),d+u*(ud+.5*u*ad)))lo=u;
        else hi=u;
      }
      x+=hi*(ux+.5*hi*ax);d+=hi*(ud+.5*hi*ad);y=surface(x,d);t+=hi;
      ux+=ax*hi;ud+=ad*hi;uy+=ay*hi;
      write();
      if(!hits){carry=hypot(x-ox,d-od);bounceTime=t;}
      const lie=contact();
      if(hazard)return result();
      const [gx,gd]=grade(h,x,d),n=1/sqrt(1+gx*gx+gd*gd);
      const impact=max(0,(gx*ux+gd*ud-uy)*n);
      // Resolve the downward component against the terrain normal, then
      // dissipate energy from backspin, the turf and each successive hop.
      const softness=lie==='sand'?.22:lie==='rough'?.65:lie==='green'?.93:1;
      const tangential=softness*(hits?.718:.118+.011*c.roll);
      const rebound=softness*(hits?.285:.231+.005*c.roll);
      ux=(ux-gx*n*impact)*tangential-gx*n*impact*rebound;
      ud=(ud-gd*n*impact)*tangential-gd*n*impact*rebound;
      uy=(uy+n*impact)*tangential+n*impact*rebound;
      spin=0;hits++;
      if(impact*rebound<.68||lie==='sand')break;
    }
    // Solid sphere rolling down the local slope. Rolling resistance opposes
    // travel. Segment-to-cup distance also detects short, fast putts.
    for(let i=0;i<720&&t<20;i++){
      const lie=contact();if(hazard)break;
      const [gx,gd]=grade(h,x,d),brake=brakes[lie]||brakes.rough;
      const k=gravity*5/7/(1+gx*gx+gd*gd);
      const u=ux-gx*k*dt,v=ud-gd*k*dt;
      const vel=hypot(u,v),m=vel>0?max(0,1-brake*dt/vel):0;
      const dx=(ux+u*m)*dt*.5,dd=(ud+v*m)*dt*.5;
      if(deflect(dx,dd,0,true))continue;
      const r=clamp(((px-x)*dx+(pd-d)*dd)/max(1e-12,dx*dx+dd*dd),0,1);
      const miss=hypot(px-x-r*dx,pd-d-r*dd);
      if(vel<1.78&&miss<.054+.052*(1-vel/1.78)){
        x=px;d=pd;y=surface(x,d);t+=max(.036,miss/max(.55,vel));write();
        holed=true;break;
      }
      x+=dx;d+=dd;y=surface(x,d);t+=dt;ux=u*m;ud=v*m;
      if(t>points.at(-1).t+.031)write();
      if(m===0||vel<.022)break;
    }
    write();if(!holed)contact();
    return result();
  }
  function plan(h,b){
    const px=h.center(h.length),pd=h.length;
    const dx=px-b.x,dd=pd-b.d,dist=hypot(dx,dd),direct=atan2(dx,dd);
    const lie=h.lie(b.x,b.d),start=h.height(b.x,b.d),[wx,wd]=h.wind;
    const limit=range(h,b,last,1);
    if((lie==='green'&&dist<limit*1.08)||(dist<2.7&&lie==='fairway'&&h.green(b.x,b.d)<.8)){
      const [gx,gd]=grade(h,b.x+dx*.5,b.d+dd*.5);
      const breakAngle=(gx*cos(direct)-gd*sin(direct))*gravity*5/7;
      const rise=h.height(px,pd)-start;
      const flat=dist+rise*gravity*5/(7*greenBrake);
      return {idx:last,angle:direct+atan2(max(.019,.28-dist*.105)*breakAngle,greenBrake),
        power:clamp((flat+min(.39,.115*dist+.065)+max(0,h.green(b.x,b.d))*1.42)/clubs[last].carry,.002,1)};
    }
    const cap=idx=>(clubs[idx].carry+clubs[idx].roll)*efficiency(clubs[idx],lie);
    const first=lie==='tee'?0:lie==='fairway'?1:lie==='rough'?2:9;
    const maxRange=cap(first);
    const rise=h.height(px,pd)-start;
    const overCreek=(h.ponds?.length||0)>0;
    let tx=px,td=pd;
    // Leave a manageable wedge instead of a marginal long wood across water.
    if(dist+rise>maxRange*1.017||(overCreek&&dist+rise>maxRange*.925&&dist>195&&h.par===5)){
      let best=-Infinity;
      const remaining=min(dist*.86,max(0,dist-maxRange)>91?maxRange*.982:
        dist-min(103,max(36,dist*.40)));
      for(const f of [1,.93,.84,.72,.6]){
        const d=b.d+remaining*f*max(.42,dd/dist);
        for(const lateral of [0,.38,-.38,.67,-.67]){
          const x=h.center(d)+lateral*h.width(d);
          const length=hypot(x-b.x,d-b.d);
          if(length>maxRange*1.03)continue;
          const lieAt=h.lie(x,d);
          if(lieAt==='out'||lieAt==='water')continue;
          const sand=h.sand(x,d),water=h.water(x,d);
          const score=-hypot(px-x,pd-d)-abs(lateral)*14-max(0,7-sand)*8-max(0,12-water)*10-
            (lieAt==='rough'?25:0);
          if(score>best){best=score;tx=x;td=d;}
        }
      }
    }
    const angle=atan2(tx-b.x,td-b.d),length=hypot(tx-b.x,td-b.d);
    const along=sin(angle)*wx+cos(angle)*wd,cross=cos(angle)*wx-sin(angle)*wd;
    // Estimate a carry correction and leave a little of the wind to the player.
    const windScale=(length/180)**1.39;
    const target=max(.12,length+(h.height(tx,td)-start)*1.03-along*.37*windScale);
    let idx=first;
    while(idx<last-1&&cap(idx+1)>=target*1.006)idx++;
    const power=clamp(target/cap(idx),.002,1);
    return {idx,angle:angle-atan2(.11*cross*windScale,max(.2,length)),power};
  }
  function recommend(h,b){
    const planned=plan(h,b);
    if(!h.trees?.length||h.lie(b.x,b.d)!=='rough')return planned;
    // A trunk can block a long shot from deep rough. Try nearby lines, then
    // a short recovery toward the fairway. Never aim at the same dead end.
    const px=h.center(h.length),pd=h.length;
    const dist=hypot(px-b.x,pd-b.d),inward=atan2(h.center(b.d)-b.x,0);
    let best=-Infinity,choice=planned;
    function consider(shot){
      const {idx,angle,power}=shot;
      const {end,hazard,holed}=shoot(h,b,idx,angle,power);
      if(hazard)return false;
      const gain=dist-hypot(px-end.x,pd-end.d);
      const opening=abs(b.x-h.center(b.d))-abs(end.x-h.center(end.d));
      const score=gain+.36*opening;
      if(score>best){best=score;choice=shot;}
      return holed||gain>.56*min(dist,range(h,b,idx,power));
    }
    if(consider(planned))return planned;
    for(const delta of [.039,.088,.192,.35,.60,.91]){
      for(const s of [-1,1]){
        if(consider({...planned,angle:planned.angle+delta*s}))return choice;
      }
    }
    for(const delta of [0,.38,-.38,.83,-.83,1.35,-1.35]){
      consider({idx:11,angle:inward+delta,power:clamp(abs(h.center(b.d)-b.x)/55,.34,.97)});
    }
    return choice;
  }
  globalThis.GolfPhysics={clubs,shoot,recommend,range};
})();
