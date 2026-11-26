import { syncStory } from './story/beats';
import type { RunState } from './systems/runState';
import { session } from './systems/session';

/**
 * Applies a story change to the current run and brings the beat and objective up to date, then
 * saves (through the session). Scenes and UI use this for anything that moves the story.
 */
export function advance(change: (run: RunState) => RunState = (run) => run): void {
  session.update((run) => syncStory(change(run)));
}
