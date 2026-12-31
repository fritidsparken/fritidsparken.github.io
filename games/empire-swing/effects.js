/* Shared illumination, camera depth, contact shading and shutter integration.
   World render buffers use linear lighting. The player and controls stay sharp. */
window.makeLighting=function(renderer,scene,tier){
  const T=THREE;
  const fx={time:{value:0},quality:{value:tier},dusk:{value:.16},
    sun:{value:new T.Vector3(.74,.45,-1).normalize()},lightDir:{value:new T.Vector3(.232,.276,-1).normalize()}};
  const sky=new T.HemisphereLight(0xfff6f5,0xb4a1ad,1.65),key=new T.DirectionalLight(0xffddae,2.4);
  key.castShadow=true;key.name='Kvällssol';scene.add(sky,key,key.target);
  const shadow=key.shadow;
  const resolution=tier===2?1536:tier===1?1024:768;
  shadow.mapSize.set(resolution,resolution);
  Object.assign(shadow.camera,{left:-108,right:108,top:107,bottom:-107,near:1,far:790});
  shadow.camera.updateProjectionMatrix();shadow.normalBias=.115;shadow.bias=-.00015;shadow.radius=2;
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate=false;
  const warm=new T.Color(0xffdfb8),red=new T.Color(0xffae73);
  const clear=new T.Color(0xfff7f5),blue=new T.Color(0xa6c0ed);
  const haze=new T.Color(0xf6b990),rose=new T.Color(0xc68686);
  const sunTarget=new T.Vector3(),parkSun=new T.Vector3();
  let stamp=-10;
  fx.advance=function(time,force=false){
    // A long late-afternoon cycle. The scene can be sampled at a fixed time
    // by the asset compiler without introducing a jump at the 360° seam.
    fx.time.value=time;
    const dusk=fx.dusk.value=.10+.70*(.5-.5*Math.cos(time*.033));
    const cloud=.96+.036*Math.cos(time*.21)+.012*Math.cos(time*.53);
    const az=.227+.096*dusk,el=.284-.156*dusk;
    fx.lightDir.value.set(Math.sin(az)*Math.cos(el),Math.sin(el),-Math.cos(az)*Math.cos(el));
    fx.sun.value.set(.728+.024*dusk,.49-.145*dusk,-1).normalize();
    sky.color.copy(clear).lerp(blue,dusk);sky.intensity=1.74-.35*dusk;
    key.color.copy(warm).lerp(red,dusk);key.intensity=(2.72-1.29*dusk)*cloud;
    scene.fog.color.copy(haze).lerp(rose,.7*dusk);
    scene.fog.density=.00073+.00006*dusk;
    // A fixed light frustum keeps shadows on the promenade stable as the
    // rider climbs. Only update when the direction actually changes.
    if(force||time-stamp>[1.25,.67,.34][fx.quality.value]||time<stamp){
      stamp=time;
      parkSun.set(.45+.12*dusk,.433-.10*dusk,-1).normalize();
      sunTarget.set(0,7,-4);
      key.position.copy(parkSun).multiplyScalar(448).add(sunTarget);
      key.target.position.copy(sunTarget);
      renderer.shadowMap.needsUpdate=true;
    }
  };
  fx.advance(0,true);
  return fx;
};
window.makeOptics=function(renderer,fx){
  const T=THREE;
  const depth=new T.DepthTexture(1,1,T.UnsignedIntType);
  depth.name='Camera depth';depth.minFilter=depth.magFilter=T.NearestFilter;
  const world=new T.WebGLRenderTarget(1,1,{depthTexture:depth,depthBuffer:true,stencilBuffer:false,
    minFilter:T.LinearFilter,magFilter:T.LinearFilter,colorSpace:T.SRGBColorSpace});
  world.texture.name='Manhattan • scene color';
  const screen=new T.Scene(),eye=new T.OrthographicCamera(-1,1,1,-1,0,1);
  const size=new T.Vector2(),current=new T.Matrix4(),previous=new T.Matrix4();
  const uniforms={
    sceneColor:{value:world.texture},sceneDepth:{value:depth},pixel:{value:new T.Vector2()},
    cameraRange:{value:new T.Vector2()},lens:{value:new T.Vector2()},
    focus:{value:0},reproject:{value:new T.Matrix4()},amount:{value:0},quality:fx.quality,dusk:fx.dusk
  };
  const filter=new T.ShaderMaterial({uniforms,depthWrite:false,depthTest:false,
    vertexShader:`
      varying vec2 v;
      void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}
    `,
    fragmentShader:`
      precision highp float;
      varying vec2 v;
      uniform sampler2D sceneColor,sceneDepth;
      uniform vec2 pixel,cameraRange,lens;
      uniform mat4 reproject;
      uniform float amount,quality,dusk,focus;
      float linearZ(float d){
        float n=cameraRange.x, f=cameraRange.y;
        return (n*f)/(f-(f-n)*d);
      }
      vec3 pointAt(vec2 tc,float z){
        return vec3((tc*2.-1.)*lens,-1.)*z;
      }
      float sampleAO(vec2 tc,vec3 p,vec3 normal,float range){
        float z=linearZ(texture2D(sceneDepth,tc).x);
        vec3 h=pointAt(tc,z)-p;
        float ds=max(dot(h,h),.0000001);
        float horizon=max(0.,dot(normal,h)*inversesqrt(ds)-.105);
        return horizon*max(0.,1.-ds/(range*range))*smoothstep(.0001,.004,ds);
      }
      float ambient(vec3 p,vec3 normal){
        if(p.z< -620.||quality<.5&&p.z< -35.)return 1.;
        float radius=min(13.,.34-.036*p.z);
        vec2 screenR=clamp(.39*radius/(-p.z*lens.y*pixel.y),3.,32.)*pixel;
        // A rotated golden-angle kernel works on the true perspective depth.
        float jitter=fract(52.982*fract(dot(floor(gl_FragCoord.xy*.5),vec2(.06711056,.00583715))));
        float a=jitter*1.35;
        vec2 delta=vec2(cos(a),sin(a));
        float n=quality>1.5?7.:quality>.5?4.:3.;
        float occ=0.;
        for(int i=0;i<9;++i){
          if(float(i)>=n)break;
          vec2 tc=v+delta*screenR*((float(i)+1.)/n);
          occ+=sampleAO(tc,p,normal,radius);
          delta=mat2(-.73737,.67549,-.67549,-.73737)*delta;
        }
        float strength=(1.-smoothstep(400.,730.,-p.z))*1.28;
        return max(.63,1.-strength*occ/n);
      }
      vec3 shutter(vec3 base,float z,float d) {
        if(amount<.015)return base;
        // World-space reconstruction and projection by the last camera, in
        // one multiply. Rotation, perspective and translation all contribute.
        vec4 old=reproject*vec4(v*2.-1.,d*2.-1.,1.);
        if(old.w<.001)return base;
        vec2 velocity=(old.xy/old.w*.5+.5-v)*amount;
        float magnitude=length(velocity/pixel);
        if(magnitude<.65)return base;
        velocity*=min(1.,(.019/pixel.y)/magnitude);
        if(focus>.5)velocity*=smoothstep(focus+.4,focus+3.1,z);
        float n=quality>1.5?6.:quality>.5?4.:2.;
        float weight=1.6;
        vec3 result=base*weight;
        for(int i=1;i<=8;i++){
          if(float(i)>n)break;
          float t=float(i)/n;
          vec2 tc=clamp(v+velocity*t,vec2(.001),vec2(.999));
          float other=linearZ(texture2D(sceneDepth,tc).x);
          float same=1.-smoothstep(.065,.48,abs(other-z)/max(z,.01));
          float k=(1.-.56*t)*same;
          result+=texture2D(sceneColor,tc).rgb*k;
          weight+=k;
        }
        return result/weight;
      }
      void main(){
        float d=texture2D(sceneDepth,v).x;
        float z=linearZ(d);
        vec3 p=pointAt(v,z);
        vec3 n=cross(dFdx(p),dFdy(p));
        n*=inversesqrt(max(1.e-14,dot(n,n)));
        vec3 c=texture2D(sceneColor,v).rgb;
        if(quality>.5&&d<.99999){
          // Keep the athlete and near ground crisply separated from the
          // background without another full-resolution image pass.
          float coc=focus>.5?smoothstep(focus+1.,focus+16.,z):0.;
          float tap=.54+1.12*coc;
          // Blend just the high-contrast, sub-pixel edges of the city.
          vec3 a=texture2D(sceneColor,v+pixel*vec2(tap,tap)).rgb;
          vec3 b=texture2D(sceneColor,v-pixel*vec2(tap,tap)).rgb;
          vec3 h=texture2D(sceneColor,v+pixel*vec2(tap,-tap)).rgb;
          vec3 j=texture2D(sceneColor,v-pixel*vec2(tap,-tap)).rgb;
          float l=dot(abs(a-b)+abs(h-j),vec3(.21,.72,.07));
          c=mix(c,(a+b+h+j)*.25,max(.72*coc,smoothstep(.094,.48,l)*.52));
        }
        c=shutter(c,z,d);
        c*=ambient(p,n);
        // Soft print contrast, cool reflected skylight and a warm highlight
        // shoulder. Preserve shadow detail when the sun sets.
        float Y=dot(c,vec3(.2126,.7152,.0722));
        c=mix(vec3(Y),c,.95);
        c*=vec3(1.04,1.007,.989);
        c*=.93+.126*smoothstep(.025,.52,Y);
        c+=vec3(.001,.0035,.007)*(1.-smoothstep(.01,.32,Y));
        c/=1.+.105*max(c-.62,vec3(0.));
        c*=1.-.16*dot(v-.5,v-.5);
        gl_FragColor=vec4(max(c,vec3(0.)),1.);
        #include <colorspace_fragment>
      }
    `});
  const quad=new T.Mesh(new T.PlaneGeometry(2,2),filter);
  quad.frustumCulled=false;screen.add(quad);
  let stamp=-100;
  function reset(){stamp=-100}
  function render(scene,camera,speed){
    renderer.getDrawingBufferSize(size);
    const changed=size.x!==world.width||size.y!==world.height;
    if(changed)world.setSize(size.x,size.y);
    uniforms.pixel.value.set(1/size.x,1/size.y);
    uniforms.cameraRange.value.set(camera.near,camera.far);
    uniforms.focus.value=fx.jumping?fx.focusDistance||5:0;
    const m=camera.projectionMatrix.elements;
    uniforms.lens.value.set(1/m[0],1/m[5]);
    current.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    const dt=fx.time.value-stamp;
    const ok=!changed&&dt>0&&dt<.16;
    uniforms.amount.value=ok?Math.min(.93,.006/dt)*T.MathUtils.smoothstep(speed,6,74):0;
    uniforms.reproject.value.copy(current).invert().premultiply(previous);
    previous.copy(current);stamp=fx.time.value;
    renderer.setRenderTarget(world);renderer.clear();renderer.render(scene,camera);
    renderer.setRenderTarget(null);renderer.clear();renderer.render(screen,eye);
  }
  return {render,reset,world,uniforms};
};
