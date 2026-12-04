import type { TextKey } from '../i18n/text';
import { withBeat, type RunState } from '../systems/runState';
import { callState } from './calls';
import { canStartFinale, finaleState, type FinaleState } from './finale';
import { unreadCount } from './messages';
import { inChapter } from './clues';
import { activeEvent, afterOf, canStartNext, lastDone, nextStep, nightOver, syncNight } from './night';
import { openingBeat } from './opening';
import { currentVisit, itemsOnCounter, notesOnCounter, phaseOf, type Phase } from './visits';

/**
 * Where the night is, worked out from what has happened: the beat id, the HUD objective, and the
 * objects that deserve a gentle "look here" ring. Every story change goes through syncStory, so
 * the objective is never out of date. The objective is a text key: the HUD works it out again
 * from the run and writes it in the player's language, so switching languages applies at once
 * and saves from before 1.1 (which stored English text) still show the right objective.
 */

const PHASE_OBJECTIVES: Record<Phase, TextKey> = {
  arriving: 'obj.arriving',
  greet: 'obj.serve',
  decide: 'obj.serve',
  fetch: 'obj.fetch',
  scan: 'obj.scan',
  pay: 'obj.pay',
  talk: 'obj.serve',
  leaving: 'obj.serve',
  seating: 'obj.serve',
  read: 'obj.read',
};

const FINALE_OBJECTIVES: Record<FinaleState, TextKey> = {
  stand: 'obj.leaving',
  door: 'obj.leaving',
  playing: 'obj.crash',
  over: 'obj.over',
};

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

export function objectiveFor(run: RunState): TextKey {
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
    if (event.id === 'doyle-call' && callState(run) === 'missed') return 'obj.callBack';
    return event.objective;
  }
  switch (openingBeat(run)) {
    case 'opening-message':
      return 'obj.checkPhone';
    case 'opening-clean':
      return 'obj.cleanCounter';
    default:
      break;
  }
  if (nightOver(run)) return 'obj.decide';
  const done = lastDone(run);
  return done ? afterOf(run, done) : 'obj.lookAround';
}

/** Puts the stored beat and objective in line with what has happened. */
export function syncStory(run: RunState): RunState {
  const night = syncNight(run);
  // A board only holds its own chapter's clues.
  const clues = inChapter(night.chapter, night.clues);
  const kept = clues.length === night.clues.length ? night : { ...night, clues };
  return withBeat(kept, storyBeat(kept), objectiveFor(kept));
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
