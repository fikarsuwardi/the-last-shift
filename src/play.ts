import { syncStory } from './story/beats';
import { setupChapter } from './story/chapter';
import type { ChapterId, RunState } from './systems/runState';
import { session } from './systems/session';

/**
 * Applies a story change to the current run and brings the beat and objective up to date, then
 * saves (through the session). Scenes and UI use this for anything that moves the story.
 */
export function advance(change: (run: RunState) => RunState = (run) => run): void {
  session.update((run) => syncStory(change(run)));
}

/**
 * Starts a new run of a chapter. Chapter 2 remembers the last ending reached (progress from before
 * 1.6 does not know it: the last ending in the list stands in).
 */
export function beginNew(chapter: ChapterId): void {
  const { last, endings } = session.progress;
  session.startNew(chapter);
  advance((run) => setupChapter(run, last ?? endings.at(-1)));
}
