import type {Action,Project} from '../shared/types';
export interface PresetManifest {format:1;id:string;name:string;description:string;actions:{type:'mute'|'split'|'caption'|'layout';clipId?:'$clip';offset?:'$clipOffset';startFrame?:'$frame';frames?:number;text?:string;layout?:'fit'|'stacked'}[]}
export function validatePreset(p:unknown):PresetManifest;
export function instantiatePreset(p:PresetManifest,project:Project,context?:{clipId?:string|null;frame?:number}):Action;
