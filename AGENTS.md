# Working on Chessy

Chessy is an offline iOS app for Stockfish analysis and multiple saved boards.
Keep changes focused on that purpose. Ask before adding features, platforms,
dependencies, permissions or changing storage formats.

## Project constraints

- SQLite owns committed boards and preferences. Drizzle queries feed the UI;
  context carries only the stable connection, not a second domain store.
- Root `ios/` is generated and ignored. Durable native changes belong in
  `app.config.ts` or `modules/chessy-stockfish/`, not generated Xcode files.
- Native generation, builds, installs, data resets, signing and publication need
  explicit task approval. Do not change global tooling.

## Local exceptions

- The `react-native-screens` pin supports the prominent native + tab action.
  Recheck it and scene support when upgrading Expo; do not remove compatibility
  exclusions in `package.json` without checking their purpose.
- The native TypeScript CLI is separate from the legacy tool API. Zed uses
  `node_modules/@typescript/old/lib` for its language server, not the
  `typescript` compatibility shim. A passing CLI does not verify editor diagnostics.

## Focused guidance

Load only the skill for the area being changed:

- [Analysis](.pi/skills/chessy-legal-analysis/SKILL.md): history, request identity and scores.
- [Storage](.pi/skills/chessy-durable-state/SKILL.md): transactions and read/write recovery.
- [Native engine](.pi/skills/chessy-engine-integration/SKILL.md): workers and bundled resources.

[README](README.md) has run and check commands. Choose checks for the changed area;
docs-only edits need formatting, links and skill metadata checks, not app tests.
Keep guidance limited to non-obvious constraints. Do not add feature inventories,
source tours or rules already covered by tooling or global skills.
