export const paletteKeys=['bg','surface','panel','raised','line','text','muted','accent','accent-ink','focus','hover','clip','screen','shadow','caption-text','caption-outline','danger','danger-ink'] as const;
export type PaletteKey=typeof paletteKeys[number];
export type Palette=Record<PaletteKey,string>;
export interface StudioTheme {id:string;name:string;mode:'dark'|'light';colors:Palette}
export const builtins:StudioTheme[]=[
 {id:'studio-dark',name:'Studio Dark',mode:'dark',colors:{bg:'#181a1f',surface:'#202228',panel:'#25272e',raised:'#2c3038',line:'#383c45',text:'#d9dee7',muted:'#99a3b1',accent:'#71d6bb','accent-ink':'#102b23',focus:'#70b8ff',hover:'#343a44',clip:'#254b46',screen:'#14171c',shadow:'#101216','caption-text':'#ffffff','caption-outline':'#000000',danger:'#b83238','danger-ink':'#ffffff'}},
 {id:'studio-light',name:'Studio Light',mode:'light',colors:{bg:'#eceff2',surface:'#f7f8fa',panel:'#ffffff',raised:'#e9edf1',line:'#cdd3da',text:'#252c35',muted:'#586574',accent:'#167660','accent-ink':'#ffffff',focus:'#176db5',hover:'#dce5ed',clip:'#d4ebe4',screen:'#dfe5eb',shadow:'#8895a4','caption-text':'#ffffff','caption-outline':'#000000',danger:'#b83238','danger-ink':'#ffffff'}}
];
export function validTheme(value:unknown):value is StudioTheme {
 if(!value||typeof value!=='object')return false;
 const t=value as StudioTheme;
 return typeof t.id==='string'&&typeof t.name==='string'&&t.name.length>0&&['dark','light'].includes(t.mode)&&
 !!t.colors&&paletteKeys.every(k=>/^#[0-9a-f]{6}$/i.test(t.colors[k]));
}
export function loadThemes():StudioTheme[]{
 try {const list=JSON.parse(localStorage.getItem('aep.customThemes')??'[]');return Array.isArray(list)?list.filter(validTheme):[];}catch{return [];}
}
export function applyTheme(theme:StudioTheme){
 document.documentElement.dataset.theme=theme.mode;
 for(const key of paletteKeys)document.documentElement.style.setProperty('--'+key,theme.colors[key]);
}
