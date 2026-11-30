import { withChoice, withClue, withFlag, type RunState } from '../systems/runState';
import type { TextKey } from '../i18n/text';
import type { ClueId } from './clues';

/**
 * Phone messages. Each one shows when its condition is true; replies are choices the story can
 * read later. Read state lives in run flags (`read:<id>`). Reading a message can pin a clue.
 */

export interface Reply {
  id: string;
  label: TextKey;
  /** What appears as your sent bubble. Left out for "leave it". */
  sent?: TextKey;
}

export interface PhoneMessage {
  id: string;
  from: TextKey;
  /** Clock minute it arrived (minutes after 11:00 PM). */
  at: number;
  lines: TextKey[];
  /** Offered once; the pick is stored as choice `replyKey`. */
  replies?: Reply[];
  replyKey?: string;
  /** Pinned when read. */
  clue?: ClueId;
  /** Tapping the sender shows who it is (and may pin a clue). */
  contact?: { number: string; reveal: TextKey; clue?: ClueId };
  visible: (run: RunState) => boolean;
}

export const MESSAGES: readonly PhoneMessage[] = [
  {
    id: 'doyle-1',
    from: 'msg.doyle',
    at: 0,
    lines: ['msg.doyle1.1', 'msg.doyle1.2', 'msg.doyle1.3'],
    replies: [
      { id: 'on-it', label: 'msg.replyOnIt', sent: 'msg.sentOnIt' },
      { id: 'none', label: 'msg.replyNone' },
    ],
    replyKey: 'doyle-reply',
    visible: () => true,
  },
  {
    id: 'doyle-2',
    from: 'msg.doyle',
    at: 0,
    lines: ['msg.doyle2'],
    visible: (run) => run.choices['doyle-reply'] === 'on-it',
  },
  {
    id: 'unknown-1',
    from: 'msg.unknown',
    at: 247,
    lines: ['msg.unknown1'],
    clue: 'C5',
    contact: { number: '+1 555 0104 12', reveal: 'msg.unknownReveal', clue: 'O5' },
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
