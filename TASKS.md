# The Last Shift: Tasks

Tick an item only after it is verified. Do not start the next milestone without the owner's
approval.

## Milestone 1: Project setup

- [x] Vite + TypeScript + Phaser 4 project, static build for Cloudflare Pages
- [x] README.md, CLAUDE.md, GAME_DESIGN.md, STORY_OUTLINE.md, TASKS.md
- [x] Responsive canvas: fills the space between the HUD bars, sharp on high-DPI screens
- [x] Scene management: Boot, Title, Store, with fades
- [x] Save and load: run, settings and completion status in LocalStorage, versioned, broken data
  ignored, unit tested
- [x] Basic UI framework: HUD, navigation bar, panels (one at a time, Esc to close), toast, hover
  label, title menu, settings with Streamer Mode and Reduce flashing
- [x] Placeholder store background painted in code: entrance with rainy street, shelves, fridge,
  counter, CCTV corner, back hallway with three doors
- [x] Basic object interaction: hover highlight and name, tap to inspect, drag or keys to look
  around, navigation buttons move the view
- [x] Owner approval (2026-11-26)

Verified 2026-11-26: typecheck, 19 unit tests (clock, run state, save data with broken and blocked
storage, session, stage fit, hotspot data), production build (game code 15 KB gzipped plus Phaser
381 KB), no console errors. Browser at 2x: title, New Game, inspect panel with HUD count and save,
Esc closes, Back Room button slides the view, drag pans without opening a panel, reload then
Continue returns to the same place and count, Streamer Mode (text 1.2x, calm effects, saved),
desktop 1280 x 720 (whole store visible), phone 375 x 812 (pan, objective on its own row), phone
landscape 844 x 390 (navigation on the right).

## Milestone 2: Store interaction

