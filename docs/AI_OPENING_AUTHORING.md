# Instructions for AI agents: writing opening JSON files

This guide is for AI agents (and people) adding openings to the trainer.
Read it all before you write a file. The two rules that matter most:

1. **Every move must be checked against a trusted source.** Do not write lines from memory alone.
2. **Every file must pass `npm run validate`** before you commit it.

---

## 1. Where the files go

- One opening per file: `openings/<opening-id>.json`, for example `openings/vienna-game.json`.
- Sub-folders are allowed, such as `openings/e4/vienna-game.json`.
- The JSON Schema is in [`openings/schema.json`](../openings/schema.json). Add `"$schema": "./schema.json"` so editors can check the file.
- Every `.json` file in the folder is picked up automatically (bundled by Vite); there is no index to update.

## 2. Template

```json
{
  "$schema": "./schema.json",
  "id": "vienna-game",
  "name": "Vienna Game",
  "eco": "C25",
  "side": "white",
  "description": "1–3 sentences on the main ideas and plans of the opening.",
  "tags": ["e4", "open game"],
  "sources": [
    { "title": "Lichess – Vienna Game", "url": "https://lichess.org/opening/Vienna_Game" },
    { "title": "Wikipedia – Vienna Game", "url": "https://en.wikipedia.org/wiki/Vienna_Game" }
  ],
  "variations": [
    {
      "id": "vienna-gambit",
      "name": "Vienna Gambit",
      "eco": "C29",
      "description": "What this specific line is about.",
      "moves": [
        { "san": "e4", "explanation": "Occupies the centre and frees the queen and bishop." },
        { "san": "e5", "explanation": "Black claims an equal share of the centre." },
        { "san": "Nc3", "explanation": "Develops and supports a later f4 push." }
      ]
    }
  ]
}
```

### Field rules

