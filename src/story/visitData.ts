import type { TextKey, TextRef } from '../i18n/text';
import type { StoryLine } from './types';
import type { Visit } from './visits';

/**
 * Every customer visit of the night (STORY_OUTLINE section 3). Lines stay short: one breath each.
 * Clock minutes are after 11:00 PM (75 = 12:15 AM, 247 = 3:07 AM). The words are in src/i18n
 * (`v.<visit>.*`); this file holds who says what, in which order, and what it changes.
 */

const DANIEL = 'sp.daniel';
const HALE = 'sp.hale';
const NOOR = 'sp.noor';
const RAY = 'sp.ray';

const say = (speaker: TextKey, text: TextRef): StoryLine => ({ speaker, text });
const narrate = (text: TextRef): StoryLine => ({ text });

/** Where customers who stay in the store stand (world x): by the window, by the fridge, at the
 * front door, a few steps back inside, at the staff door (the secret ending), and in the aisle
 * between the shelves (Mrs. Hale, when she stays in chapter 2). */
export const SEATS = { window: 200, fridge: 990, door: 376, inside: 660, hall: 1852, aisle: 760 } as const;

export const VISITS: Record<string, Visit> = {
  'daniel-1': {
    id: 'daniel-1',
    customer: 'daniel',
    name: 'name.daniel',
    speaker: DANIEL,
    arriveAt: 2,
    leaveAt: 4,
    items: ['gum', 'coffee'],
    greet: [say(DANIEL, 'v.d1.greet')],
    talk: {
      lines: [say(DANIEL, 'v.d1.talk')],
      choices: [
        { id: 'why', label: 'v.d1.why' },
        { id: 'night', label: 'v.d1.night' },
      ],
      key: 'daniel-1',
      after: [say(DANIEL, 'v.d1.after')],
    },
    waiting: [say(DANIEL, 'v.d1.waiting')],
    receipt: 'daniel-1',
    payClue: 'C2',
    paidWith: 'v.d1.paid',
    mustRead: { kind: 'receipt', id: 'daniel-1', objective: 'v.d1.read' },
  },

  'hale-1': {
    id: 'hale-1',
    customer: 'hale',
    name: 'name.hale',
    speaker: HALE,
    arriveAt: 75,
    leaveAt: 78,
    items: ['catfood', 'oranges', 'newspaper'],
    greet: [say(HALE, 'v.h1.greet')],
    talk: {
      lines: [say(HALE, 'v.h1.talk')],
      choices: [
        { id: 'no', label: 'v.h1.no' },
        { id: 'sorry', label: 'v.h1.sorry' },
      ],
      key: 'hale-1',
      after: [say(HALE, 'v.h1.after')],
    },
    waiting: [say(HALE, 'v.h1.waiting')],
    receipt: 'hale-1',
  },

  noor: {
    id: 'noor',
    customer: 'noor',
    name: 'name.noor',
    speaker: NOOR,
    arriveAt: 160,
    leaveAt: 164,
    items: ['energy', 'noodles'],
    greet: [say(NOOR, 'v.n.greet')],
    fetch: { item: 'noodles', from: 'shelf-snacks', label: 'v.n.take', objective: 'v.n.find' },
    talk: {
      lines: [say(NOOR, 'v.n.talk')],
      choices: [
        { id: 'fix', label: 'v.n.fix' },
        { id: 'always', label: 'v.n.always' },
      ],
      key: 'noor',
      after: [say(NOOR, 'v.n.after')],
    },
    waiting: [say(NOOR, 'v.n.waiting')],
    receipt: 'noor',
    paidWith: 'v.n.paid',
  },

  'ray-1': {
    id: 'ray-1',
    customer: 'ray',
    name: 'name.driver',
    speaker: RAY,
    arriveAt: 210,
    leaveAt: 213,
    items: ['energy', 'energy2'],
    greet: [say(RAY, 'v.r1.greet')],
    talk: {
      lines: [say(RAY, 'v.r1.talk')],
      choices: [
        { id: 'safe', label: 'v.r1.safe' },
        { id: 'rest', label: 'v.r1.rest' },
      ],
      key: 'ray-1',
      after: { safe: [say(RAY, 'v.r1.afterSafe')], rest: [say(RAY, 'v.r1.afterRest')] },
    },
    waiting: [say(RAY, 'v.r1.waiting')],
    receipt: 'ray-1',
    leaves: 'ray-slip',
    mustRead: { kind: 'note', id: 'ray-slip', objective: 'v.r1.dropped' },
  },

  'daniel-2': {
    id: 'daniel-2',
    customer: 'daniel',
    name: 'name.daniel',
    speaker: DANIEL,
    arriveAt: 247,
    leaveAt: 250,
    items: ['bandages', 'flashlight', 'water'],
    greet: [say(DANIEL, 'v.d2.greet1'), narrate('v.d2.greet2'), say(DANIEL, 'v.d2.greet3')],
    shows: 'daniel-2',
    message: 'unknown-1',
    decide: {
      lines: [narrate('v.d2.decide')],
      choices: [
        { id: 'serve', label: 'v.d2.serve' },
        { id: 'refuse', label: 'v.d2.refuse' },
      ],
      key: 'daniel-2',
      ask: {
        id: 'ask',
        label: 'v.d2.ask',
        lines: [say('sp.sam', 'v.d2.ask'), say(DANIEL, 'v.d2.askAnswer')],
        clue: 'O6',
      },
      skipBuying: ['refuse'],
    },
    talk: (run) =>
      run.choices['daniel-2'] === 'refuse'
        ? {
            lines: [say(DANIEL, 'v.d2.refused'), say(DANIEL, 'v.d2.wait')],
            stay: { x: SEATS.window },
          }
        : {
            lines: [say(DANIEL, 'v.d2.thanks'), say(DANIEL, 'v.d2.wait')],
            stay: { x: SEATS.window },
          },
    waiting: [say(DANIEL, 'v.d2.waiting')],
    paidWith: 'v.d2.paid',
    objectives: { greet: 'v.d2.objGreet', decide: 'v.d2.objDecide', seating: 'v.d2.objSeating' },
  },

  'hale-2': {
    id: 'hale-2',
    customer: 'hale',
    name: 'name.hale',
    speaker: HALE,
    arriveAt: 260,
    leaveAt: 264,
    items: [],
    greet: [narrate('v.h2.greet1'), say(HALE, 'v.h2.greet2')],
    shows: 'hale-2',
    talk: {
      lines: [say(HALE, 'v.h2.talk1'), say(HALE, 'v.h2.talk2')],
      clue: 'C8',
      choices: [
        { id: 'accident', label: 'v.h2.accident' },
        { id: 'key', label: 'v.h2.key' },
      ],
      key: 'hale-2',
      after: {
        accident: [say(HALE, 'v.h2.afterAccident')],
        key: [say(HALE, 'v.h2.afterKey1'), narrate('v.h2.afterKey2')],
      },
      flags: { key: { 'storage-key': true } },
    },
    waiting: [say(HALE, 'v.h2.waiting')],
    objectives: { greet: 'v.h2.objGreet', talk: 'v.h2.objTalk' },
  },

  'ray-2': {
    id: 'ray-2',
    customer: 'ray',
    name: 'name.ray',
    speaker: RAY,
    arriveAt: 270,
    leaveAt: 273,
    items: [],
    greet: [narrate('v.r2.greet1'), say(RAY, 'v.r2.greet2')],
    talk: {
      lines: [say(RAY, 'v.r2.talk')],
      choices: [
        { id: 'rest', label: 'v.r2.rest' },
        { id: 'drinks', label: 'v.r2.drinks' },
        { id: 'home', label: 'v.r2.home' },
      ],
      key: 'ray-2',
      after: {
        rest: [say(RAY, 'v.r2.afterRest1'), narrate('v.r2.afterRest2')],
        drinks: [say(RAY, 'v.r2.afterDrinks')],
        home: [say(RAY, 'v.r2.afterHome')],
      },
      stay: { x: SEATS.fridge, choices: ['rest'] },
    },
    waiting: [say(RAY, 'v.r2.waiting')],
    objectives: { greet: 'v.r2.objGreet', talk: 'v.r2.objTalk' },
  },
};

/** What a customer who stayed says when tapped. */
export const SEATED_LINES: Record<string, StoryLine[]> = {
  daniel: [say(DANIEL, 'v.d2.wait'), narrate('v.d2.seated')],
  ray: [say(RAY, 'v.r2.seated1'), narrate('v.r2.seated2')],
};
