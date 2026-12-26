import type {Action,Project} from '../shared/types';
export function buildPrompt(p:Project,frame:number,selected:string|null,request:string,ask:boolean,history?:{role:string;text:string}[]):string;
export function frameOf(p:Project,a:Action|undefined,fallback:number):number;
export function compilePlan(p:Project,commands:{command:string;args:string}[],ask:boolean):Action|undefined;
