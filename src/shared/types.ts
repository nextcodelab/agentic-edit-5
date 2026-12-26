import type {MotionGraphic,GraphicDesign} from '../core/motion-graphics.mjs';
import type {ClipTransition} from '../core/transitions.mjs';
import type {TransformKeyframe} from '../core/transform-keyframes.mjs';
import type {ReframePoint} from '../core/reframe.mjs';
import type {Sequence} from '../core/sequences.mjs';
import type {PresetManifest} from '../core/preset-plugins.mjs';
import type {MediaLibraryEntry} from '../features/media/LibraryBrowser';
import type {RecentProject} from '../features/projects/ProjectDashboard';
import type {StockItem} from '../features/media/StockBrowser';
import type {SoundItem} from '../features/audio/SoundBrowser';
import type {SpeedSegment} from '../core/speed-ramp.mjs';
import type {VisualLook} from '../core/visual-looks.mjs';
import type {GainKey} from '../core/audio-envelope.mjs';
import type {SourceTranscriptWord,TranscriptCue,TranscriptWord} from '../core/transcript.mjs';
export type {ClipTransition} from '../core/transitions.mjs';
export type {MotionGraphic} from '../core/motion-graphics.mjs';
export interface Asset { kind?:'video'|'audio'|'image'; id: string; path: string; name: string; duration: number; width: number; height: number; hasAudio: boolean;attribution?:{provider:string;author:string;pageUrl:string;license?:string} }
export interface ClipEffects {zoomStart:number;zoomEnd:number;brightness:number;contrast:number;saturation:number;fadeIn:number;fadeOut:number}
export interface Clip { transcript?:SourceTranscriptWord[]; volume?:number; gainKeys?:GainKey[]; gap?:boolean; speed?:number; speedRamp?:SpeedSegment[]; effects?:ClipEffects; looks?:VisualLook[]; transition?:ClipTransition; reframe?:ReframePoint[]; id: string; assetId: string; inFrame: number; frames: number; muted: boolean }
export interface Overlay { id:string; assetId:string; startFrame:number; inFrame:number; frames:number; muted:boolean }
export type AudioRole='none'|'anchor'|'follower'|'inherit';
export interface AudioRouting {audioRole?:AudioRole;duckDepthDb?:number}
export interface AudioLayer extends AudioRouting { id:string; assetId:string; startFrame:number; inFrame:number; frames:number; volume:number;gainKeys?:GainKey[] }
export interface VisualEffects {chroma?:{color:string;similarity:number;blend:number};lut?:string;looks?:VisualLook[]}
export interface HyperFramesCaptionStyle {
 preset: 'rise';
 entranceFrames: number;
 distance: number;
 background: string;
}
export interface CaptionStyle {hyperframes?:HyperFramesCaptionStyle;fontSize:number;color:string;outline:string;x:number;y:number;align:'left'|'center'|'right';fadeIn:number;fadeOut:number}
export interface CaptionChange {id:string;originalText:string;text:string}
export interface Caption { id:string; startFrame:number; frames:number; text:string; speaker?:string; style?:CaptionStyle }
export interface VideoLayer {id:string;assetId:string;track:number;startFrame:number;inFrame:number;frames:number;x:number;y:number;scale:number;opacity:number;visual?:VisualEffects;keyframes?:TransformKeyframe[];audioVolume?:number;audioGainKeys?:GainKey[]}
export interface ProjectMarker {id:string;frame:number;label:string}
export type TrackId = 'main'|'support'|'audio'|'caption'|'graphics'|`video:${number}`;
export interface TrackState extends AudioRouting {hidden?:boolean;muted?:boolean;locked?:boolean}
export interface Project {trackStates?:Partial<Record<TrackId,TrackState>>; format: number; id: string; name: string; fps: number; width: number; height: number; assets: Asset[]; clips: Clip[]; updatedAt: string; overlays?:Overlay[]; audio?:AudioLayer[]; captions?:Caption[]; videoLayers?:VideoLayer[]; markers?:ProjectMarker[]; graphics?:MotionGraphic[]; layout?:'fit'|'stacked';activeSequenceId?:string;sequences?:Sequence[] }
export type Action = AudioRouting & { type: 'removeAsset' | 'removeUnusedAssets' | 'trackState' | 'duplicateClip' | 'fillGap' | 'clipAudio' | 'clipTranscript' | 'transcriptCaptions' | 'captionStyles' | 'captionSpeakers' | 'captionTexts' | 'looks' | 'addGap' | 'speedRamp' | 'reframe' | 'transition' | 'speed' | 'graphic' | 'updateGraphic' | 'removeGraphic' | 'batch' | 'add' | 'trim' | 'split' | 'remove' | 'move' | 'mute' | 'layout' | 'overlay' | 'caption' | 'removeLayer' | 'splitAudio' | 'extractAudio' | 'audio' | 'updateLayer' | 'effects' | 'settings' | 'videoLayer' | 'updateVideoLayer' | 'removeVideoLayer' | 'markers'; transcript?:SourceTranscriptWord[]; transcriptCues?:TranscriptCue[]; trackId?:TrackId; trackState?:TrackState; audioVolume?:number; audioGainKeys?:GainKey[]; captionIds?:string[]; captionStyleId?:string; speaker?:string; captionTexts?:CaptionChange[]; gainKeys?:GainKey[]; speed?:number; looks?:VisualLook[]; speedRamp?:SpeedSegment[]; reframe?:ReframePoint[]; transition?:ClipTransition; keyframes?:TransformKeyframe[]; actions?:Action[]; graphic?:Partial<MotionGraphic>; clipId?: string; assetId?: string; inFrame?: number; frames?: number; offset?: number; index?: number; startFrame?:number; text?:string; layerId?:string; volume?:number; track?:number;x?:number;y?:number;scale?:number;opacity?:number; visual?:VisualEffects; style?:CaptionStyle; effects?:ClipEffects; layout?:'fit'|'stacked'; markers?:ProjectMarker[]; settings?:{name:string;fps:number;width:number;height:number} };
export type TransitionAction = {type:'transition';clipId:string;transition?:ClipTransition};
export type SpeedRampAction = {type:'speedRamp';clipId:string;speedRamp?:SpeedSegment[]};
export interface ToolsConfig { ffmpeg: string; ffprobe: string; llama?:string; model?:string; whisper?:string; whisperModel?:string; diarizer?:string; diarizerModel?:string; generator?:string }
export type WorkspaceFolderKind = 'projects'|'assets'|'exports';
export type WorkspaceFolders = Record<WorkspaceFolderKind,string>;
export interface ProjectVersion {id:string;createdAt:string;label:string}
export interface RecentProjectDetails {poster:string|null;width:number;height:number;fps:number;durationFrames:number;assetCount:number;sequenceCount:number}
export interface ExportRecord {id:string;path:string;name:string;project:string;format:'MP4'|'WAV'|'SRT'|'FCPXML'|'Bundle';createdAt:string;size:number;exists:boolean}
export interface LocalSkill {id:string;name:string;description:string;text:string;builtin:boolean}
export interface CapCutDraftSummary {id:string;name:string;width:number;height:number;fps:number;durationFrames:number;segmentCount:number;warnings:Record<string,number>;sources:{id:string;path:string;name:string;selected:string|null}[]}
export interface CapCutDraftResult {project:Project;imported:number;warnings:Record<string,number>}
export interface DesktopApi {
 planAgent(request:{provider:'codex'|'claude';prompt:string}):Promise<{message:string;commands:{command:string;args:string}[]}>;
 cancelAgent():Promise<boolean>;
 soundConfigured():Promise<boolean>;
 configureSound(key:string):Promise<void>;
 searchSounds(query:string,page:number):Promise<SoundItem[]>;
 fetchSound(id:string):Promise<Asset>;
 openSoundPage(url:string):Promise<void>;
 openGraphicDesign():Promise<GraphicDesign|null>;
 saveGraphicDesign(d:GraphicDesign):Promise<boolean>;
 translateCaptions(p:Project,language:string):Promise<CaptionChange[]>;
 cancelTranslation():Promise<void>;
 onTranslationProgress(fn:(percent:number)=>void):()=>void;
 stockConfigured():Promise<boolean>;
 configureStock(key:string):Promise<void>;
 searchStock(query:string,kind:'image'|'video',page:number):Promise<StockItem[]>;
 downloadStock(kind:'image'|'video',id:string):Promise<Omit<Asset,'id'>>;
 openStockPage(url:string):Promise<void>;
 listProjects():Promise<RecentProject[]>;
 projectDetails(path:string):Promise<RecentProjectDetails>;
 forgetProject(path:string):Promise<RecentProject[]>;
 renameProject(path:string,name:string):Promise<RecentProject[]>;
 deleteProject(path:string,labels:{title:string;message:string;detail:string;deleteLabel:string;cancelLabel:string}):Promise<boolean>;
 exportProjectBundle(path:string,title:string):Promise<string|null>;
 duplicateProject(path:string):Promise<void>;
 listLibrary():Promise<MediaLibraryEntry[]>;
 scanFolder():Promise<{entries:MediaLibraryEntry[];failed:number}|null>;
 cancelFolderScan():Promise<void>;
 onFolderScanProgress(fn:(p:{done:number;total:number})=>void):()=>void;
 addLibrary(asset:Asset):Promise<MediaLibraryEntry[]>;
 updateLibrary(id:string,patch:Partial<Pick<MediaLibraryEntry,'tags'|'favorite'>>):Promise<MediaLibraryEntry[]>;
 removeLibrary(id:string):Promise<MediaLibraryEntry[]>;
 missingMedia(p:Project):Promise<Asset[]>;
 relinkMedia(p:Project,id:string):Promise<Project|null>;
 listSkills():Promise<LocalSkill[]>;
 importSkill():Promise<LocalSkill|null>;
 removeSkill(id:string):Promise<void>;
 listPresets():Promise<PresetManifest[]>;
 installPreset(json:string):Promise<PresetManifest>;
 removePreset(id:string):Promise<void>;
 analyzeReframe(p:Project,id:string):Promise<ReframePoint[]>;
 waveform(id:string,start:number,duration:number,bins:number):Promise<number[]>;
 processAudio(request:{kind:'duck'|'center'|'normalize';assetId:string;voiceAssetId?:string;target?:number}):Promise<Omit<Asset,'id'>>;
 thumbnail(asset:Asset,seconds?:number):Promise<string|null>;
 analyzeLoudness(id:string,startSeconds:number,durationSeconds:number):Promise<{integratedLufs:number|null;truePeakDbfs:number|null;gainDb:number;silent:boolean;target:number}>;
 analyzeSync(a:string,b:string):Promise<{offsetSeconds:number|null;confidence:number;ambiguous:boolean}>;
 exportFcpxml(p:Project):Promise<string|null>;
 chooseLut():Promise<string|null>;
 readLut(path:string):Promise<{size:number;data:Uint8Array;domainMin:number[];domainMax:number[]}>;
 prepareRecording():Promise<boolean>;
 saveRecording(bytes:ArrayBuffer,mime:string):Promise<Omit<Asset,'id'>>;
 generateMedia(kind:'image'|'video'|'speech'|'music'|'sfx',prompt:string):Promise<Omit<Asset,'id'>>;
 cancelGeneration():Promise<void>;
 onGenerationProgress(fn:(percent:number)=>void):()=>void;
 listVersions(id:string):Promise<ProjectVersion[]>;
 snapshot(p:Project,label:string):Promise<ProjectVersion>;
 restoreVersion(id:string,version:string):Promise<Project>;
 exportBundle(p:Project):Promise<string|null>;
 openBundle():Promise<Project|null>;
 transcribe(project:Project,id:string):Promise<{startFrame:number;frames:number;text:string}[]>;
 transcribeWords(project:Project,id:string,diarize?:boolean):Promise<TranscriptWord[]>;
 askAssistant(project:Project,message:string,skillIds?:string[]):Promise<{message:string;action?:Action}>;
 devAvailable():Promise<boolean>;
 devAction(action:'reload'|'inspect'):Promise<void>;
 windowControl(action:'minimize'|'maximize'|'close'):Promise<void>;
 setDirty(value:Project|null):Promise<void>;
 onCommand(fn: (command: {command:string;args:{agent?:string;expected?:{projectId:string;sequence:string|null;updatedAt:string;revision:number};action?:Action;asset?:Omit<Asset,'id'>;frame?:number;clipId?:string;graphicId?:string;captionId?:string;videoLayerId?:string;id?:string;status?:string;message?:string;progress?:number;panel?:string;value?:number;text?:string;speaker?:string;style?:CaptionStyle;startFrame?:number;frames?:number;template?:MotionGraphic['template'];color?:string;accent?:string;opacity?:number;design?:GraphicDesign;assetId?:string;track?:number;x?:number;y?:number;scale?:number;keyframes?:TransformKeyframe[]}})=>unknown):()=>void;
 newProject():Promise<void>;
 prepareFilmstripSample(id:'motion'|'shapes'):Promise<Omit<Asset,'id'>>;
 inspectCapCutDraft():Promise<CapCutDraftSummary|null>;
 locateCapCutSource(id:string,sourceId:string|null):Promise<CapCutDraftSummary>;
 buildCapCutDraft(id:string):Promise<CapCutDraftResult>;
 registerMedia(assets:Asset[]):Promise<void>;
 importMedia(): Promise<Omit<Asset,'id'>[]>;
 importDroppedMedia(files:File[]):Promise<{assets:Omit<Asset,'id'>[];failed:string[]}>;
 openProject(path?:string): Promise<Project | null>;
 saveProject(p: Project, saveAs?: boolean, autosave?: boolean): Promise<boolean>;
 exportCaptions(p:Project):Promise<string|null>;
 exportAudio(p:Project):Promise<string|null>;
 cancelExport():Promise<void>;
 exportVideo(p: Project, options?: VideoExportOptions): Promise<string | null>;
 listExportHistory():Promise<ExportRecord[]>;
 openExportFile(id:string,reveal?:boolean):Promise<void>;
 getWorkspaceFolders():Promise<WorkspaceFolders>;
 chooseWorkspaceFolder(kind:WorkspaceFolderKind):Promise<WorkspaceFolders|null>;
 revealWorkspaceFolder(kind:WorkspaceFolderKind):Promise<void>;
 onExportProgress(fn: (percent: number) => void): () => void;
 getTools(): Promise<ToolsConfig>;
 setTools(config: ToolsConfig): Promise<ToolsConfig>;
 mediaUrl(id: string): string;
}
declare global { interface Window { studio: DesktopApi } }

export interface VideoExportOptions { shortSide?: 480 | 720 | 1080 | 2160; fps?: number; quality?: 'compact' | 'balanced' | 'high' }
