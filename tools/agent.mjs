import {request} from '../desktop/pipe.mjs';
import {createAgentPlanner} from '../desktop/agent-planner.mjs';
import {buildPrompt,compilePlan} from '../src/core/agent-plan.mjs';

export async function runAgent({provider='codex',message,mode='review'}){
 if(!['review','ask','live'].includes(mode)||!['codex','claude'].includes(provider)||typeof message!=='string'||!message.trim())
   throw Error('Expected provider codex or claude, message and mode review, ask or live');
 const {project,frame,selected,activeSequenceId,revision}=await request({command:'status',args:{}});
 const expected={projectId:project.id,sequence:activeSequenceId,updatedAt:project.updatedAt,revision};
 const report=(status,detail)=>request({command:'task',args:{status,message:provider+' · '+frame+' f · '+detail}});
 const planner=createAgentPlanner();
 const cancel=()=>planner.cancel();
 process.once('SIGINT',cancel);
 try {
   await report('running','Planning');
   const plan=await planner.plan({provider,prompt:buildPrompt(project,frame,selected,message,mode==='ask')});
   const action=compilePlan(project,plan.commands,mode==='ask');
   if(mode==='live' && action){
     const applied=await request({command:'edit',args:{action,expected,agent:provider}});
     return {message:plan.message,applied};
   }
   await report('completed',action?'Ready for review':'No edits');
   return {message:plan.message,...(action?{action,expected,agent:provider}:{})};
 }catch(error){
   await report('error',error.message).catch(()=>{});
   throw error;
 }finally{ process.off('SIGINT',cancel); }
}
