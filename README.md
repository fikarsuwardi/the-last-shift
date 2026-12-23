# THE LAST SHIFT

**The receipt was dated tomorrow.**

A short narrative mystery for the browser. You work the night shift at Evergreen 24, a small
24-hour convenience store. At 3:07 AM, a customer pays with a receipt dated tomorrow. As the
night goes on, the store, the customers and the receipts turn out to be connected to something
that has not happened yet.

- Point-and-click, choice-driven, 20 to 35 minutes for a first playthrough
- In English and Bahasa Indonesia: follows the browser at first, switch any time in Settings or
  on the title screen
- Desktop first, playable on phones in portrait and landscape
- Saves on its own; Continue picks up where you left off
- Streamer Mode: larger text and fewer flashes
- Sound made in code (rain, the store, the cues), with captions for every cue
- Plays offline after the first visit

Status: **MVP complete** (all six milestones approved). Live at https://the-last-shift.pages.dev
(1.6.0, 2026-12-05: Chapter 2, The Second Night; 1.5.0, 2026-12-02: a fourth, secret ending; 1.4.2: the player count on the title; 1.4.1: a new title screen; 1.4.0: night lighting, faces and more detail in the art; 1.3.0: player reviews from Settings; 1.2.0: visit log for the owner's report; 1.1.0: English and Bahasa Indonesia). The whole story plays from 11:00 PM to one of
four endings (one of them secret), then a second chapter, the same night remembered, with three more, with sound, offline play and a playtest checklist ([PLAYTEST.md](PLAYTEST.md)). See
[TASKS.md](TASKS.md).

## Quick start

```bash
npm install
npm run dev
```

Open the address Vite prints (http://localhost:5174). On a phone in the same network, use the
"Network" address.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Dev server with hot reload (port 5174) |
| `npm run typecheck` | TypeScript check |
| `npm test` | Unit tests (Vitest) |
| `npm run build` | Typecheck, then production build into `dist/` |
| `npm run preview` | Serve the production build (port 4174) |

Add `?debug=1` to the address to see the clickable areas outlined (and a button on the clue board
that pins every clue, for testing).

To add or change text, edit both `src/i18n/en.ts` and `src/i18n/id.ts` (same key in each);
`npm test` fails if a key is missing, unused, too long or has a dash.

The production build registers a service worker (`sw.js`, written by `vite.config.ts`), so after
a new build reload the preview once to get it. The dev server never uses it.

## Project structure

```
index.html          Page shell: top HUD, stage (canvas), navigation bar
public/             Copied as-is (favicon, Cloudflare _headers)
src/
  main.ts           Entry: fonts, UI, then Phaser
  game.ts           Phaser config and scene list
  display.ts        Keeps the canvas sized to the stage at device resolution
  config.ts         Stage size, palette, fonts, flags
  bridge.ts         Typed events between Phaser and the HTML UI
  styles.css        All UI styles, Streamer Mode
  i18n/             Every word the player reads: en.ts (source), id.ts (Bahasa Indonesia),
                    the lookup and formatting (text.ts), the language list (lang.ts)
  art/              Placeholder art painted in code (store, back room, title, people), rain,
                    the texture list (textures.ts; signs are repainted per language)
  audio/            Sound made with Web Audio: background loops and cues
  scenes/           Boot, Title, RoomScene (shared), Store, BackRoom
  store/            Places, objects (hotspots), layout and camera math for both rooms
  story/            The night as data: clues, visits, events, messages, calls, receipts,
                    notes, the final choice and the endings, what each object does
  cctv/             Cameras, recordings (keyframes, details) and feed drawing
  systems/          Run state, clock, save data, session
  ui/               HUD, navigation, panels, dialogue, phone, clue board, CCTV, paper
                    close-ups, title menu, settings, language switch, toast, the night's
                    director (serve.ts), the final choice and ending screen
```

Design: [GAME_DESIGN.md](GAME_DESIGN.md). Story (spoilers): [STORY_OUTLINE.md](STORY_OUTLINE.md).
Rules for AI assistants: [CLAUDE.md](CLAUDE.md).

## Deploy

The build is a plain static site with relative paths on Cloudflare Pages (direct upload with
Wrangler, no Git integration). `public/_headers` keeps `sw.js` uncached so updates arrive.

Do not add `Cache-Control: immutable` or a long `max-age` there. For up to about 30 seconds after a
deploy, Cloudflare Pages can answer a new JS file with `index.html` and status 200; the browser then
keeps it for a year and the player sees a blank page (it happened in Rumah Terakhir on 2026-12-23).
Since 1.8.2 that rule is gone, the build files moved from `assets/` to `app/`, and the service worker
refuses to store HTML as a game file.

The Pages project `the-last-shift` already exists (created once on 2026-11-27 with `--force`,
which Wrangler 4.15x needs to make a classic Pages project; never pass it again). Every release,
after the owner approves it:

```bash
npm run build
cd /tmp && "$HOME/Documents/Cipta Asa Digital/reseller/worker/node_modules/.bin/wrangler" pages deploy "$HOME/Documents/Cipta Asa Digital/the-last-shift/dist" --project-name the-last-shift --branch main --commit-dirty=true
```

Production: https://the-last-shift.pages.dev. Each deploy also gets its own preview address.

Visits are counted by Cloudflare Web Analytics (cookie-free, asked for by the owner on
2026-11-30). It is turned on in the Pages project (Metrics, Web Analytics), so Cloudflare adds its
beacon to the page it serves; nothing is in the code, and local builds have none. The numbers are
in the Cloudflare dashboard under Analytics, Web analytics, `the-last-shift.pages.dev`.

Since 1.2.0 the live game also sends one record per visit to the owner's private report
(https://laporan-game.pages.dev, password only): players per day, country and city, device. See
`src/visitLog.ts`; Settings tells players in one line. Nothing is sent from local builds.

Since 1.3.0 players who have started the story can send a review from Settings (score 1 to 10,
optional text, name or anonymous) to the same report; only the owner reads them, one per device.
See `src/review.ts`. The report only accepts the live site, so local builds cannot send one.

## Assets and licenses

- Code, placeholder art and all sound: original, made for this project (sound is synthesized in
  code; there are no audio files).
- Inter: SIL Open Font License 1.1. Special Elite: Apache License 2.0. Both bundled through
  `@fontsource`.
- Phaser: MIT License.

Sources for real art and sound later (list from the owner, 2026-12-02). Prefer CC0; check the
license of every pack before using it, and add each one used (pack, URL, license) to the list
above. Keep the initial download under 8 MB.

- 2D and UI: Kenney (https://kenney.nl/assets, mostly CC0), OpenGameArt
  (https://opengameart.org, license per asset), itch.io free assets
  (https://itch.io/game-assets/free, license per pack), game-icons.net (CC BY 3.0, credit needed),
  CraftPix freebies (https://craftpix.net/freebies, check terms).
- Textures and 3D: Poly Haven (https://polyhaven.com, CC0), ambientCG (https://ambientcg.com,
  CC0), Quaternius (https://quaternius.com, mostly CC0), Poly Pizza (https://poly.pizza, license
  per model).
- Sound: Freesound (https://freesound.org, license per file), OpenGameArt, Kenney audio.
- Curated lists: https://github.com/jammyfu/awesome-game-assets,
  https://github.com/GameDev-Toolkit/awesome-GameDev-tool.
