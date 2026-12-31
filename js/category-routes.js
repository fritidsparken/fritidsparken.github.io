/* Shared, stable URLs for navigation, generated collection pages and site maps. */
(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  if(root)root.FPCategoryRoutes=api;
})(typeof window==='undefined'?null:window,function(){
  'use strict';
  const base='https://fritidsparken.se';
  const park=[
    ['Alla','Fritidsparken','/','Gratis aktiviteter, spel och pyssel för barn 6–12 år.'],
    ['Spel','Spel','/spel/','Spela gratis webbläsarspel för barn: racing, sport, äventyr, byggspel och kluriga utmaningar.'],
    ['Skapa','Skapa','/skapa/','Skapande aktiviteter för fritidshem och hemma: måla, forma, bygg och skapa med enkla material.'],
    ['Pyssel','Pyssel','/pyssel/','Kreativa pyssel för barn med material, bilder och instruktioner steg för steg.'],
    ['Mandala','Färglägga','/farglagga/','Gratis målarbilder för barn. Välj bland olika motiv, måla online eller skriv ut på papper.'],
    ['Klippdockor','Klippdockor','/klippdockor/','Färglägg klippdockor, kläder och små figurer. Skriv ut ark och skapa egna lekar.'],
    ['Rita steg-för-steg','How to Draw','/how-to-draw/','Lär dig rita djur, figurer, natur och teknik steg för steg med en animerad penna och svensk ritvägledning.'],
    ['Rast','Rastlekar','/rastlekar/','Lekar på skolgården och fritids med enkla instruktioner, tidsåtgång och material.'],
    ['Fritidsgympa','Fritidsgympa','/fritidsgympa/','Rörelselekar och gympa för barn. Hitta aktiviteter som passar gruppens storlek och tiden ni har.'],
    ['Roliga verktyg','Roliga verktyg','/roliga-verktyg/','Små interaktiva verktyg för fritids: snurrhjul, kluriga bildlekar, ansiktsloppan och lekar att göra tillsammans.'],
    ['origami','Origami','/origami/','Vik origami och pappersflygplan med animerade instruktioner och 3D-vyer.'],
    ['ranking','Topplistan','/topplistan/','Upptäck vilka spel och aktiviteter besökarna lägger mest tid på och öppnar oftast. Topplistan uppdateras löpande.'],
    ['daily','Dagens utmaning','/dagens-utmaning/','Klara tre speluppdrag på Fritidsparken. Samla flugor, klara hål och gör mål. Dina stjärnor och pokaler sparas i den här webbläsaren.'],
    ['Julpyssel','Julpyssel','/julpyssel/','Julpyssel för barn med papper, kottar, färg och enkla material. Följ instruktionerna steg för steg.'],
    ['Halloweenpyssel','Halloweenpyssel','/halloweenpyssel/','Pyssla spöken, pumpor, fladdermöss och andra höstiga dekorationer på fritids eller hemma.'],
    ['pearl','Pärlmönster','/parlmonster/','Välj pärlmönster för pärlplattor. Hitta motiv i olika svårighetsgrader och följ rutmönstret.']
  ].map(([key,title,path,description])=>({key,title,path,description,kind:'park'}));
  const colorData=[
    ['Djur','djur','Målarbilder av djur'],['Bakverk','bakverk','Bakverk att färglägga'],['Squishy','squishy','Söta squishy-motiv'],
    ['Smink','smink','Sminkmotiv att färglägga'],['Bilar','bilar','Bilar att färglägga'],['Stora maskiner','stora-maskiner','Stora maskiner att färglägga'],
    ['Vår','var','Vårmotiv'],['Sommar','sommar','Sommarmotiv'],['Höst','host','Höstmotiv'],['Vinter','vinter','Vintermotiv'],
    ['Halloween','halloween','Halloweenmotiv'],['Jul','jul','Julmotiv'],['Spel','spel','Spelmotiv'],['Pokémon','pokemon','Pokémon-motiv'],
    ['Superhjältar','superhjaltar','Superhjältar att färglägga'],['Fotbollsproffs','fotbollsproffs','Fotbollsproffs att färglägga'],['Fotbollslag','fotbollslag','Fotbollslag att färglägga']
  ];
  const colors=colorData.map(([filter,slug,title])=>({key:'Mandala',filter,path:'/farglagga/'+slug+'/',title,description:'Hitta gratis '+title.toLocaleLowerCase('sv')+' på Fritidsparken. Välj ett motiv, färglägg online eller skriv ut en målarbild.',kind:'color'}));
  const drawings=[
    ['Djur','djur','Rita djur','Lär dig rita djur steg för steg, från enkla djuransikten till detaljerade djur.'],
    ['Saker','saker','Rita saker','Lär dig rita vardagssaker, mat och föremål steg för steg.'],
    ['Figurer','figurer','Rita figurer','Lär dig rita fantasifigurer, robotar, astronauter och porträtt steg för steg.'],
    ['Natur','natur','Rita natur','Lär dig rita blommor, landskap och naturmotiv steg för steg.'],
    ['Teknik','teknik','Rita teknik','Lär dig rita fordon, maskiner och teknikmotiv samt öva perspektiv och skuggning.']
  ].map(([filter,slug,title,description])=>({key:'Rita steg-för-steg',filter,path:'/how-to-draw/'+slug+'/',title,description:description+' Följ pennan och färglägg sist.',kind:'drawing'}));
  const all=[...park,...colors,...drawings],paths=new Map(all.map(x=>[x.path,x]));
  const parkMap=new Map(park.map(x=>[x.key,x]));
  const normalize=path=>path.replace(/index\.html$/,'').replace(/\/?$/,'/');
  function fromPath(path){return paths.get(normalize(path))||null;}
  function parkPath(key){return parkMap.get(key)?.path||'/';}
  function colorPath(filter){return colors.find(a=>a.filter===filter)?.path||parkPath('Mandala');}
  function drawingPath(filter){return drawings.find(a=>a.filter===filter)?.path||parkPath('Rita steg-för-steg');}
  const generated=all.filter(a=>!['/','/origami/','/rastlekar/'].includes(a.path));
  return {base,park,colors,drawings,all,generated,fromPath,parkPath,colorPath,drawingPath};
});
