import test from 'node:test';
import assert from 'node:assert/strict';
import {parseWhisperWords,searchWords,findPauses} from '../src/core/transcript.mjs';
test('parses token fragments, searches phrases and finds padded measured pauses',()=>{
 const words=parseWhisperWords({transcription:[{tokens:[
  {text:' Hel',offsets:{from:0,to:150}},{text:'lo,',offsets:{from:150,to:300}},
  {text:' world!',offsets:{from:2000,to:2400}},{text:'[_EOT_]',offsets:{from:2400,to:2500}}
 ]}]},{fps:30,offsetFrame:10});
 assert.deepEqual(words.map(w=>w.text),['Hello,','world!']);
 assert.deepEqual(searchWords(words,'hello world'),[{index:0,count:2,startFrame:10,endFrame:82}]);
 assert.deepEqual(findPauses(words,{minFrames:15,paddingFrames:3}),[{startFrame:22,endFrame:67,frames:45}]);
});
test('segment fallback is marked estimated and never proposes cuts',()=>{
 const words=parseWhisperWords({transcription:[{text:'one two',offsets:{from:0,to:1000}},{text:'three',timestamps:{from:'00:00:03,000',to:'00:00:04,000'}}]});
 assert.equal(words.length,3);assert.ok(words.every(w=>w.estimated));assert.deepEqual(findPauses(words),[]);
 assert.throws(()=>parseWhisperWords({}));
});
