import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../assets/emi/vendor/three.module.js';
import {createEmiModel} from '../assets/emi/emi-model.js';
test('all articulated poses stay finite and preserve owner transforms',()=>{
 const model=createEmiModel(THREE);let count=0;model.root.traverse(n=>{if(n.isMesh)count++;});assert.ok(count>30);
 const camera=new THREE.OrthographicCamera(-2.4*106/140,2.4*106/140,2.4,-2.4,.1,30);camera.position.set(0,1.8,8);camera.lookAt(0,1.8,0);camera.updateMatrixWorld();
 const point=new THREE.Vector3();let clock=0;
 for(const pose of ['idle','wave','held','falling','landing','sleep','sit','thinking','talking']){
  model.root.rotation.y=.12;for(let f=0;f<75;f++)model.update(clock+=1/30,{pose,lookX:.5,lookY:.2,speed:1});model.root.updateMatrixWorld(true);
  model.root.traverse(n=>{assert.ok(n.matrixWorld.elements.every(Number.isFinite));if(!n.isMesh||!n.visible)return;const a=n.geometry.getAttribute('position');for(let i=0;i<a.count;i+=8){point.fromBufferAttribute(a,i).applyMatrix4(n.matrixWorld).project(camera);assert.ok(Math.abs(point.x)<1.08&&Math.abs(point.y)<1.08,pose+' clipped');}});
  assert.equal(model.root.rotation.y,.12);
 }
 model.dispose();
});
