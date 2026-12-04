import type { CueId } from '../audio/cues';
import type { TextKey } from '../i18n/text';
import type { FlagValue, RoomId, RunState } from '../systems/runState';
import type { EndingId } from '../systems/saveData';
import { CRASH_AT, END_AT } from './finale';
import type { StoryLine } from './types';
import { SEATS } from './visitData';

/**
 * The endings: chapter 1's four (STORY_OUTLINE section 4: the three from the MVP and, since
 * 1.5.0, the secret one for a night with every extra clue) and chapter 2's three (section 7).
 * Each plays as a few short beats, with variations from earlier choices, then the ending screen
 * shows its title and epilogue. The mechanism is never explained. The words are keys in src/i18n
 * (`end.*`, `sum.*`).
 */

export interface EndingBeat {
  lines: StoryLine[];
  /** A sound as the beat starts, and its caption. */
  sound?: CueId;
  caption?: TextKey;
  /** The lights stutter (skipped when calm). */
  flicker?: boolean;
  /** Where the beat happens (the view goes there first). */
  room?: RoomId;
  /** The clock jumps here as the beat starts. */
  clock?: number;
  /** Someone in the store walks somewhere as the beat starts (`seated:<who>`; 'left' is gone). */
  move?: { who: string; to: FlagValue };
}

export interface Ending {
  id: EndingId;
  title: TextKey;
  /** One line under the title. */
  tagline: TextKey;
  beats: (run: RunState) => EndingBeat[];
  /** The last thing that happens, on its own. */
  lastLine: TextKey;
  /** Three or four lines on the ending screen. */
  epilogue: (run: RunState) => TextKey[];
}

const DANIEL = 'sp.daniel';
const HALE = 'sp.hale';
const RAY = 'sp.ray';
const DOYLE = 'sp.doyle';
const SAM = 'sp.sam';

const say = (speaker: TextKey, text: TextKey): StoryLine => ({ speaker, text });
const narrate = (text: TextKey): StoryLine => ({ text });

const rested = (run: RunState): boolean => run.choices['ray-2'] === 'rest';
const served = (run: RunState): boolean => run.choices['daniel-2'] === 'serve';
const waited = (run: RunState): boolean => run.choices['final'] === 'wait';

/** Chapter 2: Daniel waits by the window till four, or goes out into the rain. */
const danielChoice = (run: RunState): StoryLine[] =>
  waited(run)
    ? [say(DANIEL, 'end.a.tillFour'), narrate('end.a.sits')]
    : [say(DANIEL, 'end.f.goodNight'), narrate('end.a.curb')];

