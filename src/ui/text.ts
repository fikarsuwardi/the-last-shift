import { tr, type TextRef } from '../i18n/text';
import { formatClock } from '../systems/clock';
import { session } from '../systems/session';

/** Text in the player's language. Every word the HTML UI shows goes through here. */
export function t(ref: TextRef): string {
  return tr(session.lang, ref);
}

/** A clock time in the player's language ("03:07 AM" or "03:07"). */
export function clockText(minute: number): string {
  return formatClock(minute, session.lang);
}
