/** Deterministic action sequence, independent of rendering and frame rate. */
export function createBehavior(start=0){
 let idleAt=start,wakeUntil=0,landAt=-Infinity,dustAt=-Infinity,lastPose='peek';
 function interact(now){
  if(['sleep','yawn','sit'].includes(lastPose))wakeUntil=now+2600;
  idleAt=now;
 }
 function landed(now){landAt=now;}
 function settled(now){dustAt=now;idleAt=now;}
 function sample(now,{held=false,falling=false,busy=false,talking=false,open=false,quiet=false}={}){
  let pose='idle',phase=0;
  const idle=now-idleAt,age=now-start;
  if(!quiet){
   if(held)pose='held';
   else if(now-landAt<480){pose='landing';phase=(now-landAt)/480;}
   else if(falling)pose='falling';
   else if(now>=dustAt&&now<dustAt+1200){pose='dust';phase=(now-dustAt)/1200;}
   else if(now<wakeUntil){pose='stretch';phase=1-(wakeUntil-now)/2600;}
   else if(age<750){pose='peek';phase=age/750;}
   else if(age<2900)pose='wave';
   else if(busy)pose='thinking';
   else if(talking)pose='talking';
   else if(!open&&idle>=28500)pose='sleep';
   else if(!open&&idle>=25500){pose='yawn';phase=(idle-25500)/3000;}
   else if(!open&&idle>=19000)pose='sit';
   else if(!open&&idle>=16000){pose='yawn';phase=(idle-16000)/3000;}
  }
  lastPose=pose;return {pose,phase:Math.max(0,Math.min(1,phase))};
 }
 return {interact,landed,settled,sample,restartEntrance(now){start=idleAt=now;},grabbed(){landAt=dustAt=-Infinity;}};
}
