import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {execFile,spawnSync} from 'node:child_process';
import {promisify} from 'node:util';
import {validateVisualFilters,prepareVisualFilters} from '../desktop/visual-filters.mjs';
const run=promisify(execFile),ffmpeg=process.env.AEP_TEST_FFMPEG||'ffmpeg';
const available=spawnSync(ffmpeg,['-version'],{stdio:'ignore',windowsHide:true}).status===0;
test('reject unsafe or invalid visual settings',()=>{
 assert.throws(()=>validateVisualFilters({chroma:{color:'red,evil',similarity:0.1,blend:0}}));
 assert.throws(()=>validateVisualFilters({lut:'evil.txt'}));
 assert.throws(()=>validateVisualFilters({chroma:{color:'#00ff00',similarity:-1,blend:0}}));
});
test('FFmpeg chroma alpha and cube LUT',{skip:!available},async()=>{
 const dir=await mkdtemp(join(tmpdir(),'aep-filter-test-'));
 try{
  const chroma=await prepareVisualFilters({chroma:{color:'#00ff00',similarity:0.1,blend:0}},dir);
  const {stdout:rgba}=await run(ffmpeg,['-v','error','-filter_threads','1','-f','lavfi','-i','color=c=0x00ff00:s=16x16',
   '-vf',chroma,'-frames:v','1','-f','rawvideo','-pix_fmt','rgba','pipe:1'],{encoding:'buffer'});
  assert.equal(rgba[3],0);
  const lut=join(dir,'invert.cube');
  await writeFile(lut,'LUT_3D_SIZE 2\n'+Array.from({length:8},(_,i)=>`${1-(i&1)} ${1-((i>>1)&1)} ${1-((i>>2)&1)}`).join('\n')+'\n');
  const filter=await prepareVisualFilters({lut},dir);
  const {stdout:rgb}=await run(ffmpeg,['-v','error','-filter_threads','1','-f','lavfi','-i','color=c=black:s=16x16',
   '-vf',filter,'-frames:v','1','-f','rawvideo','-pix_fmt','rgb24','pipe:1'],{encoding:'buffer',cwd:dir});
  assert.ok(rgb[0]>240&&rgb[1]>240&&rgb[2]>240);
 }finally{await rm(dir,{recursive:true,force:true});}
});
