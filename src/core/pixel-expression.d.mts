export type PixelExpression=unknown;
export interface PixelShader {r:string;g:string;b:string}
export function parsePixelExpression(input:string):PixelExpression;
export function evaluatePixelExpression(ast:PixelExpression,env:Record<string,number>,sample:(channel:number,x:number,y:number)=>number):number;
export function ffmpegPixelExpression(ast:PixelExpression):string;
