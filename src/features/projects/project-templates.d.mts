import type {Project} from '../../shared/types';
export interface ProjectTemplate {id:string;name:string;width:number;height:number;fps:number;layout:'fit'|'stacked';duration?:number}
export const projectTemplates:ProjectTemplate[];
export function createProjectFromTemplate(templateId:string,translate?:(value:string)=>string):Project;
