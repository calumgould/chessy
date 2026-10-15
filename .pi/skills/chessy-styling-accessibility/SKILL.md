---
name: chessy-styling-accessibility
description: Keep Chessy light and dark UI consistent and accessible. Load for screens, components, colors, layout, icons, or interaction changes.
---

# Chessy styling and accessibility

The shell follows the system color scheme. Paper and React Navigation derive from
`src/theme/theme.ts`; status-bar contrast follows the same scheme.

- Use Paper text and controls, theme colors, and shared spacing/layout tokens.
  Keep the calm neutral/green palette; extend tokens for repeated needs, not one-off values.
- Prefer `StyleSheet` for static layout and themed styles for runtime colors.
- Respect safe areas. Keep text readable on phones and centered at a bounded width
  on tablets. Allow scrolling in landscape, small windows, and large text sizes.
- Keep font scaling enabled. Avoid fixed text heights and color-only meaning.
- Give controls clear accessible names and generous touch targets. Hide decorative
  icons from assistive technology; use a typed wrapper only when real reuse warrants it.
- Use header roles for headings. Check VoiceOver/TalkBack order and contrast in both
  themes. When adding motion, respect reduced motion and avoid blocking input.
- Do not add disabled board buttons, fake engine results, or decorative chessboard
  controls to imply unimplemented features.

Validate changed UI on iOS first, then Android where available; include dark mode,
large text, and a narrow or landscape viewport. Report untested device checks plainly.
