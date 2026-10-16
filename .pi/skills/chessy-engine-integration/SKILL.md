---
name: chessy-engine-integration
description: Preserves Stockfish worker and resource ownership. Use when changing the native bridge, NNUE packaging, engine podspecs or native lifecycle.
---

# Native Stockfish

Read the [module README](../../../modules/chessy-stockfish/README.md) and
[StockfishBridge.mm](../../../modules/chessy-stockfish/ios/StockfishBridge.mm)
before changing engine ownership.

- Mutate and destroy the engine on its serial control queue after stopping and
  joining workers. Worker callbacks enqueue completion; they must not join themselves.
- Preserve request identity at entry and completion. Cancel only the matching ID;
  cancelled or superseded analysis resolves to `null`, not an error.
- Backgrounding and module destruction dispose the engine. Foregrounding does not
  replay old work; a new explicit request may recreate it.
- Verify bundled NNUE size and full SHA-256 before engine creation, then load it
  in place. Keep the verification exception inside the control boundary so upstream
  does not reach its fatal network-verification exit.

For build changes, inspect both podspecs and the local shared-memory opt-out noted
in the module README. JavaScript checks cannot verify worker shutdown, linked
resources or native startup; report any native validation not run.
