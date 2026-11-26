import { withChoice, withClue, withFlag, type RunState } from '../systems/runState';
import type { ClueId } from './clues';

/**
 * Phone messages. Each one shows when its condition is true; replies are choices the story can
 * read later. Read state lives in run flags (`read:<id>`). Reading a message can pin a clue.
 */

export interface Reply {
  id: string;
  label: string;
  /** What appears as your sent bubble. Empty for "leave it". */
  sent: string;
}

export interface PhoneMessage {
  id: string;
  from: string;
  /** Clock minute it arrived (minutes after 11:00 PM). */
  at: number;
  lines: string[];
  /** Offered once; the pick is stored as choice `replyKey`. */
  replies?: Reply[];
  replyKey?: string;
  /** Pinned when read. */
  clue?: ClueId;
  /** Tapping the sender shows who it is (and may pin a clue). */
  contact?: { number: string; reveal: string; clue?: ClueId };
  visible: (run: RunState) => boolean;
}

export const MESSAGES: readonly PhoneMessage[] = [
  {
    id: 'doyle-1',
    from: 'Mr. Doyle',
    at: 0,
    lines: ['Night shift again. Keep the counter clean.', "Don't let anyone into the back room.", 'And if someone asks about the storage key, call me.'],
    replies: [
      { id: 'on-it', label: 'Reply "On it."', sent: 'On it.' },
      { id: 'none', label: 'Leave it on read', sent: '' },
    ],
    replyKey: 'doyle-reply',
    visible: () => true,
  },
  {
    id: 'doyle-2',
    from: 'Mr. Doyle',
    at: 0,
    lines: ['Good.'],
    visible: (run) => run.choices['doyle-reply'] === 'on-it',
  },
  {
    id: 'unknown-1',
    from: 'Unknown number',
    at: 247,
    lines: ['Do not serve the man in the blue jacket.'],
    clue: 'C5',
    contact: { number: '+1 555 0104 12', reveal: 'Your phone knows this number. It is saved as: ME.', clue: 'O5' },
    visible: (run) => run.flags['msg:unknown-1'] === true,
  },
];

export function visibleMessages(run: RunState): PhoneMessage[] {
  return MESSAGES.filter((m) => m.visible(run));
}

export function isRead(run: RunState, id: string): boolean {
  return run.flags[`read:${id}`] === true;
}

export function unreadCount(run: RunState): number {
  return visibleMessages(run).filter((m) => !isRead(run, m.id)).length;
}

/** Opening the phone reads everything that is showing (and pins what the messages reveal). */
export function markAllRead(run: RunState): RunState {
  return visibleMessages(run).reduce((r, m) => {
    const read = withFlag(r, `read:${m.id}`, true);
    return m.clue ? withClue(read, m.clue) : read;
  }, run);
}

/** The reply still waiting for the player, if any. */
export function pendingReply(run: RunState): PhoneMessage | null {
  return visibleMessages(run).find((m) => m.replies && m.replyKey && !(m.replyKey in run.choices)) ?? null;
}

export function reply(run: RunState, messageId: string, replyId: string): RunState {
  const message = MESSAGES.find((m) => m.id === messageId);
  if (!message?.replyKey || !message.replies?.some((r) => r.id === replyId)) return run;
  return markAllRead(withChoice(run, message.replyKey, replyId));
}

/** Looking up who sent a message. */
export function revealContact(run: RunState, messageId: string): RunState {
  const message = MESSAGES.find((m) => m.id === messageId);
  if (!message?.contact) return run;
  const next = withFlag(run, `contact:${messageId}`, true);
  return message.contact.clue ? withClue(next, message.contact.clue) : next;
}
