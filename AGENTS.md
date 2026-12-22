# Working on Chessy

Chessy is an offline iOS app for Stockfish analysis and multiple saved boards.
Keep changes focused on that purpose. Ask before adding features, platforms,
dependencies, permissions or changing storage formats.

## Project constraints

- SQLite owns committed boards and preferences. Drizzle queries feed the UI;
  context carries only the stable connection, not a second domain store.
- Reserve TanStack Query for future server data. Keep remote hooks and cache
  updates in `src/hooks/<domain>/`, with keys and requests in
  `src/services/clients/query/<domain>/`. Route requests through a typed API
  client backed by a shared HTTP client. Do not cache SQLite rows there.
- Root `ios/` is generated and ignored. Durable native changes belong in
  `app.config.ts` or `modules/chessy-stockfish/`, not generated Xcode files.
- Native generation, builds, installs, data resets, signing and publication need
  explicit task approval. Do not change global tooling.

## Exports

Prefer default exports for single-purpose modules. Keep types and peer runtime
exports named.

## UI conventions

- Import shared controls from `@/components/ui`. Inside that library, import
  concrete modules. Keep Paper theme helpers in `@/components/ui/styles` to
  avoid a cycle between the theme and its controls.
- Use LegendList or its section-list adapter for virtualized lists, never React
  Native or Gesture Handler FlatList.
- Keep named sheet modal components in `src/components/modals/`. Screens compose
  those components, not the shared bottom sheet wrappers.

## Local exceptions

- The `react-native-screens` pin supports the prominent native + tab action.
  Recheck it and scene support when upgrading Expo; do not remove compatibility
  exclusions in `package.json` without checking their purpose.
- The native TypeScript CLI is separate from the legacy tool API. Zed uses
  `node_modules/@typescript/old/lib` for its language server, not the
  `typescript` compatibility shim. A passing CLI does not verify editor diagnostics.

## Documentation

Keep `README.md` focused on setup, running the app and checks. Do not add feature
notes, UI behaviour, bug-fix summaries or changelog entries unless asked. Update it
only when a task changes documented setup or commands, or makes existing text wrong.

## Focused guidance

Load only the skill for the area being changed:

- [Analysis](.pi/skills/chessy-legal-analysis/SKILL.md): history, request identity and scores.
- [Storage](.pi/skills/chessy-durable-state/SKILL.md): transactions and read/write recovery.
- [Native engine](.pi/skills/chessy-engine-integration/SKILL.md): workers and bundled resources.

[README](README.md) has run and check commands. Choose checks for the changed area;
docs-only edits need formatting, links and skill metadata checks, not app tests.
Keep guidance limited to non-obvious constraints. Do not add feature inventories,
source tours or rules already covered by tooling or global skills.
