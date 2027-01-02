'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const read = file => fs.readFileSync(path.join(__dirname,'..','js',file),'utf8');

// Run both production patches and capture the script the loader hands to the browser.
function bundle() {
  return new Promise((resolve,reject) => {
    const loader = 'paint-online-car-reference.js';
    const page = {
      window:{}, Blob, URL:class extends URL { static createObjectURL(blob){ return blob } },
      console:{error:(message,error)=>reject(error || new Error(message))},
      document:{currentScript:{src:'https://fritidsparken.se/js/'+loader},
        createElement:()=>({}), head:{append:script=>resolve(script.src.text())}},
      fetch:async url=>{
        assert.equal(url.pathname,'/js/paint-online-restored-20261024.js');
        return {ok:true,text:()=>read(path.basename(url.pathname))};
      }
    };
    for (const file of ['paint-online-summer-patch.js',loader])
      vm.runInNewContext(read(file),page,{filename:file});
  });
}

test('Måla online prints the current painting and outlines from one button beside the reference', async () => {
  const script = new vm.Script(await bundle());
  const nodes = {}, calls = [];
  let open, dialog, image;
  const title = 'Fjäril';
  const createElement = () => ({
    style:{}, isConnected:true, classList:{add(){},contains(){return false}},
    append(...children){this.children=children}, focus(){}, setAttribute(){}, insertBefore(){}, querySelectorAll:()=>[],
    querySelector:key=>nodes[key]??=createElement(),
    addEventListener(type,fn){ this['on'+type]=fn },
    getContext:()=>({drawImage(){},putImageData(){},getImageData:()=>({data:new Uint8ClampedArray(4)})})
  });
  const links = {querySelector:()=>null,replaceWith(actions){open=actions.children[0]}};
  const card = {dataset:{},querySelector:key=>({'h3':{textContent:title},img:{src:'/fjäril.webp'},'.mandala-links':links})[key]};
  const document = {head:{append(){}},body:{style:{},append:el=>{dialog=el}},
    querySelector:()=>null,querySelectorAll:()=>[card],createElement};
  const window = {addEventListener(){},FPColoringPrint:{openPainting:args=>calls.push(args)}};
  script.runInNewContext({window,document,URL,location:new URL('https://fritidsparken.se/'),mandalas:[],
    MutationObserver:class {observe(){}},Image:class {constructor(){image=this;this.naturalWidth=this.naturalHeight=1}}});
  open.onclick();
  await image.onload();
  const toolbar = dialog.innerHTML.match(/<div class="fp-paint-tools">([\s\S]*?)<\/div>/)[1];
  assert.equal((dialog.innerHTML.match(/<button\b[^>]*data-action="print"/g)||[]).length,1);
  assert.match(toolbar,/<button[^>]*data-action="reference"[^>]*>[^<]*<\/button>\s*<button[^>]*data-action="print"[^>]*>/);
  assert.equal(calls.length,0);
  assert.equal(nodes['[data-action="print"]'].disabled,false);
  nodes['[data-action="print"]'].onclick();
  assert.equal(calls.length,1);
  assert.equal(calls[0].title,title);
  assert.equal(calls[0].paint,nodes['.fp-paint-layer']);
  assert.equal(calls[0].lines,nodes['.fp-line-layer']);
});

function printWindow(blocked=false){
  const events=[];
  function element(tag){
    return {tag,children:[],append(...items){this.children.push(...items)},
      setAttribute(k,v){this[k]=v},focus(){},getContext(){
        const paper=this;
        // A small opaque/transparent pixel fixture to check compositing order.
        return {
          fillRect(x,y,w,h){paper.pixels=Array(w*h).fill(this.fillStyle)},
          drawImage(layer){layer.pixels.forEach((value,i)=>{if(value)paper.pixels[i]=value})}
        };
      }
    };
  }
  const doc={documentElement:{},head:element('head'),body:element('body'),createElement:element};
  const popup={document:doc,print:()=>events.push('print'),close:()=>events.push('close')};
  const window={open:(url,target)=>{events.push(target);return blocked?null:popup},alert:message=>events.push(message)};
  const document={getElementById:()=>({addEventListener(){}})};
  vm.runInNewContext(read('coloring-print.js'),{window,document,MutationObserver:class {observe(){}}});
  return {events,doc,open:window.FPColoringPrint.openPainting};
}

test('A new print window freezes the painting at full resolution and prints only the paper',()=>{
  for(const [width,height,color] of [[2,3,null],[3,2,'#439ef4'],[2,3,'#cf2011']]){
    const {open,doc,events}=printWindow();
    const paint={width,height,pixels:[color,color]}, lines={width,height,pixels:[null,'#000']};
    open({paint,lines,title:'Räv & uggla'});
    paint.pixels[0]='changed after opening';
    assert.deepEqual(events,['_blank']);
    const [bar,paper]=doc.body.children;
    assert.equal(paper.width,width);
    assert.equal(paper.height,height);
    assert.deepEqual(paper.pixels,[color||'#fff','#000','#fff','#fff','#fff','#fff']);
    assert.equal(bar.children[0].textContent,'Räv & uggla');
    const style=doc.head.children.find(el=>el.tag==='style').textContent;
    assert.ok(style.includes('size:A4 '+(width>height?'landscape':'portrait')));
    assert.match(style,/@media print\s*\{\s*header\s*\{display:none/);
    assert.match(style,/@media print[^]*canvas\{position:fixed;[^}]*width:100%;height:100%;[^}]*object-fit:contain/);
    const [,close,print]=bar.children;
    print.onclick();close.onclick();
    assert.deepEqual(events,['_blank','print','close']);
  }
});

test('Blocked popups explain how to open the print preview',()=>{
  const {events,open}=printWindow(true);
  open({});
  assert.match(events[1],/popupfönster/);
});
