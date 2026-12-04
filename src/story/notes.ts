import type { TextKey } from '../i18n/text';
import type { ClueId } from './clues';
import type { Paper } from './interactions';

/** Things left behind or found: a delivery slip, a note in a locker, a roll in the storage room. */

export interface StoryNote {
  id: string;
  name: TextKey;
  paper: Paper;
  clue?: ClueId;
}

export const NOTES: Record<string, StoryNote> = {
  'ray-slip': {
    id: 'ray-slip',
    name: 'note.slip',
    paper: {
      kind: 'log',
      heading: 'note.slipHead',
      rows: [{ text: 'note.slip1' }, { text: 'note.slip2' }, { text: 'note.slip3' }, { text: 'note.slip4', mark: true }],
      footer: 'note.slipFoot',
    },
    clue: 'C3',
  },
  'locker-note': {
    id: 'locker-note',
    name: 'note.locker',
    paper: {
      kind: 'note',
      rows: [{ text: 'note.locker1' }, { text: 'note.locker2' }, { text: 'note.locker3' }],
      footer: 'note.lockerFoot',
    },
    clue: 'C7',
  },
  'storage-roll': {
    id: 'storage-roll',
    name: 'note.rolls',
    paper: {
      kind: 'receipt',
      heading: 'note.rollsHead',
      rows: [
        { text: 'note.rolls1', mark: true },
        { text: 'note.rolls2', mark: true },
        { text: 'note.rolls3', mark: true },
        { text: 'note.rolls4', mark: true },
      ],
      footer: 'note.rollsFoot',
    },
    clue: 'O4',
  },
  // Chapter 2.
  'c2-locker-note': {
    id: 'c2-locker-note',
    name: 'note.locker',
    paper: {
      kind: 'note',
      rows: [{ text: 'note2.locker1' }, { text: 'note2.locker2' }, { text: 'note2.locker3' }],
      footer: 'note.lockerFoot',
    },
    clue: 'N4',
  },
  'c2-storage-roll': {
    id: 'c2-storage-roll',
    name: 'note.rolls',
    paper: {
      kind: 'receipt',
      heading: 'note2.rollsHead',
      rows: [
        { text: 'note2.rolls1', mark: true },
        { text: 'note2.rolls2' },
        { text: 'note2.rolls3' },
      ],
      footer: 'note2.rollsFoot',
    },
    clue: 'X2',
  },
};
