import fs from 'node:fs';
import assert from 'node:assert/strict';
const origin='https://www.pdlr.es', abs=s=>new URL(s,origin).href;
const data=JSON.parse(fs.readFileSync(process.argv[2]||'inventario.json','utf8'));
const pages=new Map();
for(const d of data){if(!d.url||!d.text?.includes('\nES\n'))continue;const path=new URL(d.url).pathname;if(!pages.has(path))pages.set(path,d)}
const routes=['/','/about','/values','/initiatives','/get-involved','/news','/contact'];
if(pages.get('/privacy')?.blocks.some(([t])=>t==='h1'))routes.push('/privacy');
const out=process.env.OUT||'dist';fs.mkdirSync(out,{recursive:true});
const write=(name,s)=>fs.writeFileSync(out+'/'+name,s);
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const md=s=>s.replace(/([\\`*_[\]<>])/g,'\\$1');
const anchors={'Ecología':'ecology','Paz':'peace','Amor':'love','Apoya Nuestro Trabajo':'donate','Únete a PDLr':'join','Voluntariado':'volunteer','Próximos Eventos':'events'};
const docs=[],headers=[];
write('site.css',fs.readFileSync('site.css'));
for(const path of routes){
 const src=pages.get(path);assert(src?.status===200,path);
 const url=abs(path),file=path.slice(1)||'index',home=path==='/';
 const lines=src.text.split('\nES\n')[1].split('\n').map(s=>s.trim()).filter(Boolean);
 const cut=lines.lastIndexOf('PDLr');assert(cut>0);
 const content=lines.slice(0,cut),foot=lines.slice(cut);
 const title=home?`PDLr — ${content[0]} · ${content[1]}`:`${content[0]} · PDLr`,description=content[home?2:1];
 const markdown=abs('/'+file+'.md');docs.push({url,title,markdown});
 const graph={'@context':'https://schema.org','@graph':[
  {'@type':'Organization','@id':origin+'/#org',name:foot[1],alternateName:foot[0],url:abs('/')},
  {'@type':'WebSite','@id':origin+'/#site',name:foot[0],url:abs('/'),publisher:{'@id':origin+'/#org'},inLanguage:'es'},
  {'@type':'WebPage','@id':url+'#page',name:title,url,description,inLanguage:'es',isPartOf:{'@id':origin+'/#site'}}]};
 let html=`<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title><meta name="description" content="${esc(description)}"><link rel="canonical" href="${url}"><link rel="alternate" type="text/markdown" href="${markdown}"><link rel="stylesheet" href="/site.css">`;
 for(const [k,v] of Object.entries({title,description,url,type:'website',site_name:'PDLr',locale:'es_ES'}))html+=`<meta property="og:${k}" content="${esc(v)}">`;
 html+=`<script type="application/ld+json">${JSON.stringify(graph).replaceAll('<','\\u003c')}</script></head><body><main>`;
 let text=`---\ntitle: ${JSON.stringify(title)}\ncanonical: ${url}\nlang: es\n---\n\n`;
 function emit(t,s,href='',id='',cls=''){
  let h=esc(s),m=md(s);
  if(href){const u=new URL(href,url);assert(['https:','mailto:'].includes(u.protocol));const dest=u.origin===origin?u.pathname+u.search+u.hash:u.href;h=`<a href="${esc(dest)}">${h}</a>`;m=`[${m}](${u.href})`}
  html+=`<${t}${id?` id="${id}"`:''}${cls?` class="${cls}"`:''}><span>${h}</span></${t}>\n`;
  text+=(t==='p'?'':'#'.repeat(Number(t[1]))+' ')+m+'\n\n';
 }
 const links=new Map(src.links.filter(([s])=>s));
 const socials=src.links.filter(([s,u])=>!s&&new URL(u).origin!==origin);
 function social(list){for(const [,u] of list){const label=({facebook:'Facebook',instagram:'Instagram',tiktok:'TikTok',youtube:'YouTube'})[new URL(u).hostname.split('.')[1]];if(label)emit('p',label,u)}}
 const heads=new Map(src.blocks.filter(([t])=>/^h[123]$/.test(t)).map(([t,s])=>[s,t]));
 const controls=new Set(src.blocks.filter(([t])=>t==='button').map(([,s])=>s));
 const groups=[];let group,level2=false;
 function start(){group=[];groups.push(group)}
 if(home){start();group.push(['h1','PDLr','','','brand'],['p',content[1],'','','lead']);content.splice(1,1)}
 for(let i=0;i<content.length;i++){
  let s=content[i].replace(/^[💚📧🔒] /u,'');
  let tag=heads.get(s)||'p';if(home&&i===0)tag='h2';
  if(tag==='h3'&&!level2)tag='h2';if(heads.get(s)==='h2'||home&&i===0)level2=true;
  if(path==='/contact'&&i>3&&s==='Correo Electrónico')tag='p';
  const prefix=/^(En Revisión|En Borrador|\d{1,2})$/.test(s)&&!home||path==='/news'&&heads.has(content[i+1])&&['Paz','Ecología','Amor','Comunidad'].includes(s);
  if(!group||prefix||tag!=='p'&&!group[0]?.[5]||home&&(s==='12'||s.startsWith('"')))start();
  if(group[0]?.[5]&&tag!=='p')group[0][5]=false;
  let href=home&&tag==='p'?links.get(s)||'':'';
  if(s.includes('@')&&!s.includes(' '))href='mailto:'+s;
  if(s==='Registrarse')href='#join';if(s==='Donar Ahora')href='#donate';if(s==='Ver oportunidades de voluntariado')href='/get-involved#volunteer';
  if(s==='Explorar Oportunidades')href='/initiatives';
  if(s==='Conectar'&&content[i-1].includes('@'))href='mailto:'+content[i-1];
  if(controls.has(s)&&!href&&tag==='p')continue;
  const id=tag==='p'?'':Object.hasOwn(anchors,s)?anchors[s]:'';
  for(const part of s.length>240?s.split(/(?<=\.) (?=[A-ZÁÉÍÓÚ])/):[s])group.push([tag,part,href,id,'',prefix]);
 }
 for(const g of groups){if(!g.length)continue;html+='<div class="screen">';for(const row of g){emit(...row);if(row[1]==='Mantente al día con nuestras actividades, eventos y noticias.')social(socials.slice(0,4))}html+='</div>'}
 html+='</main><footer><nav>';
 for(const [s,u] of src.links.slice(1,8))emit('p',s,u);
 html+='</nav>';
 for(const [i,s] of foot.entries()){
  if(i===0){emit('p',s,'/');continue}
  if([3,8,12].includes(i)){emit('h2',s);continue}
  if(i===foot.length-1){social(socials.slice(-4));if(routes.includes('/privacy'))emit('p','política de privacidad','/privacy')}
  emit('p',s,s.includes('@')?'mailto:'+s:links.get(s)||'');
 }
 write(file+'.html',html+'</footer></body></html>');write(file+'.md',text);
 headers.push(`/${file}.md\n  Content-Type: text/markdown; charset=utf-8\n  Link: <${url}>; rel="canonical"`);
}
write('_headers',headers.join('\n')+'\n');
write('sitemap.xml','<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+docs.map(d=>`<url><loc>${d.url}</loc></url>`).join('')+'</urlset>');
write('robots.txt','User-agent: *\nAllow: /\n'+(fs.existsSync('private-rules.txt')?fs.readFileSync('private-rules.txt','utf8'):'')+'\nSitemap: '+abs('/sitemap.xml')+'\n');
write('llms.txt','# PDLr\n\n## Español\n\n'+docs.map(d=>`- [${d.title}](${d.url}) · [Markdown](${d.markdown})`).join('\n')+'\n');
fs.writeFileSync(out+'.inventory.json',JSON.stringify([...pages].map(([path,d])=>({...d,sourceLang:d.lang,lang:'es',destination:path==='/privacy'&&!routes.includes(path)?null:d.url,generatedTitle:docs.find(x=>x.url===d.url)?.title})),null,2));
console.log(docs.length,'páginas en',out);
