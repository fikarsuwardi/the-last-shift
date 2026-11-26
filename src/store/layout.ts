/**
 * Where everything sits on the 2100 x 900 store stage, in world units. The placeholder art
 * (src/art/storeArt.ts) and the clickable hotspots (hotspots.ts) both read from here, so they
 * always line up. Real art must keep these positions or update them here.
 */

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export const WALL_TOP = 64;
export const FLOOR_Y = 640;

export const LAYOUT = {
  // Entrance: the glass front with the street behind it.
  window: { x: 30, y: 110, w: 250, h: 460 },
  door: { x: 296, y: 170, w: 160, h: 470 },
  doorMat: { x: 280, y: 648, w: 190, h: 46 },
  // Customer area and shelves.
  shelfA: { x: 540, y: 270, w: 200, h: 400 },
  shelfB: { x: 780, y: 270, w: 200, h: 400 },
  // Refrigerator section, three glass doors.
  fridge: { x: 1030, y: 150, w: 240, h: 505 },
  // Front counter (the counter body stands in front of the wall).
  counter: { x: 1300, y: 560, w: 430, h: 250 },
  register: { x: 1340, y: 466, w: 124, h: 96 },
  printer: { x: 1482, y: 510, w: 74, h: 52 },
  phone: { x: 1604, y: 482, w: 52, h: 80 },
  brandSign: { x: 1330, y: 96, w: 300, h: 56 },
  clock: { x: 1395, y: 190, w: 90, h: 90 },
  backShelf: { x: 1330, y: 310, w: 300, h: 130 },
  // CCTV corner: the monitor on a bracket above the end of the counter.
  cctv: { x: 1640, y: 120, w: 150, h: 104 },
  // Back hallway: three doors.
  backroomDoor: { x: 1800, y: 300, w: 104, h: 340 },
  restroomDoor: { x: 1920, y: 330, w: 80, h: 310 },
  storageDoor: { x: 2016, y: 300, w: 78, h: 340 },
} satisfies Record<string, Rect>;

/** Details the scene animates on top of the painted art. */
export const DETAIL = {
  /** Glass areas where rain runs (inside the frames). */
  windowGlass: { x: 42, y: 122, w: 226, h: 436 },
  doorGlass: { x: 312, y: 186, w: 128, h: 438 },
  /** The traffic light across the street, seen through the window. Amber lamp center. */
  trafficAmber: { x: 107, y: 292 },
  /** Wall clock center and hand length. */
  clockCenter: { x: 1440, y: 235, r: 40 },
  /** The four CCTV feeds, 2 x 2, inside the monitor bezel. Feed 4 is the storage camera. */
  cctvFeeds: [
    { x: 1649, y: 129, w: 64, h: 41 },
    { x: 1717, y: 129, w: 64, h: 41 },
    { x: 1649, y: 174, w: 64, h: 41 },
    { x: 1717, y: 174, w: 64, h: 41 },
  ],
  /** Ceiling tube lights: centers on the x axis, all at the same height. */
  tubes: [210, 700, 1150, 1520, 1930],
  tubeY: 40,
} as const;
