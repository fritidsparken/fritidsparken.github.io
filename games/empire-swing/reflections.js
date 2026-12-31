/* One mirrored view shared by the ponds, fountain pools and shallow rainwater.
   The projection cached with the texture keeps the water anchored in world space. */
window.makeReflections=function(renderer,scene,fx,skyTick) {
  const T=THREE;
  const mirror=new T.PerspectiveCamera(),eye=new T.Vector3(),forward=new T.Vector3(),up=new T.Vector3();
  const projection=new T.Matrix4(),vp=new T.Matrix4(),clip=new T.Frustum();
  const buffer=new T.WebGLRenderTarget(384,240,{depthBuffer:true,stencilBuffer:false,
    minFilter:T.LinearFilter,magFilter:T.LinearFilter,colorSpace:T.SRGBColorSpace});
  buffer.texture.name='Reflection • Madison Gardens';
  const geometry=new T.BufferGeometry(),pos=[],tex=[],style=[],indices=[],bounds=[];
  function pool(x,z,rx,rz,a,type,variation,phase=0){
    const base=pos.length/3,steps=type===0?100:64,cy=type===1?.021:.033;
    const c=Math.cos(a),s=Math.sin(a);
    function point(u,v,t){
      pos.push(x+c*u*rx-s*v*rz,cy,z+s*u*rx+c*v*rz);
      tex.push(u,v);style.push(type,t);
    }
    point(0,0,0);
    for(let i=0;i<steps;i++){
      const d=Math.PI*2*i/steps;
      const shape=type===0?.09*Math.sin(3*d)+.13*Math.sin(4*d)+.04*Math.cos(9*d+.5):
        .19*Math.sin(3*d+phase)+.1*Math.sin(5*d+phase)+.08*Math.sin(8*d)+.046*Math.sin(17*d+2);
      const r=1+variation*shape;
      point(Math.cos(d)*r,Math.sin(d)*r,1);
      indices.push(base,base+1+(i+1)%steps,base+1+i);
    }
    bounds.push(new T.Sphere(new T.Vector3(x,cy,z),Math.max(rx,rz)*1.3));
  }
  pool(66,28,15.7,23.5,-.2,0,1);pool(-54,-78,15.7,12.7,.4,0,1);
  for(const [x,z,r] of [[-34,103,7],[73,-84,8],[-82,64,7],[33,-15,6],[-42,-13,6]])pool(x,z,r*.49,r*.49,0,2,0);
  for(const [x,z,w,d,a] of [
    [2.4,-7.85,1.58,1.85,-.37],[3.8,-6.56,.74,.34,.1],[1.37,-6.77,.27,.25,0],
    [-4.47,-12.1,1.58,3.54,.12],[-3.14,-9.6,.59,.79,.55],[-2.08,-18.95,1.91,.73,.01],
    [2.87,-27.5,2.77,1.84,.23],[3.16,-46.5,2.57,2.85,-.28],[-1.88,-57.2,3.25,1.8,.22],
    [-2.3,-81.4,2.6,4.4,.15],[1.74,-126,3.4,1.91,.08],[-2.41,12.35,2.01,.71,.3],
    [2.83,30.84,1.48,2.85,-.38],[-3.21,63,2.08,4.2,.18],[3.1,98,1.54,4.1,-.28]
  ])pool(x,z,w,d,a,1,1,z);
  geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geometry.setAttribute('uv',new T.Float32BufferAttribute(tex,2));
  geometry.setAttribute('waterKind',new T.Float32BufferAttribute(style,2));geometry.setIndex(indices);
  const u={mirrorMap:{value:buffer.texture},mirrorVP:{value:projection},clock:fx.time,solar:fx.lightDir,dusk:fx.dusk};
  const water=new T.Mesh(geometry,new T.ShaderMaterial({
    uniforms:u,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2,
    vertexShader:`
      attribute vec2 waterKind;
      varying vec3 world;
      varying vec2 info,coord;
      varying vec4 rp;
      uniform mat4 mirrorVP;
      void main(){
        info=waterKind;world=position;coord=uv;
        rp=mirrorVP*vec4(world,1.);
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }`,
    fragmentShader:`
      uniform mat4 mirrorVP;
      uniform sampler2D mirrorMap;
      uniform float clock,dusk;
      uniform vec3 solar;
      varying vec3 world;
      varying vec2 info,coord;
      varying vec4 rp;
      float hash(vec2 p){
        vec3 a=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));
        a+=dot(a,a.yzx+33.33);
        return fract((a.x+a.y)*a.z);
      }
      float noise(vec2 p){
        vec2 i=floor(p),a=fract(p); a=a*a*(3.-2.*a);
        return mix(mix(hash(i),hash(i+vec2(1,0)),a.x),
                   mix(hash(i+vec2(0,1)),hash(i+vec2(1)),a.x),a.y);
      }
      void main(){
        vec3 ray=world-cameraPosition;
        float dist=length(ray);
        ray/=dist;
        float film=step(.5,info.x)*(1.-step(1.5,info.x));
        vec2 p=world.xz*vec2(1.1,3.2);
        float ripple=noise(p+clock*vec2(.17,.18));
        vec2 slopes=vec2(ripple,noise(p*1.64-clock*vec2(.08,.38)))-.5;
        float radius=length(coord);
        slopes+=step(1.5,info.x)*sin(radius*38.-clock*4.)*.23*coord;
        slopes*=mix(1.,.28,film);
        float grit=noise(world.xz*12.);
        float edge=1.-smoothstep(.72,.993,info.y+.15*film*(grit-.5));
        vec2 xy=rp.xy/max(.0001,rp.w)*.5+.5;
        vec2 uv=xy+slopes*vec2(.022,.031)*edge;
        float border=min(min(uv.x,1.-uv.x),min(uv.y,1.-uv.y));
        vec3 n=normalize(vec3(slopes.x*.18,1.,slopes.y*.20));
        vec3 reflection=texture2D(mirrorMap,clamp(uv,.001,.999)).rgb;
        float fres=.055+.945*pow(1.-clamp(-dot(ray,n),0.,1.),4.);
        vec3 base=mix(vec3(.026,.092,.093),vec3(.123,.078,.051),film);
        float amount=mix(.37,.23,film)+fres*.69;
        vec3 col=mix(base,reflection,clamp(amount*smoothstep(.0,.07,border),0.,1.));
        float sun=max(0.,dot(reflect(ray,n),solar));
        col+=vec3(1.,.619,.247)*pow(sun,350.)*(1.1-dusk*.36)*(.52+grit*.64);
        float opacity=mix(.95,.36+fres*.43,film);
        opacity*=mix(1.,1.-smoothstep(27.,96.,dist),film);
        opacity*=1.-smoothstep(390.,820.,dist);
        gl_FragColor=vec4(col,edge*opacity);
      }`
  }));
  water.name='Speglingar i parken';water.renderOrder=12;scene.add(water);
  const excluded=[];
  scene.traverse(o=>{if(o.name==='Promenade'||o.name==='Les rues de Paris'||o.name.startsWith('Asfalt,')||o.name==='Solar glow'||o.name==='Trafik'||o.name==='Trafic parisien'||o.name==='Takdetaljer'||o.name==='Lamps and benches'||o.name==='Lyktstolpar och signaler')excluded.push(o)});
  const previous=[],oldPos=new T.Vector3(),oldDir=new T.Vector3();let last=-20,frames=0;
  function refresh(camera,force=false) {
    const quality=fx.quality.value,time=fx.time.value;
    vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    clip.setFromProjectionMatrix(vp);
    water.visible=false;
    if(camera.position.y<725){
      for(const b of bounds){
        if(!clip.intersectsSphere(b))continue;
        const maxRange=b.radius<4.7?102:740;
        if(camera.position.distanceToSquared(b.center)<maxRange*maxRange){water.visible=true;break}
      }
    }
    if(!water.visible)return;
    // Reproject the last planar image as the camera moves. Most of the
    // mirrored surface is subpixel at the top of the swing.
    const w=quality===2?576:quality===1?376:232;
    const h=Math.round(Math.min(w*1.5,w/camera.aspect));
    const changed=w!==buffer.width||h!==buffer.height;
    camera.getWorldDirection(forward);
    const near=camera.position.y<95;
    const interval=near?(quality===2?.035:quality===1?.068:.12):(quality===2?.14:quality===1?.2:.32);
    const moved=camera.position.distanceToSquared(oldPos)>(near?1:13)||oldDir.dot(forward)<.9996;
    if(!changed&&!force&&time-last<(moved?interval:.18))return;
    if(changed)buffer.setSize(w,h);
    last=time;oldDir.copy(forward);oldPos.copy(camera.position);
    eye.copy(camera.position);eye.y=-eye.y+.05;
    up.set(0,1,0).applyQuaternion(camera.quaternion);up.y*=-1;
    forward.y*=-1;
    mirror.position.copy(eye);mirror.up.copy(up);
    mirror.lookAt(forward.add(eye));
    mirror.fov=camera.fov+5;mirror.aspect=camera.aspect;mirror.near=camera.near;mirror.far=camera.far;
    mirror.updateProjectionMatrix();mirror.updateMatrixWorld();
    projection.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse);
    const rt=renderer.getRenderTarget();
    for(let i=0;i<excluded.length;i++)previous[i]=excluded[i].visible;
    // All solids sit above y=0. Remove the two ground planes to prevent
    // occlusion from below and hide the water to avoid framebuffer feedback.
    water.visible=false;skyTick(mirror);excluded.forEach(o=>o.visible=false);
    try{
      renderer.setRenderTarget(buffer);renderer.clear();renderer.render(scene,mirror);frames++;
    }finally{
      renderer.setRenderTarget(rt);water.visible=true;
      excluded.forEach((o,i)=>o.visible=previous[i]);skyTick(camera);
    }
  }
  return {refresh,water,buffer,get passes(){return frames}};
};
