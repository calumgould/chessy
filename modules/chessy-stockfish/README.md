# Native Stockfish

Local iOS Expo module using Stockfish 19's C++ Engine API, not a subprocess or
WebView. The NNUE network ships in a CocoaPods resource bundle; analysis needs no
download. Search uses one thread and 64 MiB hash.

## Interface

[ChessyStockfishModule.ts](src/ChessyStockfishModule.ts) exposes `prepare`, `analyze`,
`cancel` and `dispose`; [types](src/ChessyStockfish.types.ts) define their data.
Requests replay UCI moves from the standard start. `analyze` returns a completed
result or `null` when cancelled/replaced. Request IDs must be unique while outstanding.
Scores use the root side to move and upstream UCI score formatting.

Search requests three total moves with `MultiPV=3`, capped by the number of legal
root moves. Results keep `requestId`, `rootFen` and the engine's actual `bestMove`.
The ordered `lines` array holds each line's `rank` (1–3), `depth`, `nodes`, UCI `pv`
and `score` (`unit`, `value`, `bound`). Bounds are `exact`, `lowerbound` or
`upperbound`; an empty upstream bound means `exact`.

Alternatives come from the latest full callback batch with one depth and distinct
first moves. Its rank 1 must match the final `bestMove`. If it does not, only the
latest rank-1 update may be returned, and only if it matches `bestMove`. No matching
snapshot, or no legal moves, yields empty `lines`. Search budgets stay fixed; a
short search may return no alternatives. The searched position keeps its full move
history; a separate root position only counts legal moves.

The serial control queue owns engine mutation; workers run the search. Stop and
join workers before mutation or destruction, never from a worker callback.
Backgrounding disposes the engine; a later explicit request can prepare it again.

## Build notes

Expo autolinks separate wrapper and engine pods. The engine podspec owns the
explicit source list and C++17 flags. Edit those sources/configuration, not the
generated root Xcode project.

The wrapper reads NNUE from `ChessyStockfishResources.bundle` in place and verifies
its size and SHA-256 before creating the engine. Do not replace it with a Metro
asset, cache copy or runtime download.

Local patch: `vendor/stockfish/src/shm.h` adds `STOCKFISH_NO_SYSTEM_WIDE_SHM` to select
the process-local fallback in the iOS sandbox. This is not an upstream build option;
no chess, search or evaluation logic is changed.

## Provenance and licenses

- Source: official `sf_19`, commit `edb0d9db6731067ec50ce619ff372b463bc4dd5d`.
- [Source archive](https://api.github.com/repos/official-stockfish/Stockfish/tarball/edb0d9db6731067ec50ce619ff372b463bc4dd5d).
  SHA-256: `94e36cd0778b4ca0fc0f10aadb759d095abf0b3db222749e2650884629f38e8e`.
- [NNUE](https://tests.stockfishchess.org/api/nn/nn-1a298aa575a0.nnue): 98,511,183 bytes.
  SHA-256: `1a298aa575a085434d29027978dc36867fe9c5bcea9376654b7a8eba1e52dfc2`.

Stockfish and the integration are GPLv3-or-later. Retain [COPYING](vendor/stockfish/Copying.txt),
[AUTHORS](vendor/stockfish/AUTHORS) and the [upstream README](vendor/stockfish/README.md),
including its Leela Chess Zero training-data/ODbL credit. See the app's
[third-party notices](../../THIRD_PARTY_NOTICES.md). Distribution needs a separate
license and source-availability review.
