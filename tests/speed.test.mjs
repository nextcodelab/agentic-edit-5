import test from 'node:test';
import assert from 'node:assert/strict';
import {validateSpeed,sourceFrameAt,timelineFramesForSource,sourceFramesForTimeline} from '../src/core/speed.mjs';
import {audioSpeedFilter,videoSpeedFilter} from '../desktop/speed-filter.mjs';
test('constant speed maps source and timeline frames',()=>{
 assert.equal(sourceFrameAt(20,3,0.5),21);
 assert.equal(sourceFrameAt(20,3,2),26);
 assert.equal(timelineFramesForSource(30,0.5),60);
 assert.equal(timelineFramesForSource(30,2),15);
 assert.equal(sourceFramesForTimeline(15,2),29);
 assert.equal(sourceFramesForTimeline(60,0.5),30);
 for(const n of [0,0.24,4.1,NaN,Infinity])assert.throws(()=>validateSpeed(n));
});
test('FFmpeg speed filters use bounded atempo stages',()=>{
 assert.equal(audioSpeedFilter(0.25),'atempo=0.5,atempo=0.5');
 assert.equal(audioSpeedFilter(4),'atempo=2,atempo=2');
 assert.equal(audioSpeedFilter(1.5),'atempo=1.5');
 assert.equal(videoSpeedFilter(2,30),'setpts=PTS/2,fps=30');
 assert.throws(()=>videoSpeedFilter(2,0));assert.throws(()=>audioSpeedFilter(9));
});
