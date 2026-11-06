export const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
export function bounds(width,height,size){return {left:8,top:Math.min(80,height*.15),right:Math.max(8,width-size.width-8),bottom:Math.max(80,height-size.height-14)};}
export function contain(body,box){body.x=clamp(body.x,box.left,box.right);body.y=clamp(body.y,box.top,box.bottom);return body;}
export function stepBody(body,dt,box){
 dt=clamp(dt,0,.035);body.vy=Math.min(body.vy+1750*dt,2100);body.x+=body.vx*dt;body.y+=body.vy*dt;body.angle+=body.spin*dt;
 let landed=false;
 if(body.x<box.left||body.x>box.right){body.x=clamp(body.x,box.left,box.right);body.vx*=-.46;body.spin*=-.45;}
 if(body.y<box.top){body.y=box.top;body.vy=Math.abs(body.vy)*.28;}
 if(body.y>=box.bottom){body.y=box.bottom;if(body.vy>100){body.vy*=-.25;body.vx*=.62;body.spin*=.4;landed=true;}else{body.vy=0;body.vx*=Math.exp(-14*dt);body.spin*=Math.exp(-15*dt);}body.angle*=Math.exp(-12*dt);}
 body.vx*=Math.exp(-.45*dt);body.spin*=Math.exp(-1.7*dt);
 if(Math.abs(body.vx)<8)body.vx=0;if(Math.abs(body.vy)<30&&body.y>=box.bottom-.5)body.vy=0;
 const settled=body.y>=box.bottom-.5&&body.vx===0&&body.vy===0&&Math.abs(body.angle)<.035;
 if(settled){body.angle=0;body.spin=0;}
 return {landed,settled};
}
