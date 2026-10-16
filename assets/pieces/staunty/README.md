# Staunty chess pieces

Artwork by sadsnake1, licensed under **CC BY-NC-SA 4.0**.
See the [full license text](../../../docs/licenses/STAUNTY_CC_BY_NC_SA_4.txt),
[license page](https://creativecommons.org/licenses/by-nc-sa/4.0/), and
[third-party notices](../../../THIRD_PARTY_NOTICES.md).

The twelve SVGs are unchanged editable sources from
[lichess-org/lila, commit 7bea81afd00f2995184a44342dcd6db1592157fd](https://github.com/lichess-org/lila/tree/7bea81afd00f2995184a44342dcd6db1592157fd/public/piece/staunty).
The pinned upstream [COPYING.md](https://github.com/lichess-org/lila/blob/7bea81afd00f2995184a44342dcd6db1592157fd/COPYING.md)
records the author and license. Filenames use `w`/`b` for White/Black and
`K`, `Q`, `R`, `B`, `N`, `P` for king, queen, rook, bishop, knight, pawn.

The transparent 256 × 256 PNGs only rasterize the SVGs, with no design changes,
and use the same license. To regenerate from the repository root with librsvg's
`rsvg-convert` (2.62.3; Cairo 1.18.4 used for these files):

```sh
for piece in wK wQ wR wB wN wP bK bQ bR bB bN bP; do
  rsvg-convert --width 256 --height 256 \
    "assets/pieces/staunty/$piece.svg" \
    --output "assets/pieces/staunty/$piece.png"
done
```

Keep the SVG sources with their PNG derivatives. Noncommercial use only;
future distribution needs separate license review and approval.
