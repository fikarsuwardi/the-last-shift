# The Last Shift: Game Design

**Tagline:** The receipt was dated tomorrow.

A narrative mystery, point-and-click, choice-driven browser game. The story itself lives in
[STORY_OUTLINE.md](STORY_OUTLINE.md); this file covers how the game works.

## 1. Pillars

1. **Curiosity first.** The first mystery lands within 5 minutes. Something new every 2 to 4
   minutes.
2. **Unease, not horror.** Small wrong details, quiet, rain. No gore, no jump scares.
3. **Watchable.** Short, high-contrast text, clear reaction moments, nothing that only makes sense
   to the person holding the mouse.
4. **Never stuck.** No dead ends, no fail states that force a restart, no puzzles that gate the
   story. Missing an optional clue changes the conversation, never the ability to finish.
5. **Respect the player's time.** No real-time countdown, no long tutorials, no loading screens,
   no account.

## 2. Target

- International players and live streamers. English and Bahasa Indonesia (since 1.1.0): the
  language follows the browser on a first visit and can be switched any time in Settings or on the
  title screen.
- First playthrough 20 to 35 minutes. Replays for other endings are shorter.
- Desktop first, fully playable on phones in portrait and landscape.

## 3. Core loop

1. A customer enters (door chime).
2. The player serves them at the counter: talk, scan, print the receipt.
3. Between customers the player inspects freely: receipts, shelves, fridge, CCTV, back room,
   phone.
4. Important findings become clues on the clue board.
5. At key moments the player chooses (dialogue options and decisions).
6. Choices change later dialogue, optional scenes, available clues and the ending.
7. At 3:50 AM the final decision; at 4:00 AM the ending screen.

The clock moves only at story beats. When a beat is done, the counter offers "Wait for the next
customer"; the player decides when the night goes on.

## 4. Interaction model

- **Tap or click** an object to inspect it. Desktop shows a hover highlight and name label; on a
  phone the first tap inspects directly. A press flashes the object brighter. Objects the current
  objective points to have a soft pulsing ring (steady when calm), so nobody is ever stuck.
- **Drag or swipe** across the store to look around when it does not fit the screen (portrait
  phones). Arrow keys and A / D do the same on desktop.
- **Navigation bar:** Counter, CCTV, Back Room, Phone, Clue Board. Counter moves the view to the
  counter (from the back room it walks you back to the store); Back Room goes into the back room;
  CCTV, Phone and Clue Board open their views. Phone shows an unread count, Clue Board a dot for
  new clues.
- **Dialogue:** the character's name, one short line, then 2 or 3 responses.
- **Choices:** a clear question with short options, no timer, and the clue board can be opened
  before answering.

## 5. Locations and objects

One store, shown as a wide stage (2100 x 900 world units), left to right:

| Zone | Objects |
|---|---|
| Entrance | Front door (chime), windows, outside street view (rain, street light, crossing) |
| Customer area and shelves | Two shelf units, floor mat |
| Refrigerator section | Three glass doors, hum |
| Front counter | Counter, register, receipt printer, phone, wall clock |
| CCTV corner | Monitor above the counter with 2 to 4 feeds |
| Back hallway | Back room door (STAFF ONLY), staff restroom door, storage door (locked) |

The store stage is the hub. The **back room** is its own small scene (1300 x 900): door back to
the store, your locker, the shift log, key hooks (the STORAGE hook is empty), a clock stopped at
3:58, the staff schedule, a desk with the stock computer and a first aid box, a mop. The storage
room opens in Milestone 4. Close-ups (receipts, logs, notes, shelf contents) are panels.

What tapping an object does is decided in one place, `src/story/interactions.ts`: inspect (text,
a list, a paper close-up, maybe a clue, maybe an action), open a view (phone, CCTV) or go through a
door. The scenes only report taps.

## 6. Systems

### 6.1 Run state and save

One run is a plain object (`src/systems/runState.ts`): clock, current beat, objective, location,
collected clues, inspected objects, flags and choices. Every change is saved at once to
LocalStorage (`tls:run`). Settings (`tls:settings`) and completion status (`tls:progress`,
endings found) are separate keys, so starting a new run never touches them. Every stored value
carries a version number; unknown or broken data is ignored instead of crashing the game.

### 6.2 Clock

Stored as minutes after 11:00 PM (0 to 300). Shown as "11:00 PM" or "03:07 AM". Beats set it;
nothing ticks in real time.

### 6.3 Clues

Nine core clues and six optional ones (STORY_OUTLINE section 5). Each clue has an id, a short
title, a one or two sentence description, and links to related clues. Some clues unlock dialogue
options. The HUD shows core clues found, for example "3/9 clues".

