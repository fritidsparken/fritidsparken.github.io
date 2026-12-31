/* Shared game and compatibility-renderer scene graph. */
window.makeEmpireScene=async function(r,assets,quality,progress=()=>{}){
  const T=THREE;
  r.autoClear=false;r.outputColorSpace=T.SRGBColorSpace;
  const scene=new T.Scene(),body=new T.Scene();
  scene.fog=new T.FogExp2(0xf6b990,.00072);
  const fx=makeLighting(r,scene,quality);
  fx.paris=assets.map==='paris';fx.stockholm=assets.map==='stockholm';
  const camera=new T.PerspectiveCamera(78,1,.48,5500);
  const view=new T.PerspectiveCamera(78,1,.015,8);
  const skyTick=makeSky(scene,assets.sky,fx),flight=makeFlight(scene);
  const town=fx.stockholm?makeStockholm(scene,assets,fx):fx.paris?makeParis(scene,assets,fx):makeCity(scene,assets,fx);
  const streets=fx.stockholm?makeGrona(scene,fx):fx.paris?()=>{}:makeStreets(scene,town.relief,fx);
  const park=fx.stockholm?makeHarbour(scene,fx,assets):makePark(scene,fx);progress(72);
  makeRig(scene,fx);const rider=makeRider(body,fx,assets.person,assets);
  await park.ready;
  const water=fx.stockholm?makeSea(r,scene,fx,skyTick):makeReflections(r,scene,fx,skyTick);
  const lens=makeOptics(r,fx);
  const jumpRig=makeJumpRig(scene,fx,assets);jumpRig.root.visible=false;
  progress(92);
  function paint(time,angle,pose,speed,aspect,layer='all',bake=false,jump=null){
    const f=Math.min(1,speed/140),height=443*(1-Math.cos(angle));
    fx.advance(time);
    camera.aspect=view.aspect=aspect;
    view.fov=aspect<.8?78:74;view.updateProjectionMatrix();
    if(layer!=='body'){
      if(fx.jumping!==!!jump)lens.reset();
      fx.jumping=!!jump;
      if(jump){
        fx.landing=jump.landing??jump.z;fx.jumpZ=jump.z;
        jumpRig.root.visible=true;
        jumpRig.update(jump,time,camera,aspect,layer==='clean');
        fx.focusDistance=Math.hypot(camera.position.x,camera.position.y-jump.y-.84,camera.position.z-jump.z);
      }else{
        jumpRig.root.visible=false;
        camera.fov=layer==='panorama'?82:(aspect<.8?78:72)+8*f*f;
        camera.near=Math.min(4,.48+height*.026);
        camera.position.set(.035*Math.sin(time*.75)+pose*.04,2+height+.012*Math.sin(2.35*time),-443*Math.sin(angle));
        camera.rotation.set(angle-.101+.021*pose+.003*Math.sin(1.7*time),.0014*Math.cos(time*.7),.003*Math.sin(1.32*time)+Math.sin(angle)*.009,'YXZ');
      }
      camera.updateProjectionMatrix();camera.updateMatrixWorld();
      flight(time);skyTick(camera);park(time,camera);streets(time,camera);town.update(time,camera);
      water.refresh(camera,bake);
      lens.render(scene,camera,jump?jump.velocity||0:speed);
    }else{
      r.setRenderTarget(null);r.clear();
    }
    if(!jump&&(layer==='all'||layer==='body')){
      rider(pose,time,speed,angle,aspect);
      r.clearDepth();r.render(body,view);
    }
  }
  function reset(){
    lens.reset();fx.advance(fx.time.value,true);
  }
  return {paint,reset,fx,water,lens,scene,camera,body};
};
