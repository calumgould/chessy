---
name: chessy-native-local
description: Keep Chessy native work local and signing-safe. Load for Expo config, dependencies, CNG, simulators, device builds, permissions, or offline installation.
---

# Chessy local native workflow

Use Expo SDK 57 compatible dependencies through `yarn expo install`. Keep Yarn 4's
checked-in release, lockfile, and node-modules linker. Do not add npm lockfiles.

- iOS is primary; Android stays configured. Keep iPad support and responsive layouts.
- Use CNG: typed `app.config.ts` is durable config; `ios/` and `android/` are generated and ignored.
  Use supported config plugins for native changes. Do not patch generated files as truth.
- Use local development builds with `expo-dev-client`, not Expo Go. Keep its config
  plugin in `app.config.ts`. No EAS account or cloud build is needed.
- `yarn ios` / `yarn android` build and run the native development app, generating
  missing native projects first. `yarn start` serves Metro for an installed dev client.
  Use `yarn start --ios` / `yarn start --android` to open an existing simulator client.
- `yarn prebuild` regenerates both native projects; `prebuild:ios` and
  `prebuild:android` limit it to one platform. SDK 57 recreates native folders by
  default, so never keep durable edits there. Inspect changes before regeneration.
- On SDK 57, keep `expo-build-properties`' `ios.enableSceneSupport` enabled for iOS 27.
  It requires Expo 57.0.23+ and updates both AppDelegate and the scene manifest.
  A manifest-only fix is not enough. SDK 58 includes scene support; review this option
  when upgrading. Existing native projects need prebuild and rebuild to apply the config.
- Rebuild after native dependencies or config change; JS/TS-only changes use Fast Refresh.
  Development builds use Metro; local Release builds embed the JS bundle for offline use.
- Ask before native generation/build/install, signing, adding permissions, or changing
  identifiers. `com.chessy.app` is an editable local placeholder, not a signing claim.
- Local iOS builds need macOS/Xcode. Physical devices need a signing team and unique
  identifier. Free Personal Team provisioning expires and may require rebuilding;
  it is not permanent distribution. Android builds need local Java/Android SDK tooling.
- No EAS, cloud build, account setup, publication, release CI, analytics, or backend.
  Do not commit, tag, push, or publish without explicit approval.
- Keep local environment values, credentials, provisioning profiles, and signing keys
  out of source control. Never put secrets in public Expo config.

See the repository README for concrete local commands. State which platforms were
actually launched; do not equate exports with simulator/device validation.
