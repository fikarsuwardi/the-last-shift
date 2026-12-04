import { withChoice, withClue, withFlag, type RunState } from '../systems/runState';
import type { StoryChoice, StoryLine } from './types';

/**
 * Mr. Doyle's call at 3:35 AM (STORY_OUTLINE beat 12). It rings once; "Not now" leaves a missed
 * call the player can return from the phone, so the clue can never be missed for good. In
 * chapter 2 Sam asks him who had 0412 first (section 7), and the call pins N6 instead of C9.
 */

const DOYLE = 'sp.doyle';
const SAM = 'sp.sam';

export type CallState = 'ringing' | 'missed' | 'done';
export const CALL_FLAG = 'call:doyle';

export function callState(run: RunState): CallState | null {
  const state = run.flags[CALL_FLAG];
  return state === 'ringing' || state === 'missed' || state === 'done' ? state : null;
}

export function callIntro(run: RunState): StoryLine[] {
  return [
    { speaker: DOYLE, text: 'call.intro' },
    ...(run.choices['doyle-reply'] === 'none' ? [{ speaker: DOYLE, text: 'call.noReply' } as const] : []),
    { speaker: SAM, text: 'call.samIntro' },
    ...(run.chapter === 2
      ? ([
          { speaker: SAM, text: 'call2.samIntro' },
          { speaker: DOYLE, text: 'call2.who1' },
          { speaker: DOYLE, text: 'call2.who2' },
        ] as const)
      : []),
  ];
}

export const CALL_CHOICES: StoryChoice[] = [
  { id: 'receipts', label: 'call.receipts' },
  { id: 'storage', label: 'call.storage' },
  { id: 'fine', label: 'call.fine' },
];

export const CALL_AFTER: Record<string, StoryLine[]> = {
  receipts: [
    { speaker: SAM, text: 'call.receiptsSam' },
    { speaker: DOYLE, text: 'call.receiptsDoyle' },
  ],
  storage: [
    { speaker: SAM, text: 'call.storageSam' },
    { speaker: DOYLE, text: 'call.storageDoyle' },
  ],
  fine: [
    { speaker: SAM, text: 'call.fineSam' },
    { speaker: DOYLE, text: 'call.fineDoyle' },
  ],
};

export const CALL_OUTRO: StoryLine[] = [
  { speaker: DOYLE, text: 'call.outro' },
  { text: 'call.hangUp' },
];

const CALL_CHOICES_2: StoryChoice[] = [
  { id: 'why', label: 'call2.why' },
  { id: 'here', label: 'call2.here' },
  { id: 'fine', label: 'call.fine' },
];

const CALL_AFTER_2: Record<string, StoryLine[]> = {
  why: [
    { speaker: SAM, text: 'call2.whySam' },
    { speaker: DOYLE, text: 'call2.whyDoyle' },
  ],
  here: [
    { speaker: SAM, text: 'call2.hereSam' },
    { speaker: DOYLE, text: 'call2.hereDoyle' },
  ],
  fine: [
    { speaker: SAM, text: 'call.fineSam' },
    { speaker: DOYLE, text: 'call2.fineDoyle' },
  ],
};

const CALL_OUTRO_2: StoryLine[] = [
  { speaker: DOYLE, text: 'call2.outro' },
  { text: 'call.hangUp' },
];

/** The answers Sam can give, as this run's chapter plays the call. */
export function callChoices(run: RunState): StoryChoice[] {
  return run.chapter === 2 ? CALL_CHOICES_2 : CALL_CHOICES;
}

/** What is said after the answer, up to the hang up. */
export function callRest(run: RunState, choice: string): StoryLine[] {
  const after = run.chapter === 2 ? CALL_AFTER_2 : CALL_AFTER;
  return [...(after[choice] ?? []), ...(run.chapter === 2 ? CALL_OUTRO_2 : CALL_OUTRO)];
}

export function missCall(run: RunState): RunState {
  return callState(run) === 'ringing' ? withFlag(run, CALL_FLAG, 'missed') : run;
}

export function answerCall(run: RunState, choice: string | null): RunState {
  const state = callState(run);
  if (state !== 'ringing' && state !== 'missed') return run;
  const chosen = choice && callChoices(run).some((c) => c.id === choice) ? withChoice(run, 'doyle-call', choice) : run;
  return withClue(withFlag(chosen, CALL_FLAG, 'done'), run.chapter === 2 ? 'N6' : 'C9');
}
