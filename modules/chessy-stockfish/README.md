# Native Stockfish

Chessy's local iOS Expo module wraps Stockfish 19's C++ engine. The bundled NNUE
network keeps analysis offline.

The TypeScript API exposes `prepare`, `analyze`, `cancel` and `dispose`. Analysis
replays the game's UCI moves and returns ranked candidates. The optional `multiPV`
count defaults to three and accepts 1–256, capped by the number of legal moves.
Interactive analysis requests all legal candidates; game review keeps three. The
node budget stays fixed, so broader searches may reach less depth.

## Run

The module builds with the app through Expo autolinking. Follow the
[app setup](../../README.md#run); there is no separate module install.

## Source and licence

[engine.json](engine.json) pins the upstream version and source. The local
`STOCKFISH_NO_SYSTEM_WIDE_SHM` patch uses process-local memory for the iOS sandbox.

Stockfish and this integration use GPLv3-or-later. Keep
[COPYING](vendor/stockfish/Copying.txt), [AUTHORS](vendor/stockfish/AUTHORS) and the
[upstream README](vendor/stockfish/README.md), including its Leela Chess Zero/ODbL
credit. Distribution needs a licence and source-availability review.
