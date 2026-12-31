(() => {
'use strict';
const $=id=>document.getElementById(id);
const translations={
 en:{required:'Please describe the problem or outcome before generating your brief.',untitled:'Untitled project',project:'Project',type:'Project type',stage:'Current stage',audience:'Intended audience',goal:'Problem and desired outcome',features:'Selected capabilities',none:'No specific capabilities selected',integrations:'Other requirements and integrations',timing:'Target timing',budget:'Budget range',notes:'Additional notes',created:'Prepared with the EM Studios Project Brief Builder',private:'This brief was generated locally in your browser.',copied:'Brief copied to clipboard.',copyFail:'Copy was not available. Select the preview text and copy it manually.',downloaded:'Your brief file is ready.',emailSubject:'Project brief — ',emailIntro:'Hello EM Studios,\n\nI used your Project Brief Builder and would like to discuss this project.\n\n'},
};
let briefText='';
const form=$('brief-form'),preview=$('brief-preview'),result=$('brief-result'),empty=$('brief-empty');
function tr(key){return translations.en[key];}
function val(id){return $(id).value.trim();}
function selected(id){const node=$(id);return node.options[node.selectedIndex]?.textContent||node.value;}
function buildBrief(showFeedback=true){
 const name=val('project-name')||tr('untitled');
 const goal=val('project-goal');
 if(!goal){$('project-goal').setCustomValidity(tr('required'));$('project-goal').reportValidity();return;}
 $('project-goal').setCustomValidity('');
 const features=[...document.querySelectorAll('input[name="feature"]:checked')].map(x=>x.value);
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
$('year').textContent=new Date().getFullYear();
})();