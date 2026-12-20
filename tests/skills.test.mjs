import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {parseSkill,listSkills,installSkill,removeSkill} from '../desktop/skills.mjs';
test('local skills are validated, installed and removed without changing the source',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'aep-skills-'));
 try{
  const source=join(dir,'source.md'),root=join(dir,'skills'),builtin=join(dir,'builtin');
  const text='---\nname: sample-skill\ndescription: A local editing guide.\n---\n# Guide\n';
  await writeFile(source,text);assert.equal(parseSkill(text).id,'sample-skill');
  assert.throws(()=>parseSkill(text.replace('sample-skill','../escape')));
  await installSkill(source,root,builtin);assert.equal((await listSkills(builtin,root)).length,1);
  await assert.rejects(()=>installSkill(source,root,builtin));await removeSkill('sample-skill',root);
  assert.equal((await listSkills(builtin,root)).length,0);
  await assert.rejects(()=>removeSkill('../escape',root));
 }finally{await rm(dir,{recursive:true,force:true});}
});
