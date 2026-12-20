import test from 'node:test';
import assert from 'node:assert/strict';
import {createScriptCues,scriptCueBatch} from '../src/core/script-cues.mjs';
test('distributes lines across exact frame range and produces editable batch',()=>{
 const cues=createScriptCues('Hello world\nThis is a test',{startFrame:30,frames:90});
 assert.equal(cues.length,2);assert.equal(cues[0].startFrame,30);
 assert.equal(cues[1].startFrame+cues[1].frames,120);
 assert.equal(scriptCueBatch(cues).actions[1].text,'This is a test');
});
test('validates script and timing',()=>{
 assert.throws(()=>createScriptCues('a\nb',{frames:1}));
 assert.throws(()=>scriptCueBatch([{startFrame:0,frames:10,text:'A'},{startFrame:5,frames:10,text:'B'}]));
 assert.deepEqual(createScriptCues('  ',{frames:30}),[]);
});
