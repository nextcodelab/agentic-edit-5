import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm,readFile,readdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {runGeneration} from '../desktop/generation.mjs';
const adapter=code=>({path:process.execPath,args:['-e',code]});
const script="let s='';process.stdin.on('data',c=>s+=c);process.stdin.on('end',()=>{const r=JSON.parse(s);require('fs').writeFileSync(require('path').join(r.outputDir,'out.txt'),r.prompt);console.log(JSON.stringify({type:'progress',percent:50}));console.log(JSON.stringify({type:'result',path:'out.txt'}));});";
test('local generation protocol creates isolated result and reports progress',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'aep-gen-test-'));
 try{
  const progress=[];
  const path=await runGeneration(adapter(script),{kind:'speech',prompt:'Hello'},dir,p=>progress.push(p));
  assert.equal(await readFile(path,'utf8'),'Hello');assert.deepEqual(progress,[50]);
 }finally{await rm(dir,{recursive:true,force:true});}
});
test('rejects escaping paths and cancels running adapter',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'aep-gen-test-'));
 try{
  await assert.rejects(()=>runGeneration(adapter("console.log(JSON.stringify({type:'result',path:'../escape'}))"),{kind:'image',prompt:'x'},dir));
  const controller=new AbortController();
  const job=runGeneration(adapter('setInterval(()=>{},1000)'),{kind:'video',prompt:'x'},dir,()=>{},controller.signal);
  setTimeout(()=>controller.abort(),100);
  await assert.rejects(()=>job,/cancelled/);
  assert.deepEqual(await readdir(dir),[]);
  await assert.rejects(()=>runGeneration(adapter(script),{kind:'unknown',prompt:'x'},dir),/Invalid/);
 }finally{await rm(dir,{recursive:true,force:true});}
});
