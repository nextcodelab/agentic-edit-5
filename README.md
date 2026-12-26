# Agentic Editor Pro

A local-first desktop video editor built with Electron, React, TypeScript and Vite. Projects are editable .aepstudio files that reference media on disk. The editor exposes a local command channel for automation and keeps the source media separate from timeline edits.

## Run locally

Install a current Node.js version compatible with the dependencies and npm, then run

```powershell
npm install
npm run build
npm start
```

Use `npm run dev` for the development workflow. Configure media executables in Tools before using features that require them.

## Editing

- Import local media and preview items from the media shelf. Add or drag media onto the timeline.
- Trim, split, move, mute and remove clips. Use timeline snapping, range selection, gaps, markers and sequence tabs to organize edits.
- Add supporting video, audio and caption layers. Edit clip speed, speed ramps, transforms, keyframes, fades, transitions and visual looks where supported by the selected clip.
- Use the caption tools to import and export SRT, transcribe with a configured local Whisper CLI, and edit transcript segments or words when word timestamps are available. Optional offline speaker identification uses a configured diarization adapter that accepts `--input <wav> --output <json>` and returns a `turns` array; configure its executable and optional model under Tools.
- Use audio tools for waveform inspection, synchronization analysis and processing. Voice recording requires microphone permission.
- Project settings control the name, resolution and frame rate. Changing frame rate rescales timeline positions and durations.
- Timeline zoom changes the view from 25% to 400%. Drag dividers to resize the media shelf, inspector and Assistant panel. Panel widths are stored locally.
- The title bar controls the Assistant panel, theme editor and language. Custom palettes can be imported and exported as JSON. English, Spanish and Tagalog are available. Interface transitions respect reduced-motion preferences.
- Save projects before closing. The project dashboard, history and relinking tools help manage saved projects and missing media.

## Export

Export creates an MP4 with progress reporting using FFmpeg. Export WAV writes stereo 48 kHz PCM audio from the timeline mix. Export SRT writes existing captions to a separate SubRip file. FCPXML and project bundle export are also available. Exports are separate from the editable project; choose a destination with care.

## Local commands

Open the desktop editor first. Commands use a local OS pipe and share the editor's validation and undo history.

The Windows installation also includes `resources\app.asar.unpacked\tools\editor.cmd`. Run it with the same arguments shown below. It uses the installed Electron runtime and needs no separate Node installation.

```powershell
npm run cli -- status
npm run cli -- seek '{"frame":120}'
```

The status response includes project data, the selected clip, playhead frame and active sequence ID. Use the IDs and frame counts from status when constructing edits. The CLI accepts JSON or base64-encoded UTF-8 JSON. PowerShell example

```powershell
$json = '{"action":{"type":"layout","layout":"stacked"}}'
$encoded = [Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes($json))
npm run cli -- edit "base64:$encoded"
```

Commands include status, import, seek, select, sequence and edit. Import takes an absolute path in a JSON object. Edit accepts an action object. The editor rejects invalid actions. The status bar opens the command log. The .agents/skills directory contains local instructions for editing and tools.

## Tools and integrations

Set executable and model paths in Tools. FFmpeg and FFprobe support local media processing and inspection. A whisper.cpp-compatible CLI and model are required for transcription. A llama.cpp-compatible CLI and model enable local Assistant suggestions, which require explicit application. Built-in Assistant commands include /help, /status, /split and /mute.

The editor also provides optional local generation adapters and a Pexels stock browser. Stock search requires a Pexels key and network access. Generation capabilities depend on the configured adapter; local speech and media generation depend on the host and installed tools. Review adapter documentation and verify outputs on your machine. Local editing does not require an API key.

## Build and package

```powershell
npm test
npm run build
npm run package:win
npm run package:mac
```

Windows targets NSIS and AppX. macOS targets DMG and MAS and requires macOS. Configure signing credentials and package identity before distribution. Microsoft Store identity and publisher must match Partner Center. Mac App Store distribution requires appropriate entitlements, provisioning and Apple distribution signing. Direct macOS distribution requires Developer ID signing and notarization. Store submission and certification require separate verification.

The optional FFmpeg integration tests use AEP_TEST_FFMPEG and AEP_TEST_FFPROBE executable paths. Run `npm audit` and `npm audit --omit=dev` before releases. Review dependency, codec and executable licenses before bundling tools.

## Scope

See [OpenChatCut comparison](docs/OPENCHATCUT_COMPARISON.md) for implemented capabilities and remaining differences. This is an independently branded implementation. Feature availability and export fidelity vary by effect, input format and installed tools.
## Additional editing workflows

- Select a main-track clip and open Audio to adjust volume and add gain keyframes or fades. Supporting video layers can also contribute audio.
- Open Editing tools → Caption styles to apply a reusable style to selected captions. Caption speakers assigns speaker labels. Translate captions uses the configured local model and presents changes for review.
- Open Editing tools → Sound library to search Freesound. Configure a key in the dialog or set `FREESOUND_API_KEY` before launch. Check the linked license before importing a preview.
- Add media folders from the media shelf to index local files. Select an item to preview it, then drag or add it to the timeline.
- Use the visual looks editor for built-in effects or custom pixel expressions. For example, set the red expression to `b`, green to `r` and blue to `g` to rotate channels. Expressions support normalized coordinates `x`, `y`, time `t`, channel values and the functions listed in the editor.
- Create reusable text and shape designs in the graphics editor and save or load the design as JSON.

Local tools and models are configured under Editing tools → Tools. See [the capability comparison](docs/OPENCHATCUT_COMPARISON.md) for current limitations and verification steps.

## Editing with Codex CLI or Claude Code

Start the app and open Assistant. Choose a signed-in native CLI, then select a clip and position the playhead. Review edits is the default. Live edit commits a validated batch as one undo step. Ask only allows answers without edits. Changing the project while a proposal is pending makes it stale. Sign in with the CLI outside the editor. Use AEP_CODEX_PATH or AEP_CLAUDE_PATH for a custom executable location.

The chosen provider receives the request, recent conversation, and active timeline metadata including clip names, captions and timing. The planner does not receive source media or local asset paths. Local model uses the separate model configuration in Tools. The footer shows the current operation and target frame. Expand Command log to review activity.

From the source checkout, run these PowerShell examples with the editor open. The first requests a proposal. The second makes a real timeline change.

```powershell
node tools/editor.mjs agent '{"provider":"codex","mode":"review","message":"Suggest a subtle zoom on the selected clip"}'
node tools/editor.mjs agent '{"provider":"codex","mode":"live","message":"Split the selected clip at the playhead"}'
```

Choose provider claude for Claude Code. For deterministic edits use the existing edit, caption, text and sticker commands. A review response includes action and expected project state. Keep both fields when submitting it to edit so stale proposals are rejected.
