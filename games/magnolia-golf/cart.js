/* Two-seat electric golf buggy. Units are metres. Steering pivots and suspension
   are independent from the root transform used by the terrain controller. */
(function(){
'use strict';
window.makeCart = function makeCart(T) {
  const V=T.Vector3, pi=Math.PI, sin=Math.sin, cos=Math.cos, sides=[-1,1];
  const jade=0x164431, deep=0x0d2f23, rim=0x363639, black=0x16171b, rubber=0x252629,
    sat=0xb6b8bf, chrome=0xe6e7ea, tan=0xc69666, leather=0xa4734e, cream=0xf5ebd6,
    linen=0xf7f7fa, navy=0x202c40, teal=0x11615c, skin=0xc38660, hair=0x382820;
  const mats = [
    new T.MeshStandardMaterial({vertexColors:true,roughness:.72,metalness:.015}),
    new T.MeshStandardMaterial({vertexColors:true,roughness:.215,metalness:.24}),
    new T.MeshStandardMaterial({vertexColors:true,roughness:.27,metalness:.48}),
    new T.MeshStandardMaterial({vertexColors:true,roughness:.10,metalness:.14,
      transparent:true,depthWrite:false,opacity:.105,side:T.DoubleSide}),
    new T.MeshBasicMaterial({vertexColors:true})
  ];
  const root=new T.Group();
  root.name='Golfbil';
  const vec=a=>new V(...a);
  function node(parent,p=[0,0,0],r=[0,0,0]){
    const q=new T.Group();q.position.set(...p);q.rotation.set(...r);parent.add(q);return q;
  }
  function part(q,g,col,mat=0,p=[0,0,0],r=[0,0,0]){
    const m=new T.Mesh(g,mats[mat]);m.position.set(...p);if(r.length)m.rotation.set(...r);
    m.userData.tint=new T.Color(col);q.add(m);return m;
  }
  function egg(q,c,p,r,rot=[0,0,0],mat=0,n=12){
    const m=part(q,new T.SphereGeometry(1,n,Math.max(6,n/2|0)),c,mat,p,rot);
    m.scale.set(...r);return m;
  }
  const up=new V(0,1,0);
  function rod(q,c,a,b,r,t=r,mat=0,n=10){
    const x=vec(a),y=vec(b),d=x.distanceTo(y);
    const m=part(q,new T.CylinderGeometry(t,r,d,n),c,mat);
    m.position.lerpVectors(x,y,.5);
    m.quaternion.setFromUnitVectors(up,y.sub(x).normalize());return m;
  }
  function line(q,c,r,pts,mat=0,n=6,s=pts.length*2){
    part(q,new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(vec)),s,r,n,false),c,mat);
  }
  function ring(q,c,p,r,t,rot=[pi/2,0,0],mat=0,n=32,k=6){
    part(q,new T.TorusGeometry(r,t,k,n),c,mat,p,rot);
  }
  // [elevation, width, depth, centreX, centreZ, cornerRadius]. If radius
  // is omitted the section is elliptical. The caps have independent normals.
  function loft(q,c,rows,mat=0,n=20){
    const v=[],idx=[];
    rows.forEach(([y,w,d,x=0,z=0,r],j)=>{
      const a=w/2,b=d/2;
      if(r!=null) r=Math.min(a,b,r);
      for(let i=0;i<n;i++){
        const s=(i*4/n)|0, theta=r==null ? i*2*pi/n :
          (s+(i-s*n/4)/(n/4-1))*pi/2;
        v.push(x+(r==null?a*cos(theta):(s===0||s===3?1:-1)*(a-r)+r*cos(theta)),y,
          z+(r==null?b*sin(theta):(s<2?1:-1)*(b-r)+r*sin(theta)));
        if(j){let l=(j-1)*n+i,h=(j-1)*n+(i+1)%n;idx.push(l,l+n,h+n,l,h+n,h);}
      }
    });
    for(const k of [0,(rows.length-1)*n]){
      let m=v.length/3;v.push(...v.slice(k*3,(k+n)*3));
      for(let i=1;i<n-1;i++)k?idx.push(m,m+i+1,m+i):idx.push(m,m+i,m+i+1);
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setIndex(idx);g.computeVertexNormals();
    return part(q,g,c,mat);
  }
  function soft(q,c,[x,y,z],[w,h,d],r=.02,mat=0,rot=[0,0,0],n=16){
    let a=h/2,b=Math.min(w/6,h*.32,d/6,r*.47);
    const m=loft(q,c,[[-a,w-2*b,d-2*b,0,0,r-b],[-a+.3*b,w-.5*b,d-.5*b,0,0,r-.25*b],
      [-a+b,w,d,0,0,r],[a-b,w,d,0,0,r],[a-.3*b,w-.5*b,d-.5*b,0,0,r-.25*b],
      [a,w-2*b,d-2*b,0,0,r-b]],mat,n);
    m.position.set(x,y,z);if(rot.length)m.rotation.set(...rot);return m;
  }
  // Collapse static pieces per finish to keep the detailed model inexpensive
  // to draw. No external geometry utilities or extra render passes required.
  function batch(q){
    const channels=new Map();
    q.updateWorldMatrix(true,true);
    const inv=q.matrixWorld.clone().invert(),m4=new T.Matrix4(),m3=new T.Matrix3(),v=new V();
    q.traverse(o=>{
      if(!o.isMesh)return;
      const ma=o.material,g=o.geometry,{position,normal}=g.attributes,col=o.userData.tint;
      if(!channels.has(ma))channels.set(ma,{p:[],n:[],c:[],i:[]});
      const {p,n,c,i}=channels.get(ma),offset=p.length/3;
      m4.multiplyMatrices(inv,o.matrixWorld);m3.getNormalMatrix(m4);
      for(let j=0;j<position.count;j++){
        v.fromBufferAttribute(position,j).applyMatrix4(m4);p.push(v.x,v.y,v.z);
        v.fromBufferAttribute(normal,j).applyNormalMatrix(m3);n.push(v.x,v.y,v.z);
        c.push(col.r,col.g,col.b);
      }
      if(g.index){for(const j of g.index.array)i.push(offset+j);}
      else{for(let j=0;j<position.count;j++)i.push(offset+j);}
      g.dispose();
    });
    q.clear();
    channels.forEach(({p,n,c,i},ma)=>{
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(p,3));
      g.setAttribute('normal',new T.Float32BufferAttribute(n,3));
      g.setAttribute('color',new T.Float32BufferAttribute(c,3));
      g.setIndex(i);
      const m=new T.Mesh(g,ma);m.castShadow=!ma.transparent;m.receiveShadow=true;q.add(m);
    });
  }

  const body=node(root), hull=node(body);
  // Recessed floor, rubber sill and axle housings
  soft(hull,black,[0,.246,.035],[.625,.132,1.89],.054);
  soft(hull,rim,[0,.281,0],[1.176,.079,1.134],.067);
  soft(hull,rubber,[0,.323,-.216],[1.127,.019,.585],.042);
  for(let j=-10;j<=10;j++)
    rod(hull,rim,[j*.05,.334,-.482],[j*.05,.334,.036],.004,.004,0,5);
  for(const z of [-.821,.821]){
    rod(hull,black,[-.48,.228,z],[.48,.228,z],.05);
    for(const s of sides)rod(hull,rim,[.27*s,.262,z+.08],[.422*s,.198,z],.028);
  }
  // Painted one-piece hood and integrated bumper
  loft(hull,rim,[[.287,.42,.306,0,-1.014,.078],[.318,.51,.39,0,-1.023,.074],
    [.476,.615,.54,0,-.96,.14],[.534,.75,.662,0,-.88,.18]]);
  loft(hull,rim,[[.485,1.093,.575,0,-.898,.171],[.503,1.167,.694,0,-.875,.183],
    [.518,1.202,.737,0,-.866,.197],[.55,1.192,.735,0,-.863,.201],[.562,1.146,.71,0,-.863,.202]],0,32);
  loft(hull,jade,[[.54,1.153,.713,0,-.862,.194],[.558,1.174,.738,0,-.855,.195],
    [.625,1.123,.721,0,-.852,.177],[.672,1.09,.696,0,-.834,.184],
    [.703,1.061,.649,0,-.822,.189],[.766,.938,.483,0,-.755,.196],
    [.796,.861,.374,0,-.716,.153],[.808,.76,.288,0,-.697,.134]],1,36);
  // Seat base, luggage deck and dipped running board surrounds
  soft(hull,black,[0,.437,.289],[1.108,.242,.529],.04);
  loft(hull,jade,[[.323,1.07,.438,0,.291,.047],[.345,1.135,.48,0,.302,.044],
    [.476,1.136,.5,0,.311,.07],[.512,1.149,.556,0,.334,.068],
    [.579,1.16,.629,0,.37,.075],[.687,1.138,.704,0,.409,.084],[.727,1.081,.661,0,.405,.071]],1);
  loft(hull,jade,[[.49,1.141,.559,0,.829,.121],[.532,1.191,.615,0,.8,.134],
    [.63,1.135,.657,0,.772,.103],[.696,1.116,.661,0,.752,.104],
    [.724,1.07,.619,0,.736,.098],[.735,1.012,.536,0,.709,.092]],1,28);
  soft(hull,rim,[0,.486,.833],[1.194,.061,.604],.134);
  soft(hull,black,[0,.546,1.125],[.821,.119,.047],.022);
  soft(hull,rim,[0,.579,1.157],[.793,.046,.039],.017);
  soft(hull,rubber,[0,.721,.37],[1.093,.04,.67],.056);
  for(const s of sides){
    const x=s*.572;
    const flank=node(hull,[0,0,0],[pi/2,0,0]);
    // Transition from raised fender to sill, smooth wrap around each wheel.
    for(const f of sides){
      const shape=[[-.655,.51,.556],[-.605,.45,.543],[-.55,.335,.483],
        [-.53,.278,.433],[-.514,.255,.393],[-.494,.247,.35],[-.461,.244,.326],[-.414,.244,.32]];
      const rows=shape.map(([a,b,c])=>[-a*f,.068,c-b,x,-(b+c)*.5,.015]);
      loft(flank,rim,f>0?rows.reverse():rows);
    }
    loft(flank,jade,[[-.704,.104,.167,x*.922,-.617,.03],[-.603,.095,.34,x*.922,-.549,.031],
      [-.553,.09,.408,x*.922,-.519,.025],[-.526,.089,.415,x*.922,-.526,.024],
      [-.5,.084,.422,x*.922,-.535,.023],[-.47,.081,.423,x*.922,-.538,.019],
      [-.433,.064,.382,x*.922,-.534,.017]],1);
    // Hood creases and swept light surrounds.
    line(hull,deep,.005,[[s*.239,.67,-1.177],[s*.276,.715,-1.106],[s*.291,.77,-.986],
      [s*.303,.804,-.862],[s*.315,.807,-.631]],1);
    const lamp=node(hull,[s*.353,.614,-1.178],[-.28,-s*.145,s*.143]);
    soft(lamp,black,[0,0,0],[.302,.109,.107],.027,0,[pi/2,0,0]);
    soft(lamp,sat,[0,.004,-.046],[.277,.046,.078],.022,2,[pi/2,0,0]);
    for(const t of sides){
      rod(lamp,0x596370,[t*.064,.006,-.074],[t*.064,.006,-.049],.026,.028,2,12);
      rod(lamp,0xd1e4ff,[t*.064,.007,-.075],[t*.064,.007,-.073],.013,.013,4,12);
    }
    line(lamp,0xeff4ff,.006,[[-.12,.025,-.067],[-.116,-.024,-.067],[-.072,-.033,-.067],
      [.069,-.033,-.067],[.112,-.023,-.067],[.121,.025,-.067]],4,6,16);
    const tail=node(hull,[s*.485,.602,1.099],[.232,s*.455,0]);
    soft(tail,black,[0,0,0],[.176,.053,.107],.025,0,[pi/2,0,0]);
    soft(tail,0x8d1718,[0,0,.015],[.154,.039,.086],.022,1,[pi/2,0,0]);
    for(const j of [-1,0,1])rod(tail,0xef3431,[-.059,.018*j,.034],[.059,.018*j,.034],.005,.005,4,7);
    soft(hull,0x2d3034,[s*.546,.31,-.043],[.066,.034,.914],.016);
  }
  // Saddle leather upholstery. Body-colour pedestal extends up under the seat.
  soft(hull,leather,[0,.777,.297],[1.041,.124,.521],.096);
  soft(hull,tan,[0,.784,.294],[1.044,.117,.526],.093);
  for(const s of sides){
    const x=.256*s;
    soft(hull,0xd4a675,[x,.832,.291],[.384,.033,.46],.083);
    const back=node(hull,[x,1.066,.526],[.131,0,0]);
    soft(back,leather,[0,0,0],[.503,.111,.39],.085,0,[pi/2,0,0],24);
    soft(back,tan,[0,0,-.013],[.505,.119,.388],.083,0,[pi/2,0,0],24);
    soft(back,0xd0a06f,[0,0,-.056],[.347,.05,.358],.064,0,[pi/2,0,0]);
    line(back,leather,.0024,[[-.156,.09,-.081],[0,.09,-.082],[.156,.09,-.081]]);
    for(const f of sides){
      line(back,0xe7be96,.0026,[[f*.123,-.182,-.049],[f*.167,-.131,-.073],
        [f*.172,.102,-.072],[f*.151,.156,-.072],[f*.107,.182,-.058]]);
      line(hull,0xe8c6a0,.002,[[x+f*.177,.802,.034],[x+f*.177,.836,.057],
        [x+f*.177,.847,.127],[x+f*.177,.847,.444]]);
    }
    const a=s*.542;
    line(hull,rubber,.026,[[a,.753,.065],[a,.817,.063],[a,.911,.139],
      [a,.968,.269],[a,.975,.375],[a,.929,.43],[a,.821,.419],[a,.76,.383]],0,10,26);
    rod(hull,rubber,[a,.754,.051],[a,.754,.415],.031);
    rod(hull,black,[s*.296,.702,.561],[s*.296,1.103,.607],.021);
    // Windshield and back frame in tubular sections, with roof attachment shoes.
    line(hull,rubber,.022,[[s*.466,.745,-.68],[s*.509,.83,-.785],[s*.519,.915,-.792],
      [s*.52,1.333,-.659],[s*.521,1.676,-.55],[s*.521,1.743,-.509],[s*.521,1.76,-.412]],0,10,20);
    line(hull,rubber,.022,[[s*.497,.704,.602],[s*.501,1.221,.616],[s*.5,1.496,.611],
      [s*.5,1.691,.533],[s*.5,1.748,.472],[s*.5,1.765,.357]],0,10,18);
    soft(hull,rim,[s*.521,1.744,-.434],[.059,.034,.174],.014);
    soft(hull,rim,[s*.5,1.751,.395],[.059,.036,.164],.014);
    for(const y of [.941,1.288,1.578])
      soft(hull,rim,[s*.519,y,-.792+(y-.916)*.318],[.063,.075,.061],.012,0,[.314,0,0]);
  }
  const screen=node(hull,[0,1.111,-.729],[.31,0,0]);
  part(screen,new T.PlaneGeometry(1.017,.38),0xa4cfea,3);
  for(const y of [-.193,.193]){
    rod(screen,sat,[-.514,y,0],[.514,y,0],.006,.006,2);
    rod(screen,0xc0ccd3,[-.488,y+.005,0],[.488,y+.005,0],.003,.003,1);
  }
  // Light ivory moulded canopy with rolled edges and underside ribbing
  loft(hull,0xd7c9ae,[[1.754,1.169,1.611,0,-.049,.139],[1.766,1.273,1.763,0,-.05,.121],
    [1.777,1.306,1.816,0,-.05,.119],[1.788,1.289,1.806,0,-.05,.132]],0,32);
  loft(hull,cream,[[1.777,1.32,1.83,0,-.05,.117],[1.789,1.316,1.824,0,-.05,.119],
    [1.82,1.279,1.782,0,-.05,.132],[1.841,1.205,1.687,0,-.05,.153],
    [1.852,1.067,1.542,0,-.05,.186],[1.861,.722,1.254,0,-.05,.222]],1,32);
  for(const x of [-.48,-.305,.305,.48]){
    soft(hull,cream,[x,1.757,-.036],[.036,.025,1.599],.009);
    soft(hull,cream,[x,1.847,-.035],[.049,.029,1.401],.016,1);
  }
  for(const z of [-.455,.416])soft(hull,cream,[0,1.753,z],[1.166,.021,.036],.012);
  // Dashboard with cup holders, storage pockets, speed display and pedal box
  soft(hull,black,[0,.658,-.545],[1.04,.236,.13],.049);
  soft(hull,rim,[0,.776,-.558],[1.021,.067,.201],.04);
  for(const s of sides){
    rod(hull,rubber,[s*.424,.807,-.537],[s*.424,.817,-.537],.041,.041,0,18);
    ring(hull,0x555658,[s*.424,.819,-.537],.041,.004,[pi/2,0,0],0,18);
    soft(hull,0x353639,[s*.26,.626,-.462],[.413,.068,.035],.015);
    soft(hull,black,[s*.26,.636,-.44],[.381,.045,.019],.01);
    soft(hull,rubber,[-.263+s*.107,.376,-.43],[.075,.028,.141],.012,0,[.417,0,0]);
  }
  soft(hull,sat,[.016,.711,-.474],[.144,.088,.028],.014,2);
  soft(hull,0x142128,[.016,.712,-.457],[.129,.072,.014],.009,1);
  for(let k=0;k<8;k++)rod(hull,0x81d0af,[-.033+k*.011,.695,-.448],[-.033+k*.011,.707,-.448],.003,.003,4,5);

  // Rear tray, club bags, straps and open forged-iron heads
  soft(hull,black,[0,.676,1.082],[.841,.082,.347],.051);
  soft(hull,rim,[0,.714,1.093],[.851,.032,.351],.045);
  soft(hull,black,[0,.838,.746],[1.054,.218,.193],.044);
  soft(hull,rim,[0,.95,.746],[1.066,.034,.202],.035);
  soft(hull,black,[0,.966,.745],[1.001,.012,.159],.034);
  for(const s of sides){
    const x=s*.213;
    rod(hull,rubber,[s*.382,.722,.925],[s*.382,1.176,.915],.018);
    line(hull,rubber,.018,[[s*.382,1.147,.915],[s*.346,1.19,.855],[s*.249,1.19,.811],
      [s*.089,1.19,.795],[0,1.19,.803]]);
    const bag=node(hull,[x,.721,1.077],[-.177,s*.039,s*.015]);
    const main=s===1?0x273650:0x17263b,face=s===1?0xf0f0ef:0x32415a;
    loft(bag,main,[[0,.217,.198],[.016,.244,.221],[.149,.237,.213],
      [.402,.249,.229],[.529,.243,.227],[.639,.256,.237],[.661,.246,.226]],0,20);
    soft(bag,navy,[0,.29,.097],[.206,.482,.129],.058);
    soft(bag,face,[0,.224,.128],[.185,.311,.083],.052);
    soft(bag,face,[0,.456,.12],[.177,.131,.073],.043,0,[0,0,-.144*s]);
    line(bag,0x87919b,.003,[[s*.087,.104,.158],[s*.089,.272,.16],[s*.076,.358,.16],
      [s*.015,.382,.161],[-s*.076,.363,.16]]);
    line(bag,0xb4bdc7,.0025,[[-s*.075,.449,.158],[s*.035,.421,.157],[s*.08,.411,.152]]);
    rod(bag,sat,[s*.018,.38,.161],[s*.017,.351,.175],.005,.004,2,6);
    rod(bag,sat,[-s*.055,.446,.16],[-s*.054,.415,.173],.005,.004,2,6);
    line(bag,black,.014,[[s*.105,.097,.019],[s*.164,.213,.04],[s*.171,.484,.028],[s*.111,.607,.013]],0,7);
    for(const [y,r,c,h] of [[.023,.121,black,.04],[.562,.129,black,.031],[.59,.128,main,.019],
      [.627,.13,s===1?linen:navy,.018],[.656,.131,black,.023]]){
      rod(bag,c,[0,y-h*.5,0],[0,y+h*.5,0],r,r,0,20);
    }
    ring(bag,0x434853,[0,.668,0],.121,.011,[pi/2,0,0],0,20);
    soft(bag,sat,[0,.561,.131],[.051,.039,.011],.006,2);
    soft(bag,black,[0,.561,.136],[.037,.021,.009],.004);
    for(let i=0;i<7;i++){
      const a=i*2*pi/7+.39*s,r=i===6?.027:.083,
        xx=cos(a)*r,zz=sin(a)*r,h=.762+[.02,.089,.009,.088,.13,.066,.175][i]+s*.011;
      const xx2=xx*1.41,zz2=zz*1.41;
      rod(bag,chrome,[xx,.661,zz],[xx2,h,zz2],.005,.007,2,8);
      rod(bag,black,[xx2,.957*h,zz2],[xx2,h-.012,zz2],.007,.008,1,8);
      const head=node(bag,[xx2,h,zz2],[.136,cos(a)*.67,Math.sign(xx)*.175]);
      const dir=xx<0?-1:1;
      rod(head,sat,[0,-.02,0],[dir*.011,.005,0],.007,.01,2,8);
      soft(head,chrome,[dir*.043,.008,0],[.086,.034,.024],.01,2,[.256,0,0],12);
      soft(head,0x606974,[dir*.046,.01,.012],[.064,.018,.009],.007,2,[.256,0,0],12);
      rod(head,chrome,[dir*.018,.003,.017],[dir*.073,.003,.017],.0025,.0025,2,5);
    }
  }
  // Seated driver, matching the golfer's cap, shoes, trousers and club shirt.
  const dx=-.264, driver=node(hull,[dx,0,0]),pant=0x293547;
  egg(driver,pant,[0,.929,.283],[.17,.109,.154],[],0,18);
  for(const s of sides){
    const x=.096*s;
    const thigh=node(driver,[x,.927,.276],[-1.714,.054*s,0]);
    loft(thigh,pant,[[-.094,.073,.102],[-.051,.16,.17],[.051,.185,.18],
      [.204,.169,.162],[.323,.138,.145],[.419,.136,.14],[.446,.106,.114],[.472,.064,.067]],0,16);
    const calf=node(driver,[.119*s,.879,-.125],[-2.831,0,0]);
    loft(calf,pant,[[-.045,.066,.071],[-.012,.133,.125],[.053,.14,.133],
      [.123,.132,.148,0,-.013],[.247,.113,.134,0,-.01],[.365,.098,.113],
      [.396,.106,.127,0,.001],[.407,.101,.121,0,.005],[.426,.107,.116]],0,16);
    const shoe=node(driver,[.119*s,.396,-.302],[.146,-.077*s,0]);
    loft(shoe,navy,[[-.041,.103,.25,0,-.026,.041],[-.029,.111,.285,0,-.036,.051],
      [-.015,.113,.29,0,-.036,.052]],0,20);
    loft(shoe,linen,[[-.016,.115,.287,0,-.036,.053],[.006,.113,.293,0,-.035,.051],
      [.033,.105,.271,0,-.032,.05],[.046,.102,.208,0,-.01,.047],
      [.079,.099,.149,0,.026,.046],[.096,.089,.111,0,.039,.043]],0,20);
    line(shoe,0xc0c0bd,.003,[[-.043,.033,-.109],[0,.044,-.1],[.043,.033,-.109]]);
  }
  loft(driver,linen,[[.986,.316,.25,0,.285],[1.021,.312,.258,0,.282]],0,20);
  soft(driver,sat,[0,1.005,.148],[.063,.036,.014],.006,2);
  loft(driver,teal,[[1.011,.303,.236,0,.284],[1.028,.326,.244,0,.277],[1.048,.335,.268,0,.273],
    [1.065,.333,.261,0,.271],[1.08,.345,.264,0,.269],[1.103,.332,.251,0,.263],
    [1.158,.337,.252,0,.259],[1.218,.352,.262,0,.256],[1.316,.395,.258,0,.232],
    [1.356,.422,.219,0,.237],[1.385,.413,.18,0,.249],[1.401,.333,.167,0,.247],
    [1.42,.206,.149,0,.25],[1.423,.124,.139,0,.251]],0,24);
  rod(driver,skin,[0,1.404,.247],[0,1.518,.206],.071,.058,0,18);
  loft(driver,0x0d4649,[[1.403,.212,.188,0,.236],[1.423,.186,.17,0,.236],[1.45,.155,.145,0,.23]]);
  for(const s of sides){
    egg(driver,teal,[s*.059,1.388,.151],[.038,.059,.011],[.32,s*.32,s*.55]);
  }
  rod(driver,0x0d4244,[0,1.276,.106],[0,1.392,.139],.009);
  for(let i=0;i<3;i++)egg(driver,0xc8cac4,[0,1.299+i*.03,.1+i*.008],[.004,.004,.004],[],0,8);
  const head=node(driver,[0,1.565,.179],[-.042,0,0]);
  loft(head,skin,[[-.114,.052,.082,0,-.047],[-.096,.099,.133,0,-.032],[-.075,.127,.148,0,-.024],
    [-.044,.143,.174,0,-.012],[-.014,.158,.185,0,-.002],[.012,.155,.184,0,.002],
    [.041,.157,.181,0,.004],[.065,.153,.177,0,.006],[.095,.132,.136,0,.002],[.117,.089,.116]],0,24);
  egg(head,hair,[0,.026,.04],[.086,.096,.082],[],0,18);
  egg(head,hair,[0,-.025,.069],[.069,.052,.041]);
  for(let i=0;i<11;i++){
    const a=pi*i/10;
    egg(head,hair,[.071*cos(a),-.029-.022*sin(a),.067*sin(a)+.028],[.015,.021,.022],[.4,0,-.28*cos(a)],0,8);
  }
  loft(head,skin,[[-.038,.029,.024,0,-.095],[-.028,.036,.031,0,-.098],[-.02,.024,.036,0,-.099],
    [.006,.02,.025,0,-.093],[.025,.016,.018,0,-.087]],0,12);
  for(const s of sides){
    egg(head,skin,[s*.078,-.01,.012],[.014,.03,.016],[.18,0,-s*.21]);
    egg(head,0x9b624c,[s*.084,-.01,.009],[.008,.018,.012]);
    egg(head,hair,[s*.07,.018,.001],[.013,.026,.02]);
    egg(head,hair,[s*.033,.022,-.085],[.025,.006,.007],[0,-s*.29,s*.05]);
    egg(head,0xeaceb8,[s*.033,.006,-.086],[.017,.005,.006],[0,-s*.22,0]);
    egg(head,0x322019,[s*.032,.007,-.091],[.005,.005,.004]);
  }
  line(head,0x803e32,.003,[[-.023,-.059,-.091],[0,-.061,-.099],[.023,-.059,-.091]]);
  loft(head,linen,[[.038,.183,.212,0,.008],[.052,.182,.216,0,.007],[.077,.177,.211,0,.009],
    [.101,.16,.194,0,.01],[.121,.122,.145,0,.012],[.133,.075,.097,0,.01],[.137,.029,.042]],0,24);
  egg(head,navy,[0,.043,-.114],[.091,.007,.075],[.078,0,0],0,18);
  egg(head,linen,[0,.048,-.114],[.092,.007,.076],[.078,0,0],0,18);
  egg(head,linen,[0,.137,.004],[.011,.005,.011]);
  for(const a of [-.99,0,.99,pi-.98,pi+.98,pi]){
    line(head,0xdedfdc,.0016,[[sin(a)*.091,.043,cos(a)*.107+.009],[sin(a)*.086,.084,cos(a)*.103+.009],
      [sin(a)*.059,.121,cos(a)*.073+.009],[0,.137,.004]],0,4,8);
  }
  // Inclined steering column with three spokes. Grip centers move with the wheel.
  const pivot=[dx,1.132,-.229], controls=node(body,pivot,[-.731,0,0]),wheel=node(controls);
  rod(driver,rubber,[0,.81,-.589],[0,1.132,-.229],.031,.02,0,14);
  rod(driver,rim,[0,.769,-.637],[0,.9,-.489],.048,.035);
  ring(wheel,black,[0,0,0],.17,.015,[0,0,0],0,44,10);
  rod(wheel,rim,[0,0,-.031],[0,0,.019],.05,.047,0,22);
  rod(wheel,rubber,[0,0,.019],[0,0,.028],.041,.039,0,22);
  for(const a of [.18,pi-.18,-pi/2]){
    rod(wheel,rubber,[0,0,0],[.17*cos(a),.17*sin(a),0],.027,.013,0,9);
    rod(wheel,sat,[.043*cos(a),.043*sin(a),.023],[.14*cos(a),.14*sin(a),.013],.005,.003,2,6);
  }
  const arms=[];
  for(const s of sides){
    const glove=s<0?linen:skin;
    const grip=node(wheel,[s*.161,.054,0],[.125,0,-s*.313]);
    egg(grip,glove,[s*.011,0,.018],[.038,.045,.04]);
    for(let i=0;i<4;i++)egg(grip,glove,[s*.002,.032-i*.019,-.012],[.028,.012,.017],[0,0,s*.14],0,8);
    egg(grip,glove,[-s*.023,.025,.015],[.014,.031,.016],[.375,0,s*.493],0,10);
    const upper=node(body), fore=node(body);
    loft(upper,skin,[[.133,.102,.103],[.18,.109,.109],[.251,.095,.105],[.318,.086,.084],[.341,.058,.062],
      [.35,.031,.036]],0,12);
    loft(upper,teal,[[-.054,.051,.056],[-.038,.105,.111],[0,.134,.139],[.043,.14,.136],
      [.105,.134,.127],[.159,.117,.123],[.175,.124,.12],[.187,.118,.119]],0,16);
    loft(upper,0x104746,[[.179,.122,.122],[.188,.12,.121]],0,16);
    loft(fore,skin,[[-.032,.042,.049],[-.017,.075,.071],[.005,.09,.087],[.09,.098,.092],
      [.17,.083,.08],[.282,.061,.056],[.331,.058,.056],[.343,.045,.046]],0,16);
    if(s<0){
      rod(fore,linen,[0,.29,0],[0,.352,0],.035,.034,0,12);
      rod(fore,navy,[0,.294,0],[0,.302,0],.036,.035,0,12);
    }
    batch(upper);batch(fore);
    arms.push({s,upper,fore,grip:vec([s*.173,.054,.042]),shoulder:vec([dx+s*.199,1.35,.245])});
  }
  batch(hull);batch(wheel);
  // Build one shared alloy and grooved tyre, in an axle-aligned coordinate system.
  const tire=new T.Group();
  loft(tire,rubber,[[-.096,.321,.321],[-.091,.371,.371],[-.08,.416,.416],[-.067,.442,.442],
    [-.049,.453,.453],[.049,.453,.453],[.067,.442,.442],[.08,.416,.416],
    [.091,.371,.371],[.096,.327,.327],[.095,.272,.272],[.088,.246,.246]],0,44);
  for(const a of [-.046,0,.046]){
    ring(tire,black,[0,a,0],.224,.0036,[pi/2,0,0],0,44,4);
  }
  for(const r of [.151,.18])ring(tire,0x353639,[0,r<.16?.095:.092,0],r,.002,[pi/2,0,0],0,40,4);
  for(let i=0;i<34;i++){
    const a=pi*i/17;
    for(const s of sides){
      const o=node(tire,[0,0,0],[0,a,0]);
      part(o,new T.BoxGeometry(.012,.061,.0041),0x1b1b1e,0,[.221,s*.037,0],[s*.31,0,s*.138]);
    }
  }
  rod(tire,black,[0,.089,0],[0,.098,0],.129,.129,0,34);
  rod(tire,rim,[0,.093,0],[0,.099,0],.098,.097,0,22);
  ring(tire,chrome,[0,.101,0],.122,.008,[pi/2,0,0],2,36);
  ring(tire,sat,[0,.1,0],.111,.005,[pi/2,0,0],2,36);
  for(let j=0;j<8;j++){
    const o=node(tire,[0,0,0],[0,j*pi/4,0]);
    const spoke=node(o,[0,0,0],[0,0,-pi/2]);
    loft(spoke,chrome,[[.025,.018,.023,-.113,0,.005],[.065,.017,.021,-.11,.008,.005],
      [.104,.015,.033,-.105,.016,.005],[.116,.016,.045,-.104,.018,.005]],2,8);
    if(!(j%2))rod(o,black,[.028,.116,0],[.028,.126,0],.005,.005,0,6);
  }
  rod(tire,sat,[0,.099,0],[0,.122,0],.04,.035,2,20);
  rod(tire,rubber,[0,.122,0],[0,.125,0],.021,.021,0,16);
  rod(tire,chrome,[0,.125,0],[0,.129,0],.014,.012,2,14);
  batch(tire);
  const axles=[];
  for(const s of sides)for(const z of [-.821,.821]){
    const hub=node(root,[s*.486,.227,z]), spin=node(hub),cover=tire.clone();
    cover.rotation.z=-s*pi/2;spin.add(cover);axles.push({s,hub,spin,front:z<0});
  }
  const dir=new V(),pole=new V(),elbow=new V(),wrist=new V(),temp=new V(),location=vec(pivot);
  function align(o,from,to,rest){
    o.position.copy(from);
    temp.subVectors(to,from);o.scale.y=temp.length()/rest;
    o.quaternion.setFromUnitVectors(up,temp.normalize());
  }
  // Two-bone analytic IK. The pole keeps the elbows relaxed and slightly out.
  function hold(angle){
    wheel.rotation.z=-angle*1.14;
    for(const {s,upper,fore,grip,shoulder} of arms){
      wrist.copy(grip).applyQuaternion(wheel.quaternion).applyQuaternion(controls.quaternion).add(location);
      dir.subVectors(wrist,shoulder);
      const d=dir.length(),a=.318,b=.333,x=(a*a+d*d-b*b)/(2*d);
      dir.multiplyScalar(1/d);pole.set(s*.41,-1,.18);
      pole.addScaledVector(dir,-pole.dot(dir)).normalize();
      elbow.copy(shoulder).addScaledVector(dir,x).addScaledVector(pole,Math.sqrt(Math.max(0,a*a-x*x)));
      align(upper,shoulder,elbow,a);align(fore,elbow,wrist,b);
    }
  }
  let angle=0,dist=0;
  function drive(speed=0,steer=0,dt=0){
    const moving=Math.min(1,Math.abs(speed)/4);
    dist+=dt*speed;
    angle+=(Math.max(-1,Math.min(1,steer))*.449-angle)*(1-Math.exp(-dt*12));
    const bend=Math.tan(angle)/1.642;
    for(const {s,hub,spin,front} of axles){
      const inner=1-s*.486*bend;
      if(front)hub.rotation.y=-Math.atan(1.642*bend/inner);
      spin.rotation.x=(spin.rotation.x-speed*dt*inner/(.227*Math.cos(hub.rotation.y)))%(2*pi);
    }
    body.position.y=moving*(.0031*sin(dist*3.1)+.0019*sin(dist*5.77));
    body.rotation.z=moving*(.026*angle+.0018*sin(dist*1.59));
    body.rotation.x=moving*.0025*sin(dist*2.52);
    hold(angle);
  }
  drive();
  return {root,drive};
};
})();
