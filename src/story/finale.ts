import { withChoice, withClock, withClockSetTo, withFlag, type RunState } from '../systems/runState';
import type { EndingId } from '../systems/saveData';
import { canStartNext, nextStep, nightOver, startNext } from './night';
import { openingBeat } from './opening';
import type { StoryChoice, StoryLine } from './types';
import { SEATS } from './visitData';
import { phaseOf, seatOf } from './visits';

/**
 * Act 3 (STORY_OUTLINE beats 14 to 16). After the last receipt the player decides when to look
 * up (the counter's Decide, or by itself after a quiet spell). At 3:50 Daniel stands and walks to
 * the door; Ray, if he rested, goes out to his van. Then the final choice, the ending, 4:00 AM.
 *
 *   stand    Daniel walks to the door (the scene animates it)
 *   door     he waits there: the final choice (no timer; the clue board stays open to the player)
 *   playing  the ending plays out
 *   over     the ending screen
 * The state is a run flag, so Continue lands on the same moment.
 */

export type FinaleState = 'stand' | 'door' | 'playing' | 'over';
export type MvpEnding = Exclude<EndingId, 'secret'>;

const FINALE = 'finale';
const ENDING = 'ending';

/** Clock minutes: 3:50, 3:58, 4:00 AM. */
export const FINALE_AT = 290;
export const CRASH_AT = 298;
export const END_AT = 300;

/** Seconds of quiet in the store before Daniel stands up by himself. */
export const FINALE_DELAY_S = 20;

export const FINAL_CHOICES: StoryChoice[] = [
  { id: 'show', label: 'Show him the receipt.' },
  { id: 'go', label: 'Let him go.' },
  { id: 'loop', label: 'Go to the back and write the note.' },
];

const ENDING_FOR: Record<string, MvpEnding> = { show: 'prevented', go: 'failed', loop: 'loop' };

export const MVP_ENDINGS: readonly MvpEnding[] = ['prevented', 'failed', 'loop'];

export function finaleState(run: RunState): FinaleState | null {
  const state = run.flags[FINALE];
  return state === 'stand' || state === 'door' || state === 'playing' || state === 'over' ? state : null;
}

export function endingOf(run: RunState): MvpEnding | null {
  const ending = run.flags[ENDING];
  return typeof ending === 'string' && (MVP_ENDINGS as readonly string[]).includes(ending) ? (ending as MvpEnding) : null;
}

/** Act 2 is over and nothing else is going on: Daniel can stand up. */
export function canStartFinale(run: RunState): boolean {
  return openingBeat(run) === 'opening-explore' && !phaseOf(run) && nightOver(run) && finaleState(run) === null;
}

export function startFinale(run: RunState): RunState {
  if (!canStartFinale(run)) return run;
  let next = withFlag(withClock(run, FINALE_AT), FINALE, 'stand');
  next = withFlag(next, 'seated:daniel', SEATS.door);
  // Ray's ten minutes are up: he goes back out to his van.
  if (seatOf(next, 'ray') !== null) next = withFlag(next, 'seated:ray', 'left');
  return next;
}

/** The counter's button and the quiet timer both move the night on with this. */
export function canContinue(run: RunState): boolean {
  return canStartNext(run) || canStartFinale(run);
}

export function continueNight(run: RunState): RunState {
  if (canStartNext(run)) return startNext(run);
  return startFinale(run);
}

/** How long the store stays quiet before the next step starts by itself. */
export function quietDelayS(run: RunState): number {
  return canStartNext(run) ? (nextStep(run)?.delayS ?? 60) : FINALE_DELAY_S;
}

/** What is said as he stands (played once). */
export function standLines(run: RunState): StoryLine[] {
  const ray: StoryLine[] =
    run.choices['ray-2'] === 'rest'
      ? [{ text: 'Ray gets up, keys in hand.' }, { speaker: 'RAY', text: "Ten minutes. I'm good now. Thanks, Sam." }, { text: 'He goes out to his van.' }]
      : [];
  return [...ray, { speaker: 'MAN IN THE BLUE JACKET', text: "Rain's easing. My daughter's waiting." }, { text: 'He walks to the front door.' }];
}

/** The scene walked him to the door. */
export function atDoor(run: RunState): RunState {
  return finaleState(run) === 'stand' ? withFlag(run, FINALE, 'door') : run;
}

/** The final choice. Showing him the receipt keeps him inside; letting him go sends him out. */
export function chooseEnding(run: RunState, choice: string): RunState {
  const ending = ENDING_FOR[choice];
  if (finaleState(run) !== 'door' || !ending) return run;
  let next = withFlag(withFlag(withChoice(run, 'final', choice), ENDING, ending), FINALE, 'playing');
  if (choice === 'show') next = withFlag(next, 'seated:daniel', SEATS.inside);
  if (choice === 'go') next = withFlag(next, 'seated:daniel', 'left');
  return withClock(next, CRASH_AT);
}

/** The ending played out: 4:00 AM, or 11:00 PM again when the night loops. */
export function finishEnding(run: RunState): RunState {
  if (finaleState(run) !== 'playing') return run;
  const over = withFlag(run, FINALE, 'over');
  return endingOf(run) === 'loop' ? withClockSetTo(over, 0) : withClock(over, END_AT);
}
