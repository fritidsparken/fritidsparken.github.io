// Run with node --test tests/magnolia-golfer.test.cjs
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const T=require('../js/vendor/three.min.js');
const window={};
vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../games/magnolia-golf/golfer.js'),'utf8'),{window});
const {root,pose,impact}=window.makeGolfer(T);
const mesh=name=>root.getObjectByName(name);
const polo=mesh('Piqué polo'),left=mesh('Lead arm'),right=mesh('Trail arm');
const clubHeads={driver:'Carbon driver',wood:'Carbon driver',iron:'Forged iron',wedge:'Forged iron',putter:'Putter'};
const shirt=polo.geometry.attributes;
const rest=shirt.cutPosition.array.slice();
const testShader={vertexShader:T.ShaderLib.standard.vertexShader,fragmentShader:T.ShaderLib.standard.fragmentShader};
polo.material.onBeforeCompile(testShader);
assert.match(testShader.vertexShader,/vCut = cutPosition/);
assert.match(testShader.fragmentShader,/fwidth\(yarn\)/);
assert(!left.geometry.attributes.cutPosition);
assert(!right.geometry.attributes.cutPosition);
const point=new T.Vector3(),ball=new T.Vector3(0,.021,0),triangle=new T.Triangle();
function checkImpact(head){
  root.updateMatrixWorld(true);
  assert(head.visible);
  const {index,attributes}=head.geometry;
  let gap=Infinity;
  for(let i=0;i<index.count;i+=3){
    [triangle.a,triangle.b,triangle.c].forEach((v,j)=>{
      v.fromBufferAttribute(attributes.position,index.array[i+j]).applyMatrix4(head.matrixWorld);
      assert(v.y>=0,'club went below turf at impact');
    });
    gap=Math.min(gap,triangle.closestPointToPoint(ball,point).distanceTo(ball));
  }
  assert(Math.abs(gap-.021)<.00001,'club face missed ball');
}
const moving=root.children.filter(m=>m.isMesh&&m.geometry.attributes.position.usage===T.DynamicDrawUsage);
assert(moving.includes(polo)&&moving.includes(left)&&moving.includes(right));
for(const [club,name] of Object.entries(clubHeads)){
  for(const power of [.05,.4,.7,1]){
    for(let i=0;i<=100;i++){
      pose(i/100,club,power);
      if(i/100===impact)checkImpact(mesh(name));
      if(i%10===0||i===49||i===62)for(const m of moving){
        const {position,normal}=m.geometry.attributes;
        for(const a of [position,normal]){
          for(let k=0;k<a.array.length;k++)if(!Number.isFinite(a.array[k]))assert.fail(m.name+' invalid '+club+' '+i);
        }
      }
    }
  }
  console.log('PASS',club,'404 poses, contact at all four powers');
}
assert.deepEqual(shirt.cutPosition.array,rest,'fabric slipped during movement');
pose(0);
assert.deepEqual(shirt.position.array,rest,'address pose changed after swing');
