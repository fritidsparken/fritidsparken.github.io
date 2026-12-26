// Tallpasset. The same coordinates drive the tyres, the terrain mesh and the camera.
const T=THREE, V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const forestLight={sun:[-19,34,-18], sky:0xd9e6ff, bounce:0xd7b589, sunColor:0xffe1ad,
  irradiance:5.15, ambient:1.22, haze:.026};
function rng(seed){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}}
function mesh(g,m,parent){
  const o=new T.Mesh(g,m);o.castShadow=o.receiveShadow=true;parent.add(o);return o;
}
function artMap(name, normal=false){
  const t=new T.TextureLoader().load("art/" + name + ".webp");
  t.wrapS=t.wrapT=T.RepeatWrapping;
  t.anisotropy=4;
  if(!normal)t.colorSpace=T.SRGBColorSpace;
  return t;
}
// Small mesh builder for woody limbs, root flares, needles and compound leaves.
class ForestMesh{
  constructor(){this.p=[];this.c=[];this.uv=[];this.ix=[]}
  point(p,u,v,c){this.p.push(...p);this.uv.push(u,v);this.c.push(c.r,c.g,c.b)}
  strip(i,j,n){
    for(let k=0;k<n;k++)this.ix.push(i+k,j+k,i+k+1,i+k+1,j+k,j+k+1);
  }
  branch(a,b,r0,r1,color,n=6){
    const d=b.clone().sub(a),len=d.length();d.normalize();
    const right=V().crossVectors(d,Math.abs(d.y)>.92?V(0,0,1):V(0,1,0)).normalize();
    const out=V().crossVectors(right,d);
    let start=this.p.length/3;
    for(let j=0;j<=1;j++){
      const radius=j?r1:r0;
      for(let i=0;i<=n;i++){
        const angle=i*Math.PI*2/n;
        const p=(j?b:a).clone().addScaledVector(right,Math.cos(angle)*radius).addScaledVector(out,Math.sin(angle)*radius);
        this.point(p,i/n,j*len/Math.max(.7,r0*6),color);
      }
    }
    this.strip(start,start+n+1,n);
  }
  build(){
    const g=new T.BufferGeometry();
    for(const [key,data,n] of [['position',this.p,3],['uv',this.uv,2],['color',this.c,3]])
      g.setAttribute(key,new T.Float32BufferAttribute(data,n));
    g.setIndex(this.ix);g.computeVertexNormals();return g;
  }
}
function conifer(seed,far=false){
  const r=rng(seed),wood=new ForestMesh(),green=new ForestMesh();
  const tau=Math.PI*2,mid=r()*.36-.18,h=24;
  let previous;
  for(let i=0;i<8;i++){
    const y=[-.68,.05,.39,1.3,5,11,18,24][i],rad=[.72,.59,.451,.359,.315,.243,.133,.018][i];
    const start=wood.p.length/3;
    for(let j=0;j<=14;j++){
      const a=tau*j/14, radius=rad*(1+(.05+.18*Math.exp(-Math.max(0,y)*2))*Math.sin(5*a+seed)+.036*Math.sin(a*7+.3));
      const shade=(.58+.37*ease(clamp(y/1.7,0,1)))*(.88+.1*Math.sin(a*5));
      wood.point(V(Math.cos(a)*radius+mid*y*.19,y,Math.sin(a)*radius+.015*y),j/14,y*.49,new T.Color(shade,shade,shade*.94));
    }
    if(i)wood.strip(previous,start,14);previous=start;
  }
  if(!far)for(let i=0;i<7;i++){
    const a=i/7*tau+.4*r(),dx=Math.cos(a),dz=Math.sin(a);
    let p=V(.23*dx,.39,.23*dz);
    for(let j=0;j<3;j++){
      const l=.62+j*.44, q=V(dx*l+r()*.13,.13-.13*j,dz*l+r()*.13);
      wood.branch(p,q,.205-.06*j,.14-.06*j,new T.Color(.66,.65,.51),6);p=q;
    }
  }
  if(!far)for(let i=0;i<16;i++){
    const a=i*2.39,y=1.6+r()*7,l=.32+r()*.63;
    wood.branch(V(mid*y*.19,y,.015*y),V(Math.cos(a)*l+mid*y*.19,y-.1+r()*.53,Math.sin(a)*l),.06,.013,new T.Color(.64,.62,.56),5);
  }
  const startCrown=seed%2?4.7:8;
  const count=far?29:54;
  for(let i=0;i<count;i++){
    const f=i/count, a=2.4*i+r()*.4, dx=Math.cos(a),dz=Math.sin(a);
    const y=mix(startCrown,h-.15,f)+.75*r();
    const l=(2.65+r()*1.7)*(1-.9*f*f);
    const col=new T.Color(.47+r()*.36,.64+r()*.34,.39+r()*.22);
    const offset=green.p.length/3;
    for(let j=0;j<=3;j++){
      const t=j/3,reach=l*t;
      for(const k of [-1,1]){
        const spread=k*l*.365;
        green.point(V(mid*y*.19+dx*reach-dz*spread,y+(.28*Math.sin(t*5)-.27*t-.17*k*Math.sin(a))*l,.015*y+dz*reach+dx*spread),t,(k+1)/2,col);
      }
      if(j)green.strip(offset+2*j-2,offset+2*j,1);
    }
  }
  return [wood.build(),green.build()];
}
function understory(fern){
  const geo=new ForestMesh(),r=rng(fern?450:24);
  for(let i=0;i<(fern?8:54);i++){
    const a=i*2.399+r()*.32,dx=Math.sin(a),dz=Math.cos(a);
    const len=.38+.51*r(),h=.31+.44*r(),col=new T.Color(.16+r()*.18,.32+r()*.23,.056);
    if(fern){
      const onStem=t=>V(dx*len*t,h*(1.85*t-1.42*t*t),dz*len*t);
      for(let j=1;j<=9;j++){
        const t=j/10,base=onStem(t),tip=onStem(t+.12);
        geo.branch(onStem(t-.1),base,.006,.004,col,3);
        for(let k of [-1,1]){
          const size=(1-t*.86)*.177;
          const ix=geo.p.length/3;
          geo.point(base,0,0,col.clone().multiplyScalar(.52));
          geo.point(tip,0,1,col);
          geo.point(tip.clone().add(V(dz*k*size+dx*.055,.034,-dx*k*size+dz*.055)),1,.5,col.clone().multiplyScalar(1.38));
          geo.ix.push(ix,ix+1,ix+2);
        }
      }
    }else{
      const p=V(r()*.72-.36,-.04,r()*.72-.36),w=.006+.009*r(),ix=geo.p.length/3;
      for(let j=0;j<3;j++){
        for(const k of [-1,1]){
          const t=j*.5,u=w*k*(1-.98*t);
          geo.point(p.clone().add(V(dx*len*.37*t*t+dz*u,h*.54*t,dz*len*.37*t*t-dx*u)),t,(k+1)*.5,col.clone().multiplyScalar(.09+.84*t));
        }
        if(j)geo.strip(ix+j*2-2,ix+j*2,1);
      }
    }
  }
  return geo.build();
}
function forestStone(seed){
  const g=new T.IcosahedronGeometry(1,1),p=g.attributes.position,cs=[];
  for(let i=0;i<p.count;i++){
    const v=V().fromBufferAttribute(p,i);
    v.multiplyScalar(.94+.135*Math.sin(v.x*6+v.z*4+v.y*7+seed));
    p.setXYZ(i,v.x,v.y,v.z);
    const moss=ease(clamp((v.y+.16*Math.cos(v.x*4)-.21)*2.5,0,1));
    cs.push(.52-.22*moss,.46+.03*moss,.39-.3*moss);
  }
  g.setAttribute("color",new T.Float32BufferAttribute(cs,3));g.computeVertexNormals();return g;
}
function forestReflections(){
  const faces=[];
  for(let i=0;i<6;i++){
    const c=document.createElement("canvas");c.width=c.height=128;
    const g=c.getContext('2d'),r=rng(91+i),grad=g.createLinearGradient(0,0,0,128);
    grad.addColorStop(0,"#d1e4ff");grad.addColorStop(.52,"#91a588");grad.addColorStop(1,"#685338");
    g.fillStyle=grad;g.fillRect(0,0,128,128);
    if(i!==2 && i!==3)for(let k=0;k<19;k++){g.fillStyle=k%2?"#1a281b":"#443628";g.fillRect(r()*128,0,2+r()*6,110)}
    if(i===1||i===5){g.fillStyle="#fff6c1";g.fillRect(45,28,14,31)}
    faces.push(c);
  }
  const env=new T.CubeTexture(faces);env.colorSpace=T.SRGBColorSpace;env.needsUpdate=true;return env;
}
function world(scene,c){
  const quality=document.getElementById("quality").value;
  const low=quality==="low",high=quality==="high",r=rng(83121),root=new T.Group();
  scene.add(root);
  const city=c.theme==="london",snow=c.theme==="glacier",tour=city||snow;
  const light=city?{sun:[-19,28,-27],sky:0xb8d6ff,bounce:0xffdfb8,sunColor:0xffdfac,irradiance:4.7,ambient:1.55,haze:.0055}
    :snow?{sun:[-31,25,-20],sky:0xc2dcff,bounce:0xffe6cc,sunColor:0xffebc3,irradiance:4.0,ambient:1.55,haze:.0062}:forestLight;
  const direction=V(...light.sun),unit=direction.clone().normalize();
  scene.environment=forestReflections();
  scene.background=new T.Color(0xd9d8bd);
  scene.fog=new T.FogExp2(city?0xead8bb:snow?0xbdd7e8:0xc2c5b2,light.haze);
  const sun=new T.DirectionalLight(light.sunColor,light.irradiance);
  root.add(sun,sun.target,new T.HemisphereLight(light.sky,light.bounce,light.ambient));
  const fill=new T.DirectionalLight(0xffeed9,.71);
  fill.position.set(6,10,7);root.add(fill);
  sun.castShadow=!low;
  sun.shadow.mapSize.setScalar(high?2048:1024);
  Object.assign(sun.shadow.camera,{left:-16,right:16,top:16,bottom:-16,near:1,far:96});
  sun.shadow.normalBias=.021;sun.shadow.bias=-.00022;
  const pbr=(color,opts={})=>new T.MeshStandardMaterial({color,roughness:.88,envMapIntensity:.35,...opts});
  const chunks=[],maxRange=low?60:high?110:86;
  let tourUpdate=null;
  const log=new T.CylinderGeometry(.83,1,1,9), logMat=pbr(0x92745c);
  const orange=pbr(0xf96518);
  function ridge(s,l){
    const e=Math.max(0,Math.abs(l)-c.half(s)),k=Math.sign(l);
    return c.height(s,clamp(l,-c.half(s),c.half(s)))+
      ease(clamp(e/2,0,1))*(.36*Math.sin(l*2.09+s*.3)+.19*Math.sin(s*.81+l)+.25*Math.sin(l*.72-s*.58))+
      Math.min(7,e)*(.18+.21*Math.sin(s*.057+k*1.76)+.14*Math.sin(s*.15+l*.12))+
      Math.max(0,e-9)*.26;
  }
  if(tour){
    tourUpdate=buildTour({scene,c,root,low,high,r,pbr,light});
  }else{
  const bark=pbr(0xc9ae91,{map:artMap("bark"),normalMap:artMap("bark-n",true),vertexColors:true});
  const needles=pbr(0xc5d5b9,{map:artMap("spruce"),side:T.DoubleSide,alphaTest:.39,vertexColors:true});
  // Keep the chase camera clear on crests. Only thin out the needles in the
  // near sightline. Their shadows and the rest of the crown remain in place.
  needles.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace("#include <alphatest_fragment>",`
      float clearance=length(vViewPosition.xy*vec2(1.,.73));
      float lens=smoothstep(.86,1.8,clearance);
      float beyond=smoothstep(5.5,8.,vViewPosition.z);
      diffuseColor.a*=max(lens,beyond);
      #include <alphatest_fragment>
    `);
  };
  const stone=pbr(0xc7c8c0,{map:artMap("cliff"),normalMap:artMap("cliff-n",true),vertexColors:true});
  const plant=pbr(0xb9c890,{side:T.DoubleSide,vertexColors:true});
  plant.userData.foliage=true;
  const floor=pbr(0xb5c6a9,{map:artMap("humus"),vertexColors:true});
  const trail=pbr(0xffe6d3,{map:artMap("stig"),vertexColors:true});
  floor.bumpMap=floor.map;floor.bumpScale=.036;
  trail.bumpMap=trail.map;trail.bumpScale=.022;
  function edge(s,k){return k*(c.half(s)+.078*Math.sin(s*3.1+k)+.065*Math.sin(s*1.5-k))}

  function terrain(start,k){
    const geo=new ForestMesh(),offsets=[0,.18,.44,.77,1.25,1.89,2.7,3.8,5.3,7,9,12,16,21,28,36];
    const n=k?offsets.length:13;
    for(let i=0;i<=64;i++){
      const s=start+i*.5;
      for(let j=0;j<n;j++){
        const t=j/(n-1),l=k?edge(s,k)+k*offsets[k<0?n-1-j:j]:mix(edge(s,-1),edge(s,1),t);
        let y=ridge(s,l);
        if(k && Math.abs(l)>c.half(s)+.18)y+=.035*Math.sin(l*71+4.4*s);
        const shade=k?.63+.19*Math.sin(.53*s+.8*l)+r()*.14 : .56+.44*Math.sin(t*Math.PI)+.068*Math.sin(s*1.1+t*23);
        geo.point(V(c.center(s)+l,y,-s),k?(l+c.center(s))/3.35:t,k?s/3.35:s/4.5,new T.Color(shade,shade,shade));
      }
      if(i)geo.strip(i*n,(i-1)*n,n-1);
    }
    const o=mesh(geo.build(),k?floor:trail,root);o.castShadow=false;return o;
  }
  const variants=[6,25,48].map(v=>conifer(v)),farVariant=conifer(7,true),ferns=understory(true),grass=understory(false);
  const rocks=[forestStone(1),forestStone(4)],dummy=new T.Object3D();
  logMat.map=bark.map;
  const flags=new T.BoxGeometry(1,1,1);

  for(let start=-32;start<c.len+64;start+=32){
    const items=new Map(),objects=[terrain(start,-1),terrain(start,0),terrain(start,1)];
    function add(g,m,x,y,z,sx,sy,sz,a=0,b=0,d=0){
      dummy.position.set(x,y,z);dummy.scale.set(sx,sy,sz);dummy.rotation.set(a,b,d,'YXZ');dummy.updateMatrix();
      const id=g.id+'-'+m.id;
      if(!items.has(id))items.set(id,{g,m,list:[]});
      items.get(id).list.push(dummy.matrix.clone());
    }
    for(const k of [-1,1]){
      const n=low?44:64;
      for(let i=0;i<n;i++){
        const near=i<9,s=start+(near?(i+r()*.86)*32/9:r()*32);
        const l=k*(c.half(s)+(s>c.len+4?3.5:0)+(near?1.06+r()*.99:3.22+r()*24));
        const x=c.center(s)+l, y=ridge(s,l);
        const h=.71+r()*.63,w=.55+r()*.84,turn=r()*6.28,variant=near?variants[i%3]:farVariant;
        const bend=(r()-.5)*.084;
        for(let j=0;j<2;j++)add(variant[j],j?needles:bark,x,y-.14,-s,w,h,w,bend,turn,.011*k);
      }
      for(let i=0;i<105;i++){
        const s=start+r()*32, l=k*(c.half(s)+.03+r()**2*5.7),scale=.54+r()*.88;
        add(i%4===0?ferns:grass,plant,c.center(s)+l,ridge(s,l)-.028,-s,scale,scale,scale,0,r()*6.28);
      }
      for(let i=0;i<54;i++){
        const s=start+r()*32,size=i<21?.11+r()**2*1.03:.024+r()*.1;
        const l=k*(c.half(s)+(i<21?size+.22+r()*7:-.55+r()*1.14));
        add(rocks[i%2],stone,c.center(s)+l,ridge(s,l)-size*.18,-s,size,size*(.44+r()*.65),size*.86,r()*.33,r()*6.2);
      }
      for(let i=0;i<4;i++){
        const s=start+r()*32,l=k*(c.half(s)+1.55+r()*3);
        add(log,logMat,c.center(s)+l,ridge(s,l)+.14,-s,.12,2.8+r()*1.6,.12,Math.PI*.5,r()*.41,.16);
      }
    }
    for(const e of c.events.filter(e=>e.s>=start&&e.s<start+32)){
      const s=e.s;
      if(e.type==="o")add(rocks[0],stone,c.center(s)-.8,c.height(s,-.8)+.06,-s,.68,.44,.56,0,.4);
      for(const k of [-1,1]){
        const l=k*(c.half(s)+.12),x=c.center(s)+l,y=ridge(s,l);
        add(log,logMat,x,y+.44,-s,.048,.96,.048);
        add(flags,orange,x,y+.79,-s+.025,.115,.22,.07);
      }
    }
    for(const {g,m,list} of items.values()){
      const o=new T.InstancedMesh(g,m,list.length);
      list.forEach((v,i)=>o.setMatrixAt(i,v));
      o.computeBoundingSphere();o.receiveShadow=true;
      o.userData.shadow=m!==plant && g!==farVariant[1];
      root.add(o);objects.push(o);
    }
    chunks.push({objects,s:start+16});
  }
  }
  const gateWidth=city?3.5:2.55;
  // Shadowed sunlight and soft aerial perspective. Light columns are oriented parallel to the sun.
  const gateCanvas=document.createElement("canvas");
  gateCanvas.width=768;gateCanvas.height=112;
  const ink=gateCanvas.getContext("2d");
  ink.fillStyle="#151f1c";ink.fillRect(0,0,768,112);
  ink.fillStyle="#ff5c21";ink.fillRect(0,103,768,9);
  ink.font="italic 900 79px Arial";ink.textAlign="center";ink.fillStyle="#faf9e6";ink.fillText("MÅL",384,83);
  for(let i=0;i<5;i++)for(let j=0;j<4;j++)if((i+j)%2===0)for(let k of [0,638])ink.fillRect(k+i*26,26*j,26,26);
  const cloth=new T.CanvasTexture(gateCanvas);cloth.colorSpace=T.SRGBColorSpace;
  const s=c.len,x=c.center(s),y=c.base(s);
  for(const k of [-1,1]){
    const post=mesh(log,logMat,root);post.position.set(x+gateWidth*k,y+1.94,-s);post.scale.set(.108,4.76,.108);
    const pad=mesh(log,orange,root);pad.position.set(x+gateWidth*k,y+.8,-s);pad.scale.set(.166,1.8,.166);
  }
  const banner=mesh(new T.PlaneGeometry(gateWidth*2+.1,.78),new T.MeshBasicMaterial({map:cloth}),root);
  banner.position.set(x,y+3.89,-s);
  if(!tour){
  const shafts=new ForestMesh();
  for(let i=0;i<210;i++){
    const s=r()*c.len,l=(r()-.47)*21,origin=V(c.center(s)+l,ridge(s,l)-1.9,-s);
    const w=1.3+r()*3,axis=V(-unit.z,0,unit.x).normalize();
    const ii=shafts.p.length/3;
    for(let j=0;j<2;j++)for(let k=0;k<2;k++)
      shafts.point(origin.clone().addScaledVector(unit,j*25).addScaledVector(axis,(k-.5)*w),k,j,new T.Color());
    shafts.strip(ii,ii+2,1);
  }
  const mist=new T.ShaderMaterial({
    transparent:true,blending:T.AdditiveBlending,side:T.DoubleSide,depthWrite:false,
    vertexShader:`varying vec2 v;varying float range;
      void main(){v=uv;vec4 p=modelViewMatrix*vec4(position,1.);range=-p.z;gl_Position=projectionMatrix*p;}`,
    fragmentShader:`varying vec2 v;varying float range;
      void main(){float amount=pow(max(0.,sin(3.14159*v.x)),2.)*smoothstep(.0,.32,v.y)*(1.-smoothstep(.48,1.,v.y));
        amount*=smoothstep(2.,11.,range)*(1.-smoothstep(30.,65.,range));
        gl_FragColor=vec4(1.,.79,.45,.155*amount);}`
  });
  root.add(new T.Mesh(shafts.build(),mist));
  }
  const contactCanvas=document.createElement("canvas");contactCanvas.width=contactCanvas.height=96;
  const ctx=contactCanvas.getContext("2d"),gradient=ctx.createRadialGradient(48,48,1,48,48,48);
  gradient.addColorStop(0,"#000d");gradient.addColorStop(.4,"#0006");gradient.addColorStop(1,"#0000");
  ctx.fillStyle=gradient;ctx.fillRect(0,0,96,96);
  const contact=new T.MeshBasicMaterial({map:new T.CanvasTexture(contactCanvas),depthWrite:false,transparent:true,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
  const patches=[-.65,.72].map(()=>{const o=new T.Mesh(new T.PlaneGeometry(.58,1.35).rotateX(-Math.PI/2),contact); root.add(o);return o});
  const dustCount=88,positions=new Float32Array(dustCount*3),velocity=new Float32Array(dustCount*3),life=new Float32Array(dustCount);
  let emitted=0,totalDust=0;
  const dustG=new T.BufferGeometry();
  dustG.setAttribute("position",new T.BufferAttribute(positions,3));
  const dust=new T.Points(dustG,new T.PointsMaterial({color:city?0xc6d8ed:0xe9b881,transparent:true,opacity:city?.22:.39,size:city?.028:.05,depthWrite:false}));
  dust.frustumCulled=false;root.add(dust);
  return {ridge:tour?c.height:ridge,update(x,y,s,cam,elapsed,q,wheelbase){
    if(tourUpdate)tourUpdate(s,cam,q);
    for(const chunk of chunks){
      const d=chunk.s-s;
      for(const o of chunk.objects){
        const foliage=o.material.userData.foliage;
        o.visible=d>=(q.roll>0?-maxRange:-28) && d<=(foliage?(low?29:51):maxRange);
        o.castShadow=!low && o.userData.shadow===true && d<60 && d>=-36;
      }
    }
    const dt=Math.min(.09,elapsed),yaw=q.groundYaw;
    patches.forEach((o,i)=>{
      const d=(i ? .72:-.65)*Math.cos(q.pitch)*wheelbase;
      o.visible=!q.air;
      const a=s+d*Math.cos(yaw),b=x-d*Math.sin(yaw);
      o.position.set(b,c.height(a,b-c.center(a))+.026,-a);
      o.rotation.set(q.pitch,yaw,Math.atan((c.height(a,q.l+.2)-c.height(a,q.l-.2))/.4),"YXZ");
    });
    if(!q.air && q.v>3)totalDust+=q.v*dt*(1.5+5*Math.abs(q.lean)+3*q.compression);
    while(totalDust>=1){
      totalDust--;
      const i=emitted++%dustCount;
      life[i]=.32+r()*.39;
      positions.set([x+Math.sin(yaw)*.68,y+.18,-s+Math.cos(yaw)*.68],3*i);
      velocity.set([(r()-.5)*1.8,.4+r()*1.7,r()*.82],3*i);
    }
    for(let i=0;i<dustCount;i++){
      if((life[i]-=dt)<0){positions[i*3+1]=-999;continue}
      for(let j=0;j<3;j++)positions[i*3+j]+=velocity[i*3+j]*dt;
      velocity[i*3+1]-=dt*3.1;
    }
    dustG.attributes.position.needsUpdate=true;
    sun.target.position.set(x,y,-s-7);sun.position.copy(sun.target.position).add(direction);
  }};
}
