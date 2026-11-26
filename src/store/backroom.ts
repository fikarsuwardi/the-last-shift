import type { Hotspot } from './hotspots';
import type { Rect } from './layout';

/** The back room: a small second stage behind the STAFF ONLY door. World units. */
export const BACKROOM_STAGE = { width: 1300, height: 900 } as const;

export const BR = {
  exitDoor: { x: 50, y: 290, w: 130, h: 350 },
  locker: { x: 236, y: 220, w: 160, h: 420 },
  shiftLog: { x: 446, y: 250, w: 96, h: 128 },
  keyHooks: { x: 444, y: 410, w: 112, h: 74 },
  clock: { x: 650, y: 130, w: 100, h: 100 },
  schedule: { x: 800, y: 220, w: 180, h: 150 },
  desk: { x: 620, y: 430, w: 360, h: 210 },
  mop: { x: 1040, y: 360, w: 96, h: 280 },
} satisfies Record<string, Rect>;

export const BR_CLOCK = { x: 700, y: 180, r: 44 } as const;

export const BACKROOM_HOTSPOTS: readonly Hotspot[] = [
  {
    id: 'br-exit',
    name: 'Door to the store',
    location: 'backroom',
    rect: BR.exitDoor,
    text: 'Back to the counter.',
  },
  {
    id: 'br-locker',
    name: 'Your locker',
    location: 'backroom',
    rect: BR.locker,
    text: 'Your jacket, your umbrella, a spare uniform. A strip of old tape on the inside of the door, where something used to be stuck.',
  },
  {
    id: 'br-log',
    name: 'Shift log',
    location: 'backroom',
    rect: BR.shiftLog,
    text: 'The clipboard Mr. Doyle checks every morning.',
  },
  {
    id: 'br-keys',
    name: 'Key hooks',
    location: 'backroom',
    rect: BR.keyHooks,
    text: 'Hooks for the store keys. Yours are on your ring. The hook labeled STORAGE is empty.',
  },
  {
    id: 'br-clock',
    name: 'Back room clock',
    location: 'backroom',
    rect: BR.clock,
    text: 'It says 3:58. The second hand is not moving.',
  },
  {
    id: 'br-schedule',
    name: 'Staff schedule',
    location: 'backroom',
    rect: BR.schedule,
    text: 'This week\'s shifts, in Mr. Doyle\'s square handwriting.',
  },
  {
    id: 'br-desk',
    name: 'Desk',
    location: 'backroom',
    rect: BR.desk,
    text: 'An old computer for stock orders, a mug of cold tea, a first aid box with one bandage left.',
  },
  {
    id: 'br-mop',
    name: 'Mop and bucket',
    location: 'backroom',
    rect: BR.mop,
    text: 'Still damp. You mopped at 10:45, like every night.',
  },
];
