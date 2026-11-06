export const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
export function bounds(width,height,size){return {left:8,top:Math.min(80,height*.15),right:Math.max(8,width-size.width-8),bottom:Math.max(80,height-size.height-10)};}
export function contain(body,box){body.x=clamp(body.x,box.left,box.right);body.y=clamp(body.y,box.top,box.bottom);return body;}
/** Estimate the last gesture, rather than the last (possibly stationary) event. */
export function throwVelocity(samples,releasedAt){
 const recent=samples.filter(s=>releasedAt-s.t<=140);
 if(recent.length<2||releasedAt-recent.at(-1).t>140)return {vx:0,vy:0};
 const first=recent[0],last=recent.at(-1),elapsed=last.t-first.t;
 if(elapsed<8)return {vx:0,vy:0};
 return {vx:clamp((last.x-first.x)/elapsed*1000,-1500,1500),vy:clamp((last.y-first.y)/elapsed*1000,-1600,1600)};
}
/** Substeps preserve gravity through slower frames. At most one soft floor bounce. */
export function stepBody(body,dt,box){
 let remaining=clamp(dt,0,.16),landed=false;
 body.bounces??=0;body.angle=0;body.spin=0;
 while(remaining>0){
  const h=Math.min(remaining,1/120);remaining-=h;
  body.vy=Math.min(body.vy+1850*h,2300);body.x+=body.vx*h;body.y+=body.vy*h;
  if(body.x<box.left||body.x>box.right){body.x=clamp(body.x,box.left,box.right);body.vx*=-.35;}
  if(body.y<box.top){body.y=box.top;body.vy=Math.abs(body.vy)*.2;}
  if(body.y>=box.bottom){
   body.y=box.bottom;
   if(body.vy>190&&body.bounces===0){body.vy*=-.17;body.vx*=.7;body.bounces++;landed=true;}
   else{body.vy=0;body.vx*=Math.exp(-17*h);}
  }else body.vx*=Math.exp(-.18*h);
  if(Math.abs(body.vx)<9)body.vx=0;
 }
 const settled=body.y>=box.bottom-.1&&body.vx===0&&body.vy===0;
 return {landed,settled};
}
