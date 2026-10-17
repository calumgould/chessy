# Chessy

Offline chess analysis for iPhone and iPad, with multiple saved boards, move
history and up to three ranked Stockfish suggestions.

Completed suggestions stay visible when you switch apps and return, as long as
the same board stays open with an unchanged position and analysis profile.
Interrupted searches restart on return. Changing the position or profile, or
retrying analysis, starts a new search.

The board list groups games into “In progress” and “Completed” based on the latest
saved move, even when viewing earlier history. Completed games include checkmate,
stalemate, insufficient material and declared PGN wins or draws. Claimable draws
stay in progress unless the PGN declares a result.

Finished games open as read-only timelines. Browse, play or flip without changing
the saved game or running live analysis. The result and **Review** action stay
visible while browsing. Only legal checkmate shows badges on the kings.

## Import a game

Tap **+** for **New board** or **Import PGN**. New board opens Analysis at once
with a placeholder name, which you can rename later. To import, choose **Import
PGN** to open the import sheet, paste a game, and choose **Import game**.
An optional board name overrides the player names. Import opens the saved game in
Analysis. Failed validation or writes keep your pasted PGN and name so you can
fix the input or retry. Closing the sheet also keeps the draft until import
succeeds.

Import accepts one standard-start mainline game, up to 100,000 characters and
4,096 half-moves. It rejects oversized input rather than shortening it. Custom
starts, other variants and multiple games are not supported. The installed PGN
parser does not accept escaped quotes in headers. Headers are preserved, but
comments, annotations and variations are not retained or reviewed. A decisive or
drawn Result makes the game read-only, but does not prove checkmate. A legal final
outcome takes precedence over a conflicting declaration. `*` stays editable unless
the final position is terminal. New imports also retain movetext-only results.
Older imports whose headerless result was discarded cannot recover that result.

## Review a game

The **Review** tab lists completed games in **To review** and **Reviewed** sections.
Unfinished imports stay in Boards. Choose **Review** to calculate a review, or
**Open** to view its saved summary without searching.
The selected game does not replace the board open in Analysis. A new review
starts once on entry, after its data loads. Cancelled or failed reviews restart
only on demand, not when returning to the tab.

Review uses the whole saved line, including moves beyond the history cursor.
It runs offline with bounded searches for each nonterminal position. During
calculation, the board follows the source positions as they complete. One thick
percentage bar stays visible through saving and preparation of the saved review.
**Cancel** stops calculation. Progress counts completed positions, not time left.

Choose the profile in **Settings**: Quick uses 25,000 nodes per position,
Standard 100,000 and Deep 1,000,000. Deeper whole-game reviews take more time and
battery. Leaving the review screen or putting the app in the background stops
unfinished work. Start again on demand; partial work is not saved or resumed.

Completed reviews persist on this device with their profile, engine version,
evidence version and completion time. A completed review opens as-is and cannot
be rerun or overwritten. If saving fails, the screen marks the result **Not saved**
and offers **Retry saving** without another search. That result is only held while
the screen stays mounted with the same game and profile; leaving or changing
settings can discard it. Editing an unfinished game's saved moves removes its
saved review; renaming, flipping and browsing history do not.

The summary shows separate White/Black counts with coloured grade badges, with
no graphs. It opens over the actual board as a sheet. Close it to browse, and use
**Summary** in the navigation header to reopen it without losing your place. The
fixed board, short move feedback and annotated move pills stay above the native
tabs. The familiar
first/previous/play-pause/next/last/flip controls browse the source game without
changing its saved cursor or moves.

Play advances every 500 ms and stops at the end. Only the move strip scrolls;
the board does not move as feedback changes. Manual selection, opening the
summary, leaving the screen or backgrounding the app pauses playback. It never
resumes on its own.

The source position score and evaluation bar show engine estimates, **not win
probabilities**. Exact centipawn scores are normalized to White, then displayed
on a linear scale from −10 to +10 pawns, clamped at the edges. Exact mate scores
and legal checkmate sit at the winning side's edge; legal terminal draws sit at
centre. Bounds and missing scores are marked uncertain/unavailable without a
bar estimate. The displayed score keeps its full value and any bound.

The board always shows the actual source position and move arrow. A separate
arrow and translucent piece show the preferred move from the position before
that move. They do not change the source board. The grade badge sits beside the
actual moved piece and in its move pill. The score stays with the source position,
not a hypothetical continuation.

### Chessy grades

- **Best**: the played move matches the engine's first choice with an exact score.
- **Good**: an exact finite evaluation loss below 50 centipawns (cp).
- **Inaccuracy ?!**: 50–99 cp.
- **Mistake ?**: 100–199 cp.
- **Blunder ??**: 200 cp or more.

Loss uses the moving player's perspective for both White and Black. Negative
search differences clamp to zero. Mate is not converted to cp; mate comparisons,
bounds or missing evidence can leave a grade unavailable rather than good.
Explanations use observed chess facts and bounded engine lines, not speculative
strategic coaching. These are Chessy's own grades, not exact Chess.com parity or
an accuracy percentage. Great/brilliant (!/!!) grades are not included.

## Tech

- React Native, Expo and TypeScript
- Stockfish 19 through a local iOS module
- chess.js for legal moves
- SQLite and Drizzle for saved data
- React Navigation, React Native Paper, Gorhom bottom sheets and chessboard-native

## Run

Requires Node 24.3+, Yarn 4.13.0 and Xcode. Use `.nvmrc` to select Node 24.

```sh
nvm install
nvm use
yarn install
yarn ios
```

## Database checks

```sh
yarn typecheck
yarn lint
yarn format:check
yarn test --runInBand
yarn db:check
yarn install --immutable
```

Startup uses SQLite's `main.file` identity to match native change events, including
paths resolved through iOS symlinks. Query refreshes wait until synchronous writes
finish and still filter by database and table.

The Yarn patch for Drizzle 0.45.4 finalizes one-time Expo SQLite statements, including
relational snapshots, on success and failure. Explicit prepared queries stay reusable.
It covers ESM and CommonJS; adapter tests run the installed package against Node SQLite.
Recheck the patch when upgrading Drizzle and remove it once
[upstream statement cleanup](https://github.com/drizzle-team/drizzle-orm/issues/4519)
and relational one-time preparation are fixed. No saved-data reset is needed.
