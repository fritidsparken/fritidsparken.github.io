const suits=[
 ['Kite','#ffbf0b','#423946','#fff6db'],['Polarsken','#effaff','#3241d8','#00ffdc'],
 ['Vulkan','#ff355d','#33173d','#ffce46'],['Skogsvind','#bdf450','#08424a','#96fff1'],['Supernova','#ff83ec','#532487','#fdff90']
];

// All parts are built in the same bind space, then batched into one skinned mesh.
function createHero(){
 const bones=[], limbs=[];
 function bone(parent,x,y,z=0){
  let b=new T.Bone();b.idInRig=bones.length;bones.push(b);b.position.set(x,y,z);
  if(parent){b.position.sub(parent.rest);parent.add(b)}
  b.rest=V(x,y,z);return b
 }
 const root=bone(null,0,.97),spine=bone(root,0,1.10),head=bone(spine,0,1.49,-.02);
 for(const s of [-1,1]){
  const thigh=bone(root,s*.096,.947,.014),knee=bone(thigh,s*.12,.52,-.015),foot=bone(knee,s*.15,.12,.008),
  arm=bone(spine,.21*s,1.413),elbow=bone(arm,.45*s,1.237),hand=bone(elbow,.66*s,1.079,-.006);
  limbs.push({s,thigh,knee,foot,arm,elbow,hand})
 }

 const positions=[],indices=[],weights=[],ids=[],paints=[],details=[];
 const TAU=Math.PI*2;
 // Negative values pick a swatch from the selected outfit.
 const yellow=-1,pants=-2,accent=-3,skin=0xffac78,leather=0x40353a,edge=0x251f29,
       piping=0x726268,white=0xfff6e8,steel=0xcfc5ba,sole=0xa47350;
 let joint=root;
 function vertex(p,color,kind,shade){
  positions.push(p.x,p.y,p.z);
  const [a,b=a,t=0]=typeof joint==='function'?joint(p):[joint];
  ids.push(a.idInRig,b.idInRig,0,0);weights.push(1-t,t,0,0);
  paints.push((color>>16&255)/255,(color>>8&255)/255,(color&255)/255);
  details.push(color<0?-color:0,kind,shade);
 }
 function surface(rows,n,color,point,kind=0){
  let base=positions.length/3;
  for(let i=0;i<rows;i++)for(let j=0;j<n;j++){
   let [p,shade=1]=point(i,j*TAU/n);
   vertex(p,color,kind,shade);
   if(i){
    let a=base+(i-1)*n+j,b=base+(i-1)*n+(j+1)%n;
    indices.push(a,a+n,b,b,a+n,b+n)
   }
  }
 }
 // Horizontal cross sections, bottom to top. 'box' rounds the corners of panels.
 function loft(color,rings,kind=0,n=16,box=1,warp=null){
  const power=a=>Math.sign(a)*Math.pow(Math.abs(a),box);
  surface(rings.length,n,color,(i,t)=>{
   const [y,w,d,x=0,z=0,shade=1]=rings[i];
   const p=V(x+w*power(Math.cos(t)),y,z+d*power(Math.sin(t)));
   if(warp)warp(p,t,i);
   return [p,shade]
  },kind)
 }
 function oval(c,x,y,z,w,h,d,kind=0,n=14,m=9,box=1){
  const rings=[];
  for(let i=0;i<=m;i++){
   const a=Math.PI*(i/m-.5),r=Math.pow(Math.cos(a),box);
   rings.push([y+h*Math.sign(a)*Math.pow(Math.abs(Math.sin(a)),box),w*r,d*r,x,z,.88+.12*(i/m)])
  }
  loft(c,rings,kind,n,box)
 }
 // Sweep a variable-radius section along a path with a parallel-transport frame.
 function path(c,points,kind=0,n=9,squash=1,axis=V(0,0,1)){
  const line=points.map(([x,y,z])=>V(x,y,z));
  let u,v;
  surface(points.length,n,c,(i,t)=>{
   if(t===0){
    const dir=line[Math.min(i+1,line.length-1)].clone().sub(line[Math.max(i-1,0)]).normalize();
    u=dir.clone().cross(v||axis);
    if(u.lengthSq()<.0001)u=dir.clone().cross(V(0,1,0));
    u.normalize();v=u.clone().cross(dir).normalize();
   }
   const [,,,r,shade=1]=points[i];
   return [line[i].clone().addScaledVector(u,r*Math.cos(t)).addScaledVector(v,r*squash*Math.sin(t)),shade]
  },kind)
 }
 function tube(c,r,pts,kind=0,n=8){
  path(c,pts.map(p=>[...p,r]),kind,n)
 }
 function panel(c,x,y,z,w,h,d,kind=0){
  oval(c,x,y,z,w,h,d,kind,12,8,.35)
 }
 // Hooded sweatshirt, waistband, sewn pocket and gathered hood.
 joint=p=>[root,spine,smooth(.99,1.26,p.y)];
 loft(yellow,[[.942,0,0],[.953,.177,.13,0,0,.7],[.98,.193,.141],[1.014,.193,.141],
 [1.02,.205,.152,0,0,.81],[1.054,.211,.157],[1.098,.193,.147,0,0,.86],
 [1.154,.187,.144],[1.248,.197,.15],[1.35,.224,.151],[1.414,.223,.139,0,0,.87],
 [1.452,.19,.12,0,0,.8],[1.485,.11,.103,0,0,.64],[1.49,0,0]],1,28,1,(p,t,i)=>{
   p.y+=Math.sin(t*2+i*.55)*.014*Math.sin(i*.242);
   p.z+=.005*Math.sin(t*5+i*.38)
 });
 for(let s of [-1,1]){
  tube(0xcd7c13,.005,[[s*.064,1.194,-.139],[s*.093,1.135,-.128],[s*.134,1.083,-.113]]);
  tube(yellow,.008,[[s*.06,1.196,-.14],[s*.091,1.135,-.13],[s*.131,1.083,-.115]],1)
 }
 joint=spine;
 oval(skin,0,1.48,-.005,.091,.156,.085,2);
 oval(white,0,1.454,-.015,.116,.031,.13);
 loft(yellow,[[1.258,.02,.03,0,.165],[1.296,.146,.11,0,.142,.69],[1.36,.211,.149,0,.106,.8],
 [1.408,.244,.182,0,.06],[1.456,.246,.197,0,.052],[1.475,.24,.188,0,.05,.86],
 [1.506,.247,.201,0,.051],[1.54,.236,.195,0,.053],[1.547,.218,.175,0,.054,.72],[1.481,.175,.147,0,.045,.58],
 [1.443,.1,.102,0,.02,.47]],1,32,1,(p,t)=>{p.y+=.083*Math.sin(t)});
 for(let s of [-1,1]){
  tube(0xb46a1f,.018,[[s*.108,1.452,-.123],[s*.09,1.442,-.128]]);
  path(white,[[s*.097,1.451,-.141,.009],[s*.09,1.42,-.164,.009],[s*.077,1.377,-.178,.009],[s*.073,1.32+s*.019,-.16,.009]]);
  panel(leather,s*.073,1.313+s*.019,-.16,.01,.018,.011)
 }
 // Canvas backpack, outer zip pocket, handle, harness and adjusters.
 path(yellow,[[-.206,1.447,.122,.025],[-.194,1.458,.222,.06],[-.133,1.436,.285,.054],
  [0,1.41,.303,.063],[.133,1.436,.285,.054],[.194,1.458,.222,.06],[.206,1.447,.122,.025]],1,14);
 panel(edge,0,1.225,.195,.209,.242,.112,1);
 panel(leather,0,1.232,.211,.205,.236,.113,1);
 panel(piping,0,1.196,.294,.177,.144,.045);
 panel(edge,0,1.185,.301,.178,.14,.046);
 panel(0x514550,0,1.181,.312,.176,.129,.044,1);
 panel(edge,0,1.257,.357,.162,.009,.005);
 panel(steel,.113,1.24,.367,.009,.023,.005,4);
 panel(yellow,0,1.168,.359,.04,.031,.005);
 panel(leather,0,1.168,.366,.022,.013,.003);
 tube(edge,.014,[[-.073,1.439,.238],[-.059,1.516,.25],[0,1.531,.248],[.059,1.516,.25],[.073,1.439,.238]]);
 for(let s of [-1,1]){
  path(leather,[[s*.144,1.388,.196,.039],[s*.174,1.464,.071,.04],[s*.17,1.463,-.054,.041],
   [s*.15,1.397,-.124,.037],[s*.145,1.297,-.131,.034],[s*.16,1.199,-.104,.03],
   [s*.188,1.131,-.057,.026],[s*.19,1.088,.149,.025]],1,12,.46,V(0,1,0));
  panel(steel,s*.146,1.326,-.147,.038,.029,.009,4);
  panel(leather,s*.146,1.326,-.157,.028,.018,.005);
  panel(edge,s*.201,1.202,.202,.026,.076,.067);
  panel(yellow,s*.216,1.23,.211,.015,.013,.05)
 }
 joint=root;
 oval(pants,0,.926,.006,.192,.139,.136,1);
 loft(leather,[[.922,.199,.146],[.96,.2,.144],[.965,.185,.135]],1,24);
 panel(steel,0,.945,-.149,.048,.03,.01,4);
 panel(edge,0,.945,-.16,.033,.016,.005);
 for(let s of [-1,1]){
  panel(yellow,s*.147,.941,-.099,.02,.035,.02);
  panel(leather,s*.15,.941,-.115,.013,.024,.011)
 }
 for(const {s,thigh,knee,foot,arm,elbow,hand} of limbs){
  joint=p=>p.y>.69?[root,thigh,1-smooth(.838,1.008,p.y)]:[thigh,knee,1-smooth(.436,.61,p.y)];
  const leg=rings=>rings.map(([y,w,d,z=0,a=1])=>[y,w,d,s*(.147-y*.05),z,a]);
  loft(pants,leg([[.32,.066,.071],[.34,.083,.086],[.376,.093,.092,0,.81],[.392,.104,.1],
   [.41,.107,.099],[.432,.097,.097,-.008,.77],[.463,.104,.106,-.014],[.505,.1,.103,-.022],
   [.553,.102,.107,-.017],[.59,.103,.101,-.008,.88],[.658,.105,.112],[.762,.113,.124],[.852,.113,.129,.007],[.93,.105,.115,.014],[.996,.058,.075],[1,0,0]]),1,20,.89,(p,t,i)=>{p.y+=.012*Math.sin(2*t+i*.55)});
  loft(pants,leg([[.309,.065,.065],[.319,.084,.085],[.35,.087,.089],[.372,.087,.089,0,.69]]),5,24);
  joint=thigh;
  panel(edge,s*.206,.767,.008,.016,.097,.079);
  panel(pants,s*.214,.766,.008,.017,.089,.073,1);
  panel(0x554958,s*.222,.827,.008,.015,.029,.08);
  panel(yellow,s*.234,.784,-.024,.006,.02,.017);
  joint=knee;
  loft(skin,leg([[.108,.045,.045],[.181,.052,.054],[.279,.068,.071],[.354,.068,.067,0,.73]]),2);
  loft(white,leg([[.114,.061,.059],[.212,.062,.063],[.224,.064,.066],[.225,.05,.05]]),5);
  joint=foot;
  const shoe=(c,rows,kind=1)=>loft(c,rows.map(([y,w,d,z,a])=>[y,w,d,s*.148,z,a]),kind,20,.71);
  shoe(sole,[[.003,0,0,-.061],[.005,.086,.165,-.061],[.021,.096,.173,-.061]]);
  shoe(white,[[.017,.092,.17,-.061,.8],[.027,.1,.18,-.061],[.058,.101,.181,-.061],[.073,.096,.179,-.061],[.078,.086,.17,-.061]]);
  shoe(0x37384d,[[.065,.096,.17,-.058],[.095,.095,.169,-.058],[.117,.089,.152,-.048],[.179,.081,.093,.009],[.192,.076,.085,.011],[.189,.048,.048,.012]]);
  oval(white,s*.148,.085,-.177,.095,.041,.059,1,16,8,.72);
  for(let side of [-1,1]){
   const x=s*.148+side*.093;
   path(yellow,[[x-side*.014,.145,.096,.028],[x-.005*side,.107,.012,.026],[x,.112,-.055,.019],[x-side*.013,.084,-.176,.002]],1,8,.33,V(1,0,0))
  }
  for(let j=0;j<4;j++)tube(white,.008,[[-.053*s+s*.148,.128+j*.014,-.146+j*.024],[s*.148,.142+j*.014,-.151+j*.024],[.053*s+s*.148,.128+j*.014,-.146+j*.024]]);
  panel(yellow,s*.148,.164,.102,.021,.034,.011);
  for(let j=0;j<6;j++)panel(sole,s*.148,.003,.067-j*.052,.07,.005,.014);

  const along=(t,r,shade=1)=>[s*(.21+.8*t),1.413-.6*t,0,r,shade];
  joint=p=>[arm,elbow,smooth(.21,.36,(s*p.x-.21)*.8+(1.413-p.y)*.6)];
  path(yellow,[along(-.086,.008),along(-.065,.067),along(-.025,.092),along(.026,.106),along(.109,.099),along(.172,.092),along(.212,.1),along(.237,.088,.78),along(.261,.104),along(.287,.107),along(.305,.099,.83),along(.327,.108),along(.354,.106),along(.367,.085,.68)],1,20);
  tube(white,.011,[[-.01,.04],[.035,.089],[.116,.083],[.19,.079],[.25,.075],[.302,.083]].map(([t,q])=>[s*(.21+.8*t+.6*q),1.413-.6*t+.8*q,0]));
  joint=elbow;
  path(yellow,[along(.344,.094),along(.353,.101),along(.38,.1),along(.396,.094),along(.398,.059,.76)],5,20);
  path(skin,[along(.34,.069,.72),along(.397,.066,.81),along(.434,.066),along(.534,.045),along(.593,.045)],2,14);
  path(edge,[along(.499,.046),along(.508,.058),along(.55,.056),along(.561,.051)],1,14);
  path(piping,[along(.51,.058),along(.519,.059)],1,14);
  joint=hand;
  oval(leather,.704*s,1.044,-.005,.065,.069,.066,1);
  for(let j=0;j<4;j++){
   const z=(j-1.5)*.032,off=(j===0||j===3)?.011:0;
   path(leather,[[s*.718,1.046,z,.023],[s*.752,1.014+off,z,.021],[s*.755,.992+off,z,.019]]);
   path(skin,[[s*.756,1.007+off,z,.017],[s*.75,.983+off,z,.018],[s*.729,.977+off,z,.016],[s*.712,.984+off,z,.004]],2)
  }
  oval(leather,.692*s,1.046,-.057,.042,.032,.031,1);
  oval(skin,.719*s,1.025,-.067,.03,.021,.022,2);
 }

 // Rounded cheeks, chin, ears and nose. Eyes and expression are drawn in
 // bind space so they stay on the curved face through every animation.
 joint=head;
 loft(skin,[[1.46,.008,.01,0,-.091,.75],[1.471,.071,.093,0,-.082,.77],[1.49,.112,.129,0,-.062,.86],
 [1.525,.157,.164,0,-.037],[1.572,.189,.191,0,-.022],[1.611,.208,.204,0,-.011],
 [1.663,.218,.213,0,-.002],[1.72,.224,.219],[1.784,.222,.217],[1.843,.202,.2,0,0,.91],
 [1.905,.16,.169,0,0,.79],[1.951,.079,.094],[1.959,.002,.001]],3,48,.935);
 oval(0xff9f69,0,1.622,-.211,.031,.023,.027,2,18);
 for(let s of [-1,1]){
  oval(skin,.215*s,1.613,.002,.054,.072,.036,2);
  oval(0xe37955,.226*s,1.614,-.023,.031,.046,.017,2);
  oval(skin,.214*s,1.598,-.033,.02,.026,.011,2)
 }
 // Layered chestnut locks. Each lock tapers and curls away from the crown.
 const hair=0x472319;

 oval(0x371b16,0,1.777,.064,.257,.244,.224,6,32,16);
 oval(0x321815,0,1.678,.123,.23,.19,.144,6,24,14);
 function lock(c,pts,axis=V(0,0,-1),depth=.69){
  const curve=new T.CatmullRomCurve3(pts.map(p=>V(...p.slice(0,3))));
  let rings=[];
  for(let i=0;i<=14;i++){
   const t=i/14,k=t*(pts.length-1),j=Math.min(pts.length-2,Math.floor(k));
   rings.push([...curve.getPoint(t).toArray(),lerp(pts[j][3],pts[j+1][3],k-j),.78+.26*Math.sin(t*2.7)])
  }
  path(c,rings,6,12,depth,axis)
 }
 for(let s of [-1,1]){
  lock(hair,[[s*.122,1.936,0,.04],[s*.191,1.854,-.086,.072],[s*.215,1.766,-.091,.061],[s*.194,1.65,-.084,.002]]);
  lock(0x552919,[[s*.048,1.96,-.065,.047],[s*.171,1.947,-.138,.069],[s*.26,1.878,-.11,.043],[s*.302,1.882,-.077,.001]]);
  lock(0x64311e,[[s*.141,1.876,-.148,.044],[s*.226,1.811,-.136,.062],[s*.268,1.758,-.093,.037],[s*.314,1.776,-.045,.0005]]);
  lock(0x4f2417,[[s*.16,1.755,.098,.053],[s*.222,1.715,.091,.064],[s*.277,1.679,.104,.029],[s*.302,1.704,.127,.001]]);
 }
 for(let layer=0;layer<3;layer++){
  const count=[7,8,7][layer];
  for(let j=0;j<count;j++){
   const a=(j/(count-1)-.5)*(layer===0?2.16:2.99)+.035*layer,dx=Math.sin(a),dz=Math.cos(a);
   const p=(r,y,w,o)=>[dx*r+dz*o,y,.046+dz*r-dx*o,w];
   const h=.126*layer+.026*Math.sin(j*5.7+layer),k=layer===0?.025:0;
   lock([0x4a2118,0x54271b,0x663121,0x402017][(j+layer)%4],
    [p(.073,1.817+h*.68,.03,-.078),p(.182-k,1.704+h,.078,-.05),p(.234-k,1.611+h,.063,.01),
    p(.26-k,1.56+h,.03,.063+.025*Math.cos(j)),p(.286-k,1.578+h+.044*Math.cos(j),.001,.096+.04*Math.cos(j))],V(dx,0,dz),.73)
  }
 }
 lock(0x54271a,[[-.128,1.847,-.116,.035],[-.074,1.977,-.101,.073],[.057,2.025,-.054,.064],[.16,2.03,-.001,.036],[.207,2.061,.044,.001]]);
 lock(0x6a341e,[[.076,1.913,-.053,.045],[-.014,2.018,-.015,.057],[-.081,2.069,.004,.029],[-.139,2.072,.043,.001]]);
 lock(0x602c1b,[[-.067,1.87,-.136,.047],[.028,1.954,-.187,.093],[.144,1.958,-.173,.069],[.227,1.987,-.14,.032],[.261,2.021,-.078,.001]]);
 lock(0x74391f,[[-.057,1.809,-.21,.002],[-.051,1.913,-.195,.044],[.021,1.952,-.196,.064],[.106,1.914,-.196,.069],[.189,1.885,-.187,.033],[.256,1.907,-.151,.001]]);
 lock(0x4b2216,[[-.036,1.923,-.174,.042],[.03,1.907,-.216,.054],[.113,1.848,-.213,.045],[.212,1.829,-.156,.027],[.261,1.856,-.128,.001]]);
 lock(0x552717,[[-.086,1.816,-.191,.003],[-.121,1.904,-.194,.041],[-.183,1.936,-.15,.048],[-.238,1.922,-.111,.025],[-.271,1.903,-.073,.001]]);

 // A few higher wisps break up the silhouette in the chase camera.
 lock(0x552517,[[.005,1.96,.05,.06],[.102,2.025,.036,.047],[.191,2.049,.011,.029],[.251,2.091,-.028,.001]]);
 lock(0x6a2d18,[[.096,1.934,.01,.062],[.17,1.958,.014,.051],[.252,1.978,.008,.024],[.298,2.016,.005,.001]]);
 lock(0x552718,[[-.024,1.963,.021,.05],[-.062,2.041,.033,.031],[-.116,2.09,.008,.014],[-.166,2.093,-.012,.001]]);
 const geo=new T.BufferGeometry();
 geo.setIndex(indices);
 for(const [name,array,size] of [['position',positions,3],['paint',paints,3],['detail',details,3],['skinWeight',weights,4]])
  geo.setAttribute(name,new T.Float32BufferAttribute(array,size));
 geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(ids,4));
 geo.computeVertexNormals();
 const colors={...U,base:{value:new T.Color()},gold:{value:new T.Color()},light:{value:new T.Color()}};
 const vert=`
 #include <common>
 #include <skinning_pars_vertex>
 attribute vec3 paint,detail;
 varying vec3 p,n,eye,world,tint,part;
 void main(){
 p=position;tint=paint;part=detail;
 #include <skinbase_vertex>
 #include <beginnormal_vertex>
 #include <skinnormal_vertex>
 #include <begin_vertex>
 #include <skinning_vertex>
 vec4 m=modelViewMatrix*vec4(transformed,1.);
 n=mat3(modelMatrix)*objectNormal;world=(modelMatrix*vec4(transformed,1.)).xyz;eye=cameraPosition-world;
 gl_Position=projectionMatrix*m;
 }`;
 const mat=new T.ShaderMaterial({uniforms:colors,vertexShader:vert,fragmentShader:outdoor+`
 uniform vec3 base,gold,light;
 varying vec3 p,n,eye,world,tint,part;
 float shape(float d,float w){return 1.-smoothstep(-w,w,d);}
 vec3 expression(vec3 c){
  float x=abs(p.x),y=p.y-1.68;
  float aa=clamp(.65*length(fwidth(p)),.0008,.009);
  vec2 e=vec2(x-.088,y-.006);
  vec3 ink=vec3(.14,.059,.046);
  c=mix(c,vec3(1.,.345,.22),.49*exp(-dot((e+vec2(-.047,.082))/vec2(.055,.041),(e+vec2(-.047,.082))/vec2(.055,.041))));
  float blink=1.-.946*smoothstep(.987,1.,cos(clock*1.72+2.+.24*sin(clock*2.34)));
  float lid=length(vec2(e.x,e.y*.91/blink))-.046;
  c=mix(c,vec3(.49,.19,.1),.29*shape(lid-.006,.015));
  c=mix(c,ink,shape(lid+.001-.006*smoothstep(-.018,.034,e.y),aa));
  vec3 eyeCol=mix(vec3(1.,.98,.93),vec3(.69,.61,.57),smoothstep(.022,.048,e.y));
  vec2 q=e+vec2(.006,-.001);
  float r=length(q);
  eyeCol=mix(eyeCol,vec3(.15,.06,.021),shape(r-.036,aa));
  eyeCol=mix(eyeCol,mix(vec3(.71,.34,.06),vec3(.25,.088,.034),smoothstep(-.032,.021,q.y)),shape(r-.031,aa));
  eyeCol=mix(eyeCol,vec3(.067,.038,.043),shape(r-.022,aa));
  eyeCol=mix(eyeCol,vec3(1.),shape(length(vec2(p.x-sign(p.x)*.082-.011,q.y-.014))-.008,aa));
  eyeCol=mix(eyeCol,vec3(1.),shape(length(q+vec2(.012,.012))-.0035,aa));
  c=mix(c,eyeCol,shape(lid+.001,aa)*smoothstep(.06,.3,blink));
  float brow=e.x/.062;
  float browY=e.y-.087+.019*brow*brow+.008*brow;
  c=mix(c,ink,shape(abs(browY)-.012+.009*brow*brow+.003*brow,aa)*shape(abs(e.x)-.061,aa));
  float t=x/.091,smile=1.-t*t;
  float upper=-.099-.009*smile;
  float lower=upper-.047*smile;
  float mouth=max(y-upper,lower-y);
  c=mix(c,vec3(.82,.31,.16),.6*shape(mouth-.006,.005));
  vec3 lip=vec3(.21,.036,.025);
  lip=mix(lip,vec3(.98,.37,.31),shape(y+.143+.65*x*x,aa));
  lip=mix(lip,vec3(1.,.98,.92),shape(upper-y-.016*smile,aa));
  c=mix(c,lip,shape(mouth,aa));
  // Adhesive strip on one cheek.
  vec2 patchP=mat2(.82,-.57,.57,.82)*vec2(p.x-.15,y+.072);
  float strip=length(vec2(max(0.,abs(patchP.x)-.021),patchP.y))-.012;
  c=mix(c,vec3(1.,.845,.53),shape(strip,aa));
  return c;
 }

 void main(){
  vec3 N=normalize(n),E=normalize(eye);
  float k=part.y;
  vec3 c=part.x<.5?tint:part.x<1.5?base:part.x<2.5?gold:light;
  if(k>2.5&&k<3.5&&p.z<-.088)c=expression(c);
  float cloth=float(abs(k-1.)<.5||abs(k-5.)<.5);
  float hair=float(k>5.5),metal=float(abs(k-4.)<.5);
  float fine=1.-smoothstep(.0012,.005,length(fwidth(p)));
  c*=part.z*(1.+cloth*fine*.054*sin(p.x*847.+p.z*574.)*sin(p.y*780.-p.x*524.));
  if(abs(k-5.)<.5)c*=.95+.05*cos(420.*(p.x+p.z));
  float sun=shadowAt(world,N)*max(0.,dot(N,ray));
  float rim=pow(1.-sat(dot(N,E)),3.);
  vec3 key=lightAt(N,sun,.91);
  float face=float(k>1.5&&k<3.5);
  vec3 diffuse=.31+.72*key+night*vec3(.18,.19,.24);
  diffuse=mix(diffuse,.54+.54*key+.14*night,face);
  vec3 col=c*diffuse;
  float spec=pow(max(0.,dot(N,normalize(E+ray))),23.+metal*34.);
  col+=sunColor*sun*spec*(.065+.18*hair+.41*metal);
  col+=rim*(vec3(.11,.14,.19)+sunColor*sun*.29+hair*vec3(.12,.05,.016));
  gl_FragColor=vec4(col,1.);
 }`});
 const pivot=new T.Group(),body=new T.SkinnedMesh(geo,mat);body.add(root);body.bind(new T.Skeleton(bones));body.frustumCulled=false;
 pivot.add(body);scene.add(pivot);body.position.y=-.97;
 const castMat=new T.ShaderMaterial({uniforms:{sun:U.ray,level:{value:0},wet:U.wet,night:U.night},transparent:true,side:T.FrontSide,depthWrite:true,depthFunc:T.LessDepth,
 vertexShader:`
 #include <common>
 #include <skinning_pars_vertex>
 uniform vec3 sun;uniform float level;
 void main(){
 #include <skinbase_vertex>
 #include <begin_vertex>
 #include <skinning_vertex>
 vec4 w=modelMatrix*vec4(transformed,1.);
 w.xz-=(w.y-level)*sun.xz/max(sun.y,.33);w.y=level;
 gl_Position=projectionMatrix*viewMatrix*w;
 }`,fragmentShader:'uniform float wet,night;void main(){gl_FragColor=vec4(.05,.07,.10,.41*(1.-wet*.76)*(1.-night*.7));}'});
 const cast=new T.SkinnedMesh(geo,castMat);cast.bind(body.skeleton,body.bindMatrix);cast.frustumCulled=false;body.add(cast);


 function dress(i){
  const [,a,b,c]=suits[i]||suits[0];
  for(const [k,v] of Object.entries({base:a,gold:b,light:c}))colors[k].value.set(v).convertLinearToSRGB()
 }
 dress(settings.suit);
 let stride=0,look=0,sitWeight=0,bank=0;
 function pose(dt,h,menu){
  cast.visible=h.ground||menu;castMat.uniforms.level.value=h.p.y+(h.p.y===142?.074:h.p.y===0?.17:.03);
  const {p,v,ground,wall,rope,land,spin,style,dive,sit}=h,
    speed=Math.hypot(v.x,v.z),run=ground?clamp(speed/4,0,1):0, fall=!ground&&!rope&&!wall,
    crouch=Math.min(1,land*4),damp=menu?1:1-Math.exp(-dt*17),angle=h.face;
  const swing=rope&&rope.at.clone().sub(p).normalize(), tension=rope?clamp(rope.force/28,0,1):0;
  let tuck=spin>0?Math.sin(spin*Math.PI):0;
  stride+=dt*(wall?11:Math.min(17,4+speed*1.5));
  let roll=rope?-swing.x*Math.cos(angle)+swing.z*Math.sin(angle):0;
  const wind=clamp(speed/43,0,1);
  bank=lerp(bank,roll*.45+(fall?.20*wind*Math.sin(h.hang*3.1):0),damp);
  look=lerp(look,dive?-2.51:wall?-.25:rope?.15-.57*swing.dot(forward(angle)):fall?-.51+clamp(v.y*.026,-.78,.45):0,damp);
  sitWeight=lerp(sitWeight,+!!sit,damp);pivot.position.copy(p);pivot.position.y+=.97+(ground?(p.y===142?.067:p.y===0?.16:.01):0)-.32*crouch-sitWeight*.84+run*Math.abs(Math.sin(stride))*.037;
  pivot.rotation.set(look-(spin&&style!==1?Math.PI*2*(1-spin):0),angle+(spin&&style?Math.PI*2*(1-spin):0),bank,'YXZ');
  function turn(b,x=0,y=0,z=0){b.quaternion.slerp(new T.Quaternion().setFromEuler(new T.Euler(x,y,z,'YXZ')),damp)}
  turn(spine,-.044-.32*run-.52*crouch-.27*tuck+.014*Math.cos(time*2.7),.17*run*Math.sin(stride)+(menu?.17:rope?.22*rope.side:fall?.25*wind:0),-.04+bank*.26);
  turn(head,menu?.045+.038*Math.cos(time*.7):fall?.49:.16,menu?.11+.155*Math.sin(time*.66):-.17*run*Math.sin(stride),.03);
  pivot.updateMatrixWorld(true);
  for(const l of limbs){
   const {s,thigh,knee,arm,elbow,hand,foot}=l,cycle=Math.sin(stride)*s;
   let a=run*(cycle*.91+.23),k=run*(.12+Math.max(0,Math.cos(stride)*s)*1.14),spread=.035;
   if(wall){a=.76+cycle*.67;k=.86+cycle*.52}
   else if(rope){a=(s===rope.side?.23:1.04)+.24*Math.sin(time*5);k=.69+.56*(s!==rope.side);spread=.26}
   else if(fall){a=dive?.12+s*.12:s>0?.94+.27*Math.cos(h.hang*4.1):-.24;k=dive?.25+s*.12:s>0?1.33:.46+.18*Math.sin(h.hang*5.);spread=dive?.13:.32}
   if(sitWeight>.01){a=lerp(a,1.48,sitWeight);k=lerp(k,1.49,sitWeight)}
   if(menu){a=s>0?.34:-.14;k=s>0?.31:.05;spread=s>0?.193:.154}
   a+=crouch*1.01;k+=crouch*1.76;
   turn(thigh,lerp(a,1.62,tuck),s*.09,s*spread);turn(knee,-lerp(k,1.94,tuck));turn(foot,ground?.49*k-a*.33:-.49);
   const grip=rope&&(s===rope.side||rope.pull||tension>.84);
   let ax=(menu?.18:0)-run*cycle*1.08,az=-.79+.02*Math.cos(time*2.1),ex=(menu?.47:.21)+run*.99;
   if(menu){ax=s>0?-.41:-.27;az=s>0?-.71:-.61;ex=s>0?.51:.33}
   if(wall){az=.48-cycle*.99;ax=1.08;ex=.74}
   else if(fall){az=dive?-.72:.24+s*.34+.13*Math.cos(h.hang*3.+s);ax=dive?-.35:-.78-.38*s;ex=dive?.14:.55+.14*s}
   else if(rope){az=-.19-.24*tension;ax=-1.05;ex=.34+.24*tension}
   if(grip){
    let shoulder=arm.getWorldPosition(V()),aim=rope.at.clone().sub(shoulder).normalize();
    if(rope.pull||tension>.84){
     const center=spine.localToWorld(V(0,.313,0));
     const gripPoint=rope.at.clone().sub(center).setLength(.57).add(center);
     aim=gripPoint.sub(shoulder).normalize();
    }
    const dir=aim.applyQuaternion(spine.getWorldQuaternion(new T.Quaternion()).invert());
    arm.quaternion.slerp(new T.Quaternion().setFromUnitVectors(V(.8*s,-.6,0),dir),damp);ex=.08;
   }else{
    const q=new T.Quaternion().setFromAxisAngle(V(1,0,0),ax).multiply(new T.Quaternion().setFromAxisAngle(V(0,0,1),s*(az+.47*crouch+.48*tuck)));
    arm.quaternion.slerp(q,damp)
   }
   turn(elbow,ex+tuck*.86,0,0);turn(hand,grip?.4:-.06,0,s*.035)
  }

  pivot.updateMatrixWorld(true);
  return limbs[+(rope?.side===1)].hand.localToWorld(V(.065*(rope?.side||-1),-.057,-.028))
 }
 return {pose,dress,pivot}
}
