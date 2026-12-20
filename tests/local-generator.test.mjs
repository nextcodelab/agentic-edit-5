import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm,stat} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {runGeneration} from '../desktop/generation.mjs';
const adapter={path:process.execPath,args:[fileURLToPath(new URL('../tools/local-generator.mjs',import.meta.url))]};
const available=spawnSync(process.env.AEP_FFMPEG||'ffmpeg',['-version'],{stdio:'ignore',windowsHide:true}).status===0;
test('local adapter produces artwork and music',{skip:!available},async()=>{
 const dir=await mkdtemp(join(tmpdir(),'aep-generator-test-'));
 try{
  for(const kind of ['image','music','sfx']){
   const progress=[];
   const file=await runGeneration(adapter,{kind,prompt:'Ocean lights'},dir,n=>progress.push(n));
   assert.ok((await stat(file)).size>100);assert.equal(progress.at(-1),100);
  }
 }finally{await rm(dir,{recursive:true,force:true});}
});
