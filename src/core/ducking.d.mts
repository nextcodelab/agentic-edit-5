import type {AudioRouting,AudioRole,Project,TrackId} from '../shared/types';
export const defaultDuckDepth:number;
export interface DuckingPlan {ranges:{start:number;end:number}[];fps:number;attack:number;release:number}
export function audioRouting(project:Project,trackId:TrackId,layer?:AudioRouting):{role:AudioRole;depth:number};
export function buildDuckingPlan(project:Project):DuckingPlan;
export function duckGainAt(project:Project,plan:DuckingPlan,trackId:TrackId,frame:number,layer?:AudioRouting):number;
export function duckFilter(project:Project,plan:DuckingPlan,trackId:TrackId,startFrame:number,frames:number,layer?:AudioRouting):string;
export function layerTrackId(project:Project,layer:{id:string}):TrackId;
