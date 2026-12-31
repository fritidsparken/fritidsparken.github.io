// Drawings and all studies share the same ordered linework.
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
  const subjects=[...window.RitMotiv,...window.newDrawingSubjects,...window.RitExtraMotiv];
  const palms=['Sol','Hav','Bär'];

  async function prepare(lesson){
    return lesson.track?RitLinjer.prepare(lesson.id,lesson.track):lesson.paint;
  }
  // Keep the saved position for drawings whose numbered steps still line up.
  const reordered=new Set([
    'spoke','fladdermus','kanin','panda','elefant','uggla','dinosaurie','tiger',
    'drake','varg','delfin','pingvin','koala','orm','fenix','nyrit001',
    'nyrit002','nyrit005','nyrit006','nyrit007','nyrit008','nyrit009','nyrit010','nyrit012',
    'nyrit013','nyrit015','nyrit016','nyrit017','nyrit019','snigel','regnbage','sagofe'
  ]);
  const library=subjects.map((a,i)=>{
    const hint=a.hint||hints[i],name=a.name.toLocaleLowerCase('sv'),level=['','Lätt','Medel','Svårt'].indexOf(a.difficulty);
    const shared={id:a.id,title:a.name,category:a.subjectKind||'Djur',hint,isNew:!!a.isNew};
    const lineSteps=RitLinjer.plans.get(a.id);
    if(!lineSteps)throw new Error('Ritsteg saknas: '+a.id);
    const drawing={...shared,level,track:'rita',version:reordered.has(a.id)?3:2,steps:[
      ...lineSteps.map(({title,text},index)=>({title,text,get duration(){return Math.max(1750,RitLinjer.compile(a.id).times[index])}})),
      {title:'Färglägg bilden',text:'Nu är alla linjer klara. Färglägg din teckning med dina favoritfärger. Titta på färgerna i exemplet om du vill.',duration:3800}
    ]};
    const color={...shared,level:Math.max(2,level),track:'farg',steps:[
      {title:'Ta fram din teckning',text:'Ta fram din teckning. Se till att alla linjer är klara innan du börjar färglägga.',duration:1000},
      {title:'Välj din färgskala',choices:palms,text:s=>['Prova solens varma färger. Börja med ljusgult.','Prova havets kalla färger. Börja med ljust turkosblått.','Prova bärens rosa och lila färger. Börja med blekrosa.'][s[1]||0]+' Måla ett tunt lager.'},
      {title:'Hitta tre nyanser',text:s=>'Spara de ljusa partierna. Måla med '+['orange','blått','rosa'][s[1]||0]+' och välj en mörkare färg till skuggorna.'},
      {title:'Mjuka upp kanterna',text:'Prova korta streck där två nyanser möts. Tryck lite lättare nära det ljusa och låt färgerna smälta ihop.'}
    ]};
    const shadow={...shared,level:level===3?4:3,track:'ljus',steps:[
      {title:'Ta fram linjeteckningen',text:'Ta fram din linjeteckning. Titta på formen innan du börjar skugga.',duration:1000},
      {title:'Varifrån lyser solen?',choices:['Vänster','Höger'],text:s=>'Solen är uppe till '+(s[1]?'höger':'vänster')+'. Låt den sidan vara ljus. Skugga försiktigt på andra sidan.'},
      {title:'Skilj ljust från mörkt',text:'Låt den ljusa sidan vara nästan vit. Gör mitten grå och skuggan mörkare.'},
      {title:'Skapa djup',choices:['Mjukt ljus','Starkt ljus'],text:s=>s[3]?'Gör skuggan tydligare. Låt sidan som är vänd mot ljuset vara ljus.':'Mjuka upp skuggan. Låt den långsamt övergå i ljus.'}
    ]};
    return [drawing,color,shadow];
  });

  async function cover(canvas,lesson){
    if(!lesson.track){lesson.paint(canvas,lesson.steps.length-1,1,lesson.steps.map(()=>0));return}
    const draw=RitLinjer.prepare(lesson.id,'rita');
    draw(canvas,RitLinjer.plans.get(lesson.id).length,1,[]);
  }
  function outline(canvas,id){
    RitLinjer.prepare(id,'rita')(canvas,RitLinjer.plans.get(id).length-1,1,[]);
  }
  window.RitLektioner={prepare,cover,outline,library};
})();
