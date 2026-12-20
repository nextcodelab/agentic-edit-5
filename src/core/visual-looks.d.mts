import type {PixelShader} from './pixel-expression.mjs';
export type VisualLookType='grayscale'|'sepia'|'invert'|'warm'|'cool'|'vignette'|'pixelate'|'blur'|'posterize'|'duotone'|'grain'|'mirror'|'fisheye'|'kaleidoscope'|'rgbSplit'|'custom';
export interface VisualLook {type:VisualLookType;amount:number;low?:string;high?:string;shader?:PixelShader}
export const lookTypes:VisualLookType[];
export function normalizeLooks(looks?:VisualLook[]):VisualLook[];
export function lookCssFilter(looks:VisualLook[],width?:number):string;
export function lookRequiresCanvas(looks:VisualLook[]):boolean;
export function lookFfmpegFilters(looks:VisualLook[],size?:{width?:number;height?:number}):string;
export function renderLookCanvas(canvas:HTMLCanvasElement,source:CanvasImageSource,looks:VisualLook[],time?:number):void;
