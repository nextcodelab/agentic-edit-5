# OpenChatCut capability comparison

Agentic Editor Pro is an independent implementation with its own project format, controls, branding and local command interface. OpenChatCut was used as a reference. This inventory records implemented workflows and remaining differences. It does not establish exact feature parity.

| Area | Implemented in Agentic Editor Pro | Remaining differences |
| --- | --- | --- |
| Workspace | Electron desktop, compact themed icon controls and localized tooltips, editable palettes, resizable panels and timeline, collapsible Assistant, centered recent project cards with rename, duplicate, bundle export and confirmed delete, a Start footer showing the Projects root with separate Assets and Exports details, two local filmstrip sample timelines, six format templates and three editable starter projects, dedicated plugin, skills and local tools pages | Windows desktop smoke tested. macOS interaction and accessibility need dedicated testing. |
| Media | Video and still thumbnail grid, search and type filters, preview on selection including native audio controls, file drop import, drag or add to timeline, recursive folder indexing, library, relinking and non-destructive unused-media cleanup | Pexels and Freesound require user-provided keys and internet. Freesound imports licensed MP3 previews. |
| Timeline | Main track, additional video and audio tracks, captions, graphics, gaps that can be filled by dropping media while preserving timeline duration, snapping, markers, split, trim, ripple delete, context menus, sequence tabs, undo and redo, persistent per-sequence hide/mute/lock controls | Complex combinations and long production projects need further real-world testing. |
| Visual editing | Transform keyframes, fades, speed and speed ramps, transitions, color looks, chroma key, 3D LUTs, auto reframe, custom pixel expressions | Custom effects use a restricted expression language. Arbitrary GLSL and executable effect scripts are not supported. Preview and FFmpeg effects can differ. |
| Graphics | Editable text and shapes, reusable graphic designs, JSON import and export, animation fades | The design format is independent and does not load OpenChatCut templates or Remotion code. |
| Audio | Main clip and layer volume, gain keyframes and fades, waveform, recording, synchronization, processing, video-layer audio, WAV mix export | Microphone permissions and installed FFmpeg affect recording and processing. |
| Captions | SRT import and export, local Whisper transcription, word editing when timestamps exist, manual speaker labels and optional offline diarization adapter, batch styles, local model translation with review | Diarization requires a compatible local adapter and model. Translation quality depends on the configured local model. |
| Automation | Local OS-pipe commands, validated undoable edits, local skills and presets, built-in Assistant and optional local model suggestions | OpenChatCut MCP clients and project files are not directly compatible. |
| Generation | Local adapter protocol for media generation with progress and cancellation | Generation requires an installed compatible adapter and its models. The app does not bundle models. |
| Export | MP4, WAV, SRT, FCPXML and portable project bundles, progress and cancellation, persisted export history with open file and reveal folder actions | FCPXML is an interchange subset and does not convey every track-state setting. Verify effects and timing in the receiving editor. |

## Source organization

- `src/components` contains shared icons and UI primitives.
- `src/features` contains the assistant, audio, captions, graphics, media, projects, extensions, settings, video and timeline feature components.
- `src/core` contains editable project operations and validation. `src/shared` contains common types.
- `desktop` contains Electron IPC, local file access, media processing and offline integrations.

## Verification

Run `npm run build` and `npm test`. Set `AEP_TEST_FFMPEG` and `AEP_TEST_FFPROBE` to executable paths to enable integration tests. After building, run `electron tests/editor-smoke.cjs` with `AEP_TEST_FFMPEG` configured for an isolated desktop preview test.

The automated suite covers editable state, local processing, export, automation, and several preview paths. External services were tested with mocked responses. Live account access and installed generation models require separate verification.
