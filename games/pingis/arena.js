const T=THREE;
const basic=(color,opts={})=>new T.MeshBasicMaterial({color,...opts});
const pbr=(color,roughness=.45,metalness=0,opts={})=>new T.MeshStandardMaterial({color,roughness,metalness,...opts});
function add(root,geo,mat,x=0,y=0,z=0){
 const m=new T.Mesh(geo,mat);root.add(m);m.position.set(x,y,z);return m
}
function box(root,w,h,d,m,x,y,z){return add(root,new T.BoxGeometry(w,h,d),m,x,y,z)}
function tex(w,h,paint,grain=0){
 const c=document.createElement('canvas');c.width=w;c.height=h;
 const ctx=c.getContext('2d');paint(ctx,w,h);
 if(grain){
  const im=ctx.getImageData(0,0,w,h);
  for(let i=0;i<im.data.length;i+=4){let a=(Math.random()-.5)*grain;for(let j=0;j<3;j++)im.data[i+j]+=a}
  ctx.putImageData(im,0,0)
 }
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t
}
// Blender blade profiles in millimetres. Rebuild the bevel rings directly for WebGL.
function arenaDetail(mat,name,x,y,options={}){
 const t=new T.TextureLoader().load('/games/shared/surface/'+name+'.webp',map=>{
  map.wrapS=map.wrapT=T.MirroredRepeatWrapping;
  map.repeat.set(x,y);
  map.rotation=options.rotation||0;
  map.anisotropy=4;
  if(options.color){
   map.colorSpace=T.SRGBColorSpace;
   mat.color.setHex(options.color);
   mat.map=map
  }else{
   mat.roughnessMap=map;
   mat.roughness=options.roughness||.44
  }
  mat.bumpMap=map;
  mat.bumpScale=options.bump||.00015;
  mat.needsUpdate=true
 });
 return t
}
function racketModel(){
 const group=new T.Group();
 const grain=tex(256,768,(c,w,h)=>{
 c.fillStyle='#83492b';c.fillRect(0,0,w,h);
 for(let i=0;i<2400;i++){
  const x=Math.random()*w,y=Math.random()*h;
  c.strokeStyle=i%2?'#210c0533':'#ffce8126';c.lineWidth=Math.random()*1.6;
  c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+Math.sin(y)*3,y+100,x-1,y+300);c.stroke()
 }
 for(let x of [98,147]){c.fillStyle='#30170d';c.fillRect(x-4,0,20,h);c.fillStyle='#edc693';c.fillRect(x,0,12,h)}
 },15);
 const rubber=tex(1024,1024,(c,w,h)=>{
 c.fillStyle='#d30e22';c.fillRect(0,0,w,h);
 for(let y=0;y<h;y+=12)for(let x=(y%24?6:0);x<w;x+=12){
  c.beginPath();c.arc(x,y,4.4,0,Math.PI*2);c.fillStyle='#a30a18';c.fill();
  c.beginPath();c.arc(x-.2,y-.8,4,0,Math.PI*2);c.fillStyle='#ed1c27';c.fill()
 }
 c.textAlign='center';c.font='italic 900 40px Arial';c.fillStyle='#900311';c.fillText('N O R D',512,822)
 },11);
 const mats=[pbr(0xffffff,.44,0,{map:grain,bumpMap:grain,bumpScale:.00012}),pbr(0xedbc83),pbr(0x302421),pbr(0xffffff,.43,0,{map:rubber,bumpMap:rubber,bumpScale:.00028}),pbr(0x191925),pbr(0xf19b59)];
 arenaDetail(mats[0],'walnut',1,.4,{rotation:Math.PI/2,roughness:.72});
 arenaDetail(mats[1],'maple',1,1,{color:0xffe6c6});
 // Paired inlaid maple stripes follow the centre of the flared grip.
 for(const x of [-.004,.004]){
  const curve=new T.CatmullRomCurve3([
   new T.Vector3(x,-.072,.009),new T.Vector3(x,-.084,.0114),new T.Vector3(x,-.116,.012),
   new T.Vector3(x,-.146,.0128),new T.Vector3(x,-.166,.0134)
  ]);
  add(group,new T.TubeGeometry(curve,24,.00062,6,false),mats[1])
 }
 function solid(k,rings){
  const n=rings[0].length,positions=[],uv=[],faces=[];
  for(const [x,y,z] of rings.flat()){
   positions.push(x*.001,y*.001,z*.001);
   uv.push(.5+x/(k===0?36:164),k===0?(y+170)/110:.5+y/164)
  }
  for(let i=0;i<rings.length-1;i++)for(let j=0;j<n;j++){
   const a=i*n+j,b=i*n+(j+1)%n;faces.push(a,b,b+n,a,b+n,a+n)
  }
  // Keep the cap normals separate from the laminate edge.
  for(const end of [0,rings.length-1]){
   let b=positions.length/3;
   positions.push(...positions.slice(end*n*3,(end+1)*n*3));uv.push(...uv.slice(end*n*2,(end+1)*n*2));
   for(let j=1;j<n-1;j++)faces.push(b,b+j+(end?0:1),b+j+(end?1:0))
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.setIndex(faces);geo.computeVertexNormals();add(group,geo,mats[k])
 }
 function blade(k,lo,hi){
  let path=[],cut=k>=3;
  for(let i=0;i<160;i++){
   let t=i*Math.PI/80,x=-76*Math.sin(t)*(1+.055*Math.cos(t)),y=81*Math.cos(t);
   if(!cut||y>-64)path.push([x,y])
  }
  let b=Math.min(.35,(hi-lo)*.2),r=cut?.998:1;
  solid(k,[[lo,.997],[lo+b,1],[hi-b,1],[hi,.997]].map(([z,s])=>path.map(([x,y])=>[x*s*r,y*s*r,z])))
 }
 blade(1,-2,2);
 for(let d of [-1,1])for(let [k,l,h] of [[2,2,2.38],[1,2.38,3.55],[5,3.55,5.55],[d>0?3:4,5.55,7.4]])blade(k,d>0?l:-h,d>0?h:-l);
 const q=x=>Math.sign(x)*Math.abs(x)**.72;
 const profile=[[-63,8,3],[-65,13,5],[-70,16,8],[-76,15,10.7],[-84,13,11.5],[-97,12.6,11.8],[-115,13.3,12],[-138,14.7,12.6],[-158,16.3,13.1],[-166,17,13.4],[-168,16.6,13],[-169,15,11]];
 solid(0,profile.map(([y,w,h])=>Array.from({length:48},(_,i)=>[w*q(Math.cos(i*Math.PI/24)),y,h*q(Math.sin(i*Math.PI/24))])));
 return group
}
function makeTable(scene){
 const frame=pbr(0x152139,.32,.61),edge=pbr(0x374357,.31,.52),steel=pbr(0xb7c5d6,.27,.68),teal=basic(0x35ddfc);
 arenaDetail(steel,'steel',2,1,{roughness:.42});
 // Matte sports varnish and a softly reflected bank of overhead lights.
 const floor=new T.ShaderMaterial({
  transparent:true,depthWrite:false,
  uniforms:{boards:{value:null},loaded:{value:0}},
  vertexShader:`varying vec3 wp;void main(){wp=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,
  fragmentShader:`varying vec3 wp;uniform sampler2D boards;uniform float loaded;
   void main(){
    vec2 p=wp.xz;
    float wood=texture2D(boards,p.yx*vec2(.17,.28)).g;
    vec2 edge=abs(p);
    vec3 n=normalize(cameraPosition-wp);
    vec2 q=wp.xz-n.xz*4.1/max(n.y,.01);
    vec2 row=mod(q+vec2(2.,2.8),vec2(4.,5.6))-vec2(2.,2.8);
    float reflection=exp(-dot(row*vec2(2.,.7),row*vec2(2.,.7)));
    float zone=1.-smoothstep(.006,.026,min(abs(edge.x-2.71),abs(edge.y-3.63)));
    vec3 col=mix(vec3(.015,.031,.067),vec3(.029,.125,.23),.34+.42*reflection);
    col+=.059*vec3(.54,.89,1.)*reflection+.055*zone;
    col*=.37+.63*smoothstep(-.06,.9,length(max(edge-vec2(.58,1.1),vec2(0.))));
    col*=.45+.55*smoothstep(.03,.19,length(edge-vec2(.52,1.07)));
    col*=1.+loaded*(wood-.64)*.89;
    gl_FragColor=vec4(col,.97*smoothstep(-5.4,-1.62,p.y)*(1.-smoothstep(3.,5.9,edge.x)));
    #include <colorspace_fragment>
   }`
 });
 new T.TextureLoader().load('/games/shared/surface/maple.webp',map=>{
  map.wrapS=map.wrapT=T.MirroredRepeatWrapping;map.anisotropy=4;
  floor.uniforms.boards.value=map;floor.uniforms.loaded.value=1
 });
 const ground=add(scene,new T.PlaneGeometry(12,12),floor,0,-.766,0);
 ground.renderOrder=-2;ground.rotation.x=-Math.PI/2;
 const top=new T.ShaderMaterial({
  uniforms:{orb:{value:new T.Vector3()},bat:{value:new T.Vector3()},rival:{value:new T.Vector3()}},
  vertexShader:`varying vec3 wp;void main(){wp=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,
  fragmentShader:`varying vec3 wp;
   uniform vec3 orb,bat,rival;
   float spot(vec2 d,vec2 size){vec2 q=d/size;return exp(-dot(q,q));}
   float paper(vec2 p){vec3 a=fract(vec3(p.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
   void main(){
    vec2 p=wp.xz;
    float x=abs(p.x),z=abs(p.y),aa=fwidth(p.x);
    float grit=paper(floor(p*1640.))-.5;
    float grain=paper(gl_FragCoord.xy)-.5;
    float w=.7625-x,l=1.37-z;
    float white=1.-smoothstep(.013-aa,.013+aa,w)*smoothstep(.012-fwidth(z),.012+fwidth(z),l)*smoothstep(.0015-aa,.0015+aa,x);
    float shine=spot(vec2(x-.507-.068*p.y,p.y+.32),vec2(.092,.91))+.38*spot(vec2(x-.48,p.y+.4),vec2(.24,1.48));
    vec3 col=mix(vec3(.021,.11,.265),vec3(.008,.047,.155),.5-.32*p.y);
    col+=vec3(.084,.21,.37)*shine*(.98+grain*.14+grit*.12);
    col+=vec3(.015,.03,.046)*spot(p-vec2(-.22,1.),vec2(.75,.77));
    vec3 eye=normalize(cameraPosition-wp);
    vec2 reflected=p-1.85*eye.xz/max(.01,eye.y);
    float softbox=spot(vec2(abs(reflected.x)-1.12,reflected.y+3.1),vec2(.24,1.75));
    col+=vec3(.08,.14,.196)*softbox*(.95+.19*grit);
    col=mix(col,vec3(.84,.9,.95),white*.96);
    col*=1.+grain*.07+grit*.066;
    col*=1.-.4*exp(-16.*z)-.24*exp(-90.*z);
    col*=1.-.49*spot(p-orb.xz+vec2(.01,-.05)*orb.y,vec2(.025+.093*max(orb.y,0.)));
    col*=1.-.24*spot(p-bat.xz+vec2(.0,.08),vec2(.137,.148))-.24*spot(p-rival.xz-vec2(.0,.08),vec2(.118));
    col+=vec3(.12,.008,.014)*spot(p-rival.xz-vec2(0.,.17),vec2(.085,.18));
    col+=vec3(.085)*spot(p-orb.xz-vec2(0.,orb.y*.66),vec2(.021,.057));
    gl_FragColor=vec4(col,1.);
    #include <colorspace_fragment>
   }`,extensions:{derivatives:true}
 });
 add(scene,new T.PlaneGeometry(1.525,2.74),top).rotation.x=-Math.PI/2;
 box(scene,1.525,.027,2.74,edge,0,-.014,0);
 box(scene,1.51,.072,2.726,frame,0,-.062,0);
 box(scene,1.51,.003,2.728,teal,0,-.045,0);
 const logo=tex(1024,96,(c,w,h)=>{
  c.fillStyle='#d3e2ec';c.font='900 italic 51px Arial';c.textAlign='center';c.fillText('N O R D I C    O P E N',w/2,69);
  c.fillStyle='#3be6ff';for(let i=0;i<3;i++){c.beginPath();c.moveTo(98+24*i,69);c.lineTo(120+24*i,32);c.lineTo(138+24*i,32);c.lineTo(116+24*i,69);c.fill()}
 });
 add(scene,new T.PlaneGeometry(.48,.044),basic(0xffffff,{transparent:true,map:logo}),0,-.073,1.3645);
 const net=tex(1536,128,(c,w,h)=>{
  c.fillStyle='#0613223d';c.fillRect(0,0,w,h);
  c.fillStyle='#040d1a';for(let x=0;x<w;x+=12)c.fillRect(x,0,2.7,h);
  for(let y=0;y<h;y+=12)c.fillRect(0,y,w,2.5);
 });
 // Interlaced nylon, curved hem and matching clamp tensioners.
 const screen=new T.PlaneGeometry(1.81,.15,36,6);
 const points=screen.attributes.position,topRope=[];
 const hem=x=>.149-.002*(1-x*x/.819025);
 for(let i=0;i<points.count;i++){
  const x=points.getX(i),y=points.getY(i);
  points.setY(i,y+hem(x)-.149);
  points.setZ(i,.004*(1-x*x/.819025)*Math.cos(20*y))
 }
 for(let i=0;i<=36;i++){const x=i/36*1.81-.905;topRope.push(new T.Vector3(x,hem(x),0))}
 add(scene,screen,basic(0xffffff,{map:net,transparent:true,depthWrite:false,side:T.DoubleSide}),0,.077,0);
 add(scene,new T.TubeGeometry(new T.CatmullRomCurve3(topRope),36,.0055,8,false),pbr(0xfffcf4,.61));
 for(const side of [-1,1]){
  const wheel=add(scene,new T.CylinderGeometry(.019,.019,.017,24),frame,.916*side,.087,.025);
  wheel.rotation.x=Math.PI/2;
  add(scene,new T.CylinderGeometry(.011,.011,.006,8),steel,.916*side,.087,.036).rotation.x=Math.PI/2;
  add(scene,new T.TorusGeometry(.016,.002,6,24),teal,.916*side,.087,.034)
 }
 box(scene,1.815,.004,.003,frame,0,.005,0);
 for(let d of [-1,1]){
  box(scene,.178,.036,.053,frame,d*.836,-.022,0);
  box(scene,.03,.198,.033,edge,d*.91,.06,0);
  box(scene,.032,.006,.035,steel,d*.91,.16,0);
  box(scene,.018,.065,.023,frame,d*.784,-.059,0);
  for(let x of [.785,.895])add(scene,new T.CylinderGeometry(.008,.008,.006,8),steel,d*x,-.022,.028).rotation.x=Math.PI/2;
  for(let k of [-1,1]){
   box(scene,.068,.66,.07,frame,d*.524,-.426,k*1.07);
   box(scene,.036,.54,.04,edge,d*.386,-.292,k*1.07).rotation.z=d*.764;
   box(scene,.08,.026,.084,steel,d*.524,-.74,k*1.07);
   add(scene,new T.CylinderGeometry(.049,.052,.021,20),frame,d*.524,-.754,k*1.07);
   add(scene,new T.CylinderGeometry(.012,.012,.008,8),steel,d*.52,-.465,k*1.11).rotation.x=Math.PI/2
  }
  box(scene,1.06,.046,.048,frame,0,-.484,d*1.07)
 }
 const shade=tex(128,128,c=>{let g=c.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'#000513f5');g.addColorStop(.55,'#000513a3');g.addColorStop(1,'#00051300');c.fillStyle=g;c.fillRect(0,0,128,128)});
 add(scene,new T.PlaneGeometry(3.9,5.4),basic(0xffffff,{map:shade,transparent:true}),0,-.759,0).rotation.x=-Math.PI/2;
 return top.uniforms
}
async function buildArena(host){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(43,1,.04,24);
 const renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'high-performance'});
 host.append(renderer.domElement);
 scene.add(new T.HemisphereLight(0xfffaff,0x829cc6,1.42));
 function beam(hex,x,y,z,p){const l=new T.DirectionalLight(hex,p);l.position.set(x,y,z);scene.add(l)}
 beam(0xfff2db,-2,4,2,2.14);beam(0x74dcff,2,1,-1.7,2.85);beam(0xc8d7ff,-3,1,-3,1.1);
 const table=makeTable(scene);
 const me=racketModel(),bot=me.clone();scene.add(me,bot);
 const ballMap=tex(512,256,(c,w,h)=>{
 c.fillStyle='#fffcf4';c.fillRect(0,0,w,h);c.fillStyle='#191920';c.textAlign='center';c.font='16px Arial';c.fillText('★★★',378,127);c.font='bold 12px Arial';c.fillText('40+',378,141)
 },7);
 const ball=add(scene,new T.SphereGeometry(.024,48,32),pbr(0xffffff,.41,0,{map:ballMap,bumpMap:ballMap,bumpScale:.00012,emissive:0x282118}));
 const rings=[0,1,2].map(i=>{let m=add(scene,new T.RingGeometry(.045,.05,64),basic(0x7beeff,{transparent:true,opacity:.8,side:T.DoubleSide}));m.rotation.x=-Math.PI/2;return m});
 const particles=new T.BufferGeometry(),dust=[];
 for(let i=0;i<350;i++)dust.push((Math.random()-.5)*8,Math.random()*2.2,-1.65-Math.random()*3);
 particles.setAttribute('position',new T.Float32BufferAttribute(dust,3));
 const flecks=new T.Points(particles,new T.PointsMaterial({color:0xb6ebff,transparent:true,opacity:.27,size:.004,depthWrite:false}));scene.add(flecks);
 let scale=1,span=1,time=0,pulse=0;
 function resize(){
  let w=host.clientWidth,h=host.clientHeight,r=w/h;
  camera.aspect=r;
  camera.position.set(0,r<1?2.42:1.02,r<1?3.55:2.95);
  const a=Math.atan(camera.position.y/(camera.position.z+1.37)),b=Math.atan(camera.position.y/(camera.position.z-1.37));
  const ang=a+(r<1?.29:.24)*(b-a);
  camera.rotation.x=-ang;
  const depth=(camera.position.z-1.41)*Math.cos(ang)+(camera.position.y-.21)*Math.sin(ang);
  const half=Math.max(Math.tan(b-ang)/.744,.982/(depth*r));
  camera.fov=Math.atan(half)*360/Math.PI;
  camera.updateProjectionMatrix();camera.updateMatrixWorld();
  span=half*depth*r;
  scale=r<1?1.24:1.12;
  renderer.setPixelRatio(Math.min(2,window.devicePixelRatio,Math.sqrt(3300000/w/h)));
  renderer.setSize(w,h,false);
 }
 resize();window.addEventListener('resize',resize);
 function render(g,dt){
  time+=dt;flecks.position.y=.07*Math.sin(time*.48);flecks.position.x=.11*Math.sin(time*.37);
  let b=g.ball;
  ball.visible=g.phase!=="point"||g.time<.21;ball.position.set(b.x,b.y,b.z);ball.scale.setScalar(scale);
  ball.rotation.x+=dt*(g.phase==='play'?g.direction*27:1.2);ball.rotation.y+=dt*(g.direction?-g.direction*g.spin*43:.14);
  for(let i=0;i<2;i++){
   const player=i===0,m=player?me:bot,side=player?1:-1;
   let x=player?g.user:g.bot;
   let swing=g.swings[i]/.29;
   const incoming=g.direction===side&&g.phase==='play';
   const service=side===g.server&&(g.phase==='ready'||g.phase==='toss');
   const toss=service?(g.phase==='toss'?T.MathUtils.smoothstep(g.time,.14,.36):0):1;
   const prep=incoming?T.MathUtils.smoothstep(b.z*side,.36,1.41):service?toss:0;
   const line=incoming?g.target:x;
   const shot=player?g.intent(line):{spin:0,land:0};
   const align=incoming?T.MathUtils.smoothstep(b.z*side,.83,1.41):0;
   const inReach=Math.abs(line-x)<(player?g.reach:.115);
   const idle=side*.19+x*.31;
   const outAngle=Math.atan((shot.land-line-.24*shot.spin)/2.31);
   const aim=-side*(outAngle-Math.atan(incoming?g.tangent():0))*.5;
   const hit=g.contact[i];
   const release=T.MathUtils.smoothstep(swing,0,.98);
   const follow=Math.sin(Math.PI*(1-swing))*Math.sqrt(swing);
   const power=hit?.smash?1.32:1;
   const spin=hit&&swing?hit.spin:shot.spin;
   const cross=spin*side;
   const yaw=T.MathUtils.lerp(idle,aim,prep);
   const face=T.MathUtils.lerp(yaw,hit?.yaw??0,release);
   const windup=Math.sin(prep*Math.PI);
   const lift=follow*power;
   let y=.193+Math.sin(time*3+i)*.008;
   if(incoming&&inReach){
    x+=(line-x)*align*.92;
    y+=(b.y-y)*align
   }
   if(service){x+=(x>.57?-1:x<-.57?1:side)*.125*(1-toss);y-=.078*(1-toss)}
   if(hit&&swing>0){
    const blend=swing**2;
    x+=(hit.x-x)*blend;
    y+=(hit.y-y)*blend
   }
   // Lift through contact and turn the forearm in the direction of the stroke.
   const active=Math.max(prep,release);
   const travel=spin*(.142*lift-.055*windup);
   m.position.set(x+travel,y+.114*lift-.04*windup,
    side*(1.448+.032*(1-active)+.064*windup-.174*lift));
   m.rotation.set(side*(.13-.11*active+.25*windup-.46*lift),
    face-.38*cross*active-.41*cross*lift+side*.19*windup,
    side*.55-x*.45+.34*spin*active+(.33*side+.34*spin)*lift-.22*side*windup,'YXZ');
   m.scale.setScalar(scale*(player?1.17:1.12));
  }
  table.orb.value.copy(ball.position);table.bat.value.copy(me.position);table.rival.value.copy(bot.position);
  let hint=rings[0];hint.visible=g.direction===1&&g.phase==='play'&&(g.level!==2||g.practice)&&g.stage!=='own';
  hint.position.set(g.target??0,.002,1.32);hint.material.color.setHex(Math.abs(g.user-g.target)<g.reach?0x79ffb9:0xffe491);
  hint.scale.setScalar(1.05+Math.sin(time*10)*.095);
  const aimRing=rings[2];
  const receiving=g.direction===1&&g.phase==='play'&&g.stage!=='own';
  const serving=g.server===1&&(g.phase==='ready'||g.phase==='toss');
  aimRing.visible=(g.practice||g.level<2)&&(serving||receiving);
  if(aimRing.visible){
   const placement=g.intent(serving?b.x:g.target);
   aimRing.position.set(placement.land,.003,serving?-.78:-.90);
   aimRing.material.color.setHex(0x9ffaff);
   aimRing.material.opacity=.88;
   aimRing.scale.setScalar(1.42)
  }
  pulse-=dt;rings[1].visible=pulse>0;rings[1].scale.setScalar(1.72-pulse*7);rings[1].material.opacity=pulse*3;
  renderer.render(scene,camera)
 }
 return {resize,render,get span(){return span},bounce(b){pulse=.19;rings[1].position.set(b.x,.001,b.z)}}
}