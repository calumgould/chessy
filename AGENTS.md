# Working on Chessy

Chessy is a personal, local-only chess analysis app foundation. The current app is a
single themed home screen, not a working chess tool. See [README.md](README.md).

## Load the local skills

Pi discovers canonical skills under `.pi/skills/`. Read the relevant `SKILL.md` before
work; these files are self-contained and do not rely on a developer's global skills.

- All app/architecture/state work: [chessy-app-conventions](.pi/skills/chessy-app-conventions/SKILL.md).
- UI/layout/accessibility: [chessy-styling-accessibility](.pi/skills/chessy-styling-accessibility/SKILL.md).
- Future chess rules/import/engine/explanations: [chessy-offline-chess](.pi/skills/chessy-offline-chess/SKILL.md).
- Changes/reviews/test decisions: [chessy-validation](.pi/skills/chessy-validation/SKILL.md).
- Config/dependencies/native/signing: [chessy-native-local](.pi/skills/chessy-native-local/SKILL.md).

## Structure and commands

- `index.ts` registers `App.tsx`; the latter owns only essential providers.
- `src/navigation/RootStack.tsx` owns typed routes.
- `src/screens/HomeScreen.tsx` owns the honest foundation UI.
- `src/theme/theme.ts` owns Paper/navigation themes and spacing/layout tokens.
- `app.config.ts` owns typed, durable native configuration; native directories are generated.

Use Yarn 4: `node .yarn/releases/yarn-4.13.0.cjs <command>` is the reliable fallback.
Install with `yarn install --immutable`. Check with `yarn typecheck`, `yarn lint`,
`yarn format:check`; see the validation skill for dependency/bundle checks.
`yarn start` serves Metro for the installed development build, not Expo Go.
`yarn ios` / `yarn android` generate missing native projects, build, and run locally.
`yarn prebuild` regenerates both native projects; platform-specific scripts are available.
Read the native skill before running these commands.

## Boundaries

Keep scope lean. No chess functionality, Zustand, or MMKV exists yet. They are future
work, not a reason to add empty layers. Do not choose an engine, saved-board schema,
or persistence format without approval. Review engine and asset licenses first.

Ask before product/API/architecture, persistence, permission, signing, native build,
or release decisions. No backend, accounts, analytics, Sentry, React Query, Redux,
EAS, production services, or publication. Do not initialize Git, stage, commit, tag,
push, or open a PR unless asked. Never change global tooling or reference projects.

Inspect the worktree before edits, preserve user changes, and keep one writer.
Validate the changed seam and report exact results and gaps. Do not claim device
checks from a successful Metro export. Keep README and local skills in sync when
setup or documented behavior changes. Keep comments short and explain constraints,
not the history of the task. Do not use dynamic imports or promise chains.
