// Blender-authored rigid articulation. Metres, Y up, forward -Z.
// Named pivots are driven by the responsive
// runtime pose below, which synchronizes wheel travel and pedal contacts exactly.
function rider(parent, model, color, raceNumber) {
  const source = DownhillAssets.get("rider");
  if (!source) throw new Error("Cyklistens 3D-modell är inte laddad");
  const group = new T.Group(), rig = source.clone(true);
  parent.add(group); group.add(rig);
  const node = (name) => {
    const found = rig.getObjectByName(name);
    if (!found) throw new Error("Saknad cyklistdel: " + name);
    return found;
  };
  const helmet = node("Helmet"), body = node("Body"), frame = node("Frame"), bars = node("Handlebar");
  const wheels = [node("RearWheel"), node("FrontWheel")];
  const pedals = [node("PedalL"),node("PedalR")];
  const cranks = [node("CrankL"), node("CrankR")];
  const limbs = ["L", "R"].map((s) => ({
    sign: s === "L" ? -1 : 1,
    leg: [node("Thigh" + s), node("Shin" + s), node("Knee" + s), node("Shoe" + s)],
    arm: [node("UpperArm" + s), node("Forearm" + s), node("Hand" + s)],
  }));
  // Preserve eight bike choices with distinct wheelbase, tire width and geometry.
  const variant = [
    [1, 1, 1], [1.12, 1.18, .95], [1.04, .94, 1.04],
    [1.02, 1.1, .88], [1.08, 1.28, .98], [.87, .96, .92],
    [1.06, 1.08, .96], [1.02, .96, 1.02],
  ][model] || [1, 1, 1];
  frame.scale.set(1, 1, variant[0]);
  const rear = V(0, .425, .65 * variant[0]);
  const front = V(0, .425, -.72 * variant[0]);
  const handZ = -.52 * variant[0];
  bars.position.set(0, 1.23, handZ);
  // Raised woven panels and the printed race number follow the actual folds in the mesh.
  const number=document.createElement("canvas");number.width=384;number.height=256;
  const ink=number.getContext("2d");
  ink.fillStyle="#fff";ink.font="900 italic 224px Arial";ink.textAlign="center";ink.fillText(String(raceNumber ?? 17),185,205);
  const print=new T.CanvasTexture(number);
  const fabrics=new Map();
  rig.traverse(o=>{
    if(!o.isMesh || !["Flame","Kevlar","Padding"].includes(o.material.name))return;
    const source=o.material;
    const back=o.parent===body && source.name==="Flame";
    const key=source.name+(back?"17":"");
    if(!fabrics.has(key)){
      const mat=source.clone();
      if (raceNumber && source.name==="Flame") mat.color.set(color);
      mat.userData.downhillShared=false;
      mat.userData.print=print;
      mat.onBeforeCompile=shader=>{
        shader.uniforms.numberMap={value:print};
        shader.vertexShader="varying vec3 kitP;\n"+shader.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\nkitP=position;");
        shader.fragmentShader="varying vec3 kitP;uniform sampler2D numberMap;\n"+shader.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
          vec3 pos=kitP;
          float weave=fract(sin(dot(floor(pos*320.),vec3(73.19,7.85,43.19)))*7432.12);
          diffuseColor.rgb*=.85+.22*weave+.059*sin(pos.y*112.+sin(pos.x*36.)*1.6);
          ${back?`vec2 uvKit=vec2(pos.x/.33+.5,(pos.y-1.42)/.24);
          if(pos.z>-.01 && uvKit.x>0. && uvKit.x<1. && uvKit.y>0. && uvKit.y<1.)
            diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.92,.887,.80),texture2D(numberMap,uvKit).a*.97);`:""}
        `);
      };
      mat.customProgramCacheKey=()=>key;
      fabrics.set(key,mat);
    }
    o.material=fabrics.get(key);
  });
  const recolored = new Map();
  frame.traverse((o) => {
    if (!o.isMesh) return;
    const list = [].concat(o.material).map((m) => {
      if (m.name !== "FramePaint") return m;
      if (!recolored.has(m)) {
        const own = m.clone(); own.color.set(color);
        own.userData = { ...own.userData, downhillShared: false };
        recolored.set(m, own);
      }
      return recolored.get(m);
    });
    o.material = Array.isArray(o.material) ? list : list[0];
  });
  rig.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  const up = V(0, 1, 0), delta = V();
  function segment(o, a, b) {
    o.position.copy(a).lerp(b, .5);
    delta.subVectors(b, a);
    o.scale.set(1, delta.length(), 1);
    o.quaternion.setFromUnitVectors(up, delta.normalize());
  }
  function pose(distance, speed, lean, pitch, compress, phase, trick, pedaling) {
    const spin = trick?.p || 0, type = trick?.type || "";
    const wave = Math.sin(spin * Math.PI), extension = type === "Superman" ? wave : 0;

    rig.rotation.set(
      pitch + (type === "Backflip" ? 1 : type === "Frontflip" ? -1 : 0) * spin * Math.PI * 2,
      type === "360 spin" ? Math.PI * 2 * spin : type === "Whip" ? wave * .94 : 0,
      lean + (type === "Tabletop" ? wave * 1.14 : 0), "YXZ",
    );
    bars.rotation.y = type === "Barspin" ? spin * 2 * Math.PI : lean * .34;
    const travel = compress * .065 + Math.sin(distance * 7.5) * Math.min(.008, speed * .0004);
    // Rotate aerial tricks around the combined centre of mass.
    rig.position.set(0, -travel, 0);
    if (type === "Backflip" || type === "Frontflip" || type === "Tabletop")
      rig.position.add(V(0,-1,0).applyQuaternion(rig.quaternion)).add(up);
    wheels[0].position.copy(rear); wheels[1].position.copy(front);
    wheels.forEach((w) => {
      w.position.y += travel;
      w.rotation.set(-distance / .425, 0, 0);
      w.scale.set(variant[1], 1, 1);
    });
    wheels[1].rotation.y = lean * .20;
    cranks.forEach((p, i) => {
      p.position.set(0, .42, 0);
      p.rotation.set(Math.PI / 2 - phase + (i ? 0 : Math.PI), 0, 0);

    });
    const bob = pedaling ? Math.sin(phase*2)*.018 : 0;
    const tuckSpeed=clamp(speed/25,0,1);
    const crouch=.11*tuckSpeed+.025+(pedaling ? .045:0);
    body.position.set(-lean*.18, -compress*.115 + extension*.23 + bob, .04 + extension*.86 + compress*.035);
    body.rotation.x = -extension*.48 - compress*.052 - crouch;
    body.position.z+=crouch*1.19;
    body.position.y-=crouch*.49;
    body.rotation.z=lean*.12;
    body.position.x+=lean*.145;
    const joint = (x,y,z) => V(x,y,z).applyQuaternion(body.quaternion).add(body.position);
    helmet.position.copy(joint(0,1.881,-.288));
    helmet.rotation.set(-.08 - pitch*.45 - compress*.08, lean*.7, -lean*.58);
    for (const { sign: k, leg, arm } of limbs) {
      const p = phase + (k > 0 ? 0 : Math.PI);
      const hip = joint(k*.115,1.267,.186);
      const foot = V(k*.19, .485 + .15*Math.sin(p) + extension*.85, .15*Math.cos(p) + extension*1.22);
      if (type==="One-foot kick" && k>0) foot.add(V(.72,.58,-.16).multiplyScalar(wave));
      const pedal=pedals[k<0?0:1];
      pedal.position.set(.19*k,.42+.15*Math.sin(p),.15*Math.cos(p));
      pedal.rotation.x=Math.cos(p)*.09;
      const knee = hip.clone().lerp(foot,.5);
      const bend = Math.sqrt(Math.max(.003, .505**2-hip.distanceToSquared(foot)*.25));
      knee.addScaledVector(V(k*.16, hip.z-foot.z, foot.y-hip.y).normalize(),bend*(1-extension));
      segment(leg[0], hip, knee);
      segment(leg[1], knee, foot);
      leg[2].position.copy(knee);
      leg[3].position.copy(foot);
      leg[3].rotation.x = -extension*.68 + Math.cos(p)*.09;
      const shoulder = joint(k*.224,1.60,-.109);
      const hand = V(k*.355,0,0).applyAxisAngle(up,type === "Barspin" ? lean*.34 : bars.rotation.y).add(bars.position);
      if (type === "Barspin") hand.y+=wave*.115;
      if (type === "No-hander") hand.lerp(shoulder.clone().add(V(k*.64,.21,-.055)),wave);
      const elbow = shoulder.clone().lerp(hand,.52);
      const tuck=type==="No-hander" ? 1-wave : 1;
      elbow.x+=k*(.17+.045*compress)*tuck; elbow.y-=.031*tuck; elbow.z+=.122*tuck;
      segment(arm[0], shoulder, elbow); segment(arm[1], elbow, hand);
      arm[2].position.copy(hand); arm[2].rotation.set(0, 0, 0); arm[2].scale.setScalar(1);
    }
  }
  pose(0, 0, 0, 0, 0, 0, null, false);
  group.userData.numberMap=print;
  return { group, pose, wheelbase:variant[0] };
}
