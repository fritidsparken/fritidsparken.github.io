// Neighbourhood details are instanced. Only agents near the current block are uploaded.
// A layer describes the profile of a solid at a particular height.
class Profile {
 constructor(){this.pos=[];this.col=[];this.part=[];this.i=[]}
 ring(points,tint,material){
  const c=rgb(tint);
  for(const p of points){
   this.pos.push(...p);this.col.push(c.r,c.g,c.b);this.part.push(material)
  }
 }
 skin(a,b,tint,material=0){
  let j=this.part.length;
  this.ring(a,tint,material);this.ring(b,tint,material);
  const n=a.length;
  for(let k=0;k<n;k++){
   let l=j+k,r=j+((k+1)%n);this.i.push(l,r,l+n,r,r+n,l+n)
  }
 }
 rounded(x,y,z,rx,rz,sides=8){
  return Array.from({length:sides},(_,i)=>[x+rx*Math.cos(i*6.283185/sides),y,z-rz*Math.sin(i*6.283185/sides)])
 }
 loft(x,z,rows,tint,part=0,sides=8){
  let prev;
  for(let [y,rx,rz,dx=0] of rows){
   let points=this.rounded(x+dx,y,z,rx,rz,sides);
   if(prev)this.skin(prev,points,tint,part);
   prev=points
  }
 }
 mesh(){
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(this.pos,3));
  g.setAttribute('dye',new T.Float32BufferAttribute(this.col,3));
  g.setAttribute('part',new T.Float32BufferAttribute(this.part,1));
  g.setIndex(this.i);g.computeVertexNormals();return g
 }
}
function sedan(simple=false){
 const g=new Profile();
 function layer(y,back,front,w,cut){
  return [[front,y,w-cut],[front,y,-w+cut],[front-cut,y,-w],[back+cut,y,-w],
   [back,y,-w+cut],[back,y,w-cut],[back+cut,y,w],[front-cut,y,w]]
 }
 const body=[
  layer(.19,-2.05,2.1,.78,.2),layer(.35,-2.22,2.22,.95,.18),
  layer(.69,-2.23,2.22,.945,.18),layer(.85,-2.1,2.08,.91,.20),
  layer(.94,-1.7,1.42,.84,.16),layer(1.38,-1.06,.68,.685,.19),
  layer(1.44,-.89,.56,.63,.17),layer(1.46,-.44,.2,.04,.02)
 ];
 if(simple){
  // The roof, greenhouse and undertray stay legible in the aerial views.
  for(let [a,b,col,material] of [[0,3,0xffffff,1],[3,5,0x243546,2],[5,7,0xffffff,1]])g.skin(body[a],body[b],col,material);
  g.loft(0,0,[[.024,2.52,1.21],[.024,0,0]],0x1a1b1b,4,6);
  return g.mesh()
 }
 for(let k=1;k<body.length;k++)g.skin(body[k-1],body[k],k===1?0x282728:k===5?0x223043:0xffffff,k===5?2:k===1?0:1);
 function panel(x1,x2,y,z,w,h,color,part=0){
  g.skin(layer(y,x1,x2,w,.01).map(p=>[p[0],p[1],p[2]+z]),
         layer(y+h,x1,x2,w,.012).map(p=>[p[0],p[1],p[2]+z]),color,part)
 }
 for(let s of [-1,1]){
  panel(-2.245,-2.20,.642,s*.567,.214,.116,0xe52115,3);
  panel(2.20,2.24,.586,s*.58,.18,.114,0xfff4cb,3);
  panel(.91,1.14,.91,s*.933,.10,.079,0x353339);
  // Narrow B-pillars on the sloping windows.
  g.skin([[-.31,.92,s*.85],[-.23,.92,s*.85]],[[-.31,1.39,s*.69],[-.23,1.39,s*.69]],0x15181c);
  for(let x of [-1.4,1.38]){
   const wheel=(r,z)=>Array.from({length:12},(_,i)=>[x+r*Math.cos(i*Math.PI/6),.335+r*Math.sin(i*Math.PI/6),s*z]);
   for(let [r1,z1,r2,z2,col] of [[.33,.75,.33,.969,0x191a1b],[.33,.969,.222,.975,0x19191b],[.222,.975,.179,.98,0xb4bdc2],[.179,.98,.08,.984,0x595c5d],[.08,.984,0,.988,0xc0c0be]]){
    g.skin(wheel(r1,z1),wheel(r2,z2),col)
   }
  }
 }
 panel(-2.25,-2.219,.47,0,.23,.145,0xe6e1d9);
 panel(2.21,2.26,.33,0,.39,.2,0x141721);
 panel(-2.258,-2.194,.24,0,.75,.056,0x13181f);
 g.loft(0,0,[[.025,2.64,1.28],[.025,0,0]],0x16161b,4);
 return g.mesh()
}
function pedestrian(){
 const g=new Profile(),skin=0xc18763;
 // Part numbers encode signed stride for legs, counter-swing for arms.
 g.loft(0,0,[[.76,.112,.166],[1.08,.132,.170],[1.36,.134,.211],[1.445,.091,.128],[1.46,0,0]],0xffffff,1);
 g.loft(0,0,[[1.395,.075,.075],[1.51,.072,.062],[1.57,.108,.089,.024],[1.681,.115,.098,.014]],skin,5);
 g.loft(0,0,[[1.62,.11,.109,-.009],[1.704,.114,.111],[1.764,.065,.064],[1.77,0,0]],0x43332a);
 for(const side of [-1,1]){
  const z=side*.09,arm=side*.215;
  g.loft(0,z,[[.063,.055,.048],[.37,.069,.061],[.49,.065,.059],[.82,.103,.096],[.91,.094,.084]],0x333e50,side*6,6);
  g.loft(.034,z,[[.01,.137,.063],[.064,.135,.064],[.102,.078,.047],[.11,0,0]],0x28242a,side*6,6);
  g.loft(0,arm,[[.88,.047,.044,.038],[1.108,.061,.061,-.018],[1.34,.075,.065],[1.397,.03,.036]],0xffffff,side*7,6);
  g.loft(.045,arm,[[.755,.026,.023],[.82,.049,.037],[.905,.046,.039]],skin,side*8,6)
 }
 g.loft(0,0,[[.012,.42,.27],[.012,0,0]],0x474848,4);
 return g.mesh()
}
function actors(){
 const mat=new T.ShaderMaterial({side:T.DoubleSide,uniforms:U,
  vertexShader:`
   attribute vec3 dye;attribute float part;uniform float clock;
   varying vec3 base,P,N;varying float kind;
   void main(){
    vec3 loc=position;float k=abs(part);
    base=dye;
    if(k==1.||k==7.)base*=instanceColor;
    if(k>=5.){
     float seed=instanceColor.r*11.+instanceColor.g*7.;
     if(k==8.||k==5.)base*=.49+.69*fract(seed);
     float phase=clock*6.25+seed;
     float swing=sin(phase)*sign(part);
     if(k==6.){loc.x+=swing*.31*(.89-loc.y);loc.y+=.078*max(0.,cos(phase)*sign(part))*(.86-loc.y);}
     if(k>=7.)loc.x-=swing*.33*(1.39-loc.y);
    }
    N=mat3(instanceMatrix)*normal;
    P=(instanceMatrix*vec4(loc,1.)).xyz;kind=k;
    gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
   }`,
  fragmentShader:outdoor+`
   varying vec3 base,P,N;varying float kind;
   void main(){
    vec3 n=normalize(N),d=P-cameraPosition;
    float dist=length(d);d/=dist;
    float sun=shadowAt(P,n)*max(0.,dot(n,ray));
    vec3 c=base*lightAt(n,sun,.18);
    if(kind>1.5&&kind<2.5)c+=mix(haze,topColor,.5)*(.18+.28*pow(1.-sat(abs(dot(n,d))),3.));
    if(kind>.5&&kind<2.5)c+=sunColor*sun*.9*pow(max(0.,dot(reflect(d,n),ray)),38.);
    if(kind>2.5&&kind<3.5)c=base*(.79+.61*night);
    gl_FragColor=vec4(aerial(c,dist,d),1.);
   }`});
 function instances(g,count){
  const m=new T.InstancedMesh(g,mat,count);
  m.instanceMatrix.setUsage(T.DynamicDrawUsage);m.frustumCulled=false;scene.add(m);return m
 }
 const cars=instances(sedan(),96),distant=instances(sedan(true),540),walkers=instances(pedestrian(),360);
 const frustum=new T.Frustum(),vp=new T.Matrix4(),sphere=new T.Sphere();
 function inView(x,y,z,r){
  sphere.center.set(x,y,z);sphere.radius=r;
  return frustum.intersectsSphere(sphere)
 }
 const carPaint=[0xe8a224,0x919398,0xb8382d,0x456182,0xeeeae5,0x373a40,0xb6c1bd,0x182223,0xffb526].map(rgb);
 const jackets=[0x476075,0x9d473b,0xefe6d4,0x1b2532,0x907967,0xc3b082,0x8c949d,0x283544,0x6a8b87].map(rgb);
 const dummy=new T.Object3D();
 const buses=instances(transport(1),100),trucks=instances(transport(2),100),cycles=instances(transport(3),70);
 const marine=seaAndAir(instances,place);
 // Every crossing is scheduled in a common 84 m cycle. Cross traffic is half a cycle away.
 for(let axis=0;axis<2;axis++)for(let lane=-22;lane<=22;lane++){
  if(axis?(!lane||!islandAt(lane*84,0)):Math.abs(lane)>9)continue;
  const paths=axis?[[-840,840]]:lane===3?[[-672,1932],[-1932,-1092]]:lane===-3?[[-1932,672],[1092,1932]]:[[-672,672],[-1932,-1092],[1092,1932]];
  for(let [lo,hi] of paths)for(let side of [-1,1])for(let group=0;group<(hi-lo)/84;group++){
   const id=group+lane*37+side*9,long=detailSeed(id,axis+.42);
   if(long<.26&&Math.abs(lane)!==3)continue;
   const paint=carPaint[Math.floor(detailSeed(id,axis+3)*carPaint.length)];
   const across=lane*84+side*(axis?-1:1)*(long<.53?5.65:1.88);
   traffic.push({axis,across,side,lo,hi,phase:group*84+axis*42,paint,long})
  }
 }
 function place(mesh,x,y,z,angle,w,height,depth,color,tilt=0){
  if(mesh.count>=mesh.instanceMatrix.count)return;
  const index=mesh.count++;
  dummy.position.set(x,y,z);dummy.scale.set(w,height,depth);
  dummy.rotation.set(0,angle,tilt,"YXZ");dummy.updateMatrix();mesh.setMatrixAt(index,dummy.matrix);mesh.setColorAt(index,color)
 }
 return (p,view)=>{
  frustum.setFromProjectionMatrix(vp.multiplyMatrices(view.projectionMatrix,view.matrixWorldInverse));
  const radius=[153,235,365,520][settings.quality]+Math.min(p.y,590);
  walkers.count=cars.count=distant.count=cycles.count=buses.count=trucks.count=0;
  for(const v of traffic){
   const {axis,across,side,phase,paint,long,lo,hi}=v;
   const travel=(phase+time*11.3)%(hi-lo),pos=side>0?lo+travel:hi-travel;
   const x=axis?across:pos,z=axis?pos:across;
   const d=(x-p.x)**2+(z-p.z)**2;
   if(d>radius*radius)continue;
   const span=bridgeAt(x,z),y=span?grade(span,x)+.04:0;
   if(!inView(x,y+.8,z,5.5))continue;
   const tilt=span?Math.atan((grade(span,x+side*2)-grade(span,x-side*2))/4):0;
   const near=d+p.y*p.y<[45,64,90,120][settings.quality]**2;
   const mesh=long>.93?buses:long>.86?trucks:near?cars:distant;
   place(mesh,x,y,z,axis?-side*Math.PI/2:side<0?Math.PI:0,1,1,1,paint,tilt)
  }
  if(p.y<94){
   for(const b of bridges)if(Math.abs(b.z-p.z)<140)for(let i=0;i<42;i++){
    const s=i%2?1:-1,bike=i%6===0;
    const t=(time*(bike?5:1.47)+i*23.4)%420;
    const x=(b.start+(s>0?t:420-t))*b.side,z=b.z+s*(bike?9:9.78);
    if(Math.abs(x-p.x)>140)continue;
    place(bike?cycles:walkers,x,grade(b,x)+.17,z,s*b.side>0?0:Math.PI,1,1,1,jackets[i%9])
   }
  }
  if(p.y<108){
   const cx=Math.floor(p.x/84),cz=Math.floor(p.z/84);
   const range=[42,62,86,111][settings.quality];
   for(let i=cx-2;i<=cx+2;i++)for(let j=cz-2;j<=cz+2;j++){
    const X=i*84,Z=j*84;
    if(!islandAt(X+42,Z+42))continue;
    if(Math.abs(X-p.x)+Math.abs(Z-p.z)<130){
     if(X!==0&&i!==8&&i!==-14)place(cars,X+8.94,.16,Z+34,-Math.PI/2,1,1,1,carPaint[Math.abs(i+j)%9]);
     const phase=(time*11.3+42)%168;
     const walk=clamp(phase/36,0,1)-clamp((phase-84)/36,0,1);
     if(islandAt(X-10,Z))place(walkers,X-10+20*walk,.11,Z+10,phase<84?0:Math.PI,1,1,1,jackets[Math.abs(j)%9]);
     place(cycles,X+9,.16,Z+14+(time*4.3+Math.abs(i*j))%56,-Math.PI/2,1,1,1,jackets[Math.abs(i)%9])
    }
    for(let n=0;n<16;n++){
     const a=detailSeed(i*100+j,n+.292),b=detailSeed(n+12,i*100+j);
     const along=(a*128+time*(1.1+.44*b))%128;
     const lane=32.85+.29*b,axis=n%2,side=n%4<2?1:-1;
     const t=32-Math.abs(64-along);
     const x=i*84+42+(axis?side*lane:t),z=j*84+42+(axis?t:side*lane);
     if((x-p.x)**2+(z-p.z)**2>range*range||!inView(x,1,z,1.5))continue;
     const size=.87+.2*a;
     place(walkers,x,.16,z,(along<64?0:Math.PI)-(axis?Math.PI/2:0),size,size,size,jackets[Math.floor(b*jackets.length)])
    }
   }
  }
  for(const mesh of [walkers,cars,distant,buses,trucks,cycles,...marine(p)]){
   mesh.visible=mesh.count>0;
   if(mesh.visible){mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true}
  }
 }
}

