import { describe, expect, it } from 'vitest';
import { CLIPS, clipsFor } from '../cctv/clips';
import { LANGS } from '../i18n/lang';
import { tr, type TextRef } from '../i18n/text';
import { formatClock } from '../systems/clock';
import { BACKROOM_HOTSPOTS, BACKROOM_STAGE } from '../store/backroom';
import { newRun, parseRun, withClue, withFlag, type RunState } from '../systems/runState';
import { attentionFor, syncStory } from './beats';
import { answerCall, callState, missCall } from './calls';
import { CLUES, CLUE_LINKS, CORE_IDS, clueById, coreFound, isClueId, linkedFound, missedExtras } from './clues';
import { ENDINGS, choiceSummary } from './endings';
import {
  CRASH_AT,
  END_AT,
  FINALE_AT,
  FINAL_CHOICES,
  SECRET_CHOICE,
  TELL_AT,
  atDoor,
  canContinue,
  canStartFinale,
  chooseEnding,
  continueNight,
  endingOf,
  finalChoices,
  finaleState,
  finishEnding,
  quietDelayS,
  secretOpen,
  standLines,
  startFinale,
} from './finale';
import { ALL_HOTSPOTS, interactionFor } from './interactions';
import { MESSAGES, markAllRead, pendingReply, reply, revealContact, unreadCount, visibleMessages } from './messages';
import { NIGHT, activeStep, canStartNext, nextStep, nightOver, startNext } from './night';
import { NOTES } from './notes';
import { openingBeat, wipeCounter } from './opening';
import { RECEIPTS, receiptForClue } from './receipts';
import { SEATS, VISITS } from './visitData';
import {
  arrived,
  asked,
  currentVisit,
  decided,
  fetchItem,
  greeted,
  itemsOnCounter,
  latestReceipt,
  left,
  notesOnCounter,
  pay,
  phaseOf,
  readReceipt,
  scanItem,
  seatOf,
  seated,
  takeNote,
  talkOf,
  talked,
  visitDone,
} from './visits';

const DASH = /[\u2013\u2014]/;

/** A text key or reference (the objective in a run is a key) in English, for readable tests. */
const en = (ref: TextRef | string | undefined): string => tr('en', ref as TextRef);

/** The opening done: message read, counter wiped. */
function readyForCustomer(): RunState {
  return syncStory(wipeCounter(markAllRead(newRun(0))));
}

interface Picks {
  decide?: string;
  ask?: boolean;
  /** Talk choice per visit id (first choice when not given). */
  talk?: Record<string, string>;
  call?: string;
}

/** Plays the active visit the way the UI would, with the given picks. */
function playVisit(start: RunState, picks: Picks): RunState {
  let run = syncStory(arrived(start));
  const visit = currentVisit(run)!;
  if (visit.shows) run = syncStory(readReceipt(run, visit.shows));
  if (visit.message) run = syncStory(markAllRead(withFlag(run, `msg:${visit.message}`, true)));
  run = syncStory(greeted(run));
  if (phaseOf(run) === 'decide') {
    if (picks.ask) run = syncStory(asked(run));
    run = syncStory(decided(run, picks.decide ?? visit.decide!.choices[0].id));
  }
  if (phaseOf(run) === 'fetch') run = syncStory(fetchItem(run));
  while (phaseOf(run) === 'scan') run = syncStory(scanItem(run, itemsOnCounter(run)[0]));
  if (phaseOf(run) === 'pay') run = syncStory(pay(run));
  const talk = talkOf(run, visit);
  run = syncStory(talked(run, picks.talk?.[visit.id] ?? talk.choices?.[0]?.id ?? null));
  if (phaseOf(run) === 'seating') run = syncStory(seated(run));
  if (phaseOf(run) === 'leaving') run = syncStory(left(run));
  if (phaseOf(run) === 'read') {
    const target = visit.mustRead!;
    if (target.kind === 'receipt') run = syncStory(readReceipt(run, target.id));
    else run = syncStory(withClue(takeNote(run, target.id), NOTES[target.id].clue!));
  }
  return run;
}

