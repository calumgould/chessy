---
name: chessy-app-conventions
description: Keep Chessy architecture, navigation, and state lean. Load for any app code, dependency, shared state, or persistence change.
---

# Chessy app conventions

Current app: an Expo SDK 57 shell with strict TypeScript, React Navigation native stack,
and React Native Paper. Boards, engine analysis, shared state, and persistence are not
implemented. Do not mistake future guardrails for approval to build those features.

- Use functional arrow components and concrete `@/` imports into `src/`.
- Follow the checked-in ESLint and Prettier configs: grouped/alphabetized imports,
  Paper `Text`, no unused TypeScript variables, no semicolons, single JSX quotes,
  and ES5 trailing commas. Keep strict Expo TypeScript and generated-file exclusions.
- Keep entry providers in `App.tsx`, routes in `src/navigation/`, screens in
  `src/screens/`, and visual tokens in `src/theme/`. Add folders only for real owners.
- Use typed route params and direct typed navigation. Do not add Router or route wrappers.
- Prefer Paper primitives. Extract shared components only for meaningful repetition.
- Keep domain rules and storage outside screen rendering. Search existing code before
  adding a helper; keep internal types with their owner.
- Use local state first. Zustand and MMKV are the planned tools only when future
  board state needs them; neither is installed. Do not add a store in advance.
- Future persisted board data must be serializable and versioned. Agree its schema,
  storage format, migration and hydration behavior before coding. Never let initial
  empty state overwrite saved boards while hydration is pending or has failed.
- Do not store engine instances or native objects in serializable state.
- Use `async`/`await` with `try`/`catch`/`finally`, not promise chains. Use static imports.
- Ask before product/API, engine, persistence, permission, or architecture decisions.
  No backend, accounts, analytics, Sentry, React Query, Redux, or release CI.
