# Chessy

A lightweight, personal chess analysis app, designed to work locally on your device.
iOS is the primary target; Android is configured too, with iPad support enabled.

## What works now

- A responsive, scrollable home screen with safe areas and system light/dark themes.
- React Native Paper UI and a typed React Navigation native stack.
- Expo SDK 57, strict TypeScript, Yarn 4, ESLint, and Prettier.

Boards, chess rules, FEN/PGN import, engines, explanations, and saved boards are **not
implemented**. The direction is offline analysis with grounded explanations and
multiple persistent boards. Engine choice, data format, and storage schema remain
open. Zustand and MMKV are planned only when board state needs them; neither is installed.
There is no backend, account, analytics, or cloud service integration.

## Setup

Use Node 22.13+ (validated with 22.19). Chessy uses its own native development build
with `expo-dev-client`, **not Expo Go**. No EAS account or cloud build is needed.
From the project root, use the checked-in Yarn release; no global Yarn change is needed:

```sh
node .yarn/releases/yarn-4.13.0.cjs install --immutable
node .yarn/releases/yarn-4.13.0.cjs ios
```

The `ios` command generates the native iOS project if missing, compiles and installs
Chessy in a simulator, and starts Metro. It needs macOS/Xcode and CocoaPods.
Use `android` instead for Android; it needs Java and Android Studio/SDK tooling.
For a physical device, use `yarn ios --device` or `yarn android --device`; iOS signing
requirements are below. Dependency installation and native tooling downloads need
internet; the app shell makes no application network requests.

After the first build, use `yarn start` for Metro and open the installed Chessy app.
Use `yarn start --ios` / `yarn start --android` to open an installed simulator client.
JS/TS changes use Fast Refresh. Rebuild after adding native modules or changing
native configuration.

If your `yarn` command already uses this project's release, these shorter commands work:

| Command                                       | Purpose                                           |
| --------------------------------------------- | ------------------------------------------------- |
| `yarn start`                                  | Start Metro for the installed development build   |
| `yarn ios` / `yarn android`                   | Build, install, and run a local development build |
| `yarn native:ios` / `yarn native:android`     | Equivalent native build commands                  |
| `yarn prebuild`                               | Regenerate both native projects without compiling |
| `yarn prebuild:ios` / `yarn prebuild:android` | Regenerate one platform's native project          |
| `yarn typecheck`                              | Check strict TypeScript                           |
| `yarn lint`                                   | Check source with Expo's flat ESLint config       |
| `yarn format:check` / `yarn format`           | Check / apply Prettier formatting                 |

Use the full `node .yarn/releases/yarn-4.13.0.cjs` prefix in place of `yarn` if your
system command is Yarn 1 or cannot find the project release. Keep `yarn.lock`; do not
add a package-lock. Install native dependencies through `yarn expo install <package>`.

## Prebuild, local builds, and offline use

`yarn prebuild` generates native projects from `app.config.ts` and config plugins and
installs native dependencies. It does not compile the app. The platform-specific
scripts can limit generation to iOS or Android. Expo SDK 57 recreates native folders
by default; do not keep hand-edited native code there. Regenerate after native
configuration changes, then rebuild with `yarn ios` or `yarn android`.

### iOS 27 scene lifecycle

`app.config.ts` enables `expo-build-properties`' `ios.enableSceneSupport` for SDK 57.
Xcode 27/iOS 27 requires the scene lifecycle; without it, the app can crash before
React starts in `UIApplicationEvaluateRuntimeIssueForNoSceneLifecycleAdoption`.
The plugin updates both the AppDelegate factory setup and the scene manifest.
Do not add the manifest alone or hand-edit generated Swift files.

If the native project already exists, apply the config before rebuilding:

```sh
yarn prebuild:ios
yarn ios
```

Prebuild recreates the generated iOS project. Save any manual native changes first.
This option needs Expo 57.0.23 or newer; SDK 58 includes scene support by default.
The config fix has not been rebuilt or launch-tested on a simulator yet.

A development build is a real native app with developer tools, but its development
session still uses Metro. For an install that launches without Metro, use a local
Release build. After approving native generation and setting up local tools, these commands make
local Release builds with an embedded JavaScript bundle that can launch without Metro:

```sh
yarn expo run:ios --configuration Release --device
yarn expo run:android --variant release --device
```

These commands build/install locally; they do not publish an app. Android's local
Release build is not a Play Store signing/distribution setup. Physical iOS devices
need an Xcode signing team and a unique bundle identifier. A free Apple Personal Team
has provisioning/device/capability limits; its profiles commonly expire after seven
days, so a personal install may need rebuilding. A simulator build does not need
physical-device signing. Check current Apple terms for your account.

`com.chessy.app` is a neutral placeholder in `app.config.ts`; edit it before personal-device
signing if needed. The icon is an Expo template placeholder, not final Chessy artwork.
CNG keeps native projects generated: durable settings belong in `app.config.ts` or supported
config plugins, not manual edits to ignored `ios/` and `android/` directories.
The app shell requests no feature permissions. iOS development builds use local-network
permission to discover Metro. No native build, signing, or device launch has been
validated for this foundation. Development builds are the standard workflow
for future native engine and storage dependencies too.

## Checks

Prettier matches the Expend mobile and Pickup My Period style, including single
quotes in JSX, no semicolons, and ES5 trailing commas. ESLint uses the Expo preset
plus Prettier checks, grouped/alphabetized imports, duplicate-import checks, unused
TypeScript variable errors, and Paper `Text` imports. TypeScript extends Expo's base
with strict mode and the `@/*` source alias; generated native/build files are excluded.
Jest types and monorepo aliases are not needed in this foundation.

```sh
yarn typecheck
yarn lint
yarn format:check
yarn expo install --check
npx expo-doctor
yarn expo export --platform ios --platform android --output-dir dist
```

The foundation has no test framework or tests: checks and both-platform Metro exports
validate the scaffold without provider-heavy render tests. Exports do not validate
native compilation, device layout, VoiceOver/TalkBack, or signing. When launching on a
device, check both themes, large text, safe areas, and narrow/landscape tablet widths.

## Structure

```text
App.tsx                    Essential providers and system theme selection
index.ts                   Expo entry registration
app.config.ts              Typed native app configuration (CNG)
src/navigation/RootStack.tsx Typed single-screen native stack
src/screens/HomeScreen.tsx  Foundation home screen
src/theme/theme.ts         Shared Paper/navigation themes and layout tokens
.pi/skills/                Five project-local agent skills
AGENTS.md                  Agent scope, skill routing, and validation rules
```

Project-local Pi skills cover architecture/state, styling/accessibility, future offline
chess correctness, validation, and local native workflow. See [AGENTS.md](AGENTS.md).
Runtime `.pi` files are ignored while `.pi/skills/` remains source material.
Template attribution is in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
