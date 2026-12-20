import {readFile,readdir} from 'node:fs/promises';
import {join} from 'node:path';
import {stripTypeScriptTypes} from 'node:module';
const source=(await readFile('src/i18n.ts','utf8')).replace("import {useCallback} from 'react';",'const useCallback = f => f;');
const js=stripTypeScriptTypes(source)+'\nexport {es,tl};';
const {es,tl}=await import('data:text/javascript;base64,'+Buffer.from(js).toString('base64'));
async function files(dir){const out=[];for(const e of await readdir(dir,{withFileTypes:true})){const p=join(dir,e.name);if(e.isDirectory())out.push(...await files(p));else if(/\.tsx$/.test(p))out.push(p);}return out;}
const keys=new Set();
for(const file of await files('src')){
 const s=await readFile(file,'utf8');for(const m of s.matchAll(/\bt\('([^']*)'\)/g))keys.add(m[1]);
}
for(const k of [...keys].sort())if(!(k in es)||!(k in tl))console.log(k);
