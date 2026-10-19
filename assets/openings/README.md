# Opening reference

Bundled Lichess opening names support offline Book move labels. Chessy matches
move history from the standard starting position, not every transposition.

Source: [lichess-org/chess-openings](https://github.com/lichess-org/chess-openings),
commit `a6189a30dc273ccb21fc2536a9a2fefd5592a67a`, under
[CC0 1.0](lichess/COPYING.txt). Files in `lichess/` are unchanged;
[provenance.json](lichess/provenance.json) records their hashes.

Regenerate or check the bundled `index.json` from the repository root after
installing the app's dependencies:

```sh
node scripts/generate-openings.ts
node scripts/generate-openings.ts --check
```
