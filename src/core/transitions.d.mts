export interface ClipTransition {type:'fade'|'crossfade'|'wipeleft'|'wiperight'|'wipeup'|'wipedown'|'slideleft'|'slideright'|'slideup'|'slidedown'|'fadeblack'|'fadewhite'|'circleopen';frames:number}
export const transitionTypes:ClipTransition['type'][];
export function transitionAt(transition:ClipTransition|undefined,localFrame:number):{progress:number;incoming:{opacity?:number;clipPath?:string;transform?:string};outgoing:{transform?:string};wash?:{color:string;opacity:number}}|null;
export function transitionFilters(clips:{frames:number;transition?:ClipTransition}[],fps:number,labels:string[]):{filters:string[];output:string};
