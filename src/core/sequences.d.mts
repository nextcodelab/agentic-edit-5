import type {Project} from '../shared/types';
export interface Sequence extends Pick<Project,'clips'|'overlays'|'captions'|'audio'|'videoLayers'|'markers'|'graphics'|'layout'|'trackStates'> {id:string;name:string}
export type SequencedProject=Project & {activeSequenceId?:string;sequences?:Sequence[]};
export function createSequence(p:SequencedProject,name?:string,duplicate?:boolean):SequencedProject;
export function switchSequence(p:SequencedProject,id:string):SequencedProject;
export function removeSequence(p:SequencedProject,id:string):SequencedProject;
export function renameSequence(p:SequencedProject,id:string,name:string):SequencedProject;
export function syncActiveSequence(p:SequencedProject):SequencedProject;