### 6.3b Opening (Milestone 2)

The first beat runs from what the player has done, never from a script position: the phone
buzzes once (Read it / Later), reading Doyle's message makes the objective "Keep the counter
clean.", wiping the counter makes it "Look around. Your first customer will be in soon." Order
does not matter, nothing can be missed, and old saves land in the right place.

### 6.3c Customers (Milestones 3 and 4)

A visit is data (`src/story/visitData.ts`, run by `src/story/visits.ts`): who, when they come in
and leave (clock), what they put on the counter, their lines, a receipt they hand over, a message
that arrives, a choice before buying, an item to fetch, the choice offered while the receipt
prints, what they leave behind, and whether they stay. Its step is kept in the save, so Continue
resumes in the middle of serving:

arriving (walks in, door chime) → greet (their lines; a handed receipt opens; the phone may buzz)
→ decide (serve, refuse, or ask first) → fetch (find what they asked for on a shelf) → scan (tap
each item) → pay (tap the register; the printer starts) → talk (their lines and a choice) →
leaving (walks out) or seating (walks to the window or the fridge and stays) → read (the receipt
or note they left waits, ringed) → done. Steps a visit does not need are skipped.

Customers stand at the left end of the counter; the counter view on a portrait phone shows them,
the register, the printer and the phone together. Customers who stay can be tapped for a line.

Receipts are data too (`src/story/receipts.ts`): every field of the printed slip, which fields
are wrong (shown in red), one line of what really happened, and the clue reading it pins.

Sound cues have captions under the HUD ("[Door chime]", "[Beep] Mint gum $1.20", "[Receipt
printer]"), readable on mute and on stream.

### 6.4 The night and its beats (Milestone 4)

The night is a list of steps in `src/story/night.ts`: seven visits and five events (the printer
printing 03:07 by itself, the figure on camera 4, the note in the locker, Mr. Doyle's call, the
last receipt). Each event has its clock time, objective, the objects it rings, what it changes
when it starts and the condition that completes it. The beat, objective and rings are always
worked out from the run (`src/story/beats.ts`), so a save can never be out of step.

The next step starts when the player taps "Wait" at the clean counter, or by itself after a quiet
spell in the store with no panel open (75 seconds before the first customer, about a minute in
Act 1, a few seconds in Act 2 so the night escalates). There is never a visible countdown, and
time does not run in the back room. The UI director (`src/ui/serve.ts`) plays what each step
says once its moment comes and no panel is open.

Every core clue sits on the main path: C1 and C2 at the first visit (reading the receipt, the
register screen while paying), C3 from Ray's slip, C4 and C5 when Daniel returns, C6 on camera 4,
C7 in the locker, C8 from Mrs. Hale, C9 on the call. A missed call can be returned from the phone,
so nothing is lost for good. Optional clues: O1 (Mrs. Hale's receipt number), O2 (the stopped
clock), O3 (the second signature in the shift log), O4 (the storage room, with her key), O5 (look
up the unknown number), O6 (ask Daniel who he is). The unit tests play the whole night with all
72 combinations of choices.

### 6.5 Act 3 and the endings (Milestone 5)

After the last receipt the objective is "Decide." The counter's Decide (or 20 quiet seconds in the
store) moves the clock to 3:50: Ray, if he rested, goes out to his van, and Daniel walks to the
front door. The state lives in run flags (`src/story/finale.ts`): stand → door → playing → over.

At the door the final choice is a panel docked low, with no timer and a way to the clue board
first: Show him the receipt (PREVENTED), Let him go (FAILED), Go to the back and write the note
(LOOP). Every option is always there, so the story can never dead end. Since 1.5.0 a night with
all six extra clues adds a fourth: Tell him everything (TOGETHER, the secret ending).

Each ending (`src/story/endings.ts`) plays as a few short beats, each with optional caption, light
stutter (skipped when calm), room change and clock jump, then its last line. Variations come from
earlier choices: whether Ray rested (he is unhurt, or hurt in the van) and whether Daniel was
served (the bag he bought, or the shelf). LOOP is the one place the clock goes back, to 11:00 PM.

TOGETHER (1.5.0, the secret ending): Sam tells him everything at 3:52. He follows Sam across the
store to the staff door (a beat can move someone, `move`, and the view follows him), waits in the
back room while Sam clears the stock boxes off the old back door (painted half hidden behind them
since 1.5.0, a hotspot that says nobody has used it in years), and the two go out into the alley.
At 3:58 the van slides up to the empty storefront and stops; nobody is hurt but Ray, if he did
not rest. They come round the front, and the printer prints one last receipt with no note.

