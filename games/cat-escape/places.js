import * as T from './three.js'
import {levels,palette,paths,layouts,pickups,titles} from './chapters.js?v=2'
const {cos,sin,PI,abs,hypot,min,max}=Math
export function chapters(n,kit){
const {scene,root,wall,box,put,obj,orb,cyl,rod,plank,iron,lawn,pave,bark,water,mat,tree,flowers,token,sphere,unitBox,r,canvas,textured}=kit
let [top,horizon,accent]=palette[n],night=[3,6,9,11,16].includes(n),winter=[7,16].includes(n),tropic=[8,14,17].includes(n),port=[12,13,17].includes(n),pier=[9,15].includes(n),urban=[3,5,10,11,18].includes(n)
const steel=0x465766,ivory=0xffe6bc,blue=0x147dc6,red=0xbc3826,coal=0x282736,green=0x3e8042,stone=0xb3a38b,snow=0xddefff
const unlit=color=>new T.MeshBasicMaterial({color})
const lamp=unlit(0xffe899),pink=unlit(0xff518e),mint=unlit(0x55ffdc),aqua=unlit(0x4abdef),beacon=unlit(0xffd24b),glow=[mint,pink,lamp,aqua]
let time=0,animations=[],parts=[],tints=[],haz=[],stars=[],missions=levels[n][5].split(' '),mass=night?.48:1
const sky=new T.Mesh(new T.SphereGeometry(62,40,26),new T.ShaderMaterial({
 side:T.BackSide,depthWrite:false,uniforms:{top:{value:new T.Color(top)},low:{value:new T.Color(horizon)},clock:{value:0},aurora:{value:n===16?1:0}},
 vertexShader:'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec3 v;uniform vec3 top,low;uniform float clock,aurora;
 void main(){vec3 d=normalize(v);float h=max(d.y,0.);vec3 c=mix(low,top,smoothstep(-.07,.59,h));
 float f=d.y-.26-.05*sin(9.*d.x+clock*.45)-.035*sin(17.*d.x);
 c+=vec3(.055,.75,.39)*aurora*exp(-abs(f)*13.)*(.72+.28*sin(100.*d.x+clock));
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 }`}))
root.add(sky);scene.background=new T.Color(horizon);scene.fog.color.set(horizon);scene.fog.density=n===6?.045:n===12?.036:.024
const celestial=obj(sphere,night?unlit(0xfff9cd):unlit(0xffde90),-19,13,44,sky);celestial.scale.setScalar(night?2.45:3.5)
if(night||n===18){for(let i=0;i<1300;i++){let a=r()*PI*2,b=r()*1.42;stars.push(55*cos(a)*cos(b),55*sin(b),55*sin(a)*cos(b))}
 let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(stars,3));let o=new T.Points(g,new T.PointsMaterial({color:0xffffff,size:.11,fog:false,transparent:true}));sky.add(o);animations.push((t,z)=>o.material.opacity=n===18?z/115:1)}
const snowCover=winter?textured('snow_02',0xecf6ff,true,.7):null,beach=n===17?textured('coast_sand_01',0xffe6c6,true):null
const tile=textured('concrete_tiles_02',night?0x60718e:0xd9bf9f,true,.49)
const panes=mat(0x6da6b6,{metalness:.36,roughness:.22}),ice=mat(0xa6e0ef,{roughness:.16}),ocean=mat(0x18869b,{roughness:.16}),sand=beach
function move(parent,g,m,x,y,z,w,h,d){let o=obj(g,m,x,y,z,parent);o.scale.set(w,h,d);o.castShadow=false;return o}
function group(x,y,z){let a=new T.Group();a.position.set(x,y,z);root.add(a);return a}
function neon(x,y,z,w,h,d,m){return box(x,y,z,w,h,d,m)}
function pine(x,z,k=1){cyl(x,1.4*k,z,.16*k,.26*k,2.8*k,bark)
 for(let j=0;j<4;j++){let v=k*(1.72-.33*j);cyl(x,(1.9+j*.96)*k,z,.04,v,2.84*k,0x1d5644);if(winter)cyl(x,(2.21+j*.96)*k,z,.04,v*.9,2.36*k,snow)}}
function palm(x,z){rod(x,0,z,x+1,6,z,.36,bark,.19);for(let i=0;i<9;i++){
 let a=i*.698;rod(x+1,6,z,x+1+2*cos(a),6.55,z+2*sin(a),.19,green,.48)
 rod(x+1+2*cos(a),6.55,z+2*sin(a),x+1+3.7*cos(a),5.45,z+3.7*sin(a),.44,green,.04)}
 for(let i=0;i<4;i++)orb(x+1+.3*cos(i*2),5.76,z+.3*sin(i*2),.24,.32,.24,0x613d2a)}
function balloon(x,y,z,k){
 let a=group(x,y,z)
 for(let i=0;i<10;i++){let f=i*PI/5;move(a,sphere,[red,ivory,accent,lamp][i%4],k*.66*sin(f),k*3,k*.66*cos(f),k*.54,k*1.41,k*.54)}
 move(a,unitBox,plank,0,0,0,k,.71*k,k)
 for(let s of [-1,1])move(a,unitBox,steel,s*.43*k,k,0,.034,1.68*k,.034)
 animations.push(t=>a.position.y=y+.41*sin(t+x))}
function wheel(x,y,z,R){
 let a=group(x,y,z);move(a,new T.TorusGeometry(R,.12,8,56),n===15?lamp:accent,0,0,0,1,1,1)
 for(let j=0;j<12;j++){let b=j*PI/6
 move(a,unitBox,steel,0,0,0,.086,2*R,.086).rotation.z=b
 let pod=move(a,unitBox,j%2?accent:ivory,R*cos(b),R*sin(b),0,1.32,.93,1.23)
 move(a,unitBox,glow[j%4],R*cos(b),R*sin(b),-.64,1,.14,.08)
 animations.push(t=>pod.rotation.z=-a.rotation.z)}
 for(let i of [-1,1])rod(x+4*i,0,z+.7,x,y,z,.22,steel)
 animations.push(t=>a.rotation.z=t*(n===15?.23:.045))}
function facade(i,z){
 let h=urban?7+r()*16:n===13?5+r()*6:5.7,x=i*(13.9+r()*.45)
 let color=n===13?ivory:winter?0x733a2f:night?[0x303856,0x453769,0x233349][Math.floor(r()*3)]:[0xbc7053,0xf2cda1,0x99a9b5][Math.floor(r()*3)]
 box(x,h/2,z,5,h,7.9,color);box(x,h,z,5.55,.29,8.2,winter?snow:steel)
 if(winter||n===13)for(let s of [-1,1])box(x,h+.99,z+s*2.08,5.65,.24,5.02,winter?snow:0xcc6231).rotation.x=.47*s
 for(let y=2;y<h-.25;y+=2.9)for(let b of [-2.4,0,2.4]){
 let a=x-2.56*i
 box(a,y,z+b,.18,1.6,1.22,n===13?blue:coal)
 box(a-.1*i,y,z+b,.035,1.3,1,night||winter||n===18?(r()>.32?lamp:panes):panes)
 box(a-.17*i,y,z+b,.075,1.4,.07,steel)
 if(y<3){box(a-.2*i,y-.82,z+b,.55,.13,1.52,ivory)
 if(n===13||n===18)flowers(a-.38*i,y-.78,z+b,.98)}
 }
 if(n===11||n===3){let c=glow[Math.floor(r()*4)]
 box(x-i*3.1,4.8,z,1.5,4,.37,coal);for(let j of [-1,1])box(x-i*3.1+j*.67,4.8,z-.2,.09,4,.09,c)
 for(let j of [-1,0,1])put(new T.TorusGeometry(.35,.076,6,4),c,x-i*3.1,4.8+j,z-.22)
 box(x-i*2.66,2.87,z,.18,.1,7.99,c)}
}
function post(x,z){cyl(x,1.52,z,.052,.095,3.04,steel);cyl(x,3.22,z,.23,.17,.57,lamp,6);cyl(x,3.61,z,0,.37,.31,coal,6)}
function bookcase(x,y,z,w,d){
 box(x,y+1.85,z,w,3.7,d,0x643429)
 for(let j=0;j<4;j++){box(x,y+.28+j*.83,z,w+.077,.091,d+.16,0xbe8250)
 for(let a=-w/2+.24;a<w/2-.15;a+=.29){
 let h=.36+r()*.36;box(x+a,y+.33+j*.83+h/2,z-d*.5-.021,.25,h,.07,[red,ivory,iron,steel,accent][Math.floor(r()*5)])}}
}
function room(i,z){
 box(i*11.2,3.8,z,.41,7.6,8,0xedae7c);box(i*11,1.15,z,.51,2.3,8,0x71442d)
 if(z%16<8){let x=i*10.91
 box(x,4,z,.3,3.7,4.1,ivory);box(x-i*.19,4,z,.11,3.45,3.86,panes)
 box(x-i*.3,4,z,.12,.16,4,ivory);box(x-i*.3,4,z,.12,3.47,.12,ivory)
 for(let a of [-1,1])box(x-i*.37,4,z+a*2,.55,4,1,0x914446)
 }else{box(i*10.67,1.29,z,.77,2.58,4.4,plank,2);cyl(i*10.56,3,z,.06,.13,.98,0xac7b38);cyl(i*10.56,3.65,z,.42,.71,.9,lamp)}
}
function mill(i,z){
 box(i*11.3,4.2,z,.49,9.4,8,n===6?0x31524d:0x5c5350)
 for(let y of [1.4,3.45,5.9])rod(i*10.95,y,z-4,i*10.95,y,z+4,.22,y===3.45?0xa64a2c:steel)
 box(i*10.7,4,z,.55,8,.35,iron);box(i*10.31,4,z,.3,.81,.41,lamp)
 if(i===1){box(0,7.7,z,22,.55,.56,steel);if(n===6)put(new T.TorusGeometry(10.49,.18,6,34,PI),0x926146,0,-2.5,z)}
}
function ship(x,z){box(x,.32,z,3,.94,6,ivory);box(x,.79,z,3.14,.2,6.12,blue);box(x,1.66,z,2,1.65,2.7,ivory);box(x,2,z-1.42,1.74,.56,.14,panes);rod(x,2,z,x,6,z,.05,steel);box(x+.5,5.58,z,1,.65,.07,red)}
function temple(i,z){
 for(let j of [0,.38,4,4.44])box(i*12,j,z,2.44,.45,2.4,stone)
 cyl(i*12,2.29,z,.74,.98,4,stone,8);box(i*12,4.82,z,1.94,.42,8,0x778254)
}
for(let z=-2;z<137;z+=8)for(let i of [-1,1]){
 if(n===2)room(i,z+2)
 if(urban||n===13||n===7)facade(i,z)
 if(winter)pine(i*(12+r()*4),z+2,1+r()*1.16)
 if(n===4||n===6)mill(i,z)
 if(n===8)temple(i,z)
 if(n===14||n===8)tree(i*(14+r()*3),z,1+r()*.85)
 if(n===17||n===8)palm(i*(12+r()*2),z+2)
 if(n===12||n===17&&i===1)ship(i*16,z)
 if(pier){let x=i*14
 cyl(x,1.54,z,3,3,3,accent,12);cyl(x,4.3,z,.04,3.5,2.62,ivory,12)
 for(let j=0;j<12;j++)orb(x+3.12*cos(j*PI/6),3,z+3.12*sin(j*PI/6),.14,.14,.14,glow[j%4])}
 if(urban||pier||winter||port)post(i*10.76,z+1)
 if([8,14,17,13].includes(n))for(let j=0;j<5;j++)flowers(i*(10+r()),0,z+j*1.5,1.3)
}
if(pier){wheel(8,10,34,8);wheel(-10,10,83,8);wheel(0,12,123,10)}
if(n===12){
 for(let j=0;j<6;j++)cyl(0,j*2.5+1,123,3.21-j*.23,3.44-j*.23,2.5,j%2?ivory:red,18)
 cyl(0,16,123,1.71,1.71,2.54,lamp);cyl(0,18,123,.05,2.5,1.86,red)
 let lens=group(0,16,123);move(lens,unitBox,lamp,0,0,-6,.36,.25,12);animations.push(t=>lens.rotation.y=t)
}
if(n===17||n===15){balloon(2,5,118,2.5);balloon(-16,10,67,1.7)}
if(n===2||n===6)box(0,8.4,54,24,.25,131,n===6?iron:ivory)
if(n===10||n===11){
 box(0,1.87,119,23,3.74,4,steel);box(0,1.18,116.97,23,.32,.16,red)
 for(let j=-4;j<=4;j++)box(j*2.43,2.44,116.93,1.7,1.21,.1,lamp)
}
if(n===18){box(0,3.7,119,22,8,4,ivory);box(0,2,116.96,3,4,.21,iron);box(0,.66,116.74,1.65,1.32,.29,lamp)
 for(let i of [-1,1]){box(i*5,2.97,116.97,3.6,2.91,.28,lamp);box(i*5,3,116.73,.14,3,.18,iron);box(i*5,3,116.73,3.62,.16,.17,iron);box(0,8.88,119+2*i,23,.33,5.1,red).rotation.x=i*.52}}
for(let i of [-1,1]){
 wall(i*11.3,55,.6,130,12)
 if(![2,4,6].includes(n)){box(i*11,.38,55,.27,.76,130,night?steel:stone);box(i*11,.79,55,.34,.075,130,night?mint:ivory)}
}
wall(0,117.4,22,1,8)
box(0,-.96,54,120,.2,170,port||pier||n===6?ocean:tropic?lawn:winter?snow:steel,tropic?6:0)
let floorMat=n===2||pier||n===12?plank:tropic?(n===17?sand:lawn):winter?snowCover:[4,6,10].includes(n)?tile:pave
if(n===11||n===3)pave.roughness=.21
function ground(mid,len,m=floorMat){box(0,-.125,mid,22,.245,len,m,m===pave?4.8:m===plank?3:m===lawn?6:m===sand||m===snowCover||m===tile?4.7:0)}
ground(-2.51,5.02);ground(116,2)
const scoring=[1,2,3]
const tires=new T.CylinderGeometry(.26,.26,.18,12)
function movingHazard(type,z,j,target,track=null){
 let g=group(0,.52,z),spin=['spinner','fan','gears'].includes(type),steam=type==='steam'
 if(track){
  move(g,sphere,winter?snow:tropic?0xe97832:accent,0,0,0,.42,.42,.42)
  for(let i of [-1,1])move(g,new T.TorusGeometry(.383,.035,6,24),i<0?ivory:coal,0,i*.16,0,1,1,1).rotation.x=PI/2
  if(!track.pad)box(track.x,.019,z,track.span*2+.8,.038,.108,steel)
 }else if(spin){
 move(g,new T.CylinderGeometry(.41,.5,1.16,12),steel,0,0,0,1,1,1)
 let rotor=move(g,unitBox,type==='spinner'?pink:accent,0,0,0,7.45,.31,.32)
 for(let i of [-1,1])move(rotor,unitBox,lamp,.45*i,0,0,.09,1.18,1.2)
 }else if(type==='cars'||type==='vacuum'){
 let robot=type==='vacuum';move(g,robot?new T.CylinderGeometry(.84,.84,.44,24):unitBox,robot?coal:[blue,red,accent][j%3],0,-.22,0,robot?1:2,.91,robot?1:1.13)
 move(g,sphere,robot?steel:ivory,0,.12,0,.63,.24,.53)
 move(g,unitBox,robot?mint:lamp,0,-.08,-.57,.82,.09,.19)
 if(!robot){for(let i of [-1,1])for(let k of [-1,1])move(g,tires,coal,i*.65,-.31,k*.56,1,1,1).rotation.x=PI/2
 move(g,unitBox,steel,.8,.71,0,.048,1.34,.048);move(g,sphere,pink,.8,1.36,0,.1,.1,.1)
 move(g,unitBox,coal,0,-.31,0,2.14,.2,1.27)}
 }else if(steam){for(let i=0;i<7;i++)move(g,sphere,i%2?ivory:0x88afba,sin(i)*.27,i*.46,0,.48,.62,.48)}
 else{move(g,sphere,winter?snow:type==='oranges'?0xff8711:type==='coconuts'?0x774322:accent,0,.06,0,.64,.64,.64)
 if(!winter)move(g,sphere,green,.06,.66,0,.24,.1,.11)}
 haz.push({g,z,j,spin,steam,type,target,track})
}
function gem(a,x,z,type,j){
 const g=group(x,.79,z)
 let color=type==='rescue'||type==='together'?pink:mint
 if(type==='rescue'||type==='together'){
 let heart=new T.Shape()
 heart.moveTo(0,-.51);heart.bezierCurveTo(-1.12,.26,-.36,.74,0,.31);heart.bezierCurveTo(.36,.74,1.12,.26,0,-.51)
 move(g,new T.ExtrudeGeometry(heart,{depth:.085,bevelEnabled:false}),pink,0,0,0,1,1,1)
 }else if(type==='keys'||type==='portkeys'){
 move(g,new T.TorusGeometry(.215,.064,8,18),lamp,0,.2,0,1,1,1)
 move(g,unitBox,lamp,0,-.22,0,.088,.55,.12)
 move(g,unitBox,lamp,.117,-.39,0,.24,.11,.11)
 }else if(type==='kittens'){
 let wool=[0xfff3da,0xdb8634,0x484751][j]
 move(g,sphere,wool,0,-.26,0,.32,.38,.32);move(g,sphere,wool,0,.14,0,.37,.33,.32)
 for(let i of [-1,1]){move(g,new T.ConeGeometry(.15,.26,6),wool,i*.22,.43,0,1,1,1);move(g,sphere,coal,i*.13,.14,-.3,.05,.06,.04)}
 }else if(type==='valves'||type==='fountain'){
 move(g,new T.TorusGeometry(.4,.084,8,18),accent,0,0,0,1,1,1);for(let i=0;i<3;i++)move(g,unitBox,mint,0,0,0,.075,.79,.07).rotation.z=i*PI/3
 }else{move(g,new T.OctahedronGeometry(.42),color,0,0,0,1,1.45,1)
 move(g,new T.TorusGeometry(.66,.026,7,30),lamp,0,0,0,1,1,1)}
 let ring=move(g,new T.TorusGeometry(.71,.055,7,26),color,0,-.69,0,1,1,1);ring.rotation.x=PI/2
 a.items.push({x,z,g,done:false})
}
function partition(x,z,w,d,type){
 let h=type==='slalom'||type==='ice'||type==='belt'?2.78:4.15
 let m=type==='mirror'?panes:type==='containers'?(r()>.5?red:blue):winter?ice:tropic?bark:n===6?iron:n===11?tile:tile
 wall(x,z,w,d,h)
 if(type==='book')bookcase(x,0,z,w,d)
 else{
 box(x,h/2,z,w,h,d,m,m===bark?2:m===tile?2.16:0)
 box(x,h-.13,z,w+.035,.16,d+.05,night?mint:winter?snow:accent)
 if(n===11){
 for(let side of [-1,1])box(x+side*(w*.5-.16),h*.5,z-d*.5-.04,.08,h-.2,.07,side<0?pink:aqua)
 for(let row=0;row<3;row++)box(x,h*.5+row*.34-.32,z-d*.5-.05,min(1.7,w*.6)-row*.22,.086,.07,row===0?pink:mint)
}
if(type==='containers'||type==='alley'||type==='mirror')for(let j=-w/2+.24;j<w/2;j+=.62)box(x+j,h/2,z,.088,h,d+.06,type==='mirror'?aqua:steel)
 if(tropic)for(let k=0;k<w;k+=2)flowers(x-w*.5+k,h,z,1.05)
 }}
for(let index=0;index<5;index++){
 let type=missions[index],z=index*23,sign=(index+n)%2?1:-1
 let a={type,start:z,end:z+23,items:[],pads:[],route:[],title:titles[type],index}
 parts.push(a)
 if(paths[type]){
 let slim=['beam','rails','ropes'].includes(type),up=['steps','lighthouse','wall','lift'].includes(type),spring=['bounce','mushrooms'].includes(type)
 a.slim=slim;a.spring=spring
 let low=type==='floes'||winter?ice:n===2?0x743c26:n===4||urban?coal:ocean
 ground(z+1.24,2.52);ground(z+21.76,2.52)
 box(0,-.52,z+11.5,22,.18,18.02,low)
 let prevX=0
 paths[type].forEach((dx,j)=>{
 let x=dx*sign,Z=z+4+3.75*j,high=up?[.8,1.8,2.85,1.95,.96][j]:spring?[.35,1.01,2.21,1.35,.61][j]:type==='couch'?.66:type==='roof'?.52+(j%3)*.51:.28
 let w=slim?(type==='ropes'?1.45:1.75):3.52,d=slim?3.81:3.18
 let m=winter?ice:type==='couch'?(j%2?0x456672:0x9c4630):type==='mushrooms'?red:type==='wall'?steel:type==='pipes'?iron:slim||['vine','raft','falls','surf'].includes(type)?plank:j%2?accent:stone
 let pad=wall(x,Z,w,d,high,high-.35,'platform')
 a.pads.push(pad);a.route.push([x,Z])
 if(['lift','floes','balloons','wheel'].includes(type)){
  let slab=group(x,high,Z)
  move(slab,unitBox,m,0,-.18,0,w,.36,d)
  move(slab,unitBox,mint,0,-.095,-d/2,w,.086,.055)
  pad.motion={slab,high,phase:j*1.33,amp:type==='lift'?.19:.106}
 }else{
 box(x,high-.18,Z,w,.36,d,m,m===plank?2.36:0)
 box(x,high-.095,Z-d/2,w,.086,.055,slim?lamp:mint)
 }
 if(type==='couch'){box(x,high+.19,Z+1.18,w,.41,.42,m);for(let i of [-1,1])box(x+i*1.6,high+.12,Z,.3,.28,d,m)}
 if(type==='pipes'||type==='raft'||type==='surf')for(let k=-1;k<=1;k++)rod(x+k,high-.47,Z-1.6,x+k,high-.47,Z+1.6,.47,m)
 if(type==='vine'||type==='balloons'){for(let i of [-1,1]){rod(x+1.48*i,high,Z,x+1.48*i,high+5,Z,.04,type==='vine'?green:ivory);if(type==='balloons')orb(x+1.48*i,high+5,Z,.62,.92,.62,[pink,lamp,mint][j%3])}}
 if(spring){cyl(x,high,Z,1.28,1.32,.08,type==='mushrooms'?red:mint,20);for(let i=0;i<6;i++)orb(x+.94*cos(i*PI/3),high+.04,Z+.94*sin(i*PI/3),.15,.04,.15,lamp)}
 if(up)box(x,high*.5-.27,Z,w-.56,high+.15,d-.46,steel)
 if(slim)for(let i of [-1,1])box(x+(w/2-.084)*i,high,Z,.066,.046,d,lamp)
 if(j%2===0)token(x,Z,high+.68,index===2&&j===2)
 prevX=x
 })
 }else{
 ground(z+11.5,23,type==='ice'?ice:type==='belt'?iron:floorMat)
 if(layouts[type]){
 let width=type==='slalom'||type==='ice'?4.3:3
 layouts[type].forEach((offset,j)=>{
 let x=offset*sign,Z=z+4.3+4.84*j
 for(let i of [-1,1]){
 let end=x+i*width/2,size=11-end*i
 partition((end+11*i)*.5,Z,size,1,type)
 if(size>7&&width<4&&j!==3)partition(end+i*(size*.56),Z+1.57,1,2.35,type)
 }
 a.route.push([x,Z]);token(x,Z,.65,index===2&&j===2)
 })
 if(type==='belt')for(let j=0;j<20;j++)box(0,.01,z+j+1,19,.022,.09,0xb6b0a5)
 }else if(pickups.includes(type)){
 const locations=type==='rescue'?[[4,7],[-4,15]]:type==='together'?[[-3,7],[4,14]]:[[sign*(3+n%3),5],[-sign*(4+index%3),11.5],[sign*4,17.8]]
 locations.forEach(([x,d],j)=>{gem(a,x,z+d,type,j);a.route.push([x,z+d])
 if(type!=='rescue'&&type!=='together'){let X=-x*.55
 partition(X,z+d,5,1.3,type)}
 })
 if(type==='rescue'){
 box(0,.01,z+10,12.6,.02,20,plank,2.6)
 for(let s of [-1,1])for(let d=0;d<6;d++){
 let X=s*5.95,Z=z+1+d*3.35
 cyl(X,1,Z,.14,.18,2,bark);orb(X,2.1,Z,.14,.15,.14,lamp)
 if(d<5)rod(X,1.72,Z,X,1.72,Z+3.35,.052,ivory)
 }
 for(let i of [-1,1]){box(i*6.4,.51,z+10,1.14,1.1,19,plank,2);wall(i*6.4,z+10,1.14,19,1.1)}
 }
 token(0,z+8);token(0,z+15)
 }else{
 let total=n>=10?5:4
 for(let j=0;j<total;j++){
 let Z=z+3.54+j*(16/(total-1)),x=sin(n*2+j*1.96)*2.8
 if(type==='train'||type==='race'||type==='avalanche'){
 let side=(j%2?1:-1)*sign
 partition(side*7.42,Z,7,1.28,type)
 box(0,.49,Z,8,.98,.79,plank,2);wall(0,Z,8,.79,.98)
 }
 movingHazard(type,Z,j,a)
 if(j%2===0)token(x,Z+1.16,.83)
 a.route.push([x,Z])
 }
 }
 }
 // Short tracks keep rollers clear of walls and required pickups.
 if(a.pads.length){
  for(let j of [1,3]){
   let pad=a.pads[j]
   movingHazard('roller',pad.z+.91,j,a,{pad,x:pad.x,span:pad.w*.5})
  }
 }else if(layouts[type]){
  for(let j of (n<9?[1,3]:[0,1,3])){
   let [x,Z]=a.route[j]
   movingHazard('roller',Z,j,a,{x,span:type==='ice'||type==='slalom'?1.64:1.04})
  }
 }else if(a.items.length){
  if(type!=='together')for(let j of [0,1])movingHazard('roller',z+8.2+j*6.55,j,a,{x:0,span:type==='rescue'?4.9:6.4})
 }else{
  for(let j of [0,1]){
   const X=(j?1:-1)*sign*4.2,Z=z+(n>=10?5.54:6.2)+j*(n>=10?12:10.66)
   box(X,.34,Z,6.6,.68,.48,plank,2);wall(X,Z,6.6,.48,.68)
   for(let i of [-1,0,1])box(X+i*2.7,.35,Z,.23,.72,.51,accent)
  }
 }
 if(!paths[type]){
 for(let s of [-1,1]){let x=s*8.6
 if(!layouts[type]){box(x,.42,z+8.41,2.02,.84,3.54,plank,2);wall(x,z+8.41,2.02,3.54,.84)}
 }
 }
 if(index===1||index===3||index===2&&!paths[type]&&!layouts[type]){
 if(paths[type]){let p=a.pads[2],x=p.x+sign*3.1;box(x,.13,p.z,2.44,.32,2.5,accent);wall(x,p.z,2.44,2.5,.29,0,'platform');a.pads.push({x,z:p.z,w:2.44,d:2.5,h:.29});token(x,p.z,1,true)}
 else if(layouts[type])token(-8*sign,z+2,.65,true)
 else token(sign*8.6,z+8.41,1.48,true)
 }
 for(let s of [-1,1]){
 let c=s*1.89
 box(c,1.98,z+23,.19,3.96,.21,night?steel:accent)
 orb(c,4.05,z+23,.2,.2,.2,lamp)
 for(let j=0;j<4;j++)orb(c,1+j*.68,z+23-.13,.082,.082,.046,j<=index?lamp:iron)
 }
 box(0,4,z+23,3.92,.17,.19,night?mint:accent)
}
let stepPrint=()=>{}
if(winter||n===17){
 const prints=[],foot=mat(winter?0x9bacc3:0x9a7044,{transparent:true,opacity:.58})
 for(let i=0;i<24;i++){
 let g=group(0,-3,0)
 move(g,sphere,foot,0,0,-.018,.083,.012,.066)
 for(let j=-1;j<2;j++)move(g,sphere,foot,j*.065,0,.068-.022*abs(j),.028,.01,.042)
 prints.push(g)}
 let lastX=0,lastZ=0,side=1,index=0
 stepPrint=(p)=>{
 if(!p.ground||p.y>.02||hypot(lastX-p.x,lastZ-p.z)<.47)return
 let g=prints[index++%prints.length];g.position.set(p.x+.12*side*cos(p.angle),.011,p.z-.12*side*sin(p.angle));g.rotation.y=p.angle;lastX=p.x;lastZ=p.z;side*=-1
 }}
let precip=null
if(winter||[3,11,17,14,8].includes(n)){
 let count=winter?900:1350,buf=new Float32Array(count*3)
 for(let i=0;i<buf.length;){buf[i++]=r()*29-14.5;buf[i++]=r()*13;buf[i++]=r()*36-12}
 let g=new T.BufferGeometry(),pos=new T.BufferAttribute(buf,3);g.setAttribute('position',pos)
 precip=new T.Points(g,new T.PointsMaterial({color:winter?0xffffff:tropic&&n!==17?0xffef76:0xb6e5ff,size:winter?.067:.041,transparent:true,opacity:.81,depthWrite:false}))
 root.add(precip);precip.frustumCulled=false
 animations.push((t,z,dt)=>{precip.position.z=z
 let storm=n===17?max(0,min(1,(z-25)/38,(114-z)/15)):1
 precip.material.opacity=.82*storm
 for(let i=1;i<buf.length;i+=3)buf[i]=(buf[i]+13-dt*(winter?1.06:n===14||n===8?.28:12))%13
 pos.needsUpdate=true;precip.position.x=sin(t)*.67})
}
let dusk=new T.Color(0x19183d),skyGlow=new T.Color(0x503b69),color=new T.Color(horizon),t0=new T.Color(top)
function environment(t,z,dt){
 sky.position.z=z;sky.material.uniforms.clock.value=t
 let k=n===18?min(1,z/102):n===17?max(0,min(.87,(z-26)/48,(114-z)/24)):0
 if(n===18||n===17){sky.material.uniforms.top.value.copy(t0).lerp(dusk,k);sky.material.uniforms.low.value.copy(color).lerp(skyGlow,k);scene.fog.color.copy(sky.material.uniforms.low.value);celestial.position.y=15-k*19}
 if(n===12){celestial.position.y=2+z/10;sky.material.uniforms.top.value.copy(t0).lerp(new T.Color(0x70b9ef),z/120)}
 for(let a of animations)a(t,z,dt)
 return mass*(1-.62*k)
}
function update(dt,slow){
 time+=dt*slow
 for(let a of parts)for(let p of a.pads)if(p.motion){
 const m=p.motion
 p.h=m.slab.position.y=m.high+sin(m.phase+time*1.42)*m.amp;p.base=p.h-.35
 }
 for(let {g,j,z,spin,steam,track} of haz){
 let phase=time*(1.15+n*.036+j*.099)+j*1.72+z*.17
 if(track){
  g.position.x=track.x+sin(phase*1.35)*track.span
  g.position.y=(track.pad?.h||0)+.42;g.rotation.z=-g.position.x/.42
  continue
 }
 g.position.x=spin?0:sin(phase)*(steam?4.7:6.16)
 if(spin)g.rotation.y=phase
 else if(steam)g.scale.y=.25+abs(cos(phase))*.92
 else if(!['vacuum','cars'].includes(missions[Math.floor(z/23)]))g.rotation.z=-g.position.x
 }
 for(let a of parts)for(let it of a.items){it.g.position.y=.79+.08*sin(time*3+it.x);it.g.rotation.y=sin(time*2)*.56;it.g.visible=!it.done}
}
return {parts,haz,update,environment,stepPrint}
}
