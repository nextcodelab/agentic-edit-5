import test from 'node:test';
import assert from 'node:assert/strict';
import {transitionAt,transitionFilters,transitionTypes} from '../src/core/transitions.mjs';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
test('transition preview and graph boundaries',()=>{
 const t={type:'wipeleft',frames:10};
 assert.equal(transitionAt(t,10),null);assert.equal(transitionAt(t,4).progress,.5);
 const graph=transitionFilters([{frames:30},{frames:30,transition:t}],30,['a','b']);
 assert.ok(graph.filters.join(';').includes('xfade=transition=wipeleft:duration=0.3333333333333333:offset=1'));
 assert.throws(()=>transitionFilters([{frames:30},{frames:2,transition:t}],30,['a','b']));
});
test('FFmpeg transition preserves combined duration',{skip:!process.env.AEP_TEST_FFMPEG},async()=>{
 for(const type of ['fade',...transitionTypes]){
  const {filters,output}=transitionFilters([{frames:30},{frames:30,transition:{type,frames:10}}],30,['a','b']);
  const {stderr}=await promisify(execFile)(process.env.AEP_TEST_FFMPEG,['-hide_banner','-f','lavfi','-i','color=red:s=160x90:r=30:d=1','-f','lavfi','-i','color=blue:s=160x90:r=30:d=1','-filter_complex','[0:v]null[a];[1:v]null[b];'+filters.join(';'),'-map','['+output+']','-f','null','-'],{windowsHide:true});
  assert.match(stderr,/frame=\s*60\b/);
 }
});
