import {createPoseMixer,sampleIdleMotion} from './emi-animation.js?v=20261113a';

const baseURL=new URL('./emi-reference-v2.webp',import.meta.url).href;
const atlasURL=new URL('./emi-poses-v2.webp',import.meta.url).href;
const FRAMES={wave:1,held:4,falling:5,landing:6,dust:7,yawn:8,stretch:9,sleep:10,sit:11};
const REFERENCE_POSES=new Set(['idle','peek','thinking','talking']);
export function createEmiRenderer(canvas,onReady=()=>{}){
 const output=canvas.getContext('2d',{alpha:true});
 const layer=document.createElement('canvas'),ctx=layer.getContext('2d',{alpha:true});
 const reference=new Image(),atlas=new Image();reference.src=baseURL;atlas.src=atlasURL;
 const mixer=createPoseMixer(.28),phases=new Map();
 let ready=false,width=148,height=166;
 Promise.all([reference.decode(),atlas.decode()]).then(()=>{ready=!!ctx&&!!output;onReady();}).catch(()=>onReady());
 function resize(w,h){
  width=w;height=h;const dpr=Math.min(devicePixelRatio||1,2);
  canvas.width=layer.width=Math.round(w*dpr);canvas.height=layer.height=Math.round(h*dpr);
  if(!ctx||!output)return;
  for(const context of [ctx,output]){context.setTransform(dpr,0,0,dpr,0,0);context.imageSmoothingEnabled=true;context.imageSmoothingQuality='high';}
 }
 function drawFrame(index,t,pose,phase,quiet,weight){
  const cell=362,s=height*.88/309,x=(width-cell*s)/2,y=height-9-330*s;
  const col=index%4,row=Math.floor(index/4);
  ctx.save();ctx.globalAlpha=weight;
  const breathe=quiet?0:Math.sin(t*1.85)*.004;
  ctx.translate(width/2,height-9);ctx.scale(1,1+breathe);ctx.translate(-width/2,-height+9);
  if(pose==='landing'){
   const squash=1-.055*Math.sin(Math.PI*phase);
   ctx.translate(width/2,height-9);ctx.scale(1/squash,squash);ctx.translate(-width/2,-height+9);
  }
  if(pose==='stretch'){
   const lift=quiet?0:Math.sin(Math.PI*phase);
   ctx.translate(width/2,height-9);ctx.scale(1+lift*.018,1+lift*.035);ctx.translate(-width/2,-height+9);
  }
  if(pose==='dust'&&!quiet)ctx.translate(Math.sin(t*18)*Math.sin(phase*Math.PI)*.55,0);
  const draw=(sx=0,sy=0,sw=cell,sh=cell)=>ctx.drawImage(atlas,col*cell+sx,row*cell+sy,sw,sh,x+sx*s,y+sy*s,sw*s,sh*s);
  if(pose==='held'){
   for(let side=0;side<2;side++){
    ctx.save();ctx.translate(x+(side?220:155)*s,y+215*s);
    if(!quiet)ctx.rotate(Math.sin(t*5+side*1.2)*.075);
    ctx.translate(-x-(side?220:155)*s,-y-215*s);draw(side?190:0,215,side?172:190,147);ctx.restore();
   }
   draw(0,0,cell,215);
  }else if(pose==='wave'){
   ctx.save();ctx.beginPath();ctx.rect(x,y,cell*s,cell*s);ctx.rect(x+250*s,y+65*s,112*s,110*s);ctx.clip('evenodd');draw();ctx.restore();
   ctx.save();ctx.translate(x+268*s,y+166*s);
   if(!quiet)ctx.rotate(Math.sin(t*6)*.12);
   ctx.translate(-x-268*s,-y-166*s);draw(250,65,112,110);ctx.restore();
  }else draw();
  ctx.restore();
 }
 function drawReference(t,pose,lookX,lookY,quiet,weight){
  const s=(height-22)/1392,x=(width-reference.width*s)/2,y=height-9-1465*s;
  const motion=sampleIdleMotion(t,lookX,lookY,quiet);
  ctx.save();ctx.globalAlpha=weight;
  ctx.translate(width/2,height-9);ctx.scale(1,1+motion.breath);ctx.translate(-width/2,-height+9);
  // The approved body and head remain separate only at the neck, so the face never changes.
  ctx.drawImage(reference,0,695,reference.width,reference.height-695,x,y+695*s,reference.width*s,(reference.height-695)*s);
  ctx.translate(x+550*s,y+695*s);
  ctx.translate(motion.headX,motion.headY);
  ctx.rotate(motion.headRoll+(pose==='talking'&&!quiet?Math.sin(t*5)*.012:0));
  ctx.scale(motion.headScaleX,1);
  ctx.drawImage(reference,0,0,reference.width,715,-550*s,-695*s,reference.width*s,715*s);
  ctx.restore();
 }
 function update(t,{pose='idle',phase=0,lookX=0,lookY=0,reducedMotion=false}={}){
  if(!ctx||!output)return;
  output.clearRect(0,0,width,height);if(!ready)return;
  phases.set(pose,phase);
  const weights=mixer.update(REFERENCE_POSES.has(pose)?'reference':pose,t,reducedMotion);
  for(const [drawing,weight] of Object.entries(weights)){
   if(weight<.001)continue;
   ctx.clearRect(0,0,width,height);
   if(FRAMES[drawing]!==undefined)drawFrame(FRAMES[drawing],t,drawing,phases.get(drawing)||0,reducedMotion,1);
   else drawReference(t,pose,lookX,lookY,reducedMotion,1);
   output.save();output.globalAlpha=weight;output.globalCompositeOperation='lighter';
   output.drawImage(layer,0,0,width,height);output.restore();
  }
 }
 return {resize,update,get ready(){return ready;},dispose(){reference.src='';atlas.src='';}};
}
