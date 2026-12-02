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
  /** Behind the stock boxes: the door to the alley nobody uses (the secret ending). */
  backDoor: { x: 1160, y: 290, w: 124, h: 350 },
} satisfies Record<string, Rect>;

export const BR_CLOCK = { x: 700, y: 180, r: 44 } as const;

export const BACKROOM_HOTSPOTS: readonly Hotspot[] = [
  {
    id: 'br-exit',
    name: 'spot.brExit',
    location: 'backroom',
    rect: BR.exitDoor,
    text: 'spot.brExit.text',
  },
  {
    id: 'br-locker',
    name: 'spot.brLocker',
    location: 'backroom',
    rect: BR.locker,
    text: 'spot.brLocker.text',
  },
  {
    id: 'br-log',
    name: 'spot.brLog',
    location: 'backroom',
    rect: BR.shiftLog,
    text: 'spot.brLog.text',
  },
  {
    id: 'br-keys',
    name: 'spot.brKeys',
    location: 'backroom',
    rect: BR.keyHooks,
    text: 'spot.brKeys.text',
  },
  {
    id: 'br-clock',
    name: 'spot.brClock',
    location: 'backroom',
    rect: BR.clock,
    text: 'spot.brClock.text',
  },
  {
    id: 'br-schedule',
    name: 'spot.brSchedule',
    location: 'backroom',
    rect: BR.schedule,
    text: 'spot.brSchedule.text',
  },
  {
    id: 'br-desk',
    name: 'spot.brDesk',
    location: 'backroom',
    rect: BR.desk,
    text: 'spot.brDesk.text',
  },
  {
    id: 'br-mop',
    name: 'spot.brMop',
    location: 'backroom',
    rect: BR.mop,
    text: 'spot.brMop.text',
  },
  {
    id: 'br-back',
    name: 'spot.brBack',
    location: 'backroom',
    rect: BR.backDoor,
    text: 'spot.brBack.text',
  },
];
