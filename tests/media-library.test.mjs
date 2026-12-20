import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm,readFile,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {loadLibrary,saveLibrary,addLibraryAsset,updateLibraryEntry,removeLibraryEntry} from '../desktop/media-library.mjs';
test('catalog persists metadata without copying or deleting media',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'aep-catalog-'));
 try{
  const source=join(dir,'source.mp4'),db=join(dir,'catalog','library.json');
  await writeFile(source,'source');
  const asset={id:'a',path:source,name:'Video',duration:2,width:320,height:180,hasAudio:false};
  assert.deepEqual(await loadLibrary(db),[]);
  let entries=addLibraryAsset([],asset);assert.equal(addLibraryAsset(entries,asset).length,1);
  entries=updateLibraryEntry(entries,entries[0].id,{favorite:true,tags:['Intro']});
  await saveLibrary(db,entries);assert.deepEqual(await loadLibrary(db),entries);
  entries=removeLibraryEntry(entries,entries[0].id);await saveLibrary(db,entries);
  assert.equal(await readFile(source,'utf8'),'source');
 }finally{await rm(dir,{recursive:true,force:true});}
});
