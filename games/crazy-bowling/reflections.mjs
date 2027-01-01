const T=window.THREE;
// Bake the hall once from a fixed world-space probe. Neither the texture nor its
// projection follows the play camera or ball. Only a resized target needs rebaking.
export class LaneReflection {
 constructor(material,orb=new T.Vector3(0,-10,0),tint=0xffffff){
 this.target=new T.WebGLRenderTarget(768,384,{type:T.HalfFloatType,depthBuffer:true});this.camera=new T.PerspectiveCamera(52,2,.1,180);this.matrix=new T.Matrix4();this.enabled={value:0};this.dirty=true;
 const map={value:this.target.texture},matrix={value:this.matrix},enabled=this.enabled;
 material.onBeforeCompile=shader=>{
 Object.assign(shader.uniforms,{laneBall:{value:orb},laneResin:{value:new T.Color(tint)},laneReflection:map,laneMatrix:matrix,laneReflectionEnabled:enabled});
 shader.vertexShader='uniform mat4 laneMatrix;varying vec4 laneUV;varying vec3 lanePos;\n'+shader.vertexShader;
 shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nlanePos=(modelMatrix*vec4(transformed,1.)).xyz;laneUV=laneMatrix*vec4(lanePos,1.);');
 shader.fragmentShader='uniform vec3 laneBall,laneResin;uniform sampler2D laneReflection;uniform float laneReflectionEnabled;varying vec4 laneUV;varying vec3 lanePos;\n'+shader.fragmentShader;
 shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`vec2 reflectedUV=laneUV.xy/laneUV.w;
 if(laneReflectionEnabled>.5&&laneUV.w>0.&&all(greaterThan(reflectedUV,vec2(0.)))&&all(lessThan(reflectedUV,vec2(1.)))){
 vec3 reflectionColor=texture2D(laneReflection,reflectedUV).rgb;
 float grazing=pow(1.-clamp(dot(normal,geometryViewDir),0.,1.),3.);
 outgoingLight=mix(outgoingLight,reflectionColor,.12+.22*grazing);
 }
 // Reflect the rolling ball analytically in the oiled flat lane. The
 // static probe never moves and no extra render pass is needed.
 if(laneBall.y>.01 && abs(lanePos.y)<.018 && abs(lanePos.x)<3.86){
   vec3 ray=reflect(normalize(lanePos-cameraPosition),vec3(0.,1.,0.));
   vec3 delta=laneBall-lanePos;
   float t=dot(ray,delta);
   float d2=max(0.,dot(delta,delta)-t*t);
   if(t>0. && d2<.35){
     float cover=1.-smoothstep(.076,.35,d2);
     vec3 hit=normalize(ray*(t-sqrt(max(.0,.43*.43-d2)))-delta);
     vec3 sheen=laneResin*(.39+.74*max(0.,hit.y));
     sheen+=vec3(.85,.78,.62)*pow(max(0.,dot(hit,normalize(vec3(-.26,.55,.8)))),24.);
     outgoingLight=mix(outgoingLight,sheen,.41*cover*exp(-.10*t));
   }
 }
 #include <opaque_fragment>`);
 };material.customProgramCacheKey=()=> 'bowling-lane-maple-v2';material.needsUpdate=true;
 }
 resize(quality){const w=quality==='high'?768:256;if(this.target.width!==w){this.target.setSize(w,w/2);this.dirty=true;this.enabled.value=0;}}
 render(renderer,scene,_playCamera,floors,quality,dynamicObjects=[]){
 if(quality!=='high'){this.enabled.value=0;return;}if(!this.dirty){this.enabled.value=1;return;}
 const mirror=this.camera;mirror.position.set(0,-4.4,13);mirror.up.set(0,-1,0);mirror.lookAt(0,-.3,-24);mirror.updateMatrixWorld();
 this.matrix.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(mirror.projectionMatrix).multiply(mirror.matrixWorldInverse);
 const target=renderer.getRenderTarget(),tone=renderer.toneMapping,clips=renderer.clippingPlanes,shadowUpdate=renderer.shadowMap.autoUpdate;
 const hidden=[...new Set([...floors,...dynamicObjects])];const visible=hidden.map(m=>m.visible);hidden.forEach(m=>m.visible=false);this.enabled.value=0;
 try{renderer.shadowMap.autoUpdate=false;renderer.clippingPlanes=[new T.Plane(new T.Vector3(0,1,0),-.015)];renderer.toneMapping=T.NoToneMapping;renderer.setRenderTarget(this.target);renderer.render(scene,mirror);this.dirty=false;this.enabled.value=1;}
 finally{renderer.setRenderTarget(target);renderer.toneMapping=tone;renderer.clippingPlanes=clips;renderer.shadowMap.autoUpdate=shadowUpdate;hidden.forEach((m,i)=>m.visible=visible[i]);}
 }
 dispose(){this.target.dispose();}
}
