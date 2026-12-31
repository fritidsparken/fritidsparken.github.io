/* A distant twin jet. The model crosses overhead when the camera pitches up,
   so the player can still judge speed against the open sky. */
window.makeFlight=function(scene){
  const T=THREE;
  const root=new T.Group();scene.add(root);
  const hull=new T.MeshPhongMaterial({color:0xe9e6da,specular:0x9ca5c5,shininess:27,fog:false}),
    blue=new T.MeshPhongMaterial({color:0x204069,fog:false});
  function add(geo,mat,x=0,y=0,z=0){
    const mesh=new T.Mesh(geo,mat);mesh.position.set(x,y,z);root.add(mesh);return mesh;
  }
  function fuselage(x,y,z,l,a,b,material){
    const part=add(new T.CylinderGeometry(a,b,l,12),material,x,y,z);
    part.rotation.z=-Math.PI*.5;return part;
  }
  fuselage(0,0,0,29,2.1,2.18,hull);
  const nose=add(new T.SphereGeometry(2.1,16,10),hull,14.4);nose.scale.x=2.2;
  fuselage(-18,0,0,7,2.18,.73,hull);
  function wing(p,q,r,s,mat){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute([...p,...q,...r,...s],3));g.setIndex([0,1,2,2,3,0]);
    g.computeVertexNormals();mat.side=T.DoubleSide;add(g,mat);
  }
  wing([-20,0,0],[-22,8,0],[-19.5,8,0],[-12,0,0],blue);
  for(const s of [-1,1]){
    wing([4,0,s],[-5,1.3,17*s],[-6.45,1.3,17*s],[-3.4,0,s],hull);
    wing([-12,.8,0],[-18,1.2,7*s],[-20,1.2,7*s],[-18,.8,0],hull);
    fuselage(1.7,-1,6*s,4.2,1.4,1.07,blue);
    const streak=new T.PlaneGeometry(1050,5);
    streak.rotateX(-Math.PI/2);
    add(streak,new T.ShaderMaterial({
      transparent:true,depthWrite:false,side:T.DoubleSide,
      vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`varying vec2 v;void main(){float a=sin(3.14159*v.x)*.34*smoothstep(0.,.04,1.-v.x);gl_FragColor=vec4(1.,.945,.84,a*pow(sin(3.14159*v.y),2.));}`
    }),-542,-1,6*s);
  }
  root.rotation.y=.14;
  return t=>{
    const x=(t*93+1100)%7200-3600;
    root.position.set(x,1690,-500-.14*x);
    root.visible=x<2850&&x> -2850;
  };
};
