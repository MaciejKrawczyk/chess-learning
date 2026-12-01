// Trainer settings and their persistence in localStorage.
import { pick } from './chess-helpers.ts';
import type { Opening, Random, Settings, Side, StudyListView } from '../types.ts';

export const RANDOM: Random = '__random__';
const STORAGE_KEY = 'opening-trainer';
const STUDY_VIEW_KEY = 'opening-trainer-study-view';

export const DEFAULT_SETTINGS: Readonly<Settings> = {
  opening: RANDOM,
  variation: RANDOM,
  side: RANDOM,
  autoOpponent: false,
  mode: 'practice',
};

function isPartialSettings(value: unknown): value is Partial<Settings> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Reads saved settings; storage can be missing or blocked, so this never throws. */
export function loadSettings(): Settings {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}');
    return { ...DEFAULT_SETTINGS, ...(isPartialSettings(stored) ? stored : {}) };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings: Readonly<Settings>): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Storage can be unavailable (private mode, blocked site data): settings just won't persist.
  }
}

/** Resolves the "Side" setting to a concrete side for this opening. */
export function chooseSide(setting: Settings['side'], opening: Opening): Side {
  if (setting === RANDOM) {
    return pick<Side>(['white', 'black']);
  }
  if (setting === 'auto') {
    return opening.side ?? 'white';
  }
  return setting;
}

/** The Study move-list view chosen last time (defaults to the annotated notes). */
export function loadStudyListView(): StudyListView {
  try {
    return localStorage.getItem(STUDY_VIEW_KEY) === 'pairs' ? 'pairs' : 'notes';
  } catch {
    return 'notes';
  }
}

export function saveStudyListView(view: StudyListView): void {
  try {
    localStorage.setItem(STUDY_VIEW_KEY, view);
  } catch {
    // Storage unavailable: the choice just won't persist.
  }
}
