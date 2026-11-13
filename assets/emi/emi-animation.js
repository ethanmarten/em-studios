const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
const smooth=value=>value*value*(3-2*value);

// A new action starts from the visible mixture, even if the last action was interrupted.
export function createPoseMixer(duration=.28){
 let target='idle',from={idle:1},started=-Infinity;
 function sample(now){
  const progress=clamp((now-started)/duration,0,1),weight=smooth(progress),result={};
  for(const [pose,value] of Object.entries(from))if(value*(1-weight)>1e-5)result[pose]=value*(1-weight);
  result[target]=(result[target]||0)+weight;
  return result;
 }
 return {update(pose,now,quiet=false){
  if(quiet){target=pose;from={[pose]:1};started=-Infinity;return from;}
  if(pose!==target){from=sample(now);target=pose;started=now;}
  return sample(now);
 }};
}

// Continuous, low-amplitude articulation. The feet stay anchored; scrolling never tilts the body.
export function sampleIdleMotion(time,lookX=0,lookY=0,quiet=false){
 if(quiet)return {breath:0,headX:0,headY:0,headRoll:0,headScaleX:1};
 const x=clamp(lookX,-1,1),y=clamp(lookY,-1,1);
 return {
  breath:Math.sin(time*1.85)*.006,
  headX:x*2.3,
  headY:-y*1.15+Math.sin(time*1.85+.25)*.45,
  headRoll:x*.035+Math.sin(time*.95)*.009,
  headScaleX:1-Math.abs(x)*.035
 };
}
