import type { CueId } from '../audio/cues';
import type { TextKey } from '../i18n/text';
import type { RoomId, RunState } from '../systems/runState';
import type { MvpEnding } from './finale';
import type { StoryLine } from './types';

/**
 * The three MVP endings (STORY_OUTLINE section 4). Each plays as a few short beats in the store,
 * with variations from earlier choices, then the ending screen shows its title and epilogue.
 * The mechanism is never explained. The words are keys in src/i18n (`end.*`, `sum.*`).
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
}

export interface Ending {
  id: MvpEnding;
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
const RAY = 'sp.ray';
const DOYLE = 'sp.doyle';

const say = (speaker: TextKey, text: TextKey): StoryLine => ({ speaker, text });
const narrate = (text: TextKey): StoryLine => ({ text });

const rested = (run: RunState): boolean => run.choices['ray-2'] === 'rest';
const served = (run: RunState): boolean => run.choices['daniel-2'] === 'serve';

export const ENDINGS: Record<MvpEnding, Ending> = {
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
};

/** The choices of the night, for the ending screen. */
const CHOICE_TEXT: { key: string; label: TextKey; text: Record<string, TextKey> }[] = [
  { key: 'daniel-2', label: 'sum.daniel', text: { serve: 'sum.serve', refuse: 'sum.refuse' } },
  { key: 'hale-2', label: 'sum.hale', text: { accident: 'sum.accident', key: 'sum.key' } },
  { key: 'ray-2', label: 'sum.ray', text: { rest: 'sum.rest', drinks: 'sum.drinks', home: 'sum.home' } },
  { key: 'doyle-call', label: 'sum.doyle', text: { receipts: 'sum.receipts', storage: 'sum.storage', fine: 'sum.fine' } },
  { key: 'final', label: 'sum.final', text: { show: 'sum.show', go: 'sum.go', loop: 'sum.loop' } },
];

/** One row per big choice: who and when, then one or two short sentences (the UI joins them). */
export function choiceSummary(run: RunState): { label: TextKey; text: TextKey[] }[] {
  const rows: { label: TextKey; text: TextKey[] }[] = [];
  for (const row of CHOICE_TEXT) {
    const text = row.text[run.choices[row.key] ?? ''];
    if (!text) continue;
    const asked = row.key === 'daniel-2' && run.flags['asked:daniel-2'] === true;
    rows.push({ label: row.label, text: asked ? [text, 'sum.asked'] : [text] });
  }
  return rows;
}
