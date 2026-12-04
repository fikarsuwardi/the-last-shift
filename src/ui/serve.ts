import { bridge } from '../bridge';
import { FADE_MS, WALK_SPEED } from '../config';
import { advance } from '../play';
import { callState, missCall } from '../story/calls';
import { ENDINGS } from '../story/endings';
import { chooseEnding, endingOf, finaleState, finishEnding, standLines, type FinaleState } from '../story/finale';
import { activeEvent } from '../story/night';
import { asked, currentVisit, decided, greeted, phaseOf, seatOf, talkOf, talked, type Visit } from '../story/visits';
import { withClockSetTo, withFlag } from '../systems/runState';
import { session } from '../systems/session';
import { isBusy, onBusyChange } from './busy';
import { startCall } from './call';
import { announceClues } from './clueNote';
import { say, type Line } from './dialogue';
import { t } from './text';
import type { TextRef } from '../i18n/text';
import { askFinalChoice, showEnding } from './ending';
import { audio } from '../audio/sound';
import { caption, cue } from './feedback';
import { openPhone } from './phone';
import { openReceipt } from './receipt';

/**
 * The night's director: plays what customers say when their step comes (greeting, a receipt they
 * hand over, a message that arrives, a choice, what they say while the receipt prints), and what
 * the player notices when an event starts (the printer, the CCTV, the locker, the phone ringing).
 * It always waits for open panels to close, so nothing ever talks over what the player reads.
 */

const SAM = 'sp.sam';

/** What the player notices when an event starts (played once). */
const EVENT_LINES: Record<string, Line[]> = {
  'quiet-print': [{ text: 'ev.quietPrintLine' }],
  'cctv-anomaly': [{ text: 'ev.cctvLine' }, { speaker: SAM, text: 'ev.cctvSam' }],
  'locker-note': [{ text: 'ev.lockerLine' }],
  'last-receipt': [{ text: 'ev.lastLine' }],
};

/** Chapter 2: the printer prints something old, and Sam knew camera 4 would show someone. */
const EVENT_LINES_2: Record<string, Line[]> = {
  'quiet-print': [{ text: 'ev2.quietPrintLine' }],
  'cctv-anomaly': [{ text: 'ev.cctvLine' }, { speaker: SAM, text: 'ev2.cctvSam' }],
};

let running = false;

/** Resolves once every panel, dialogue and view is closed. */
function untilIdle(): Promise<void> {
  return new Promise((resolve) => {
    if (!isBusy()) {
      resolve();
      return;
    }
    const off = onBusyChange((busy) => {
      if (busy) return;
      off();
      resolve();
    });
  });
}

const pause = (ms: number): Promise<void> => new Promise((resolve) => window.setTimeout(resolve, ms));

/** A choice label in quotes ("Sorry. I can't serve you.") is something Sam says out loud. */
function quoted(label: TextRef | undefined): string | null {
  return label ? (/^"(.*)"$/.exec(t(label))?.[1] ?? null) : null;
}

/** What Sam says for a choice: the words in its quotes, or the label as it is. */
function spoken(label: TextRef | undefined): Line[] {
  if (!label) return [];
  const words = quoted(label);
  return [{ speaker: SAM, text: words === null ? label : { raw: words } }];
}

async function greet(visit: Visit): Promise<boolean> {
  await say(visit.greet);
  if (visit.shows) {
    openReceipt(visit.shows);
    await untilIdle();
  }
  if (visit.message) {
    const flag = `msg:${visit.message}`;
    advance((r) => withFlag(r, flag, true));
    cue('buzz', 'cap.buzz');
    await say([{ text: 'serve.buzzUnknown' }], [{ id: 'read', label: 'serve.readIt' }]);
    openPhone();
    await untilIdle();
  }
  advance(greeted);
  return true;
}

async function decide(visit: Visit): Promise<boolean> {
  const spec = visit.decide;
  const run = session.run;
  if (!spec || !run) return false;
  const ask = spec.ask && run.flags[`asked:${visit.id}`] !== true ? spec.ask : null;
  const pick = await say(spec.lines, ask ? [...spec.choices, { id: ask.id, label: ask.label }] : spec.choices);
  if (!pick) return false;
  if (ask && pick === ask.id) {
    const before = session.run?.clues ?? [];
    advance(asked);
    await say(ask.lines);
    announceClues(before);
    return true;
  }
  const label = spec.choices.find((c) => c.id === pick)?.label;
  if (quoted(label) !== null) await say(spoken(label));
  advance((r) => decided(r, pick));
  return true;
}

