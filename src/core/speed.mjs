/** Constant playback speed helpers. Frames are zero-based at project fps. */
export function validateSpeed(speed=1){
 if(!Number.isFinite(speed)||speed<0.25||speed>4)throw Error('Speed must be between 0.25 and 4');
 return speed;
}
/** Map a timeline frame offset into a source frame, rounding toward the past. */
export function sourceFrameAt(inFrame,timelineOffset,speed=1){
 validateSpeed(speed);
 if(!Number.isInteger(inFrame)||inFrame<0||!Number.isInteger(timelineOffset)||timelineOffset<0)throw Error('Invalid frame');
 return inFrame+Math.floor(timelineOffset*speed+1e-9);
}
/** Number of timeline frames needed to cover a source interval. */
export function timelineFramesForSource(sourceFrames,speed=1){
 validateSpeed(speed);
 if(!Number.isInteger(sourceFrames)||sourceFrames<1)throw Error('Invalid source duration');
 return Math.ceil(sourceFrames/speed-1e-9);
}
/** Number of source frames touched by a timeline interval. */
export function sourceFramesForTimeline(frames,speed=1){
 validateSpeed(speed);
 if(!Number.isInteger(frames)||frames<1)throw Error('Invalid timeline duration');
 return sourceFrameAt(0,frames-1,speed)+1;
}
