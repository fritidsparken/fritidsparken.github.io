/* Saltsjön. Static city districts are drawn in local batches. The boats,
   flags, lights and glitter in the ferry wakes run on the game clock. */
window.makeStockholm=function(scene,assets,fx){
  'use strict';
  const T=THREE,root=new T.Group(),culler=makeDistrictCuller();
  root.name='Stockholm • Saltsjön';scene.add(root);
  const V=(x,y,z)=>new T.Vector3(x,y,z),pi=Math.PI,tau=2*pi,sides=[-1,1];
  let seed=18970215;
  function random(){seed=(1664525*seed+1013904223)>>>0;return seed/4294967296}
  const ran=(a,b)=>a+(b-a)*random(),pick=a=>a[Math.floor(random()*a.length)];
  // A low-resolution occlusion field avoids extra shadow passes for the islands.
  const S=1024,shade=new Uint8Array(S*S),ao=new T.DataTexture(shade,S,S,T.RedFormat);
  ao.minFilter=ao.magFilter=T.LinearFilter;
  function shadow(x,z,w,d,h){
    const l=Math.max(0,Math.floor(S/2+(x-.5*w)/3)),r=Math.min(S,Math.ceil(S/2+(x+.5*w)/3));
    const a=Math.max(0,Math.floor(S/2+(z-.5*d)/3)),b=Math.min(S,Math.ceil(S/2+(z+.5*d)/3));
    for(let i=a;i<b;i++)for(let j=l;j<r;j++)shade[i*S+j]=Math.max(shade[i*S+j],h*2);
  }
  const mat=new T.ShaderMaterial({
    side:T.DoubleSide,
    uniforms:{atlas:{value:assets.sthlmWall||assets.parisWall},clouds:{value:assets.sky},shade:{value:ao},
      key:fx.sun,sunset:fx.lightDir,dusk:fx.dusk,clock:fx.time,quality:fx.quality},
    vertexShader:`
    attribute vec4 surface;
    varying vec4 style;
    varying vec2 U;varying vec3 P,N;
    uniform float clock;
    void main(){
      style=surface;U=uv;
      P=(modelMatrix*vec4(position,1.)).xyz;
      N=mat3(modelMatrix)*normal;
      if(surface.a==11.){
        P.z+=.185*uv.x*sin(clock*5.7+uv.x*10.+P.y*.56);
        P.y+=.072*uv.x*sin(clock*4.2+uv.x*7.);
      }
      gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
    }`,
    fragmentShader:`
    varying vec4 style;
    varying vec2 U;varying vec3 P,N;
    uniform sampler2D atlas,shade;
    uniform float dusk,clock,quality;
    uniform vec3 key;
    ${districtGlass}
    float noise2d(vec2 p){
      vec3 u=fract(vec3(p.xyx)*.1031);u+=dot(u,u.yzx+33.33);
      return fract((u.x+u.y)*u.z);
    }
    void main(){
      float id=floor(style.a+.5);
      vec3 view=P-cameraPosition;
      float d=max(.1,length(view));view/=d;
      vec3 col=style.rgb,n=normalize(N);
      float dark=1.,shine=.0,lamp=.0,windowMask=0.;
      vec2 tex=P.xz+.77*P.y*vec2(.842,1.3);
      if(id<4.){
        vec2 st=vec2(mod(id,2.),1.-floor(id*.5))*.5+.0035+fract(U)*.493;
        vec3 pic=textureGrad(atlas,st,dFdx(U)*.493,dFdy(U)*.493).rgb;
        windowMask=1.-smoothstep(.15,.359,dot(pic,vec3(.39,.46,.15)));
        col*=pic;
        col+=vec3(.052,.073,.105)*windowMask;
        float win=noise2d(floor(U*vec2(5.,4.))+floor(dot(P,n)+.5));
        lamp=windowMask*smoothstep(.95-.54*dusk,1.-.54*dusk,win)*dusk*.82;
        dark=.63+.37*smoothstep(0.,8.,P.y);
      }else if(id==4.){
        float seam=1.-smoothstep(.12,.48,fwidth(U.x));
        col*=.94+.08*noise2d(floor(U))+.19*seam*smoothstep(.79,.98,fract(U.x*1.6));
        vec2 r=abs(fract(U*vec2(.27,1.))-.5);
        if(n.y<.85&&r.x<.19&&r.y<.235){
          windowMask=1.-step(.158,r.x)-step(.193,r.y);
          col=mix(vec3(.78,.68,.5),vec3(.129,.185,.21),max(0.,windowMask));
          lamp=.67*dusk*max(0.,windowMask)*step(.66,noise2d(floor(U)));
        }
        shine=.23;
      }else if(id==6.||id==7.){
        float grain=noise2d(floor(tex*5.));
        col*=.86+grain*.19;
        if(id==6.){
          vec2 pos=vec2((P.x+P.z)*.58+floor(P.y*1.8)*.5,P.y*1.8);
          col*=.83+.24*noise2d(floor(pos))+.21*smoothstep(.07,.1,min(fract(pos).x,fract(pos).y));
        }else col*=.82+.27*noise2d(floor(tex*.17));
      }else if(id==8.){
        float leaf=noise2d(floor(tex*5.43)),heap=noise2d(floor(tex*.82));
        col*=.73+.46*leaf+.21*heap;
        col+=vec3(.165,.109,.025)*step(.81,leaf)*heap;
        dark=.82+.18*n.y;
      }else if(id==9.)lamp=.49+1.08*dusk;
      else if(id==10.){
        windowMask=1.;shine=.28;
        lamp=.3*dusk;
      }else if(id==11.){
        col=abs(U.y-.50)<.108||abs(U.x-.375)<.068?vec3(1.,.79,.084):vec3(.055,.34,.68);
        dark=1.+.14*sin(U.x*10.+clock*5.7+P.y*.56);
      }else if(id==12.){
        vec2 p=vec2(U.x,U.y*1.5+clock*2.);
        float foam=noise2d(floor(p*vec2(27.,13.)));
        if(foam<.21+U.y*.053+.15*sin(U.y*3.+clock))discard;
        col*=.75+.32*foam;shine=.19;
      }
      if(id<=8.&&abs(P.x)<1470.&&abs(P.z)<1470.){
        vec2 at=.5+(P.xz+n.xz*1.65)/3072.;
        float edge=texture2D(shade,at+key.xz*.0029).r*127.5;
        float deep=texture2D(shade,at+key.xz*.007).r*127.5;
        dark*=1.-.33*smoothstep(1.,9.,max(edge-3.,deep-9.)-P.y);
      }
      float direct=max(0.,dot(n,key))*(1.-dusk*.42);
      vec3 rgb=col*dark*(mix(vec3(.77,.74,.78),vec3(.47,.49,.59),dusk)+direct*vec3(.84,.59,.36));
      if(windowMask>.02&&d<790.&&quality>.5){
        vec3 ray=reflect(view,n);
        rgb+=reflectedSky(ray,dusk)*windowMask*(.39-.2*abs(dot(n,view)))*(1.-smoothstep(490.,790.,d));
      }
      rgb+=shine*pow(max(0.,dot(reflect(view,n),key)),22.)*vec3(1.,.72,.42);
      rgb+=vec3(1.,.61,.245)*lamp;
      float haze=1.-exp(-d*.000303-pow(d*.000639,2.));
      vec3 air=mix(vec3(.837,.682,.641),vec3(1.,.76,.535),pow(max(0.,dot(sunset,view)),10.));
      air*=mix(vec3(1.),vec3(.65,.62,.765),dusk);
      gl_FragColor=vec4(pow(max(vec3(.0),mix(rgb,air,haze)),vec3(2.2)),1.);
    }`
  });
  const stone=[.49,.47,.46],slate=[.27,.28,.32],silver=[.52,.62,.65],iron=[.16,.19,.23],
    brass=[.92,.67,.29],white=[1.,.991,.946],cream=[.94,.851,.674],brick=[.76,.365,.236],
    sand=[.8,.622,.428],teal=[.284,.499,.473],copper=[.23,.365,.337],coal=[.11,.117,.152],
    grass=[.39,.476,.201],pine=[.223,.366,.15],sky=[.35,.48,.56],windows=[.07,.119,.17],red=[.93,.19,.123];
  const roofs=[teal,copper,slate,iron,[.531,.248,.18],[.347,.335,.326]];
  const walls=[[1.24,1.08,.97],[1.08,.92,.79],[1.29,.89,.53],[1.17,.77,.62],[1.1,1.02,1.0],[1.05,1.02,.93]];
  const bright=(c,v)=>c.map(x=>v*x);
  let verts=[],idx=[];
  function flush(name,moving=false){
    if(!idx.length)return;
    const g=new T.BufferGeometry(),buf=new T.InterleavedBuffer(new Float32Array(verts),12);
    for(const [a,n,k] of [['position',3,0],['normal',3,3],['uv',2,6],['surface',4,8]])g.setAttribute(a,new T.InterleavedBufferAttribute(buf,n,k));
    g.setIndex(idx);const m=new T.Mesh(g,mat);m.name=name;root.add(m);
    verts=[];idx=[];if(!moving)culler.add(m);
    return m;
  }
  const A=V(0,0,0),B=V(0,0,0);
  function face(a,b,c,d,col,id=5,u=1,v=1,off=0){
    const n=A.subVectors(b,a).cross(B.subVectors(d,a)).normalize(),k=verts.length/12;
    const put=(p,x,y)=>verts.push(p.x,p.y,p.z,n.x,n.y,n.z,x+off,y,col[0],col[1],col[2],id);
    put(a,0,0);put(b,u,0);put(c,u,v);idx.push(k,k+1,k+2);
    if(c!==d){put(d,0,v);idx.push(k,k+2,k+3)}
  }
  function rect(x,y,z,w,d,rot=0){
    const c=Math.cos(rot),s=Math.sin(rot);
    return [[-1,1],[1,1],[1,-1],[-1,-1]].map(([i,k])=>V(x+(c*w*i+s*d*k)/2,y,z+(c*d*k-s*w*i)/2));
  }
  function hull(a,b,col,id=5,u=1,v=1,top=true){
    for(let j=0;j<a.length;j++){
      const n=(j+1)%a.length;
      const w=id===4?Math.hypot(a[n].x-a[j].x,a[n].z-a[j].z):id<4?Math.max(.4,Math.round(a[j].distanceTo(a[n])/3.2)*.2):u;
      face(a[j],a[n],b[n],b[j],col,id,w,v);
    }
    if(top)face(b[0],b[1],b[2],b[3],col);
  }
  function box(x,y,z,w,h,d,col,id=5,rot=0,cap=true){
    hull(rect(x,y,z,w,d,rot),rect(x,y+h,z,w,d,rot),col,id,1,id<4?Math.max(.25,Math.round(h/3.5)*.25):1,cap);
  }
  function drum(x,y,z,r,R,h,col,id=5,count=10){
    const ring=(y,r)=>Array.from({length:count},(_,i)=>V(x+Math.sin(tau*i/count)*r,y,z+Math.cos(tau*i/count)*r));
    const a=ring(y,r),b=ring(y+h,R);
    hull(a,b,col,id,1,1,false);
    if(R>.01)for(let i=2;i<count;i++)face(b[0],b[i-1],b[i],b[i],col);
  }
  function flag(x,y,z,w){
    box(x,y,z,.075,w*2.7,.075,white);
    for(let i=0;i<8;i++){
      const p=(j,k)=>V(x+w*j/8,y+w*(1.9+.625*k-.093*j/8),z);
      face(p(i,0),p(i+1,0),p(i+1,1),p(i,1),white,11,.125,1,i/8);
    }
  }
  function spire(x,y,z,r,h,c=teal){
    let a=0;
    for(const [b,r1,r2] of [[.06,1.1,1.05],[.16,.95,.56],[.19,.56,.63],[.28,.55,.49],[.325,.73,.67],[.39,.67,.42],[.94,.4,.037],[1.,.055,0]]){
      drum(x,y+h*a,z,r*r1,r*r2,(b-a)*h,a>=.94?brass:a===.19?iron:c,5,8);a=b;
    }
  }
  function house(x,y,z,w,h,d,rot=0,detail=true,c=pick(walls),roof=pick(roofs),id=Math.floor(random()*4)){
    box(x,y,z,w,h,d,c,id,rot,false);
    const rh=ran(3.2,6.1),a=rect(x,y+h,z,w+.59,d+.59,rot),b=rect(x,y+h+rh,z,w*.66,d*.245,rot);
    hull(a,b,roof,4);
    if(detail){
      box(x,y+h-.38,z,w+.36,.34,d+.36,cream,5,rot,false);
      box(x-.17*w*Math.cos(rot),y+h+rh-.48,z+.17*w*Math.sin(rot),1.6,1.71,1.6,brick,5,rot);
    }
    shadow(x,z,w,d,h+y+rh);
  }
  // Patchy summer crowns lit by the low evening sun. Lower skirt is darker.
  function tree(x,y,z,h,thick=false){
    const w=ran(.24,.43)*h,col=bright(pick([pine,grass,[.313,.417,.126],[.45,.49,.187]]),ran(.74,1.09));
    const n=thick?9:5;
    const ring=(Y,R)=>Array.from({length:n},(_,i)=>{
      const r=R*w*ran(.77,1.13);
      return V(x+r*Math.sin(tau*i/n),y+h*(Y+ran(-.07,.07)),z+r*Math.cos(tau*i/n));
    });
    const first=ring(.24,.66),middle=ring(.57,1.02),top=V(x+.12*w,y+h,z);
    if(thick)box(x,y,z,.33,.32*h,.33,iron);
    hull(first,middle,bright(col,.79),8,1,1,false);
    for(let i=0;i<n;i++)face(middle[i],middle[(i+1)%n],top,top,col,8);
    shadow(x,z,w*1.72,w*1.72,y+h*.89);
  }
  function island(x,z,w,d,y,col=grass,jitter=.1){
    const count=51,points=Array.from({length:count},(_,i)=>{
      const a=i*tau/count,r=1+jitter*(.36*Math.sin(7*a+1.33)+.45*Math.sin(3*a)+.19*random());
      return V(x+Math.sin(a)*r*w,y,z+Math.cos(a)*r*d);
    });
    const base=points.map(p=>V(p.x,-2.2,p.z)),c=V(x,y,z);
    hull(base,points,stone,6,1,1,false);
    for(let i=0;i<count;i++)face(points[i],points[(i+1)%count],c,c,col,7);
    return points;
  }
  // Slab, granite quay, rubber fenders and paired mooring posts.
  box(0,-2.89,-240.5,354,2.81,179,stone,6);
  box(0,-.255,-151,354,.16,.45,sand,6);
  for(let x=-174;x<=174;x+=5.8){
    if(Math.abs(x)<11)continue;
    box(x,-1.7,-150.83,.48,1.83,.43,iron);
    if(x%3>1)box(x,.12,-151.4,.51,.21,.51,brass);
    box(x,-.1,-151.4,.34,.34,.34,coal);
  }
  flush('Allmänna gränd • kaj');
  // Renaissance silhouette of Nordiska museet, two wings and four turrets.
  island(-297,-306,113,118,1.3,grass,.05);
  const mx=-297,mz=-284;
  box(mx,1.3,mz,137,24,27,[1.22,1.13,.97],1);
  box(mx,23,mz,139,2.4,28,sand);
  hull(rect(mx,25.4,mz,140,29),rect(mx,39,mz,127,7),slate,4);
  for(const s of sides){
    house(mx+58*s,1.3,mz+1,19,30,39,0,true,[1.27,1.16,.94],slate,1);
    for(const k of sides){
      const x=mx+66*s,z=mz+16*k;
      drum(x,1.3,z,3.98,3.78,31,sand);
      spire(x,32,z,4.2,21,iron);
    }
    for(let i=0;i<5;i++){
      const x=mx+s*(16+i*7.4);
      box(x,23,mz+14,4,5,2,cream);
      box(x,25,mz+15,2,2.8,.21,windows,10);
      drum(x,28,mz+14,3.1,.04,5,slate,5,4);
    }
  }
  box(mx,1.3,mz+5,23,38,33,[1.31,1.19,.95],1);
  box(mx,37,mz+5,24,2.6,34,cream);
  box(mx,1.3,mz+22,9,10,1,iron);
  spire(mx,39,mz+5,14,41,iron);
  shadow(mx,mz,130,28,40);
  for(let i=0;i<64;i++){
    const a=ran(0,tau);
    tree(mx+Math.sin(a)*ran(88,105),1.3,-306+Math.cos(a)*ran(80,105),ran(7,19),true);
  }
  // Hill on Kastellholmen, flagpole and red crenellated fort.
  island(-160,-47,59,61,1.02,grass);
  drum(-160,1,-47,45,19,12,grass,7,18);
  drum(-160,13,-47,13,13,13,brick,5,18);
  drum(-160,26,-47,13.2,13.5,1.7,cream,5,18);
  drum(-160,27.7,-47,13.7,13.7,.54,iron,5,18);
  for(let j=0;j<20;j++){
    const a=tau*j/20,x=-160+13*Math.sin(a),z=-47+13*Math.cos(a);
    box(x,28,z,1.85,1.14,1.04,brick,5,a);
    box(x,19.5,z,1.06,3.3,.52,iron,5,a);
  }
  flag(-160,28.28,-47,6.45);
  box(-160,10,-47,42,6,12,brick);
  for(let i=0;i<45;i++){
    const a=i*tau/45,r=ran(32,50);
    tree(-160+Math.sin(a)*r,1+Math.max(0,44-r)*.3,-47+Math.cos(a)*r,ran(7,15),true);
  }
  house(-126,1.02,-40,15,6,10,-.32,true,[1.35,1.14,.86],brick,0);
  house(-152,1.02,-91,20,6,10,.26,true,[1.21,.66,.54],iron,0);
  flush('Nordiska museet • Kastellet');
  // Djurgårdsstaden and the wooded heights of Skansen.
  for(const s of sides){
    island(s*268,-641,244,298,1.6,grass,.065);
    drum(s*259,1.59,-632,208,88,38,pine,7,28);
    for(let i=0;i<235;i++){
      const a=i*2.39,b=Math.sqrt(random());
      const x=Math.sin(a)*b*224,z=Math.cos(a)*b*274;
      const h=1.6+Math.min(38,Math.max(0,(208-Math.hypot(x,z))*.316));
      tree(x+259*s,h,-632+z,ran(11,28));
    }
    const tx=269*s;
    if(s===1){
      drum(tx,38,-635,9,6,93,stone,6,12);
      for(let j=0;j<3;j++){
        drum(tx,114+j*5.7,-635,16,15,4,slate,5,16);
        drum(tx,118+j*5.7,-635,14,14,1.85,cream,5,16);
      }
      drum(tx,131,-635,2.4,.4,35,red,5,8);
      box(tx,166,-635,1.4,1.7,1.4,brass,9);
    }
  }
  island(346,-268,158,134,1.2,grass,.035);
  for(let k=0;k<4;k++)for(let j=0;j<9;j++){
    house(232+27*j,1.2,-214-30*k,ran(14,24),ran(6,14),ran(9,17),-.07,true);
  }
  for(let j=0;j<72;j++){
    const a=tau*j/72;
    tree(346+Math.sin(a)*144,1.2,-268+Math.cos(a)*121,ran(8,19),true);
  }
  flush('Djurgården • Skansen');
  function church(x,y,z,scale,c){
    const l=scale;
    box(x,y,z,31*l,24*l,55*l,c,1);
    hull(rect(x,y+24*l,z,32*l,56*l),rect(x,y+34*l,z,5*l,51*l),copper,4);
    box(x,y,z-26*l,17*l,50*l,17*l,c,0);
    for(const i of [25,31,43,48])box(x,y+i*l,z-26*l,18*l,1.12*l,18*l,cream);
    spire(x,y+50*l,z-26*l,11*l,54*l);
  }
  // City blocks occupy islands rather than a single infinite ground plane.
  function district(name,x,z,w,d,y,gap,angle,detail,monument=0){
    island(x,z,w,d,y,[.547,.508,.47],.067);
    let id=0;
    for(let k=-Math.floor(d/gap);k<=d/gap;k++)for(let j=-Math.floor(w/gap);j<=w/gap;j++){
      const u=j*gap,v=k*gap;
      const X=u*Math.cos(angle)+v*Math.sin(angle),Z=v*Math.cos(angle)-u*Math.sin(angle);
      if(Math.hypot(X/(w-gap*.82),Z/(d-gap*.82))>.94)continue;
      if(monument&&Math.abs(u)<34&&Math.abs(v)<50)continue;
      if(random()<.085){tree(x+X,y,z+Z,21);continue}
      const wide=ran(.67,.946)*gap,depth=ran(.51,.87)*gap;
      house(x+X,y,z+Z,wide,ran(12,monument?25:32),depth,angle,detail&&id++%3===0);
    }
    for(let i=0;i<99;i++){
      const a=i*tau/99;
      const X=x+Math.sin(a)*(w-18),Z=z+Math.cos(a)*(d-18);
      if(i%4===0)box(X,y,Z,.36,5,.36,iron);
      if(i%4===0)box(X,y+5,Z,.79,.79,.79,cream,9);
      else if(random()<.79)tree(X,y,Z,ran(7,19));
    }
    if(monument)church(x,y,z,monument,[1.16,.79,.59]);
    flush(name);
  }
  district('Strandvägen',-697,-261,273,261,1.5,34,-.16,true,.87);
  district('Gamla stan',-421,233,238,187,1.8,24,.29,true,1.05);
  district('Södermalm',386,241,269,279,12,34,-.16,true,.83);
  district('Norrmalm',-899,238,178,204,3,44,.12,false);
  district('Vasastan',-553,753,446,276,6.5,44,.08,false,.71);
  district('Maria',448,758,374,207,7,36,-.23,false,.9);
  district('Kvarnholmen',857,-202,203,326,2,54,.36,false);
  // Distant irregular skyline. The cutoff is buried in distance haze.
  for(let i=0;i<43;i++){
    const a=i*tau/43,r=ran(1380,1750),w=ran(220,338);
    const x=Math.sin(a)*r,z=Math.cos(a)*r;
    if(Math.abs(x)<w+12)continue;
    island(x,z,w,w*.87,1.7,grass);
    drum(x,1.68,z,w*.84,w*.43,ran(23,66),pine,7,14);
    for(let j=0;j<15;j++){
      const p=ran(0,tau);
      box(x+w*.68*Math.sin(p),1.7,z+w*.68*Math.cos(p),ran(18,46),ran(18,65),ran(18,46),pick(walls),j%4);
    }
  }
  flush('Saltsjön • horisont');
  for(let i=0;i<80;i++)tree((i%2?1:-1)*ran(16,171),-.08,ran(-325,-297),ran(10,20));
  flush('Gröna Lund • trädridå');
  // Low granite arches and patinated iron footbridges thread the outer islands.
  function bridge(x,z,X,Z,h,w,count,from=h,to=h){
    const L=Math.hypot(X-x,Z-z),a=Math.atan2(z-Z,X-x),dx=(X-x)/L,dz=(Z-z)/L;
    const at=(d,k,y)=>V(x+d*dx-k*dz,y,z+d*dz+k*dx);
    box((x+X)/2,h-.45,(z+Z)/2,L,.45,w,stone,6,a);
    for(const k of sides){
      const p=at(L/2,k*w*.49,h);
      box(p.x,h+.85,p.z,L,.1,.13,copper,5,a);
      box(p.x,h-.62,p.z,L,.64,.18,cream,5,a);
      for(let j=0;j<=L;j+=4){
        const q=at(j,k*w*.49,h);
        box(q.x,h,q.z,.125,.86,.12,iron,5,a);
      }
    }
    for(const s of sides){
      const road=s<0?from:to;if(h-road<.1)continue;
      const a=s<0?0:L,b=a+s*5.7*(h-road);
      const p=at(a,-w/2,h),q=at(a,w/2,h),r=at(b,w/2,road),t=at(b,-w/2,road);
      face(q,p,t,r,stone,6);
      face(p,p.clone().setY(.01),t.clone().setY(.01),t,stone,6);
      face(q,q.clone().setY(.01),r.clone().setY(.01),r,stone,6);
    }
    const l=L/count;
    for(let i=0;i<=count;i++){
      const p=at(i*l,0,h);
      box(p.x,-2,p.z,2.4,h+1.9,w+.61,stone,6,a);
      for(const k of sides){
        const q=at(i*l,k*w*.49,h);
        box(q.x,h,q.z,.16,3.8,.16,iron);
        box(q.x,h+3.8,q.z,.49,.59,.49,cream,9);
        if(i===count)continue;
        const arc=j=>at((i+j/10)*l,k*w*.47,h-.64-1.44*Math.pow((j-5)/5,2));
        for(let j=0;j<10;j++)face(arc(j),arc(j+1),arc(j+1).setY(h-.41),arc(j).setY(h-.41),sand,6);
      }
    }
  }
  bridge(-193,-24,-321,104,2.25,8,6);
  bridge(-714,164,-540,271,3.2,15,7);
  bridge(-595,-65,-544,112,3.1,14,7);
  bridge(-386,-278,-471,-278,2.19,12,4);
  bridge(363,-149,368,-10,12.41,12,8,1.22);
  bridge(384,479,379,588,12.52,16,6,12.52,7.02);
  flush('Broar över Strömmen');
  // Distinctive white masts, booms and rigging clustered along the marina.
  function sloop(x,z,l){
    const ring=(y,w)=>[[-.45,.09],[.24,.13],[.52,0],[.24,-.13],[-.45,-.09]].map(([u,v])=>V(x+u*l,y,z+v*l*w));
    const deck=ring(.24,1);
    hull(ring(-1.3,.73),ring(-.12,.97),white,5,1,1,false);
    hull(ring(-.12,.97),deck,pick([iron,teal,brick,slate]),5,1,1,false);
    for(let j=2;j<deck.length;j++)face(deck[0],deck[j-1],deck[j],deck[j],white);
    box(x,.24,z,l*.51,.75,l*.147,white);
    box(x,.49,z,l*.45,.286,l*.151,windows,10);
    box(x,.99,z,.123,l*1.35,.123,silver);
    box(x-l*.19,2.44,z,l*.38,.163,.15,cream);
    for(const k of sides){
      const t=V(x,1.35*l,z),b=V(x+.435*l*k,.33,z);
      face(b,b.clone().add(V(.047,0,0)),t.clone().add(V(.047,0,0)),t,iron);
    }
  }
  for(let i=0;i<17;i++)sloop(-247-i*6.1,-140+Math.cos(i*.83)*3,ran(7,14));
  for(let i=0;i<9;i++)sloop(257+i*5.6,-112+Math.cos(i*.76)*4,ran(8,15));
  box(-296,-1,-150,131,1.05,2.5,sand);
  box(277,-1,-121,76,1.05,2.4,sand);
  flush('Gästhamnar');
  // Double-ended harbour ferries, striped funnels, folding gates and wakes.
  function ferry(blue){
    const trim=blue?[.112,.294,.441]:[.86,.576,.16];
    const keel=[[-15,0],[-13,2.4],[-9,3.8],[9,3.8],[13,2.4],[15,0],[13,-2.4],[9,-3.8],[-9,-3.8],[-13,-2.4]];
    function level(y,s){return keel.map(([x,z])=>V(x*s,y,z*s))}
    const deck=level(1.6,1);
    hull(level(-1,.87),level(.62,1),iron,5,1,1,false);
    hull(level(.62,1),deck,white,5,1,1,false);
    for(let i=2;i<deck.length;i++)face(deck[0],deck[i-1],deck[i],deck[i],sand);
    box(0,1.58,0,20,2.82,6.53,white);
    box(0,4.4,0,21,.19,7.11,trim);
    box(5.62,4.59,0,5.64,2.51,5.2,white);
    box(5.62,7.10,0,6.07,.23,5.54,white);
    box(5.62,5.51,0,5.72,1.21,5.32,windows,10);
    for(const s of sides){
      for(let j=0;j<12;j++)box(j*1.52-8.37,2.27,3.28*s,1.28,1.58,.073,windows,10);
      for(let j=0;j<5;j++)box(j*1.35+2.9,5.51,2.67*s,.083,1.22,.07,white);
      for(let j=0;j<10;j++)box(j*1.48-9.75,4.59,3.32*s,.067,1,.065,white);
      box(-3.2,5.59,3.32*s,13.16,.08,.08,white);
      box(0,.64,s*3.84,18,.21,.23,coal);
      for(let j=0;j<6;j++)box(-8+3*j,.14,3.95*s,.3,1.4,.28,iron);
      box(10*s,2.25,0,.074,1.56,5.17,windows,10);
      for(let j=0;j<4;j++)box(10.08*s,2.25,j*1.68-2.52,.083,1.56,.082,white);
    }
    drum(-1.4,4.59,0,.9,.93,2.55,trim);
    drum(-1.4,7.14,0,.93,.97,.56,iron);
    flag(-9.51,4.59,0,1.27);
    box(5.41,7.33,0,.13,2.72,.13,white);
    box(5.41,9.96,0,1.32,.19,.16,brass,9);
    for(const s of sides){
      face(V(12,0,3.5*s),V(12,0,4*s),V(-23,0,7*s),V(-23,0,5*s),white,12,1,10);
      face(V(-12,0,1.9*s),V(-12,0,.19*s),V(-30,0,.1*s),V(-30,0,4*s),white,12,1,10);
    }
    return flush(blue?'Djurgårdsfärjan':'Waxholmsbåt',true);
  }
  const fleet=[ferry(true),ferry(false)];
  // Low-angle occlusion from the boardwalk façades and ride towers.
  for(const block of [[34,-195,8,8,112],[-60,-192,8,8,86],[-27,-229,6,6,78],
    [-37,-162,48,13,16],[-79,-166,33,17,14],[-149,-165,37,16,14],
    [41,-163,39,13,15],[130,-167,38,14,16]])shadow(...block);
  ao.needsUpdate=true;
  return {update(time,camera){
    culler.update(camera);
    for(let i=0;i<2;i++){
      const m=fleet[i],a=time*(i?.049:.058)+(i?-1.26:-1.91),s=i?-1:1;
      const X=i?22:49,Z=i?91:84;
      m.position.set(s*(i?65:98)+X*Math.cos(a),-.83+.038*Math.sin(time*1.52+i),-18+Z*Math.sin(a));
      m.rotation.set(.013*Math.sin(time*1.69+i),Math.atan2(-Z*Math.cos(a),-X*Math.sin(a)),.008*Math.cos(a+time*1.41),'YXZ');
    }
  }};
};