The ending screen (`src/ui/ending.ts`): the time, the ending title and one line, a 3 or 4 line
epilogue, clues x/9, extra clues x/6, endings found x/4 (unfound ones show as ???), the night's
five big choices, Replay (a new shift at once) and Title. Until the secret ending is found, one
line under the endings says plainly that a fourth needs all six extra clues, and a short list
says vaguely where the extra clues missed tonight are (`EXTRA_HINTS` in `src/story/clues.ts`, for
example "The clock in the back room."). Mrs. Hale's receipt (O1) is the one with a time window:
it is in the printer from her visit until the next receipt prints. Endings found are
kept for good in `tls:progress`; the title shows them, and a finished save shows its ending on
Continue.

### 6.6 Chapter 2: The Second Night (1.6.0)

Owner request 2026-12-05. Story and truth in STORY_OUTLINE section 7. Once any chapter 1 ending
has been found, the title shows a second button, Chapter 2: The Second Night (it leads, as the
primary button, until a chapter 2 ending is found), and the ending screen of chapter 1 offers Play
Chapter 2. A run has a `chapter` (1 or 2, saved; old saves are chapter 1), and a new chapter 2
run remembers the last ending reached (`tls:progress` keeps `last`) for one line of its intro.

The chapter reuses the night: the same step ids at the same times (`night.ts`), with overrides by
id where chapter 2 differs: `VISITS_2` in `src/story/visitData2.ts`, `EVENTS_2` and `afterOf` in
`night.ts`, the `c2-*` receipts and notes, chapter checks in `interactions.ts`, `calls.ts`,
`finale.ts` and `endings.ts`. Scenes did not change. `src/story/chapter.ts` sets a new run up
(the counter is already clean) and holds the intro, which plays before the manager's message.
Each chapter has its own clue board (`cluesOf(chapter)`: chapter 2 has N1 to N6 plus C3, C4 and
C6 as core, X1 to X4 as extras), and `syncStory` drops clues from the other chapter.

What the player does differently: Daniel's receipt now says NOT HIM. THE VAN.; Mrs. Hale's is
signed 0412 M. HALE (must be read); at 3:00 the printer prints a yellowed pharmacy receipt from
twenty years ago; the locker note says to keep the van off the road and ask Doyle about 0412;
Mrs. Hale names her son, Leo, and can be asked to stay till four (she gives the storage key and
sits by the aisle); Ray can be asked for his keys (he falls asleep by the fridge, and the van
stays parked); Mr. Doyle says 0412 was Margaret Hale's. Extras: the old list under the back room
schedule (X1), the oldest roll in the storage room (X2), why two oranges (X3), "Have we met
before?" (X4).

At the door the choices are Ask him to wait till four and Let him go. With Ray driving it ends
AGAIN (the van, then 11:00 PM; the clock goes back like LOOP); with Ray's keys it is an ORDINARY
NIGHT. With the keys, Mrs. Hale in the store and all four extras a third choice appears, Give Mrs.
Hale the yellow receipt (TWO ORANGES): she reads the note she never read, Daniel walks her across
under his umbrella, and 3:58 passes over an empty crossing. The ending screen counts the chapter
on its own (9 core clues, 4 extras, 3 endings) and, until TWO ORANGES is found, says what it
takes and lists the extras missed tonight. Replay replays the same chapter.

## 7. UI

Text-heavy UI is HTML on top of the Phaser canvas (`src/ui/`). That keeps text sharp at every
size, lets the browser handle wrapping and accessibility, and makes Streamer Mode a simple CSS
switch. Phaser draws the store, characters and effects.

- **Top HUD:** current time, current objective, clue counter, menu button.
- **Navigation bar:** Counter, CCTV, Back Room, Phone, Clue Board.
- **Panels:** inspect, phone, clue board, receipt, settings, menu. One at a time, Esc or the
  close button closes, the game behind them waits.
- **Receipt view:** a torn thermal slip: store, receipt number, customer, date, time, items,
  total, payment, note, staff. Wrong fields in red; one line of context above the paper. Opens
  from the printer and from the clue's card on the board.
- **CCTV view:** full screen. Four live feeds (entrance, aisle, counter, storage) with ticking
  timestamps; camera 3 shows you only while you are in the store; camera 4 is mostly static.
  Tap a feed to watch it large, pick a recording to rewind it, scrub or play it. Anything odd in a
  recording is outlined in dashed red while on screen; tapping it explains what you see. Clips
  are data (`src/cctv/clips.ts`): people as keyframes, details with a time window and a box.
- **Phone:** one thread per contact, read on opening; a reply waiting for you shows as buttons
  (no timer). Replies are stored as choices the story reads later.
