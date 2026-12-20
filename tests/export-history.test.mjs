import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {rememberExport,listExportHistory,findExport} from '../desktop/export-history.mjs';

test('completed exports persist concurrently and flag missing files',async()=>{
 const root=await mkdtemp(join(tmpdir(),'aep-export-history-'));
 try{
  const video=join(root,'movie.mp4');
  const audio=join(root,'movie.wav');
  const missing=join(root,'missing.srt');
  assert.deepEqual(await listExportHistory(root),[]);
  await writeFile(video,'video');await writeFile(audio,'audio');
  const entries=await Promise.all([rememberExport(root,video,'MP4','Project 1'),rememberExport(root,audio,'WAV','Project 2')]);
  assert.equal(entries.length,2);
  const records=await listExportHistory(root);
  assert.equal(records.length,2);
  assert.ok(records.every(record=>record.exists&&record.size===5));
  assert.equal((await findExport(root,entries[0].id)).path,video);
  await assert.rejects(rememberExport(root,missing,'SRT','Project 1'));
  await assert.rejects(rememberExport(root,audio,'MP4','Project 1'),/Invalid export record/);
  await assert.rejects(findExport(root,'unknown'),/Unknown export/);
  await rm(video);
  assert.equal((await findExport(root,entries[0].id)).exists,false);
  assert.equal((await listExportHistory(root)).length,2);
 }finally{await rm(root,{recursive:true,force:true});}
});
