import test from 'node:test';
import assert from 'node:assert/strict';
import {execFile,spawnSync} from 'node:child_process';
import {promisify} from 'node:util';
import {lookTypes,normalizeLooks,lookCssFilter,lookRequiresCanvas,lookFfmpegFilters} from '../src/core/visual-looks.mjs';
const ffmpeg=process.env.AEP_TEST_FFMPEG||'ffmpeg';
const available=spawnSync(ffmpeg,['-version'],{stdio:'ignore',windowsHide:true}).status===0;
test('look validation and preview selection',()=>{
 assert.throws(()=>normalizeLooks([{type:'unknown',amount:1}]));
 assert.throws(()=>normalizeLooks([{type:'blur',amount:2}]));
 assert.equal(lookCssFilter([{type:'grayscale',amount:0.5}]),'grayscale(0.5)');
 assert.equal(lookRequiresCanvas([{type:'pixelate',amount:1}]),true);
 assert.equal(lookRequiresCanvas([{type:'blur',amount:1}]),false);
});
test('all FFmpeg look filters render',{skip:!available},async()=>{
 const run=promisify(execFile);
 for(const type of lookTypes){
  const vf=lookFfmpegFilters([{type,amount:0.6,...(type==='custom'?{shader:{r:'b',g:'r',b:'g'}}:{})}],{width:160,height:90});
  const {stdout}=await run(ffmpeg,['-v','error','-filter_threads','1','-f','lavfi','-i','testsrc2=size=160x90:rate=1',
   '-vf',vf,'-frames:v','1','-f','rawvideo','-pix_fmt','rgb24','-threads','1','pipe:1'],{encoding:'buffer'});
  assert.equal(stdout.length,160*90*3,type);
 }
});
