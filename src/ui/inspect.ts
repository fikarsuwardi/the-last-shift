import { bridge } from '../bridge';
import { advance } from '../play';
import { clueById } from '../story/clues';
import { interactionFor, type ActionId } from '../story/interactions';
import { ITEMS, money, total } from '../story/items';
import { continueNight } from '../story/finale';
import { PHONE_PROMPTED, openingBeat, wipeCounter } from '../story/opening';
import { currentVisit, fetchItem, pay, scanItem, takeNote } from '../story/visits';
import { withClue, withFlag, withSeen } from '../systems/runState';
import { session } from '../systems/session';
import { isBusy } from './busy';
import { openCctv } from './cctv';
import { announceClues, clueFound } from './clueNote';
import { say } from './dialogue';
import { h } from './dom';
import { caption, cue } from './feedback';
import { openPanel } from './panels';
import { renderPaper } from './paper';
import { openPhone } from './phone';
import { openReceipt } from './receipt';

/** Tapping an object: inspect it, open a view, serve, or go through a door (decided by src/story). */
export function mountInspect(): void {
  bridge.on('inspect', ({ id }) => interact(id));
}

function interact(id: string): void {
  if (!session.run) return;
  if (!id.includes(':')) session.update((run) => withSeen(run, id));
  const it = interactionFor(id, session.run);
  if (!it) return;
  switch (it.kind) {
    case 'open':
      if (it.view === 'phone') openPhone();
      else openCctv();
      return;
    case 'enter':
      bridge.emit('enterRoom', { room: it.room });
      return;
    case 'scan':
      advance((run) => scanItem(run, it.item));
      cue('beep', `[Beep] ${it.label}`);
      return;
    case 'pay': {
      const visit = currentVisit(session.run);
      const before = session.run.clues;
      advance(pay);
      cue('register', `[Register] ${visit?.paidWith ?? `Paid ${money(total(visit?.items ?? []))} in cash`}`);
      announceClues(before);
      return;
    }
    case 'receipt':
      openReceipt(it.receipt);
      return;
    case 'talk':
      void say(it.lines);
      return;
    default:
      break;
  }

  // Finding clues (and picking up a note) can finish a story step, so it goes through advance.
  const clues = it.clues ?? [];
  const known = session.run.clues;
  if (clues.length || it.note) {
    advance((run) => {
      let next = clues.reduce((r, clue) => withClue(r, clue), run);
      if (it.note) next = takeNote(next, it.note);
      return next;
    });
  }
  const clueNotes = clues.map((id) => (known.includes(id) ? h('p', { class: 'muted' }, `On your clue board: ${clueById(id)?.title ?? id}.`) : clueFound(id)));

  openPanel({
    tag: it.tag,
    title: it.title,
    body: [
      ...it.lines,
      it.list ? h('ul', { class: 'closeup-list' }, ...it.list.map((item) => h('li', {}, item))) : null,
      it.paper ? renderPaper(it.paper) : null,
      ...clueNotes,
    ],
    actions: it.actions
      ? [{ label: 'Close' }, ...it.actions.map((a) => ({ label: a.label, primary: true, onClick: () => void act(a.id) }))]
      : undefined,
  });
}

async function act(id: ActionId): Promise<void> {
  switch (id) {
    case 'wipe-counter':
      advance(wipeCounter);
      await say([{ speaker: 'SAM', text: 'There. Clean enough for Mr. Doyle.' }]);
      return;
    case 'wait-customer':
      advance(continueNight);
      return;
    case 'fetch-item': {
      const visit = session.run ? currentVisit(session.run) : null;
      if (!visit?.fetch) return;
      advance(fetchItem);
      caption(`${ITEMS[visit.fetch.item]?.name ?? 'It'} on the counter`);
      bridge.emit('focus', { location: 'counter' });
      return;
    }
  }
}

/** At the start of the shift the phone buzzes once (the manager's message). */
export async function promptPhone(): Promise<void> {
  const run = session.run;
  if (!run || run.flags[PHONE_PROMPTED] === true || openingBeat(run) !== 'opening-message' || isBusy()) return;
  session.update((r) => withFlag(r, PHONE_PROMPTED, true));
  const answer = await say([{ text: 'Your phone buzzes on the counter. Mr. Doyle.' }], [
    { id: 'read', label: 'Read it' },
    { id: 'later', label: 'Later' },
  ]);
  if (answer === 'read') openPhone();
}

/** The first time the player steps into the back room. */
export async function enteredBackRoom(): Promise<void> {
  const run = session.run;
  if (!run || run.flags['backroom-visited'] === true) return;
  session.update((r) => withFlag(r, 'backroom-visited', true));
  await say([{ speaker: 'SAM', text: "Doyle's rule: nobody back here but me." }]);
}
