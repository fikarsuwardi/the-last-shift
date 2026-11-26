import type { CueId } from '../audio/cues';
import type { RoomId, RunState } from '../systems/runState';
import type { MvpEnding } from './finale';
import type { StoryLine } from './types';

/**
 * The three MVP endings (STORY_OUTLINE section 4). Each plays as a few short beats in the store,
 * with variations from earlier choices, then the ending screen shows its title and epilogue.
 * The mechanism is never explained.
 */

export interface EndingBeat {
  lines: StoryLine[];
  /** A sound as the beat starts, and its caption. */
  sound?: CueId;
  caption?: string;
  /** The lights stutter (skipped when calm). */
  flicker?: boolean;
  /** Where the beat happens (the view goes there first). */
  room?: RoomId;
  /** The clock jumps here as the beat starts. */
  clock?: number;
}

export interface Ending {
  id: MvpEnding;
  title: string;
  /** One line under the title. */
  tagline: string;
  beats: (run: RunState) => EndingBeat[];
  /** The last thing that happens, on its own. */
  lastLine: string;
  /** Three or four lines on the ending screen. */
  epilogue: (run: RunState) => string[];
}

const DANIEL = 'MAN IN THE BLUE JACKET';
const RAY = 'RAY';
const DOYLE = 'MR. DOYLE (PHONE)';

const say = (speaker: string, text: string): StoryLine => ({ speaker, text });
const narrate = (text: string): StoryLine => ({ text });

const rested = (run: RunState): boolean => run.choices['ray-2'] === 'rest';
const served = (run: RunState): boolean => run.choices['daniel-2'] === 'serve';

export const ENDINGS: Record<MvpEnding, Ending> = {
  prevented: {
    id: 'prevented',
    title: 'PREVENTED',
    tagline: 'He stayed.',
    beats: (run) => [
      {
        lines: [
          narrate('You hold out the receipt. DO NOT LET HIM LEAVE. Signed 0412.'),
          say(DANIEL, 'Where did you get this?'),
          narrate('He reads it twice. The color leaves his face.'),
          say(DANIEL, "I'll wait. Just a few more minutes."),
          narrate('He steps back from the door.'),
        ],
      },
      { sound: 'brakes', caption: '[Brakes]', lines: [narrate('3:58. Headlights swing across the glass.'), narrate('A van slides across the crossing, straight at the door.')] },
      { sound: 'glass', caption: '[Glass breaking]', flicker: true, lines: [narrate('Glass everywhere. The lights go out.'), narrate('Your hand is cut. It drips onto the counter you cleaned.')] },
      {
        lines: [
          served(run)
            ? narrate('He opens the bag he bought: bandages, a flashlight, a bottle of water.')
            : narrate('In the dark he takes bandages, a flashlight and water off the shelf.'),
          narrate('They were never for him. They were for you.'),
        ],
      },
      {
        lines: rested(run)
          ? [narrate('Ray climbs out of the cab, shaking, unhurt.'), say(RAY, "I'm calling an ambulance. Hold on, Sam.")]
          : [narrate('In the cab, Ray is slumped over the wheel.'), say(DANIEL, "He's breathing. I'm calling an ambulance.")],
      },
      { lines: [narrate('Your phone buzzes. Mr. Doyle.'), say(DOYLE, "You're done here, Sam. Go home.")] },
    ],
    lastLine: 'The printer stutters and prints a blank receipt.',
    epilogue: (run) => [
      'Daniel walked home at sunrise. His daughter was waiting.',
      rested(run) ? 'Ray rode with you in the ambulance, keys still in his hand.' : 'Ray spent a month in the hospital. He sends a card every fourteenth.',
      'The window was boarded up by noon. Evergreen 24 stayed open.',
      'The printer only prints blank receipts now.',
    ],
  },

  failed: {
    id: 'failed',
    title: 'FAILED',
    tagline: 'He left.',
    beats: (run) => [
      { lines: [narrate('You say nothing. He nods, as if he knew you would.'), say(DANIEL, 'Good night, Sam.')] },
      { lines: [narrate('He steps out into the rain and waits at the curb.'), narrate('The traffic light blinks yellow for nobody.')] },
      { sound: 'brakes', caption: '[Brakes]', flicker: true, lines: [narrate('3:58. Headlights. Brakes on wet glass.'), narrate('Then nothing. Not even the rain.')] },
      {
        lines: [
          narrate('You run out with bandages, a flashlight and a bottle of water.'),
          narrate('The receipt in your pocket was never a prophecy. It was a warning.'),
          rested(run) ? narrate('Ray is out of the cab before it stops, shouting into his phone.') : narrate("The van's horn does not stop."),
        ],
      },
    ],
    lastLine: 'Behind you, the printer prints one more receipt. Dated yesterday: YOU HAD THE RECEIPT.',
    epilogue: (run) => [
      'The crossing got a real traffic light that winter.',
      'You kept the receipt. You read it every fourteenth.',
      rested(run) ? 'Ray stayed with you until the ambulance came.' : 'Ray never drove at night again.',
      'Mr. Doyle hired a new night clerk. Then another.',
    ],
  },

  loop: {
    id: 'loop',
    title: 'LOOP',
    tagline: 'Again.',
    beats: () => [
      {
        room: 'backroom',
        lines: [narrate('You leave him at the door and go to the back.'), narrate('On the desk lies a blank receipt roll, as if someone left it for you.')],
      },
      { lines: [narrate('In the memo field you write: DO NOT LET HIM LEAVE.'), narrate('You sign it 0412. The handwriting matches every note tonight.')] },
      {
        room: 'store',
        clock: 0,
        flicker: true,
        lines: [narrate('You come back out front. The lights stutter.'), narrate('The wall clock says 11:00 PM. The counter is sticky again.')],
      },
      { sound: 'chime', caption: '[Door chime]', lines: [say(DANIEL, 'Just these.')] },
    ],
    lastLine: 'The receipt printer starts to print.',
    epilogue: () => [
      'The night starts again. So do you.',
      'In the storage room, one more roll is dated the fourteenth.',
      'Next time, you will read the receipts a little sooner.',
    ],
  },
};

/** The choices of the night, for the ending screen. */
const CHOICE_TEXT: { key: string; label: string; text: Record<string, string> }[] = [
  { key: 'daniel-2', label: 'Daniel, 3:07 AM', text: { serve: 'You served him.', refuse: 'You refused to serve him.' } },
  { key: 'hale-2', label: 'Mrs. Hale, 3:20 AM', text: { accident: 'You asked about the accident.', key: 'You asked for the storage key.' } },
  {
    key: 'ray-2',
    label: 'Ray, 3:30 AM',
    text: { rest: 'You gave him a seat and a coffee.', drinks: 'You sold him two more energy drinks.', home: 'You told him to go home.' },
  },
  {
    key: 'doyle-call',
    label: 'Mr. Doyle, 3:35 AM',
    text: { receipts: 'You told him about the receipts.', storage: 'You asked about the storage room.', fine: 'You said everything was fine.' },
  },
  { key: 'final', label: '3:50 AM', text: { show: 'You showed him the receipt.', go: 'You let him go.', loop: 'You went to the back to write the note.' } },
];

export function choiceSummary(run: RunState): { label: string; text: string }[] {
  const rows: { label: string; text: string }[] = [];
  for (const row of CHOICE_TEXT) {
    const text = row.text[run.choices[row.key] ?? ''];
    if (!text) continue;
    const asked = row.key === 'daniel-2' && run.flags['asked:daniel-2'] === true ? ' You asked who he was first.' : '';
    rows.push({ label: row.label, text: text + asked });
  }
  return rows;
}
