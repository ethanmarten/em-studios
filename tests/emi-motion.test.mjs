import test from 'node:test';
import assert from 'node:assert/strict';
import {bounds,contain,stepBody,throwVelocity} from '../assets/emi/emi-motion.js';
test('throws remain contained and settle upright on screen at all supported widths',()=>{
 for(const width of [320,375,430,768,1024,1440,1920])for(const vx of [-1500,0,1500]){
  const box=bounds(width,800,{width:width<=600?120:148,height:width<=600?136:166});
  const body={x:width/2,y:100,vx,vy:-1200,angle:.7,spin:4};contain(body,box);let result;
  for(let i=0;i<1500;i++){result=stepBody(body,1/60,box);assert.ok(Object.values(body).every(Number.isFinite));assert.ok(body.x>=box.left&&body.x<=box.right);assert.ok(body.y>=box.top&&body.y<=box.bottom);if(result.settled)break;}
  assert.ok(result.settled,`did not settle: ${width}/${vx}`);assert.equal(body.angle,0);assert.equal(body.y,box.bottom);
 }
});
test('frame delta is capped and a resized viewport contains the avatar',()=>{
 const box=bounds(320,568,{width:106,height:140}),body={x:1000,y:1000,vx:1500,vy:1400,angle:1,spin:2};contain(body,box);stepBody(body,50,box);assert.ok(body.x<=box.right);assert.ok(body.y<=box.bottom);
});

test('release preserves a recent upward/rightward throw and ignores stale movement',()=>{
 const samples=[{x:10,y:250,t:10},{x:35,y:190,t:40},{x:70,y:110,t:80}];
 const result=throwVelocity(samples,90);assert.ok(result.vx>500);assert.ok(result.vy< -1000);
 assert.deepEqual(throwVelocity(samples,500),{vx:0,vy:0});
});
test('falls continue horizontally, bounce once, settle without spinning across frame rates',()=>{
 for(const dt of [1/60,1/30,1/10]){
  const box=bounds(1440,900,{width:148,height:166}),body={x:300,y:180,vx:700,vy:-450,angle:0,spin:0,bounces:0};let hits=0,state;
  for(let elapsed=0;elapsed<8;elapsed+=dt){state=stepBody(body,dt,box);hits+=Number(state.landed);if(state.settled)break;}
  assert.equal(hits,1);assert.ok(body.x>650);assert.ok(state.settled);assert.equal(body.angle,0);
 }
});
