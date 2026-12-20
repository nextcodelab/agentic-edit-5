import test from 'node:test';
import assert from 'node:assert/strict';
import {parseSrt} from '../src/core/srt-import.mjs';
test('imports BOM, CRLF, multiline and decimal timestamps',()=>{
 const s='\uFEFF1\r\n00:00:01,000 --> 00:00:02,000\r\nHello\r\nworld\r\n\r\n2\r\n00:00:02.000 --> 00:00:03.000\r\nNext';
 assert.deepEqual(parseSrt(s,{fps:30,totalFrames:120}),[{startFrame:30,frames:30,text:'Hello\nworld'},{startFrame:60,frames:30,text:'Next'}]);
});
test('rejects overlaps, invalid timestamps and out-of-range cues',()=>{
 const cue=(a,b)=>a+' --> '+b+'\nText';
 const opts={fps:30,totalFrames:90};
 assert.throws(()=>parseSrt(cue('00:00:00,000','00:00:02,000')+'\n\n'+cue('00:00:01,000','00:00:03,000'),opts),/Overlapping/);
 assert.throws(()=>parseSrt(cue('00:00:60,000','00:01:01,000'),opts));
 assert.throws(()=>parseSrt(cue('00:00:00,000','00:00:04,000'),opts));
});
