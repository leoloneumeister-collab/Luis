const fs=require('node:fs'), os=require('node:os'), path=require('node:path'), assert=require('node:assert/strict'),{execFileSync}=require('node:child_process');
const {load}=require('cheerio'),{marked}=require('marked');
const root='https://www.pdlr.es',read=f=>fs.readFileSync('dist/'+f,'utf8');
const pages=new Map(),titles=new Set(),descs=new Set();let count=0;
const sitemap=load(read('sitemap.xml'),{xml:true});
const urls=sitemap('loc').toArray().map(n=>sitemap(n).text());
assert(read('robots.txt').includes('Sitemap: '+root+'/sitemap.xml'));assert(read('robots.txt').includes('Allow: /'));
const css=read('site.css');assert.match(css,/\.js \.screen>\*\{opacity:0;transition:/);assert.match(css,/prefers-reduced-motion:reduce/);for(const m of ['brote','marea','aliento','cinta','latido'])assert(css.includes('[data-motion='+m+']'),m);
for(const f of fs.readdirSync('dist').filter(f=>f.endsWith('.html'))){
 const $=load(read(f)),url=root+'/'+(f==='index.html'?'':f.slice(0,-5)),md=f.replace('.html','.md');
 pages.set(url,$);if(f==='index.html'){const home=$('main').text();assert(home.includes('12221\nMiembros'));assert(home.includes('7\nGrupos de trabajo'));assert(home.includes('27\nIniciativas Activas'));assert(read('index.md').includes('12221\n\nMiembros'));assert(read('index.md').includes('7\n\nGrupos de trabajo'));assert(read('index.md').includes('27\n\nIniciativas Activas'));assert.equal($('.stat').length,3);for(const tone of ['ecology','peace','love'])assert.equal($(`.screen[data-tone=${tone}]`).length,1,tone)}assert.equal($('html').attr('lang'),'es');assert.equal($('main h1').length,1);assert.equal($('script[type="application/ld+json"]').length,1);assert.equal($('script').length,3);assert.equal($('.skip-link').attr('href'),'#main-content');assert.equal($('#main-content').length,1);assert.equal($('.opening').length,f==='index.html'?1:0);assert($('.screen[data-motion]').length>0);
 assert.equal($('link[rel=canonical]').attr('href'),url);assert.equal($('link[type="text/markdown"]').attr('href'),root+'/'+md);
 const title=$('title').text(),desc=$('meta[name=description]').attr('content');assert(title&&desc);titles.add(title);descs.add(desc);
 for(const [key,value] of Object.entries({title,description:desc,url}))assert.equal($(`meta[property="og:${key}"]`).attr('content'),value);
 const graph=JSON.parse($('script[type="application/ld+json"]').text());assert.deepEqual(graph['@graph'].map(o=>o['@type']),['Organization','WebSite','WebPage']);assert.equal(graph['@graph'][2].url,url);
 assert(read('_headers').includes('/'+md+'\n  Content-Type: text/markdown; charset=utf-8\n  Link: <'+url+'>; rel="canonical"'));assert(read('llms.txt').includes('('+root+'/'+md+')'));
 const raw=read(md);assert(raw.includes('canonical: '+url+'\nlang: es'));const m=load(marked.parse(raw.replace(/^---\n[\s\S]*?\n---\n/,''),{gfm:false}));
 const blocks=q=>q('h1,h2,h3,p').toArray().map(n=>[n.name,q(n).text()]);
 const links=q=>q('a').not('.skip-link').toArray().map(n=>[q(n).text(),new URL(q(n).attr('href'),url).href]);
 assert.deepEqual(blocks($),blocks(m),f);assert.deepEqual(links($),links(m),md);for(const n of m('a').toArray())new URL(m(n).attr('href'));
 let previous=0;for(const [t] of blocks($))if(t!=='p'){assert(+t[1]<=previous+1);previous=+t[1]}
}
assert.deepEqual([...pages.keys()].sort(),urls.sort());assert.equal(titles.size,pages.size);assert.equal(descs.size,pages.size);
for(const [url,$] of pages)for(const n of $('a').not('.skip-link').toArray()){
 const u=new URL($(n).attr('href'),url);if(u.origin!==root)continue;
 const target=pages.get(root+u.pathname);assert(target,u.href);if(u.hash)assert.equal(target(u.hash).length,1,u.href);count++;
}
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'pdlr-'));
try{const data=JSON.parse(fs.readFileSync('inventario.json'));const d=data.find(x=>x.url===root+'/');const token='TEST-PDLR-123';d.text=d.text.replace('Ecología, paz y amor',token);fs.writeFileSync(tmp+'/in.json',JSON.stringify(data));execFileSync(process.execPath,['build.mjs',tmp+'/in.json'],{env:{...process.env,OUT:tmp+'/out'}});for(const ext of ['html','md'])assert(fs.readFileSync(tmp+'/out/index.'+ext,'utf8').includes(token))}finally{fs.rmSync(tmp,{recursive:true,force:true})}
console.log('OK:',pages.size,'pares HTML/Markdown;',count,'enlaces internos; metadatos, mapa, robots y recompilación');
