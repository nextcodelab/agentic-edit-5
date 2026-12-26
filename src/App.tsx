import {StudioBrand} from './components/StudioBrand';
import {frameOf} from './core/agent-plan.mjs';
import { Button, Input, Progress, Select } from "./components/ui";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { createProject, addAsset, apply, validate } from "./core/project.mjs";
import {
  createSequence,
  switchSequence,
  removeSequence,
  renameSequence,
} from "./core/sequences.mjs";
import { SequenceTabs } from "./features/timeline/SequenceTabs";
import { PresetPluginsDialog } from "./features/extensions/PresetPluginsDialog";
import type { PresetManifest } from "./core/preset-plugins.mjs";
import { SkillShelf } from "./features/extensions/SkillShelf";
import {
  LibraryBrowser,
  type MediaLibraryEntry,
} from "./features/media/LibraryBrowser";
import { ScriptCuesDialog } from "./features/captions/ScriptCuesDialog";
import { RelinkDialog } from "./features/media/RelinkDialog";
import {
  ProjectDashboard,
  type RecentProject,
  type ProjectTemplate,
} from "./features/projects/ProjectDashboard";
import { createAnimationTemplateProject } from "./features/projects/animation-templates.mjs";
import {
  createFilmstripSample,
  filmstripSamples,
} from "./features/projects/filmstrip-samples.mjs";
import { createProjectFromTemplate } from "./features/projects/project-templates.mjs";
import { StockBrowser } from "./features/media/StockBrowser";
import { SoundBrowser } from "./features/audio/SoundBrowser";
import { MediaThumbnail } from "./features/media/MediaThumbnail";
import { ActionIcon } from "./components/ActionIcon";
import {
  MediaShelfMenu,
  MediaShelfMenuButton,
  MediaShelfCleanupButton,
} from "./features/media/MediaShelfMenu";
import { projectMediaUsage } from "./core/project-media.mjs";
import type { LocalSkill } from "./shared/types";
import { History } from "./core/history";
import type {
  Project,
  Overlay,
  Asset,
  Action,
  ToolsConfig,
  WorkspaceFolders,
} from "./shared/types";
import { useTranslation, locales, type Locale } from "./i18n";
import { builtins, loadThemes, applyTheme, type StudioTheme } from "./theme";
import { ThemeEditor } from "./features/settings/ThemeEditor";
import { WorkspaceFoldersDialog } from "./features/settings/WorkspaceFoldersDialog";
import { AssistantPanel } from "./features/assistant/AssistantPanel";
import { TimelineClip } from "./features/timeline/TimelineClip";
import { LayerEditor } from "./features/video/LayerEditor";
import { AudioLayerPreview } from "./features/audio/AudioLayerPreview";
import { EffectsEditor } from "./features/video/EffectsEditor";
import { PanelSplitter } from "./components/PanelSplitter";
import { TimelineZoom } from "./features/timeline/TimelineZoom";
import { ProjectSettings } from "./features/projects/ProjectSettings";
import { Presence } from "./components/Presence";
import { VideoExportDialog } from "./features/export/VideoExportDialog";
import { FlyoutMenu } from "./components/FlyoutMenu";
import { TimelineDivider } from "./features/timeline/TimelineDivider";
import { TimelineRuler } from "./features/timeline/TimelineRuler";
import { VideoLayerEditor } from "./features/video/VideoLayerEditor";
import { VideoLayerPreview } from "./features/video/VideoLayerPreview";
import { CaptionInspector } from "./features/captions/CaptionInspector";
import { CaptionCreateDialog } from "./features/captions/CaptionCreateDialog";
import type { CaptionStyle } from "./shared/types";
import { CaptionPreview } from "./features/captions/CaptionPreview";
import { AudioToolsDialog } from "./features/audio/AudioToolsDialog";
import { AudioProcessDialog } from "./features/audio/AudioProcessDialog";
import { ProjectHistoryDialog } from "./features/projects/ProjectHistoryDialog";
import { ExportHistoryDialog } from "./features/projects/ExportHistoryDialog";
import { TranscriptEditor } from "./features/captions/TranscriptEditor";
import { MotionGraphicPreview } from "./features/graphics/MotionGraphicPreview";
import { MotionGraphicsEditor } from "./features/graphics/MotionGraphicsEditor";
import {
  graphicElementColor,
  graphicElementText,
} from "./core/motion-graphics.mjs";
import { SrtImportDialog } from "./features/captions/SrtImportDialog";
import { CaptionTranslationDialog } from "./features/captions/CaptionTranslationDialog";
import { CaptionSpeakersDialog } from "./features/captions/CaptionSpeakersDialog";
import { CaptionStylesDialog } from "./features/captions/CaptionStylesDialog";
import { ClipAudioEditor } from "./features/audio/ClipAudioEditor";
import { sampleGain } from "./core/audio-envelope.mjs";
import { VoiceRecorder } from "./features/audio/VoiceRecorder";
import { MediaGenerator } from "./features/media/MediaGenerator";
import { TimelineRange } from "./features/timeline/TimelineRange";
import { TimelinePlayhead } from "./features/timeline/TimelinePlayhead";
import { TransitionEditor } from "./features/video/TransitionEditor";
import { TransitionPreview } from "./features/video/TransitionPreview";
import { transitionAt } from "./core/transitions.mjs";
import { snapFrame } from "./core/snapping.mjs";
import { mediaFrameLimit } from "./core/media-bounds.mjs";
import { reframePosition } from "./core/reframe.mjs";
import {
  clipSourcePosition,
  clipTimelinePosition,
  clipRateAt,
} from "./core/clip-time.mjs";
import { SpeedRampEditor } from "./features/video/SpeedRampEditor";
import { LookCanvas } from "./features/video/LookCanvas";
import { VisualLooksEditor } from "./features/video/VisualLooksEditor";
import { TimelineLayerClip } from "./features/timeline/TimelineLayerClip";
import {
  TimelineContextMenu,
  type TimelineMenuItem,
} from "./features/timeline/TimelineContextMenu";
import { TrackHead } from "./features/timeline/TrackHead";
import type { TrackId } from "./shared/types";
import { trackHidden, trackMuted } from "./core/track-state.mjs";
import { rippleDelete } from "./core/ripple.mjs";
import "./studio.css";

