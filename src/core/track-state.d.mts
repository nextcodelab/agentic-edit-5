import type {Project,TrackId,TrackState} from '../shared/types';
export function trackCapabilities(id:string):{hidden:boolean;muted:boolean;locked:boolean}|null;
export function validateTrackStates(states:unknown):void;
export function updateTrackState(states:Project['trackStates'],id:TrackId,patch:TrackState):NonNullable<Project['trackStates']>;
export function trackHidden(project:Pick<Project,'trackStates'>,id:TrackId):boolean;
export function trackMuted(project:Pick<Project,'trackStates'>,id:TrackId):boolean;
export function assertUnlockedTrackChanges(project:Project,next:Project):void;
