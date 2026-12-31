'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const routes=require('../js/category-routes.js'),generator=require('../tools/category-pages/build.cjs');
const root=path.resolve(__dirname,'..');
const source=generator.loadCatalog(root);
const unique=new Set(routes.all.map(r=>r.path));
assert.equal(unique.size,routes.all.length);
assert.equal(routes.all.length,37);
assert.equal(routes.generated.length,34);
assert.equal(source.drawingSubjects.length,100);
for(const r of routes.all){
  assert.equal(routes.fromPath(r.path+'index.html'),r);
  assert.match(r.path,/^\/(?:[a-z0-9-]+\/)*$/);
}
const result=generator.build(root);
assert.equal(result.pages,34);
assert.equal(generator.sitemap(root),0,'sitemap update is idempotent');
const map=fs.readFileSync(path.join(root,'sitemap.xml'),'utf8');
for(const r of routes.generated){
 const html=fs.readFileSync(path.join(root,r.path.slice(1),'index.html'),'utf8');
 assert.ok(html.includes('rel="canonical" href="'+routes.base+r.path+'"'),r.path+' canonical');
 assert.ok(html.includes('<title>'+r.title),r.path+' title');
 assert.ok(html.includes('CollectionPage')&&html.includes('BreadcrumbList'),r.path+' metadata');
 assert.ok(html.includes('class="fp-static-collection"'),r.path+' actual content without JS');
 assert.ok(map.includes('<loc>'+routes.base+r.path+'</loc>'),r.path+' sitemap');
 const c=generator.content(r,source);
 if(r.key!=='ranking')assert.ok(c.html.includes('<li>'),r.path+' list');
 if(r.kind==='drawing'){
   assert.equal((c.html.match(/<li>/g)||[]).length,source.drawingSubjects.filter(m=>m.category===r.filter).length);
 }
}
assert.ok(!map.includes('<loc>'+routes.base+'/ritskolan/</loc>'),'old alias not in sitemap');
console.log('PASS: 37 unique category URLs, 34 generated collections, canonical metadata, sitemap, 100 drawing motifs.');
