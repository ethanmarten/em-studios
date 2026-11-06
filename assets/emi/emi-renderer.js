/** Reference-locked, pre-rendered 3D character. Same appearance on every browser. */
const baseURL=new URL('./emi-reference-v2.webp',import.meta.url).href;
const atlasURL=new URL('./emi-poses-v2.webp',import.meta.url).href;
const FRAMES={wave:1,left:2,right:3,held:4,falling:5,landing:6,dust:7,yawn:8,stretch:9,sleep:10,sit:11};
export function createEmiRenderer(canvas,onReady=()=>{}){
 const ctx=canvas.getContext('2d',{alpha:true});
 const reference=new Image(),atlas=new Image();reference.src=baseURL;atlas.src=atlasURL;
 let ready=false,width=184,height=206;
 Promise.all([reference.decode(),atlas.decode()]).then(()=>{ready=true;onReady();}).catch(()=>onReady());
 function resize(w,h){width=w;height=h;const dpr=Math.min(devicePixelRatio||1,2);canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';}
 function drawFrame(index,t,pose,phase,weight=1){
  const cell=362,s=height*.88/309,x=(width-cell*s)/2,y=height-9-330*s,col=index%4,row=Math.floor(index/4);
  ctx.save();ctx.globalAlpha=weight;
  if(pose==='landing'){const squash=1-.055*Math.sin(Math.PI*phase);ctx.translate(width/2,height-9);ctx.scale(1/squash,squash);ctx.translate(-width/2,-height+9);}
  if(pose==='stretch'){const lift=Math.sin(Math.PI*phase);ctx.translate(width/2,height-9);ctx.scale(1+lift*.018,1+lift*.035);ctx.translate(-width/2,-height+9);}
  if(pose==='dust')ctx.translate(Math.sin(t*25)*Math.sin(phase*Math.PI)*.8,0);
  const draw=(sx=0,sy=0,sw=cell,sh=cell)=>ctx.drawImage(atlas,col*cell+sx,row*cell+sy,sw,sh,x+sx*s,y+sy*s,sw*s,sh*s);
  if(pose==='held'){
   // The lower limbs swing independently below the hip while the hands hold on.
   for(let side=0;side<2;side++){
    ctx.save();ctx.translate(x+(side?220:155)*s,y+215*s);ctx.rotate(Math.sin(t*10+side*2)*.10);ctx.translate(-x-(side?220:155)*s,-y-215*s);draw(side?190:0,215,side?172:190,147);ctx.restore();
   }
   draw(0,0,cell,215);
  }else if(pose==='wave'){
   ctx.save();ctx.beginPath();ctx.rect(x,y,cell*s,cell*s);ctx.rect(x+250*s,y+65*s,112*s,110*s);ctx.clip('evenodd');draw();ctx.restore();
   ctx.save();ctx.translate(x+268*s,y+166*s);ctx.rotate(Math.sin(t*8)*.13);ctx.translate(-x-268*s,-y-166*s);draw(250,65,112,110);ctx.restore();
  }else draw();
  ctx.restore();
 }
 function drawReference(t,lookX,lookY,quiet,weight=1){
  const s=(height-22)/1392,x=(width-reference.width*s)/2,y=height-9-1465*s;
  ctx.save();ctx.globalAlpha=weight;
  // Keep the approved body unchanged; articulation is limited to the neck.
  ctx.drawImage(reference,0,695,reference.width,reference.height-695,x,y+695*s,reference.width*s,(reference.height-695)*s);
  ctx.translate(x+550*s,y+695*s);
  if(!quiet){ctx.translate(lookX*1.8,-lookY*.8);ctx.rotate(lookX*.028);}
  ctx.drawImage(reference,0,0,reference.width,715,-550*s,-695*s,reference.width*s,715*s);
  ctx.restore();
 }
 function update(t,{pose='idle',phase=0,lookX=0,lookY=0,reducedMotion=false}={}){
  if(!ctx)return;
  ctx.clearRect(0,0,width,height);if(!ready)return;
  ctx.save();
  const frame=FRAMES[pose];
  if(frame!==undefined)drawFrame(frame,t,pose,phase);
  else if(!reducedMotion&&Math.abs(lookX)>.72)drawFrame(lookX<0?FRAMES.left:FRAMES.right,t,'idle',0);
  else drawReference(t,lookX,lookY,reducedMotion);
  ctx.restore();
 }
 return {resize,update,get ready(){return ready;},dispose(){reference.src='';atlas.src='';}};
}