- [x] Counter: the opening objective (read the manager's message, wipe the counter), register
  login gives clue C2
- [x] Shelves and fridge close-ups (what is on them, for later customer requests)
- [x] CCTV monitor: four live feeds with ticking timestamps, tap to enlarge, recordings to rewind
  (scrubber, play / pause), suspicious details outlined in red and tappable. Sample recording:
  CAM 1 at 10:58 PM, you arrive
- [x] Phone: message thread, unread badge, reply choices stored for later (Doyle's 11:00 PM message)
- [x] Back room: its own scene (locker, shift log, key hooks, clock stopped at 3:58, schedule,
  desk, mop), door and navigation in and out, first visit line, saved as the current room
- [x] Clue board: nine core slots, extra findings, card details, connections drawn as red lines,
  "NEW" marks and a dot on the navigation button. Clue data for all 15 clues
- [x] Object inspection with close-ups: paper (logs, schedules, later receipts), lists, clue cards
- [x] Hover and tap feedback: hover outline and name, a brighter flash on press, soft rings on
  objects the objective points to (steady when calm)
- [x] Dialogue box: name, short line typed quickly (instant when calm), tap to continue, 2 or 3
  responses, keys Space / Enter and 1 to 3
- [x] Clue collection: "NEW CLUE" card, toast, HUD count of core clues
- [x] Owner approval (2026-11-26)

Verified 2026-11-26: typecheck, 31 unit tests (adds clues, opening flow, phone replies,
interactions, back room data, old Milestone 1 saves), production build, no console errors.
Browser: desktop 1280 x 720 and phone 375 x 812. New Game, phone buzz with Read it / Later,
message and reply ("Good." only after "On it."), objective changes, counter wipe with the line,
register gives C2 (card, toast, 1/9, board dot), Back Room button enters the back room with its
first visit line, stopped clock gives O2 (extra, count stays 1/9), shift log paper, clue board
with all clues (debug) draws three lines from C1, Continue returns to the back room, CCTV grid,
CAM 1 recording plays, the 10:58:07 detail is outlined and tappable, CAM 3 shows you only when
you are in the store, CCTV fits one column on a portrait phone.

## Milestone 3: First customer loop

- [x] Customer enters: "Wait for a customer" at the clean counter, or by himself after 75 s of
  exploring the store (no visible countdown); door chime caption and a flash on the door glass;
  the clock visibly moves to 11:02 PM; he walks to the end of the counter
- [x] Serve the customer: "Just these.", gum and coffee on the counter to tap and scan (beep
  captions), then the register takes $2.95
- [x] Print the receipt: the paper rolls out of the printer while he says "Keep the receipt." /
  "Why?" or "Sure. Have a good night." / "You'll need it at 3:07." (choice stored); he walks out
  into the rain and the clock moves to 11:04 PM
- [x] Receipt view: store, receipt number, customer, date, time, items, total, payment, note,
  staff, with what is wrong in red and one line of what really happened
- [x] First anomaly: DATE TOMORROW, TIME 03:07 AM, bandages, flashlight, bottled water, DO NOT LET
  HIM LEAVE; the lights stutter on first read (not when calm)
- [x] Clue board updates: C1 pinned with NEW, "View the receipt" on its card; three new CCTV
  recordings of his visit, two with a detail to find
- [x] Visits are data (src/story/visits.ts) with a small state machine kept in the save, so a
  reload in the middle of serving resumes at the same step
- [x] Owner approval (2026-11-26)

Verified 2026-11-26: typecheck, 37 unit tests (adds the whole visit step by step, guards against
early or double starts, counter routing, the receipt text, recordings appearing afterwards),
production build, no console errors. Browser (desktop 1280 x 720, phone 375 x 812): the full
loop from Wait for a customer to the receipt and C1, the idle arrival, "Leave it on read",
Save and quit, reload in the middle of scanning (customer and the remaining item come back, no
repeated greeting), tapping the customer, CCTV CAM 1 and CAM 3 recordings, Close stays visible on
a tall panel, captions sit under the HUD and never cover the dialogue choices.

## Milestone 4: Story, Act 1 and 2

- [x] 5 to 7 customers: four people over seven visits. Daniel (11:02 PM and 3:07 AM), Mrs. Hale
  (12:15 AM and 3:20 AM), a student (1:40 AM, asks for noodles from the snack shelf), Ray the
  delivery driver (2:30 AM and 3:30 AM). Each has their own placeholder figure; items, notes and
  Ray's van show in the store
- [x] 9 core clues, all on the main path (C1 to C9), plus optional O1 and O3 to O6 (O2 from M2)
- [x] CCTV events: someone moves on the storage camera at 3:12 (live figure on CAM 4, a recording
  with a tappable detail that pins C6)
- [x] Phone messages and calls: the unknown number at 3:07 (C5, "Look up this number" gives O5),
  Mr. Doyle's call at 3:35 (answer, or "Not now" and call back from the phone; C9)
- [x] Choices: talk choices on every visit, serve or refuse Daniel (with "Who are you?" first),
  Mrs. Hale's key (opens the storage room, O4), Ray rest / drinks / go home (rest keeps him by the
  fridge), the call topic. All stored for the endings
- [x] Time progression through beats: the clock jumps with each visit and event from 11:00 PM to
  3:45 AM. The next step starts from "Wait" at the counter, or by itself after a quiet spell in the
  store (75 s at first, seconds in Act 2), never with a visible countdown
- [x] The night is data (src/story/night.ts: steps in order; visitData.ts, receipts.ts, notes.ts,
  messages.ts, calls.ts) and the UI director (src/ui/serve.ts) plays what each step says
- [x] Owner approval (2026-11-26)

Verified 2026-11-26: typecheck, 44 unit tests (adds every visit, every event, the whole night with
all 72 combinations of choices reaching 9/9 core clues, no dead ends, notes, calls, receipts),
production build (game code 41 KB gzipped plus Phaser 381 KB), no console errors. Browser (portrait
pane and desktop 1280 x 800): the whole night from New Game to 3:45 AM with 9/9 clues, reload in
the middle of a greeting, the noodles fetch, Ray's slip, the blank 03:07 receipt, the handed
receipt, the unknown number and its lookup, "Who are you?" then refusing, Daniel walking to the
window, CAM 4 live figure and recording, locker note, shift log second line, Mrs. Hale's key and
the storage room, Ray resting by the fridge with his van outside, the missed call then Call back,
the last receipt, Continue at the end showing both waiting customers and the van.

## Milestone 5: Endings

- [x] Act 3: after the last receipt, "Decide" at the counter (or a quiet spell of 20 s) and it is
  3:50. Ray, if he rested, goes out to his van; Daniel says "Rain's easing. My daughter's
  waiting." and walks to the front door; the view turns to the door
- [x] Final choice at the door, no timer: Show him the receipt / Let him go / Go to the back and
  write the note, plus "Look at the clue board first" (the choice comes back when the board
  closes). Docked low so he stays in view
- [x] PREVENTED, FAILED, LOOP: each plays as short beats with captions and a light stutter (calm
  safe), varied by earlier choices (Ray rested or drove on; Daniel served or refused). LOOP goes
  to the back room and back, and the clock returns to 11:00 PM
- [x] Ending screen: time, title, one line, a 3 or 4 line epilogue, clues x/9, extra clues x/6,
  endings found x/3 with the found ones named, the night's choices, Replay and Title
- [x] Replay starts a new shift at once; endings found and finished runs are kept for good
  (tls:progress); the title shows "Endings found: x/3"
- [x] Save and continue across the whole story: Continue lands on Daniel walking, the choice,
  the ending playing, or the ending screen; the title shows the ending of a finished save
- [x] Owner approval (2026-11-27)

Verified 2026-11-26: typecheck, 51 unit tests (adds Act 3: start only after the last receipt,
Ray and Daniel at 3:50, every final choice after 12 different nights reaching the right ending,
where Daniel ends up, the Ray and bag variations, every ending line short and dash free, and
endings remembered across runs), production build, no console errors. Browser (portrait pane and
desktop 1280 x 800): from a 3:45 AM save, all three endings, Decide at the counter and the quiet
start, the clue board detour, reload at the choice, Title then Continue to the ending screen,
Replay into a fresh 11:00 PM shift with the phone buzzing, endings found 1/3 to 3/3.

## Milestone 6: Polish and QA

- [x] Sound and ambient audio, made in code with Web Audio (no files, nothing licensed): rain, the
  store hum, the fridge, the back room through the wall; door chime, scanner beep, register,
  receipt printer, phone buzz and ring, CCTV static, a light flicker buzz, three stings for the
  reaction moments, brakes, glass, and an ending sting for each ending. Nothing plays before the
  first tap or key; silent in a background tab; every cue still has its caption
- [x] Settings: Sound on or off and Volume (saved, older settings keep working); Streamer Mode
  makes the background quieter and the cues clearer
- [x] Readability pass: everything the player reads to solve the mystery is 16 px or more
  (receipts, their context line, paper notes, the phone lookup, the ending choices); final choice
  buttons with long labels get room to wrap
- [ ] Mobile pass on real phones: checked in the browser at 375 x 812, 320 x 568 and 844 x 390
  (every screen usable, all buttons reachable); a real iPhone and Android check is still to do
  with PLAYTEST.md
- [x] Performance: 60 fps in the store, the title shows in about half a second from cache, no
  listeners or objects left behind after 12 room changes; download 673 KB gzipped (target 8 MB)
- [x] Offline after the first load: a service worker generated at build time
  (vite.config.ts) stores the page, code, styles and fonts; the page tries the network first so a
  new deploy arrives on the next load
- [x] Playtest checklist: PLAYTEST.md
- [x] Production build
- [x] Owner approval (2026-11-27). The MVP is complete; the real phone check above is still open.

Verified 2026-11-27: typecheck, 52 unit tests (adds sound settings, older settings, volume kept in
range), production build. Browser: the sound engine starts only on the first tap, every cue
plays without errors at sane levels (background about 0.02 RMS, cues peaking under 0.5, no
clipping), the ambience moves between title, store, back room and quiet, Sound off suspends it,
volume saves; the service worker installs 13 files, the game loads and plays with the server
stopped, and a new build replaces the old cache; screens checked at the three phone sizes and
desktop; no console errors.

## Release

- [x] 1.0.0 live on 2026-11-27 at https://the-last-shift.pages.dev (Cloudflare Pages, commit
  1d55d62). Checked live: page, title and canvas load, `sw.js` uncached and assets cached for a
  year, the service worker stores 13 files, debug tools off, no console errors
