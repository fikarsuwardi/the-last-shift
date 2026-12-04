import { describe, expect, it } from 'vitest';
import { LANGS } from '../i18n/lang';
import { tr, type TextRef } from '../i18n/text';
import { newRun, parseRun, withClue, withFlag, type RunState } from '../systems/runState';
import { CHAPTER_ENDINGS } from '../systems/saveData';
import { syncStory } from './beats';
import { answerCall, callChoices } from './calls';
import { INTRO_TOLD, chapterTwoOpen, introLines, introPending, setupChapter } from './chapter';
import { coreFound, coreIdsOf, coreTotal, extraIdsOf, missedExtras } from './clues';
import { ENDINGS, choiceSummary } from './endings';
import {
  CRASH_AT,
  END_AT,
  TELL_AT,
  atDoor,
  chooseEnding,
  continueNight,
  endingOf,
  finalChoices,
  finaleState,
  finishEnding,
  orangesOpen,
  secretOpen,
  standLines,
} from './finale';
import { interactionFor } from './interactions';
import { markAllRead } from './messages';
import { activeStep, canStartNext, nightOver, startNext, unreadEventReceipts } from './night';
import { NOTES } from './notes';
import { openingBeat } from './opening';
import { RECEIPTS, receiptForClue } from './receipts';
import { SEATS } from './visitData';
import { rayKeys } from './visitData2';
import {
  arrived,
  asked,
  currentVisit,
  decided,
  fetchItem,
  greeted,
  itemsOnCounter,
  left,
  pay,
  phaseOf,
  readReceipt,
  scanItem,
  seatOf,
  seated,
  takeNote,
  talkOf,
  talked,
} from './visits';

/** Chapter 2 (STORY_OUTLINE section 7): the same night, remembered. */

const DASH = /[\u2013\u2014]/;
const en = (ref: TextRef | string | undefined): string => tr('en', ref as TextRef);

interface Picks {
  ask?: boolean;
  talk?: Record<string, string>;
  call?: string;
}

/** A new chapter 2 run after the given ending, the manager's message read. */
function chapterTwo(last: Parameters<typeof setupChapter>[1] = 'failed'): RunState {
  return syncStory(markAllRead(setupChapter(newRun(0, Math.random, 2), last)));
}

