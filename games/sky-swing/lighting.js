// Display-referred colour at the output, linear light for skylight and direct illumination.
// All materials use the same local horizon, shadow atlas and weather.
const outdoor = `
 uniform vec3 topColor,horizon,haze,sunColor,shade,ray;
 uniform float night,wet,clock,fog,reflection,quality,shadowOn,texelSize;
 uniform sampler2D cloud,shadeTex,blocks;
 uniform mat4 shadowMat;
 uniform float mirrorPass;
 float hash(vec2 p){
  vec3 a=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
  a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);
 }
 float sat(float x){return clamp(x,0.,1.);}
 vec3 skyColor(vec3 d){
  float y=max(d.y,0.),s=length(d-ray);
  vec2 uv=vec2(atan(d.z,d.x)*.31831+clock*.00042,.02+.96*sqrt(y));
  float clouds=texture2D(cloud,uv).r*smoothstep(.0,.11,y)*(1.-smoothstep(.70,.943,y));
  vec3 c=mix(horizon,topColor,1.-exp(-y*3.3));
  vec3 white=mix(vec3(1.,.992,.973),sunColor,.28+.44*(1.-ray.y));
  c=mix(c,white*(1.-night*.78),clouds);
  if(night>.8)c+=vec3(.76,.86,1.)*step(.998,hash(floor(uv*750.)))*y*(1.-smoothstep(.89,.995,y));
  c=mix(c,haze,(.48*wet+.19*fog)*(.77+.23*clouds));
  c=mix(mix(horizon,haze,.58+.35*wet),c,smoothstep(.0,.105,y));
  c+=(sunColor*.51+vec3(.04,.1,.19))*(.54*exp(-s*4.)+.7*exp(-s*19.))*(1.-wet*.9);
  c+=vec3(1.,1.,.77)*(1.-smoothstep(.017,.020,s))*(1.-wet)*(1.-night);
  return c;
 }
 float shadowAt(vec3 pos,vec3 n){
  if(shadowOn<.5)return 1.;
  vec3 q=(shadowMat*vec4(pos+n*.16,1.)).xyz*.5+.5;
  if(max(abs(q.x-.5),abs(q.y-.5))>.498)return 1.;
  // The atlas is static for each sun angle. PCF follows the texel centre.
  vec2 pixel=vec2(texelSize);
  float ref=q.z-.00015;
  if(quality<1.5)return step(ref,texture2D(shadeTex,q.xy).x);
  vec2 f=fract(q.xy/pixel-.5),p=q.xy-f*pixel;
  vec4 v=vec4(texture2D(shadeTex,p).x,texture2D(shadeTex,p+vec2(pixel.x,0.)).x,
              texture2D(shadeTex,p+vec2(0.,pixel.y)).x,texture2D(shadeTex,p+pixel).x);
  v=step(vec4(ref),v);
  return mix(mix(v.x,v.y,f.x),mix(v.z,v.w,f.x),f.y);
 }
 vec3 lightAt(vec3 n,float sun,float openness){
  vec3 bounce=mix(shade*shade,vec3(.26,.32,.41),wet*.73);
  float diffuse=(.57+.43*max(n.y,0.))*(.68+.32*openness);
  return sqrt(bounce*diffuse+sunColor*sunColor*(sun*(1.-.94*night)*(1.-wet*.86)*1.79));
 }

 // Cook–Torrance BRDF. Colours arrive from the existing display-space palettes.
 vec3 ggx(vec3 n,vec3 v,vec3 l,vec3 albedo,float rough,float metal){
  vec3 h=normalize(v+l);
  float nv=max(.001,dot(n,v)),nl=max(.001,dot(n,l)),nh=sat(dot(n,h));
  float a=max(.06,rough*rough),a2=a*a;
  float t=nh*nh*(a2-1.)+1.;
  float distribution=a2/(3.141593*t*t);
  float visibility=.5/max(.001,nl*sqrt(nv*nv*(1.-a2)+a2)+nv*sqrt(nl*nl*(1.-a2)+a2));
  vec3 f0=mix(vec3(.04),albedo*albedo,metal);
  return distribution*visibility*mix(f0,vec3(1.),pow(1.-sat(dot(v,h)),5.));
 }
 vec3 aerial(vec3 col,float dist,vec3 dir){
  float scatter=pow(sat(dot(ray,dir)),4.);
  vec3 air=mix(haze,horizon,scatter*.79);
  float falloff=mix(.00117,.00049,smoothstep(120.,600.,cameraPosition.y))+scatter*.0004;
  float optical=max(0.,dist-6.)*falloff;
  float weather=fog*.0047+wet*.00175;
  if(weather>0.){
   float span=min(560.,dist),density=0.,illum=0.;
   // Integrate layered mist and light visibility along the actual sight line.
   int taps=quality<.5||mirrorPass>.5?1:quality<1.5?3:quality<2.5?5:7;
   for(int i=0;i<7;i++){
    if(i>=taps)break;
    vec3 p=cameraPosition+dir*(float(i)+.5)*span/float(taps);
    float billow=.76+.24*sin(.027*p.x+.019*p.z+.35*clock)*cos(.051*p.y-.022*p.z);
    float mass=billow*(.37+1.48*exp(-max(0.,p.y)/96.));
    float light=1.;
    if(taps>1&&shadowOn>.5){
     vec3 q=(shadowMat*vec4(p,1.)).xyz*.5+.5;
     light=step(q.z-.0004,texture2D(shadeTex,q.xy).x);
    }
    illum+=mass*light;density+=mass;
   }
   float sunlit=illum/max(.001,density);
   float depth=weather*span*density/float(taps);
   vec3 tint=mix(haze*.77,horizon,sunlit*(.21+.53*scatter));
   tint=mix(tint,haze,smoothstep(230.,920.,dist)*.89);
   tint+=sunColor*sunlit*scatter*.29*(1.-night);
   air=mix(air,tint,depth/max(.001,depth+optical));optical+=depth;
  }
  vec3 horizonBand=mix(horizon,haze,.58+.35*wet);
  air=mix(air,horizonBand,smoothstep(760.,2350.,dist));
  return mix(col,air,1.-exp(-optical));
 }
`;

