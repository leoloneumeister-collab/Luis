// Node 22: npm install --no-save --package-lock=false playwright@1.56.1
// npx playwright install chromium
// node inventario.cjs
// Opcional: node inventario.cjs --manual (cambia de idioma y pulsa Intro para capturar cada vista; q para terminar).
const {chromium}=require('playwright');
const fs=require('node:fs');
const base='https://www.pdlr.es';
const manual=process.argv.includes('--manual');
const routes=new Set(['/','/get-involved','/robots.txt','/sitemap.xml']);
const pages=[];
async function run(){
  const browser=await chromium.launch({headless:!manual});
  try {
    const p=await browser.newPage({locale:'es-ES',serviceWorkers:'block',acceptDownloads:false});
    await p.route('**/*',r=>{
      const req=r.request();
      return ['GET','HEAD'].includes(req.method()) && (!req.isNavigationRequest()||new URL(req.url()).origin===base)?r.continue():r.abort();
    });
    async function capture(status,requested){
      await p.waitForTimeout(1800);
      if(new URL(p.url()).origin!==base)throw Error('Fuera del sitio');
      const data=await p.evaluate(()=>({url:location.href,lang:document.documentElement.lang,title:document.title,text:document.body.innerText,blocks:[...document.querySelectorAll('h1,h2,h3,h4,h5,h6,p,li,button,select,summary')].map(e=>[e.localName,e.innerText,e.ariaLabel]),links:[...document.links].map(a=>[a.innerText,a.href,a.hreflang]),alternates:[...document.querySelectorAll('link[hreflang]')].map(a=>[a.hreflang,a.href])}));
      pages.push({requested,status,...data,destination:data.url});
      for(const [,href] of [...data.links,...data.alternates]){
        const u=new URL(href);
        if(u.origin===base && /^\/[\w/-]*$/.test(u.pathname)&&!u.search)routes.add(u.pathname);
      }
      console.log(data.url,status,data.text.length);
    }
    let count=0;
    for(const route of routes){
      if(++count>40)break;
      try{const res=await p.goto(base+route,{waitUntil:'domcontentloaded',timeout:20000});await capture(res.status(),base+route)}
      catch(e){pages.push({requested:base+route,error:e.message})}
    }
    if(manual){
      const rl=require('node:readline/promises').createInterface({input:process.stdin,output:process.stdout});
      try{await p.goto(base);while(await rl.question('Intro: guardar vista; q: salir > ')!=='q')await capture(null,p.url())}finally{rl.close()}
    }
  }finally{fs.writeFileSync('inventario.json',JSON.stringify(pages,null,2));await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