function time(frame: number, fps: number) {
  const seconds = Math.floor(frame / fps),
    f = Math.floor(frame % fps);
  return [
    Math.floor(seconds / 3600),
    Math.floor(seconds / 60) % 60,
    seconds % 60,
    f,
  ]
    .map((x) => String(x).padStart(2, "0"))
    .join(":");
}
function SupportingPreview({
  layer,
  asset,
  frame,
  playing,
  fps,
  onSelect,
}: {
  layer: Overlay;
  asset: Asset;
  frame: number;
  playing: boolean;
  fps: number;
  onSelect: () => void;
}) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const target = (layer.inFrame + frame - layer.startFrame) / fps;
    if (Math.abs(el.currentTime - target) > (playing ? 0.18 : 0.025))
      el.currentTime = target;
    if (playing && el.paused) void el.play().catch(() => {});
    if (!playing && !el.paused) el.pause();
  }, [layer, frame, playing, fps]);
  if (asset.kind === "image")
    return (
      <img
        className="supporting-video clickable-preview-layer"
        src={window.studio.mediaUrl(asset.id)}
        alt="Supporting footage"
        onClick={onSelect}
        role="button"
        aria-label="Select supporting footage"
      />
    );
  return (
    <video
      className="supporting-video clickable-preview-layer"
      ref={ref}
      src={window.studio.mediaUrl(asset.id)}
      muted
      playsInline
      onClick={onSelect}
      aria-label="Select supporting footage"
    />
  );
}
export default function App() {
  const [locale, setLocale] = useState<Locale>(() => {
    const v = localStorage.getItem("aep.locale");
    return v === "es" || v === "tl" ? v : "en";
  });
  const t = useTranslation(locale);
  useEffect(() => {
    localStorage.setItem("aep.locale", locale);
    document.documentElement.lang = locale;
  }, [locale]);
  const [customThemes, setCustomThemes] = useState<StudioTheme[]>(loadThemes);
  const [themeId, setThemeId] = useState(
    () => localStorage.getItem("aep.themeId") ?? "studio-dark",
  );
  const theme =
    [...builtins, ...customThemes].find((x) => x.id === themeId) ?? builtins[0];
  useEffect(() => {
    applyTheme(theme);
    localStorage.setItem("aep.themeId", theme.id);
    localStorage.setItem("aep.customThemes", JSON.stringify(customThemes));
  }, [theme, customThemes]);
  const [themeOpen, setThemeOpen] = useState(false);
  const [workspaceFoldersOpen, setWorkspaceFoldersOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [audioToolsOpen, setAudioToolsOpen] = useState(false);
  const [audioProcessOpen, setAudioProcessOpen] = useState(false);
  const [presets, setPresets] = useState<PresetManifest[]>([]);
  const [skills, setSkills] = useState<LocalSkill[]>([]);
  const [skillIds, setSkillIds] = useState<string[]>(() => {
    try {
      const v = JSON.parse(localStorage.getItem("aep.skills") ?? "[]");
      return Array.isArray(v)
        ? v.filter((x) => typeof x === "string").slice(0, 5)
        : [];
    } catch {
      return [];
    }
  });
  useEffect(() => {
    localStorage.setItem("aep.skills", JSON.stringify(skillIds));
  }, [skillIds]);
  const [libraryOpen, setLibraryOpen] = useState(false),
    [library, setLibrary] = useState<MediaLibraryEntry[]>([]);
  const [mediaQuery, setMediaQuery] = useState("");
  const [mediaKind, setMediaKind] = useState<
    "all" | "video" | "image" | "audio"
  >("all");
  const [folderBusy, setFolderBusy] = useState(false),
    [folderProgress, setFolderProgress] = useState({ done: 0, total: 0 });
  useEffect(() => window.studio.onFolderScanProgress(setFolderProgress), []);
  const [scriptOpen, setScriptOpen] = useState(false),
    [relinkOpen, setRelinkOpen] = useState(false),
    [missing, setMissing] = useState<Asset[]>([]);
  const [page, setPage] = useState<
    "start" | "editor" | "plugins" | "skills" | "tools"
  >("start");
  const [recentProjects, setRecentProjects] = useState<RecentProject[]>([]);
  const [workspacePaths, setWorkspacePaths] = useState<WorkspaceFolders | null>(
    null,
  );
  useEffect(() => {
    if (page === "start")
      void window.studio
        .listProjects()
        .then(setRecentProjects)
        .catch(() => {});
  }, [page]);
  useEffect(() => {
    if (page !== "start") return;
    let live = true;
    void window.studio
      .getWorkspaceFolders()
      .then((folders) => {
        if (live) setWorkspacePaths(folders);
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [page]);
  const [stockOpen, setStockOpen] = useState(false),
    [stockConfigured, setStockConfigured] = useState(false);
  const [soundOpen, setSoundOpen] = useState(false);
  const [timelineDisplay, setTimelineDisplay] = useState(() => {
    const defaults = {
      labels: true,
      thumbnails: true,
      waveforms: true,
      tracks: true,
    };
    try {
      return {
        ...defaults,
        ...JSON.parse(localStorage.getItem("aep.timelineDisplay") ?? "{}"),
      };
    } catch {
      return defaults;
    }
  });
  useEffect(() => {
    localStorage.setItem(
      "aep.timelineDisplay",
      JSON.stringify(timelineDisplay),
    );
  }, [timelineDisplay]);
  const [timelineMenu, setTimelineMenu] = useState<{
    x: number;
    y: number;
    id: string | null;
    frame: number;
    display?: boolean;
  } | null>(null);
  const copiedLooks = useRef<Pick<
    NonNullable<Project["clips"][number]>,
    "looks" | "effects"
  > | null>(null);
  const [snapping, setSnapping] = useState(
    () => localStorage.getItem("aep.snapping") !== "false",
  );
  useEffect(() => {
    localStorage.setItem("aep.snapping", String(snapping));
  }, [snapping]);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [exportHistoryOpen, setExportHistoryOpen] = useState(false);
  const [transcriptClip, setTranscriptClip] = useState<string | null>(null);
  const [editingGraphic, setEditingGraphic] = useState<
    string | null | undefined
  >(undefined);
  const [graphicInitialText, setGraphicInitialText] = useState("");
  const [captionCreateOpen, setCaptionCreateOpen] = useState(false);
  const [srtOpen, setSrtOpen] = useState(false);
  const [translationOpen, setTranslationOpen] = useState(false);
  const [stylesOpen, setStylesOpen] = useState(false);
  const [speakersOpen, setSpeakersOpen] = useState(false);
  const [recorderOpen, setRecorderOpen] = useState(false);
  const [generatorOpen, setGeneratorOpen] = useState(false);
  const [generationBusy, setGenerationBusy] = useState(false),
    [generationProgress, setGenerationProgress] = useState(0);
  const generationProject = useRef<string | null>(null);
  useEffect(
    () => window.studio.onGenerationProgress(setGenerationProgress),
    [],
  );
  const [editingVideo, setEditingVideo] = useState<string | null | undefined>(
    undefined,
  );
  const [focusedCaption, setFocusedCaption] = useState<string | null>(null);
  const [focusedVideo, setFocusedVideo] = useState<string | null>(null);
  const [assistantOpen, setAssistantOpen] = useState(true);
  const [resizing, setResizing] = useState(false);
  const workspaceRef = useRef<HTMLElement>(null);
  const [workspaceWidth, setWorkspaceWidth] = useState(() => window.innerWidth);
  const [panelWidths, setPanelWidths] = useState(() => {
    const defaults = { library: 320, inspector: 210, assistant: 260 };
    try {
      const saved = JSON.parse(localStorage.getItem("aep.panelWidths") ?? "{}");
      for (const key of Object.keys(defaults) as (keyof typeof defaults)[])
        if (Number.isFinite(saved[key])) defaults[key] = saved[key];
    } catch {}
    return defaults;
  });
  useEffect(() => {
    const el = workspaceRef.current;
    if (!el) return;
    const observer = new ResizeObserver((entries) =>
      setWorkspaceWidth(entries[0].contentRect.width),
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    localStorage.setItem("aep.panelWidths", JSON.stringify(panelWidths));
  }, [panelWidths]);
  const clamp = (n: number, min: number, max: number) =>
    Math.max(min, Math.min(max, n));
  const splitSpace = assistantOpen ? 18 : 12,
    previewMin = 220;
  const libraryWidth = clamp(
    panelWidths.library,
    140,
    Math.min(
      480,
      workspaceWidth -
        splitSpace -
        previewMin -
        150 -
        (assistantOpen ? 180 : 0),
    ),
  );
  const inspectorWidth = clamp(
    panelWidths.inspector,
    150,
    Math.min(
      440,
      workspaceWidth -
        splitSpace -
        previewMin -
        libraryWidth -
        (assistantOpen ? 180 : 0),
    ),
  );
  const assistantWidth = assistantOpen
    ? clamp(
        panelWidths.assistant,
        180,
        Math.min(
          560,
          workspaceWidth -
            splitSpace -
            previewMin -
            libraryWidth -
            inspectorWidth,
        ),
      )
    : 0;
  const [timelineZoom, setTimelineZoom] = useState(1);
  const trackScroll = useRef<HTMLDivElement>(null);
  const zoomAnchor = useRef<{ frame: number; viewportX: number } | null>(null);
  const [timelineHeight, setTimelineHeight] = useState(() => {
    const n = Number(localStorage.getItem("aep.timelineHeight"));
    return Number.isFinite(n) && n >= 150 ? n : 260;
  });
  const [windowHeight, setWindowHeight] = useState(window.innerHeight);
  useEffect(() => {
    const resize = () => setWindowHeight(window.innerHeight);
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }, []);
  useEffect(() => {
    localStorage.setItem("aep.timelineHeight", String(timelineHeight));
  }, [timelineHeight]);
  const maxTimelineHeight = Math.max(150, Math.floor(windowHeight - 340));
  const actualTimelineHeight = Math.min(timelineHeight, maxTimelineHeight);
  const [outputOpen, setOutputOpen] = useState(false);
  const [agentTask, setAgentTask] = useState<{
    status: "idle" | "running" | "completed" | "error";
    message: string;
    progress: number | null;
  } | null>(null);
  const [editingLayer, setEditingLayer] = useState<string | null>(null);
  const [transcribing, setTranscribing] = useState(false);
  const [reframing, setReframing] = useState(false);
  const [devAvailable, setDevAvailable] = useState(false);
  useEffect(() => {
    void window.studio
      .devAvailable()
      .then(setDevAvailable)
      .catch(() => {});
  }, []);
  const [logs, setLogs] = useState<{ time: string; message: string }[]>([]);
  const log = useCallback(
    (message: string) =>
      setLogs((old) => [
        ...old.slice(-199),
        { time: new Date().toLocaleTimeString(), message },
      ]),
    [],
  );
  const [project, setProject] = useState<Project>(() => createProject());
  const [mediaMenu, setMediaMenu] = useState<{
    id: string;
    x: number;
    y: number;
  } | null>(null);
  const mediaUsage = useMemo(() => projectMediaUsage(project), [project]);
  const menuAsset = project.assets.find((a) => a.id === mediaMenu?.id);
  const visibleAssets = project.assets.filter(
    (a) =>
      (mediaKind === "all" || (a.kind ?? "video") === mediaKind) &&
      a.name
        .toLocaleLowerCase()
        .includes(mediaQuery.trim().toLocaleLowerCase()),
  );
  const current = useRef(project);
  current.current = project;
  const history = useRef(new History());
  const [revision, setRevision] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [selectedClips, setSelectedClips] = useState<string[]>([]);
  const [source, setSource] = useState<string | null>(null);
  useEffect(() => {
    if (source && !project.assets.some((a) => a.id === source)) {
      setSource(null);
      setPlaying(false);
    }
  }, [source, project.assets]);
  const [frame, setFrame] = useState(0);
  const [playing, setPlaying] = useState(false);
  const resumeAfterScrub = useRef(false);
  const [notice, setNotice] = useState("");
  const [progress, setProgress] = useState<number | null>(null);
  const [videoExportOpen, setVideoExportOpen] = useState(false);
  const [tools, setTools] = useState<ToolsConfig | null>(null);
  const [assistantTools, setAssistantTools] = useState<ToolsConfig | null>(
    null,
  );
  useEffect(() => {
    void window.studio
      .getTools()
      .then(setAssistantTools)
      .catch(() => {});
  }, []);
  const [dirty, setDirty] = useState(false);
  const video = useRef<HTMLVideoElement>(null);
  const image = useRef<HTMLImageElement>(null);
  const [lookReady, setLookReady] = useState(false);
  const seekFrame = useRef(0);
  const uiContext = useRef({ frame: 0, selected: null as string | null });
  uiContext.current = { frame, selected };
  const starts = useMemo(() => {
    let n = 0;
    return project.clips.map((c) => {
      const start = n;
      n += c.frames;
      return start;
    });
  }, [project.clips]);
  const total = project.clips.reduce((n, c) => n + c.frames, 0);
  useEffect(() => {
    if (frame >= total && frame !== 0) {
      const f = Math.max(0, total - 1);
      seekFrame.current = f;
      setFrame(f);
      setPlaying(false);
    }
  }, [frame, total]);
  const index = project.clips.findIndex(
    (c, i) => frame >= starts[i] && frame < starts[i] + c.frames,
  );
  const active = project.clips[index];
  const asset = source
    ? project.assets.find((a) => a.id === source)
    : project.assets.find((a) => a.id === active?.assetId);
  const support = project.overlays?.find(
    (o) => frame >= o.startFrame && frame < o.startFrame + o.frames,
  );
  const supportAsset = project.assets.find((a) => a.id === support?.assetId);
  const caption = project.captions?.find(
    (c) => frame >= c.startFrame && frame < c.startFrame + c.frames,
  );
  const focusedText = project.captions?.find((c) => c.id === focusedCaption);
  const [captionDraft, setCaptionDraft] = useState<{
    id: string;
    style: CaptionStyle;
    text?: string;
    speaker?: string;
  } | null>(null);
  useEffect(() => setCaptionDraft(null), [focusedText]);
  const focusedVideoLayer = project.videoLayers?.find(
    (l) => l.id === focusedVideo,
  );
  const focusedOther =
    !!editingLayer &&
    [...(project.audio ?? []), ...(project.overlays ?? [])].some(
      (l) => l.id === editingLayer,
    );
  const mainHidden = !source && trackHidden(project, "main"),
    mainMuted = !source && trackMuted(project, "main");
  const transition =
    !source && !mainHidden
      ? transitionAt(active?.transition, frame - (starts[index] ?? 0))
      : null;
  const previous = transition ? project.clips[index - 1] : undefined;
  const previousAsset = project.assets.find((a) => a.id === previous?.assetId);
  const fx = !source ? active?.effects : undefined;
  const looks = !source ? (active?.looks ?? []) : [];
  const hasLooks = looks.some((l) => l.amount > 0);
  const localFrame = Math.max(0, frame - (starts[index] ?? 0));
  const crop =
    !source && active?.reframe && asset?.width && asset.height
      ? reframePosition(
          asset.width,
          asset.height,
          project.width,
          project.layout === "stacked" ? project.height / 2 : project.height,
          active.reframe,
          localFrame,
        )
      : null;
  const cropStyle: React.CSSProperties = crop
    ? {
        objectFit: "cover",
        objectPosition: crop.x * 100 + "% " + crop.y * 100 + "%",
      }
    : {};
  const zoom =
    fx && active
      ? fx.zoomStart +
        ((fx.zoomEnd - fx.zoomStart) * localFrame) /
          Math.max(1, active.frames - 1)
      : 1;
  const opacity =
    fx && active
      ? Math.max(
          0,
          Math.min(
            1,
            fx.fadeIn ? localFrame / fx.fadeIn : 1,
            fx.fadeOut ? (active.frames - localFrame - 1) / fx.fadeOut : 1,
          ),
        )
      : 1;
  const clip = project.clips.find((c) => c.id === selected);
  const commit = useCallback((next: Project) => {
    if (next === current.current) return;
    history.current.push(current.current);
    current.current = next;
    setProject(next);
    setDirty(true);
    setRevision((n) => n + 1);
  }, []);
  const changeSequence = (next: Project) => {
    try {
      validate(next);
      commit(next);
      setPlaying(false);
      setSource(null);
      setFrame(0);
      seekFrame.current = 0;
      setSelected(null);
      setSelectedClips([]);
      setFocusedCaption(null);
      setFocusedVideo(null);
      setEditingLayer(null);
    } catch (e) {
      setNotice(String(e));
    }
  };
  const edit = useCallback(
    (action: Action) => {
      try {
        const next = apply(current.current, action);
        commit(next);
        log("edit · " + action.type);
        if (action.type === "extractAudio" || action.type === "splitAudio") {
          setAgentTask({
            status: "completed",
            message:
              action.type === "extractAudio"
                ? t("Extract Audio")
                : t("Split at playhead"),
            progress: 100,
          });
        }
        return next;
      } catch (e) {
        log("edit · " + action.type + " · " + String(e));
        throw e;
      }
    },
    [commit, log, t],
  );
  const trackHead = (id: TrackId, label: string) =>
    timelineDisplay.tracks !== false && (
      <TrackHead
        id={id}
        label={label}
        state={project.trackStates?.[id]}
        t={t}
        onChange={(trackState) => {
          try {
            edit({ type: "trackState", trackId: id, trackState });
          } catch (e) {
            setNotice(String(e));
          }
        }}
      />
    );
  const selectGraphic = (id: string, startFrame: number) => {
    setPlaying(false);
    setSource(null);
    setEditingGraphic(id);
    setGraphicInitialText("");
    setFocusedCaption(null);
    setFocusedVideo(null);
    setEditingLayer(null);
    setSelected(null);
    setSelectedClips([]);
    seek(startFrame);
  };
  const guard = async (fn: () => Promise<void> | void) => {
    try {
      setNotice("");
      await fn();
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      if (msg.includes("Export cancelled")) {
        log("export cancelled");
        return;
      }
      setNotice(msg);
      log("error · " + msg);
    }
  };
  const seek = useCallback(
    (n: number) => {
      const p = current.current;
      const length = p.clips.reduce((a, c) => a + c.frames, 0);
      const f = Math.max(0, Math.min(Math.floor(n), Math.max(0, length - 1)));
      setSource(null);
      setPlaying(false);
      seekFrame.current = f;
      setFrame(f);
      const startsNow = p.clips.reduce((a, c) => {
        a.push((a.length ? a[a.length - 1] : 0) + c.frames);
        return a;
      }, [] as number[]);
      const i = p.clips.findIndex(
        (c, j) => f >= (j ? startsNow[j - 1] : 0) && f < startsNow[j],
      );
      if (
        i >= 0 &&
        video.current &&
        source === null &&
        p.clips[i]?.id === active?.id
      )
        video.current.currentTime =
          clipSourcePosition(p.clips[i], f - (i ? startsNow[i - 1] : 0)) /
          p.fps;
    },
    [source, active?.id],
  );
  const toggle = () => {
    if (!total) return;
    if (source) {
      seek(frame);
      setPlaying(true);
    } else {
      if (!playing && frame >= total - 1) {
        seek(0);
      }
      setPlaying((v) => !v);
    }
  };
  const beginScrub = () => {
    resumeAfterScrub.current = playing && !source;
    setPlaying(false);
  };
  const endScrub = () => {
    if (resumeAfterScrub.current) {
      resumeAfterScrub.current = false;
      setPlaying(true);
    }
  };
  const seekCommand = useRef(seek);
  seekCommand.current = seek;
  useEffect(() => {
    if (source || !video.current) return;
    const el = video.current;
    if (playing) {
      void el.play().catch((e) => {
        setPlaying(false);
        setNotice(String(e));
      });
    } else el.pause();
  }, [playing, source, active?.id]);
  // The timeline clock owns the playhead, including stills, gaps and clip boundaries.
  useEffect(() => {
    if (!playing || source || !total) return;
    const initial = seekFrame.current,
      started = performance.now();
    let last = initial;
    const tick = () => {
      const next = Math.min(
        total - 1,
        initial +
          Math.floor(((performance.now() - started) * project.fps) / 1000),
      );
      if (next !== last) {
        last = next;
        seekFrame.current = next;
        setFrame(next);
      }
      if (next >= total - 1) {
        seekFrame.current = next;
        setFrame(next);
        setPlaying(false);
      }
    };
    const timer = window.setInterval(tick, Math.min(16, 1000 / project.fps));
    return () => window.clearInterval(timer);
  }, [playing, source, project.fps, total]);
  useEffect(() => {
    const el = video.current;
    if (!el || source || !active) return;
    const target = clipSourcePosition(active, localFrame) / project.fps;
    const rate = clipRateAt(active, localFrame);
    if (el.playbackRate !== rate) el.playbackRate = rate;
    if (
      el.readyState >= 1 &&
      Math.abs(el.currentTime - target) > (playing ? 0.18 : 0.012)
    )
      el.currentTime = target;
  }, [frame, active, source, playing, localFrame, project.fps]);
  const onLoaded = () => {
    if (source || !video.current || !active) return;
    const local = Math.max(0, seekFrame.current - (starts[index] ?? 0));
    video.current.currentTime = clipSourcePosition(active, local) / project.fps;
    video.current.playbackRate = clipRateAt(active, local);
    video.current.muted = active.muted || mainMuted;
    if (playing) void video.current.play().catch(() => setPlaying(false));
  };
  useEffect(() => {
    if (video.current) {
      video.current.muted = !source && ((active?.muted ?? false) || mainMuted);
      video.current.playbackRate =
        source || !active
          ? 1
          : clipRateAt(
              active,
              Math.max(0, seekFrame.current - (starts[index] ?? 0)),
            );
    }
  }, [active?.muted, active?.speed, active?.speedRamp, source, mainMuted]);
  useEffect(() => {
    if (!video.current) return;
    video.current.volume =
      source || !active
        ? 1
        : Math.max(
            0,
            Math.min(
              1,
              (active.volume ?? 1) * sampleGain(active.gainKeys, localFrame),
            ),
          );
  }, [source, active, localFrame]);
  useEffect(
    () =>
      window.studio.onCommand(async ({ command, args }) => {
        const p = current.current;
        if(command!=="status")log("local · " + command);
        if (['edit','text','caption','sticker','seek'].includes(command)) {
          const at=frameOf(p,args.action,args.startFrame??args.frame??uiContext.current.frame);
          const message=(args.agent==='codex'?'Codex':args.agent==='claude'?'Claude Code':'CLI')+' · '+(args.action?.type??command)+' · '+t('Frame')+' '+at;
          setAgentTask({status:'running',message,progress:null});
          log(message);
          try {
            if (args.expected && (args.expected.projectId!==p.id || args.expected.sequence!==(p.activeSequenceId??null) ||
              args.expected.updatedAt!==p.updatedAt || args.expected.revision!==revision)) throw Error(t('Timeline changed. Request a fresh edit.'));
            if (command==='edit' && !args.action) throw Error('Action required');
            const result=await execute();
            if(command!=='seek')seekCommand.current(at);
            setAgentTask({status:'completed',message,progress:100});
            return result;
          } catch(error) {
            setAgentTask({status:'error',message:message+' · '+String(error),progress:null});
            log(message+' · '+String(error));
            throw error;
          }
        }
        return execute();
        async function execute(){
        if (command === "import" && args.asset) {
          const next = addAsset(p, args.asset);
          await window.studio.registerMedia(next.assets);
          commit(next);
          setPage("editor");
          return { assets: next.assets.length };
        }
        if (command === "status")
          return {
            brand: "Agentic Editor Pro",
            revision,
            project: p,
            selected: uiContext.current.selected,
            frame: uiContext.current.frame,
            activeSequenceId: p.activeSequenceId ?? null,
            playing,
            task: agentTask,
            layout: { ...panelWidths, timeline: timelineHeight, assistantOpen },
          };
        if (command === "task") {
          const status = args.status;
          const message =
            typeof args.message === "string" ? args.message.slice(0, 240) : "";
          const progress = args.progress === undefined ? null : args.progress;
          if (
            !["idle", "running", "completed", "error"].includes(status ?? "") ||
            (progress !== null &&
              (!Number.isFinite(progress) || progress < 0 || progress > 100))
          )
            throw Error(
              "Task status must be idle, running, completed or error, with progress from 0 to 100",
            );
          const task = {
            status: status as "idle" | "running" | "completed" | "error",
            message,
            progress: progress === null ? null : Math.round(progress as number),
          };
          setAgentTask(task);
          if (message)
            log(
              `agent · ${task.status}${task.progress === null ? "" : ` · ${task.progress}%`} · ${message}`,
            );
          return task;
        }
        if (command === "play" || command === "pause") {
          if (command === "play") {
            if (!total) throw Error("Add a timeline clip before playback");
            if (source) setSource(null);
            if (uiContext.current.frame >= total - 1) {
              seekFrame.current = 0;
              setFrame(0);
            }
            setPlaying(true);
          } else setPlaying(false);
          return {
            playing: command === "play",
            frame: uiContext.current.frame,
          };
        }
        if (command === "splitter") {
          const panel = args.panel,
            value = args.value;
          if (typeof value !== "number" || !Number.isFinite(value))
            throw Error("Splitter value must be a number");
          if (panel === "timeline") {
            const next = clamp(value, 150, maxTimelineHeight);
            setTimelineHeight(next);
            log(`layout · timeline height ${Math.round(next)} px`);
            return { panel, value: next };
          }
          if (
            panel === "library" ||
            panel === "inspector" ||
            panel === "assistant"
          ) {
            const limits =
              panel === "library"
                ? {
                    min: 140,
                    max: Math.min(
                      480,
                      workspaceWidth -
                        splitSpace -
                        previewMin -
                        150 -
                        (assistantOpen ? 180 : 0),
                    ),
                  }
                : panel === "inspector"
                  ? {
                      min: 150,
                      max: Math.min(
                        440,
                        workspaceWidth -
                          splitSpace -
                          previewMin -
                          libraryWidth -
                          (assistantOpen ? 180 : 0),
                      ),
                    }
                  : {
                      min: 180,
                      max: Math.min(
                        560,
                        workspaceWidth -
                          splitSpace -
                          previewMin -
                          libraryWidth -
                          inspectorWidth,
                      ),
                    };
            const next = clamp(
              value,
              limits.min,
              Math.max(limits.min, limits.max),
            );
            if (panel === "assistant") setAssistantOpen(true);
            setPanelWidths((old) => ({ ...old, [panel]: next }));
            log(`layout · ${panel} width ${Math.round(next)} px`);
            return { panel, value: next };
          }
          throw Error(
            "Splitter panel must be library, inspector, assistant or timeline",
          );
        }
        if (command === "caption") {
          if (typeof args.text !== "string" || !args.text.trim())
            throw Error("Caption text is required");
          const startFrame = args.startFrame ?? uiContext.current.frame,
            frames = args.frames ?? Math.min(90, total - startFrame);
          const next = edit({
            type: "caption",
            text: args.text,
            startFrame,
            frames,
            ...(args.style ? { style: args.style } : {}),
            ...(args.speaker ? { speaker: args.speaker } : {}),
          });
          const created = next.captions?.at(-1);
          if (created) {
            setFocusedCaption(created.id);
            setFocusedVideo(null);
            setEditingGraphic(undefined);
            setEditingLayer(null);
          }
          return { projectId: next.id, captions: next.captions?.length ?? 0 };
        }
        if (command === "text") {
          if (typeof args.text !== "string" || !args.text.trim())
            throw Error("Text graphic content is required");
          const startFrame = args.startFrame ?? uiContext.current.frame,
            frames = args.frames ?? Math.min(180, total - startFrame);
          const next = edit({
            type: "graphic",
            graphic: {
              template: args.design ? "custom" : (args.template ?? "title"),
              text: args.text,
              color: args.color ?? "#142238",
              accent: args.accent ?? "#54d9bc",
              opacity: args.opacity ?? 1,
              startFrame,
              frames,
              ...(args.design ? { design: args.design } : {}),
            },
          });
          const created = next.graphics?.at(-1);
          if (created) {
            setEditingGraphic(created.id);
            setGraphicInitialText("");
            setFocusedCaption(null);
            setFocusedVideo(null);
            setEditingLayer(null);
          }
          return { projectId: next.id, graphics: next.graphics?.length ?? 0 };
        }
        if (command === "sticker") {
          const stickerAsset = p.assets.find((a) => a.id === args.assetId);
          if (!stickerAsset || stickerAsset.kind !== "image")
            throw Error("Sticker requires an imported image asset");
          const startFrame = args.startFrame ?? uiContext.current.frame,
            frames = args.frames ?? Math.min(180, total - startFrame);
          const next = edit({
            type: "videoLayer",
            assetId: stickerAsset.id,
            track: args.track ?? 1,
            startFrame,
            inFrame: 0,
            frames,
            x: args.x ?? 0.5,
            y: args.y ?? 0.5,
            scale: args.scale ?? 0.25,
            opacity: args.opacity ?? 1,
            ...(args.keyframes ? { keyframes: args.keyframes } : {}),
          });
          const created = next.videoLayers?.at(-1);
          if (created) {
            setFocusedVideo(created.id);
            setFocusedCaption(null);
            setEditingGraphic(undefined);
            setEditingLayer(null);
          }
          return {
            projectId: next.id,
            stickers:
              next.videoLayers?.filter(
                (layer) => layer.assetId === stickerAsset.id,
              ).length ?? 0,
          };
        }
        if (command === "seek") {
          if (
            !Number.isInteger(args.frame) ||
            args.frame! < 0 ||
            args.frame! >= p.clips.reduce((n, c) => n + c.frames, 0)
          )
            throw Error("Invalid frame");
          seekCommand.current(args.frame!);
          return { frame: args.frame };
        }
        if (command === "select") {
          if (args.graphicId) {
            const graphic = p.graphics?.find((g) => g.id === args.graphicId);
            if (!graphic) throw Error("Graphic not found");
            setEditingGraphic(graphic.id);
            setGraphicInitialText("");
            setFocusedCaption(null);
            setFocusedVideo(null);
            setEditingLayer(null);
            seekCommand.current(graphic.startFrame);
            return { graphicId: graphic.id, frame: graphic.startFrame };
          }
          if (args.captionId) {
            const caption = p.captions?.find((c) => c.id === args.captionId);
            if (!caption) throw Error("Caption not found");
            setFocusedCaption(caption.id);
            setEditingGraphic(undefined);
            setFocusedVideo(null);
            setEditingLayer(null);
            seekCommand.current(caption.startFrame);
            return { captionId: caption.id, frame: caption.startFrame };
          }
          if (args.videoLayerId) {
            const layer = p.videoLayers?.find(
              (v) => v.id === args.videoLayerId,
            );
            if (!layer) throw Error("Video layer not found");
            setFocusedVideo(layer.id);
            setFocusedCaption(null);
            setEditingGraphic(undefined);
            setEditingLayer(null);
            seekCommand.current(layer.startFrame);
            return { videoLayerId: layer.id, frame: layer.startFrame };
          }
          let cursor = 0;
          const c = p.clips.find((c) => {
            if (c.id === args.clipId) return true;
            cursor += c.frames;
            return false;
          });
          if (!c) throw Error("Clip not found");
          setSelected(c.id);
          setSelectedClips([c.id]);
          setFocusedCaption(null);
          setFocusedVideo(null);
          setEditingLayer(null);
          seekCommand.current(cursor);
          return { clipId: c.id, frame: cursor };
        }
        if (command === "sequence") {
          if (typeof args.id !== "string") throw Error("Sequence ID required");
          const next = validate(switchSequence(p, args.id));
          commit(next);
          setPlaying(false);
          setSource(null);
          setFrame(0);
          seekFrame.current = 0;
          setSelected(null);
          setSelectedClips([]);
          setFocusedCaption(null);
          setFocusedVideo(null);
          setEditingLayer(null);
          return { activeSequenceId: args.id };
        }
        if (command === "edit" && args.action) {
          const next = edit(args.action);
          setSource(null);
          setPlaying(false);
          setPage("editor");
          return { projectId: next.id, clips: next.clips.length };
        }
        throw Error("Use status or edit with an action");
        }
      }),
    [
      edit,
      commit,
      log,
      t,
      revision,
      playing,
      agentTask,
      panelWidths,
      timelineHeight,
      assistantOpen,
      maxTimelineHeight,
      workspaceWidth,
      splitSpace,
      previewMin,
      libraryWidth,
      inspectorWidth,
      total,
    ],
  );
  useEffect(() => window.studio.onExportProgress(setProgress), []);
  const undo = () => {
    log("history · undo");
    const p = history.current.undo(current.current);
    if (p) {
      current.current = p;
      setProject(p);
      setDirty(true);
      setRevision((n) => n + 1);
      setPlaying(false);
      setSource(null);
    }
  };
  const redo = () => {
    log("history · redo");
    const p = history.current.redo(current.current);
    if (p) {
      current.current = p;
      setProject(p);
      setDirty(true);
      setRevision((n) => n + 1);
      setPlaying(false);
      setSource(null);
    }
  };
  const replaceProject = async (p: Project) => {
    await window.studio.registerMedia(p.assets);
    current.current = p;
    setProject(p);
    history.current.clear();
    setFrame(0);
    seekFrame.current = 0;
    const absent = await window.studio.missingMedia(p);
    setMissing(absent);
    setRelinkOpen(absent.length > 0);
    setSelected(null);
    setSelectedClips([]);
    setFocusedCaption(null);
    setFocusedVideo(null);
    setEditingLayer(null);
    setSource(null);
    setPlaying(false);
    setDirty(false);
    setRevision((n) => n + 1);
    setPage("editor");
  };
  const save = async (as = false) => {
    if (await window.studio.saveProject(current.current, as)) {
      setDirty(false);
      setNotice(t("Project saved."));
      log("project · save");
    }
  };
  const confirmLeave = () =>
    !dirty || window.confirm(t("Discard unsaved changes?"));
  const returningToStart = useRef(false);
  const navigate = (destination: typeof page) => {
    if (returningToStart.current) return;
    setPlaying(false);
    setSource(null);
    setTimelineMenu(null);
    setMediaMenu(null);
    if (destination === "start" && dirty) {
      returningToStart.current = true;
      void guard(async () => {
        try {
          let snapshot: Project;
          do {
            snapshot = current.current;
            if (!(await window.studio.saveProject(snapshot, false, true)))
              return;
          } while (current.current !== snapshot);
          setDirty(false);
          log("project · autosave");
          setPage(destination);
        } finally {
          returningToStart.current = false;
        }
      });
    } else if (destination === "plugins")
      void guard(async () => {
        setPresets(await window.studio.listPresets());
        setPage(destination);
      });
    else if (destination === "skills")
      void guard(async () => {
        setSkills(await window.studio.listSkills());
        setPage(destination);
      });
    else if (destination === "tools")
      void guard(async () => {
        setTools(await window.studio.getTools());
        setPage(destination);
      });
    else setPage(destination);
  };
  const startNew = (template?: ProjectTemplate) =>
    void guard(async () => {
      if (!confirmLeave()) return;
      const project = template
        ? createProjectFromTemplate(template.id, t)
        : createProject();
      await window.studio.newProject();
      await replaceProject(project);
      log("project · new");
      if (template?.duration) setDirty(true);
    });
  const importAssets = async (list: Omit<Asset, "id">[], projectId: string) => {
    if (!list.length) return;
    while (current.current.id === projectId) {
      const base = current.current;
      let next = base;
      for (const a of list) next = addAsset(next, a);
      if (next === base) return;
      await window.studio.registerMedia(next.assets);
      if (current.current === base) {
        commit(next);
        log("import · " + (next.assets.length - base.assets.length));
        return;
      }
    }
    throw Error(t("Project changed during processing."));
  };
  const importFiles = () =>
    guard(async () => {
      const projectId = current.current.id;
      await importAssets(await window.studio.importMedia(), projectId);
    });
  const dropMedia = (event: React.DragEvent<HTMLElement>) => {
    if (!event.dataTransfer.files.length) return;
    event.preventDefault();
    event.stopPropagation();
    const files = Array.from(event.dataTransfer.files),
      projectId = current.current.id;
    void guard(async () => {
      const result = await window.studio.importDroppedMedia(files);
      await importAssets(result.assets, projectId);
      if (result.failed.length) {
        setNotice(
          t("Some files could not be imported.") + " " + result.failed.length,
        );
        log("import · skipped " + result.failed.length);
      }
    });
  };
  const add = (id: string, at?: number) => {
    try {
      const a = current.current.assets.find((x) => x.id === id);
      if (a?.kind === "audio") {
        if (!total) throw Error(t("Add a video first."));
        edit({
          type: "audio",
          assetId: id,
          startFrame: frame,
          frames: Math.min(total - frame, Math.floor(a.duration * project.fps)),
        });
        setSource(null);
        return;
      }
      const next = edit({ type: "add", assetId: id, index: at });
      const chosen = next.clips[at ?? next.clips.length - 1]?.id ?? null;
      setSelected(chosen);
      setSelectedClips(chosen ? [chosen] : []);
      setSource(null);
      setPlaying(false);
    } catch (e) {
      setNotice(String(e));
    }
  };
  const snap = (id: string, scale: number) => (f: number) => {
    const result = snapFrame(project, f, {
      pixelsPerFrame: scale,
      playhead: frame,
      excludeId: id,
      enabled: snapping,
    });
    return result.snapped ? result.frame : null;
  };
  const split = () => {
    if (!clip) return;
    const i = project.clips.findIndex((c) => c.id === clip.id);
    try {
      edit({ type: "split", clipId: clip.id, offset: frame - starts[i] });
    } catch (e) {
      setNotice(String(e));
    }
  };
  const dropOnTrack = (
    e: React.DragEvent<HTMLElement>,
    track?: number,
    audio = false,
  ) => {
    e.preventDefault();
    e.stopPropagation();
    const id = e.dataTransfer.getData("application/x-aep-asset");
    const p = current.current,
      a = p.assets.find((x) => x.id === id);
    if (!a || !total) return;
    const start = Math.max(
      0,
      Math.min(
        total - 1,
        Math.round(
          (e.clientX - e.currentTarget.getBoundingClientRect().left) / scale,
        ),
      ),
    );
    const frames = Math.min(total - start, Math.floor(a.duration * p.fps));
    try {
      if (audio) {
        if (!a.hasAudio) throw Error(t("Select an audio source"));
        edit({ type: "audio", assetId: id, startFrame: start, frames });
      } else {
        if (a.kind === "audio") throw Error(t("Video asset required"));
        edit({
          type: "videoLayer",
          assetId: id,
          track: track ?? 1,
          startFrame: start,
          frames,
        });
      }
      setSource(null);
      setPlaying(false);
      seek(start);
    } catch (err) {
      setNotice(String(err));
    }
  };
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const mod = e.ctrlKey || e.metaKey,
        key = e.key.toLowerCase();
      if (mod && key === "s") {
        e.preventDefault();
        void guard(() => save(e.shiftKey));
        return;
      }
      if (mod && key === "o") {
        e.preventDefault();
        void guard(async () => {
          if (!confirmLeave()) return;
          const p = await window.studio.openProject();
          if (p) await replaceProject(p);
        });
        return;
      }
      if (
        (e.target as HTMLElement).closest(
          "input,textarea,select,[contenteditable=true]",
        )
      )
        return;
      if (mod && key === "z") {
        e.preventDefault();
        e.shiftKey ? redo() : undo();
        return;
      }
      if (mod && key === "y") {
        e.preventDefault();
        redo();
        return;
      }
      if (
        e.code === "Space" &&
        !(e.target as HTMLElement).closest("button,video")
      ) {
        e.preventDefault();
        toggle();
        return;
      }
      if (e.target instanceof HTMLVideoElement) return;
      if (key === "s" && !mod && !e.altKey && clip) {
        e.preventDefault();
        split();
        return;
      }
      if (key === "arrowleft" || key === "arrowright") {
        e.preventDefault();
        seek(
          frame +
            (key === "arrowleft" ? -1 : 1) * (e.shiftKey ? project.fps : 1),
        );
        return;
      }
      if (key === "home" || key === "end") {
        e.preventDefault();
        seek(key === "home" ? 0 : total - 1);
        return;
      }
      if ((key === "delete" || key === "backspace") && clip) {
        e.preventDefault();
        void guard(() => {
          edit({ type: "remove", clipId: clip.id });
          setSelected(null);
          setSelectedClips([]);
        });
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  useEffect(() => {
    void window.studio
      .setDirty(dirty ? project : null)
      .catch((error) => setNotice(String(error)));
  }, [dirty, project]);
  const scale =
    Math.max(0.12, Math.min(8, 1000 / Math.max(total, 1))) * timelineZoom;
  const zoomTimeline = (requested: number, pointerX?: number) => {
    const value = Math.max(0.25, Math.min(128, requested));
    if (value === timelineZoom) return;
    const scroll = trackScroll.current;
    if (scroll) {
      const playheadX = frame * scale - scroll.scrollLeft;
      const visiblePlayhead = playheadX >= 0 && playheadX < scroll.clientWidth;
      const viewportX =
        pointerX ?? (visiblePlayhead ? playheadX : scroll.clientWidth / 2);
      zoomAnchor.current = {
        frame: (scroll.scrollLeft + viewportX) / scale,
        viewportX,
      };
    }
    setTimelineZoom(value);
  };
  useLayoutEffect(() => {
    const anchor = zoomAnchor.current;
    if (anchor && trackScroll.current) {
      trackScroll.current.scrollLeft = anchor.frame * scale - anchor.viewportX;
      zoomAnchor.current = null;
    }
  }, [scale]);
  useEffect(() => {
    if (page !== "editor") return;
    const scroll = trackScroll.current;
    if (!scroll) return;
    const zoomBy = (direction: number, pointerX?: number) =>
      zoomTimeline(timelineZoom * 2 ** (direction / 4), pointerX);
    const wheel = (event: WheelEvent) => {
      if ((!event.ctrlKey && !event.metaKey && !event.altKey) || !event.deltaY)
        return;
      event.preventDefault();
      zoomBy(
        -Math.sign(event.deltaY),
        event.clientX - scroll.getBoundingClientRect().left,
      );
    };
    const key = (event: KeyboardEvent) => {
      if (
        event.defaultPrevented ||
        event.isComposing ||
        event.altKey ||
        event.ctrlKey ||
        event.metaKey
      )
        return;
      const target = event.target;
      if (
        target instanceof HTMLElement &&
        target.closest(
          'input, textarea, select, [contenteditable], [role="textbox"], [role="dialog"]',
        )
      )
        return;
      if (!["+", "=", "-"].includes(event.key)) return;
      event.preventDefault();
      zoomBy(event.key === "-" ? -1 : 1);
    };
    scroll.addEventListener("wheel", wheel, { passive: false });
    window.addEventListener("keydown", key);
    return () => {
      scroll.removeEventListener("wheel", wheel);
      window.removeEventListener("keydown", key);
    };
  });
  const menuItems: TimelineMenuItem[] = [];
  const showMenu = (
    label: string,
    run: () => void,
    disabled = false,
    danger = false,
    shortcut?: string,
  ) =>
    menuItems.push({
      label: t(label),
      action: label,
      disabled,
      danger,
      shortcut,
      run: () => {
        try {
          run();
        } catch (e) {
          setNotice(String(e));
        }
      },
    });
  const separator = () => menuItems.push({ label: "", separator: true });
  const menuClip = project.clips.find((c) => c.id === timelineMenu?.id);
  const menuVideo = project.videoLayers?.find((c) => c.id === timelineMenu?.id);
  const menuLayer = [
    ...(project.overlays ?? []),
    ...(project.audio ?? []),
    ...(project.captions ?? []),
  ].find((c) => c.id === timelineMenu?.id);
  const menuGraphic = project.graphics?.find((c) => c.id === timelineMenu?.id);
  const selectMenuTarget = () => {
    if (!timelineMenu) return;
    setFocusedCaption(null);
    setFocusedVideo(null);
    setEditingLayer(null);
    setSource(null);
    setPlaying(false);
    if (menuClip) {
      setSelected(menuClip.id);
      setSelectedClips([menuClip.id]);
    } else if (menuVideo) setFocusedVideo(menuVideo.id);
    else if (menuLayer) {
      if (project.captions?.some((c) => c.id === menuLayer.id))
        setFocusedCaption(menuLayer.id);
      else setEditingLayer(menuLayer.id);
    } else if (menuGraphic) setEditingGraphic(menuGraphic.id);
    seek(timelineMenu.frame);
  };
  if (timelineMenu && !timelineMenu.display) {
    if (menuClip) {
      const i = project.clips.findIndex((c) => c.id === menuClip.id),
        offset = timelineMenu.frame - starts[i];
      showMenu("Select clip", selectMenuTarget);
      showMenu("Copy frame details", () => {
        void guard(async () => {
          await navigator.clipboard.writeText(
            JSON.stringify(
              {
                project: project.name,
                sequence: project.activeSequenceId,
                clipId: menuClip.id,
                asset: project.assets.find((a) => a.id === menuClip.assetId)
                  ?.path,
                frame: timelineMenu.frame,
                sourceFrame: menuClip.gap
                  ? 0
                  : clipSourcePosition(menuClip, offset),
              },
              null,
              2,
            ),
          );
          setNotice(t("Frame details copied."));
        });
      });
      separator();
      showMenu(
        "Duplicate clip",
        () => {
          const next = edit({ type: "duplicateClip", clipId: menuClip.id });
          const id = next.clips[i + 1].id;
          setSelected(id);
          setSelectedClips([id]);
        },
        false,
        false,
      );
      if (
        project.assets.some(
          (asset) => asset.id === menuClip.assetId && asset.hasAudio,
        )
      ) {
        showMenu(
          "Extract Audio",
          () => {
            const next = edit({ type: "extractAudio", clipId: menuClip.id });
            const layer = next.audio?.at(-1);
            if (layer) {
              selectMenuTarget();
              setSelected(null);
              setSelectedClips([]);
              setEditingLayer(layer.id);
            }
          },
          (menuClip.speed ?? 1) !== 1 || !!menuClip.speedRamp?.length,
        );
      }
      const playheadOffset = frame - starts[i];
      showMenu(
        "Split at playhead",
        () =>
          edit({ type: "split", clipId: menuClip.id, offset: playheadOffset }),
        playheadOffset <= 0 || playheadOffset >= menuClip.frames,
        false,
        "S",
      );
      showMenu(
        menuClip.muted ? "Unmute" : "Mute",
        () => edit({ type: "mute", clipId: menuClip.id }),
        !!menuClip.gap,
      );
      separator();
      showMenu(
        "Copy effects",
        () => {
          copiedLooks.current = {
            looks: menuClip.looks,
            effects: menuClip.effects,
          };
        },
        !!menuClip.gap,
      );
      showMenu(
        "Paste effects",
        () => {
          const fx = copiedLooks.current;
          if (!fx) return;
          const actions: Action[] = [];
          if (fx.looks)
            actions.push({
              type: "looks",
              clipId: menuClip.id,
              looks: fx.looks,
            });
          if (fx.effects)
            actions.push({
              type: "effects",
              clipId: menuClip.id,
              effects: fx.effects,
            });
          if (actions.length) edit({ type: "batch", actions });
        },
        !!menuClip.gap ||
          !copiedLooks.current ||
          (!copiedLooks.current.looks && !copiedLooks.current.effects),
      );
      showMenu("Edit clip settings", selectMenuTarget, !!menuClip.gap);
      separator();
      showMenu(
        "Delete clip",
        () => {
          edit({ type: "remove", clipId: menuClip.id });
          setSelected(null);
          setSelectedClips([]);
        },
        false,
        true,
        "Delete",
      );
      showMenu(
        "Ripple delete clip",
        () => {
          const next = rippleDelete(
            current.current,
            starts[i],
            starts[i] + menuClip.frames,
          );
          commit(next);
          setSelected(null);
          setSelectedClips([]);
          seek(starts[i]);
          log("timeline · ripple delete");
        },
        false,
        true,
      );
    } else if (menuVideo || menuLayer || menuGraphic) {
      showMenu("Edit layer", selectMenuTarget);
      const audioClip = project.audio?.find(
        (layer) => layer.id === menuLayer?.id,
      );
      if (audioClip) {
        showMenu(
          "Export WAV",
          () => {
            void guard(async () => {
              const message = t("Export WAV");
              setAgentTask({ status: "running", message, progress: null });
              setProgress(0);
              log("audio · export started");
              try {
                const snapshot: Project = {
                  ...current.current,
                  name: current.current.name,
                  clips: [
                    {
                      id: crypto.randomUUID(),
                      gap: true,
                      assetId: "",
                      inFrame: 0,
                      frames: audioClip.frames,
                      muted: true,
                    },
                  ],
                  audio: [{ ...audioClip, startFrame: 0, audioRole: "none" }],
                  videoLayers: [],
                  captions: [],
                  overlays: [],
                  graphics: [],
                  markers: [],
                  sequences: undefined,
                  activeSequenceId: undefined,
                  trackStates: undefined,
                };
                const path = await window.studio.exportAudio(snapshot);
                setAgentTask(
                  path ? { status: "completed", message, progress: 100 } : null,
                );
                log(path ? "audio · " + path : "audio · export cancelled");
                if (path) setNotice(path);
              } catch (error) {
                setAgentTask({ status: "error", message, progress: null });
                log("audio · " + String(error));
                throw error;
              } finally {
                setProgress(null);
              }
            });
          },
          progress !== null,
        );
        showMenu(
          "Split at playhead",
          () =>
            edit({
              type: "splitAudio",
              layerId: audioClip.id,
              startFrame: frame,
            }),
          frame <= audioClip.startFrame ||
            frame >= audioClip.startFrame + audioClip.frames,
        );
      }
      separator();
      showMenu(
        "Remove layer",
        () => {
          if (menuVideo)
            edit({ type: "removeVideoLayer", layerId: menuVideo.id });
          else if (menuGraphic)
            edit({ type: "removeGraphic", layerId: menuGraphic.id });
          else if (menuLayer)
            edit({ type: "removeLayer", layerId: menuLayer.id });
        },
        false,
        true,
      );
    } else if (total) {
      showMenu("Move playhead here", () => seek(timelineMenu.frame));
      showMenu("Add marker", () =>
        edit({
          type: "markers",
          markers: [
            ...(project.markers ?? []),
            {
              id: crypto.randomUUID(),
              frame: timelineMenu.frame,
              label: t("Marker"),
            },
          ],
        }),
      );
    }
    if (menuItems.length) separator();
  }
  if (timelineMenu) {
    for (const [key, label] of [
      ["labels", "Clip labels"],
      ["thumbnails", "Filmstrip thumbnails"],
      ["waveforms", "Audio waveforms"],
      ["tracks", "Track labels"],
    ] as const) {
      menuItems.push({
        label: t(label),
        action: label,
        checked: timelineDisplay[key] !== false,
        run: () =>
          setTimelineDisplay((v: typeof timelineDisplay) => ({
            ...v,
            [key]: !v[key],
          })),
      });
    }
  }
  return (
    <div className="app">
      <header
        className={
          "titlebar" + (navigator.platform.includes("Mac") ? " mac" : "")
        }
      >
        <Button
          className="brand"
          title={t("Start")} aria-label={t("Start")}
          onClick={() => navigate("start")}
        >
          <StudioBrand />
        </Button>
        {page !== "start" && (
          <span className="title-project">
            {project.name}
            {dirty ? " •" : ""}
          </span>
        )}
        <div className="title-actions">
          {page === "start" && devAvailable && (
            <FlyoutMenu
              label={
                <summary title={t("Development commands")}>
                  <ActionIcon action="Tools" /> {t("Dev")}
                </summary>
              }
            >
              <Button
                type="button"
                title={t("Reload app")}
                onClick={() =>
                  void guard(async () => {
                    log("dev · reload");
                    await window.studio.devAction("reload");
                  })
                }
              >
                <ActionIcon action="Reload app" /> {t("Reload app")}
              </Button>
              <Button
                type="button"
                title={t("Open Developer Tools")}
                onClick={() =>
                  void guard(async () => {
                    log("dev · developer tools");
                    await window.studio.devAction("inspect");
                  })
                }
              >
                <ActionIcon action="Tools" /> {t("Open Developer Tools")}
              </Button>
              <Button
                type="button"
                title={t("Command log")}
                onClick={() => setOutputOpen(true)}
              >
                <ActionIcon action="Local command channel" /> {t("Command log")}
              </Button>
            </FlyoutMenu>
          )}
          <nav className="workspace-navigation" aria-label={t("Workspace")}>
            {(
              [
                ["editor", "Editor"],
                ["plugins", "Plugins"],
                ["skills", "Local skills"],
                ["tools", "Local tools"],
              ] as const
            ).map(([destination, label]) => (
              <Button
                key={destination}
                title={t(label)}
                className={page === destination ? "active" : ""}
                aria-current={page === destination ? "page" : undefined}
                onClick={() => navigate(destination)}
              >
                <ActionIcon action={label} />
                {t(label)}
              </Button>
            ))}
          </nav>
          <Button
            title={t("Theme editor")}
            onClick={() => {
              log("panel · theme");
              setThemeOpen(true);
            }}
          >
            <ActionIcon action="Theme" /> {t("Theme")}
          </Button>
          <Select
            aria-label={t("Language")}
            value={locale}
            onChange={(e) => {
              setLocale(e.target.value as Locale);
              log("language · " + e.target.value);
            }}
          >
            {Object.entries(locales).map(([id, name]) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </Select>
          <Button
            title={t("Assistant")}
            className={assistantOpen ? "active" : ""}
            onClick={() => (
              log("panel · assistant"),
              setAssistantOpen((v) => !v)
            )}
            aria-expanded={assistantOpen}
          >
            <ActionIcon action="Assistant" /> {t("Assistant")}
          </Button>
          {!navigator.platform.includes("Mac") && (
            <div className="window-controls">
              <Button
                title={t("Minimize")}
                aria-label={t("Minimize")}
                onClick={() => void window.studio.windowControl("minimize")}
              >
                −
              </Button>
              <Button
                title={t("Maximize")}
                aria-label={t("Maximize")}
                onClick={() => void window.studio.windowControl("maximize")}
              >
                □
              </Button>
              <Button
                title={t("Close")}
                className="window-close"
                aria-label={t("Close")}
                onClick={() => void window.studio.windowControl("close")}
              >
                ×
              </Button>
            </div>
          )}
        </div>
      </header>
      {notice && (
        <div className="notice" role="status">
          {notice}
          <Button
            title={t("Close")}
            aria-label={t("Close")}
            onClick={() => setNotice("")}
          >
            <ActionIcon action="Close" />
          </Button>
        </div>
      )}
      {videoExportOpen && (
        <VideoExportDialog
          project={project}
          progress={progress}
          onClose={() => setVideoExportOpen(false)}
          onCancel={() => window.studio.cancelExport()}
          onExport={async (options) => {
            setPlaying(false);
            log("export · choose destination");
            try {
              const path = await window.studio.exportVideo(
                current.current,
                options,
              );
              log(path ? "export · " + path : "export · cancelled");
              if (path) setNotice(t("Exported") + " · " + path);
              return path;
            } catch (error) {
              log("export · " + String(error));
              throw error;
            } finally {
              setProgress(null);
            }
          }}
          t={t}
        />
      )}
      {progress !== null && !videoExportOpen && (
        <div className="progress">
          <Progress max={100} value={progress} /> {t("Export")} {progress}%{" "}
          <Button
            title={t("Cancel")}
            onClick={() => void guard(() => window.studio.cancelExport())}
          >
            <ActionIcon action="Cancel" /> {t("Cancel")}
          </Button>
        </div>
      )}
      {page === "start" && (
        <ProjectDashboard
          standalone
          entries={recentProjects}
          t={t}
          onClose={() => navigate("editor")}
          onNew={startNew}
          onOpenSample={(id) =>
            void guard(async () => {
              if (!confirmLeave()) return;
              const sample = filmstripSamples.find((item) => item.id === id);
              if (!sample) return;
              const entries = await window.studio.listProjects();
              const saved = entries.find(
                (entry) =>
                  entry.exists &&
                  (entry.name === t(sample.name) || entry.name === sample.name),
              );
              if (saved) {
                const project = await window.studio.openProject(saved.path);
                if (project) await replaceProject(project);
                return;
              }
              const paths = await Promise.all([
                window.studio.prepareFilmstripSample("motion"),
                window.studio.prepareFilmstripSample("shapes"),
              ]);
              const project = createFilmstripSample(id, paths, t);
              await window.studio.newProject();
              await replaceProject(project);
              setDirty(true);
              log("project · filmstrip sample");
            })
          }
          onStartAnimation={(template) =>
            void guard(async () => {
              if (!confirmLeave()) return;
              const project = createAnimationTemplateProject(template, t);
              await window.studio.newProject();
              await replaceProject(project);
              setDirty(true);
              setPage("editor");
              log("project · animation template");
            })
          }
          onOpen={async (path) => {
            if (!confirmLeave()) return;
            const p = await window.studio.openProject(path);
            if (p) await replaceProject(p);
          }}
          onDuplicate={async (path) => {
            await window.studio.duplicateProject(path);
            setRecentProjects(await window.studio.listProjects());
          }}
          onRename={async (path, name) =>
            setRecentProjects(await window.studio.renameProject(path, name))
          }
          onDelete={async (path) => {
            const deleted = await window.studio.deleteProject(path, {
              title: t("Delete project?"),
              message: t("Delete this project file?"),
              detail: t("Linked media files will stay on disk."),
              deleteLabel: t("Delete project"),
              cancelLabel: t("Cancel"),
            });
            if (deleted) setRecentProjects(await window.studio.listProjects());
            return deleted;
          }}
          onExport={async (path) => {
            await window.studio.exportProjectBundle(
              path,
              t("Export project bundle"),
            );
          }}
        />
      )}
      <div className={page === "editor" ? "editor-page" : "editor-page hidden"}>
        <nav className="top">
          <FlyoutMenu
            label={
              <summary title={t("Project")}>
                <ActionIcon action="Project library" /> {t("Project")}
              </summary>
            }
          >
            <Button
              title={t("New")}
              onClick={() =>
                guard(async () => {
                  if (confirmLeave()) {
                    await window.studio.newProject();
                    await replaceProject(createProject());
                    log("project · new");
                  }
                })
              }
            >
              <ActionIcon action="New" />
              {t("New")}
            </Button>
            <Button
              title={t("Open")}
              onClick={() =>
                guard(async () => {
                  if (!confirmLeave()) return;
                  const p = await window.studio.openProject();
                  if (p) {
                    await replaceProject(p);
                    log("project · open");
                  }
                })
              }
            >
              <ActionIcon action="Open" />
              {t("Open")}
            </Button>
            <Button title={t("Save")} onClick={() => guard(() => save())}>
              <ActionIcon action="Save" />
              {t("Save")}
            </Button>
            <Button
              title={t("Save as")}
              onClick={() => guard(() => save(true))}
            >
              <ActionIcon action="Save as" />
              {t("Save as")}
            </Button>
            <Button title={t("Undo")} onClick={undo}>
              <ActionIcon action="Undo" />
              {t("Undo")}
            </Button>
            <Button title={t("Redo")} onClick={redo}>
              <ActionIcon action="Redo" />
              {t("Redo")}
            </Button>
            <Button
              title={t("Project settings")}
              onClick={() => {
                log("panel · project settings");
                setSettingsOpen(true);
              }}
            >
              <ActionIcon action="Project settings" />
              {t("Project settings")}
            </Button>
          </FlyoutMenu>
          <FlyoutMenu
            label={
              <summary title={t("Insert")}>
                <ActionIcon action="Add" />
                {t("Insert")}
              </summary>
            }
          >
            <Button
              title={t("Text")}
              disabled={!total}
              onClick={() => {
                setGraphicInitialText("");
                setEditingGraphic(null);
              }}
            >
              <ActionIcon action="Text" />
              {t("Text")}
            </Button>
            <Button
              title={t("Caption")}
              disabled={!total}
              onClick={() => setCaptionCreateOpen(true)}
            >
              <ActionIcon action="Caption" />
              {t("Caption")}
            </Button>
            <Button
              title={t("Sticker")}
              disabled={!total}
              onClick={() => setEditingVideo(null)}
            >
              <ActionIcon action="Sticker" />
              {t("Sticker")}
            </Button>
            <Button
              title={t("Emoji")}
              disabled={!total}
              onClick={() => {
                setGraphicInitialText("✨");
                setEditingGraphic(null);
              }}
            >
              <ActionIcon action="Emoji" />
              {t("Emoji")}
            </Button>
          </FlyoutMenu>
          <FlyoutMenu
            label={
              <summary title={t("Project library")}>
                <ActionIcon action="Project library" /> {t("Project library")}
              </summary>
            }
          >
            <Button
              title={t("Project dashboard")}
              onClick={(e) => {
                e.currentTarget.closest("details")?.removeAttribute("open");
                navigate("start");
              }}
            >
              <ActionIcon action="Project dashboard" /> {t("Project dashboard")}
            </Button>
            <Button
              title={t("Project history")}
              onClick={(e) => {
                e.currentTarget.closest("details")?.removeAttribute("open");
                setHistoryOpen(true);
              }}
            >
              <ActionIcon action="Project history" /> {t("Project history")}
            </Button>
            <Button
              title={t("Export bundle")}
              disabled={!project.assets.length}
              onClick={(e) => {
                e.currentTarget.closest("details")?.removeAttribute("open");
                void guard(async () => {
                  const path = await window.studio.exportBundle(
                    current.current,
                  );
                  if (path) {
                    log("bundle · " + path);
                    setNotice(path);
                  }
                });
              }}
            >
              <ActionIcon action="Export bundle" /> {t("Export bundle")}
            </Button>
            <Button
              title={t("Open bundle")}
              onClick={(e) => {
                e.currentTarget.closest("details")?.removeAttribute("open");
                void guard(async () => {
                  if (!confirmLeave()) return;
                  const p = await window.studio.openBundle();
                  if (p) {
                    await replaceProject(p);
                    setDirty(true);
                    log("bundle · open");
                  }
                });
              }}
            >
              <ActionIcon action="Open bundle" /> {t("Open bundle")}
            </Button>
          </FlyoutMenu>
          <FlyoutMenu
            label={
              <summary title={t("Editing tools")}>
                <ActionIcon action="Editing tools" /> {t("Editing tools")}
              </summary>
            }
          >
            <Button
              title={t("Audio tools")}
              onClick={() => {
                log("panel · audio tools");
                setAudioToolsOpen(true);
              }}
            >
              <ActionIcon action="Audio tools" /> {t("Audio tools")}
            </Button>
            <Button
              title={t("Process audio")}
              onClick={() => setAudioProcessOpen(true)}
            >
              <ActionIcon action="Process audio" /> {t("Process audio")}
            </Button>
            <Button
              title={t("Voice-over recorder")}
              onClick={() => setRecorderOpen(true)}
            >
              <ActionIcon action="Voice-over recorder" />{" "}
              {t("Voice-over recorder")}
            </Button>
            <Button
              title={t("Generate media")}
              onClick={() => setGeneratorOpen(true)}
            >
              <ActionIcon action="Generate media" /> {t("Generate media")}
            </Button>
            <Button
              title={t("Editing presets")}
              onClick={() => navigate("plugins")}
            >
              <ActionIcon action="Editing presets" /> {t("Editing presets")}
            </Button>
            <Button
              title={t("Local skills")}
              onClick={() => navigate("skills")}
            >
              <ActionIcon action="Local skills" /> {t("Local skills")}
            </Button>
            <Button
              title={t("Media library")}
              onClick={() =>
                void guard(async () => {
                  setLibrary(await window.studio.listLibrary());
                  setLibraryOpen(true);
                })
              }
            >
              <ActionIcon action="Media library" /> {t("Media library")}
            </Button>
            <Button
              title={t("Stock media")}
              onClick={() =>
                void guard(async () => {
                  setStockConfigured(await window.studio.stockConfigured());
                  setStockOpen(true);
                })
              }
            >
              <ActionIcon action="Stock media" /> {t("Stock media")}
            </Button>
            <Button
              title={t("Sound library")}
              onClick={() => setSoundOpen(true)}
            >
              <ActionIcon action="Sound library" /> {t("Sound library")}
            </Button>
            <Button
              title={t("Script to captions")}
              disabled={!total}
              onClick={() => setScriptOpen(true)}
            >
              <ActionIcon action="Script to captions" />{" "}
              {t("Script to captions")}
            </Button>
            <Button
              title={t("Relink media")}
              disabled={!project.assets.length}
              onClick={() =>
                void guard(async () => {
                  setMissing(await window.studio.missingMedia(current.current));
                  setRelinkOpen(true);
                })
              }
            >
              <ActionIcon action="Relink media" /> {t("Relink media")}
            </Button>
            <Button
              title={t("Import SRT")}
              disabled={!total}
              onClick={() => setSrtOpen(true)}
            >
              <ActionIcon action="Import SRT" /> {t("Import SRT")}
            </Button>
            <Button
              title={t("Translate captions")}
              disabled={!project.captions?.length}
              onClick={() => setTranslationOpen(true)}
            >
              <ActionIcon action="Translate captions" />{" "}
              {t("Translate captions")}
            </Button>
            <Button
              title={t("Caption styles")}
              disabled={!project.captions?.length}
              onClick={() => setStylesOpen(true)}
            >
              <ActionIcon action="Caption styles" /> {t("Caption styles")}
            </Button>
            <Button
              title={t("Caption speakers")}
              disabled={!project.captions?.length}
              onClick={() => setSpeakersOpen(true)}
            >
              <ActionIcon action="Caption speakers" /> {t("Caption speakers")}
            </Button>
            <Button title={t("Tools")} onClick={() => navigate("tools")}>
              <ActionIcon action="Tools" /> {t("Tools")}
            </Button>
          </FlyoutMenu>
          <FlyoutMenu
            label={
              <summary title={t("Export formats")}>
                <ActionIcon action="Export formats" /> {t("Export formats")}
              </summary>
            }
          >
            <Button
              title={t("Export history")}
              onClick={() => {
                setExportHistoryOpen(true);
                log("panel · export history");
              }}
            >
              <ActionIcon action="Export history" /> {t("Export history")}
            </Button>
            <Button
              title={t("Export SRT")}
              disabled={!project.captions?.length}
              onClick={() =>
                guard(async () => {
                  const path = await window.studio.exportCaptions(
                    current.current,
                  );
                  if (path) {
                    log("captions · export");
                    setNotice(t("Captions exported."));
                  }
                })
              }
            >
              <ActionIcon action="Export SRT" /> {t("Export SRT")}
            </Button>
            <Button
              title={t("FCPXML")}
              disabled={!total}
              onClick={() =>
                guard(async () => {
                  const path = await window.studio.exportFcpxml(
                    current.current,
                  );
                  if (path) {
                    log("export · FCPXML");
                    setNotice(path);
                  }
                })
              }
            >
              <ActionIcon action="FCPXML" />
              FCPXML
            </Button>
            <Button
              title={t("Export WAV")}
              disabled={!total || progress !== null}
              onClick={() =>
                guard(async () => {
                  setPlaying(false);
                  setProgress(0);
                  log("audio · export started");
                  try {
                    const path = await window.studio.exportAudio(
                      current.current,
                    );
                    if (path) {
                      log("audio · " + path);
                      setNotice("Exported: " + path);
                    }
                  } finally {
                    setProgress(null);
                  }
                })
              }
            >
              <ActionIcon action="Export WAV" /> {t("Export WAV")}
            </Button>
          </FlyoutMenu>
          <Button
            title={t("Export")}
            className="primary"
            disabled={!total || progress !== null}
            onClick={() => setVideoExportOpen(true)}
          >
            <ActionIcon action="Export" /> {t("Export")}
          </Button>
        </nav>
        <main
          ref={workspaceRef}
          className={
            "workspace " +
            (assistantOpen ? "with-assistant " : "assistant-closed ") +
            (resizing ? "resizing" : "")
          }
          onPointerDownCapture={(e) => {
            if ((e.target as HTMLElement).closest(".panel-splitter"))
              setResizing(true);
          }}
          onPointerUpCapture={() => setResizing(false)}
          onPointerCancelCapture={() => setResizing(false)}
          onLostPointerCapture={() => setResizing(false)}
          style={{
            gridTemplateColumns: `${libraryWidth}px 6px minmax(${previewMin}px,1fr) 6px ${inspectorWidth}px ${assistantOpen ? 6 : 0}px ${assistantWidth}px`,
          }}
        >
          <aside
            className="library"
            onDragOver={(event) => {
              if (event.dataTransfer.types.includes("Files")) {
                event.preventDefault();
                event.dataTransfer.dropEffect = "copy";
              }
            }}
            onDrop={dropMedia}
          >
            <div className="section-head">
              <div>
                <small>01 / {t("Assets")}</small>
                <h2>{t("Media shelf")}</h2>
              </div>
              <Button
                title={t("Import")}
                className="primary"
                onClick={() => void importFiles()}
              >
                <ActionIcon action="Import" /> {t("Import")}
              </Button>
            </div>
            <div className="media-shelf-tools">
              <Input
                type="search"
                aria-label={t("Search media")}
                placeholder={t("Search media")}
                value={mediaQuery}
                onChange={(e) => setMediaQuery(e.target.value)}
              />
              <Select
                aria-label={t("Media type")}
                value={mediaKind}
                onChange={(e) =>
                  setMediaKind(e.target.value as typeof mediaKind)
                }
              >
                <option value="all">{t("All media")}</option>
                <option value="video">{t("Videos")}</option>
                <option value="image">{t("Images")}</option>
                <option value="audio">{t("Audio")}</option>
              </Select>
              <MediaShelfCleanupButton
                unused={
                  project.assets.filter((a) => !mediaUsage.has(a.id)).length
                }
                onRemove={() =>
                  void guard(() => {
                    edit({ type: "removeUnusedAssets" });
                    setNotice(t("Media removed from project."));
                  })
                }
                t={t}
              />
            </div>
            <div className="asset-list">
              {project.assets.length === 0 && (
                <div className="empty">
                  {t("Import videos from your computer to begin.")}
                </div>
              )}
              {!!project.assets.length && !visibleAssets.length && (
                <div className="empty">{t("No library items found.")}</div>
              )}
              {visibleAssets.map((a) => (
                <div
                  className={"asset " + (source === a.id ? "chosen" : "")}
                  key={a.id}
                  draggable
                  onContextMenu={(e) => {
                    e.preventDefault();
                    setMediaMenu({ id: a.id, x: e.clientX, y: e.clientY });
                  }}
                  onDragStart={(e) =>
                    e.dataTransfer.setData("application/x-aep-asset", a.id)
                  }
                >
                  <Button
                    className="asset-preview"
                    aria-label={a.name}
                    aria-pressed={source === a.id}
                    title={a.name}
                    onClick={() => {
                      setPlaying(false);
                      setSource(a.id);
                    }}
                  >
                    <MediaThumbnail asset={a} />
                    <span className="asset-label">
                      <b>{a.name}</b>
                      <small>
                        {a.kind === "audio"
                          ? `${Math.round(a.duration)}s`
                          : a.kind === "image"
                            ? `${a.width} × ${a.height}`
                            : `${a.width} × ${a.height} · ${Math.round(a.duration)}s`}
                      </small>
                    </span>
                  </Button>
                  <Button
                    title={t("Add to timeline")}
                    aria-label={t("Add to timeline")}
                    onClick={() => add(a.id)}
                  >
                    <ActionIcon action="Add to timeline" />
                  </Button>
                  <Button
                    title={t("Save to library")}
                    aria-label={t("Save to library")}
                    onClick={() =>
                      void guard(async () => {
                        await window.studio.addLibrary(a);
                        log("library · saved");
                      })
                    }
                  >
                    <ActionIcon action="Save to library" />
                  </Button>
                  <MediaShelfMenuButton
                    t={t}
                    onOpen={(x, y) => setMediaMenu({ id: a.id, x, y })}
                  />
                  {a.hasAudio && (
                    <Button
                      title={t("Add audio at playhead")}
                      aria-label={t("Add audio at playhead")}
                      disabled={!total}
                      onClick={() => {
                        try {
                          edit({
                            type: "audio",
                            assetId: a.id,
                            startFrame: frame,
                            frames: Math.min(
                              total - frame,
                              Math.floor(a.duration * project.fps),
                            ),
                          });
                          setSource(null);
                          setPlaying(false);
                        } catch (e) {
                          setNotice(String(e));
                        }
                      }}
                    >
                      <ActionIcon action="Audio" />
                    </Button>
                  )}
                  <Button
                    title={t("Place as supporting footage at playhead")}
                    aria-label={t("Place as supporting footage at playhead")}
                    disabled={!total || frame >= total || a.kind === "audio"}
                    onClick={() => {
                      try {
                        edit({
                          type: "overlay",
                          assetId: a.id,
                          startFrame: frame,
                          frames: Math.min(
                            total - frame,
                            Math.floor(a.duration * project.fps),
                          ),
                        });
                        setSource(null);
                        setPlaying(false);
                      } catch (e) {
                        setNotice(String(e));
                      }
                    }}
                  >
                    <ActionIcon action="Import" />
                  </Button>
                </div>
              ))}
            </div>
          </aside>
          <PanelSplitter
            label={t("Media shelf width")}
            value={libraryWidth}
            min={140}
            max={Math.min(
              480,
              workspaceWidth -
                splitSpace -
                previewMin -
                inspectorWidth -
                assistantWidth,
            )}
            direction={1}
            onChange={(library) => setPanelWidths((p) => ({ ...p, library }))}
            onReset={() => setPanelWidths((p) => ({ ...p, library: 320 }))}
          />
          <section className="monitor">
            <div className="section-head">
              <div>
                <small>02 / {t("Monitor")}</small>
                <h2>{t(source ? "Source preview" : "Timeline preview")}</h2>
              </div>
              {source && (
                <Button title={t("Timeline")} onClick={() => seek(frame)}>
                  <ActionIcon action="Timeline" /> {t("Timeline")}
                </Button>
              )}
            </div>
            <div
              className={
                "screen " +
                (!source && project.layout === "stacked" ? "stacked" : "")
              }
            >
              <div
                className="preview-canvas"
                style={
                  {
                    "--ratio": String(
                      source && asset?.width && asset.height
                        ? asset.width / asset.height
                        : project.width / project.height,
                    ),
                  } as React.CSSProperties
                }
              >
                {transition &&
                  active?.transition &&
                  previous &&
                  previousAsset && (
                    <TransitionPreview
                      clip={previous}
                      asset={previousAsset}
                      transition={active.transition}
                      localFrame={localFrame}
                      fps={project.fps}
                      stacked={project.layout === "stacked"}
                    />
                  )}
                {mainHidden && <div className="gap-preview" />}
                {asset ? (
                  <div
                    className="base-picture"
                    style={{
                      ...(mainHidden
                        ? { opacity: 0 }
                        : transition
                          ? {
                              background: "transparent",
                              ...transition.incoming,
                            }
                          : {}),
                      ...(!source && !mainHidden
                        ? { cursor: "pointer" }
                        : { pointerEvents: "none" }),
                    }}
                    onClick={
                      !source && !mainHidden && active
                        ? () => {
                            setSelected(active.id);
                            setSelectedClips([active.id]);
                            setFocusedCaption(null);
                            setFocusedVideo(null);
                            setEditingLayer(null);
                            setPlaying(false);
                          }
                        : undefined
                    }
                  >
                    {asset.kind === "audio" && source ? (
                      <div className="source-audio-preview" key={asset.id}>
                        <MediaThumbnail asset={asset} />
                        <strong title={asset.name}>{asset.name}</strong>
                        <audio
                          src={window.studio.mediaUrl(asset.id)}
                          controls
                          autoPlay
                          aria-label={asset.name}
                          onError={() =>
                            setNotice(t("Unable to play this audio."))
                          }
                        />
                      </div>
                    ) : asset.kind === "image" ? (
                      <img
                        ref={image}
                        crossOrigin="anonymous"
                        className="base-image"
                        src={window.studio.mediaUrl(asset.id)}
                        alt=""
                        style={{
                          ...cropStyle,
                          transform: source ? undefined : "scale(" + zoom + ")",
                          opacity: hasLooks && lookReady ? 0 : opacity,
                          filter: fx
                            ? "brightness(" +
                              fx.brightness +
                              ") contrast(" +
                              fx.contrast +
                              ") saturate(" +
                              fx.saturation +
                              ")"
                            : undefined,
                        }}
                      />
                    ) : (
                      <video
                        key={
                          (source ? "source:" : "timeline:") +
                          asset.id +
                          (source ? "" : (active?.id ?? ""))
                        }
                        ref={video}
                        crossOrigin="anonymous"
                        style={{
                          ...cropStyle,
                          transform: source ? undefined : "scale(" + zoom + ")",
                          opacity: hasLooks && lookReady ? 0 : opacity,
                          filter: fx
                            ? "brightness(" +
                              fx.brightness +
                              ") contrast(" +
                              fx.contrast +
                              ") saturate(" +
                              fx.saturation +
                              ")"
                            : undefined,
                        }}
                        src={window.studio.mediaUrl(asset.id)}
                        controls={!!source}
                        autoPlay={!!source}
                        playsInline
                        onLoadedMetadata={onLoaded}
                        onEnded={() => {
                          if (
                            !source &&
                            playing &&
                            localFrame >= active.frames - 1
                          )
                            setPlaying(false);
                        }}
                        onError={() =>
                          setNotice(
                            t(
                              "Unable to play this media in the preview. Try an H.264 MP4.",
                            ),
                          )
                        }
                      />
                    )}
                    {hasLooks && (
                      <LookCanvas
                        getSource={() =>
                          asset.kind === "image" ? image.current : video.current
                        }
                        looks={looks}
                        sourceKey={active?.id}
                        effectTime={localFrame / project.fps}
                        playing={playing}
                        onReady={setLookReady}
                        style={{
                          ...cropStyle,
                          transform: "scale(" + zoom + ")",
                          opacity,
                          filter: fx
                            ? "brightness(" +
                              fx.brightness +
                              ") contrast(" +
                              fx.contrast +
                              ") saturate(" +
                              fx.saturation +
                              ")"
                            : undefined,
                        }}
                      />
                    )}
                  </div>
                ) : active?.gap && !source ? (
                  <div className="gap-preview" />
                ) : (
                  <div className="empty">{t("Your preview appears here")}</div>
                )}
                {transition?.wash && (
                  <div
                    aria-hidden="true"
                    style={{
                      position: "absolute",
                      top: 0,
                      left: 0,
                      width: "100%",
                      height: project.layout === "stacked" ? "50%" : "100%",
                      pointerEvents: "none",
                      background: transition.wash.color,
                      opacity: transition.wash.opacity,
                      zIndex: 1,
                    }}
                  />
                )}
                {!source &&
                  !trackHidden(project, "support") &&
                  project.layout === "stacked" &&
                  support &&
                  supportAsset && (
                    <SupportingPreview
                      key={support.id}
                      layer={support}
                      asset={supportAsset}
                      frame={frame}
                      playing={playing}
                      fps={project.fps}
                      onSelect={() => {
                        setPlaying(false);
                        setFocusedCaption(null);
                        setFocusedVideo(null);
                        setEditingLayer(support.id);
                        setSelected(null);
                        setSelectedClips([]);
                      }}
                    />
                  )}
                {!source &&
                  [...(project.videoLayers ?? [])]
                    .sort((a, b) => a.track - b.track)
                    .filter(
                      (l) =>
                        frame >= l.startFrame &&
                        frame < l.startFrame + l.frames,
                    )
                    .map((l) => {
                      const a = project.assets.find((x) => x.id === l.assetId);
                      return a ? (
                        <VideoLayerPreview
                          key={l.id}
                          layer={l}
                          asset={a}
                          frame={frame}
                          fps={project.fps}
                          playing={playing}
                          hidden={trackHidden(project, `video:${l.track}`)}
                          muted={trackMuted(project, `video:${l.track}`)}
                          selected={focusedVideo === l.id}
                          onSelect={() => {
                            setPlaying(false);
                            setFocusedCaption(null);
                            setFocusedVideo(l.id);
                            setEditingLayer(null);
                            setSelected(null);
                            setSelectedClips([]);
                          }}
                        />
                      ) : null;
                    })}
                {!source &&
                  !trackHidden(project, "graphics") &&
                  (project.graphics ?? []).map((g) => (
                    <MotionGraphicPreview
                      key={g.id}
                      graphic={g}
                      frame={frame}
                      fps={project.fps}
                      width={project.width}
                      height={project.height}
                      selected={editingGraphic === g.id}
                      onDesignChange={(design) =>
                        edit({
                          type: "updateGraphic",
                          layerId: g.id,
                          graphic: { design },
                        })
                      }
                      onSelect={() => selectGraphic(g.id, g.startFrame)}
                    />
                  ))}
                {!source && !trackHidden(project, "caption") && caption && (
                  <CaptionPreview
                    caption={caption}
                    frame={frame}
                    width={project.width}
                    height={project.height}
                    fps={project.fps}
                    styleOverride={
                      captionDraft?.id === caption.id
                        ? captionDraft.style
                        : undefined
                    }
                    textOverride={
                      captionDraft?.id === caption.id
                        ? captionDraft.text
                        : undefined
                    }
                    speakerOverride={
                      captionDraft?.id === caption.id
                        ? captionDraft.speaker
                        : undefined
                    }
                    selected={focusedCaption === caption.id}
                    onSelect={() => {
                      setPlaying(false);
                      setSource(null);
                      setFocusedCaption(caption.id);
                      setFocusedVideo(null);
                      setEditingLayer(null);
                      setSelected(null);
                      setSelectedClips([]);
                    }}
                    onStyleChange={(style) => {
                      try {
                        edit({
                          type: "updateLayer",
                          layerId: caption.id,
                          style,
                        });
                      } catch (e) {
                        setNotice(String(e));
                      }
                    }}
                  />
                )}
                {!source &&
                  !trackMuted(project, "audio") &&
                  (project.audio ?? [])
                    .filter(
                      (a) =>
                        frame >= a.startFrame &&
                        frame < a.startFrame + a.frames,
                    )
                    .map((a) => {
                      const asset = project.assets.find(
                        (x) => x.id === a.assetId,
                      );
                      return asset ? (
                        <AudioLayerPreview
                          key={a.id}
                          asset={asset}
                          layer={a}
                          frame={frame}
                          playing={playing}
                          fps={project.fps}
                        />
                      ) : null;
                    })}
              </div>
            </div>
            <div className="transport">
              <Button
                title={t("Go to beginning")}
                aria-label={t("Go to beginning")}
                onClick={() => seek(0)}
              >
                <ActionIcon action="Go to beginning" />
              </Button>
              <Button
                title={t(playing ? "Pause" : "Play timeline")}
                className="primary"
                disabled={!total}
                onClick={toggle}
              >
                <ActionIcon action={playing ? "Pause" : "Play timeline"} />
                {t(playing ? "Pause" : "Play timeline")}
              </Button>
              <Input
                aria-label={t("Timeline playhead")}
                type="range"
                min={0}
                max={Math.max(1, total - 1)}
                value={frame}
                onChange={(e) => seek(Number(e.target.value))}
              />
              <span className="time">{time(frame, project.fps)}</span>
            </div>
          </section>
          <PanelSplitter
            label={t("Inspector width")}
            value={inspectorWidth}
            min={150}
            max={Math.min(
              440,
              workspaceWidth -
                splitSpace -
                previewMin -
                libraryWidth -
                assistantWidth,
            )}
            direction={-1}
            onChange={(inspector) =>
              setPanelWidths((p) => ({ ...p, inspector }))
            }
            onReset={() => setPanelWidths((p) => ({ ...p, inspector: 210 }))}
          />
          <aside className="inspector">
            <div className="section-head">
              <div>
                <small>03 / {t("Settings")}</small>
                <h2>
                  {t(
                    focusedText
                      ? "Caption"
                      : focusedVideoLayer
                        ? "Video layer"
                        : focusedOther
                          ? "Edit layer"
                          : "Clip details",
                  )}
                </h2>
              </div>
            </div>
            {selectedClips.length > 1 &&
              !focusedText &&
              !focusedVideoLayer &&
              !focusedOther && (
                <div className="layer-controls">
                  <strong>
                    {selectedClips.length} {t("Clips")}
                  </strong>
                  <Button
                    title={t("Mute selected")}
                    onClick={() => {
                      try {
                        const actions = project.clips
                          .filter(
                            (c) => selectedClips.includes(c.id) && !c.muted,
                          )
                          .map((c) => ({
                            type: "mute" as const,
                            clipId: c.id,
                          }));
                        if (actions.length) edit({ type: "batch", actions });
                      } catch (e) {
                        setNotice(String(e));
                      }
                    }}
                  >
                    <ActionIcon action="Mute selected" /> {t("Mute selected")}
                  </Button>
                  <Button
                    title={t("Ripple delete selected")}
                    onClick={() => {
                      try {
                        let next = current.current;
                        const ranges = project.clips
                          .map((c, i) => ({
                            id: c.id,
                            start: starts[i],
                            end: starts[i] + c.frames,
                          }))
                          .filter((r) => selectedClips.includes(r.id))
                          .reverse();
                        for (const r of ranges)
                          next = rippleDelete(next, r.start, r.end);
                        commit(next);
                        setSelected(null);
                        setSelectedClips([]);
                        setPlaying(false);
                        log("timeline · delete selected");
                      } catch (e) {
                        setNotice(String(e));
                      }
                    }}
                  >
                    <ActionIcon action="Ripple delete selected" />{" "}
                    {t("Ripple delete selected")}
                  </Button>
                </div>
              )}
            {editingGraphic !== undefined ? (
              <MotionGraphicsEditor
                key={editingGraphic ?? "new"}
                graphic={project.graphics?.find((g) => g.id === editingGraphic)}
                frame={frame}
                total={total}
                fps={project.fps}
                initialText={graphicInitialText}
                onApply={(action) => {
                  const next = edit(action);
                  if (action.type === "graphic") {
                    const created = next.graphics?.at(-1);
                    if (created) setEditingGraphic(created.id);
                  }
                }}
                onClose={() => setEditingGraphic(undefined)}
                t={t}
              />
            ) : focusedText ? (
              <>
                <CaptionInspector
                  key={focusedText.id}
                  caption={focusedText}
                  fps={project.fps}
                  onPreviewChange={(style, text, speaker) =>
                    setCaptionDraft({
                      id: focusedText.id,
                      style,
                      text,
                      speaker,
                    })
                  }
                  onApply={(action) => {
                    edit(action);
                    setCaptionDraft(null);
                  }}
                  t={t}
                />
                <Button
                  title={t("Remove")}
                  onClick={() => {
                    try {
                      edit({ type: "removeLayer", layerId: focusedText.id });
                      setFocusedCaption(null);
                    } catch (e) {
                      setNotice(String(e));
                    }
                  }}
                >
                  <ActionIcon action="Remove" /> {t("Remove")}
                </Button>
                <Button
                  title={t("Close")}
                  onClick={() => setFocusedCaption(null)}
                >
                  <ActionIcon action="Close" /> {t("Close")}
                </Button>
              </>
            ) : focusedVideoLayer ? (
              <VideoLayerEditor
                key={focusedVideoLayer.id}
                project={project}
                id={focusedVideoLayer.id}
                frame={frame}
                onApply={edit}
                onClose={() => setFocusedVideo(null)}
                t={t}
                inline
              />
            ) : focusedOther && editingLayer ? (
              <LayerEditor
                key={editingLayer}
                project={project}
                id={editingLayer}
                frame={frame}
                onApply={edit}
                onClose={() => setEditingLayer(null)}
                t={t}
                inline
              />
            ) : (
              <>
                {clip?.gap ? (
                  <form
                    key={clip.id + ":" + clip.frames}
                    onSubmit={(e) => {
                      e.preventDefault();
                      const f = new FormData(e.currentTarget);
                      try {
                        edit({
                          type: "trim",
                          clipId: clip.id,
                          frames: Number(f.get("frames")),
                        });
                      } catch (err) {
                        setNotice(String(err));
                      }
                    }}
                  >
                    <label>
                      {t("Duration (frames)")}
                      <Input
                        name="frames"
                        type="number"
                        min={1}
                        max={project.fps * 86400}
                        defaultValue={clip.frames}
                        required
                      />
                    </label>
                    <Button title={t("Apply trim")} className="primary">
                      <ActionIcon action="Apply trim" /> {t("Apply trim")}
                    </Button>
                    <Button
                      title={t("Split at playhead")}
                      type="button"
                      onClick={split}
                    >
                      <ActionIcon action="Split at playhead" />{" "}
                      {t("Split at playhead")}
                    </Button>
                    <Button
                      title={t("Remove")}
                      type="button"
                      onClick={() => {
                        try {
                          edit({ type: "remove", clipId: clip.id });
                          setSelected(null);
                          setSelectedClips([]);
                        } catch (e) {
                          setNotice(String(e));
                        }
                      }}
                    >
                      <ActionIcon action="Remove" /> {t("Remove")}
                    </Button>
                  </form>
                ) : clip ? (
                  <form
                    key={clip.id + ":" + clip.inFrame + ":" + clip.frames}
                    onSubmit={(e) => {
                      e.preventDefault();
                      const data = new FormData(e.currentTarget);
                      try {
                        edit({
                          type: "trim",
                          clipId: clip.id,
                          inFrame: Number(data.get("in")),
                          frames: Number(data.get("frames")),
                        });
                        setNotice(t("Trim applied."));
                      } catch (err) {
                        setNotice(String(err));
                      }
                    }}
                  >
                    <label>
                      {t("Source in (frames)")}
                      <Input
                        name="in"
                        type="number"
                        min={0}
                        required
                        defaultValue={clip.inFrame}
                      />
                    </label>
                    <label>
                      {t("Duration (frames)")}
                      <Input
                        name="frames"
                        type="number"
                        min={1}
                        required
                        defaultValue={clip.frames}
                      />
                    </label>
                    <Button title={t("Apply trim")} className="primary">
                      <ActionIcon action="Apply trim" /> {t("Apply trim")}
                    </Button>
                    <Button
                      type="button"
                      onClick={() => edit({ type: "mute", clipId: clip.id })}
                    >
                      {t(clip.muted ? "Unmute" : "Mute")}
                    </Button>
                    <Button
                      title={t("Split at playhead")}
                      type="button"
                      onClick={split}
                    >
                      <ActionIcon action="Split at playhead" />{" "}
                      {t("Split at playhead")}
                    </Button>
                    <label>
                      {t("Speed")}
                      <Select
                        disabled={!!clip.speedRamp}
                        value={clip.speed ?? 1}
                        onChange={(e) => {
                          try {
                            edit({
                              type: "speed",
                              clipId: clip.id,
                              speed: Number(e.target.value),
                            });
                            setPlaying(false);
                            seek(
                              starts[
                                project.clips.findIndex((c) => c.id === clip.id)
                              ] ?? 0,
                            );
                          } catch (err) {
                            setNotice(String(err));
                          }
                        }}
                      >
                        {[0.25, 0.5, 0.75, 1, 1.25, 1.5, 2, 3, 4].map((n) => (
                          <option key={n} value={n}>
                            {n}×
                          </option>
                        ))}
                      </Select>
                    </label>
                    <Button
                      type="button"
                      disabled={
                        reframing ||
                        project.assets.find((a) => a.id === clip.assetId)
                          ?.kind !== "video"
                      }
                      onClick={() =>
                        void guard(async () => {
                          const snapshot = current.current;
                          setReframing(true);
                          log("reframe · started");
                          try {
                            const points = await window.studio.analyzeReframe(
                              snapshot,
                              clip.id,
                            );
                            if (current.current !== snapshot)
                              throw Error(
                                t("Project changed during processing."),
                              );
                            edit({
                              type: "reframe",
                              clipId: clip.id,
                              reframe: points,
                            });
                            log("reframe · applied");
                          } finally {
                            setReframing(false);
                          }
                        })
                      }
                    >
                      {t(reframing ? "Analyzing…" : "Auto reframe")}
                    </Button>
                    {clip.reframe && (
                      <Button
                        title={t("Clear reframe")}
                        type="button"
                        onClick={() =>
                          edit({ type: "reframe", clipId: clip.id })
                        }
                      >
                        <ActionIcon action="Clear reframe" />{" "}
                        {t("Clear reframe")}
                      </Button>
                    )}
                    <Button
                      type="button"
                      disabled={
                        transcribing ||
                        !project.assets.find((a) => a.id === clip.assetId)
                          ?.hasAudio
                      }
                      onClick={() =>
                        void guard(async () => {
                          const snapshot = current.current;
                          setTranscribing(true);
                          log("transcription · started");
                          try {
                            const segments = await window.studio.transcribe(
                              snapshot,
                              clip.id,
                            );
                            if (current.current !== snapshot)
                              throw Error(
                                t("Project changed during processing."),
                              );
                            let next = snapshot;
                            for (const seg of segments) {
                              if (
                                (next.captions ?? []).some(
                                  (c) =>
                                    c.startFrame <
                                      seg.startFrame + seg.frames &&
                                    seg.startFrame < c.startFrame + c.frames,
                                )
                              )
                                throw Error(t("Caption range already exists."));
                              next = apply(next, { type: "caption", ...seg });
                            }
                            if (next !== snapshot) commit(next);
                            log("transcription · " + segments.length);
                          } finally {
                            setTranscribing(false);
                          }
                        })
                      }
                    >
                      {t(transcribing ? "Transcribing…" : "Transcribe clip")}
                    </Button>
                    <Button
                      title={t("Transcript editor")}
                      type="button"
                      disabled={
                        !project.assets.find((a) => a.id === clip.assetId)
                          ?.hasAudio
                      }
                      onClick={() => setTranscriptClip(clip.id)}
                    >
                      <ActionIcon action="Transcript editor" />{" "}
                      {t("Transcript editor")}
                    </Button>
                    <Button
                      title={t("Remove")}
                      type="button"
                      onClick={() => {
                        try {
                          edit({ type: "remove", clipId: clip.id });
                          setSelected(null);
                          setSelectedClips([]);
                          setPlaying(false);
                          setSource(null);
                        } catch (e) {
                          setNotice(String(e));
                        }
                      }}
                    >
                      <ActionIcon action="Remove" /> {t("Remove")}
                    </Button>
                  </form>
                ) : (
                  <p className="muted">
                    {t("Select a timeline clip to edit its duration.")}
                  </p>
                )}
                {clip &&
                  !clip.gap &&
                  project.assets.find((a) => a.id === clip.assetId)
                    ?.hasAudio && (
                    <ClipAudioEditor
                      key={
                        clip.id +
                        JSON.stringify([
                          clip.volume,
                          clip.gainKeys,
                          clip.frames,
                        ])
                      }
                      clip={clip}
                      localFrame={
                        frame -
                        (starts[
                          project.clips.findIndex((c) => c.id === clip.id)
                        ] ?? 0)
                      }
                      onApply={edit}
                      t={t}
                    />
                  )}
                {clip && !clip.gap && (
                  <details className="effects-panel">
                    <summary title={t("Speed ramp")}>
                      <ActionIcon action="Speed ramp" /> {t("Speed ramp")}
                    </summary>
                    <SpeedRampEditor
                      key={
                        clip.id +
                        JSON.stringify(clip.speedRamp) +
                        ":" +
                        clip.frames
                      }
                      clip={clip}
                      fps={project.fps}
                      maxSourceFrames={mediaFrameLimit(
                        project.assets.find((a) => a.id === clip.assetId),
                        project.fps,
                      )}
                      t={t}
                      onApply={(speedRamp) => {
                        edit({ type: "speedRamp", clipId: clip.id, speedRamp });
                        setPlaying(false);
                        seek(
                          starts[
                            project.clips.findIndex((c) => c.id === clip.id)
                          ] ?? 0,
                        );
                      }}
                    />
                  </details>
                )}
                {clip &&
                  !clip.gap &&
                  project.clips.findIndex((c) => c.id === clip.id) > 0 && (
                    <details className="effects-panel">
                      <summary title={t("Transition")}>
                        <ActionIcon action="Transition" /> {t("Transition")}
                      </summary>
                      <TransitionEditor
                        key={clip.id + JSON.stringify(clip.transition)}
                        transition={clip.transition}
                        frames={clip.frames}
                        fps={project.fps}
                        t={t}
                        onApply={(transition) => {
                          edit({
                            type: "transition",
                            clipId: clip.id,
                            transition,
                          });
                        }}
                      />
                    </details>
                  )}
                {clip && !clip.gap && (
                  <details className="effects-panel">
                    <summary title={t("Clip effects")}>
                      <ActionIcon action="Clip effects" /> {t("Clip effects")}
                    </summary>
                    <EffectsEditor
                      clip={clip}
                      t={t}
                      onApply={(effects) => {
                        try {
                          edit({ type: "effects", clipId: clip.id, effects });
                        } catch (e) {
                          setNotice(String(e));
                        }
                      }}
                    />
                  </details>
                )}
                {clip && !clip.gap && (
                  <details className="effects-panel">
                    <summary title={t("Visual looks")}>
                      <ActionIcon action="Visual looks" /> {t("Visual looks")}
                    </summary>
                    <VisualLooksEditor
                      key={clip.id + JSON.stringify(clip.looks)}
                      value={clip.looks ?? []}
                      t={t}
                      onApply={(looks) => {
                        try {
                          edit({ type: "looks", clipId: clip.id, looks });
                        } catch (e) {
                          setNotice(String(e));
                        }
                      }}
                    />
                  </details>
                )}
                <div className="layer-controls">
                  <FlyoutMenu
                    label={
                      <summary title={t("Insert")}>
                        <ActionIcon action="Add" />
                        {t("Insert")}
                      </summary>
                    }
                  >
                    <Button
                      title={t("Text")}
                      disabled={!total}
                      onClick={() => {
                        setGraphicInitialText("");
                        setEditingGraphic(null);
                      }}
                    >
                      <ActionIcon action="Text" />
                      {t("Text")}
                    </Button>
                    <Button
                      title={t("Caption")}
                      disabled={!total}
                      onClick={() => setCaptionCreateOpen(true)}
                    >
                      <ActionIcon action="Caption" />
                      {t("Caption")}
                    </Button>
                    <Button
                      title={t("Sticker")}
                      disabled={!total}
                      onClick={() => setEditingVideo(null)}
                    >
                      <ActionIcon action="Sticker" />
                      {t("Sticker")}
                    </Button>
                    <Button
                      title={t("Emoji")}
                      disabled={!total}
                      onClick={() => {
                        setGraphicInitialText("✨");
                        setEditingGraphic(null);
                      }}
                    >
                      <ActionIcon action="Emoji" />
                      {t("Emoji")}
                    </Button>
                  </FlyoutMenu>
                  <Button
                    title={
                      project.overlays?.length
                        ? t(
                            "Remove supporting footage before switching to landscape.",
                          )
                        : undefined
                    }
                    disabled={
                      project.layout === "stacked" && !!project.overlays?.length
                    }
                    onClick={() => {
                      try {
                        edit({
                          type: "layout",
                          layout:
                            project.layout === "stacked" ? "fit" : "stacked",
                        });
                      } catch (e) {
                        setNotice(String(e));
                      }
                    }}
                  >
                    {t(
                      project.layout === "stacked"
                        ? "Use landscape"
                        : "Use vertical stack",
                    )}
                  </Button>
                  {[
                    ...(project.overlays ?? []).map((o) => ({
                      id: o.id,
                      label:
                        t("Supporting footage") +
                        " · " +
                        (o.startFrame / project.fps).toFixed(2) +
                        "s",
                    })),
                    ...(project.audio ?? []).map((a) => ({
                      id: a.id,
                      label:
                        t("Audio layer") +
                        " · " +
                        (a.startFrame / project.fps).toFixed(2) +
                        "s",
                    })),
                    ...(project.captions ?? []).map((c) => ({
                      id: c.id,
                      label: c.text,
                    })),
                  ].map((l) => (
                    <div className="layer-row" key={l.id}>
                      <Button
                        className="layer-name"
                        onClick={() => {
                          setFocusedVideo(null);
                          if (project.captions?.some((c) => c.id === l.id)) {
                            setEditingLayer(null);
                            setFocusedCaption(l.id);
                          } else {
                            setFocusedCaption(null);
                            setEditingLayer(l.id);
                          }
                        }}
                      >
                        {l.label}
                      </Button>
                      <Button
                        title={t("Remove layer")}
                        onClick={() => {
                          try {
                            edit({ type: "removeLayer", layerId: l.id });
                          } catch (e) {
                            setNotice(String(e));
                          }
                        }}
                      >
                        ×
                      </Button>
                    </div>
                  ))}
                </div>
                <p className="muted">
                  {project.width} × {project.height} · {project.fps} fps
                </p>
              </>
            )}
          </aside>
          <div
            className="assistant-divider"
            inert={!assistantOpen}
            aria-hidden={!assistantOpen}
          >
            <PanelSplitter
              label={t("Assistant width")}
              value={assistantWidth}
              min={180}
              max={Math.min(
                560,
                workspaceWidth -
                  splitSpace -
                  previewMin -
                  libraryWidth -
                  inspectorWidth,
              )}
              direction={-1}
              onChange={(assistant) =>
                setPanelWidths((p) => ({ ...p, assistant }))
              }
              onReset={() => setPanelWidths((p) => ({ ...p, assistant: 260 }))}
            />
          </div>
          <div
            className="assistant-slot"
            inert={!assistantOpen}
            aria-hidden={!assistantOpen}
          >
            <AssistantPanel
              project={project}
              tools={assistantTools}
              selected={selected}
              frame={frame}
              skillIds={skillIds}
              key={project.id+':'+project.activeSequenceId}
              onApply={(action,base,at) => {
                if(current.current!==base)throw Error(t('Timeline changed. Request a fresh edit.'));
                const target=frameOf(base,action,at);
                edit(action);
                seekCommand.current(target);
                setPage("editor");
              }}
              onTask={(status,message,progress)=>{
                setAgentTask({status,message,progress});
                log('agent · '+status+' · '+message);
              }}
              onLog={log}
              onClose={() => {
                log("panel · assistant closed");
                setAssistantOpen(false);
              }}
              t={t}
            />
          </div>
        </main>
        <TimelineDivider
          height={actualTimelineHeight}
          min={150}
          max={maxTimelineHeight}
          onChange={setTimelineHeight}
          onReset={() => setTimelineHeight(260)}
          label={t("Timeline height")}
        />
        <section
          className="timeline"
          style={{ height: actualTimelineHeight }}
          data-revision={revision}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            const id = e.dataTransfer.getData("application/x-aep-asset");
            if (id) add(id);
          }}
        >
          <div className="section-head">
            <div>
              <small>04 / {t("Sequence")}</small>
              <h2>{t("Timeline")}</h2>
            </div>
            <Button
              title={t("Gap")}
              type="button"
              onClick={() => {
                try {
                  const index = selected
                    ? project.clips.findIndex((c) => c.id === selected) + 1
                    : project.clips.length;
                  const next = edit({
                    type: "addGap",
                    index,
                    frames: project.fps * 2,
                  });
                  const id = next.clips[index]?.id ?? null;
                  setSelected(id);
                  setSelectedClips(id ? [id] : []);
                  setPlaying(false);
                  setSource(null);
                } catch (e) {
                  setNotice(String(e));
                }
              }}
            >
              <ActionIcon action="Gap" /> {t("Gap")}
            </Button>
            <TimelineRange
              key={project.id}
              frame={frame}
              fps={project.fps}
              total={total}
              markers={project.markers ?? []}
              onChangeMarkers={(markers) => {
                edit({ type: "markers", markers });
              }}
              onSeek={seek}
              t={t}
              onRippleDelete={(start, end) => {
                const next = rippleDelete(current.current, start, end);
                commit(next);
                setPlaying(false);
                setFocusedCaption(null);
                seek(start);
                log("timeline · ripple delete");
              }}
            />
            <Button
              title={t("Snapping")}
              type="button"
              aria-pressed={snapping}
              onClick={() => setSnapping((v) => !v)}
            >
              <ActionIcon action="Snapping" /> {t("Snapping")}
            </Button>
            <Button
              title={t("Timeline display")}
              type="button"
              aria-label={t("Timeline display")}
              onClick={(e) => {
                const r = e.currentTarget.getBoundingClientRect();
                setTimelineMenu({
                  x: r.left,
                  y: r.bottom,
                  id: null,
                  frame,
                  display: true,
                });
              }}
            >
              <ActionIcon action="Timeline display" /> {t("Timeline display")}
            </Button>
            <TimelineZoom value={timelineZoom} onChange={zoomTimeline} t={t} />
            <span className="time">{time(total, project.fps)}</span>
          </div>
          <SequenceTabs
            project={project}
            t={t}
            onCreate={(name, duplicate) =>
              changeSequence(createSequence(current.current, name, duplicate))
            }
            onSwitch={(id) =>
              changeSequence(switchSequence(current.current, id))
            }
            onRemove={(id) => {
              try {
                changeSequence(removeSequence(current.current, id));
              } catch (e) {
                setNotice(String(e));
              }
            }}
            onRename={(id, name) => {
              try {
                changeSequence(renameSequence(current.current, id, name));
              } catch (e) {
                setNotice(String(e));
              }
            }}
          />
          <div
            className="track-scroll"
            ref={trackScroll}
            onContextMenu={(e) => {
              e.preventDefault();
              const target = (e.target as HTMLElement).closest<HTMLElement>(
                "[data-timeline-item]",
              );
              const track =
                e.currentTarget.querySelector<HTMLElement>(".track");
              if (!track) return;
              const clicked = Math.max(
                0,
                Math.min(
                  Math.max(0, total - 1),
                  Math.floor(
                    (e.clientX - track.getBoundingClientRect().left) / scale,
                  ),
                ),
              );
              setTimelineMenu({
                x: e.clientX,
                y: e.clientY,
                id: target?.dataset.timelineItem ?? null,
                frame: clicked,
              });
            }}
          >
            <div
              className={
                "track " +
                (timelineDisplay.tracks !== false ? "with-track-labels" : "")
              }
              style={{ minWidth: Math.max(700, total * scale + 70) }}
            >
              <TimelineRuler
                frame={frame}
                total={total}
                fps={project.fps}
                scale={scale}
                width={Math.max(700, total * scale + 70)}
                onSeek={seek}
                label={t("Timeline playhead")}
                onScrubStart={beginScrub}
                onScrubEnd={endScrub}
              />
              <div className="clips">
                {trackHead("main", t("Main video"))}
                {project.clips.map((c, i) => (
                  <TimelineClip
                    key={c.id}
                    clip={c}
                    asset={project.assets.find((a) => a.id === c.assetId)}
                    fps={project.fps}
                    name={
                      c.gap
                        ? t("Gap")
                        : (project.assets.find((a) => a.id === c.assetId)
                            ?.name ?? "")
                    }
                    showLabel={timelineDisplay.labels !== false}
                    showThumbnails={timelineDisplay.thumbnails !== false}
                    scale={scale}
                    trimLabel={t("Apply trim")}
                    maxFrames={
                      c.gap
                        ? project.fps * 86400
                        : mediaFrameLimit(
                            project.assets.find((a) => a.id === c.assetId),
                            project.fps,
                          )
                    }
                    selected={
                      (selectedClips.includes(c.id) || selected === c.id) &&
                      !focusedText &&
                      !focusedVideoLayer &&
                      !focusedOther
                    }
                    onSelect={({ toggle, range }) => {
                      setFocusedCaption(null);
                      setFocusedVideo(null);
                      setEditingLayer(null);
                      if (range && selected) {
                        const anchor = project.clips.findIndex(
                          (x) => x.id === selected,
                        );
                        setSelectedClips(
                          project.clips
                            .slice(Math.min(anchor, i), Math.max(anchor, i) + 1)
                            .map((x) => x.id),
                        );
                      } else if (toggle) {
                        const next = selectedClips.includes(c.id)
                          ? selectedClips.filter((id) => id !== c.id)
                          : [...selectedClips, c.id];
                        setSelectedClips(next);
                        setSelected(next.at(-1) ?? null);
                        seek(starts[i]);
                        return;
                      } else setSelectedClips([c.id]);
                      setSelected(c.id);
                      seek(starts[i]);
                    }}
                    onMove={(id) => {
                      try {
                        edit({ type: "move", clipId: id, index: i });
                      } catch (e) {
                        setNotice(String(e));
                      }
                    }}
                    gapLabel={t("Drop media to fill gap")}
                    onFillGap={(assetId) => {
                      try {
                        edit({ type: "fillGap", clipId: c.id, assetId });
                        setSelected(c.id);
                        setSelectedClips([c.id]);
                        seek(starts[i]);
                      } catch (e) {
                        setNotice(String(e));
                      }
                    }}
                    onTrim={(inFrame, frames) => {
                      try {
                        edit({ type: "trim", clipId: c.id, inFrame, frames });
                        setSelected(c.id);
                        setPlaying(false);
                      } catch (e) {
                        setNotice(String(e));
                      }
                    }}
                  />
                ))}
                {!project.clips.length && (
                  <span className="drop-hint">
                    {t("Drop a video here or use + on the media shelf")}
                  </span>
                )}
              </div>
              {[
                ...(project.overlays ?? []).map((l) => ({
                  ...l,
                  label: t("Supporting footage"),
                  trackId: "support" as const,
                })),
                ...(project.audio ?? []).map((l) => ({
                  ...l,
                  label: t("Audio layer"),
                  trackId: "audio" as const,
                })),
                ...(project.captions ?? []).map((l) => ({
                  ...l,
                  label: l.text,
                  trackId: "caption" as const,
                })),
              ].map((l) => (
                <div className="layer-track" key={l.id}>
                  {trackHead(
                    l.trackId,
                    l.trackId === "caption" ? t("Caption") : l.label,
                  )}
                  <TimelineLayerClip
                    itemId={l.id}
                    selected={focusedCaption === l.id || editingLayer === l.id}
                    showLabel={timelineDisplay.labels !== false}
                    showThumbnails={timelineDisplay.thumbnails !== false}
                    showWaveforms={timelineDisplay.waveforms !== false}
                    range={l}
                    total={total}
                    scale={scale}
                    fps={project.fps}
                    label={l.label}
                    snap={snap(l.id, scale)}
                    audioAsset={
                      "volume" in l
                        ? project.assets.find((a) => a.id === l.assetId)
                        : undefined
                    }
                    asset={
                      "assetId" in l && !("volume" in l)
                        ? project.assets.find((a) => a.id === l.assetId)
                        : undefined
                    }
                    onSelect={() => {
                      seek(l.startFrame);
                      setFocusedVideo(null);
                      if (project.captions?.some((c) => c.id === l.id)) {
                        setEditingLayer(null);
                        setFocusedCaption(l.id);
                      } else {
                        setFocusedCaption(null);
                        setEditingLayer(l.id);
                      }
                    }}
                    onChange={(r) => {
                      try {
                        edit({ type: "updateLayer", layerId: l.id, ...r });
                      } catch (e) {
                        setNotice(String(e));
                      }
                    }}
                  />
                </div>
              ))}
              {Array.from(
                new Set((project.videoLayers ?? []).map((l) => l.track)),
              )
                .sort((a, b) => b - a)
                .map((track) => (
                  <div className="layer-track video-track" key={track}>
                    {trackHead(`video:${track}`, `V${track + 1}`)}
                    {(project.videoLayers ?? [])
                      .filter((l) => l.track === track)
                      .map((l) => (
                        <TimelineLayerClip
                          key={l.id}
                          itemId={l.id}
                          showLabel={timelineDisplay.labels !== false}
                          showThumbnails={timelineDisplay.thumbnails !== false}
                          range={l}
                          total={total}
                          scale={scale}
                          fps={project.fps}
                          snap={snap(l.id, scale)}
                          asset={project.assets.find((a) => a.id === l.assetId)}
                          label={
                            "V" +
                            (track + 1) +
                            " · " +
                            (project.assets.find((a) => a.id === l.assetId)
                              ?.name ?? "")
                          }
                          onSelect={() => {
                            seek(l.startFrame);
                            setFocusedCaption(null);
                            setEditingLayer(null);
                            setFocusedVideo(l.id);
                          }}
                          onChange={(r) => {
                            try {
                              edit({
                                type: "updateVideoLayer",
                                layerId: l.id,
                                ...r,
                              });
                            } catch (e) {
                              setNotice(String(e));
                            }
                          }}
                        />
                      ))}
                  </div>
                ))}
              {total > 0 && (
                <div
                  className="layer-track video-drop-track"
                  onDragOver={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                  }}
                  onDrop={(e) => {
                    const track =
                      Array.from({ length: 16 }, (_, i) => i + 1).find(
                        (n) =>
                          !(project.videoLayers ?? []).some(
                            (l) => l.track === n,
                          ),
                      ) ?? 16;
                    dropOnTrack(e, track);
                  }}
                >
                  <span>{t("Drop media for a new video track")}</span>
                </div>
              )}
              {(project.audio ?? []).length === 0 && total > 0 && (
                <div
                  className="layer-track audio-drop-track"
                  onDragOver={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                  }}
                  onDrop={(e) => dropOnTrack(e, undefined, true)}
                >
                  <span>{t("Drop audio to add a track")}</span>
                </div>
              )}
              {(project.graphics ?? []).map((g) => (
                <div className="layer-track" key={g.id}>
                  {trackHead("graphics", t("Motion graphics"))}
                  <Button
                    className="graphic-timeline-item"
                    data-timeline-item={g.id}
                    aria-pressed={editingGraphic === g.id}
                    title={g.text || t("Motion graphics")}
                    aria-label={g.text || t("Motion graphics")}
                    style={{
                      left: g.startFrame * scale,
                      width: Math.max(12, g.frames * scale),
                    }}
                    onClick={() => selectGraphic(g.id, g.startFrame)}
                  >
                    <span className="graphic-filmstrip" aria-hidden="true">
                      {Array.from(
                        {
                          length: Math.max(
                            1,
                            Math.min(48, Math.ceil((g.frames * scale) / 48)),
                          ),
                        },
                        (_, index) => (
                          <svg
                            key={index}
                            viewBox="0 0 160 90"
                            preserveAspectRatio="none"
                          >
                            <rect width="160" height="90" fill="#121923" />
                            {g.template === "custom" && g.design ? (
                              g.design.elements.map((element, i) => {
                                const x = element.x * 160,
                                  y = element.y * 90,
                                  w = element.width * 160,
                                  h = element.height * 90,
                                  color = graphicElementColor(element.color, g);
                                return element.type === "rect" ? (
                                  <rect
                                    key={i}
                                    x={x}
                                    y={y}
                                    width={w}
                                    height={h}
                                    fill={color}
                                  />
                                ) : (
                                  <text
                                    key={i}
                                    x={
                                      element.align === "center"
                                        ? x + w / 2
                                        : element.align === "right"
                                          ? x + w
                                          : x
                                    }
                                    y={y + h / 2}
                                    dominantBaseline="central"
                                    textAnchor={
                                      element.align === "center"
                                        ? "middle"
                                        : element.align === "right"
                                          ? "end"
                                          : "start"
                                    }
                                    fill={color}
                                    fontSize={(element.fontSize ?? 0.038) * 160}
                                    fontWeight="bold"
                                  >
                                    {graphicElementText(element, g)}
                                  </text>
                                );
                              })
                            ) : (
                              <>
                                <rect
                                  x="8"
                                  y={g.template === "title" ? 32 : 60}
                                  width="144"
                                  height={g.template === "title" ? 24 : 18}
                                  fill={g.color}
                                />
                                <rect
                                  x="8"
                                  y={g.template === "title" ? 32 : 60}
                                  width="3"
                                  height={g.template === "title" ? 24 : 18}
                                  fill={g.accent}
                                />
                                <text
                                  x="16"
                                  y={g.template === "title" ? 48 : 72}
                                  fill="white"
                                  fontSize="11"
                                  fontWeight="bold"
                                >
                                  {g.text}
                                </text>
                              </>
                            )}
                          </svg>
                        ),
                      )}
                    </span>
                    {timelineDisplay.labels !== false && (
                      <span className="graphic-timeline-label">
                        {g.text || t("Motion graphics")}
                      </span>
                    )}
                  </Button>
                </div>
              ))}
              {(project.markers ?? []).map((m) => (
                <Button
                  className="timeline-marker"
                  key={m.id}
                  style={{ left: m.frame * scale }}
                  title={m.label}
                  onClick={() => seek(m.frame)}
                >
                  ◆
                </Button>
              ))}
              {total > 0 && (
                <TimelinePlayhead
                  frame={frame}
                  scale={scale}
                  onSeek={seek}
                  onScrubStart={beginScrub}
                  onScrubEnd={endScrub}
                />
              )}
            </div>
          </div>
        </section>
        {timelineMenu && (
          <TimelineContextMenu
            x={timelineMenu.x}
            y={timelineMenu.y}
            items={menuItems}
            onClose={() => setTimelineMenu(null)}
          />
        )}
        {mediaMenu && menuAsset && (
          <MediaShelfMenu
            x={mediaMenu.x}
            y={mediaMenu.y}
            usage={mediaUsage.get(menuAsset.id) ?? 0}
            onClose={() => setMediaMenu(null)}
            onPreview={() => {
              setPlaying(false);
              setSource(menuAsset.id);
            }}
            onAdd={() => add(menuAsset.id)}
            onSave={() =>
              void guard(async () => {
                await window.studio.addLibrary(menuAsset);
                log("library · saved");
              })
            }
            onCopyPath={() =>
              void guard(async () => {
                await navigator.clipboard.writeText(menuAsset.path);
                setNotice(t("File path copied."));
              })
            }
            onRemove={() =>
              void guard(() => {
                try {
                  edit({ type: "removeAsset", assetId: menuAsset.id });
                  setNotice(t("Media removed from project."));
                } catch (e) {
                  throw Error(t(e instanceof Error ? e.message : String(e)));
                }
              })
            }
            t={t}
          />
        )}
      </div>
      {page === "plugins" && (
        <PresetPluginsDialog
          standalone
          presets={presets}
          project={project}
          clipId={selected}
          frame={frame}
          t={t}
          onInstall={async (json) => {
            await window.studio.installPreset(json);
            setPresets(await window.studio.listPresets());
          }}
          onRemove={async (id) => {
            await window.studio.removePreset(id);
            setPresets(await window.studio.listPresets());
          }}
          onRun={(action) => {
            edit(action);
            setPage("editor");
          }}
          onClose={() => navigate("start")}
        />
      )}
      {page === "skills" && (
        <SkillShelf
          standalone
          skills={skills}
          active={skillIds}
          t={t}
          onClose={() => navigate("start")}
          onToggle={(id) =>
            setSkillIds((old) =>
              old.includes(id)
                ? old.filter((x) => x !== id)
                : [...old, id].slice(0, 5),
            )
          }
          onInstall={async () => {
            await window.studio.importSkill();
            setSkills(await window.studio.listSkills());
          }}
          onRemove={async (id) => {
            await window.studio.removeSkill(id);
            setSkillIds((old) => old.filter((x) => x !== id));
            setSkills(await window.studio.listSkills());
          }}
        />
      )}
      <section
        className={"output-panel " + (outputOpen ? "open" : "closed")}
        aria-label={t("Command log")}
        inert={!outputOpen}
        aria-hidden={!outputOpen}
      >
        <header>
          <b>{t("Command log")}</b>
          <Button title={t("Clear")} onClick={() => setLogs([])}>
            <ActionIcon action="Clear" /> {t("Clear")}
          </Button>
          <Button onClick={() => setOutputOpen(false)}>×</Button>
        </header>
        <div>
          {logs.map((entry, i) => (
            <p key={i}>
              <time>{entry.time}</time> {entry.message}
            </p>
          ))}
        </div>
      </section>
      <footer>
        <Button
          title={t("Command log")}
          onClick={() => setOutputOpen((v) => !v)}
          aria-expanded={outputOpen}
        >
          <ActionIcon action="Tools" />
          {t("Command log")} · {logs.length}
        </Button>
        {agentTask?.status === "running" && (
          <span
            className="agent-task-status planning"
            role="status"
            title={agentTask.message}
          >
            <span className="agent-task-dot" />
            {agentTask.message || t("Agent working")}
            {agentTask.progress === null ? "" : ` · ${agentTask.progress}%`}
          </span>
        )}
        {agentTask && agentTask.status !== "running" && agentTask.message && (
          <span
            className={"agent-task-status " + agentTask.status}
            role="status"
            title={agentTask.message}
          >
            {agentTask.status === "completed"
              ? "✓ "
              : agentTask.status === "error"
                ? "! "
                : ""}
            {agentTask.message}
          </span>
        )}
        <Button
          title={t("Workspace folders")}
          onClick={() => setWorkspaceFoldersOpen(true)}
        >
          <ActionIcon action="Open folder" />
          {t("Workspace folders")}
        </Button>
        {page === "start" && workspacePaths && (
          <span className="workspace-root" title={workspacePaths.projects}>
            <b>{t("Projects folder")}</b>
            <code>{workspacePaths.projects}</code>
          </span>
        )}
        {generationBusy && (
          <Button onClick={() => setGeneratorOpen(true)}>
            {t("Generating…")} {generationProgress}%
          </Button>
        )}
        {folderBusy && (
          <Button
            onClick={() => void guard(() => window.studio.cancelFolderScan())}
          >
            {t("Cancel folder scan")} · {folderProgress.done}/
            {folderProgress.total}
          </Button>
        )}
        <span>
          {!agentTask?.message && (logs.at(-1)?.message ?? t("Offline workspace"))+' · '}
          {t("Local command channel")}
        </span>
      </footer>
      <Presence open={themeOpen}>
        {themeOpen && (
          <ThemeEditor
            themes={customThemes}
            active={theme}
            t={t}
            onClose={() => setThemeOpen(false)}
            onChange={(list, id) => {
              setCustomThemes(list);
              setThemeId(id);
              log("theme · " + id);
            }}
          />
        )}
      </Presence>
      <Presence open={workspaceFoldersOpen}>
        {workspaceFoldersOpen && (
          <WorkspaceFoldersDialog
            onClose={() => setWorkspaceFoldersOpen(false)}
            onActivity={(message) => {
              log(message);
              void window.studio
                .getWorkspaceFolders()
                .then(setWorkspacePaths)
                .catch(() => {});
            }}
            t={t}
          />
        )}
      </Presence>
      <Presence open={settingsOpen}>
        {settingsOpen && (
          <ProjectSettings
            project={project}
            t={t}
            onClose={() => setSettingsOpen(false)}
            onApply={(settings) => {
              const oldFps = current.current.fps;
              setPlaying(false);
              edit({ type: "settings", settings });
              seek(Math.round((frame * settings.fps) / oldFps));
            }}
          />
        )}
      </Presence>
      <Presence open={editingVideo !== undefined}>
        {editingVideo !== undefined && (
          <VideoLayerEditor
            key={editingVideo ?? "new"}
            project={project}
            id={editingVideo}
            frame={frame}
            onApply={edit}
            onClose={() => setEditingVideo(undefined)}
            t={t}
          />
        )}
      </Presence>
      <Presence open={captionCreateOpen}>
        {captionCreateOpen && (
          <CaptionCreateDialog
            frame={frame}
            total={total}
            fps={project.fps}
            onApply={edit}
            onClose={() => setCaptionCreateOpen(false)}
            t={t}
          />
        )}
      </Presence>
      <Presence open={srtOpen}>
        {srtOpen && (
          <SrtImportDialog
            fps={project.fps}
            total={total}
            t={t}
            onClose={() => setSrtOpen(false)}
            onImport={(captions) => {
              const actions = captions.map((c) => ({
                type: "caption" as const,
                ...c,
              }));
              if (actions.length) edit({ type: "batch", actions });
              setSrtOpen(false);
              log("captions · import");
            }}
          />
        )}
      </Presence>
      <Presence open={translationOpen}>
        {translationOpen && (
          <CaptionTranslationDialog
            project={project}
            t={t}
            onApply={edit}
            onClose={() => setTranslationOpen(false)}
          />
        )}
      </Presence>
      <Presence open={soundOpen}>
        {soundOpen && (
          <SoundBrowser
            t={t}
            onClose={() => setSoundOpen(false)}
            onImport={async (asset) => {
              const next = addAsset(current.current, asset);
              await window.studio.registerMedia(next.assets);
              commit(next);
              log("sound · import");
            }}
          />
        )}
      </Presence>
      <Presence open={stylesOpen}>
        {stylesOpen && (
          <CaptionStylesDialog
            project={project}
            t={t}
            onApply={edit}
            onSeek={seek}
            onClose={() => setStylesOpen(false)}
          />
        )}
      </Presence>
      <Presence open={speakersOpen}>
        {speakersOpen && (
          <CaptionSpeakersDialog
            project={project}
            t={t}
            onApply={edit}
            onSeek={seek}
            onClose={() => setSpeakersOpen(false)}
          />
        )}
      </Presence>
      <Presence open={recorderOpen}>
        {recorderOpen && (
          <VoiceRecorder
            t={t}
            onClose={() => setRecorderOpen(false)}
            onImport={(asset) => {
              void guard(async () => {
                const next = addAsset(current.current, asset);
                await window.studio.registerMedia(next.assets);
                commit(next);
                log("voice-over · import");
              });
            }}
          />
        )}
      </Presence>
      <MediaGenerator
        open={generatorOpen}
        t={t}
        onClose={() => setGeneratorOpen(false)}
        onBusyChange={(busy) => {
          setGenerationBusy(busy);
          if (busy) {
            generationProject.current = current.current.id;
            setGenerationProgress(0);
            log("generation · started");
          }
        }}
        onImport={(asset) => {
          void guard(async () => {
            if (generationProject.current !== current.current.id) {
              setNotice(asset.path);
              log("generation · saved " + asset.path);
              return;
            }
            const next = addAsset(current.current, asset);
            await window.studio.registerMedia(next.assets);
            commit(next);
            log("generation · import");
          });
        }}
      />
      <Presence open={audioToolsOpen}>
        {audioToolsOpen && (
          <AudioToolsDialog
            project={project}
            onApply={edit}
            onClose={() => setAudioToolsOpen(false)}
            t={t}
          />
        )}
      </Presence>
      <Presence open={stockOpen}>
        {stockOpen && (
          <StockBrowser
            configured={stockConfigured}
            t={t}
            onClose={() => setStockOpen(false)}
            onConfigure={async (key) => {
              await window.studio.configureStock(key);
              setStockConfigured(true);
            }}
            onSearch={(q, k, p) => window.studio.searchStock(q, k, p)}
            onDownload={async (item) => {
              const asset = await window.studio.downloadStock(
                item.kind,
                item.id,
              );
              const next = addAsset(current.current, asset);
              await window.studio.registerMedia(next.assets);
              commit(next);
              log("stock · " + asset.name);
            }}
            onOpenPage={(url) =>
              void guard(() => window.studio.openStockPage(url))
            }
          />
        )}
      </Presence>
      <Presence open={libraryOpen}>
        {libraryOpen && (
          <LibraryBrowser
            entries={library}
            t={t}
            onClose={() => setLibraryOpen(false)}
            scanning={folderBusy}
            onScan={() => {
              setLibraryOpen(false);
              setFolderBusy(true);
              setFolderProgress({ done: 0, total: 0 });
              void guard(async () => {
                try {
                  const result = await window.studio.scanFolder();
                  if (result) {
                    setLibrary(result.entries);
                    log(
                      "library · folder indexed · " +
                        result.failed +
                        " skipped",
                    );
                  }
                } finally {
                  setFolderBusy(false);
                }
              });
            }}
            renderThumbnail={(a) => <MediaThumbnail asset={a} />}
            onImport={(a) =>
              void guard(async () => {
                const next = addAsset(current.current, a);
                await window.studio.registerMedia(next.assets);
                commit(next);
                log("library · import");
              })
            }
            onUpdate={(id, patch) =>
              void guard(async () =>
                setLibrary(await window.studio.updateLibrary(id, patch)),
              )
            }
            onRemove={(id) =>
              void guard(async () =>
                setLibrary(await window.studio.removeLibrary(id)),
              )
            }
          />
        )}
      </Presence>
      <Presence open={scriptOpen}>
        {scriptOpen && (
          <ScriptCuesDialog
            total={total}
            fps={project.fps}
            startFrame={frame}
            onApply={edit}
            onClose={() => setScriptOpen(false)}
            t={t}
          />
        )}
      </Presence>
      <Presence open={relinkOpen}>
        {relinkOpen && (
          <RelinkDialog
            missing={missing}
            t={t}
            onClose={() => setRelinkOpen(false)}
            onRelink={async (id) => {
              const next = await window.studio.relinkMedia(current.current, id);
              if (!next) return;
              await window.studio.registerMedia(next.assets);
              commit(next);
              setMissing(await window.studio.missingMedia(next));
              log("media · relink");
            }}
          />
        )}
      </Presence>
      <Presence open={audioProcessOpen}>
        {audioProcessOpen && (
          <AudioProcessDialog
            project={project}
            t={t}
            onClose={() => setAudioProcessOpen(false)}
            onImport={(asset) => {
              void guard(async () => {
                const next = addAsset(current.current, asset);
                await window.studio.registerMedia(next.assets);
                commit(next);
                log("audio · processed");
              });
            }}
          />
        )}
      </Presence>
      <Presence open={historyOpen}>
        {historyOpen && (
          <ProjectHistoryDialog
            project={project}
            onRestore={(p) => {
              commit(p);
              void window.studio.registerMedia(p.assets);
              setPlaying(false);
              setSource(null);
              setFrame(0);
              seekFrame.current = 0;
              log("history · restore");
            }}
            onClose={() => setHistoryOpen(false)}
            t={t}
          />
        )}
      </Presence>
      <Presence open={exportHistoryOpen}>
        {exportHistoryOpen && (
          <ExportHistoryDialog
            onClose={() => setExportHistoryOpen(false)}
            onActivity={log}
            t={t}
          />
        )}
      </Presence>
      <Presence open={!!transcriptClip}>
        {transcriptClip && (
          <TranscriptEditor
            project={project}
            clipId={transcriptClip}
            t={t}
            onSeek={seek}
            onClose={() => setTranscriptClip(null)}
            onRippleDelete={(start, end) => {
              commit(rippleDelete(current.current, start, end));
              setTranscriptClip(null);
              setFocusedCaption(null);
              setFocusedVideo(null);
              setEditingLayer(null);
              seek(start);
              log("transcript · ripple delete");
            }}
          />
        )}
      </Presence>
      {page === "tools" && tools && (
        <div className="local-tools-page">
          <form
            className="tool-dialog"
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              void guard(async () => {
                await window.studio.setTools({
                  ffmpeg: String(f.get("ffmpeg")),
                  ffprobe: String(f.get("ffprobe")),
                  llama: String(f.get("llama")),
                  model: String(f.get("model")),
                  whisper: String(f.get("whisper")),
                  whisperModel: String(f.get("whisperModel")),
                  diarizer: String(f.get("diarizer")),
                  diarizerModel: String(f.get("diarizerModel")),
                  generator: String(f.get("generator")),
                });
                const saved = await window.studio.getTools();
                setTools(saved);
                setAssistantTools(saved);
                log("tools · configure");
                setNotice(t("Tool paths saved."));
              });
            }}
          >
            <h2>{t("Local tools")}</h2>
            <p className="muted">
              {t("Leave blank to use executables from PATH.")}
            </p>
            <label>
              {t("FFmpeg executable")}
              <Input name="ffmpeg" defaultValue={tools.ffmpeg} />
            </label>
            <label>
              {t("FFprobe executable")}
              <Input name="ffprobe" defaultValue={tools.ffprobe} />
            </label>
            <label>
              {t("Local LLM executable")}
              <Input name="llama" defaultValue={tools.llama} />
            </label>
            <label>
              {t("Local LLM model")}
              <Input name="model" defaultValue={tools.model} />
            </label>
            <label>
              {t("Whisper executable")}
              <Input name="whisper" defaultValue={tools.whisper} />
            </label>
            <label>
              {t("Whisper model")}
              <Input name="whisperModel" defaultValue={tools.whisperModel} />
            </label>
            <label>
              {t("Speaker diarization executable")}
              <Input name="diarizer" defaultValue={tools.diarizer ?? ""} />
            </label>
            <label>
              {t("Speaker diarization model")}
              <Input
                name="diarizerModel"
                defaultValue={tools.diarizerModel ?? ""}
              />
            </label>
            <label>
              {t("Local generator executable")}
              <Input name="generator" defaultValue={tools.generator} />
            </label>
            <div>
              <Button
                title={t("Workspace folders")}
                type="button"
                onClick={() => setWorkspaceFoldersOpen(true)}
              >
                <ActionIcon action="Open folder" />
                {t("Workspace folders")}
              </Button>
              <Button
                title={t("Cancel")}
                type="button"
                onClick={() => navigate("start")}
              >
                <ActionIcon action="Cancel" /> {t("Cancel")}
              </Button>
              <Button title={t("Save paths")} className="primary">
                <ActionIcon action="Save paths" /> {t("Save paths")}
              </Button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
