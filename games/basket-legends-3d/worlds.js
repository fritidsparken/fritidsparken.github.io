'use strict';
const crowdMap=new T.TextureLoader().load('crowd.webp');crowdMap.colorSpace=T.SRGBColorSpace;
const fogLight=flat(0xfffaf0),iron=mat(0x243041),aluminum=mat(0x838991);
const skyNoise=paint(256,256,(c,w,h)=>{let a=c.createImageData(w,h);for(let i=0;i<a.data.length;i+=4){a.data[i]=rand()*255;a.data[i+3]=255}c.putImageData(a,0,0)});
skyNoise.wrapS=skyNoise.wrapT=T.RepeatWrapping;skyNoise.colorSpace=T.NoColorSpace;
function sky(p,i){
 let [top,mid,edge,light,az]=[
 [0x366398,0x89bbd8,0xffdbac,0xffedc4,1.3],
 [0x1465a5,0x61bce9,0xffe6bd,0xffefbf,-.73],
 [0x151840,0xa16077,0xff893e,0xffc972,.04],
 [0x3f2474,0xe2668a,0xffb067,0xffdf83,-.48]
 ][i-4];
 let sun=V(sin(az),[.42,.34,.115,.145][i-4],-cos(az)).normalize();
 S.fog=new T.FogExp2(edge,[.014,.011,.008,.013][i-4]);
 const m=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{t:{value:new T.Color(top)},m:{value:new T.Color(mid)},e:{value:new T.Color(edge)},s:{value:sun},l:{value:new T.Color(light)},field:{value:skyNoise}},
 vertexShader:'varying vec3 v; void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec3 v;uniform vec3 t,m,e,s,l;uniform sampler2D field;
 void main(){
 vec3 d=normalize(v);float h=max(d.y,0.),a=length(d-s);
 vec3 col=mix(e,m,smoothstep(.0,.32,h));col=mix(col,t,pow(smoothstep(.09,.74,h),.55));
 vec2 u=d.xz/(h+.053)*vec2(.016,.038);float b=0.,f=.55;
 for(int i=0;i<5;i++){b+=texture2D(field,u).r*f;u=u*2.07+.13;f*=.5;}
 col=mix(col,mix(l,vec3(.75,.77,.96),h),smoothstep(.48,.83,b)*.47*smoothstep(.025,.17,h));
 col+=l*(.026/(.018+a*a)+.014/(.006+a)+3.*(1.-smoothstep(.035,.038,a)));
 gl_FragColor=vec4(col,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`});
 make(p,new T.SphereGeometry(130,48,32),m);
 return sun
}
function sign(caption,bg,ink='#fff',wide=1024,high=128){
 return flat(0xffffff,{map:paint(wide,high,(c,w,h)=>{
 c.fillStyle=bg;c.fillRect(0,0,w,h);c.fillStyle=ink;c.textAlign='center';c.textBaseline='middle';
 c.font='italic '+Math.round(h*.84)+'px Barlow';c.fillText(caption,w*.5,h*.45,w*.95);
 c.fillStyle='#0002';for(let j=0;j<h;j+=4)c.fillRect(0,j,w,1)
 })})
}
function halo(p,x,y,z,size,color,opacity=.55){
 let sp=new T.Sprite(new T.SpriteMaterial({map:soft,color,opacity,transparent:true,blending:T.AdditiveBlending,depthWrite:false,fog:false}));
 sp.position.set(x,y,z);sp.scale.setScalar(size);p.add(sp)
}
function lightBank(p,x,y,z,w=1){
 const g=group(p,x,y,z);g.lookAt(0,0,5);
 box(g,iron,0,0,0,w*1.1,w*.52,.14);
 for(let j=0;j<5;j++)for(let k=-1;k<=1;k++)box(g,fogLight,(j-2)*.195*w,k*.155*w,.077,.155*w,.12*w,.052);
 halo(g,0,0,.19,w*3,0xd4e6ff,.83)
}
function indoor(p,id,base,trim,city){
 S.background=new T.Color(0x070b15);S.fog=new T.FogExp2([0x20365a,0x352441,0x271720,0x17332c][id],.023);
 const ads=sign(city+'    /    BASKET LEGENDS    /    '+city,base),ads2=sign('★    F R I T I D S P A R K E N    ★',trim,'#131725');
 const fans=flat([0x787e96,0x938399,0x947d80,0x74968a][id],{map:crowdMap});
 const led=flat(trim),team=flat(base);
 const deck=group(p,0,0,12.75),segments=[24,20,16,24][id];
 for(let i=0;i<segments;i++){
 let section=group(deck);section.rotation.y=i*PI*2/segments;
 // Keep the full corner camera sweep inside the lower tier.
 const a=section.rotation.y;
 const d=max(1/sqrt((sin(a)/14.15)**2+(cos(a)/22)**2),12*abs(sin(a))+15.8*abs(cos(a)));
 let w=2*d*Math.tan(PI/segments);
 box(section,iron,0,.52,-d,w*1.15,1.04,.8);
 let front=plane(section,fans,0,1.3,-d-.18,w*1.28,1.66);front.rotation.x=-.37;
 for(let h of [0,1])box(section,led,0,1.25+h*5.09,-d+.07-h*6.2,w*1.16,.038,.06);
 plane(section,i%2?ads:ads2,0,.58,-d+.42,w*1.1,.77);
 for(let j=0;j<6;j++){
 let r=d+j*3.3,y=2.41+j*2.57+(j>=3?2.54:0),len=2*r*Math.tan(PI/segments);
 let stand=plane(section,fans,0,y,-r-1.11,len*1.29,4.35);stand.rotation.x=-.89;
 if(!(i%3)){
 box(section,iron,-len*.44,y,-r-.85,.63,4.34,.08).rotation.x=-.89;
 for(let h=-2;h<=2;h++)box(section,fogLight,-len*.44,y+h*.51,-r-.68-h*.65,.22,.038,.06)
 }
 if(j===3||j===5){
 let u=j===3?y-2.61:y+1.24;
 box(section,iron,0,u,-r,len*1.28,j===3?2.94:.8,.83);
 plane(section,(i+j)%3?ads:ads2,0,u-.04,-r+.49,len*1.2,.82);
 box(section,led,0,u+.44,-r+.53,len*1.25,.075,.05);
 if(j===3)for(let k=-2;k<3;k++){
 box(section,id===1?0x574539:0x263044,k*len*.21,u+1,-r+.46,len*.19,.74,.12);
 box(section,fogLight,k*len*.21,u+1.33,-r+.56,len*.135,.031,.03)
 }
 }}
 if(id===1){
 let suites=group(section,0,6.1,-d-4.1);
 box(suites,iron,0,0,0,w*1.45,1.87,.66);
 for(let k=-2;k<3;k++){
 box(suites,0x684d4a,k*w*.255,.1,.38,w*.235,1.35,.2);
 box(suites,flat(0xffcb76),k*w*.255,.68,.5,w*.22,.086,.05)
 }
 box(suites,led,0,-.8,.46,w*1.4,.09,.08);
 plane(suites,ads,0,-.52,.51,w*1.41,.4)
 }
 if(id===0||id===1){
 rod(deck,aluminum,V(0,21,0),V(-sin(section.rotation.y)*39,18,-cos(section.rotation.y)*39),.14);
 if(id===0)box(section,0x33394c,0,20,-21,3.8,.14,29).rotation.x=-.072;
 }else{
 box(section,iron,0,20,-21,.37,1.3,36);
 for(let j=0;j<7;j++)box(section,aluminum,0,19.5,-8-j*4,.08,1.9,.09).rotation.x=.86
 }
 if(id===2||id===3||id===1&&i%3===0){
 const banner=group(section,0,id===3?10.7:id===2?10.1:12.1,-d-5);
 box(banner,id===3?'#ece7d6':base,0,0,0,1.72,3.15,.06);
 plane(banner,sign(String(1980+i),id===3?'#ece7d6':base,id===3?base:'#fff',256,160),0,-.5,.04,1.65,1.11);
 plane(banner,sign('★',base,'#ffffff',128,128),0,.53,.05,.97,.97)
 }
 lightBank(p,-sin(section.rotation.y)*14,12+id*.43,12.75-cos(section.rotation.y)*17,1.98)
 }
 for(let r of [6,12,17,23])make(deck,new T.TorusGeometry(r,.077,6,64),r===12?led:aluminum,0,16.9,0).rotation.x=PI/2;
 let board=group(deck,0,10.6,0);
 box(board,iron,0,0,0,6.6,4.51,6.6);
 const big=sign(city,base,'white',512,192);scoreDisplay=big.map;
 for(let i=0;i<4;i++){let g=group(board);g.rotation.y=i*PI/2;
 plane(g,big,0,.32,3.32,6.5,2.77);
 plane(g,ads2,0,-1.69,3.33,6.5,.78);
 box(g,team,0,2.03,3.32,6.65,.24,.14);box(g,led,0,-2.27,3.31,6.74,.11,.08);
 rod(g,iron,V(3,2,3),V(3,11,3),.15)
 }
}
function facade(type,night=false){
 let walls=type===1?'#a95d43':type===2?'#e6aa93':['#26344b','#35435b','#59495b','#433c51'][Math.floor(rand()*4)];
 let map=paint(256,512,(c,w,h)=>{
 c.fillStyle=walls;c.fillRect(0,0,w,h);
 if(type===1){for(let j=0;j<128;j++)for(let x=0;x<260;x+=10){c.fillStyle=rand()<.5?'#0002':'#fff2';c.fillRect(x-(j%2)*5,j*4,9,3)}}
 let dx=type?64:16,dy=type?84:22;
 for(let y=5;y<h-5;y+=dy){c.fillStyle='#14142455';c.fillRect(0,y,w,2);
 for(let x=2;x<w;x+=dx){
 let lit=rand()<(night?.39:.085);
 c.fillStyle=lit?['#fde9b6','#ee9252','#ffcf80','#c6dfff'][Math.floor(rand()*4)]:rand()<.65?'#1a2336':'#3e4458';
 c.fillRect(x+dx*.13,y+4,dx*.69,dy*.63);
 c.fillStyle='#0b132480';c.fillRect(x+dx*.46,y+4,1,dy*.64);
 if(type){c.fillStyle='#291e2cab';c.fillRect(x+3,y+dy*.69,dx*.85,5);c.fillRect(x+7,y+dy*.38,dx*.69,3)}
 } }
 });
 return type?mat(0xffffff,{map}):flat(0xffffff,{map})
}
// The same sky model is used for distant haze on glass and stone.
const duskGLSL=`
vec3 dusk(vec3 ray) {
 float y=max(0.,ray.y);
 float glow=max(0.,1.-length(ray-vec3(.218,.155,-.963))*.85);
 vec3 c=mix(vec3(.96,.41,.42),vec3(.35,.29,.62),smoothstep(.0,.32,y));
 c=mix(c,vec3(.055,.105,.36),smoothstep(.18,.58,y));
 return c+vec3(.24,.24,.055)*glow*glow*exp(-abs(y-.1)*8.);
}
`;
function twilight(p){
 const m=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,toneMapped:false,uniforms:{field:{value:skyNoise}},
 vertexShader:'varying vec3 ray; void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec3 ray;uniform sampler2D field;
 ${duskGLSL}
 void main(){
 vec3 d=normalize(ray);float h=max(d.y,0.);
 vec2 uv=d.xz/(h+.024)*vec2(.007,.032);
 uv.y+=.21*uv.x;
 float sum=0.,amp=.55;
 for(int k=0;k<6;k++){
  sum+=texture2D(field,uv).r*amp;
  uv=uv*2.08+vec2(.05,.13);amp*=.5;
 }
 float spread=length(d-normalize(vec3(.218,.155,-.963)));
 vec3 c=dusk(d);
 vec3 vapor=mix(vec3(.96,.31,.39),vec3(.17,.145,.42),smoothstep(.06,.41,h));
 vapor+=vec3(.35,.13,.075)*smoothstep(.46,.69,sum)*exp(-h*2.);
 c=mix(c,vapor,smoothstep(.43,.64,sum)*smoothstep(.04,.22,h)*.86);
 c+=vec3(.38,.31,.16)*exp(-spread*6.)+vec3(1.,.88,.5)*exp(-spread*28.);
 c+=vec3(.7,.68,.85)*(1.-smoothstep(.027,.029,spread));
 c+=(texture2D(field,gl_FragCoord.xy/256.).r-.5)*.013;
 gl_FragColor=vec4(pow(max(c,vec3(0.)),vec3(2.2)),1.);
 #include <colorspace_fragment>
 }`});
 make(p,new T.SphereGeometry(160,48,32),m);
 S.fog=new T.FogExp2(0x7062a2,.013);
 return V(.218,.155,-.963).normalize()
}
// Each tower is built from stepped masses. Object-space window grids keep the storey
// heights and bays independent of each section's aspect ratio, even on setbacks.
function towerMaterial(){
 return new T.ShaderMaterial({toneMapped:false,
 vertexShader:`
 varying vec3 world,norm; varying vec2 dims;
 void main(){
 mat4 object=modelMatrix;
 #ifdef USE_INSTANCING
 object=modelMatrix*instanceMatrix;
 #endif
 vec4 q=object*vec4(position,1.);
 norm=normalize(mat3(object)*normal);
 world=q.xyz;
 dims=floor(vec2(length(object[0].xyz),length(object[2].xyz))*50.)+.5;
 gl_Position=projectionMatrix*viewMatrix*q;
 }`,
 fragmentShader:`
 varying vec3 world,norm;varying vec2 dims;
 ${duskGLSL}
 float noise2(vec2 p){
 vec3 v=fract(p.xyx*vec3(.1031,.103,.0973));
 v+=dot(v,v.yzx+33.33);return fract((v.x+v.y)*v.z);
 }
 void main(){
 vec3 eye=world-cameraPosition;
 float dist=length(eye);
 vec3 d=eye/dist;
 float seed=noise2(floor(dims));
 vec2 scale=vec2(.48+seed*.28,1.05+seed*.25);
 vec2 p=vec2(dot(world.xz,vec2(norm.z,-norm.x)),world.y)/scale;
 vec2 cell=floor(p),u=fract(p);
 float row=noise2(vec2(cell.y,seed)), room=noise2(cell+floor(seed*97.));
 float suite=noise2(floor(cell/vec2(4.,1.))+seed);
 float col=noise2(vec2(cell.x,seed));
 vec2 edge=min(u,1.-u);
 float stone=step(.51,seed);
 float side=dot(norm.xz,vec2(.97,.24));
 float rim=max(side,0.);
 vec3 skyCol=dusk(d);
 vec3 reflected=mix(vec3(.11,.15,.32),vec3(.46,.32,.54),smoothstep(-.19,.47,d.y+col*.055));
 reflected+=vec3(.19,.035,.01)*rim;
 vec3 wall=mix(vec3(.10,.145,.27),vec3(.37,.25,.33),seed)*(.74+col*.23+row*.16);
 wall+=vec3(.43,.15,.073)*rim;
 vec3 glass=reflected*(.37+suite*.39+room*.16);
 float lit=step(.77,.52*room+.45*suite+.20*row);
 vec3 lamp=mix(vec3(.99,.50,.23),vec3(1.,.80,.55),suite);
 lamp=mix(lamp,vec3(.41,.8,1.),step(.68,row));
 float shade=step(.68,room)*step(u.y,.2+.65*suite);
 glass+=lamp*lit*(.16+.42*room+.34*step(.61,u.y))*(1.-shade*.69);
 glass+=vec3(.09,.045,.009)*step(.89,u.y)*lit;
 glass*=.68+.32*smoothstep(.04,.44,edge.x);
 glass=mix(glass,glass*.45,step(.91,suite)*step(.77,fract(u.y*4.)));
 glass*=.65+.35*step(.068,abs(u.x-.5)+.013*stone);
 glass*=.46+.54*step(.09,u.y);
 vec3 c=mix(wall,glass,smoothstep(.028,.062,edge.x-.12*stone)*smoothstep(.07,.12,edge.y-.075*stone));
 c+=vec3(.17,.125,.11)*step(u.x,.039)*(.35+rim);
 c*=.64+.36*step(.044,u.y);
 c*=.60+.40*smoothstep(-7.,9.,world.y);
 c+=vec3(.012,.036,.089)*exp(-.10*max(0.,world.y));
 c+=vec3(.094,.034,.019)*smoothstep(.0,.32,d.y)*side;
 float neon=step(.91,seed)*step(.92,u.y)*step(.94,fract(cell.y*.2+.18));
 c+=neon*vec3(.07,.49,.8);
 if(abs(norm.y)>.9)c=vec3(.13,.13,.235);
 float haze=1.-exp(-.012*max(0.,dist-13.));
 c=mix(c,mix(vec3(.31,.38,.72),skyCol,.30),haze);
 c+=vec3(1.,.37,.14)*exp(-7.*length(d-vec3(.218,.155,-.963)))*.49;
 gl_FragColor=vec4(pow(max(c,vec3(0.)),vec3(2.2)),1.);
 #include <colorspace_fragment>
 }`})
}
function skyline(p){
 const m=towerMaterial(),cap=flat(0x242240),light=flat(0xffbf94),red=flat(0xff3056),blue=flat(0x57deff);
 function tower(x,z,w,h,style){
 const g=group(p,x,0,z),d=w*(.7+rand()*.45);
 g.rotation.y=-.34;
 box(g,m,0,(h-20)*.5,0,w,h+20,d);
 box(g,cap,0,h,0,w+.12,.18,d+.12);
 box(g,cap,w*.1,h+.48,0,w*.51,1.14,d*.64);
 if(style===1||style===2){
 const color=style===1?light:blue;
 for(let j=0;j<4;j++){
 let a=w*(.84-j*.17),b=d*(.84-j*.17);
 box(g,m,0,h+1.1,0,a,2.24,b);
 box(g,color,0,h+2.2,0,a+.05,.092,b+.05);h+=2.21
 }
 box(g,cap,0,h+1.77,0,.24,3.54,.24);
 box(g,color,0,h+4.1,0,.087,4.2,.087);
 egg(g,red,0,h+6.25,0,.091,.091,.091);
 halo(g,0,h+6.25,0,1.9,0xff2648,.64)
 }else if(style===3){
 for(let q of [-1,1]){
 box(g,blue,q*w*.495,h*.5,d*.501,.087,h,.092);
 box(g,blue,q*w*.495,h*.5,-d*.501,.087,h,.092)
 }
 box(g,blue,0,h+.103,0,w,.09,d)
 }else if(style===4){
 for(let i=0;i<5;i++){
 let n=w*.021;
 box(g,cap,(i-2)*w*.19,(h-8)*.5,d*.504,n,h+8,n);
 box(g,light,(i-2)*w*.19,h-1.6,d*.516,n*.46,3.2,n*.52)
 }
 }else{
 for(let q of [-1,1])box(g,cap,-w*.22,h+.45,d*.31*q,w*.23,.87,d*.28);
 if(rand()>.46){
 box(g,cap,0,h+1.9,0,.052,3.96,.052);egg(g,red,0,h+3.89,0,.087,.087,.087)
 }
 }
 }
 for(let j=0;j<5;j++){
 const count=21+12*j;
 for(let i=0;i<count;i++){
 const a=(i+.28*rand()+j*.44)*PI*2/count,r=27+18*j+rand()*5;
 const x=sin(a)*r,z=5-cos(a)*r;
 const gap=cos(a)>0&&abs(sin(a)-.15)<.23;
 let h=rand()*(8+j*4)-2+j*3.2;
 if(gap)h*=.32;
 if(j<2&&cos(a)>.63)h*=.49;
 tower(x,z,4.8+rand()*3.5,h,j>=2&&i%13===0&&!gap?2:0)
 }}
 tower(-14,-29,7,10,1);tower(-7.8,-23,4.9,7.7,4);
 tower(18,-29,6,17,3);tower(23,-26,5,12,4);
 tower(6,-53,6,6,4);tower(27,3,7,13,1);tower(-29,7,9,10,3);
 tower(39,30,7,14,4);tower(-39,30,7,12,1);
 for(let s of [-1,1]){
 let g=group(p,s*13,0,-9);
 for(let j of [-1,1])for(let k of [-1,1]){
 box(g,iron,j*.83,1.76,k*.83,.14,3.6,.14);
 rod(g,iron,V(j*.83,.1,k*.83),V(-j*.83,3.43,k*.83),.034)
 }
 const cedar=mat(0xffffff,{map:paint(256,128,c=>{
 for(let x=0;x<256;x+=4){
 c.fillStyle=['#835847','#643f39','#855143','#715043'][Math.floor(rand()*4)];
 c.fillRect(x,0,4,128);c.fillStyle='#10092677';c.fillRect(x,0,1,128)
 }
 })});
 make(g,new T.CylinderGeometry(1.37,1.36,2.51,64),cedar,0,4.5,0);
 for(let i of [-1,1])box(g,iron,.51*s+.19*i,3.54,1.35,.04,5.15,.04);
 for(let j=0;j<20;j++)box(g,iron,.51*s,1.12+.25*j,1.35,.41,.035,.038);
 box(g,iron,0,3.22,0,2.44,.14,2.45);
 make(g,new T.ConeGeometry(1.58,.95,32),iron,0,6.19,0);
 for(let i=0;i<4;i++)make(g,new T.TorusGeometry(1.39,.026,6,32),iron,0,3.55+i*.62,0).rotation.x=PI/2
 }
}
function palm(p,x,z,h){
 let g=group(p,x,0,z),lean=rand()*1.7-.85;
 for(let i=0;i<14;i++)rod(g,0x664737,V(lean*(i/14)**2,h*i/14,0),V(lean*((i+1)/14)**2,h*(i+1)/14,0),.18-i*.004);
 let leaves=makeLeaves(h);make(g,leaves,mat(0x275437,{side:T.DoubleSide}),lean,h,0)
}
function makeLeaves(h){
 let points=[];
 for(let i=0;i<17;i++){
 let a=i*2.4,r=h*.4*(.6+rand()*.45),rise=i*.27;
 function pt(t,s){let u=t*r,v=s*r*(.03+.115*sin(PI*t));
 return [sin(a)*u+v*cos(a),t*rise-3.1*t*t-abs(v)*.65,cos(a)*u-v*sin(a)]}
 for(let j=0;j<26;j++)for(let s of [-1,1]){
 let t=j/26,b=(j+1)/26;
 points.push(...pt(t,0),...pt(b,0),...pt(b+.069,s),...pt(t,0),...pt(b+.069,s),...pt(t+.073,s*.89))
 }}
 let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(points,3));geo.computeVertexNormals();return geo
}
function beach(p,miami){
 box(p,0xdec197,0,-.22,8,180,.29,70);
 const ocean=plane(p,mat(miami?0x466583:0x207ea2,{normalMap:grain,roughness:.24}),0,-.09,-53,160,79);
 ocean.rotation.x=-PI/2;
 for(let j=0;j<98;j++)box(p,miami?0xffb29e:0xd9eef3,(rand()-.5)*95,-.08,-14-rand()*19,rand()*8,.02,.018+rand()*.13);
 for(let i=0;i<27;i++){
 let x=i<9?i*5-19:(i%2?1:-1)*(12+rand()*3);
 if(i>=9||abs(x)>3.5)palm(p,x,i<9?-10-rand()*2:(i-9)*2,5+rand()*5)
 }
 box(p,0xbd9e84,0,-.06,-6.8,90,.09,4);
 for(let i=0;i<9;i++){
 let x=i*7-28;
 if(miami){
 let g=group(p,x,-.1,-19-abs(i-4)*.5);
 if(i===4||i===5){g.removeFromParent();continue}
 let h=3+rand()*5;box(g,facade(2,true),0,h/2,0,6.9,h,6);
 for(let k=0;k<3;k++){box(g,0xeadbd5,0,h-k*1.4,0,7.2,.23,6.35);box(g,flat(i%2?0x7affff:0xff69b8),0,h-k*1.4,3.19,7.2,.091,.13)}
 plane(g,sign(i%2?'O C E A N':'PALMS','#312948','#ff88be',512,128),0,h+.68,2,4,1);
 }else{
 let g=group(p,x,0,-11);
 rod(g,aluminum,V(),V(0,1.82,0),.045);
 make(g,new T.ConeGeometry(1.29,.55,10),i%2?0xeda13a:0xeb6451,0,1.88,0);
 for(let s of [-1,1])box(g,0xf5ebdf,.48*s,.24,0,.65,.14,1.56)
 }}
}
function harlem(p){
 const brick=facade(1);
 for(let j=0;j<4;j++)for(let k=-3;k<=3;k++){
 let g=group(p,0,0,10);g.rotation.y=j*PI/2;g.translateX(k*8);g.translateZ(j%2?-21:-27);
 let h=10+rand()*9;box(g,brick,0,h*.5,0,7.97,h,7);box(g,0x533c39,0,h,0,8.2,.36,7.33);
 for(let y=3;y<h;y+=2.9){
 box(g,iron,0,y,4,3,.13,1.24);
 box(g,iron,0,y+.87,4.52,3,.074,.07);
 for(let i=-3;i<=3;i++)box(g,iron,i*.47,y+.44,4.52,.04,.89,.04);
 rod(g,iron,V(-1,y,4),V(1,y+2.9,4),.088)
 }}
 const foliage=new T.IcosahedronGeometry(1,1);
 const spray=paint(256,256,(c,w,h)=>{
 for(let j=0;j<1750;j++){
 let a=rand()*6.28,r=sqrt(rand())*114;
 c.fillStyle=['#a2bf57','#4b672f','#2a4626','#839440','#697e3e'][j%5];c.beginPath();
 c.ellipse(128+r*sin(a),128+r*cos(a),3+rand()*5,2+rand()*3,rand()*3,0,7);c.fill()
 }});
 const leaves=mat(0xb9c575,{map:spray,alphaTest:.5,side:T.DoubleSide});
 
 for(let j=0;j<17;j++){
 let x=(j%2?-1:1)*(6+rand()*9),z=rand()*31-8;
 if(j<5){x=j*5-11;z=-8}
 rod(p,0x594132,V(x,0,z),V(x+.4,5,z),.23);
 for(let k=0;k<26;k++){
 let a=k*2.39,y=4.2+rand()*2.9,r=rand()*2.55;
 let dx=x+r*cos(a),dz=z+r*sin(a);
 let leaf=plane(p,leaves,dx,y,dz,2.7,2.66);leaf.rotation.y=k*1.7;leaf.rotation.x=rand()-.5;
 if(k%4===0)rod(p,0x594132,V(x,2.7,z),V(dx,y,dz),.072)
 }
 }
 box(p,0x72625e,0,1,-9,24,2.1,.37);
 for(let i=-1;i<=1;i++)plane(p,sign(['★  1 5 5 T H  ★','HARLEM','PLAY HARD'][i+1],'#463745',i?'#faa544':'#7eeacd',512,128),i*7,1.1,-8.79,6.9,1.86)
}
function fences(p,id){
 const map=paint(64,64,c=>{c.strokeStyle='#1a202b';c.lineWidth=3;c.beginPath();c.moveTo(0,0);c.lineTo(64,64);c.moveTo(0,64);c.lineTo(64,0);c.stroke()});
 map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(18,19);
 const wire=flat(0xffffff,{map,alphaTest:.28,side:T.DoubleSide});
 if(id===6){
  wire.transparent=true;wire.depthWrite=false;wire.opacity=.54;wire.alphaTest=.07;
  map.repeat.set(14,12)
 }
 const edgeLight=flat(0x7dcdff),hotLight=flat(0xff6755);
 const concrete=mat(0x394659,{normalMap:grain,roughness:.65});
 for(let j=0;j<4;j++){
 let g=group(p,0,0,12.75);g.rotation.y=j*PI/2;g.translateZ(j%2?-12.5:-18.25);
 let h=id===4?3.5:id===6?2.35:1.04,w=j%2?36:24;
 for(let x=-w/2;x<w/2;x+=3){
 box(g,iron,x,h/2,0,.067,h+.18,.067);
 if(id===4||id===6)plane(g,wire,x+1.5,h/2,0,3,h)
 }
 for(let y of [.26,h])box(g,iron,0,y,0,w,.055,.055);
 if(id===6){
 box(g,concrete,0,.28,0,w,.56,.49);
 box(g,iron,0,.57,0,w,.054,.57);
 for(let i=0;i<w/3;i++){
  const x=-w/2+i*3;
  box(g,iron,x,.28,.245,.054,.55,.09);
  box(g,iron,x+1.5,.47,.256,2.68,.083,.045);
  box(g,j<2?edgeLight:hotLight,x+1.5,.47,.283,2.61,.026,.024);
  box(g,iron,x,.695,0,.13,.22,.13)
 }
 }
 }
}
const sideMap=new T.TextureLoader().load('sideline.webp');sideMap.colorSpace=T.SRGBColorSpace;
const persistent=new Set([cube,orb,panel,pole,grain,soft,crowdMap,skyNoise,sideMap]);
function courtside(p,id){
 const m=flat(id===4?0xd4c4ae:0xffe6d3,{map:sideMap,alphaTest:.47,side:T.DoubleSide});
 for(let j=0;j<4;j++){
 let g=group(p,0,0,12.75);g.rotation.y=j*PI/2;g.translateZ(j%2?-13.23:-6.37-12.75);
 for(let i of [-1,1]){
 if(id!==4&&i<0&&j%2===0)continue;
 let x=(5+rand()*2.5)*i;
 let o=plane(g,m,x,.99,rand()*.45,6.37,2.1);
 if(i===1)o.scale.x*=-1
 }}
}
let venue,key,hemi,rimLight,mirrorTick=0,scoreDisplay;
function updateScoreboard(score,mode){
 if(!scoreDisplay)return;
 const c=scoreDisplay.image.getContext('2d');
 c.fillStyle=locations[arena][2];c.fillRect(0,0,512,192);c.fillStyle='#fff';
 c.textAlign='center';c.textBaseline='middle';c.font='bold 54px Barlow';c.fillText(locations[arena][4],256,32,475);
 c.font='bold 106px Barlow';c.fillText(score+'   /   '+(mode?30:10),256,118);
 scoreDisplay.needsUpdate=true
}

