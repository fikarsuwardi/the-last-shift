# The Last Shift: Playtest Checklist

Use this for every playtest before a release. Tick each box, and write down anything odd in the
notes table at the end. Spoilers: the tester should be someone who has not played, or the owner.

## Setup

- [ ] Build: `npm run build`, then `npm run preview` (http://localhost:4174), or a Cloudflare
      Pages preview link. Offline play needs HTTPS or localhost, so test it on a deployed preview
      when using a phone.
- [ ] Fresh start: open the site in a private window, or clear the site data (every key starts
      with `tls:`).
- [ ] Devices, at least one of each:
  - Desktop: Chrome, Safari or Firefox, 1280 x 720 or larger
  - Phone in portrait: iPhone (Safari) and Android (Chrome)
  - Phone in landscape
  - Small phone (about 320 to 360 px wide), if one is at hand
- [ ] Sound on, volume up, silent switch off (iPhone).

## First play (time it)

Write the clock time when each moment happens. Targets are from STORY_OUTLINE.md.

| Moment | Target | Actual |
|---|---|---|
| Title to the store | under 10 s | |
| First receipt read (11:02 PM in game) | about 2 to 3 min | |
| Daniel returns (3:07 AM in game) | about 10 to 12 min | |
| Camera 4 (3:12 AM in game) | about 13 min | |
| Final choice (3:50 AM in game) | about 25 min | |
| Ending screen | 20 to 35 min | |

- [ ] The tester never needed help to know what to do next (the objective and the soft rings
      were enough). Note every moment they hesitated for more than about 20 seconds.
- [ ] Nothing ever counted down on screen, and nothing was missed for good.

## The opening

- [ ] No sound plays before the first tap or key press. After New Game: rain, hum, fridge.
- [ ] The phone buzzes once (Read it / Later). Reading shows Doyle's message and two replies.
- [ ] The counter asks to be wiped; after wiping, "Wait for a customer" is offered.
- [ ] Leaving the store alone for about 75 s brings the first customer anyway.

## Act 1 (11:00 PM to 3:00 AM)

- [ ] Daniel: door chime and caption, two items to scan (beeps), register pays $2.95 and shows
      SAM 0412 (C2), receipt prints, "Keep the receipt.", he leaves, the receipt is dated
      TOMORROW 03:07 AM with DO NOT LET HIM LEAVE in red (C1), a low sting plays.
- [ ] Mrs. Hale: three items; her receipt number 000311 is lower than the one before (O1).
- [ ] The student asks for noodles; the snack shelf offers to take them; she says the clock is
      seven minutes fast.
- [ ] Ray: two energy drinks; his van is visible through the window; he leaves a slip on the
      counter (C3).
- [ ] Back room: shift log, stopped clock (O2), schedule, locker; the first visit line plays.

## Act 2 (3:00 AM to 3:45 AM)

- [ ] The printer prints 03:07 by itself.
- [ ] Daniel returns at 3:07: the handed receipt (C4), the phone buzzes from an unknown number
      (C5), "Look up this number" (O5). Try "Who are you?" (O6). Serve or refuse; he waits by the
      window either way.
- [ ] CCTV static and a sting; camera 4 shows someone live; the 3:12 recording has a detail to tap
      (C6).
- [ ] A bang from the back room; the note in the locker (C7); the shift log now has a second
      signature (O3).
- [ ] Mrs. Hale returns (C8). Asking for the key opens the storage room (O4).
- [ ] Ray returns shaking. "Sit down" keeps him by the fridge.
- [ ] Mr. Doyle rings. Try "Not now": the phone badge shows 1 and the objective says to call
      back; Call back from the phone works (C9).
- [ ] Every screen flickers (unless calm), the last receipt prints: 03:58, LAST RECEIPT.
- [ ] HUD shows 9/9 clues.

## Act 3 and the endings

Play to 3:45 AM once, then reach each ending (New Game each time, or keep a copy of the save).

- [ ] "Decide" at the counter, or about 20 s of quiet, and it is 3:50: the view turns to the door,
      Ray (if he rested) leaves, Daniel walks to the door.
- [ ] The choice has no timer, cannot be closed with Esc, and "Look at the clue board first"
      returns to it.
- [ ] PREVENTED: brakes, glass, the ending line; the epilogue changes with Ray's rest.
- [ ] FAILED: Daniel walks out, brakes; YOU HAD THE RECEIPT.
- [ ] LOOP: the back room, then the store at 11:00 PM and "Just these."
- [ ] TOGETHER (secret): with all six extra clues the door shows a fourth choice, Tell him
      everything. He walks to the staff door, waits in the back room by the boxes, goes out the
      back door; brakes at 3:58 with no glass; the store at the end; the epilogue changes with
      Ray's rest. Without all six, only three choices.
- [ ] Ending screen: title, epilogue, 9/9 clues, extra clues, the five choices, endings found,
      and the hint about the fourth ending with the list of extra clues missed tonight, until
      the fourth ending is found.
- [ ] Endings found goes 1/4 to 4/4 across runs, and the title screen shows it.
- [ ] Replay starts a new shift at once. Title, then Continue, shows the ending again.

## Chapter 2 (after any chapter 1 ending)

- [ ] The title shows Chapter 2: The Second Night (green until a chapter 2 ending is found), and
      the chapter 1 ending screen shows Play Chapter 2. Without any ending neither shows.
- [ ] The intro plays first: the chapter card, 11:00 PM, one line about the last ending reached,
      Sam's line. Then the manager's message. The counter is already clean.
- [ ] Daniel's receipt: NOT HIM. THE VAN. Mrs. Hale's: STAFF 0412 M. HALE in red, and it must be
      read. At 3:00 the yellow DOYLE'S PHARMACY receipt prints by itself.
- [ ] The locker note, Mrs. Hale's Leo, Ray's four choices (with Give me your keys), Mr. Doyle on
      Margaret Hale. The clue board shows only chapter 2 clues, x/9.
- [ ] Ray's keys: he sleeps by the fridge until the end; his van stays. Mrs. Hale stays by the
      aisle if asked and gives the storage key.
- [ ] AGAIN (Ray driving), ORDINARY NIGHT (Ray's keys), TWO ORANGES (keys, Mrs. Hale, all four
      extras: the third choice appears). The ending screen counts x/9, x/4, x/3 and Replay plays
      chapter 2 again.

## Saving

- [ ] Reload at each of these: mid scan, mid dialogue, in the back room, at the final choice,
      while the ending plays, on the ending screen. Continue lands in the same moment every time.
- [ ] New Game asks before replacing a save; endings found are kept.
- [ ] In a private window that blocks storage, the game still runs and says it is not saving.

## Settings and comfort

- [ ] Sound off: silence, captions still show. Volume slider changes the level and plays a chime.
- [ ] Streamer Mode: text about 20 percent larger, no flicker, calmer static, background quieter
      and cues clearer. All panels still fit on a phone.
- [ ] Reduce flashing: no light flicker; on a device that asks for reduced motion it starts on.
- [ ] Review (Settings): the row is missing before New Game and appears after it. The form needs
      a score, keeps the text after a failed or offline send, disables the name when sending
      anonymously, and on the live site says thank you; the row then says "Edit your review" and
      the form opens with the review sent. Typing in it never moves the store view.
- [ ] Keyboard only on desktop: arrows or A / D to look around, Space or Enter in dialogue, 1 to 3
      for answers, Esc closes panels.

## Sound

- [ ] Background changes by place: title (rain), store (rain, hum, fridge), back room (muffled).
- [ ] Each cue matches its caption: chime, beep, register, printer, buzz, ring, static, brakes,
      glass, flicker buzz, stings, ending sting.
- [ ] Switching to another tab silences the game; coming back resumes it.

## Offline

- [ ] Load the game once online and play a minute.
- [ ] Turn on airplane mode (or stop the server), reload: the title, the store and fonts all load
      and the game plays.
- [ ] After a new deploy, one reload online picks up the new version.

## Phones

- [ ] Portrait: the HUD objective wraps onto its own row; drag looks around; the navigation bar
      jumps to places; nothing is hidden behind the notch or the home bar.
- [ ] Landscape: the navigation sits on the right; dialogue and the final choice fit.
- [ ] Taps on small objects (items, the slip, the printer) land on the first try.
- [ ] The receipt, the phone and the ending screen are readable without zooming.

## Notes

| Device and browser | Time in game | What happened | What was expected |
|---|---|---|---|
| | | | |