export const ENDINGS: Record<EndingId, Ending> = {
  prevented: {
    id: 'prevented',
    title: 'end.prevented',
    tagline: 'end.prevented.tag',
    beats: (run) => [
      {
        lines: [narrate('end.p.show'), say(DANIEL, 'end.p.where'), narrate('end.p.reads'), say(DANIEL, 'end.p.wait'), narrate('end.p.steps')],
      },
      { sound: 'brakes', caption: 'cap.brakes', lines: [narrate('end.p.lights'), narrate('end.p.van')] },
      { sound: 'glass', caption: 'cap.glass', flicker: true, lines: [narrate('end.p.glass'), narrate('end.p.cut')] },
      { lines: [served(run) ? narrate('end.p.bag') : narrate('end.p.shelf'), narrate('end.p.forYou')] },
      {
        lines: rested(run)
          ? [narrate('end.p.rayOk'), say(RAY, 'end.p.rayCalls')]
          : [narrate('end.p.rayHurt'), say(DANIEL, 'end.p.danielCalls')],
      },
      { lines: [narrate('end.p.buzz'), say(DOYLE, 'end.p.doyle')] },
    ],
    lastLine: 'end.p.last',
    epilogue: (run) => ['end.p.epi1', rested(run) ? 'end.p.epiRayOk' : 'end.p.epiRayHurt', 'end.p.epi3', 'end.p.epi4'],
  },

  failed: {
    id: 'failed',
    title: 'end.failed',
    tagline: 'end.failed.tag',
    beats: (run) => [
      { lines: [narrate('end.f.nothing'), say(DANIEL, 'end.f.goodNight')] },
      { lines: [narrate('end.f.curb'), narrate('end.f.light')] },
      { sound: 'brakes', caption: 'cap.brakes', flicker: true, lines: [narrate('end.f.brakes'), narrate('end.f.silence')] },
      { lines: [narrate('end.f.run'), narrate('end.f.warning'), rested(run) ? narrate('end.f.rayShouts') : narrate('end.f.horn')] },
    ],
    lastLine: 'end.f.last',
    epilogue: (run) => ['end.f.epi1', 'end.f.epi2', rested(run) ? 'end.f.epiRayOk' : 'end.f.epiRayHurt', 'end.f.epi4'],
  },

  loop: {
    id: 'loop',
    title: 'end.loop',
    tagline: 'end.loop.tag',
    beats: () => [
      { room: 'backroom', lines: [narrate('end.l.back'), narrate('end.l.roll')] },
      { lines: [narrate('end.l.write'), narrate('end.l.sign')] },
      { room: 'store', clock: 0, flicker: true, lines: [narrate('end.l.front'), narrate('end.l.clock')] },
      { sound: 'chime', caption: 'cap.chime', lines: [say(DANIEL, 'v.d1.greet')] },
    ],
    lastLine: 'end.l.last',
    epilogue: () => ['end.l.epi1', 'end.l.epi2', 'end.l.epi3'],
  },

  // Every extra clue found: Sam tells him everything, and they leave through the back door
  // before 3:58. Nobody stands at the front when the van comes. The printer stops.
  secret: {
    id: 'secret',
    title: 'end.secret',
    tagline: 'end.secret.tag',
    beats: (run) => [
      { lines: [narrate('end.s.tell'), say(DANIEL, 'end.s.believe'), say(DANIEL, 'end.s.front'), say(SAM, 'end.s.back')] },
      { move: { who: 'daniel', to: SEATS.hall }, lines: [narrate('end.s.walk')] },
      { room: 'backroom', lines: [narrate('end.s.boxes'), narrate('end.s.key')] },
      { move: { who: 'daniel', to: 'left' }, lines: [narrate('end.s.alley')] },
      { clock: CRASH_AT, sound: 'brakes', caption: 'cap.brakes', lines: [narrate('end.s.brakes'), narrate('end.s.quiet')] },
      {
        room: 'store',
        lines: [
          narrate('end.s.around'),
          narrate('end.s.van'),
          ...(rested(run) ? [narrate('end.p.rayOk'), say(RAY, 'end.s.rayLine')] : [narrate('end.p.rayHurt'), say(DANIEL, 'end.p.danielCalls')]),
        ],
      },
      { lines: [say(DANIEL, 'end.s.daughter'), say(SAM, 'end.s.longWay')] },
    ],
    lastLine: 'end.s.last',
    epilogue: (run) => ['end.s.epi1', rested(run) ? 'end.s.epiRayOk' : 'end.p.epiRayHurt', 'end.s.epi3', 'end.s.epi4'],
  },

  // Chapter 2. Ray is still driving: whatever Daniel does, the van comes at 3:58, and the night
  // starts over.
  again: {
    id: 'again',
    title: 'end.again',
    tagline: 'end.again.tag',
    beats: (run) => [
      { lines: danielChoice(run) },
      { lines: [narrate('end.a.lights'), narrate('end.a.head')] },
      {
        sound: 'brakes',
        caption: 'cap.brakes',
        flicker: true,
        lines: [narrate('end.a.slide'), narrate(waited(run) ? 'end.a.safeIn' : 'end.a.safeOut')],
      },
      { lines: [narrate('end.f.horn'), narrate('end.a.nobody')] },
      { room: 'store', clock: 0, flicker: true, lines: [narrate('end.a.dark'), narrate('end.a.clock')] },
      { sound: 'buzz', caption: 'cap.buzz', lines: [narrate('end.a.buzz')] },
    ],
    lastLine: 'end.a.last',
    epilogue: () => ['end.a.epi1', 'end.a.epi2', 'end.a.epi3'],
  },

  // Sam has Ray's keys. 3:58 is just a minute.
  ordinary: {
    id: 'ordinary',
    title: 'end.ordinary',
    tagline: 'end.ordinary.tag',
    beats: (run) => [
      { lines: waited(run) ? danielChoice(run) : [say(DANIEL, 'end.f.goodNight'), narrate('end.o.cross')] },
      { lines: [narrate('end.o.minute'), narrate('end.o.car')] },
      { lines: [narrate('end.o.ray'), narrate('end.o.rain')] },
      { clock: END_AT, sound: 'printer', caption: 'cap.printer', lines: [narrate('end.o.print'), narrate('end.o.today')] },
    ],
    lastLine: 'end.o.last',
    epilogue: (run) => ['end.o.epi1', waited(run) ? 'end.o.epiWait' : 'end.o.epiGo', 'end.o.epi3', 'end.o.epi4'],
  },

  // Ray's keys, Mrs. Hale in the store and every extra clue: Sam gives her the yellow receipt.
  oranges: {
    id: 'oranges',
    title: 'end.oranges',
    tagline: 'end.oranges.tag',
    beats: () => [
      { lines: [narrate('end.t.give'), say(HALE, 'end.t.read'), narrate('end.t.twice')] },
      { lines: [say(HALE, 'end.t.apron'), say(HALE, 'end.t.run'), say(SAM, 'end.t.known')] },
      { lines: [say(DANIEL, 'end.t.walk'), narrate('end.t.umbrella')] },
      { move: { who: 'hale', to: 'left' }, lines: [narrate('end.t.out')] },
      { move: { who: 'daniel', to: 'left' }, lines: [narrate('end.t.arm')] },
      { clock: CRASH_AT, lines: [narrate('end.t.minute'), narrate('end.t.rain')] },
      { clock: END_AT, sound: 'printer', caption: 'cap.printer', lines: [narrate('end.t.print'), narrate('end.t.noNote')] },
    ],
    lastLine: 'end.t.last',
    epilogue: () => ['end.t.epi1', 'end.t.epi2', 'end.t.epi3', 'end.t.epi4'],
  },
};

