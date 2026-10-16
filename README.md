# Chessy

Offline chess analysis for iPhone and iPad, with multiple saved boards, move
history and up to three ranked Stockfish suggestions.

Completed suggestions stay visible when you switch apps and return, as long as
the same board stays open with an unchanged position and analysis profile.
Interrupted searches restart on return. Changing the position or profile, or
retrying analysis, starts a new search.

The board list groups games into “In progress” and “Completed” based on the latest
saved move, even when viewing earlier history. Completed games include checkmate,
stalemate and insufficient material. Claimable draws stay in progress.

Checkmate shows badges on both kings and the winner in the analysis panel.
Stalemate shows a draw result. Browse back through history to review either game.

## Tech

- React Native, Expo and TypeScript
- Stockfish 19 through a local iOS module
- chess.js for legal moves
- SQLite and Drizzle for saved data
- React Navigation, React Native Paper and chessboard-native

## Run

Requires Node 24.3+, Yarn 4.13.0 and Xcode. Use `.nvmrc` to select Node 24.

```sh
nvm install
nvm use
yarn install
yarn ios
```

## Database checks

```sh
yarn test:domain --runInBand
yarn db:check
yarn install --immutable
```

Startup uses SQLite's `main.file` identity to match native change events, including
paths resolved through iOS symlinks. Query refreshes wait until synchronous writes
finish and still filter by database and table.

The Yarn patch for Drizzle 0.45.4 finalizes one-time Expo SQLite statements, including
relational snapshots, on success and failure. Explicit prepared queries stay reusable.
It covers ESM and CommonJS; adapter tests run the installed package against Node SQLite.
Recheck the patch when upgrading Drizzle and remove it once
[upstream statement cleanup](https://github.com/drizzle-team/drizzle-orm/issues/4519)
and relational one-time preparation are fixed. No saved-data reset is needed.