- [x] 1.0.1 live on 2026-11-27 (commit 54ebeea): a tap can no longer press what appears under the
  finger. Before, on phones, a tap that hurried a line also picked the answer that appeared under
  it, and a tap on the last line before 3:50 could pick an ending
- [x] Phone playtest with real touch taps (Playwright, 2026-11-27): the whole night from New Game
  to the ending screen as an iPhone 13 (WebKit, the Safari engine) and a Pixel 7 (Chrome), on the
  fixed build and again on the live site. All three endings reached, every choice landed as
  tapped, sound starts only after the first tap, offline reload shows the title and Continue
  shows the ending, no errors
- [x] 1.0.2 live on 2026-11-27: a player got stuck at 5/9 clues (camera 4). The CCTV view now
  says what to do: tapping the live figure points to the 3:12 recording, and a recording with
  something outlined in red says to tap it until it has been seen
- [x] 1.1.0 live on 2026-11-30 (commit 0c6a4fd): English and Bahasa Indonesia. Checked live as
  an iPhone 13 in id-ID and desktop Chrome in en-US: each starts in its browser's language, the
  EN / ID switch is saved and the shift plays in the language picked, the service worker stores
  13 files and an offline reload shows the title in the saved language, debug tools off, no
  console errors
- [x] Cloudflare Web Analytics on 2026-11-30 (asked by the owner): turned on in the Pages project
  and deployed again with the same build. Checked live in Chrome and WebKit (iPhone 13): the
  beacon loads and its reports are accepted, no console errors online, the service worker is
  active and an offline reload still shows the title
