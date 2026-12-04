import { withChoice, withClock, withClue, withFlag, type FlagValue, type RunState } from '../systems/runState';
import type { TextKey } from '../i18n/text';
import type { ClueId } from './clues';
import { RECEIPTS } from './receipts';
import type { StoryChoice, StoryLine } from './types';
import { VISITS } from './visitData';
import { VISITS_2 } from './visitData2';

export { VISITS };

/** A visit as this run's chapter plays it (chapter 2 has its own version of every visit). */
export function visitById(run: RunState, id: string): Visit | null {
  return (run.chapter === 2 ? VISITS_2[id] : undefined) ?? VISITS[id] ?? null;
}

/**
 * A customer's visit to the counter: data (src/story/visitData.ts) plus a small state machine
 * kept in run flags, so a reload in the middle of serving resumes where it was.
 *
 *   arriving  walking in from the door (the scene animates it)
 *   greet     their opening lines; they may hand over a receipt, the phone may buzz
 *   decide    a choice before buying (serve, refuse, ask)
 *   fetch     they ask for something the player finds on a shelf
 *   scan      items wait on the counter to be scanned
 *   pay       the register takes the money; the printer prints
 *   talk      what they say while the receipt prints, often with a choice
 *   leaving   walking out (the scene animates it)
 *   seating   walking to a spot in the store where they stay
 *   read      something they left waits to be read (receipt or note)
 * When it ends the visit is marked done and the counter is free for the next one.
 */

export type Phase = 'arriving' | 'greet' | 'decide' | 'fetch' | 'scan' | 'pay' | 'talk' | 'leaving' | 'seating' | 'read';

export interface TalkSpec {
  lines: StoryLine[];
  choices?: StoryChoice[];
  /** Run choice key the pick is stored under. */
  key?: string;
  /** Lines after the choice: the same for all, or per choice id. */
  after?: StoryLine[] | Record<string, StoryLine[]>;
  /** Pinned when the talk plays. */
  clue?: ClueId;
  /** Pinned for one choice only. */
  clues?: Record<string, ClueId>;
  /** Flags set per choice id. */
  flags?: Record<string, Record<string, FlagValue>>;
  /** They stay in the store (walk to x) instead of leaving; only for these choices when given. */
  stay?: { x: number; choices?: string[] };
}

export interface DecideSpec {
  lines: StoryLine[];
  choices: StoryChoice[];
  key: string;
  /** A question the player can ask first; the choice comes back afterwards. */
  ask?: { id: string; label: TextKey; lines: StoryLine[]; clue?: ClueId };
  /** Choices that skip buying (straight to talk). */
  skipBuying: string[];
}

export interface Visit {
  id: string;
  /** Art key (`person-<customer>`) and seat flag. */
  customer: string;
  /** Name on hover. */
  name: TextKey;
  /** Name in the dialogue box. */
  speaker: TextKey;
  /** Clock minute they come in, and when they are gone (or seated). */
  arriveAt: number;
  leaveAt: number;
  items: string[];
  greet: StoryLine[];
  /** A receipt they hand over after greeting (opens the receipt view). */
  shows?: string;
  /** A phone message that arrives after the greeting. */
  message?: string;
  decide?: DecideSpec;
  fetch?: { item: string; from: string; label: TextKey; objective: TextKey };
  talk: TalkSpec | ((run: RunState) => TalkSpec);
  /** What they say if tapped while they wait. */
  waiting: StoryLine[];
  /** Printed when they pay. */
  receipt?: string;
  /** Pinned when they pay (what the register screen shows). */
  payClue?: ClueId;
  /** Caption when paying (default: cash). */
  paidWith?: TextKey;
  /** Something they leave on the counter. */
  leaves?: string;
  /** The visit ends only when this has been read. */
  mustRead?: { kind: 'receipt' | 'note'; id: string; objective: TextKey };
  objectives?: Partial<Record<Phase, TextKey>>;
}

const VISIT = 'visit';
const PHASE = 'phase';

export function currentVisit(run: RunState): Visit | null {
  const id = run.flags[VISIT];
  return typeof id === 'string' && id ? visitById(run, id) : null;
}