/** Does what each event asks. */
function playEvent(run: RunState, id: string, picks: Picks): RunState {
  switch (id) {
    case 'quiet-print':
      return syncStory(readReceipt(run, 'blank-307'));
    case 'cctv-anomaly':
      return syncStory(withClue(run, 'C6'));
    case 'locker-note':
      return syncStory(withClue(run, 'C7'));
    case 'doyle-call':
      return syncStory(answerCall(run, picks.call ?? 'fine'));
    case 'last-receipt':
      return syncStory(readReceipt(run, 'last-receipt'));
    default:
      throw new Error(`unknown event ${id}`);
  }
}

/** Plays the whole night up to 3:45 AM. Fails if it ever gets stuck. */
function playNight(picks: Picks = {}): RunState {
  let run = readyForCustomer();
  for (let guard = 0; guard < 40 && !nightOver(run); guard++) {
    expect(canStartNext(run)).toBe(true);
    run = syncStory(startNext(run));
    const step = activeStep(run);
    expect(step).not.toBeNull();
    run = step!.kind === 'visit' ? playVisit(run, picks) : playEvent(run, step!.id, picks);
  }
  return run;
}

describe('clues', () => {
  it('has the nine core clues and six optional ones from the outline', () => {
    expect(CORE_IDS).toEqual(['C1', 'C2', 'C3', 'C4', 'C5', 'C6', 'C7', 'C8', 'C9']);
    expect(CLUES.filter((c) => !c.core)).toHaveLength(6);
    for (const lang of LANGS) {
      for (const c of CLUES) {
        expect(tr(lang, c.title).length).toBeLessThanOrEqual(48);
        expect(tr(lang, c.text).length).toBeLessThanOrEqual(200);
        expect(`${tr(lang, c.title)} ${tr(lang, c.text)}`).not.toMatch(DASH);
      }
    }
  });

  it('has a short hint for every extra clue, for the ones missed tonight', () => {
    expect(missedExtras([])).toHaveLength(6);
    expect(missedExtras(['C1', 'O1', 'O4']).map(en)).toEqual([
      'The clock in the back room.',
      'The shift log, after the note in the locker.',
      'The unknown number on your phone.',
      'Ask the man in the blue jacket who he is.',
    ]);
    expect(missedExtras(CLUES.map((c) => c.id))).toEqual([]);
  });

  it('links only real clues, and shows a link only when both ends are found', () => {
    for (const [a, b] of CLUE_LINKS) {
      expect(isClueId(a) && isClueId(b)).toBe(true);
      expect(a).not.toBe(b);
    }
    expect(linkedFound('C1', ['C1'])).toEqual([]);
    expect(linkedFound('C1', ['C1', 'C4', 'C2'])).toEqual(['C4', 'C2']);
    expect(coreFound(['C2', 'O2', 'C9'])).toBe(2);
    expect(clueById('O2')?.core).toBe(false);
  });
});

describe('opening', () => {
  it('goes message, then clean counter, then waiting for the first customer', () => {
    let run = syncStory(newRun(0));
    expect(run.beat).toBe('opening-message');
    expect(attentionFor(run)).toEqual(['phone']);
    run = syncStory(markAllRead(run));
    expect(attentionFor(run)).toEqual(['counter']);
    run = syncStory(wipeCounter(run));
    expect(en(run.objective)).toMatch(/wait at the counter/);
    expect(attentionFor(run)).toEqual(['counter']);
    expect(canStartNext(run)).toBe(true);
    expect(nextStep(run)?.id).toBe('daniel-1');
  });

  it('lets the player wipe first and read later, and never starts a customer before both', () => {
    const run = wipeCounter(newRun(0));
    expect(openingBeat(run)).toBe('opening-message');
    expect(canStartNext(run)).toBe(false);
    expect(openingBeat(markAllRead(run))).toBe('opening-explore');
  });

  it('puts an old save back in the right place', () => {
    const old = parseRun({ v: 1, id: 'm1save', beat: 'm1-explore', objective: 'Look around the store.', seen: ['printer'] });
    const run = syncStory(old!);
    expect(run.beat).toBe('opening-message');
    expect(run.room).toBe('store');
    const m3 = parseRun({ v: 1, id: 'm3save', flags: { 'read:doyle-1': true, 'counter-clean': true, visit: 'daniel-1', phase: 'done', 'done:daniel-1': true } });
    expect(phaseOf(m3!)).toBeNull();
    expect(nextStep(m3!)?.id).toBe('hale-1');
  });
});

