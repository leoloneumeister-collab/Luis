import http from 'node:http';
import fs from 'node:fs';
const root=process.env.OUT||'dist';
const types={html:'text/html',md:'text/markdown',xml:'application/xml',txt:'text/plain',css:'text/css'};
const files=new Set(fs.readdirSync(root));
const server=http.createServer((req,res)=>{
 const path=new URL(req.url,'http://localhost').pathname;
 let name=path.slice(1)||'index';
 if(!name.includes('.'))name+='.html';
 const ext=name.split('.').pop();
 if(!files.has(name)||!Object.hasOwn(types,ext)){res.writeHead(404);return res.end('404')}
 const canonical='https://www.pdlr.es/'+(name.startsWith('index.')?'':name.replace(/\.(html|md)$/,''));
 if(ext==='html'&&path.endsWith('.html')){res.writeHead(301,{Location:new URL(canonical).pathname});return res.end()}
 const content=fs.readFileSync(root+'/'+name);
 res.setHeader('Content-Type',types[ext]+'; charset=utf-8');
 if(ext==='md')res.setHeader('Link',`<${canonical}>; rel="canonical"`);
 res.end(content);
});
server.listen(Number(process.env.PORT||4321),'127.0.0.1',()=>console.log(`http://127.0.0.1:${server.address().port}`));
