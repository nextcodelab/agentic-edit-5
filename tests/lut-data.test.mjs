import test from 'node:test';
import assert from 'node:assert/strict';
import {parseCube} from '../desktop/lut-data.mjs';
const cube='TITLE "Test"\nLUT_3D_SIZE 2\nDOMAIN_MIN 0 0 0\nDOMAIN_MAX 1 1 1\n'+
 Array.from({length:8},(_,i)=>[(i&1),((i>>1)&1),((i>>2)&1)].join(' ')).join('\n');
test('parse 3D cube in red-fastest order',()=>{
 const lut=parseCube(cube);
 assert.equal(lut.size,2);assert.equal(lut.data.length,32);
 assert.deepEqual([...lut.data.slice(4,8)],[255,0,0,255]);
 assert.deepEqual(lut.domainMin,[0,0,0]);assert.deepEqual(lut.domainMax,[1,1,1]);
});
test('reject malformed, oversized and incomplete cubes',()=>{
 for(const input of ['LUT_3D_SIZE 1000','LUT_3D_SIZE 2\n0 0 0','LUT_3D_SIZE 2\nNaN 0 0',cube.replace('DOMAIN_MAX 1 1 1','DOMAIN_MAX 0 1 1')])
  assert.throws(()=>parseCube(input));
});
