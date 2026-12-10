(() => {
'use strict';
const $=id=>document.getElementById(id);
const translations={
 en:{required:'Please describe the problem or outcome before generating your brief.',untitled:'Untitled project',project:'Project',type:'Project type',stage:'Current stage',audience:'Intended audience',goal:'Problem and desired outcome',features:'Selected capabilities',none:'No specific capabilities selected',integrations:'Other requirements and integrations',timing:'Target timing',budget:'Budget range',notes:'Additional notes',created:'Prepared with the EM Studios Project Brief Builder',private:'This brief was generated locally in your browser.',copied:'Brief copied to clipboard.',copyFail:'Copy was not available. Select the preview text and copy it manually.',downloaded:'Your brief file is ready.',emailSubject:'Project brief — ',emailIntro:'Hello EM Studios,\n\nI used your Project Brief Builder and would like to discuss this project.\n\n',language:'العربية'},
 ar:{required:'يرجى وصف المشكلة أو النتيجة المطلوبة قبل إنشاء الموجز.',untitled:'مشروع بلا اسم',project:'المشروع',type:'نوع المشروع',stage:'المرحلة الحالية',audience:'الجمهور المستهدف',goal:'المشكلة والنتيجة المطلوبة',features:'الوظائف المختارة',none:'لم يتم تحديد وظائف إضافية',integrations:'متطلبات وتكاملات أخرى',timing:'الوقت المستهدف',budget:'الميزانية',notes:'ملاحظات إضافية',created:'أُعد باستخدام أداة موجز المشاريع من EM Studios',private:'تم إنشاء هذا الموجز محليًا داخل متصفحك.',copied:'تم نسخ الموجز.',copyFail:'تعذر النسخ تلقائيًا. حدد نص المعاينة وانسخه يدويًا.',downloaded:'ملف الموجز جاهز.',emailSubject:'موجز مشروع — ',emailIntro:'مرحبًا EM Studios،\n\nاستخدمت أداة موجز المشاريع وأرغب في مناقشة هذا المشروع.\n\n',language:'English'}
};
let lang='en',briefText='';
const form=$('brief-form'),preview=$('brief-preview'),result=$('brief-result'),empty=$('brief-empty');
function tr(key){return translations[lang][key];}
function setLanguage(next){
 lang=next;document.documentElement.lang=lang;document.documentElement.dir=lang==='ar'?'rtl':'ltr';
 document.querySelectorAll('[data-en][data-ar]').forEach(el=>{
  if(el.tagName==='OPTION')el.textContent=el.dataset[lang];
  else el.innerHTML=el.dataset[lang];
 });
 document.querySelectorAll('[data-placeholder-en]').forEach(el=>el.placeholder=el.dataset['placeholder'+(lang==='ar'?'Ar':'En')]);
 $('language-toggle').textContent=tr('language');
 if(briefText)buildBrief(false);
}
function val(id){return $(id).value.trim();}
function selected(id){const node=$(id);return node.options[node.selectedIndex]?.textContent||node.value;}
function buildBrief(showFeedback=true){
 const name=val('project-name')||tr('untitled');
 const goal=val('project-goal');
 if(!goal){$('project-goal').setCustomValidity(tr('required'));$('project-goal').reportValidity();return;}
 $('project-goal').setCustomValidity('');
 const features=[...document.querySelectorAll('input[name="feature"]:checked')].map(x=>lang==='ar'?x.nextElementSibling.textContent:x.value);
 const rows=[
  tr('project')+': '+name,
  tr('type')+': '+selected('project-type'),
  tr('stage')+': '+selected('project-stage'),
  tr('audience')+': '+(val('project-audience')||'—'),
  '',
  tr('goal')+':',
  goal,
  '',
  tr('features')+':',
  features.length?features.map(x=>'• '+x).join('\n'):tr('none'),
  '',
  tr('integrations')+':',
  val('project-integrations')||'—',
  '',
  tr('timing')+': '+selected('project-timing'),
  tr('budget')+': '+selected('project-budget'),
  '',
  tr('notes')+':',
  val('project-notes')||'—',
  '',
  tr('created'),
  tr('private')
 ];
 briefText=rows.join('\n');
 $('brief-result-title').textContent=name;
 preview.textContent=briefText;
 empty.hidden=true;result.hidden=false;
 $('email-brief').href='mailto:contact@emstudios.tech?subject='+encodeURIComponent(tr('emailSubject')+name)+'&body='+encodeURIComponent(tr('emailIntro')+briefText);
 if(showFeedback)$('brief-feedback').textContent='';
}
form.addEventListener('submit',event=>{event.preventDefault();buildBrief();});
$('project-goal').addEventListener('input',()=>{$('project-goal').setCustomValidity('');});
$('copy-brief').addEventListener('click',async()=>{
 if(!briefText)return;
 try{await navigator.clipboard.writeText(briefText);$('brief-feedback').textContent=tr('copied');}
 catch{$('brief-preview').focus();const range=document.createRange();range.selectNodeContents(preview);const selection=getSelection();selection.removeAllRanges();selection.addRange(range);$('brief-feedback').textContent=tr('copyFail');}
});
$('download-brief').addEventListener('click',()=>{
 if(!briefText)return;
 const blob=new Blob([briefText],{type:'text/plain;charset=utf-8'});
 const url=URL.createObjectURL(blob),a=document.createElement('a');
 a.href=url;a.download=(val('project-name')||'em-studios-project-brief').toLowerCase().replace(/[^a-z0-9\u0600-\u06ff]+/g,'-')+'.txt';
 document.body.append(a);a.click();a.remove();URL.revokeObjectURL(url);
 $('brief-feedback').textContent=tr('downloaded');
});
$('language-toggle').addEventListener('click',()=>setLanguage(lang==='en'?'ar':'en'));
$('year').textContent=new Date().getFullYear();
const saved=(()=>{try{return localStorage.getItem('em-language');}catch{return null;}})();
const initial=saved==='ar'||(!saved&&(navigator.language||'').startsWith('ar'))?'ar':'en';
setLanguage(initial);
})();