import http from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {createEmiHandler} from './backend/emi-assistant.mjs';
const handleEmi=createEmiHandler();
const root=resolve(process.cwd());
const portIndex=process.argv.indexOf('--port');
const port=Number(process.env.PORT || (portIndex>=0?process.argv[portIndex+1]:3000));
const types={'.json':'application/json; charset=utf-8','.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.mp4':'video/mp4','.woff2':'font/woff2'};
http.createServer(async(req,res)=>{try{
 if(new URL(req.url,'http://localhost').pathname==='/api/emi-chat'){
  const chunks=[];let bytes=0;
  for await(const chunk of req){bytes+=chunk.length;if(bytes>12000){res.writeHead(413,{'Content-Type':'application/json'}).end(JSON.stringify({error:'Message too large'}));return;}chunks.push(chunk);}
  const host=req.headers.host||'localhost';const scheme=req.headers['x-forwarded-proto']||'http';
  const request=new Request(scheme+'://'+host+req.url,{method:req.method,headers:req.headers,...(!['GET','HEAD'].includes(req.method)?{body:Buffer.concat(chunks)}:{})});
  const result=await handleEmi(request);res.writeHead(result.status,Object.fromEntries(result.headers)).end(Buffer.from(await result.arrayBuffer()));return;
 }
 let path=resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(path===root||new URL(req.url,'http://localhost').pathname.endsWith('/'))path=resolve(path,'index.html');if(!path.startsWith(root+sep)){res.writeHead(403).end();return;}const data=await readFile(path);res.writeHead(200,{'Content-Type':types[extname(path)]||'application/octet-stream'}).end(data);}catch{res.writeHead(404).end('Not found');}}).listen(port,'0.0.0.0');
