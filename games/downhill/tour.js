// Distances are in metres. Batch static shapes in 64 m sections. The two
// destinations use the same height function as the tyres and physics.
function buildTour({scene,c,root,low,high,r,pbr,light}){
  const city=c.theme==="london",PI=Math.PI,tau=PI*2;
  const wall=pbr(0xffffff),metal=pbr(0xffffff,{roughness:.36,metalness:.39,envMapIntensity:1.04});
  const lit=new T.MeshBasicMaterial({color:0xffffff,toneMapped:false});
  const cube=new T.BoxGeometry(),cyl=new T.CylinderGeometry(1,1,1,10);
  const ball=new T.SphereGeometry(1,12,8),pyramid=new T.ConeGeometry(.707,1,4).rotateY(PI/4);
  const flat=new T.PlaneGeometry(),up=V(0,1,0),temp=new T.Object3D();
  const segments=[], moving=[], roadMeshes=[];
  let batch=new Map(),pivot=new T.Matrix4();
  const at=(s,l=0,h=0)=>V(c.center(s)+l,c.height(s,l)+h,-s);
  const yaw=s=>-Math.atan(c.center(s+.5)-c.center(s-.5));
  function place(p=V(),turn=0,slope=0){
    pivot.makeRotationFromEuler(new T.Euler(slope,turn,0,'YXZ')).setPosition(p);
  }
  function put(g,m,col,x,y,z,w=1,h=1,d=1,ry=0,rx=0,rz=0){
    temp.position.set(x,y,z);temp.scale.set(w,h,d);
    if(ry?.isQuaternion)temp.quaternion.copy(ry);else temp.rotation.set(rx,ry,rz,'YXZ');
    temp.updateMatrix();
    let key=g.id+':'+m.id;
    if(!batch.has(key))batch.set(key,{g,m,list:[]});
    batch.get(key).list.push([temp.matrix.clone().premultiply(pivot),col]);
  }
  function box(col,x,y,z,w,h,d,a=0,b=0,f=0,m=wall){put(cube,m,col,x,y,z,w,h,d,a,b,f)}
  function post(col,x,y,z,rad,h,m=metal){put(cyl,m,col,x,y,z,rad,h,rad)}
  function rod(a,b,rad,col,m=metal){
    const v=b.clone().sub(a),p=a.clone().lerp(b,.5),len=v.length();
    put(cyl,m,col,p.x,p.y,p.z,rad,len,rad,new T.Quaternion().setFromUnitVectors(up,v.normalize()));
  }
  function flush(s,range=city?246:224,parent=root){
    const objects=[];
    for(const {g,m,list} of batch.values()){
      const o=new T.InstancedMesh(g,m,list.length);
      list.forEach(([mx,col],i)=>{o.setMatrixAt(i,mx);o.setColorAt(i,new T.Color(col))});
      o.computeBoundingSphere();o.receiveShadow=true;parent.add(o);objects.push(o);
    }
    segments.push({s,range,objects});batch.clear();place();
  }
  function sheet(g,m,container=root){
    const o=new T.Mesh(g,m);o.receiveShadow=true;container.add(o);return o;
  }
  function paint(w,h,draw){
    const canvas=document.createElement("canvas");canvas.width=w;canvas.height=h;
    draw(canvas.getContext("2d"),w,h);
    const t=new T.CanvasTexture(canvas);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;
    return t;
  }
  function atlas(u,v,w,h,g=new T.PlaneGeometry()){
    const uv=g.attributes.uv;
    for(let i=0;i<uv.count;i++)uv.setXY(i,u+w*uv.getX(i),v+h*uv.getY(i));
    return g;
  }
  const cream=0xf0e3c9,red=0xc7141a,ink=0x202932,glass=0x223845,brass=0xc08d42;
  // Distant skyline behind actual relief, buildings, water and landmarks.
  const pan=artMap(city?'skyline':'summits');
  pan.wrapS=pan.wrapT=T.MirroredRepeatWrapping;
  const skyGeo=new ForestMesh();
  for(let i=0;i<=128;i++){
    const a=tau*(i/128-.5);
    for(let j=0;j<=1;j++){
      skyGeo.point(V(362*Math.sin(a),city?-42+j*369:-220+j*380,-362*Math.cos(a)),i/64-(city?.68:.5),j,new T.Color());
    }
    if(i)skyGeo.strip(i*2-2,i*2,1);
  }
  const sky=sheet(skyGeo.build(),new T.MeshBasicMaterial({map:pan,side:T.DoubleSide,fog:false,toneMapped:false,depthWrite:false}));
  sky.renderOrder=-5;
  scene.background=new T.Color(city?0x9ab5d3:0xa8d9f9);
  // Glossy water has animated ripples in world space.
  const waterMat=pbr(city?0x4c7b8c:0x2497a6,{roughness:.24,metalness:.19,envMapIntensity:1.2});
  const elapsed={value:0};
  waterMat.onBeforeCompile=sh=>{
    sh.uniforms.seconds=elapsed;
    sh.fragmentShader="uniform float seconds;\n"+sh.fragmentShader.replace("#include <normal_fragment_maps>",`
      #include <normal_fragment_maps>
      vec3 v=vec3(vViewPosition.z,vViewPosition.y,vViewPosition.x);
      float rip=sin(v.x*6.+sin(v.z*2.+seconds))*sin(v.z*3.+v.x*5.-seconds*2.);
      normal=normalize(normal+vec3(.025*rip,.065*rip,.04*rip));
    `);
  };
  const stones=[forestStone(3),forestStone(8)];
  for(const g of stones){
    const p=g.attributes.position,uv=g.attributes.uv;
    for(let i=0;i<p.count;i+=3){
      const normal=g.attributes.normal;
      const a=Math.abs(normal.getX(i)),b=Math.abs(normal.getY(i)),z=Math.abs(normal.getZ(i));
      for(let j=i;j<i+3;j++){
        const u=(a>z&&a>b)?p.getZ(j):p.getX(j);
        const v=(b>a&&b>z)?p.getZ(j):p.getY(j);
        uv.setXY(j,u*.79,v*.79);
      }
    }
  }
  const cliff=pbr(0xffffff,{map:artMap("cliff"),normalMap:artMap("cliff-n",true),roughness:.97});
  let reflect=null;
  function ribbon(start,offsets,mat,make,scale=1){
    const g=new ForestMesh(),n=offsets.length;
    for(let i=0;i<=128;i++){
      const s=start+i*.5;
      for(let j=0;j<n;j++){
        const [l,h,v,u,k]=make(s,offsets[j],j);
        g.point(V(c.center(s)+l,h,-s),u??l/scale,k??s/scale,new T.Color(v,v,v));
      }
      if(i)g.strip(i*n,(i-1)*n,n-1);
    }
    const o=sheet(g.build(),mat);segments.push({s:start+32,range:city?249:293,objects:[o]});return o;
  }
  const roadMap=artMap(city?"street":"dirt"),road=pbr(city?0x999ba1:0xe9dbca,
    {map:roadMap,bumpMap:roadMap,bumpScale:city?.014:.042,roughness:city?.44:.97,vertexColors:true});
  if(city&&!low){
    // Reflect the sky, lamps, vehicles and architecture in a reduced resolution
    // target aligned to the current stretch of road. Break reflections with grit.
    const mirror=new T.PerspectiveCamera(),matrix=new T.Matrix4();
    const target=new T.WebGLRenderTarget(high?640:384,high?380:216,{depthBuffer:true});
    root.userData.mirror=target;
    road.onBeforeCompile=sh=>{
      sh.uniforms.reflected={value:target.texture};sh.uniforms.proj={value:matrix};
      sh.vertexShader="varying vec4 projPoint;uniform mat4 proj;\n"+sh.vertexShader.replace("#include <project_vertex>","#include <project_vertex>\nprojPoint=proj*vec4(position,1.);");
      sh.fragmentShader="varying vec4 projPoint;uniform sampler2D reflected;\n"+sh.fragmentShader.replace("#include <opaque_fragment>",`
        vec2 q=projPoint.xy/max(.01,projPoint.w)*.5+.5;
        float grit=texture2D(map,vMapUv).g;
        float wet=smoothstep(.02,.16,texture2D(map,vMapUv*.41).r);
        q+=vec2(.018,.09)*(grit-.1);
        float mask=smoothstep(0.,.07,min(min(q.x,q.y),min(1.-q.x,1.-q.y)));
        float fr=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
        vec3 refl=texture2D(reflected,clamp(q,.0,1.)).rgb;
        outgoingLight=mix(outgoingLight,refl,mask*(.13+.54*fr)*(.24+.76*wet));
        #include <opaque_fragment>
      `);
    };
    let last=-100,lastT=-1;
    reflect=(s,cam,q)=>{
      if(!high&&Math.abs(last-s)<1.1&&Math.abs(q.t+q.roll-lastT)<.065)return;
      last=s;lastT=q.t+q.roll;
      const n=V(0,1,(c.base(s+3)-c.base(s-3))/6).normalize(),p=V(0,c.base(s),-s);
      mirror.copy(cam,false);mirror.position.addScaledVector(n,-2*n.dot(cam.position.clone().sub(p)));
      mirror.up.set(0,1,0).applyQuaternion(cam.quaternion).reflect(n);
      mirror.lookAt(mirror.position.clone().add(cam.getWorldDirection(V()).reflect(n)));
      mirror.updateMatrixWorld();matrix.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse);
      const old=renderer.shadowMap.autoUpdate,update=renderer.shadowMap.needsUpdate;
      renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=false;
      const visible=roadMeshes.filter(o=>o.visible);
      for(const o of visible)o.visible=false;
      const oldTarget=renderer.getRenderTarget();
      renderer.setRenderTarget(target);renderer.render(scene,mirror);renderer.setRenderTarget(oldTarget);
      renderer.shadowMap.autoUpdate=old;renderer.shadowMap.needsUpdate=update;
      for(const o of visible)o.visible=true;
    };
  }
  const wood=pbr(0xa9825b,{map:artMap("bark"),roughness:.98});
  const planks=pbr(0xc69c73,{vertexColors:true});
  const traffic=pbr(0xe4591a);
  function trail(start){
    const offsets=Array.from({length:17},(_,j)=>j/8-1);
    roadMeshes.push(ribbon(start,offsets,road,(s,f)=>{
      const l=f*c.half(s),shade=.99-.39*Math.abs(f)**3+.04*Math.cos(s+f*7);
      return [l,c.height(s,l),shade,(f+1)*.68,s/4.5];
    }));
    for(const e of c.events.filter(e=>e.s>=start&&e.s<start+64)){
      if(e.type==="o"){
        place(at(e.s,-.8),yaw(e.s));
        if(city){
          for(let k of [-.32,.32]){
            put(cube,inkMat,0x272b2c,k,.042,0,.49,.084,.49);
            put(cone,traffic,0xffffff,k,.4,0,.23,.72,.23);
            post(0xfff6df,k,.42,0,.124,.135,wall);
          }
        }else put(stones[0],cliff,0xbdb9b2,0,.078,0,.68,.44,.55);
      }
      for(const k of [-1,1]){
        const l=k*(c.half(e.s)+.06);
        place(at(e.s,l),yaw(e.s));
        post(ink,0,.49,0,.042,1.18);post(0xff6922,0,.92,0,.068,.36,lit);
        if(e.type==="j"){
          for(let n=0;n<3;n++)box(0xffd164,-k*.21,.65+n*.23,0,.4,.06,.065,0,0,k*.46,lit);
        }
      }
    }
    place();
  }
  const cone=new T.CylinderGeometry(.107,1,1,12),inkMat=wall;
  if(city){
    const fac=pbr(0xffffff,{map:artMap("facades"),roughness:.72});
    const shop=Array.from({length:4},(_,j)=>atlas(.004+.5*(j%2),.004+.5*(1-(j>>1)),.492,.492,new T.BoxGeometry()));
    const coach=pbr(0xffffff,{map:artMap("coach"),roughness:.3,envMapIntensity:.91});
    const shell=new T.BoxGeometry(1,1,1,12,16,24),uv=shell.attributes.uv,bp=shell.attributes.position;
    for(const [i,group] of shell.groups.entries()){
      const [x,y,w,h]=[[.946,.545,-.88,.43],[.066,.545,.88,.43],[.30,.82,.16,.03],[.3,.83,.2,.03],[.177,.043,.194,.451],[.624,.043,.2,.451]][i];
      const used=new Set();
      for(let j=group.start;j<group.start+group.count;j++){
        const a=shell.index.getX(j);if(used.has(a))continue;used.add(a);
        uv.setXY(a,x+uv.getX(a)*w,y+uv.getY(a)*h);
      }
    }
    for(let i=0;i<bp.count;i++){
      const v=V(bp.getX(i)*2.56,bp.getY(i)*4.04,bp.getZ(i)*10.8),u=v.clone().clamp(V(-1.04,-1.78,-5.16),V(1.04,1.78,5.16));
      v.sub(u).normalize().multiplyScalar(.24).add(u);
      v.z-=Math.max(0,v.y-1)**2*.36*Math.max(0,v.z-4)*.7;
      bp.setXYZ(i,v.x,v.y,v.z);
    }
    shell.computeVertexNormals();
    const walk=artMap("stonewalk");
    const pavement=pbr(0xaaa79f,{map:walk,vertexColors:true,bumpMap:walk,bumpScale:.015,roughness:.58});
    const yellow=pbr(0xe4b442,{vertexColors:true,roughness:.51});
    const windowM=pbr(0x254152,{roughness:.2,metalness:.45,envMapIntensity:1.55});
    const label=(title,color,bg)=>new T.MeshBasicMaterial({map:paint(512,96,(ctx,w,h)=>{
      ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);ctx.fillStyle=color;ctx.font="bold 60px Georgia";ctx.textAlign="center";ctx.fillText(title,w/2,69,w-24);
    })});
    const phone=label("TELEPHONE","#151b22","#fff4dc");
    const names=["PARK LANE","RIVER CAFÉ","THE CROWN","LONDON"].map(t=>label(t,"#fdebc6","#142b31"));
    const clock=new T.MeshBasicMaterial({map:paint(512,512,(g,w,h)=>{
      g.translate(256,256);g.fillStyle="#b27c36";g.fillRect(-256,-256,512,512);
      for(const [rad,color] of [[250,"#322d30"],[246,"#ecbd6c"],[235,"#1d242b"],[223,"#fff3d4"]]){
        g.beginPath();g.arc(0,0,rad,0,tau);g.fillStyle=color;g.fill();
      }
      g.strokeStyle=g.fillStyle="#172535";g.font="bold 39px Georgia";g.textAlign="center";
      for(let i=0;i<60;i++){
        g.fillRect(-2,-222,4,i%5?7:13);
        g.rotate(tau/60);
      }
      for(const n of ["XII","I","II","III","IV","V","VI","VII","VIII","IX","X","XI"]){
        g.fillText(n,0,-169);g.fillRect(-1,-153,2,70);g.rotate(tau/12);
      }
      for(const radius of [160,150,83,70,20]){
        g.beginPath();g.arc(0,0,radius,0,tau);g.lineWidth=4;g.stroke();
      }
      g.rotate(-.94);g.fillRect(-8,-136,16,159);g.rotate(1.94);g.fillRect(-5,-194,10,224);
    })});
    function bus(s,k){
      const offset=4.82*k;
      place(V(c.center(s)+offset,c.base(s)-.06,-s),yaw(s)+(k<0?0:PI),k*(c.base(s+.5)-c.base(s-.5)));
      put(shell,coach,0xffffff,0,2.34,0);
      box(ink,0,.39,0,2.1,.24,10.2);
      for(const side of [-1,1]){
        for(const z of [-3.02,2.92]){
          const x=1.16*side;
          put(cyl,wall,0x15181f,x,.51,z,.53,.31,.53,0,0,PI/2);
          put(cyl,metal,0x868384,x+.16*side,.51,z,.285,.025,.285,0,0,PI/2);
          put(cyl,metal,0x393e47,x+.18*side,.51,z,.167,.037,.167,0,0,PI/2);
        }
        rod(V(side,2.67,5.21),V(1.53*side,2.67,5.58),.035,ink);
        box(ink,1.52*side,2.49,5.61,.14,.35,.105);
        box(0xffedb5,side,.79,5.404,.26,.085,.02,0,0,0,lit);
        box(0xff391e,side,1.09,-5.406,.12,.19,.02,0,0,0,lit);
      }
    }
    function kiosk(s,k){
      place(V(c.center(s)+k*6.97,c.base(s)+.05,-s),yaw(s)-k*.29);
      put(cube,windowM,0xffffff,0,1.24,0,.94,2.23,.94);
      for(let face=0;face<4;face++){
        const a=face*PI/2,x=Math.sin(a),z=Math.cos(a);
        for(let i=-1.5;i<2;i++)box(red,x*.49+i*z*.316,1.15,z*.49-i*x*.316,.041,2.1,.055,a);
        for(let i=0;i<9;i++)box(red,x*.491,.24+i*.23,z*.491,1,.031,.054,a);
        put(flat,phone,0xffffff,.536*x,2.3,.536*z,.9,.175,1,a);
      }
      box(red,0,.15,0,1.05,.32,1.05);box(red,0,2.31,0,1.07,.42,1.07);
      put(ball,metal,red,0,2.49,0,.61,.187,.61);
    }
    // Plane trees, foliage and warm lamp glass along the Embankment.
    const leafRandom=rng(6184);
    const leaves=artMap("plane");
    const canopy=pbr(0xffffff,{map:leaves,side:T.DoubleSide,alphaTest:.47});
    const haloMap=paint(128,128,g=>{
      const a=g.createRadialGradient(64,64,1,64,64,64);
      a.addColorStop(0,"#ffecb3da");a.addColorStop(.24,"#ffb13c62");a.addColorStop(1,"#e46f1000");
      g.fillStyle=a;g.fillRect(0,0,128,128);
    });
    const glow=new T.MeshBasicMaterial({map:haloMap,side:T.DoubleSide,transparent:true,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false});
    function treeLondon(s,k){
      const offset=5.47*k;
      place(V(c.center(s)+offset,c.base(s)+.05,-s),yaw(s));
      post(0x665348,0,2.1,0,.219,4.46,wood);
      post(0x332d25,0,.09,0,.54,.25,wall);
      for(let i=0;i<9;i++){
        const a=i*2.39,b=V(Math.sin(a)*1.46,4.4+leafRandom()*2,Math.cos(a)*1.86);
        rod(V(0,2.3+leafRandom()*1.7,0),b,.094,0x443425,wall);
        for(let j=0;j<7;j++){
          const sz=1.93+leafRandom()*1.4;
          put(flat,canopy,j%2?0xd3cd8c:0xedb580,b.x+leafRandom()-.5,b.y+leafRandom()*1.6,b.z+leafRandom()-.5,sz,sz,1,leafRandom()*6,leafRandom()*2,leafRandom()*2);
        }
      }
      place();
    }
    function lamp(s,l){
      place(V(c.center(s)+l,c.base(s),-s));
      post(ink,0,2.42,0,.061,4.87);post(ink,0,.57,0,.127,1.26);
      for(const y of [.23,1.06,1.18,3.98,4.12,4.82])post(brass,0,y,0,.125,.055);
      for(const k of [-1,0,1]){
        let x=k*.51,y=k?4.44:4.96;
        if(k){rod(V(0,3.8,0),V(x,y-.2,0),.036,ink);post(ink,x,y-.088,0,.042,.28)}
        post(ink,x,y,0,.165,.08);
        put(cube,lit,0xffdb92,x,y+.235,0,.24,.421,.24,.5);
        put(flat,glow,0xffffff,x,y+.23,.15,1.58,1.58,1);
        for(const a of [-1,1])for(const b of [-1,1])post(ink,x+a*.129,y+.2,b*.129,.018,.48);
        put(pyramid,metal,ink,x,y+.55,0,.49,.25,.49);post(brass,x,y+.68,0,.025,.12);
      }
    }
    const steel=0x327795,trim=0xcee2ea;
    function westminster(){
      const s=117; place(V(c.center(s)+13,c.base(s)-1,-s),-.32);
      const sand=0xa3744a,dark=0x33262b;
      box(sand,0,15,0,6.7,30,6.7);
      for(const k of [-1,1])for(let i=-3;i<=3;i++){
        box(cream,3.36*k,14,i, .22,28,.26);
        box(cream,i,14,3.36*k,.26,28,.22);
        box(dark,i+.35,16,3.36*k,.17,21,.08);
        box(dark,k*3.36,16,i+.35,.08,21,.17);
      }
      for(const y of [2,6,11,16,21,26,27,28,34.8,35.5,37.7]){
        box(brass,0,y,0,7.44,.32,7.44);box(cream,0,y-.26,0,7.13,.14,7.13);
      }
      box(sand,0,32.2,0,7,10.3,7);
      for(let i=0;i<4;i++){
        const a=i*PI/2;put(flat,clock,0xffffff,3.53*Math.sin(a),31.4,3.53*Math.cos(a),6.31,6.31,1,a);
        for(let j=-4;j<=4;j++)box(dark,3.53*Math.sin(a)+j*.66*Math.cos(a),36.6,3.53*Math.cos(a)-j*.66*Math.sin(a),.33,1.69,.2,a);
      }
      put(pyramid,metal,ink,0,41,0,7.84,7,7.84);
      box(brass,0,41.91,0,3.9,1.87,3.9);
      put(pyramid,metal,ink,0,46.6,0,4.35,7.86,4.35);
      post(brass,0,50.57,0,.064,3);
      for(let k of [-1,1])for(let j of [-1,1]){
        post(sand,k*3.39,19,j*3.39,.249,38.5);
        put(pyramid,metal,brass,k*3.39,39,j*3.39,.6,3,.6);
      }
      for(let i=0;i<9;i++){
        put(shop[0],fac,0xe6be8f,8+i*4,7,0,4.1,14,8);
        box(brass,8+i*4,13.8,0,4.2,.46,8.4);
        box(cream,8+i*4,5.75,0,4.2,.43,8.4);
        for(let j=0;j<3;j++)box(dark,7+j*1.1+i*4,9,4.01,.71,6,.16);
        post(cream,6+i*4,9,4.03,.22,18);
        put(pyramid,metal,ink,6+i*4,18,4,.85,3,.85);
      }
      flush(s,310);
    }
    function londonEye(){
      const s=458;
      place(V(c.center(s)-47,c.base(s)-8,-s),.48);
      for(const j of [-1,1]){
        for(const k of [-1,1])rod(V(k*8,0,j*7),V(0,35,j*2.7),.68,cream);
        let last=V(0,64,j*.74);
        for(let i=1;i<=96;i++){
          const a=tau*i/96,p=V(Math.sin(a)*29,35+Math.cos(a)*29,j*.74);
          rod(last,p,.18,cream);if(i%2===0)rod(V(0,35,2.5*j),p,.051,cream);
          if(i%3===0 && j===1){
            put(ball,metal,glass,p.x,p.y,0,1.36,.95,1.36);
            box(cream,p.x,p.y-.64,0,2.25,.25,1.85);
          }
          last=p;
        }
      }
      rod(V(0,35,-3),V(0,35,3),1.52,cream);flush(s,326);
    }
    function bridgeTower(s){
      place(V(c.center(s),c.base(s),-s),yaw(s));
      for(const k of [-1,1]){
        let x=k*7.65;
        box(0xa99679,x,7,0,6.2,36,9.3);
        for(let j=0;j<4;j++){
          put(shop[2],fac,0xe6d4bb,x,3+j*6.2,0,6.27,6.38,9.41);
          box(cream,x,6+j*6.2,0,6.68,.37,9.72);
        }
        for(const i of [-1,1])for(const t of [-1,1]){
          post(cream,x+i*2.97,10,4.41*t,.57,33,wall);
          put(pyramid,metal,ink,x+i*2.97,28,4.41*t,1.57,4.5,1.57);
          post(brass,x+i*2.97,30,4.41*t,.06,1.8);
        }
        put(pyramid,metal,glass,x,29,0,6.71,8.19,9.75);
        post(brass,x,33,0,.084,2.51);
        box(red,x+.75,33.52,0,1.5,.87,.024);
        rod(V(0,12,0),V(5*k,7.3,0),.72,cream,wall);
      }
      box(cream,0,17,0,10,10,7);
      for(let i=-4;i<=4;i++)box(ink,i,17,3.56,.63,4,.2);
      for(let h of [12,14,20,22])box(0xa78a62,0,h,0,10,.37,8);
      flush(s,291);
    }
    westminster();londonEye();
    for(let s of [986,1112])bridgeTower(s);
    for(const k of [-1,1]){
      const cable=s=>V(c.center(s)+k*4.43,c.base(s)+4+18*Math.pow((s-1049)/63,2),-s);
      for(let i=0;i<42;i++){
        const s=986+i*3,a=cable(s),b=cable(s+3);
        rod(a,b,.36,steel);rod(a,V(a.x,c.base(s)+.8,-s),.08,steel);
        for(let h of [18.3,20.2])rod(V(a.x,c.base(s)+h,-s),V(b.x,c.base(s+3)+h,-s-3),.3,steel);
        rod(V(a.x,c.base(s)+18.3,-s),V(b.x,c.base(s+3)+20.2,-s-3),.13,trim);
      }
    }
    flush(1049,364);
    const open=s=>s>257&&s<525||s>898&&s<1220;
    const bank=(s,k)=>open(s)||(s<150&&k>0)||(s>=560&&s<720&&k<0);
    const railAt=(s,k)=>open(s)?4.2:7.7;
    const water=sheet(new T.PlaneGeometry(526,2100).rotateX(-PI/2),waterMat);
    water.rotation.x=-.073;water.position.set(0,c.base(680)-9,-680);
    for(let start=-64;start<c.len+64;start+=64){
      trail(start);
      for(const k of [-1,1]){
        for(const shift of [2.59,2.77])ribbon(start,[0,.081],yellow,(s,t)=>{
          const l=k*shift+t;return [l,c.height(s,l)+.012,.98];
        });
        ribbon(start,[-1,-.8,0,.7,1],pavement,(s,f)=>{
          const l=k*2.9+(f+k)*2.65;
          const depth=Math.abs(l)-2.9;
          return [l,depth<.01?c.height(s,l)+.075:c.base(s)+.053,depth<.01?.43:depth>4.49?.6:.95,l*.26,s*.26];
        });
        for(let i=0;i<32;i++){
          const s=start+i*2,l=railAt(s,k)*k;
          const bridge=open(s),frameColor=s>850?steel:0x22544d;
          const p=V(c.center(s)+l,c.base(s)+.06,-s);
          place();
          const end=V(c.center(s+2)+l,c.base(s+2)+.06,-s-2);
          rod(at(s,2.94*k,.04),at(s+2,2.94*k,.04),.079,0xb3a99b,wall);
          if(bank(s,k)){
            for(const h of [.14,.96])rod(p.clone().add(V(0,h,0)),end.clone().add(V(0,h,0)),.073,frameColor);
            for(let j=0;j<7;j++){
              const v=p.clone().lerp(end,j/7);
              post(frameColor,v.x,v.y+.54,v.z,j===0?.077:.026,1.08);
              if(!j)put(ball,metal,brass,v.x,v.y+1.12,v.z,.094,.1,.094);
            }
          }
          if(i%7===1 && (bridge||i!==22)){
            lamp(s,k*(bridge?3.77:6.16));
            if(!bridge&&s>0&&s<c.len-12&&(k===1||s>77)&&i%2===0&&
               ![31,167,229,553,620,698,765,851,1266,1320].some(b=>Math.abs(s+2-b)<7))treeLondon(s+2,k);
          }
        }
        for(let i=0;i<4;i++){
          const s=start+8+i*16;
          if(bank(s,k))continue;
          const w=16.95+1.8*r(),h=12.8+r()*7.8,id=(i+(k+1)+Math.floor(Math.abs(start/64)))%4;
          place(V(c.center(s)+k*13.9,c.base(s),-s),yaw(s));
          put(shop[id],fac,0xffffff,0,h*.5-.82,0,11.8,h+1.75,w);
          for(let a of [.22,.71,1]){
            box(cream,0,h*a-.14,0,12.34,.27,w+.07);
          }
          for(let j=0;j<3;j++){
            box(0x91694c,k*1.1,h+.98,5-j*4,.71,2.31,.86);
            box(cream,k*1.1,h+2.01,5-j*4,.81,.19,.95);
          }
          for(const j of [-1,1]){
            box(cream,-k*5.96,h*.48,j*7.9,.45,h+1.5,.51);
            box([0x184538,0x6e2f2c,0x232e45,0x794635][id],-k*6.37,2.98,j*4,1.62,.14,6.51,0,0,k*.25);
          }
          put(flat,names[id],0xffffff,-k*6.23,3.8,0,5.23,.69,1,-k*PI/2);
        }
        for(const s of [start+13,start+45]){
          if(open(s)||s<0)continue;
          if(s%64===13&&k<0||s%64===45&&k>0)kiosk(s,k);
          const bays=[31,167,229,553,620,698,765,851,1266,1320];

          for(let j=0;j<bays.length;j++)if(bays[j]>=s-13&&bays[j]<s+19 && k===(j%2?1:-1))bus(bays[j],k);
        }
      }
      place();
      for(let s=start;s<start+64;s+=8){
        if(c.feature(s)?.type==="j"){
          for(const k of [-1,1]){
            rod(at(s-.51,.05*k,.033),at(s-1.42,.84*k,.035),.062,cream,wall);
          }
        }
        if(!open(s))continue;
        for(const k of [-1,1]){
          const x=c.center(s)+k*(56+r()*29),h=10+24*r();
          put(shop[Math.floor(r()*4)],fac,0xf5eddf,x,c.base(s)-9+h/2,-s,14,h,11);
        }
      }
      flush(start+32);
    }
  }else{
    buildAlps();
  }
  function buildAlps(){
    const moss=artMap("grass"),rock=cliff.map;
    const meadow=pbr(0xcab881,{map:moss,bumpMap:moss,bumpScale:.041,vertexColors:true});
    const stone=pbr(0xd0c8bf,{map:rock,normalMap:cliff.normalMap,vertexColors:true});
    const flower=new T.IcosahedronGeometry(1,0),grass=understory(false),bush=understory(true),green=pbr(0xffe6ae,{vertexColors:true,side:T.DoubleSide});
    const tree=conifer(45,false),bark=pbr(0x9e8c78,{map:wood.map,vertexColors:true});
    const spruce=pbr(0xbcd2bc,{map:artMap("spruce"),vertexColors:true,side:T.DoubleSide,alphaTest:.49});
    // Blend distant terrain into the same cylindrical panorama as the sky.
    // Avoid an opaque fog wall cutting through the far side of the valley.
    for(const material of [stone,meadow,cliff,road]){
      material.onBeforeCompile=shader=>{
        shader.uniforms.scenery={value:pan};
        shader.fragmentShader="uniform sampler2D scenery;\n"+shader.fragmentShader.replace("#include <fog_fragment>",`
          #include <fog_fragment>
          vec3 ray=inverseTransformDirection(-vViewPosition,viewMatrix);
          vec2 panoUV=vec2(atan(ray.x,-ray.z)/6.2831853*2.+.5,
            (ray.y/max(.05,length(ray.xz))*362.+220.)/380.);
          vec3 back=linearToOutputTexel(texture2D(scenery,panoUV)).rgb;
          gl_FragColor.rgb=mix(gl_FragColor.rgb,back,smoothstep(82.,195.,length(vViewPosition)));
        `);
      };
    }
    const granite=0xb9b2af,rope=0xdcc399;
    const timber=paint(512,512,(g,w,h)=>{
      g.fillStyle="#a8764d";g.fillRect(0,0,w,h);
      for(let j=0;j<16;j++){
        g.fillStyle=j%3?"#c19067":"#d6a881";g.fillRect(0,j*32,w,30);
        for(let i=0;i<130;i++){
          g.fillStyle=r()<.5?"#6a30111e":"#ffeaba2b";
          g.fillRect(r()*w,j*32+r()*30,r()*200,.5+r());
        }
        g.fillStyle="#2e231d";g.fillRect(0,j*32+30,w,2);
        for(let x of [18,491])for(let dy of [6,23])g.fillRect(x,j*32+dy,4,4);
      }
    });
    timber.wrapS=timber.wrapT=T.RepeatWrapping;timber.anisotropy=4;
    planks.map=timber;planks.bumpMap=timber;planks.bumpScale=.011;planks.color.set(0xfff4e3);
    grass.userData.close=true;bush.userData.close=true;flower.userData.close=true;
    waterMat.transparent=true;waterMat.depthWrite=false;
    const ripple=waterMat.onBeforeCompile;
    waterMat.onBeforeCompile=shader=>{
      ripple(shader);
      shader.fragmentShader=shader.fragmentShader.replace("#include <opaque_fragment>",`
        diffuseColor.a*=1.-smoothstep(102.,205.,length(vViewPosition));
        #include <opaque_fragment>
      `);
    };
    const lake=sheet(new T.PlaneGeometry(705,725).rotateX(-PI/2),waterMat);
    const side=s=>Math.cos(s*.0081-.5);
    function hillside(s,l){
      const k=Math.sign(l),a=Math.max(0,Math.abs(l)-c.half(s)),uphill=k*side(s);
      const n=.3*Math.sin(l*2.7+.61*s)+.29*Math.sin(.31*s-l)+.14*Math.sin(s*.82+3.1*l);
      return c.height(s,k*c.half(s))+n*ease(clamp(a/2,0,1))
        +Math.min(1,a*.66)*(.19+.3*uphill)
        +a*(uphill*.64+.12*Math.sin(s*.08)-.16)+Math.max(0,a-3)*(.17*Math.cos(s*.19+l*.34)+.65*uphill);
    }
    function chalet(s,l){
      place(V(c.center(s)+l,hillside(s,l)-1.77,-s),yaw(s)+.34);
      box(0xb69b77,0,-1.85,0,7,13.5,6);
      box(0x734027,0,5.6,0,7.05,2.57,6.12);
      for(let k of [-1,1]){
        box(0x54433e,k*2,7.44,0,4.7,.26,7.8,0,0,-k*.41);
        box(0x8c4a31,k*2,7.28,0,4.71,.19,7.94,0,0,-k*.41);
        for(let j=-1;j<2;j++){
          box(glass,2.2*j,5.43,k*3.09,1.04,1.32,.08);
          for(let a of [-1,1])box(red,2.2*j+.75*a,5.43,k*3.1,.38,1.31,.08);
          box(cream,2.2*j,5.43,k*3.14,.051,1.3,.04);
          box(cream,2.2*j,5.39,k*3.14,1.04,.049,.04);
        }
        box(0x5c3625,0,4.13,k*3.45,7.38,.22,1.12);
        box(0x5c3625,0,4.92,k*3.86,7.38,.09,.11);
        for(let i=-16;i<=16;i++)box(0x764729,i*.224,4.5,k*3.87,.135,.82,.078);
      }
      put(pyramid,wall,0x71412a,0,7.38,0,7.6,1.65,7.24);
      box(0xb29282,2.4,7.82,.8,.67,2.6,.59);
      place();
    }
    function cableway(s){
      const point=t=>V(c.center(s)-76+t*152,c.base(s)+22+8*t-41*t*(1-t),-s-31*t);
      const p=point(0),d=point(1);
      for(let i=0;i<32;i++)rod(point(i/32),point((i+1)/32),.041,ink);
      for(const v of [p,d]){
        post(ink,v.x,v.y-37,v.z,.51,74);
        box(ink,v.x,v.y-.26,v.z,3,.6,3);
      }
      flush(s,263);
      for(let k=0;k<3;k++){
        const car=new T.Group();root.add(car);
        post(ink,0,-1.05,0,.068,2.11);
        box(ink,0,-1.91,0,2.48,.21,1.91);
        box(0xdc2223,0,-3.63,0,2.5,.87,1.92);
        box(0xd41b1d,0,-2.05,0,2.49,.18,1.95);
        put(cube,metal,0x203d4e,0,-2.61,0,2.44,1.23,1.85);
        for(let j=-1;j<=1;j++)for(let m of [-1,1])box(ink,j*1.21,-2.59,m*.93,.086,1.5,.08);
        flush(s,273,car);
        moving.push((u,q)=>{car.position.copy(point((.47+k/3+(q.t+q.roll)*.034)%1));car.rotation.z=.034*Math.sin(q.t*2+k)});
      }
    }
    for(const s of [74,425,876,1208,1537])cableway(s);
    // Distant 3D ridges with broken snow bands and deep glacial gullies.
    for(const k of [-1,1]){
      const geo=new ForestMesh();
      const n=18;
      for(let i=0;i<=540;i++){
        const s=i*4-256;
        const crest=-21+19*Math.sin(.017*s+k)+8*Math.cos(.042*s)+5*Math.sin(.12*s+k)+r()*2;
        for(let j=0;j<n;j++){
          const a=(k===1?j:n-1-j)/(n-1),e=1-Math.abs(a*2-1);
          const y=-104+e*(crest+104)+r()*2+Math.sin(.11*s+5*a)*3;
          const snow=clamp((y-28+13*Math.cos(.1*s-a*4)+r()*12)*.15,0,1);
          const shade=(.8+r()*.4)*(1+snow*4.4);
          geo.point(V(k*(41+a*143),c.base(s)+y,-s),s/14,a*13,new T.Color(shade*.95,shade,shade*1.09));
        }
        if(i)geo.strip(i*n,(i-1)*n,n-1);
      }
      sheet(geo.build(),stone);
    }
    for(let start=-64;start<c.len+64;start+=64){
      trail(start);
      for(const k of [-1,1]){
        const ofs=[0,.18,.39,.61,1.14,1.78,2.7,3.8,5.3,7,9,12,16,22,28,37,48,66,84];
        if(k<0)ofs.reverse();
        ribbon(start,ofs,meadow,(s,a)=>{
          const l=k*(c.half(s)+a);
          const deep=c.deck(s)?Math.min(57,Math.min(s%384,96-s%384)*3.2):0;
          const height=hillside(s,l)-deep*(1+.013*a)-Math.max(0,a-13)*.47;
          const fade=ease(clamp((a-10)/49,0,1));
          return [l,mix(height,c.base(s)-83,fade),.72+.17*Math.cos(s*.48+l)+.1*r(),(c.center(s)+l)/4,s/4];
        });
        for(let i=0;i<125;i++){
          const s=start+r()*64,near=i<89;
          if(c.deck(s))continue;
          const l=k*(c.half(s)+(near?.03+r()**2*5.2:3+r()*16));
          const size=near?.043+r()**3*.49:1+r()*2.4;
          const p=V(c.center(s)+l,hillside(s,l)-size*.32,-s);
          put(stones[i%2],cliff,granite,p.x,p.y,p.z,size,size*(.61+1.25*r()),size*(.6+r()),r()*6,r()*.34);
        }
        for(let i=0;i<19;i++){
          const s=start+i*3.4,l=k*(c.half(s)+6+r()*5);
          if(c.deck(s)||k*side(s)<.24||s>1400)continue;
          const size=2.15+r()*2.05;
          put(stones[i%2],cliff,0xb4abb0,c.center(s)+l,hillside(s,l)-1,-s,size,size*(1.9+r()),size*1.4,r()*.66,r()*.21);
        }
        for(let i=0;i<(low?86:152);i++){
          const s=start+r()*64,l=k*(c.half(s)+.03+r()**2*5.5);
          if(c.deck(s))continue;
          const p=V(c.center(s)+l,hillside(s,l)-.034,-s),scale=.54+r()*.92;
          put(i%8?grass:bush,green,i%4?0xffe7a5:0xb5ce84,p.x,p.y,p.z,scale,.85*scale,scale,r()*tau);
          if(i%3===0)for(let f=0;f<3;f++){
            const px=p.x+.13*r(),h=.14+r()*.18,pz=p.z+r()*.13;
            put(flower,wall,i%2?0xf9aa1a:0xb984ea,px,p.y+h,pz,.043,.029,.043);
            box(0x5c8529,px,p.y+h*.5-.024,pz,.009,h+.069,.009);
          }
        }
        for(let i=0;i<(start>1280?25:10);i++){
          const s=start+r()*64,l=k*(c.half(s)+2.4+r()*14);
          if(c.deck(s)||s<155||s<1200&&k*side(s)<.11)continue;
          const h=.21+r()*.36;
          for(let j=0;j<=1;j++)put(tree[j],j?spruce:bark,0xffffff,c.center(s)+l,hillside(s,l)-.18,-s,h*1.35,h,h*1.35,(s*42)%6);
        }
        for(let s=start;s<start+64;s+=4){
          if(!c.deck(s)&&k*side(s)>.32&&s<c.len-14)continue;
          const p=at(s,k*(c.half(s)+.22)),b=at(s+4,k*(c.half(s+4)+.22));
          post(0xc6a681,p.x,p.y+.35,p.z,.076,1.45,wood);
          post(0xdf3115,p.x,p.y+.98,p.z,.083,.21,wall);
          const mid=at(s+2,k*(c.half(s+2)+.22),.68);
          rod(p.clone().add(V(0,.84,0)),mid,.027,rope,wall);
          rod(mid,b.clone().add(V(0,.84,0)),.027,rope,wall);
          if(c.deck(s)){
            rod(p.clone().add(V(0,-.17,0)),b.clone().add(V(0,-.17,0)),.24,0x794229,wall);
            if(s%12===0)post(ink,p.x,p.y-17,p.z,.26,34);
          }
        }
      }
      if(start>1300)for(let i=0;i<3;i++)chalet(start+i*19,(i%2?1:-1)*10.4);
      flush(start+32);
    }
    for(const start of [384,1152]){
      for(let t=start;t<start+96;t+=32){
        const g=new ForestMesh();
        for(let i=0;i<=64;i++){
          const s=t+i*.5;
          for(let j=0;j<=12;j++){
            const l=(j/6-1)*(c.half(s)+.29);
            g.point(V(c.center(s)+l,c.height(s,l)+.021,-s),j/12,s/4,new T.Color(.94,.94,.94));
          }
          if(i)g.strip(i*13,(i-1)*13,12);
        }
        sheet(g.build(),planks);
      }
    }
    moving.push(s=>{lake.position.set(0,c.base(s)-73,-s)});
  }

  return (s,cam,q)=>{
    elapsed.value=q.t+q.roll;
    sky.position.copy(cam.position);
    for(const segment of segments){
      const d=segment.s-s;
      const visible=d<segment.range && d>(q.roll>0?-segment.range:-Math.max(58,segment.range-197));
      for(const o of segment.objects){
        o.visible=visible&&(!o.geometry.userData.close||d<(low?58:91));
        o.castShadow=!low&&o.isInstancedMesh&&!o.geometry.userData.close&&o.material!==lit&&!o.material.transparent&&d<94&&d>=-62;
      }
    }
    for(const fn of moving)fn(s,q);
    if(reflect)reflect(s,cam,q);
  };
}
