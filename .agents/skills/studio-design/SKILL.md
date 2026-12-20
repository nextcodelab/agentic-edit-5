---
name: studio-design
description: Design compact, themed Agentic Editor Pro interfaces.
---
# Studio design
Use a VS Code-inspired compact workspace with original Agentic Editor Pro branding.
- Prefer 22–24 px controls, a 32 px title bar and restrained 1 px separators.
- Keep the assistant on the right with a close and reopen control.
- Resolve every UI color through the shared palette in src/theme.ts.
- Offer editable and portable custom themes. Preserve visible keyboard focus.
- Route user-facing labels through src/i18n.ts. Add translations for each supported locale.
- Pair action and menu labels with compact vector icons from the shared ActionIcon component. Give icon-only and labeled controls localized hover tooltips and accessible names.
- Keep rounded controls, menus, cards and dialogs consistent with the compact workspace. Use shared theme tokens for visual states.
- Keep start, editor, plugins, local skills and tools as dedicated workspace views with consistent navigation.
- Surface command activity in the bottom status bar and expandable output panel.
- Verify dark and light themes and narrow desktop layouts.
