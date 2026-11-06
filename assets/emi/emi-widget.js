import {bounds,contain,stepBody,clamp} from './emi-motion.js?v=20261106b';
import {createFlatEmi} from './emi-flat.js?v=20261106b';

const asset=new URL('.',import.meta.url);
const host=document.createElement('div');host.id='emi-companion';host.setAttribute('data-notranslate','');
const root=host.attachShadow({mode:'open'});
const css=document.createElement('link');css.rel='stylesheet';css.href=new URL('emi-widget.css?v=20261106b',asset);root.append(css);
const template=document.createElement('template');
template.innerHTML=`<div class="avatar-wrap"><button class="avatar" type="button" aria-expanded="false" aria-controls="emi-panel"><span class="avatar-shadow"></span><span class="avatar-fallback" aria-hidden="true"></span><canvas aria-hidden="true"></canvas></button><div class="tools"><button class="tool motion" type="button" aria-pressed="false">Ⅱ</button><button class="tool minimize" type="button">×</button></div><div class="hint" hidden></div></div><button class="restore" type="button" hidden><span></span>EMi</button><section class="panel" id="emi-panel" role="dialog" aria-modal="false" aria-labelledby="emi-title" hidden><header class="panel-header"><span class="badge" aria-hidden="true">EMi</span><div><h2 class="panel-title" id="emi-title">EMi</h2><p class="panel-subtitle"></p></div><div class="header-actions"><button class="icon-btn clear" type="button">↺</button><button class="icon-btn close" type="button">×</button></div></header><div class="messages" role="log" aria-live="polite" aria-relevant="additions" aria-label="Conversation"></div><div class="suggestions"></div><p class="status" role="status" aria-live="polite"></p><form class="chat-form"><label class="sr-only" for="emi-input"></label><input class="chat-input" id="emi-input" name="message" type="text" autocomplete="off" maxlength="700" required><button class="send" type="submit" aria-label="Send">↑</button></form><p class="footer-note"></p></section>`;
root.append(template.content.cloneNode(true));document.body.append(host);
const $=s=>root.querySelector(s);
const wrap=$('.avatar-wrap'),avatar=$('.avatar'),canvas=$('canvas'),fallback=$('.avatar-fallback'),panel=$('.panel'),input=$('.chat-input'),messages=$('.messages'),status=$('.status'),hint=$('.hint');
const flat=createFlatEmi(fallback);
const storage={get(k){try{return localStorage.getItem(k);}catch{return null;}},set(k,v){try{localStorage.setItem(k,v);}catch{}}};
const motionPreference=matchMedia('(prefers-reduced-motion: reduce)');
let ar=document.documentElement.lang==='ar',paused=storage.get('emi-motion')==='paused',minimized=storage.get('emi-minimized')==='1';
let open=false,busy=false,blocked=false,drag=null,suppressClick=false,raf=0,timer=0,lastFrame=0,renderer=null,scene=null,camera=null,model=null,threeLoading=false,glFailed=false,controller=null,history=[],mode='ready';
let size={width:136,height:174},box,body={x:0,y:0,vx:0,vy:0,angle:0,spin:0},falling=false,landUntil=0,talkingUntil=0,waveUntil=performance.now()+2800,lastInteraction=performance.now(),scrollLean=0,lastScroll=window.scrollY,look={x:0,y:0},pointer={x:0,y:0},pose='wave';
const t=(en,arabic)=>ar?arabic:en;
function viewport(){return {width:document.documentElement.clientWidth,height:window.visualViewport?.height||window.innerHeight};}
function resize(first=false){
 const v=viewport(),mobile=v.width<=600;size={width:mobile?106:136,height:mobile?140:174};box=bounds(v.width,v.height,size);
 if(first){body.x=ar?14:box.right-10;body.y=box.bottom;}else contain(body,box);
 if(renderer){renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));renderer.setSize(size.width,size.height,false);camera.left=-2.4*size.width/size.height;camera.right=2.4*size.width/size.height;camera.updateProjectionMatrix();}
 position();wake();
}
function position(){avatar.style.rotate=body.angle+'rad';wrap.style.transform=`translate3d(${body.x.toFixed(1)}px,${body.y.toFixed(1)}px,0)`;panel.dataset.side=body.x+size.width/2<viewport().width/2?'left':'right';}
function updateLabels(){
 ar=document.documentElement.lang==='ar';host.dir=ar?'rtl':'ltr';
 avatar.setAttribute('aria-label',t('EMi assistant. Click to chat, or drag to play.','المساعد إيمي. اضغط للمحادثة أو اسحب للّعب.'));
 $('.motion').setAttribute('aria-label',paused?t('Resume EMi motion','استئناف حركة إيمي'):t('Pause EMi motion','إيقاف حركة إيمي'));
 $('.motion').setAttribute('aria-pressed',String(paused));$('.motion').textContent=paused?'▶':'Ⅱ';host.toggleAttribute('data-paused',paused||motionPreference.matches);
 $('.minimize').setAttribute('aria-label',t('Minimize EMi','تصغير إيمي'));$('.restore').setAttribute('aria-label',t('Show EMi assistant','إظهار المساعد إيمي'));
 $('.panel-subtitle').textContent=mode==='ai'?t('EM Studios · AI assistant','EM Studios · مساعد ذكي'):mode==='guide'?t('EM Studios · Studio guide','EM Studios · دليل الاستوديو'):t('Your EM Studios companion','مساعدك في EM Studios');
 $('.close').setAttribute('aria-label',t('Close conversation','إغلاق المحادثة'));$('.clear').setAttribute('aria-label',t('Clear this conversation','مسح هذه المحادثة'));
 input.placeholder=t('Ask about your next project…','اسأل عن مشروعك القادم…');$('.sr-only').textContent=t('Your question for EMi','سؤالك لإيمي');$('.send').setAttribute('aria-label',t('Send message','إرسال الرسالة'));messages.setAttribute('aria-label',t('Conversation with EMi','المحادثة مع إيمي'));
 $('.footer-note').textContent=mode==='guide'?t('Studio guide · Published company information. No inquiry is sent from chat.','دليل الاستوديو · معلومات الشركة المنشورة. المحادثة لا ترسل استفسارًا تلقائيًا.'):t('Messages may be processed by our AI provider. Confirm scope with the team.','قد تعالج خدمة الذكاء الاصطناعي رسائلك. أكّد نطاق المشروع مع الفريق.');
 hint.textContent=t('Click to chat · Drag to play','اضغط لتسأل · اسحب للّعب');
 const suggestions=[['I need a website','أحتاج موقعًا'],['AI automation','أتمتة بالذكاء الاصطناعي'],['Explore your work','شاهد أعمالكم'],['How do I start?','كيف أبدأ؟']];
 $('.suggestions').replaceChildren(...suggestions.map(([en,arabic])=>{const b=document.createElement('button');b.type='button';b.className='suggestion';b.textContent=t(en,arabic);b.disabled=busy;b.addEventListener('click',()=>send(b.textContent));return b;}));
}
function addMessage(role,text,links=[]){
 const div=document.createElement('div');div.className='message '+role;
 if(role==='assistant'){const label=document.createElement('span');label.className='message-name';label.textContent='EMi';div.append(label);}
 const p=document.createElement('p');p.textContent=text;div.append(p);
 if(links.length){const actions=document.createElement('div');actions.className='message-links';for(const link of links.slice(0,3)){try{const url=new URL(link.url);if(url.protocol!=='https:'||url.hostname!=='emstudios.tech')continue;const a=document.createElement('a');a.href=url.href;a.textContent=link.label+' ↗';a.addEventListener('click',event=>{if(url.pathname==='/'&&url.hash==='#contact'&&document.querySelector('.contact-trigger')){event.preventDefault();closeChat(false);document.querySelector('.contact-trigger').click();}else closeChat(false);});actions.append(a);}catch{}}div.append(actions);}
 messages.append(div);messages.scrollTop=messages.scrollHeight;return div;
}
function welcome(){addMessage('assistant',t('Hi, I’m EMi. Tell me what you’d like to build or improve, and I’ll help you explore the next step.','أهلًا، أنا إيمي. احكيلي شو حابب تبني أو تطوّر، وبساعدك تتعرّف على الخطوة التالية.'));}
function interact(){lastInteraction=performance.now();hint.hidden=true;wake();}
function openChat(){
 if(blocked)return;interact();open=true;panel.hidden=false;avatar.setAttribute('aria-expanded','true');position();if(!messages.children.length)welcome();input.focus({preventScroll:true});wake();load3D();
}
function closeChat(focus=true){open=false;panel.hidden=true;avatar.setAttribute('aria-expanded','false');if(focus)avatar.focus({preventScroll:true});interact();}
async function send(text){
 text=text.trim();if(!text||busy)return;if(text.length>700)return;
 interact();if(!open)openChat();busy=true;controller=new AbortController();input.value='';$('.send').disabled=true;$('.chat-form').setAttribute('aria-busy','true');updateLabels();
 history.push({role:'user',content:text});history=history.slice(-5);if(history[0]?.role==='assistant')history.shift();addMessage('user',text);
 const typing=document.createElement('div');typing.className='message assistant';typing.setAttribute('aria-hidden','true');typing.innerHTML='<span class="typing"><i></i><i></i><i></i></span>';messages.append(typing);messages.scrollTop=messages.scrollHeight;
 status.textContent=t('EMi is thinking…','إيمي يفكّر…');wake();
 const timeout=setTimeout(()=>controller?.abort('timeout'),23000);
 try{
  const response=await fetch('/api/emi-chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({language:ar?'ar':'en',messages:history}),signal:controller.signal});
  if(!response.ok)throw new Error(response.status===429?'rate':'network');const result=await response.json();if(typeof result.message!=='string')throw new Error('network');
  mode=result.mode==='ai'?'ai':'guide';host.dataset.chatMode=mode;host.dataset.chatNotice=typeof result.notice==='string'?result.notice:'';typing.remove();addMessage('assistant',result.message,Array.isArray(result.links)?result.links:[]);history.push({role:'assistant',content:result.message.slice(0,700)});history=history.slice(-6);talkingUntil=performance.now()+2300;status.textContent='';updateLabels();
 }catch(error){
  typing.remove();if(controller?.signal.reason!=='clear'){const message=error.message==='rate'?t('A few too many messages. Please wait a few minutes, or contact the studio directly.','وصلت رسائل كثيرة. انتظر دقائق قليلة أو تواصل مع الفريق مباشرة.'):t('I couldn’t connect just now. Your question is below so you can retry, or use the project inquiry.','تعذّر الاتصال الآن. أعدت سؤالك للأسفل لتقدر تحاول مجددًا، أو تستخدم نموذج الاستفسار.');addMessage('error',message);input.value=text;status.textContent='';}
 }finally{clearTimeout(timeout);busy=false;controller=null;$('.send').disabled=false;$('.chat-form').removeAttribute('aria-busy');updateLabels();wake();}
}
$('.chat-form').addEventListener('submit',event=>{event.preventDefault();send(input.value);});
$('.close').addEventListener('click',()=>closeChat());
$('.clear').addEventListener('click',()=>{controller?.abort('clear');history=[];messages.replaceChildren();status.textContent='';mode='ready';welcome();input.value='';input.focus({preventScroll:true});updateLabels();});
root.addEventListener('keydown',event=>{if(event.key==='Escape'&&open){event.stopPropagation();closeChat();}});
$('.motion').addEventListener('click',()=>{paused=!paused;storage.set('emi-motion',paused?'paused':'running');updateLabels();interact();});
function minimize(value){minimized=value;storage.set('emi-minimized',value?'1':'0');wrap.hidden=value;$('.restore').hidden=!value;if(value){closeChat(false);stop();}else{resize();interact();waveUntil=performance.now()+1800;load3D();}}
$('.minimize').addEventListener('click',()=>minimize(true));$('.restore').addEventListener('click',()=>minimize(false));
avatar.addEventListener('click',event=>{if(suppressClick){suppressClick=false;event.preventDefault();return;}if(open)closeChat();else openChat();});
avatar.addEventListener('contextmenu',event=>event.preventDefault());
avatar.addEventListener('pointerdown',event=>{
 if(event.button!==0||blocked)return;suppressClick=false;interact();falling=false;body.vx=body.vy=body.spin=0;body.angle=0;
 drag={id:event.pointerId,startX:event.clientX,startY:event.clientY,grabX:event.clientX-body.x,grabY:event.clientY-body.y,lastX:event.clientX,lastY:event.clientY,lastTime:performance.now(),vx:0,vy:0,moved:false};
 avatar.setPointerCapture(event.pointerId);wrap.setAttribute('data-tools','');wake();
});
avatar.addEventListener('pointermove',event=>{
 if(!drag||event.pointerId!==drag.id)return;const now=performance.now(),dt=Math.max(8,now-drag.lastTime);
 if(Math.hypot(event.clientX-drag.startX,event.clientY-drag.startY)>6)drag.moved=true;
 if(drag.moved){if(open)closeChat(false);body.x=event.clientX-drag.grabX;body.y=event.clientY-drag.grabY;contain(body,box);drag.vx=.5*drag.vx+.5*(event.clientX-drag.lastX)/dt*1000;drag.vy=.5*drag.vy+.5*(event.clientY-drag.lastY)/dt*1000;position();suppressClick=true;}
 drag.lastX=event.clientX;drag.lastY=event.clientY;drag.lastTime=now;wake();
});
function release(event,cancel=false){
 if(!drag||event.pointerId!==drag.id)return;const held=drag;drag=null;wrap.removeAttribute('data-tools');
 if(avatar.hasPointerCapture(event.pointerId))avatar.releasePointerCapture(event.pointerId);
 if(held.moved){suppressClick=true;const fresh=performance.now()-held.lastTime<110;body.vx=cancel||!fresh?0:clamp(held.vx,-1500,1500);body.vy=cancel||!fresh?0:clamp(held.vy,-1600,1600);body.spin=clamp(body.vx*.0025,-4,4);
  if(motionPreference.matches||paused){body.y=box.bottom;body.vx=body.vy=body.spin=0;body.angle=0;landUntil=performance.now()+250;}else falling=true;
 }
 interact();position();wake();
}
avatar.addEventListener('pointerup',e=>release(e));avatar.addEventListener('pointercancel',e=>release(e,true));avatar.addEventListener('lostpointercapture',e=>{if(drag)release(e,true);});
document.addEventListener('pointermove',event=>{if(event.pointerType==='touch'||minimized||blocked||paused||motionPreference.matches)return;pointer.x=event.clientX;pointer.y=event.clientY;const cx=body.x+size.width/2,cy=body.y+size.height*.3;if(Math.hypot(cx-event.clientX,cy-event.clientY)<300){lastInteraction=performance.now();hint.hidden=true;wake();}},{passive:true});
window.addEventListener('scroll',()=>{const delta=window.scrollY-lastScroll;lastScroll=window.scrollY;if(!paused&&!motionPreference.matches){scrollLean=clamp(delta*.004,-.18,.18);lastInteraction=performance.now();wake();}},{passive:true});
window.addEventListener('resize',()=>resize());window.visualViewport?.addEventListener('resize',()=>resize());
motionPreference.addEventListener('change',()=>{falling=false;body.vx=body.vy=body.angle=body.spin=0;body.y=box.bottom;updateLabels();position();wake();});
new MutationObserver(()=>{const previous=ar;updateLabels();if(ar!==previous&&!drag&&!falling){body.x=ar?14:box.right-10;position();}wake();}).observe(document.documentElement,{attributes:true,attributeFilter:['lang','dir']});
function updateBlocking(){const next=!!document.querySelector('dialog[open]')||document.body.classList.contains('menu-is-open');if(next===blocked)return;blocked=next;host.toggleAttribute('data-blocked',next);if(next)stop();else{lastFrame=0;wake();}}
new MutationObserver(updateBlocking).observe(document.body,{attributes:true,attributeFilter:['class']});document.querySelectorAll('dialog').forEach(dialog=>new MutationObserver(updateBlocking).observe(dialog,{attributes:true,attributeFilter:['open']}));
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();else{lastFrame=0;wake();}});
function stop(){cancelAnimationFrame(raf);clearTimeout(timer);raf=0;timer=0;}
function wake(){if(!raf&&!document.hidden&&!minimized&&!blocked){clearTimeout(timer);timer=0;raf=requestAnimationFrame(tick);}}
function tick(now){
 raf=0;if(document.hidden||minimized||blocked)return;const dt=lastFrame?Math.min((now-lastFrame)/1000,.035):1/60;lastFrame=now;
 const quiet=paused||motionPreference.matches;
 if(falling&&!drag){const state=stepBody(body,dt,box);if(state.landed)landUntil=now+600;if(state.settled){falling=false;lastInteraction=now;landUntil=now+650;}}
 const idleFor=now-lastInteraction;
 pose=drag?.moved?'held':falling?'falling':now<landUntil?'landing':busy?'thinking':now<talkingUntil?'talking':now<waveUntil?'wave':!open&&idleFor>48000?'sleep':!open&&idleFor>24000?'sit':!open&&idleFor>11000&&idleFor<14500?'wave':'idle';
 if(quiet)pose=open&&busy?'thinking':'idle';host.dataset.pose=pose;
 const targetX=clamp((pointer.x-(body.x+size.width/2))/300,-1,1),targetY=clamp(((body.y+size.height*.28)-pointer.y)/250,-1,1);
 look.x+=(targetX-look.x)*.08;look.y+=(targetY-look.y)*.08;scrollLean*=Math.exp(-6*dt);
 if(model&&renderer){model.root.rotation.z=scrollLean;model.root.rotation.y=.12+(quiet?0:look.x*.12);model.update(now/1000,{pose,lookX:quiet?0:look.x,lookY:quiet?0:look.y,speed:Math.min(1,Math.hypot(body.vx,body.vy)/1600),reducedMotion:quiet});renderer.render(scene,camera);}
 if(!fallback.hidden)flat.update(now/1000,{pose,lookX:quiet?0:look.x,lookY:quiet?0:look.y,reducedMotion:quiet});
 position();
 if(quiet&&!falling&&!drag)return;
 const delay=pose==='sleep'?1000:pose==='sit'?180:document.documentElement.clientWidth<=600?32:20;
 timer=setTimeout(wake,delay);
}
async function load3D(){
 if(threeLoading||model||glFailed||minimized)return;threeLoading=true;
 try{
  const context=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power'});
  if(!context){glFailed=true;host.dataset.renderer='fallback';return;}
  const [THREE,{createEmiModel}]=await Promise.all([import('./vendor/three.module.js'),import('./emi-model.js?v=20261106b')]);
  renderer=new THREE.WebGLRenderer({canvas,context,alpha:true,antialias:true,powerPreference:'low-power',preserveDrawingBuffer:false});
  renderer.setClearColor(0x000000,0);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.35;
  scene=new THREE.Scene();camera=new THREE.OrthographicCamera(-1.72,1.72,2.4,-2.4,.1,30);camera.position.set(0,1.8,8);camera.lookAt(0,1.8,0);
  const hemi=new THREE.HemisphereLight(0xd8edff,0x1a2340,3);scene.add(hemi);
  const key=new THREE.DirectionalLight(0xe5f4ff,4);key.position.set(-3,6,5);scene.add(key);
  const rim=new THREE.DirectionalLight(0x00baff,3);rim.position.set(3,2,-3);scene.add(rim);
  model=createEmiModel(THREE);scene.add(model.root);resize();fallback.hidden=true;host.dataset.renderer='webgl';
  canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();glFailed=true;model?.dispose?.();renderer?.dispose();model=null;renderer=null;fallback.hidden=false;host.dataset.renderer='fallback';wake();});
 }catch{renderer?.dispose();renderer=null;model=null;glFailed=true;fallback.hidden=false;host.dataset.renderer='fallback';}
 finally{threeLoading=false;wake();}
}
resize(true);updateLabels();wrap.hidden=minimized;$('.restore').hidden=!minimized;
if(!minimized){
 if(!storage.get('emi-hint-seen')){hint.hidden=false;storage.set('emi-hint-seen','1');setTimeout(()=>hint.hidden=true,8500);}
 setTimeout(load3D,navigator.connection?.saveData?6000:450);
}
window.addEventListener('pagehide',event=>{stop();controller?.abort('clear');if(!event.persisted){model?.dispose?.();renderer?.dispose();}});
window.addEventListener('pageshow',event=>{if(event.persisted){lastFrame=0;wake();}});
