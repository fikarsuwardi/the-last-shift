import type { TextKey } from '../i18n/text';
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
  objective: TextKey;
  /** Objects that get a ring while it is going on. */
  attention: string[];
  /** Extra state when it starts (a receipt printing, a phone ringing). */
  onStart?: (run: RunState) => RunState;
  /** The receipt it prints, waiting in the printer until it is read. */
  receipt?: string;
  /** True once the player has done what the event asks. */
  complete: (run: RunState) => boolean;
}

export interface Step {
  id: string;
  kind: 'visit' | 'event';
  /** Seconds of quiet (no panel open) before it starts by itself. */
  delayS: number;
  /** The counter button that starts it now. */
  waitLabel: TextKey;
  /** The objective once this step is done and the next has not started. */
  after: TextKey;
}

export const EVENTS: Record<string, StoryEvent> = {
  'quiet-print': {
    id: 'quiet-print',
    at: 240,
    objective: 'ev.quietPrint',
    attention: ['printer'],
    receipt: 'blank-307',
    onStart: (run) => withFlag(run, 'printed:blank-307', true),
    complete: (run) => run.flags['read-receipt:blank-307'] === true,
  },
  'cctv-anomaly': {
    id: 'cctv-anomaly',
    at: 252,
    objective: 'ev.cctv',
    attention: ['cctv'],
    complete: (run) => run.clues.includes('C6'),
  },
  'locker-note': {
    id: 'locker-note',
    at: 255,
    objective: 'ev.locker',
    attention: ['backroom-door', 'br-locker'],
    complete: (run) => run.clues.includes('C7'),
  },
  'doyle-call': {
    id: 'doyle-call',
    at: 275,
    objective: 'ev.call',
    attention: ['phone'],
    onStart: (run) => withFlag(run, CALL_FLAG, 'ringing'),
    complete: (run) => callState(run) === 'done',
  },
  'last-receipt': {
    id: 'last-receipt',
    at: 285,
    objective: 'ev.last',
    attention: ['printer'],
    receipt: 'last-receipt',
    onStart: (run) => withFlag(run, 'printed:last-receipt', true),
    complete: (run) => run.flags['read-receipt:last-receipt'] === true,
  },
};

/**
 * Chapter 2's version of the events that change (STORY_OUTLINE section 7): at 3:00 the printer
 * prints a yellowed receipt from twenty years ago, and the locker holds a different note.
 */
export const EVENTS_2: Record<string, StoryEvent> = {
  'quiet-print': {
    ...EVENTS['quiet-print'],
    receipt: 'c2-first-receipt',
    onStart: (run) => withFlag(run, 'printed:c2-first-receipt', true),
    complete: (run) => run.flags['read-receipt:c2-first-receipt'] === true,
  },
  'locker-note': {
    ...EVENTS['locker-note'],
    complete: (run) => run.clues.includes('N4'),
  },
};

/** Chapter 2's hints after a step, where chapter 1's would be wrong. */
const AFTER_2: Partial<Record<string, TextKey>> = {
  'quiet-print': 'after2.quietPrint',
  'doyle-call': 'after2.call',
};

/** The HUD hint once a step is done. */
export function afterOf(run: RunState, step: Step): TextKey {
  return (run.chapter === 2 ? AFTER_2[step.id] : undefined) ?? step.after;
}

/** An event as this run's chapter plays it. */
export function eventById(run: RunState, id: string): StoryEvent | undefined {
  return (run.chapter === 2 ? EVENTS_2[id] : undefined) ?? EVENTS[id];
}

/** Receipts that events have printed and nobody has read yet, the newest first. */
export function unreadEventReceipts(run: RunState): string[] {
  const out: string[] = [];
  for (const step of [...NIGHT].reverse()) {
    if (step.kind !== 'event' || run.flags[`started:${step.id}`] !== true) continue;
    const receipt = eventById(run, step.id)?.receipt;
    if (receipt && run.flags[`read-receipt:${receipt}`] !== true) out.push(receipt);
  }
  return out;
}

export const NIGHT: readonly Step[] = [
  { id: 'daniel-1', kind: 'visit', delayS: 75, waitLabel: 'wait.first', after: 'after.daniel1' },
  { id: 'hale-1', kind: 'visit', delayS: 60, waitLabel: 'wait.next', after: 'after.quiet' },
  { id: 'noor', kind: 'visit', delayS: 60, waitLabel: 'wait.next', after: 'after.quiet' },
  { id: 'ray-1', kind: 'visit', delayS: 60, waitLabel: 'wait.next', after: 'after.ray1' },
  { id: 'quiet-print', kind: 'event', delayS: 40, waitLabel: 'wait.wait', after: 'after.quietPrint' },
  { id: 'daniel-2', kind: 'visit', delayS: 4, waitLabel: 'wait.wait', after: 'after.daniel2' },
  { id: 'cctv-anomaly', kind: 'event', delayS: 8, waitLabel: 'wait.wait', after: 'after.cctv' },
  { id: 'locker-note', kind: 'event', delayS: 1, waitLabel: 'wait.wait', after: 'after.locker' },
  { id: 'hale-2', kind: 'visit', delayS: 6, waitLabel: 'wait.wait', after: 'after.hale2' },
  { id: 'ray-2', kind: 'visit', delayS: 25, waitLabel: 'wait.next', after: 'after.ray2' },
  { id: 'doyle-call', kind: 'event', delayS: 15, waitLabel: 'wait.wait', after: 'after.call' },
  { id: 'last-receipt', kind: 'event', delayS: 30, waitLabel: 'wait.wait', after: 'obj.decide' },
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
  return step?.kind === 'event' ? eventById(run, step.id) ?? null : null;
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
  const event = eventById(run, step.id)!;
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
