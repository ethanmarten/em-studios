import {bounds,contain,stepBody,clamp,throwVelocity} from './emi-motion.js?v=20261113a';
import {createBehavior} from './emi-behavior.js?v=20261113a';
import {createEmiRenderer} from './emi-renderer.js?v=20261113a';

const asset=new URL('.',import.meta.url);
const host=document.createElement('div');host.id='emi-companion';host.setAttribute('data-notranslate','');
const root=host.attachShadow({mode:'open'});
const css=document.createElement('link');css.rel='stylesheet';css.href=new URL('emi-widget.css?v=20261113a',asset);root.append(css);
const template=document.createElement('template');
template.innerHTML=`<div class="avatar-wrap"><button class="avatar" type="button" aria-expanded="false" aria-controls="emi-panel"><span class="avatar-shadow"></span><img class="avatar-fallback" alt="" draggable="false" aria-hidden="true"><canvas aria-hidden="true"></canvas></button><div class="tools"><button class="tool motion" type="button" aria-pressed="false">Ⅱ</button><button class="tool minimize" type="button">×</button></div><div class="hint" hidden></div></div><button class="restore" type="button" hidden><span></span>EMi</button><section class="panel" id="emi-panel" role="dialog" aria-modal="false" aria-labelledby="emi-title" hidden><header class="panel-header"><span class="badge" aria-hidden="true">EMi</span><div><h2 class="panel-title" id="emi-title">EMi</h2><p class="panel-subtitle"></p></div><div class="header-actions"><button class="icon-btn clear" type="button">↺</button><button class="icon-btn close" type="button">×</button></div></header><div class="messages" role="log" aria-live="polite" aria-relevant="additions" aria-label="Conversation"></div><div class="suggestions"></div><p class="status" role="status" aria-live="polite"></p><form class="chat-form"><label class="sr-only" for="emi-input"></label><input class="chat-input" id="emi-input" name="message" type="text" autocomplete="off" maxlength="700" required><button class="send" type="submit" aria-label="Send">↑</button></form><p class="footer-note"></p></section>`;
root.append(template.content.cloneNode(true));document.body.append(host);
const $=s=>root.querySelector(s);
const wrap=$('.avatar-wrap'),avatar=$('.avatar'),canvas=$('canvas'),fallback=$('.avatar-fallback'),panel=$('.panel'),input=$('.chat-input'),messages=$('.messages'),status=$('.status'),hint=$('.hint');
fallback.src=new URL('emi-reference-v2.webp',asset).href;fallback.hidden=true;
const storage={get(k){try{return localStorage.getItem(k);}catch{return null;}},set(k,v){try{localStorage.setItem(k,v);}catch{}}};
const motionPreference=matchMedia('(prefers-reduced-motion: reduce)');
let ar=document.documentElement.lang==='ar',paused=storage.get('emi-motion')==='paused',minimized=storage.get('emi-minimized')!=='0';
let open=false,busy=false,blocked=false,drag=null,suppressClick=false,raf=0,lastFrame=0,controller=null,history=[],mode='ready';
let size={width:148,height:166},box,body={x:0,y:0,vx:0,vy:0,angle:0,spin:0},falling=false,talkingUntil=0,lastInteraction=performance.now(),look={x:0,y:0},pointer={x:0,y:0},pose='peek';
const behavior=createBehavior(performance.now());
const character=createEmiRenderer(canvas,()=>{fallback.hidden=character.ready;behavior.restartEntrance(performance.now());host.dataset.renderer=character.ready?'reference-render':'reference-image';wake();});
const t=(en,arabic)=>ar?arabic:en;
function viewport(){return {width:document.documentElement.clientWidth,height:window.visualViewport?.height||window.innerHeight};}
function resize(first=false){
 const v=viewport(),mobile=v.width<=600;size={width:mobile?120:148,height:mobile?136:166};box=bounds(v.width,v.height,size);
 if(first){body.x=ar?14:box.right-10;body.y=box.bottom;pointer.x=body.x+size.width/2;pointer.y=body.y+size.height*.3;}else contain(body,box);
 character.resize(size.width,size.height);
 position();wake();
}
function position(entryOffset=0){avatar.style.rotate='0rad';wrap.style.transform=`translate3d(${(body.x+entryOffset).toFixed(2)}px,${body.y.toFixed(2)}px,0)`;panel.dataset.side=body.x+size.width/2<viewport().width/2?'left':'right';}
function updateLabels(){
 ar=document.documentElement.lang==='ar';host.dir=ar?'rtl':'ltr';
 avatar.setAttribute('aria-label',t('EMi assistant. Click to chat, or drag to play.','المساعد إيمي. اضغط للمحادثة أو اسحب للّعب.'));
 $('.motion').setAttribute('aria-label',paused?t('Resume EMi motion','استئناف حركة إيمي'):t('Pause EMi motion','إيقاف حركة إيمي'));
 $('.motion').setAttribute('aria-pressed',String(paused));$('.motion').textContent=paused?'▶':'Ⅱ';host.toggleAttribute('data-paused',paused||motionPreference.matches);
 $('.minimize').setAttribute('aria-label',t('Minimize EMi','تصغير إيمي'));$('.restore').setAttribute('aria-label',t('Ask EMi, the EM Studios assistant','اسأل EMi، مساعد EM Studios'));$('.restore').lastChild.textContent=t('Ask EMi','اسأل EMi');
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
 if(links.length){const actions=document.createElement('div');actions.className='message-links';for(const link of links.slice(0,3)){try{const url=new URL(link.url);if(url.protocol!=='https:'||url.hostname!=='emstudios.tech')continue;const a=document.createElement('a');a.href=url.href;a.textContent=link.label;a.addEventListener('click',event=>{if(url.pathname==='/'&&url.hash==='#contact'&&document.querySelector('.contact-trigger')){event.preventDefault();closeChat(false);document.querySelector('.contact-trigger').click();}else closeChat(false);});actions.append(a);}catch{}}div.append(actions);}
 messages.append(div);messages.scrollTop=messages.scrollHeight;return div;
}
function welcome(){addMessage('assistant',t('Hi, I’m EMi. Tell me what you’d like to build or improve, and I’ll help you explore the next step.','أهلًا، أنا إيمي. احكيلي شو حابب تبني أو تطوّر، وبساعدك تتعرّف على الخطوة التالية.'));}
function interact(){lastInteraction=performance.now();behavior.interact(lastInteraction);hint.hidden=true;wake();}
function openChat(){
 if(blocked)return;interact();open=true;panel.hidden=false;avatar.setAttribute('aria-expanded','true');position();if(!messages.children.length)welcome();input.focus({preventScroll:true});wake();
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
$('.motion').addEventListener('click',()=>{paused=!paused;lastFrame=0;storage.set('emi-motion',paused?'paused':'running');updateLabels();interact();});
function minimize(value){minimized=value;storage.set('emi-minimized',value?'1':'0');wrap.hidden=value;$('.restore').hidden=!value;if(value){closeChat(false);stop();}else{resize();interact();}}
$('.minimize').addEventListener('click',()=>minimize(true));$('.restore').addEventListener('click',()=>{minimize(false);openChat();});
avatar.addEventListener('click',event=>{if(suppressClick){suppressClick=false;event.preventDefault();return;}if(open)closeChat();else openChat();});
avatar.addEventListener('contextmenu',event=>event.preventDefault());
avatar.addEventListener('pointerdown',event=>{
 if(event.button!==0||blocked)return;suppressClick=false;interact();falling=false;body.vx=body.vy=body.spin=0;body.angle=0;behavior.grabbed();
 drag={id:event.pointerId,startX:event.clientX,startY:event.clientY,grabX:event.clientX-body.x,grabY:event.clientY-body.y,lastX:event.clientX,lastY:event.clientY,lastTime:performance.now(),samples:[{x:event.clientX,y:event.clientY,t:performance.now()}],targetX:body.x,targetY:body.y,moved:false};
 avatar.setPointerCapture(event.pointerId);wrap.setAttribute('data-tools','');wake();
});
avatar.addEventListener('pointermove',event=>{
 if(!drag||event.pointerId!==drag.id)return;const now=performance.now(),dt=Math.max(8,now-drag.lastTime);
 if(Math.hypot(event.clientX-drag.startX,event.clientY-drag.startY)>6)drag.moved=true;
 if(drag.moved){if(open)closeChat(false);drag.targetX=clamp(event.clientX-drag.grabX,box.left,box.right);drag.targetY=clamp(event.clientY-drag.grabY,box.top,box.bottom);drag.samples.push({x:event.clientX,y:event.clientY,t:now});drag.samples=drag.samples.filter(s=>now-s.t<=160).slice(-16);position();suppressClick=true;}
 drag.lastX=event.clientX;drag.lastY=event.clientY;drag.lastTime=now;wake();
});
function release(event,cancel=false){
 if(!drag||event.pointerId!==drag.id)return;const held=drag;drag=null;wrap.removeAttribute('data-tools');
 if(avatar.hasPointerCapture(event.pointerId))avatar.releasePointerCapture(event.pointerId);
 if(held.moved){suppressClick=true;const velocity=cancel?{vx:0,vy:0}:throwVelocity(held.samples,performance.now());body.vx=velocity.vx;body.vy=velocity.vy;body.spin=0;body.angle=0;body.bounces=0;
  if(motionPreference.matches||paused){body.y=box.bottom;body.vx=body.vy=body.spin=0;body.angle=0;behavior.landed(performance.now());behavior.settled(performance.now());}else falling=true;
 }
 interact();position();wake();
}
avatar.addEventListener('pointerup',e=>release(e));avatar.addEventListener('pointercancel',e=>release(e,true));avatar.addEventListener('lostpointercapture',e=>{if(drag)release(e,true);});
document.addEventListener('pointermove',event=>{if(event.pointerType==='touch'||minimized||blocked||paused||motionPreference.matches)return;pointer.x=event.clientX;pointer.y=event.clientY;const cx=body.x+size.width/2,cy=body.y+size.height*.3;if(Math.hypot(cx-event.clientX,cy-event.clientY)<300){interact();}},{passive:true});
window.addEventListener('scroll',()=>{if(!paused&&!motionPreference.matches)interact();},{passive:true});
window.addEventListener('resize',()=>resize());window.visualViewport?.addEventListener('resize',()=>resize());
motionPreference.addEventListener('change',()=>{falling=false;body.vx=body.vy=body.angle=body.spin=0;body.y=box.bottom;updateLabels();position();wake();});
new MutationObserver(()=>{const previous=ar;updateLabels();if(ar!==previous&&!drag&&!falling){body.x=ar?14:box.right-10;position();}wake();}).observe(document.documentElement,{attributes:true,attributeFilter:['lang','dir']});
function updateBlocking(){const next=!!document.querySelector('dialog[open]')||document.body.classList.contains('menu-is-open');if(next===blocked)return;blocked=next;host.toggleAttribute('data-blocked',next);if(next)stop();else{lastFrame=0;wake();}}
new MutationObserver(updateBlocking).observe(document.body,{attributes:true,attributeFilter:['class']});document.querySelectorAll('dialog').forEach(dialog=>new MutationObserver(updateBlocking).observe(dialog,{attributes:true,attributeFilter:['open']}));
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();else{lastFrame=0;wake();}});
function stop(){cancelAnimationFrame(raf);raf=0;lastFrame=0;}
function wake(){if(!raf&&!document.hidden&&!minimized&&!blocked)raf=requestAnimationFrame(tick);}
function tick(now){
 raf=0;if(document.hidden||minimized||blocked)return;
 if(pose==='sleep'&&lastFrame&&now-lastFrame<30){wake();return;}
 const dt=lastFrame?Math.min((now-lastFrame)/1000,.16):1/60;lastFrame=now;
 const quiet=paused||motionPreference.matches;
 if(drag?.moved){
  const follow=1-Math.exp(-38*dt);
  body.x+=(drag.targetX-body.x)*follow;body.y+=(drag.targetY-body.y)*follow;contain(body,box);
 }
 if(falling&&!drag&&!quiet){
  const state=stepBody(body,dt,box);
  if(state.landed)behavior.landed(now);
  if(state.settled){falling=false;lastInteraction=now;behavior.settled(now);}
 }
 const action=behavior.sample(now,{held:!!drag?.moved,falling,busy,talking:now<talkingUntil,open,quiet});pose=action.pose;host.dataset.pose=pose;
 const near=Math.hypot(pointer.x-body.x-size.width/2,pointer.y-body.y-size.height*.3)<550;
 const targetX=near?clamp((pointer.x-body.x-size.width/2)/300,-1,1):0,targetY=near?clamp((body.y+size.height*.28-pointer.y)/250,-1,1):0;
 const blend=1-Math.exp(-9*dt);look.x+=(targetX-look.x)*blend;look.y+=(targetY-look.y)*blend;
 character.update(now/1000,{pose,phase:action.phase,lookX:quiet?0:look.x,lookY:quiet?0:look.y,reducedMotion:quiet});
 const entryOffset=pose==='peek'?(1-Math.sin(action.phase*Math.PI/2))*(ar?-(body.x+size.width):viewport().width-body.x):0;
 position(entryOffset);if(quiet&&!drag)return;
 // Let the display schedule frames directly; an extra timeout skips refresh cycles.
 wake();
}
resize(true);updateLabels();wrap.hidden=minimized;$('.restore').hidden=!minimized;
if(!minimized){
 if(!storage.get('emi-hint-seen')){hint.hidden=false;storage.set('emi-hint-seen','1');setTimeout(()=>hint.hidden=true,8500);}

}
window.addEventListener('pagehide',event=>{stop();controller?.abort('clear');if(!event.persisted){character.dispose();}});
window.addEventListener('pageshow',event=>{if(event.persisted){lastFrame=0;wake();}});
