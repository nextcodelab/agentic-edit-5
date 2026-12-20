import test from 'node:test';
import assert from 'node:assert/strict';
import {snapFrame} from '../src/core/snapping.mjs';
const p={clips:[{id:'a',frames:100},{id:'b',frames:100}],markers:[{id:'m',frame:50}],audio:[{id:'s',startFrame:125,frames:25}]};
test('snaps to nearest boundary with pixel threshold and priorities',()=>{
 assert.equal(snapFrame(p,96,{pixelsPerFrame:2,thresholdPx:8}).frame,100);
 assert.equal(snapFrame(p,95,{pixelsPerFrame:2,thresholdPx:8}).snapped,false);
 assert.equal(snapFrame(p,49,{playhead:50}).target.kind,'playhead');
 assert.equal(snapFrame(p,124).target.id,'s');
});
test('excludes dragged layers and supports disabled snapping',()=>{
 assert.equal(snapFrame(p,124,{excludeId:'s'}).snapped,false);
 assert.equal(snapFrame(p,99,{enabled:false}).frame,99);
 assert.equal(snapFrame(p,999,{enabled:false}).frame,200);
 assert.throws(()=>snapFrame(p,1,{pixelsPerFrame:0}));
});
