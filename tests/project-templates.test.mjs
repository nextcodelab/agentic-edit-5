import test from 'node:test';
import assert from 'node:assert/strict';
import {apply,validate} from '../src/core/project.mjs';
import {createProjectFromTemplate,projectTemplates} from '../src/features/projects/project-templates.mjs';

test('every starter template creates an independent editable project',()=>{
 for(const template of projectTemplates){
  const project=createProjectFromTemplate(template.id,key=>'L '+key);
  const duplicate=createProjectFromTemplate(template.id);
  assert.notEqual(project.id,duplicate.id);
  assert.equal(project.name,'L '+template.name);
  assert.equal(project.width,template.width);assert.equal(project.height,template.height);
  assert.equal(project.assets.length,0);
  assert.equal(project.clips.reduce((sum,clip)=>sum+clip.frames,0), (template.duration??0)*template.fps);
  assert.deepEqual(validate(project),project);
  if(template.duration){
   assert.ok(project.graphics.length);
   const original=project.graphics[0];
   assert.match(original.text,/^L /);
   const changed=apply(project,{type:'updateGraphic',layerId:original.id,graphic:{...original,text:'Edited title'}});
   assert.equal(changed.graphics[0].text,'Edited title');
   assert.notEqual(original.id,duplicate.graphics[0].id);
  }
 }
 assert.throws(()=>createProjectFromTemplate('missing'),/Unknown project template/);
});
