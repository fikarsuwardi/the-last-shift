import type { ClueId } from './clues';
import type { Paper } from './interactions';

/** Things left behind or found: a delivery slip, a note in a locker, a roll in the storage room. */

export interface StoryNote {
  id: string;
  name: string;
  paper: Paper;
  clue?: ClueId;
}

export const NOTES: Record<string, StoryNote> = {
  'ray-slip': {
    id: 'ray-slip',
    name: 'Delivery slip',
    paper: {
      kind: 'log',
      heading: 'RAPID PARCEL · ROUTE 7 · 14TH',
      rows: [
        { text: 'Driver: R. OKAFOR' },
        { text: '01:10  Night Mart, 3rd Ave    DONE' },
        { text: '02:05  Lin Bakery, Harlow St  DONE' },
        { text: '03:58  Evergreen 24           CANCELLED', mark: true },
      ],
      footer: 'Somebody wrote CANCELLED across the last stop. Not Ray: the ink is older.',
    },
    clue: 'C3',
  },
  'locker-note': {
    id: 'locker-note',
    name: 'Note in your locker',
    paper: {
      kind: 'note',
      heading: '',
      rows: [{ text: "It's 3:15." }, { text: 'Check camera 4 again.' }, { text: "Don't call Doyle yet." }],
      footer: 'Taped inside the door. It is your handwriting.',
    },
    clue: 'C7',
  },
  'storage-roll': {
    id: 'storage-roll',
    name: 'Receipt rolls',
    paper: {
      kind: 'receipt',
      heading: 'BOX 1 OF 20 · OLD RECEIPT ROLLS',
      rows: [
        { text: '14TH  03:58  NOTE: DO NOT LET HIM LEAVE  0412', mark: true },
        { text: '14TH  03:58  NOTE: SHOW HIM THE RECEIPT  0412', mark: true },
        { text: '14TH  03:58  NOTE: IT WAS THE VAN  0412', mark: true },
        { text: "14TH  03:58  NOTE: YOU CAN'T ASK HIM. SHOW HIM.  0412", mark: true },
      ],
      footer: 'Every roll in every box: the fourteenth. Years of them.',
    },
    clue: 'O4',
  },
};
