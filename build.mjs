import fs from 'node:fs';
import assert from 'node:assert/strict';
const base='https://www.pdlr.es';
const abs=s=>new URL(s,base).href;
const input=JSON.parse(fs.readFileSync(process.argv[2]||'inventario.json','utf8'));
const pages=new Map();
for(const d of input){
 if(!d.url||!d.text?.includes('\nES\n'))continue;
 const path=new URL(d.url).pathname;
 if(!pages.has(path))pages.set(path,d);
}
const overrides=JSON.parse(fs.readFileSync('content-overrides.json','utf8'));
const memberCount=String(overrides.homeMemberCount);
const workingGroupCount=String(overrides.homeWorkingGroupCount);
const workingGroupLabel=String(overrides.homeWorkingGroupLabel);
const activeInitiativesCount=String(overrides.homeActiveInitiativesCount);
assert(/^\d+$/.test(memberCount),'homeMemberCount must be numeric');
assert(/^\d+$/.test(workingGroupCount),'homeWorkingGroupCount must be numeric');
assert(workingGroupLabel.trim(),'homeWorkingGroupLabel must be nonempty');
assert(/^\d+$/.test(activeInitiativesCount),'homeActiveInitiativesCount must be numeric');
const homeSource=pages.get('/');
assert(homeSource&&/\n\d+\nMiembros\n/.test(homeSource.text),'Homepage member count not found');
homeSource.text=homeSource.text.replace(/\n\d+\nMiembros\n/,`\n${memberCount}\nMiembros\n`);
const localChapters=/\n\d+\nCapítulos Locales\n/;
assert(localChapters.test(homeSource.text),'Homepage local chapter count not found');
homeSource.text=homeSource.text.replace(localChapters,`\n${workingGroupCount}\n${workingGroupLabel}\n`);
const activeInitiatives=/\n\d+\nIniciativas Activas\n/;
assert(activeInitiatives.test(homeSource.text),'Homepage active initiatives count not found');
homeSource.text=homeSource.text.replace(activeInitiatives,`\n${activeInitiativesCount}\nIniciativas Activas\n`);
const routes=['/','/about','/values','/initiatives','/get-involved','/news','/contact'];
if(pages.get('/privacy')?.blocks.some(([t])=>t==='h1'))routes.push('/privacy');
const out=process.env.OUT||'dist';fs.mkdirSync(out,{recursive:true});
const write=(name,s)=>fs.writeFileSync(out+'/'+name,s);
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const md=s=>s.replace(/([\\`*_[\]<>])/g,'\\$1');
const anchors=new Map(Object.entries({'Ecología':'ecology','Paz':'peace','Amor':'love','Apoya Nuestro Trabajo':'donate','Únete a PDLr':'join','Voluntariado':'volunteer','Próximos Eventos':'events'}));
const docs=[],headers=[];
write('site.css',fs.readFileSync('site.css'));
for(const path of routes){
 const src=pages.get(path);assert(src?.status===200,path);
 const url=abs(path),file=path.slice(1)||'index',home=path==='/';
 const lines=src.text.split('\nES\n')[1].split('\n').map(s=>s.trim()).filter(Boolean);
 const cut=lines.lastIndexOf('PDLr');assert(cut>0);
 const body=lines.slice(0,cut),foot=lines.slice(cut);
 const title=home?`PDLr — ${body[0]} · ${body[1]}`:`${body[0]} · PDLr`,description=body[home?2:1];
 const markdown=abs('/'+file+'.md');docs.push({url,title,markdown});
 const graph={'@context':'https://schema.org','@graph':[
  {'@type':'Organization','@id':base+'/#org',name:foot[1],alternateName:foot[0],url:abs('/')},
  {'@type':'WebSite','@id':base+'/#site',name:foot[0],url:abs('/'),publisher:{'@id':base+'/#org'},inLanguage:'es'},
  {'@type':'WebPage','@id':url+'#page',name:title,url,description,inLanguage:'es',isPartOf:{'@id':base+'/#site'}}]};
 let html=`<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title><meta name="description" content="${esc(description)}"><link rel="canonical" href="${url}"><link rel="alternate" type="text/markdown" href="${markdown}"><link rel="stylesheet" href="/site.css">`;
 for(const [k,v] of Object.entries({title,description,url,type:'website',site_name:'PDLr',locale:'es_ES'}))html+=`<meta property="og:${k}" content="${esc(v)}">`;
 html+=`<script type="application/ld+json">${JSON.stringify(graph).replaceAll('<','\\u003c')}</script><script>document.documentElement.classList.add('js')</script></head><body><a class="skip-link" href="#main-content">Saltar al contenido</a>${home?'<div class="opening" aria-hidden="true"></div>':''}<main id="main-content">`;
 let text=`---\ntitle: ${JSON.stringify(title)}\ncanonical: ${url}\nlang: es\n---\n\n`;
 function emit(t,s,href='',id='',cls=''){
  let h=esc(s),m=md(s);
  if(href){const u=new URL(href,url);assert(['https:','mailto:'].includes(u.protocol));const dest=u.origin===base?u.pathname+u.search+u.hash:u.href;h=`<a href="${esc(dest)}">${h}</a>`;m=`[${m}](${u.href})`}
  html+=`<${t}${id?` id="${id}"`:''}${cls?` class="${cls}"`:''}><span>${h}</span></${t}>\n`;
  text+=(t==='p'?'':'#'.repeat(Number(t[1]))+' ')+m+'\n\n';
 }
 const links=new Map(src.links.filter(([s])=>s));
 const socials=src.links.filter(([s,u])=>!s&&new URL(u).origin!==base);
 function social(list){for(const [,u] of list){const label=({facebook:'Facebook',instagram:'Instagram',tiktok:'TikTok',youtube:'YouTube'})[new URL(u).hostname.split('.')[1]];if(label)emit('p',label,u)}}
 const heads=new Map(src.blocks.filter(([t])=>/^h[123]$/.test(t)).map(([t,s])=>[s,t]));
 const controls=new Set(src.blocks.filter(([t])=>t==='button').map(([,s])=>s));
 const groups=[];let group,level2=false,pending=false;
 function start(){group=[];groups.push(group)}
 if(home){start();group.push(['h1','PDLr','','','brand'],['p',body[1],'','','lead']);body.splice(1,1)}
 src.omittedControls=['Iniciar Sesión','ES'];
 for(let i=0;i<body.length;i++){
  const s=body[i].replace(/^[💚📧🔒] /u,'');
  let tag=heads.get(s)||'p';if(home&&i===0)tag='h2';
  if(tag==='h3'&&!level2)tag='h2';if(heads.get(s)==='h2'||home&&i===0)level2=true;
  if(path==='/contact'&&i>3&&s==='Correo Electrónico')tag='p';
  const category=path==='/news'&&heads.has(body[i+1])&&['Paz','Ecología','Amor','Comunidad'].includes(s);
  const prefix=category||/^(En Revisión|En Borrador|\d{1,2})$/.test(s)&&!home;
  let href=home&&tag==='p'?links.get(s)||'':'';
  if(s.includes('@')&&!s.includes(' '))href='mailto:'+s;
  if(s==='Ver oportunidades de voluntariado')href='/get-involved#volunteer';
  if(s==='Explorar Oportunidades')href='/initiatives';
  if(s==='Conectar'&&body[i-1].includes('@'))href='mailto:'+body[i-1];
  if(controls.has(s)&&!href&&tag==='p'&&!category&&!s.endsWith('€')){src.omittedControls.push(s);continue}
  if(!group||prefix||tag!=='p'&&!pending||home&&(body[i+1]==='Miembros'||s.startsWith('"')))start();
  if(prefix)pending=true;if(tag!=='p')pending=false;
  const id=tag==='p'?'':anchors.get(s)||'';
  for(const part of s.length>240?s.split(/(?<=\.) (?=[A-ZÁÉÍÓÚ])/):[s])group.push([tag,part,href,id,home&&tag==='p'&&/^\d+$/.test(part)?'stat':'']);
 }
 for(const [screenIndex,g] of groups.entries()){
  if(!g.length)continue;
  const motions=['brote','marea','aliento','cinta','latido'];
  const tone=g.map(r=>r[3]).find(id=>['ecology','peace','love'].includes(id));
  const motion=({ecology:'brote',peace:'aliento',love:'latido'})[tone]||motions[screenIndex%motions.length];
  html+=`<div class="screen" data-motion="${motion}"${tone?` data-tone="${tone}"`:''}>`;
  for(const [lineIndex,row] of g.entries()){const before=html.length;emit(...row);html=html.slice(0,before)+html.slice(before).replace(/^<(h[1-3]|p)/,'<$1 style="--line:'+lineIndex+'"');if(row[1]==='Mantente al día con nuestras actividades, eventos y noticias.')social(socials.slice(0,4))}
  html+='</div>';
 }
 html+='</main><footer><nav>';
 for(const [s,u] of src.links.slice(1,8))emit('p',s,u);
 html+='</nav>';
 for(const [i,s] of foot.entries()){
  if(i===0){emit('p',s,'/');continue}
  if([3,8,12].includes(i)){emit('h2',s);continue}
  if(i===foot.length-1){social(socials.slice(-4));if(routes.includes('/privacy'))emit('p','política de privacidad','/privacy')}
  emit('p',s,s.includes('@')?'mailto:'+s:links.get(s)||'');
 }
 html+=`</footer><script>try{(function(){var screens=Array.prototype.slice.call(document.querySelectorAll('.screen'));function reveal(s){s.classList.add('is-visible')}if(!('IntersectionObserver' in window)||matchMedia('(prefers-reduced-motion: reduce)').matches){screens.forEach(reveal);return}var root=document.documentElement;function count(span){var end=parseInt(span.textContent,10);if(!(end>0))return;var t0=performance.now(),dur=Math.min(2400,1000+String(end).length*240);span.textContent='0';requestAnimationFrame(function step(now){var k=Math.max(0,Math.min(1,(now-t0)/dur));span.textContent=k<1?Math.round(end*(1-Math.pow(1-k,4))):end;if(k<1)requestAnimationFrame(step)})}var io=new IntersectionObserver(function(entries){entries.forEach(function(e){if(!e.isIntersecting)return;reveal(e.target);e.target.querySelectorAll('.stat span').forEach(count);io.unobserve(e.target)})},{threshold:0.08,rootMargin:'0px 0px -12% 0px'});screens.forEach(function(s){io.observe(s)});var px=-1e4,py=-1e4,fine=matchMedia('(hover: hover) and (pointer: fine)').matches,frame=0;function update(){frame=0;var h=innerHeight;screens.forEach(function(s){var r=s.getBoundingClientRect();if(r.bottom<-h*.2||r.top>h*1.2)return;s.style.setProperty('--sp',((r.top+r.height/2-h/2)/h).toFixed(3));if(!fine||!s.classList.contains('is-visible'))return;Array.prototype.forEach.call(s.children,function(el){var b=el.getBoundingClientRect(),dx=Math.max(b.left-px,0,px-b.right),dy=Math.max(b.top-py,0,py-b.bottom);el.style.setProperty('--near',Math.max(0,1-Math.hypot(dx,dy)/280).toFixed(2))})});if(fine){root.style.setProperty('--mx',px+'px');root.style.setProperty('--my',py+'px')}}function schedule(){if(!frame)frame=requestAnimationFrame(update)}addEventListener('scroll',schedule,{passive:true});addEventListener('resize',schedule);if(fine){addEventListener('pointermove',function(e){px=e.clientX;py=e.clientY;schedule()},{passive:true});root.addEventListener('pointerleave',function(){px=py=-1e4;schedule()})}update()})()}catch(error){document.querySelectorAll('.screen').forEach(function(s){s.classList.add('is-visible')})}</script></body></html>`;write(file+'.html',html);write(file+'.md',text);
 headers.push(`/${file}.md\n  Content-Type: text/markdown; charset=utf-8\n  Link: <${url}>; rel="canonical"`);
}
write('_headers',headers.join('\n')+'\n');
write('sitemap.xml','<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+docs.map(d=>`<url><loc>${d.url}</loc></url>`).join('')+'</urlset>');
write('robots.txt','User-agent: *\nAllow: /\n'+(fs.existsSync('private-rules.txt')?fs.readFileSync('private-rules.txt','utf8'):'')+'\nSitemap: '+abs('/sitemap.xml')+'\n');
write('llms.txt','# PDLr\n\n## Español\n\n'+docs.map(d=>`- [${d.title}](${d.url}) · [Markdown](${d.markdown})`).join('\n')+'\n');
fs.writeFileSync(out+'.inventory.json',JSON.stringify([...pages].map(([path,d])=>({...d,sourceLang:d.lang,lang:'es',destination:path==='/privacy'&&!routes.includes(path)?null:d.url,generatedTitle:docs.find(x=>x.url===d.url)?.title})),null,2));
console.log(docs.length,'páginas en',out);
