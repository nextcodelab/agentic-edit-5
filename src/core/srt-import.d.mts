export interface ImportedCaption {startFrame:number;frames:number;text:string}
export function parseSrt(text:string,options:{fps:number;totalFrames:number}):ImportedCaption[];
