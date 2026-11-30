import type { TextKey } from '../i18n/text';
import { LAYOUT, type Rect } from './layout';

/** Places the view can move to. Each has the x the camera centers on. */
export type LocationId = 'entrance' | 'aisle' | 'fridge' | 'counter' | 'cctv' | 'backroom';

export interface Place {
  label: TextKey;
  focusX: number;
}

export const LOCATIONS: Record<LocationId, Place> = {
  entrance: { label: 'loc.entrance', focusX: 250 },
  aisle: { label: 'loc.aisle', focusX: 760 },
  fridge: { label: 'loc.fridge', focusX: 1150 },
  // Wide enough on a portrait phone to show a customer at the end of the counter, the register,
  // the printer and the phone together.
  counter: { label: 'loc.counter', focusX: 1400 },
  cctv: { label: 'loc.cctv', focusX: 1700 },
  backroom: { label: 'loc.backroom', focusX: 1950 },
};

export const LOCATION_IDS = Object.keys(LOCATIONS) as LocationId[];

export function isLocationId(value: unknown): value is LocationId {
  return typeof value === 'string' && (LOCATION_IDS as string[]).includes(value);
}

/** An object the player can inspect. */
export interface Hotspot {
  id: string;
  /** Name on hover and on the close-up (a key in src/i18n). */
  name: TextKey;
  location: LocationId;
  rect: Rect;
  /** What the player sees when inspecting it. Objects that come and go have none. */
  text?: TextKey;
}

export const HOTSPOTS: readonly Hotspot[] = [
  {
    id: 'front-door',
    name: 'spot.frontDoor',
    location: 'entrance',
    rect: LAYOUT.door,
    text: 'spot.frontDoor.text',
  },
  {
    id: 'windows',
    name: 'spot.windows',
    location: 'entrance',
    rect: LAYOUT.window,
    text: 'spot.windows.text',
  },
  {
    id: 'shelf-snacks',
    name: 'spot.snacks',
    location: 'aisle',
    rect: LAYOUT.shelfA,
    text: 'spot.snacks.text',
  },
  {
    id: 'shelf-supplies',
    name: 'spot.supplies',
    location: 'aisle',
    rect: LAYOUT.shelfB,
    text: 'spot.supplies.text',
  },
  {
    id: 'fridge',
    name: 'spot.fridge',
    location: 'fridge',
    rect: LAYOUT.fridge,
    text: 'spot.fridge.text',
  },
  {
    id: 'counter',
    name: 'spot.counter',
    location: 'counter',
    rect: { x: LAYOUT.counter.x, y: LAYOUT.counter.y + 30, w: LAYOUT.counter.w, h: LAYOUT.counter.h - 30 },
    text: 'spot.counter.text',
  },
  {
    id: 'register',
    name: 'spot.register',
    location: 'counter',
    rect: LAYOUT.register,
    text: 'spot.register.text',
  },
  {
    id: 'printer',
    name: 'spot.printer',
    location: 'counter',
    rect: LAYOUT.printer,
    text: 'spot.printer.text',
  },
  {
    id: 'phone',
    name: 'spot.phone',
    location: 'counter',
    rect: LAYOUT.phone,
    text: 'spot.phone.text',
  },
  {
    id: 'clock',
    name: 'spot.clock',
    location: 'counter',
    rect: LAYOUT.clock,
    text: 'spot.clock.text',
  },
  {
    id: 'cctv',
    name: 'spot.cctv',
    location: 'cctv',
    rect: LAYOUT.cctv,
    text: 'spot.cctv.text',
  },
  {
    id: 'backroom-door',
    name: 'spot.backroomDoor',
    location: 'backroom',
    rect: LAYOUT.backroomDoor,
    text: 'spot.backroomDoor.text',
  },
  {
    id: 'restroom-door',
    name: 'spot.restroom',
    location: 'backroom',
    rect: LAYOUT.restroomDoor,
    text: 'spot.restroom.text',
  },
  {
    id: 'storage-door',
    name: 'spot.storage',
    location: 'backroom',
    rect: LAYOUT.storageDoor,
    text: 'spot.storage.text',
  },
];

export function hotspotById(id: string): Hotspot | undefined {
  return HOTSPOTS.find((h) => h.id === id);
}

/** The place whose focus point is closest to a camera center (where the player is looking). */
export function nearestLocation(centerX: number): LocationId {
  let best: LocationId = 'counter';
  let bestDistance = Infinity;
  for (const id of LOCATION_IDS) {
    const d = Math.abs(LOCATIONS[id].focusX - centerX);
    if (d < bestDistance) {
      best = id;
      bestDistance = d;
    }
  }
  return best;
}