describe('phone', () => {
  it("starts with Doyle's message, which waits for a reply", () => {
    const run = newRun(0);
    expect(visibleMessages(run).map((m) => m.id)).toEqual(['doyle-1']);
    expect(unreadCount(run)).toBe(1);
    expect(pendingReply(run)?.id).toBe('doyle-1');
  });

  it('remembers the reply, and Doyle answers only a real one', () => {
    const answered = reply(newRun(0), 'doyle-1', 'on-it');
    expect(visibleMessages(answered).map((m) => m.id)).toEqual(['doyle-1', 'doyle-2']);
    expect(visibleMessages(reply(newRun(0), 'doyle-1', 'none')).map((m) => m.id)).toEqual(['doyle-1']);
    expect(reply(newRun(0), 'doyle-1', 'made-up').choices).toEqual({});
  });

  it('pins C5 when the unknown message is read and O5 when its number is looked up', () => {
    const run = markAllRead(withFlag(newRun(0), 'msg:unknown-1', true));
    expect(run.clues).toContain('C5');
    expect(revealContact(run, 'unknown-1').clues).toContain('O5');
  });

  it('lets a missed call be returned', () => {
    const ringing = withFlag(newRun(0), 'call:doyle', 'ringing');
    const missed = missCall(ringing);
    expect(callState(missed)).toBe('missed');
    const done = answerCall(missed, 'storage');
    expect(callState(done)).toBe('done');
    expect(done.clues).toContain('C9');
    expect(done.choices['doyle-call']).toBe('storage');
  });

  it('has no dashes in any message, in any language', () => {
    for (const lang of LANGS) for (const m of MESSAGES) expect(m.lines.map((line) => tr(lang, line)).join(' ')).not.toMatch(DASH);
  });
});

describe('the night', () => {
  it('plays from 11:00 PM to 3:45 AM with every core clue on the main path', () => {
    const run = playNight();
    expect(nightOver(run)).toBe(true);
    expect(run.clock).toBe(285);
    expect(en(run.objective)).toBe('Decide.');
    expect(CORE_IDS.every((id) => run.clues.includes(id))).toBe(true);
    expect(seatOf(run, 'daniel')).not.toBeNull();
  });

  it('never gets stuck, whatever the player chooses', () => {
    for (const decide of ['serve', 'refuse']) {
      for (const ask of [false, true]) {
        for (const hale of ['accident', 'key']) {
          for (const ray of ['rest', 'drinks', 'home']) {
            for (const call of ['receipts', 'storage', 'fine']) {
              const run = playNight({ decide, ask, call, talk: { 'hale-2': hale, 'ray-2': ray } });
              expect(nightOver(run)).toBe(true);
              expect(coreFound(run.clues)).toBe(9);
              expect(run.clues.includes('O6')).toBe(ask);
              expect(run.flags['storage-key'] === true).toBe(hale === 'key');
              expect(seatOf(run, 'ray') !== null).toBe(ray === 'rest');
              expect(run.choices['daniel-2']).toBe(decide);
              expect(run.choices['doyle-call']).toBe(call);
            }
          }
        }
      }
    }
  });

  it('moves the clock forward at every step and never back', () => {
    let run = readyForCustomer();
    let last = run.clock;
    while (!nightOver(run)) {
      run = syncStory(startNext(run));
      expect(run.clock).toBeGreaterThanOrEqual(last);
      last = run.clock;
      const step = activeStep(run)!;
      run = step.kind === 'visit' ? playVisit(run, {}) : playEvent(run, step.id, {});
    }
    expect(NIGHT.map((s) => s.id)).toEqual(['daniel-1', 'hale-1', 'noor', 'ray-1', 'quiet-print', 'daniel-2', 'cctv-anomaly', 'locker-note', 'hale-2', 'ray-2', 'doyle-call', 'last-receipt']);
  });
});

