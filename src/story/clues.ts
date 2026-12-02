import type { TextKey } from '../i18n/text';

/**
 * Every clue in the game (STORY_OUTLINE section 5). Titles and texts state facts only, never
 * conclusions: players draw those themselves. Core clues (C1 to C9) are all on the main path;
 * optional ones (O1 to O6) reward looking around and feed stream chat theories.
 */

export type ClueId = 'C1' | 'C2' | 'C3' | 'C4' | 'C5' | 'C6' | 'C7' | 'C8' | 'C9' | 'O1' | 'O2' | 'O3' | 'O4' | 'O5' | 'O6';

export interface Clue {
  id: ClueId;
  title: TextKey;
  text: TextKey;
  core: boolean;
}

const clue = (id: ClueId, core: boolean): Clue => ({ id, title: `clue.${id}`, text: `clue.${id}.text`, core });

/** Words in src/i18n (`clue.<id>` and `clue.<id>.text`). */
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
];

export const CORE_IDS = CLUES.filter((c) => c.core).map((c) => c.id);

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
};

/** Hints for the extra clues not found in this run, in clue order. */
export function missedExtras(found: readonly string[]): TextKey[] {
  return CLUES.filter((c) => !c.core && !found.includes(c.id)).flatMap((c) => EXTRA_HINTS[c.id] ?? []);
}

export function isClueId(value: unknown): value is ClueId {
  return typeof value === 'string' && CLUES.some((c) => c.id === value);
}

export function clueById(id: string): Clue | undefined {
  return CLUES.find((c) => c.id === id);
}

/** Core clues found, for the HUD ("3/9 clues"). */
export function coreFound(found: readonly string[]): number {
  return CORE_IDS.filter((id) => found.includes(id)).length;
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
