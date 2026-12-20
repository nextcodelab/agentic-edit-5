import type {Project} from '../shared/types';
export function projectMediaUsage(project:Project):Map<string,number>;
export function removeUnusedProjectMedia(project:Project,assetId?:string):Project;
