import { advance } from '../play';
import { CALL_AFTER, CALL_CHOICES, CALL_OUTRO, answerCall, callIntro, callState } from '../story/calls';
import { session } from '../systems/session';
import { announceClues } from './clueNote';
import { say } from './dialogue';

/**
 * Mr. Doyle's call, answered when it rings or called back from the phone. The dialogue opens
 * before anything else happens, so a panel closing right after never lets another prompt in.
 */
export async function startCall(): Promise<void> {
  const run = session.run;
  const state = run ? callState(run) : null;
  if (!run || (state !== 'ringing' && state !== 'missed')) return;
  const choice = await say(callIntro(run), CALL_CHOICES);
  if (!choice) return;
  await say([...(CALL_AFTER[choice] ?? []), ...CALL_OUTRO]);
  const before = session.run?.clues ?? [];
  advance((r) => answerCall(r, choice));
  announceClues(before);
}
