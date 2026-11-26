import { LAYOUT, type Rect } from './layout';

/** Places the view can move to. Each has the x the camera centers on. */
export type LocationId = 'entrance' | 'aisle' | 'fridge' | 'counter' | 'cctv' | 'backroom';

export interface Place {
  label: string;
  focusX: number;
}

export const LOCATIONS: Record<LocationId, Place> = {
  entrance: { label: 'Entrance', focusX: 250 },
  aisle: { label: 'Shelves', focusX: 760 },
  fridge: { label: 'Fridge', focusX: 1150 },
  // Wide enough on a portrait phone to show a customer at the end of the counter, the register,
  // the printer and the phone together.
  counter: { label: 'Counter', focusX: 1400 },
  cctv: { label: 'CCTV', focusX: 1700 },
  backroom: { label: 'Back Room', focusX: 1950 },
};

export const LOCATION_IDS = Object.keys(LOCATIONS) as LocationId[];

export function isLocationId(value: unknown): value is LocationId {
  return typeof value === 'string' && (LOCATION_IDS as string[]).includes(value);
}

/** An object the player can inspect. */
export interface Hotspot {
  id: string;
  name: string;
  location: LocationId;
  rect: Rect;
  /** What the player sees when inspecting it (Milestone 1 placeholder copy, short on purpose). */
  text: string;
}

export const HOTSPOTS: readonly Hotspot[] = [
  {
    id: 'front-door',
    name: 'Front door',
    location: 'entrance',
    rect: LAYOUT.door,
    text: 'A brass chime hangs above the glass. Rain runs down it in thin, slow lines.',
  },
  {
    id: 'windows',
    name: 'Windows',
    location: 'entrance',
    rect: LAYOUT.window,
    text: 'The street is empty. Across the crossing, a traffic light blinks yellow for nobody.',
  },
  {
    id: 'shelf-snacks',
    name: 'Snack shelf',
    location: 'aisle',
    rect: LAYOUT.shelfA,
    text: 'Chips, instant noodles, chocolate. Every label faces forward. You did that at 10:40.',
  },
  {
    id: 'shelf-supplies',
    name: 'Supplies shelf',
    location: 'aisle',
    rect: LAYOUT.shelfB,
    text: 'Batteries, umbrellas, a small first aid corner. Three flashlights on the hook.',
  },
  {
    id: 'fridge',
    name: 'Refrigerator',
    location: 'fridge',
    rect: LAYOUT.fridge,
    text: 'Cold drinks hum behind the glass. The middle door never quite closes.',
  },
  {
    id: 'counter',
    name: 'Counter',
    location: 'counter',
    rect: { x: LAYOUT.counter.x, y: LAYOUT.counter.y + 30, w: LAYOUT.counter.w, h: LAYOUT.counter.h - 30 },
    text: 'Wiped twice already. A pale ring where someone set down a hot coffee.',
  },
  {
    id: 'register',
    name: 'Register',
    location: 'counter',
    rect: LAYOUT.register,
    text: 'Logged in: SAM 0412. The drawer sticks if you push it too fast.',
  },
  {
    id: 'printer',
    name: 'Receipt printer',
    location: 'counter',
    rect: LAYOUT.printer,
    text: 'An old thermal printer, roll half full. It ticks now and then, even when nobody buys anything.',
  },
  {
    id: 'phone',
    name: 'Phone',
    location: 'counter',
    rect: LAYOUT.phone,
    text: 'Your phone, charging behind the counter. No new messages.',
  },
  {
    id: 'clock',
    name: 'Wall clock',
    location: 'counter',
    rect: LAYOUT.clock,
    text: 'It ticks loudly when the store is empty. Your shift ends at 4:00 AM.',
  },
  {
    id: 'cctv',
    name: 'CCTV monitor',
    location: 'cctv',
    rect: LAYOUT.cctv,
    text: 'Four small feeds: entrance, aisle, counter, storage. The storage feed is mostly static.',
  },
  {
    id: 'backroom-door',
    name: 'Back room',
    location: 'backroom',
    rect: LAYOUT.backroomDoor,
    text: 'STAFF ONLY. Mr. Doyle\'s rule: nobody goes in there but you.',
  },
  {
    id: 'restroom-door',
    name: 'Staff restroom',
    location: 'backroom',
    rect: LAYOUT.restroomDoor,
    text: 'The light inside buzzes. The lock has been broken for as long as you have worked here.',
  },
  {
    id: 'storage-door',
    name: 'Storage',
    location: 'backroom',
    rect: LAYOUT.storageDoor,
    text: 'Locked. The key is not on your ring. Mr. Doyle keeps it, or says he does.',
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