async function talk(visit: Visit): Promise<boolean> {
  const run = session.run;
  if (!run) return false;
  const spec = talkOf(run, visit);
  const choices = spec.choices ?? [];
  const choice = await say(spec.lines, choices);
  if (choices.length && !choice) return false;
  const label = choices.find((c) => c.id === choice)?.label;
  const after = Array.isArray(spec.after) ? spec.after : choice && spec.after ? spec.after[choice] ?? [] : [];
  const lines = [...spoken(label), ...after];
  if (lines.length) await say(lines);
  const before = session.run?.clues ?? [];
  advance((r) => talked(r, choice));
  announceClues(before);
  return true;
}

async function onEvent(id: string): Promise<boolean> {
  const run = session.run;
  if (!run) return false;
  if (id === 'doyle-call') {
    if (callState(run) !== 'ringing') return false;
    cue('ring', 'cap.ring');
    const pick = await say([{ text: 'serve.ring' }], [
      { id: 'answer', label: 'serve.answer' },
      { id: 'later', label: 'serve.notNow' },
    ]);
    if (pick === 'answer') await startCall();
    else if (pick === 'later') advance(missCall);
    return pick !== null;
  }
  const told = `told:${id}`;
  const lines = (run.chapter === 2 ? EVENT_LINES_2[id] : undefined) ?? EVENT_LINES[id];
  if (run.flags[told] === true || !lines) return false;
  advance((r) => withFlag(r, told, true));
  if (id === 'last-receipt') bridge.emit('fx', { kind: 'flicker' });
  if (id === 'cctv-anomaly') {
    cue('static', 'cap.static');
    audio.play('sting');
  }
  await say(lines);
  return true;
}

/** Act 3: Daniel stands, the final choice, the ending, the ending screen. */
async function onFinale(state: FinaleState): Promise<boolean> {
  const run = session.run;
  if (!run) return false;
  switch (state) {
    case 'stand': {
      if (run.flags['told:finale'] === true) return false;
      advance((r) => withFlag(r, 'told:finale', true));
      await say(standLines(run));
      return true;
    }
    case 'door': {
      if (run.room !== 'store') return false;
      // Reaction moment 3: once, as the choice first appears.
      if (run.flags['told:door'] !== true) {
        advance((r) => withFlag(r, 'told:door', true));
        audio.play('sting');
      }
      const pick = await askFinalChoice();
      if (!pick || pick === 'board') return false;
      advance((r) => chooseEnding(r, pick));
      return true;
    }
    case 'playing': {
      const id = endingOf(run);
      if (!id) return false;
      const ending = ENDINGS[id];
      // When someone walks somewhere, the view stays until they get there.
      let walkUntil = 0;
      for (const beat of ending.beats(run)) {
        if (beat.room && session.run?.room !== beat.room) {
          await pause(Math.max(0, walkUntil - Date.now()));
          bridge.emit('enterRoom', { room: beat.room });
          await pause(FADE_MS * 2);
        }
        const move = beat.move;
        if (move) {
          const from = session.run ? seatOf(session.run, move.who) : null;
          if (from !== null && typeof move.to === 'number') walkUntil = Date.now() + (Math.abs(move.to - from) / WALK_SPEED) * 1000;
          advance((r) => withFlag(r, `seated:${move.who}`, move.to));
        }
        const clock = beat.clock;
        if (clock !== undefined) advance((r) => withClockSetTo(r, clock));
        if (beat.sound) audio.play(beat.sound);
        if (beat.caption) caption(beat.caption);
        if (beat.flicker) bridge.emit('fx', { kind: 'flicker' });
        await say(beat.lines);
      }
      await say([{ text: ending.lastLine }]);
      advance(finishEnding);
      session.recordEnding(id);
      return true;
    }
    case 'over':
      showEnding();
      return false;
  }
}

async function step(): Promise<void> {
  if (running || isBusy()) return;
  const run = session.run;
  if (!run) return;
  running = true;
  let acted = false;
  try {
    const visit = currentVisit(run);
    const phase = phaseOf(run);
    const finale = finaleState(run);
    if (finale) acted = await onFinale(finale);
    else if (visit && phase) {
      // Customers only talk to you in the store.
      if (run.room === 'store') {
        if (phase === 'greet') acted = await greet(visit);
        else if (phase === 'decide') acted = await decide(visit);
        else if (phase === 'talk') acted = await talk(visit);
      }
    } else {
      const event = activeEvent(run);
      if (event) acted = await onEvent(event.id);
    }
  } finally {
    running = false;
  }
  // The story moved while lines played: see if the next step has something to say.
  if (acted) void step();
}

export function mountServe(): void {
  session.onChange(() => void step());
  onBusyChange((busy) => {
    if (!busy) void step();
  });
}
