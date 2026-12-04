import type { TextKey, TextRef } from '../i18n/text';
import type { RunState } from '../systems/runState';
import type { StoryLine } from './types';
import { SEATED_LINES, SEATS, VISITS } from './visitData';
import type { Visit } from './visits';

/**
 * Chapter 2 (STORY_OUTLINE section 7): the same visits at the same times, with the same ids, but
 * Sam remembers. Lines that do not change are the chapter 1 keys (`v.*`); new ones are `v2.*`.
 */

const DANIEL = 'sp.daniel';
const HALE = 'sp.hale';
const NOOR = 'sp.noor';
const RAY = 'sp.ray';
const SAM = 'sp.sam';

const say = (speaker: TextKey, text: TextRef): StoryLine => ({ speaker, text });
const narrate = (text: TextRef): StoryLine => ({ text });

const ONE = VISITS;

export const VISITS_2: Record<string, Visit> = {
  'daniel-1': {
    ...ONE['daniel-1'],
    talk: {
      lines: [say(DANIEL, 'v.d1.talk')],
      choices: [
        { id: 'know', label: 'v2.d1.know' },
        { id: 'daughter', label: 'v2.d1.daughter' },
      ],
      key: 'daniel-1',
      after: {
        know: [say(DANIEL, 'v2.d1.afterKnow')],
        daughter: [say(DANIEL, 'v2.d1.how'), narrate('v2.d1.look'), say(DANIEL, 'v2.d1.ivy')],
      },
    },
    receipt: 'c2-daniel-1',
    payClue: undefined,
    mustRead: { kind: 'receipt', id: 'c2-daniel-1', objective: 'v.d1.read' },
  },

  'hale-1': {
    ...ONE['hale-1'],
    talk: {
      lines: [say(HALE, 'v.h1.talk')],
      choices: [
        { id: 'why', label: 'v2.h1.why' },
        { id: 'same', label: 'v2.h1.same' },
      ],
      key: 'hale-1',
      after: {
        why: [say(HALE, 'v2.h1.afterWhy')],
        same: [say(HALE, 'v2.h1.afterSame1'), say(HALE, 'v2.h1.afterSame2')],
      },
      clues: { why: 'X3' },
    },
    receipt: 'c2-hale-1',
    mustRead: { kind: 'receipt', id: 'c2-hale-1', objective: 'v2.h1.read' },
  },

  noor: {
    ...ONE.noor,
    talk: {
      lines: [say(NOOR, 'v.n.talk')],
      choices: [
        { id: 'name', label: 'v2.n.name' },
        { id: 'light', label: 'v2.n.light' },
      ],
      key: 'noor',
      after: {
        name: [say(NOOR, 'v2.n.afterName1'), narrate('v2.n.afterName2')],
        light: [say(NOOR, 'v2.n.afterLight1'), narrate('v2.n.afterLight2')],
      },
    },
  },

  'ray-1': {
    ...ONE['ray-1'],
    talk: {
      lines: [say(RAY, 'v.r1.talk')],
      choices: [
        { id: 'safe', label: 'v.r1.safe' },
        { id: 'cancel', label: 'v2.r1.cancel' },
      ],
      key: 'ray-1',
      after: {
        safe: [say(RAY, 'v.r1.afterSafe')],
        cancel: [say(RAY, 'v2.r1.afterCancel1'), say(RAY, 'v2.r1.afterCancel2')],
      },
    },
  },

  'daniel-2': {
    ...ONE['daniel-2'],
    shows: 'c2-daniel-2',
    message: undefined,
    decide: {
      lines: [narrate('v2.d2.decide')],
      choices: [
        { id: 'serve', label: 'v.d2.serve' },
        { id: 'refuse', label: 'v.d2.refuse' },
      ],
      key: 'daniel-2',
      ask: {
        id: 'ask',
        label: 'v2.d2.ask',
        lines: [say(SAM, 'v2.d2.ask'), say(DANIEL, 'v2.d2.askAnswer1'), say(DANIEL, 'v2.d2.askAnswer2')],
        clue: 'X4',
      },
      skipBuying: ['refuse'],
    },
  },

  'hale-2': {
    ...ONE['hale-2'],
    talk: {
      lines: [
        say(HALE, 'v.h2.talk1'),
        say(HALE, 'v.h2.talk2'),
        say(SAM, 'v2.h2.son'),
        say(HALE, 'v2.h2.leo1'),
        say(HALE, 'v2.h2.leo2'),
        say(HALE, 'v2.h2.leo3'),
      ],
      clue: 'N5',
      choices: [
        { id: 'stay', label: 'v2.h2.stay' },
        { id: 'home', label: 'v2.h2.home' },
      ],
      key: 'hale-2',
      after: {
        stay: [say(HALE, 'v2.h2.afterStay1'), narrate('v2.h2.afterStay2')],
        home: [say(HALE, 'v2.h2.afterHome')],
      },
      flags: { stay: { 'storage-key': true } },
      stay: { x: SEATS.aisle, choices: ['stay'] },
    },
  },

  'ray-2': {
    ...ONE['ray-2'],
    talk: (run) => ({
      lines: run.choices['ray-1'] === 'cancel' ? [say(RAY, 'v2.r2.cancelled'), say(RAY, 'v.r2.talk')] : [say(RAY, 'v.r2.talk')],
      choices: [
        { id: 'rest', label: 'v.r2.rest' },
        { id: 'drinks', label: 'v.r2.drinks' },
        { id: 'home', label: 'v.r2.home' },
        { id: 'keys', label: 'v2.r2.keys' },
      ],
      key: 'ray-2',
      after: {
        rest: [say(RAY, 'v.r2.afterRest1'), narrate('v.r2.afterRest2')],
        drinks: [say(RAY, 'v.r2.afterDrinks')],
        home: [say(RAY, 'v.r2.afterHome')],
        keys: [say(RAY, 'v2.r2.afterKeys1'), say(RAY, 'v2.r2.afterKeys2'), narrate('v2.r2.afterKeys3')],
      },
      stay: { x: SEATS.fridge, choices: ['rest', 'keys'] },
    }),
  },
};

/** Ray gave Sam his van keys at 3:30 (chapter 2): he sleeps, and the van stays where it is. */
export function rayKeys(run: RunState): boolean {
  return run.chapter === 2 && run.choices['ray-2'] === 'keys';
}

/** What a customer who stayed says when tapped. */
export function seatedLines(run: RunState, customer: string): StoryLine[] | null {
  if (run.chapter === 2) {
    if (customer === 'ray' && rayKeys(run)) return [narrate('v2.r2.asleep')];
    if (customer === 'hale') return [say(HALE, 'v2.h2.seated1'), narrate('v2.h2.seated2')];
  }
  return SEATED_LINES[customer] ?? null;
}
