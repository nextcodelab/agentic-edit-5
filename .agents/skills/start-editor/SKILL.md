---
name: start-editor
description: Build, open, and inspect Agentic Editor Pro on Windows, including capturing local UI screenshots.
---
# Start Agentic Editor Pro

Use this skill when the user asks to run, open, rebuild, or test the local desktop editor.

## Run the latest code

1. Work from the Agentic Editor Pro project root.
2. Run `npm run build` so TypeScript and the production UI are rebuilt.
3. Run `npm start` from the same project root to open the desktop app.
4. Confirm the Agentic Editor Pro window is visible and responding.
5. Never stop an existing editor window before checking for unsaved work. If an existing window is running, bring it forward or tell the user it may still have the previous build loaded.
6. Keep temporary test data in an isolated profile. Do not alter the user's existing projects while creating a smoke test.

## Inspect the editor UI with a local screenshot

1. From the project root, capture the running editor with `node tools/editor.mjs screenshot`. The default filename includes a timestamp. Reuse the open window. If the editor is closed, launch it with the steps above and retry once it has loaded.
2. Read the JSON response. Pass its absolute `path` to the local `view_image` tool to see the actual pixels. Image-capable models, including GPT-6.2 Astra and GPT-6.2 Sol, can inspect this screenshot directly. The response also includes the image width and height.
3. Describe what you can see and link the saved PNG when sharing findings. Capture a fresh image after a UI change.

This workflow uses the editor’s local command channel and works without ChatGPT Computer Use or MCP. The PNG contains the editor’s rendered content. Native Windows dialogs and other apps are outside the capture.
