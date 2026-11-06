(() => {
 'use strict';
 const storage={get(){try{return localStorage.getItem('em-language');}catch{return null;}},set(v){try{localStorage.setItem('em-language',v);}catch{}}};
 let chosen=storage.get(),lang=chosen||((navigator.language||'en').startsWith('ar')?'ar':'en');
 const initialTitle=document.title,originals=new WeakMap(),attributes=new WeakMap();
 let dictionary={},reverse=new Map(),translating=false,scheduled=false,ready=false;
 document.querySelectorAll('.language-toggle').forEach(b=>{b.disabled=true;});
 const ignore=el=>!el||!!el.closest('script,style,svg,[data-notranslate]');
 function translate(){
  if(translating||!ready)return;translating=true;
  const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
  let node;while((node=walker.nextNode())){
   if(ignore(node.parentElement)||!node.nodeValue.trim())continue;
   const value=node.nodeValue,key=value.trim();
   let original=originals.get(node);
   if(!original||(!reverse.has(key)&&key!==original.trim())){original=reverse.get(key)||value;originals.set(node,original);}
   const target=lang==='ar'&&dictionary[original.trim()]?original.replace(original.trim(),dictionary[original.trim()]):original;
   if(node.nodeValue!==target)node.nodeValue=target;
  }
  document.querySelectorAll('[placeholder],[aria-label],[title],[alt]').forEach(el=>{
   if(ignore(el)||el.classList.contains('language-toggle'))return;
   let source=attributes.get(el);if(!source){source={};for(const attr of ['placeholder','aria-label','title','alt'])if(el.hasAttribute(attr))source[attr]=el.getAttribute(attr);attributes.set(el,source);}
   for(const[attr,value]of Object.entries(source)){const target=lang==='ar'?(dictionary[value]||value):value;if(el.getAttribute(attr)!==target)el.setAttribute(attr,target);}
  });
  document.documentElement.lang=lang;document.documentElement.dir=lang==='ar'?'rtl':'ltr';
  document.title=lang==='ar'?(dictionary[initialTitle]||initialTitle):initialTitle;
  document.querySelectorAll('.language-toggle').forEach(b=>{const label=lang==='ar'?'EN':'العربية';if(b.textContent!==label)b.textContent=label;b.setAttribute('aria-label',lang==='ar'?'Switch to English':'التبديل إلى العربية');});
  translating=false;
 }
 document.querySelectorAll('.language-toggle').forEach(b=>b.addEventListener('click',()=>{chosen=lang==='ar'?'en':'ar';lang=chosen;storage.set(lang);translate();}));
 Promise.all([fetch('/translations.json?v=3').then(r=>{if(!r.ok)throw Error();return r.json();}),chosen?Promise.resolve(null):fetch('/api/studio-locale',{signal:AbortSignal.timeout(3000)}).then(r=>r.ok?r.json():null).catch(()=>null)]).then(([data,geo])=>{ready=true;document.querySelectorAll('.language-toggle').forEach(b=>{b.disabled=false;});dictionary=data;reverse=new Map(Object.entries(data).map(([a,b])=>[b,a]));if(!chosen&&['en','ar'].includes(geo?.language))lang=geo.language;translate();}).catch(()=>{ready=true;lang='en';translate();});
 new MutationObserver(()=>{if(!scheduled){scheduled=true;requestAnimationFrame(()=>{scheduled=false;translate();});}}).observe(document.body,{childList:true,characterData:true,subtree:true});
 if(document.body.classList.contains('service-page')){
  const menu=document.querySelector('.menu-toggle'),nav=document.querySelector('.mobile-navigation');
  menu?.addEventListener('click',()=>{const open=menu.getAttribute('aria-expanded')!=='true';menu.setAttribute('aria-expanded',String(open));nav.hidden=!open;document.body.classList.toggle('menu-is-open',open);});
 }
})();
