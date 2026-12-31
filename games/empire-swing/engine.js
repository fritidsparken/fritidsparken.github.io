/* Shared game and compatibility-renderer scene graph. */
window.makeEmpireScene=async function(r,assets,quality,progress=()=>{}){
  const T=THREE;
  r.autoClear=false;r.outputColorSpace=T.SRGBColorSpace;
  const scene=new T.Scene(),body=new T.Scene();
  scene.fog=new T.FogExp2(0xf6b990,.00072);
  const fx=makeLighting(r,scene,quality);
  const camera=new T.PerspectiveCamera(78,1,.48,5500);
  const view=new T.PerspectiveCamera(78,1,.015,8);
  const skyTick=makeSky(scene,assets.sky,fx),flight=makeFlight(scene);
  const town=makeCity(scene,assets,fx);
  const streets=makeStreets(scene,town.relief,fx);
  const park=makePark(scene,fx);progress(72);
  makeRig(scene);const rider=makeRider(body,fx);
  await park.ready;
  const water=makeReflections(r,scene,fx,skyTick);
  const lens=makeOptics(r,fx);
  progress(92);
  function paint(time,angle,pose,speed,aspect,layer='all',bake=false){
    const f=Math.min(1,speed/140),height=443*(1-Math.cos(angle));
    fx.advance(time);
    camera.aspect=view.aspect=aspect;
    view.fov=aspect<.8?78:74;view.updateProjectionMatrix();
    if(layer!=='body'){
      camera.fov=layer==='panorama'?82:(aspect<.8?78:72)+8*f*f;
      camera.near=Math.min(4,.48+height*.026);
      camera.position.set(.035*Math.sin(time*.75)+pose*.04,2+height+.012*Math.sin(2.35*time),-443*Math.sin(angle));
      camera.rotation.set(angle-.101+.021*pose+.003*Math.sin(1.7*time),.0014*Math.cos(time*.7),.003*Math.sin(1.32*time)+Math.sin(angle)*.009,'YXZ');
      camera.updateProjectionMatrix();camera.updateMatrixWorld();
      flight(time);skyTick(camera);park(time,camera);streets(time,camera);town.update(time,camera);
      water.refresh(camera,bake);
      lens.render(scene,camera,speed);
    }else{
      r.setRenderTarget(null);r.clear();
    }
    if(layer!=='panorama'){
      rider(pose,time,speed,angle,aspect);
      r.clearDepth();r.render(body,view);
    }
  }
  function reset(){
    lens.reset();fx.advance(fx.time.value,true);
  }
  return {paint,reset,fx,water,lens,scene,camera,body};
};