describe('visits', () => {
  it('walks the first customer through every step with the right objectives and rings', () => {
    let run = syncStory(startNext(readyForCustomer()));
    expect(phaseOf(run)).toBe('arriving');
    expect(run.clock).toBe(2);
    run = syncStory(greeted(arrived(run)));
    expect(en(run.objective)).toBe('Scan the items on the counter.');
    expect(attentionFor(run)).toEqual(['item:gum', 'item:coffee']);
    run = syncStory(scanItem(scanItem(run, 'gum'), 'coffee'));
    expect(attentionFor(run)).toEqual(['register']);
    run = syncStory(pay(run));
    expect(run.clues).toContain('C2');
    run = syncStory(left(talked(run, 'why')));
    expect(en(run.objective)).toBe('Read the receipt.');
    expect(attentionFor(run)).toEqual(['printer']);
    expect(interactionFor('printer', run)).toEqual({ kind: 'receipt', receipt: 'daniel-1' });
    run = syncStory(readReceipt(run, 'daniel-1'));
    expect(visitDone(run, 'daniel-1')).toBe(true);
    expect(phaseOf(run)).toBeNull();
    expect(run.clues).toContain('C1');
  });

  it('sends the player to the shelf for what Noor asks for', () => {
    let run = readyForCustomer();
    for (let i = 0; i < 2; i++) run = playVisit(syncStory(startNext(run)), {});
    run = syncStory(greeted(arrived(syncStory(startNext(run)))));
    expect(currentVisit(run)?.id).toBe('noor');
    expect(phaseOf(run)).toBe('fetch');
    expect(itemsOnCounter(run)).toEqual(['energy']);
    expect(attentionFor(run)).toEqual(['shelf-snacks']);
    const shelf = interactionFor('shelf-snacks', run);
    expect(shelf?.kind === 'inspect' && shelf.actions?.[0].id).toBe('fetch-item');
    run = syncStory(fetchItem(run));
    expect(itemsOnCounter(run)).toEqual(['energy', 'noodles']);
  });

  it("leaves Ray's slip on the counter until it is read", () => {
    let run = readyForCustomer();
    for (let i = 0; i < 3; i++) run = playVisit(syncStory(startNext(run)), {});
    run = syncStory(startNext(run));
    run = syncStory(greeted(arrived(run)));
    run = syncStory(pay(scanItem(scanItem(run, 'energy'), 'energy2')));
    run = syncStory(left(talked(run, 'rest')));
    expect(notesOnCounter(run)).toEqual(['ray-slip']);
    expect(attentionFor(run)).toEqual(['note:ray-slip']);
    const slip = interactionFor('note:ray-slip', run);
    expect(slip?.kind === 'inspect' && slip.clues).toEqual(['C3']);
    run = syncStory(takeNote(run, 'ray-slip'));
    expect(visitDone(run, 'ray-1')).toBe(true);
    expect(notesOnCounter(run)).toEqual([]);
  });

  it('lets the player ask the man in the blue jacket who he is, then still decide', () => {
    let run = readyForCustomer();
    while (nextStep(run)?.id !== 'daniel-2') {
      run = syncStory(startNext(run));
      const step = activeStep(run)!;
      run = step.kind === 'visit' ? playVisit(run, {}) : playEvent(run, step.id, {});
    }
    run = syncStory(greeted(readReceipt(arrived(syncStory(startNext(run))), 'daniel-2')));
    expect(phaseOf(run)).toBe('decide');
    expect(run.clues).toContain('C4');
    run = syncStory(asked(run));
    expect(run.clues).toContain('O6');
    expect(phaseOf(run)).toBe('decide');
    run = syncStory(decided(run, 'refuse'));
    expect(phaseOf(run)).toBe('talk');
    expect(itemsOnCounter(run)).toEqual([]);
  });

  it('shows the newest printed receipt in the printer, never a handed one', () => {
    const run = withFlag(withFlag(withFlag(newRun(0), 'printed:daniel-1', true), 'printed:hale-1', true), 'printed:daniel-2', true);
    expect(latestReceipt(run)).toBe('hale-1');
  });
});