- **Clue board:** nine slots for the core clues (empty ones show "?"), extra findings below, a
  detail area. Picking a clue outlines the found clues it connects to and draws a red line to
  them. "NEW" marks what was found since the last look. Reviewing never requires solving.
- **Dialogue box:** speaker name, one short line typed quickly (instant in Streamer Mode or with
  Reduce flashing), tap or Space to continue, 2 or 3 responses (keys 1 to 3). Narration without a
  speaker is shown in italics.
- **Close-ups:** paper (logs, schedules, receipts, notes) in the typewriter font with red for the
  detail that matters; lists for shelves; a "NEW CLUE" card with a toast when a clue is found.
- **Title screen:** THE LAST SHIFT, the tagline, Continue (with time and clue count of the save),
  New Game, Settings, and a small EN / ID switch in the corner.

Readability: body text at least 16 px on phones (18 px in Streamer Mode), high contrast on dark
panels, important clue text in danger red on paper white.

## 7b. Languages (1.1.0)

The game speaks English and Bahasa Indonesia. Every word the player reads is a key in a table per
language (`src/i18n/en.ts`, `src/i18n/id.ts`); story data holds only keys, so the story stays one
set of data and a third language is one more table.

- **Choosing:** a first visit follows the browser (`id` plays in Indonesian, anything else in
  English). Settings has a Language row; the title screen has an EN / ID switch in its corner. The
  choice is saved with the settings.
- **Switching mid-shift:** everything on screen changes at once without a reload: the HUD, the
  objective (worked out again from the run), the navigation, the signs painted in the store and the
  back room. An open panel (Settings) opens again in the new language. Saves do not change.
- **What is translated:** the UI, objectives, every line of dialogue and narration, choices,
  captions, phone messages, receipts, notes and slips, CCTV text, clue cards, the endings, the
  title screen, the store's signs.
- **What is not:** the game's name, the store's name (Evergreen 24), the cast's names, the CAM
  labels on the feeds, brand names on packaging (RAPID PARCEL). Mr. and Mrs. become Pak and Bu.
- **Voice in Indonesian:** narration says "kamu" to the player; Sam says "saya" to customers and
  to Mr. Doyle; Mrs. Hale calls Sam "Nak"; Noor and Ray speak casually ("nggak", "Kak"). Times use
  the 24 hour clock (03:07, 23:00), as Indonesian receipts and phones do; money keeps the dollar
  sign with a decimal comma ($2,95), since the store is in a city that pays in dollars.
- **The page itself:** `index.html` stays English, because search engines and link previews read
  it without running the game and English reaches the most players. Once the game runs, the tab
  title, the description and `<html lang>` follow the chosen language.

## 8. Streamer Mode

A setting, off by default:

- Larger text everywhere (about 20 percent).
- Fewer flashes: no light flicker, calmer CCTV static.
- Clearer sound cues: the background is quieter and the cues louder.
- Hides personal information: the game stores none today; the rule is that anything personal
  added later (for example a typed name) is hidden in Streamer Mode.

"Reduce flashing" is also its own setting and turns on by itself when the device asks for
reduced motion.

## 9. Art direction: Stylized Night Mystery

Stylized 2D, warm interior, cold rainy exterior. No realistic horror, no heavy 3D.

| Role | Hex |
|---|---|
| Interior light | `#FFE9A8` |
| Store green | `#1F7A5C` |
| Night exterior | `#101B2D` |
| Rain blue | `#3A5A78` |
| Counter wood | `#8A5A3B` |
| Danger red (sparingly) | `#E5484D` |
| Paper white | `#F7F4EC` |
| Text | `#1B1F27` |

- Simple characters with distinct silhouettes and simple faces (eyes, brows, mouth, ears; since
  1.4.0), hands and clothing details, lit from the ceiling like everything else.
- Light (1.4.0): the store is a fluorescent box in a dark wet street. Pools of tube light on a
  worn wall with the spaces between in shade, a glossy floor that reflects the tubes, the cold
  fridge and the night outside, soft shadows behind and under every object, and a camera
  vignette that darkens the edges of the view. The back room is cooler and dimmer: one tube,
  painted block walls, a speckled concrete floor.
- Title screen (1.4.1): Evergreen 24 from across a wet street at night, the only lit shop on the
  block. A city skyline with lit windows, the store's upper floor (one window lit blue like a
  TV), Sam behind the counter, shelves and the fridge glow through the glass, a dripping awning,
  a zebra crossing, an amber traffic light and a street lamp with its light cone, all reflected
  in the road. A view wider than the art keeps the sky (where the title sits) and loses road.
