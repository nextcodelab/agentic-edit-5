export interface ReframePoint {frame:number;x:number;y:number}
export function validateReframe(points:ReframePoint[],frames:number):ReframePoint[];
export function reframePosition(sw:number,sh:number,tw:number,th:number,points:ReframePoint[],frame:number):{x:number;y:number};
export function reframeCrop(width:number,height:number,points:ReframePoint[]):string;
export function sliceReframe(points:ReframePoint[],start:number,frames:number):ReframePoint[];
