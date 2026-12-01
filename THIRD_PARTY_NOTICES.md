# Third-party notices

This project bundles the following third-party works. They are **not** covered by the project's MIT license; each keeps its own license, listed below.

## chess.js

- Files: `vendor/chess.js`
- Version: 1.4.0
- Source: <https://github.com/jhlywa/chess.js>
- License: BSD 2-Clause. The full text is in [`vendor/chess.js.LICENSE`](vendor/chess.js.LICENSE).
- Copyright (c) 2025, Jeff Hlywa

## "cburnett" chess pieces

- Files: `assets/pieces/cburnett/*.svg`
- Author: Colin M.L. Burnett
- Source: [Wikimedia Commons – SVG chess pieces](https://commons.wikimedia.org/wiki/Category:SVG_chess_pieces); the files were extracted from the [`@lichess-org/chessground`](https://github.com/lichess-org/chessground) package.
- License: GPLv2 or later (the author also released the set under the GFDL and a BSD license; see the Wikimedia Commons file pages).
- The SVG files are distributed unmodified as separate files. They are not compiled into the project's code.

If you need a project that is MIT-only with no GPL assets, replace the files in `assets/pieces/` with another piece set and update the `--theme-piece-set-*` CSS variables in `css/style.css`.

## Trademarks and trade dress

"Chess.com" is a trademark of its owner. This project is not affiliated with or endorsed by Chess.com, Lichess or any other site mentioned. The board's colour scheme is inspired by the common green board style. No Chess.com images, code or assets are included.
