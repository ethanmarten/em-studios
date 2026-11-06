import test from 'node:test';
import assert from 'node:assert/strict';
import {createBehavior} from '../assets/emi/emi-behavior.js';
test('idle sequence visibly yawns, sits, sleeps, then finishes a wake stretch despite pointer movement',()=>{
 const b=createBehavior(0);assert.equal(b.sample(300).pose,'peek');assert.equal(b.sample(1800).pose,'wave');
 assert.equal(b.sample(17000).pose,'yawn');assert.equal(b.sample(22000).pose,'sit');assert.equal(b.sample(27000).pose,'yawn');assert.equal(b.sample(30000).pose,'sleep');
 b.interact(31000);assert.equal(b.sample(31100).pose,'stretch');b.interact(31200);assert.equal(b.sample(32000).pose,'stretch');assert.equal(b.sample(33700).pose,'idle');
});
test('landing is visible before dusting and grabbing interrupts recovery',()=>{
 const b=createBehavior(0);b.landed(5000);assert.equal(b.sample(5200,{falling:true}).pose,'landing');
 b.settled(5400);assert.equal(b.sample(5550).pose,'dust');b.grabbed();assert.equal(b.sample(5600,{held:true}).pose,'held');assert.equal(b.sample(5700,{falling:true}).pose,'falling');
});
test('reduced motion suppresses idle theatrics and active chat does not sleep',()=>{
 const b=createBehavior(0);assert.equal(b.sample(40000,{quiet:true}).pose,'idle');assert.equal(b.sample(40000,{open:true}).pose,'idle');
});
