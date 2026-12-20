import test from 'node:test';
import assert from 'node:assert/strict';
import {sampleTransform,normalizeTransformKeys,transformExpressions} from '../src/core/transform-keyframes.mjs';
test('partial keys interpolate and hold with easing',()=>{
 const base={x:0.5,y:0.5,scale:1,opacity:1};
 const keys=[{frame:0,x:0,easing:'easeIn'},{frame:10,x:1},{frame:20,opacity:0}];
 assert.equal(sampleTransform(base,keys,5).x,0.25);
 assert.equal(sampleTransform(base,keys,15).opacity,0.5);
 assert.deepEqual(sampleTransform(base,keys,100),{x:1,y:0.5,scale:1,opacity:0});
 assert.equal(normalizeTransformKeys(base,keys).length,3);
});
test('FFmpeg expressions match preview interpolation',()=>{
 const base={x:0.2,y:0.3,scale:1,opacity:1};
 const keys=[{frame:0,easing:'easeInOut'},{frame:20,x:0.8,scale:2,easing:'easeOut'},{frame:40,opacity:0}];
 const expr=transformExpressions(base,keys);
 for(const frame of [0,5,10,20,27,40,50]){
  const expected=sampleTransform(base,keys,frame);
  for(const name of Object.keys(expr)){
   const js=expr[name].replace(/\bif\(/g,'iff(');
   const value=Function('n','iff','lt','return '+js)(frame,(c,a,b)=>c?a:b,(a,b)=>a<b);
   assert.ok(Math.abs(value-expected[name])<1e-7);
  }
 }
});
test('reject invalid keys and expression injection',()=>{
 assert.throws(()=>normalizeTransformKeys({},[{frame:2},{frame:2}]));
 assert.throws(()=>normalizeTransformKeys({},[{frame:1,scale:0}]));
 assert.throws(()=>transformExpressions({},[],'n);evil'));
});
