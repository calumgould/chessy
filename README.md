# Chessy

Offline chess analysis for iPhone and iPad. Save multiple boards, import PGN games,
get Stockfish move suggestions and review completed games. Boards, reviews and
settings stay on your device.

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

## Checks

```sh
yarn typecheck
yarn lint
yarn format:check
yarn test --runInBand
yarn db:check
```
