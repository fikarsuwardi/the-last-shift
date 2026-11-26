import type { StoryLine } from './types';
import type { Visit } from './visits';

/**
 * Every customer visit of the night (STORY_OUTLINE section 3). Lines stay short: one breath each.
 * Clock minutes are after 11:00 PM (75 = 12:15 AM, 247 = 3:07 AM).
 */

const DANIEL = 'MAN IN THE BLUE JACKET';
const HALE = 'MRS. HALE';
const NOOR = 'STUDENT';
const RAY = 'RAY';

const say = (speaker: string, text: string): StoryLine => ({ speaker, text });
const narrate = (text: string): StoryLine => ({ text });

/** Where customers who stay in the store stand (world x): by the window, by the fridge, at the
 * front door, and a few steps back inside. */
export const SEATS = { window: 200, fridge: 990, door: 376, inside: 660 } as const;

export const VISITS: Record<string, Visit> = {
  'daniel-1': {
    id: 'daniel-1',
    customer: 'daniel',
    name: 'Man in the blue jacket',
    speaker: DANIEL,
    arriveAt: 2,
    leaveAt: 4,
    items: ['gum', 'coffee'],
    greet: [say(DANIEL, 'Just these.')],
    talk: {
      lines: [say(DANIEL, 'Keep the receipt.')],
      choices: [
        { id: 'why', label: 'Why?' },
        { id: 'night', label: 'Sure. Have a good night.' },
      ],
      key: 'daniel-1',
      after: [say(DANIEL, "You'll need it at 3:07.")],
    },
    waiting: [say(DANIEL, 'Take your time. I have time.')],
    receipt: 'daniel-1',
    payClue: 'C2',
    paidWith: 'Paid $2.95 in cash. The screen says: SAM 0412',
    mustRead: { kind: 'receipt', id: 'daniel-1', objective: 'Read the receipt.' },
  },

  'hale-1': {
    id: 'hale-1',
    customer: 'hale',
    name: 'Mrs. Hale',
    speaker: HALE,
    arriveAt: 75,
    leaveAt: 78,
    items: ['catfood', 'oranges', 'newspaper'],
    greet: [say(HALE, 'Evening, dear. The usual.')],
    talk: {
      lines: [say(HALE, 'You moved the oranges.')],
      choices: [
        { id: 'no', label: "I didn't touch them." },
        { id: 'sorry', label: "Sorry. I'll put them back." },
      ],
      key: 'hale-1',
      after: [say(HALE, 'Hm. Everything is one step to the left tonight.')],
    },
    waiting: [say(HALE, 'No rush, dear. Only the cat waits up for me.')],
    receipt: 'hale-1',
  },

  noor: {
    id: 'noor',
    customer: 'noor',
    name: 'Student',
    speaker: NOOR,
    arriveAt: 160,
    leaveAt: 164,
    items: ['energy', 'noodles'],
    greet: [say(NOOR, "Hi. Do you have the extra spicy noodles? I can't find them.")],
    fetch: { item: 'noodles', from: 'shelf-snacks', label: 'Take the extra spicy noodles', objective: 'Find the extra spicy noodles on the snack shelf.' },
    talk: {
      lines: [say(NOOR, 'Your clock is seven minutes fast, by the way.')],
      choices: [
        { id: 'fix', label: "Thanks. I'll fix it." },
        { id: 'always', label: "It's always been like that." },
      ],
      key: 'noor',
      after: [say(NOOR, 'Huh. My phone says 1:40. Good luck with the night.')],
    },
    waiting: [say(NOOR, 'Exam at nine. Noodles are brain food, right?')],
    receipt: 'noor',
    paidWith: 'She pays by card',
  },

  'ray-1': {
    id: 'ray-1',
    customer: 'ray',
    name: 'Delivery driver',
    speaker: RAY,
    arriveAt: 210,
    leaveAt: 213,
    items: ['energy', 'energy2'],
    greet: [say(RAY, 'Two of these. Nineteen hours on the road. One more drop at four.')],
    talk: {
      lines: [say(RAY, "Rain's not stopping. The roads are glass tonight.")],
      choices: [
        { id: 'safe', label: 'Drive safe.' },
        { id: 'rest', label: 'You should rest first.' },
      ],
      key: 'ray-1',
      after: { safe: [say(RAY, 'Always do.')], rest: [say(RAY, 'Rest is for people paid by the hour.')] },
    },
    waiting: [say(RAY, 'Cash. Whatever is faster.')],
    receipt: 'ray-1',
    leaves: 'ray-slip',
    mustRead: { kind: 'note', id: 'ray-slip', objective: 'He dropped something on the counter.' },
  },

  'daniel-2': {
    id: 'daniel-2',
    customer: 'daniel',
    name: 'Man in the blue jacket',
    speaker: DANIEL,
    arriveAt: 247,
    leaveAt: 250,
    items: ['bandages', 'flashlight', 'water'],
    greet: [
      say(DANIEL, "It's 3:07."),
      narrate('He is soaked. A thin cut runs across his hand. Bandages, a flashlight and a bottle of water go on the counter.'),
      say(DANIEL, 'This should cover it.'),
    ],
    shows: 'daniel-2',
    message: 'unknown-1',
    decide: {
      lines: [narrate('He waits. Rain drips from his sleeve onto the counter you cleaned.')],
      choices: [
        { id: 'serve', label: 'Serve him.' },
        { id: 'refuse', label: '"Sorry. I can\'t serve you."' },
      ],
      key: 'daniel-2',
      ask: {
        id: 'ask',
        label: 'Who are you?',
        lines: [say('SAM', 'Who are you?'), say(DANIEL, 'You know me, Sam. You always ask.')],
        clue: 'O6',
      },
      skipBuying: ['refuse'],
    },
    talk: (run) =>
      run.choices['daniel-2'] === 'refuse'
        ? {
            lines: [say(DANIEL, 'I understand. You were told not to.'), say(DANIEL, "I'll wait for the rain to ease.")],
            stay: { x: SEATS.window },
          }
        : {
            lines: [say(DANIEL, 'Thank you, Sam.'), say(DANIEL, "I'll wait for the rain to ease.")],
            stay: { x: SEATS.window },
          },
    waiting: [say(DANIEL, 'Take your time.')],
    paidWith: 'He pays with the receipt. The register takes it without a sound',
    objectives: { greet: 'He came back at 3:07.', decide: 'Decide: serve him or not.', seating: 'He is going to the window.' },
  },

  'hale-2': {
    id: 'hale-2',
    customer: 'hale',
    name: 'Mrs. Hale',
    speaker: HALE,
    arriveAt: 260,
    leaveAt: 264,
    items: [],
    greet: [narrate('Mrs. Hale. She never comes twice in one night.'), say(HALE, 'The receipt said I would be here.')],
    shows: 'hale-2',
    talk: {
      lines: [say(HALE, 'Twenty years ago tonight, a boy was hit by a car on this corner.'), say(HALE, 'This place was a pharmacy then. He ran out for medicine.')],
      clue: 'C8',
      choices: [
        { id: 'accident', label: 'What happened that night?' },
        { id: 'key', label: 'Do you still have a key to this place?' },
      ],
      key: 'hale-2',
      after: {
        accident: [say(HALE, 'A delivery van. The driver had been awake for a whole day. Nobody saw it in the rain.')],
        key: [
          say(HALE, 'Old Mr. Doyle gave me one, back when I helped with the stock. Here. I never had a use for it.'),
          narrate('She puts an old brass key on the counter. The tag says STORAGE.'),
        ],
      },
      flags: { key: { 'storage-key': true } },
    },
    waiting: [say(HALE, 'Take your time, dear. I have all night.')],
    objectives: { greet: 'Mrs. Hale came back.', talk: 'Listen to Mrs. Hale.' },
  },

  'ray-2': {
    id: 'ray-2',
    customer: 'ray',
    name: 'Ray',
    speaker: RAY,
    arriveAt: 270,
    leaveAt: 273,
    items: [],
    greet: [narrate('Ray again. His hands are shaking.'), say(RAY, 'I closed my eyes for a second out there. Just a second.')],
    talk: {
      lines: [say(RAY, 'One more drop at four. Then I sleep.')],
      choices: [
        { id: 'rest', label: "Sit down. Coffee's on me." },
        { id: 'drinks', label: 'Here. Two more energy drinks.' },
        { id: 'home', label: 'Go home, Ray. Please.' },
      ],
      key: 'ray-2',
      after: {
        rest: [say(RAY, 'Ten minutes. Then I go.'), narrate('He sits down by the fridge with a coffee, keys still in his hand.')],
        drinks: [say(RAY, 'Thanks. That gets me to four.')],
        home: [say(RAY, 'After the last drop. Promise.')],
      },
      stay: { x: SEATS.fridge, choices: ['rest'] },
    },
    waiting: [say(RAY, 'Just need a minute.')],
    objectives: { greet: 'Ray came back.', talk: 'Ray is in no state to drive.' },
  },
};

/** What a customer who stayed says when tapped. */
export const SEATED_LINES: Record<string, StoryLine[]> = {
  daniel: [say(DANIEL, "I'll wait for the rain to ease."), narrate('He watches the crossing. He does not look at his phone.')],
  ray: [say(RAY, 'Ten more minutes.'), narrate('His keys never leave his hand.')],
};
