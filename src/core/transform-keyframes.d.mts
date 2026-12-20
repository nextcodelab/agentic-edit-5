export interface Transform {x:number;y:number;scale:number;opacity:number}
export type TransformEasing='linear'|'easeIn'|'easeOut'|'easeInOut';
export type TransformKeyframe=Partial<Transform>&{frame:number;easing?:TransformEasing};
export function normalizeTransformKeys(base?:Partial<Transform>,keys?:TransformKeyframe[]):(Transform&{frame:number;easing:TransformEasing})[];
export function sampleTransform(base:Partial<Transform>,keys:TransformKeyframe[]|undefined,frame:number):Transform;
export function transformExpressions(base:Partial<Transform>,keys:TransformKeyframe[]|undefined,frameExpr?:string):Record<keyof Transform,string>;
