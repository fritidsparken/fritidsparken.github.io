/* Ritskolan. Egna lektioner i koordinaterna 0–320. Varje streck har ett
   ritsteg och kan få ett annat djup i den färdiga bilden. */
(() => {
  'use strict';
  const courses = [], ink = '#203849', blue = '#086ac3', white = '#fff', rose = '#fc9485';
  const geometry = new Map();
  function shape(d) {
    if (!geometry.has(d)) {
      const curve = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      curve.setAttribute('d', d);
      geometry.set(d, {path:new Path2D(d), curve, length:curve.getTotalLength()});
    }
    return geometry.get(d);
  }
  function line(d, fill=null, w=4, color=ink, z=0) { return {d,fill,w,color,z}; }
  const lines = (paths,w=4,color=ink,z=0) => paths.map(d=>line(d,null,w,color,z));
  const flat = (d,fill,z=0) => line(d,fill,0,null,z);
  const solid = (d,fill=ink,z=0) => ({...flat(d,fill,z), early:true});
  const oval = (x,y,a,b=a) => 'M'+(x-a)+' '+y+'a'+a+' '+b+' 0 1 1 '+(2*a)+' 0a'+a+' '+b+' 0 1 1 '+(-2*a)+' 0Z';
  const dot = (x,y,r=5,color=ink,z=0) => solid(oval(x,y,r),color,z);
  const box = (x,y,w,h) => 'M'+x+' '+y+'h'+w+'v'+h+'h'+(-w)+'Z';
  const eye = (x,y,r=9) => [dot(x,y,r),dot(x-r*.28,y-r*.32,r*.31,white)];
  const sparkle = (x,y,r=10) => 'M'+x+' '+(y-r)+'q0 '+r+' '+r+' '+r+'q-'+r+' 0 -'+r+' '+r+'q0 -'+r+' -'+r+' -'+r+'q'+r+' 0 '+r+' -'+r+'Z';
  const ramp = (from,to,a=30,b=290) => ctx => {
    const g=ctx.createLinearGradient(0,a,0,b);g.addColorStop(0,from);g.addColorStop(1,to);return g;
  };
  const helper = d => ({...line(d,null,2.1,'#768da4',-4),guide:true});
  const step = (title,text,choices) => choices ? {title,text,choices} : {title,text};
  const choice = (i,answers) => s => answers[(s && s[i]) || 0] || answers[0];
  const clamp = f => Math.min(1,Math.max(0,f));

  function render(canvas,items,end,index,f) {
    const ctx = canvas.getContext('2d');
    ctx.save();
    ctx.setTransform(canvas.width/320,0,0,canvas.height/320,0,0);
    ctx.lineJoin = ctx.lineCap = 'round';
    ctx.fillStyle = white;
    ctx.fillRect(0,0,320,320);
    let point;
    function draw(painted) {
      for (const p of items) {
        if(p.step>index || (painted && p.guide)) continue;
        const active = !painted && index===p.step;
        if(!painted && !p.early && !p.w) continue;
        const t = active && f<1 ? clamp((f-p.start)/p.time) : 1;
        if(t===0) continue;
        const {curve,length,path}=p.geom;
        const live = t<1;
        const color = active ? blue : painted || p.guide ? p.color : ink;
        if(live) {
          point = curve.getPointAtLength(length*t);
          ctx.setLineDash([t*length, length+1]);
        } else if(p.guide) ctx.setLineDash([4,5]);
        if(!live && p.fill && (painted || p.early || (p.step>0 && p.d.endsWith('Z')))) {
          ctx.fillStyle = painted ? (typeof p.fill==='function' ? p.fill(ctx) : p.fill)
            : !p.early || p.fill===white ? white : active ? blue : ink;
          ctx.fill(path);
        }
        if(p.w || live) {
          ctx.lineWidth=p.w || 2.8;
          ctx.strokeStyle=color || blue;
          ctx.stroke(path);
        }
        if(live || p.guide) ctx.setLineDash([]);
      }
    }
    function tip(x,y) {
      ctx.beginPath();ctx.arc(x,y,6,0,Math.PI*2);
      ctx.fillStyle='#ffae3c';ctx.fill();ctx.strokeStyle='#71380a';ctx.lineWidth=1.5;ctx.stroke();
    }
    if(index!==end || f<1) draw(false);
    if(index===end && f>0) {
      ctx.save();
      // A broad brush sweeps back and forth without modifying the learner's canvas.
      if(f<1) {
        const row=Math.floor(8*f), part=8*f-row;
        const x=row%2 ? 320*(1-part) : 320*part, y=row*40+20;
        ctx.beginPath();
        ctx.rect(0,0,320,40*row);
        if(row%2) ctx.rect(x,40*row,320-x,40);
        else ctx.rect(0,40*row,x,40);
        ctx.moveTo(x+20,y);
        ctx.arc(x,y,20,0,2*Math.PI);
        ctx.clip();
        ctx.fillStyle=white;
        ctx.fillRect(0,0,320,320);
        point={x,y};
      }
      draw(true);
      ctx.restore();
    }
    if(point) tip(point.x,point.y);
    ctx.restore();
  }

  function add(id,title,level,category,steps,make) {
    let lastKey,items;
    courses.push({id:'kurs-'+id,title,level,category,steps,paint(canvas,index,f,selections=[]){
      const picks = steps.map((s,i)=>s.choices?.[selections?.[i]] ? Number(selections[i]) : 0);
      const key = picks.join(',');
      if(key!==lastKey){
        items=make(picks).flatMap((set,step)=>{
          const paths=set.flat(Infinity).filter(Boolean).map(p=>({...p,step,geom:shape(p.d)}));
          let total=0;
          for(const p of paths){
            p.start=total;
            p.time=(p.w || p.early) ? 42+p.geom.length : 0;
            total+=p.time;
          }
          for(const p of paths){p.start/=total||1;p.time=(p.time/(total||1))||1}
          return paths;
        }).sort((a,b)=>a.z-b.z);
        lastKey=key;
      }
      render(canvas,items,steps.length-1,index,clamp(f));
    }});
  }

  add('katt','Katt',1,'Djur',[
    step('Huvudet','Rita en bred oval. Lämna plats för öronen ovanför huvudet.'),
    step('Spetsiga öron','Rita två mjuka trianglar på huvudet. Gör en mindre triangel i varje öra.'),
    step('Hur känner sig katten?',choice(2,[
      'Rita två små kullar som ögon. Gör en nos med ett leende under.',
      'Böj ögonen nedåt som två skålar. Gör en liten mun under nosen.',
      'Gör ögonen stora och runda. Rita ett litet O under nosen.'
    ]),['Glad','Sömnig','Förvånad']),
    step('Morrhår och ränder','Dra tre morrhår från varje kind. Gör tre korta, tjocka streck på pannan.'),
    step('Färglägg pälsen',choice(4,['Välj orange med roströda ränder.','Prova ljuslila med mörklila ränder.','Gör katten himmelsblå med mörkblå ränder.']),['Orange','Lila','Blå'])
  ],s=>{
    const fur=['#ffb765','#c5a6f7','#87c9f8'][s[4]],stripe=['#d56323','#875ec2','#3788bd'][s[4]];
    const faces=[
      lines(['M103 178Q116 156 129 178','M191 178Q204 156 217 178']),
      lines(['M102 172Q116 189 130 172','M190 172Q204 189 218 172']),
      [eye(116,174,13),eye(204,174,13)]
    ];
    return [
      [line('M160 109C218 109 254 138 254 185C254 229 216 252 160 252C104 252 66 229 66 185C66 138 102 109 160 109Z',fur,4.6)],
      [line('M77 143Q71 70 83 67Q91 62 129 113',fur,4.6,ink,-1),line('M243 143Q249 70 237 67Q229 62 191 113',fur,4.6,ink,-1),
        line('M89 118L88 87L111 112Z',rose),line('M231 118L232 87L209 112Z',rose)],
      [faces[s[2]],solid('M151 187Q160 183 169 187Q172 191 160 198Q148 191 151 187Z'),
        [lines(['M160 196Q153 212 141 201','M160 196Q167 212 179 201']),line('M152 204Q160 209 168 204'),line(oval(160,212,8,9),rose)][s[2]],
        flat(oval(105,198,13,7),'#f98381'),flat(oval(215,198,13,7),'#f98381')],
      [lines(['M89 191L32 178','M89 199L28 202','M92 207L40 227','M231 191L288 178','M231 199L292 202','M228 207L280 227'],3.6),
        lines(['M134 122L138 136','M160 119L160 140','M186 122L182 136'],7,stripe)]
    ];
  });

  add('glass','Glasstrut',1,'Saker',[
    step('Struten','Rita en stor triangel med spetsen nedåt. Lämna plats för en stor glasskula ovanför.'),
    step('Våffelrutor','Dra sneda streck åt ena hållet. Korsa dem med nya streck från andra hållet.'),
    step('En kula glass','Rita en stor båge över struten. Gör små vågor längs kanten, som om glassen smälter.'),
    step('Välj något gott',choice(3,['Rita ett runt körsbär med en böjd stjälk.','Lägg korta streck åt olika håll på glassen.','Gör ett hjärta med två kullar och en spets.']),['Körsbär','Strössel','Hjärta']),
    step('Välj smak',choice(4,['Gör glassen rosa som jordgubbar.','Prova mintgrönt med mörkare kanter.','Färga glassen lila som blåbärsglass.']),['Jordgubb','Mint','Blåbär'])
  ],s=>{
    const scoop=[['#ffb1c7','#fa7591'],['#b4f7d8','#47cfa6'],['#cdc7ff','#937be9']][s[4]];
    return [
      [line('M92 153L160 286L228 153Z','#ffcf7e',4.5)],
      [lines(['M172 154L212 184','M133 154L201 205','M95 154L191 226','M115 198L180 247','M139 245L169 268','M108 184L148 154','M119 205L187 154','M129 226L225 154','M140 247L205 198','M151 268L181 245'],2.7,'#ad632b')],
      [line('M80 144C80 50 240 50 240 144C258 166 221 184 210 163C203 196 168 184 171 164Q153 189 135 164C111 189 105 165 103 164C81 179 65 153 80 144Z',ramp(...scoop,80,183),4.5),
        flat('M98 125Q109 90 144 94Q149 105 132 108Q118 109 110 126Q99 133 98 125', '#ffffff99')],
      [[[line(oval(160,62,20),'#fa4c5f'),line('M160 52Q154 26 181 22',null,4,'#236349'),dot(151,57,4,white)],
        ['M110 109l9 5','M147 91l2 9','M192 104l10 -5','M201 135l10 3','M155 133l7 8','M110 146l-5 -7','M172 116l8 -5','M134 122l6 -5'].map((d,i)=>line(d,null,6,['#5a43b1','#fff7ad','#e64d4d','#037a7a'][i%4])),
        line('M160 143C104 111 149 88 160 111C175 86 215 111 160 143Z','#fc405b',3)][s[3]]]
    ];
  });

  add('fisk','Korallfisk',1,'Djur',[
    step('En oval i vattnet','Rita en liggande oval lite till vänster. Spara plats åt stjärten.'),
    step('Två fenor','Rita en triangel på höger sida. Gör sedan en mindre fena på ryggen.'),
    step('Öga och mun','Gör ett mörkt öga med en liten vit fläck. Rita ett leende nära kanten.'),
    step('Mönster',choice(3,['Dra böjda ränder från rygg till mage.','Rita prickar i olika storlekar.']),['Ränder','Prickar']),
    step('Bubblor','Rita tre bubblor ovanför munnen. Låt dem bli större för varje bubbla.'),
    step('Under ytan',choice(5,['Måla fisken orange. Låt fenorna bli lite mörkare.','Välj turkos med blå fenor.']),['Orange','Turkos'])
  ],s=>{
    const fin=s[5]?'#3095df':'#f46b51';
    return [
      [line(oval(138,172,99,66),s[5]?'#69e6cb':'#ffb755',4.7)],
      [line('M227 151L287 110Q267 174 288 231L226 202',fin,4.5,ink,-1),line('M106 111Q151 61 197 72L183 115',fin,4.5,ink,-1)],
      [eye(90,158,14),line('M49 201Q74 207 79 188'),flat(oval(101,185,12,7),rose)],
      [s[3]?[line(oval(146,143,14),white,3),line(oval(178,184,20),white,3),line(oval(132,207,9),white,3),line(oval(206,153,9),white,3)]:
        [line('M132 106Q107 171 132 238L153 237Q127 174 154 107Z',white,3),line('M180 112Q155 177 180 232L197 225Q182 172 198 119Z',white,3)]],
      [[ [47,127,7],[66,97,11],[43,61,17] ].map(([x,y,r])=>line(oval(x,y,r),'#b2edff',2.8,'#216792'))]
    ];
  });

  add('raket','Månraket',2,'Saker',[
    step('Raketens kropp','Börja i toppen. Låt två långa bågar gå utåt och sedan inåt. Stäng formen med ett streck.'),
    step('Nos och motor','Gör en böjd linje under spetsen. Rita motorn som en liten kjol längst ner.'),
    step('Styrfenor','Låt fenorna växa ut från sidorna. Titta på avståndet till mitten så de blir ungefär lika stora.'),
    step('Fönstret','Rita två cirklar med samma mittpunkt. Lämna en liten vit båge som blänk i glaset.'),
    step('Full fart','Rita en spetsig låga under motorn. Lägg till korta fartstreck och stjärnor på sidorna.'),
    step('Välj färg',choice(5,['Måla nosen och fenorna röda. Gör elden gul och orange.','Gör fenorna gröna. Måla mitten av lågan ljusgul.']),['Röd','Grön'])
  ],s=>{
    const col=s[5]?'#23b180':'#f3594b';
    return [
      [line('M160 24C97 74 105 165 123 207H197C215 165 223 74 160 24Z',ramp('#fff','#b9e2f5',60,208))],
      [line('M125 71Q160 60 195 71Q180 40 160 24Q138 42 125 71Z',col,3.8),line('M139 207L130 227H190L181 207Z','#657792')],
      [line('M113 138Q71 161 80 218Q97 200 122 199',col,4,ink,-1),line('M207 138Q249 161 240 218Q223 200 198 199',col,4,ink,-1)],
      [line(oval(160,121,32),'#7a9ac2'),line(oval(160,121,23),'#78ecff',3),line('M145 120Q147 109 157 107',null,5,white),
        lines(['M142 185H178','M150 194H170'],3,'#62829f')],
      [line('M138 227Q127 248 146 274L147 262L160 298L173 262L174 274Q193 248 182 227Z','#fc8239',3.3,ink,-1),
        flat('M160 275Q141 244 160 235Q179 244 160 275','#fff89a'),
        lines(['M68 113V144','M99 236V258','M249 144V159','M213 228V264'],3,'#79a3c4'),
        [[62,69,18],[246,82,11],[219,40,8],[42,194,10],[269,217,14]].map(([x,y,r])=>line(sparkle(x,y,r),'#ffd857',2.4))]
    ];
  });

  add('uggla','Nattuggla',2,'Djur',[
    step('Kropp och öron','Rita ett stort U. Förbind ändarna med två tofsar och en båge mellan dem.'),
    step('Runda ögon','Rita två lika stora cirklar bredvid varandra. Mörka pupiller och vita ljusprickar ger liv åt blicken.'),
    step('Näbb och vingar','Sätt en liten spets mellan ögonen. Låt vingarna följa kroppens ytterkant.'),
    step('Mjuka fjädrar','Rita små U i rader. Placera nästa rad mitt emellan fjädrarna ovanför.'),
    step('Sitt på en gren','Rita en lutande gren under ugglan. Sätt tre böjda klor på varje sida.'),
    step('Fjäderdräkt',choice(5,['Välj gulbrunt till kroppen och mörkbrunt till vingarna.','Gör kroppen lavendellila med mörkare vingar.']),['Brun','Lila'])
  ],s=>{
    const wing=s[5]?'#8265be':'#925136';
    return [
      [line('M68 65C52 161 44 248 160 247C276 248 268 161 252 65L207 88Q160 67 113 88Z',s[5]?'#c7abf4':'#e0a154'),
        flat('M102 170Q160 193 218 170L211 231Q160 259 109 231Z','#fff2db')],
      [[117,203].map(x=>[line(oval(x,137,42),'#fff8dd',3.5),eye(x,139,23),dot(x+7,146,3,white)])],
      [line('M148 155Q160 146 172 155L160 173Z','#ff9733',3),line('M61 157Q106 175 96 233Q60 216 61 157Z',wing,3),line('M259 157Q214 175 224 233Q260 216 259 157Z',wing,3)],
      [Array.from({length:3},(_,j)=>Array.from({length:4-j},(_,i)=>line('M'+(114+12*j+24*i)+' '+(184+j*17)+'q10 14 20 0',null,3,wing)))],
      [line('M30 245L287 225L282 245L34 264Z','#ac744c',4,ink,-2),
        [111,188].map(x=>[0,10,20].map(o=>line('M'+(x+o)+' 241q0 -13 9 -3v12q-6 10 -9 0Z','#ffae44',2.6))),
        line('M249 227Q259 189 286 193Q286 219 249 227Z','#67c396',3,ink,-1)]
    ];
  });

  add('monster','Mitt monster',2,'Figurer',[
    step('Som en böna','Rita en böljande potatisform. Formen får vara hur knasig som helst.'),
    step('En egen blick',choice(1,['Låt ett stort runt öga fylla övre delen av ansiktet.','Rita två runda ögon och låt dem titta åt sidan.','Gör tre ögon. Gör det i mitten lite större.']),['Ett öga','Två ögon','Tre ögon']),
    step('Visa tänderna','Böj munnen till ett brett leende. Lägg till en liten huggtand på varje sida.'),
    step('Händer och fötter','Rita korta armar som vinkar. Gör två platta fötter, ungefär lika stora som varandra.'),
    step('Frisyr',choice(4,['Rita ett böjt horn på varje sida av huvudet.','Gör två mjuka antenner med varsin boll längst upp.']),['Horn','Antenner']),
    step('Hud och fläckar',choice(5,['Prova turkos päls och mörkare fläckar.','Ge monstret rosa päls och röda kinder.']),['Turkos','Rosa'])
  ],s=>{
    const fur=s[5]?'#ff8eaf':'#54dabc',dark=s[5]?'#db426e':'#229e96';
    return [
      [line('M158 66C239 53 239 122 261 181C282 248 201 253 157 246C60 259 45 221 66 161C86 119 74 65 158 66Z',fur)],
      [[[ [160,130,43] ],[[124,130,34],[196,130,34]],[[109,142,22],[160,119,30],[211,142,22]]][s[1]].map(([x,y,r])=>[line(oval(x,y,r),white,3),eye(x-r*.16,y,r*.54)])],
      [line('M113 183Q160 192 207 183C198 234 125 234 113 183Z','#79335a',3),
        line('M124 185L134 202L143 187Z',white,2),line('M176 187L185 202L196 185Z',white,2),
        flat('M139 216Q160 199 181 216Q160 224 139 216Z',rose),flat(oval(92,179,12,8),dark),flat(oval(225,179,12,8),dark)],
      [line('M67 165Q38 164 37 139C35 126 12 135 22 161Q39 192 58 193',fur,4,ink,-1),
        line('M249 146Q269 151 279 119C288 101 309 124 290 150Q276 171 258 174',fur,4,ink,-1),
        line('M108 246Q69 276 96 277H133L134 246',dark,4,ink,-1),line('M208 245Q247 276 220 277H183L182 247',dark,4,ink,-1)],
      [s[4]?[lines(['M128 79Q110 41 82 44','M186 70Q201 32 235 39'],4,ink,-1),line(oval(82,44,13),'#ffbc46'),line(oval(235,39,13),'#ffbc46')]:
        [line('M86 106Q55 80 80 35Q86 68 122 71','#ffd263',4,ink,-1),line('M200 71Q236 68 242 35Q267 80 233 106','#ffd263',4,ink,-1)]]
    ];
  });

  add('klot','Ljus och skugga',3,'Teknik',[
    step('Från cirkel till klot','Skissa en stor cirkel. Prova att röra hela armen när du drar linjen.'),
    step('Varifrån kommer ljuset?','Tänk dig en lampa uppe till vänster. Markera en liten ljus fläck på klotet med tunn blyerts.'),
    step('Skuggan på bordet','Ljuset faller snett ner till höger. Rita en låg, lång skugga åt det hållet, precis under klotet.'),
    step('Skuggan på klotet','Lägg böjda streck längs högerkanten. Tänk på hur en apelsin böjer sig.'),
    step('Bygg upp mörkret','Lägg kortare streck på tvären där skuggan är mörkast. När strecken korsas kallas det korsskraffering.'),
    step('Mjuka upp kanterna',choice(5,['Skugga med sidan av blyertspennan. Låt ljusfläcken vara vit.','Byt till en blå penna. Tryck lätt nära ljuset och hårdare i skuggan.','Prova med en röd penna. Spara en ljus kant längst ner där bordet kastar tillbaka lite ljus.']),['Blyerts','Blå','Röd'])
  ],s=>{
    const shades=[['#d2dbe2','#708297','#223044','#718394'],['#80dfff','#2888ca','#123469','#658bd0'],['#ffac80','#eb5542','#8a2338','#eb8081']][s[5]];
    const ball=ctx=>{
      const g=ctx.createRadialGradient(99,107,0,124,134,126);
      ['#fff',...shades].forEach((col,i)=>g.addColorStop([0,.31,.59,.79,1][i],col));
      return g;
    };
    return [
      [line(oval(137,154,96),ball,2.4,'#314055')],
      [helper(oval(95,108,16,12)),helper('M25 35L59 69L48 67'),helper('M59 69L57 57'),flat(oval(95,108,11,8),'#ffffff93')],
      [line('M75 228C21 261 272 286 299 248Q307 229 206 222',ctx=>{
        const g=ctx.createLinearGradient(128,235,294,255);g.addColorStop(0,'#2d4056');g.addColorStop(1,'#e1e9ed');return g;
      },1,'#bac3cf',-1)],
      [Array.from({length:10},(_,i)=>line('M'+(218-4*i)+' '+(111+3*i)+'Q'+(256-4*i)+' '+(206-4*i)+' '+(141-5*i)+' '+(240-3*i),null,1.9,'#0e305342'))],
      [Array.from({length:8},(_,i)=>line('M'+(216-i*10)+' '+(178+i*8)+'q-10 -25 -33 -30',null,1.8,'#0e30534a'))]
    ];
  });

  add('vag','Vägen mot horisonten',3,'Teknik',[
    step('Horisonten','Dra ett vågrätt streck där mark och himmel möts. Sätt en liten punkt i mitten. Det är flyktpunkten.'),
    step('En väg försvinner','Dra två raka linjer från flyktpunkten mot de nedre hörnen. Vägen ser ut att bli smalare ju längre bort den är.'),
    step('Mittlinjen','Rita korta streck nära flyktpunkten. Gör dem längre, bredare och glesare ju närmare dig du kommer.'),
    step('En rad stolpar','Sätt en hög stolpe nära dig. Låt topparna följa hjälplinjen mot flyktpunkten. Håll alla stolpar lodräta.'),
    step('Kullar och sol','Rita böljande kullar bakom vägen. Placera en låg sol strax ovanför en av kullarna.'),
    step('Tid på dagen',choice(5,['Prova en blålila himmel som tonar ut i rosa vid horisonten.','Gör himlen klarblå och gräset grönt. Gör gräset ljusare i fjärran.']),['Kväll','Dag'])
  ],s=>{
    const day=s[5],ground=day?'#44987d':'#564f82',pole=day?'#324861':'#392f56';
    return [
      [line('M20 143H300',null,2.3,pole,-1),dot(160,143,3),flat(box(20,143,280,145),ramp(day?'#bada8c':'#f29586',ground,143,280),-2)],
      [line('M37 288L160 143L283 288',ramp(day?'#8f9eae':'#9a799f',day?'#425d75':'#36305f',143,288),3.2,pole)],
      [[[150,4,1],[158,7,1.4],[171,11,2],[191,17,3.8],[223,23,5.5],[266,22,8]].map(([y,h,w])=>line('M160 '+y+'v'+h,null,w,white))],
      [helper('M35 49L160 143'),[35,80,109,128,140].map(x=>{
        const t=(160-x)/125, top=143-94*t;
        return [line('M'+x+' '+top+'v'+(207*t),null,2+4*t,pole),
          line('M'+(x-10*t)+' '+(top+16*t)+'l'+(25*t)+' '+(10*t),null,1.6+3*t,pole)];
      }),line('M35 54Q48 98 80 86Q88 114 109 107Q119 128 128 121Q131 135 140 135',null,1.7,pole)],
      [flat(box(20,29,280,114),ramp(day?'#56baff':'#68529a',day?'#fff5ce':'#ffc097',29,143),-6),
        line('M20 143V110Q75 77 161 143Q252 61 300 108V143',day?'#75b69b':'#986595',2.2,ground,-3),
        line(oval(215,75,27),'#ffdf87',2.4,'#ffb347',-5)]
    ];
  });

  add('stuga','Stuga i 3D',3,'Saker',[
    step('Husets gavel','Rita en fyrkant med ett spetsigt tak. Lägg formen lite till vänster för att få plats med husets långsida.'),
    step('Skapa djup','Dra tre lika långa sneda linjer åt höger från hörnen. Låt dem luta lika mycket. Koppla ihop deras ändar.'),
    step('Dörr och vindsfönster','Placera dörren rakt under takets spets. Rita ett runt vindsfönster ovanför.'),
    step('Fönster längs sidan','Rita två fönster på långsidan. Låt överkanten och underkanten luta lika mycket som taket.'),
    step('Takpannor','Dela taket i rader som följer taknocken. Lägg till kortare linjer som lutar åt andra hållet.'),
    step('En sida i skugga',choice(5,['Måla stugan röd. Gör högra väggen mörkare än gaveln.','Måla gaveln solgul. Använd ockragult där huset ligger i skugga.']),['Röd','Gul'])
  ],s=>{
    const w=2.8;
    return [
      [line('M32 263V155L99 87L166 155V263Z',s[5]?'#ffde81':'#ee7663',3.6)],
      [lines(['M99 87L211 42','M166 155L278 110','M166 263L278 218'],3.6),
        line('M211 42L278 110V218',null,3.6),
        flat('M99 87L211 42L278 110L166 155Z','#69829f',-1),
        flat('M166 155L278 110V218L166 263Z',s[5]?'#d29d40':'#ad4347',-1)],
      [line(box(75,190,48,73),'#efefdf',3.2),dot(112,229,4),line(oval(99,146,17),'#b2eeff',w),
        lines(['M82 146H116','M99 129V163'],2),flat('M12 276L165 289L303 232L278 218L166 263H32Z','#d4e6d9',-3)],
      [[183,233].map((x,i)=>{
        const y=174-i*20;
        return [line('M'+x+' '+y+'l30 -12v41l-30 12Z','#95d2f3',w),
          line('M'+(x+15)+' '+(y-6)+'v41',null,2.2),line('M'+x+' '+(y+21)+'l30 -12',null,2.2)];
      })],
      [lines(['M121 110L233 65','M144 133L256 88','M127 76L194 144','M155 65L222 133','M183 53L250 121'],1.8,'#344e6a')]
    ];
  });

  add('portratt','Porträtt',4,'Figurer',[
    step('Ansiktets form','Skissa ett mjukt ägg med den smala änden nedåt. Dela ansiktet på mitten med två svaga hjälplinjer.'),
    step('Ögonens placering','Låt ögonen vila på den vågräta linjen. Spara ungefär ett ögas bredd mellan dem. Lägg ögonbrynen lite högre upp.'),
    step('Näsa och mun','Sätt nästippen ungefär mitt emellan ögonen och hakan. Skissa sedan leendet en liten bit nedanför näsan.'),
    step('Öron och hals','Låt öronen sträcka sig ungefär från ögonbrynen till nästippen. Dra halsen ner mot två sluttande axlar.'),
    step('Forma håret',choice(4,['Bygg upp håret med stora runda lockar. Låt det gå utanför huvudets hjälplinje.','Börja i benan. Svep håret i en båge över pannan och ner vid öronen.']),['Lockigt','Svept']),
    step('Små detaljer','Lägg till små fräknar och en ljus glimt i varje öga. Rita en rund halsringning på tröjan. Sudda ut stödlinjerna.'),
    step('Ljus och hudton',choice(6,['Bygg upp en varm brun ton, med ljusare panna och mörkare skugga under hakan.','Välj en gyllene grund och gör halsen något mörkare.','Välj en ljus persikoton. Lägg en varm skugga under hakan.']),['Brun','Gyllene','Persika'])
  ],s=>{
    const hair=s[4]?'#663c38':'#30273c',edges='#35273b';
    const [skin,shade,blush]=[['#b96b4a','#914a39','#a0463f'],['#e9a364','#c4764d','#e78160'],['#ffd7af','#e3a276','#ffac93']][s[6]];
    return [
      [line('M160 39Q238 40 235 135Q232 191 188 218Q160 236 132 218Q88 191 85 135Q82 40 160 39Z',skin,3.3,edges),
        helper('M160 31V232'),helper('M73 135H247')],
      [[125,195].map(x=>[line('M'+(x-18)+' 137q16 -21 36 0q-18 13 -36 0Z',white,2.1,edges),
        dot(x,134,8.5,edges),line('M'+(x-18)+' 115q15 -9 36 -1',null,4.2,hair)])],
      [line('M160 155Q158 165 153 169Q156 174 165 172',null,2.6,edges),line('M139 188Q160 199 181 188Q163 213 139 188Z','#a64951',2.4,edges),
        flat(oval(121,165,14,7),blush),flat(oval(199,165,14,7),blush)],
      [line('M86 123Q60 107 71 148Q76 169 92 169',skin,3,edges,-1),line('M234 123Q260 107 249 148Q244 169 228 169',skin,3,edges,-1),
        line('M132 214L131 244Q64 252 46 297H274Q256 252 189 244L188 214',shade,3.2,edges,-2)],
      [s[4]?[line('M80 124Q48 24 171 24Q238 15 246 82L239 121L229 130Q228 78 183 66Q166 94 99 104L87 138Z',hair,3,edges,2),
        lines(['M182 47Q158 78 95 89','M194 50Q226 61 235 88'],3,'#b37154',3)]:
        [line('M81 122Q44 121 60 88Q43 60 82 59Q85 24 116 34Q139 1 173 28Q210 10 220 45Q255 35 253 73Q279 103 240 122Q220 117 220 95Q198 107 186 87Q166 108 140 86Q114 106 103 93Q104 118 81 122Z',hair,3,edges,2),
          lines(['M96 62q0 -18 18 -15','M145 58q0 -16 22 -12','M190 73q6 -15 21 -10','M72 96Q67 80 82 75'],3.8,'#685068',3)]],
      [[[115,161],[126,165],[139,160],[183,162],[195,166],[207,160]].map(([x,y])=>dot(x,y,1.8,'#834635')),
        dot(122,131,2.7,white),dot(192,131,2.7,white),
        line('M124 245Q160 283 196 245Q256 252 274 297H46Q64 252 124 245Z','#51baa9',3.3,edges),
        line('M116 247Q160 297 204 247',null,3,'#247e81')]
    ];
  });

  function fir(x,y,h,col,z){
    return line('M'+x+' '+(y-h)+'l'+[-.17*h,.38*h,.08*h,-.02*h,-.17*h,.29*h,.12*h,-.02*h,-.19*h,.37*h,.66*h,0,-.19*h,-.37*h,.12*h,.02*h,-.17*h,-.29*h,.08*h,.02*h].join(' ')+'Z',col,1.8,col,z);
  }
  add('fjallsjo','Fjällsjö',4,'Natur',[
    step('Himmel och vatten','Rita en lugn strandlinje strax under mitten. Sätt solen en bit åt höger för att ge plats åt bergen.'),
    step('Berg i fjärran','Skissa en kantig silhuett. Variera höjden på topparna och låt några av dem vara extra branta.'),
    step('Snö och skugga','Gör en ojämn snökant på de högsta topparna. Låt skuggan falla ner till vänster, bort från solen.'),
    step('Skogen närmare dig','Dra böljande skogskanter framför bergens fot. Låt en udde sticka ut i sjön från varje sida.'),
    step('Spegling i sjön','Vänd bergens former upp och ner. Bryt upp solens spegling med korta, vågräta streck.'),
    step('Granar i förgrunden','Rita stora granar närmast dig. Låt grenarna bli längre mot marken. Gör granarna mindre längre bort.'),
    step('Luft mellan bergen',choice(6,['Lägg varmt rosa vid horisonten. Använd blått på avstånd och mörkaste färgen närmast dig.','Prova turkos himmel och blått vatten. Gör bergen blekare än träden för att visa avstånd.']),['Soluppgång','Sommar'])
  ],s=>{
    const day=s[6],near=day?'#0c5046':'#233058',far=day?'#65a5b7':'#9b90c8',mid=day?'#378780':'#555e95';
    return [
      [flat(box(14,32,292,146),ramp(day?'#5ad4f3':'#7965bb',day?'#edffff':'#ffd3a0',32,159),-9),
        flat(box(14,178,292,110),ramp(day?'#a1f0fa':'#ffb999',day?'#3eaace':'#5065b2',178,286),-9),
        line('M14 178H306',null,2,mid),line(oval(232,85,29),'#fff3b5',1.8,'#ffd77d',-8)],
      [line('M14 178V128L50 95L70 106L116 48L149 91L161 87L191 125L212 115L236 136L273 99L306 126V178Z',far,2.2,'#48698f',-6)],
      [line('M75 100L116 48L149 91L127 81L123 94L105 83L94 99L92 91Z','#fff6eb',1.8,'#546895',-4),
        line('M250 122L273 99L298 119L277 114L274 123L268 116Z',white,1.8,'#546895',-4),
        line('M116 48L105 83L79 149L51 149L70 106Z',day?'#4b83a6':'#756da7',1.6,'#546895',-5)],
      [line('M14 121Q61 124 142 175H14Z',mid,2,mid,-3),line('M306 133Q219 137 182 175H306Z',mid,2,mid,-3),
        line('M14 147Q67 167 105 190H14Z',near,2,near),line('M306 158Q259 172 216 185H306Z',near,2,near)],
      [line('M65 179L89 208L104 206L116 221L148 196L162 204L186 179',day?'#60bad040':'#967fa255',1.8,'#8171b083',-2),
        [[225,193,16],[212,200,40],[222,210,22],[202,222,58],[215,234,37],[227,246,13]].map(([x,y,w])=>line('M'+x+' '+y+'h'+w,null,3,'#ffecb3')),
        lines(['M128 214H154','M92 237H120','M171 260H198','M124 268H138'],2.3,'#ffffffaa')],
      [line('M14 237Q79 241 166 288H14Z',near,2,near,1),line('M306 246Q258 250 251 288H306Z',near,2,near,1),
        fir(54,254,116,near,2),fir(93,264,83,near,2),fir(122,273,48,near,2),fir(273,273,97,near,2),
        fir(265,179,38,mid,-2),fir(248,179,24,mid,-2)]
    ];
  });

  add('kungsfiskare','Kungsfiskare',4,'Djur',[
    step('Kroppens lutning','Skissa en lätt cirkel som huvud. Lägg en lutande äggform under cirkeln. Låt formerna gå in i varandra.'),
    step('Nacken och bröstet','Följ stödformerna med en mjuk ytterkant. Böj nacken inåt och låt bröstet bukta ut.'),
    step('Näbb och öga','Rita en lång, smal näbb i höjd med ögat. Lägg en vit glimt högt upp i det mörka ögat.'),
    step('Vingen','Börja vid skuldran. Låt vingens långa fjädrar smalna av och peka mot stjärten.'),
    step('Färgfält','Markera den ljusa strupen och en fläck vid kinden. Lägg små ljusa streck på hjässan och vingen.'),
    step('Grenen och klorna','Rita en lutande gren precis under magen. Låt klorna kröka sig runt den. Sudda bort hjälplinjerna.'),
    step('Fjäderglans',choice(6,['Använd turkos på ryggen och orange på bröstet. Låt strupen vara vit.','Skugga med blyerts. Gör näbben mörkast och spara vita fjädrar vid halsen.']),['Turkos','Blyerts'])
  ],s=>{
    const grey=s[6],outline='#233751',coral=grey?'#cacecf':'#f69342',dark=grey?'#556573':'#1267a0',sky=grey?'#abbac7':'#16c2ce',glint=grey?'#e7ebef':'#8af5f3';
    return [
      [helper(oval(184,87,56,52)),helper('M118 103C169 73 237 142 196 209C159 257 51 228 77 163Q89 119 118 103Z')],
      [line('M227 95Q224 114 207 124C223 180 190 242 123 223Q104 217 87 211L48 234L32 228L71 179C84 152 94 111 128 103C112 48 177 14 216 55Q232 72 227 95Z',coral,3.1,outline),
        line('M225 95L174 104Q145 125 124 150L74 177Q92 115 128 103C112 48 177 14 216 55Q232 72 225 95Z',ramp(sky,dark,42,128),2.5,outline)],
      [line('M213 81L301 88L211 102Z',outline,2.5,outline),line('M215 91L289 88',null,1.8,'#9bafb9'),
        line(oval(192,81,12),outline,2,outline),eye(192,81,9),line('M175 66Q192 57 202 63',null,3.5,glint)],
      [line('M150 123Q190 171 61 219L40 215C65 184 76 90 150 123Z',ramp(sky,dark,120,207),2.8,outline),
        lines(['M47 215Q113 165 121 153','M54 217Q122 172 136 153','M70 208L101 173','M83 183L108 155'],2.5,outline),
        line('M93 151Q107 102 150 123Q185 158 130 170Q133 158 122 163Q120 151 110 157Q106 144 93 151Z',dark,2.5,outline)],
      [line('M211 102Q190 104 172 125L202 146Q204 126 211 116L219 102Z','#fff8e6',2.1,outline),
        line('M187 95L149 100Q161 117 170 113Z',coral,2.1,outline),
        line('M143 95Q137 117 158 108Z',white,2,outline),
        ['M145 66l8 -6','M157 57l9 -4','M171 52l9 -1','M136 79l10 -6','M151 72l10 -5','M116 134l8 -3','M131 130l10 1','M145 138l6 1','M128 145l8 -2','M140 153l7 -3'].map(d=>line(d,null,3,glint))],
      [line('M24 263Q142 255 280 211L285 224Q170 265 31 283Z',grey?'#92989b':'#b77a48',2.7,outline,-1),
        line('M144 225L147 245Q155 240 161 250',null,5.6,grey?'#5c6872':'#cd542f'),
        line('M171 222L176 237Q185 234 190 242',null,5.6,grey?'#5c6872':'#cd542f'),
        lines(['M146 245Q144 241 139 250','M177 238Q173 234 168 243'],3.4,outline)]
    ];
  });
  window.RitKurs=courses;
})();
