import { bridge } from '../bridge';
import { FADE_MS } from '../config';
import { advance } from '../play';
import { callState, missCall } from '../story/calls';
import { ENDINGS } from '../story/endings';
import { chooseEnding, endingOf, finaleState, finishEnding, standLines, type FinaleState } from '../story/finale';
import { activeEvent } from '../story/night';
import { asked, currentVisit, decided, greeted, phaseOf, talkOf, talked, type Visit } from '../story/visits';
import { withClockSetTo, withFlag } from '../systems/runState';
import { session } from '../systems/session';
import { isBusy, onBusyChange } from './busy';
import { startCall } from './call';
import { announceClues } from './clueNote';
import { say, type Line } from './dialogue';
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

const SAM = 'SAM';

/** What the player notices when an event starts (played once). */
const EVENT_LINES: Record<string, Line[]> = {
  'quiet-print': [{ text: 'The receipt printer whirs. Nobody is at the register.' }],
  'cctv-anomaly': [
    { text: 'The CCTV monitor hisses. On camera 4, the storage room, something moves.' },
    { speaker: SAM, text: 'That room is locked. Nobody has the key but Mr. Doyle.' },
  ],
  'locker-note': [{ text: 'A metal bang from the back room. Like a locker door, closing.' }],
  'last-receipt': [{ text: 'Every screen in the store flickers at once. The printer starts again.' }],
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

/** A choice label in quotes is something Sam says out loud. */
function spoken(label: string | undefined): Line[] {
  if (!label) return [];
  const quoted = /^"(.*)"$/.exec(label);
  return [{ speaker: SAM, text: quoted ? quoted[1] : label }];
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
    cue('buzz', '[Phone buzzes]');
    await say([{ text: 'Your phone buzzes on the counter. Unknown number.' }], [{ id: 'read', label: 'Read it' }]);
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
  if (label?.startsWith('"')) await say(spoken(label));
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
    cue('ring', '[Phone ringing]');
    const pick = await say([{ text: 'Your phone rings. Mr. Doyle.' }], [
      { id: 'answer', label: 'Answer' },
      { id: 'later', label: 'Not now' },
    ]);
    if (pick === 'answer') await startCall();
    else if (pick === 'later') advance(missCall);
    return pick !== null;
  }
  const told = `told:${id}`;
  if (run.flags[told] === true || !EVENT_LINES[id]) return false;
  advance((r) => withFlag(r, told, true));
  if (id === 'last-receipt') bridge.emit('fx', { kind: 'flicker' });
  if (id === 'cctv-anomaly') {
    cue('static', '[CCTV static]');
    audio.play('sting');
  }
  await say(EVENT_LINES[id]);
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
      for (const beat of ending.beats(run)) {
        if (beat.room && session.run?.room !== beat.room) {
          bridge.emit('enterRoom', { room: beat.room });
          await pause(FADE_MS * 2);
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