export function phaseOf(run: RunState): Phase | null {
  const phase = run.flags[PHASE];
  // An older save kept 'done' on the finished visit: that means no visit is going on.
  return currentVisit(run) && typeof phase === 'string' && phase !== 'done' ? (phase as Phase) : null;
}

export function visitDone(run: RunState, id: string): boolean {
  return run.flags[`done:${id}`] === true;
}

function setPhase(run: RunState, phase: Phase): RunState {
  return withFlag(run, PHASE, phase);
}

function finish(run: RunState): RunState {
  const visit = currentVisit(run);
  if (!visit) return run;
  return withFlag(withFlag(withFlag(run, `done:${visit.id}`, true), VISIT, ''), PHASE, '');
}

export function talkOf(run: RunState, visit: Visit): TalkSpec {
  return typeof visit.talk === 'function' ? visit.talk(run) : visit.talk;
}

export function startVisit(run: RunState, id: string): RunState {
  const visit = visitById(run, id);
  if (!visit || visitDone(run, id) || phaseOf(run)) return run;
  return setPhase(withClock(withFlag(run, VISIT, id), visit.arriveAt), 'arriving');
}

/** The scene finished walking them to the counter. */
export function arrived(run: RunState): RunState {
  return phaseOf(run) === 'arriving' ? setPhase(run, 'greet') : run;
}

function buyingPhase(visit: Visit, run: RunState): Phase {
  if (visit.fetch && run.flags[`fetched:${visit.id}`] !== true) return 'fetch';
  return visit.items.length ? 'scan' : 'talk';
}

/** Greeting done (and any receipt shown, any message delivered). */
export function greeted(run: RunState): RunState {
  const visit = currentVisit(run);
  if (!visit || phaseOf(run) !== 'greet') return run;
  return setPhase(run, visit.decide ? 'decide' : buyingPhase(visit, run));
}

/** "Who are you?" before deciding. */
export function asked(run: RunState): RunState {
  const visit = currentVisit(run);
  const ask = visit?.decide?.ask;
  if (!visit || !ask || phaseOf(run) !== 'decide') return run;
  const next = withFlag(run, `asked:${visit.id}`, true);
  return ask.clue ? withClue(next, ask.clue) : next;
}

export function decided(run: RunState, choice: string): RunState {
  const visit = currentVisit(run);
  const decide = visit?.decide;
  if (!visit || !decide || phaseOf(run) !== 'decide' || !decide.choices.some((c) => c.id === choice)) return run;
  const next = withChoice(run, decide.key, choice);
  return setPhase(next, decide.skipBuying.includes(choice) ? 'talk' : buyingPhase(visit, next));
}

/** The player took the asked-for item off the shelf. */
export function fetchItem(run: RunState): RunState {
  const visit = currentVisit(run);
  if (!visit?.fetch || phaseOf(run) !== 'fetch') return run;
  return setPhase(withFlag(run, `fetched:${visit.id}`, true), 'scan');
}

export function isScanned(run: RunState, item: string): boolean {
  const visit = currentVisit(run);
  return !!visit && run.flags[`scanned:${visit.id}:${item}`] === true;
}

/** Items on the counter right now. */
export function itemsOnCounter(run: RunState): string[] {
  const visit = currentVisit(run);
  const phase = phaseOf(run);
  if (!visit || !phase || !['greet', 'decide', 'fetch', 'scan'].includes(phase)) return [];
  const fetched = run.flags[`fetched:${visit.id}`] === true;
  return visit.items.filter((item) => !isScanned(run, item) && (item !== visit.fetch?.item || fetched));
}

export function scanItem(run: RunState, item: string): RunState {
  const visit = currentVisit(run);
  if (!visit || phaseOf(run) !== 'scan' || !itemsOnCounter(run).includes(item)) return run;
  const next = withFlag(run, `scanned:${visit.id}:${item}`, true);
  return itemsOnCounter(next).length === 0 ? setPhase(next, 'pay') : next;
}

/** The register takes the money and the printer starts. */
export function pay(run: RunState): RunState {
  const visit = currentVisit(run);
  if (!visit || phaseOf(run) !== 'pay') return run;
  let next = visit.receipt ? withFlag(run, `printed:${visit.receipt}`, true) : run;
  if (visit.payClue) next = withClue(next, visit.payClue);
  return setPhase(next, 'talk');
}

