---
name: chessy-pgn-import
description: Preserves safe PGN import and share delivery. Use when changing incoming shares, attachment reads, PGN validation or import drafts and sheets.
---

# PGN import

Read [share normalization](../../../src/utils/sharing/incomingPgn.ts), [delivery ownership](../../../src/hooks/sharing/useIncomingShares.ts) and [file ownership](../../../src/services/sharedPgnFile.ts) before changing incoming imports.

- Incoming shares are transient drafts, not saved boards. Commit only after confirmation through `importPgn`; follow [durable-state guidance](../chessy-durable-state/SKILL.md) for the database command.
- Accept one PGN game as text or a single `.pgn` attachment. Check PGN content before extracted-link guidance: headers and comments may contain URLs. Fetch only recognized HTTPS Chess.com `/a/<alphanumeric-id>` analysis shares through the bounded, cookie-free service. Reject redirects and extract only a literal PGN from the known page assignment; validate it through the current PGN path. Keep PGN-export guidance for other links or failed fetches. Retain bounded invalid PGN text for correction, but reject binary or malformed UTF-8 input.
- Enforce both byte and character limits. Attachment metadata is not proof of size: read at most the byte limit plus one and reject overflow before decoding. Reuse the limits and parser in the current normalization path.
- Read or delete only a validated UUID-named `.pgn` copy directly inside the configured app-group container. Validate ownership before creating a file handle; leave arbitrary, nested and unowned paths untouched. Close the handle before attempting deletion, including on read failure. Cleanup failure must not discard captured bytes.
- Keep delivery identity distinct from PGN content. Use the delivery nonce when available and the bounded payload fallback otherwise. Ignore repeated receipts without blocking a later intentional share of the same game with a fresh nonce; ignore late normalization results after their owner is gone.
- Keep the incoming queue bounded and ordered. Reset the native receipt after accepting it into the queue, not after import; leave it pending when the queue is full. Removing a queued draft is separate: acknowledge only the matching head after its sheet dismisses.
- Preserve manual drafts while incoming shares wait behind an active sheet. Keep shared edits tied to the delivery ID. In [the sheet flow](../../../src/hooks/sharing/useAddBoardFlow.ts), wait for readiness and foreground before presenting, and advance on dismissal rather than when dismissal is requested. Clear manual drafts only after a successful import; failed saves remain retryable.

Use [normalization tests](../../../src/utils/sharing/tests/incomingPgn.test.ts) for payload rules and limits, [file tests](../../../src/services/tests/sharedPgnFile.test.ts) for ownership and cleanup, [share-flow tests](../../../src/hooks/sharing/tests/useIncomingShares.test.tsx) for delivery and draft lifecycle, and [PGN tests](../../../src/utils/chess/game/tests/pgn.test.ts) for parser changes. JavaScript checks do not verify native share-extension delivery; report device validation not run.
