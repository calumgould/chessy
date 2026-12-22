---
name: chessy-pgn-import
description: Preserves manual PGN import validation and draft safety. Use when changing pasted PGN validation, import drafts or the import sheet.
---

# PGN import

Read [PGN validation](../../../src/utils/chess/game/pgn.ts), [draft ownership](../../../src/hooks/sharing/useImportDraft.ts) and [submission ownership](../../../src/hooks/sharing/useImportSubmission.ts) before changing manual imports.

- Pasted PGN stays a transient draft. Commit only after confirmation through `importPgn`; follow [durable-state guidance](../chessy-durable-state/SKILL.md) for the database command.
- Accept one PGN game through the current parser and preserve its size and move limits. Keep invalid text for correction. PGN headers and comments can contain URLs; do not fetch those links.
- Debounce validation, parse only the latest text and cancel pending work on dismissal, hiding or unmount. Keep player defaults from PGN headers while preserving explicit edits, including empty names.
- Retain drafts after dismissal or failed writes. Clear them only after a successful import. Capture the submitted values once, block repeated submissions and cancel pending submission when hidden, backgrounded or unmounted.
- In [the sheet flow](../../../src/hooks/sharing/useAddBoardFlow.ts), wait for readiness and foreground before presenting. Advance on actual dismissal, not when dismissal is requested, and navigate after a successful import only once the sheet dismisses.

Use [draft tests](../../../src/hooks/sharing/__tests__/useImportDraft.test.tsx) for validation and draft retention, [submission tests](../../../src/hooks/sharing/__tests__/useImportSubmission.test.tsx) for save-once and cancellation, [sheet-flow tests](../../../src/hooks/sharing/__tests__/useAddBoardFlow.test.tsx) for dismissal and presentation gating, and [PGN tests](../../../src/utils/chess/game/__tests__/pgn.test.ts) for parser changes. JavaScript checks do not verify native sheet presentation; report device validation not run.
