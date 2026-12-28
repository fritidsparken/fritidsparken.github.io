// A second bind mesh shares Kite's skeleton. Cloth volume and folds are made
// once in rest space so that the texture and seams follow the moving joints.
function makeHoodie(source,vert,head,chest){
 const geometry=source.clone(),a=geometry.attributes.position,n=geometry.attributes.normal;
 for(let i=0;i<a.count;i++){
  const X=a.getX(i),x=Math.abs(X),y=a.getY(i),z=a.getZ(i);
  const t=(x-.215)*.8+(1.413-y)*.6,arm=x>.214&&y>.85;
  let amount=0;
  if(arm){
   amount=(.025+.006*Math.cos(t*62+z*13)+.004*Math.sin(91*t-18*z))*(1-smooth(.49,.58,t))
  }else if(y<.96){
   const f=smooth(.105,.175,y);
   amount=.008+f*(.013+.003*Math.cos(81*y+x*23)+.005*Math.sin(57*y-15*z)*Math.exp(-4*Math.abs(y-.5)));
   if(y<.11)amount*=smooth(.018,.064,y);
   if(x<.06)amount*=smooth(.01,.06,x);
  }else{
   const hem=smooth(.955,1.016,y);
   amount=(.018+hem*(.023+.008*Math.sin(53*y+14*X+9*z)))*(1-smooth(1.13,1.57,y));
   amount+=.016*Math.exp(-((y-1.29)**2)/.024)
  }
  const clothZ=z+n.getZ(i)*amount;
  // Loose sweatshirt fabric bridges the underlying chest contours.
  const blend=(1-smooth(.158,.222,x))*smooth(1.055,1.255,y)*(1-smooth(1.411,1.502,y))*(1-smooth(-.1,-.046,z));
  const front=-.169+.99*x*x+.48*(y-1.355)**2;
  a.setXYZ(i,X+n.getX(i)*amount,y+n.getY(i)*amount*.32,lerp(clothZ,front,blend))
 }
 geometry.computeVertexNormals();
 const material=new T.ShaderMaterial({uniforms:U,vertexShader:vert,fragmentShader:outdoor+`
 varying vec3 p,n,eye,world;
 float stitch(float a,float w){
  float aa=clamp(fwidth(a)*.56,.0005,.009);
  return 1.-smoothstep(w-aa,w+aa,abs(a));
 }
 void main(){
  vec3 N=normalize(n),E=normalize(eye);
  float x=abs(p.x),y=p.y,z=p.z;
  float t=(x-.215)*.8+(1.413-y)*.6;
  float sun=shadowAt(world,N)*sat(dot(N,ray));
  float fine=1.-smoothstep(.002,.011,length(fwidth(p)));
  vec3 skin=vec3(.87,.575,.406),c=skin;
  float gloss=.065;
  if(y>1.543){
   if(z<-.072){
    // Features are drawn in undeformed head coordinates.
    float eyeY=y-1.696-.06*(x-.04);
    vec2 socket=vec2((x-.043)/.021,eyeY/.0105);
    c*=1.-.27*exp(-dot(socket,socket)*.29);
    float almond=abs(eyeY)+.0105*socket.x*socket.x;
    c=mix(c,vec3(.19,.084,.051),stitch(almond,.014));
    c=mix(c,vec3(.94,.88,.79),stitch(almond,.0105));
    float pupil=length(vec2(x-.042,eyeY));
    c=mix(c,vec3(.13,.064,.043),stitch(pupil,.0098));
    c=mix(c,vec3(.024,.012,.02),stitch(pupil,.0057));
    c+=vec3(.87)*stitch(length(vec2(x-.039,eyeY-.0035)),.0023);
    float brow=y-1.717-.17*(x-.025)+12.*(x-.047)*(x-.047);
    c=mix(c,vec3(.17,.074,.044),stitch(brow,.005)*stitch(x-.045,.029));
    c*=1.-.37*stitch(y-1.655,.0028)*stitch(x-.009,.005);
    float lip=y-1.627-6.*x*x;
    c=mix(c,vec3(.46,.19,.132),stitch(lip,.005)*stitch(x,.028));
    c*=1.-.52*stitch(lip,.0017)*stitch(x,.031);
    c*=.93+.07*smoothstep(1.58,1.644,y);
   }
   if(y<1.592)c*=.74;
  }else if(x>.255&&t>.566){
   c=skin*(.9+.08*cos(z*166.));
  }else if(y<.128&&x<.25){
   float sole=1.-smoothstep(.042,.049,y+.035*z);
   c=mix(vec3(.108,.129,.19),vec3(.94,.925,.89),sole);
   c+=vec3(.75)*stitch(y-.067+.17*z,.009)*smoothstep(.029,.05,abs(x-.15));
   c+=vec3(.82)*stitch(fract(z*49.)-.5,.16)*stitch(x-.15,.032)*step(-.123,z)*step(z,-.04)*step(.071,y);
   if(y<.026)c*=.39;
  }else if(y<.965&&x<.245){
   float seam=x-.178-.015*cos(y*8.);
   float wash=.16*cos(z*17.)+.13*sin(y*13.+x*14.)+.25*exp(-abs(y-.51)*14.);
   c=mix(vec3(.082,.18,.327),vec3(.39,.62,.81),sat(.23+wash));
   c*=1.+.085*sin(y*331.-p.x*219.)*fine+.078*cos(87.*y+15.*x);
   float thread=stitch(seam,.0027)*stitch(z,.011);
   if(z>.061&&y>.741){
    float pocket=abs(x-.095);
    thread+=stitch(y-.772-.34*pocket,.003)*step(pocket,.058)+stitch(pocket-.058,.002)*step(.791,y)*step(y,.896);
    thread+=stitch(y-.89,.003)*step(pocket,.058);
   }
   c=mix(c,vec3(.79,.553,.278),sat(thread)*.68);
   c*=1.-.33*stitch(y-.156,.015);
  }else{
   c=vec3(.739,.103,.096);
   float sleeve=step(.24,x);
   float cuff=max(stitch(t-.535,.032)*sleeve,stitch(y-.989,.027)*(1.-sleeve));
   c*=.94+.045*sin(p.x*289.)*sin(y*334.)*fine-.22*cuff;
   c*=1.-.16*stitch(y-1.028,.004)-.17*stitch(t-.495,.004)*sleeve;
   if(z<-.084&&x<.17){
    float opening=x-.147+.47*(y-1.072);
    float edge=stitch(opening,.006)*stitch(y-1.14,.077)+stitch(y-1.217,.003)*step(x,.082);
    c*=1.-.39*edge-.14*stitch(y-1.06,.003);
    c=mix(c,vec3(1.,.945,.84),stitch(y-1.36-.61*abs(p.x-.094),.006)*stitch(p.x-.094,.028));
   }
   c*=1.-.29*exp(-abs(y-1.51)*15.);
   gloss=.033;
  }
  vec3 lit=lightAt(N,sun,.87)+.155+.19*night;
  float rim=pow(1.-sat(dot(E,N)),3.);
  vec3 col=c*lit+rim*(.12*horizon+vec3(.08,.27,.54)*(.45+night));
  col+=sunColor*sun*gloss*pow(sat(dot(normalize(E+ray),N)),15.);
  gl_FragColor=vec4(col,1.);
 }`});
 // Batch sculpted accessories by bone so a haircut, hood and laces take two draws.
 function details(bone,build){
  const pos=[],norm=[],color=[];
  function append(g,tint){
   const c=rgb(tint);
   if(g.index)g=g.toNonIndexed();
   const a=g.attributes.position,b=g.attributes.normal;
   for(let i=0;i<a.count;i++){
    pos.push(a.getX(i)-bone.rest.x,a.getY(i)-bone.rest.y,a.getZ(i)-bone.rest.z);
    norm.push(b.getX(i),b.getY(i),b.getZ(i));color.push(c.r,c.g,c.b)
   }
  }
  function oval(x,y,z,w,h,d,tint,roll=0,tilt=0){
   append(new T.SphereGeometry(1,16,12).scale(w,h,d).rotateX(tilt).rotateZ(roll).translate(x,y,z),tint)
  }
  function cord(points,width,tint){
   append(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>V(...p))),18,width,7,false),tint)
  }
  build(oval,cord);
  const g=new T.BufferGeometry();
  for(const [name,v] of Object.entries({position:pos,normal:norm,color}))g.setAttribute(name,new T.Float32BufferAttribute(v,3));
  const m=new T.Mesh(g,new T.ShaderMaterial({uniforms:U,vertexColors:true,
   vertexShader:`varying vec3 C,N,P;void main(){C=color;N=mat3(modelMatrix)*normal;P=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`,
   fragmentShader:outdoor+`varying vec3 C,N,P;void main(){
    vec3 n=normalize(N),e=normalize(cameraPosition-P);
    float key=shadowAt(P,n)*sat(dot(n,ray));
    gl_FragColor=vec4(C*(lightAt(n,key,.87)+.14+.19*night)+.14*pow(1.-sat(dot(e,n)),3.)*horizon+sunColor*key*.063*pow(sat(dot(n,normalize(e+ray))),12.),1.);
   }`}));
  m.layers.enable(2);bone.add(m);return m
 }
 const hair=details(head,(oval,cord)=>{
  for(let s of [-1,1]){
   oval(s*.094,1.671,-.019,.017,.032,.019,0xc98261,.12*s);
   oval(s*.105,1.672,-.025,.007,.018,.012,0xa66048)
  }
  oval(0,1.767,.02,.114,.117,.103,0x331d18);
  oval(0,1.715,.052,.098,.099,.063,0x351e17);
  oval(0,1.805,-.039,.122,.088,.134,0x382019,.09);
  for(let s of [-1,1]){
   oval(s*.097,1.737,-.013,.018,.061,.072,0x372018,0,-.17);
   oval(s*.095,1.748,-.068,.019,.058,.035,0x42241b,.11*s)
  }
  for(let i=0;i<15;i++){
   const k=i/14,x=.207*(k-.5),y=1.791+.023*Math.sin(k*4)+.007*Math.cos(i*4.4);
   oval(x,y,-.132+.062*(2*k-1)**2,.021,.058,.036,[0x41231b,0x502e20,0x452619][i%3],-.38-.28*Math.sin(i*3),.25)
  }
  for(let i=0;i<12;i++){
   const ang=i*2.4;
   oval(.066*Math.cos(ang),1.842+.009*Math.sin(i),-.04+.07*Math.sin(ang),.036,.033,.059,0x46271c,-.33,ang)
  }
 });
 const hood=details(chest,(oval,cord)=>{
  oval(0,1.417,.136,.172,.143,.088,0xb21a19,0,-.34);
  oval(0,1.487,.14,.132,.066,.074,0x62171a);
  cord([[-.064,1.475,-.099],[-.139,1.513,-.018],[-.146,1.485,.112],[0,1.41,.211],[.146,1.485,.112],[.139,1.513,-.018],[.064,1.475,-.099]],.035,0xe42920);
  cord([[-.14,1.412,.144],[0,1.348,.203],[.14,1.412,.144]],.012,0xc2221b);
  for(const s of [-1,1]){
   cord([[s*.136,1.508,.019],[s*.101,1.499,-.091],[s*.044,1.458,-.14],[0,1.45,-.144]],.024,0xde231a);
   cord([[s*.057,1.465,-.151],[s*.05,1.405,-.174],[s*.063,1.349,-.177],[s*.057,1.311+s*.021,-.166]],.0048,0xffedde);
   oval(s*.057,1.311+s*.021,-.166,.006,.014,.006,0x342430)
  }
 });
 return {geometry,material,show(on){hair.visible=hood.visible=on}}
}
