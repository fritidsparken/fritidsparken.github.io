/* Paris • Champ de Mars and the Seine. World units are metres, Y up. */
window.makeParis=function(scene,assets,fx){
  'use strict';
  const T=THREE, city=new T.Group(),V=(x,y,z)=>new T.Vector3(x,y,z),pi=Math.PI;
  city.name='Paris · Champ de Mars';scene.add(city);
  const culler=makeDistrictCuller();
  let seed=18671889;
  function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  const ran=(a,b)=>a+rand()*(b-a),pick=a=>a[Math.floor(rand()*a.length)],sg=[-1,1];
  const W=fx.quality.value===0?1536:2304,R=1536,K=W/(2*R);
  const c=document.createElement('canvas');c.width=c.height=W;
  const ctx=c.getContext('2d',{alpha:false,willReadFrequently:true});
  ctx.setTransform(K,0,0,K,W*.5,W*.5);
  function rect(x,z,w,d,col){ctx.fillStyle=col;ctx.fillRect(x,z,w,d)}
  function line(x,z,X,Z,w,col){ctx.strokeStyle=col;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(x,z);ctx.lineTo(X,Z);ctx.stroke()}
  function disc(x,z,r,col){ctx.fillStyle=col;ctx.beginPath();ctx.arc(x,z,r,0,pi*2);ctx.fill()}
  rect(-R,-R,2*R,2*R,'#575059');
  const field=new Uint8Array(R*R),relief=new T.DataTexture(field,R,R,T.RedFormat,T.UnsignedByteType);
  relief.minFilter=relief.magFilter=T.LinearFilter;
  function shadow(x,z,h,w,d){
    const l=Math.max(0,Math.floor((x-w*.5+R)*.5)),r=Math.min(R,Math.ceil((x+w*.5+R)*.5));
    const a=Math.max(0,Math.floor((z-d*.5+R)*.5)),b=Math.min(R,Math.ceil((z+d*.5+R)*.5));
    for(let i=a;i<b;i++)for(let j=l;j<r;j++)field[i*R+j]=Math.max(field[i*R+j],h/2);
  }
  const plan=new T.CanvasTexture(c);plan.anisotropy=4;
  const atlas=assets.parisWall||assets.walls;
  const mat=new T.ShaderMaterial({
    side:T.DoubleSide,
    uniforms:{atlas:{value:atlas},plan:{value:plan},shade:{value:relief},dusk:fx.dusk,sun:fx.sun,key:fx.lightDir,clock:fx.time,
      clouds:{value:assets.sky},sunset:fx.lightDir,quality:fx.quality},
    vertexShader:`
    attribute vec4 surface;
    varying vec4 style;
    varying vec3 P,N;
    varying vec2 U;
    void main(){
      P=(modelMatrix*vec4(position,1.)).xyz;N=normal;style=surface;U=uv;
      gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
    }`,
    fragmentShader:`
    varying vec4 style;
    varying vec3 P,N;
    varying vec2 U;
    uniform sampler2D atlas,plan,shade;
    uniform vec3 sun,key;
    ${districtGlass}
    uniform float dusk,clock,quality;
    float hash(vec2 p){vec3 u=fract(vec3(p.xyx)*.1031);u+=dot(u,u.yzx+33.33);return fract((u.x+u.y)*u.z);}
    void main(){
      vec3 v=P-cameraPosition;
      float d=max(.01,length(v));v/=d;
      vec3 n=normalize(N);
      float id=floor(style.a+.5);
      vec3 col=style.rgb;
      float lamps=0.,shine=0.;
      vec3 indirect=vec3(0.);
      vec2 uv=P.xz/3072.+.5;
      float outer=smoothstep(.467,.5,max(abs(uv.x-.5),abs(uv.y-.5)));
      if(id<3.5){
        vec2 st=vec2(mod(id,2.),1.-floor(id*.5))*.5+.004+fract(U)*.492;
        vec3 pic=textureGrad(atlas,st,dFdx(U)*.492,dFdy(U)*.492).rgb;
        float glass=1.-smoothstep(.175,.38,dot(pic,vec3(.39,.46,.15)));
        float win=hash(floor(U*vec2(5.,4.))+floor(dot(P,n)+.5));
        lamps=glass*smoothstep(.95-.54*dusk,1.-.54*dusk,win)*dusk*.59;
        col*=pic;
        col+=vec3(.064,.071,.122)*glass;
        float closeDetail=1.-smoothstep(175.,515.,d);
        float edge=1.-smoothstep(.07,.37,fwidth(U.y*4.));
        float trim=smoothstep(.72,.97,fract(U.y*4.));
        col*=1.-trim*.17*edge;
        if(quality>.5&&closeDetail>0.){
          // A moving sky reflection in recessed panes and the directional
          // edge of a moulding. The derivative fades at subpixel sizes.
          vec3 ray=reflect(v,n);
          ray.x+=.025*(win-.5);
          float rake=1.-abs(dot(n,v));
          indirect+=reflectedSky(ray,dusk)*glass*closeDetail*(.27+.29*rake*rake);
          float lightEdge=clamp(dFdx(pic.g)-dFdy(pic.g),-.36,.36);
          col*=1.+lightEdge*.49*edge;
        }
      }else if(id==4.){
        float slope=1.-smoothstep(.1,.45,fwidth(U.x));
        col*=.94+slope*.17*smoothstep(.79,.98,fract(U.x*1.6));
        col*=.94+.08*hash(floor(U*vec2(1.6,.5)));
        vec2 f=abs(fract(U*vec2(.34,1.))-.5);
        if(f.x<.245&&f.y<.29&&n.y<.89&&d<580.){
          col=mix(vec3(.12,.12,.17),vec3(.83,.71,.52),step(.177,f.x)+step(.229,f.y)*step(f.x,.176));
          if(f.x<.177&&f.y<.229)lamps=dusk*step(.71,hash(floor(U*vec2(.34,1.))));
        }
        shine=.11;
      }else if(id==6.||id==7.){
        float flood=.5+.5*cos(P.y*.104);
        float rim=1.-abs(dot(n,v));
        float glint=max(0.,dot(v,key));
        shine=.63;
        lamps=(.061+.37*dusk)*(.38+.62*flood)+(id==7.?.37+.375*dusk:0.);
        // Warm grazing highlights on the exposed wrought-iron trusses.
        indirect+=vec3(1.,.616,.274)*rim*rim*(.12+.36*pow(glint,4.));
        col*=.83+.28*max(0.,dot(n,key))+.07*abs(n.y);
      }else if(id==8.)lamps=.82;
      else if(id==9.){
        vec2 st=P.xz+P.yy*vec2(.31,1.13);
        float leaf=hash(floor(st*5.23)),clump=hash(floor(st*.89));
        col*=.62+.59*leaf+.21*clump;
        col+=vec3(.125,.107,.026)*step(.84,leaf)*clump;
      }else if(id==10.){
        col=mix(texture2D(plan,vec2(uv.x,1.-uv.y)).rgb,vec3(.39,.36,.38),outer);
        vec2 pixel=fwidth(P.xz);
        float detail=1.-smoothstep(.10,.59,max(pixel.x,pixel.y));
        col*=1.+.11*(hash(floor(P.xz*2.35))-.5)*detail;
        if(detail>.01&&quality>.5){
          vec2 pos=P.xz;
          float grit=hash(floor(pos*26.));
          float pebble=hash(floor(pos*7.));
          col*=1.+detail*((grit-.5)*.136+(pebble-.5)*.084);
          if(P.z< -174.&&P.z> -658.&&abs(P.x)<10.){
            // Narrow stone edging and a worn ochre gravel promenade.
            float margin=9.6-abs(P.x);
            float border=1.-smoothstep(.02,.07,abs(margin));
            col=mix(col,vec3(.95,.86,.72),.6*border*detail);
            col*=.963+.048*smoothstep(.08,1.3,abs(P.x));
          }
        }
        if(abs(P.z+902.)<49.&&col.b>col.r+.08){
          float wave=sin(P.z*4.3+2.*sin(P.x*.17+clock)+clock*1.3);
          col+=.048*wave+.105*pow(max(0.,wave),6.);
          shine=.55;
        }
      }
      float projected=texture2D(shade,uv+n.xz*.00083).r*510.;
      float shadeMix=smoothstep(.9,4.2,projected-P.y)*(1.-outer);
      if(id==6.||id==7.||id==8.)shadeMix=0.;
      float direct=max(0.,dot(n,sun))*(1.-shadeMix*.92);
      float low=id>=9.?1.:.64+.36*smoothstep(0.,9.,P.y);
      vec3 ambient=mix(vec3(.68,.65,.71),vec3(.42,.42,.55),dusk);
      vec3 rgb=col*low*(ambient+vec3(1.,.72,.4)*direct*(1.-.32*dusk));
      rgb+=shine*pow(max(0.,dot(reflect(v,n),sun)),28.)*vec3(1.,.78,.41);
      rgb+=vec3(1.,.645,.25)*lamps+indirect;
      float toward=max(dot(key,v),0.);
      float haze=1.-exp(-d*.000283-pow(d*.000555,2.));
      if(id==6.||id==7.)haze*=.48;
      vec3 air=mix(vec3(.863,.704,.652),vec3(1.,.78,.55),pow(toward,12.));
      air*=mix(vec3(1.),vec3(.72,.64,.78),dusk);
      rgb=mix(rgb,air,haze);
      gl_FragColor=vec4(pow(max(rgb,vec3(.0)),vec3(2.2)),1.);
    }`
  });
  let data=[],idx=[];
  function flush(name,moving=false){
    if(!idx.length)return;
    const g=new T.BufferGeometry(),buf=new T.InterleavedBuffer(new Float32Array(data),12);
    for(const [a,n,k] of [['position',3,0],['normal',3,3],['uv',2,6],['surface',4,8]])g.setAttribute(a,new T.InterleavedBufferAttribute(buf,n,k));
    g.setIndex(idx);const m=new T.Mesh(g,mat);m.name=name;city.add(m);
    data=[];idx=[];
    if(!moving)culler.add(m);
    return m;
  }
  const A=V(0,0,0),B=V(0,0,0);
  function quad(a,b,c,d,col,id=5,u=1,v=1){
    const n=A.subVectors(b,a).cross(B.subVectors(d,a)).normalize(),off=data.length/12;
    function put(p,x,y){data.push(p.x,p.y,p.z,n.x,n.y,n.z,x,y,col[0],col[1],col[2],id)}
    put(a,0,0);put(b,u,0);put(c,u,v);
    idx.push(off,off+1,off+2);
    if(c!==d){put(d,0,v);idx.push(off,off+2,off+3)}
  }
  const cream=[.89,.8,.69],ochre=[.58,.38,.26],iron=[.25,.182,.171],bronze=[.42,.292,.2],gilt=[.89,.66,.29],slate=[.335,.363,.415],glass=[.23,.31,.38];
  function box(x,y,z,w,h,d,col,id=5){
    const r=w*.5,t=d*.5,a=V(x-r,y,z+t),b=V(x+r,y,z+t),c=V(x+r,y,z-t),e=V(x-r,y,z-t);
    const l=a.clone().setY(y+h),m=b.clone().setY(y+h),n=c.clone().setY(y+h),p=e.clone().setY(y+h);
    quad(a,b,m,l,col,id);quad(b,c,n,m,col,id);quad(c,e,p,n,col,id);quad(e,a,l,p,col,id);quad(l,m,n,p,col,id);
  }
  function drum(x,y,z,r,R,h,col,id=5,steps=16){
    for(let j=0;j<steps;j++){
      const seg=(i,H,r)=>V(x+Math.sin(2*pi*i/steps)*r,H,z+Math.cos(2*pi*i/steps)*r);
      quad(seg(j,y,r),seg(j+1,y,r),seg(j+1,y+h,R),seg(j,y+h,R),col,id);
    }
  }
  // Formal gardens in continuation of the playable central park.
  rect(-110,-841,220,667,'#b99f7b');
  for(const s of sg){
    const x=s>0?10:-106;
    rect(x,-654,96,480,'#778238');
    rect(s*64-3,-655,6,481,'#d7bd93');
    rect(s*97-4,-655,8,481,'#c7a87c');
    rect(s*28-3,-658,6,484,'#c7a87c');
    for(let z=-632;z< -184;z+=90){
      line(10*s,z,105*s,z+58,4.5,'#caaa84');
      line(10*s,z+58,105*s,z,4.5,'#caaa84');
      disc(s*57.5,z+29,9,'#b59a79');disc(s*57.5,z+29,6,'#769397');
      line(10*s,z+73,108*s,z+73,5,'#d4b28a');
      rect(13*s-(s<0?8:0),z+2,8,59,'#475e2d');
    }
    for(let z=-794;z<-660;z+=18)disc(s*91,z,13,'#6d752f');
  }
  for(const r of [81,70,38,28]){ctx.lineWidth=1.6;ctx.strokeStyle='#896f5c';ctx.beginPath();ctx.arc(0,-735,r,0,2*pi);ctx.stroke()}
  // Match the park boundary exactly. Smaller triangles retain road depth
  // precision when seen at a grazing angle from the moving swing.
  const grid=(radius)=>[-3600,-1760,-880,-640,-448,-320,-radius,0,radius,320,448,640,880,1760,3600];
  const xs=grid(110),zs=grid(174);
  for(let i=1;i<xs.length;i++)for(let j=1;j<zs.length;j++){
    const a=xs[i-1],b=xs[i],c=zs[j-1],d=zs[j];
    if(a>=-110&&b<=110&&c>=-174&&d<=174)continue;
    quad(V(a,-.06,d),V(b,-.06,d),V(b,-.06,c),V(a,-.06,c),cream,10);
  }
  flush('Les rues de Paris');
  // The four legs are tapered box trusses. Their inside chords remain
  // separate up to the second terrace; the upper shaft is hollow too.
  const Z=-735, lamps=[];
  const point=(x,y,z)=>V(x,y,Z+z);
  function bulb(p,power=1){lamps.push(p.x,p.y,p.z,power,rand()*130)}
  function beam(a,b,w,col=iron,id=6){
    const t=b.clone().sub(a).normalize(),u=t.clone().cross(Math.abs(t.y)>.93?V(0,0,1):V(0,1,0)).normalize().multiplyScalar(w*.5);
    const v=t.clone().cross(u);
    function ring(p){return [p.clone().add(u).add(v),p.clone().sub(u).add(v),p.clone().sub(u).sub(v),p.clone().add(u).sub(v)]}
    const p=ring(a),q=ring(b);
    for(let i=0;i<4;i++){const j=(i+1)%4;quad(p[i],p[j],q[j],q[i],col,id)}
    if(a.y<200&&b.y<200&&id===6&&w>.49)
      line(a.x-a.y*1.52,a.z+a.y*2.1,b.x-b.y*1.52,b.z+b.y*2.1,w*1.35,'#31233364');
  }
  function face(i,x,y,d){
    return i===0?point(x,y,d):i===1?point(d,y,-x):i===2?point(-x,y,-d):point(-d,y,x);
  }
  function truss(a,b,c,d,w,thin){
    beam(a,c,w);beam(b,d,w,bronze);
    beam(d,c,w*1.5,iron);
    if(!thin){
      const p=a.clone().lerp(c,.5);
      beam(a.clone().lerp(b,.5),p,w*.56,bronze);
      beam(d.clone().lerp(c,.5),p,w*.56,bronze);
      bulb(p,.9);
    }
  }
  // Outside and inside half-widths at the principal panel joints.
  const legs=[[4,61,38],[13,56.2,34.4],[22,51.7,30.9],[31,47.3,27.7],[40,43.2,24.3],[49,39.1,21.5],[58,35.6,18.9],[68,32,16.9],[78,28.8,14.4],[88,26.1,12],[98,23.4,9.3],[108,21.2,7.1],[116,19.5,5.9]];
  for(const sx of sg)for(const sz of sg){
    box(sx*49.7,0,Z+sz*49.7,26.8,4.2,26.8,[.65,.53,.42]);
    box(sx*49.7,4.2,Z+sz*49.7,25.2,.95,25.2,iron,6);
    let old;
    for(const [y,o,i] of legs){
      const p=[point(sx*o,y,sz*o),point(sx*i,y,sz*o),point(sx*i,y,sz*i),point(sx*o,y,sz*i)];
      if(old)for(let k=0;k<4;k++){
        const j=(k+1)%4;
        beam(old[k],p[k],y<61?2.36:1.75,bronze);
        truss(old[k],old[j],p[j],p[k],y<60?.85:.69,k===1||k===2);
        if(k===0||k===2)bulb(p[k],1.45);
      }
      old=p;
    }
  }
  // Arches follow the splay of the inclined lower pylons.
  for(let f=0;f<4;f++){
    let lo,hi;
    for(let j=0;j<=32;j++){
      const a=pi*(.084+.832*j/32);
      const H=8.5+32.7*Math.sin(a),x=-39.7*Math.cos(a);
      const p=face(f,x,H,58.4-.382*H),q=face(f,1.02*x,H+2.18,57.4-.382*H);
      if(lo){beam(lo,p,1.53,bronze);beam(hi,q,.76,iron);beam(lo,q,.52,iron)}
      if(j%2===0&&Math.abs(x)<32.7){
        beam(q,face(f,x*.93,54,36),.79,iron);
        bulb(p,.85);
      }
      lo=p;hi=q;
    }
  }
  function deck(y,w,h){
    const d=w/2;
    box(0,y,Z,w,h,w,iron,6);
    box(0,y-.26,Z,w+.89,.79,w+.89,bronze,6);
    box(0,y+h-.28,Z,w+1,.49,w+1,gilt,7);
    box(0,y+h+.32,Z,w-.15,.37,w-.15,iron,6);
    for(let i=0;i<4;i++){
      const n=Math.floor(w/2.5);
      for(let j=0;j<n;j++){
        const x=-d+j*w/n;
        const P=(u,v)=>face(i,u,v,d+.08);
        quad(P(x+.33,y+.87),P(x+w/n-.28,y+.87),P(x+w/n-.28,y+h-.6),P(x+.33,y+h-.6),j%3===0?bronze:glass,j%3===0?7:5);
        beam(P(x,y+h),P(x,y+h+1.5),.22,iron);bulb(P(x,y+h),.91);
      }
      beam(face(i,-d,y+h+1.6,d),face(i,d,y+h+1.6,d),.27,bronze);
      for(let j=0;j<12;j++){
        const l=-d+j*w/12,r=l+w/12;
        beam(face(i,l,y-.3,d),face(i,(l+r)*.5,y-3,d+.8),.63,iron);
        beam(face(i,r,y-.3,d),face(i,(l+r)*.5,y-3,d+.8),.63,bronze);
      }
      beam(face(i,-d,y-3,d+.8),face(i,d,y-3,d+.8),.82,iron);
    }
  }
  deck(54,73,4.3);deck(112,42,4.2);deck(118,38.2,3.8);
  const shaft=[[120,18.5],[130,16.8],[140,15],[150,13.55],[160,12.3],[170,11.19],[180,10.22],[190,9.31],[200,8.52],[210,7.95],[220,7.4],[230,6.99],[240,6.6],[250,6.3],[260,6],[270,5.8],[278,5.6]];
  for(let f=0;f<4;f++){
    for(let j=1;j<shaft.length;j++){
      const [a,p]=shaft[j-1],[b,q]=shaft[j];
      const P=(k,t,h)=>face(f,k*t,h,t);
      beam(P(-1,p,a),P(-1,q,b),a<165?1.66:1.31,bronze);
      const m=a<157?.24:0;
      if(m){
        for(const s of sg){
          beam(P(s*m,p,a),P(s*m,q,b),1.01,iron);
          truss(P(s*m,p,a),P(s,p,a),P(s,q,b),P(s*m,q,b),.62,true);
        }
      } else truss(P(-1,p,a),P(1,p,a),P(1,q,b),P(-1,q,b),.74,false);
      bulb(P(-1,p,a),1.16);
      if(j%2===0)beam(P(-1,q,b-.72),P(1,q,b-.72),.4,bronze);
    }
  }
  box(0,121,Z,3.25,155,3.25,iron,6);
  deck(274.5,18.5,4.8);deck(280.4,16.6,3.6);
  drum(0,284.5,Z,7,5.8,4.5,bronze,6);
  drum(0,289,Z,6,3.9,4.5,gilt,7);
  drum(0,293.5,Z,4.6,2.46,4.4,iron,6);
  drum(0,297.9,Z,2.4,1.31,13,iron,6);
  drum(0,310.9,Z,1.22,.58,19.1,bronze,6);
  for(const y of [297,301,305,309,313,319,325,330]){
    const r=y<310?2.6:1;
    drum(0,y-.37,Z,r,r,.37,gilt,7,8);bulb(point(0,y,0),y>325?3:1.6);
  }
  flush('Tour Eiffel · 330 m');
  // The two lifts ascend the inclined western and eastern piers. Each
  // carriage is a rigid batch, so only two positions move each frame.
  const lifts=[];
  for(const s of sg){
    let prev;
    for(const [y,o,i] of legs){
      const d=(o+i)*.5,p=point(s*d,y,d);
      if(prev)beam(prev,p,1.32,iron);
      prev=p;
    }
  }
  flush('Rails inclinés');
  box(0,-2.36,0,4.24,4.73,3.8,[.76,.238,.084],6);
  for(const level of [-2.03,.22]){
    box(0,level,0,4.3,1.68,3.92,glass);
    box(0,level+1.6,0,4.39,.14,4.03,gilt,7);
  }
  for(const side of sg)box(side*.78,-2.33,0,.2,4.87,4.02,iron,6);
  const cabin=flush('Ascenseur est',true),west=cabin.clone();
  west.name='Ascenseur ouest';city.add(west);lifts.push(cabin,west);
  const points=new T.BufferGeometry(),pb=new T.InterleavedBuffer(new Float32Array(lamps),5);
  points.setAttribute('position',new T.InterleavedBufferAttribute(pb,3,0));
  points.setAttribute('lamp',new T.InterleavedBufferAttribute(pb,2,3));
  const dots=new T.Points(points,new T.ShaderMaterial({
    transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    uniforms:{clock:fx.time,dusk:fx.dusk},
    vertexShader:`attribute vec2 lamp;uniform float clock,dusk;varying float strength;
    void main(){
      vec4 p=modelViewMatrix*vec4(position,1.);
      gl_Position=projectionMatrix*p;
      float flash=pow(max(0.,cos(clock*(3.+fract(lamp.y)*5.)+lamp.y)),28.);
      gl_PointSize=clamp(2400.*lamp.x*(1.+flash)/max(10.,-p.z),1.4,11.);
      strength=(.13+flash*.72)*(.3+dusk);
    }`,
    fragmentShader:`varying float strength;
    void main(){
      float r=length(gl_PointCoord-.5)*2.;
      gl_FragColor=vec4(vec3(1.,.58,.22),strength*(1.-smoothstep(.01,1.,r)));
    }`
  }));
  dots.name='Illuminations';city.add(dots);
  function canopy(x,y,z,r,tint,salt){
    const n=8,phase=salt*2.77;
    function ring(level,radius){
      return Array.from({length:n},(_,i)=>{
        const a=phase+i*2*pi/n,off=radius*(1+.147*Math.sin(a*4+level*3+salt));
        return V(x+r*off*Math.sin(a),y+r*(level+.082*Math.cos(a*3+phase)),z+r*off*Math.cos(a));
      });
    }
    let b=ring(-.72,.22);
    for(const [h,w] of [[-.35,.92],[.3,1],[.77,.68],[1.04,.002]]){
      const top=ring(h,w);
      for(let j=0;j<n;j++){
        const k=(j+1)%n,f=.89+.16*h+.1*Math.sin(j*3.4+phase);
        quad(b[j],b[k],top[k],top[j],tint.map(a=>a*f),9);
      }
      b=top;
    }
  }
  function courtyard(center,width,depth){
    const x=center.x,z=center.z,W=width*.75,D=depth*.74;
    rect(x-W/2,z-D/2,W,D,'#b19b7d');
    if(rand()<.64){
      rect(x-W/2+2,z-D/2+2,W-4,D-4,pick(['#657046','#758041','#807d41']));
      line(x-W/2,z-D/2,x+W/2,z+D/2,2.4,'#c7ab82');
      line(x+W/2,z-D/2,x-W/2,z+D/2,2.4,'#c7ab82');
      disc(x,z,4.7,'#d7c096');
      if(rand()<.44)disc(x,z,3.8,'#57787d');
      for(const s of sg)for(const e of sg){
        const u=x+W*.34*s,v=z+D*.32*e;
        box(u,.1,v,1,5,1,ochre);
        disc(u-6,v+5,4.8,'#25302985');
        canopy(u,6.1,v,ran(3.2,5.6),[.34,.425,.17],ran(1,8));
      }
    }else{
      const H=ran(7,13);
      box(x,0,z,W*.93,H,11,[.86,.824,.79],2);
      box(x,H,z,W*.93+.36,.49,11.3,slate);
      box(x,H+.31,z,W*.72,.52,4.3,glass);
      for(let i=-3;i<=3;i++)box(x+i*W*.114,H+.68,z,.45,.28,4.57,cream);
      shadow(x,z,H,W*.9,11);
    }
  }
  // Plan the street network first. Adjacent parcels share every street edge.
  const mainX=124;
  function corner(s,i,j){
    const x=i<2?i*mainX:i*mainX+Math.sin(j*.68+i*.31)*18+Math.sin(j*.28)*21;
    const z=j*94-(j<=-10?18:0)+(i<2||j===-9||j===-10?0:Math.sin(i*.62+j*.72)*12+Math.sin(i*.18)*13);
    return V(s*x,0,z);
  }
  function road(p,q,w){
    const l=p.distanceTo(q);
    if(Math.min(Math.abs(p.x),Math.abs(q.x))>R+100||Math.min(Math.abs(p.z),Math.abs(q.z))>R+100)return;
    ctx.save();ctx.translate(p.x,p.z);ctx.rotate(Math.atan2(q.z-p.z,q.x-p.x));
    rect(0,-w*.5,l,w,'#56525a');
    for(const s of sg){
      rect(0,s*w*.48,l,.7,'#c7b9a5');
      for(let x=14;x<l-14;x+=7)rect(x,s*w*.295,3,.4,'#aea8a5');
    }
    rect(9,0,l-18,.33,'#bbb2a4');
    for(let y=1-w*.5;y<w*.5-1;y+=1.55){
      rect(10,y,3.8,.72,'#ded2ba');rect(l-14,y,3.8,.72,'#ded2ba');
    }
    ctx.restore();
  }
  const styles=[[1.03,1.02,1],[.96,.97,1.03],[1,.953,.92],[.9,.888,.9],[1.1,1.096,1.07],[.88,.907,.951]];
  const zinc=[[.46,.47,.54],[.38,.404,.47],[.53,.541,.578],[.54,.56,.58],[.39,.404,.434]];
  const blend=(a,b,f,y=0)=>a.clone().lerp(b,f).setY(y);
  const raise=(v,y)=>v.clone().setY(y);
  function paint(poly,col,width=1,edge='#8a796c'){
    ctx.beginPath();for(const p of poly)ctx.lineTo(p.x,p.z);ctx.closePath();
    ctx.fillStyle=col;ctx.fill();ctx.strokeStyle=edge;ctx.lineWidth=width;ctx.stroke();
  }
  function volume(poly,near,far){
    const n=poly.length,center=V(0,0,0);
    for(const p of poly)center.add(p);
    center.multiplyScalar(1/n);
    const wall=poly.map(p=>blend(p,center,n===3?.337:.22));
    if(Math.abs(center.x)<R+100&&Math.abs(center.z)<R+100){
      paint(wall,'#716255',6,'#a59886');
      paint(wall,'#675d5a',.9);
    }
    const height=ran(15.1,21.5),style=pick(styles),id=Math.floor(rand()*4),roof=pick(zinc);
    if(far){
      const apex=raise(center,height+4);
      for(let j=0;j<n;j++){
        const a=wall[j],b=wall[(j+1)%n];
        const x=raise(a,height),y=raise(b,height),nx=a.z-b.z,nz=b.x-a.x;
        if(nx*a.x+nz*a.z<=Math.abs(nx)*14+Math.abs(nz)*710)quad(a,b,y,x,style,id,4,1.25);
        quad(x,y,apex,apex,roof,5);
      }
      return;
    }
    const inward=n===3?.5:ran(.39,.55),inside=wall.map(p=>blend(p,center,inward));
    if(near&&n===4&&Math.abs(center.z)<920) courtyard(center,inside[0].distanceTo(inside[1]),inside[1].distanceTo(inside[2]));
    for(let j=0;j<n;j++){
      const a=wall[j],b=wall[(j+1)%n],c=inside[(j+1)%n],d=inside[j];
      const nx=a.z-b.z,nz=b.x-a.x,pad=Math.abs(nx)*14+Math.abs(nz)*710;
      const width=a.distanceTo(b),lots=near?Math.max(1,Math.round(width/29)):1;
      for(let k=0;k<lots;k++){
        const l=blend(a,b,k/lots),r=blend(a,b,(k+1)/lots),rr=blend(d,c,(k+1)/lots),ll=blend(d,c,k/lots);
        const w=width/lots,wallTint=near?pick(styles):style,finish=near?pick(zinc):roof;
        const H=height+(near?ran(-1.32,1.74):0), ridge=H+ran(2.85,4.2);
        const repeat=Math.max(1,Math.round(w/17));
        const texture=near?Math.floor(rand()*4):id;
        const floors=H<16.6?1:1.25;
        if(nx*l.x+nz*l.z<=pad)quad(l,r,raise(r,H),raise(l,H),wallTint,texture,repeat,floors);
        if(nx*ll.x+nz*ll.z>=-pad)quad(rr,ll,raise(ll,H),raise(rr,H),wallTint,texture,repeat,floors);
        const p=blend(l,ll,.15,ridge),q=blend(r,rr,.15,ridge),u=blend(r,rr,.84,ridge),t=blend(l,ll,.84,ridge);
        quad(raise(l,H),raise(r,H),q,p,finish,4,w,1);
        quad(p,q,u,t,finish,4,w,1);
        quad(t,u,raise(rr,H),raise(ll,H),finish,4,w,1);
        if(near){
          // Dividing gables, stone eaves and individual terracotta flues.
          for(const [x,y,a,b] of [[l,ll,p,t],[rr,r,u,q]]){
            quad(raise(x,12.5),raise(y,12.5),raise(y,H),raise(x,H),cream);
            quad(raise(x,H),raise(y,H),b,a,finish);
          }
          quad(blend(l,ll,-.018,H-.45),blend(r,rr,-.018,H-.45),blend(r,rr,-.018,H+.07),blend(l,ll,-.018,H+.07),cream);
          const stack=blend(p,q,ran(.1,.79));
          box(stack.x,ridge-.1,stack.z,1.95,1.34,1.22,cream);
          if(rand()>.26)for(const e of sg)box(stack.x+.51*e,ridge+1.24,stack.z,.44,.74,.45,ochre);
          if(rand()<.43){
            const hatch=blend(p,u,ran(.28,.83));
            box(hatch.x,ridge-.03,hatch.z,2.1,1.26,1.62,slate);
          }
          if(rand()<.27){
            const out=blend(l,ll,-.118,4.1),end=blend(r,rr,-.118,4.1);
            quad(raise(l,5.1),raise(r,5.1),end,out,pick([[.67,.168,.126],[.15,.33,.23],cream]));
          }
        }
        const mid=blend(l,r,.5);
        shadow(mid.x,mid.z,H+2,Math.max(5,Math.abs(l.x-r.x)),Math.max(5,Math.abs(l.z-r.z)));
      }
    }
  }
  function landmark(x,z,kind){
    rect(x-48,z-35,96,70,'#cbb794');
    if(kind===1){
      // A gilded dome and lantern over the long classical portico.
      box(x,0,z,84,15,51,[1,.98,.91],0);
      box(x,15,z,86,2,53,cream);
      box(x,16,z,55,12,39,[1,.96,.93],3);
      for(let k=-8;k<=8;k++){
        drum(x+k*4,0,z+26.2,.96,.72,15.2,cream,5,8);
        box(x+k*4,14.2,z+26.2,2.15,1.1,2.16,cream);
      }
      drum(x,27,z,20,19,3,slate,5,24);
      drum(x,30,z,17.1,17,14,cream,5,24);
      for(let i=0;i<24;i++){
        const a=pi*i/12;
        drum(x+Math.sin(a)*17,30,z+Math.cos(a)*17,.97,.78,15.5,cream,5,8);
      }
      drum(x,44,z,19,19.5,2,slate,5,24);
      for(let j=0;j<10;j++){
        const a=pi*.05*j,b=a+pi*.05;
        drum(x,46+Math.sin(a)*24,z,18*Math.cos(a),Math.max(.05,18*Math.cos(b)),24*(Math.sin(b)-Math.sin(a)),gilt,7,24);
      }
      drum(x,69,z,4.26,3.08,8,bronze);
      drum(x,77,z,4.2,.18,7,gilt,7);drum(x,84,z,.48,.31,5,gilt,7);
    }else if(kind===2){
      disc(x,z,42,'#d7c3a3');disc(x,z,32,'#809157');
      for(const s of sg){
        box(x+s*14,0,z,11,36,21,cream);box(x+s*14,2,z,12,3,22,cream);
      }
      box(x,32,z,40,9,22,cream);box(x,40,z,42,1.8,24,ochre);box(x,42,z,39,4,22,cream);
      for(let j=0;j<20;j++){
        const angle=pi*j/20,b=angle+pi/20;
        for(const s of sg)quad(V(x+8.5*Math.cos(angle),23.5+8.5*Math.sin(angle),z+s*10.6),V(x+8.5*Math.cos(b),23.5+8.5*Math.sin(b),z+s*10.6),V(x+8.5*Math.cos(b),32,z+s*10.6),V(x+8.5*Math.cos(angle),32,z+s*10.6),cream);
      }
    }else{
      box(x,0,z,65,21,45,slate);
      box(x,21,z,46,186,23,[.47,.54,.67],1);box(x,206,z,46,3.4,23,slate);
      for(let i=-21;i<=21;i+=3)box(x+i,21,z+11.67,.68,185,.7,slate);
    }
  }
  for(const s of sg)for(let i=0;i<24;i++){
    for(let j=-34;j<34;j++){
      if(j===-10||i===0&&j>=-9&&j<2)continue;
      const a=corner(s,i,j),b=corner(s,i+1,j),d=corner(s,i,j+1),e=corner(s,i+1,j+1);
      const points=s===1?[d,e,b,a]:[a,b,e,d],x=(a.x+e.x)*.5,z=(a.z+e.z)*.5;
      const dist=Math.hypot(x,z*.67);
      if(dist>3020&&i>1)continue;
      if(i===3&&j===-4&&s===1){landmark(x,z,1);continue}
      if(i===4&&j===-7&&s===-1){landmark(x,z,2);continue}
      if(i===5&&j===7&&s===-1){landmark(x,z,3);continue}
      if(dist<1570){
        road(a,d,i===0?27:i===1?17:10);
        if(j!==-9)road(a,b,9);
      }
      const near=dist<476||i===0&&Math.abs(z)<1260;
      if(i>0&&dist<1200&&rand()<.25){
        const [p,q,r,t]=points;
        volume([p,q,r],near,false);volume([p,r,t],near,false);road(p,r,9);
      }else volume(points,near,dist>850);
      if(data.length>119000||i<5&&(j===-8||j===-1||j===7))flush('Immeubles haussmanniens');
    }
    if(i<6||i%3===2)flush('Boulevards de Paris');
  }
  flush('Toits de Paris');
  // Quays, bridges and barges.
  rect(-R,-958,R*2,112,'#b7a08a');
  rect(-R,-951,R*2,98,'#536e80');
  for(let i=0;i<2300;i++)rect(ran(-R,R),ran(-950,-855),ran(3,19),ran(.35,1.04),pick(['#b4d4de38','#313c5429']));
  for(const x of [-1200,-826,-448,0,448,826,1200]){
    rect(x-18,-959,36,114,'#a2968c');rect(x-13,-959,26,114,'#56535a');
    for(const s of sg){
      box(x+s*17.53,0,-902,.57,.97,112,cream);
      for(let j=-2;j<=2;j++){
        box(x+s*16.8,0,-902+j*23,.34,4.75,.34,iron);
        box(x+s*16.8,4.55,-902+j*23,.97,1,.97,gilt,8);
      }
    }
  }
  for(const x of [-652,-248,217,697]){
    const z=-902+ran(-29,29);
    box(x,0,z,54,1.85,8.5,slate);box(x,1.84,z,50,2.8,7.92,cream);
    box(x,2.34,z,48,1.6,8.05,glass);box(x-18,4.64,z,8,2.2,6,cream);
  }
  flush('La Seine · Pont d’Iéna');
  // Rows of clipped trees and Victorian-style lanterns along the promenade.
  const greens=[[.38,.44,.19],[.397,.429,.186],[.42,.473,.229],[.28,.376,.174],[.39,.447,.167]];
  for(const s of sg){
    for(let z=-809;z< -176;z+=10.5){
      for(const x of [105,88,35]){
        if(z< -658&&x!==105)continue;
        const X=x*s+ran(-1.5,1.5),Z=z+ran(-2,2),H=ran(5.5,8.1),r=ran(3.2,5);
        const green=pick(greens);
        disc(X-H*.61,Z+H,r*1.25,'#2324157a');
        box(X,0,Z,.44,H,.44,ochre);
        canopy(X,H,Z,r,green,ran(1,10));
        if(x!==105)canopy(X+ran(-1.5,1.5),H+2,Z+.38*r,r*.71,green,ran(1,10));
      }
    }
    for(let z=-648;z<-174;z+=19){
      const x=12.4*s;
      drum(x,0,z,.175,.1,4.73,iron,5,6);
      drum(x,4.7,z,.24,.41,.76,gilt,8,6);
      drum(x,5.46,z,.47,.03,.47,iron,5,6);
      box(65*s,0,z,1.7,.64,13,[.208,.324,.106],9);
    }
  }
  flush('Jardins du Champ de Mars');
  // Directional shadow heights in world coordinates. Frontage and street
  // lighting share one small field instead of a city-sized shadow camera.
  const row=new Float32Array(R);
  for(let z=0;z<R;z++)for(let x=0;x<R-1;x++){
    const i=z*R+x;
    const h=row[x]=Math.max(field[i],row[x+(z%4===0?0:1)]-.453);
    field[i]=Math.round(h);
  }
  relief.needsUpdate=true;plan.needsUpdate=true;
  const models=makeStreetModels(fx),matrix=new T.Matrix4(),cars=[];
  const batches=[0x4c555e,0xd3cfc6,0xcacdd3,0xaf4742,0x263645,0x65819a].map((paint,i)=>{
    const type=i%3?'sedan':'suv';
    const make=shape=>{
      const mesh=new T.InstancedMesh(shape,models.enamel,120);
      mesh.name='Trafic parisien';mesh.frustumCulled=false;city.add(mesh);
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);return mesh;
    };
    return [make(models.car(paint,type)),make(models.distantCar(paint,type))];
  });
  for(const s of sg)for(const dir of sg)for(let i=0;i<30;i++){
    const lane=i%3,base=lane?184:-1670,period=lane?1280:680;
    const x=lane===2?-dir*11.54:s*124-dir*2.85;
    cars.push({x,dir,z:ran(0,23)+(Math.floor(i/3)+(lane===2&&s>0?.5:0))*period/10,
      base,period,batch:pick(batches)});
  }
  function update(time,camera){
    culler.update(camera);
    for(let k=0;k<lifts.length;k++){
      const f=(time/72+k*.5)%1,up=f<.5?f:1-f;
      const a=Math.max(0,Math.min(1,(up-.028)/.435));
      const height=8.7+99*(a*a*(3-2*a));
      let j=1;while(j<legs.length-1&&legs[j][0]<height)j++;
      const [y0,o0,i0]=legs[j-1],[y1,o1,i1]=legs[j];
      const edge=.5*(o0+i0+(o1+i1-o0-i0)*(height-y0)/(y1-y0));
      lifts[k].position.set(k?-edge:edge,height,Z+edge);
    }
    for(const [a,b] of batches)a.count=b.count=0;
    for(const c of cars){
      const z=c.base+((c.z+time*11*c.dir)%c.period+c.period)%c.period;
      const d=camera?Math.hypot(camera.position.x-c.x,camera.position.y,camera.position.z-z):1e3;
      const mesh=c.batch[d<100+fx.quality.value*45?0:1];
      mesh.setMatrixAt(mesh.count++,matrix.makeRotationY(c.dir<0?pi:0).setPosition(c.x,-.054,z));
    }
    for(const batch of batches)for(const mesh of batch){
      mesh.visible=mesh.count>0;if(mesh.visible)mesh.instanceMatrix.needsUpdate=true;
    }
  }
  update(0);
  return {city,relief,update};
};
