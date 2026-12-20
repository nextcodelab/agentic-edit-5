import test from 'node:test';
import assert from 'node:assert/strict';
import {parsePixelExpression,evaluatePixelExpression,ffmpegPixelExpression} from '../src/core/pixel-expression.mjs';
import {normalizeLooks} from '../src/core/visual-looks.mjs';
test('pixel expressions parse, evaluate and compile without executing code',()=>{
 const ast=parsePixelExpression('mix(r, sampleB(x, y), clamp(t, 0, 1))');
 assert.equal(evaluatePixelExpression(ast,{r:.2,x:.5,y:.5,t:.5},()=>.8),.5);
 assert.match(ffmpegPixelExpression(ast),/b\(clip/);
 assert.equal(evaluatePixelExpression(parsePixelExpression('2^3^2'),{},()=>0),512);
 assert.equal(evaluatePixelExpression(parsePixelExpression('1/0'),{},()=>0),0);
 for(const text of ['globalThis','r;process.exit()','sin(','constructor(1)','r +','1'.repeat(257)])
  assert.throws(()=>parsePixelExpression(text),text);
 assert.throws(()=>normalizeLooks([{type:'custom',amount:1,shader:{r:'r;evil',g:'g',b:'b'}}]));
});
