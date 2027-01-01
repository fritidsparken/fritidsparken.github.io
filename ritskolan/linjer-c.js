// Smådjur. Linjerna utgår från öron, nos och tassar som barnet redan har ritat.
// Bakre ben, öron och svans får ett lägre djup än de linjer de möter.
(({add,s,o,eye})=>{
  const pink='#f5a599',sable='#684536',cocoa='#915b3e',honey='#e79742',
    milk='#fff3d4',sand='#f5d399',peach='#ffd5b5',gold='#ffbd48',
    tan='#bb7942',grey='#938b84',dark='#4c4146',cream='#fff9eb';
  const lesson=(n,...steps)=>add('nyrit'+String(n).padStart(3,'0'),steps);
  const a=(path,fill,z=0,w=3.1)=>[path,fill,w,z];
  const thin=(path,z=0)=>a(path,null,z,2);
  const head=(fill,d='M40 107C45 47 123 31 164 72Q186 91 188 120C206 158 166 190 108 188C48 188 8 151 40 107Z')=>
    s('Huvud och kinder','Börja en bit till vänster på pappret. Runda pannan och låt kinderna bukta ut.',a(d,fill));
  const fluffy=fill=>head(fill,'M37 110Q48 62 93 55L88 47L110 52L119 43L122 54Q176 54 191 116L201 128L193 129L200 144L188 143Q177 181 110 188Q53 186 35 147L24 148L30 136L21 135Z');
  const ears=(fill,r=24,x=57,y=72,x2=161,y2=72)=>
    s('Två runda öron','Rita en rund båge på var sida om pannan. Stanna vid huvudet.',
      o(x,y,r,r+3,fill,3,-2),o(x2,y2,r+2,r+4,fill,3,-2));
  const earLining=(fill=pink,r=14,x=57,y=72,x2=161,y2=72)=>
    s('Inuti öronen','Följ öronens form med två mindre bågar. Låt det bli en kant runt varje.',
      o(x,y,r,r+3,fill,2.4,-1),o(x2,y2,r+2,r+4,fill,2.4,-1));
  const browLines=thin('M56 89Q65 79 76 85M119 83Q134 75 145 87');
  const eyes=(x=70,y=112,x2=132,y2=y,r=13,brows=null)=>brows?
    s('Ögon och bryn','Rita två runda ögon med två vita blänk i varje. Böj ett kort streck ovanför varje öga.',
      ...eye(x,y,r-1),...eye(x2,y2,r),brows):
    s('Glittrande ögon','Rita två runda ögon med mörka pupiller. Spara två vita blänk i varje öga.',
      ...eye(x,y,r-1),...eye(x2,y2,r));
  const bib=(fill=milk)=>s('Mjuka kinder','Dra en bred båge på nedre halvan av ansiktet. Höj den lite på mitten och följ hakan runt.',
    a('M38 135Q52 120 79 129Q94 116 111 128C143 118 186 126 176 147C161 192 53 198 38 146Z',fill,0,2.3));
  const nose=(fill=sable)=>s('En liten nos','Mitt under ögonen ritar du en mjuk triangel med spetsen nedåt.',
    a('M85 130Q95 126 105 130C112 136 100 143 95 145C90 143 78 136 85 130Z',fill));
  const grin=()=>s('Leendet','Gör två små bågar som möts vid nosen. Runda munnen nedtill och böj upp mungiporna.',
    a('M78 148Q90 153 95 145Q103 152 114 147Q105 173 94 173Q83 173 78 148Z','#863b3c',0,2.5),
    'M78 148L73 145M114 147L119 144');
  const mouth=()=>s('Tungan','Rita en liten rund tunga längst ner i munnen.',
    a('M84 164Q94 154 106 161Q95 184 84 164Z','#ff8982',0,2));
  const whiskers=()=>s('Morrhår','Dra tre tunna streck ut från varje kind. Låt dem spreta åt olika håll.',
    thin('M61 136Q36 125 17 130M60 142Q29 140 13 147M61 148Q32 153 20 164'),
    thin('M130 136Q171 121 201 131M132 142Q174 139 205 151M130 148Q171 155 192 173'));
  const roundBody=(fill,d='M177 118C255 110 307 190 281 236C263 273 204 263 139 263C60 265 42 220 65 170Z')=>
    s('Rygg och mage','Runda ryggen åt höger bakom huvudet. Följ magen tillbaka mot kinden och lämna plats för benen.',a(d,fill,-6));
  const chest=(fill=milk)=>s('Bröstet','Gå från kinden ner mot magen. Låt pälsen bilda två små spetsar.',
    a('M69 179Q80 219 96 235L97 228L109 245L115 235Q146 219 153 178Q109 196 69 179Z',fill,-5,2.2));
  const knee=(fill)=>s('Ett böjt bakben','Börja nära ryggen. Böj linjen inåt och sedan ner mot marken som ett stort C.',
    a('M257 178C215 148 169 213 205 255Q264 270 273 220Q276 193 257 178Z',fill,-5));
  const legs=(fill)=>s('Frambenen','Rita två korta framben under huvudet. Låt dem smalna av vid marken.',
    a('M61 182Q42 208 51 254L81 255Q91 230 83 215',fill,-4),
    a('M177 182Q161 228 141 255L108 255Q109 224 133 203',fill,-4));
  const paw=(x,y,c,z=-3)=>[a('M'+x+' '+y+'c-6 -4 0 -18 13 -19q22 -3 25 13q1 10 -38 6Z',c,z,2.7),
    thin('M'+(x+10)+' '+(y+1)+'q-1 -5 4 -9M'+(x+20)+' '+(y+1)+'q-1 -6 4 -9',z)];
  const feet=(fill=pink)=>s('Små tassar','Runda av de tre tassarna. Två små böjda streck ger varje tass tre tår.',
    ...paw(43,267,fill),...paw(103,268,fill),...paw(208,267,fill));
  const fur=()=>s('Små pälstussar','Rita några korta mjuka vinklar på ryggen och bakbenet. Följ pälsens riktning.',
    thin('M205 145L216 155L215 148L226 157M229 208L235 222L239 215L245 227',-2));

  // Hamster
  lesson(1,head(honey),ears(honey),earLining(),bib(),eyes(70,112,132,112,13,browLines),nose(pink),grin(),
    s('Framtänder','Gör två små tänder precis under nosen. De sitter tätt ihop.',
      a('M87 150L95 145L103 150L102 154Q95 158 88 154Z',cream,0,1.9),thin('M95 146V155')),
    mouth(),whiskers(),roundBody(honey),chest(),legs(honey),feet(),fur());

  // Igelkott
  lesson(2,
    head(milk,'M26 126Q39 77 103 64Q172 47 197 132L184 131L193 149L176 146L180 159Q86 215 26 148Q11 138 26 126Z'),
    s('Första taggarna','Börja vid pannan. Rita en rad spetsar som lutar mer och mer åt höger.',
      a('M43 94L38 64L54 73L58 43L69 65L86 32L90 55L113 26L114 48L149 26L143 46L182 33L174 50L210 44L195 64L235 63L216 81L254 87L236 99',cocoa,-7)),
    s('Taggar längs ryggen','Fortsätt där du slutade. Vrid spetsarna nedåt när du kommer till rumpan.',
      a('M236 99L274 111L257 117L293 145L275 146L300 171L283 169L304 197L284 193L299 227L279 218L282 245L257 236L252 258L210 227L117 85',cocoa,-8)),
    s('Nedre kanten','Följ kinden med en taggig båge ner till den sista spetsen.',
      a('M160 73Q221 87 240 130L225 123L254 159L236 152L266 193L249 186L270 230L253 222L252 258L157 146',tan,-7)),
    s('Korta taggar','Rita små par av spetsar ovanpå ryggen. Låt dem peka utåt.',
      thin('M143 58L167 49L161 59L188 56M207 80L230 91L218 91L242 108M244 125L265 142L254 140L277 171M266 174L281 193L272 191L285 216',-6)),
    s('Litet öra','Rita en rund båge bland taggarna, precis ovanför pannan. Gör en mindre båge inuti.',
      o(160,70,21,21,sand,3,-2),o(160,70,12,12,pink,2,-1)),
    eyes(56,112,118,116,14,thin('M44 94Q54 83 65 90M104 91Q122 80 135 97')),
    s('Nostippen','Sätt en mörk oval längst ut till vänster på nosen och spara en ljus fläck.',
      o(29,137,15,12,sable),o(24,133,4,3,'#fff',0)),
    s('Skrattande mun','Rita ett leende som går upp mot det stora ögat. Lägg till underläpp och tunga.',
      a('M48 148Q75 158 98 141Q81 188 60 167Z','#853a37'),a('M64 166Q68 156 85 158Q76 175 64 166Z',pink,0,2)),
    s('Prickig nos','Rita tre små prickar mellan nosen och det stora ögat.',...[55,65,75].map((x,i)=>o(x,i===1?138:133,1.9,1.9,'#ink',0))),
    roundBody(sand,'M158 143Q236 164 252 245Q195 267 123 262Q61 257 59 159Z'),legs(sand),feet(peach));

  // Marsvin
  lesson(3,{...head('#d98435'),text:'Runda pannan och kinderna lite till vänster på pappret. Lämna en öppning på varje sida för öronen.'},
    s('En vit bläs','Gör ett ljust fält från pannan ner till mitten av ansiktet. Bredda det över kinderna.',
      a('M103 53Q77 76 80 121Q39 125 40 145Q51 181 105 183Q168 181 169 141Q158 117 107 123Q104 80 130 54Q115 50 103 53Z',cream,0,2.3)),
    s('Fläck vid ögat','Gör en stor båge till höger om bläsen. Låt den följa kanten på kinden.',
      a('M110 121Q106 83 134 56C178 67 183 132 153 124Q138 117 110 121Z',sable,0,2.2)),
    s('Hängande öron','Böj ut två små öron åt sidorna. Låt ytterkanterna hänga ner.',
      a('M61 72C31 62 3 114 27 114Q45 111 61 72Z',pink),a('M148 69C176 50 234 109 197 114Q176 118 148 69Z',pink)),
    eyes(60,106,135,105),nose(pink),grin(),mouth(),whiskers(),
    roundBody('#c67632'),
    s('Brett band','Rita två böjda linjer över ryggen och ner mot magen. De bildar ett brett band.',
      a('M187 118Q228 161 172 263L211 263Q266 197 239 138Q217 121 187 118Z',sable,-5,2.5)),
    chest(cream),legs(cream),feet(pink));

  // Ekorre
  lesson(4,fluffy('#db742c'),
    s('Toppiga öron','Rita två höga öron ovanför huvudet. Låt spetsarna luta utåt.',
      a('M53 94Q31 75 51 32Q84 47 88 69Z',honey,-2),a('M135 71Q152 39 186 29Q199 70 169 97Z',honey,-2)),
    s('Tofsarna','Dra tre korta streck från varje örontipp. Böj dem lite åt höger.',
      thin('M51 34L43 20M51 34L51 14M51 34L60 17M186 31L183 15M186 31L193 13M186 31L202 19')),
    s('Inneröron','Rita en spetsig form i varje öra.',a('M53 86Q44 66 54 46L77 72Z',pink,-1,2),a('M146 68L180 42Q184 73 164 88Z',pink,-1,2)),
    bib(),eyes(),nose(),grin(),mouth(),whiskers(),
    roundBody('#cd6225','M160 145Q245 146 245 225Q247 266 179 262Q77 268 66 182Z'),
    s('Yvig svans','Börja bakom kroppen. Gör en stor båge uppåt. Vänd vid spetsen och följ svansen ner igen.',
      a('M218 255C326 244 269 119 303 92Q307 61 278 43L286 37C222 9 166 65 196 142Q218 180 201 187Z','#de792e',-8)),
    s('Svansens kant','Rita en böljande linje inuti svansen. Gör ett par mjuka spetsar i pälsen.',
      a('M205 104Q213 42 272 54L261 58Q289 63 296 85Q271 70 253 104L255 90Q227 116 244 170Q213 139 205 104Z',sand,-7,2.4)),
    chest(),aLegs(),s('Stort bakben','Rita en stor oval bakom frambenen. Låt den vila på marken.',o(204,218,40,44,honey,3,-4)),feet(tan));
  function aLegs(c=tan,c2=honey){
    return s('Framben','Låt två smala ben luta lite framåt. Gör dem smalare vid tassarna.',
      a('M74 205L55 253L79 257L94 226',c,-4),a('M154 189Q151 233 137 257L109 254Q128 219 125 202',c2,-4));
  }

  // Mus
  lesson(5,head(grey),
    ears(grey,45,57,65,181,70),earLining(pink,34,57,65,181,70),
    bib(cream),eyes(66,109,131,108,16,browLines),nose(pink),grin(),mouth(),whiskers(),
    roundBody(grey,'M178 137C254 149 274 202 250 242Q239 265 105 255Q62 237 70 175Z'),
    chest(cream),aLegs(grey,grey),
    s('Runda höften','Rita en stor båge från magen upp mot ryggen och sedan ner igen.',
      a('M202 252C143 197 229 144 248 219Q252 260 202 252Z','#aba399',-4)),
    feet(),
    s('Lång, tunn svans','Följ svansen från rumpan ut åt höger. Låt den svänga tillbaka under tassarna och smalna av.',
      a('M249 225C329 232 315 299 224 292Q148 284 106 300Q122 281 195 281C291 289 312 252 244 239Z',pink,-7,2.7)));

  const hoof=(x,y)=>[a('M'+x+' '+y+'q-6 -4 5 -19h25l-4 19q-12 5 -26 0Z',sable,-3,2.7),thin('M'+(x+12)+' '+y+'l3 -11',-2)];
  const lambLegs=(color)=>[
    s('Två nära ben','Dra två korta ben rakt ner från magen. Gör dem lite smalare längst ner.',
      a('M90 214L84 270L119 270L132 211',color,-4),a('M240 212L246 270L275 270L279 209',color,-4)),
    s('Två ben bakom','Rita de andra benen längre bort. De slutar lite högre upp på bilden.',
      a('M62 192L43 256H74L93 217Z',color,-7),a('M206 213L190 256H219L242 206Z',color,-7)),
    s('Små klövar','Runda klövarna nedtill. Dela varje klöv med ett kort streck.',
      ...hoof(43,267),...hoof(84,281),...hoof(190,267),...hoof(246,281))
  ];
  const curls=(path,z=-3)=>s('Lockar','Gör små krullar i ullen. Börja med en båge och vrid spetsen inåt.',thin(path,z));
  const fleece=()=>s('Krullig lugg','Rita molnbågar över pannan och tillbaka. Lägg till tre lockar mitt i luggen.',
    a('M39 89Q24 62 47 59Q43 36 66 40Q71 22 94 32Q117 13 130 34Q155 27 161 46Q189 43 181 67Q199 75 182 91Q170 82 159 88Q153 70 134 75Q115 89 105 75Q80 91 69 75Q59 88 39 89Z',cream),
    thin('M58 62Q52 48 69 48Q82 51 77 60M90 60C81 37 121 34 111 57Q108 63 101 58M133 53Q156 45 150 65'));
  // Lamm
  lesson(6,
    s('Huvud och kinder','Runda kinderna och hakan. Lämna öppet upptill för luggen.',...head('#ffe5bd').shapes),fleece(),
    s('Hängöron','Rita ett långt, mjukt öra åt varje håll. Böj ner spetsarna.',
      a('M57 77C7 83 3 139 24 135Q52 126 60 101Z',cream,-2),a('M164 77C204 74 258 142 224 134Q183 122 163 100Z',cream,-2)),
    s('Inuti öronen','Följ öronens nederkant med två smala droppformer.',
      a('M41 100Q3 144 36 118L49 109Z',pink,-1,2),a('M175 89Q222 106 225 125Q208 121 180 106Z',pink,-1,2)),
    s('Ögon och fransar','Rita två runda ögon med vita blänk. Böj två korta fransar utåt från varje öga.',...eyes().shapes,thin('M59 107Q52 107 49 101M62 102L56 95M143 105L152 99M141 102L147 94')),
    nose(pink),grin(),mouth(),
    s('Ullig kropp','Gör en rad små kullar från nacken runt ryggen, rumpan och magen.',
      a('M149 128Q166 117 182 125Q192 113 209 120Q224 109 235 123Q263 115 270 138Q296 140 290 163Q307 175 291 189Q297 220 278 222Q264 241 242 230Q224 246 204 237Q183 250 162 236Q141 245 126 234Q103 247 83 227Q61 232 63 210Q43 200 59 173Z',cream,-6)),
    s('Svans som en boll','Gör en liten molntuss längst bak på ryggen.',
      a('M263 139Q249 118 266 108Q273 88 293 100Q318 104 305 125Q310 150 278 149Z',milk,-7)),
    ...lambLegs(milk),curls('M101 211Q112 192 123 206Q129 216 116 218M189 165C204 138 227 178 199 170M145 203Q159 183 173 198Q182 212 164 212M249 183Q256 164 274 176Q281 189 267 190'));

  // Gris
  lesson(7,head('#ffb6a9'),
    s('Vikta öron','Vik båda öronen utåt som två mjuka trianglar.',
      a('M79 61C53 34 31 52 15 75Q14 91 47 94Q54 73 79 61Z',pink),
      a('M138 62C172 34 188 63 217 78Q207 101 172 95Q162 69 138 62Z',pink)),
    s('Vecken i öronen','Rita en mjuk båge mot ytterspetsen på varje öra.',
      thin('M35 79Q42 63 61 60M162 62Q179 74 185 85')),
    eyes(70,103,132,103,13,browLines),
    s('Trynet','Rita en bred oval under ögonen, lite åt vänster.',o(88,136,30,20,'#fb877e')),
    s('Näsborrarna','Gör två smala, stående ovaler. Lämna ett mellanrum.',o(77,135,4,8,sable,2),o(98,135,4,8,sable,2)),
    s('Glad mun','Dra ett leende under trynet och sväng tillbaka runt hakan. Rita in tungan.',
      a('M77 155Q105 159 128 144Q112 192 77 155Z','#893f40'),a('M91 166Q99 158 114 161Q103 174 91 166Z',pink,0,2)),
    roundBody('#ffa298','M170 127C242 84 309 151 284 205Q263 241 144 235Q49 244 61 164Z'),
    s('Knorren','Börja på rumpan och rita en liten ögla. Följ den tillbaka med ett streck bredvid.',
      a('M267 134C301 135 308 104 292 100C266 95 275 130 297 108Q311 96 293 79L290 84C310 105 274 116 284 106C303 99 296 130 262 126Z','#ff8d8a',-7,2.4)),
    ...lambLegs('#ffaaa3'));

  // Kyckling
  lesson(8,
    s('Dunigt huvud','Runda huvudet och ge hjässan tre små toppar. Låt kinderna bukta ut.',
      a('M29 120Q35 53 103 43L97 30L123 39L125 23L141 40L161 36L158 47C249 76 238 194 128 190Q11 193 29 120Z','#ffe25b')),
    eyes(74,114,153,113,18,thin('M61 84Q70 73 85 81M140 78Q162 68 174 88')),
    s('Övre näbben','Gör en avrundad topp mellan ögonen. Böj ut näbbens hörn och förena dem med en båge.',
      a('M74 144Q108 94 132 140Q105 149 74 144Z','#ff9b23')),
    s('Undre näbben','Dra en skål under näbben. Lägg en mindre båge inuti.',
      a('M80 145Q107 149 129 141Q101 190 80 145Z','#c3502b'),a('M89 157Q95 149 117 156Q103 176 89 157Z',pink,0,2)),
    s('Näsborre','Rita ett litet hål på den övre näbben.',o(105,131,3.8,2.3,'#ink',0)),
    s('Kropp och stjärt','Runda ryggen åt höger och gör två spetsar på stjärten. Följ magen tillbaka mot kinden.',
      a('M188 144Q259 142 274 193L303 176L293 201L304 197Q294 265 160 266Q44 265 44 156Z',gold,-6)),
    s('Vingens kant','Rita en båge till höger. Låt den övergå i tre långa fjädrar som pekar bakåt.',
      a('M162 182C175 142 253 164 274 191Q280 204 252 201Q289 226 240 219Q269 249 208 234Q151 224 162 182Z','#ffe266',-4)),
    s('Små fjädrar','Dela vingen med tre korta bågar. Gör två mindre på bröstet.',
      thin('M186 184Q196 200 212 194Q215 211 228 206Q227 219 239 223M75 199Q75 213 89 212Q92 225 101 220',-3)),
    s('Två smala ben','Låt två ben sticka fram under kroppen. Böj dem lite framåt.',
      a('M111 250L98 277L109 280L126 251Z','#ef8930',-8),a('M207 250L194 279L208 283L220 251Z','#ef8930',-8)),
    s('Tre tår på varje fot','Börja vid benet och rita tre långa tår. Låt dem spreta åt olika håll.',
      ...[0,98].map(dx=>a('M'+(dx+102)+' 274c-18 -3 -48 4 -39 10l21 -1q-18 17 -4 13l17 -12q23 10 20 0l-10 -9','#ff9b23',-7,2.7))));

  // Groda
  const frogSpots=(...xy)=>xy.map(([x,y,r])=>o(x,y,r,r*.75,'#55983e',2,-1));
  lesson(9,
    s('Grodan får ett huvud','Rita en bred oval med utstickande kinder. Lämna plats ovanför för ögonen.',
      a('M54 114C60 35 255 40 256 115Q289 152 233 175Q145 223 62 176Q9 148 54 114Z','#9cd443')),
    s('Utstående ögon','Rita två runda kullar. Gör ett stort öga med vita blänk i varje kulle och en båge ovanför varje öga.',
      o(91,80,38,44,'#99c73e'),o(211,82,40,44,'#99c73e'),...eyes(89,80,209,82,27).shapes,
      thin('M65 64Q88 34 111 59M184 61Q209 32 235 65')),
    s('Näsborrar','Sätt två små hål på en rad mellan ögonen, en bit längre ner.',o(133,111,5,4,'#ink',0),o(166,111,5,4,'#ink',0)),
    s('Brett leende','Börja vid ena kinden. Dra en lång båge till andra kinden och en djup båge tillbaka.',
      a('M55 132Q139 152 246 130Q146 235 55 132Z','#813736')),
    s('Tungan','Gör en kulle i munnen och lägg till ett litet veck.',a('M102 164Q120 139 194 168Q153 197 102 164Z',pink),thin('M144 168L154 157')),
    s('Kroppen','Rita en kort böj under varje kind. Gör en bred båge längst ner och lämna plats för benen.',
      o(159,202,99,66,'#70ad3b',3.1,-6)),
    s('Ljus mage','Rita en mindre båge innanför magens nederkant. Lägg till de korta böjarna som syns under hakan.',o(153,211,64,52,'#f8e98f',2.5,-5)),
    s('Hoppben','Böj ut ett bakben på varje sida. Gå tillbaka in mot magen med en båge.',
      a('M104 264C-14 239 3 162 68 201Q86 215 104 264Z','#8fc644',-4),
      a('M213 265C333 247 303 158 248 200Q222 217 213 265Z','#8fc644',-4)),
    s('Frambenen','Rita två smala ben som lutar in mot magen och når ner till marken.',
      a('M81 183Q65 229 99 274L117 271Q94 223 111 203','#91ca41',-3),
      a('M234 180Q252 222 206 274L187 271Q213 227 204 204','#91ca41',-3)),
    s('Tår med runda toppar','Rita tre spretande tår per framfot. Runda av varje tå som en liten boll.',
      ...[107,198].map(x=>a('M'+x+' 266l-27 13c-15 -4 -13 14 0 9l21 -8l-4 11c-8 9 10 13 10 0l5 -12l17 8c14 4 14 -14 0 -10l-18 -12','#abd54e',-2,2.6))),
    s('Prickiga ben','Lägg tre olika stora fläckar på varje bakben.',...frogSpots([42,213,6],[57,211,4],[59,228,7],[262,216,7],[278,208,4],[266,229,4])));

  // Björnunge
  lesson(10,head(cocoa),ears(cocoa,28),earLining(sable,18),eyes(68,104,136,104,14,browLines),
    s('Ljust nosparti','Gör en bred oval under ögonen. Den ska rymma både nosen och leendet.',o(96,148,46,34,sand,2.7)),
    s('Stor björnnos','Rita en rundad triangel med spetsen nedåt. Spara ett vitt blänk.',
      a('M75 130Q93 117 114 130Q115 141 95 146Q74 142 75 130Z',dark),o(87,130,6,2.6,'#fff',0)),
    grin(),mouth(),roundBody(cocoa),chest(tan),knee(cocoa),legs(cocoa),feet(sable),fur());

  // Axolotl
  const blush='#ffccce', coral='#fb6597';
  lesson(11,
    head(blush,'M52 119C70 66 186 78 193 141Q194 201 107 193Q12 184 52 119Z'),
    s('Gälar till vänster','Rita tre smala blad som spretar ut från vänstra kinden. Börja med det översta.',
      a('M82 112Q43 95 56 50Q79 67 82 112Z',coral,-2),
      a('M55 141Q12 118 16 81Q49 99 55 141Z',coral,-2),
      a('M60 161Q24 173 9 136Q45 141 60 161Z',coral,-2)),
    s('Gälar till höger','Gör tre likadana blad till höger. Låt det nedersta böja av neråt.',
      a('M149 107Q156 66 205 49Q201 91 149 107Z',coral,-2),
      a('M182 127Q209 94 252 96Q228 131 182 127Z',coral,-2),
      a('M181 155Q212 144 242 174Q203 182 181 155Z',coral,-2)),
    s('Streck i gälarna','Dra ett tunt böjt streck i varje blad, från huvudet mot spetsen.',
      thin('M75 101Q62 80 61 66M48 132L22 95M46 157L19 143M160 96L194 61M190 122L235 103M187 157L224 169',-1)),
    eyes(73,132,147,138,13),
    s('Små näsborrar','Rita två prickar mellan ögonen, lite längre ner.',o(97,144,2,2,'#ink',0),o(111,145,2,2,'#ink',0)),
    s('Leende','Rita en liten mun som lutar åt höger och en rund tunga inuti.',
      a('M77 152Q107 163 137 157Q101 201 77 152Z','#8a313c'),a('M91 169Q101 158 122 171Q107 187 91 169Z',pink,0,2)),
    s('Prickig panna','Rita fem små fläckar som bildar en båge ovanför ögonen.',
      ...[88,100,114,128,140].map((x,i)=>o(x,[111,104,101,104,111][i],4,3,coral,1.9))),
    roundBody(blush,'M153 153Q277 99 281 208C281 255 168 289 87 182Z'),
    s('Svängande svans','Böj svansen som ett stort S ovanför ryggen. Följ kurvan tillbaka från spetsen.',
      a('M228 153C307 98 151 97 198 19C192 60 345 29 278 211Z',blush,-8)),
    s('Fenans kant','Dra två vågiga linjer längs svansen. Följ S-formen.',
      a('M207 49C241 74 310 73 271 154Q266 145 256 141C281 99 214 82 207 49Z',coral,-7,2.4)),
    s('Frambenen','Låt det vänstra frambenet luta utåt. Böj det andra lite åt höger och sedan ner åt vänster.',
      a('M83 171Q55 181 44 230L63 232Q78 209 117 189Z',blush,-7),
      a('M163 199Q183 212 145 241L169 248Q218 205 180 190',blush,-4)),
    s('Bakbenet','Gör en mjuk båge längst bak. Böj benet utåt vid tassen.',
      a('M235 185Q225 207 262 228L283 224Q265 168 248 177',blush,-4)),
    s('Spretiga tår','Fäst tre runda tår på varje tass. Låt dem spreta åt sidorna.',
      ...[[53,228],[156,244],[272,223]].map(([x,y])=>a('M'+(x-8)+' '+(y-3)+'q-29 19 -15 21l18 -9q-12 24 2 17l11 -17q25 16 16 1l-14 -12',pink,-2,2.7))));

  // Kapybara
  lesson(12,
    head(tan,'M25 121L71 73Q102 41 145 73C192 101 195 157 137 179Q51 209 28 161Q19 151 25 121Z'),
    ears(tan,15,88,68,142,73),earLining(sable,9,88,68,142,73),
    s('Öga och bryn','Rita ett runt öga högt upp till höger med två vita blänk. Gör en liten båge ovanför.',...eye(120,103,15),thin('M105 81Q120 70 135 86')),
    s('Bred nos','Rita en stor, trubbig nos på vänster sida. Gör en lodrät skåra längst ner.',
      a('M24 119Q56 92 80 123Q87 162 44 164Q9 166 24 119Z',cocoa),'M46 132L45 162'),
    s('Näsborrarna','Gör två sneda droppar som pekar in mot skåran.',
      a('M39 132Q22 122 31 119Q38 118 39 132Z','#ink',2),a('M54 132Q56 117 68 119Q74 124 54 132Z','#ink',2)),
    s('Glad mun','Rita en båge från nosen mot kinden. Böj den tillbaka och sätt dit tungan.',
      a('M54 163Q81 158 88 146Q83 194 54 163Z','#793f34'),a('M65 169Q70 161 82 162Q77 177 65 169Z',pink,0,2)),
    s('Tre morrhår','Dra tre långa tunna linjer från sidan av nosen ut över kinden.',
      thin('M91 124Q147 113 181 141M91 131Q145 127 183 158M91 137Q140 140 169 178')),
    roundBody(tan),chest(sand),knee(tan),legs(tan),feet(cocoa),fur());

  // Quokka
  lesson(13,head(tan),ears(tan,27),earLining(pink,17),eyes(74,108,136,109,14,browLines),
    s('Rund nos','Rita en liggande oval mellan kinderna, med två små näsborrar.',
      o(98,132,19,14,sable),o(90,135,3,4,'#ink',0),o(105,135,3,4,'#ink',0)),
    s('Stort leende','Böj upp mungiporna. Gör en rund båge ner mot hakan och rita en glad tunga.',
      a('M68 142Q95 154 131 142Q101 206 68 142Z','#873734'),a('M83 163Q94 154 115 165Q97 184 83 163Z',pink,0,2)),
    s('Morrhår','Rita tre tunna morrhår på varje kind. Låt dem spreta bort från munnen.',
      thin('M61 136Q36 125 17 130M60 142Q29 140 13 147M61 148Q32 153 20 164'),
      thin('M138 136Q171 121 201 131M139 142Q174 139 205 151M137 148Q171 155 192 173')),
    roundBody(tan,'M185 126Q259 140 259 235C253 301 78 287 64 251Q46 217 75 172Z'),
    s('Ljus mage','Placera en oval mitt på kroppen. Låt ovankanten gå in under hakan.',o(132,219,57,58,sand,2.4,-5)),
    s('Små armar','Böj två korta armar in mot varandra över magen.',
      a('M65 185Q62 209 98 220Q115 220 109 201L94 185',tan,-4),
      a('M191 172Q204 201 147 221Q132 221 132 207L147 181',tan,-4)),
    s('Framtassar','Gör en mörk liten tass i varje ände. Dela tassarna med korta streck.',
      o(99,212,14,13,sable,2.6,-3),o(143,213,14,13,sable,2.6,-3),
      thin('M98 224L95 215M106 222L104 214M144 225L149 215M135 222L140 214',-2)),
    s('Bakfötter','Rita två breda fötter längst ner på kroppen. Ge varje fot tre tår.',
      ...paw(62,280,sable),...paw(166,284,sable)),
    s('Lång svans','Dra en avsmalnande svans från rumpan längs marken åt höger.',
      a('M245 242Q269 257 304 262Q318 279 230 269Z',tan,-7)));

  const masks=(color)=>s('Ansiktsfläckar','Rita två sneda fläckar mitt i ansiktet. Gör dem bredast ute vid kinderna.',
    a('M85 115C84 73 47 86 43 112Q40 144 78 127Z',color,0,2.4),
    a('M112 115C120 75 160 80 163 117Q158 149 120 127Z',color,0,2.4));
  const maskEyes=()=>s('Ögon med ljus kant','Rita ett öga i varje fläck. Lämna en ljus kant runt varje pupill och små blänk inuti.',
    o(65,107,14,15,cream,2),o(137,106,16,16,cream,2),...eye(65,107,10),...eye(137,106,11));
  const pointed=(fill,lining)=>[
    s('Spetsiga öron','Runda av de båda trianglarna och låt dem luta utåt.',
      a('M42 110C26 99 16 32 34 31Q68 30 88 72Z',fill,-2),a('M137 64Q172 29 209 35Q218 69 178 107Z',fill,-2)),
    s('Inneröron','Rita en mindre, rundad triangel inuti varje öra.',
      a('M48 89Q31 67 39 47Q57 47 76 72Z',lining,-1,2.5),a('M149 67Q173 46 197 49Q195 79 172 92Z',lining,-1,2.5))
  ];
  // Röd panda
  lesson(14,fluffy('#e5682c'),...pointed(cream,sable),masks('#943521'),maskEyes(),
    s('Två ljusa fält','Gör två små sneda droppar ovanför ögonen.',
      a('M84 88Q46 69 69 66Q85 69 84 88Z',milk,0,2.3),a('M114 87Q126 58 142 73Q142 81 114 87Z',milk,0,2.3)),
    bib(),nose(dark),grin(),mouth(),whiskers(),
    roundBody('#c95023','M178 135Q283 112 292 211Q280 256 84 254Q57 241 71 165Z'),
    chest(sable),legs(dark),
    s('Två framtassar','Runda de främre tassarna och markera tårna med korta streck.',...paw(43,267,sable),...paw(103,268,sable)),
    s('Tjock svans','Dra en bred svans från rumpan till höger. Låt den rulla framåt och sluta i en rund spets.',
      a('M282 168C339 229 263 309 182 290C136 279 137 233 187 228Q250 223 239 174Q263 161 282 168Z','#df6423',-2)),
    s('Ljusa ringar','Gör två böjda band tvärs över svansen. Böj dem mer när svansen svänger.',
      a('M176 230Q213 244 206 293L228 291Q235 248 202 225Q181 226 176 230Z',milk,-1,2.5),
      a('M224 214Q267 212 277 264L291 242Q285 199 237 196Z',milk,-1,2.5)));

  // Fennekräv
  lesson(15,
    head('#f4ba65','M52 124Q48 79 114 76Q173 76 178 132L193 145L183 146L193 153Q96 218 31 151L40 148L27 142Z'),
    s('Jätteöron','Rita två mycket stora blad. Dra vänster öra nästan rakt upp och höger öra snett utåt.',
      a('M49 130Q5 104 22 17Q31 -3 96 87Z',sand,-2),
      a('M126 84Q255 -51 226 66Q214 114 166 133Z',sand,-2)),
    s('Öronens insida','Följ bladens konturer med två smalare spetsar. Låt det bli en bred kant.',
      a('M53 114Q23 88 30 31Q51 51 84 91Z',pink,-1,2.4),a('M145 83Q238 -12 212 66Q196 104 166 114Z',pink,-1,2.4)),
    eyes(73,109,131,109,13,thin('M62 93Q73 83 83 91M120 90Q135 82 146 95')),
    bib(),nose(),grin(),mouth(),whiskers(),
    {...roundBody(sand,'M161 159Q222 153 240 235Q211 267 110 259Q68 252 64 170Z'),text:'Rita de delar av ryggen och magen som syns. Lämna plats för benen och den stora svansen till höger.'},
    chest(cream),aLegs(sand,sand),
    s('Små tassar','Runda av framtassarna. Lägg till en liten baktass alldeles intill.',...paw(43,267,milk),...paw(103,268,milk),...paw(154,265,milk)),
    s('En svängd svans','Rita en stor böj åt höger. Sväng tillbaka in mot fötterna och gör en spets längst fram.',
      a('M191 193C234 93 316 144 301 223Q288 296 176 275Q177 232 234 217Q251 191 191 193Z','#ecae57',-2)),
    s('Ljus svanstipp','Dela av den ljusa spetsen med en sicksacklinje som går tvärs över svansen.',
      a('M234 217L226 239L241 230L235 260L245 248L239 278Q209 283 176 275Q178 235 234 217Z',milk,-1,2.5)));

  // Utter
  lesson(16,
    head(cocoa,'M32 113Q37 60 101 59Q171 56 184 116Q199 164 129 179L120 188L114 183L108 189Q13 176 32 113Z'),
    ears(cocoa,17,45,82,165,82),earLining(sand,9,45,82,165,82),
    eyes(65,105,129,105,14,browLines),
    s('Två runda kinder','Böj ut kinderna under ögonen. Låt linjerna mötas mitt i ansiktet och vid hakan.',
      a('M96 128C59 107 29 147 67 156Q107 206 130 153C172 135 135 107 96 128Z',sand,0,2.4)),
    nose(dark),grin(),mouth(),
    s('Prickar på kinderna','Sätt tre prickar på varje sida av nosen. Placera dem som hörnen i små trianglar.',
      ...[[62,137],[69,131],[74,138],[121,137],[128,130],[135,137]].map(([x,y])=>o(x,y,1.9,1.9,'#ink',0))),whiskers(),
    roundBody(cocoa,'M167 123C250 126 294 181 267 227Q232 261 107 248Q46 237 70 166Z'),
    chest(sand),aLegs(sable,cocoa),
    s('Höften','Rita en stor böjd linje på sidan som går runt bakbenet.',
      a('M228 240C173 219 215 145 252 185Q284 222 228 240Z',cocoa,-4)),
    s('Framfötterna','Rita runda, breda tassar på frambenen. Dela varje tass med två korta streck.',
      ...paw(43,267,sable),...paw(103,268,sable)),
    s('Svansen','Rita en lång, slät svans. Böj den framåt och låt den smalna av till en mjuk spets.',
      a('M253 171C318 187 306 266 234 277L137 293Q152 270 209 255Q271 239 253 171Z',sable,-2)),
    s('Päls på svansen','Rita två mjuka linjer i svansen som följer dess böj.',
      thin('M202 267Q272 255 274 210M232 269Q265 260 277 238',-1)));

  // Wombat
  lesson(17,
    head('#a47b5c','M30 116C51 19 186 41 206 102C250 207 4 232 30 116Z'),
    ears('#a47b5c',20,62,69,173,72),earLining(pink,10,62,69,173,72),
    eyes(59,109,144,107,13,thin('M48 89Q56 77 69 84M130 84Q143 74 157 86')),
    s('Stor nos','Gör en stor rundad triangel mitt i ansiktet. Runda den extra mycket upptill.',
      a('M68 130C64 97 120 93 123 126Q124 140 95 153Q73 148 68 130Z',dark)),
    s('Blank nostipp','Lägg in två avlånga näsborrar och spara en ljus fläck upptill.',
      a('M88 141Q72 132 77 125Q88 124 88 141Z','#ink',2),a('M101 141Q101 126 114 124Q120 129 101 141Z','#ink',2),o(91,114,9,3,'#fff',0)),
    s('Leendet','Rita ett leende som går upp på båda sidor om nosen. Lägg en tunga under.',
      a('M74 147Q97 159 122 143Q101 202 74 147Z','#803e3c'),a('M88 166Q95 155 111 164Q99 182 88 166Z',pink,0,2)),
    roundBody('#977356','M191 98C273 75 330 174 278 237Q238 277 119 257Q41 253 56 175Z'),
    knee('#a47b5c'),legs('#977356'),feet(sable),
    s('Små klor','Ge varje tass tre korta klor. Gör dem som små spetsiga droppar.',
      ...[43,103,208].flatMap(x=>[3,13,24].map((dx,i)=>a('M'+(x+dx)+' 265q6 -8 8 -1l-5 8Z',sand,-2,1.7)))),
    fur());

  // Lemur
  lesson(18,fluffy(grey),...pointed(grey,cream),
    s('Ljus panna','Rita ett stort V från pannan ner till mitten av ansiktet. Låt linjerna böja sig inåt.',
      a('M65 70Q96 88 97 128Q117 87 154 71Q104 55 65 70Z',cream,0,2.2)),
    masks(dark),maskEyes(),bib(cream),nose(dark),grin(),mouth(),
    roundBody(grey,'M177 145C238 142 267 184 252 242Q238 267 127 251Q64 251 69 166Z'),
    chest(cream),aLegs(grey,grey),
    s('Bakbenet','Runda ett stort bakben på kroppens högra sida. Låt det vila på marken.',o(214,221,41,43,'#c9bfb1',3,-4)),feet(dark),
    s('Hög svans','Börja på höften. Böj upp svansen i en båge över huvudet och följ den tillbaka.',
      a('M215 179C275 157 265 50 177 43C136 38 144 7 181 10C306 13 331 168 247 223Z',cream,-8)),
    s('Ringar vid spetsen','Rita två breda band nära svansspetsen. Låt dem luta lite åt vänster.',
      a('M184 10Q157 5 151 25Q150 40 177 43Q169 27 184 10Z',dark,-7,2.6),
      a('M218 17Q198 29 199 48Q210 51 223 62Q219 44 242 28Z',dark,-7,2.6)),
    s('Ringar på svansen','Fortsätt ner mot kroppen med tre böjda band. Följ svansens ytterkanter.',
      a('M264 46Q241 47 236 77Q244 88 246 100Q262 81 282 71Z',dark,-7,2.6),
      a('M291 98Q263 98 246 118Q245 132 239 143Q271 122 292 130Z',dark,-7,2.6),
      a('M286 160Q259 147 228 168L215 183Q260 172 273 191Z',dark,-7,2.6)));

  // Alpacka
  lesson(19,
    s('Huvud och kinder','Gör små spetsar på kinderna och runda hakan. Lämna öppet upptill för luggen.',...fluffy(sand).shapes),fleece(),
    s('Två smala öron','Låt öronen sträcka sig uppåt. Rita dem som smala blad med rundade spetsar.',
      a('M47 87Q40 -65 83 63Z',sand,-2),a('M133 65Q211 -46 177 85Z',sand,-2)),
    s('Inneröron','Rita en lång smal båge i varje öra.',
      thin('M53 59Q49 -7 74 56M148 60Q190 3 172 63',-1)),
    eyes(70,108,132,108),bib(milk),nose(pink),grin(),mouth(),
    s('Lång hals och rygg','Gå ner från högra kinden och fortsätt över ryggen. Runda magen och gå upp till vänstra kinden.',
      a('M156 144Q142 185 157 188Q285 114 289 204Q305 241 220 237L153 235Q41 257 58 146Z','#f0c482',-6)),
    ...lambLegs(sand),
    s('Fluffig hals','Dra en sicksacklinje från högra kinden till frambenet med små rundade spetsar.',
      thin('M150 177Q161 190 139 190Q151 206 132 204Q145 214 126 219',-3)),
    curls('M78 207Q84 194 96 200Q102 211 93 212M169 202C187 178 203 209 183 206M213 188Q230 171 237 192Q238 203 224 198M254 195Q263 185 274 201Q276 211 264 207'));

  // Sockerglidare
  lesson(20,
    head('#b4a393','M44 94Q66 41 153 64Q192 75 197 119Q201 181 112 188Q61 189 34 154Q20 131 44 94Z'),
    s('Stora öron','Rita en hög rundad båge på var sida. Vrid det högra örat utåt.',
      a('M37 118C1 62 22 3 76 74Z',dark,-2),a('M145 71C234 -6 241 81 191 117Z',dark,-2)),
    s('Öronens insida','Rita en mindre rundad form i varje öra.',
      a('M42 96Q13 21 66 74Z',pink,-1,2.3),a('M164 77Q236 10 191 103Z',pink,-1,2.3)),
    s('Mörkt band','Dra ett smalt band från pannan ner till mitten av ansiktet. Låt det smalna av nertill.',
      a('M89 61Q102 57 126 60Q108 91 98 137L90 135Q92 95 89 61Z',dark)),
    masks(dark),maskEyes(),bib(milk),nose(pink),grin(),mouth(),whiskers(),
    roundBody('#8b8077','M186 126Q273 135 280 204Q280 228 121 248Q45 228 63 174Z'),
    s('Flyghuden','Rita de korta böjarna längs magen. Lämna plats för benen på båda sidor.',
      a('M148 198Q188 220 231 184Q223 221 129 248Z',sand,-4)),
    s('Bakben','Gör ett böjt bakben strax under ryggen. Låt det peka framåt mot tassarna.',
      a('M182 242C192 183 241 160 249 202Q252 222 216 244Z','#a09384',-4)),
    aLegs(grey,grey),
    s('Små tassar','Runda av de tre tassarna. Rita två små böjda streck på varje tass för att visa tårna.',
      ...paw(43,267,pink),...paw(103,268,pink),...paw(185,259,pink)),
    s('Fluffig svans','Böj svansen från ryggen ner mot marken. Gör en stor rundad spets under tassarna.',
      a('M251 160C329 214 292 299 140 302Q87 277 195 267Q272 242 251 160Z','#82796f',-2)),
    s('Mörk strimma','Böj en mörk strimma längs svansen från ryggen till spetsen.',
      a('M275 201C302 240 253 292 150 288Q264 266 275 201Z',dark,-1,2.2)));
})(window.RitLinjer);
