// Northbound: the garment district, Broadway, the theatre district, and a continuous six-block park.
import {V,PI,TAU,group,mat,put,box,oval,rod,line,loft,batch,canvas,tile,geo} from './mesh.js?v=sto1';
import {BLOCK,END,height,turn,center,names,clamp,ease,rng,parkStart,walls,hasRoof} from './course.js?v=room2';
const T=window.THREE;
const iron=0x203337,brass=0xb68a51,sand=0xc6aa88,amber=0xf5a017;
const trim=[0x944f39,0xd4c59f,0x405672,0xb38755,0xd3c4b8,0x283c4c];
const lights=[0x1addef,0xff9641,0xfa258a,0x5c75ff,0xff3e58,0xffd21d];
const groundAt=(s,x,y=0)=>V(center(s)+x,height(s)+y,-s);
const place=(g,s,x,y)=>group(g,...groundAt(s,x,y));
function cylinder(g,c,x,y,z,r,h,top=r,n=16){return rod(g,c,V(x,y,z),V(x,y+h,z),r,top,n)}
function adTexture(text,bg,fg){
 const map=canvas(1024,176,(c,w,h)=>{
   c.fillStyle=bg;c.fillRect(0,0,w,h);c.fillStyle=fg;c.textAlign='center';c.textBaseline='middle';
   c.font='900 125px Oswald,sans-serif';c.fillText(text,w/2,h*.468,w-44);
   c.fillRect(17,7,w-34,4);c.fillRect(17,h-11,w-34,4)
 });
 return new T.MeshBasicMaterial({map,side:T.DoubleSide});
}
function panel(g,material,x,y,z,w,h,yaw=0){
 const o=put(g,new T.PlaneGeometry(w,h),material,x,y,z);
 o.rotation.y=yaw;return o
}
function nyMaterials(t){
 const lit=(map,color=0xffffff,extra)=>new T.MeshLambertMaterial({map,color,vertexColors:true,side:T.DoubleSide,...extra});
 const emissive=(map,extra={})=>new T.MeshBasicMaterial({map,side:T.DoubleSide,vertexColors:true,...extra});
 const repeat=(i,n=564)=>tile(t.lawns.image,i%2*.5+.005,Math.floor(i/2)*.5+.005,.49,.49,n);
 const banner=canvas(2048,96,(c,w,h)=>{
   c.fillStyle='#06102b';c.fillRect(0,0,w,h);c.font='900 70px Oswald,sans-serif';
   const copy=['NYC   ●   42 ST','BROADWAY','★   ON STAGE   ★','TIMES SQUARE'];
   copy.forEach((v,i)=>{c.fillStyle=['#ffd339','#41edff','#ff609c','#fffed3'][i];c.textAlign='center';c.fillText(v,256+512*i,76,473)});
   c.fillStyle='#04051046';for(let j=0;j<h;j+=5)c.fillRect(0,j,w,1);
 });
 banner.wrapS=T.RepeatWrapping;
 const neon=canvas(256,256,(c,w,h)=>{
   const f=c.createRadialGradient(128,128,0,128,128,128);
   f.addColorStop(0,'rgba(255,255,255,0.87)');f.addColorStop(.4,'rgba(255,255,255,0.4)');f.addColorStop(1,'rgba(255,255,255,0)');
   c.fillStyle=f;c.fillRect(0,0,w,h);
 });
 const bulb=c=>new T.MeshBasicMaterial({color:c});
 const fronts=['BROADWAY','42 ST   •   SUBWAY','7 AV   •   W 47 ST','TIMES SQUARE','CENTRAL PARK','FIFTH AVENUE','NYC   •   DELI','59 ST   •   COLUMBUS CIRCLE','THE MALL','BETHESDA TERRACE','HOT DOGS','FLATIRON'];
 const names=fronts.map((v,i)=>adTexture(v,[0x181711,0x181715,0x164637,0x121328,0x184434,0x1d4832,0xbc3020,0x164637,0x234a32,0x234a32,0xec4337,0x154136].map(x=>'#'+x.toString(16))[i],i===0||i===3?'#ffd36a':'#fff7dd'));
 return {front:lit(t.lofts),posters:emissive(t.led,{fog:true}),ticker:emissive(banner),maples:emissive(t.maples,{alphaTest:.49}),
   grass:lit(repeat(0),0xe2ebce),rock:lit(repeat(1)),plaza:lit(repeat(2)),concrete:lit(repeat(3)),
   lights:lights.map(c=>bulb(c)),gold:bulb(0xffcd5a),white:bulb(0xfff0cc),green:bulb(0x71ffad),names,
   glow:lights.map(color=>emissive(neon,{color,blending:T.AdditiveBlending,transparent:true,opacity:.185,depthWrite:false})),
   smoke:emissive(neon,{color:0xe6e1d7,transparent:true,opacity:.285,depthWrite:false})};
}
function waterTank(g,x,h,z){
 const p=group(g,x,h,z);
 for(const a of [-1,1])for(const b of [-1,1]){
  rod(p,iron,V(1.49*a,0,1.49*b),V(1.11*a,3.8,1.11*b),.13);
  rod(p,iron,V(1.49*a,.12,1.49*b),V(-1.11*a,3.75,1.11*b),.069)
 }
 cylinder(p,0x7d5034,0,3.1,0,2.38,4.59,2.21,24);
 for(let i=0;i<6;i++)cylinder(p,iron,0,3.24+i*.84,0,2.418-i*.031,.072,2.418-i*.031,24);
 cylinder(p,0x383836,0,7.665,0,2.69,1.41,.092,24);
}
function crown(g,ny,s,side){
 const p=place(g,s,side*27,-3);
 for(const [w,y,h] of [[22,0,58],[15,58,18],[10,76,8],[6,84,5]]){
   box(p,sand,0,y+h/2,0,w,h,w);
   for(let j=0;j<4;j++){
     const face=group(p);face.rotation.y=j*PI/2;
     panel(face,ny.front,0,y+h*.5,w*.5+.05,w*.96,h*.97);
     for(let k=-2;k<=2;k++)box(face,0xd5bc91,w*k*.19,y+h*.5,w*.5+.12,.41,h,.37)
   }
   box(p,ny.gold,0,y+h-.2,0,w+.3,.23,w+.3);
 }
 cylinder(p,0xcec4af,0,89,0,2.48,7.2,1.23);
 cylinder(p,0xa5adad,0,96,0,1.3,7,.28);
 cylinder(p,0xadb4b5,0,103,0,.25,12,.083);
 oval(p,ny.lights[4],0,115,0,.32,.46,.32)
}
function entrance(g,ny,s,side){
 const p=place(g,s,12.41*side,.15);
 for(const a of [-1,1]){
  const x=a*.91;
  for(let j=0;j<19;j++)box(p,iron,x,.55,2.52-j*.28,.033,1.07,.041);
  for(const y of [.13,1.1])box(p,0x11402d,x,y,0,.121,.113,5.25);
  cylinder(p,0x174431,x,0,2.6,.083,2.61);
  cylinder(p,iron,x,2.46,2.6,.19,.115);
  oval(p,ny.green,x,2.679,2.6,.243,.252,.243)
 }
 box(p,0x141519,0,1.99,2.60,2.47,.66,.101);
 panel(p,ny.names[1],0,2.05,2.664,2.42,.419);
 for(let j=0;j<3;j++)put(p,new T.CircleGeometry(.076,14),ny.lights[j+1],-.585+j*.22,1.794,2.671);
 box(p,0x191d21,0,.026,0,1.82,.047,5.17);
 for(let j=0;j<5;j++)box(p,0x817767,0,.059,2.35-j*.321,1.7,.013,.047)
}
function cart(g,ny,s,side){
 const p=place(g,s,12.011*side,.17);
 box(p,0xb8bec3,0,.688,0,1.074,.89,2.28);box(p,0xfea814,0,.819,0,1.11,.38,2.29);
 box(p,0xe5e4d8,0,1.127,0,1.18,.082,2.39);
 panel(p,ny.names[10],-.564*side,.819,0,2.123,.337,-side*PI/2);
 for(const d of [-1,1])for(const z of [-.78,.78])rod(p,iron,V(.475*d,.285,z),V(.558*d,.285,z),.282,.282,14);
 for(let j=0;j<5;j++)cylinder(p,j%2?0xf9bd29:0xda4322,.21,1.151,-.852+j*.153,.062,.27,.055,7);
 cylinder(p,iron,0,1.09,0,.03,1.807);
 for(let j=0;j<12;j++){
   const geo=new T.CylinderGeometry(.066,1.457,.571,2,1,true,TAU*j/12,PI/6);
   put(p,geo,j%2?amber:0x19568a,0,2.591,0);
   put(p,new T.CylinderGeometry(1.457,1.46,.133,2,1,true,TAU*j/12,PI/6),j%2?amber:0x19568a,0,2.249,0)
 }
}
function signals(g,ny,s,d,i){
 const p=place(g,s,11.76*d,.123);
 cylinder(p,amber,0,0,0,.154,7.42,.092);
 for(let k=0;k<4;k++)cylinder(p,0x48433a,0,k*.18,0,.265-.024*k,.172);
 rod(p,amber,V(0,6.99,0),V(-d*7.42,6.99,0),.081);
 rod(p,amber,V(0,5.69,0),V(-d*5.45,6.99,0),.044);
 for(const x of [-6.91*d,-.42*d]){
   const y=Math.abs(x)>1?6.26:3.156;
   box(p,amber,x,y,0,.568,1.431,.467);box(p,0x2d2726,x,y,.245,.43,1.317,.033);
   for(let j=-1;j<2;j++){
    const active=j===(y>5?-1:1);
    rod(p,active?(j===1?ny.lights[4]:ny.green):0x241d1b,V(x,y+j*.414,.251),V(x,y+j*.414,.31),.176,.176,14);
    box(p,0x352d2c,x,y+j*.414+.171,.421,.381,.043,.378)
   }
 }
 const id=i===0?11:i<=2?5:i<=6?3:i===9?4:2;
 box(p,iron,-d*1.52,4.71,0,3.51,.809,.107);
 panel(p,ny.names[id],-d*1.52,4.71,.064,3.44,.703);
}
function elm(g,ny,s,x,h,gold,theta){
 const root=place(g,s,x,.024),width=h*(gold?.718:.82);
 const u=gold?.004:.465,U=gold?.452:.996;
 cylinder(root,0x574539,0,0,0,h*.017,h*.357,h*.008,7);
 for(const a of [theta,theta+PI/2]){
   const geo=new T.PlaneGeometry(width,h),uv=geo.attributes.uv;
   for(let j=0;j<4;j++)uv.setX(j,uv.getX(j)?U:u);
   const o=put(root,geo,ny.maples,0,h*.5,0);o.rotation.y=a;
 }
}
// Sidewalk details are aligned to the same metre grid as the playable street.
export function manhattan(scene,t,m,kit){
 const {C,quad,strip,surface,specials,roads,lamp,details,flowers}=kit,ny=nyMaterials(t);
 m.concrete=ny.concrete;
 function display(g,s,x,side,w,h,bottom,id,slant=0,wrap=false){
   const u=(id%3+.009)/3,U=(id%3+.991)/3,v=id<3?.505:.005,VV=v+.49;
   const p=group(g,x,bottom,-s);p.rotation.y=-side*(PI/2-slant);
   const pt=(f,z,y)=>V((f-.5)*w,y,z+(wrap?Math.cos((f-.5)*PI)*1.13:0));
   const seg=wrap?14:1;
   for(let j=0;j<seg;j++){
     const a=j/seg,b=(j+1)/seg;
     quad(p,ny.posters,pt(a,0,0),pt(b,0,0),pt(a,0,h),pt(b,0,h),u+a*(U-u),v,u+b*(U-u),VV);
     for(const row of [-.19,h+.18])rod(p,ny.lights[id],pt(a,.01,row),pt(b,.01,row),.093,.093,5);
   }
   box(p,0x172125,0,h*.5,-.168,w+.272,h+.59,.28);
   for(const a of [0,1])rod(p,ny.lights[id],pt(a,.034,0),pt(a,.034,h),.066);
   if(bottom<9){
    const glow=place(g,s,side*7.11,.166);
    glow.rotation.x=Math.atan(turn(s)*0+height(s+.5)-height(s-.5));
    const pool=put(glow,new T.PlaneGeometry(13,17),ny.glow[id],0,.067,0);pool.rotation.x=-PI/2;
   }
 }
 function building(g,i,s,side,w,h,id,R,j){
   const theatre=i>=4&&i<=6,depth=16.48;
   const X=14.1+Math.abs(turn(s))*w*.65+R()*.473;
   const px=center(s)+side*X,y=height(s)-.77,top=y+h;
   const a=(u,v,z=0)=>V(px-z*side,y+v,-s+side*(u-.5)*w);
   const u=(id+.006)/6,U=(id+.994)/6;
   const floorH=theatre?4.8:4.22;
   box(g,trim[id],px+side*(depth/2+.065),y+h/2,-s,depth,h,w+.02);
   const shop=(i+j)%3!==0||theatre,k=(i+j*2)%3;
   quad(g,shop?m.shops:ny.front,a(0,-.08),a(1,-.08),a(0,floorH),a(1,floorH),shop?(k+.009)/3:u,0,shop?(k+.99)/3:U,shop?.596:.115,.8,.93);
   const tiers=h>46?2:1,story=(h-floorH)/tiers;
   for(let n=0;n<tiers;n++){
     const base=floorH+n*story;
     quad(g,ny.front,a(0,base),a(1,base),a(0,base+story),a(1,base+story),u,.117,U,.998,.72,1);
     for(const d of [-1,1]){
       const z=-s+d*(w/2+.027),x=px+side*(depth*.5+.056);
       quad(g,ny.front,V(x-depth/2,y+base,z),V(x+depth/2,y+base,z),V(x-depth/2,y+base+story,z),V(x+depth/2,y+base+story,z),u,.12,U,.99,.73,1)
     }
   }
   for(const z of [-.5,.5])box(g,trim[id],px,y+h*.5,-s+w*z,.48,h,.34);
   if(id===1||id===2||id===5)for(let k=1;k<5;k++)box(g,trim[id],px-side*.09,y+(h+floorH)/2,-s+w*(k/5-.5),.227,h-floorH,.158);
   for(const [v,d] of [[floorH,.275],[h-.53,.33],[h,.714]])box(g,trim[id],px,y+v,-s,d*1.8,.26,w+.25);
   if(j%3===0)waterTank(g,px+4*side,top,-s);
   if(j===0||j===6){
     const n=7+R()*22;
     box(g,trim[id],px+9.3*side,top+n/2,-s,10.06,n,w-1);
     quad(g,ny.front,a(.048,h,-4.21),a(.952,h,-4.21),a(.048,h+n,-4.21),a(.952,h+n,-4.21),u,.23,U,.995);
   }
   if((id===0||id===4)&&!theatre){
    for(let n=0;n<4;n++){
     const b=floorH+3.68+n*3.48;
     box(g,iron,px-side*.578,y+b,-s,1.156,.128,w*.58);
     box(g,iron,px-side*1.12,y+b+.9,-s,.055,.063,w*.58);
     for(let k=-5;k<=5;k++)box(g,iron,px-side*1.12,y+b+.45,-s+k*w*.056,.04,.913,.048);
     if(n!==3)for(const e of [.439,1.027])rod(g,iron,a(.316,b,e),a(.68,b+3.53,e),.053)
    }
   }
   if(theatre){
     const key=(j+(i-4)*2+(side>0?3:0))%6;
     const dst=center(s)+side*(X-1.66);
     display(g,s,dst,side,w*.96,14.61+(j%3)*1.4,y+6.023,key,.072,j%3===1);
     if(j%2===0)display(g,s,dst,side,w*.988,12,y+23.95+(j%3)*.51,(key+3)%6,.031);
     const a1=a(-.03,4.363,2.025),b1=a(1.03,4.363,2.025);
     quad(g,ny.ticker,a1,b1,a(-.03,5.562,2.025),a(1.03,5.562,2.025),j*.61,0,(j+1)*.61,1);
     if(j%2===0){
       box(g,0x1b2233,px-side*1.41,y+3.71,-s,3.57,.96,w*.93);
       panel(g,ny.names[j%4?0:3],px-side*3.213,y+3.74,-s,w*.89,.843,-side*PI/2);
       for(const y1 of [3.19,4.258])box(g,ny.gold,px-side*3.21,y+y1,-s,.041,.09,w*.927);
     }
     if(j===0||j===4){
       const endX=center(s)+side*(X+3.51),endS=s-w/2-1.725;
       display(g,endS,endX,side,9.87,j?15:23,y+5.23,(key+4)%6,1.29,true);
     }
   }else if(j===1||j===6){
     const q=place(g,s,side*12.69,2.8);
     box(q,0x172430,0,1.78,0,.988,4.92,.574);
     panel(q,ny.names[j===1?0:6],0,1.78,.307,4.79,.891).rotation.z=PI/2
   }
 }
 function boulevard(g,i,R){
   const b=i*BLOCK,theatre=i>=4&&i<=6;
   roads(g,i,m);
   for(const side of [-1,1]){
     for(let j=0;j<8;j++){
       const s=b+14.5+13*j;
       const id=(i*5+j*3+(side+1)*2+Math.floor(R()*4))%6;
       let h=24+R()*28+(theatre?11:0);
       if(i===9)h-=9;
       building(g,i,s,side,13.07,h,id,R,j);
     }
     signals(g,ny,b+111,side,i);
     if(!theatre&&i!==9){
       const wall=walls.find(w=>w.s>b&&w.s<b+BLOCK&&Math.sign(w.x)===side);
       for(const local of [15,53,95]){
         if(wall&&local>40||hasRoof(i)&&side===(i%2?-1:1))continue;
         elm(g,ny,b+local,side*12.31,7.66+R()*1.41,R()>.62,.4+R()*.53);
       }
       if(!wall&&!hasRoof(i))cart(g,ny,b+65,side);
       if((i+side)%3===0)entrance(g,ny,b+33,side);
       lamp(g,b+23,side*11.83);
     }else{
       if(side===-1)entrance(g,ny,b+20,side);
       else cart(g,ny,b+23,side);
       if(i===9&&side>0){
        const p=place(g,b+68,19,0);
        for(let j=0;j<5;j++)cylinder(p,sand,0,j*.411,0,4-j*.417,.412);
        cylinder(p,0xbfb1a5,0,2,0,1.3,17,.916);
        cylinder(p,sand,0,19,0,1.769,1.2);
        oval(p,brass,0,21.5,0,1.32,1.64,1.32)
       }
     }
     details(g,m,b+40,side,i);
     const s=b+32;
     cylinder(g,iron,center(s)+side*4.74,height(s)+.006,-s,.376,.016,.376,16).rotation.x=Math.atan(height(s+.5)-height(s-.5));
     for(let j=-2;j<3;j++)box(g,0x64645b,center(s)+side*4.74,height(s)+.022,-s+j*.072,.469,.015,.022);
   }
   if(i===1)crown(g,ny,b+99,1);
   if(i===5||i===0)crown(g,ny,b+67,-1);
   if(i===9){
     // The last junction opens onto the park, flanked by two granite gatehouses.
     for(const side of [-1,1]){
       const p=place(g,b+119,side*12.85,0);
       for(const [d,h,y] of [[3.31,.27,0],[2.65,3.8,.26],[3.16,.33,4],[2.7,.32,4.32]])box(p,sand,0,h/2+y,0,d,h,d);
       cylinder(p,iron,0,4.6,0,.26,.574);
       oval(p,ny.white,0,5.562,0,.56,.63,.56);
       panel(p,ny.names[4],0,2.486,1.34,2.48,.46);
     }
   }
 }
 function lantern(p,x,y,z){
   cylinder(p,iron,x,y,z,.191,.58,.135,9);
   cylinder(p,iron,x,y+.55,z,.093,3.324,.053,9);
   cylinder(p,iron,x,y+3.83,z,.131,.253,.269,9);
   oval(p,ny.white,x,y+4.352,z,.273,.412,.273);
   cylinder(p,iron,x,y+4.599,z,.351,.271,.063,9)
 }
 function park(g,i,R){
   const b=i*BLOCK,e=b+BLOCK,bridge=i===12;
   const paving=i===13||i===15?ny.plaza:bridge?ny.concrete:m.asphalt;
   surface(g,paving,b,e,-7.65,7.65,0,4.48,120);
   for(const d of [-1,1]){
     const left=d===1?7.65:-11.65;
     surface(g,ny.concrete,b,e,left,left+4,0,3.75,120);
     surface(g,ny.rock,b,e,d*7.65-.158,d*7.65+.158,.012,1.8,120);
     const lake=(bridge||i===11&&d===1||i===14&&d===-1);
     if(lake){
       strip(g,ny.rock,b,e,(s,j)=>[C(s,d*11.55,j?-.01:-4.48),s/5,j],60);
       surface(g,0x518490,b,e,d>0?11.31:-88,d>0?88:-11.31,-2.16,4,50);
       for(let j=0;j<124;j++){
         const s=b+R()*119,xx=12.88+R()*48;
         box(g,j%2?0x86afa9:0xb1ccba,center(s)+d*xx,height(s)-2.134,-s,R()*2+.32,.012,.073+.11*R())
       }
       // Stone bridge balustrades, segmented along the bend.
       if(bridge){
         strip(g,ny.rock,b,e,(s,j)=>[C(s,d*11.15,j?.42:0),s/3,j*.21],120);
         for(let j=0;j<60;j++){
          const s=b+j*2;
          for(const k of [.43,1.17])rod(g,0xb3a38b,C(s,d*11.196,k),C(s+2,d*11.196,k),k<1?.23:.121,k<1?.23:.121,6);
          for(const v of [.17,.86,1.51])rod(g,0xc3b192,C(s+v,d*11.196,.41),C(s+v,d*11.196,1.17),.085,.137,6);
          if(j%8===0)lantern(g,center(s)+d*11.31,height(s)+.25,-s);
         }
       }else{
         for(let n=0;n<36;n++){
           const p=place(g,b+n*3.411,12.24*d,-1.07);
           const st=put(p,new T.DodecahedronGeometry(1,0),n%3===0?0x77705e:0x5c6358,0,0,0);
           st.scale.set(1.48,1.21+R()*.74,1.81);st.rotation.y=R()*3;
         }
       }
       for(let j=0;j<4;j++){
         const s=b+27*j+10;const boat=place(g,s,d*(19.5+R()*12),-2.106);boat.rotation.y=R()-.56;
         oval(boat,j%2?0xeee1bb:0xc95731,0,0,0,2.106,.371,.773);
         cylinder(boat,iron,0,.228,0,.045,4.81);
         quad(boat,ny.white,V(.022,.57,0),V(1.934,.57,0),V(.022,4.975,0),V(.055,4.975,0));
         quad(boat,j%2?ny.lights[1]:ny.white,V(-1.32,.68,0),V(-.119,.68,0),V(-.14,4.01,0),V(-.11,4.01,0))
       }
     }
     const start=lake?43:11.64;
     surface(g,ny.grass,b,e,d>0?start:-104,d>0?104:-start,lake?-.88:-.025,5.5,100);
     if(lake)strip(g,ny.rock,b,e,(s,j)=>[C(s,d*start,j?-.86:-4),s/6,j],62);
     // Avenues of autumn elms with parallax against the reservoir.
     for(let row=0;row<3;row++){
       const count=row===0?14:11;
       for(let j=0;j<count;j++){
         const s=b+(j+.31+R()*.36)*120/count;
         const x=d*(start+2.886+row*10.31+R()*(row?9.8:1.75));
         const h=(row===0?11.617:14)+R()*(row?11:4);
         elm(g,ny,s,x,h,R()<(i===13?.78:.412),R()*1.2+.22);
         if(!row&&!lake){
           const p=place(g,s,x,.135);
           oval(p,j%2?0x4c652e:0x74762f,0,.267,0,1.49,.942,2.42);
           if(j%2===0)flowers(g,m,s+3.65,12.27*d,R)
         }
       }
     }
     if(!bridge){
       for(let j=0;j<7;j++){
         const s=b+6+17.5*j;
         lantern(g,center(s)+d*11.72,height(s),-s);
       }
     }
     const label=place(g,b+12,11.86*d,0);
     cylinder(label,iron,0,0,0,.053,3.055);
     const name=i===15?9:i===13?8:4;
     panel(label,ny.names[name],0,2.89,.072,3.11,.573,-d*.33);
     if(i===10||i===13)cart(g,ny,b+93,d);
   }
 }
 const spouts=[],smoke=[];
 function terrace(g){
   // The finish extends beyond the course so even a last-second special has space to land.
   const pl=group(g);
   surface(pl,ny.plaza,END,END+96,-50,50,-.006,5.41,16);
   surface(pl,ny.grass,END+96,END+168,-150,150,-.017,6,12);
   for(const side of [-1,1]){
     for(let j=0;j<9;j++){
       const s=END+5+j*9.39;
       elm(pl,ny,s,side*(15.82+3.36*Math.sin(j)),15.16+j%3*1.36,j%3===0,.596);
       lantern(pl,side*11.7,height(s),-s);
       for(const y of [.286,.918])box(pl,0xc5ac86,side*12.41,height(s)+y,-s,.656,.21,9.43);
       for(let a=-4;a<=4;a++)cylinder(pl,sand,side*12.41,height(s),-s+a,.137,.902,.161,6)
     }
     for(let j=0;j<12;j++)elm(pl,ny,END+90+(j%3)*5,side*(3.74+j*5.21),16+j%5*2.7,j%4===0,.87)
   }
   const f=place(pl,END+65,0,0);
   for(const [h,r,c] of [[.402,8.31,0xba9973],[.58,7.98,0xcdaf86],[.61,7.56,0x4b9ca1],[1.35,2.91,0x9e7957],[1.58,2.344,0xb18763]])cylinder(f,c,0,0,0,r,h,r,48);
   const teal=0x2d594d;
   cylinder(f,teal,0,1.48,0,1.159,4.828,.524,24);
   for(const [y,r] of [[2.34,3.4],[4.62,2.051],[6.084,1.17]]){
     cylinder(f,teal,0,y,0,r*.367,.73,r,32);
     cylinder(f,0x5e9481,0,y+.73,0,r,.176,r*.98,32);
     cylinder(f,0x7ec3c7,0,y+.911,0,r*.94,.065,r*.941,32);
   }
   for(let j=0;j<18;j++){
     const a=j*TAU/18,u=Math.cos(a),v=Math.sin(a);
     line(f,0xb1dcdf,[V(2.61*u,3.03,2.61*v),V(3.43*u,3.16,3.43*v),V(4.44*u,1.98,4.44*v),V(5.02*u,.682,5.02*v)],.045,4)
   }
   // Patinated fountain ornament with a long robe, draped sleeves and feathered wings.
   cylinder(f,teal,0,6.99,0,.661,1.26,.322);
   oval(f,teal,0,8.46,0,.404,.67,.308);
   oval(f,teal,0,9.246,0,.26,.303,.264);
   for(const d of [-1,1]){
     rod(f,teal,V(.22*d,8.759,0),V(1.05*d,8.453,.406),.146,.078,8);
     for(let j=0;j<8;j++)oval(f,teal,d*(.77+j*.132),9.16-.066*j,-.267,.154,1.06-j*.04,.118).rotation.z=d*(-.48-.101*j);
   }
   batch(pl,true);scene.add(pl)
 }
 function block(i){
   const g=group(),b=BLOCK*i,R=rng(715+i*91);
   if(i<10)boulevard(g,i,R);else park(g,i,R);
   specials(g,m,i);
   return batch(g,true)
 }
 const smokePlane=new T.PlaneGeometry(1,1);
 for(let j=0;j<13;j++){
  const p=put(scene,smokePlane,ny.smoke,0,0,0);
  p.castShadow=false;smoke.push(p)
 }
 const glow=new T.PointLight(0xff754f,0,17,1.6);scene.add(glow);
 const waterT=new T.MeshBasicMaterial({color:0xb2e9f4,transparent:true,opacity:.46});
 const spray=new T.InstancedMesh(new T.SphereGeometry(.055,4,3),waterT,135),sprayPose=new T.Object3D();
 spray.frustumCulled=false;scene.add(spray);
 return {block,terrace,animate(p,cam){
   ny.ticker.map.offset.x=p.clock*.065%1;
   const q=p.s+23,idx=Math.floor((p.s+87)/BLOCK),s=idx*BLOCK+32;
   for(let j=0;j<smoke.length;j++){
    const o=smoke[j];o.visible=s<parkStart&&s>p.s+4&&s<p.s+84;
    if(!o.visible)continue;
    const t=(p.clock*.49+j/13)%1,x=(idx%2?1:-1)*4.74;
    o.position.copy(C(s+Math.sin(j)*t,x+Math.sin(j*3.66+p.clock)*t*.69,t*4.752+.154));
    o.quaternion.copy(cam.quaternion);o.rotateZ(p.clock*.4+j);o.scale.setScalar((.704+3.92*t)*clamp((1-t)*4))
   }
   const k=clamp((p.s-445)/34)*clamp((877-p.s)/46);
   glow.intensity=k*46;
   if(k){glow.color.set(lights[Math.floor(q/26)%lights.length]);glow.position.copy(C(p.s+1,Math.sin(p.s/13)*5,4))}
   spray.visible=p.s>END-121;
   if(spray.visible){
     for(let j=0;j<135;j++){
       const a=j*2.4,t=(p.clock*.7+j/131)%1,r=3.12+2.1*t;
       sprayPose.position.set(Math.sin(a)*r,height(END)+3.19+1.15*t-3.694*t*t,-END-65+Math.cos(a)*r);
       sprayPose.updateMatrix();spray.setMatrixAt(j,sprayPose.matrix)
     }
     spray.instanceMatrix.needsUpdate=true
   }
 }}
}