/** The choices of the night, for the ending screen. */
const CHOICE_TEXT: { key: string; label: TextKey; text: Record<string, TextKey> }[] = [
  { key: 'daniel-2', label: 'sum.daniel', text: { serve: 'sum.serve', refuse: 'sum.refuse' } },
  { key: 'hale-2', label: 'sum.hale', text: { accident: 'sum.accident', key: 'sum.key' } },
  { key: 'ray-2', label: 'sum.ray', text: { rest: 'sum.rest', drinks: 'sum.drinks', home: 'sum.home' } },
  { key: 'doyle-call', label: 'sum.doyle', text: { receipts: 'sum.receipts', storage: 'sum.storage', fine: 'sum.fine' } },
  { key: 'final', label: 'sum.final', text: { show: 'sum.show', go: 'sum.go', loop: 'sum.loop', tell: 'sum.tell' } },
];

const CHOICE_TEXT_2: typeof CHOICE_TEXT = [
  { key: 'daniel-2', label: 'sum.daniel', text: { serve: 'sum.serve', refuse: 'sum.refuse' } },
  { key: 'hale-2', label: 'sum.hale', text: { stay: 'sum.stay', home: 'sum.sentHome' } },
  { key: 'ray-2', label: 'sum.ray', text: { rest: 'sum.rest', drinks: 'sum.drinks', home: 'sum.home', keys: 'sum.keys' } },
  { key: 'doyle-call', label: 'sum.doyle', text: { why: 'sum.why', here: 'sum.here', fine: 'sum.fine' } },
  { key: 'final', label: 'sum.final', text: { wait: 'sum.wait', go: 'sum.go', oranges: 'sum.oranges' } },
];

/** One row per big choice: who and when, then one or two short sentences (the UI joins them). */
export function choiceSummary(run: RunState): { label: TextKey; text: TextKey[] }[] {
  const rows: { label: TextKey; text: TextKey[] }[] = [];
  for (const row of run.chapter === 2 ? CHOICE_TEXT_2 : CHOICE_TEXT) {
    const text = row.text[run.choices[row.key] ?? ''];
    if (!text) continue;
    const asked = row.key === 'daniel-2' && run.flags['asked:daniel-2'] === true;
    const askedText: TextKey = run.chapter === 2 ? 'sum.askedMet' : 'sum.asked';
    rows.push({ label: row.label, text: asked ? [text, askedText] : [text] });
  }
  return rows;
}
