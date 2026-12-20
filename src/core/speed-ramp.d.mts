export interface SpeedSegment {frames:number;speed:number}
export function normalizeSpeedRamp(segments:SpeedSegment[]):SpeedSegment[];
export function rampDuration(segments:SpeedSegment[]):{timelineFrames:number;sourceFrames:number};
export function rampSourceOffset(segments:SpeedSegment[],frame:number):number;
export function rampSourceFrame(segments:SpeedSegment[],inFrame:number,frame:number):number;
export function splitSpeedRamp(segments:SpeedSegment[],frame:number):{left:SpeedSegment[];right:SpeedSegment[];sourceOffset:number};
