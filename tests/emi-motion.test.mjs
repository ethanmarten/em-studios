import test from 'node:test';
import assert from 'node:assert/strict';
import {bounds,contain,stepBody} from '../assets/emi/emi-motion.js';
test('throws remain contained and settle upright on screen at all supported widths',()=>{
 for(const width of [320,375,430,768,1024,1440,1920])for(const vx of [-1500,0,1500]){
  const box=bounds(width,800,{width:width<=600?106:136,height:width<=600?140:174});
  const body={x:width/2,y:100,vx,vy:-1200,angle:.7,spin:4};contain(body,box);let result;
  for(let i=0;i<1500;i++){result=stepBody(body,1/60,box);assert.ok(Object.values(body).every(Number.isFinite));assert.ok(body.x>=box.left&&body.x<=box.right);assert.ok(body.y>=box.top&&body.y<=box.bottom);if(result.settled)break;}
  assert.ok(result.settled,`did not settle: ${width}/${vx}`);assert.equal(body.angle,0);assert.equal(body.y,box.bottom);
 }
});
test('frame delta is capped and a resized viewport contains the avatar',()=>{
 const box=bounds(320,568,{width:106,height:140}),body={x:1000,y:1000,vx:1500,vy:1400,angle:1,spin:2};contain(body,box);stepBody(body,50,box);assert.ok(body.x<=box.right);assert.ok(body.y<=box.bottom);
});
