import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {createPlayers} from '../games/strafflaggaren/players.mjs';
import {keeperPose} from '../games/strafflaggaren/physics.mjs';
const T=createRequire(import.meta.url)('../js/vendor/three.min.js');global.document={createElement(){return {getContext(){return {fillRect(){},fillText(){},save(){},restore(){},translate(){},scale(){}}}}}};
const scene=new T.Scene(),players=createPlayers(T,scene),meshes=[];players.keeper.root.traverse(o=>{if(o.isSkinnedMesh)meshes.push(o)});
const p=new T.Vector3(),v=new T.Vector3();let low=[1],high=[-1],penetrations=0,poses=0;
for(const tx of [-3,-2.4,-1,0,1,2.4,3])for(const ty of [.35,1.3,2.1])for(let f=0;f<=52;f++){
 const time=f/20,k={tx,ty,time},pose=keeperPose(k);
 players.animate({keeper:k,phase:'flight',ball:{age:time}},pose,.016,time);scene.updateMatrixWorld(true);
 let min=Infinity,material;
 for(const m of meshes){m.skeleton.update();const attr=m.geometry.attributes.position;
 for(let j=0;j<attr.count;j++){v.fromBufferAttribute(attr,j);m.applyBoneTransform(j,v);m.localToWorld(v);if(v.y<min){min=v.y;material=m.material.color.getHexString();}}}
 poses++;if(min<-.005)penetrations++;if(min<low[0])low=[min,tx,ty,time,material];
 if((time===0||time===.8||time===2.6)&&min>high[0])high=[min,tx,ty,time,material];
 if(tx===2.4&&ty===.35&&[0,.2,.4,.6,.8,1,1.4,1.8,2.6].includes(time))console.log('pose',time,'min',min,'root',pose.y,material);
}
console.log({poses,penetrations,low,high});
assert.equal(penetrations,0,'Visible keeper geometry must not penetrate pitch by more than 5 mm');

let blendedSaddle=0;
for(const mesh of meshes){
 const weights=mesh.geometry.attributes.skinWeight,indices=mesh.geometry.attributes.skinIndex;
 for(let i=0;i<weights.count;i++){
   const sum=weights.getX(i)+weights.getY(i)+weights.getZ(i)+weights.getW(i);
   assert.ok(Math.abs(sum-1)<.00001);
   if(mesh.name==='keeperShorts'&&weights.getY(i)>.001&&weights.getZ(i)>.001){
     assert.match(mesh.skeleton.bones[indices.getY(i)].name,/thigh/);
     assert.match(mesh.skeleton.bones[indices.getZ(i)].name,/thigh/);
     blendedSaddle++;
   }
 }
}
assert.ok(blendedSaddle>0,'The shared shorts saddle should blend both thigh bones');
console.log({blendedSaddle});