function staysFor(talk: TalkSpec, choice: string | null): boolean {
  if (!talk.stay) return false;
  return !talk.stay.choices || (choice !== null && talk.stay.choices.includes(choice));
}

export function talked(run: RunState, choice: string | null): RunState {
  const visit = currentVisit(run);
  if (!visit || phaseOf(run) !== 'talk') return run;
  const talk = talkOf(run, visit);
  let next = run;
  if (choice && talk.key && talk.choices?.some((c) => c.id === choice)) {
    next = withChoice(next, talk.key, choice);
    for (const [key, value] of Object.entries(talk.flags?.[choice] ?? {})) next = withFlag(next, key, value);
    const clue = talk.clues?.[choice];
    if (clue) next = withClue(next, clue);
  }
  if (talk.clue) next = withClue(next, talk.clue);
  return setPhase(next, staysFor(talk, choice) ? 'seating' : 'leaving');
}

/** Where a customer who stays is standing (world x), or null. */
export function seatOf(run: RunState, customer: string): number | null {
  const x = run.flags[`seated:${customer}`];
  return typeof x === 'number' ? x : null;
}

/** The scene walked them to where they stay. */
export function seated(run: RunState): RunState {
  const visit = currentVisit(run);
  if (!visit || phaseOf(run) !== 'seating') return run;
  const stay = talkOf(run, visit).stay;
  return finish(withClock(withFlag(run, `seated:${visit.customer}`, stay?.x ?? 0), visit.leaveAt));
}

/** The scene walked them out of the door. */
export function left(run: RunState): RunState {
  const visit = currentVisit(run);
  if (!visit || phaseOf(run) !== 'leaving') return run;
  let next = withClock(run, visit.leaveAt);
  if (visit.leaves) next = withFlag(next, `note:${visit.leaves}`, 'left');
  return visit.mustRead ? setPhase(next, 'read') : finish(next);
}

/** The receipt waiting on the printer, if any. */
export function receiptToRead(run: RunState): string | null {
  const visit = currentVisit(run);
  return visit && phaseOf(run) === 'read' && visit.mustRead?.kind === 'receipt' ? visit.mustRead.id : null;
}

/** Reading a receipt pins its clue; if the visit was waiting for it, the visit ends. */
export function readReceipt(run: RunState, receiptId: string): RunState {
  const visit = currentVisit(run);
  const receipt = RECEIPTS[receiptId];
  let next = withFlag(run, `read-receipt:${receiptId}`, true);
  if (receipt?.clue) next = withClue(next, receipt.clue);
  if (visit && phaseOf(next) === 'read' && visit.mustRead?.kind === 'receipt' && visit.mustRead.id === receiptId) next = finish(next);
  return next;
}

/** Notes left on the counter and not read yet. */
export function notesOnCounter(run: RunState): string[] {
  return Object.entries(run.flags)
    .filter(([key, value]) => key.startsWith('note:') && value === 'left')
    .map(([key]) => key.slice(5));
}

/** Picking up a note; if the visit was waiting for it, the visit ends. */
export function takeNote(run: RunState, noteId: string): RunState {
  if (run.flags[`note:${noteId}`] !== 'left') return run;
  let next = withFlag(run, `note:${noteId}`, 'taken');
  const visit = currentVisit(next);
  if (visit && phaseOf(next) === 'read' && visit.mustRead?.kind === 'note' && visit.mustRead.id === noteId) next = finish(next);
  return next;
}

/** Receipts that have been printed, oldest first. */
export function receiptsHeld(run: RunState): string[] {
  return Object.keys(RECEIPTS).filter((id) => run.flags[`printed:${id}`] === true);
}

/** The newest receipt that came out of the printer (what the printer shows). */
export function latestReceipt(run: RunState): string | null {
  const held = receiptsHeld(run).filter((id) => RECEIPTS[id].source === 'printer');
  let best: string | null = null;
  let bestOrder = -1;
  for (const id of held) {
    const order = RECEIPTS[id].order;
    if (order > bestOrder) {
      best = id;
      bestOrder = order;
    }
  }
  return best;
}
