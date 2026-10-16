# Stockfish engine notice

Chessy bundles official Stockfish 19 and its full NNUE network through the local
Expo module. Stockfish and the integration are GPLv3-or-later. See the
[module contract and pinned provenance](modules/chessy-stockfish/README.md),
[GPLv3](modules/chessy-stockfish/vendor/stockfish/Copying.txt), and
[authors](modules/chessy-stockfish/vendor/stockfish/AUTHORS).
The upstream README retains the Leela Chess Zero training-data and ODbL credits.
Private local use only; distribution needs separate license review and approval.

# chess.js notice

Chessy uses chess.js 1.4.0 for legal moves, replay, and position facts. It is BSD-2-Clause,
copyright Jeff Hlywa and contributors. The full notice is in
[CHESS_JS_LICENSE.txt](docs/licenses/CHESS_JS_LICENSE.txt).

# Board and chess-piece artwork

Chessy's full boards and previews use **Staunty** artwork by sadsnake1 under
**CC BY-NC-SA 4.0**. The twelve original SVGs come unchanged from
[lichess-org/lila at commit 7bea81afd00f2995184a44342dcd6db1592157fd](https://github.com/lichess-org/lila/tree/7bea81afd00f2995184a44342dcd6db1592157fd/public/piece/staunty).
The pinned [COPYING.md](https://github.com/lichess-org/lila/blob/7bea81afd00f2995184a44342dcd6db1592157fd/COPYING.md)
records the author and license. Chessy renders these to transparent 256 × 256
PNGs without design changes; those derivatives use the same license.
The license restricts use to noncommercial purposes and requires attribution and
ShareAlike when sharing adaptations. Private local use only; any future distribution
needs separate license review and approval. This is not commercial or App Store clearance.

- [Staunty CC BY-NC-SA 4.0 legal text](docs/licenses/STAUNTY_CC_BY_NC_SA_4.txt)
- [Artwork license](https://creativecommons.org/licenses/by-nc-sa/4.0/)
- [Bundled SVG sources, PNGs, and regeneration notes](assets/pieces/staunty/README.md)

Chessy uses **@vibechess/chessboard-native 0.1.1**, MIT licensed, copyright 2026
chessboard-native contributors. The library still bundles default Cburnett pieces by
Colin M.L. Burnett (User:Cburnett), adapted as React Native SVG components by the
library on July 22, 2026. The artwork and adaptation use **CC BY-SA 3.0 Unported**,
not the surrounding code's MIT license. These retained library defaults are unchanged,
but Chessy overrides their renderers with Staunty. Attribution does not imply endorsement.
Private local use only; distribution needs separate license review and approval.

- [Library MIT license](docs/licenses/CHESSBOARD_NATIVE_MIT.txt)
- [Artwork legal code](docs/licenses/CBURNETT_CC_BY_SA_3.txt)
- [Complete upstream notice and individual source URIs](docs/licenses/CHESSBOARD_NATIVE_NOTICE.md)
- [Artist](https://commons.wikimedia.org/wiki/User:Cburnett)
- [Artwork license](https://creativecommons.org/licenses/by-sa/3.0/)

# Action icons and navigation

@expo/vector-icons 15.1.1 uses MIT, copyright Joel Arvidsson and 650 Industries;
see [its license](docs/licenses/EXPO_VECTOR_ICONS_MIT.txt). The app uses only
MaterialCommunityIcons, from Pictogrammers' Material Design Icons, under
[Apache 2.0](docs/licenses/MATERIAL_DESIGN_ICONS_APACHE_2.txt).
React Navigation bottom-tabs 7.21.0 is MIT licensed; native tabs use system SF Symbols.

# React Native SVG

react-native-svg 15.15.4 is MIT licensed, copyright 2015–2016 Horcrux.
See the [full license](docs/licenses/REACT_NATIVE_SVG_LICENSE.txt).

# Local board storage

- Drizzle ORM 0.45.4: Apache 2.0, [full license](docs/licenses/DRIZZLE_ORM_LICENSE.txt)
  from the [upstream 0.45.4 tag](https://github.com/drizzle-team/drizzle-orm/blob/0.45.4/LICENSE).
- Expo SQLite 57.0.4: MIT, [full license](docs/licenses/EXPO_SQLITE_LICENSE.txt).

# App icon

Chessy's app icon is original artwork in `assets/icon.svg`, rendered to
`assets/icon.png`. It does not reuse the template icon or bundled board-piece art.

# Expo template notice

The entry-point scaffold comes from `expo-template-blank-typescript@57.0.31`.
The following notice applies to that template material, not a license grant for
all Chessy code.

```text
The MIT License (MIT)

Copyright (c) 2015-present 650 Industries, Inc. (aka Expo)

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```