- [x] 1.2.0 live on 2026-11-30 (owner request): visit log for the owner's private report
  (laporan-game.pages.dev, all games in one place): one record per page load from the live site,
  notice line in Settings in both languages. Checked live: records arrive with version 1.2.0,
  city and country (panel Chrome, iPhone 13 WebKit and Pixel 7 Chrome each answered 204), real
  players appeared within minutes; offline reload still shows the title and sends nothing; the
  only offline console error is the Cloudflare Web Analytics beacon, as before
- [x] 1.2.1 on 2026-11-30 (owner request): "Support the developer" row in Settings (one panel for the title and
  pause menu) in both languages, with a link that opens https://trakteer.id/fikarsuwardi/tip in a
  new tab. Checked in the browser at desktop size (English) and 375 x 812 (Indonesian), no
  console errors
- [x] 1.3.0 (owner request 2026-12-02): player reviews. Settings gets a Review row once the
  story has started; its form (score 1 to 10, optional text up to 1000 characters, name or send
  anonymously, a hidden honeypot) posts to https://laporan-game.pages.dev/api/review. Only the
  owner reads reviews, one per device; the last one sent is kept in `tls:review` and the button
  then says "Edit your review". Offline, busy (429) and failed sends keep what was typed. Both
  languages; typecheck, unit tests (body, anonymous, score, answers, storage) and build pass.
  Checked live on 2026-12-02 (desktop 1280 x 800, 375 x 812, 812 x 375 landscape): the row is
  hidden before New Game, sending shows the thank-you and the row then says "Edit your review"
  with the score kept; offline the game loads from the service worker, Continue plays, and the
  form says it could not send. The form holds the store busy until Settings is open again, so a
  waiting customer line never starts under it
