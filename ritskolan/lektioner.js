/* Each original motif has a line study, a palette study and a light study.
   The same geometry drives the guide, the practice layer and the references. */
(() => {
  'use strict';
  const hints = [
    'Låt nederkanten bölja som ett lakan i vinden.', 'Rita långa bågar från toppen till botten på pumpan.', 'Böj vingarna uppåt och låt kanterna forma små bågar.',
    'Se hur de spetsiga öronen sticker upp över huvudet.', 'Låt de mjuka öronen hänga på var sin sida om huvudet.', 'Jämför de långa öronen med det runda huvudet.',
    'Jämför vingarna. Vilka former hittar du på båda sidor?', 'Titta på de runda öronen och fälten runt ögonen.', 'Följ manen runt ansiktet med korta svängar.',
    'Jämför den yviga svansen med de smala benen.', 'Följ snabelns böj med två mjuka linjer.', 'Jämför de stora ögonen med den lilla näbben.',
    'Se hur skölden välver sig som en kulle över benen.', 'Jämför de små armarna med de stora fötterna.', 'Gör halsen lång och lämna plats för fläckarna.',
    'Låt manen falla mjukt längs halsen.', 'Titta på hur ränderna följer kroppens form.', 'Jämför de två vingarna. Hitta de spetsiga hörnen.',
    'Lägg märke till hur pälsen sticker ut vid kinderna.', 'Tänk på svansen som en solfjäder bakom kroppen.', 'Låt fenorna följa kroppens mjuka sväng.',
    'Titta på det ljusa fältet som sträcker sig ned över magen.', 'Jämför den stora nosen med de mindre ögonen.', 'Följ kroppen med fingret i luften innan du ritar svängarna.',
    'Låt de långa fjädrarna svänga som lågor.', 'Jämför kronbladen och hitta mitten av blomman.', 'Se hur taket sticker ut en liten bit utanför väggarna.',
    'Titta på hur fenorna sitter på var sin sida om raketen.', 'Jämför storleken på hjulen och titta på deras höjd.', 'Följ bågarna från toppen till kanten på paraplyet.',
    'Följ de tjocka grenarna ut mot de tunnare.', 'Se hur de två seglen lutar åt olika håll.', 'Följ de raka sidorna först och titta sedan på svansens svängar.',
    'Titta på de bulliga kinderna och de små tassarna.', 'Varva korta och långa taggar längs ryggen.', 'Låt pälsens olika fält följa ryggen och ansiktet.',
    'Låt den stora svansen böja sig in mot ryggen.', 'Lägg märke till att öronen är stora i jämförelse med nosen.', 'Följ ullens små bågar i stället för en rak kant.',
    'Se hur det ovala trynet sitter mitt i ansiktet.', 'Titta på den lilla vingen och de tunna benen.', 'Följ de böjda bakbenen och titta på hur tårna spretar.',
    'Jämför öronens rundning med tassarnas.', 'Följ de fjäderlika gälarna på båda sidor om huvudet.', 'Studera den trubbiga nosen och de korta benen.',
    'Titta på hur mungiporna svänger uppåt.', 'Jämför de ljusa ansiktsfälten med svansens breda ringar.', 'Låt de stora öronen bli breda nedtill och smala upptill.',
    'Lägg märke till de korta tassarna och den långa svansen.', 'Titta på den breda nosen och de rundade öronen.', 'Följ ringarna längs den långa svansen.',
    'Rita ullens mjuka krus längs halsen.', 'Titta på den mörka linjen från nosen mot pannan.', 'Jämför hålet i mitten med den stora ringen.',
    'Se hur glassen vilar på strutens raka sidor.', 'Följ locket runt glaset och titta på sugrörets lutning.', 'Låt glasyren snurra upp mot körsbäret.',
    'Se hur de korsade linjerna bildar små rutor.', 'Jämför pizzans rundning med de små runda bitarna på den.', 'Följ skalets båge och variera formerna på fyllningen.',
    'Titta på hur laxen böjer sig över riset.', 'Se hur bladen breder ut sig över bäret.', 'Jämför den stora kärnan med den yttre päronformen.'
  ];
  const subjects=[...window.RitMotiv,...window.newDrawingSubjects];
  const art=new Map();
  function load(id) {
    const n=RitBilder.indexOf(id),k=Math.floor(n/9);
    if(!art.has(k)){
      const img=new Image();
      const p=new Promise((resolve,reject)=>{
        img.onload=()=>resolve(img);
        img.onerror=()=>{art.delete(k);reject(new Error('Kunde inte läsa färgbilden.'))};
      });
      art.set(k,p);
      img.src='bilder-'+k+'.webp?v=1';
    }
    return art.get(k);
  }
  function tile(ctx,img,id){
    const n=RitBilder.indexOf(id);
    ctx.drawImage(img,n%3*372,Math.floor(n/3)%3*498,372,498,0,0,372,498);
  }
  const palms=['Sol','Hav','Bär'];
  const palettes=[[[68,33,27],[235,112,29],[255,243,156]],[[22,33,74],[31,149,184],[189,250,222]],[[62,24,80],[201,72,151],[255,208,184]]];
  function createLayer(){
    const c=document.createElement('canvas');c.width=372;c.height=498;return c;
  }
  function bounds(plan){
    let x1=372,x2=0,y1=498,y2=0;
    for(const group of plan.stages)for(const path of group)for(const p of path.points){
      x1=Math.min(x1,p.x);x2=Math.max(x2,p.x);y1=Math.min(y1,p.y);y2=Math.max(y2,p.y);
    }
    return {x1,x2,y1,y2,w:x2-x1,h:y2-y1};
  }
  function frame(canvas,b,margin=.88){
    const ctx=canvas.getContext('2d'),n=canvas.width;
    ctx.resetTransform();ctx.fillStyle='#fff';ctx.fillRect(0,0,n,n);
    const scale=margin*n/Math.max(b.w,b.h);
    ctx.setTransform(scale,0,0,scale,n/2-(b.x1+b.w/2)*scale,n/2-(b.y1+b.h/2)*scale);
    ctx.lineJoin=ctx.lineCap='round';
    return ctx;
  }
  function strokes(ctx,plan,index,progress=1,highlight=true){
    let tip;
    for(let k=0;k<=Math.min(index,3);k++){
      const group=plan.stages[k],active=k===index;
      let budget=group.reduce((sum,p)=>sum+p.length+21,0)*(active?progress:1);
      ctx.strokeStyle=active&&highlight?'#0068bf':'#223749';
      ctx.lineWidth=[3.35,2.7,2.25,1.9][k];
      for(const path of group){
        if(budget<=0)break;
        ctx.beginPath();
        tip=plan.tracePath(ctx,path,Math.min(path.length,budget));
        ctx.stroke();
        budget-=path.length+21;
      }
    }
    if(tip&&progress<1&&highlight){
      ctx.beginPath();ctx.arc(tip.x,tip.y,6,0,2*Math.PI);
      ctx.fillStyle='#ffae3c';ctx.fill();ctx.strokeStyle='#60351b';ctx.lineWidth=1.6;ctx.stroke();
    }
  }
  // Compute a few reusable value layers once when the pupil changes palette or light.
  function study(source,style,b,choice,contrast,phase){
    const canvas=createLayer(),ctx=canvas.getContext('2d'),pixels=ctx.createImageData(372,498),dst=pixels.data;
    const pal=palettes[choice];
    for(let i=0;i<dst.length;i+=4){
      if(!source[i+3])continue;
      const x=((i/4%372)-b.x1)/b.w,y=(Math.floor(i/1488)-b.y1)/b.h;
      const lum=(source[i]*.26+source[i+1]*.62+source[i+2]*.12)/255;
      const light=(choice===0?1-x:x)*.68+(1-y)*.32;
      dst[i+3]=source[i+3];
      if(style==='farg'){
        const v=phase===1?.79:phase===2?(lum<.36?.18:lum<.7?.54:.86):lum;
        const j=v<.5?0:1, t=v*2-j;
        for(let c=0;c<3;c++)dst[i+c]=pal[j][c]*(1-t)+pal[j+1][c]*t;
      }else{
        const shade=phase===1?(light>.56?.92:.62):phase===2?(light>.66?.92:light>.38?.65:.32):.51+(light-.5)*(contrast?1.12:.72)+(lum-.5)*.64;
        dst[i]=shade*244;dst[i+1]=shade*250;dst[i+2]=shade*248+6;
      }
    }
    ctx.putImageData(pixels,0,0);return canvas;
  }
  function sun(ctx,b,side){
    const x=side?b.x2:b.x1,y=b.y1-18;
    ctx.save();ctx.translate(x,y);ctx.strokeStyle='#b8730c';ctx.lineWidth=2.5;
    ctx.beginPath();ctx.arc(0,0,9,0,2*Math.PI);ctx.fillStyle='#ffd151';ctx.fill();ctx.stroke();
    for(let i=0;i<8;i++){ctx.rotate(Math.PI/4);ctx.beginPath();ctx.moveTo(13,0);ctx.lineTo(17,0);ctx.stroke()}
    ctx.restore();
  }
  async function prepare(lesson){
    const {id,track}=lesson;
    if(!track)return lesson.paint;
    const plan=readDrawingPlan(id),b=bounds(plan),pic=createLayer(),pctx=pic.getContext('2d');
    tile(pctx,await load(id),id);
    const original=pctx.getImageData(0,0,372,498).data;
    const layers=new Map();
    function layer(n,choices){
      const choice=choices[1]||0,contrast=choices[3]||0;
      const key=[n,choice,contrast].join('-');
      if(!layers.has(key))layers.set(key,study(original,track,b,choice,contrast,n));
      return layers.get(key);
    }
    return function(canvas,index,progress,choices){
      const ctx=frame(canvas,b,track==='ljus'?.76:.88);
      if(track==='rita'&&index<4){strokes(ctx,plan,index,progress);return}
      if(track!=='rita'&&index===0){
        const t=progress*4,band=Math.min(3,Math.floor(t));
        strokes(ctx,plan,band,t-band);return;
      }
      if(track==='ljus')sun(ctx,b,choices[1]);
      if(track==='rita'||index===1)strokes(ctx,plan,3,1,false);
      else ctx.drawImage(layer(index-1,choices),0,0);
      ctx.save();
      const left=b.x1-4,top=b.y1-4,width=b.w+8,height=b.h+8;
      ctx.beginPath();
      if(track==='ljus')ctx.rect(choices[1]?left+width*(1-progress):left,top,width*progress,height);
      else ctx.rect(left,top,width,height*progress);
      ctx.clip();
      ctx.drawImage(track==='rita'?pic:layer(index,choices),0,0);
      ctx.restore();
      if(track!=='rita'){
        ctx.globalAlpha=index===3?.34:.76;
        strokes(ctx,plan,3,1,false);ctx.globalAlpha=1;
      }
    };
  }
  const library=subjects.map((a,i)=>{
    const hint=hints[i],name=a.name.toLocaleLowerCase('sv'),level=['','Lätt','Medel','Svårt'].indexOf(a.difficulty);
    const shared={id:a.id,title:a.name,category:a.subjectKind||'Djur',hint};
    const drawing={...shared,level,track:'rita',steps:[
      {title:'Börja med formen',text:'Rita '+a.article+' '+name+' med lätta streck. Följ den blå linjen och lämna luft runt bilden.'},
      {title:'Hitta de mindre formerna',text:hint+' Fortsätt med de blå strecken.'},
      {title:'Titta nära',text:'Välj en av de nya blå linjerna. Var börjar den? Rita ett streck i taget, från stort till smått.'},
      {title:'Lägg till detaljer',text:'Gör de sista små strecken med lätt hand. Vilken detalj vill du lägga till själv?'},
      {title:'Ge bilden färg',text:'Börja med den ljusaste färgen. Lägg på flera tunna lager och spara några vita blänk.'}
    ]};
    const color={...shared,level:Math.max(2,level),track:'farg',steps:[
      {title:'Gör en lätt skiss',text:'Rita av konturerna eller använd din teckning av '+a.article+' '+name+'. '+hint,duration:11500},
      {title:'Välj din färgskala',choices:palms,text:s=>['Prova solens varma färger. Börja med ljusgult.','Prova havets kalla färger. Börja med ljus turkos.','Prova bärens rosa och lila färger. Börja med blekrosa.'][s[1]||0]+' Måla ett tunt lager.'},
      {title:'Hitta tre nyanser',text:s=>'Låt de ljusa partierna vara kvar. Fyll i mellantonen med '+['orange','blått','rosa'][s[1]||0]+' och välj en mörk färg för de små detaljerna.'},
      {title:'Mjuka upp kanterna',text:'Prova korta streck där två nyanser möts. Tryck lite lättare nära det ljusa och låt färgerna smälta ihop.'}
    ]};
    const shadow={...shared,level:level===3?4:3,track:'ljus',steps:[
      {title:'Hitta formen',text:'Skissa med svag blyerts eller använd din teckning av '+a.article+' '+name+'. '+hint,duration:11500},
      {title:'Varifrån lyser solen?',choices:['Vänster','Höger'],text:s=>'Solen är uppe till '+(s[1]?'höger':'vänster')+'. Låt den sidan vara ljus. Skugga försiktigt på andra sidan.'},
      {title:'Skilj ljust från mörkt',text:'Dela bilden i tre toner. Låt det ljusa vara vitt, dra tunna streck i mitten och tätare streck i skuggan.'},
      {title:'Skapa djup',choices:['Mjukt ljus','Starkt ljus'],text:s=>s[3]?'Gör skuggan tydligare med ett lager korsande streck. Sudda fram ett ljust blänk mot solen.':'Bygg upp skuggan i tunna lager. Låt den långsamt övergå i ljus med allt svagare streck.'}
    ]};
    return [drawing,color,shadow];
  });
  async function cover(canvas,lesson){
    if(!lesson.track){lesson.paint(canvas,lesson.steps.length-1,1,lesson.steps.map(()=>0));return}
    const img=await load(lesson.id);
    const b=bounds(readDrawingPlan(lesson.id));
    const ctx=frame(canvas,b,.9);
    tile(ctx,img,lesson.id);
  }
  function outline(canvas,id){
    const plan=readDrawingPlan(id);
    strokes(frame(canvas,bounds(plan)),plan,3,1,false);
  }
  window.RitLektioner={prepare,cover,outline,library};
})();