function playVisit(start: RunState, picks: Picks): RunState {
  let run = syncStory(arrived(start));
  const visit = currentVisit(run)!;
  if (visit.shows) run = syncStory(readReceipt(run, visit.shows));
  run = syncStory(greeted(run));
  if (phaseOf(run) === 'decide') {
    if (picks.ask) run = syncStory(asked(run));
    run = syncStory(decided(run, visit.decide!.choices[0].id));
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

function playEvent(run: RunState, id: string, picks: Picks): RunState {
  switch (id) {
    case 'quiet-print': {
      expect(unreadEventReceipts(run)).toEqual(['c2-first-receipt']);
      return syncStory(readReceipt(run, 'c2-first-receipt'));
    }
    case 'cctv-anomaly':
      return syncStory(withClue(run, 'C6'));
    case 'locker-note': {
      const locker = interactionFor('br-locker', run);
      expect(locker?.kind === 'inspect' && locker.clues).toEqual(['N4']);
      return syncStory(withClue(run, 'N4'));
    }
    case 'doyle-call':
      return syncStory(answerCall(run, picks.call ?? 'why'));
    case 'last-receipt':
      return syncStory(readReceipt(run, 'last-receipt'));
    default:
      throw new Error(`unknown event ${id}`);
  }
}

function playNight(picks: Picks = {}, start = chapterTwo()): RunState {
  let run = start;
  for (let guard = 0; guard < 40 && !nightOver(run); guard++) {
    expect(canStartNext(run)).toBe(true);
    run = syncStory(startNext(run));
    const step = activeStep(run);
    expect(step).not.toBeNull();
    run = step!.kind === 'visit' ? playVisit(run, picks) : playEvent(run, step!.id, picks);
  }
  expect(nightOver(run)).toBe(true);
  return run;
}

/** Everything that takes looking around: the schedule and the storage room. */
function lookAround(run: RunState): RunState {
  const schedule = interactionFor('br-schedule', run);
  const storage = interactionFor('storage-door', run);
  let next = run;
  for (const hit of [schedule, storage]) {
    if (hit?.kind === 'inspect') next = (hit.clues ?? []).reduce((r, c) => withClue(r, c), next);
  }
  return syncStory(next);
}

const door = (run: RunState): RunState => syncStory(atDoor(syncStory(continueNight(run))));

function playFinale(run: RunState, final: string): RunState {
  const playing = syncStory(chooseEnding(door(run), final));
  expect(finaleState(playing)).toBe('playing');
  return syncStory(finishEnding(playing));
}

/** The best night: Ray's keys, Mrs. Hale stays, every extra clue. */
const BEST: Picks = { ask: true, talk: { 'hale-1': 'why', 'hale-2': 'stay', 'ray-2': 'keys' } };

describe('chapter 2: opening', () => {
  it('opens after any chapter 1 ending, not before', () => {
    expect(chapterTwoOpen([])).toBe(false);
    expect(chapterTwoOpen(['failed'])).toBe(true);
    expect(chapterTwoOpen(['again'])).toBe(false);
    expect(CHAPTER_ENDINGS[2]).toEqual(['again', 'ordinary', 'oranges']);
  });

  it('starts with a clean counter and an intro that remembers the last ending', () => {
    const run = setupChapter(newRun(0, Math.random, 2), 'loop');
    expect(run.chapter).toBe(2);
    expect(openingBeat(markAllRead(run))).toBe('opening-explore');
    expect(introPending(run)).toBe(true);
    expect(introLines(run).map((l) => en(l.text))).toEqual([
      'Chapter 2. The Second Night.',
      '11:00 PM. The fourteenth. Again.',
      'You remember writing the note yourself, and signing it 0412.',
      'Same night. This time, I remember.',
    ]);
    expect(introPending(withFlag(run, INTRO_TOLD, true))).toBe(false);
    expect(en(introLines(setupChapter(newRun(0, Math.random, 2), undefined))[2].text)).toBe('You remember all of it.');
    // Chapter 1 is untouched.
    const one = setupChapter(newRun(0), 'loop');
    expect(one.chapter).toBe(1);
    expect(introPending(one)).toBe(false);
    expect(one.flags).toEqual(newRun(0).flags);
  });

  it('saves and loads the chapter; old saves are chapter 1', () => {
    const run = newRun(0, Math.random, 2);
    expect(parseRun(JSON.parse(JSON.stringify(run)))?.chapter).toBe(2);
    const old = JSON.parse(JSON.stringify(newRun(0))) as Record<string, unknown>;
    delete old.chapter;
    expect(parseRun(old)?.chapter).toBe(1);
  });
});

describe('chapter 2: the night', () => {
  it('plays through with every core clue and nothing from chapter 1', () => {
    const run = playNight();
    expect(coreTotal(2)).toBe(9);
    expect(coreFound(run.clues, 2)).toBe(9);
    expect(coreIdsOf(2).every((id) => run.clues.includes(id))).toBe(true);
    expect(run.clues.some((id) => /^(C[12579]|O\d)$/.test(id))).toBe(false);
  });

  it('prints its own receipts and notes', () => {
    expect(tr('en', RECEIPTS['c2-daniel-1'].note!)).toBe('NOT HIM. THE VAN.');
    expect(tr('id', RECEIPTS['c2-daniel-1'].note!)).toBe('BUKAN DIA. MOBIL BOKSNYA.');
    expect(RECEIPTS['c2-hale-1'].staff).toBe('0412 M. HALE');
    expect(RECEIPTS['c2-hale-1'].odd).toContain('staff');
    const first = RECEIPTS['c2-first-receipt'];
    expect(first.aged).toBe(true);
    expect(en(first.store)).toBe("DOYLE'S PHARMACY");
    expect(first.number).toBe('000001');
    expect(first.total).toBeCloseTo(first.items.reduce((sum, i) => sum + i.price, 0));
    expect(receiptForClue('C4', 2)?.id).toBe('c2-daniel-2');
    expect(receiptForClue('C4')?.id).toBe('daniel-2');
    expect(receiptForClue('N3', 2)?.id).toBe('c2-first-receipt');
  });

  it('asks Mr. Doyle who had 0412 first, and pins N6', () => {
    const run = playNight({ call: 'here' });
    expect(callChoices(run).map((c) => c.id)).toEqual(['why', 'here', 'fine']);
    expect(run.clues).toContain('N6');
    expect(run.clues).not.toContain('C9');
    expect(run.choices['doyle-call']).toBe('here');
  });

  it('keeps chapter 1 clues off the chapter 2 board', () => {
    const run = syncStory(withClue(withClue(chapterTwo(), 'C1'), 'C3'));
    expect(run.clues).toEqual(['C3']);
  });

  it('changes the back room and the counter', () => {
    const run = chapterTwo();
    const counter = interactionFor('counter', run);
    expect(counter?.kind === 'inspect' && counter.lines[0]).toBe('int2.counterClean');
    const clock = interactionFor('br-clock', run);
    expect(clock?.kind === 'inspect' && clock.clues).toBeUndefined();
    const register = interactionFor('register', run);
    expect(register?.kind === 'inspect' && register.clues).toBeUndefined();
    const schedule = interactionFor('br-schedule', run);
    expect(schedule?.kind === 'inspect' && schedule.clues).toEqual(['X1']);
    const storage = interactionFor('storage-door', withFlag(run, 'storage-key', true));
    expect(storage?.kind === 'inspect' && storage.clues).toEqual(['X2']);
  });

  it('lets Mrs. Hale stay and give the key, and Ray give up his keys', () => {
    const run = playNight(BEST);
    expect(run.flags['storage-key']).toBe(true);
    expect(seatOf(run, 'hale')).toBe(SEATS.aisle);
    expect(seatOf(run, 'ray')).toBe(SEATS.fridge);
    expect(rayKeys(run)).toBe(true);
    expect(run.clues).toEqual(expect.arrayContaining(['X3', 'X4']));
    const ray = interactionFor('customer:ray', run);
    expect(ray?.kind === 'talk' && en(ray.lines[0].text)).toContain('asleep');
  });
});

describe('chapter 2: the endings', () => {
  it('is AGAIN while Ray drives, whatever Daniel does, and the clock goes back to 11:00 PM', () => {
    for (const ray of ['rest', 'drinks', 'home']) {
      const night = playNight({ talk: { 'ray-2': ray } });
      expect(finalChoices(night).map((c) => c.id)).toEqual(['wait', 'go']);
      for (const choice of ['wait', 'go']) {
        const run = playFinale(night, choice);
        expect(endingOf(run)).toBe('again');
        expect(run.clock).toBe(0);
      }
    }
  });

  it('is an ORDINARY NIGHT with Ray asleep and his keys in your pocket', () => {
    const night = playNight({ talk: { 'ray-2': 'keys' } });
    const standing = syncStory(continueNight(night));
    expect(seatOf(standing, 'ray')).toBe(SEATS.fridge);
    expect(en(standLines(standing)[0].text)).toContain('Ray sleeps');
    for (const choice of ['wait', 'go']) {
      const run = playFinale(night, choice);
      expect(endingOf(run)).toBe('ordinary');
      expect(run.clock).toBe(END_AT);
    }
    expect(seatOf(chooseEnding(door(night), 'wait'), 'daniel')).toBe(SEATS.window);
    expect(seatOf(chooseEnding(door(night), 'go'), 'daniel')).toBeNull();
    expect(chooseEnding(door(night), 'go').clock).toBe(CRASH_AT);
  });

  it('opens TWO ORANGES only with the keys, Mrs. Hale and every extra clue', () => {
    const best = lookAround(playNight(BEST));
    expect(extraIdsOf(2).every((id) => best.clues.includes(id))).toBe(true);
    expect(missedExtras(best.clues, 2)).toEqual([]);
    expect(orangesOpen(best)).toBe(true);
    expect(secretOpen(best)).toBe(false);
    expect(finalChoices(best).map((c) => c.id)).toEqual(['wait', 'go', 'oranges']);

    const noKeys = lookAround(playNight({ ...BEST, talk: { ...BEST.talk, 'ray-2': 'rest' } }));
    expect(orangesOpen(noKeys)).toBe(false);
    const halfway = playNight(BEST);
    expect(orangesOpen(halfway)).toBe(false);
    expect(missedExtras(halfway.clues, 2).map(en)).toEqual(['The schedule in the back room. Look under it.', 'The storage room. Mrs. Hale has a key, if she stays.']);
    expect(chooseEnding(door(halfway), 'oranges')).toEqual(door(halfway));

    const told = chooseEnding(door(best), 'oranges');
    expect(endingOf(told)).toBe('oranges');
    expect(told.clock).toBe(TELL_AT);
    const beats = ENDINGS.oranges.beats(told);
    expect(beats.map((b) => b.move?.who).filter(Boolean)).toEqual(['hale', 'daniel']);
    expect(beats.some((b) => b.sound === 'brakes')).toBe(false);
    const run = syncStory(finishEnding(told));
    expect(run.clock).toBe(END_AT);
    expect(choiceSummary(run).map((r) => r.text.map(en).join(' '))).toEqual([
      'You served him. You asked if you had met before.',
      'You asked her to stay till four.',
      'You took his keys.',
      'You asked why he kept her number.',
      'You gave Mrs. Hale the yellow receipt.',
    ]);
  });

  it('writes every ending line short, with no dashes', () => {
    const nights = [lookAround(playNight(BEST)), playNight({ talk: { 'ray-2': 'rest' } }), playNight({ talk: { 'hale-2': 'home', 'ray-2': 'keys' } })];
    for (const night of nights) {
      for (const choice of finalChoices(night)) {
        const run = playFinale(night, choice.id);
        const ending = ENDINGS[endingOf(run)!];
        expect(ending.epilogue(run).length).toBeGreaterThanOrEqual(3);
        expect(ending.epilogue(run).length).toBeLessThanOrEqual(4);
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
  });
});
