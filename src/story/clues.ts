import type { TextKey } from '../i18n/text';
import type { ChapterId } from '../systems/runState';

/**
 * Every clue in the game (STORY_OUTLINE sections 5 and 7). Titles and texts state facts only,
 * never conclusions: players draw those themselves. Core clues are all on the main path; optional
 * ones reward looking around and feed stream chat theories. Chapter 1 has C1 to C9 and O1 to O6.
 * Chapter 2 keeps C3, C4 and C6 (the same slip, receipt and recording) and adds N1 to N6, with
 * the extras X1 to X4. Each chapter's board shows only its own clues.
 */

export type ClueId =
  | 'C1' | 'C2' | 'C3' | 'C4' | 'C5' | 'C6' | 'C7' | 'C8' | 'C9'
  | 'O1' | 'O2' | 'O3' | 'O4' | 'O5' | 'O6'
  | 'N1' | 'N2' | 'N3' | 'N4' | 'N5' | 'N6'
  | 'X1' | 'X2' | 'X3' | 'X4';

export interface Clue {
  id: ClueId;
  title: TextKey;
  text: TextKey;
  core: boolean;
}

const clue = (id: ClueId, core: boolean): Clue => ({ id, title: `clue.${id}`, text: `clue.${id}.text`, core });

/** Chapter 1's clues. Words in src/i18n (`clue.<id>` and `clue.<id>.text`). */
export const CLUES: readonly Clue[] = [
  clue('C1', true),
  clue('C2', true),
  clue('C3', true),
  clue('C4', true),
  clue('C5', true),
  clue('C6', true),
  clue('C7', true),
  clue('C8', true),
  clue('C9', true),
  clue('O1', false),
  clue('O2', false),
  clue('O3', false),
  clue('O4', false),
  clue('O5', false),
  clue('O6', false),
];

/** Chapter 2's clues, in the order the night finds them. */
export const CLUES_2: readonly Clue[] = [
  clue('N1', true),
  clue('N2', true),
  clue('C3', true),
  clue('N3', true),
  clue('C4', true),
  clue('C6', true),
  clue('N4', true),
  clue('N5', true),
  clue('N6', true),
  clue('X3', false),
  clue('X4', false),
  clue('X1', false),
  clue('X2', false),
];

const BY_CHAPTER: Record<ChapterId, readonly Clue[]> = { 1: CLUES, 2: CLUES_2 };

/** The clues one chapter's board shows. */
export function cluesOf(chapter: ChapterId): readonly Clue[] {
  return BY_CHAPTER[chapter];
}

/** Core clue ids of a chapter, in board order. */
export function coreIdsOf(chapter: ChapterId): ClueId[] {
  return cluesOf(chapter).filter((c) => c.core).map((c) => c.id);
}

/** Optional clue ids of a chapter. */
export function extraIdsOf(chapter: ChapterId): ClueId[] {
  return cluesOf(chapter).filter((c) => !c.core).map((c) => c.id);
}

/** Every clue of every chapter (shared ones once). */
export const ALL_CLUES: readonly Clue[] = [...CLUES, ...CLUES_2.filter((c) => !CLUES.some((d) => d.id === c.id))];

/** The run's clues that belong to its chapter (anything else is dropped as the story syncs). */
export function inChapter(chapter: ChapterId, found: readonly string[]): string[] {
  const ids = cluesOf(chapter).map((c) => c.id as string);
  return found.filter((id) => ids.includes(id));
}

/** Pairs of clues the clue board connects once both are found (never a puzzle). */
export const CLUE_LINKS: readonly (readonly [ClueId, ClueId])[] = [
  ['C1', 'C4'],
  ['C1', 'C2'],
  ['C2', 'C7'],
  ['C6', 'C7'],
  ['C3', 'O2'],
  ['C8', 'C9'],
  ['O2', 'O3'],
  ['O4', 'C2'],
  ['O5', 'C5'],
  ['O6', 'C1'],
  // Chapter 2.
  ['N1', 'C4'],
  ['N1', 'C3'],
  ['N2', 'N6'],
  ['N3', 'N5'],
  ['C6', 'N4'],
  ['X1', 'N2'],
  ['X2', 'N3'],
  ['X3', 'N5'],
  ['X4', 'N1'],
];

/** Chapter 1's core clue ids. */
export const CORE_IDS = coreIdsOf(1);

/**
 * Where to look for each extra clue, said vaguely: the ending screen lists the ones not found
 * tonight until the secret ending (which needs all six) has been seen.
 */
export const EXTRA_HINTS: Readonly<Partial<Record<ClueId, TextKey>>> = {
  O1: 'end.miss.O1',
  O2: 'end.miss.O2',
  O3: 'end.miss.O3',
  O4: 'end.miss.O4',
  O5: 'end.miss.O5',
  O6: 'end.miss.O6',
  X1: 'end.miss.X1',
  X2: 'end.miss.X2',
  X3: 'end.miss.X3',
  X4: 'end.miss.X4',
};

/** Hints for the extra clues not found in this run, in clue order. */
export function missedExtras(found: readonly string[], chapter: ChapterId = 1): TextKey[] {
  return cluesOf(chapter)
    .filter((c) => !c.core && !found.includes(c.id))
    .flatMap((c) => EXTRA_HINTS[c.id] ?? []);
}

export function isClueId(value: unknown): value is ClueId {
  return typeof value === 'string' && ALL_CLUES.some((c) => c.id === value);
}

export function clueById(id: string): Clue | undefined {
  return ALL_CLUES.find((c) => c.id === id);
}

/** Core clues found, for the HUD ("3/9 clues"). */
export function coreFound(found: readonly string[], chapter: ChapterId = 1): number {
  return coreIdsOf(chapter).filter((id) => found.includes(id)).length;
}

/** How many core clues a chapter has. */
export function coreTotal(chapter: ChapterId): number {
  return coreIdsOf(chapter).length;
}

/** Found clues connected to this one. */
export function linkedFound(id: ClueId, found: readonly string[]): ClueId[] {
  const out: ClueId[] = [];
  for (const [a, b] of CLUE_LINKS) {
    if (a === id && found.includes(b)) out.push(b);
    if (b === id && found.includes(a)) out.push(a);
  }
  return out;
}
