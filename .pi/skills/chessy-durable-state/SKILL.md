---
name: chessy-durable-state
description: Preserves saved boards and preferences through read and write failures. Use when changing SQLite schema, commands, queries or startup.
---

# Saved state

Read [commands](../../../src/data/commands.ts), [query hooks](../../../src/hooks/data/useDatabaseQuery.ts)
and [startup](../../../src/data/startup.ts) before changing durable state.

- SQLite owns committed domain state. Failed writes roll back the whole command;
  retain local drafts and retry the action. Do not add an unsaved store or save buffer.
- A failed read is not an empty library. Block edits for the unreadable domain
  and offer retry; never write defaults over unreadable data.
- Startup applies bundled migrations before exposing the stable connection. Keep
  the relational database distinct from the legacy KV database; do not open or reset it.
- Update history, cursor, preview caches and active selection in the same command
  transaction where needed. Preserve redo until a new legal move commits.
- Ordered UCI history owns legal replay and repetition. Preview FEN and last SAN
  are derived caches, not analysis input or history authority.
- Query snapshots must keep active selection and ordered history coherent. Native
  change events can precede commit; do not publish uncommitted or rolled-back rows.
- No-op commands must not write. Interactive analysis and interaction drafts stay
  transient. Completed game-review evidence may persist through `saveGameReview`;
  the full saved move line owns its identity, and move edits invalidate it.

Use [command tests](../../../src/data/tests/commands.test.ts) for rollback and
no-op paths and [query tests](../../../src/data/tests/queries.test.tsx) for startup,
read retry and notification behavior. Do not reset saved user data to validate changes.
