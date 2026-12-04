import { withChoice, withClock, withClockSetTo, withFlag, type RunState } from '../systems/runState';
import { ENDING_IDS, type EndingId } from '../systems/saveData';
import { CLUES, extraIdsOf } from './clues';
import { canStartNext, nextStep, nightOver, startNext } from './night';
import { openingBeat } from './opening';
import type { StoryChoice, StoryLine } from './types';
import { SEATS } from './visitData';
import { rayKeys } from './visitData2';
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

const FINALE = 'finale';
const ENDING = 'ending';

/** Clock minutes: 3:50, 3:52 (telling him everything), 3:58, 4:00 AM. */
export const FINALE_AT = 290;
export const TELL_AT = 292;
export const CRASH_AT = 298;
export const END_AT = 300;

/** Seconds of quiet in the store before Daniel stands up by himself. */
export const FINALE_DELAY_S = 20;

export const FINAL_CHOICES: StoryChoice[] = [
  { id: 'show', label: 'fin.show' },
  { id: 'go', label: 'fin.go' },
  { id: 'loop', label: 'fin.loop' },
];

/** The fourth choice, only for a night where every extra clue was found (the secret ending). */
export const SECRET_CHOICE: StoryChoice = { id: 'tell', label: 'fin.tell' };

const ENDING_FOR: Record<string, EndingId> = { show: 'prevented', go: 'failed', loop: 'loop', tell: 'secret' };

const OPTIONAL_IDS = CLUES.filter((c) => !c.core).map((c) => c.id);

/** All six optional clues found tonight: Sam can tell him everything. */
export function secretOpen(run: RunState): boolean {
  return run.chapter === 1 && OPTIONAL_IDS.every((id) => run.clues.includes(id));
}

/**
 * Chapter 2 (STORY_OUTLINE section 7): whether Daniel waits or goes, the night turns on Ray. With
 * his keys it is an ordinary night; with him driving it is the fourteenth again.
 */
export const FINAL_CHOICES_2: StoryChoice[] = [
  { id: 'wait', label: 'fin2.wait' },
  { id: 'go', label: 'fin.go' },
];

/** Chapter 2's third choice: Ray's keys, Mrs. Hale in the store and every extra clue. */
export const ORANGES_CHOICE: StoryChoice = { id: 'oranges', label: 'fin2.oranges' };

export function orangesOpen(run: RunState): boolean {
  return (
    run.chapter === 2 &&
    rayKeys(run) &&
    seatOf(run, 'hale') !== null &&
    extraIdsOf(2).every((id) => run.clues.includes(id))
  );
}

/** What the player can choose at the door tonight. */
export function finalChoices(run: RunState): StoryChoice[] {
  if (run.chapter === 2) return orangesOpen(run) ? [...FINAL_CHOICES_2, ORANGES_CHOICE] : FINAL_CHOICES_2;
  return secretOpen(run) ? [...FINAL_CHOICES, SECRET_CHOICE] : FINAL_CHOICES;
}

function endingFor(run: RunState, choice: string): EndingId | undefined {
  if (!finalChoices(run).some((c) => c.id === choice)) return undefined;
  if (run.chapter !== 2) return ENDING_FOR[choice];
  if (choice === ORANGES_CHOICE.id) return 'oranges';
  return rayKeys(run) ? 'ordinary' : 'again';
}

export function finaleState(run: RunState): FinaleState | null {
  const state = run.flags[FINALE];
  return state === 'stand' || state === 'door' || state === 'playing' || state === 'over' ? state : null;
}

export function endingOf(run: RunState): EndingId | null {
  const ending = run.flags[ENDING];
  return typeof ending === 'string' && (ENDING_IDS as readonly string[]).includes(ending) ? (ending as EndingId) : null;
}

/** Act 2 is over and nothing else is going on: Daniel can stand up. */
export function canStartFinale(run: RunState): boolean {
  return openingBeat(run) === 'opening-explore' && !phaseOf(run) && nightOver(run) && finaleState(run) === null;
}

export function startFinale(run: RunState): RunState {
  if (!canStartFinale(run)) return run;
  let next = withFlag(withClock(run, FINALE_AT), FINALE, 'stand');
  next = withFlag(next, 'seated:daniel', SEATS.door);
  // Ray's ten minutes are up: he goes back out to his van (unless Sam has his keys).
  if (seatOf(next, 'ray') !== null && !rayKeys(next)) next = withFlag(next, 'seated:ray', 'left');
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
  const ray: StoryLine[] = rayKeys(run)
    ? [{ text: 'fin2.raySleeps' }]
    : run.choices['ray-2'] === 'rest'
      ? [{ text: 'fin.rayUp' }, { speaker: 'sp.ray', text: 'fin.rayThanks' }, { text: 'fin.rayOut' }]
      : [];
  const hale: StoryLine[] = run.chapter === 2 && seatOf(run, 'hale') !== null ? [{ text: 'fin2.hale' }] : [];
  return [...ray, ...hale, { speaker: 'sp.daniel', text: 'fin.daniel' }, { text: 'fin.toDoor' }];
}

/** The scene walked him to the door. */
export function atDoor(run: RunState): RunState {
  return finaleState(run) === 'stand' ? withFlag(run, FINALE, 'door') : run;
}

/**
 * The final choice. Showing him the receipt keeps him inside; letting him go sends him out.
 * Telling him everything (only with every extra clue) starts at 3:52: the two of them leave
 * through the back before 3:58, and the ending's beats move him and the clock.
 */
export function chooseEnding(run: RunState, choice: string): RunState {
  const ending = endingFor(run, choice);
  if (finaleState(run) !== 'door' || !ending) return run;
  let next = withFlag(withFlag(withChoice(run, 'final', choice), ENDING, ending), FINALE, 'playing');
  if (choice === 'show') next = withFlag(next, 'seated:daniel', SEATS.inside);
  if (choice === 'wait') next = withFlag(next, 'seated:daniel', SEATS.window);
  if (choice === 'go') next = withFlag(next, 'seated:daniel', 'left');
  const slow = choice === SECRET_CHOICE.id || choice === ORANGES_CHOICE.id;
  return withClock(next, slow ? TELL_AT : CRASH_AT);
}

/** The ending played out: 4:00 AM, or 11:00 PM again when the night loops. */
export function finishEnding(run: RunState): RunState {
  if (finaleState(run) !== 'playing') return run;
  const over = withFlag(run, FINALE, 'over');
  const ending = endingOf(run);
  return ending === 'loop' || ending === 'again' ? withClockSetTo(over, 0) : withClock(over, END_AT);
}
