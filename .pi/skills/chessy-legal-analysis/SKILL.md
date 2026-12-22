---
name: chessy-legal-analysis
description: Preserves history-aware analysis and review evidence. Use when changing replay, requests, suggestions, game reviews or score display.
---

# Chess analysis

Start with [position replay](../../../src/utils/chess/board/position.ts) and [useBoardAnalysis](../../../src/hooks/chess/useBoardAnalysis.ts).

- For interactive analysis, use the full UCI line up to the cursor, not FEN alone or future redo moves. FEN loses repetition history. chess.js owns legal replay from the standard start; claimable draws are notices, not forced game endings.
- Keep the interactive request lifecycle in `useBoardAnalysis`. Cancel its exact request on position change, blur or background. Reuse completed analysis for the unchanged owner on focus/foreground; restart interrupted work. Board, visible position, profile and retry changes replace ownership. Rename, flip, redo-only edits and search completion must not restart searches.
- Whole-game review uses [useGameReviewRunner](../../../src/hooks/chess/useGameReviewRunner.ts) on a separate focused route, with exclusive engine ownership and no interactive controller mounted there. It owns the full saved move line, not the cursor, and stops on blur/background; restart only on demand.
- Match board ID, visible-history/cursor key and request ID before using an interactive result. Two boards can have the same FEN without sharing an analysis request. Apply suggestions with the analyzed identity, not a freshly computed current key.
- Gate suggestion display and application on [explainAnalysis](../../../src/utils/chess/analysis/explanations.ts). It checks identity, legal continuation and completed best-move agreement. Describe observed facts, not invented strategic reasons.
- Keep raw engine scores relative to the root side to move. The analysis panel and review display use [formatWhiteScore](../../../src/utils/chess/analysis/formatScore.ts) for White POV; converting Black-root scores reverses both the sign and bound. Mate bounds describe the evaluation, not numeric inequalities on mate distance.

Validate changed rules in the [board tests](../../../src/utils/chess/board/__tests__/) and score handling in the [analysis tests](../../../src/utils/chess/analysis/__tests__/). Use [local analysis tests](../../../src/hooks/chess/__tests__/useBoardAnalysis.test.tsx) for replacement and cancellation, and [review runner tests](../../../src/hooks/chess/__tests__/useGameReviewRunner.test.tsx) for review ownership and save retry.
