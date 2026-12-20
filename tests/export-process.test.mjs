import test from 'node:test';
import assert from 'node:assert/strict';
import {runExportProcess} from '../desktop/export-process.mjs';

test('export process reports progress and exits',async()=>{
 const progress=[];
 await runExportProcess(process.execPath,['-e',"console.log('out_time_us=123456')"],{},
  {onProgress:n=>progress.push(n)});
 assert.deepEqual(progress,[123456]);
});

test('cancellation waits for the child to close',async()=>{
 const controller=new AbortController();
 const result=runExportProcess(process.execPath,['-e',"console.log('out_time_us=1');setInterval(()=>{},1000)"],{},
  {signal:controller.signal,onProgress:()=>controller.abort()});
 await assert.rejects(result,/Export cancelled/);
 await assert.rejects(runExportProcess(process.execPath,[],{},{signal:controller.signal}),/Export cancelled/);
});

test('process failures are surfaced',async()=>{
 await assert.rejects(runExportProcess(process.execPath,['-e',"console.error('failed');process.exit(1)"],{}),/failed/);
});
