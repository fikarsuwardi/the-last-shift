/**
 * Every clue in the game (STORY_OUTLINE section 5). Titles and texts state facts only, never
 * conclusions: players draw those themselves. Core clues (C1 to C9) are all on the main path;
 * optional ones (O1 to O6) reward looking around and feed stream chat theories.
 */

export type ClueId = 'C1' | 'C2' | 'C3' | 'C4' | 'C5' | 'C6' | 'C7' | 'C8' | 'C9' | 'O1' | 'O2' | 'O3' | 'O4' | 'O5' | 'O6';

export interface Clue {
  id: ClueId;
  title: string;
  text: string;
  core: boolean;
}

export const CLUES: readonly Clue[] = [
  {
    id: 'C1',
    title: 'The 3:07 receipt',
    text: 'Printed after the man in the blue jacket paid for gum and a coffee. Dated tomorrow, 03:07 AM. Bandages, flashlight, bottled water. Note: DO NOT LET HIM LEAVE. Staff: 0412.',
    core: true,
  },
  {
    id: 'C2',
    title: 'Staff ID 0412',
    text: 'Your staff ID. It is on your name tag, on the register when you log in, and next to your name on the shift log.',
    core: true,
  },
  {
    id: 'C3',
    title: "Ray's delivery slip",
    text: 'His last stop tonight: Evergreen 24, 03:58. Someone has written CANCELLED across it.',
    core: true,
  },
  {
    id: 'C4',
    title: 'The second receipt',
    text: 'At 3:07 he paid with a receipt dated tomorrow. Same items, same note, same staff ID as the one in your pocket.',
    core: true,
  },
  {
    id: 'C5',
    title: 'Do not serve the man in the blue jacket',
    text: 'A text from an unknown number, at 3:07 AM. Nothing else.',
    core: true,
  },
  {
    id: 'C6',
    title: 'Camera 4',
    text: 'Someone in a store vest, inside the locked storage room, writing on a receipt roll. Nobody came in.',
    core: true,
  },
  {
    id: 'C7',
    title: 'The note in the locker',
    text: "Taped inside your locker: \"It's 3:15. Check camera 4 again. Don't call Doyle yet.\" It is your handwriting.",
    core: true,
  },
  {
    id: 'C8',
    title: 'Twenty years ago tonight',
    text: 'Mrs. Hale: a boy was hit by a car on this corner, twenty years ago tonight. The store was a pharmacy then.',
    core: true,
  },
  {
    id: 'C9',
    title: 'Is it the fourteenth?',
    text: 'Mr. Doyle asked for tonight\'s date, then told you not to open the storage room. Whatever is printing, don\'t read it.',
    core: true,
  },
  {
    id: 'O1',
    title: 'Receipt numbers going backwards',
    text: "Mrs. Hale's receipt number is lower than the one printed before it.",
    core: false,
  },
  {
    id: 'O2',
    title: 'The stopped clock',
    text: 'The back room clock has stopped at 3:58. The second hand does not move.',
    core: false,
  },
  {
    id: 'O3',
    title: 'The second signature',
    text: 'The shift log already has your signature at 3:58 AM.',
    core: false,
  },
  {
    id: 'O4',
    title: 'Years of the fourteenth',
    text: 'Storage is full of old receipt rolls, all dated the fourteenth. Every memo is signed 0412.',
    core: false,
  },
  {
    id: 'O5',
    title: 'The unknown number is yours',
    text: 'The number that texted you is your own.',
    core: false,
  },
  {
    id: 'O6',
    title: 'He knew your name',
    text: 'The man in the blue jacket called you Sam before he looked at your name tag.',
    core: false,
  },
];

/** Pairs of clues the clue board connects once both are found (never a puzzle). */
export const CLUE_LINKS: readonly (readonly [ClueId, ClueId])[] = [
  ['C1', 'C4'],
  ['C1', 'C2'],
  ['C2', 'C7'],
  ['C6', 'C7'],
  ['C3', 'O2'],
  ['C8', 'C9'],
  ['O2', 'O3'],
  ['O4', 'C2'],
  ['O5', 'C5'],
  ['O6', 'C1'],
];

export const CORE_IDS = CLUES.filter((c) => c.core).map((c) => c.id);

export function isClueId(value: unknown): value is ClueId {
  return typeof value === 'string' && CLUES.some((c) => c.id === value);
}

export function clueById(id: string): Clue | undefined {
  return CLUES.find((c) => c.id === id);
}

/** Core clues found, for the HUD ("3/9 clues"). */
export function coreFound(found: readonly string[]): number {
  return CORE_IDS.filter((id) => found.includes(id)).length;
}

/** Found clues connected to this one. */
export function linkedFound(id: ClueId, found: readonly string[]): ClueId[] {
  const out: ClueId[] = [];
  for (const [a, b] of CLUE_LINKS) {
    if (a === id && found.includes(b)) out.push(b);
    if (b === id && found.includes(a)) out.push(a);
  }
  return out;
}
