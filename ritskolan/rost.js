// Swedish recorded teaching prompts with no remote speech service or user data.
// The detailed instruction remains visible; the exact text can also be read
// aloud with the device's installed Swedish voice.
(()=>{
  'use strict';
  const base=new URL('./rost/',document.currentScript.src);
  const banks=[
    'start head ears eyes nose mouth body feet tail hair lines details color oval arc round',
    'brows cheeks toes legs wings belly whiskers spots stripes beak shadow shade palette blend tones outline',
    'side inside dots curves straight circle corner edges wheels windows leaf pattern repeat small under top space look shapes time'
  ];
  const entries=new Map();
  banks.forEach((list,k)=>list.split(' ').forEach((name,i)=>entries.set(name,{file:new URL('stod-'+(k+1)+'.mp3',base).href,time:i*5})));
  const rules=[
    [/ögonbryn/,'brows'],[/morrhår/,'whiskers'],[/pupill|blick|ögon|öga/,'eyes'],[/näbb/,'beak'],
    [/nosen|nosa|nos |näsa/,'nose'],[/leend|munnen|tunga/,'mouth'],[/kinder|kind/,'cheeks'],
    [/innerör|öron|örat/,'ears'],[/tår|klor/,'toes'],[/tassar|tassarna/,'feet'],[/benen|benet/,'legs'],
    [/svans|stjärt/,'tail'],[/vingar|vingen/,'wings'],[/mage|magen|buk/,'belly'],[/huvud|ansikt|panna/,'head'],
    [/päls|håret|manen/,'hair'],[/kropp|ryggen/,'body'],[/ränder|rand/,'stripes'],[/fläck/,'spots'],
    [/fönster/,'windows'],[/hjul/,'wheels'],[/blad/,'leaf'],[/frön|prickar/,'dots'],[/oval/,'oval'],
    [/cirkel/,'circle'],[/andra sida|höger sida/,'side'],[/inuti|insidan|inner/,'inside'],
    [/raka|lodrätt|vågrät/,'straight'],[/hörn/,'corner'],[/mönster|rutor/,'pattern'],[/kanten|kanter/,'edges'],
    [/bågar|båge|böj/,'curves'],[/längst ner|nedre/,'under'],[/längst upp|övre/,'top'],
    [/små|detalj|liten/,'small'],[/streck|linje/,'lines'],[/form/,'shapes']
  ];
  const buffers=new Map();let ctx,active,sequence=0;
  function choose(step){
    const {index,last,track,title,text}=step;
    if(track==='farg')return ['outline','palette','tones','blend'][index]||'palette';
    if(track==='ljus')return ['outline','shadow','tones','shade'][index]||'shade';
    if(last && /färg|måla|päls|hudton|fjäderglans|tid på dagen|luft mellan bergen/i.test(title))return 'color';
    if(last && /skugg/i.test(text))return 'shade';
    const a=title.toLocaleLowerCase('sv');
    for(const [rule,id] of rules)if(rule.test(a))return id;
    return index===0?'start':['space','look','time','details','lines'][index%5];
  }
  function context(){
    if(!ctx){
      const AC=window.AudioContext||window.webkitAudioContext;
      if(!AC)throw Error('Audio unavailable');
      ctx=new AC();
    }
    return ctx;
  }
  function unlock(){try {context().resume().catch(()=>{})}catch{}}
  function stop(){
    sequence++;
    if(active){try{active.stop()}catch{}active=null}
  }
  function load(file){
    if(!buffers.has(file)){
      buffers.set(file,fetch(file).then(r=>{if(!r.ok)throw Error('Voice file unavailable');return r.arrayBuffer()})
        .then(data=>context().decodeAudioData(data))
        .catch(e=>{buffers.delete(file);throw e}));
    }
    return buffers.get(file);
  }
  async function play(step){
    stop();
    const ticket=sequence,entry=entries.get(choose(step)),audio=context();
    await Promise.all([audio.resume(),load(entry.file)]);
    if(ticket!==sequence)return;
    const source=audio.createBufferSource();
    source.buffer=await load(entry.file);
    if(ticket!==sequence)return;
    source.playbackRate.value=.95;
    source.connect(audio.destination);active=source;
    source.onended=()=>{if(active===source)active=null};
    source.start(0,entry.time,Math.min(5,source.buffer.duration-entry.time));
  }
  window.RitRost={play,stop,unlock,choose,entries};
})();
