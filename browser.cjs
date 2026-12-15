const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const urls=[...require('fs').readFileSync('dist/sitemap.xml','utf8').matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>new URL(m[1]).pathname);
(async()=>{
 const browser=await chromium.launch();
 try{
 for(const width of [320,390,768,1440])for(const zoom of [1,2]){
  const page=await browser.newPage({javaScriptEnabled:false,reducedMotion:zoom===2?'reduce':'no-preference',viewport:{width:Math.floor(width/zoom),height:Math.floor(900/zoom)}});
  for(const path of urls){
   const response=await page.goto('http://127.0.0.1:4321'+path);assert.equal(response.status(),200);
   assert.equal(await page.locator('h1').count(),1);
   const state=await page.evaluate(()=>({overflow:document.documentElement.scrollWidth>innerWidth+1,clipped:[...document.querySelectorAll('p,h1,h2,h3')].some(el=>el.scrollHeight>el.clientHeight+2&&getComputedStyle(el).overflow==='hidden'),reduced:matchMedia('(prefers-reduced-motion:reduce)').matches}));
   assert.deepEqual(state,{overflow:false,clipped:false,reduced:zoom===2},`${path} ${width}/${zoom}`);
   for(const link of await page.locator('a').all()){
    await page.keyboard.press('Tab');assert(await link.evaluate(a=>a===document.activeElement&&getComputedStyle(a).outlineStyle!=='none'&&a.getBoundingClientRect().bottom>0&&a.getBoundingClientRect().top<innerHeight),path);
   }
   console.log('OK',path,width,zoom);
  }
  await page.close();
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
