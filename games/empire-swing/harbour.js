/* Skeppsholmen • a timber landing pier, cast-iron fittings and the open
   Saltsjön. All structures are true meshes, with a clear central run-out. */
window.makeHarbour=function(scene,fx,assets){
  const T=THREE;
  const pier=new T.Group();scene.add(pier);pier.name='Bryggan';
  const planks=assets.deck;
  planks.colorSpace=T.SRGBColorSpace;
  planks.wrapS=planks.wrapT=T.RepeatWrapping;
  planks.repeat.set(3,672);planks.anisotropy=8;
  const floor=new T.MeshStandardMaterial({map:planks,color:0xdfd5c6,roughness:.65,metalness:.012,
    bumpMap:planks,bumpScale:.024});
  floor.onBeforeCompile=s=>{
    s.uniforms.seaSun=fx.lightDir;
    s.vertexShader='varying vec3 quay;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n quay=(modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader='varying vec3 quay;uniform vec3 seaSun;\n'+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 p=quay.xz;
      float edge=smoothstep(3.75,4.52,abs(p.x));
      vec2 board=floor(vec2(p.x/3.+.5,p.y/2.5*14.));
      float muted=fract(sin(dot(mod(board,71.),vec2(12.37,40.13)))*1242.3);
      float near=1.-smoothstep(8.,45.,distance(quay,cameraPosition));
      float seam=abs(fract(p.x/3.)-.5);
      float ao=1.-.52*smoothstep(.496,.5,seam)*near;
      ao*=1.-edge*.36;
      float occlusion=length(vec2(abs(p.x)-4.31,mod(p.y+3.,6.)-3.));
      ao*=.52+.48*smoothstep(.08,.51,occlusion);
      diffuseColor.rgb*=ao*(.94+.14*near*(muted-.44));
    `).replace('#include <roughnessmap_fragment>',`
      #include <roughnessmap_fragment>
      roughnessFactor=clamp(roughnessFactor-edge*.26+.16*(diffuseColor.g-.38),.26,.8);
    `);
  };
  const top=new T.Mesh(new T.PlaneGeometry(9,1680,3,420).rotateX(-Math.PI/2),floor);
  top.receiveShadow=true;pier.add(top);
  const metal=new T.MeshPhongMaterial({color:0xffffff,specular:0x88776b,shininess:47});
  const lit=new T.MeshBasicMaterial({color:0xffe6aa});
  const cube=new T.BoxGeometry(1,1,1),cyl=new T.CylinderGeometry(1,1,1,12),smooth=new T.CylinderGeometry(1,1,1,24);
  const life=new T.TorusGeometry(.355,.082,9,38),tape=new T.TorusGeometry(.355,.086,9,5,.31);
  const v=new T.Object3D(),dark=0x343b3c,rust=0x9a6636,tar=0x514139,steel=0x889092;
  let batches=new Map();
  function add(shape,x,y,z,w,h,d,col,rz=0,ry=0,mat=metal){
    v.position.set(x,y,z);v.scale.set(w,h,d);v.rotation.set(0,ry,rz);v.updateMatrix();
    const id=shape.id+'-'+mat.id;
    if(!batches.has(id))batches.set(id,{shape,mat,list:[]});
    batches.get(id).list.push([v.matrix.clone(),new T.Color(col)]);
  }
  function finish(close){
    const mount=new T.Group();pier.add(mount);
    for(const {shape,mat,list} of batches.values()){
      const mesh=new T.InstancedMesh(shape,mat,list.length);
      list.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,c)});
      mesh.castShadow=close&&mat===metal;mesh.receiveShadow=close;mount.add(mesh);
    }
    batches.clear();return mount;
  }
  for(const s of [-1,1]){
    add(cube,s*4.43,-.26,0,.26,.57,1680,tar);
    add(cube,s*4.47,.038,0,.15,.06,1680,rust);
    add(cube,s*4.22,.03,0,.034,.035,1680,steel);
    for(let n=-120;n<=120;n++){
      const z=6*n,x=s*4.31;
      add(n%2?cube:cyl,x,-.78,z,.19,1.56,.19,tar);
      if(Math.abs(z)>90&&n%2)continue;
      add(cyl,x,.348,z,.111,.7,.111,dark);
      add(cyl,x,.666,z,.139,.089,.139,rust);
      add(cyl,x,.739,z,.112,.09,.112,0xffe4ae,0,0,lit);
      add(cyl,x,.808,z,.142,.06,.142,dark);
    }
    // Steel caissons under the four swing legs.
    for(const q of [-1,1]){
      add(smooth,25*s,-1,46*q,4.37,2,4.37,0x686967);
      add(smooth,25*s,-.62,46*q,4.48,.24,4.48,dark);
    }
  }
  const main=finish(false);
  for(const s of [-1,1]){
    for(let n=-15;n<=15;n++){
      const x=s*4.31,z=6*n;
      for(const [h,r,c] of [[.06,.228,dark],[.117,.18,steel],[.178,.149,dark],[.58,.129,rust],[.859,.103,rust]]){
        add(smooth,x,h,z,r,.045,r,c);
      }
      for(let j=0;j<4;j++)add(cyl,x+.18*Math.cos(j*1.571),.093,z+.18*Math.sin(j*1.571),.023,.033,.023,steel);
      if(n%4===-2||n%4===2){
        add(cube,x,.97,z,.066,.52,.085,steel);
        add(life,x,.886,z+.185,1,1,1,0xc83516);
        for(let j=0;j<4;j++)add(tape,x,.886,z+.185,1,1,1,0xfff9df,Math.PI*.5*j+.616);
      }
    }
  }
  const detail=finish(true);
  // Two continuously curved hand ropes. Sample their quadratic sag once.
  const positions=[],indices=[],normals=[];
  for(const side of [-1,1])for(const offset of [.55,.32]){
    const steps=6,res=5;
    for(let j=0;j<=30*steps;j++){
      const u=(j%steps)/steps,z=-90+6*j/steps;
      const i=positions.length/3;
      for(let k=0;k<res;k++){
        const a=2*Math.PI*k/res,x=Math.cos(a),y=Math.sin(a);
        positions.push(side*4.31+.02*x,offset-.69*u*(1-u)+.02*y,z);
        normals.push(x,y,0);
        const b=i+k,c=i+(k+1)%res;
        if(j>0)indices.push(b-res,c-res,b,b,c-res,c);
      }
    }
  }
  const rope=new T.BufferGeometry();
  rope.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  rope.setAttribute('normal',new T.Float32BufferAttribute(normals,3));rope.setIndex(indices);
  const ropes=new T.Mesh(rope,new T.MeshLambertMaterial({color:0x816347}));ropes.castShadow=true;detail.add(ropes);
  return (time,camera)=>{
    detail.visible=camera.position.y<120&&Math.abs(camera.position.z)<192;
    main.visible=camera.position.y<630;
    lit.color.setRGB(1.16+1.5*fx.dusk.value,.65+.34*fx.dusk.value,.21);
  };
};

// Reflect the actual skyline, ferry and moving rides in a projected planar
// texture. Reuse its view-projection between updates so waves never stick to
// screen space. At altitude the Fresnel weighting makes a sky sample suffice.
window.makeSea=function(r,scene,fx,skyTick){
  const T=THREE,vp=new T.Matrix4(),mirror=new T.PerspectiveCamera();
  const target=new T.WebGLRenderTarget(440,260,{depthBuffer:true,stencilBuffer:false,
    minFilter:T.LinearFilter,magFilter:T.LinearFilter,colorSpace:T.SRGBColorSpace});
  const sea=new T.Mesh(new T.PlaneGeometry(6400,6400,56,56).rotateX(-Math.PI/2),new T.ShaderMaterial({
    uniforms:{image:{value:target.texture},mirrorVP:{value:vp},solar:fx.lightDir,dusk:fx.dusk,t:fx.time,quality:fx.quality},
    vertexShader:`
      uniform mat4 mirrorVP;
      varying vec3 vPos;
      varying vec4 refl;
      void main(){
        vec4 p=modelMatrix*vec4(position,1.);
        vPos=p.xyz;refl=mirrorVP*p;
        gl_Position=projectionMatrix*viewMatrix*p;
      }`,
    fragmentShader:`
      uniform sampler2D image;
      uniform vec3 solar;
      uniform float t,dusk,quality;
      varying vec3 vPos;
      varying vec4 refl;
      float hash(vec2 p){
        vec3 h=fract(p.xyx*.1031);h+=dot(h,h.yzx+33.33);
        return fract((h.x+h.y)*h.z);
      }
      vec2 waterGradient(vec2 p){
        vec2 i=floor(p),u=fract(p);
        float a=hash(i),b=hash(i+vec2(1.,0.)),c=hash(i+vec2(0.,1.)),d=hash(i+1.);
        return 6.*u*(1.-u)*(vec2(b-a,c-a)+(a-b-c+d)*u.yx*u.yx*(3.-2.*u.yx));
      }
      void main(){
        vec3 d=vPos-cameraPosition;
        float range=length(d);d/=range;
        vec2 p=vPos.xz;
        vec2 grad=.045*waterGradient(p*vec2(.55,1.13)+vec2(.18,-.34)*t);
        grad+=.024*waterGradient(p*vec2(1.56,2.4)+vec2(-.49,-.53)*t);
        if(quality>.5&&range<100.)grad+=.027*waterGradient(p*vec2(3.7,7.2)-vec2(.54,.97)*t)*(1.-smoothstep(23.,99.,range));
        grad+=.009*cos(p.yx*vec2(2.7,1.7)+t);
        vec3 n=normalize(vec3(grad.x,1.,grad.y));
        vec3 ray=reflect(d,n);
        float glint=max(0.,dot(ray,solar));
        float fr=pow(1.-clamp(-dot(d,n),0.,1.),4.);
        vec3 horizon=mix(vec3(.48,.46,.54),vec3(.99,.52,.19),pow(glint,8.));
        vec3 sky=mix(horizon,vec3(.085,.213,.396),smoothstep(.06,.68,ray.y));
        sky*=1.-.42*dusk;
        vec2 uv=.5+.5*refl.xy/max(.0001,refl.w);
        uv+=grad*vec2(.16,.42)*(.55+.55*fr);
        float edge=min(min(uv.x,1.-uv.x),min(uv.y,1.-uv.y));
        float k=smoothstep(.001,.074,edge)*(1.-smoothstep(35.,132.,cameraPosition.y))*step(.01,refl.w);
        vec3 reflected=mix(sky,texture2D(image,clamp(uv,.001,.999)).rgb,k);
        vec3 col=mix(vec3(.012,.053,.077),reflected,.22+fr*.65);
        col+=vec3(1.,.53,.145)*(pow(glint,240.)*.74+pow(glint,1150.)*4.6)*(1.-.46*dusk);
        float shadow=smoothstep(4.5,8.,abs(p.x));
        col*=.52+.48*shadow;
        col=mix(col,horizon*(1.-.35*dusk),smoothstep(550.,3050.,range));
        gl_FragColor=vec4(col,1.);
      }`
  }));
  sea.position.y=-.90;sea.name='Saltsjön';sea.renderOrder=5;scene.add(sea);
  const omit=[];scene.traverse(o=>{if(['Solar glow','Bryggan'].includes(o.name))omit.push(o)});
  const forward=new T.Vector3(),eye=new T.Vector3(),up=new T.Vector3(),lastDir=new T.Vector3(),lastEye=new T.Vector3();
  let stamp=-1,passes=0;
  function refresh(cam,force){
    const tier=fx.quality.value,time=fx.time.value;
    cam.getWorldDirection(forward);
    if(cam.position.y>133||forward.y>.79)return;
    const angle=Math.abs(lastDir.dot(forward));
    const fast=angle<.996||lastEye.distanceToSquared(cam.position)>3.6;
    if(!force&&time>=stamp&&time-stamp<(fast?[.12,.071,.036][tier]:[.25,.14,.08][tier]))return;
    stamp=time;lastDir.copy(forward);lastEye.copy(cam.position);
    const w=[288,432,668][tier],h=Math.round(w*Math.min(1.56,1/cam.aspect));
    if(w!==target.width||h!==target.height)target.setSize(w,h);
    eye.copy(cam.position);eye.y=-1.8-eye.y;
    up.set(0,1,0).applyQuaternion(cam.quaternion);up.y*=-1;forward.y*=-1;
    mirror.position.copy(eye);mirror.up.copy(up);mirror.lookAt(forward.add(eye));
    mirror.fov=Math.min(110,cam.fov+9);mirror.aspect=cam.aspect;mirror.near=cam.near;mirror.far=cam.far;
    mirror.updateProjectionMatrix();mirror.updateMatrixWorld();vp.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse);
    const rt=r.getRenderTarget();
    sea.visible=false;skyTick(mirror);for(const n of omit)n.visible=false;
    try{r.setRenderTarget(target);r.clear();r.render(scene,mirror);passes++}
    finally{r.setRenderTarget(rt);sea.visible=true;for(const n of omit)n.visible=true;skyTick(cam)}
  }
  return {refresh,water:sea,buffer:target,get passes(){return passes}};
};
