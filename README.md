# Chessy

Offline chess analysis for iPhone and iPad. Save multiple boards, import PGN games,
get Stockfish move suggestions and review completed games. Boards, reviews and
settings stay on your device.

## Tech

- React Native, Expo and TypeScript
- Stockfish 19 through a local iOS module
- chess.js for legal moves
- SQLite and Drizzle for saved data
- React Navigation, React Native Paper and chessboard-native

## Run

Requires macOS, Xcode, Node 24.3+ and Yarn 4.18.1.

```sh
nvm install
nvm use
yarn install
yarn ios
```

Chessy needs a native development build; it does not run in Expo Go. After the
first build, use `yarn start` to run Metro. Rebuild with `yarn ios` when native
modules or config change.

## Saved data

Each board keeps its name and optional White and Black player names. PGN imports
suggest player names from the headers; you can edit them before saving or in board
details. Edits leave the original imported PGN headers unchanged.

The migrations use one fresh schema baseline. It does not upgrade older development
databases. Choose a separate development data reset before using this baseline with
an old database; the app does not reset saved data for you.

## Checks

```sh
yarn typecheck
yarn lint
yarn format:check
yarn test --runInBand
yarn db:check
```
