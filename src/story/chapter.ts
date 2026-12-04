import type { TextKey } from '../i18n/text';
import { withFlag, type ChapterId, type RunState } from '../systems/runState';
import { CHAPTER_ENDINGS, type EndingId } from '../systems/saveData';
import { COUNTER_CLEAN } from './opening';
import type { StoryLine } from './types';

/**
 * Chapters (STORY_OUTLINE section 7). Chapter 2, The Second Night, opens once any chapter 1
 * ending has been reached. It is the same night with the same people, but Sam remembers: the
 * counter is already clean, and a short intro names the last ending reached.
 */

export const INTRO_TOLD = 'told:intro';
const MEMORY = 'memory';

/** Chapter 2 opens after any chapter 1 ending. */
export function chapterTwoOpen(endings: readonly EndingId[]): boolean {
  return CHAPTER_ENDINGS[1].some((e) => endings.includes(e));
}

/** A new run's first state for its chapter. `last` is the last ending the player reached. */
export function setupChapter(run: RunState, last: EndingId | undefined): RunState {
  if (run.chapter !== 2) return run;
  return withFlag(withFlag(run, COUNTER_CLEAN, true), MEMORY, last ?? 'none');
}

const MEMORY_LINES: Record<EndingId | 'none', TextKey> = {
  prevented: 'ch2.mem.prevented',
  failed: 'ch2.mem.failed',
  loop: 'ch2.mem.loop',
  secret: 'ch2.mem.secret',
  again: 'ch2.mem.again',
  ordinary: 'ch2.mem.ordinary',
  oranges: 'ch2.mem.oranges',
  none: 'ch2.mem.none',
};

/** The chapter 2 intro has not played yet. */
export function introPending(run: RunState): boolean {
  return run.chapter === 2 && run.flags[INTRO_TOLD] !== true;
}

/** What plays as chapter 2 starts: the card, the night, what Sam remembers. */
export function introLines(run: RunState): StoryLine[] {
  const memory = run.flags[MEMORY];
  const line = typeof memory === 'string' && memory in MEMORY_LINES ? MEMORY_LINES[memory as EndingId] : MEMORY_LINES.none;
  return [{ text: 'ch2.card' }, { text: 'ch2.intro1' }, { text: line }, { speaker: 'sp.sam', text: 'ch2.intro2' }];
}

export type { ChapterId };