function loadWorld(id){
 if(venue){
 venue.traverse(o=>{
 if(o.isInstancedMesh)o.dispose();
 if(!o.isMesh&&!o.isSprite)return;
 if(!persistent.has(o.geometry)&&!o.isSprite)o.geometry.dispose();
 if(o.material.map&&!persistent.has(o.material.map))o.material.map.dispose();
 o.material.dispose()
 });S.remove(venue);key.shadow.dispose()
 }
 setRimColor(id);arena=id;scoreDisplay=null;seed=87+id;mirrorTick=0;
 const [, ,base,trim,city]=locations[id];
 const p=venue=group(S),model=group(p);refreshVenue=true;
 const inside=id<4;
 S.background=new T.Color(0x1c2433);
 court(p,id);
 let sun=V(5,11,4);
 if(inside)indoor(model,id,base,trim,city);
 else{
 sun=id===6?twilight(p):sky(p,id);sun.multiplyScalar(12);sun.y=max(4.5,sun.y);
 if(id===6)skyline(model);
 else if(id===4)harlem(model);else beach(model,id===7);
 box(model,id===6?0x535268:0x837d73,0,-.13,12.75,25,.24,36.5);
 fences(model,id);
 for(let s of [-1,1])for(let z of [-4,17]){
 box(model,iron,s*9,3.38,z,.126,6.91,.126);
 lightBank(model,s*9,6.9,z,1.45)
 }
 }
 if(id>=4&&id!==6)courtside(model,id);
 if(inside){
 box(model,iron,0,-.078,12.75,35,.14,49);
 for(let i=0;i<16;i++){
 let x=11.4*sin(i*PI/8),z=12.75-19.4*cos(i*PI/8);
 lightBank(model,x,8.85,z,1.02)
 }
 }
 batch(model);
 for(let o of model.children)if(o.isInstancedMesh&&o.count<100&&id>=4)o.castShadow=true;
 hemi=new T.HemisphereLight(inside?0xd4deff:id===6?0x909dff:0xe9f1ff,inside?0xe9ad84:0xffb38b,inside?1.41:id===6?1.06:1.79);p.add(hemi);
 key=new T.DirectionalLight(inside?0xfff8ec:id===6?0xff885c:id>=6?0xffae72:0xffe1b5,inside?2.21:3.26);key.position.copy(sun);key.castShadow=true;
 Object.assign(key.shadow.camera,{left:-10,right:10,bottom:-10,top:10,near:.1,far:41});
 key.shadow.mapSize.set(1024,1024);key.shadow.normalBias=.015;key.shadow.bias=-.00022;key.shadow.radius=2;
 p.add(key);
 rimLight=new T.DirectionalLight(inside?0xb6dfff:id===6?0x769fff:0xabcaff,inside?2.1:id===6?1.65:.81);rimLight.position.set(-5,5,inside?-6:6);p.add(rimLight);
 renderer.toneMappingExposure=id===6?.95:1.04
}
