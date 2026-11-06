import {test} from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {createInquiryServer} from './inquiry-server.mjs';
test('validates inputs, fixed recipient, provider acceptance and retry safety',async()=>{
 let calls=0,payload;
 const server=createInquiryServer({key:'test-key',send:async(_url,options)=>{calls++;payload=JSON.parse(options.body);return Response.json({id:'test-receipt'});}});
 server.listen(0,'127.0.0.1');await once(server,'listening');
 try{const url='http://127.0.0.1:'+server.address().port;
 const submit=(data,id='testing-request-0001',origin='https://emstudios.tech')=>fetch(url+'/inquiries',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json','Idempotency-Key':id},body:JSON.stringify(data)});
 const data={name:'Test sender',email:'sender@example.com',service:'Web Development',message:'Test inquiry',website:''};
 assert.equal((await submit(data,undefined,'https://evil.example')).status,403);
 assert.equal((await submit({...data,email:'bad'})).status,400);
 assert.equal((await submit({...data,message:'a'.repeat(4001)})).status,400);
 assert.equal((await submit(data)).status,200);assert.equal((await submit(data)).status,200);assert.equal(calls,1);
 assert.deepEqual(payload.to,['contact@emstudios.tech']);assert.equal(payload.reply_to,data.email);assert.equal(payload.text.includes('Test inquiry'),true);
 assert.equal((await submit({...data,message:'different'})).status,409);
 }finally{await new Promise(r=>server.close(r));}
});
test('never claims delivery without configuration or provider success',async()=>{
 for(const opts of [{key:''},{key:'test',send:async()=>Response.json({error:'failed'},{status:403})}]){
 const server=createInquiryServer(opts);server.listen(0,'127.0.0.1');await once(server,'listening');
 try{const res=await fetch('http://127.0.0.1:'+server.address().port+'/inquiries',{method:'POST',headers:{'Content-Type':'application/json','Idempotency-Key':'testing-request-0002'},body:JSON.stringify({name:'Test',email:'test@example.com',service:'Web',message:'Test'})});assert.ok(res.status>=500);assert.notEqual((await res.json()).ok,true);}finally{await new Promise(r=>server.close(r));}}
});
