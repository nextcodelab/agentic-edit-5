import {rippleDelete} from './ripple.mjs';

/** Apply a reviewed batch of nonoverlapping source-timeline cuts as one edit. */
export function rippleDeleteRanges(project,ranges){
 if(!Array.isArray(ranges)||!ranges.length||ranges.length>10000)throw Error('Invalid transcript cuts');
 const total=project.clips.reduce((n,c)=>n+c.frames,0);
 const ordered=[...ranges].sort((a,b)=>a.start-b.start);
 let previousEnd=0;
 for(const item of ordered){
  if(!Number.isInteger(item?.start)||!Number.isInteger(item?.end)||item.start<previousEnd||item.end<=item.start||item.end>total)throw Error('Invalid transcript cut range');
  previousEnd=item.end;
 }
 return ordered.reverse().reduce((next,range)=>rippleDelete(next,range.start,range.end),project);
}