| Field                 | Required             | Rules                                                                                                                 |
| --------------------- | -------------------- | --------------------------------------------------------------------------------------------------------------------- |
| `id`                  | yes                  | kebab-case, unique across all files, same as the file name                                                            |
| `name`                | yes                  | Standard English name, spelled as in the [Lichess chess-openings list](https://github.com/lichess-org/chess-openings) |
| `eco`                 | recommended          | ECO code (`A00`–`E99`) of the opening root                                                                            |
| `side`                | recommended          | `"white"` or `"black"`: the side that _chooses_ this opening (Sicilian = black, London = white)                       |
| `description`         | recommended          | 1–3 sentences on plans, not a move list                                                                               |
| `sources`             | **yes, in practice** | At least 2 links from section 4 that confirm the lines                                                                |
| `variations[].id`     | yes                  | kebab-case, unique inside the file                                                                                    |
| `variations[].name`   | yes                  | Standard variation name, e.g. `"Najdorf: 6.Be3 e5"`                                                                   |
| `variations[].eco`    | recommended          | ECO code of the final position of the line                                                                            |
| `variations[].moves`  | yes                  | **All** half-moves from move 1, White first, alternating                                                              |
| `moves[].san`         | yes                  | Standard Algebraic Notation (see below)                                                                               |
| `moves[].explanation` | yes, in practice     | 1–2 sentences: _why_ the move is played                                                                               |

### SAN rules (checked by the validator)

- Pieces: `K Q R B N`. Pawns have no letter: `e4`, `exd5`.
- Castling uses the letter O: `O-O` and `O-O-O` (not zeros).
- Add `+` for check and `#` for mate (`Bb4+`). The app ignores `+ # ! ?` when it compares moves, but the validator warns if your SAN differs from the canonical form.
- Disambiguation only when needed: `Nbd2`, `R1e2`.
- Promotion: `e8=Q`.
- No move numbers and no annotations in `san`. Put commentary in `explanation`.

### How long should a line be?

- 10–20 half-moves (5–10 full moves) is ideal: long enough to reach the typical middlegame structure, short enough to memorise.
- End the line at a **quiet, well-known position** that theory calls the main tabiya, not in the middle of a capture sequence.
- Each variation is a separate, complete line. Shared opening moves are simply repeated in each variation.
- 2–5 variations per opening: the main line first, then the most popular alternatives.

### How to write explanations

- Explain the **idea**: what the move attacks, defends, prepares or prevents. For example: _"Pins the f6-knight, a defender of d5."_
- Be concrete and short: 1–2 sentences, about 25 words at most.
- Name squares and pieces instead of vague praise ("good move", "develops nicely").
- For the opponent's moves, explain them too. The user plays both sides.
- Never invent evaluations or historical claims you have not checked.

## 3. Workflow for an agent

1. **Pick the opening and its main lines.** Use the [Lichess opening list (TSV)](https://github.com/lichess-org/chess-openings) for the exact name, ECO code and move order of each named variation.
2. **Check that each move is mainstream.** Step through the line in the [Lichess opening explorer](https://lichess.org/analysis#explorer) (Masters database) or the [Chess.com explorer](https://www.chess.com/explorer). A move played rarely by masters should not be in a training line unless it is the named variation itself.
3. **Check the end position with an engine.** Use the [Lichess analysis board](https://lichess.org/analysis), which runs Stockfish in the browser. If the final position is clearly losing for one side, the line is wrong or ends too early.
4. **Write the explanations.** Base them on the sources in section 4: Wikipedia, Wikibooks, Lichess or Chess.com opening pages, or the books listed there.
5. **List your sources** in the `sources` array (at least 2).
6. **Validate:**
   ```bash
   npm run validate
   ```
   Fix every `ERROR`. `warn` lines (missing explanation, very short line, no sources) should also be fixed.
7. **Test in the app:** run `npm run dev` and open the address it prints. Read your line in **Study** mode, then play it through once in **Practice** mode.

### Automated checks an agent can run

```bash
# Validate one file
node scripts/validate.ts openings/vienna-game.json

# Validate everything (non-zero exit on error)
npm run validate
```

Lichess also exposes the explorer as an HTTP API ([docs](https://lichess.org/api#tag/Opening-Explorer)). Example: `https://explorer.lichess.ovh/masters?play=e2e4,e7e5` (moves in UCI). Lichess [now requires an OAuth token](https://lichess.org/@/thibault/blog/the-opening-explorer-now-requires-authentication/FSWh9Zg3) for explorer requests, so if you get 401 or 429 responses, use the website instead.

## 4. Trusted resources

Prefer sources higher in each list. Cross-check every line with **at least two** of them.

### Opening databases and explorers (best for move orders)

| Resource                                                                                                                      | What it is good for                                                                                                 |
| ----------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| [Lichess opening explorer](https://lichess.org/analysis#explorer)                                                             | Master and online game statistics for every position. Free.                                                         |
| [Lichess opening pages](https://lichess.org/opening)                                                                          | Name, ECO, popularity and short descriptions for each named opening.                                                |
| [lichess-org/chess-openings](https://github.com/lichess-org/chess-openings)                                                   | Open data set (TSV) of about 3,500 named openings with ECO code and move order. The canonical source for **names**. |
| [Lichess game database](https://database.lichess.org/)                                                                        | Monthly PGN dumps of all rated games, for statistics at scale.                                                      |
| [Chess.com opening explorer](https://www.chess.com/explorer) and [Chess.com openings library](https://www.chess.com/openings) | Master game statistics plus articles on each opening.                                                               |
| [365Chess opening explorer](https://www.365chess.com/opening.php) and [ECO list](https://www.365chess.com/eco.php)            | Large master game database, ECO lookup.                                                                             |
| [ChessBase online database](https://database.chessbase.com/)                                                                  | Millions of master games, from the long-standing professional database publisher.                                   |
| [Chessgames.com ECO index](https://www.chessgames.com/chessecohelp.html)                                                      | ECO codes with their move sequences and example games.                                                              |

### Reference articles (best for ideas and explanations)

| Resource                                                                                                                                          | Notes                                                                                                                        |
| ------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| [Wikipedia – Chess opening](https://en.wikipedia.org/wiki/Chess_opening) and [List of ECO codes](https://en.wikipedia.org/wiki/List_of_ECO_codes) | Each major opening has a detailed, referenced article.                                                                       |
| [Wikibooks – Chess Opening Theory](https://en.wikibooks.org/wiki/Chess_Opening_Theory)                                                            | A move-by-move opening tree with explanations, CC BY-SA licensed. Its URL follows the moves, e.g. `.../1._e4/1...e5/2._Nf3`. |
| [Chessprogramming wiki – ECO](https://www.chessprogramming.org/ECO)                                                                               | Technical background on the ECO classification.                                                                              |
| [ChessPub forum](https://www.chesspub.com/)                                                                                                       | Discussion of current opening theory by strong players.                                                                      |
| [Edward Winter – Chess Notes](https://www.chesshistory.com/winter/)                                                                               | The authority for chess history, if you mention who invented or named an opening.                                            |
| [Stockfish](https://stockfishchess.org/)                                                                                                          | The strongest open-source engine, for checking evaluations (also built into the Lichess analysis board).                     |

### Free, public-domain books (classical principles; check old lines against a modern database)

| Book                                                                                            | Links                                                                                                                                                          |
| ----------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| J. R. Capablanca – _Chess Fundamentals_ (1921)                                                  | [Project Gutenberg #33870](https://www.gutenberg.org/ebooks/33870) (HTML/EPUB/TXT), [archive.org PDF scan](https://archive.org/details/chessfundamental00capa) |
| Edward Lasker – _Chess Strategy_ (1915). Has a large opening section.                           | [Project Gutenberg #5614](https://www.gutenberg.org/ebooks/5614), [archive.org PDF scan](https://archive.org/details/chessstrategy00lask_0)                    |
| Edward Lasker – _Chess and Checkers: The Way to Mastership_ (1918)                              | [Project Gutenberg #4913](https://www.gutenberg.org/ebooks/4913)                                                                                               |
| Howard Staunton – _The Blue Book of Chess_                                                      | [Project Gutenberg #16377](https://www.gutenberg.org/ebooks/16377)                                                                                             |
| Wilhelm Steinitz – _The Modern Chess Instructor_ (1889). Includes opening analysis.             | [archive.org PDF scan](https://archive.org/details/modernchessinstr00steirich)                                                                                 |
| Freeborough & Ranken – _Chess Openings Ancient and Modern_ (1889). A classic opening reference. | [Online Books Page entry (HathiTrust scans)](https://onlinebooks.library.upenn.edu/webbin/who/Freeborough%2c%20E%2e%20%28Edward%29%2c%201830%2d1896)           |
| All public-domain chess books on Project Gutenberg                                              | [gutenberg.org – subject: Chess](https://www.gutenberg.org/ebooks/subject/1677)                                                                                |

> **Warning about old books:** theory from 1889–1921 is often outdated, and old books use descriptive notation (P-K4 = e4). Use them for _principles and explanations_. Always confirm the _move order_ in a modern database (Lichess or Chess.com explorer).

### Modern (copyrighted) books: cite them, never copy them

These are widely trusted, but copyright protects their text. You may name them as a source. Paraphrase ideas and never paste passages.

- _Modern Chess Openings_ (MCO), 15th edition, Nick de Firmian. The classic one-volume reference.
- _Fundamental Chess Openings_, Paul van der Sterren. Explains the ideas behind every major opening.
- _Encyclopaedia of Chess Openings_ (ECO), Chess Informant. The origin of the A00–E99 codes.
- _Chess Openings for Kids_, John Watson and Graham Burgess. Beginner-friendly explanations.

## 5. Checklist before you commit

- [ ] File name equals `id`; the `id` is unique.
- [ ] Name and ECO match the Lichess chess-openings list.
- [ ] Each line was checked move by move in an explorer (Masters database).
- [ ] Each line ends in a known, quiet position.
- [ ] Every move has an explanation of 1–2 sentences.
- [ ] `sources` lists at least 2 trusted references.
- [ ] `npm run validate` prints `0 error(s), 0 warning(s)`.
- [ ] Read in Study mode and played through once in Practice mode.
