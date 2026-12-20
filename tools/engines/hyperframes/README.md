# HyperFrames caption engine

Pinned CLI: HyperFrames 0.9.83. The lockfile lives in app/. Chrome Headless Shell and node_modules are locally provisioned and ignored by Git.

The Windows development layout includes browser/chrome-headless-shell-158.0.8127.36-win64. The runner reuses the editor runtime in Node mode. Set AEP_HYPERFRAMES_NODE and AEP_HYPERFRAMES_BROWSER to absolute executable paths when using different runtimes. The editor's configured FFmpeg and FFprobe paths take precedence.

Caption export runs the local CLI with telemetry disabled. It renders a transparent ProRes 4444 layer for compositing. Standalone packaging must provision the same folder under resources/engines/hyperframes.
