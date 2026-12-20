---
name: local-commands
description: Maintain direct local command control and reversible timeline edits.
---
# Local commands
Use the OS pipe in desktop/pipe.mjs and shared project validation in src/core/project.mjs.
- Prefer local commands. MCP is optional.
- Apply edits through the same undoable commands used by the interface.
- Validate bounds and preserve original media.
- Report activity in the status bar and command log.
- Test command behavior and reject invalid actions.

Agents report live work with `task`, using `status`, `message`, and optional `progress`. Example: `node tools/editor.mjs task '{"status":"running","message":"Adding title animation","progress":35}'`. Finish with `status` set to `completed` or `error`. The footer and command log show the task state.

Use `play` and `pause` for live preview playback. Use `splitter` with `panel` (`library`, `inspector`, `assistant`, or `timeline`) and `value` to resize a panel live. `status` returns task, playback, and panel sizing state.

Create timeline text and captions with `text` and `caption`. Import an image first, then create an image sticker with `sticker` and fields `assetId`, `startFrame`, `frames`, `x`, `y`, and `scale`. These use the same validated edit/history path as the editor. Use `edit` for any other supported project action.


Animated captions use the same caption command and project JSON. Set `style.hyperframes` to the animation settings from `templates/animation/captions/rise.json`. Include the existing caption style fields (fontSize, color, outline, x, y, align, fadeIn, fadeOut). The animation is driven by the timeline playhead, and export uses the local HyperFrames engine under `tools/engines/hyperframes`.
