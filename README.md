# Chessy

Offline chess analysis for iPhone and iPad, with multiple saved boards, move
history and up to three ranked Stockfish suggestions.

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
