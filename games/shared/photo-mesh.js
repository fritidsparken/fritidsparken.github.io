/* Build UV-mapped relief meshes from isolated artwork. The distance from
   the silhouette gives the edge profile; the colour map preserves labels,
   fabric, paint and fur. One small render target per active game. */
(() => {
  'use strict';
  const T=window.THREE;
  if (!T || window.FPPhotoMesh) return;
  let renderer,scene,camera,disabled=false;
  const models=new WeakMap();
  let currentPet;
  function build(image,shape) {
    const aspect=image.width/image.height, nx=shape==='coupe'?80:48, ny=48;
    const mask=document.createElement('canvas');
    mask.width=nx+1; mask.height=ny+1;
    const ctx=mask.getContext('2d',{willReadFrequently:true});
    ctx.drawImage(image,0,0,nx+1,ny+1);
    const rgba=ctx.getImageData(0,0,nx+1,ny+1).data;
    const stride=nx+1, depth=new Float32Array(stride*(ny+1));
    for(let i=0;i<depth.length;i++)depth[i]=rgba[4*i+3]>64?48:0;
    for(const dir of [1,-1]){
      for(let j=0;j<=ny;j++) for(let k=0;k<=nx;k++) {
        const x=dir>0?k:nx-k,y=dir>0?j:ny-j,i=y*stride+x;
        depth[i]=Math.min(depth[i],k?depth[i-dir]+1:0,j?depth[i-dir*stride]+1:0,
          j&&k?depth[i-dir*(stride+1)]+1.414:0,j&&k<nx?depth[i-dir*(stride-1)]+1.414:0);
      }
    }
    const geo=new T.PlaneGeometry(aspect,1,nx,ny), p=geo.attributes.position;
    for(let i=0;i<p.count;i++){
      const u=p.getX(i)/aspect,v=p.getY(i),d=depth[i]/24;
      const rounded=Math.sqrt(Math.max(0,d*(2-d)));
      let z;
      if(shape==='coupe'){
        const roof=Math.exp(-Math.pow((u+.06)/.235,4)-Math.pow(v/.27,6));
        const fender=Math.exp(-Math.pow((Math.abs(u)-.325)/.092,2)-Math.pow((Math.abs(v)-.31)/.115,2));
        z=Math.min(1,d*6)*(.112+.162*roof+.052*fender+.034*rounded);
      }else if(shape==='pet'){
        const snout=Math.exp(-Math.pow(u/.114,2)-Math.pow((v-.18)/.125,2));
        z=rounded*(.15+.062*snout);
      }else if(shape==='carton') z=.12*Math.min(1,d*9);
      else if(shape==='tool') z=.09*rounded;
      else z=.28*rounded;
      p.setZ(i,z);
    }
    geo.computeVertexNormals();
    const tex=new T.CanvasTexture(image);
    tex.colorSpace=T.SRGBColorSpace;
    const mat=new T.MeshPhongMaterial({map:tex,transparent:true,alphaTest:.07,side:T.DoubleSide,
      shininess:shape==='coupe'?58:25,specular:shape==='coupe'?0x999999:shape==='pet'?0x141211:0x393839});
    const mesh=new T.Mesh(geo,mat);
    mesh.position.z=-.1;
    const pivot=new T.Group();
    pivot.add(mesh);
    return pivot;
  }
  function init(size) {
    renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});
    renderer.setSize(size,size,false);
    renderer.domElement.addEventListener('webglcontextlost',()=>{ disabled=true; });
    scene=new T.Scene();
    camera=new T.OrthographicCamera(-.6,.6,.6,-.6,.05,12);
    camera.position.z=3;
    const key=new T.DirectionalLight(0xffeed9,1.43),fill=new T.DirectionalLight(0xc0e2ff,.8);
    key.position.set(-2,3,4);fill.position.set(3,1,1);
    scene.add(new T.AmbientLight(0xffffff,1.92),key,fill);
  }
  // Returns an immutable 2D frame, with 10% margin at each edge. Only
  // requested angles are baked, to avoid a WebGL readback every frame.
  function frame(image,shape,step) {
    if(disabled || !image?.width || !image.height) return null;
    try {
      if(!renderer)init(shape==='pet'?672:320);
      const size=renderer.domElement.height || 320;
      if(shape==='pet' && image!==currentPet) {
        if(currentPet)release(currentPet);
        currentPet=image;
      }
      let model=models.get(image);
      if(!model){model={mesh:build(image,shape),views:new Map()};models.set(image,model);}
      if(model.views.has(step))return model.views.get(step);
      const a=image.width/image.height,w=Math.round(size*Math.min(1,a)),h=Math.round(size*Math.min(1,1/a));
      camera.left=-.6*a; camera.right=.6*a; camera.updateProjectionMatrix();
      model.mesh.rotation.set(-Math.abs(step)*.021,step*.055,0);
      scene.add(model.mesh);
      renderer.setViewport(0,0,w,h);
      renderer.render(scene,camera);
      scene.remove(model.mesh);
      const cached=document.createElement('canvas');cached.width=w;cached.height=h;
      cached.getContext('2d').drawImage(renderer.domElement,0,size-h,w,h,0,0,w,h);
      model.views.set(step,cached);
      return cached;
    } catch { disabled=true; return null; }
  }
  function release(image){
    const model=models.get(image);
    if(!model)return;
    const mesh=model.mesh.children[0];
    mesh.geometry.dispose();mesh.material.map.dispose();mesh.material.dispose();
    model.views.clear();models.delete(image);
  }
  window.FPPhotoMesh=Object.freeze({frame,release});
})();