// A trunk with radially distributed branch clusters, pitched out from the core.
// One shared mesh for the canopy; four independent growth rings break up its outline.
function plantTrees(){
 const point=[],uv=[],indices=[];
 for(let ring=0;ring<4;ring++)for(let branch=0;branch<7;branch++){
  const theta=branch*2*Math.PI/7+ring*2.39,c=Math.cos(theta),s=Math.sin(theta);
  const height=2.31+ring*.74,reach=2.46-ring*.37;
  const tilt=.75+detailSeed(branch,ring)*1.17;
  let index=point.length/3;
  for(let b=0;b<=1;b++)for(let u of [-1,1]){
   const w=u*(1.72-.11*ring),r=b*reach-.27;
   point.push(c*r-s*w,height+tilt*b+u*.28*Math.sin(theta),s*r+c*w);
   uv.push(.5+.5*u,b);
  }
  indices.push(index,index+1,index+3,index,index+3,index+2)
 }
 const branches=new T.BufferGeometry();
 branches.setAttribute('position',new T.Float32BufferAttribute(point,3));
 branches.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 branches.setIndex(indices);
 const leaves=cityTexture('branch.webp');
 const mat=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{...U,branchMap:{value:leaves}},
  vertexShader:`
   varying vec3 base,P;varying vec2 v;uniform float clock;
   void main(){
    vec3 loc=position;
    loc.x+=.052*uv.y*sin(clock*1.6+instanceMatrix[3].x+loc.y);
    base=instanceColor*(.70+.14*(position.y-2.));
    v=uv;P=(instanceMatrix*vec4(loc,1.)).xyz;
    gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
   }`,
  fragmentShader:outdoor+`
   varying vec3 base,P;varying vec2 v;uniform sampler2D branchMap;
   void main(){
    vec4 leaf=texture2D(branchMap,v);
    if(leaf.a<.36)discard;
    vec3 d=P-cameraPosition;
    float sun=shadowAt(P,vec3(0.,1.,0.));
    vec3 colour=base*(.55+leaf.r)*lightAt(vec3(0.,.60,0.),sun*.68,.3);
    gl_FragColor=vec4(aerial(colour,length(d),normalize(d)),1.);
   }`});
 const zones=new Map(),obj=new T.Object3D();
 // The static city shadow pass uses low-poly crowns, independent of leaf cutouts.
 const crowns=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),depthMat,foliage.length);
 crowns.layers.set(1);
 scene.add(crowns);
 let crown=0;
 const palette=[0xac6629,0xc18932,0xc79a37,0x95923b,0x767d32,0x5f772d,0x46602d,0x708639].map(rgb);
 for(let [x,y,z] of foliage){
  let key=Math.floor(x/84)*100+Math.floor(z/84);
  if(!zones.has(key))zones.set(key,[]);
  zones.get(key).push([x,y,z])
 }
 for(let list of zones.values()){
  const m=new T.InstancedMesh(branches,mat,list.length);
  for(let i=0;i<list.length;i++){
   const [x,y,z]=list[i];
   obj.position.set(x,y,z);obj.rotation.y=detailSeed(x,z)*6.28;
   obj.scale.setScalar(.91+.42*detailSeed(z,x+5));
   obj.updateMatrix();m.setMatrixAt(i,obj.matrix);
   m.setColorAt(i,palette[Math.floor(detailSeed(z-2,x)*palette.length)]);
   obj.position.y+=obj.scale.y*4.2;
   obj.scale.multiplyScalar(1.95);
   obj.updateMatrix();crowns.setMatrixAt(crown++,obj.matrix)
  }
  m.computeBoundingSphere();scene.add(m);m.renderOrder=5;
  chunks.push({m,x:m.boundingSphere.center.x,z:m.boundingSphere.center.z,trees:true})
 }
}
