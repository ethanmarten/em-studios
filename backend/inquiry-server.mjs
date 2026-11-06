import http from 'node:http';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
const allowed=new Set(['https://emstudios.tech','https://www.emstudios.tech','https://em-studios-gamma.vercel.app']);
export function createInquiryServer({key=process.env.RESEND_API_KEY,from=process.env.MAIL_FROM||'EM Studios <contact@emstudios.tech>',send=fetch}={}){
 const limits=new Map(),results=new Map();
 const timer=setInterval(()=>{const now=Date.now();for(const [k,v]of limits)if(v.until<now)limits.delete(k);for(const[k,v]of results)if(v.until<now)results.delete(k);},60000);timer.unref();
 const server=http.createServer(async(req,res)=>{
  const origin=req.headers.origin;res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Vary','Origin');
  const reply=(status,data)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(data));};
  if(origin&&!allowed.has(origin))return reply(403,{error:'Origin not allowed'});
  if(origin){res.setHeader('Access-Control-Allow-Origin',origin);res.setHeader('Access-Control-Allow-Methods','POST,GET,OPTIONS');res.setHeader('Access-Control-Allow-Headers','Content-Type,Idempotency-Key');}
  if(req.method==='OPTIONS'){res.writeHead(204);return res.end();}
  if(req.url==='/health'&&req.method==='GET')return reply(200,{ok:true,mailConfigured:!!key});
  if(req.url!=='/inquiries'||req.method!=='POST')return reply(404,{error:'Not found'});
  if(!String(req.headers['content-type']||'').startsWith('application/json'))return reply(415,{error:'Use JSON'});
  const requestId=String(req.headers['idempotency-key']||'');
  if(!/^[a-zA-Z0-9-]{16,80}$/.test(requestId))return reply(400,{error:'Invalid request ID'});
  let size=0,chunks=[];
  try{for await(const chunk of req){size+=chunk.length;if(size>16000){reply(413,{error:'Message too large'});return;}chunks.push(chunk);}}catch{return;}
  let data;try{data=JSON.parse(Buffer.concat(chunks));}catch{return reply(400,{error:'Invalid JSON'});}
  if(!data||typeof data!=='object'||Array.isArray(data))return reply(400,{error:'Invalid message'});
  if(data.website)return reply(400,{error:'Invalid submission'});
  const fields={name:120,email:254,service:160,message:4000};
  for(const[k,max]of Object.entries(fields))if(typeof data[k]!=='string'||!data[k].trim()||data[k].length>max)return reply(400,{error:'Check your '+k});
  if(!/^[^\s@\r\n]+@[^\s@\r\n]+\.[^\s@\r\n]+$/.test(data.email))return reply(400,{error:'Invalid email'});
  const digest=createHash('sha256').update(JSON.stringify(Object.keys(fields).map(k=>data[k]))).digest('hex');
  const previous=results.get(requestId);if(previous){if(previous.digest!==digest)return reply(409,{error:'Request ID already used'});const outcome=await previous.task;return reply(outcome.status,outcome.body);}
  const ip=req.headers['x-render-client-ip']||req.socket.remoteAddress;const now=Date.now();let limit=limits.get(ip);if(!limit||limit.until<now){limit={count:0,until:now+900000};limits.set(ip,limit);}if(++limit.count>5){res.setHeader('Retry-After','900');return reply(429,{error:'Please try again later'});}
  if(!key)return reply(503,{error:'Email delivery is not configured. Please contact contact@emstudios.tech directly.'});
  const task=(async()=>{try{const response=await send('https://api.resend.com/emails',{method:'POST',signal:AbortSignal.timeout(20000),headers:{Authorization:'Bearer '+key,'Content-Type':'application/json','Idempotency-Key':'inquiry-'+requestId},body:JSON.stringify({from,to:['contact@emstudios.tech'],reply_to:data.email.trim(),subject:'Website inquiry — '+data.service.replace(/[\r\n]/g,' ').slice(0,140),text:'Name: '+data.name.trim()+'\nEmail: '+data.email.trim()+'\nService: '+data.service.trim()+'\n\n'+data.message.trim()})});if(!response.ok)return {status:502,body:{error:'Delivery failed. Please try again or contact contact@emstudios.tech.'}};const receipt=await response.json();if(!receipt.id)return {status:502,body:{error:'Delivery could not be confirmed'}};return {status:200,body:{ok:true}};}catch{return{status:502,body:{error:'Delivery timed out. Please retry.'}};}})();
  results.set(requestId,{digest,task,until:now+86400000});const outcome=await task;if(outcome.status!==200)results.delete(requestId);reply(outcome.status,outcome.body);
 });server.on('close',()=>clearInterval(timer));return server;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){const server=createInquiryServer();server.listen(Number(process.env.PORT||10000),'0.0.0.0');process.on('SIGTERM',()=>{server.close(()=>process.exit(0));setTimeout(()=>process.exit(1),25000).unref();});}
