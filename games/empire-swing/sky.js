window.makeSky=function(scene,skyMap,fx){
  const T=THREE;
  const sun=fx.lightDir.value;
  const sky=new T.Mesh(new T.SphereGeometry(4650,32,16),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,uniforms:{skyMap:{value:skyMap},dusk:fx.dusk,sunDir:fx.lightDir,clock:fx.time},
    vertexShader:`
    varying vec3 dir;
    void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
    `,
    fragmentShader:`
    uniform sampler2D skyMap; uniform float dusk,clock; uniform vec3 sunDir;
    varying vec3 dir;
    void main(){
      vec3 d=normalize(dir);
      float az=atan(d.x,-d.z);
      float alt=asin(clamp(d.y,-.99999,.99999));
      vec2 uv=vec2(fract(.593+(az-atan(sunDir.x,-sunDir.z)+sin(clock*.035)*.006*smoothstep(.32,.68,alt))*.15915494),.5265+(alt-asin(sunDir.y))*.31831);
      
      vec3 photo=texture2D(skyMap,uv).rgb;
      float edge=min(uv.x,1.-uv.x);
      vec3 seam=texture2D(skyMap,vec2(.024,uv.y)).rgb;
      photo=mix(seam,photo,smoothstep(.002,.035,edge));
      photo=mix(photo,vec3(.11,.38,.72),smoothstep(.285,.7,alt)*.49);
      photo=mix(photo,photo*vec3(.96,.961,1.08)+vec3(0.,0.,.068),smoothstep(.36,.6,alt));
      
      float zen=smoothstep(.86,1.,d.y);
      photo=mix(photo,vec3(.033,.26,.56),zen*.6);
      float halo=pow(max(0.,dot(sunDir,d)),23.);
      vec3 horizon=mix(vec3(.965,.725,.60),vec3(1.,.809,.53),halo);
      vec3 rgb=mix(horizon,photo,smoothstep(-.09,.242-.135*dusk,d.y));
      rgb=mix(rgb,rgb*vec3(.71,.61,.8)+vec3(.13,.01,.025)*halo,dusk);
      float disc=smoothstep(.9972,.9996,dot(d,sunDir));
      rgb=mix(rgb,vec3(1.,.98,.83),disc*.7);
      gl_FragColor=vec4(pow(max(vec3(.0),rgb),vec3(2.2)),1.);
    }`}));
  sky.renderOrder=-1000;sky.frustumCulled=false;scene.add(sky);
  const position=new T.Vector3(),uv=new T.Vector2();
  const glow=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    transparent:true,blending:T.AdditiveBlending,depthTest:false,depthWrite:false,uniforms:{
      center:{value:uv},aspect:{value:1},intensity:{value:0}
    },
    vertexShader:`varying vec2 vUV;void main(){vUV=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:`
      uniform vec2 center;
      uniform float aspect,intensity;
      varying vec2 vUV;
      void main(){
        vec2 st=vec2(aspect,1.);
        vec2 d=(vUV-center)*st;
        float q=length(d);
        vec3 c=vec3(1.,.56,.23)*(.16*exp(-q*6.)+.29*exp(-q*20.));
        c+=vec3(.4,.6,.85)*.055*(1.-smoothstep(.0,.06,length((vUV-.5+(center-.5)*.8)*st)));
        c+=vec3(.85,.42,.23)*.034*(1.-smoothstep(.0,.018,length((vUV-.5+(center-.5)*1.23)*st)));
        gl_FragColor=vec4(c*vec3(.78,.69,.49),intensity);
      }`
  }));
  glow.name='Solar glow';glow.frustumCulled=false;glow.renderOrder=999;scene.add(glow);
  const eye=new T.Vector3();
  return camera=>{
    sky.position.copy(camera.position);
    camera.getWorldDirection(eye);
    const f=eye.dot(sun);
    position.copy(sun).multiplyScalar(2600).add(camera.position).project(camera);
    uv.set(.5+.5*position.x,.5+.5*position.y);
    glow.visible=f>.47;
    glow.material.uniforms.aspect.value=camera.aspect;
    glow.material.uniforms.intensity.value=T.MathUtils.smoothstep(f,.47,.9);
  }
};
window.makeRig=function(scene,fx) {
  const T=THREE,g=new T.Group();
  scene.add(g);g.name='Stativ';
  // Brushed structural steel with brushed brass ferrules. The reflected
  // horizon and light direction stay in world space as the rider rolls.
  const beam=new T.MeshPhongMaterial({color:0x566879,specular:0x92867c,shininess:62}),
    dark=new T.MeshPhongMaterial({color:0x272e38,specular:0x806252,shininess:36}),
    trim=new T.MeshPhongMaterial({color:0xbe7d39,specular:0xffe3bd,shininess:64}),
    stone=new T.MeshLambertMaterial({color:0xada599});
  beam.onBeforeCompile=shader=>{
    shader.uniforms.uTwilight=fx.dusk;shader.uniforms.uSunset=fx.lightDir;
    shader.vertexShader='varying vec3 vBeam;\n'+shader.vertexShader.replace('#include <project_vertex>',
      '#include <project_vertex>\n vBeam=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;');
    shader.fragmentShader='varying vec3 vBeam;uniform float uTwilight;uniform vec3 uSunset;\n'+shader.fragmentShader
      .replace('#include <opaque_fragment>',`
        vec3 nW=inverseTransformDirection(normal,viewMatrix);
        vec3 vW=normalize(vBeam-cameraPosition);
        vec3 ray=reflect(vW,nW);
        float h=smoothstep(-.19,.084,ray.y);
        vec3 tint=mix(vec3(.085,.074,.069),vec3(.39,.46,.54),h);
        tint+=.35*vec3(1.,.57,.26)*pow(max(0.,dot(ray,uSunset)),7.);
        float edge=pow(1.-clamp(-dot(vW,nW),0.,1.),3.);
        float grain=fract(52.982*fract(dot(floor(vBeam.xy*28.),vec2(.06711,.005837))));
        outgoingLight=mix(outgoingLight*.66,tint,.28+.64*edge);
        outgoingLight*=(.957+.082*grain)*(1.-.25*uTwilight);
        #include <opaque_fragment>
      `);
  };
  const axis=new T.Vector3(0,1,0),V=(x,y,z)=>new T.Vector3(x,y,z);
  const batches=new Map();
  function pipe(a,b,r,rt,m) {
    // Group collars of all diameters into one instanced draw per finish.
    const key=(rt/r).toFixed(6)+'-'+m.uuid;
    if(!batches.has(key))batches.set(key,[new T.CylinderGeometry(rt/r,1,1,fx.stockholm?16:36,1),m,[]]);
    const q=new T.Quaternion().setFromUnitVectors(axis,b.clone().sub(a).normalize());
    batches.get(key)[2].push(new T.Matrix4().compose(a.clone().lerp(b,.5),q,V(r,a.distanceTo(b),r)));
  }
  for(const s of [-1,1])for(const w of [-1,1]){
    const p0=V(s*25,0,w*46),p1=V(s*13,445,0),p=h=>p0.clone().lerp(p1,h/445);
    pipe(p0,p1,1.84,1.35,beam);
    pipe(p(0),p(1),4.4,4.2,stone);
    pipe(p(4.25),p(4.47),2.02,2.02,trim);
    for(let b=0;b<3;b++)pipe(p(1.7+.17*b),p(1.74+.17*b),3.29-.088*b,3.29-.088*b,trim);
    pipe(p(1),p(1.38),3.7,3.55,dark);
    pipe(p(1.38),p(4.3),3.4,1.99,dark);
    for(let k=0;k<14;k++){
      const y=5+k*33,r=1.84-.49*y/445;
      pipe(p(y),p(y+.29),r+.16,r+.16,dark);
      pipe(p(y+.29),p(y+.59),r+.12,r+.12,trim);
    }
    for(let a=0;a<12;a++){
      const k=2*Math.PI*a/12;
      const b=V(p0.x+3.46*Math.cos(k),1.38,p0.z+3.46*Math.sin(k));
      pipe(b,b.clone().add(V(0,.22,0)),.095,.095,stone);
    }
  }
  pipe(V(-16,445,0),V(16,445,0),2.4,2.4,beam);
  for(const [geo,m,matrices] of batches.values()){
    const inst=new T.InstancedMesh(geo,m,matrices.length);
    matrices.forEach((v,i)=>inst.setMatrixAt(i,v));
    inst.castShadow=true;inst.receiveShadow=true;g.add(inst);
  }
};
