---
name: chessy-offline-chess
description: Guard future offline chess correctness and honest explanations. Load before board, FEN/PGN, move history, engine, analysis, or explanation work.
---

# Future offline chess work

No chess rules, board UI, engine, saved boards, or explanations exist yet. These are
constraints for future approved work, not an engine choice or an implementation plan.

- Keep chess analysis local and deterministic for the same position, engine settings,
  and version. Ask before selecting an engine, rules dependency, assets, or their APIs.
- Check licenses and redistribution obligations before adding any engine or chess assets.
- Validate imported FEN and PGN, including side to move, castling rights, and en-passant
  state. Do not accept text merely because it splits into the expected number of fields.
- Use a rules authority for legal moves and terminal states. Cover castling, promotion,
  en passant, check, mate, stalemate, and draw rules when those behaviors are introduced.
- Preserve board identity and move history. FEN alone cannot establish repetition;
  do not infer a repeated position or all draw claims from only the current FEN.
- Run engine computation asynchronously off the JS thread. Keep UI responsive;
  request cancellation where supported and ignore stale results by board AND position
  identity. Switching boards or changing a position must not display old analysis.
- Ground explanations in legal rules and the actual engine line/evaluation. Distinguish
  facts from suggestions and uncertainty. Never invent engine output or claim certainty
  beyond the engine's evidence or search limits.
- Agree history, variation, analysis identity, and saved-data contracts before choosing
  a schema or storage format. Do not let one board's actions mutate another board.

Prefer focused rules, import-validation, state-transition, and stale-result tests over
provider-heavy screen tests when these features are approved.
