import type {Action} from '../shared/types';
export interface ScriptCue {startFrame:number;frames:number;text:string}
export function createScriptCues(text:string,options:{startFrame?:number;frames:number;maxChars?:number;splitLines?:boolean}):ScriptCue[];
export function scriptCueBatch(cues:ScriptCue[]):Action;
