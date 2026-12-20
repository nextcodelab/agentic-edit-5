import type {Project} from '../shared/types';
export interface TranscriptWord {text:string;startFrame:number;endFrame:number;estimated:boolean;speaker?:string}
export interface SourceTranscriptWord {text:string;startSeconds:number;endSeconds:number;estimated:boolean;speaker?:string}
export interface TimelineTranscriptWord extends TranscriptWord {sourceIndex:number}
export interface TranscriptCue {startFrame:number;frames:number;text:string;speaker?:string}
export interface WordHit {index:number;count:number;startFrame:number;endFrame:number}
export interface PauseRange {startFrame:number;endFrame:number;frames:number}
export function parseWhisperWords(json:unknown,options?:{fps?:number;offsetFrame?:number;maxFrames?:number}):TranscriptWord[];
export function searchWords(words:TranscriptWord[],query:string):WordHit[];
export function findPauses(words:TranscriptWord[],options?:{minFrames?:number;paddingFrames?:number}):PauseRange[];
export function normalizeSourceTranscript(words:unknown,duration:number):SourceTranscriptWord[];
export function clipSourceTranscript(project:Project,clipId:string,words:TranscriptWord[]):SourceTranscriptWord[];
export function timelineTranscript(project:Project,clipId:string):TimelineTranscriptWord[];
export function transcriptCaptions(words:TranscriptWord[],fps:number,options?:{maxWords?:number;maxSeconds?:number;maxCharacters?:number}):TranscriptCue[];
export function assignSpeakerTurns(words:TranscriptWord[],turns:unknown,fps:number,maxFrames:number):TranscriptWord[];
