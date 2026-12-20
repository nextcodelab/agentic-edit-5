import type {Asset,Project} from '../../shared/types';
export interface FilmstripSample {id:'motion'|'shapes';name:string;poster:string;sequence:('motion'|'shapes')[]}
export const filmstripSamples:FilmstripSample[];
export function createFilmstripSample(id:FilmstripSample['id'],media:Omit<Asset,'id'>[],translate?:(value:string)=>string):Project;
