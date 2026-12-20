export interface GainKey {frame:number;gain:number}
export function normalizeGainKeys(keys:GainKey[],frames:number):GainKey[];
export function sampleGain(keys:GainKey[]|undefined,frame:number):number;
export function sliceGainKeys(keys:GainKey[]|undefined,offset:number,frames:number):GainKey[]|undefined;
export function gainFilter(volume:number,keys:GainKey[]|undefined,frames:number,fps:number):string;
