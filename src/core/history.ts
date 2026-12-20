import type { Project } from '../shared/types';
export class History {
 private past: Project[]=[];
 private future: Project[]=[];
 push(previous:Project){this.past.push(previous);if(this.past.length>100)this.past.shift();this.future=[];}
 undo(current:Project){const p=this.past.pop();if(p)this.future.push(current);return p;}
 redo(current:Project){const p=this.future.pop();if(p)this.past.push(current);return p;}
 clear(){this.past=[];this.future=[];}
}
