---
name: chessy-validation
description: Choose focused checks and avoid brittle tests in Chessy. Load for code changes, tests, reviews, dependency updates, or completion reports.
---

# Chessy validation

No test framework is installed. Do not add one for static layout, provider wiring,
prop forwarding, or coverage numbers. Validation does not require new test code.

1. Inventory files and existing work before edits. Keep one writer; preserve user edits.
2. Define a concrete pass/fail check before a non-trivial change.
3. Use `node .yarn/releases/yarn-4.13.0.cjs` as the local Yarn command if the system
   Yarn differs. Never change global Corepack or package-manager settings.
4. Run `yarn typecheck`, `yarn lint`, and `yarn format:check` for source changes.
5. For toolchain/native dependency changes, also run `yarn expo install --check`,
   `npx expo-doctor`, and `yarn expo export --platform ios --platform android
--output-dir dist` to check both Metro bundles. Exports are not native builds.
6. Add tests only for meaningful behavior with a realistic regression risk. Prefer pure
   chess rules, validation, state transitions, and data mapping before hooks or screens.
   Avoid tests dominated by mocks or providers. Never extract trivial code only for tests.
7. Fix task-caused failures. Report unrelated failures and ask before widening scope.
8. Report exact commands, outcomes, and device checks not run. A bundle export cannot
   prove device layout, accessibility, signing, or native startup.

For local skill changes, verify frontmatter, names matching directories, unique trigger
descriptions, and repository-local links. Keep scratch logs outside the project.
