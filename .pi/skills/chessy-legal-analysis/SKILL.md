---
name: chessy-legal-analysis
description: Preserves history-aware analysis and rejects stale suggestions. Use when changing move replay, analysis requests, suggestion application or score display.
---

# Chess analysis

Start with [position replay](../../../src/utils/chess/position.ts) and
[useBoardAnalysis](../../../src/hooks/chess/useBoardAnalysis.ts).

- For interactive analysis, use the full UCI line up to the cursor, not FEN alone
  or future redo moves.
  FEN loses repetition history. chess.js owns legal replay from the standard start;
  claimable draws are notices, not forced game endings.
- Keep the interactive request lifecycle in `useBoardAnalysis`. Cancel its exact
  request on position change, blur or background. Reuse completed analysis for the unchanged
  owner on focus/foreground; restart interrupted work. Position, profile and retry
  changes replace ownership. Rename, flip and completion must not restart searches.
- Whole-game review uses [useGameReviewRunner](../../../src/hooks/chess/useGameReviewRunner.ts)
  on a separate focused route, with exclusive engine ownership and no interactive
  controller mounted there. It owns the full saved move line, not the cursor, and
  stops on blur/background; restart only on demand.
- Match board ID, visible-history/cursor key and request ID before using an
  interactive result. Two boards can have the same FEN without sharing an analysis request. Apply
  suggestions with the analyzed identity, not a freshly computed current key.
- Use [explainAnalysis](../../../src/utils/chess/explanations.ts) before both
  displaying and applying a suggestion. It checks legal continuation and best-move
  agreement. Describe observed facts, not invented strategic reasons.
- Scores use the root side to move, not always White. Mate bounds describe the
  evaluation, not numeric inequalities on mate distance; preserve this in formatting.

Validate changed rules and score handling in `src/utils/chess/tests/`; use
[local analysis tests](../../../src/hooks/chess/tests/useBoardAnalysis.test.tsx)
for replacement and cancellation behavior.