- Subtle motion: flickering tube light, rain on the windows, CCTV static, fridge glow, shadows.
- Important clues visually distinct (red accent, paper texture).
- Fonts: Inter (UI, SIL Open Font License) and Special Elite (title, receipts, notes, Apache
  License 2.0), both bundled.

Placeholder art is painted in code (`src/art/`) into textures with fixed keys. Real art (WebP or
PNG layers) can replace it later by loading files under the same keys. Glows are drawn from one
cached gradient image per color, so painting stays fast (Phaser's canvas textures rasterize on the
CPU, where a big radial gradient per glow was slow).

## 10. Audio (Milestone 6)

All sound is made in code with the Web Audio API (`src/audio/sound.ts`): original, no files to
download, nothing to license. Nothing is created or played before the player's first tap or key
press, and a tab in the background is silent.

- **Background:** four loops mixed by place. Title: rain. Store: rain on the glass, the electrical
  hum, the fridge compressor slowly swelling. Back room: rain through the wall and a quieter hum.
  The ending screen: quiet rain.
- **Cues:** door chime, scanner beep, register, receipt printer, phone buzz, phone ring, CCTV
  static, a light flicker buzz, brakes, glass, a low sting at the reaction moments (the first
  receipt with a note, a blank receipt, camera 4, the final choice), and one sting per ending.
  Every cue is paired with its caption (`cue()` in `src/ui/feedback.ts`), so the game reads the
  same on mute and on stream.
- **Settings:** Sound on or off, Volume. Streamer Mode lowers the background and raises the cues.
  Since 1.2.1 (owner request 2026-11-30) Settings also has a "Support the developer" row with a
  link to the owner's Trakteer page (https://trakteer.id/fikarsuwardi/tip), opened in a new tab.
  Since 1.5.1 (owner request 2026-12-04) the row always shows two links in every language: Ko-fi
  (https://ko-fi.com/freebenchtools/tip/) and Trakteer.
  Since 1.3.0 (owner request 2026-12-02), once the player has started the story, Settings also has
  a Review row: a form with a score from 1 to 10, an optional text and a name (or anonymous),
  sent to the owner's private report. Only the owner reads reviews; nothing is shown in the game.
- Real recordings can replace any cue later under the same name (`src/audio/cues.ts`).

## 11. Responsive layout

The page is a column: top HUD, the stage, the navigation bar. The Phaser canvas fills the stage
area and renders at the device pixel ratio (up to 2x) for sharp art.

- The store is scaled to the stage height. If it then fits the width (desktop, landscape), the
  whole store is visible, centered. If the screen is narrower (portrait phones), the player drags
  to look around and the navigation buttons jump to places.
- When the whole store almost fits, it is shrunk a little to fit instead of making the player
  pan a few pixels.

## 12. Technical

- Vite 6, TypeScript strict, Phaser 4, Vitest. Node 22.11 on the build machine.
- Static build in `dist/` for Cloudflare Pages. No backend, no ads, no login. Visits are counted
  by Cloudflare Web Analytics (cookie-free, turned on in the Pages project on 2026-11-30 at the
  owner's request; nothing in the code). Since 1.2.0 (owner request 2026-11-30) the live game also
  sends one visit record per page load to the owner's private report (laporan-game.pages.dev):
  random device id, version, browser, phone model, language, time zone, screen; the report adds
  the approximate city from Cloudflare and never stores the IP address. Settings says so in one
  line. It never blocks or slows the game and is not sent offline. Since 1.3.0 (owner request
  2026-12-02) players can also send one review per device from Settings to the same report
  (`POST /api/review`); sending again replaces it, and only the owner reads them.
- Initial download target under 8 MB (Phaser is about 0.4 MB gzipped; placeholder art is drawn in
  code).
- Playable offline after the first load: a service worker generated at build time stores the page,
  code, styles and fonts (673 KB gzipped). The page itself goes to the network first, so a new
  deploy arrives on the next load; everything else comes from the stored copy.

## 13. Decisions for the owner

Made during Milestone 1 and open for review:

1. Phaser 4 (same engine as Don't Spill the Coffee).
2. Project folder: `~/Documents/Cipta Asa Digital/the-last-shift`.
3. Store name **Evergreen 24**, player name **Sam**, staff ID **0412**.
4. The mystery's answer and the endings in STORY_OUTLINE.md (three in the MVP, the secret one in
   1.5.0 at the owner's request).
5. HTML for the UI, Phaser for the store.
6. Two languages from 1.1.0: English (source) and Bahasa Indonesia, picked by the browser at
   first and switchable any time (owner's request, 2026-11-30).
