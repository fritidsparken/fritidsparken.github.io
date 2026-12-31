/* Djurgården's tivoli, looking across the water from the harbour.
   Geometry is baked into indexed batches. Only moving ride assemblies
   have transforms of their own. Dimensions are in metres. */
window.makeGrona=function(scene,fx){
  'use strict';
  const T=THREE,pi=Math.PI,tau=2*pi,sin=Math.sin,cos=Math.cos,V=(x,y,z)=>new T.Vector3(x,y,z);
  const pier=new T.Group();pier.name='Gröna Lund';scene.add(pier);
  const ivory=0xf5dfb1,steel=0x465063,white=0xf2eee3,blue=0x275674,gold=0xd49849,bronze=0x76513b,black=0x302a37;
  const red=0xb6282f,redRoof=0x893f34,teal=0x377977,plum=0x704278,light=0xffc457;
  const material=new T.ShaderMaterial({
    uniforms:{sun:fx.lightDir,dusk:fx.dusk,clock:fx.time},
    vertexShader:`
      attribute vec4 pigment;
      varying vec4 paint;
      varying vec3 P,N;
      void main(){
        paint=pigment;
        vec4 p=vec4(position,1.);
        vec3 n=normal;
        #ifdef USE_INSTANCING
          p=instanceMatrix*p; n=mat3(instanceMatrix)*n;
        #endif
        p=modelMatrix*p;
        P=p.xyz; N=mat3(modelMatrix)*n;
        gl_Position=projectionMatrix*viewMatrix*p;
      }`,
    fragmentShader:`
      varying vec4 paint;
      varying vec3 P,N;
      uniform vec3 sun;
      uniform float dusk,clock;
      void main(){
        vec3 n=normalize(N),v=normalize(cameraPosition-P);
        float spec=pow(max(0.,dot(normalize(v+sun),n)),24.);
        float ao=.61+.39*smoothstep(-1.,9.,P.y);
        float warm=.10+.66*max(dot(sun,n),0.);
        float h=clamp(.5+.5*n.y,0.,1.);
        vec3 fill=mix(vec3(.23,.16,.13),vec3(.61,.65,.79),h);
        vec3 c=paint.rgb*(fill*(1.-dusk*.59)+vec3(1.,.68,.37)*(warm+.18*spec))*ao;
        float metal=clamp(-paint.a,0.,1.);
        c+=metal*(.105*vec3(.78,.89,1.)*smoothstep(-.17,.20,reflect(-v,n).y)
           +.68*spec*vec3(1.,.72,.38));
        float shimmer=.95+.05*sin(2.4*P.x+P.y-4.*clock);
        c+=paint.rgb*max(paint.a,0.)*(.54+1.4*dusk)*shimmer;
        float distance2=dot(P-cameraPosition,P-cameraPosition);
        vec3 haze=mix(vec3(.85,.51,.31),vec3(.52,.25,.25),dusk);
        gl_FragColor=vec4(mix(haze,c,exp(-distance2*.00000072)),1.);
      }`
  });
  const cube=new T.BoxGeometry(),oval=new T.SphereGeometry(1,10,6),rods={};
  const UP=V(0,1,0),temp=V(),quat=new T.Quaternion(),mat=new T.Matrix4(),normal=new T.Matrix3(),pigment=new T.Color();
  const turn=(x=0,y=0,z=0)=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z,'YXZ'));
  // Use three ranges in one index buffer and one vertex stream per batch.
  // The full index order is unchanged. For distant mobile views omit complete
  // pieces such as braces and individual bulbs, never random mesh faces.
  const lod=[];
  const empty=()=>({p:[],n:[],c:[],i:[],near:[],far:[]});
  let b=empty();
  function add(g,pos,sc,q,col,f=0,detail){
    mat.compose(pos,q,sc);normal.getNormalMatrix(mat);pigment.setHex(col);
    const a=g.attributes,offset=b.p.length/3,idx=g.index.array;
    for(let i=0;i<a.position.count;i++){
      temp.fromBufferAttribute(a.position,i).applyMatrix4(mat);b.p.push(temp.x,temp.y,temp.z);
      temp.fromBufferAttribute(a.normal,i).applyNormalMatrix(normal);b.n.push(temp.x,temp.y,temp.z);
      b.c.push(pigment.r,pigment.g,pigment.b,f);
    }
    if(detail===undefined){
      const {x,y,z}=sc;
      const width=Math.max(Math.min(x,y),Math.min(y,z),Math.min(x,z));
      detail=width<.39?2:width<.84?1:0;
    }
    for(let i=0;i<idx.length;i++){
      const value=offset+idx[i];
      b.i.push(value);
      if(detail<2)b.near.push(value);
      if(!detail)b.far.push(value);
    }
  }
  function finish(name){
    const g=new T.BufferGeometry();
    for(const [key,data,size] of [['position',b.p,3],['normal',b.n,3],['pigment',b.c,4]])
      g.setAttribute(key,new T.Float32BufferAttribute(data,size));
    const full=b.i.length,med=b.near.length,low=b.far.length;
    if(low>0&&low<full*.90){
      const arr=b.i.concat(b.near,b.far);
      g.setIndex(arr);g.setDrawRange(0,full);
      lod.push({g,full,med,low});
    }else g.setIndex(b.i);
    g.computeBoundingSphere();b=empty();
    const mesh=new T.Mesh(g,material);mesh.name=name;pier.add(mesh);return mesh;
  }
  const id=new T.Quaternion();
  const box=(x,y,z,w,h,d,c,f=0,q=id)=>add(cube,V(x,y,z),V(w,h,d),q,c,f);
  const ball=(x,y,z,r,h,c,f=0)=>add(oval,V(x,y,z),V(r,h,r),id,c,f);
  function cyl(x,y,z,r,h,c,f=0,n=12,k=1){
    const key=n+'/'+k;
    add(rods[key]||(rods[key]=new T.CylinderGeometry(k,1,1,n)),V(x,y,z),V(r,h,r),id,c,f);
  }
  function bar(a,d,r,c,f=-.6,n=5){
    const v=d.clone().sub(a),len=v.length();if(len<.002)return;
    const g=rods[n]||(rods[n]=new T.CylinderGeometry(1,1,1,n,1,true));
    add(g,d.clone().add(a).multiplyScalar(.5),V(r,len,r),quat.setFromUnitVectors(UP,v.normalize()),c,f,
      r<.13?2:r<.24&&len<11?1:0);
  }
  function hoop(x,y,z,r,gauge,c,f=-.7,vertical=0,n=24){
    const at=i=>V(x+r*cos(tau*i/n),y+vertical*r*sin(tau*i/n),z+(1-vertical)*r*sin(tau*i/n));
    for(let i=0;i<n;i++)bar(at(i),at(i+1),gauge,c,f,4);
  }
  function spire(x,z,y,r,col){
    cyl(x,y+3,z,r,6,col,-.8,8,.35);
    cyl(x,y+7,z,r*.42,3,col,-.8,8,0);
    bar(V(x,y+8,z),V(x,y+11,z),.075,gold);
    ball(x,y+10.3,z,.43,.48,light,1.3);
    box(x+1.38,y+10.8,z,2.7,.93,.12,red);
  }
  // Old quay buildings, tiled roofs, cornices, lamp strings and striped blinds.
  function hall(x,z,w,h,d,col,roof,storeys){
    box(x,h*.5-.05,z,w,h+.1,d,col);
    const f=z+d*.5;
    for(const k of [-1,1]){
      box(x,h+1.38,z+k*d*.25,w+1.05,.42,Math.hypot(d*.5,2.8)+.94,roof,-.36,turn(k*Math.atan2(2.8,d*.5)));
      box(x+k*(w*.5-.22),h*.5,f,.56,h,.68,ivory);
    }
    box(x,h+2.86,z,w+.72,.33,.52,gold,-.7);
    box(x,h-.16,f,w+.73,.58,.96,ivory);
    box(x,.49,f,w,.94,.33,bronze);
    const n=Math.floor(w/3.5),spacing=(w-2)/n;
    for(let y=0;y<storeys;y++){
      const cy=h/storeys*(y+.53);
      if(y)box(x,y*h/storeys,f,w,.38,.66,ivory);
      for(let j=0;j<n;j++){
        const cx=x+(j+.5-n*.5)*spacing,a=spacing*.66,hh=h/storeys*.56;
        box(cx,cy,f+.14,a,hh,.34,ivory);
        box(cx,cy,f+.31,a-.31,hh-.32,.17,(j+2*y)%4===0?0xffab58:0x283b52,(j+2*y)%4===0?.68:-.72);
        box(cx,cy,f+.43,.105,hh,.12,ivory);box(cx,cy+.28,f+.43,a,.105,.12,ivory);
        if(!y)for(let k=-1;k<=1;k++)box(cx+.33*spacing*k,cy+hh*.6,f+.93,spacing*.334,.28,2.12,k?red:ivory,0,turn(.31));
      }
    }
    for(let j=1;j<w;j+=1.34)box(x-w*.5+j,h-.17,f+.61,.3,.28,.18,light,2.1);
  }
  for(const s of [-1,1]){
    box(s*93.6,.18,-154.1,164,1,6.1,0x80634c);
    for(let i=13;i<=175;i+=5){
      cyl(s*i,.49,-151.14,.36,2.21,bronze,0,7);
      cyl(s*i,1.56,-151.14,.4,.25,ivory,0,7);
    }
    for(let i=13;i<175;i+=18){
      const p=V(s*i,5.7,-152.1);
      bar(V(p.x,0,p.z),p,.115,steel);
      ball(p.x,p.y,p.z,.41,.55,light,1.65);
      if(i+18>175)break;
      let a=p;
      for(let t=1;t<=9;t++){
        const q=V(s*(i+2*t),5.7-1.6*sin(pi*t/9),p.z);
        bar(a,q,.055,bronze);a=q;
        box(q.x,q.y-.24,q.z,.28,.37,.31,light,3);
      }
    }
  }
  hall(-37,-162,48,9,13,0xc34035,redRoof,2);
  hall(-79,-166,33,7,17,0xe9a456,teal,1);
  hall(-149,-165,37,8,16,0xd46643,steel,2);
  hall(41,-163,39,7,13,red,teal,1);
  hall(130,-167,38,10,14,0xe2a447,redRoof,2);
  for(const s of [-1,1]){
    const x=-37+22*s;
    cyl(x,7,-158,3.8,14,0xd78642,0,8);
    for(const y of [5,10,13.8])cyl(x,y,-158,4.07,.59,ivory,0,8);
    for(let j=0;j<8;j++){
      const a=tau*j/8;
      box(x+3.68*sin(a),11.97,-158+3.68*cos(a),1.81,2.35,.33,blue,-.4,turn(0,a));
    }
    spire(x,-158,14,4.56,teal);
  }
  finish('Allmänna gränd · kajen');
  // Illuminated hand-painted enamel marquee, raised off the gables.
  const canvas=document.createElement('canvas');canvas.width=1536;canvas.height=320;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#65121c';ctx.fillRect(0,0,1536,320);
  const grad=ctx.createLinearGradient(0,0,0,320);
  grad.addColorStop(0,'#e65131');grad.addColorStop(.51,'#b91520');grad.addColorStop(1,'#651a2a');
  ctx.fillStyle=grad;ctx.fillRect(12,12,1512,296);
  ctx.strokeStyle='#ffcb59';ctx.lineWidth=7;ctx.strokeRect(28,28,1480,264);
  ctx.font='bold 209px Georgia, serif';ctx.textAlign='center';ctx.textBaseline='alphabetic';
  ctx.shadowColor='#461022';ctx.shadowBlur=9;ctx.shadowOffsetY=12;
  ctx.fillStyle='#fff4c2';ctx.fillText('GR\u00d6NA LUND',768,245,1400);
  ctx.shadowColor='#ffed54';ctx.shadowBlur=14;ctx.shadowOffsetY=0;
  for(let i=50;i<1504;i+=38)for(const y of [26,294]){ctx.beginPath();ctx.arc(i,y,6,0,tau);ctx.fill()}
  const signMap=new T.CanvasTexture(canvas);signMap.colorSpace=T.SRGBColorSpace;signMap.anisotropy=4;
  const sign=new T.Mesh(new T.PlaneGeometry(39.6,8.25),new T.MeshBasicMaterial({map:signMap}));
  sign.position.set(-37,15.9,-154.2);pier.add(sign);
  box(-37,15.9,-154.81,40.2,8.7,1.1,gold,-.7);
  for(let j=0;j<=12;j++)box(-55+j*3,20.35,-154.8,.34,.34,.34,light,2);
  // Eclipse. Laced steel shaft, brass armillary and suspended twin seats.
  function tower(x,z,H,r,c){
    cyl(x,H*.5,z,r*.84,H,c,-.4,16,.91);
    for(let i=0;i<8;i++){
      const at=(k,y)=>V(x+r*sin(k*pi*.25),y,z+r*cos(k*pi*.25));
      bar(at(i,0),at(i,H),.14,bronze);
      for(let j=0;j<24;j++)bar(at(i,H*j/24),at(i+1,H*(j+1)/24),.108,ivory,-.6,4);
    }
    for(let j=0;j<13;j++)cyl(x,H*j/12,z,r*1.08,.38,j%3?steel:light,j%3?-.79:1.6,10);
    cyl(x,H+.82,z,r*1.6,1.94,gold,-.72,16,1.18);
  }
  const X=34,Z=-195;
  tower(X,Z,102,2.76,ivory);
  cyl(X,104.3,Z,4.7,1.32,bronze,-1,16,.84);
  for(let i=0;i<10;i++){
    const a=i*tau/10;
    let last=V(X,104.7,Z);
    for(let j=1;j<=10;j++){
      const b=j*pi/10,q=V(X+4.4*cos(a)*sin(b),109.5-4.8*cos(b),Z+4.4*sin(a)*sin(b));
      bar(last,q,.19,gold);last=q;
    }
  }
  hoop(X,109.5,Z,4.46,.21,light,1.37);
  cyl(X,115,Z,1.2,2,gold,-.9,10,.37);
  bar(V(X,104,Z),V(X,121,Z),.16,gold);
  ball(X,119,Z,.89,.92,light,1.6);
  // Ikaros & Fritt Fall, each with a separate travelling gondola.
  tower(-27,-229,95,2.12,steel);
  spire(-27,-229,96.7,3.7,bronze);
  tower(-60,-192,76,2.74,ivory);
  for(let i=0;i<12;i++){
    const a=tau*i/12;
    bar(V(-60,81,-192),V(-60+cos(a)*(i%2?3.7:5.7),81+sin(a)*(i%2?3.7:5.7),-192),.31,light,1.54);
  }
  ball(-60,81,-192,2.7,2.7,gold,1);
  finish('Eclipse, Fritt Fall & Ikaros');
  cyl(0,0,0,4,3.5,bronze,-1,24);
  for(let j=0;j<3;j++)hoop(0,j*1.35-1.35,0,4.1,.19,light,1.74);
  for(let j=0;j<12;j++){
    const a=tau*j/12,at=(r,y,d=0)=>V(r*sin(a+d),y,r*cos(a+d));
    const hub=at(10,-.58);
    bar(at(3.38,1.56),hub,.19,gold);bar(at(3.4,-1.47),hub,.15,bronze);
    const seat=at(22,-10.65),q=turn(0,a);
    for(const s of [-1,1]){
      const foot=at(22,-10.68,s*.034);
      bar(hub,foot,.062,steel,0,4);
      box(foot.x,foot.y,foot.z,1.29,1.64,.94,blue,-.5,q);
      ball(foot.x,-9.6,foot.z,.32,.4,bronze);
      bar(foot,at(22.7,-11.68,s*.036),.2,black);
    }
    box(seat.x,-11.43,seat.z,3.41,.4,1.5,light,1.58,q);
  }
  const carousel=finish('Eclipse · stjärngungan');
  let drop,tilt;
  for(let i=0;i<2;i++){
    cyl(0,0,0,4.7,2.5,i?blue:red,-.72,16);
    hoop(0,1.45,0,4.52,.23,light,1.7);
    for(let j=0;j<12;j++)box(4.55*cos(tau*j/12),-.39,4.55*sin(tau*j/12),1.46,2.25,1.38,black,-.68);
    if(!i)drop=finish('Fritt Fall · gondol');
    else tilt=finish('Ikaros · gondol');
  }
  // Coasters. Continuous twin rails, canted sleepers, fanning struts and
  // a support spine are all sampled from the same arc-length centreline.
  function coaster(name,points,tint,support,brace,n,bank,offset=.97){
    const path=new T.CatmullRomCurve3(points.map(p=>V(...p)),true,'centripetal');
    path.arcLengthDivisions=1024;
    const origin=V(),unit=V(1,1,1);
    const frame=u=>{
      const t=path.getTangentAt(u),p=path.getPointAt(u);
      const side=V().crossVectors(bank?UP:V(0,0,1),t).normalize();
      if(bank)side.applyAxisAngle(t,.52*sin(8*tau*u+.5)+.28*sin(tau*u*4));
      const up=V().crossVectors(t,side);
      return {p,t,side,up};
    };
    const f=Array.from({length:n},(_,i)=>frame(i/n));
    for(const k of [-1,0,1]){
      const controls=f.map(({p,side,up})=>p.clone().addScaledVector(side,k*offset).addScaledVector(up,k?0:-.92));
      const rail=new T.CatmullRomCurve3(controls,true);
      add(new T.TubeGeometry(rail,n*2,k?.185:.373,5,true),origin,unit,id,k?tint:brace,k?.07:-.75,k?1:0);
    }
    for(let i=0;i<n;i++){
      const {p,side,up}=f[i],spine=p.clone().addScaledVector(up,-.94);
      const l=p.clone().addScaledVector(side,-offset),r=p.clone().addScaledVector(side,offset);
      bar(l,r,.113,brace,-.45,4);
      bar(i%2?l:r,spine,.162,tint,-.72,4);
      if(i%5===0&&bank){
        bar(spine,V(spine.x,0,spine.z),.33,support,-.56,6);
        if(spine.y>12){
          const k=(i%2===0?1:-1)*Math.min(8,spine.y*.29);
          const base=V(spine.x,0,spine.z+k);
          bar(spine.clone().add(V(0,-2.14,0)),base,.27,support,-.52);
          cyl(base.x,.49,base.z,.78,1,0xb7a695,0,6);
          const prev=f[(i+n-5)%n].p;
          bar(V(prev.x,2.1,prev.z),spine,.15,support,-.4);
        }
      }
      if(!(i%2))box(l.x,l.y,l.z,.36,.33,.41,light,2.1);
    }
    finish(name);
    return {path,frame};
  }
  const track=coaster('Berg- och dalbana · hamnslingan',[
    [17,11,-237],[34,23,-214],[51,34,-191],[71,24,-179],[95,8,-167],
    [120,21,-181],[137,17,-191],[164,24,-185],[161,14,-211],[131,7,-227],
    [110,13,-234],[82,28,-231],[73,26,-219],[95,18,-192],[117,8,-193],
    [124,17,-214],[108,19,-220],[89,13,-202],[64,9,-189],[41,11,-185],
    [24,19,-190],[18,10,-202],[34,6,-219],[65,14,-238],[90,21,-253],
    [80,26,-269],[28,8,-268],[16,5,-259]
  ],white,0xa8bec5,ivory,248,true);
  // One carriage mesh, six rigid transforms follow the rail through banks.
  box(0,.66,0,2.36,1.29,2.63,red,-.61);
  box(0,.61,0,2.46,.32,2.74,light,1.26);
  for(const s of [-1,1]){
    box(s*.72,1.52,0,.91,.94,1.4,blue);
    ball(s*.72,1.98,.2,.29,.34,bronze);
    bar(V(s*.72,1.62,0),V(s*1,2.45,.44),.101,ivory);
  }
  const carriage=finish('Berg- och dalbana · tåg');
  // An instanced six-car train follows the path without rebuilding geometry.
  pier.remove(carriage);
  const train=new T.InstancedMesh(carriage.geometry,material,6);
  train.frustumCulled=false;train.name='Röda tåget';pier.add(train);
  const seatMatrix=new T.Matrix4(),axis=V(),front=V(),top=V(),center=V();
  const spacing=3.12/track.path.getLength();
  function trainTick(t){
    const u=(.125+t*.031+.006*sin(2.6*t))%1;
    for(let i=0;i<6;i++){
      const k=(1+u-spacing*i)%1;
      track.path.getPointAt(k,center);track.path.getTangentAt(k,front);
      axis.crossVectors(UP,front).normalize().applyAxisAngle(front,.52*sin(8*tau*k+.5)+.28*sin(tau*k*4));
      top.crossVectors(front,axis);
      seatMatrix.makeBasis(axis,top,front).setPosition(center);
      train.setMatrixAt(i,seatMatrix);
    }
    train.instanceMatrix.needsUpdate=true;
  }
  const insane=coaster('Insane · lila stålbanan',[
    [-131,36,-188],[-127,39,-188],[-106,39,-188],[-88,36,-188],[-88,27,-188],
    [-95,24,-188],[-108,28,-188],[-120,25,-188],[-120,20,-188],
    [-110,17,-188],[-92,18,-188],[-92,10,-188],[-105,8,-188],
    [-118,12,-188],[-126,9,-188],[-128,5,-188],[-115,3,-189],[-96,4,-190],
    [-96,12,-191],[-116,16,-191],[-130,21,-191]
  ],0xda9cdc,plum,0xb671bb,112,false,1.62);
  for(let i=0;i<4;i++){
    const x=-130+i*13.4;
    for(const z of [-186,-193]){
      bar(V(x,0,z),V(x,38.2,z),.58,0xb5a2c2,-.33,8);
      for(let j=0;j<4&&i<3;j++)
        bar(V(x,j*8+1,z),V(x+13.4,j*8+9,z),.24,plum);
    }
    bar(V(x,38.2,-186),V(x,38.2,-193),.47,plum);
  }
  finish('Insane · pelare');
  box(0,0,0,2.42,1.62,6.6,0x552c68,-.46);
  for(const k of [-1,1]){
    box(0,.47,k*2.83,3.8,1.75,1.64,red,-.2);
    box(0,.4,k*3.69,3.5,.38,.16,light,1.61);
    for(const j of [-1,1])ball(j,1.43,k*2.91,.37,.48,bronze);
  }
  const spinner=finish('Insane · snurrande vagn');
  coaster('Monster · ytterkurvan',[
    [-77,8,-212],[-87,9,-233],[-115,21,-231],[-143,35,-221],[-162,14,-203],
    [-164,8,-180],[-143,9,-178],[-136,21,-199],[-126,18,-218],
    [-130,10,-243],[-116,6,-254],[-62,21,-256],[-51,27,-241],[-66,13,-229]
  ],0x597789,blue,steel,130,true);
  // A striped carousel shelters the boardwalk, facing the ferry landing.
  function canopy(x,z,r,h,clr){
    cyl(x,h*.5,z,r*.17,h,bronze,-.68,12);
    cyl(x,.45,z,r,.9,0xcba376,-.3,24);
    for(let i=0;i<20;i++){
      const a=i*tau/20,c=i%2?ivory:clr;
      const wedge=new T.CylinderGeometry(.56,r,h*.46,1,1,true,a,tau/20);
      add(wedge,V(x,h*1.23,z),V(1,1,1),id,c);
      const x1=x+r*.88*sin(a),z1=z+r*.88*cos(a);
      bar(V(x1,.52,z1),V(x1,h,z1),.124,gold);
      box(x1,h-.13,z1,.51,.63,.52,light,1.88);
    }
    for(const y of [h-.57,h])hoop(x,y,z,r,.23,gold,-.64,0,20);
    bar(V(x,h,z),V(x,h*1.46+2,z),.114,gold);
    ball(x,h*1.46+2,z,.49,.5,light,1.67);
  }
  canopy(71,-166,9.5,8,red);
  canopy(-112,-164,9.52,6,teal);
  for(let i=0;i<9;i++){
    const x=(i%2?1:-1)*(26+32*Math.floor(i/2)),z=-296+(i%3)*7;
    hall(x,z,24,8+(i%3)*3,19,[0xd66839,0xedd592,0xa14a39][i%3],i%2?steel:teal,2);
    if(!(i%3))spire(x+5,z,16.3,3.87,redRoof);
    canopy(x-5,z+22,7,9,red);
  }
  finish('Tivoli · karuseller och bodar');
  // A steam swing, racing parallel to the shore on a large rotating arm.
  const X2=145,Z2=-244,Y2=34;
  for(const s of [-1,1])for(const u of [-1,1]){
    bar(V(X2+s*11,0,Z2+u*7),V(X2,Y2,Z2+u*4),.84,teal,-.47,8);
    bar(V(X2+s*5.5,17,Z2+u*5.5),V(X2-s*5.5,17,Z2+u*5.5),.39,gold);
  }
  bar(V(X2,Y2,Z2-4),V(X2,Y2,Z2+4),1.81,gold);
  finish('Pendeln · stativ');
  bar(V(0,0,0),V(0,-22,0),.97,red,-.42,9);
  for(const s of [-1,1])bar(V(0,-1,0),V(6*s,-22,0),.31,gold);
  box(0,-22,0,17,2.71,4,0x334363,-.41);
  for(let j=-7;j<=7;j++){
    box(j,-21,0,.91,2.33,2.61,j%2?red:ivory);
    box(j,-22.3,2.1,.46,.61,.41,light,1.7);
  }
  const pendulum=finish('Pendeln');
  pendulum.position.set(X2,Y2,Z2);
  // Independent ride cycles. A controlled winch powers each drop carriage
  // to the top, then gravity accelerates it into the magnetic brakes.
  function fall(t,peak){
    const u=t%28;
    if(u<13)return 4+(peak-4)*(.5-.5*cos(u*pi/13));
    const duration=Math.sqrt((peak-4)*2/(9.81*.79));
    const p=Math.min(1,Math.max(0,(u-16)/duration));
    const q=p<.79?p*p/.79:1-(1-p)*(1-p)/.21;
    return peak-(peak-4)*q;
  }
  const sphere=new T.Sphere(V(0,45,-235),205),frustum=new T.Frustum(),vp=new T.Matrix4();
  let level=2;
  function detailAt(camera){
    const tier=fx.quality.value;
    const d=Math.hypot(camera.position.y-38,Math.max(0,Math.abs(camera.position.z+240)-90));
    const far=(tier===0?330:450)+(level===0?-22:22);
    const near=(tier===0?175:270)+(level<2?-18:18);
    const next=tier===2?2:d>far?0:d>near?1:2;
    if(level===next)return;
    level=next;
    for(const {g,full,med,low} of lod){
      if(level===2)g.setDrawRange(0,full);
      else if(level===1)g.setDrawRange(full,med);
      else g.setDrawRange(full+med,low);
    }
  }
  return function update(time,camera){
    if(camera){
      frustum.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
      pier.visible=frustum.intersectsSphere(sphere);
      if(!pier.visible)return;
      detailAt(camera);
    }
    carousel.position.set(X,86+9*sin(time*.27)+3*sin(time*.14),Z);
    carousel.rotation.y=time*.805;
    drop.position.set(-60,fall(time+15,72),-192);
    tilt.position.set(-27,fall(time+5,91),-229);
    pendulum.rotation.z=1.42*sin(time*.75);
    trainTick(time);
    const k=(.22+time*.063+.019*sin(time*1.62))%1;
    insane.path.getPointAt(k,spinner.position);
    spinner.rotation.z=time*1.82;
  };
};
