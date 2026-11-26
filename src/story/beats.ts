import { withBeat, type RunState } from '../systems/runState';
import { callState } from './calls';
import { canStartFinale, finaleState } from './finale';
import { unreadCount } from './messages';
import { activeEvent, canStartNext, lastDone, nextStep, nightOver, syncNight } from './night';
import { openingBeat } from './opening';
import { currentVisit, itemsOnCounter, notesOnCounter, phaseOf, type Phase } from './visits';

/**
 * Where the night is, worked out from what has happened: the beat id, the HUD objective, and the
 * objects that deserve a gentle "look here" ring. Every story change goes through syncStory, so
 * the objective is never out of date.
 */

const PHASE_OBJECTIVES: Record<Phase, string> = {
  arriving: 'Someone is coming in.',
  greet: 'Serve the customer.',
  decide: 'Serve the customer.',
  fetch: 'Find what they asked for.',
  scan: 'Scan the items on the counter.',
  pay: 'Take the payment at the register.',
  talk: 'Serve the customer.',
  leaving: 'Serve the customer.',
  seating: 'Serve the customer.',
  read: 'Read what they left.',
};

const FINALE_OBJECTIVES = {
  stand: 'He is leaving. Decide.',
  door: 'He is leaving. Decide.',
  playing: '3:58 AM.',
  over: 'The shift is over.',
} as const;

export function storyBeat(run: RunState): string {
  const finale = finaleState(run);
  if (finale) return `finale:${finale}`;
  const visit = currentVisit(run);
  const phase = phaseOf(run);
  if (visit && phase) return `visit:${visit.id}:${phase}`;
  const event = activeEvent(run);
  if (event) return `event:${event.id}`;
  if (openingBeat(run) !== 'opening-explore') return openingBeat(run);
  if (nightOver(run)) return 'act2-end';
  const done = lastDone(run);
  return done ? `after:${done.id}` : 'opening-explore';
}

export function objectiveFor(run: RunState): string {
  const finale = finaleState(run);
  if (finale) return FINALE_OBJECTIVES[finale];
  const visit = currentVisit(run);
  const phase = phaseOf(run);
  if (visit && phase) {
    if (phase === 'fetch' && visit.fetch) return visit.fetch.objective;
    if (phase === 'read' && visit.mustRead) return visit.mustRead.objective;
    return visit.objectives?.[phase] ?? PHASE_OBJECTIVES[phase];
  }
  const event = activeEvent(run);
  if (event) {
    if (event.id === 'doyle-call' && callState(run) === 'missed') return 'Call Mr. Doyle back.';
    return event.objective;
  }
  switch (openingBeat(run)) {
    case 'opening-message':
      return 'Check your phone.';
    case 'opening-clean':
      return 'Keep the counter clean.';
    default:
      break;
  }
  if (nightOver(run)) return 'Decide.';
  return lastDone(run)?.after ?? 'Look around. When you are ready, wait at the counter.';
}

/** Puts the stored beat and objective in line with what has happened. */
export function syncStory(run: RunState): RunState {
  const night = syncNight(run);
  return withBeat(night, storyBeat(night), objectiveFor(night));
}

/** Objects (hotspot ids, `item:<id>`, `note:<id>`) that get a ring right now. */
export function attentionFor(run: RunState): string[] {
  if (finaleState(run)) return [];
  const visit = currentVisit(run);
  const phase = phaseOf(run);
  if (visit && phase) {
    switch (phase) {
      case 'fetch':
        return visit.fetch ? [visit.fetch.from] : [];
      case 'scan':
        return itemsOnCounter(run).map((item) => `item:${item}`);
      case 'pay':
        return ['register'];
      case 'read':
        return visit.mustRead?.kind === 'note' ? [`note:${visit.mustRead.id}`] : ['printer'];
      default:
        return unreadCount(run) > 0 && openingBeat(run) === 'opening-explore' ? ['phone'] : [];
    }
  }
  const event = activeEvent(run);
  if (event) return event.attention;
  switch (openingBeat(run)) {
    case 'opening-message':
      return ['phone'];
    case 'opening-clean':
      return ['counter'];
    default:
      break;
  }
  const extra = [...notesOnCounter(run).map((id) => `note:${id}`), ...(unreadCount(run) > 0 ? ['phone'] : [])];
  if (canStartNext(run) && nextStep(run)?.kind === 'visit' && nextStep(run)!.delayS > 30) return ['counter', ...extra];
  if (canStartFinale(run)) return ['counter', ...extra];
  return extra;
}
