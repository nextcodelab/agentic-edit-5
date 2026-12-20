import type {Project} from '../../shared/types';
export interface AnimationTemplate {id:string;name:string;background:string;foreground:string;motion:string;description:string}
export const animationTemplates:AnimationTemplate[];
export function createAnimationTemplateProject(template:AnimationTemplate,translate?:(value:string)=>string):Project;
