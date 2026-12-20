import type {Project} from '../shared/types';
export interface TranscriptCut {start:number;end:number}
export function rippleDeleteRanges(project:Project,ranges:TranscriptCut[]):Project;
