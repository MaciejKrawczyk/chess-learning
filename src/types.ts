// Shared types for openings and the trainer.
// Type-only module: it is erased at runtime, so Node can load files that import it.

export type Side = 'white' | 'black';
type File = 'a' | 'b' | 'c' | 'd' | 'e' | 'f' | 'g' | 'h';
type Rank = '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8';
export type Square = `${File}${Rank}`;
export type PromotionPiece = 'q' | 'r' | 'b' | 'n';

/** One half-move of a line, after validation. */
export interface LineMove {
  san: string;
  from: Square;
  to: Square;
  promotion: PromotionPiece | undefined;
  explanation: string;
}

export interface Variation {
  id: string;
  name: string;
  eco: string;
  description: string;
  moves: LineMove[];
}

export interface Source {
  title?: string;
  url?: string;
}

export interface Opening {
  id: string;
  name: string;
  eco: string;
  side: Side | null;
  description: string;
  tags: string[];
  sources: Source[];
  /** File the opening was loaded from (for error messages). */
  source: string;
  variations: Variation[];
}

export interface LoadResult {
  openings: Opening[];
  errors: string[];
}

/** Minimal file shape, satisfied by the browser's File (and easy to fake in tests). */
export interface OpeningFile {
  name: string;
  webkitRelativePath?: string;
  text: () => Promise<string>;
}

export interface Move {
  from: Square;
  to: Square;
}

export interface Arrow extends Move {
  kind: 'hint' | 'learn';
}

/** A piece on the board, as returned by chess.js `board()`. */
export interface BoardPiece {
  square: Square;
  type: 'p' | 'n' | 'b' | 'r' | 'q' | 'k';
  color: 'w' | 'b';
}
export type BoardMatrix = (BoardPiece | null)[][];

/** Message shown in the feedback card. */
export type Feedback =
  | { kind: 'intro' }
  | { kind: 'correct'; san: string }
  | { kind: 'opponent'; san: string }
  | {
      kind: 'wrong';
      san: string;
      line: string;
      other: string | null;
      isStuck: boolean;
      squares: Square[];
    }
  | { kind: 'hint-piece' }
  | { kind: 'hint-move'; san: string; explanation: string }
  | { kind: 'done'; mistakes: number };

/** Select value meaning "pick at random". */
export type Random = '__random__';
export type SideSetting = Side | 'auto' | Random;
export type ModeSetting = 'practice' | 'learn';

export interface Settings {
  opening: string;
  variation: string;
  side: SideSetting;
  autoOpponent: boolean;
  mode: ModeSetting;
}

/** A specific line to play, from a specific side. */
export interface LineChoice {
  opening: Opening;
  variation: Variation;
  side: Side;
}

export type AppMode = 'study' | 'practice';

/** How Study mode lists the moves: annotated notes, or compact pairs ("e4 … c6"). */
export type StudyListView = 'notes' | 'pairs';
