import {chapters} from './places.js?v=2'
import * as T from './three.js'
import {mergeGeometries} from './three.js'
let seed=62121
const r=()=>((seed=seed*16807%2147483647)/2147483647)
const {PI,sin,cos}=Math
export const checks=[[0,0,10],[0,0,42],[0,0,59],[0,6,84],[0,0,116]]
export const platforms=[[-1,1.3,64,3.8,3.2],[1,2.7,68.3,3.6,3.4],[-1,4.2,72.7,3.7,3.2],[0,6,77.2,4.2,3.6],[0,6,81,2.4,4],[0,6,85.5,5,5]]
export const maze=[
[-6.3,14,9.4,1.2],[6.3,14,9.4,1.2],
[-4.6,18,6.8,1.4],[5.2,18,6,1.4],[-4.8,20.2,1.4,5.6],[2,20.3,1.4,6],
[-8.35,26,5.3,1.4],[.5,26,7.6,1.4],[7,24,1.4,7],[-2.1,28,1.4,5],
[4.2,30,1.4,6.6],[-7.2,32,1.4,6],[8.6,32,4.8,1.4],[.3,34,7,1.4],
[-6.7,38,8.6,1.35],[5.3,38,5.5,1.35]]
export function garden(scene,n=1){
seed=62121+n*357
const swings=[],jets=[];const root=new T.Group();scene.add(root);root.scale.z=-1
const texLoader=new T.TextureLoader(),mats={},pending=new Map(),walls=[],fish=[],hazards=[],anims=[]
function image(key,linear=false){let m=texLoader.load(images[key]);m.wrapS=m.wrapT=T.RepeatWrapping;m.anisotropy=4;if(!linear)m.colorSpace=T.SRGBColorSpace;return m}
if(n===1){let sky=image('sky');sky.mapping=T.EquirectangularReflectionMapping;scene.background=sky;scene.backgroundIntensity=1.15}
function mat(col,opt={}){return new T.MeshStandardMaterial({color:col,...opt})}
function textured(name,col,norm=false,roughness=.85){return mat(col,{map:image(name+'-diff'),normalMap:norm?image(name+'-nor_gl',true):null,roughness})}
const lawn=textured('grass_ground',0x9aca67),pave=textured('cobblestone_floor_08',0xe8cda7,true,.47),plank=textured('brown_planks_03',0xffdba9,true),bark=textured('bark_willow_02',0xae8255),brass=0xc99343,iron=0x275549,stone=0xcabda2,roof=0xaa5033
function canvas(size,paint){let c=document.createElement('canvas');c.width=c.height=size;paint(c.getContext('2d'),size);let t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t}
function leaf(c,x,y,a,L,w,hue,v){
 c.save();c.translate(x,y);c.rotate(a)
 const fill=c.createLinearGradient(-w,0,w,0)
 const green=l=>'hsl('+hue+',46%,'+l+'%)'
 fill.addColorStop(0,green(.58*v));fill.addColorStop(.46,green(1.05*v));fill.addColorStop(.49,green(1.42*v));fill.addColorStop(.51,green(.68*v));fill.addColorStop(1,green(v))
 c.fillStyle=fill;c.beginPath();c.moveTo(0,L*.3);c.bezierCurveTo(-w*1.6,L*.21,-w,-L*.68,0,-L);c.bezierCurveTo(w,-L*.7,w*1.45,L*.24,0,L*.3);c.fill();c.restore()
}
function leaves(c,s,alpha=false){
 if(!alpha){c.fillStyle='#13240f';c.fillRect(0,0,s,s)}
 for(let i=0;i<(alpha?185:1350);i++){
 let x=r()*s,y=r()*s,L=r()*11+6,V=12+r()*16
 if(alpha&&Math.hypot(x-s/2,y-s/2)>s*.43)continue
 let a=r()*PI*2
 for(let j=0;j<7;j++){
 let t=a+j*.97,b=L*r()*1.7
 leaf(c,x+sin(t)*b,y-cos(t)*b,t,L,.42*L,74+41*r(),V+r()*15)
 }
 }}
function flowerSpray(c,s,color){
 for(let j=0;j<23;j++){
 let x=25+r()*(s-50),y=40+r()*113
 c.strokeStyle='#395523';c.lineWidth=2;c.beginPath();c.moveTo(128,260);c.lineTo(x,y);c.stroke()
 for(let n=0;n<6;n++)leaf(c,x+(128-x)*n/6,y+(260-y)*n/6,(n%2?1:-1)*1.12,23+r()*17,9,83+30*r(),20+18*r())
 if(j%2)continue
 let k=.54+r()*.62
 c.save();c.translate(x,y);c.scale(k,k*(.36+r()*.72));c.rotate(r())
 for(let n=0;n<12;n++){
 let f=c.createLinearGradient(0,-4,0,-25);f.addColorStop(0,'#974d21');f.addColorStop(.55,color);f.addColorStop(1,'#ffefe0')
 c.fillStyle=f;c.beginPath();c.ellipse(0,-13,4.7,12,0,0,7);c.fill();c.rotate(PI/6)
 }
 c.fillStyle='#ffa42b';c.beginPath();c.arc(0,0,6,0,7);c.fill();c.restore()
 }
}
const petals=['#ff517d','#f82451','#ffb411','#fffbed','#b776fa'].map(color=>mat(0xffffff,{map:canvas(256,(c,s)=>flowerSpray(c,s,color)),side:T.DoubleSide,alphaTest:.47}))
const hedgeMat=mat(0xdee6bd,{map:canvas(512,leaves)}),branch=mat(0xdfea91,{map:canvas(256,(c,s)=>leaves(c,s,true)),side:T.DoubleSide,alphaTest:.47})
const terra=mat(0xcc7754,{map:image('brown_planks_03-diff'),roughness:.72})
const tint=mat(0xb7e6db,{transparent:true,opacity:.18,depthWrite:false,side:T.DoubleSide}),water=mat(0x489c93,{roughness:.18,metalness:.1})
const unitBox=new T.BoxGeometry(),sphere=new T.SphereGeometry(1,9,7),unitLeaf=new T.PlaneGeometry(),tuft=new T.IcosahedronGeometry(1,0)
const vec=(x,y,z)=>new T.Vector3(x,y,z)
function material(c){return c.isMaterial?c:(mats[c]??=mat(c))}
function obj(g,m,x,y,z,parent=root){let a=new T.Mesh(g,material(m));a.position.set(x,y,z);parent.add(a);a.castShadow=!a.material.transparent;a.receiveShadow=true;return a}
function put(g,m,x,y,z,w=1,h=1,d=1,rx=0,ry=0,rz=0){
 let a=new T.Mesh(g,material(m));a.position.set(x,y,z);a.scale.set(w,h,d);a.rotation.set(rx,ry,rz)
 let key=Math.floor(z/16)+':'+a.material.id+':'+g.id
 if(!pending.has(key))pending.set(key,[])
 pending.get(key).push(a);return a
}
function tiled(w,h,d,t){
 let g=new T.BoxGeometry(w,h,d),a=g.attributes.uv
 for(let i=0;i<a.count;i++){a.setXY(i,a.getX(i)*(i<8?d:w)/t,a.getY(i)*(i>=8&&i<16?d:h)/t)}
 return g
}
function box(x,y,z,w,h,d,m,tiling=0){
 if(tiling){let g=tiled(w,h,d,tiling);return put(g,m,x,y,z)}
 return put(unitBox,m,x,y,z,w,h,d)
}
const orb=(x,y,z,w,h,d,m)=>put(sphere,m,x,y,z,w,h,d)
const cyl=(x,y,z,top,bot,h,m,n=12)=>put(new T.CylinderGeometry(top,bot,h,n),m,x,y,z)
function rod(x,y,z,a,b,c,radius,m,rt=radius){
 let v=vec(a-x,b-y,c-z),o=cyl((x+a)/2,(y+b)/2,(z+c)/2,rt,radius,v.length(),m,8);o.quaternion.setFromUnitVectors(vec(0,1,0),v.normalize());return o
}
function wall(x,z,w,d,h=4,base=0,kind='wall'){let o={x,z,w,d,h,base,kind};walls.push(o);return o}
function hedge(x,z,w,d,h=3.45){
 wall(x,z,w,d,h);box(x,h/2,z,w,h,d,hedgeMat,1.67)
 for(let i=0;i<8*(w+d);i++){
 let a=x+(r()-.5)*w,b=z+(r()-.5)*d
 put(tuft,r()<.5?0x53732b:0x68852c,a,h-.08,b,.17+r()*.21,.12+r()*.22,.24)
 if(i%3===0){let s=r()>.5?1:-1;put(unitLeaf,branch,w>d?a:x+s*w/2,r()*h,w>d?z+s*d/2:b,.7,.74,1,r(),r()*3,r()*3)}
 }}
function flowers(x,y,z,k=1){
 const m=petals[Math.floor(r()*5)]
 for(let j=0;j<3;j++)put(unitLeaf,m,x,y+k*.376,z,k*.95,k*.8,1,(r()-.5)*.49,j*1.04+r()*.34,0)
}
function pot(x,y,z,k=1){if(y===0&&Math.abs(x)<9)wall(x,z,k*.68,k*.68,k*.7);cyl(x,y+.34*k,z,.42*k,.277*k,.68*k,terra,24);cyl(x,y+.638*k,z,.456*k,.456*k,.13*k,0xd97548);cyl(x,y+.71*k,z,.379*k,.375*k,.02,0x382a1b);flowers(x,y+.71*k,z,k)}
function tree(x,z,k=1,base=0){
 if(Math.abs(x)<11)wall(x,z,k*.72,k*.72,8,0,'tree')
 let H=(4+r()*2)*k
 cyl(x,base+H/2,z,.2*k,.49*k,H,bark)
 for(let i=0;i<6;i++){
 let angle=i*1.05,tx=x+cos(angle)*2*k,ty=base+H+k*r()*2,tz=z+sin(angle)*2*k
 rod(x,base+H*.5,z,tx,ty,tz,.21*k,bark,.05*k)
 put(tuft,i%2?0x658032:0x3e6b2b,tx,ty,tz,1.9*k,1.55*k,2*k,r(),r(),r())
 for(let j=0;j<7;j++){let a=j*.9;put(unitLeaf,branch,tx+cos(a)*1.6*k,ty+(r()-.5)*2.5*k,tz+sin(a)*1.6*k,3.15*k,3.15*k,1,r()*3,r()*PI,r())}
 }}
function arch(z,y=0,w=1.68){
 for(let f of [-1,1]){cyl(f*w,y+1.23,z,.09,.13,2.46,iron);pot(f*(w+.15),y,z,1.23)}
 put(new T.TorusGeometry(w,.09,7,28,PI),iron,0,y+2.42,z)
 for(let i=0;i<19;i++){let a=i*PI/18;flowers(w*cos(a),y+2.37+w*sin(a),z,.82)}
}
function fountain(x,z){wall(x,z,2.25,2.25,1.05);for(let [y,top,bt,h,m] of [[.14,1.39,1.44,.28,stone],[.31,1.34,1.34,.08,water],[.72,.23,.47,.94,stone],[1.22,.81,.24,.31,stone],[1.51,.12,.17,.42,stone],[1.76,.46,.21,.16,stone]])cyl(x,y,z,top,bt,h,m,24)
 orb(x,2,z,.15,.23,.15,brass)
 for(let i=0;i<16;i++){let a=PI*i/8;rod(x+.72*cos(a),1.37,z+.72*sin(a),x+.94*cos(a),.33,z+.94*sin(a),.025,0x94d8db)}
}
const gold=new T.MeshBasicMaterial({color:0xffde55})
let door,gate,crate,block,weather,chapter
if(n===1){
box(0,-.17,52,115,.3,195,lawn,6)
for(let [x,z,w,d] of [[0,5,4.7,20],[0,28.5,22,29],[0,52.4,12,19],[0,73,3.5,22],[0,102,7,32]])box(x,-.06,z,w,.12,d,pave,4.8)
for(let i of [-1,1]){
 hedge(i*11.5,55,1,124,3.65)
 for(let z=-5;z<126;z+=6)tree(i*(14+r()*7),z,.9+r()*1.7)
 for(let z of [1,9,46,55,67,81,92,102,113])tree(i*(7.95+r()*2),z,1.1+r()*.53)
 for(let j=0;j<105;j++){
 let z=r()*117,x=i*(z<14?2.45+r()*3:z<42?10.64:z<60?5.7:z<87?3+r()*2:3.85+r()*2)
 flowers(x,0,z,.55+r()*.89)}
}
hedge(0,-5,22,1);pot(-2.44,0,1.9,1.45);pot(2.4,0,5,1.1)
for(let x of [-4.6,4.6]){wall(x,6,2.5,1.25,1.12);box(x,1,6,2.6,.15,1.32,plank,2)
for(let i of [-1,1])for(let j of [-1,1])box(x+i, .49,6+j*.48,.13,.98,.13,iron);pot(x-.88,1.08,6,.68)}
for(let i=0;i<3200;i++){let z=r()*117,x=(r()-.5)*22;if(z>14&&z<60||Math.abs(x)<(z>85?3.5:2.38))continue
put(tuft,i%2?0x759a32:0x9fb943,x,0,z,.032,.09+r()*.24,.04,r()-.5,r(),r()-.5)}
for(let x of [-1.4,0,1.4]){box(x,.26,6,1.39,.52,.65,plank,1.6);wall(x,6,1.39,.65,.52)}
arch(10);maze.forEach(o=>hedge(...o));fountain(6.7,15.95);fountain(-7.45,22.26)
for(let [x,z,w,d] of maze){
 for(let s of [-1,1])for(let n=0;n<5;n++){
 let t=(r()-.5)*.95;flowers(x+(w>d?w*t:s*d*.0+s*w*.56),0,z+(w>d?s*d*.57:d*t),.55+r()*.52)
 }}
for(let z of [20,28.5,35.8])for(let x of [-10.45,10.45])pot(x,0,z,.89)
box(0,.68,14,3.3,1.36,.63,plank,2);wall(0,14,3.3,.63,1.36)
for(let z of [14.2,22,30,38.2])for(let i=0;i<15;i++)flowers((r()-.5)*20,0,z-.95,.53)
arch(42)
for(let i of [-1,1]){
 hedge(i*8.6,52,5,18,3.9)
 for(let z of [44,60]){box(i*3.86,2,z,4.6,4,.2,tint);wall(i*3.86,z,4.6,.2);for(let x of [1.6,3.05,4.5,6])box(i*x,2,z,.13,4,.21,iron)}
 box(i*6,2,52,.12,4,16,tint)
 box(i*3,5.49,52,6.71,.095,16,tint).rotation.z=-i*.464
 for(let z=44;z<=60;z+=2){
 box(i*6,2,z,.16,4,.18,iron);rod(i*6,4,z,0,7,z,.105,iron);pot(i*5,1.12,z,1.4)
 rod(i*5,4.48,z,i*5,3.02,z,.022,iron);pot(i*5,2.49,z,.75)}
 for(let y of [0,2,4])box(i*6,y,52,.2,.13,16,iron)
 box(i*5,1,52,1.45,.23,15,plank,2);wall(i*5,52,1.45,15,1.17)
 for(let z=45;z<60;z+=3)box(i*5,.5,z,1,.95,.15,plank,1)
}
box(0,7,52,.18,.18,16,iron)
door=new T.Group();root.add(door);door.position.z=60
for(let i=-5;i<=5;i++)obj(new T.BoxGeometry(.061,4,.09),iron,i*.292,2,0,door)
for(let y of [.23,2,3.78])obj(new T.BoxGeometry(3.2,.15,.15),brass,0,y,0,door)
gate=wall(0,60,3.3,.19,4,0,'gate')
crate=new T.Group();root.add(crate);crate.position.set(0,0,50)
obj(tiled(1.59,1.29,1.54,1.9),plank,0,.645,0,crate)
for(let i of [-1,1])for(let j of [-1,1]){
 obj(new T.BoxGeometry(.15,1.34,.15),brass,i*.75,.67,j*.73,crate)
 obj(new T.BoxGeometry(.13,.12,1.62),iron,i*.75,.67+j*.56,0,crate)}
for(let i=0;i<18;i++)obj(sphere,0xc33618,r()*1.23-.63,1.26+r()*.094,r()*1.23-.63,crate).scale.setScalar(.155)
block=wall(0,50,1.6,1.6,1.35,0,'crate')
box(0,.066,55,2.32,.132,2.35,brass);box(0,.15,55,2.1,.04,2.1,0x0ae7d1);box(0,.18,55,1.9,.04,1.9,iron)
rod(1,.03,55,2,.03,55,.06,iron);rod(2,.03,55,2,.03,60,.06,iron)
for(let [x,y,z,w,d] of platforms){
 wall(x,z,w,d,y,y-.27,'platform')
 if(z===81){
 for(let j=0;j<12;j++)box(0,y-.097,79.18+j*.33,w,.19,.305,plank,1.8)
 for(let i of [-1,1]){rod(i*1.13,6.7,79,i*1.13,6.7,83,.041,0xc29760)
 for(let n=0;n<=4;n++)cyl(i*1.13,6.32,79+n,.06,.065,.75,plank)}
 }else{
 box(x,y-.15,z,w,.3,d,plank,2.3)
 for(let i of [-1,1])for(let j of [-1,1]){box(x+i*(w/2-.2),y/2,z+j*(d/2-.22),.19,y,.19,plank,2);rod(x+i*(w/2-.2),y-1.6,z+j*(d/2-.22),x,y-.25,z,.098,plank)}
 }
}
for(let s of [-1,1]){
 wall(s*2,86,.18,4,9.3,6,'cabin');wall(s*1.53,84,1.03,.22,9.3,6,'cabin')
 tree(s*9.6,75,1.54);tree(s*9.4,85,1.51)
 box(s*2,7.6,86,.18,3.2,4,plank,2)
 box(s*1.53,7.6,84,1.03,3.2,.2,plank,2)
 box(s*1.36,9.9,86,3.31,.2,5,roof,1.6).rotation.z=-s*.51
 pot(s*1.65,6,83.5,.9)
 for(let j=0;j<12;j++)orb(s*(.19+j*.2),10.42-j*.108,83.4,.069,.083,.069,0xffeaaa)}
for(let [x,z,span] of [[0,3.2,2.4],[.5,18,1.05],[-4.5,26,.58],[-4.86,33,.93],[0,46,3.6],[0,57.4,3.5]]){
 let ball=obj(new T.SphereGeometry(.48,24,16),z<25?0xef5537:0x038c99,x,.48,z)
 for(let a of [-.25,0,.25])obj(new T.TorusGeometry(Math.sqrt(.48*.48-a*a),.029,5,28),0xffedb5,0,a,0,ball)
 ball.userData.track={x,span};hazards.push(ball)
}
for(let z of [91,98,105,111]){
 let i=z%2?1:-1;hedge(i*6.4,z,9,1.35,3.4);hedge(-i*7.0,z,8,1.35,3.4)
 box(0,.245,z,5.9,.49,.77,plank,2);wall(0,z,5.9,.77,.49)
 let ball=obj(new T.SphereGeometry(.55,24,16),z%2?0xe04b28:0x038c99,0,.55,z+2)
 for(let a of [-.35,0,.35]){let band=obj(new T.TorusGeometry(Math.sqrt(.55*.55-a*a),.022,5,28),0xffedb5,0,a,0,ball)}
 hazards.push(ball)
}
for(let z of [95.5,103,109])for(let i of [-1,1]){cyl(i*3.3,.23,z,.065,.09,.5,iron);for(let j=0;j<18;j++){let a=r();jets.push({i,z,a})}}
for(let z of [95.5,103,109]){
 box(0,3.8,z,6.8,.18,.23,plank,2);for(let i of [-1,1])box(i*3.3,1.9,z,.19,3.8,.2,plank,2)
 let swing=new T.Group();root.add(swing);swing.position.set(0,3.7,z)
 for(let i of [-1,1])obj(new T.CylinderGeometry(.026,.026,3,7),0xeed399,0,-1.5,i*.48,swing)
 obj(tiled(.72,.15,1.27,1.6),plank,0,-3,0,swing)
 swings.push(swing)
}
let sprayGeo=new T.BufferGeometry(),stream=new T.Float32BufferAttribute(new Float32Array(jets.length*3),3)
sprayGeo.setAttribute('position',stream)
const spray=new T.Points(sprayGeo,new T.PointsMaterial({color:0xbceeff,transparent:true,opacity:.8,size:.054}))
spray.frustumCulled=false;root.add(spray)
weather=function(t){
 jets.forEach(({i,z,a},j)=>{a=(a+t*1.14)%1;stream.setXYZ(j,i*(3.28-a*(2.5+.7*sin(z+t))),.48+sin(a*PI)*1.15-a*.4,z+.4*sin(t*4+a))});stream.needsUpdate=true
 for(let g of swings)g.rotation.z=sin(t*1.86+g.position.z)*.89
}
function villa(x,z){
 box(x,4.9,z,22,10,9,0xedc991);box(x,1.26,z-4.58,2.8,3.8,.22,iron);box(x,.73,z-4.75,1.61,1.52,.23,0x241709)
 for(let i of [-1,1])box(x,11.3,z+2.5*i,23,.39,6.35,roof).rotation.x=i*.52
 for(let a=-9;a<10;a+=3)for(let y of [2.4,6.66]){if(!a&&y<3)continue
 let X=x+a;box(X,y,z-4.58,1.48,2.45,.2,0xffeecb);box(X,y,z-4.71,1.21,2.14,.08,0x405962)
 for(let j of [-1,1])box(X+j*1.1,y,z-4.64,.69,2.48,.18,iron)
 box(X,y,z-4.8,.055,2.19,.06,stone);box(X,y,z-4.78,1.26,.07,.07,stone)
 box(X,y-1.29,z-4.87,1.85,.13,.62,stone);flowers(X,y-1.22,z-4.9)}
}
villa(0,121.6);villa(23,39);villa(-28,71);wall(0,117.1,22,1,12)
for(let p of [[0,3],[0,6,1.19],[0,8],[0,14,2],[0,17],[-2,21],[-2,24],[-6,28],[1,31],[8,29],[5.8,34],[1,37],[0,46],[2,55],[-1,64,2],[1,68,3.4],[-1,73,4.9],[0,77,6.7],[0,80,6.7],[0,82,6.7],[0,91,1.32],[0,98,1.32],[0,105,1.32],[0,111,1.32],[-4.6,6,1.79,true],[9,26,.7,true],[4.9,51,2,true]])token(...p)
}else{
 door=new T.Group();crate=new T.Group();gate={};block={};weather=()=>{}
 chapter=chapters(n,{scene,root,wall,box,put,obj,orb,cyl,rod,plank,iron,lawn,pave,bark,water,mat,tree,flowers,token,sphere,unitBox,r,canvas,textured})
}

function token(x,z,y=.68,rare=false){
 let g=new T.Group();root.add(g);g.position.set(x,y,z);let m=rare?gold:mat(0xffbf3d,{emissive:0xc2730b})
 obj(sphere,m,0,0,0,g).scale.set(.255,.132,.093);obj(new T.ConeGeometry(.15,.21,4),m,.264,0,0,g).rotation.z=PI/2
 for(let i of [-1,1])obj(sphere,0x241e0f,-.132,.025,i*.071,g).scale.setScalar(.024)
 if(rare){g.scale.setScalar(1.42);obj(new T.TorusGeometry(.414,.019,7,28),gold,0,0,0,g)}
 fish.push({g,x,z,y,rare})}
function glowMap(){return canvas(128,c=>{let grad=c.createRadialGradient(64,64,2,64,64,64);grad.addColorStop(0,'#fffa8a');grad.addColorStop(.38,'rgba(255,157,12,.5)');grad.addColorStop(1,'rgba(255,94,0,0)');c.fillStyle=grad;c.fillRect(0,0,128,128)})}
const glow=glowMap(),marker=new T.Group(),paw=new T.Group();root.add(marker);marker.add(paw)
const light=new T.PointLight(0xffaa20,4,3.7);light.position.y=1;marker.add(light)
const shine=new T.Sprite(new T.SpriteMaterial({map:glow,transparent:true,blending:T.AdditiveBlending,depthWrite:false}));shine.scale.set(2.45,2.45,1);paw.add(shine)
obj(sphere,gold,0,-.128,0,paw).scale.set(.299,.219,.098)
for(let i of [-1,1]){obj(sphere,gold,.113*i,.225,0,paw).scale.set(.096,.158,.081);obj(sphere,gold,.321*i,.103,0,paw).scale.set(.088,.122,.079)}
for(let rad of [.8,.89])obj(new T.TorusGeometry(rad,.024,8,54),gold,0,.052,0,marker).rotation.x=PI/2
let sparks=new T.BufferGeometry(),dots=[]
for(let j=0;j<110;j++){let ang=r()*PI*2;dots.push(.83*sin(ang),r()**3*1.7,.83*cos(ang))}
sparks.setAttribute('position',new T.Float32BufferAttribute(dots,3));marker.add(new T.Points(sparks,new T.PointsMaterial({color:0xffed7e,size:.042})))
let motes=new Float32Array(5000*3);for(let i=0;i<motes.length;){motes[i++]=r()*26-13;motes[i++]=r()**2*11;motes[i++]=r()*124}
let dustGeo=new T.BufferGeometry();dustGeo.setAttribute('position',new T.BufferAttribute(motes,3));let dust=new T.Points(dustGeo,new T.PointsMaterial({color:0xffe8a4,size:.019,transparent:true,opacity:.69,depthWrite:false}));root.add(dust)
// Batch repeated meshes and merge the static structures by zone and material
const batches={}
for(let [key,arr] of pending){
 let {geometry,material}=arr[0]
 if(arr.length>=5){
 let inst=new T.InstancedMesh(geometry,material,arr.length);arr.forEach((v,i)=>{v.updateMatrix();inst.setMatrixAt(i,v.matrix)});inst.userData.zone=Math.floor(arr[0].position.z/16);inst.castShadow=!material.transparent&&geometry!==tuft&&material!==branch&&!petals.includes(material);inst.receiveShadow=true;root.add(inst)
 }else{
 let k=key.split(':').slice(0,2).join(':');let group=batches[k]??={material,geo:[]}
 for(let a of arr){a.updateMatrix();group.geo.push(a.geometry.clone().applyMatrix4(a.matrix))}
 }}
for(let [name,b] of Object.entries(batches)){let o=obj(mergeGeometries(b.geo),b.material,0,0,0);if(![lawn,pave,hedgeMat].includes(b.material))o.userData.zone=parseInt(name)}
pending.clear()
return {root,chapter,swings,weather,walls,gate,block,crate,door,marker,paw,fish,hazards,dust,glow}
}
