import type {Project} from '../shared/types';
export interface SnapTarget {frame:number;kind:'playhead'|'marker'|'edge';id:string|null}
export interface SnapOptions {pixelsPerFrame?:number;thresholdPx?:number;playhead?:number|null;excludeId?:string|null;enabled?:boolean}
export function snapFrame(project:Project,frame:number,options?:SnapOptions):{frame:number;snapped:boolean;target:SnapTarget|null};
