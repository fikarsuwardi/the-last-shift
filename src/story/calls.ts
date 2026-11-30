import { withChoice, withClue, withFlag, type RunState } from '../systems/runState';
import type { StoryChoice, StoryLine } from './types';

/**
 * Mr. Doyle's call at 3:35 AM (STORY_OUTLINE beat 12). It rings once; "Not now" leaves a missed
 * call the player can return from the phone, so the clue can never be missed for good.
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

export function missCall(run: RunState): RunState {
  return callState(run) === 'ringing' ? withFlag(run, CALL_FLAG, 'missed') : run;
}

export function answerCall(run: RunState, choice: string | null): RunState {
  const state = callState(run);
  if (state !== 'ringing' && state !== 'missed') return run;
  const chosen = choice && CALL_CHOICES.some((c) => c.id === choice) ? withChoice(run, 'doyle-call', choice) : run;
  return withClue(withFlag(chosen, CALL_FLAG, 'done'), 'C9');
}
