import {V,group,PI,textures,shadow} from './mesh.js?v=sto1';
import {skater} from './rider.js?v=sto1';
import {buildCity} from './city.js?v=room2';
import {nyc,sthlm,hasRoof,END,FINISH,ease,clamp,center,slope,height,turn,ground,traffic,vehicle,rampY,rng} from './course.js?v=room2';
const T=window.THREE;
function celebration(scene){
 const geo=new T.PlaneGeometry(.069,.129),rand=rng(317);
 const pieces=new T.InstancedMesh(geo,new T.MeshBasicMaterial({side:T.DoubleSide}),256),piece=new T.Object3D();
 const jets=Array.from({length:pieces.count},(_,i)=>{
   pieces.setColorAt(i,new T.Color([0xff6821,0x24d8cc,0xffdb51,0xfffaf0,0xff3976][i%5]));
   return [i%2?1:-1,rand()*.63,4+rand()*9,5+rand()*5,rand()*8];
 });
 pieces.frustumCulled=false;pieces.visible=false;scene.add(pieces);
 return p=>{
   pieces.visible=p.crossed&&p.afterLine<3.86;
   if(!pieces.visible)return;
   jets.forEach(([sign,delay,speed,vy,d],i)=>{
     const t=Math.max(0,p.afterLine-delay);
     piece.position.set(sign*(10-speed*(1-Math.exp(-t*1.6)))+Math.sin(d+t*4)*t*.52,
       height(END)+.55+(vy*t)/(1+.42*t)-2.51*t*t,-FINISH-d*.68-(2.3+d*.57)*t);
     piece.rotation.set(t*9,d+t*5,t*6);piece.scale.setScalar(t>0&&piece.position.y>height(END)?.9:0);
     piece.updateMatrix();pieces.setMatrixAt(i,piece.matrix);
   });
   pieces.instanceMatrix.needsUpdate=true;
 }
}
function particles(scene){
 const R=rng(6173),items=144,xyz=new Float32Array(items*3),color=new Float32Array(items*3);
 const data=new T.BufferGeometry(),pts=new T.BufferAttribute(xyz,3);
 data.setAttribute('position',pts);data.setAttribute('color',new T.BufferAttribute(color,3));
 const material=new T.PointsMaterial({size:.056,vertexColors:true,transparent:true,opacity:.93,depthWrite:false});
 const sparks=new T.Points(data,material);sparks.frustumCulled=false;scene.add(sparks);
 const list=Array.from({length:items},()=>({age:0,x:0,y:0,s:0,u:0,v:0,w:0}));let index=0,stamp=0;
 return p=>{
   let dt=clamp(p.clock-stamp,0,.09);if(stamp>p.clock)list.forEach(a=>a.age=0);stamp=p.clock;
   if(p.rail||p.wall||p.landing>.23){
    for(let n=0;n<Math.ceil(dt*230);n++){
      index=(index+1)%items;const a=list[index];a.age=.12+R()*.25;
      a.x=center(p.s)+p.x+(R()-.5)*.11;a.y=p.y+.086;a.s=p.s-.196;a.u=R()*3-1.5;a.v=R()*2.9;a.w=R()*5;
      color.set(p.rail||p.wall?[1,.38+R()*.59,.086]:[.5,.39,.28],3*index)
    }
   }
   for(let j=0;j<items;j++){
     const a=list[j];a.age-=dt;
     if(a.age>0){a.x+=a.u*dt;a.y+=a.v*dt;a.v-=dt*11;a.s-=a.w*dt;pts.setXYZ(j,a.x,a.y,-a.s)}
     else pts.setXYZ(j,0,-500,0)
   }
   pts.needsUpdate=data.attributes.color.needsUpdate=true;
 };
}
export async function build(canvas,progress){
 const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance',alpha:false});
 const mobile=matchMedia('(pointer:coarse)').matches;
 const camera=new T.PerspectiveCamera(54,1,.056,530),scene=new T.Scene();
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
 scene.background=new T.Color(0x67b0e8);scene.fog=new T.FogExp2(sthlm?0xd4e5ef:nyc?0xf9dfc1:0xffebce,sthlm?.0055:nyc?.00597:.00688);
 const sun=new T.DirectionalLight(sthlm?0xffead1:0xffe6c6,sthlm?2.84:3.04);
 sun.castShadow=true;sun.shadow.mapSize.setScalar(mobile?1024:2048);
 Object.assign(sun.shadow.camera,{left:-25,right:25,top:25,bottom:-25,near:1,far:123});
 sun.shadow.normalBias=.021;sun.shadow.bias=-.00023;
 scene.add(sun,sun.target,new T.HemisphereLight(0xc0dbff,0xffd5b9,sthlm?1.81:nyc?1.77:1.44));
 progress(7);const t=await textures(renderer,nyc,sthlm);progress(31);
 const city=await buildCity(scene,t,f=>progress(31+f*49));
 const anchor=group(scene),people=[skater(anchor,t),skater(anchor,t,true)];
 const shade=shadow(scene,t,.82,1.42,.97);
 const sparks=particles(scene),celebrate=celebration(scene);
 // Local patches of leaves travel through the low chase view, stirred by passing wheels.
 const rand=rng(610),leaves=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshLambertMaterial({color:0xffffff}),132);
 const tmp=new T.Object3D();
 const scatter=Array.from({length:leaves.count},(_,i)=>{
   const x=(rand()-.5)*15.2;leaves.setColorAt(i,new T.Color((sthlm?[0xf8a0bd,0xf4c6bf,0xc1ba6d,0xc1d46b]:[0xcb812d,0xbc973d,0xa07d32,0xc3894b])[i%4]));
   return [x,rand()*65,.031+rand()*.044,rand()*PI]
 });
 leaves.frustumCulled=false;leaves.receiveShadow=true;scene.add(leaves);
 let scale=mobile?1.31:1.55,slow=0,frames=0;
 function resize(){
   const w=Math.max(1,canvas.clientWidth),h=Math.max(1,canvas.clientHeight);
   renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,scale,Math.sqrt((mobile?1200000:2350000)/(w*h))));
   renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()
 }
 resize();window.addEventListener('resize',resize);
 let yaw=0,swing=0,pitch=0,bank=0,focusY=0,last=-1,curve=0;
 const vec=V(),target=V(),sunset=sthlm?V(-23,37,-33):nyc?V(-12,39,-42):V(-35,38,-24);
 function draw(p,kit,mode,seconds=0){
   const s=p.s,x=center(s)+p.x,y=p.y,base=ground(s,p.x),a=p.air;
   const side=Math.sign(p.x),f=a?clamp(a.t/a.span):0,mid=Math.sin(f*PI);
   const portrait=camera.aspect<.87,wide=mode===2;
   const fresh=last>p.clock||last<0||p.clock-last>.18||seconds===0;
   last=p.clock;
   const lag=rate=>fresh?1:1-Math.exp(-seconds*rate);
   const dx=(center(s+2)-center(s-2))/4;
   const drift=p.vx,desired=-Math.atan(dx+drift/p.v);
   yaw+=(desired-yaw)*lag(13);
   const g=p.ramp,surface=g?(rampY(g,s+.15)-rampY(g,s-.15))/.3:0;
   const grad=Math.atan((slope(s)+surface)/Math.hypot(1,dx+drift/p.v));
   pitch+=((a?-.09*mid:grad)-pitch)*lag(a?6:29);
   anchor.position.set(x+(p.wall?.487*side:0),y,-s);anchor.rotation.set(pitch,yaw,0,'YXZ');
   people[0].root.visible=!kit;people[1].root.visible=!!kit;people[kit].update(p);
   shade.position.set(x,(g?height(s)+rampY(g,s):base)+.029,-s);shade.rotation.set(grad-PI/2,yaw,0,'YXZ');
   shade.material.opacity=.87/(1+Math.max(0,y-base)*1.32);
   sparks(p);celebrate(p);
   for(let j=0;j<scatter.length;j++){
    const [lane,start,size,rot]=scatter[j];
    const along=start+Math.ceil((s-7-start)/65)*65,local=s-along;
    const wind=clamp(1-Math.abs(lane-p.x)/2.3)*clamp((local+1.3)/4);
    tmp.position.set(center(along)+lane+wind*Math.sin(rot)*.41,ground(along,lane)+.035+wind*.96,-along);
    tmp.rotation.set(slope(along)+wind*4,rot,wind*6);
    tmp.scale.set(size*.63,.012,size*1.38);tmp.updateMatrix();leaves.setMatrixAt(j,tmp.matrix);
   }
   leaves.instanceMatrix.needsUpdate=true;
   sun.target.position.set(x,base,-s-9.2);sun.position.copy(sun.target.position).add(sunset);
   const trickCam=mode===0;
   const spin=a?.from?.roof?-side*.81*mid**2:a?.big?(p.region%2?.94:-.69)*mid**2:-.67*mid**2;
   const orbit=trickCam?(a?[5,6,10,11,12,15].includes(a.trick)?(side===1?-1:1)*.84*mid**2:spin:p.wall?-side*.94:p.rail?-.35:0):0;
   const forward=-Math.atan((center(s+8)-center(s-2))/10+drift*.019);
   curve+=(forward-curve)*lag(5.8);
   swing+=(-.132+orbit-swing)*lag(9.4);
   const angle=curve+swing;
   const dist=(wide?5.42:3.72)+(portrait?.75:0)+(a?.big?mid*1.77:mid*.85)+(p.rail?.23:0);
   const cz=Math.cos(angle)*dist;
   const bound=10.12;
   let camX=clamp(x+Math.sin(angle)*dist,center(s-cz)-bound,center(s-cz)+bound);
   if(hasRoof(p.region)){
     const dir=p.region===3?-1:1,local=s-cz-p.region*120;
     // Keep the lens on the road side of the rider and clear of the garage wall.
     if(local>12&&local<72){
       const fade=clamp(Math.min((local-12)/9,(72-local)/8));
       const room=6.22+2.55*clamp((dir*p.x-7.25)/1.32);
       const margin=bound+(room-bound)*fade;
       camX=center(s-cz)+dir*Math.min(margin,dir*(camX-center(s-cz)));
     }
   }
   const steep=clamp((height(s-3)-height(s+7))/10,0,.24);
   const fly=Math.max(0,y-base);
   const offset=(wide?2.16:1.58)+steep*2.83+(portrait?.27:0);
   const focus=base+fly*(a?.big?.756:.87);
   focusY+=(focus-focusY)*lag(22);
   let cy=Math.max(height(s-cz)+.94,focusY+offset);
   // Lift the camera past roofs after an overtake or a recovery.
   for(const o of traffic){
    if(o.s<s-12||o.s>s+42)continue;
    const pos=vehicle(o,p),along=s-pos.s;
    if(along<.34||along>cz+4)continue;
    const h=o.along?5.3:o.type==='bench'?.5:o.cross?1.33:2.5,w=o.along?1.32:o.type==='bench'?1.68:o.cross?(o.type==='tram'||o.type==='bus'?5.57:2.54):1.17;
    const ax=x+(camX-x)*clamp(along/Math.max(.5,cz));
    const dx=Math.abs(ax-center(pos.s)-pos.x);
    if(dx<w+.56)cy=Math.max(cy,height(pos.s)+(o.h+.84)*clamp((w+.56-dx)/.56)*clamp((cz+h+1.3-along)/1.3));
   }
   const land=Math.sin(p.landing/.31*PI);
   camera.position.set(camX,cy-.103*land+Math.sin(p.ride*1.12)*.009,-s+cz);
   const lift=wide?1.62:1.17;
   target.set(x+(center(s+5)-center(s))*.045,focusY+lift+steep*.97-(a?.big?mid*.37:0),-s-.13);
   // Preserve the actual landing, then dolly past the skater to frame the salute and the finish behind them.
   const arrival=ease((s-FINISH+12)/12),arc=ease((p.roll-.05)/2.82);
   if(arrival>0){
     const side=p.exitSide||(p.x>0?-1:1);
     const angle=side*(.29+2.18*arc);
     const radius=5.56-2.23*arc;
     const blend=arrival*(a?.35:1)*(.35+.65*ease((p.afterLine+.01)/.62));
     camera.position.lerp(vec.set(x+Math.sin(angle)*radius,focusY+2.15-.95*arc,-s+Math.cos(angle)*radius),blend);
     target.lerp(vec.set(x,focusY+1.08,-s),blend);
   }
   camera.lookAt(target);
   bank+=((p.lean*.042+orbit*.031)-bank)*lag(7);
   camera.rotateZ(bank);
   camera.fov=(portrait?62:51.5)+clamp((p.v-10)/11)*5+3.1*mid-arc*6;
   camera.updateProjectionMatrix();
   city(p,camera);renderer.render(scene,camera);
   if(seconds>0){
     slow+=seconds;frames++;
     if(frames===45){
       if(slow>1.31&&scale>.72){scale=Math.max(.72,Math.min(scale,renderer.getPixelRatio())*.82);resize()}
       else if(slow<.8&&scale<1.28){scale=Math.min(1.3,scale+.12);resize()}
       frames=slow=0;
     }
   }
 }

 const opponents=[];
 function showRiders(peers,run,dt){
   for(const o of opponents)o.root.visible=false;
   let used=0;
   const visible=[];
   for(const peer of peers){
     if(!peer.to)continue;
     const a=1-Math.exp(-dt*21),p=peer.now;
     for(const k of ['x','y','s','lean','vx'])p[k]+=(peer.to[k]-p[k])*a;
     if(p.s<run.s-2||p.s>run.s+95||Math.hypot(run.s-p.s,run.x-p.x)<1.02)continue;
     visible.push(peer);
   }
   visible.sort((a,b)=>Math.abs(a.now.s-run.s)-Math.abs(b.now.s-run.s));
   for(const peer of visible){
     const p=peer.now;
     // Keep the closest riders fully animated. The score sheet includes everyone.
     if(used===3)break;
     if(!opponents[used]){
       const root=group(scene),model=skater(root,t,!!(used%2));
       const tag=new T.Mesh(new T.OctahedronGeometry(.145),new T.MeshBasicMaterial());
       tag.position.y=2.14;root.add(tag);
       root.traverse(o=>{o.castShadow=false});
       opponents.push({root,model,tag});
     }
     const {root,model,tag}=opponents[used++];
     root.visible=true;
     tag.material.color.set(peer.color);
     root.position.set(center(p.s)+p.x,p.y,-p.s);
     root.rotation.set(p.air?0:Math.atan(slope(p.s)),-Math.atan(turn(p.s)+p.vx/Math.max(1,p.v)),0,'YXZ');
     model.update(p);
   }
 }
 function dispose(){
   const resources=new Set(Object.values(t));
   scene.traverse(o=>{
     if(o.geometry)resources.add(o.geometry);
     for(const m of [o.material].flat())if(m){
       resources.add(m);
       for(const entry of Object.values(m))if(entry?.isTexture)resources.add(entry);
     }
   });
   for(const r of resources)r?.dispose?.();
   sun.shadow.dispose();renderer.dispose();
 }
 progress(90);return {draw,resize,dispose,showRiders}
}
