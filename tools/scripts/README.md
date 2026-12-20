# Editor utility scripts

Run from the project root in PowerShell.

| Script | Purpose |
| --- | --- |
| `./tools/scripts/reload-editor.ps1` | Restart the desktop editor. Add `-Build` to build before restarting. |
| `./tools/scripts/check-editor.ps1` | Build and run the tests. Add `-UpdateGraph` to refresh Graphify afterward. |
| `./tools/scripts/update-graph.ps1` | Refresh the local Graphify index. |
| `./tools/scripts/editor-status.ps1` | Get the running editor's status through the local command channel. |