describe('interactions', () => {
  it('answers every object in both rooms', () => {
    const run = newRun(0);
    for (const spot of ALL_HOTSPOTS) expect(interactionFor(spot.id, run)).not.toBeNull();
    expect(interactionFor('nope', run)).toBeNull();
  });

  it('routes the phone, CCTV and doors', () => {
    const run = newRun(0);
    expect(interactionFor('phone', run)).toEqual({ kind: 'open', view: 'phone' });
    expect(interactionFor('cctv', run)).toEqual({ kind: 'open', view: 'cctv' });
    expect(interactionFor('backroom-door', run)).toEqual({ kind: 'enter', room: 'backroom' });
    expect(interactionFor('br-exit', run)).toEqual({ kind: 'enter', room: 'store' });
  });

  it('changes the back room after 3:15 and opens the storage with the key', () => {
    const before = newRun(0);
    const after = withFlag(before, 'started:locker-note', true);
    const log = interactionFor('br-log', after);
    expect(log?.kind === 'inspect' && log.clues).toEqual(['C2', 'O3']);
    const locker = interactionFor('br-locker', after);
    expect(locker?.kind === 'inspect' && locker.clues).toEqual(['C7']);
    const lockerBefore = interactionFor('br-locker', before);
    expect(lockerBefore?.kind === 'inspect' && lockerBefore.clues).toBeUndefined();
    const storage = interactionFor('storage-door', withFlag(before, 'storage-key', true));
    expect(storage?.kind === 'inspect' && storage.clues).toEqual(['O4']);
  });

  it('keeps back room objects inside their stage', () => {
    for (const h of BACKROOM_HOTSPOTS) {
      expect(h.rect.x + h.rect.w).toBeLessThanOrEqual(BACKROOM_STAGE.width);
      expect(h.rect.y + h.rect.h).toBeLessThanOrEqual(BACKROOM_STAGE.height);
    }
    const ids = ALL_HOTSPOTS.map((h) => h.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe('writing', () => {
  it('keeps every line short and free of dashes, in every language', () => {
    for (const lang of LANGS) {
      const lines: string[] = [];
      for (const visit of Object.values(VISITS)) {
        for (const run of [newRun(0), { ...newRun(0), choices: { 'daniel-2': 'refuse' } }]) {
          const talk = talkOf(run, visit);
          const after = Array.isArray(talk.after) ? talk.after : Object.values(talk.after ?? {}).flat();
          for (const line of [...visit.greet, ...visit.waiting, ...talk.lines, ...after, ...(visit.decide?.lines ?? []), ...(visit.decide?.ask?.lines ?? [])]) {
            lines.push(tr(lang, line.text));
          }
          for (const choice of [...(talk.choices ?? []), ...(visit.decide?.choices ?? [])]) {
            expect(tr(lang, choice.label).length).toBeLessThanOrEqual(40);
            lines.push(tr(lang, choice.label));
          }
        }
      }
      for (const text of lines) {
        expect(text).not.toMatch(DASH);
        expect(text.length).toBeLessThanOrEqual(140);
      }
      for (const r of Object.values(RECEIPTS)) {
        const words = [r.date, r.paid, r.note, r.context, ...r.items.map((i) => i.name), ...(r.blank ?? [])].filter((w): w is TextRef => w !== undefined);
        for (const w of words) expect(tr(lang, w)).not.toMatch(DASH);
      }
      for (const n of Object.values(NOTES)) {
        for (const w of [n.name, n.paper.heading, n.paper.footer, ...n.paper.rows.map((row) => row.text)]) if (w) expect(tr(lang, w)).not.toMatch(DASH);
      }
    }
  });
});

describe('receipts and recordings', () => {
  it('prints the first receipt exactly as the brief describes it', () => {
    const r = RECEIPTS['daniel-1'];
    expect(en(r.date)).toBe('TOMORROW');
    expect(formatClock(r.time!)).toBe('03:07 AM');
    expect(r.items.map((i) => en(i.name))).toEqual(['Bandages', 'Flashlight', 'Bottled water']);
    expect(en(r.note)).toBe('DO NOT LET HIM LEAVE');
    expect(tr('id', r.note!)).toBe('JANGAN BIARKAN DIA PERGI');
    expect(r.total).toBeCloseTo(r.items.reduce((sum, i) => sum + i.price, 0));
    expect(receiptForClue('C1')?.id).toBe('daniel-1');
    expect(Number(RECEIPTS['hale-1'].number)).toBeLessThan(Number(r.number));
  });

  it('adds recordings as the night goes on, and the 3:12 one holds C6', () => {
    const before = readyForCustomer();
    expect(clipsFor(before, 0).map((c) => c.id)).toEqual(['arrival']);
    const after = withFlag(withFlag(before, 'done:daniel-1', true), 'started:cctv-anomaly', true);
    expect(clipsFor(after, 0).map((c) => c.id)).toEqual(['arrival', 'daniel-in', 'daniel-out']);
    const cam4 = clipsFor(after, 3);
    expect(cam4.map((c) => c.id)).toEqual(['storage-312']);
    expect(cam4[0].details.some((d) => d.clue === 'C6')).toBe(true);
    for (const lang of LANGS) for (const clip of CLIPS) for (const d of clip.details) expect(`${tr(lang, d.title)} ${tr(lang, d.text)}`).not.toMatch(DASH);
  });
});

/** The night with all six extra clues found (as if the player looked everywhere). */
function withExtras(run: RunState): RunState {
  return CLUES.filter((c) => !c.core).reduce((r, c) => withClue(r, c.id), run);
}

/** Plays Act 3 after the night: Daniel stands, walks to the door, the final choice, the ending. */
function playFinale(run: RunState, final: string): RunState {
  let next = syncStory(continueNight(run));
  expect(finaleState(next)).toBe('stand');
  next = syncStory(atDoor(next));
  expect(finaleState(next)).toBe('door');
  next = syncStory(chooseEnding(next, final));
  expect(finaleState(next)).toBe('playing');
  return syncStory(finishEnding(next));
}

describe('act 3 and the endings', () => {
  it('lets Daniel stand from the counter or after a quiet spell, never before the last receipt', () => {
    const night = playNight();
    expect(canStartFinale(night)).toBe(true);
    expect(canContinue(night)).toBe(true);
    expect(quietDelayS(night)).toBeGreaterThan(0);
    expect(attentionFor(night)).toContain('counter');
    const counter = interactionFor('counter', night);
    expect(counter?.kind === 'inspect' && counter.actions?.map((a) => a.id)).toEqual(['wait-customer']);
    let early = readyForCustomer();
    for (let i = 0; i < 3; i++) early = playVisit(syncStory(startNext(early)), {});
    expect(canStartFinale(early)).toBe(false);
    expect(startFinale(early)).toBe(early);
  });

  it('walks him to the door at 3:50, and Ray back to his van if he rested', () => {
    const rested = syncStory(continueNight(playNight({ talk: { 'ray-2': 'rest' } })));
    expect(rested.clock).toBe(FINALE_AT);
    expect(en(rested.objective)).toBe('He is leaving. Decide.');
    expect(seatOf(rested, 'daniel')).toBe(376);
    expect(seatOf(rested, 'ray')).toBeNull();
    expect(en(standLines(rested)[0].text)).toContain('Ray');
    const drove = syncStory(continueNight(playNight({ talk: { 'ray-2': 'home' } })));
    expect(en(standLines(drove)[0].speaker)).toBe('MAN IN THE BLUE JACKET');
    expect(chooseEnding(rested, 'show')).toBe(rested);
  });

  it('reaches the right ending for each final choice, whatever came before', () => {
    const expected: Record<string, string> = { show: 'prevented', go: 'failed', loop: 'loop' };
    for (const decide of ['serve', 'refuse']) {
      for (const ray of ['rest', 'drinks', 'home']) {
        for (const call of ['receipts', 'fine']) {
          const night = playNight({ decide, call, talk: { 'ray-2': ray } });
          for (const choice of FINAL_CHOICES) {
            const run = playFinale(night, choice.id);
            expect(endingOf(run)).toBe(expected[choice.id]);
            expect(finaleState(run)).toBe('over');
            expect(en(run.objective)).toBe('The shift is over.');
            expect(run.clock).toBe(choice.id === 'loop' ? 0 : END_AT);
            expect(choiceSummary(run).map((r) => en(r.label))).toEqual(['Daniel, 3:07 AM', 'Mrs. Hale, 3:20 AM', 'Ray, 3:30 AM', 'Mr. Doyle, 3:35 AM', '3:50 AM']);
            const ending = ENDINGS[endingOf(run)!];
            expect(ending.beats(run).length).toBeGreaterThan(2);
            expect(ending.epilogue(run).length).toBeGreaterThanOrEqual(3);
            expect(ending.epilogue(run).length).toBeLessThanOrEqual(4);
          }
        }
      }
    }
  });

  it('keeps him inside when shown the receipt and sends him out when let go', () => {
    const night = playNight();
    const at = (final: string): RunState => chooseEnding(syncStory(atDoor(syncStory(continueNight(night)))), final);
    expect(seatOf(at('show'), 'daniel')).toBe(660);
    expect(seatOf(at('go'), 'daniel')).toBeNull();
    expect(seatOf(at('loop'), 'daniel')).toBe(376);
    expect(at('show').clock).toBe(CRASH_AT);
    expect(at('nope').flags.finale).toBe('door');
  });

  it('varies the endings by what happened to Ray and to the bag', () => {
    const text = (run: RunState): string => {
      const ending = ENDINGS[endingOf(run)!];
      return [...ending.beats(run).flatMap((b) => b.lines.map((l) => en(l.text))), ...ending.epilogue(run).map(en)].join(' ');
    };
    const rest = playFinale(playNight({ decide: 'serve', talk: { 'ray-2': 'rest' } }), 'show');
    const drinks = playFinale(playNight({ decide: 'refuse', talk: { 'ray-2': 'drinks' } }), 'show');
    expect(text(rest)).toContain('unhurt');
    expect(text(rest)).toContain('bag he bought');
    expect(text(drinks)).toContain('slumped');
    expect(text(drinks)).toContain('off the shelf');
  });

  it('opens the fourth choice only on a night with every extra clue', () => {
    const night = playNight({ ask: true, talk: { 'hale-2': 'key' } });
    const door = (run: RunState): RunState => syncStory(atDoor(syncStory(continueNight(run))));
    expect(secretOpen(night)).toBe(false);
    expect(finalChoices(night)).toEqual(FINAL_CHOICES);
    expect(chooseEnding(door(night), 'tell')).toEqual(door(night));
    const all = withExtras(night);
    expect(secretOpen(all)).toBe(true);
    expect(finalChoices(all).map((c) => c.id)).toEqual(['show', 'go', 'loop', 'tell']);
    expect(en(SECRET_CHOICE.label)).toBe('Tell him everything.');
    const told = chooseEnding(door(all), 'tell');
    expect(endingOf(told)).toBe('secret');
    expect(told.clock).toBe(TELL_AT);
    expect(seatOf(told, 'daniel')).toBe(SEATS.door);
  });

  it('takes him out through the back in the secret ending, before 3:58', () => {
    for (const ray of ['rest', 'drinks']) {
      const night = withExtras(playNight({ talk: { 'ray-2': ray } }));
      const playing = chooseEnding(syncStory(atDoor(syncStory(continueNight(night)))), 'tell');
      const ending = ENDINGS.secret;
      const beats = ending.beats(playing);
      expect(beats.map((b) => b.move?.to).filter((to) => to !== undefined)).toEqual([SEATS.hall, 'left']);
      expect(beats.map((b) => b.room).filter(Boolean)).toEqual(['backroom', 'store']);
      expect(beats.find((b) => b.clock !== undefined)?.clock).toBe(CRASH_AT);
      expect(beats.some((b) => b.sound === 'glass')).toBe(false);
      const text = [...beats.flatMap((b) => b.lines.map((l) => en(l.text))), ...ending.epilogue(playing).map(en)].join(' ');
      expect(text).toContain('back');
      expect(text).toContain(ray === 'rest' ? 'unhurt' : 'slumped');
      const run = syncStory(finishEnding(playing));
      expect(finaleState(run)).toBe('over');
      expect(run.clock).toBe(END_AT);
      expect(choiceSummary(run).at(-1)?.text.map(en)).toEqual(['You told him everything.']);
    }
  });

  it('writes every ending line short, with no dashes', () => {
    for (const decide of ['serve', 'refuse']) {
      for (const ray of ['rest', 'home']) {
        const night = withExtras(playNight({ decide, talk: { 'ray-2': ray } }));
        for (const choice of finalChoices(night)) {
          const run = playFinale(night, choice.id);
          const ending = ENDINGS[endingOf(run)!];
          for (const lang of LANGS) {
            expect(tr(lang, choice.label).length).toBeLessThanOrEqual(40);
            const refs: TextRef[] = [
              ...ending.beats(run).flatMap((b) => b.lines.map((l) => l.text)),
              ending.lastLine,
              ...ending.epilogue(run),
              ...standLines(run).map((l) => l.text),
            ];
            for (const ref of refs) {
              const line = tr(lang, ref);
              expect(line).not.toMatch(DASH);
              expect(line.length).toBeLessThanOrEqual(90);
            }
            for (const row of choiceSummary(run)) expect(row.text.map((k) => tr(lang, k)).join(' ')).not.toMatch(DASH);
          }
        }
      }
    }
  });
});
