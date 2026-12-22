---
name: chessy-engine-integration
description: Preserves Stockfish worker and resource ownership. Use when changing the native bridge, NNUE packaging, engine podspecs or native lifecycle.
---

# Native Stockfish

Read the [module README](../../../modules/chessy-stockfish/README.md) and [StockfishBridge.mm](../../../modules/chessy-stockfish/ios/StockfishBridge.mm) before changing engine ownership.

- Mutate and destroy the engine on its serial control queue after stopping and joining workers. Worker callbacks enqueue completion; they must not join themselves.
- Preserve request identity at entry and completion, including the [JavaScript owner](../../../src/services/stockfish.ts). Cancel only the matching ID; cancelled or superseded analysis resolves to `null`, not an error.
- Backgrounding and module destruction dispose the engine. Native lifecycle hooks do not replay requests; a fresh request may recreate it. The interactive analysis hook may issue that request on foreground without user action.
- Verify bundled NNUE size and full SHA-256 before engine creation, then load it in place. Keep the verification exception inside the control boundary so upstream does not reach its fatal network-verification exit.
- Both podspecs read [engine.json](../../../modules/chessy-stockfish/engine.json). Keep C++ engine and bridge compilation in the [engine pod](../../../modules/chessy-stockfish/ChessyStockfishEngine.podspec), and NNUE resource bundling in the [Expo pod](../../../modules/chessy-stockfish/ios/ChessyStockfish.podspec). Keep the bundle lookup and network filename aligned with [the Swift module](../../../modules/chessy-stockfish/ios/ChessyStockfishModule.swift); preserve `NNUE_EMBEDDING_OFF` and the local `STOCKFISH_NO_SYSTEM_WIDE_SHM` opt-out.

Use [service tests](../../../src/services/__tests__/stockfish.test.ts) for JavaScript ownership and cancellation. JavaScript checks cannot verify worker shutdown, linked resources or native startup; report any native validation not run.
