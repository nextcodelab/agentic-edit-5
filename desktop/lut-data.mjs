import {readFile,stat} from 'node:fs/promises';
import {extname} from 'node:path';

/** Parse a 3D .cube into RGBA8 texels, red varying fastest. */
export function parseCube(text){
 if(typeof text!=='string'||text.length>32*1024*1024)throw Error('Invalid cube data');
 let size=0,min=[0,0,0],max=[1,1,1],values=[];
 const triple=words=>{
  if(words.length!==3)throw Error('Expected three values');
  const v=words.map(Number);if(!v.every(Number.isFinite))throw Error('Invalid cube value');return v;
 };
 for(const raw of text.replace(/^\uFEFF/,'').split(/\r?\n/)){
  const line=raw.replace(/#.*$/,'').trim();if(!line)continue;
  const words=line.split(/\s+/),tag=words[0];
  if(tag==='TITLE')continue;
  if(tag==='LUT_3D_SIZE'){
   const n=Number(words[1]);if(size||words.length!==2||!Number.isInteger(n)||n<2||n>64)throw Error('Invalid cube size');
   size=n;continue;
  }
  if(tag==='DOMAIN_MIN'){min=triple(words.slice(1));continue;}
  if(tag==='DOMAIN_MAX'){max=triple(words.slice(1));continue;}
  if(!size||values.length>=size**3)throw Error('Unexpected cube data');
  values.push(triple(words));
 }
 if(!size||values.length!==size**3||min.some((v,i)=>v>=max[i]))throw Error('Incomplete cube');
 const data=new Uint8Array(size**3*4);
 for(let i=0;i<values.length;i++){
  for(let c=0;c<3;c++)data[i*4+c]=Math.round(Math.max(0,Math.min(1,values[i][c]))*255);
  data[i*4+3]=255;
 }
 return {size,data,domainMin:min,domainMax:max};
}

export async function readCube(path){
 if(typeof path!=='string'||extname(path).toLowerCase()!=='.cube')throw Error('Invalid cube path');
 const info=await stat(path);if(!info.isFile()||info.size>32*1024*1024)throw Error('Invalid cube file');
 return parseCube(await readFile(path,'utf8'));
}
