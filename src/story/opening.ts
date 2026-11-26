import { withFlag, type RunState } from '../systems/runState';
import { isRead } from './messages';

/**
 * The first minutes of the shift (STORY_OUTLINE beat 1): read the manager's message, keep the
 * counter clean, then look around until the first customer. Worked out from what the player has
 * done, so the order never matters and old saves land in the right place. Objectives and the
 * rest of the night are in beats.ts.
 */

export type OpeningBeat = 'opening-message' | 'opening-clean' | 'opening-explore';

export const COUNTER_CLEAN = 'counter-clean';
export const PHONE_PROMPTED = 'phone-prompted';

export function openingBeat(run: RunState): OpeningBeat {
  if (!isRead(run, 'doyle-1')) return 'opening-message';
  if (run.flags[COUNTER_CLEAN] !== true) return 'opening-clean';
  return 'opening-explore';
}

export function wipeCounter(run: RunState): RunState {
  return withFlag(run, COUNTER_CLEAN, true);
}
