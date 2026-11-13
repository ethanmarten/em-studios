import test from 'node:test';
import assert from 'node:assert/strict';
import {createPoseMixer,sampleIdleMotion} from '../assets/emi/emi-animation.js';

function near(a,b,delta=1e-9){assert.ok(Math.abs(a-b)<delta,`${a} != ${b}`);}
test('interrupted actions continue from the currently visible pose without a pop',()=>{
 const mixer=createPoseMixer();mixer.update('idle',0);mixer.update('wave',1);
 const before=mixer.update('wave',1.1),after=mixer.update('held',1.1);
 for(const pose of new Set([...Object.keys(before),...Object.keys(after)]))near(before[pose]||0,after[pose]||0);
 assert.ok(before.idle>0&&before.wave>0);
 const end=mixer.update('held',1.4);near(end.held,1);near(Object.values(end).reduce((a,b)=>a+b,0),1);
});
test('frame rate changes do not change pose blending or accumulate opacity',()=>{
 const sample=hz=>{const m=createPoseMixer();m.update('idle',0);m.update('sleep',1);for(let i=1;i<hz/5;i++)m.update('sleep',1+i/hz);return m.update('sleep',1.2);};
 const a=sample(30),b=sample(60),c=sample(144);
 for(const pose of Object.keys(a)){near(a[pose],b[pose]);near(a[pose],c[pose]);}
 near(Object.values(a).reduce((x,y)=>x+y,0),1);
});
test('pointer look stays continuous across the old left/right sprite threshold',()=>{
 const before=sampleIdleMotion(8,.719,0),after=sampleIdleMotion(8,.721,0);
 assert.ok(Math.abs(after.headX-before.headX)<.01);
 assert.ok(Math.abs(after.headRoll-before.headRoll)<.001);
 for(const x of [-10,0,10])for(const y of [-10,0,10])for(const value of Object.values(sampleIdleMotion(1,x,y)))assert.ok(Number.isFinite(value));
});
test('pause and reduced motion remove articulation and complete pending pose changes',()=>{
 const m=createPoseMixer();m.update('idle',0);m.update('wave',1);
 assert.deepEqual(m.update('idle',1.05,true),{idle:1});
 assert.deepEqual(sampleIdleMotion(10,1,-1,true),sampleIdleMotion(100,-1,1,true));
});
