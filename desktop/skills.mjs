import {readFile,writeFile,mkdir,readdir,rm,stat} from 'node:fs/promises';
import {join} from 'node:path';
const validId=id=>typeof id==='string'&&/^[a-z0-9][a-z0-9-]{0,63}$/.test(id);
export function parseSkill(text){
 if(typeof text!=='string'||Buffer.byteLength(text,'utf8')>65536)throw Error('Invalid skill size');
 const match=text.replace(/^\uFEFF/,'').match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/);
 if(!match)throw Error('Skill front matter is required');
 const field=k=>match[1].match(new RegExp('^'+k+':\\s*(.+)$','m'))?.[1]?.trim().replace(/^['"]|['"]$/g,'');
 const id=field('name'),description=field('description')||'';
 if(!validId(id)||!description||description.length>500)throw Error('Invalid skill metadata');
 return {id,name:id,description,text};
}
export async function listSkills(builtinRoot,userRoot){
 const out=[];
 for(const [root,builtin] of [[builtinRoot,true],[userRoot,false]]){
  let dirs;try{dirs=await readdir(root,{withFileTypes:true});}catch(e){if(e.code==='ENOENT')continue;throw e;}
  for(const d of dirs){if(!d.isDirectory()||!validId(d.name))continue;
   try{const file=join(root,d.name,'SKILL.md');if((await stat(file)).size>65536)continue;
    const skill=parseSkill(await readFile(file,'utf8'));if(skill.id===d.name&&!out.some(s=>s.id===skill.id))out.push({...skill,builtin});
   }catch{}
  }
 }
 return out.sort((a,b)=>a.name.localeCompare(b.name));
}
export async function installSkill(source,userRoot,builtinRoot){
 if((await stat(source)).size>65536)throw Error('Invalid skill size');
 const skill=parseSkill(await readFile(source,'utf8'));
 if((await listSkills(builtinRoot,userRoot)).some(s=>s.id===skill.id))throw Error('Skill already exists');
 await mkdir(userRoot,{recursive:true});const dir=join(userRoot,skill.id);await mkdir(dir);
 try{await writeFile(join(dir,'SKILL.md'),skill.text,{encoding:'utf8',flag:'wx'});}catch(e){await rm(dir,{recursive:true,force:true});throw e;}
 return {...skill,builtin:false};
}
export async function removeSkill(id,userRoot){
 if(!validId(id))throw Error('Invalid skill ID');
 await rm(join(userRoot,id),{recursive:true,force:true});
}