- [x] 1.3.2 live on 2026-12-02 (owner request): Indonesian rewritten to sound the way people talk (188
  lines in `src/i18n/id.ts`): "HP" for the phone, "Tugas" for the objective, "Mulai Baru", Sam
  calls Daniel "Pak", Noor and Ray casual, no translated phrasing ("Anda", "untuk tak seorang
  pun"). English unchanged. Typecheck, 80 unit tests and build pass; whole nights played in
  Indonesian with real taps: iPhone 13 WebKit (PREVENTED), desktop Chrome (LOOP), Pixel 7 Chrome
  (FAILED), 9/9 clues each, no console errors, no English left. Checked live in id-ID on iPhone
  13 and desktop Chrome: new build served, new text on the title and HUD, no console errors. The
  owner's list of free asset sources is in README (Assets and licenses)
- [x] 1.4.0 live on 2026-12-02 (owner request, "upgrade di kode", commit 876dfce): better art, still painted in code, no
  downloads. Store at night: pools of tube light on a worn wall, a glossy tiled floor in
  perspective that reflects the tubes, the fridge and the dark glass, a wet street with the lamp
  and traffic light reflected, soft shadows behind and under every unit, shaded shelves with
  boxes, bags and bottles. Back room: painted block wall, one tube, speckled concrete, shaded
  lockers, real keys on the hooks (the storage hook still empty), stock boxes in the corner.
  Customers get simple faces (Mrs. Hale's glasses, Ray tired and worried), hands and clothing
  details; items and the van are lit. A vignette darkens the edges of the view, and both rooms'
  margins match their new edges. Glows are drawn from a cached image per color: the language
  switch repaint is now faster than before the upgrade (worst frame 32 to 50 ms against 367 ms,
  4x slowed CPU at phone resolution). Typecheck, 80 unit tests and build pass; whole nights on
  the production build with real taps: desktop Chrome in English (FAILED), iPhone 13 WebKit in
  Indonesian (PREVENTED), Pixel 7 Chrome in Indonesian (LOOP), no console errors, no English
  left in Indonesian. Checked live in desktop Chrome (en-US) and iPhone 13 WebKit (id-ID): the
  1.4.0 build is served, the new art and the vignette show, no console errors
- [x] 1.4.1 live on 2026-12-02 (owner request, "upgrade juga gambar layar judulnya", commit d149f56): the title screen
  repainted in the 1.4.0 style, still in code. A skyline with lit windows and red aircraft
  lights, the store's upper floor, a lit Evergreen 24 sign, Sam behind the counter, shelves and
  the fridge glow through the glass, a dripping awning, a zebra crossing, an amber traffic light,
  a street lamp with its cone, and the shop, lamp and signal reflected in the wet road. On a view
  wider than the art the camera keeps the sky, so the tagline no longer sits on the store sign
  on a landscape phone. Typecheck, 80 unit tests and build pass; checked on desktop Chrome, a
  portrait phone (390 x 844) and a landscape phone (844 x 390), no console errors. Checked live in
  desktop Chrome (en-US) and iPhone 13 WebKit (id-ID): the 1.4.1 build is served, the new title
  shows, New Game opens the store, no console errors
- [x] 1.4.2 on 2026-12-02 (owner request): "Played by 400+ people" under the title tagline, a
  rounded number from the owner's report (`src/playerCount.ts`, `tls:players`), shown only from
  100 players and never lowered. Unit tests for the number and both languages; checked in a
  browser at desktop and 375 x 812 in English and Indonesian
- [x] 1.5.0 live on 2026-12-03 (owner request, "ending ke-4 dulu", commit 084a288): the secret ending, TOGETHER /
  BERSAMA, as STORY_OUTLINE planned it. A night with all six extra clues adds a fourth choice at
  the door, Tell him everything: Daniel follows Sam to the staff door (the view follows him),
  waits in the back room, and they leave through an old back door behind the stock boxes (new
  in the back room art, with a hotspot) before 3:58. The van stops at the empty storefront; Ray
  unhurt or hurt as in the other endings; the printer prints one last receipt with no note.
  Endings found are now x/4 on the ending screen and the title. Until the secret one is found
  the ending screen says it needs all six extra clues and lists, vaguely, where the extra clues
  missed tonight are (a playtest showed Mrs. Hale's receipt is easy to miss). Its own closing
  sound. 34 new text keys in both languages, 3 new unit tests (87 in all).
  Whole nights played with real taps on the production build: desktop Chrome in English and
  iPhone 13 WebKit in Indonesian reached TOGETHER with 15/15 clues (Ray rested and Ray hurt), a
  Pixel 7 night with 4/6 extra clues reached FAILED with the hint; no console errors and no
  English left in the Indonesian game. Checked live in desktop Chrome (en-US) and iPhone 13
  WebKit (id-ID): the 1.5.0 build is served, New Game opens the store, no console errors. The itch.io
  page runs the same 1.5.0 build (new zip, old one deleted) and lists 4 endings
- [x] 1.5.1 (owner request 2026-12-04): the Support the developer row in Settings shows two
  links in every language, Ko-fi (https://ko-fi.com/freebenchtools/tip/) and Trakteer
  (https://trakteer.id/fikarsuwardi/tip), each in a new tab
- [x] 1.6.0 (owner request 2026-12-05, "tambah chapter or cerita baru", done without questions):
  Chapter 2, The Second Night / Malam Kedua (STORY_OUTLINE section 7, GAME_DESIGN 6.6). Opens on
  the title and the chapter 1 ending screen after any chapter 1 ending. The same night with the
  same people, remembered: new lines for every visit, new receipts (NOT HIM. THE VAN., 0412 M.
  HALE, the yellowed pharmacy receipt 000001), a new locker note, Mr. Doyle on who had 0412 first,
  Mrs. Hale's son Leo, Ray's keys. 9 core clues and 4 extras of its own, three endings: AGAIN,
  ORDINARY NIGHT, TWO ORANGES (needs Ray's keys, Mrs. Hale and all four extras). Runs keep their
  chapter (old saves are chapter 1); progress remembers the last ending for the intro. 182 new
  text keys in both languages, 13 new unit tests (100 in all)
  Played through the real UI with a script: TWO ORANGES (English, desktop, 13 of 13 clues),
  AGAIN (English, Pixel 7, clock back to 11:00 PM), ORDINARY NIGHT (Indonesian, iPhone 13), no
  console errors. Live since 2026-12-05 (commit 76e1d18): desktop English and iPhone Indonesian
  show the chapter 2 button and intro with no console errors, a first visit shows only New Game.
  The itch.io page runs the same build (new zip, 1.5.1 zip deleted) and lists Chapter 2
- [x] 1.6.1 (owner request 2026-12-05): the Ko-fi link in Settings opens the tip form directly,
  https://ko-fi.com/freebenchtools/tip/
- [x] 1.6.2 (owner request 2026-12-07): the title line also says how many times the game was
  played, "Played by 500+ people, 900+ times" ("Dimainkan 500+ orang, 900+ kali"), from the same
  report address (`main`, kept in `tls:plays`). Each number shows only from 100 and never goes
  down. Unit tests for every mix of the two numbers in both languages; checked in a browser at
  desktop and 375 x 812 in English and Indonesian
- [x] 1.7.0 (owner request 2026-12-08): an optional location card 15 s after a run starts
  ("Boleh tahu kira-kira lokasimu?", Sure / No). Only after Sure the browser asks for permission;
  the position goes to the owner's report rounded to about 1 km, once, live site only. Not on
  itch.io; any answer hides it for good. Unit tests for the body, rounding, hosts and the stored
  answer; checked in a browser at 1024 x 768 (Indonesian, Sure) and 375 x 812 (English, No), the
  card does not come back after an answer, Settings shows the notice, no console errors
- [x] 1.8.0 (owner request 2026-12-08): a required nickname (2 to 20 characters) before New
  Game, Chapter 2 or Continue, asked once per device and changeable in Settings. Kept in its own
  key `tls:nickname`; no save format changed. Sent to the owner's report (`/api/nama`) from the
  live site and itch.io, again on the next page load until it got through. Unit tests include a
  save recorded from the 1.7.0 build; checked on localhost by playing 1.7.0, updating to 1.8.0
  (Continue asked for the name, then the run went on at the same step with the same clue), and as
  a new player at 375 x 812 and 812 x 375 (card high on the screen, 16px field, no console errors).
  1.8.1: the location card hides while the nickname card is open from Settings
- [x] 1.8.2 (owner approved 2026-12-23): the one-year cache rule is removed, build files moved from
  `assets/` to `app/`, and the service worker no longer stores HTML as a game file. Together they
  could leave a blank page for a player who opened the site seconds after a deploy
- [ ] A check on physical phones (real iPhone and Android hardware) with PLAYTEST.md

## 1.1.0: English and Bahasa Indonesia

Asked by the owner on 2026-11-30, done without questions as agreed for releases after 1.0.0.

- [x] Text tables per language: `src/i18n/en.ts` (source) and `src/i18n/id.ts`, 563 keys
  each. Story data and the UI hold only keys; `tr(lang, ref)` writes them, with values filled in
  (names, clock times, money) the way each language writes them
- [x] Everything the player reads: UI, HUD, navigation, panels, objectives, every customer line,
  narration, choices, captions, phone messages, receipts, notes and slips, CCTV text and recording
  labels, clue cards, the final choice, the endings and epilogues, the title screen, the save
  warning, the signs painted in the store and back room
- [x] Not translated: the game's name, Evergreen 24, the cast's names (Mr. and Mrs. become Pak and
  Bu), CAM labels, brands on packaging
- [x] Indonesian written to sound natural: "kamu" in narration, Sam's "saya" to customers and to
  Mr. Doyle, Mrs. Hale's "Nak", Noor and Ray casual; 24 hour clock (03:07, 23:00) and $2,95
- [x] Language in Settings (English / Bahasa Indonesia) and an EN / ID switch on the title screen;
  a first visit follows `navigator.language`; saved in `tls:settings` (settings from 1.0 without
  it still load, and take the browser's language)
- [x] Switching mid-shift changes what is on screen at once, without a reload: the HUD and
  navigation rebuild, the objective is worked out again from the run, the store and back room
  signs are repainted, Settings opens again in the new language
- [x] Saves from 1.0 (objective stored as English text) keep working: the HUD never shows the
  stored objective; the next change stores a key
- [x] `index.html` stays English for search engines and link previews; once the game runs, the tab
  title, the description and `<html lang>` follow the language
- [x] Tests: both tables have exactly the same keys and slots, no key is unused, no line is too
  long, no dash in either language, names stay; the story tests (the night, 72 choice
  combinations, every ending) check both languages

Verified 2026-11-30: typecheck, 62 unit tests (adds the language tables, the 24 hour clock, the
language setting and old settings, browser language detection), production build (game code
61 KB gzipped plus Phaser 381 KB). Whole nights played with real taps by a script that records
every text shown and flags any English left in an Indonesian game: desktop Chrome in Indonesian
(PREVENTED, switching to English and back mid-shift), iPhone 13 (WebKit) in Indonesian (FAILED),
Pixel 7 (Chrome) in English switching to Indonesian and back (LOOP). 9/9 clues each time, no
console errors, no English leaks; a browser set to id-ID starts in Indonesian, en-US in English.
Also checked: a 1.0 save with an English objective shows the Indonesian objective; Settings
opened from the title and from the pause menu reopen in the new language and return to the
right place; the EN / ID switch clears the title on iPhone 13, iPhone SE, landscape, tablet and
desktop; the English text is word for word the 1.0.2 text; repainted signs match a fresh paint
pixel for pixel. An independent review of the diff found one bug (a repaint kept the canvas line
cap, so the back room clock ticks changed after a switch), fixed.

## Later (not in the MVP)

- Secret ending (all optional clues): done in 1.5.0
- Real art and character poses
- Voice, cutscenes, achievements: not planned
