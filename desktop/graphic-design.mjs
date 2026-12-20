import {readFile,stat,writeFile} from 'node:fs/promises';
import {validateDesign} from '../src/core/motion-graphics.mjs';
export async function readDesign(path){
 if((await stat(path)).size>65536)throw Error('Graphic design is too large');
 const data=JSON.parse(await readFile(path,'utf8'));
 if(data.format!==1)throw Error('Invalid graphic design format');
 return validateDesign(data.design,1000000);
}
export async function writeDesign(path,design){
 validateDesign(design,1000000);
 await writeFile(path,JSON.stringify({format:1,design},null,2),'utf8');
}
