import test from 'node:test';
import assert from 'node:assert/strict';
import { captionsToSrt } from '../src/core/srt.mjs';
test('SRT sorts captions and converts frame times',()=>{
 const s=captionsToSrt([{startFrame:60,frames:30,text:'Second'},{startFrame:1,frames:29,text:'First'}],30);
 assert.equal(s,'1\n00:00:00,033 --> 00:00:01,000\nFirst\n\n2\n00:00:02,000 --> 00:00:03,000\nSecond\n');
});
test('SRT rejects invalid input',()=>{
 assert.throws(()=>captionsToSrt([],0));
 assert.throws(()=>captionsToSrt([{startFrame:-1,frames:1,text:'x'}],30));
});