// One texel per two metres. Each stores the top floor and building tint.
// Allows view-dependent reflections of neighbouring towers without another scene pass.
function districtMap(){
 const size=2048, data=new Uint8Array(size*1024*4);
 // Ten height bits, six red bits. 1 metre resolution up to 1023 m.
 for(const b of buildings){
  let x0=Math.max(-1024,Math.floor((b.x-b.w)/2)),x1=Math.min(1024,Math.ceil((b.x+b.w)/2)),
      z0=Math.max(-512,Math.floor((b.z-b.d)/2)),z1=Math.min(512,Math.ceil((b.z+b.d)/2));
  const paint=b.paint||0x938776;
  for(let z=z0;z<z1;z++)for(let x=x0;x<x1;x++){
   let dx=Math.abs(x*2+1-b.x)-b.w,dz=Math.abs(z*2+1-b.z)-b.d;
   if(dx>=.01||dz>=.01||dx+dz>=.01414-b.b)continue;
   let p=4*((z+512)*size+x+1024);
   const h=Math.round(b.slope?b.mid+b.slope*(x*2+1-b.x):b.h);
   if(data[p]+(data[p+1]&3)*256>h)continue;
   data[p]=h;data[p+1]=((paint>>16)&252)|(h>>8);data[p+2]=paint>>8;data[p+3]=paint;
  }
 }
 const tex=new T.DataTexture(data,size,1024,T.RGBAFormat);
 tex.magFilter=tex.minFilter=T.NearestFilter;tex.needsUpdate=true;
 return tex;
}
const architecture = `
 varying vec3 P,N,C;varying vec2 st;varying float kind;
 uniform sampler2D bays,grain,emissiveMap,mirrorMap;
 uniform mat4 mirrorVP;
 uniform float planeY,mirrorOn;
 vec3 planar(vec3 fallback,vec2 warp,float weight){
  if(mirrorOn<.5||abs(P.y-planeY)>.012)return fallback;
  vec4 q=mirrorVP*vec4(P,1.);
  vec2 uv=q.xy/q.w*.5+.5+warp;
  vec2 inset=min(uv,1.-uv);
  float edge=smoothstep(.0,.045,min(inset.x,inset.y));
  return mix(fallback,texture2D(mirrorMap,uv).rgb,weight*edge);
 }
 float stripe(float x,float w){float f=min(.28,fwidth(x)*.56+.004);return 1.-smoothstep(w-f,w+f,abs(x));}
 vec4 plot(vec2 at){vec4 tex=texture2D(blocks,at/vec2(4096.,2048.)+.5);
  tex.r=tex.r*255.+mod(floor(tex.g*255.+.5),4.)*256.;
  return tex;}
 float high(vec2 at,float y){return smoothstep(0.,14.,plot(at).r-y);}
 float occlusion(vec3 p,vec3 n){
  if(quality<.5)return 1.;
  vec2 at=p.xz+n.xz*1.6;
  float a=high(at+vec2(4.,0.),p.y)+high(at-vec2(4.,0.),p.y)
         +high(at+vec2(0.,4.),p.y)+high(at-vec2(0.,4.),p.y);
  return 1.-.155*max(0.,a-(n.y<.5?1.:0.));
 }
 vec3 cityReflection(vec3 origin,vec3 d,vec3 n,float dist){
  vec3 dome=mix(horizon,topColor,sat(d.y*1.53))*(.77+.22*sat(d.y));
  vec3 ground=mix(vec3(.19,.21,.24),haze,.12)*(1.-night*.47);
  vec3 env=mix(ground,dome,smoothstep(-.09,.21,d.y));
  if(mirrorPass>.5||reflection<.5||quality<.5||dist>275.)return env;
  vec3 start=origin+n*1.8;
  float t=5.,back=2.;
  for(int i=0;i<8;i++){
   vec3 check=start+d*t;
   if(check.y<.3)return ground;
   if(plot(check.xz).r>check.y){
    // Refine only on a hit. Vertical surfaces mirror the facing block across the street.
    for(int j=0;j<3;j++){
     float m=(back+t)*.5;
     vec3 q=start+d*m;
     if(plot(q.xz).r>q.y)t=m;else back=m;
    }
    vec3 loc=start+d*t;
    vec4 wall=plot(loc.xz);
    // Upward-facing wet road surfaces need a horizontal coordinate too.
    vec2 tangent=n.y>.8?(abs(d.x)>abs(d.z)?vec2(0.,1.):vec2(1.,0.)):vec2(n.z,-n.x);
    vec2 grid=vec2(dot(loc.xz,tangent),loc.y)/vec2(3.1,3.47);
    vec2 edge=abs(fract(grid)-.5);
    float pane=smoothstep(.33,.44,max(edge.x,edge.y));
    vec3 reflected=wall.gba*(.42+.26*pane+.09*hash(floor(grid)))*(1.-.70*night);
    if(n.y>.8){
     float glow=.24+.29*hash(vec2(floor(grid.x),0.))+.18*hash(floor(grid));
     reflected+=vec3(.56,.44,.32)*night*glow;
    }else reflected+=vec3(.67,.47,.25)*night*step(.65,hash(floor(grid)))*(1.-pane);
    return mix(reflected,env,smoothstep(90.,275.,dist+t*.52));
   }
   back=t;t=t*1.56+2.;
   if(quality<1.5&&i==4)break;
  }
  return env;
 }
 vec3 facade(vec3 n,vec3 D,float dist,vec3 lighting,float direct){
  // Eight sets of four by four storeys. Channels hold masonry, glazing, cavity.
  vec2 uv=st*.25;
  vec2 foot=fwidth(uv);
  vec2 cell=floor(st);
  float id=floor(kind>16.5?kind-12.5:kind-.5);
  vec2 offset=vec2(mod(id,4.),floor(id*.25));
  vec2 inset=min(.47*foot+.001,vec2(.20));
  vec2 coord=(offset+clamp(fract(uv),inset,1.-inset))*vec2(.25,.5);
  #if __VERSION__ >= 300
  vec3 tile=textureGrad(bays,coord,dFdx(uv)*vec2(.25,.5),dFdy(uv)*vec2(.25,.5)).rgb;
  #else
  vec3 tile=texture2D(bays,coord).rgb;
  #endif
  vec3 wall=C*tile.r*1.19*lighting;
  vec3 rooms=texture2D(emissiveMap,(st+offset*7.)/16.).rgb;
  float glass=tile.g;
  if(glass>.015){
   float rnd=hash(cell),r2=hash(cell+17.);
   vec3 R=reflect(D,n);
   R.y+=.008*(rnd-.5);
   float fres=pow(1.-sat(abs(dot(n,D))),4.);
   vec3 image=cityReflection(P,R,n,dist);
   float sunSpot=pow(max(0.,dot(R,ray)),210.);
   vec3 pane=image*mix(vec3(.76,.87,.96),vec3(.96,.97,1.),fres)*(.75+.24*rnd+.21*fres);
   pane+=sunColor*direct*sunSpot*2.*(1.-night)*(1.-wet);
   pane+=vec3(.023,.037,.052)+tile.r*.17*lighting;
   float office=hash(vec2(floor(cell.x*.27),cell.y+floor(P.x*.02+P.z*.018)));
   float on=smoothstep(.985-.36*night,1.-.31*night,mix(rnd,office,.48*night));
   vec3 bulb=mix(vec3(1.,.69,.40),vec3(.64,.83,1.),step(.69,r2));
   pane=mix(pane,pane*vec3(.69,.90,1.08)+vec3(.003,.026,.057),(.32+.45*sat(R.y+.31))*(1.-night));
   pane*=1.-night*.32;
   pane+=bulb*on*(.13+.39*night)*(.76+.41*tile.r);
   pane+=rooms*(.055+.89*night+.11*wet);
   if(quality>1.5&&dist<120.&&mirrorPass<.5){
    vec3 spec=ggx(n,-D,ray,vec3(.11,.18,.28),.25+.13*rnd,.13);
    pane+=sunColor*sqrt(min(vec3(.31),spec*direct))*(1.-night)*(1.-wet*.9);
   }
   wall=mix(wall,pane*tile.b,min(1.,glass*1.24));
  }
  return wall;
 }
 vec3 street(vec3 D,float dist,vec3 daylight,float grit){
  if(dist>400.)return C*daylight;
  vec2 a=abs(mod(P.xz+42.,84.)-42.);
  float lane=min(a.x,a.y),along=max(a.x,a.y);
  if(kind>21.5){lane=abs(abs(P.z)-252.);along=22.+mod(P.x,12.5);}
  float dust=texture2D(grain,P.xz*.0183).r;
  float rut=abs(mod(lane,3.8)-1.9);
  float tracks=stripe(rut-.78,.28)*smoothstep(8.,18.,along);
  float wear=sat(.30+grit*.84+dust*.28);
  vec3 pavement=C*(.52+grit*.56+.29*dust-.08*tracks+.068*stripe(lane-7.44,.43));
  pavement*=1.-.34*smoothstep(7.46,8.,lane);
  if(along>8.){
   float yellow=stripe(lane-.164,.064)*smoothstep(12.,13.,along);
   float broken=stripe(lane-3.8,.075)*step(.49,fract(along*.16));
   float white=max(stripe(lane-7.5,.075),broken)*smoothstep(12.,13.,along);
   float cross=stripe(fract(lane*.91)-.5,.26)*stripe(along-10.12,1.39)*step(lane,7.36);
   float stopLine=stripe(along-12.72,.21)*step(lane,7.34);
   pavement=mix(pavement,vec3(.95,.68,.22),yellow*wear);
   pavement=mix(pavement,vec3(.91,.91,.85),max(max(white,cross),stopLine)*wear);
   float drain=stripe(lane-7.69,.22)*stripe(along-17.,.56);
   pavement*=1.-.61*drain*step(.31,fract(along*11.));
  }
  if(kind>21.5){
   float joint=stripe(mod(P.x+14.,28.)-14.,.095);
   pavement*=1.-joint*.63;
   pavement+=vec3(.88,.54,.25)*stripe(lane-7.3,.09)*stripe(mod(P.x,7.)-3.5,.15);
  }
  vec3 c=pavement*daylight;
  float lamp=exp(-.094*pow(abs(lane-6.),2.)-.035*pow(abs(mod(along,28.)-14.),2.));
  c+=vec3(.50,.32,.14)*lamp*night;
  if(wet>.01&&reflection>.5){
   vec3 R=reflect(D,vec3(0.,1.,0.));
   float ripple=texture2D(grain,vec2(P.x+P.z,P.x-P.z)*vec2(.44,.07)).r-.5;
   R.y+=.19*(grit-.5);
   R.xz+=.115*vec2(ripple,grit-.5);
   vec3 world=mirrorOn>.5&&abs(P.y-planeY)<.012?haze:cityReflection(P,R,vec3(0.,1.,0.),dist);
   float pool=smoothstep(.22,.80,dust+.34*ripple);
   world=planar(world,vec2(ripple*.012,(grit-.5)*.043),.93);
   float sheen=sat(.13+pool*.31-abs(D.y)*.19);
   c=mix(c*.78,world,wet*sheen);
   float streak=exp(-abs(lane-5.8+.28*ripple)*1.3);
   c+=vec3(.79,.52,.24)*night*wet*streak*pool*(.21+lamp);
  }
  return c;
 }
 void main(){

  vec3 D=P-cameraPosition;float dist=length(D);D/=max(dist,.001);
  vec3 n=normalize(N);
  if(mirrorPass>.5){
   vec3 tint=lightAt(n,max(0.,dot(n,ray)),.62);
   vec3 mirrored=C*tint;
   if(kind>.5&&(kind<4.5||(kind>16.5&&kind<20.5)))mirrored=facade(n,D,dist,tint,0.);
   if(abs(kind-6.)<.5||abs(kind-14.)<.5)mirrored=C*(.84+night);
   gl_FragColor=vec4(mix(mirrored,haze,1.-exp(-dist*(.0011+.0017*fog))),1.);
   return;
  }
  float incidence=max(0.,dot(n,ray));
  float sun=incidence>0.?shadowAt(P,n)*incidence:0.;
  float openness=smoothstep(-12.,125.,P.y);
  vec3 lighting=lightAt(n,sun,openness);
  vec3 col=C*lighting;
  float rough=texture2D(grain,P.xz*.084+P.yy*.077).r;
  if(kind>22.5){
   // Brushed titanium launch deck, segmented seams and recessed guide lights.
   vec2 panel=abs(fract(P.xz*vec2(.72,.5))-.5);
   float line=smoothstep(.491,.499,max(panel.x,panel.y));
   float rivet=1.-smoothstep(.012,.019,length(panel-.455));
   col=C*lighting*(.76+.32*rough+.11*hash(floor(P.xz*vec2(.72,.5))));
   col+=sqrt(min(vec3(.3),ggx(n,-D,ray,C,.46,.54)*sun))*(1.-night);
   if(wet>.5&&reflection>.5){
    float pool=smoothstep(.23,.72,texture2D(grain,P.xz*.23).r);
    vec3 world=planar(cityReflection(P,reflect(D,n),n,dist),.021*(texture2D(grain,P.xz*.61).rg-.5),1.);
    col=mix(col*.76,world,.18+.31*pool);
   }
   col*=1.-.56*line-.42*rivet;
  }else if(kind>21.5){
   col=street(D,dist,lighting,rough);
  }else if(kind>20.5){
   col=C*(.4+1.9*smoothstep(.70,.87,sin(clock*4.)));
  }else if(kind>.5 && (kind<4.5||kind>16.5)){
   col=facade(n,D,dist,lighting,sun);
  }else if(kind>4.5&&kind<5.5){
   if(wet>.5&&reflection>.5&&n.y>.8){
    float pool=smoothstep(.34,.63,texture2D(grain,P.xz*.051).r);
    col=mix(col*.72,cityReflection(P,reflect(D,n),n,dist),pool*.61);
   }
   vec2 tile=fract(P.xz*.285);
   col*=.54+rough*.47+.08*hash(floor(P.xz*.285))+.22*texture2D(grain,P.xz*.023).r;
   col*=.78+.22*smoothstep(.0,.017,min(tile.x,tile.y));
  }else if(kind>5.5&&kind<6.5){
   col=mix(col*.76+.064,C*1.43,night);
  }else if(kind>6.5&&kind<7.5){
   vec2 drift=vec2(.033,-.027)*clock;
   vec2 ripple=vec2(texture2D(grain,P.xz*vec2(.024,.14)+drift).r,
                    texture2D(grain,P.zx*vec2(.047,.29)-drift*.59).r)-.5;
   ripple+=wet*(texture2D(grain,P.xz*.61+drift*4.).rg-.5);
   vec3 wave=normalize(vec3(.24*ripple.x,1.,.32*ripple.y+.026*sin(P.z*1.1+clock)));
   vec3 R=reflect(D,wave);R.y=max(.003,R.y);
   float fres=.19+.71*pow(1.-sat(-dot(wave,D)),3.);
   vec3 world=skyColor(R);
   if(reflection>.5&&quality>.5&&mirrorOn<.5){
    vec3 mirrored=cityReflection(vec3(P.x,.4,P.z),R,vec3(0.,1.,0.),dist*.29);
    world=mix(world,mirrored,.56);
    float side=sign(P.x),t=(side*252.-P.z)/(R.z+.00001);
    float u=side*(P.x+t*R.x)-672.,y=t*R.y-2.;
    if(t>0.&&t<600.&&u>0.&&u<420.){
     float cable=64.+70.*pow(abs(u-210.)/112.,2.);
     float road=17.*sat((min(u,420.-u)-8.)/84.);
     if(abs(y-road)<3.||(abs(abs(u-210.)-112.)<6.&&y<136.)||(u>98.&&u<322.&&abs(y-cable)<1.9))
      world=mix(world,side>0.?vec3(.48,.21,.14):vec3(.17,.28,.37),.68)+night*vec3(.4,.22,.11);
    }
   }
   world=planar(world,ripple*vec2(.031,.085),.95);
   col=mix(C*lighting*(.84+.4*ripple.y),world,fres*reflection);
   col+=vec3(.11,.35,.37)*(.36+.25*sin(P.x*.063+P.z*.031))*exp(-dist*.003)*(1.-night);
   col+=vec3(.87,.41,.13)*exp(-abs(abs(P.z)-252.+ripple.x*26.)*.046)*night*reflection*.45;
   col+=sunColor*pow(max(0.,dot(ray,R)),340.)*(1.-night)*(1.-wet)*2.1;
  }else if(kind>7.5&&kind<8.5){
   col=street(D,dist,lighting,rough);
  }else if(kind>8.5&&kind<9.5){
   vec2 tile=abs(fract(P.xz*.72)-.5);
   float edge=max(tile.x,tile.y);
   col*=.74+.11*hash(floor(P.xz*.72))+.34*rough;
   col*=1.-.37*smoothstep(.48,.50,edge);
  }else if(kind>9.5&&kind<10.5){
   col*=rough+.45*texture2D(grain,P.xz*.031).r+.19;
  }else if(kind>10.5&&kind<11.5){
   if(n.y>.9){
    vec2 uv=st-.5;float r=length(uv);
    float blades=cos(atan(uv.x,uv.y)*7.+r*7.+clock*3.);
    if(r<.427)col*=.24+.32*smoothstep(.2,.6,blades)+.18*step(.71,fract(r*19.));
    if(r<.081)col=C*lighting*.82;
   }else col*=.47+.41*step(.27,fract(P.y*12.));
  }else if(kind>11.5&&kind<12.5){
   col*=.58+.32*hash(vec2(floor(dot(P.xz,vec2(.6,1.))*6.),1.))+.31*rough;
  }else if(kind>12.5&&kind<13.5){
   col=mix(C*lighting,vec3(.88,.82,.71)*lighting,.70*step(.50,fract(st.x*4.)));
  }else if(kind>13.5&&kind<14.5){
   col=C*(lighting*.57+.12+night*1.14)+vec3(.013);
  }else if(kind>14.5&&kind<15.5){
   col*=.91;
   col+=sqrt(min(vec3(.72),ggx(n,-D,ray,C,.46-.14*wet,.66)*sun))*sunColor*(1.-night);
   col+=haze*.18*pow(1.-sat(dot(n,-D)),3.);
   if(abs(abs(P.z)-252.)<16.&&abs(P.x)>675.&&abs(P.x)<1092.)col+=C*night*.31;
  }else if(kind>15.5&&kind<16.5){
   float phase=mod(clock*11.3+42.*abs(n.z)+42.,84.)-42.;
   float lamp=phase>14.&&phase<20.?1.:abs(phase)<18.?0.:2.;
   vec2 uv=vec2(st.x,st.y*3.);
   float lit=1.-smoothstep(.31,.43,length(fract(uv)-.5));
   vec3 tint=lamp>1.5?vec3(1.,.11,.06):lamp>.5?vec3(1.,.61,.12):vec3(.08,1.,.59);
   col+=lit*(abs(floor(uv.y)-lamp)<.1?tint:vec3(.038));
  }else col*=.94+.10*rough;
  if(dist<260. && (kind<5.5||kind>7.5))col*=occlusion(P,n);
  gl_FragColor=vec4(aerial(col,dist,D),1.);
 }`;
