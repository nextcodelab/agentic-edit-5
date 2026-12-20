import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {graphicGeometry,graphicAlpha,defaultDesign,validateDesign,fitDesignFades} from '../src/core/motion-graphics.mjs';
import {readDesign,writeDesign} from '../desktop/graphic-design.mjs';
import {motionGraphicFilter} from '../desktop/motion-graphics.mjs';
const graphic={id:'g',template:'progress',startFrame:3,frames:18,text:'Hello',color:'#123456',accent:'#ff9900',opacity:0.8};
test('motion geometry and fade boundaries',()=>{
 assert.ok(graphicGeometry(graphic,640,360).width>0);
 assert.equal(graphicAlpha(graphic,2,30),0);
 assert.equal(graphicAlpha(graphic,21,30),0);
 assert.throws(()=>graphicGeometry({...graphic,color:'invalid'},640,360));
});

test('custom graphic designs validate, round trip and fit shorter clips',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'aep-design-'));
 try{
  const design=fitDesignFades(defaultDesign(30),10);
  validateDesign(design,10);
  assert.throws(()=>validateDesign({...design,elements:[{...design.elements[0],x:1}]},10));
  const path=join(dir,'design.json');await writeDesign(path,design);
  assert.deepEqual(await readDesign(path),design);
  const custom={...graphic,template:'custom',design,frames:10};
  assert.equal(graphicAlpha(custom,custom.startFrame-1,30),0);
 }finally{await rm(dir,{recursive:true,force:true});}
});

test('FFmpeg renders custom graphic elements',{skip:!process.env.AEP_TEST_FFMPEG},async()=>{
 const dir=await mkdtemp(join(tmpdir(),'aep-custom-motion-'));
 try{
  const custom={...graphic,template:'custom',design:fitDesignFades(defaultDesign(30),graphic.frames)};
  const {filters,output}=await motionGraphicFilter(custom,{width:640,height:360,fps:30,workDir:dir,input:'base'});
  await promisify(execFile)(process.env.AEP_TEST_FFMPEG,['-v','error','-f','lavfi','-i','color=black:s=640x360:r=30:d=1','-filter_complex','[0:v]null[base];'+filters.join(';'),'-map','['+output+']','-frames:v','30','-f','null','-'],{cwd:dir,windowsHide:true});
 }finally{await rm(dir,{recursive:true,force:true});}
});
test('FFmpeg renders motion graphic',{skip:!process.env.AEP_TEST_FFMPEG},async()=>{
 const dir=await mkdtemp(join(tmpdir(),'aep-motion-'));
 try{
  const {filters,output}=await motionGraphicFilter(graphic,{width:640,height:360,fps:30,workDir:dir,input:'base'});
  await promisify(execFile)(process.env.AEP_TEST_FFMPEG,['-v','error','-f','lavfi','-i','color=black:s=640x360:r=30:d=1','-filter_complex','[0:v]null[base];'+filters.join(';'),'-map','['+output+']','-frames:v','30','-f','null','-'],{cwd:dir,windowsHide:true});
 }finally{await rm(dir,{recursive:true,force:true});}
});
