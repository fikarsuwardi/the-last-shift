import { withClock, withFlag, type RunState } from '../systems/runState';
import { CALL_FLAG, callState } from './calls';
import { openingBeat } from './opening';
import { phaseOf, startVisit, visitDone } from './visits';

/**
 * The night after the opening: customers and events in order (STORY_OUTLINE section 3). A step
 * starts when the player waits at the counter, or by itself after `delayS` seconds with no panel
 * open (never a visible countdown). Act 1 waits for the player; Act 2 escalates quickly.
 */

export interface StoryEvent {
  id: string;
  /** Clock minute it happens. */
  at: number;
  objective: string;
  /** Objects that get a ring while it is going on. */
  attention: string[];
  /** Extra state when it starts (a receipt printing, a phone ringing). */
  onStart?: (run: RunState) => RunState;
  /** True once the player has done what the event asks. */
  complete: (run: RunState) => boolean;
}

export interface Step {
  id: string;
  kind: 'visit' | 'event';
  /** Seconds of quiet (no panel open) before it starts by itself. */
  delayS: number;
  /** The counter button that starts it now. */
  waitLabel: string;
  /** The objective once this step is done and the next has not started. */
  after: string;
}

export const EVENTS: Record<string, StoryEvent> = {
  'quiet-print': {
    id: 'quiet-print',
    at: 240,
    objective: 'The printer is printing by itself.',
    attention: ['printer'],
    onStart: (run) => withFlag(run, 'printed:blank-307', true),
    complete: (run) => run.flags['read-receipt:blank-307'] === true,
  },
  'cctv-anomaly': {
    id: 'cctv-anomaly',
    at: 252,
    objective: 'Something moved on camera 4. Check the CCTV.',
    attention: ['cctv'],
    complete: (run) => run.clues.includes('C6'),
  },
  'locker-note': {
    id: 'locker-note',
    at: 255,
    objective: 'Check your locker in the back room.',
    attention: ['backroom-door', 'br-locker'],
    complete: (run) => run.clues.includes('C7'),
  },
  'doyle-call': {
    id: 'doyle-call',
    at: 275,
    objective: 'Mr. Doyle is calling.',
    attention: ['phone'],
    onStart: (run) => withFlag(run, CALL_FLAG, 'ringing'),
    complete: (run) => callState(run) === 'done',
  },
  'last-receipt': {
    id: 'last-receipt',
    at: 285,
    objective: 'The printer printed one more receipt.',
    attention: ['printer'],
    onStart: (run) => withFlag(run, 'printed:last-receipt', true),
    complete: (run) => run.flags['read-receipt:last-receipt'] === true,
  },
};

export const NIGHT: readonly Step[] = [
  { id: 'daniel-1', kind: 'visit', delayS: 75, waitLabel: 'Wait for a customer', after: 'The receipt is dated tomorrow. Look around, or wait at the counter.' },
  { id: 'hale-1', kind: 'visit', delayS: 60, waitLabel: 'Wait for the next customer', after: 'Quiet again. Look around, or wait at the counter.' },
  { id: 'noor', kind: 'visit', delayS: 60, waitLabel: 'Wait for the next customer', after: 'Quiet again. Look around, or wait at the counter.' },
  { id: 'ray-1', kind: 'visit', delayS: 60, waitLabel: 'Wait for the next customer', after: 'Nearly three. Wait at the counter.' },
  { id: 'quiet-print', kind: 'event', delayS: 40, waitLabel: 'Wait', after: 'It printed 03:07. Wait.' },
  { id: 'daniel-2', kind: 'visit', delayS: 4, waitLabel: 'Wait', after: 'He is waiting by the window.' },
  { id: 'cctv-anomaly', kind: 'event', delayS: 8, waitLabel: 'Wait', after: 'Someone was in the storage room.' },
  { id: 'locker-note', kind: 'event', delayS: 1, waitLabel: 'Wait', after: 'Your own handwriting. Go back to the store.' },
  { id: 'hale-2', kind: 'visit', delayS: 6, waitLabel: 'Wait', after: 'Twenty years ago tonight. Look around.' },
  { id: 'ray-2', kind: 'visit', delayS: 25, waitLabel: 'Wait for the next customer', after: 'Look around. Something else is coming.' },
  { id: 'doyle-call', kind: 'event', delayS: 15, waitLabel: 'Wait', after: "Whatever is printing, don't read it." },
  { id: 'last-receipt', kind: 'event', delayS: 30, waitLabel: 'Wait', after: 'Decide.' },
];

export type StepState = 'pending' | 'active' | 'done';

export function stepState(run: RunState, step: Step): StepState {
  if (step.kind === 'visit') {
    if (visitDone(run, step.id)) return 'done';
    return run.flags.visit === step.id && phaseOf(run) ? 'active' : 'pending';
  }
  if (run.flags[`done:${step.id}`] === true) return 'done';
  return run.flags[`started:${step.id}`] === true ? 'active' : 'pending';
}

/** The first step not done yet (null once the night up to 3:45 is over). */
export function nextStep(run: RunState): Step | null {
  return NIGHT.find((step) => stepState(run, step) !== 'done') ?? null;
}

/** The step going on right now, if any. */
export function activeStep(run: RunState): Step | null {
  const step = nextStep(run);
  return step && stepState(run, step) === 'active' ? step : null;
}

/** The event going on right now, if any. */
export function activeEvent(run: RunState): StoryEvent | null {
  const step = activeStep(run);
  return step?.kind === 'event' ? EVENTS[step.id] : null;
}

export function canStartNext(run: RunState): boolean {
  if (openingBeat(run) !== 'opening-explore' || phaseOf(run)) return false;
  const step = nextStep(run);
  return !!step && stepState(run, step) === 'pending';
}

export function startNext(run: RunState): RunState {
  if (!canStartNext(run)) return run;
  const step = nextStep(run)!;
  if (step.kind === 'visit') return startVisit(run, step.id);
  const event = EVENTS[step.id];
  const started = withClock(withFlag(run, `started:${step.id}`, true), event.at);
  return event.onStart ? event.onStart(started) : started;
}

/** Marks an event done once its condition is met (called on every story change). */
export function syncNight(run: RunState): RunState {
  const event = activeEvent(run);
  return event && event.complete(run) ? withFlag(run, `done:${event.id}`, true) : run;
}

/** The most recent step that is done (for the waiting objective). */
export function lastDone(run: RunState): Step | null {
  let last: Step | null = null;
  for (const step of NIGHT) {
    if (stepState(run, step) !== 'done') break;
    last = step;
  }
  return last;
}

/** Everything up to the last receipt has happened: the final choice comes next (Milestone 5). */
export function nightOver(run: RunState): boolean {
  return nextStep(run) === null;
}
