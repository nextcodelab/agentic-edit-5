import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,readFile,readdir,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {searchSounds,downloadSound} from '../desktop/freesound.mjs';
const raw={id:123,name:'Rain',username:'Artist',duration:3,
 url:'https://freesound.org/people/Artist/sounds/123/',
 license:'http://creativecommons.org/licenses/by/4.0/',
 previews:{'preview-hq-mp3':'https://cdn.freesound.org/previews/123/rain.mp3'}};

test('sound search keeps credentials on the API and preserves attribution',async()=>{
 const calls=[];
 const [sound]=await searchSounds('rain',1,'secret',{fetchImpl:async(url,options)=>{
  calls.push({url,options});return Response.json({results:[raw,{...raw,previews:{}}]});
 }});
 assert.equal(calls.length,1);assert.match(calls[0].url,/^https:\/\/freesound.org\/apiv2\/search\//);
 assert.equal(calls[0].options.headers.Authorization,'Token secret');
 assert.equal(sound.license,'https://creativecommons.org/licenses/by/4.0/');
 assert.equal(sound.author,'Artist');
 await assert.rejects(()=>searchSounds('',1,'secret'));
});
test('sound downloads reject unsafe redirects and clean partial files',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'aep-sound-test-'));
 const sound={preview:raw.previews['preview-hq-mp3']};
 try{
  await assert.rejects(()=>downloadSound(sound,dir,{fetchImpl:async()=>new Response(null,{status:302,headers:{location:'http://127.0.0.1/'}})}),/Untrusted/);
  await assert.rejects(()=>downloadSound(sound,dir,{fetchImpl:async()=>new Response('x',{headers:{'content-type':'text/plain'}})}),/Invalid sound/);
  assert.deepEqual(await readdir(dir),[]);
  const path=await downloadSound(sound,dir,{fetchImpl:async(url,options)=>{
   assert.equal(options.headers,undefined);return new Response('audio',{headers:{'content-type':'audio/mpeg'}});
  }});
  assert.equal(await readFile(path,'utf8'),'audio');
 }finally{await rm(dir,{recursive:true,force:true});}
});
