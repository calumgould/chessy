---
name: chessy-durable-state
description: Preserves saved boards and preferences through read and write failures. Use when changing SQLite schema, commands, queries or startup.
---

# Saved state

Read [commands](../../../src/data/commands.ts), [query hooks](../../../src/hooks/data/useDatabaseQuery.ts) and [startup](../../../src/data/startup.ts) before changing durable state.

- SQLite owns committed domain state. Failed writes roll back the whole command; retain local drafts and retry the action. Do not add an unsaved store or save buffer.
- A failed read is not an empty library. Block edits for the unreadable domain and offer retry; never write defaults over unreadable data.
- Startup applies bundled migrations before exposing the stable connection and closes it on failure. Open only the relational database; do not open or reset legacy KV data.
- Update history, cursor, preview caches and active selection in the same command transaction where needed. Preserve redo until a new legal move commits.
- Ordered UCI history owns legal replay and repetition. Preview FEN and last SAN are derived caches, not analysis input or history authority.
- Query snapshots must keep active selection and ordered history coherent. Match notifications against the main filename from `PRAGMA database_list` and the query's owning tables. Native change events can precede commit; defer refresh until synchronous commands finish, and do not publish uncommitted or rolled-back rows.
- No-op commands must not write. Interactive analysis and interaction drafts stay transient.
- Completed game-review evidence persists through `saveGameReview`. Its identity follows the full ordered move line, not the cursor or final FEN. Changed move lines invalidate evidence; identical saves are no-ops and completed reviews cannot be replaced.

Use [command tests](../../../src/data/__tests__/commands.test.ts) for rollback and no-op paths, [query tests](../../../src/data/__tests__/queries.test.tsx) for read retry and notifications, [startup tests](../../../src/data/__tests__/startup.test.ts) for connection identity and cleanup, and [game tests](../../../src/data/__tests__/games.test.ts) for review persistence and invalidation. Do not reset saved user data to validate changes.
