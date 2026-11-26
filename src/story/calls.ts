import { withChoice, withClue, withFlag, type RunState } from '../systems/runState';
import type { StoryChoice, StoryLine } from './types';

/**
 * Mr. Doyle's call at 3:35 AM (STORY_OUTLINE beat 12). It rings once; "Not now" leaves a missed
 * call the player can return from the phone, so the clue can never be missed for good.
 */

const DOYLE = 'MR. DOYLE (PHONE)';
const SAM = 'SAM';

export type CallState = 'ringing' | 'missed' | 'done';
export const CALL_FLAG = 'call:doyle';

export function callState(run: RunState): CallState | null {
  const state = run.flags[CALL_FLAG];
  return state === 'ringing' || state === 'missed' || state === 'done' ? state : null;
}

export function callIntro(run: RunState): StoryLine[] {
  return [
    { speaker: DOYLE, text: 'Sam. Is it the fourteenth tonight?' },
    ...(run.choices['doyle-reply'] === 'none' ? [{ speaker: DOYLE, text: "You didn't answer me earlier." }] : []),
    { speaker: SAM, text: 'It is. Why?' },
  ];
}

export const CALL_CHOICES: StoryChoice[] = [
  { id: 'receipts', label: 'Tell him about the receipts' },
  { id: 'storage', label: 'Ask about the storage room' },
  { id: 'fine', label: 'Say everything is fine' },
];

export const CALL_AFTER: Record<string, StoryLine[]> = {
  receipts: [
    { speaker: SAM, text: 'The printer is printing receipts for things that have not happened yet.' },
    { speaker: DOYLE, text: 'Listen to me. Do not open the storage room. Whatever is printing, do not read it.' },
  ],
  storage: [
    { speaker: SAM, text: 'What is in the storage room, Mr. Doyle?' },
    { speaker: DOYLE, text: 'Nothing you need. Do not open it. And whatever is printing, do not read it.' },
  ],
  fine: [
    { speaker: SAM, text: 'Everything is fine.' },
    { speaker: DOYLE, text: 'Good. Keep it that way. And Sam, whatever is printing, do not read it.' },
  ],
};

export const CALL_OUTRO: StoryLine[] = [
  { speaker: DOYLE, text: 'Two night clerks quit after this date. I never asked them why.' },
  { text: 'He hangs up before you can answer.' },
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
