export interface GraphicElement {type:'rect'|'text';x:number;y:number;width:number;height:number;color:string;text?:string;fontSize?:number;align?:'left'|'center'|'right'}
export interface GraphicDesign {fadeIn:number;fadeOut:number;elements:GraphicElement[]}
export interface MotionGraphic {id:string;template:'lowerThird'|'title'|'progress'|'custom';startFrame:number;frames:number;text:string;color:string;accent:string;opacity:number;design?:GraphicDesign}
export function validateDesign(d:GraphicDesign,frames:number):GraphicDesign;
export function defaultDesign(fps?:number):GraphicDesign;
export function fitDesignFades(design:GraphicDesign,frames:number):GraphicDesign;
export function graphicElementColor(color:string,g:MotionGraphic):string;
export function graphicElementText(element:GraphicElement,g:MotionGraphic):string;
export function graphicGeometry(g:MotionGraphic,w:number,h:number):{x:number;y:number;width:number;height:number;size:number;pad:number};
export function graphicAlpha(g:MotionGraphic,frame:number,fps:number):number;
